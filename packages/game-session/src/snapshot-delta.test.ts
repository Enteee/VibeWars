import { createRng, seedFromString } from "@vibewars/game-core";
import {
  MAX_WIRE_ACTORS,
  type WirePlayer,
  type WireSnapshot,
  type WireSnapshotPart,
} from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { diffPlayers, snapshotApplier, type SentPlayers } from "./snapshot-delta.js";
import { packSnapshot } from "./snapshot-parts.js";
import { MAX_MESSAGE_BYTES } from "./transport.js";

function player(id: string, x = 0): WirePlayer {
  return {
    id,
    x,
    y: 0,
    facing: 0,
    layer: 0,
    targetId: null,
    attackTargetId: null,
    walking: false,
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
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    statuses: [],
  };
}

/** `player` as the other team is sent it (#5806). */
function foe(id: string): WirePlayer {
  const { energy: _e, maxEnergy: _m, overcast: _o, energyPips: _p, ...shown } = player(id);
  return shown;
}

function snapshot(tick: number, players: readonly WirePlayer[]): WireSnapshot {
  return {
    tick,
    elapsedSeconds: tick / 20,
    score: [0, 0],
    phase: "active",
    preMatch: null,
    winningTeam: null,
    endReason: null,
    players,
    projectiles: [],
    groundEffects: [],
    flags: [],
    stand: null,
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

/** What a host sends for each of `ticks`, each a delta from the one before. */
function sentFor(ticks: readonly WireSnapshot[]): WireSnapshotPart[][] {
  let previous: SentPlayers | undefined;
  return ticks.map((full) => {
    const { delta, sent } = diffPlayers(full, previous);
    previous = sent;
    return packSnapshot(delta, MAX_MESSAGE_BYTES);
  });
}

/** A player a tick on: still, walking, hit with a status more or none, or back where it began. */
function changed(before: WirePlayer, roll: number): WirePlayer {
  if (roll < 0.4) {
    return before;
  }
  if (roll < 0.7) {
    return { ...before, x: roll };
  }
  if (roll < 0.9) {
    const status = {
      status: before.statuses.length,
      endsAt: roll,
      durationSeconds: 8,
      casterId: "p0",
    };
    return {
      ...before,
      x: roll,
      health: before.health - 1,
      statuses: before.statuses.length > 2 ? [] : [...before.statuses, status],
    };
  }
  return { ...before, x: 0 };
}

/** 200 ticks of players who join, leave, change and stand still. */
function match(seed: string): WireSnapshot[] {
  const rng = createRng(seedFromString(seed));
  let players: WirePlayer[] = [player("p0"), player("p1")];
  let joined = players.length;
  return Array.from({ length: 200 }, (_, i) => {
    players = players
      .filter(() => rng.nextFloat() > 0.02)
      .map((each) => changed(each, rng.nextFloat()));
    if (rng.nextFloat() < 0.1 && players.length < MAX_WIRE_ACTORS) {
      players.push(player(`p${String(joined)}`));
      joined += 1;
    }
    return snapshot(i + 1, [...players]);
  });
}

describe("a snapshot as a delta from the last (#5797)", () => {
  it.each(["a", "b", "c"])("puts every tick back together as it was, match %s", (seed) => {
    const ticks = match(seed);
    const sent = sentFor(ticks);
    const apply = snapshotApplier();
    expect(sent.map((parts) => parts.map((part) => apply(part)).at(-1))).toEqual(ticks);
    // Deltas all, but the first.
    expect(sent.map(([part]) => part?.since)).toEqual([
      null,
      ...ticks.slice(0, -1).map((t) => t.tick),
    ]);
  });

  it("lists whole only who is new, what changed of the others, and who is gone", () => {
    const [, second] = sentFor([
      snapshot(1, [player("a"), player("b"), player("c")]),
      snapshot(2, [player("a"), player("c", 5), player("d")]),
    ]);
    expect(second).toMatchObject([
      { since: 1, gone: ["b"], patches: [{ id: "c", x: 5 }], players: [player("d")] },
    ]);
    expect(Object.keys(second?.[0]?.patches[0] ?? {}).sort()).toEqual(["id", "x"]);
  });

  it("is a keyframe when who stayed changed places, or a new one is not last", () => {
    for (const ids of [
      ["b", "a"],
      ["a", "new", "b"],
    ]) {
      const [, second] = sentFor([
        snapshot(1, [player("a"), player("b")]),
        snapshot(
          2,
          ids.map((id) => player(id)),
        ),
      ]);
      expect(second?.map(({ since, gone }) => ({ since, gone }))).toEqual([
        { since: null, gone: [] },
      ]);
      expect(second?.[0]?.players.map(({ id }) => id)).toEqual(ids);
    }
  });

  it("is a keyframe when a body that stayed lost its energy, and a patch when it got it back (#5806)", () => {
    const shown = player("a");
    const hidden = foe("a");
    const ticks = [snapshot(1, [shown]), snapshot(2, [hidden]), snapshot(3, [shown])];
    const sent = sentFor(ticks);
    expect(sent.map((parts) => parts[0]?.since)).toEqual([null, null, 2]);
    expect(sent[2]?.[0]?.patches).toEqual([
      { id: "a", energy: 25, maxEnergy: 25, overcast: 0, energyPips: 0 },
    ]);
    const apply = snapshotApplier();
    expect(sent.map((parts) => parts.map((part) => apply(part)).at(-1))).toEqual(ticks);
  });

  it("drops a change that gives a foe part of its energy (#5806)", () => {
    const [first] = sentFor([snapshot(1, [foe("a")])]);
    const [, second] = sentFor([
      snapshot(1, [player("a")]),
      snapshot(2, [{ ...player("a"), energy: 9 }]),
    ]);
    const apply = snapshotApplier();
    first?.forEach((part) => apply(part));
    expect(second?.map((part) => apply(part))).toEqual([undefined]);
  });

  it("shows nothing after a missed tick until the next keyframe", () => {
    const ticks = match("a").slice(0, 6);
    const sent = sentFor(ticks);
    const again = snapshot(7, [player("z")]);
    const keyframe = packSnapshot(diffPlayers(again, undefined).delta, MAX_MESSAGE_BYTES);
    const apply = snapshotApplier();
    const got = [...sent.filter((_, i) => i !== 2), keyframe].map((parts) =>
      parts.map((part) => apply(part)).at(-1),
    );
    expect(got).toEqual([ticks[0], ticks[1], undefined, undefined, undefined, again]);
  });

  it("drops a change of nobody there, or one that exploits the living, until the next keyframe", () => {
    const part = { ...snapshot(2, []), part: 0, parts: 1, since: 1, gone: [] };
    const [first] = packSnapshot(
      diffPlayers(snapshot(1, [player("a")]), undefined).delta,
      MAX_MESSAGE_BYTES,
    );
    for (const change of [
      { id: "b", x: 1 },
      { id: "a", corpseExploited: true },
    ]) {
      const apply = snapshotApplier();
      expect(first === undefined ? undefined : apply(first)).toBeDefined();
      expect(apply({ ...part, patches: [change] })).toBeUndefined();
      expect(apply({ ...part, tick: 3, since: 2, patches: [] })).toBeUndefined();
    }
  });

  it("drops a delta that leaves more bodies than a match holds", () => {
    const apply = snapshotApplier();
    const full = Array.from({ length: MAX_WIRE_ACTORS }, (_, i) => player(`p${String(i)}`));
    const part = { part: 0, parts: 1, patches: [], gone: [] };
    expect(apply({ ...snapshot(1, full), ...part, since: null })).toBeDefined();
    expect(apply({ ...snapshot(2, [player("more")]), ...part, since: 1 })).toBeUndefined();
  });
});
