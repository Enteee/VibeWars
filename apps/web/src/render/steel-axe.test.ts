import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import {
  axeSwingOf,
  CRIT_FLASH,
  chopArc,
  DRAIN,
  DULL,
  HAFT,
  HAFT_LONG,
  lodgedOf,
  NICK,
  OPENER_FADE,
  OPENER_HOLD,
  TWIST_RADIUS,
} from "./steel-axe.js";
import { BLOW_SECONDS, foeHand } from "./steel-blows.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  RIM,
  SPARK,
  STAIN,
  STEEL_EDGE,
  WOUND,
  paintEdge,
  swingCentre,
} from "./steel-vocab.js";

const FIVE = [
  "warrior.executioners-strike",
  "warrior.eviscerate",
  "warrior.dismember",
  "warrior.swift-chop",
  "warrior.decapitate",
] as const;
const OPENERS = [
  "warrior.eviscerate",
  "warrior.dismember",
  "warrior.swift-chop",
  "warrior.decapitate",
] as const;

/** The Warrior beside the foe, in melee: hand out toward it, feet a body and a half off. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
/** The foe: test-support's hit, feet at 300, 300, 28 px tall, facing the Warrior. */
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const FACING_NORTH: Partial<ImpactHit> = { facing: { x: 0, y: -1 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(
  age: number,
  at: Partial<ImpactHit> = {},
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, { radius: 14, ...WARRIOR, hits: [hit({ ...FOE, ...at })], ...frame });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return [...ground(id, frame), ...air(id, frame)];
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour && mark.alpha > 0);
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** The chop's blade: its iron outline, the widest stroke over 4 px. */
function blade(drawn: readonly Mark[]): Mark | undefined {
  return drawn.find(
    (mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.width >= 4,
  );
}

/** The wedge: its iron-dark fill. */
function wedges(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON_DARK);
}

/** The stamp's rim on the floor: its width across, px. */
function stampAcross(drawn: readonly Mark[]): number {
  const rim = drawn.find((mark) => mark.colour === RIM);
  if (rim === undefined) {
    throw new Error("no stamp");
  }
  const xs = rim.points.map((p) => p.x);
  return Math.max(...xs) - Math.min(...xs);
}

/** The opener: its wound-red line. */
function openerLine(drawn: readonly Mark[]): Mark | undefined {
  return drawn.find((mark) => mark.colour === WOUND && mark.width === 2.2);
}

/** Two bystanders the kill weakened, either side of the dead foe. */
function killFrame(age: number, frame: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, {
    radius: 14,
    ...WARRIOR,
    hits: [
      hit({ ...FOE, dead: true }),
      hit({ at: { x: 360, y: 260 }, damage: 0, applied: ["weakness"] }),
      hit({ at: { x: 350, y: 350 }, damage: 0, applied: ["weakness"] }),
    ],
    ...frame,
  });
}

describe("Axe Mastery, the openers and the heavy chops (#5524)", () => {
  it.each(FIVE)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(FIVE)(
    "%s: the chop, the wedge and the stamp, and nothing changes with the damage",
    (id) => {
      const once = painted(id, land(0.05));
      expect(blade(once)).toBeDefined();
      expect(wedges(air(id, land(0.05)))).toHaveLength(1);
      expect(ground(id, land(0.05)).length).toBeGreaterThan(0);
      expect(painted(id, land(0.05, { damage: 3 }))).toEqual(once);
    },
  );

  it.each(FIVE)("%s: a missed or blocked strike makes no hit, and nothing plays", (id) => {
    const missed = land(0.05, { damage: 0 });
    expect(painted(id, missed)).toEqual([]);
  });

  it("the chop is not board A's edge: it turns over the shoulder and ends in the body on the beard", () => {
    const frame = land(0.05);
    const foe = frame.hits[0] ?? hit();
    const swing = axeSwingOf(frame, foe, {});
    const shoulder = chestAt(WARRIOR.casterFeet, CASTER_TALL);
    expect(swing.pivot.y).toBeLessThan(shoulder.y - 7);
    const { outer, beard } = chopArc(swing, {}, false);
    // It ends in the body: the beard lies within the foe's radius of its chest.
    const chest = chestAt(foe.at, foe.tall);
    expect(Math.hypot(beard.x - chest.x, beard.y - chest.y)).toBeLessThan(14);
    // It comes down: the heel stands well above the tip.
    const heel = outer[0] ?? beard;
    const tip = outer[outer.length - 1] ?? beard;
    expect(heel.y).toBeLessThan(tip.y - 15);
    // Board A's edge, swung at the same foe.
    const edge = marks((painter) =>
      paintEdge(painter, swingCentre(shoulder, chest), chest, {}, 1),
    ).find((mark) => mark.width === 4.2);
    // The chop comes steeply down onto the foe.
    const span = (ps: readonly Point[], axis: "x" | "y") =>
      Math.max(...ps.map((p) => p[axis])) - Math.min(...ps.map((p) => p[axis]));
    expect(span(outer, "y")).toBeGreaterThan(span(outer, "x") * 2);
    // The edge sweeps on past the foe; the chop stops in it.
    const edgeFar = Math.max(...(edge?.points.map((p) => p.x) ?? []));
    expect(edgeFar).toBeGreaterThan(Math.max(...outer.map((p) => p.x)) + 5);
  });

  it("comes over the top whichever side the Warrior stands, and down onto a north or south foe", () => {
    for (const feet of [
      { x: 262, y: 300 },
      { x: 338, y: 300 },
      { x: 300, y: 262 },
      { x: 300, y: 338 },
    ]) {
      const frame = land(0.05, {}, { caster: feet, casterFeet: feet });
      const swing = axeSwingOf(frame, frame.hits[0] ?? hit(), {});
      const { outer } = chopArc(swing, {}, false);
      const heel = outer[0] ?? swing.bite;
      const { beard } = chopArc(swing, {}, false);
      const chest = chestAt(frame.hits[0]?.at ?? hit().at, 28);
      // It ends in the foe from every side.
      expect(Math.hypot(beard.x - chest.x, beard.y - chest.y), JSON.stringify(feet)).toBeLessThan(
        14,
      );
      // From beside the foe the heel stands above the bite; from north it comes in from the side (#5549).
      if (feet.y === 300) {
        expect(heel.y, JSON.stringify(feet)).toBeLessThan(swing.bite.y);
      }
    }
  });

  it("sizes the wedge and weighs the stamp per row", () => {
    const wedge = (id: string) => {
      const fill = wedges(air(id, land(0.05)))[0];
      const xs = fill?.points.map((p) => p.y) ?? [];
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(wedge("warrior.swift-chop")).toBeLessThan(wedge("warrior.dismember"));
    expect(wedge("warrior.dismember")).toBeLessThan(wedge("warrior.eviscerate"));
    expect(wedge("warrior.eviscerate")).toBeLessThan(wedge("warrior.decapitate"));
    expect(wedge("warrior.eviscerate")).toBeCloseTo(wedge("warrior.executioners-strike"));
    const stamp = (id: string, at: Partial<ImpactHit> = {}) =>
      stampAcross(ground(id, land(0.05, at)));
    expect(stamp("warrior.swift-chop")).toBeLessThan(stamp("warrior.dismember"));
    expect(stamp("warrior.dismember")).toBeLessThan(stamp("warrior.executioners-strike"));
    expect(stamp("warrior.eviscerate")).toBeCloseTo(stamp("warrior.executioners-strike"));
    expect(stamp("warrior.decapitate")).toBeCloseTo(stamp("warrior.executioners-strike"));
    expect(stamp("warrior.decapitate", { dead: true })).toBeGreaterThan(
      stamp("warrior.decapitate"),
    );
    // The kill's full ring is Decapitate's alone.
    expect(stamp("warrior.eviscerate", { dead: true })).toBeCloseTo(stamp("warrior.eviscerate"));
  });

  it("thickens the heavy chop, thins the quick one, and runs the gold hairline on the elites only", () => {
    const width = (id: string) => blade(air(id, land(0.05)))?.width ?? 0;
    expect(width("warrior.swift-chop")).toBeLessThan(width("warrior.dismember"));
    expect(width("warrior.dismember")).toBeLessThan(width("warrior.executioners-strike"));
    for (const id of FIVE) {
      const gold = coloured(air(id, land(0.05)), ELITE_GOLD).length > 0;
      expect(gold, id).toBe(id === "warrior.eviscerate" || id === "warrior.decapitate");
    }
  });

  it.each(OPENERS)(
    "%s: the opener only with deep-wound in applied, on the rim, held then faded",
    (id) => {
      expect(openerLine(air(id, land(0.05)))).toBeUndefined();
      const wound = openerLine(air(id, land(0.05, { applied: ["deep-wound"] })));
      expect(wound).toBeDefined();
      // On the near rim: never within the renderer's stain round the torso centre.
      const centre = chestAt({ x: 300, y: 300 }, 28);
      const mid = wound?.points[1] ?? centre;
      expect(Math.hypot(mid.x - centre.x, mid.y - centre.y)).toBeGreaterThan(4);
      expect(mid.x).toBeLessThan(centre.x);
      const alphaAt = (age: number) =>
        openerLine(air(id, land(age, { applied: ["deep-wound"] })))?.alpha ?? 0;
      expect(alphaAt(OPENER_HOLD - 0.01)).toBe(1);
      expect(alphaAt(OPENER_HOLD + OPENER_FADE / 2)).toBeCloseTo(0.5);
      expect(alphaAt(OPENER_HOLD + OPENER_FADE)).toBe(0);
      // It throws three drops on past the body.
      const drops = air(id, land(0.05, { applied: ["deep-wound"] })).filter(
        (mark) => mark.name === "fillCircle" && mark.colour === STAIN,
      );
      expect(drops).toHaveLength(3);
    },
  );

  it("Executioner's Strike has no rider", () => {
    const plain = air("warrior.executioners-strike", land(0.05));
    const rich = air(
      "warrior.executioners-strike",
      land(0.05, { applied: ["deep-wound"], dead: true }, { casterLost: true }),
    );
    expect(rich).toEqual(plain);
  });

  it("Swift Chop is caught on the guard only when blocked, with no wedge, and opens what onBlocked sent", () => {
    const free = land(0.05);
    const blocked = land(0.05, { blocked: true, applied: ["deep-wound"] });
    expect(wedges(air("warrior.swift-chop", free))).toHaveLength(1);
    expect(wedges(air("warrior.swift-chop", blocked))).toHaveLength(0);
    expect(openerLine(air("warrior.swift-chop", blocked))).toBeDefined();
    const swing = axeSwingOf(free, free.hits[0] ?? hit(), { quick: true });
    const whole = chopArc(swing, { quick: true }, false).outer;
    const caught = chopArc(swing, { quick: true }, true).outer;
    const tipOf = (points: readonly Point[]) => points[points.length - 1] ?? swing.bite;
    // It stops short of the bite, above where the free chop ends.
    expect(tipOf(caught).y).toBeLessThan(tipOf(whole).y - 3);
    // Another chop blocked is no catch: only Swift Chop has the flag.
    expect(wedges(air("warrior.dismember", land(0.05, { blocked: true })))).toHaveLength(1);
  });

  it("Decapitate draws the headsman's line on every struck hit, through only with dead", () => {
    const line = (frame: ImpactFrame) => {
      const flash = coloured(air("warrior.decapitate", frame), CRIT_FLASH);
      const gold = air("warrior.decapitate", frame).find(
        (mark) => mark.colour === ELITE_GOLD && mark.width === 0.6,
      );
      return { flash: flash.length, gold };
    };
    const alive = line(land(0.05));
    expect(alive.flash).toBe(1);
    const dead = line(killFrame(0.05));
    expect(dead.flash).toBe(1);
    const length = (mark: Mark | undefined) => {
      const [a, b] = mark?.points ?? [];
      return a === undefined || b === undefined ? 0 : Math.hypot(b.x - a.x, b.y - a.y);
    };
    expect(length(dead.gold)).toBeGreaterThan(length(alive.gold) * 1.8);
    // It does not read the crit flag, which the catalog makes always true.
    expect(air("warrior.decapitate", land(0.05, { critical: true }))).toEqual(
      air("warrior.decapitate", land(0.05)),
    );
    // No other row draws a crit look.
    for (const id of FIVE.filter((other) => other !== "warrior.decapitate")) {
      expect(coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH), id).toEqual([]);
    }
  });

  it("Decapitate threads each weakened bystander on a kill, and never without one", () => {
    const notches = (frame: ImpactFrame) =>
      air("warrior.decapitate", frame).filter((mark) => mark.colour === DULL);
    expect(notches(killFrame(0.05))).toHaveLength(2);
    // No chop lands on a bystander: one blade, one wedge.
    expect(wedges(air("warrior.decapitate", killFrame(0.05)))).toHaveLength(1);
    const survivor = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [hit({ ...FOE }), hit({ at: { x: 360, y: 260 }, damage: 0, applied: ["weakness"] })],
    });
    expect(notches(survivor)).toHaveLength(0);
    const unweakened = killFrame(0.05, {
      hits: [hit({ ...FOE, dead: true }), hit({ at: { x: 360, y: 260 }, damage: 0 })],
    });
    expect(notches(unweakened)).toHaveLength(0);
  });

  it("Decapitate drains at the hand only with casterLost, and only while the Warrior is there", () => {
    const motes = (frame: ImpactFrame) =>
      air("warrior.decapitate", frame).filter((mark) => mark.colour === DRAIN);
    expect(motes(land(0.05))).toHaveLength(0);
    expect(motes(land(0.05, {}, { casterLost: true }))).toHaveLength(3);
    expect(
      motes(land(0.05, {}, { casterLost: true, caster: undefined, casterFeet: undefined })),
    ).toHaveLength(0);
    for (const id of FIVE.filter((other) => other !== "warrior.decapitate")) {
      expect(coloured(air(id, land(0.05, {}, { casterLost: true })), DRAIN), id).toEqual([]);
    }
  });

  it("the low chop comes down onto a body on the floor", () => {
    const frame = land(0.05);
    const foe = frame.hits[0] ?? hit();
    const standing = axeSwingOf(frame, foe, {});
    const low = axeSwingOf(frame, foe, { low: true });
    expect(low.bite.y).toBeGreaterThan(standing.bite.y + 8);
    expect(low.bite.y).toBeLessThanOrEqual(foe.at.y);
    const { beard } = chopArc(low, { low: true }, false);
    expect(Math.abs(beard.y - foe.at.y)).toBeLessThan(14);
  });

  it("chops from the foe's facing side with the Warrior gone, and drops nothing", () => {
    const gone = land(0.05, {}, { caster: undefined, casterFeet: undefined });
    for (const id of FIVE) {
      expect(blade(air(id, gone)), id).toBeDefined();
    }
    const swing = axeSwingOf(gone, gone.hits[0] ?? hit(), {});
    expect(swing.pivot.x).toBeLessThan(300);
  });

  it.each(FIVE)("%s: paints only inside its bounds, its hits' and its casterBounds", (id) => {
    const art = impactOf(id);
    const frames = [
      ...[0, 0.05, 0.2, 0.45].map((age) =>
        land(age, { applied: ["deep-wound"] }, { casterLost: true }),
      ),
      land(0.05, { blocked: true, applied: ["deep-wound"] }),
      land(0.05, {}, { caster: undefined, casterFeet: undefined }),
      land(0.05, {}, { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } }),
      land(0.05, {}, { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } }),
      killFrame(0.05, { casterLost: true }),
    ];
    for (const frame of frames) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...frame.hits.flatMap((each) =>
          art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
        ),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ].filter((box): box is Box => box !== undefined);
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        expect(
          boxes.some((box) => inside(box, point)),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(true);
      }
    }
  });

  it.each(FIVE)("%s: nothing reaches r+8 over the foe's head, on any frame", (id) => {
    const foe = hit({ ...FOE });
    const top = foe.at.y - foe.tall - 8;
    const own = NORTH.casterFeet.y - CASTER_TALL - 8;
    const east = { x: 338, y: 300 };
    for (const frame of [0.01, 0.05, 0.1, 0.2, 0.3, 0.5].flatMap((age) => [
      land(age, { applied: ["deep-wound"] }),
      land(age, { applied: ["deep-wound"] }, { caster: east, casterFeet: east }),
      land(age, { applied: ["deep-wound"] }, { casterLost: true }),
      land(age, { applied: ["deep-wound"], blocked: true }),
      killFrame(age),
      land(age, { applied: ["deep-wound"] }, NORTH),
      land(age, { applied: ["deep-wound"] }, SOUTH),
      land(age, { applied: ["deep-wound"], blocked: true }, NORTH),
      land(age, { applied: ["deep-wound"], ...FACING_NORTH }, GONE),
      land(age, { applied: ["deep-wound"], ...FACING_NORTH }, { ...GONE, casterLost: true }),
      killFrame(age, NORTH),
    ])) {
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        const where = `${id} at ${JSON.stringify(point)}`;
        if (Math.abs(point.x - foe.at.x) <= 14 + 8) {
          expect(point.y, where).toBeGreaterThanOrEqual(top);
        }
        // From due north the side swing keeps under the Warrior's own line too.
        if (
          frame.casterFeet === NORTH.casterFeet &&
          Math.abs(point.x - NORTH.casterFeet.x) <= 14 + 8
        ) {
          expect(point.y, `${where}, over the Warrior`).toBeGreaterThanOrEqual(own);
        }
      }
    }
  });

  it("from due north, or gone with the foe facing north, comes in from the side the foe faces (#5549)", () => {
    for (const [facing, side] of [
      [{ x: -1, y: 0 }, -1],
      [{ x: 1, y: 0 }, 1],
      [{ x: 0, y: -1 }, -1],
    ] as const) {
      for (const frame of [land(0.05, { facing }, NORTH), land(0.05, { ...FACING_NORTH }, GONE)]) {
        const foe = frame.hits[0] ?? hit();
        const swing = axeSwingOf(frame, foe, {});
        const expected = frame.casterFeet === undefined ? -1 : side;
        expect(Math.sign(swing.pivot.x - swing.bite.x), JSON.stringify(facing)).toBe(expected);
      }
    }
  });

  it("chops as before from the west, the east, the south and with the Warrior lost (#5549)", () => {
    const east = { x: 338, y: 300 };
    const round = (p: Point): Point => ({
      x: Math.round(p.x * 1000) / 1000,
      y: Math.round(p.y * 1000) / 1000,
    });
    const swings = [
      WARRIOR,
      { caster: east, casterFeet: east },
      SOUTH,
      { casterLost: true },
    ].flatMap((where) =>
      [{}, { high: true }, { low: true }, { quick: true }].map((shape) => {
        const frame = land(0.05, {}, where);
        const swing = axeSwingOf(frame, frame.hits[0] ?? hit(), shape);
        return [round(swing.pivot), round(swing.bite)];
      }),
    );
    expect(swings).toMatchInlineSnapshot(`
      [
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 294.52,
            "y": 283.446,
          },
        ],
        [
          {
            "x": 262,
            "y": 272.6,
          },
          {
            "x": 294.66,
            "y": 282.914,
          },
        ],
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 295.066,
            "y": 294.351,
          },
        ],
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 294.52,
            "y": 283.446,
          },
        ],
        [
          {
            "x": 338,
            "y": 276.6,
          },
          {
            "x": 305.48,
            "y": 283.446,
          },
        ],
        [
          {
            "x": 338,
            "y": 272.6,
          },
          {
            "x": 305.34,
            "y": 282.914,
          },
        ],
        [
          {
            "x": 338,
            "y": 276.6,
          },
          {
            "x": 304.934,
            "y": 294.351,
          },
        ],
        [
          {
            "x": 338,
            "y": 276.6,
          },
          {
            "x": 305.48,
            "y": 283.446,
          },
        ],
        [
          {
            "x": 300,
            "y": 314.6,
          },
          {
            "x": 300,
            "y": 290.2,
          },
        ],
        [
          {
            "x": 300,
            "y": 310.6,
          },
          {
            "x": 300,
            "y": 290.2,
          },
        ],
        [
          {
            "x": 300,
            "y": 314.6,
          },
          {
            "x": 300,
            "y": 302.6,
          },
        ],
        [
          {
            "x": 300,
            "y": 314.6,
          },
          {
            "x": 300,
            "y": 290.2,
          },
        ],
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 294.52,
            "y": 283.446,
          },
        ],
        [
          {
            "x": 262,
            "y": 272.6,
          },
          {
            "x": 294.66,
            "y": 282.914,
          },
        ],
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 295.066,
            "y": 294.351,
          },
        ],
        [
          {
            "x": 262,
            "y": 276.6,
          },
          {
            "x": 294.52,
            "y": 283.446,
          },
        ],
      ]
    `);
  });

  it.each(FIVE)("%s: stills under reduced motion, the stamp held for its life", (id) => {
    const still = (age: number) => land(age, { applied: ["deep-wound"] }, { reducedMotion: true });
    const early = air(id, still(0.01));
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    // Past the still flash only the ground stays, whole.
    expect(air(id, still(0.3))).toEqual([]);
    const floor = ground(id, still(0.5));
    expect(floor.length).toBeGreaterThan(0);
    expect(floor).toEqual(ground(id, still(0.01)));
  });

  it.each(FIVE)("%s: the chop is gone by the blow's end, the opener by the cap", (id) => {
    const frame = land(BLOW_SECONDS + 0.01, { applied: ["deep-wound"] });
    expect(blade(air(id, frame))).toBeUndefined();
    expect(air(id, land(0.6, { applied: ["deep-wound"] }))).toEqual([]);
  });
});

const CASH_INS = [
  ["warrior.axe-twist", { applied: ["weakness"] }],
  ["warrior.axe-rake", { applied: ["crippled"] }],
  ["warrior.agonizing-chop", { interrupted: true }],
] as const;
const FOUR = [...CASH_INS.map(([id]) => id), "warrior.lacerating-chop"] as const;
/** Each row's own field, and the laceration's. */
const FIELDS: readonly Partial<ImpactHit>[] = [
  ...CASH_INS.map(([, field]) => field),
  { applied: ["bleeding"] },
];

/** The lodged haft: its brown strokes, in order. */
function hafts(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.colour === HAFT && mark.alpha > 0);
}

/** The middle of a mark's points: a star's centre. */
function middle(mark: Mark): Point {
  const n = mark.points.length;
  return {
    x: mark.points.reduce((sum, p) => sum + p.x, 0) / n,
    y: mark.points.reduce((sum, p) => sum + p.y, 0) / n,
  };
}

describe("Axe Mastery, the cash-ins and the chop on the fallen (#5525)", () => {
  it.each(FOUR)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(CASH_INS)("%s: the lodged head with its own field only", (id, own) => {
    expect(hafts(air(id, land(0.05, own))).length).toBeGreaterThan(0);
    for (const field of [{}, ...FIELDS.filter((each) => each !== own)]) {
      // Another row's field: 1D1's plain chop, the wedge and the stamp.
      const plain = air(id, land(0.05, field));
      expect(hafts(plain), JSON.stringify(field)).toEqual([]);
      expect(blade(plain)).toBeDefined();
      expect(wedges(plain)).toHaveLength(1);
      expect(ground(id, land(0.05, field)).length).toBeGreaterThan(0);
    }
    expect(hafts(air("warrior.lacerating-chop", land(0.05, { applied: ["bleeding"] })))).toEqual(
      [],
    );
  });

  it("the lodged head sinks at the stain, its haft out toward the Warrior", () => {
    const frame = land(0.05, { applied: ["weakness"] });
    const foe = frame.hits[0] ?? hit();
    const lodged = lodgedOf(foe, axeSwingOf(frame, foe, {}));
    expect(lodged.chest).toEqual(chestAt(foe.at, foe.tall));
    const haft = hafts(air("warrior.axe-twist", frame))[0]?.points ?? [];
    expect(haft[0]).toEqual(lodged.chest);
    expect(haft[1]?.x).toBeCloseTo(lodged.chest.x - HAFT_LONG);
  });

  it("the twist goes round, the rake goes down, the wrench goes back", () => {
    const at = (field: Partial<ImpactHit>) => land(0.05, field);
    const foe = hit({ ...FOE });
    const chest = chestAt(foe.at, foe.tall);
    // The twist: a steel turn all round the head, ending in a lit arrowhead.
    const turnRound = air("warrior.axe-twist", at({ applied: ["weakness"] })).find(
      (mark) =>
        mark.colour === STEEL_EDGE &&
        mark.points.length > 10 &&
        mark.points.every((p) => Math.hypot(p.x - chest.x, p.y - chest.y) <= TWIST_RADIUS + 0.01),
    );
    const ring = turnRound?.points ?? [];
    expect(Math.min(...ring.map((p) => p.x))).toBeLessThan(chest.x - TWIST_RADIUS * 0.9);
    expect(Math.max(...ring.map((p) => p.x))).toBeGreaterThan(chest.x + TWIST_RADIUS * 0.9);
    expect(Math.min(...ring.map((p) => p.y))).toBeLessThan(chest.y - 4);
    expect(Math.max(...ring.map((p) => p.y))).toBeGreaterThan(chest.y + 4);
    // The rake: three scores from the stain down to the feet, a scuff on the floor.
    const scores = air("warrior.axe-rake", at({ applied: ["crippled"] })).filter(
      (mark) =>
        mark.colour === STEEL_EDGE &&
        mark.points.length === 2 &&
        (mark.points[1]?.y ?? 0) > foe.at.y - 2,
    );
    expect(scores).toHaveLength(3);
    for (const score of scores) {
      const [top, bottom] = score.points;
      expect(top?.y).toBeGreaterThan(chest.y);
      expect(bottom?.y).toBeGreaterThan(foe.at.y - 2);
    }
    expect(
      air("warrior.axe-rake", at({ applied: ["crippled"] })).some((mark) => mark.colour === DULL),
    ).toBe(true);
    // The wrench: the haft's far end levered back past where the lodged haft ends, toward the Warrior.
    const lodgedEnd = hafts(air("warrior.axe-twist", at({ applied: ["weakness"] })))[0]?.points[1];
    const wrenched = hafts(air("warrior.agonizing-chop", at({ interrupted: true })));
    const end = wrenched[wrenched.length - 1]?.points[1];
    const warrior = WARRIOR.casterFeet;
    const off = (p: Point | undefined) =>
      Math.hypot((p?.x ?? 0) - warrior.x, (p?.y ?? 0) - warrior.y);
    expect(off(end)).toBeLessThan(off(lodgedEnd));
  });

  it("the wrench's spark sits at the foe's hand", () => {
    const frame = land(0.05, { interrupted: true });
    const foe = frame.hits[0] ?? hit();
    const lodged = lodgedOf(foe, axeSwingOf(frame, foe, {}));
    const hand = foeHand(lodged.chest, { x: lodged.chest.x - HAFT_LONG, y: lodged.chest.y });
    const spark = air("warrior.agonizing-chop", frame).find((mark) => mark.colour === SPARK);
    const centre = spark === undefined ? { x: 0, y: 0 } : middle(spark);
    expect(centre.x).toBeCloseTo(hand.x, 0);
    expect(centre.y).toBeCloseTo(hand.y, 0);
  });

  it("Lacerating Chop: with Bleeding, the low chop, the low wedge, the nicks and no stamp; without, the chop at chest height", () => {
    const id = "warrior.lacerating-chop";
    const bled = land(0.05, { applied: ["bleeding"] });
    const standing = land(0.05);
    const nicks = (frame: ImpactFrame) => coloured(air(id, frame), NICK);
    expect(nicks(bled)).toHaveLength(3);
    expect(ground(id, bled)).toEqual([]);
    expect(wedges(air(id, bled))).toHaveLength(1);
    expect(nicks(standing)).toEqual([]);
    expect(ground(id, standing).length).toBeGreaterThan(0);
    const lowest = (frame: ImpactFrame) =>
      Math.max(...(blade(air(id, frame))?.points.map((p) => p.y) ?? []));
    expect(lowest(bled)).toBeGreaterThan(lowest(standing) + 8);
    // `knocked` is this strike's own knock-down, never the lying foe.
    expect(painted(id, land(0.05, { knocked: true }))).toEqual(painted(id, standing));
  });

  it.each(FOUR)("%s: nothing changes with the damage", (id) => {
    for (const field of [{}, ...FIELDS]) {
      expect(painted(id, land(0.05, { ...field, damage: 30 }))).toEqual(
        painted(id, land(0.05, field)),
      );
    }
  });

  it.each(FOUR)("%s: paints only inside its bounds, under r+8, on any frame", (id) => {
    const art = impactOf(id);
    const foe = hit({ ...FOE });
    const top = foe.at.y - foe.tall - 8;
    const east = { x: 338, y: 300 };
    for (const field of [{}, ...FIELDS]) {
      for (const frame of [0, 0.05, 0.2, 0.3, 0.45].flatMap((age) => [
        land(age, field),
        land(age, field, { caster: east, casterFeet: east }),
        land(age, field, { caster: undefined, casterFeet: undefined }),
        land(age, field, NORTH),
        land(age, field, SOUTH),
        land(age, { ...field, ...FACING_NORTH }, GONE),
      ])) {
        const boxes = [
          art.bounds(frame.at.x, frame.at.y, frame.radius),
          ...frame.hits.flatMap((each) =>
            art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
          ),
          ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
        ].filter((box): box is Box => box !== undefined);
        for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
          const where = `${id} ${JSON.stringify(field)} at ${JSON.stringify(point)}`;
          expect(
            boxes.some((box) => inside(box, point)),
            where,
          ).toBe(true);
          if (Math.abs(point.x - foe.at.x) <= 14 + 8) {
            expect(point.y, where).toBeGreaterThanOrEqual(top);
          }
        }
      }
    }
  });

  it.each(FOUR)("%s: stills under reduced motion, gone after the beat", (id) => {
    for (const field of FIELDS) {
      const still = (age: number) => land(age, field, { reducedMotion: true });
      const early = air(id, still(0.01));
      expect(early.every((mark) => mark.alpha > 0)).toBe(true);
      expect(air(id, still(0.1))).toEqual(early);
      expect(air(id, land(BLOW_SECONDS + 0.01, field))).toEqual([]);
    }
  });
});
