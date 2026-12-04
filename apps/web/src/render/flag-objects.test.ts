import { describe, expect, it } from "vitest";
import {
  STAND_HOLD_SECONDS,
  vec2,
  type CapturePoint,
  type FlagField,
  type FlagState,
  type RelicField,
  type RelicState,
} from "@vibewars/game-core";
import type { PlayerSnapshot } from "@vibewars/game-session";
import type { Vec2 } from "@vibewars/game-core";

import {
  FLAG_PICK_RADIUS,
  STAND_RADIUS,
  renderableCapturePoints,
  hiddenSwitches,
  renderableGates,
  renderableSwitches,
  renderableTeleports,
  SWITCH_PICK_RADIUS,
  renderableBundles,
  renderableStand,
  renderableAltar,
  renderableShrines,
  recordFlag,
  recordStand,
  recordSwitch,
  type RenderableFlag,
  type RenderableStand,
  type RenderableSwitch,
} from "./flag-objects.js";
import { pickAt, type DrawnClickable } from "./pick.js";

/** What a right click picks among `flags` and `stand` drawn on the ground, a flag over the stand. */
function flagObjectAtPoint(
  flags: readonly RenderableFlag[],
  stand: RenderableStand | undefined,
  point: Vec2,
): string | undefined {
  const drawn: DrawnClickable[] = [];
  if (stand !== undefined) {
    recordStand(drawn, stand, 0, 0);
  }
  for (const flag of flags) {
    recordFlag(drawn, flag, 0, 1);
  }
  return pickAt(drawn, point)?.id;
}

/** What a right click picks among `switches` drawn on the ground. */
function switchAtPoint(switches: readonly RenderableSwitch[], point: Vec2): string | undefined {
  const drawn: DrawnClickable[] = [];
  for (const lever of switches) {
    recordSwitch(drawn, lever, 0, 0);
  }
  return pickAt(drawn, point)?.id;
}

/** The Guild Battle's flags as the arena draws and picks them (#1225). */

const FIELD: FlagField = {
  stand: vec2(1500, 1000),
  standLayer: 0,
  spawns: [
    { team: 0, position: vec2(560, 1000), layer: 0 },
    { team: 1, position: vec2(2440, 1000), layer: 0 },
  ],
};

const carrier = { sessionId: "x", x: 1200, y: 900, layer: 1 } as PlayerSnapshot;

/** The flags alone, as `renderableBundles` draws them on a map without relics. */
function renderableFlags(
  flags: readonly FlagState[],
  flagField: FlagField | undefined,
  players: readonly PlayerSnapshot[],
  selfTeam: number,
): RenderableFlag[] {
  return renderableBundles(
    { flags, flagField, relics: [], relicField: undefined },
    players,
    selfTeam,
  );
}

/** The relics alone, as `renderableBundles` draws them on a map without flags. */
function renderableRelics(
  relics: readonly RelicState[],
  relicField: RelicField | undefined,
  players: readonly PlayerSnapshot[],
  selfTeam: number,
): RenderableFlag[] {
  return renderableBundles(
    { flags: [], flagField: undefined, relics, relicField },
    players,
    selfTeam,
  );
}

describe("renderableBundles: flags", () => {
  it("draws each flag where it is, in its side's colour from your team", () => {
    const flags = renderableFlags(
      [
        { team: 0, place: { kind: "spawn" } },
        { team: 1, place: { kind: "carried", carrierId: "x" } },
      ],
      FIELD,
      [carrier],
      1,
    );
    expect(flags).toEqual([
      {
        id: "flag/0",
        kind: "flag",
        team: "enemy",
        position: vec2(560, 1000),
        layer: 0,
        spot: { place: "home" },
      },
      {
        id: "flag/1",
        kind: "flag",
        team: "ally",
        position: vec2(1200, 900),
        layer: 1,
        spot: { place: "carried", carrierId: "x" },
      },
    ]);
  });

  it("puts a planted flag on the stand, and one dropped where it lies", () => {
    const flags = renderableFlags(
      [
        { team: 0, place: { kind: "stand" } },
        { team: 1, place: { kind: "ground", position: vec2(10, 20), layer: 2 } },
      ],
      { ...FIELD, standLayer: 1 },
      [],
      0,
    );
    // Each on its own layer (#3634), so it is drawn and picked lifted.
    expect(flags.map((flag) => [flag.position, flag.layer, flag.spot])).toEqual([
      [FIELD.stand, 1, { place: "stand" }],
      [vec2(10, 20), 2, { place: "ground" }],
    ]);
  });

  it("keeps a third team's flag its own, never the foe's (#4387)", () => {
    const field: FlagField = {
      ...FIELD,
      spawns: [...FIELD.spawns, { team: 2, position: vec2(1500, 300), layer: 0 }],
    };
    const spawned = [0, 1, 2].map((team) => ({ team, place: { kind: "spawn" } as const }));
    expect(renderableFlags(spawned, field, [], 0).map((flag) => flag.team)).toEqual([
      "ally",
      "enemy",
      "third",
    ]);
  });

  it("draws nothing for a carrier not in the snapshot, nor on a map without a stand", () => {
    const carried = [{ team: 1, place: { kind: "carried", carrierId: "gone" } }] as const;
    expect(renderableFlags(carried, FIELD, [], 0)).toEqual([]);
    expect(renderableFlags([{ team: 0, place: { kind: "spawn" } }], undefined, [], 0)).toEqual([]);
  });
});

describe("renderableStand", () => {
  it("is neutral with nobody holding it, and its holder's side once held", () => {
    expect(
      renderableStand({ holder: undefined, heldSeconds: 0 }, FIELD, 0)?.holder,
    ).toBeUndefined();
    expect(renderableStand({ holder: 1, heldSeconds: 4 }, FIELD, 0)?.holder).toBe("enemy");
    expect(renderableStand({ holder: 1, heldSeconds: 4 }, FIELD, 1)?.holder).toBe("ally");
    expect(renderableStand({ holder: 2, heldSeconds: 4 }, FIELD, 0)?.holder).toBe("third");
    expect(renderableStand(undefined, undefined, 0)).toBeUndefined();
    expect(
      renderableStand({ holder: undefined, heldSeconds: 0 }, { ...FIELD, standLayer: 2 }, 0)?.layer,
    ).toBe(2);
  });

  it("fills toward the win, clamped to 0..1 (#4387)", () => {
    const held = (heldSeconds: number): number | undefined =>
      renderableStand({ holder: 0, heldSeconds }, FIELD, 0)?.held;
    expect(held(0)).toBe(0);
    expect(held(STAND_HOLD_SECONDS / 2)).toBe(0.5);
    expect(held(STAND_HOLD_SECONDS)).toBe(1);
    expect(held(STAND_HOLD_SECONDS + 7)).toBe(1);
    expect(held(-1)).toBe(0);
  });
});

describe("renderableAltar and renderableShrines (#4387)", () => {
  it("maps the altar's holder to its real team, on its layer, unlit for nobody", () => {
    const altar = (holder: number | undefined, selfTeam: number | undefined) =>
      renderableAltar(2, vec2(1100, 700), holder, selfTeam);
    expect(altar(undefined, 0)).toEqual({ position: vec2(1100, 700), layer: 2, holder: undefined });
    expect(altar(0, 0)?.holder).toBe("ally");
    expect(altar(1, 0)?.holder).toBe("enemy");
    expect(altar(2, 0)?.holder).toBe("third");
    // A spectator reads team 0 as theirs.
    expect(altar(1, undefined)?.holder).toBe("enemy");
    expect(renderableAltar(2, undefined, 0, 0)).toBeUndefined();
    expect(renderableAltar(undefined, vec2(5, 5), 0, 0)).toBeUndefined();
  });

  it("gives each team's shrine its real team, on its layer", () => {
    const shrines = renderableShrines(
      [0, 1, 2].map((team) => ({ team, position: vec2(team, 0), layer: team })),
      1,
    );
    expect(shrines).toEqual([
      { position: vec2(0, 0), layer: 0, team: "enemy" },
      { position: vec2(1, 0), layer: 1, team: "ally" },
      { position: vec2(2, 0), layer: 2, team: "third" },
    ]);
  });
});

describe("renderableBundles: relics (#1374)", () => {
  const RELICS: RelicField = {
    altar: vec2(1100, 700),
    altarLayer: 0,
    relicTarget: "altar",
    relicCarry: "own",
    onScore: "home",
    spawns: [
      { team: 0, position: vec2(110, 700), layer: 0 },
      { team: 1, position: vec2(2090, 700), layer: 0 },
    ],
  };

  it("draws each relic as a flag where it is, and a right click picks a lying one", () => {
    const relics = renderableRelics(
      [
        { team: 0, place: { kind: "ground", position: vec2(600, 400), layer: 0 } },
        { team: 1, place: { kind: "carried", carrierId: "x" } },
      ],
      RELICS,
      [carrier],
      0,
    );
    expect(relics).toEqual([
      {
        id: "relic/0",
        kind: "relic",
        team: "ally",
        position: vec2(600, 400),
        layer: 0,
        spot: { place: "ground" },
      },
      {
        id: "relic/1",
        kind: "relic",
        team: "enemy",
        position: vec2(1200, 900),
        layer: 1,
        spot: { place: "carried", carrierId: "x" },
      },
    ]);
    expect(flagObjectAtPoint(relics, undefined, vec2(605, 400))).toBe("relic/0");
    expect(renderableRelics([{ team: 0, place: { kind: "spawn" } }], undefined, [], 0)).toEqual([]);
  });

  it("leaves a relic resting on its altar to the altar's art (#4631)", () => {
    expect(
      renderableRelics(
        [{ team: 0, place: { kind: "altar" } }],
        { ...RELICS, onScore: "rest" },
        [],
        0,
      ),
    ).toEqual([]);
  });

  it("draws a map's flags and relics together, flags first (#4631)", () => {
    const drawn = renderableBundles(
      {
        flags: [{ team: 0, place: { kind: "spawn" } }],
        flagField: FIELD,
        relics: [{ team: 0, place: { kind: "spawn" } }],
        relicField: RELICS,
      },
      [],
      0,
    );
    expect(drawn.map(({ id }) => id)).toEqual(["flag/0", "relic/0"]);
  });
});

describe("flagObjectAtPoint", () => {
  const stand = renderableStand({ holder: 0, heldSeconds: 0 }, FIELD, 0);

  it("picks a flag lying near the point before the stand", () => {
    const flags = renderableFlags(
      [{ team: 0, place: { kind: "ground", position: vec2(1500, 1020), layer: 0 } }],
      FIELD,
      [],
      0,
    );
    expect(flagObjectAtPoint(flags, stand, vec2(1500, 1020 + FLAG_PICK_RADIUS - 1))).toBe("flag/0");
    expect(flagObjectAtPoint(flags, stand, vec2(1500 - STAND_RADIUS + 1, 1000))).toBe("flag-stand");
    expect(flagObjectAtPoint(flags, stand, vec2(1000, 1000))).toBeUndefined();
  });

  it("never picks a carried flag or one on the stand: the carrier and the stand are", () => {
    const flags = renderableFlags(
      [
        { team: 0, place: { kind: "stand" } },
        { team: 1, place: { kind: "carried", carrierId: "x" } },
      ],
      FIELD,
      [carrier],
      0,
    );
    expect(flagObjectAtPoint(flags, stand, vec2(1200, 900))).toBeUndefined();
    expect(flagObjectAtPoint(flags, stand, FIELD.stand)).toBe("flag-stand");
  });
});

describe("Capture Points' shrines as the arena draws them (#1378)", () => {
  const at = vec2(1100, 700);
  const point = (
    owner: number | null,
    capturer: number | null,
    progress: number,
    contested: number[] = [],
  ): CapturePoint => ({ position: at, layer: 0, owner, capturer, progress, contested });

  it("colours each by its owner's real team from yours, none for nobody's", () => {
    const points = renderableCapturePoints([point(1, 1, 1), point(null, null, 0)], 1);
    expect(points.map(({ owner }) => owner)).toEqual(["ally", undefined]);
    // A spectator reads team 0 as theirs, as the scoreboard does.
    expect(renderableCapturePoints([point(1, 1, 1)], undefined)[0]?.owner).toBe("enemy");
  });

  it("keeps a third team apart from the foe (#4385)", () => {
    const points = renderableCapturePoints(
      [point(2, 2, 1), point(1, 1, 1), point(null, 2, 0.4)],
      0,
    );
    expect(points.map(({ owner }) => owner)).toEqual(["third", "enemy", undefined]);
    expect(points[2]?.capture).toEqual({ team: "third", fraction: 0.4 });
  });

  it("says who is taking it only while it is part way", () => {
    const [draining, filling, held, untouched] = renderableCapturePoints(
      [point(0, 0, 0.25), point(null, 1, 0.6), point(0, 0, 1), point(null, null, 0)],
      0,
    );
    expect(draining).toMatchObject({ owner: "ally", capture: { team: "ally", fraction: 0.25 } });
    expect(filling).toMatchObject({ owner: undefined, capture: { team: "enemy", fraction: 0.6 } });
    expect(held?.capture).toBeUndefined();
    expect(untouched?.capture).toBeUndefined();
  });

  it("lists the teams that contest it, and none on a shrine one team holds", () => {
    const [tied, alone] = renderableCapturePoints(
      [point(null, null, 0, [0, 1, 2]), point(1, 1, 1)],
      1,
    );
    expect(tied?.contested).toEqual(["enemy", "ally", "third"]);
    expect(alone?.contested).toEqual([]);
  });
});

describe("renderableGates (#2691)", () => {
  const wall = { kind: "rect", x: 0, y: 0, width: 8, height: 90 } as const;
  const plate = { x: 50, y: 50 };

  it("says whose plate it is from your side, and whether its gate is open", () => {
    const gates = [
      { wall, blocks: "all", opener: { kind: "plate", plate, team: 1 } },
      { wall, blocks: "all", opener: { kind: "plate", plate, team: null } },
    ] as const;
    expect(
      renderableGates(gates, [0, 0], ["door", "door"], [true, false], 1).map(({ plate, open }) => ({
        team: plate?.team,
        open,
      })),
    ).toEqual([
      { team: "ally", open: true },
      { team: undefined, open: false },
    ]);
  });

  it("maps each plate's team through the side mapping, a third team its own (#4393)", () => {
    const gates = [
      { wall, blocks: "all", opener: { kind: "plate", plate, team: 0 } },
      { wall, blocks: "all", opener: { kind: "plate", plate, team: 1 } },
      { wall, blocks: "all", opener: { kind: "plate", plate, team: 2 } },
    ] as const;
    const teams = (self: number | undefined): unknown[] =>
      renderableGates(gates, [0, 0, 0], ["door", "door", "door"], [], self).map(
        ({ plate }) => plate?.team,
      );
    expect(teams(1)).toEqual(["enemy", "ally", "third"]);
    expect(teams(undefined)).toEqual(["ally", "enemy", "third"]);
  });

  it("draws a gate closed before the first snapshot says otherwise", () => {
    const gate = { wall, blocks: "all", opener: { kind: "plate", plate, team: null } } as const;
    expect(renderableGates([gate], [0], ["door"], [], 0)[0]?.open).toBe(false);
  });

  it("gives a switch's gate no plate (#3025), its wall's layer (#3061) and its look (#3068)", () => {
    expect(
      renderableGates(
        [{ wall, blocks: "all", opener: { kind: "switch" } }],
        [2],
        ["portcullis"],
        [true],
        0,
      ),
    ).toEqual([
      { plate: undefined, open: true, blocks: "all", wall, layer: 2, look: "portcullis" },
    ]);
  });
});

describe("renderableSwitches and switchAtPoint (#3025)", () => {
  const switches = [
    { id: "west", layer: 0, position: { x: 100, y: 100 } },
    { id: "east", layer: 1, position: { x: 400, y: 100 } },
  ];
  const NONE = { gates: [], teleports: [], decks: [], lifts: [] };

  it("targets each by its switch- id, up until a snapshot says thrown", () => {
    expect(renderableSwitches(switches, [false], [], NONE)).toEqual([
      {
        id: "switch-west",
        mark: "west",
        position: { x: 100, y: 100 },
        layer: 0,
        up: false,
        targets: [],
      },
      {
        id: "switch-east",
        mark: "east",
        position: { x: 400, y: 100 },
        layer: 1,
        up: true,
        targets: [],
      },
    ]);
  });

  it("leaves out a hidden one, and names it among the hidden (#4581)", () => {
    expect(renderableSwitches(switches, [null, true], [], NONE).map(({ id }) => id)).toEqual([
      "switch-east",
    ]);
    expect(hiddenSwitches(switches, [null, true])).toEqual(["switch-west"]);
    expect(hiddenSwitches(switches, [false, true])).toEqual([]);
  });

  it("says whether each target is open, on, up or high (#3236)", () => {
    const at = { position: { x: 0, y: 0 }, outline: [], layer: 0 };
    const [west] = renderableSwitches(
      switches,
      [],
      [
        [
          { ...at, id: "gate", kind: "portcullis", source: "gate", at: 1 },
          { ...at, id: "portal", kind: "portal", source: "teleport", at: 0 },
          { ...at, id: "bridge", kind: "bridge", source: "deck", at: 0 },
          { ...at, id: "lift", kind: "lift", source: "lift", at: 0 },
        ],
      ],
      {
        gates: [false, true],
        teleports: [false],
        decks: [{ up: true }],
        lifts: [{ phase: "sinking" }],
      },
    );
    expect(west?.targets.map(({ id, on }) => [id, on])).toEqual([
      ["gate", true],
      ["portal", false],
      ["bridge", true],
      ["lift", false],
    ]);
  });

  it("picks the switch under a click, and nothing beside it", () => {
    const drawn = renderableSwitches(switches, [], [], NONE);
    expect(switchAtPoint(drawn, { x: 105, y: 96 })).toBe("switch-west");
    expect(switchAtPoint(drawn, { x: 100, y: 100 + SWITCH_PICK_RADIUS + 1 })).toBeUndefined();
  });
});

describe("renderableTeleports (#3030)", () => {
  const area = {
    kind: "polygon" as const,
    points: [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 40 },
    ],
  };
  const teleports = [
    { id: "up", from: { layer: 0, area }, to: { layer: 1, position: { x: 500, y: 200 } } },
    { id: "down", from: { layer: 1, area }, to: { layer: 0, position: { x: 90, y: 90 } } },
  ];

  it("draws each entry and exit, on only where the snapshot says so", () => {
    expect(renderableTeleports(teleports, [true])).toEqual([
      {
        id: "up",
        from: { layer: 0, area: area.points },
        to: { layer: 1, position: { x: 500, y: 200 } },
        on: true,
        pair: 0,
      },
      {
        id: "down",
        from: { layer: 1, area: area.points },
        to: { layer: 0, position: { x: 90, y: 90 } },
        on: false,
        pair: 1,
      },
    ]);
  });

  it("gives each portal its place in the list as its pair, repeating past four (#4393)", () => {
    const many = Array.from({ length: 6 }, (_, at) => ({
      id: `t${String(at)}`,
      from: { layer: 0, area },
      to: { layer: 0, position: { x: 90, y: 90 } },
    }));
    expect(renderableTeleports(many, []).map(({ pair }) => pair)).toEqual([0, 1, 2, 3, 0, 1]);
  });
});
