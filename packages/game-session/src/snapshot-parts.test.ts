import {
  MAX_SNAPSHOT_PARTS,
  MAX_WIRE_ACTORS,
  MAX_WIRE_CREATURES,
  MAX_WIRE_GROUND_EFFECTS,
  MAX_WIRE_PROJECTILES,
  MAX_WIRE_STATUSES,
  type WireGroundEffect,
  type WirePlayer,
  type WireProjectile,
  type WireSnapshot,
  type WireSnapshotPart,
} from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { keyframeOf } from "./snapshot-delta.js";
import { packSnapshot, snapshotAssembler, type SnapshotDelta } from "./snapshot-parts.js";
import { MAX_MESSAGE_BYTES, messageBytes } from "./transport.js";

function player(index: number): WirePlayer {
  return {
    id: `peer-${"x".repeat(40)}-${String(index)}`,
    x: 1000 / 3,
    y: 1000 / 3,
    facing: -3.14,
    layer: 0,
    targetId: null,
    attackTargetId: null,
    walking: true,
    health: 480,
    maxHealth: 480,
    energy: 25,
    maxEnergy: 25,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: "sword",
    offhandId: null,
    dead: false,
    corpseExploited: false,
    castingSkillId: null,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 1.33,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    statuses: Array.from({ length: MAX_WIRE_STATUSES }, (_, i) => ({
      status: i,
      endsAt: 1000 / 3,
      durationSeconds: 1000 / 3,
      casterId: "x".repeat(64),
    })),
  };
}

function projectile(index: number): WireProjectile {
  return {
    id: index,
    attackerId: "peer-1",
    skillId: "elementalist.fireball",
    attackSkillId: null,
    from: { x: 1000 / 3, y: 1000 / 3 },
    to: { x: 1000 / 3, y: 1000 / 3 },
    fromLayer: 0,
    toLayer: 0,
    launchedAt: 1000 / 3,
    flightSeconds: 1000 / 3,
  };
}

function groundEffect(index: number): WireGroundEffect {
  return {
    id: index,
    skillId: "elementalist.ward-against-melee",
    team: 1,
    x: 1000 / 3,
    y: 1000 / 3,
    layer: 2,
    radius: 109,
    endsAt: 1000 / 3,
    durationSeconds: 1000 / 3,
  };
}

function snapshot(
  tick: number,
  players: number,
  projectiles: number,
  groundEffects = 0,
): WireSnapshot {
  return {
    tick,
    elapsedSeconds: tick / 20,
    score: [3, 4],
    phase: "active",
    preMatch: null,
    winningTeam: null,
    endReason: null,
    players: Array.from({ length: players }, (_, i) => player(i)),
    projectiles: Array.from({ length: projectiles }, (_, i) => projectile(i)),
    groundEffects: Array.from({ length: groundEffects }, (_, i) => groundEffect(i)),
    flags: [{ team: 0, place: "carried", carrierId: "peer-0", x: null, y: null, layer: null }],
    stand: { holder: 1, heldSeconds: 12 },
    aggression: [],
    relics: [],
    altar: null,
    altarHolder: null,
    altarHeldSeconds: 0,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
  };
}

/** What a keyframe's part says beside the snapshot. */
const KEYFRAME = { since: null, patches: [], gone: [] } as const;

/** Feed `parts` in order; what the last one assembled, if anything. */
function assembleAll(parts: readonly WireSnapshotPart[]): (SnapshotDelta | undefined)[] {
  const assemble = snapshotAssembler();
  return parts.map((part) => assemble(part));
}

describe("packSnapshot (#662)", () => {
  it("sends a tick that fits as one part", () => {
    const whole = snapshot(5, 2, 1);
    expect(packSnapshot(keyframeOf(whole), MAX_MESSAGE_BYTES)).toEqual([
      { ...whole, part: 0, parts: 1, ...KEYFRAME },
    ]);
  });

  it("sends an empty tick as one part with empty runs", () => {
    const parts = packSnapshot(keyframeOf(snapshot(5, 0, 0)), MAX_MESSAGE_BYTES);
    expect(parts.map((part) => [part.part, part.parts])).toEqual([[0, 1]]);
  });

  it("splits the worst case, 8 players and 256 projectiles, into parts within the budget", () => {
    const whole = snapshot(9, 8, MAX_WIRE_PROJECTILES);
    const parts = packSnapshot(keyframeOf(whole), MAX_MESSAGE_BYTES);
    expect(parts.length).toBeGreaterThan(1);
    parts.forEach((part, index) => {
      expect(messageBytes(part)).toBeLessThanOrEqual(MAX_MESSAGE_BYTES);
      expect(part.part).toBe(index);
      expect(part.parts).toBe(parts.length);
    });
    expect(parts.flatMap((part) => part.players)).toEqual(whole.players);
    expect(parts.flatMap((part) => part.projectiles)).toEqual(whole.projectiles);
  });

  it("splits 8 players, every creature, 256 projectiles and every ward into no more parts than a client takes (#1052, #1087)", () => {
    const whole = snapshot(9, 8, MAX_WIRE_PROJECTILES, MAX_WIRE_GROUND_EFFECTS);
    const creature = (index: number): WirePlayer => ({ ...player(index), statuses: [] });
    const players = [
      ...whole.players,
      ...Array.from({ length: MAX_WIRE_CREATURES }, (_, i) => creature(8 + i)),
    ];
    const parts = packSnapshot(keyframeOf({ ...whole, players }), MAX_MESSAGE_BYTES);
    expect(parts.length).toBeLessThanOrEqual(MAX_SNAPSHOT_PARTS);
    expect(assembleAll(parts).at(-1)).toEqual(keyframeOf({ ...whole, players }));
  });

  it("fills a part exactly to the budget, and not a byte past it", () => {
    const whole = snapshot(9, 2, 0);
    const exact = messageBytes({ ...whole, part: 2, parts: 2, ...KEYFRAME });
    expect(packSnapshot(keyframeOf(whole), exact)).toHaveLength(1);
    expect(packSnapshot(keyframeOf(whole), exact - 1)).toHaveLength(2);
  });

  it("measures projectiles and ground effects into the budget too (#5792)", () => {
    const whole = snapshot(9, 2, 3, 2);
    const exact = messageBytes({ ...whole, part: 7, parts: 7, ...KEYFRAME });
    expect(packSnapshot(keyframeOf(whole), exact)).toEqual([
      { ...whole, part: 0, parts: 1, ...KEYFRAME },
    ]);
    expect(packSnapshot(keyframeOf(whole), exact - 1)).toHaveLength(2);
  });

  it("says in every part what a delta is from and who is gone (#5797)", () => {
    const delta = {
      snapshot: snapshot(9, 1, 0),
      since: 8,
      patches: [player(1), { id: "peer-2", x: 5 }],
      gone: ["peer-9"],
    };
    const parts = packSnapshot(delta, 200);
    expect(parts.map(({ since, gone }) => [since, gone])).toEqual([
      [8, ["peer-9"]],
      [8, ["peer-9"]],
      [8, ["peer-9"]],
    ]);
    expect(assembleAll(parts).at(-1)).toEqual(delta);
  });

  it("sends an entry over the budget alone, never dropped", () => {
    const whole = snapshot(9, 3, 0);
    const parts = packSnapshot(keyframeOf(whole), 200);
    expect(parts.map((part) => part.players.length)).toEqual([1, 1, 1]);
  });
});

describe("snapshotAssembler (#662)", () => {
  it("gives back an equal snapshot from one part and from many", () => {
    for (const whole of [
      snapshot(3, 2, 1, 1),
      snapshot(4, 8, MAX_WIRE_PROJECTILES, MAX_WIRE_GROUND_EFFECTS),
    ]) {
      const assembled = assembleAll(packSnapshot(keyframeOf(whole), MAX_MESSAGE_BYTES));
      expect(assembled.at(-1)).toEqual(keyframeOf(whole));
      expect(assembled.slice(0, -1)).toEqual(assembled.slice(0, -1).map(() => undefined));
    }
  });

  it("places parts by index, whatever order they arrive in", () => {
    const whole = snapshot(4, 8, MAX_WIRE_PROJECTILES);
    const parts = packSnapshot(keyframeOf(whole), MAX_MESSAGE_BYTES);
    expect(parts.length).toBeGreaterThan(2);
    const shuffled = [...parts.slice(1).reverse(), parts[0]].filter((part) => part !== undefined);
    expect(assembleAll(shuffled).at(-1)).toEqual(keyframeOf(whole));
  });

  it("discards an unfinished tick when a newer one's part arrives", () => {
    const older = packSnapshot(keyframeOf(snapshot(4, 8, MAX_WIRE_PROJECTILES)), MAX_MESSAGE_BYTES);
    const newer = snapshot(5, 1, 0);
    const assemble = snapshotAssembler();
    const [first, ...rest] = older;
    if (first === undefined) {
      throw new Error("expected a part");
    }
    expect(assemble(first)).toBeUndefined();
    expect(assemble({ ...newer, part: 0, parts: 1, ...KEYFRAME })).toEqual(keyframeOf(newer));
    // The older tick's last parts come late: it is never shown.
    for (const part of rest) {
      expect(assemble(part)).toBeUndefined();
    }
  });

  it("drops a part of a tick at or below the last assembled", () => {
    const assemble = snapshotAssembler();
    const whole = snapshot(7, 1, 0);
    expect(assemble({ ...whole, part: 0, parts: 1, ...KEYFRAME })).toEqual(keyframeOf(whole));
    expect(assemble({ ...whole, part: 0, parts: 1, ...KEYFRAME })).toBeUndefined();
    expect(assemble({ ...snapshot(6, 1, 0), part: 0, parts: 1, ...KEYFRAME })).toBeUndefined();
  });

  it("drops the whole tick for a part twice, or parts that disagree", () => {
    const whole = snapshot(8, 8, MAX_WIRE_PROJECTILES);
    const parts = packSnapshot(keyframeOf(whole), MAX_MESSAGE_BYTES);
    const [first, second] = parts;
    if (first === undefined || second === undefined) {
      throw new Error("expected at least two parts");
    }
    const twice = assembleAll([first, first, ...parts.slice(1)]);
    expect(twice.every((result) => result === undefined)).toBe(true);

    const miscounted = assembleAll([first, { ...second, parts: second.parts + 1 }, ...parts]);
    expect(miscounted.every((result) => result === undefined)).toBe(true);

    const rebased = assembleAll([first, { ...second, since: 7 }, ...parts.slice(2)]);
    expect(rebased.every((result) => result === undefined)).toBe(true);

    const rescored = assembleAll([first, { ...second, score: [9, 9] }, ...parts.slice(2)]);
    expect(rescored.every((result) => result === undefined)).toBe(true);
  });

  it("drops a tick whose parts together carry more bodies than a match holds", () => {
    const crowd = snapshot(9, Math.floor(MAX_WIRE_ACTORS / 2) + 1, 0);
    const parts = [0, 1].map((part): WireSnapshotPart => ({
      ...crowd,
      part,
      parts: 2,
      ...KEYFRAME,
      projectiles: [],
    }));
    expect(assembleAll(parts).at(-1)).toBeUndefined();
  });
});
