import { describe, expect, it } from "vitest";
import { vec2, type Vec2 } from "@vibewars/game-core";
import { ELEVATION_STEP } from "@vibewars/game-maps/schema";
import type { MatchSnapshot, PlayerSnapshot } from "@vibewars/game-session";

import {
  EMPTY_SNAPSHOT,
  type ArenaSnapshot,
  type RenderableActor,
} from "../render/arena-snapshot.js";
import { atRest } from "../render/pick.test-support.js";
import { createDoubleClick } from "./double-click.js";
import {
  calledTargetIntent,
  callTargetCall,
  longPressIntents,
  middleClickAction,
  pingCall,
  primaryClickIntents,
  secondaryClickIntents,
  tapIntents,
  followPick,
} from "./mouse-intents.js";

function player(sessionId: string, team: number, x: number): PlayerSnapshot {
  return {
    sessionId,
    name: sessionId,
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x,
    y: 0,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 500,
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
    team,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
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

const MATCH: MatchSnapshot = {
  selfSessionId: "me",
  players: [player("me", 0, 0), player("ally", 0, 100), player("foe", 1, 200)],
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

function body(id: string, x: number, team: RenderableActor["team"]): RenderableActor {
  return {
    id,
    name: id,
    nameLead: undefined,
    guildTag: undefined,
    heroRank: 0,
    signet: undefined,
    cosmetics: {},
    cape: undefined,
    bot: false,
    position: vec2(x, 0),
    facing: 0,
    layer: 0,
    weaponId: undefined,
    swingElapsed: 0,
    swingTotal: 0,
    attackCast: undefined,
    spellCast: undefined,
    offhandId: undefined,
    profession: undefined,
    secondaryProfession: undefined,
    creatureLook: undefined,
    auraRadius: undefined,
    creatureSkillId: undefined,
    radius: 14,
    team,
    health: 500,
    maxHealth: 500,
    healthPips: 0,
    ownerId: undefined,
    dead: false,
    exploited: false,
    knockedDown: false,
    knockdownRemaining: 0,
    knockdownTotal: 0,
    castProgress: undefined,
    castType: undefined,
    castSkillId: undefined,
    statuses: [],
    enchanted: false,
    stanced: false,
    hexed: false,
    formed: false,
    cursed: false,
    invulnerable: false,
    teleportReadyAt: 0,
    conditionCues: [],
  };
}

const ARENA: ArenaSnapshot = atRest({
  ...EMPTY_SNAPSHOT,
  actors: [body("me", 0, "self"), body("ally", 100, "ally"), body("foe", 200, "enemy")],
});

/** A flag at (0, 300) and the flag stand at (500, 300). */
const FLAGGED: ArenaSnapshot = atRest({
  ...ARENA,
  flags: [
    {
      id: "flag/0",
      kind: "flag",
      team: "ally",
      position: vec2(0, 300),
      layer: 0,
      spot: { place: "home" },
    },
  ],
  stand: { id: "flag-stand", position: vec2(500, 300), layer: 0, holder: undefined, held: 0 },
});

/** You stand on the flag stand. */
const ON_STAND: ArenaSnapshot = atRest({
  ...ARENA,
  stand: { id: "flag-stand", position: vec2(0, 0), layer: 0, holder: undefined, held: 0 },
});

describe("secondaryClickIntents", () => {
  it("targets the enemy under the pointer", () => {
    expect(secondaryClickIntents(MATCH, ARENA, vec2(202, 3), false)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });

  it("only targets an enemy on a double right click, and never attacks (#4745)", () => {
    secondaryClickIntents(MATCH, ARENA, vec2(200, 0), false);
    expect(secondaryClickIntents(MATCH, ARENA, vec2(200, 0), false)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });

  it("targets a flag lying on the ground, and the flag stand (#1225)", () => {
    expect(secondaryClickIntents(MATCH, FLAGGED, vec2(5, 290), false)).toEqual([
      { kind: "target", targetSessionId: "flag/0" },
    ]);
    expect(secondaryClickIntents(MATCH, FLAGGED, vec2(520, 310), false)).toEqual([
      { kind: "target", targetSessionId: "flag-stand" },
    ]);
  });

  it("targets the stand or a flag under your own body, not yourself (#1299)", () => {
    const arena: ArenaSnapshot = atRest({
      ...ARENA,
      flags: [
        {
          id: "flag/0",
          kind: "flag",
          team: "ally",
          position: vec2(0, 0),
          layer: 0,
          spot: { place: "home" },
        },
      ],
      stand: { id: "flag-stand", position: vec2(200, 0), layer: 0, holder: undefined, held: 0 },
    });
    expect(secondaryClickIntents(MATCH, arena, vec2(0, 0), false)).toEqual([
      { kind: "target", targetSessionId: "flag/0" },
    ]);
    expect(secondaryClickIntents(MATCH, ON_STAND, vec2(0, 0), false)).toEqual([
      { kind: "target", targetSessionId: "flag-stand" },
    ]);
  });

  it("targets a foe standing on the stand, not the stand (#1299)", () => {
    const arena: ArenaSnapshot = atRest({
      ...ARENA,
      stand: { id: "flag-stand", position: vec2(200, 0), layer: 0, holder: undefined, held: 0 },
    });
    expect(secondaryClickIntents(MATCH, arena, vec2(200, 0), false)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });

  it("targets yourself with no flag object under you", () => {
    expect(secondaryClickIntents(MATCH, ARENA, vec2(0, 0), false)).toEqual([
      { kind: "target", targetSessionId: "me" },
    ]);
  });

  it("sends nothing for the ground", () => {
    expect(secondaryClickIntents(MATCH, ARENA, vec2(150, 80), false)).toEqual([]);
  });
});

describe("a double left click (#4745)", () => {
  /** Two left clicks at `world`, 200 ms apart: what the second sends. */
  const twice = (arena: ArenaSnapshot, world: Vec2, match: MatchSnapshot = MATCH) => {
    const double = createDoubleClick();
    primaryClickIntents(match, arena, world, false, false, double, 0);
    return primaryClickIntents(match, arena, world, false, false, double, 200);
  };

  it("only walks on one left click on a foe", () => {
    expect(
      primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, false, createDoubleClick(), 0),
    ).toEqual([{ kind: "walk-to", layer: 0, x: 200, y: 0 }]);
  });

  it("targets and attacks a foe", () => {
    expect(twice(ARENA, vec2(200, 0))).toEqual([
      { kind: "target", targetSessionId: "foe" },
      { kind: "attack", targetId: "foe" },
    ]);
  });

  it("only targets an ally", () => {
    expect(twice(ARENA, vec2(100, 0))).toEqual([{ kind: "target", targetSessionId: "ally" }]);
  });

  it("targets a flag and walks to it, as Space does (#1225)", () => {
    expect(twice(FLAGGED, vec2(5, 290))).toEqual([
      { kind: "target", targetSessionId: "flag/0" },
      { kind: "attack", targetId: "flag/0" },
    ]);
  });

  it("targets the stand under your own body and walks to it (#1299)", () => {
    expect(twice(ON_STAND, vec2(0, 0))).toEqual([
      { kind: "target", targetSessionId: "flag-stand" },
      { kind: "attack", targetId: "flag-stand" },
    ]);
  });

  it("targets a switch and walks to it to throw it (#3025)", () => {
    const arena = atRest({
      ...ARENA,
      switches: [
        {
          id: "switch-west",
          mark: "west",
          position: vec2(150, 300),
          layer: 0,
          up: true,
          targets: [],
        },
      ],
    });
    expect(twice(arena, vec2(150, 300))).toEqual([
      { kind: "target", targetSessionId: "switch-west" },
      { kind: "attack", targetId: "switch-west" },
    ]);
  });

  it("tells your Ghostly Hero to follow or stay (#1377)", () => {
    const match: MatchSnapshot = {
      ...MATCH,
      players: [...MATCH.players, player("ghost/0", 0, 300)],
    };
    const arena = atRest({ ...ARENA, actors: [...ARENA.actors, body("ghost/0", 300, "ally")] });
    expect(twice(arena, vec2(300, 0), match)).toEqual([
      { kind: "target", targetSessionId: "ghost/0" },
      { kind: "attack", targetId: "ghost/0" },
    ]);
  });

  it("walks when the clicks fall on a foe and then the ground, and a click there breaks a double", () => {
    const double = createDoubleClick();
    primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, false, double, 0);
    expect(primaryClickIntents(MATCH, ARENA, vec2(150, 80), false, false, double, 100)).toEqual([
      { kind: "walk-to", layer: 0, x: 150, y: 80 },
    ]);
    expect(primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, false, double, 200)).toEqual([
      { kind: "walk-to", layer: 0, x: 200, y: 0 },
    ]);
  });

  it("attacks the foe when the camera moved it from under the cursor between the clicks", () => {
    // The first click's walk scrolls the follow camera: the second press,
    // on the same screen spot, lands on the ground.
    const double = createDoubleClick();
    const spot = vec2(400, 300);
    primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, false, double, 0, spot);
    expect(
      primaryClickIntents(MATCH, ARENA, vec2(150, 80), false, false, double, 200, vec2(402, 301)),
    ).toEqual([
      { kind: "target", targetSessionId: "foe" },
      { kind: "attack", targetId: "foe" },
    ]);
  });

  it("only walks with Alt held (#2831)", () => {
    const double = createDoubleClick();
    primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, true, double, 0);
    expect(primaryClickIntents(MATCH, ARENA, vec2(200, 0), false, true, double, 200)).toEqual([
      { kind: "walk-to", layer: 0, x: 200, y: 0 },
    ]);
  });
});

describe("the one drawn on top wins a right click (#3634)", () => {
  // A deck over 100..200: what stands on it draws one step up.
  const structure = {
    ...EMPTY_SNAPSHOT.structure,
    layerCount: 2,
    decks: [
      {
        layer: 1,
        footprint: { kind: "rect", x: 100, y: 100, width: 100, height: 100 } as const,
        look: "platform" as const,
        switched: null,
      },
    ],
  };
  const lever = (layer: number, y: number) => ({
    id: "switch-west",
    mark: "west",
    position: vec2(150, y),
    layer,
    up: true,
    targets: [],
  });
  const foe = (layer: number, y: number): RenderableActor => ({
    ...body("foe", 150, "enemy"),
    layer,
    position: vec2(150, y),
  });
  const drawnAt = vec2(150, 120);

  it("a lever on the deck, drawn over a foe below it", () => {
    const arena = atRest({
      ...ARENA,
      structure,
      actors: [foe(0, 120)],
      switches: [lever(1, 120 + ELEVATION_STEP)],
    });
    expect(secondaryClickIntents(MATCH, arena, drawnAt, false)).toEqual([
      { kind: "target", targetSessionId: "switch-west" },
    ]);
  });

  it("a foe on the deck, drawn over a lever below it", () => {
    const arena = atRest({
      ...ARENA,
      structure,
      actors: [foe(1, 120 + ELEVATION_STEP)],
      switches: [lever(0, 120)],
    });
    expect(secondaryClickIntents(MATCH, arena, drawnAt, false)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });
});

describe("middleClickAction (#443)", () => {
  const dead = (id: string): MatchSnapshot => ({
    ...MATCH,
    players: MATCH.players.map((p) => (p.sessionId === id ? { ...p, dead: true } : p)),
  });

  it("calls a living foe, and pings a living ally's point and the ground (#1055)", () => {
    expect(middleClickAction(MATCH, ARENA, vec2(201, 2), false)).toEqual({
      kind: "call",
      call: { kind: "target", targetId: "foe" },
    });
    expect(middleClickAction(MATCH, ARENA, vec2(101, 2), false)).toEqual({
      kind: "call",
      call: { kind: "ping", x: 101, y: 2 },
    });
    expect(middleClickAction(MATCH, ARENA, vec2(150, 60), false)).toEqual({
      kind: "call",
      call: { kind: "ping", x: 150, y: 60 },
    });
  });

  it("does nothing on yourself, on a corpse, or while you are dead", () => {
    expect(middleClickAction(MATCH, ARENA, vec2(0, 0), false)).toEqual({ kind: "none" });
    expect(middleClickAction(dead("foe"), ARENA, vec2(200, 0), false)).toEqual({ kind: "none" });
    expect(middleClickAction(dead("me"), ARENA, vec2(150, 60), false)).toEqual({ kind: "none" });
  });
});

describe("clicks with Show names held (#2738)", () => {
  // The foe's name tag, 40 wide, above its body at (200, 0).
  const NAMED: ArenaSnapshot = atRest({
    ...ARENA,
    nameBoxes: new Map([["foe", { left: 180, top: -40, right: 220, bottom: -24 }]]),
  });
  const onFoeName = vec2(215, -30);

  it("targets a name on a right click", () => {
    expect(secondaryClickIntents(MATCH, NAMED, onFoeName, true)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });

  it("attacks on each click of a double left click, as on one (#4745)", () => {
    const double = createDoubleClick();
    for (const nowMs of [0, 200]) {
      expect(primaryClickIntents(MATCH, NAMED, onFoeName, true, false, double, nowMs)).toEqual([
        { kind: "target", targetSessionId: "foe" },
        { kind: "attack", targetId: "foe" },
      ]);
    }
  });

  it("reaches a name only while held", () => {
    expect(secondaryClickIntents(MATCH, NAMED, onFoeName, false)).toEqual([]);
  });

  it("targets and attacks a foe on one left click on its body or name, and does not walk", () => {
    expect(
      primaryClickIntents(MATCH, NAMED, onFoeName, true, false, createDoubleClick(), 0),
    ).toEqual([
      { kind: "target", targetSessionId: "foe" },
      { kind: "attack", targetId: "foe" },
    ]);
    expect(
      primaryClickIntents(MATCH, NAMED, vec2(201, 2), true, false, createDoubleClick(), 0),
    ).toEqual([
      { kind: "target", targetSessionId: "foe" },
      { kind: "attack", targetId: "foe" },
    ]);
  });

  it("only targets an ally on a left click", () => {
    expect(
      primaryClickIntents(MATCH, NAMED, vec2(101, 2), true, false, createDoubleClick(), 0),
    ).toEqual([{ kind: "target", targetSessionId: "ally" }]);
  });

  it("walks on a left click on the ground, or on a name when not held", () => {
    expect(
      primaryClickIntents(MATCH, NAMED, vec2(150, 60), true, false, createDoubleClick(), 0),
    ).toEqual([{ kind: "walk-to", layer: 0, x: 150, y: 60 }]);
    expect(
      primaryClickIntents(MATCH, NAMED, onFoeName, false, false, createDoubleClick(), 0),
    ).toEqual([{ kind: "walk-to", layer: 0, x: 215, y: -30 }]);
  });

  it("walks to the deck drawn at the click, and under it with Alt (#2831)", () => {
    const deck = { kind: "rect", x: 100, y: 100, width: 100, height: 100 } as const;
    const structure = {
      layerCount: 2,
      biome: "hall" as const,
      ascentAct: null,
      bounds: { kind: "rect" as const },
      ground: 0,
      pits: [],
      tunnels: [],
      dropOffs: [],
      downDecks: [],
      overhangs: [],
      decor: [],
      decks: [{ layer: 1, footprint: deck, look: "platform" as const, switched: null }],
      transitions: [],
      water: [],
      zones: [],
    };
    const layered = { ...NAMED, actors: [], structure };
    expect(
      primaryClickIntents(
        MATCH,
        layered,
        vec2(150, 150 - ELEVATION_STEP),
        false,
        false,
        createDoubleClick(),
        0,
      ),
    ).toEqual([{ kind: "walk-to", layer: 1, x: 150, y: 150 }]);
    expect(
      primaryClickIntents(
        MATCH,
        layered,
        vec2(150, 150 - ELEVATION_STEP),
        false,
        true,
        createDoubleClick(),
        0,
      ),
    ).toEqual([{ kind: "walk-to", layer: 0, x: 150, y: 150 - ELEVATION_STEP }]);
    // A long-press is the touch Alt+click (#3878).
    expect(longPressIntents(layered, vec2(150, 150 - ELEVATION_STEP))).toEqual(
      primaryClickIntents(
        MATCH,
        layered,
        vec2(150, 150 - ELEVATION_STEP),
        false,
        true,
        createDoubleClick(),
        0,
      ),
    );
  });

  const CULVERT = {
    layerCount: 3,
    biome: "hall" as const,
    ascentAct: null,
    bounds: { kind: "rect" as const },
    ground: 1,
    pits: [],
    tunnels: [{ footprint: { kind: "rect" as const, x: 100, y: 0, width: 100, height: 400 } }],
    dropOffs: [],
    downDecks: [],
    overhangs: [],
    decor: [],
    decks: [
      {
        layer: 2,
        footprint: { kind: "rect" as const, x: 0, y: 100, width: 300, height: 100 },
        look: "platform" as const,
        switched: null,
      },
    ],
    transitions: [],
    water: [],
    zones: [],
  };

  it("walks into the tunnel under a deck's support with Alt (#3487)", () => {
    const structure = CULVERT;
    const walls = [{ kind: "rect" as const, x: 0, y: 50, width: 300, height: 150, layer: 1 }];
    const layered = { ...NAMED, actors: [], structure, walls };
    expect(
      primaryClickIntents(
        MATCH,
        layered,
        vec2(150, 150 - ELEVATION_STEP),
        false,
        true,
        createDoubleClick(),
        0,
      ),
    ).toEqual([{ kind: "walk-to", layer: 0, x: 150, y: 150 - 2 * ELEVATION_STEP }]);
  });

  it("stays in the tunnel with Alt from in it (#3546)", () => {
    const me = { ...body("me", 150, "self"), position: vec2(150, 300), layer: 0 };
    const layered = { ...NAMED, actors: [me], structure: CULVERT };
    const world = vec2(150, 300 + ELEVATION_STEP);
    const inTunnel = [{ kind: "walk-to", layer: 0, x: 150, y: 300 }];
    expect(
      primaryClickIntents(MATCH, layered, world, false, false, createDoubleClick(), 0),
    ).toEqual(inTunnel);
    expect(primaryClickIntents(MATCH, layered, world, false, true, createDoubleClick(), 0)).toEqual(
      inTunnel,
    );
  });

  it("calls a foe on a wheel click on its name", () => {
    expect(middleClickAction(MATCH, NAMED, onFoeName, true)).toEqual({
      kind: "call",
      call: { kind: "target", targetId: "foe" },
    });
    expect(middleClickAction(MATCH, NAMED, onFoeName, false)).toEqual({
      kind: "call",
      call: { kind: "ping", x: 215, y: -30 },
    });
  });
});

describe("the call keys (#443)", () => {
  const targeting = (targetId: string | undefined, selfDead = false): MatchSnapshot => ({
    ...MATCH,
    players: MATCH.players.map((p) =>
      p.sessionId === "me" ? { ...p, targetSessionId: targetId, dead: selfDead } : p,
    ),
  });

  it("calls your target when it is a living foe, and nothing else", () => {
    expect(callTargetCall(targeting("foe"), [])).toEqual({ kind: "target", targetId: "foe" });
    expect(callTargetCall(targeting("ally"), [])).toBeUndefined();
    expect(callTargetCall(targeting(undefined), [])).toBeUndefined();
    expect(callTargetCall(targeting("foe", true), [])).toBeUndefined();
  });

  it("calls your target when it is a standing breakable, not a fallen one (#4585)", () => {
    const breakables = [
      { id: "breakable-statue", health: 100 },
      { id: "breakable-rubble", health: 0 },
    ];
    expect(callTargetCall(targeting("breakable-statue"), breakables)).toEqual({
      kind: "target",
      targetId: "breakable-statue",
    });
    expect(callTargetCall(targeting("breakable-rubble"), breakables)).toBeUndefined();
    expect(callTargetCall(targeting("breakable-statue", true), breakables)).toBeUndefined();
    expect(callTargetCall(targeting("breakable-gone"), breakables)).toBeUndefined();
  });

  it("pings under the pointer while you are alive and it is on the arena", () => {
    expect(pingCall(MATCH, vec2(5, 6))).toEqual({ kind: "ping", x: 5, y: 6 });
    expect(pingCall(MATCH, undefined)).toBeUndefined();
    expect(pingCall(targeting(undefined, true), vec2(5, 6))).toBeUndefined();
  });

  it("targets the foe your team called, unless there is none or it is already yours", () => {
    const called = { target: { targetId: "foe", callerId: "ally" }, pings: [], strokes: [] };
    expect(calledTargetIntent(targeting(undefined), called)).toEqual({
      kind: "target",
      targetSessionId: "foe",
    });
    expect(calledTargetIntent(targeting("ally"), called)).toEqual({
      kind: "target",
      targetSessionId: "foe",
    });
    expect(calledTargetIntent(targeting("foe"), called)).toBeUndefined();
    expect(
      calledTargetIntent(targeting(undefined), { target: null, pings: [], strokes: [] }),
    ).toBeUndefined();
  });
});

describe("followPick (#6135)", () => {
  const seats = new Map([
    ["me", 0],
    ["foe", 1],
  ]);
  const named: ArenaSnapshot = {
    ...ARENA,
    nameBoxes: new Map([["foe", { left: 180, top: -40, right: 220, bottom: -24 }]]),
  };

  it("is whom the body or the name under the click belongs to", () => {
    expect(followPick(named, seats, vec2(200, 0))).toBe("foe");
    expect(followPick(named, seats, vec2(185, -30))).toBe("foe");
    expect(followPick(named, seats, vec2(0, 0))).toBe("me");
  });

  it("is no one on the ground, or on a body with no seat", () => {
    expect(followPick(named, seats, vec2(150, 80))).toBeUndefined();
    expect(followPick(named, seats, vec2(100, 0))).toBeUndefined();
  });
});

describe("tapIntents (#3781)", () => {
  /** 20 CSS px at a zoom of 1. */
  const SLOP = 20;

  it("walks on a tap on the ground", () => {
    expect(tapIntents(MATCH, ARENA, vec2(150, 80), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "walk-to", layer: 0, x: 150, y: 80 },
    ]);
  });

  it("targets a foe on a tap, without walking, and attacks it on a double tap", () => {
    const double = createDoubleClick();
    expect(tapIntents(MATCH, ARENA, vec2(200, 0), double, 0, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
    expect(tapIntents(MATCH, ARENA, vec2(200, 0), double, 300, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
      { kind: "attack", targetId: "foe" },
    ]);
  });

  it("is no double when the second tap is late or on the ground between", () => {
    const late = createDoubleClick();
    tapIntents(MATCH, ARENA, vec2(200, 0), late, 0, SLOP);
    expect(tapIntents(MATCH, ARENA, vec2(200, 0), late, 400, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
    const broken = createDoubleClick();
    tapIntents(MATCH, ARENA, vec2(200, 0), broken, 0, SLOP);
    tapIntents(MATCH, ARENA, vec2(150, 80), broken, 100, SLOP);
    expect(tapIntents(MATCH, ARENA, vec2(200, 0), broken, 200, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
  });

  it("falls through your own body to the stand under it, else walks", () => {
    const onStand: ArenaSnapshot = atRest({
      ...ARENA,
      stand: { id: "flag-stand", position: vec2(0, 0), layer: 0, holder: undefined, held: 0 },
    });
    expect(tapIntents(MATCH, onStand, vec2(0, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "target", targetSessionId: "flag-stand" },
    ]);
    expect(tapIntents(MATCH, ARENA, vec2(3, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "walk-to", layer: 0, x: 3, y: 0 },
    ]);
  });

  it("takes a body within the slop of a tap that hits nothing", () => {
    // The foe's edge is 14 from its centre: 30 away is 16 off it.
    expect(tapIntents(MATCH, ARENA, vec2(230, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
    expect(tapIntents(MATCH, ARENA, vec2(240, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "walk-to", layer: 0, x: 240, y: 0 },
    ]);
  });

  it("prefers the nearest in the slop, and an exact hit over any slop hit", () => {
    const close: ArenaSnapshot = atRest({
      ...ARENA,
      actors: [body("me", 0, "self"), body("ally", 230, "ally"), body("foe", 200, "enemy")],
    });
    // 213 is just inside the foe; 222 is 8 off the foe, 6 off the ally.
    expect(tapIntents(MATCH, close, vec2(213, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "target", targetSessionId: "foe" },
    ]);
    const apart: ArenaSnapshot = atRest({
      ...ARENA,
      actors: [body("me", 0, "self"), body("ally", 260, "ally"), body("foe", 200, "enemy")],
    });
    // 230 is 16 off the foe and 16 off the ally; 233 nearer the ally.
    expect(tapIntents(MATCH, apart, vec2(233, 0), createDoubleClick(), 0, SLOP)).toEqual([
      { kind: "target", targetSessionId: "ally" },
    ]);
  });
});

describe("longPressIntents (#3878)", () => {
  it("walks over a foe's body, and never targets it", () => {
    expect(longPressIntents(ARENA, vec2(200, 0))).toEqual([
      { kind: "walk-to", layer: 0, x: 200, y: 0 },
    ]);
  });
});
