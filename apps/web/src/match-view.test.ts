import { describe, expect, it, vi } from "vitest";
import {
  CREATURE_LOOKS,
  Vec,
  hasLineOfSight,
  MINIMAL_GW_INSPIRED_PVP_V1,
  sightOn,
  vec2,
  type StatusId,
} from "@vibewars/game-core";
import type { MatchSnapshot, PlayerSnapshot, StatusSnapshot } from "@vibewars/game-session";
import { packEmblem } from "@vibewars/game-protocol";

import {
  gateWalls,
  groundBaked,
  KnockdownLengths,
  outcomeArrived,
  sightDecks,
  sightWalls,
  startingArena,
  switchedStructure,
  toArenaSnapshot,
} from "./match-view.js";
import {
  ACTOR_RADIUS,
  CREATURE_RADIUS,
  FLAT_STRUCTURE,
  actorAtPoint,
  isDoor,
  type MapDeck,
} from "./render/arena-snapshot.js";
import { atRest } from "./render/pick.test-support.js";
import { escapeIntent } from "./input/attack-key.js";
import "./net/loaded-maps.test-support.js";
import { fileMap } from "./net/maps.js";

function player(sessionId: string, knockdownRemaining: number): PlayerSnapshot {
  return {
    sessionId,
    name: sessionId,
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 100,
    y: 100,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 400,
    maxHealth: 500,
    energy: 20,
    maxEnergy: 50,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: undefined,
    offhandId: undefined,
    primaryProfession: undefined,
    secondaryProfession: undefined,
    team: 0,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
  };
}

function match(players: readonly PlayerSnapshot[]): MatchSnapshot {
  return {
    selfSessionId: "me",
    players,
    score: [0, 0],
    elapsedSeconds: 0,
    phase: "active",
    preMatch: null,
    winningTeam: undefined,
    endReason: undefined,
    projectiles: [],
    groundEffects: [],
    traps: [],
    flags: [],
    stand: undefined,
    aggression: [],
    relics: [],
    altar: undefined,
    altarHolder: undefined,
    altarHeldSeconds: 0,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
    summary: undefined,
    chart: undefined,
  };
}

describe("outcomeArrived (#2692)", () => {
  it("waits for the `ended` on the Elite Zaishen Battle only", () => {
    expect(outcomeArrived("elite-zaishen-battle", { summary: undefined })).toBe(false);
    expect(outcomeArrived("elite-zaishen-battle", { summary: [] })).toBe(true);
    expect(outcomeArrived("ember-pits", { summary: undefined })).toBe(true);
  });
});

describe("toArenaSnapshot", () => {
  it("arms the team's own traps only, never the ground everyone sees (#5583)", () => {
    const ground = {
      id: 7,
      skillId: "ranger.flame-trap",
      team: 0,
      x: 100,
      y: 100,
      layer: 0,
      radius: 81,
      endsAt: 3,
      durationSeconds: 3,
    };
    const trap = { ...ground, id: 8, endsAt: 90, durationSeconds: 90 };
    const snapshot = { ...match([player("me", 0)]), groundEffects: [ground], traps: [trap] };
    const arena = toArenaSnapshot(
      snapshot,
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.groundEffects.map(({ id, armed }) => [id, armed])).toEqual([
      [7, false],
      [8, true],
    ]);
  });

  it("drops the target ring once Esc's clear lands (#1151, #4413)", () => {
    const foe = { ...player("foe", 0), team: 1 };
    const targeted = match([{ ...player("me", 0), targetSessionId: "foe" }, foe]);
    expect(escapeIntent(targeted)).toBe("clear-target");
    const ring = (snapshot: MatchSnapshot) =>
      toArenaSnapshot(snapshot, new KnockdownLengths(), [], [], undefined, undefined, undefined)
        .targetId;
    expect(ring(targeted)).toBe("foe");
    // The server took `{ kind: "target", targetSessionId: null }`.
    expect(ring(match([player("me", 0), foe]))).toBeUndefined();
  });

  it("keeps an attack skill's arrow the bow's sprite, no spell, and passes its skill on (#5472)", () => {
    const ranger = { ...player("me", 0), weaponId: "longbow" };
    const shot = {
      id: 3,
      attackerId: "me",
      skillId: undefined,
      attackSkillId: "ranger.power-shot",
      from: { x: 0, y: 0 },
      to: { x: 100, y: 0 },
      fromLayer: 0,
      toLayer: 0,
      launchedAt: 0,
      flightSeconds: 0.5,
    };
    const arena = toArenaSnapshot(
      { ...match([ranger]), projectiles: [shot] },
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(
      arena.projectiles.map(({ attackSkillId, sprite, spell }) => ({
        attackSkillId,
        sprite,
        spell,
      })),
    ).toEqual([{ attackSkillId: "ranger.power-shot", sprite: "arrow", spell: false }]);
  });

  it("carries a player's primary and secondary profession to its figure (#4175)", () => {
    const arena = toArenaSnapshot(
      match([
        { ...player("mo", 0), primaryProfession: "monk", secondaryProfession: "elementalist" },
        player("bare", 0),
      ]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(
      arena.actors.map((actor) => [actor.id, actor.profession, actor.secondaryProfession]),
    ).toEqual([
      ["mo", "monk", "elementalist"],
      ["bare", undefined, undefined],
    ]);
  });

  it("draws a watcher's team 1 in the ally colour and team 2 in the enemy one (#480)", () => {
    const arena = toArenaSnapshot(
      { ...match([player("a", 0), { ...player("b", 0), team: 1 }]), selfSessionId: "watcher" },
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.id, actor.team])).toEqual([
      ["a", "ally"],
      ["b", "enemy"],
    ]);
  });

  it("keeps a knockdown's length, the most time left seen, until it ends (#4286)", () => {
    const knockdowns = new KnockdownLengths();
    const seen = (left: number) =>
      toArenaSnapshot(
        match([player("kd", left)]),
        knockdowns,
        [],
        [],
        undefined,
        undefined,
        undefined,
      ).actors[0];
    expect(seen(2)).toMatchObject({ knockdownRemaining: 2, knockdownTotal: 2 });
    expect(seen(1.5)).toMatchObject({ knockdownRemaining: 1.5, knockdownTotal: 2 });
    expect(seen(0.5)).toMatchObject({ knockdownRemaining: 0.5, knockdownTotal: 2 });
    expect(seen(0)).toMatchObject({ knockedDown: false, knockdownRemaining: 0, knockdownTotal: 0 });
    // A new knockdown starts over.
    expect(seen(1)).toMatchObject({ knockdownRemaining: 1, knockdownTotal: 1 });
  });

  it("forgets a body that left while down, so its next knockdown falls again (#4286)", () => {
    const knockdowns = new KnockdownLengths();
    const seen = (players: readonly PlayerSnapshot[]) =>
      toArenaSnapshot(match(players), knockdowns, [], [], undefined, undefined, undefined).actors;
    seen([player("me", 0), player("kd", 3)]);
    seen([player("me", 0)]);
    expect(seen([player("me", 0), player("kd", 1)])[1]).toMatchObject({
      knockdownRemaining: 1,
      knockdownTotal: 1,
    });
  });

  it("keeps each view's knockdowns apart (#4286)", () => {
    const menu = new KnockdownLengths();
    toArenaSnapshot(match([player("kd", 3)]), menu, [], [], undefined, undefined, undefined);
    const arena = toArenaSnapshot(
      match([player("kd", 1)]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors[0]).toMatchObject({ knockdownRemaining: 1, knockdownTotal: 1 });
  });

  it("lays a body down while its knockdown lasts, and stands it up at 0 (#545)", () => {
    const arena = toArenaSnapshot(
      match([player("me", 0), player("down", 2.5)]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.id, actor.knockedDown])).toEqual([
      ["me", false],
      ["down", true],
    ]);
  });

  it("draws a creature smaller than a player, at the ruleset's radii (#1052)", () => {
    const minion: PlayerSnapshot = {
      ...player("me/c1", 0),
      creature: {
        ownerId: "me",
        kind: "minion",
        look: "bone-minion",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    };
    const arena = toArenaSnapshot(
      match([player("me", 0), minion]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => actor.radius)).toEqual([
      MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius,
      MINIMAL_GW_INSPIRED_PVP_V1.collision.creatureRadius,
    ]);
    expect([ACTOR_RADIUS, CREATURE_RADIUS]).toEqual([
      MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius,
      MINIMAL_GW_INSPIRED_PVP_V1.collision.creatureRadius,
    ]);
  });

  it("gives each creature its look, and a player none (#1162)", () => {
    const creatures = CREATURE_LOOKS.map((look, i): PlayerSnapshot => ({
      ...player(`me/c${String(i + 1)}`, 0),
      creature: {
        ownerId: "me",
        kind:
          look === "beast"
            ? "pet"
            : look === "nature-spirit" || look === "binding-spirit"
              ? "spirit"
              : "minion",
        look,
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    }));
    const arena = toArenaSnapshot(
      match([player("me", 0), ...creatures]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => actor.creatureLook)).toEqual([undefined, ...CREATURE_LOOKS]);
  });

  it("picks a creature within its drawn radius: a Guild Lord 13 away, a pet not (#2047)", () => {
    const creature = (sessionId: string, look: "beast" | "guild-lord"): PlayerSnapshot => ({
      ...player(sessionId, 0),
      x: 0,
      y: 0,
      creature: {
        ownerId: "me",
        kind: look === "beast" ? "pet" : "minion",
        look,
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    });
    const pick = (look: "beast" | "guild-lord"): string | undefined =>
      actorAtPoint(
        atRest(
          toArenaSnapshot(
            match([creature("it", look)]),
            new KnockdownLengths(),
            [],
            [],
            undefined,
            undefined,
            undefined,
          ),
        ),
        {
          x: 13,
          y: 0,
        },
      )?.id;
    expect(pick("guild-lord")).toBe("it");
    expect(pick("beast")).toBeUndefined();
  });

  it("arms a guard with a spear and shield, and leaves a pet unarmed (#2047)", () => {
    const arena = toArenaSnapshot(
      match(
        (["guard", "beast"] as const).map((look, i): PlayerSnapshot => ({
          ...player(`c${String(i)}`, 0),
          creature: {
            ownerId: "me",
            kind: look === "beast" ? "pet" : "minion",
            look,
            mode: null,
            armedAttack: null,
            leaderId: null,
            auraRadius: null,
            skillId: null,
          },
        })),
      ),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.weaponId, actor.offhandId])).toEqual([
      ["spear", "shield"],
      [undefined, undefined],
    ]);
  });

  it("marks a body enchanted, in a stance or hexed by its statuses, and a corpse never (#1117, #3226)", () => {
    const status = (id: StatusId): StatusSnapshot => ({
      id,
      endsAt: 10,
      durationSeconds: 10,
      casterId: "me",
    });
    const enchanted = { ...player("enchanted", 0), statuses: [status("armor-boost")] };
    const stanced = { ...player("stanced", 0), statuses: [status("natural-stride")] };
    const hexed = { ...player("hexed", 0), statuses: [status("backfire")] };
    const dead = {
      ...player("dead", 0),
      dead: true,
      statuses: [status("armor-boost"), status("natural-stride"), status("backfire")],
    };
    const arena = toArenaSnapshot(
      match([enchanted, stanced, hexed, dead]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(
      arena.actors.map((actor) => [actor.id, actor.enchanted, actor.stanced, actor.hexed]),
    ).toEqual([
      ["enchanted", true, false, false],
      ["stanced", false, true, false],
      ["hexed", false, false, true],
      ["dead", false, false, false],
    ]);
  });

  it("draws a body in a form 1.35× in an ash cape, clicked as before, and a corpse never (#3229)", () => {
    const avatar: StatusSnapshot = {
      id: "avatar-of-grenth",
      endsAt: 10,
      durationSeconds: 10,
      casterId: "me",
    };
    const cape = {
      main: "a078e0",
      trim: "f2f2f2",
      emblemColours: ["f2f2f2", "e6c04a"],
      emblem: packEmblem([0, 1, 2]),
    } as const;
    const formed = {
      ...player("formed", 0),
      x: 0,
      y: 0,
      guildCape: cape,
      statuses: [avatar],
    };
    const dead = { ...player("dead", 0), dead: true, guildCape: cape, statuses: [avatar] };
    const arena = toArenaSnapshot(
      match([formed, dead]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    const [body, corpse] = arena.actors;
    expect(body?.formed).toBe(true);
    expect(body?.radius).toBeCloseTo(ACTOR_RADIUS * 1.35, 9);
    expect(body?.cape?.emblem).toBe(cape.emblem);
    expect(body?.cape?.main).not.toBe(0xa078e0);
    expect(corpse?.formed).toBe(false);
    expect(corpse?.radius).toBe(ACTOR_RADIUS);
    expect(corpse?.cape?.main).toBe(0xa078e0);
    // Targeted by the body it collides as, not the bigger one drawn.
    const inside = { x: ACTOR_RADIUS - 1, y: 0 };
    const drawnOnly = { x: ACTOR_RADIUS * 1.2, y: 0 };
    const solo = atRest(
      toArenaSnapshot(
        match([formed]),
        new KnockdownLengths(),
        [],
        [],
        undefined,
        undefined,
        undefined,
      ),
    );
    expect(actorAtPoint(solo, inside)?.id).toBe("formed");
    expect(actorAtPoint(solo, drawnOnly)).toBeUndefined();
    // Its name-and-body column ends at the same body, not the drawn one.
    const tag = { left: -5, top: -60, right: 5, bottom: -40 };
    const tagBoxes = new Map([["formed", tag]]);
    expect(actorAtPoint(solo, { x: 0, y: ACTOR_RADIUS - 1 }, tagBoxes)?.id).toBe("formed");
    expect(actorAtPoint(solo, { x: 0, y: ACTOR_RADIUS * 1.2 }, tagBoxes)).toBeUndefined();
    expect(actorAtPoint(solo, { x: ACTOR_RADIUS * 1.2, y: -50 }, tagBoxes)).toBeUndefined();
  });

  it("shimmers a body while it is invulnerable, and not at 0 or as a corpse (#1233)", () => {
    const raised = { ...player("raised", 0), invulnerableSeconds: 4.2 };
    const dead = { ...player("dead", 0), invulnerableSeconds: 4.2, dead: true };
    const arena = toArenaSnapshot(
      match([player("me", 0), raised, dead]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.id, actor.invulnerable])).toEqual([
      ["me", false],
      ["raised", true],
      ["dead", false],
    ]);
  });

  it("cues a burning body's flames, and a corpse's never (#1138)", () => {
    const burning: StatusSnapshot = {
      id: "burning",
      endsAt: 10,
      durationSeconds: 10,
      casterId: "me",
    };
    const alive = { ...player("alive", 0), statuses: [burning] };
    const dead = { ...player("dead", 0), dead: true, statuses: [burning] };
    const arena = toArenaSnapshot(
      match([alive, dead]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.id, actor.conditionCues])).toEqual([
      ["alive", ["burning"]],
      ["dead", []],
    ]);
  });

  it("badges a cast bar with the casting skill's type, and nothing else (#1125)", () => {
    const casting = (id: string, skillId: string, castTotal: number): PlayerSnapshot => ({
      ...player(id, 0),
      castingSkillId: skillId,
      castRemaining: castTotal / 2,
      castTotal,
    });
    const arena = toArenaSnapshot(
      match([
        casting("hex", "mesmer.empathy", 2),
        casting("instant", "mesmer.empathy", 0),
        casting("unknown", "nobody.no-such-skill", 2),
        player("idle", 0),
      ]),
      new KnockdownLengths(),
      [],
      [],
      undefined,
      undefined,
      undefined,
    );
    expect(arena.actors.map((actor) => [actor.id, actor.castType])).toEqual([
      ["hex", "hex"],
      ["instant", undefined],
      ["unknown", undefined],
      ["idle", undefined],
    ]);
  });
});

describe("gateWalls (#2691, #3061)", () => {
  const door = { kind: "rect", x: 244, y: 680, width: 16, height: 80 } as const;
  const stub = { kind: "rect", x: 244, y: 636, width: 16, height: 44, layer: 1 } as const;
  const blocking = gateWalls(
    [{ wall: door, blocks: "all", opener: { kind: "switch" } }],
    [1],
    ["secret"],
    [stub],
    [],
    [],
  );

  it("adds a shut gate as a door on its own layer, which blocks as a wall", () => {
    const { walls, segments } = blocking([false], []);
    expect(walls).toEqual([stub, { ...door, layer: 1, door: true, look: "secret" }]);
    expect(walls.filter(isDoor)).toHaveLength(1);
    expect(segments).toHaveLength(4);
  });

  it("leaves an open gate out of what blocks", () => {
    expect(blocking([true], [])).toEqual({ walls: [stub], segments: [] });
  });
});

describe("switchedStructure (#3068)", () => {
  const footprint = { kind: "rect", x: 0, y: 0, width: 100, height: 40 } as const;
  const fixed: MapDeck = { layer: 2, footprint, look: "platform", switched: null };
  const bridge: MapDeck = {
    layer: 2,
    footprint,
    look: "bridge-plank",
    switched: { at: 0, whenDown: "fall", hinge: null, afterCrossings: null, up: true, cracks: 0 },
  };
  const floor: MapDeck = {
    ...bridge,
    switched: { at: 1, whenDown: "fall", hinge: null, afterCrossings: 3, up: true, cracks: 0 },
  };
  const standing = switchedStructure({
    ...FLAT_STRUCTURE,
    layerCount: 3,
    decks: [fixed, bridge, floor],
  });

  it("moves a deck that is down out of the decks, and cracks a floor as the snapshot says", () => {
    const structure = standing([
      { up: false, cracks: 0 },
      { up: true, cracks: 2 },
    ]);
    expect(structure.decks.map(({ switched }) => switched?.cracks)).toEqual([undefined, 2]);
    expect(structure.downDecks.map(({ switched }) => switched?.at)).toEqual([0]);
  });

  it("hands back the very same structure while nothing changes, so the map is not redrawn", () => {
    const states = [
      { up: true, cracks: 0 },
      { up: true, cracks: 1 },
    ];
    expect(standing(states)).toBe(standing([...states]));
    expect(standing(states)).not.toBe(standing([states[0] ?? { up: true, cracks: 0 }]));
  });
});

describe("startingArena (#4462)", () => {
  const door = { kind: "rect", x: 244, y: 680, width: 16, height: 80 } as const;
  const gate = { wall: door, blocks: "all", opener: { kind: "switch" } } as const;
  const blocking = gateWalls([gate], [0], ["door"], [], [], []);
  const footprint = { kind: "rect", x: 0, y: 0, width: 100, height: 40 } as const;
  const switched = { whenDown: "fall", hinge: null, afterCrossings: null, cracks: 0 } as const;
  const up: MapDeck = {
    layer: 2,
    footprint,
    look: "bridge-plank",
    switched: { ...switched, at: 1, up: true },
  };
  const down: MapDeck = { ...up, switched: { ...switched, at: 0, up: false } };
  const structure = { ...FLAT_STRUCTURE, layerCount: 3, decks: [up], downDecks: [down] };
  const standing = switchedStructure(structure);
  const map = { gates: [gate], breakables: [], teleports: [] };

  it("builds on the very walls and structure the match's first snapshot brings, so nothing builds twice", () => {
    const arena = startingArena(map, [], structure, blocking, standing);
    // As the host sends them at the start: the gate shut, the decks as they start.
    expect(arena.walls).toBe(blocking([false], []).walls);
    expect(arena.structure).toBe(
      standing([
        { up: false, cracks: 0 },
        { up: true, cracks: 0 },
      ]),
    );
    expect(arena.actors).toEqual([]);
  });
});

describe("sightDecks (#4836)", () => {
  it("is the map's decks and tunnels, less each switched deck that is down", () => {
    const map = fileMap("arena-long-hall");
    if (map === undefined) throw new Error("no arena-long-hall");
    const decks = sightDecks(map);
    const up = decks([
      { up: true, cracks: 0 },
      { up: true, cracks: 0 },
    ]);
    expect(up).toHaveLength(map.decks.length + map.tunnels.length);
    // The east dais fallen: the simulation's own list without it.
    const fallen = decks([
      { up: true, cracks: 0 },
      { up: false, cracks: 8 },
    ]);
    expect(fallen).toEqual(up.filter((_, at) => at !== 5));
    // The same standing, the same array: measured once per combination.
    expect(
      decks([
        { up: true, cracks: 3 },
        { up: true, cracks: 0 },
      ]),
    ).toBe(up);
  });

  it("is none on a map the client has no file for", () => {
    expect(sightDecks(undefined)([])).toEqual([]);
  });
});

describe("sightWalls (#4974)", () => {
  // The host's repro: a foe in range across the ground's wall, seen from the culvert's steps.
  it("gives a caster on Blackwater Ford's culvert steps none of the ground's walls", () => {
    const map = fileMap("blackwater-ford");
    const steps = map?.transitions.find(({ id }) => id === "west-culvert-south-steps");
    if (map === undefined || steps?.area.kind !== "rect") {
      throw new Error("no culvert steps on blackwater-ford");
    }
    const health = (map.breakables ?? []).map(({ health }) => health);
    // The culvert's gate open, as it would be with the foe seen through it.
    const byLayer = sightWalls(map)(
      map.gates.map(() => true),
      health,
    );
    const from = vec2(steps.area.x + steps.area.width / 2, steps.area.y + steps.area.height / 2);
    const to = vec2(from.x, 1250);
    expect(Vec.distance(from, to)).toBeLessThan(420);
    expect(steps.from).not.toBe(map.groundLayer);
    expect(hasLineOfSight(from, to, sightOn(byLayer, steps.from, []))).toBe(true);
    expect(hasLineOfSight(from, to, sightOn(byLayer, map.groundLayer, []))).toBe(false);
    // Shut, the culvert's gate stands on the steps' layer and does block.
    const shut = sightWalls(map)(
      map.gates.map(() => false),
      health,
    );
    expect(hasLineOfSight(from, to, sightOn(shut, steps.from, []))).toBe(false);
  });

  it("is measured once per standing of the gates and walls", () => {
    const map = fileMap("blackwater-ford");
    if (map === undefined) throw new Error("no blackwater-ford");
    const walls = sightWalls(map);
    const health = (map.breakables ?? []).map(({ health }) => health);
    expect(walls([], health)).toBe(walls([], health));
  });

  it("is none on a map the client has no file for", () => {
    expect(sightWalls(undefined)([], [])).toEqual([]);
  });
});

describe("groundBaked (#5814)", () => {
  /** A ground still baking, which the test fails or finishes, and whether its failure was said. */
  const baking = () => {
    let resolve = (): void => undefined;
    let reject = (_error: Error): void => undefined;
    const settled = new Promise<undefined>((yes, no) => {
      resolve = () => {
        yes(undefined);
      };
      reject = no;
    });
    const ground = { resolve, reject };
    const match = { left: false };
    const say = vi.fn();
    return { ground, match, say, baked: groundBaked(settled, () => match.left, say) };
  };

  it("says a failed bake in the match it failed in", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { ground, say, baked } = baking();
    ground.reject(new Error("no bake"));
    expect(await baked).toBe(false);
    expect(say).toHaveBeenCalledOnce();
    logged.mockRestore();
  });

  it("says nothing once the match was left while its ground baked", async () => {
    const { ground, match, say, baked } = baking();
    match.left = true;
    ground.reject(new Error("no bake"));
    expect(await baked).toBe(false);
    expect(say).not.toHaveBeenCalled();
  });

  it("is in once it baked, with nothing said", async () => {
    const { ground, say, baked } = baking();
    ground.resolve();
    expect(await baked).toBe(true);
    expect(say).not.toHaveBeenCalled();
  });
});
