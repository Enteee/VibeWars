import { afterEach, describe, expect, it, vi } from "vitest";

import { AREA_EARSHOT, RANGE_COMPASS, RANGE_SPELL, vec2 } from "@vibewars/game-core";
import { PING_SECONDS } from "@vibewars/game-session";

import {
  ACTOR_RADIUS,
  EMPTY_SNAPSHOT,
  FLAT_STRUCTURE,
  type ArenaSnapshot,
  type RenderableActor,
  teamColour,
} from "../render/arena-snapshot.js";
import type { RenderableCapturePoint } from "../render/flag-objects.js";
import { cssColour } from "./character-preview.js";
import {
  CAPTURE_BLINK_SECONDS,
  STROKE_BATCH_MS,
  capturePointStroke,
  compassReach,
  compassView,
  createCompass,
  createStrokeRecorder,
  isDrag,
  strokeAlpha,
  worldAt,
  type StrokeCall,
} from "./compass.js";

function actor(
  id: string,
  x: number,
  y: number,
  overrides: Partial<RenderableActor> = {},
): RenderableActor {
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
    position: vec2(x, y),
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
    radius: ACTOR_RADIUS,
    team: "ally",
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
    ...overrides,
  };
}

/** You at (1000, 1000); a 160 px compass is 80 px to its edge, 1700 units. */
const SIZE = 160;
const me = actor("me", 1000, 1000, { team: "self" });
const arena = (more: Partial<ArenaSnapshot>): ArenaSnapshot => ({
  ...EMPTY_SNAPSHOT,
  ...more,
  actors: [me, ...(more.actors ?? [])],
});

function shrine(
  position: RenderableCapturePoint["position"],
  owner: RenderableCapturePoint["owner"],
  capture?: RenderableCapturePoint["capture"],
): RenderableCapturePoint {
  return { position, layer: 0, owner, capture, contested: [] };
}

describe("compassView (#1056)", () => {
  it("puts you at the centre, a body 850 east at half radius on +x, north on -y", () => {
    const view = compassView(
      arena({
        actors: [actor("east", 1850, 1000, { team: "enemy" }), actor("north", 1000, 150)],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.dots).toEqual([
      { id: "me", x: 0, y: 0, kind: "self", targeted: false, called: false, small: false },
      { id: "east", x: 40, y: 0, kind: "foe", targeted: false, called: false, small: false },
      { id: "north", x: 0, y: -40, kind: "friend", targeted: false, called: false, small: false },
    ]);
  });

  it("leaves out bodies beyond its range and corpses, but keeps you dead", () => {
    const dots = (actors: RenderableActor[], self = me) =>
      compassView(
        { ...EMPTY_SNAPSHOT, actors: [self, ...actors] },
        "me",
        SIZE,
        RANGE_COMPASS,
      )?.dots.map((dot) => dot.id);
    expect(dots([actor("edge", 2700, 1000), actor("beyond", 2701, 1000)])).toEqual(["me", "edge"]);
    expect(dots([actor("corpse", 1100, 1000, { dead: true })])).toEqual(["me"]);
    expect(dots([], { ...me, dead: true })).toEqual(["me"]);
  });

  it("marks your target and the called foe", () => {
    const view = compassView(
      arena({
        actors: [actor("a", 1100, 1000, { team: "enemy" }), actor("b", 1200, 1000)],
        targetId: "b",
        calledId: "a",
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.dots.find((dot) => dot.id === "a")).toMatchObject({
      called: true,
      targeted: false,
    });
    expect(view?.dots.find((dot) => dot.id === "b")).toMatchObject({
      called: false,
      targeted: true,
    });
  });

  it("draws a creature's dot small, a player's not (#1052)", () => {
    const view = compassView(
      arena({
        actors: [
          actor("wolf", 1100, 1000, { team: "enemy", creatureLook: "beast", radius: 10 }),
          // NPCs are drawn bigger than a pet, and are still creatures (#2047).
          actor("priest", 1150, 1000, { team: "enemy", creatureLook: "priest", radius: 12 }),
          actor("horror", 1150, 1050, { team: "enemy", creatureLook: "bone-horror", radius: 11.5 }),
          actor("warrior", 1200, 1000, { team: "enemy" }),
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.dots.map((dot) => [dot.id, dot.small])).toEqual([
      ["me", false],
      ["wolf", true],
      ["priest", true],
      ["horror", true],
      ["warrior", false],
    ]);
  });

  it("rings earshot and cast range at their own distances", () => {
    const view = compassView(arena({}), "me", SIZE, RANGE_COMPASS);
    const scale = SIZE / 2 / 1700;
    expect(view?.scale).toBe(scale);
    expect(view?.rings).toEqual([
      { radius: AREA_EARSHOT * scale, kind: "earshot" },
      { radius: RANGE_SPELL * scale, kind: "cast" },
    ]);
  });

  it("shows pings in range with their age", () => {
    const view = compassView(
      arena({
        pings: [
          { id: 1, position: vec2(1000, 1850), remaining: PING_SECONDS / 2 },
          { id: 2, position: vec2(3000, 1000), remaining: PING_SECONDS },
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.pings).toEqual([{ x: 0, y: 40, age: 0.5 }]);
  });

  it("marks the shrines in range by side, clipping those beyond as pings (#1199)", () => {
    const view = compassView(
      arena({
        shrines: [
          { position: vec2(1000, 1850), layer: 0, team: "ally" },
          { position: vec2(1850, 1000), layer: 0, team: "enemy" },
          { position: vec2(3000, 1000), layer: 0, team: "enemy" },
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.shrines).toEqual([
      { x: 0, y: 40, side: "ally" },
      { x: 40, y: 0, side: "enemy" },
    ]);
  });

  it("marks a Guild Battle's lords, flags, a carried one on its carrier, and the stand (#1226)", () => {
    const view = compassView(
      arena({
        actors: [
          actor("guild-lord/0", 1000, 1850, { creatureLook: "guild-lord" }),
          actor("guild-lord/1", 1850, 1000, { creatureLook: "guild-lord", team: "enemy" }),
          actor("far-lord", 3000, 1000, { creatureLook: "guild-lord", team: "enemy" }),
          actor("carrier", 150, 1000, { team: "enemy" }),
        ],
        flags: [
          {
            id: "flag/0",
            kind: "flag",
            team: "ally",
            position: vec2(150, 1000),
            layer: 0,
            spot: { place: "carried", carrierId: "carrier" },
          },
          {
            id: "flag/1",
            kind: "flag",
            team: "enemy",
            position: vec2(3000, 1000),
            layer: 0,
            spot: { place: "home" },
          },
        ],
        stand: { id: "flag-stand", position: vec2(1000, 150), layer: 0, holder: "enemy", held: 0 },
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.lords).toEqual([
      { x: 0, y: 40, side: "ally" },
      { x: 40, y: 0, side: "enemy" },
    ]);
    expect(view?.flags).toEqual([{ x: -40, y: 0, side: "ally" }]);
    expect(view?.stand).toEqual({ x: 0, y: -40, holder: "enemy" });
  });

  it("marks no stand held by nobody in a side's colour, and none on another map (#1226)", () => {
    const stand = {
      id: "flag-stand",
      position: vec2(1000, 150),
      layer: 0,
      holder: undefined,
      held: 0,
    };
    expect(compassView(arena({ stand }), "me", SIZE, RANGE_COMPASS)?.stand).toEqual({
      x: 0,
      y: -40,
      holder: undefined,
    });
    const bare = compassView(arena({}), "me", SIZE, RANGE_COMPASS);
    expect([bare?.stand, bare?.flags, bare?.lords]).toEqual([undefined, [], []]);
  });

  it("marks a Relic Run's altar in reach, none out of reach or on another map (#1388)", () => {
    const near = compassView(
      arena({ altar: { position: vec2(1850, 1000), layer: 0, holder: undefined } }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(near?.altar).toEqual({ x: 40, y: 0 });
    // Out of reach: not pinned to the rim.
    const far = compassView(
      arena({ altar: { position: vec2(3000, 1000), layer: 0, holder: undefined } }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(far?.altar).toBeUndefined();
    expect(compassView(arena({}), "me", SIZE, RANGE_COMPASS)?.altar).toBeUndefined();
  });

  it("marks Capture Points' shrines in reach by owner, none out of reach or on another map (#1407)", () => {
    const view = compassView(
      arena({
        capturePoints: [
          shrine(vec2(1000, 1850), "ally"),
          shrine(vec2(1850, 1000), "third"),
          shrine(vec2(1000, 150), undefined, { team: "ally", fraction: 0.5 }),
          // Out of reach: not pinned to the rim.
          shrine(vec2(3000, 1000), "enemy"),
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.capturePoints).toEqual([
      { x: 0, y: 40, owner: "ally", capturer: undefined },
      { x: 40, y: 0, owner: "third", capturer: undefined },
      { x: 0, y: -40, owner: undefined, capturer: "ally" },
    ]);
    expect(compassView(arena({}), "me", SIZE, RANGE_COMPASS)?.capturePoints).toEqual([]);
  });

  it("strokes a shrine in its owner's real colour, blinking its capturer's while taken (#4385)", () => {
    const third = cssColour(teamColour("third"));
    const foe = cssColour(teamColour("enemy"));
    const held = { x: 0, y: 0, owner: "third", capturer: undefined } as const;
    expect(capturePointStroke(held, 0, false)).toBe(third);
    const taken = { ...held, capturer: "enemy" } as const;
    expect(capturePointStroke(taken, 0, false)).toBe(foe);
    expect(capturePointStroke(taken, CAPTURE_BLINK_SECONDS, false)).toBe(third);
    // Reduced motion holds it on the capturer's colour.
    expect(capturePointStroke(taken, CAPTURE_BLINK_SECONDS, true)).toBe(foe);
  });

  it("clips a wall crossing the disc's edge, keeps one inside whole, skips one outside", () => {
    const view = compassView(
      arena({
        walls: [
          // From 850 east to 2550 east: its inner half is on the compass.
          { kind: "rect", layer: 0, x: 1850, y: 990, width: 1700, height: 20 },
          // A small square just north-west of you.
          { kind: "polygon", layer: 0, points: [vec2(900, 900), vec2(950, 900), vec2(950, 950)] },
          { kind: "rect", layer: 0, x: 5000, y: 5000, width: 100, height: 100 },
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    const walls = view?.walls ?? [];
    expect(walls).toHaveLength(2);
    const crossing = walls[0] ?? [];
    for (const point of crossing) {
      expect(Math.hypot(point.x, point.y)).toBeLessThanOrEqual(SIZE / 2 + 1e-9);
    }
    expect(Math.min(...crossing.map((point) => point.x))).toBeCloseTo(40);
    expect(Math.max(...crossing.map((point) => point.x))).toBeCloseTo(
      Math.sqrt(80 ** 2 - 0.47 ** 2),
      1,
    );
    // The triangle inside: one closed line, back to its first corner.
    expect(walls[1]).toHaveLength(4);
    expect(walls[1]?.[0]).toEqual(walls[1]?.[3]);
  });

  it("traces the ground's outline as its edge, and none on a map that is its rectangle (#3066)", () => {
    const outlined = arena({
      structure: {
        ...FLAT_STRUCTURE,
        bounds: {
          kind: "outline",
          outline: [vec2(0, 0), vec2(1850, 0), vec2(1850, 2000), vec2(0, 2000)],
          outside: "cliff",
          rim: { rim: [], chunks: [] },
        },
      },
    });
    const edge = compassView(outlined, "me", SIZE, RANGE_COMPASS)?.edge ?? [];
    expect(edge).toHaveLength(1);
    // Its east side, 850 east: half the radius, on +x.
    expect(edge[0]?.every((point) => point.x <= 40 + 1e-9)).toBe(true);
    expect(edge[0]?.some((point) => Math.abs(point.x - 40) < 1e-9)).toBe(true);
    expect(compassView(arena({}), "me", SIZE, RANGE_COMPASS)?.edge).toEqual([]);
  });

  it("is nothing without a self actor: a spectator has no compass", () => {
    expect(compassView(arena({}), "spectator", SIZE, RANGE_COMPASS)).toBeUndefined();
  });
});

describe("compassReach (#1080)", () => {
  it("is the arena's longer side, never past RANGE_COMPASS", () => {
    expect(compassReach({ width: 960, height: 640 })).toBe(960);
    expect(compassReach({ width: 2000, height: 2000 })).toBe(RANGE_COMPASS);
    expect(compassReach({ width: 3200, height: 1100 })).toBe(RANGE_COMPASS);
  });

  it("fills the disc on a small arena: a body 900 away is near the edge, one 1000 away is off", () => {
    const view = compassView(
      arena({ actors: [actor("near", 1900, 1000), actor("far", 1000, 2000)] }),
      "me",
      SIZE,
      960,
    );
    const scale = SIZE / 2 / 960;
    expect(view?.scale).toBe(scale);
    expect(view?.dots.map((dot) => [dot.id, dot.x, dot.y])).toEqual([
      ["me", 0, 0],
      ["near", 900 * scale, 0],
    ]);
    expect(view?.rings[0]).toEqual({ radius: AREA_EARSHOT * scale, kind: "earshot" });
  });
});

describe("drawing on the compass (#2391)", () => {
  it("finds the world point under a compass px: compassView's mapping, inverted", () => {
    const point = vec2(1340, 595);
    const view = compassView(
      arena({ pings: [{ id: 1, position: point, remaining: PING_SECONDS }] }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    const shown = view?.pings[0];
    expect(shown).toBeDefined();
    if (view !== undefined && shown !== undefined) {
      const back = worldAt(me.position, view.scale, shown);
      expect(back.x).toBeCloseTo(point.x);
      expect(back.y).toBeCloseTo(point.y);
    }
  });

  it("takes a press moved under 4 px for a click, 4 px or more for a drag", () => {
    const from = { x: 10, y: 10 };
    expect(isDrag(from, { x: 13, y: 12 })).toBe(false);
    expect(isDrag(from, { x: 14, y: 10 })).toBe(true);
  });

  it("sends a drag every 100 ms and on release, each batch joined to the last", () => {
    const sent: StrokeCall[] = [];
    const recorder = createStrokeRecorder(5, (call) => sent.push(call));
    recorder.start({ x: 0, y: 0 }, 0);
    recorder.move({ x: 10, y: 0 }, 40);
    // Closer than 5 to the last point kept: dropped.
    recorder.move({ x: 12, y: 0 }, 60);
    recorder.move({ x: 20, y: 0 }, STROKE_BATCH_MS);
    recorder.move({ x: 30, y: 0 }, 150);
    recorder.end(170);
    expect(sent).toEqual([
      {
        kind: "stroke",
        strokeId: 1,
        points: [
          [0, 0],
          [10, 0],
          [20, 0],
        ],
      },
      {
        kind: "stroke",
        strokeId: 1,
        points: [
          [20, 0],
          [30, 0],
        ],
      },
    ]);
    // The next drag is a stroke of its own; dying mid-drag sends no more of it.
    recorder.start({ x: 0, y: 0 }, 500);
    recorder.move({ x: 0, y: 10 }, 520);
    recorder.drop();
    recorder.end(700);
    recorder.start({ x: 0, y: 0 }, 900);
    recorder.move({ x: 0, y: 10 }, 920);
    recorder.end(940);
    expect(sent.slice(2).map(({ strokeId }) => strokeId)).toEqual([3]);
  });

  it("sends a full batch at once, however soon", () => {
    const sent: StrokeCall[] = [];
    const recorder = createStrokeRecorder(1, (call) => sent.push(call));
    recorder.start({ x: 0, y: 0 }, 0);
    for (let x = 1; x < 20; x += 1) {
      recorder.move({ x, y: 0 }, x);
    }
    expect(sent.map(({ points }) => points.length)).toEqual([16]);
  });

  it("shows your team's lines in compass px, and none run out", () => {
    const view = compassView(
      arena({
        strokes: [
          { points: [vec2(1000, 1000), vec2(1000, 1850)], remaining: 0.5 },
          { points: [vec2(0, 0), vec2(10, 10)], remaining: 0 },
        ],
      }),
      "me",
      SIZE,
      RANGE_COMPASS,
    );
    expect(view?.strokes).toEqual([
      {
        points: [
          { x: 0, y: 0 },
          { x: 0, y: 40 },
        ],
        remaining: 0.5,
      },
    ]);
  });

  it("keeps a line whole 3 s, fades it over its last, and gone at 4 s; still, whole to the end", () => {
    expect(strokeAlpha(4 - 2, false)).toBe(1);
    expect(strokeAlpha(4 - 3.5, false)).toBe(0.5);
    expect(strokeAlpha(4 - 4, false)).toBe(0);
    expect(strokeAlpha(4 - 3.5, true)).toBe(1);
    expect(strokeAlpha(4 - 4, true)).toBe(0);
  });
});

describe("the compass's canvas (#5798)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads its layout as it is made and as it resizes, never as it draws", () => {
    let box = SIZE;
    let reads = 0;
    const canvas = {
      className: "",
      width: 0,
      height: 0,
      hidden: false,
      get clientWidth(): number {
        reads += 1;
        return box;
      },
      addEventListener: vi.fn(),
      getContext: () => null,
      remove: vi.fn(),
    };
    let resize = (): void => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal("document", { createElement: () => canvas });
    vi.stubGlobal("window", {
      devicePixelRatio: 1,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const parent = { appendChild: vi.fn() } as unknown as HTMLElement;
    const compass = createCompass(parent, RANGE_COMPASS, { onPing: vi.fn(), onStroke: vi.fn() });
    expect(reads).toBe(1);

    compass.update(arena({}), "me");
    compass.update(arena({ actors: [actor("foe", 1200, 1000)] }), "me");
    expect(canvas.width).toBe(SIZE);
    expect(reads).toBe(1);

    box = SIZE / 2;
    resize();
    compass.update(arena({}), "me");
    expect(canvas.width).toBe(SIZE / 2);
    expect(reads).toBe(2);

    compass.dispose();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
