import { getSkill, RANGE_MELEE } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { DROP_COLOUR, DUST_COLOUR, SPARK_COLOUR } from "./body-conditions.js";
import { STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import { RIM_IN, RIM_OUT, TOP_FREE, UP } from "./steel-signets.js";
import { CRIT_FLASH } from "./steel-axe.js";
import { BLOW_SECONDS, paintWeight, struck } from "./steel-blows.js";
import { DUST_SHADE } from "./steel-smashes.js";
import {
  BLADE_WIDE,
  GUARD_OUT,
  KNEE_DOWN,
  MOTION,
  RETURN_WIDE,
  RING_OUT,
  RING_SECONDS,
  SCUFF_HALF,
  SLASH_BITE,
  SPLASH_TILT,
  SPLASH_WIDE,
} from "./steel-swords.js";
import {
  CASTER_TALL,
  chestAt,
  COLUMN,
  ELITE_GOLD,
  ENERGY,
  FOE_STEEL,
  IRON,
  lineY,
  overBand,
  SPARK,
  STAIN,
  STEEL,
  STEEL_EDGE,
  SWING_REACH,
  WOUND,
} from "./steel-vocab.js";

const FOUR = [
  "warrior.sever-artery",
  "warrior.barbarous-slice",
  "warrior.crippling-slash",
  "warrior.seeking-blade",
] as const;
const CRIPPLING = "warrior.crippling-slash";
const SEEKING = "warrior.seeking-blade";

/** The Warrior beside the foe, in melee, as boards F's and G's tests. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const FACING_NORTH: Partial<ImpactHit> = { facing: { x: 0, y: -1 } };
const FACING_SOUTH: Partial<ImpactHit> = { facing: { x: 0, y: 1 } };
/** The study's rows 12 and 13: each pair 38.6 u apart, inside melee range. */
const APART = 38.6;
const NORTH_12 = {
  caster: { x: 300, y: 300 - APART - 14 },
  casterFeet: { x: 300, y: 300 - APART },
};
const SOUTH_13 = {
  caster: { x: 300, y: 300 + APART - 14 },
  casterFeet: { x: 300, y: 300 + APART },
};
/** Every field a look keys on, at once. */
const ALL: Partial<ImpactHit> = {
  critical: true,
  blocked: true,
  applied: ["bleeding", "crippled"],
};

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

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

function centre(points: readonly Point[]): Point {
  const sum = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour);
}

/** The blades: their steel fills. */
function blades(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
}

/** A's bite at 0.8: its iron chevron. */
function bites(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "strokePoints" && mark.colour === IRON && mark.width === 3.2 * SLASH_BITE,
  );
}

/** The tendon's two iron strokes. */
function tendons(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.width === 2.4,
  );
}

/** The vein's beads and drops. */
function beads(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillCircle" && mark.colour === DROP_COLOUR);
}

function scuffs(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === DUST_SHADE);
}

/** The guard spark's six points. */
function sparks(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK);
}

function leadIns(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, MOTION);
}

/** A blade's widest: the most any pair of its upper and lower points lie apart. */
function bladeWidth(blade: Mark): number {
  const n = blade.points.length / 2;
  let widest = 0;
  for (let index = 0; index < n; index += 1) {
    const top = blade.points[index];
    const bottom = blade.points[blade.points.length - 1 - index];
    if (top !== undefined && bottom !== undefined) {
      widest = Math.max(widest, Math.hypot(top.x - bottom.x, top.y - bottom.y));
    }
  }
  return widest;
}

function weight(frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => {
    for (const each of struck(frame)) {
      paintWeight(painter, frame, each, 1);
    }
  });
}

/** A neighbour standing beside the foe, unharmed by the slash. */
function beside(x: number, y: number): ImpactHit {
  return hit({ at: { x, y }, damage: 0 });
}

/** The fields 1H1's looks key on, each alone and at once. */
const H1_FIELDS: readonly Partial<ImpactHit>[] = [
  {},
  ALL,
  { applied: ["crippled"] },
  { applied: ["bleeding"] },
];

/** Every Warrior placing and field the clamp is held to: west, east, north, south and gone, rows 12 and 13, and neighbours. */
function hardFrames(
  age: number,
  fields: readonly Partial<ImpactHit>[] = H1_FIELDS,
  extra: Partial<ImpactFrame> = {},
): ImpactFrame[] {
  return fields.flatMap((field) => [
    land(age, field, extra),
    land(age, field, { ...EAST, ...extra }),
    land(age, field, { ...NORTH, ...extra }),
    land(age, field, { ...SOUTH, ...extra }),
    land(age, field, { ...NORTH_12, ...extra }),
    land(age, field, { ...SOUTH_13, ...extra }),
    land(age, { ...field, ...FACING_NORTH }, { ...GONE, ...extra }),
    land(age, { ...field, ...FACING_SOUTH }, { ...GONE, ...extra }),
    land(age, { ...field, dead: true }, { ...NORTH, ...extra }),
    land(age, field, {
      ...extra,
      hits: [hit({ ...FOE, ...field }), beside(330, 330), beside(330, 268)],
    }),
    land(age, field, { ...NORTH, ...extra, hits: [hit({ ...FOE, ...field }), beside(338, 300)] }),
    land(age, field, { ...EAST, ...extra, hits: [hit({ ...FOE, ...field }), beside(268, 332)] }),
  ]);
}

function warriorFeet(frame: ImpactFrame): Point {
  const foe = frame.hits[0] ?? hit();
  return (
    frame.casterFeet ?? {
      x: foe.at.x + foe.facing.x * SWING_REACH,
      y: foe.at.y + foe.facing.y * SWING_REACH,
    }
  );
}

describe("Swordsmanship, the slash, the vein, the turned blade and the hamstring (#5588)", () => {
  it.each(FOUR)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(FOUR)("%s: the elite is the catalog's, Crippling Slash alone", (id) => {
    expect(getSkill(id)?.elite === true).toBe(id === CRIPPLING);
  });

  it.each(FOUR)("%s: one slash per struck hit, none on a hit that struck nothing", (id) => {
    expect(blades(air(id, land(0.05)))).toHaveLength(1);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE }),
        hit({ at: { x: 330, y: 340 } }),
        hit({ at: { x: 330, y: 260 }, damage: 0 }),
      ],
    });
    expect(blades(air(id, two))).toHaveLength(2);
    expect(painted(id, land(0.05, { ...ALL, damage: 0 }))).toEqual([]);
  });

  it.each(FOUR)("%s: 3.2 u, bite 0.8 and stamp 1; the hairline on Crippling Slash only", (id) => {
    const drawn = air(id, land(0.05));
    const [blade] = blades(drawn);
    if (blade === undefined) {
      throw new Error("no slash");
    }
    expect(bladeWidth(blade)).toBeLessThanOrEqual(BLADE_WIDE + 1e-9);
    expect(bladeWidth(blade)).toBeGreaterThan(BLADE_WIDE * 0.95);
    expect(bites(drawn)).toHaveLength(1);
    expect(coloured(drawn, ELITE_GOLD).length > 0).toBe(id === CRIPPLING);
    for (const age of [0.05, 0.3]) {
      expect(ground(id, land(age, { critical: true }))).toEqual(weight(land(age)));
    }
  });

  it.each(FOUR)("%s: the slash runs level through the foe at chest height, to a point", (id) => {
    const foe = hit(FOE);
    const [blade] = blades(air(id, land(0.05)));
    const points = blade?.points ?? [];
    const xs = points.map((p) => p.x);
    // From the west: r+9 before the near rim to r+13 past the far side.
    expect(Math.min(...xs)).toBeCloseTo(foe.at.x - 14 - 9, 0);
    expect(Math.max(...xs)).toBeCloseTo(foe.at.x + 14 + 13, 0);
    const middle = foe.at.y - foe.tall / 2;
    for (const p of points) {
      expect(Math.abs(p.y - (middle - 3))).toBeLessThan(BLADE_WIDE + 1.5);
    }
    // The lead-in starts at the Warrior's hand.
    const lead = leadIns(air(id, land(0.05)));
    expect(lead[0]?.points[0]).toEqual(WARRIOR.caster);
  });

  it.each(FOUR)(
    "%s: the vein only with Bleeding, inside the disc, its drops falling straight down",
    (id) => {
      expect(beads(air(id, land(0.05)))).toEqual([]);
      expect(beads(air(id, land(0.05, { applied: ["crippled"] })))).toEqual([]);
      const drawn = air(id, land(0.2, { applied: ["bleeding"] }));
      const shown = beads(drawn);
      expect(shown).toHaveLength(5);
      expect(coloured(drawn, WOUND).length).toBeGreaterThan(0);
      expect(coloured(drawn, STAIN)).toHaveLength(1);
      const foe = hit(FOE);
      const middle = { x: foe.at.x, y: foe.at.y - foe.tall / 2 };
      for (const mark of [...shown, ...coloured(drawn, STAIN)]) {
        for (const p of mark.points) {
          expect(Math.hypot(p.x - middle.x, p.y - middle.y)).toBeLessThanOrEqual(14);
        }
      }
      // Each drop hangs straight under its bead.
      const [, inner, , last] = shown.map((mark) => centre(mark.points));
      const drop = shown.map((mark) => centre(mark.points))[2];
      expect(drop?.x).toBeCloseTo(inner?.x ?? Number.NaN, 5);
      expect(drop?.y ?? 0).toBeGreaterThan(inner?.y ?? 0);
      expect(last).toBeDefined();
    },
  );

  it("Crippling Slash: low, the tendon and the scuff only with Crippled", () => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    for (const id of FOUR) {
      const drawn = air(id, land(0.05, { applied: ["crippled"] }));
      const low = id === CRIPPLING;
      expect(tendons(drawn), id).toHaveLength(low ? 2 : 0);
      expect(scuffs(ground(id, land(0.05, { applied: ["crippled"] }))), id).toHaveLength(
        low ? 1 : 0,
      );
      const blade = blades(drawn)[0];
      const near = blade?.points[0];
      expect(near?.y ?? 0, id).toBeCloseTo(low ? middle + KNEE_DOWN : middle - 3, 0);
    }
    expect(tendons(air(CRIPPLING, land(0.05)))).toEqual([]);
    expect(tendons(air(CRIPPLING, land(0.05, { applied: ["bleeding"] })))).toEqual([]);
    expect(scuffs(ground(CRIPPLING, land(0.05, { applied: ["bleeding"] })))).toEqual([]);
  });

  it("Crippling Slash: the scuff lies flat on the floor past the far side, 16 u long, tan-rimmed", () => {
    const foe = hit(FOE);
    const drawn = ground(CRIPPLING, land(0.05, { applied: ["crippled"] }));
    const [lens] = scuffs(drawn);
    const xs = (lens?.points ?? []).map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * SCUFF_HALF, 5);
    expect(Math.min(...xs)).toBeGreaterThan(foe.at.x);
    expect(centre(lens?.points ?? []).y).toBeGreaterThan(foe.at.y);
    expect(coloured(drawn, DUST_COLOUR)).toHaveLength(1);
  });

  it("Crippling Slash with Bleeding and Crippled: the vein on the low line, shorter drops", () => {
    const chest = beads(air(CRIPPLING, land(0.2, { applied: ["bleeding"] })));
    const low = beads(air(CRIPPLING, land(0.2, { applied: ["bleeding", "crippled"] })));
    expect(low).toHaveLength(5);
    const fall = (shown: Mark[]): number =>
      centre(shown[4]?.points ?? []).y - centre(shown[3]?.points ?? []).y;
    expect(centre(low[0]?.points ?? []).y - centre(chest[0]?.points ?? []).y).toBeCloseTo(
      KNEE_DOWN + 3,
      0,
    );
    expect(fall(low)).toBeLessThan(fall(chest));
  });

  it.each(FOUR)("%s: the turned blade only with blocked, on Seeking Blade only", (id) => {
    const turns = id === SEEKING;
    expect(sparks(air(id, land(0.05)))).toEqual([]);
    const drawn = air(id, land(0.05, { blocked: true }));
    expect(sparks(drawn)).toHaveLength(turns ? 1 : 0);
    expect(bites(drawn)).toHaveLength(turns ? 0 : 1);
    expect(blades(drawn)).toHaveLength(1);
  });

  it("Seeking Blade blocked: the guard spark level at chest height 20 u out on the near side, no stamp", () => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    for (const [where, side] of [
      [WARRIOR, -1],
      [EAST, 1],
      [NORTH_12, -1],
    ] as const) {
      const frame = land(0.05, { blocked: true, applied: ["bleeding"] }, where);
      const [spark] = sparks(air(SEEKING, frame));
      const at = centre(spark?.points ?? []);
      expect(at.x).toBeCloseTo(foe.at.x + side * GUARD_OUT, 5);
      expect(Math.abs(at.y - (middle - 3))).toBeLessThan(1.5);
      // The vein opens anyway.
      expect(beads(air(SEEKING, frame))).toHaveLength(5);
      expect(ground(SEEKING, frame)).toEqual([]);
    }
    // Blocked by a foe immune to Bleeding: the turned blade, no vein.
    expect(beads(air(SEEKING, land(0.05, { blocked: true })))).toEqual([]);
  });

  it.each(FOUR)("%s: the crit mark once per critted struck hit", (id) => {
    expect(coloured(air(id, land(0.05)), CRIT_FLASH)).toEqual([]);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE, critical: true }),
        hit({ at: { x: 330, y: 340 }, critical: true }),
        hit({ at: { x: 330, y: 260 } }),
        hit({ at: { x: 360, y: 300 }, critical: true, damage: 0 }),
      ],
    });
    const one = coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH).length;
    expect(one).toBeGreaterThan(0);
    expect(coloured(air(id, two), CRIT_FLASH)).toHaveLength(2 * one);
  });

  it("Sever Artery and Barbarous Slice paint identically on the same frame", () => {
    for (const frame of hardFrames(0.05)) {
      expect(painted("warrior.barbarous-slice", frame)).toEqual(
        painted("warrior.sever-artery", frame),
      );
    }
  });

  it.each(FOUR)(
    "%s: nothing changes with the damage, a lengthened recharge or any amount",
    (id) => {
      for (const field of [{}, ALL]) {
        const plain = painted(id, land(0.05, field));
        expect(painted(id, land(0.05, { ...field, damage: 60, healthLost: 60 }))).toEqual(plain);
        expect(
          painted(
            id,
            land(0.05, field, { lengthened: true, burnSeconds: 9, casterPaid: 12, energy: true }),
          ),
        ).toEqual(plain);
      }
    },
  );

  it("from due north, or gone, comes in from the side the foe faces (#5549)", () => {
    for (const [facing, side] of [
      [{ x: -1, y: 0 }, -1],
      [{ x: 1, y: 0 }, 1],
      [{ x: 0, y: -1 }, -1],
    ] as const) {
      for (const frame of [land(0.05, { facing }, NORTH), land(0.05, { facing }, GONE)]) {
        const [blade] = blades(air("warrior.sever-artery", frame));
        const heel = blade?.points[0];
        const expected = frame.casterFeet === undefined ? (facing.x === 0 ? -1 : side) : side;
        expect(Math.sign((heel?.x ?? 300) - 300), JSON.stringify(facing)).toBe(expected);
      }
    }
    // The Warrior gone: no lead-in.
    expect(leadIns(air("warrior.sever-artery", land(0.05, FACING_NORTH, GONE)))).toEqual([]);
  });

  it("study row 12: from due north the lead-in comes down beside the foe's column", () => {
    expect(APART).toBeLessThan(RANGE_MELEE);
    for (const id of FOUR) {
      for (const field of [{}, ALL]) {
        const foe = hit({ ...FOE, ...field });
        const top = foe.at.y - foe.tall - 8;
        const lead = leadIns(air(id, land(0.05, field, NORTH_12)));
        expect(lead.length, id).toBeGreaterThan(0);
        for (const p of lead.flatMap((mark) => mark.points)) {
          if (p.y < top) {
            expect(Math.abs(p.x - foe.at.x), `${id} ${JSON.stringify(p)}`).toBeGreaterThan(14 + 8);
          }
        }
      }
    }
  });

  it("study row 13: from due south Crippling Slash keeps the tendon at chest height, no scuff", () => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    const frame = land(0.05, { applied: ["crippled", "bleeding"] }, SOUTH_13);
    const drawn = air(CRIPPLING, frame);
    expect(tendons(drawn)).toHaveLength(2);
    for (const tendon of tendons(drawn)) {
      expect(Math.abs(centre(tendon.points).y - (middle - 3))).toBeLessThan(5);
    }
    expect(scuffs(ground(CRIPPLING, frame))).toEqual([]);
    expect(beads(drawn)).toHaveLength(5);
  });

  it("a run-out that would reach a neighbour's column is cut short, still to a point", () => {
    const alone = blades(air("warrior.sever-artery", land(0.05)))[0];
    const crowded = blades(
      air("warrior.sever-artery", land(0.05, {}, { hits: [hit({ ...FOE }), beside(330, 330)] })),
    )[0];
    const reach = (blade: Mark | undefined): number =>
      Math.max(...(blade?.points ?? []).map((p) => p.x));
    expect(reach(crowded)).toBeLessThan(reach(alone));
    expect(reach(crowded)).toBeLessThan(330 - 14 - 8);
    // The heel is where it was: only the run-out is cut.
    expect(crowded?.points[0]).toEqual(alone?.points[0]);
  });

  it.each(FOUR)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.15, 0.25].flatMap((age) => hardFrames(age))) {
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

  it.each(FOUR)(
    "%s: nothing reaches r+8 over the foe, a neighbour or the Warrior, on any frame",
    (id) => {
      for (const frame of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5].flatMap((age) =>
        hardFrames(age),
      )) {
        const foe = frame.hits[0] ?? hit();
        const feet = warriorFeet(frame);
        const chest = chestAt(foe.at, foe.tall);
        const bodies = [
          ...frame.hits.filter((each) => each === foe || !overBand(chest, each)),
          ...(overBand(chest, { at: feet, tall: CASTER_TALL })
            ? []
            : [{ at: feet, tall: CASTER_TALL }]),
        ];
        // A's stamp is A's, unchanged on the floor behind the foe: it is held to
        // the foe's and the Warrior's lines, as on board A, not to a neighbour's.
        const stamps = new Set(weight(frame).map((mark) => JSON.stringify(mark)));
        for (const mark of painted(id, frame)) {
          const stamp = stamps.has(JSON.stringify(mark));
          for (const point of mark.points) {
            for (const body of bodies) {
              const neighbour = body !== foe && body.at !== feet;
              if (!(stamp && neighbour) && Math.abs(point.x - body.at.x) <= 14 + 8) {
                expect(point.y, `${id} at ${JSON.stringify(point)}`).toBeGreaterThanOrEqual(
                  body.at.y - body.tall - 8,
                );
              }
            }
          }
        }
      }
    },
  );

  it.each(FOUR)("%s: stills under reduced motion", (id) => {
    const still = (age: number) => land(age, ALL, { reducedMotion: true });
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(0.3))).toEqual([]);
    // The drops already below their beads.
    const drawn = air(id, land(0.01, { applied: ["bleeding"] }, { reducedMotion: true }));
    const letting = air(id, land(0.01, { applied: ["bleeding"] }));
    const below = (shown: Mark[]): number => centre(shown[4]?.points ?? []).y;
    expect(below(beads(drawn))).toBeGreaterThan(below(beads(letting)));
    expect(ground(id, still(0.01))).toEqual(ground(id, still(0.5)));
  });

  it.each(FOUR)("%s: gone by the blow's end", (id) => {
    expect(blades(air(id, land(BLOW_SECONDS + 0.01, ALL)))).toEqual([]);
    expect(air(id, land(BLOW_SECONDS + 0.1, ALL))).toEqual([]);
  });
});

const H2 = [
  "warrior.gash",
  "warrior.hamstring",
  "warrior.knee-cutter",
  "warrior.quivering-blade",
] as const;
const GASH = "warrior.gash";
const HAMSTRING = "warrior.hamstring";
const KNEE_CUTTER = "warrior.knee-cutter";
const QUIVERING = "warrior.quivering-blade";
/** Every field a 1H2 look keys on, at once, on a critted foe. */
const ALL_H2: Partial<ImpactHit> = {
  critical: true,
  applied: ["deep-wound", "crippled", "dazed"],
};
/** The fields 1H2's looks key on, each alone and at once. */
const H2_FIELDS: readonly Partial<ImpactHit>[] = [
  {},
  ALL_H2,
  { applied: ["deep-wound"] },
  { applied: ["crippled"] },
  { applied: ["dazed"] },
  { ...ALL_H2, interrupted: true },
];

/** D's opener: its wound line, the stain under it, its two lit lips and its three drops. */
function openers(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      (mark.name === "strokePoints" && mark.colour === WOUND && mark.width === 2.2) ||
      (mark.name === "strokePoints" && mark.colour === STAIN && mark.width === 4.4) ||
      (mark.name === "strokePoints" && mark.colour === STEEL_EDGE && mark.width === 0.7) ||
      (mark.name === "fillCircle" && mark.colour === STAIN),
  );
}

/** The opener's wound line alone. */
function openerLine(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === WOUND && mark.width === 2.2,
  );
}

/** G's ringing: its three slivers. */
function slivers(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK_COLOUR);
}

/** A mark's shape without its place: what it is, its colour, width, strength and point count. */
function shapeOf(mark: Mark): string {
  return `${mark.name} ${String(mark.colour)} ${String(mark.width)} ${String(mark.alpha)} ${String(mark.points.length)}`;
}

describe("Swordsmanship, the cash-ins and the leg cut (#5589)", () => {
  it.each(H2)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(H2)("%s: the elite is the catalog's, Quivering Blade alone", (id) => {
    expect(getSkill(id)?.elite === true).toBe(id === QUIVERING);
  });

  it.each(H2)("%s: one slash per struck hit, none on a hit that struck nothing", (id) => {
    expect(blades(air(id, land(0.05)))).toHaveLength(1);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE }),
        hit({ at: { x: 330, y: 340 } }),
        hit({ at: { x: 330, y: 260 }, damage: 0 }),
      ],
    });
    expect(blades(air(id, two))).toHaveLength(2);
    expect(painted(id, land(0.05, { ...ALL_H2, damage: 0 }))).toEqual([]);
  });

  it.each(H2)(
    "%s: 1H1's slash, bite 0.8 and stamp 1; the hairline on Quivering Blade only",
    (id) => {
      for (const field of [{}, ALL_H2]) {
        const drawn = air(id, land(0.05, field));
        const [blade] = blades(drawn);
        if (blade === undefined) {
          throw new Error("no slash");
        }
        expect(bladeWidth(blade)).toBeLessThanOrEqual(BLADE_WIDE + 1e-9);
        expect(bites(drawn)).toHaveLength(1);
        expect(coloured(drawn, ELITE_GOLD).length > 0).toBe(id === QUIVERING);
      }
      // The plain slash is Sever Artery's, mark for mark.
      expect(blades(air(id, land(0.05)))[0]?.points).toEqual(
        blades(air("warrior.sever-artery", land(0.05)))[0]?.points,
      );
      expect(leadIns(air(id, land(0.05)))).toEqual(
        leadIns(air("warrior.sever-artery", land(0.05))),
      );
      for (const age of [0.05, 0.3]) {
        expect(ground(id, land(age, { critical: true }, { energy: true }))).toEqual(
          weight(land(age)),
        );
      }
    },
  );

  it.each(H2)("%s: the opener on Gash only, and only with a Deep Wound", (id) => {
    expect(openers(air(id, land(0.05)))).toEqual([]);
    expect(openers(air(id, land(0.05, { applied: ["bleeding", "crippled", "dazed"] })))).toEqual(
      [],
    );
    const shown = openers(air(id, land(0.05, { applied: ["deep-wound"] })));
    expect(shown.length > 0).toBe(id === GASH);
    // Gash lays no Bleeding: no vein.
    expect(beads(air(id, land(0.05, { applied: ["deep-wound"] })))).toEqual([]);
  });

  it("Gash: D's opener unchanged in shape, colour and clock, laid on the slash's line inside the near rim", () => {
    for (const age of [0.05, 0.35, 0.5]) {
      const frame = land(age, { applied: ["deep-wound"] });
      const sword = openers(air(GASH, frame)).map(shapeOf);
      const axe = openers(air("warrior.dismember", frame)).map(shapeOf);
      expect(sword).toEqual(axe);
      expect(sword).toHaveLength(7);
    }
    expect(openers(air(GASH, land(0.61, { applied: ["deep-wound"] })))).toEqual([]);
    // Beside a neighbour whose column its drops would reach, it slides back along the line, whole.
    for (const [where, neighbour] of [
      [WARRIOR, beside(330, 330)],
      [EAST, beside(268, 332)],
    ] as const) {
      const wound = { ...FOE, applied: ["deep-wound"] };
      const crowded = land(0.05, {}, { ...where, hits: [hit(wound), neighbour] });
      const alone = land(0.05, {}, { ...where, hits: [hit(wound)] });
      expect(openers(air(GASH, crowded)).map(shapeOf)).toEqual(
        openers(air(GASH, alone)).map(shapeOf),
      );
      expect(openers(air(GASH, crowded))).not.toEqual(openers(air(GASH, alone)));
    }
    for (const [where, side] of [
      [WARRIOR, -1],
      [EAST, 1],
      [NORTH_12, -1],
      [SOUTH_13, -1],
    ] as const) {
      const foe = hit(FOE);
      const middle = { x: foe.at.x, y: foe.at.y - foe.tall / 2 };
      const [line] = openerLine(air(GASH, land(0.05, { applied: ["deep-wound"] }, where)));
      const points = line?.points ?? [];
      expect(points).toHaveLength(3);
      for (const p of points) {
        expect(Math.hypot(p.x - middle.x, p.y - middle.y)).toBeLessThanOrEqual(14);
        expect(Math.abs(p.y - (middle.y - 3))).toBeLessThan(3);
      }
      // From the near rim toward the centre, on the Warrior's side.
      expect(Math.sign((points[0]?.x ?? 300) - middle.x)).toBe(side);
    }
  });

  it.each(H2)("%s: the hamstring on Hamstring only, and only with Crippled", (id) => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    const drawn = air(id, land(0.05, { applied: ["crippled"] }));
    const low = id === HAMSTRING;
    expect(tendons(drawn)).toHaveLength(low ? 2 : 0);
    expect(scuffs(ground(id, land(0.05, { applied: ["crippled"] })))).toHaveLength(low ? 1 : 0);
    expect(blades(drawn)[0]?.points[0]?.y ?? 0).toBeCloseTo(
      low ? middle + KNEE_DOWN : middle - 3,
      0,
    );
    expect(tendons(air(id, land(0.05, { applied: ["deep-wound", "dazed"] })))).toEqual([]);
    // The low line is Crippling Slash's, on the plain blade.
    if (low) {
      expect(tendons(drawn)).toEqual(
        tendons(air(CRIPPLING, land(0.05, { applied: ["crippled"] }))),
      );
    }
  });

  it("Hamstring from due south: the tendon at chest height, no scuff", () => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    const frame = land(0.05, { applied: ["crippled"] }, SOUTH_13);
    const drawn = air(HAMSTRING, frame);
    expect(tendons(drawn)).toHaveLength(2);
    for (const tendon of tendons(drawn)) {
      expect(Math.abs(centre(tendon.points).y - (middle - 3))).toBeLessThan(5);
    }
    expect(scuffs(ground(HAMSTRING, frame))).toEqual([]);
  });

  it.each(H2)(
    "%s: the glint on Knee Cutter only, with the frame's energy and the Warrior there",
    (id) => {
      const glints = id === KNEE_CUTTER;
      expect(coloured(air(id, land(0.15)), ENERGY)).toEqual([]);
      const shown = coloured(air(id, land(0.15, {}, { energy: true })), ENERGY);
      expect(shown.length > 0).toBe(glints);
      if (glints) {
        // A's star on the Warrior's hand, two motes toward its chest.
        expect(shown).toHaveLength(3);
        const star = centre(shown[0]?.points ?? []);
        expect(Math.hypot(star.x - WARRIOR.caster.x, star.y - WARRIOR.caster.y)).toBeLessThan(0.01);
        // Not before A's beat.
        expect(coloured(air(id, land(0.05, {}, { energy: true })), ENERGY)).toEqual([]);
      }
      for (const gone of [GONE, { caster: undefined }, { casterFeet: undefined }] as const) {
        expect(
          coloured(air(id, land(0.15, FACING_NORTH, { ...gone, energy: true })), ENERGY),
        ).toEqual([]);
      }
      // No hamstring: Knee Cutter lays no Crippled.
      expect(tendons(air(id, land(0.15, {}, { energy: true })))).toEqual([]);
    },
  );

  it("Knee Cutter: no glint where it would reach a line, the Warrior due north; whole from west and east", () => {
    const foe = hit(FOE);
    for (const where of [NORTH, NORTH_12]) {
      const frame = land(0.15, {}, { ...where, energy: true });
      const drawn = air(KNEE_CUTTER, frame);
      expect(coloured(drawn, ENERGY)).toEqual([]);
      expect(blades(drawn)).toHaveLength(1);
      for (const p of drawn.flatMap((mark) => mark.points)) {
        expect(overBand(p, foe), JSON.stringify(p)).toBe(false);
      }
    }
    for (const where of [WARRIOR, EAST]) {
      const shown = coloured(air(KNEE_CUTTER, land(0.15, {}, { ...where, energy: true })), ENERGY);
      expect(shown).toHaveLength(3);
      const star = centre(shown[0]?.points ?? []);
      expect(Math.hypot(star.x - where.caster.x, star.y - where.caster.y)).toBeLessThan(0.01);
    }
    // Board G's own glint is unchanged: Auspicious Blow still glints from due north.
    const g = strike(0.15, { radius: 14, ...NORTH, energy: true, hits: [hit({ ...FOE })] });
    expect(coloured(air("warrior.auspicious-blow", g), ENERGY).length).toBeGreaterThan(0);
  });

  it("Knee Cutter on an invulnerable foe: no slash, the glint alone", () => {
    const frame = land(0.15, { damage: 0 }, { energy: true });
    const drawn = painted(KNEE_CUTTER, frame);
    expect(blades(drawn)).toEqual([]);
    expect(coloured(drawn, ENERGY)).toHaveLength(3);
  });

  it.each(H2)("%s: the ringing on Quivering Blade only, and only with Dazed", (id) => {
    expect(slivers(air(id, land(0.05)))).toEqual([]);
    expect(slivers(air(id, land(0.05, { applied: ["deep-wound", "crippled"] })))).toEqual([]);
    expect(slivers(air(id, land(0.05, { applied: ["dazed"] })))).toHaveLength(
      id === QUIVERING ? 3 : 0,
    );
  });

  it("Quivering Blade: three slivers off the bite, forward along the slash, at most 0.15 up, each smaller and fainter", () => {
    const foe = hit(FOE);
    const middle = foe.at.y - foe.tall / 2;
    for (const [where, way] of [
      [WARRIOR, 1],
      [EAST, -1],
      [NORTH_12, 1],
      [SOUTH_13, 1],
    ] as const) {
      for (const age of [0.01, 0.15, 0.29]) {
        const shown = slivers(air(QUIVERING, land(age, { applied: ["dazed"] }, where)));
        expect(shown).toHaveLength(3);
        const sizes: number[] = [];
        for (const sliver of shown) {
          const [head, , tail] = sliver.points;
          if (head === undefined || tail === undefined) {
            throw new Error("no sliver");
          }
          const length = Math.hypot(head.x - tail.x, head.y - tail.y);
          sizes.push(length);
          expect(Math.sign(head.x - tail.x)).toBe(way);
          expect(-(head.y - tail.y) / length).toBeLessThanOrEqual(0.15 + 1e-9);
          expect(-(head.y - tail.y) / length).toBeGreaterThanOrEqual(0);
          // At most 11 u over the bite, a tip included.
          for (const p of sliver.points) {
            expect(p.y).toBeGreaterThanOrEqual(middle - 3 - 11);
          }
        }
        expect(sizes[1] ?? 0).toBeLessThan(sizes[0] ?? 0);
        expect(sizes[2] ?? 0).toBeLessThan(sizes[1] ?? 0);
        expect(shown[1]?.alpha ?? 1).toBeLessThan(shown[0]?.alpha ?? 0);
        expect(shown[2]?.alpha ?? 1).toBeLessThan(shown[1]?.alpha ?? 0);
      }
    }
  });

  it.each(H2)("%s: nothing changes with interrupted: no interrupt spark", (id) => {
    for (const field of [{}, ALL_H2]) {
      for (const where of [WARRIOR, NORTH, SOUTH_13]) {
        expect(painted(id, land(0.05, { ...field, interrupted: true }, where))).toEqual(
          painted(id, land(0.05, field, where)),
        );
      }
    }
  });

  it.each(H2)("%s: the crit mark once per critted struck hit, at the slash's bite", (id) => {
    expect(coloured(air(id, land(0.05)), CRIT_FLASH)).toEqual([]);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE, critical: true }),
        hit({ at: { x: 330, y: 340 }, critical: true }),
        hit({ at: { x: 330, y: 260 } }),
        hit({ at: { x: 360, y: 300 }, critical: true, damage: 0 }),
      ],
    });
    const one = coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH);
    expect(one.length).toBeGreaterThan(0);
    expect(coloured(air(id, two), CRIT_FLASH)).toHaveLength(2 * one.length);
    expect(one).toEqual(
      coloured(air("warrior.sever-artery", land(0.05, { critical: true })), CRIT_FLASH),
    );
  });

  it("the stack: a Gash crit with a Deep Wound, the mark at the bite and the opener on the line, both whole", () => {
    const drawn = air(GASH, land(0.05, { critical: true, applied: ["deep-wound"] }));
    expect(coloured(drawn, CRIT_FLASH).length).toBeGreaterThan(0);
    expect(bites(drawn)).toHaveLength(1);
    expect(openers(drawn)).toHaveLength(7);
    expect(blades(drawn)).toHaveLength(1);
  });

  it.each(H2)("%s: nothing changes with the damage, a lengthened recharge or any amount", (id) => {
    for (const field of [{}, ALL_H2]) {
      const energy = { energy: id === KNEE_CUTTER };
      const plain = painted(id, land(0.15, field, energy));
      expect(painted(id, land(0.15, { ...field, damage: 60, healthLost: 60 }, energy))).toEqual(
        plain,
      );
      expect(
        painted(
          id,
          land(0.15, field, {
            ...energy,
            lengthened: true,
            burnSeconds: 9,
            casterPaid: 12,
          }),
        ),
      ).toEqual(plain);
      if (id !== KNEE_CUTTER) {
        expect(painted(id, land(0.15, field, { energy: true }))).toEqual(plain);
      }
    }
  });

  it.each(H2)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const age of [0.01, 0.05, 0.15, 0.25, 0.45]) {
      for (const frame of hardFrames(age, H2_FIELDS, { energy: true })) {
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
    }
  });

  it.each(H2)(
    "%s: nothing reaches r+8 over the foe, a neighbour or the Warrior, on any frame",
    (id) => {
      const over: string[] = [];
      for (const age of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.45, 0.55]) {
        for (const frame of hardFrames(age, H2_FIELDS, { energy: true })) {
          const foe = frame.hits[0] ?? hit();
          const feet = warriorFeet(frame);
          const own = { at: feet, tall: CASTER_TALL };
          const chest = chestAt(foe.at, foe.tall);
          const bodies = [
            ...frame.hits.filter((each) => each === foe || !overBand(chest, each)),
            ...(overBand(chest, own) ? [] : [own]),
          ];
          // A's stamp is held to the foe's and the Warrior's lines, as on board A.
          const stamps = new Set(weight(frame).map((mark) => JSON.stringify(mark)));
          for (const mark of painted(id, frame)) {
            const stamp = stamps.has(JSON.stringify(mark));
            for (const body of bodies) {
              const neighbour = body !== foe && body !== own;
              if (stamp && neighbour) {
                continue;
              }
              for (const point of mark.points) {
                if (Math.abs(point.x - body.at.x) <= COLUMN && point.y < lineY(body)) {
                  over.push(
                    `${JSON.stringify(point)} over ${JSON.stringify(body.at)} at ${String(age)} s`,
                  );
                }
              }
            }
          }
        }
      }
      expect(over).toEqual([]);
    },
  );

  it.each(H2)("%s: stills under reduced motion", (id) => {
    const still = (age: number) => land(age, ALL_H2, { reducedMotion: true, energy: true });
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(0.3))).toEqual([]);
    expect(ground(id, still(0.01))).toEqual(ground(id, still(0.5)));
    // The opener a held cut, the ringing three slivers held off the bite, the glint whole.
    expect(openers(early).length).toBe(id === GASH ? 7 : 0);
    expect(slivers(early)).toHaveLength(id === QUIVERING ? 3 : 0);
    expect(coloured(early, ENERGY)).toHaveLength(id === KNEE_CUTTER ? 3 : 0);
    if (id === QUIVERING) {
      const moving = slivers(air(id, land(0.01, ALL_H2)));
      expect(slivers(early)).not.toEqual(moving);
    }
  });

  it.each(H2)("%s: the slash gone by the blow's end; the opener on D's clock", (id) => {
    expect(blades(air(id, land(BLOW_SECONDS + 0.01, ALL_H2, { energy: true })))).toEqual([]);
    const late = air(id, land(BLOW_SECONDS + 0.1, ALL_H2, { energy: true }));
    expect(late.filter((mark) => !openers([mark]).length)).toEqual([]);
    expect(openers(late).length > 0).toBe(id === GASH);
  });
});

const I1 = [
  "warrior.galrath-slash",
  "warrior.silverwing-slash",
  "warrior.pure-strike",
  "warrior.jaizhenju-strike",
  "warrior.final-thrust",
  "warrior.standing-slash",
] as const;
/** One id per signature: Galrath's, Pure Strike's, Final Thrust's and Standing Slash's. */
const I1_SIGNATURES = [
  "warrior.galrath-slash",
  "warrior.pure-strike",
  "warrior.final-thrust",
  "warrior.standing-slash",
] as const;
/** Every field 1H1 and 1H2 key on, none of which a plain slash reads, on a critted foe. */
const ALL_I1: Partial<ImpactHit> = {
  critical: true,
  blocked: true,
  interrupted: true,
  applied: ["bleeding", "crippled", "deep-wound", "dazed"],
};
/** The fields the clean cut is held to: plain, critted, Bleeding, and everything at once. */
const I1_FIELDS: readonly Partial<ImpactHit>[] = [
  {},
  { critical: true },
  { applied: ["bleeding"] },
  ALL_I1,
];

describe("Swordsmanship, the plain slashes (#5592)", () => {
  it.each(I1)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    expect(getSkill(id)?.elite).toBe(false);
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("the twins share a signature: Galrath and Silverwing, Pure Strike and Jaizhenju", () => {
    expect(signatureOf("warrior.silverwing-slash")).toBe(signatureOf("warrior.galrath-slash"));
    expect(signatureOf("warrior.jaizhenju-strike")).toBe(signatureOf("warrior.pure-strike"));
    expect(new Set(I1_SIGNATURES.map((id) => signatureOf(id))).size).toBe(4);
  });

  it.each(I1)("%s: one clean cut per struck hit, none on a hit that struck nothing", (id) => {
    expect(blades(air(id, land(0.05)))).toHaveLength(1);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE }),
        hit({ at: { x: 330, y: 340 } }),
        hit({ at: { x: 330, y: 260 }, damage: 0 }),
      ],
    });
    expect(blades(air(id, two))).toHaveLength(2);
    expect(painted(id, land(0.05, { ...ALL_I1, damage: 0 }))).toEqual([]);
    // Knocked with no damage is still a struck hit.
    expect(blades(air(id, land(0.05, { damage: 0, knocked: true })))).toHaveLength(1);
  });

  it.each(I1)("%s: 1H1's slash, bite 0.8 and stamp 1, no hairline, no vein", (id) => {
    for (const field of I1_FIELDS) {
      const drawn = air(id, land(0.05, field));
      const [blade] = blades(drawn);
      if (blade === undefined) {
        throw new Error("no slash");
      }
      expect(blades(drawn)).toHaveLength(1);
      expect(bladeWidth(blade)).toBeLessThanOrEqual(BLADE_WIDE + 1e-9);
      expect(bladeWidth(blade)).toBeGreaterThan(BLADE_WIDE * 0.95);
      expect(bites(drawn)).toHaveLength(1);
      expect(coloured(drawn, ELITE_GOLD)).toEqual([]);
      // No vein, no hamstring, no opener, no ringing, no turned blade.
      expect(beads(drawn)).toEqual([]);
      expect(coloured(drawn, STAIN)).toEqual([]);
      expect(coloured(drawn, WOUND)).toEqual([]);
      expect(tendons(drawn)).toEqual([]);
      expect(sparks(drawn)).toEqual([]);
      expect(slivers(drawn)).toEqual([]);
      expect(ground(id, land(0.05, field))).toEqual(weight(land(0.05)));
      expect(scuffs(ground(id, land(0.05, field)))).toEqual([]);
    }
    // The lead-in starts at the Warrior's hand.
    expect(leadIns(air(id, land(0.05)))[0]?.points[0]).toEqual(WARRIOR.caster);
  });

  it.each(I1)("%s: Sever Artery's slash mark for mark, where Sever Artery lays no vein", (id) => {
    for (const frame of hardFrames(0.05, [{}, { critical: true }])) {
      expect(painted(id, frame)).toEqual(painted("warrior.sever-artery", frame));
    }
  });

  it.each(I1)("%s: the crit mark once per critted struck hit, at the slash's bite", (id) => {
    expect(coloured(air(id, land(0.05)), CRIT_FLASH)).toEqual([]);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE, critical: true }),
        hit({ at: { x: 330, y: 340 }, critical: true }),
        hit({ at: { x: 330, y: 260 } }),
        hit({ at: { x: 360, y: 300 }, critical: true, damage: 0 }),
      ],
    });
    const one = coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH);
    expect(one.length).toBeGreaterThan(0);
    expect(coloured(air(id, two), CRIT_FLASH)).toHaveLength(2 * one.length);
    expect(one).toEqual(
      coloured(air("warrior.sever-artery", land(0.05, { critical: true })), CRIT_FLASH),
    );
  });

  it("all four signatures paint identically on the same frame", () => {
    for (const age of [0.01, 0.05, 0.2, 0.45]) {
      for (const frame of [
        ...hardFrames(age, I1_FIELDS),
        ...I1_FIELDS.flatMap((field) => nearRim(age, field)),
      ]) {
        const first = painted(I1_SIGNATURES[0], frame);
        for (const id of I1_SIGNATURES) {
          expect(painted(id, frame), id).toEqual(first);
        }
      }
    }
  });

  it.each(I1)("%s: nothing changes with the damage, a lengthened recharge or any amount", (id) => {
    for (const field of I1_FIELDS) {
      const plain = painted(id, land(0.05, field));
      expect(painted(id, land(0.05, { ...field, damage: 2, healthLost: 60 }))).toEqual(plain);
      expect(painted(id, land(0.05, { ...field, damage: 60 }))).toEqual(plain);
      expect(
        painted(
          id,
          land(0.05, field, { lengthened: true, burnSeconds: 9, casterPaid: 12, energy: true }),
        ),
      ).toEqual(plain);
    }
  });

  it("1H1's and 1H2's rows keep their own signatures", () => {
    const plain = new Set(I1.map((id) => signatureOf(id)));
    for (const id of [...FOUR, ...H2]) {
      expect(plain.has(signatureOf(id)), id).toBe(false);
    }
  });

  it.each(I1_SIGNATURES)(
    "%s: every painted point lies inside its bounds, Warrior lost or not",
    (id) => {
      const art = impactOf(id);
      for (const age of [0.01, 0.05, 0.15, 0.25, 0.45]) {
        for (const frame of [
          ...hardFrames(age, I1_FIELDS),
          ...I1_FIELDS.flatMap((field) => nearRim(age, field)),
        ]) {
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
      }
    },
  );

  it.each(I1_SIGNATURES)(
    "%s: nothing reaches r+8 over the foe, a neighbour or the Warrior, on any frame",
    (id) => {
      const over: string[] = [];
      for (const age of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.45, 0.55]) {
        for (const frame of [
          ...hardFrames(age, I1_FIELDS),
          ...I1_FIELDS.flatMap((field) => nearRim(age, field)),
        ]) {
          const foe = frame.hits[0] ?? hit();
          const feet = warriorFeet(frame);
          const own = { at: feet, tall: CASTER_TALL };
          const chest = chestAt(foe.at, foe.tall);
          const bodies = [
            ...frame.hits.filter((each) => each === foe || !overBand(chest, each)),
            ...(overBand(chest, own) ? [] : [own]),
          ];
          // A's stamp is held to the foe's and the Warrior's lines, as on board A.
          const stamps = new Set(weight(frame).map((mark) => JSON.stringify(mark)));
          for (const mark of painted(id, frame)) {
            const stamp = stamps.has(JSON.stringify(mark));
            for (const body of bodies) {
              const neighbour = body !== foe && body !== own;
              if (stamp && neighbour) {
                continue;
              }
              for (const point of mark.points) {
                if (Math.abs(point.x - body.at.x) <= COLUMN && point.y < lineY(body)) {
                  over.push(
                    `${JSON.stringify(point)} over ${JSON.stringify(body.at)} at ${String(age)} s`,
                  );
                }
              }
            }
          }
        }
      }
      expect(over).toEqual([]);
    },
  );

  it("the bite and the crit mark are left out only where they cannot clear a line, never exempted", () => {
    // Each placing, critted: how many bites and whether the crit mark is drawn.
    const crit = { ...FOE, critical: true };
    const placings: [string, ImpactFrame][] = [
      ["west", land(0.05, crit)],
      ["east", land(0.05, crit, EAST)],
      ["north", land(0.05, crit, NORTH)],
      ["south", land(0.05, crit, SOUTH)],
      ["north, row 12", land(0.05, crit, NORTH_12)],
      ["south, row 13", land(0.05, crit, SOUTH_13)],
      ["gone, facing north", land(0.05, { ...crit, ...FACING_NORTH }, GONE)],
      ["gone, facing south", land(0.05, { ...crit, ...FACING_SOUTH }, GONE)],
      [
        "west, neighbours east",
        land(0.05, {}, { hits: [hit(crit), beside(330, 330), beside(330, 268)] }),
      ],
      ["north, neighbour east", land(0.05, {}, { ...NORTH, hits: [hit(crit), beside(338, 300)] })],
      [
        "east, neighbour south-west",
        land(0.05, {}, { ...EAST, hits: [hit(crit), beside(268, 332)] }),
      ],
      [
        "west, neighbour over the near rim",
        land(0.05, {}, { hits: [hit(crit), beside(282, 272)] }),
      ],
      [
        "west, neighbour south-west, line at the chest",
        land(0.05, {}, { hits: [hit(crit), beside(278, 318)] }),
      ],
      [
        "west, neighbour south-west, line under the chest",
        land(0.05, {}, { hits: [hit(crit), beside(278, 322)] }),
      ],
    ];
    const seen = placings.map(([name, frame]) => {
      const drawn = air(I1_SIGNATURES[0], frame);
      return [name, bites(drawn).length, coloured(drawn, CRIT_FLASH).length > 0];
    });
    expect(seen).toEqual(EXPECTED_MARKS);
  });

  it.each(I1_SIGNATURES)(
    "%s: stills under reduced motion, a held line with its bite and stamp",
    (id) => {
      const still = (age: number) => land(age, { critical: true }, { reducedMotion: true });
      const early = air(id, still(0.01));
      expect(early.length).toBeGreaterThan(0);
      expect(early.every((mark) => mark.alpha > 0)).toBe(true);
      expect(blades(early)).toHaveLength(1);
      expect(bites(early)).toHaveLength(1);
      expect(air(id, still(0.1))).toEqual(early);
      // Held as 1H1's, to the over-body cap's still flash, then gone.
      expect(air(id, still(STILL_FLASH - 0.01))).toEqual(early);
      expect(air(id, still(STILL_FLASH))).toEqual([]);
      expect(ground(id, still(0.01))).toEqual(ground(id, still(0.5)));
      expect(ground(id, still(0.01))).toEqual(weight(still(0.01)));
    },
  );

  it.each(I1_SIGNATURES)("%s: nothing of the blow stays once the impact ends", (id) => {
    expect(blades(air(id, land(BLOW_SECONDS + 0.01, ALL_I1)))).toEqual([]);
    expect(air(id, land(BLOW_SECONDS + 0.1, ALL_I1))).toEqual([]);
    const life = impactOf(id).life(land(0, ALL_I1));
    expect(air(id, land(life, ALL_I1))).toEqual([]);
    expect(ground(id, land(life, ALL_I1))).toEqual([]);
  });
});

/**
 * The bite and the crit mark per placing, critted: [placing, bites drawn,
 * crit mark drawn]. Both are left out, never exempted, only where a
 * neighbour's line sits at the foe's chest just inside its column: there
 * neither can clear it (#5652, #5589).
 */
const EXPECTED_MARKS: readonly (readonly [string, number, boolean])[] = [
  ["west", 1, true],
  ["east", 1, true],
  ["north", 1, true],
  ["south", 1, true],
  ["north, row 12", 1, true],
  ["south, row 13", 1, true],
  ["gone, facing north", 1, true],
  ["gone, facing south", 1, true],
  ["west, neighbours east", 1, true],
  ["north, neighbour east", 1, true],
  ["east, neighbour south-west", 1, true],
  ["west, neighbour over the near rim", 1, true],
  ["west, neighbour south-west, line at the chest", 0, false],
  ["west, neighbour south-west, line under the chest", 1, true],
];

/** Neighbours close by the near rim, whose lines lie over, at and under the foe's chest. */
function nearRim(age: number, field: Partial<ImpactHit>): ImpactFrame[] {
  return [beside(282, 272), beside(278, 318), beside(278, 322)].map((neighbour) =>
    land(age, field, { hits: [hit({ ...FOE, ...field }), neighbour] }),
  );
}

const I2_ATTACKS = [
  "warrior.steelfang-slash",
  "warrior.dragon-slash",
  "warrior.savage-slash",
  "warrior.sun-and-moon-slash",
] as const;
const STEELFANG = "warrior.steelfang-slash";
const DRAGON = "warrior.dragon-slash";
const SAVAGE = "warrior.savage-slash";
const SUN_AND_MOON = "warrior.sun-and-moon-slash";
const HUNDRED = "warrior.hundred-blades";
const I2 = [...I2_ATTACKS, HUNDRED] as const;
/** Every field board I2 keys on, at once: both strikes, the cut-short and the crit. */
const ALL_I2: Partial<ImpactHit> = { critical: true, interrupted: true, damage: 2 };
/** The fields the board's marks are held to: plain, each alone and at once. */
const I2_FIELDS: readonly Partial<ImpactHit>[] = [
  {},
  { critical: true },
  { interrupted: true },
  { damage: 2 },
  ALL_I2,
];

/** Eight foes round the Warrior, one on every side, each 38.6 u off, as study row 13. */
function ringOfFoes(age: number, extra: Partial<ImpactFrame> = {}): ImpactFrame {
  const feet = WARRIOR.casterFeet;
  const hits = Array.from({ length: 8 }, (_, index) => {
    const a = (index * Math.PI) / 4;
    return hit({
      at: { x: feet.x + Math.cos(a) * APART, y: feet.y + Math.sin(a) * APART },
      facing: { x: -Math.cos(a), y: -Math.sin(a) },
    });
  });
  return strike(age, { radius: 14, ...WARRIOR, hits, ...extra });
}

/** A blade's heel and needle on its middle line: its upper and lower edges meet at the needle. */
function endsOf(blade: Mark): { heel: Point; tip: Point } {
  const top = blade.points[0];
  const bottom = blade.points[blade.points.length - 1];
  const tip = blade.points[blade.points.length / 2 - 1];
  if (top === undefined || bottom === undefined || tip === undefined) {
    throw new Error("no blade");
  }
  return { heel: { x: (top.x + bottom.x) / 2, y: (top.y + bottom.y) / 2 }, tip };
}

/** The angle off level of a blade, from its heel to its needle. */
function tiltOf(blade: Mark): number {
  const { heel, tip } = endsOf(blade);
  return Math.atan2(tip.y - heel.y, Math.abs(tip.x - heel.x));
}

/** The blade ring's teeth: their steel fills. */
function teeth(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return blades(
    marks((painter) => {
      art.paintUnder(painter, frame);
      art.paintOver(painter, frame);
    }),
  );
}

/** How far round from screen-up a point lies about `c`, rad, 0..pi. */
function offUp(c: Point, p: Point): number {
  const d = Math.atan2(p.y - c.y, p.x - c.x) - UP;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
}

describe("Swordsmanship, the twin pass, the cut-short and the hundred blades (#5593)", () => {
  it.each(I2_ATTACKS)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("Hundred Blades: onBody and impact, no cast, the impact with casterBounds and hitBounds", () => {
    const signature = signatureOf(HUNDRED);
    expect(getSkill(HUNDRED)?.elite).toBe(true);
    expect(signature?.onBody).toBeDefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.hitBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
    expect(signature?.cast).toBeUndefined();
  });

  it.each(I2_ATTACKS)("%s: one clean cut per struck hit, bite 0.8, stamp 1", (id) => {
    for (const field of [{}, { critical: true }]) {
      const drawn = air(id, land(0.05, field));
      const [blade] = blades(drawn);
      if (blade === undefined) {
        throw new Error("no slash");
      }
      expect(blades(drawn)).toHaveLength(1);
      expect(bladeWidth(blade)).toBeLessThanOrEqual(BLADE_WIDE + 1e-9);
      expect(bites(drawn)).toHaveLength(1);
      expect(beads(drawn)).toEqual([]);
      expect(ground(id, land(0.05, field))).toEqual(weight(land(0.05)));
    }
    expect(painted(id, land(0.05, { ...ALL_I2, damage: 0 }))).toEqual([]);
  });

  it("the gold hairline on Dragon Slash alone", () => {
    for (const id of I2) {
      const drawn = id === HUNDRED ? air(id, land(0.05)) : air(id, land(0.05, ALL_I2));
      expect(coloured(drawn, ELITE_GOLD).length > 0, id).toBe(id === DRAGON);
    }
  });

  it("Steelfang Slash, Dragon Slash and Savage Slash plain, and Sun and Moon on one strike, paint as 1I1's clean cut", () => {
    for (const frame of hardFrames(0.05, [{}, { critical: true }, { damage: 1, dead: true }])) {
      const clean = painted("warrior.galrath-slash", frame);
      expect(painted(STEELFANG, frame)).toEqual(clean);
      expect(painted(SAVAGE, frame)).toEqual(clean);
      expect(painted(SUN_AND_MOON, frame)).toEqual(clean);
    }
    // Every field at once, but for the one each reads, is still the clean cut.
    const all = land(0.05, ALL_I2);
    expect(painted(STEELFANG, all)).toEqual(painted("warrior.galrath-slash", all));
    expect(painted(SAVAGE, land(0.05, { ...ALL_I2, interrupted: false }))).toEqual(
      painted("warrior.galrath-slash", all),
    );
    expect(painted(SUN_AND_MOON, land(0.05, { ...ALL_I2, damage: 1 }))).toEqual(
      painted("warrior.galrath-slash", all),
    );
  });

  it("Sun and Moon on both strikes: the twin pass crossing the slash past the centre, two bites, one stamp", () => {
    const frame = land(0.05, { damage: 2 });
    const drawn = air(SUN_AND_MOON, frame);
    const [slash, back] = blades(drawn);
    if (slash === undefined || back === undefined) {
      throw new Error("no X");
    }
    expect(blades(drawn)).toHaveLength(2);
    expect(bites(drawn)).toHaveLength(2);
    expect(ground(SUN_AND_MOON, frame)).toEqual(weight(frame));
    expect(bladeWidth(back)).toBeLessThanOrEqual(RETURN_WIDE + 1e-9);
    expect(bladeWidth(back)).toBeGreaterThan(RETURN_WIDE * 0.95);
    // About 20 degrees off level, in at the far (east) rim low, out toward the Warrior high.
    const tilt = Math.abs(tiltOf(back));
    expect(tilt).toBeGreaterThan(0.3);
    expect(tilt).toBeLessThan(0.42);
    const { heel, tip } = endsOf(back);
    expect(heel.x).toBeGreaterThan(300 + 14);
    expect(tip.x).toBeLessThan(300 - 14);
    expect(heel.y).toBeGreaterThan(tip.y);
    // It crosses the slash's chest line a little past the centre, toward the Warrior.
    const chestY = 300 - 14 - 3;
    const k = (heel.y - chestY) / (heel.y - tip.y);
    const crossX = heel.x + (tip.x - heel.x) * k;
    expect(crossX).toBeLessThan(300);
    expect(crossX).toBeGreaterThan(300 - 4);
    // The crit mark sits once, at the first bite: as the clean cut's.
    const crit = land(0.05, { damage: 2, critical: true });
    expect(coloured(air(SUN_AND_MOON, crit), CRIT_FLASH)).toEqual(
      coloured(air("warrior.galrath-slash", crit), CRIT_FLASH),
    );
  });

  it("the twin pass only on Sun and Moon, the parry only on Savage Slash with `interrupted`", () => {
    for (const id of [STEELFANG, DRAGON, SAVAGE]) {
      expect(blades(air(id, land(0.05, { damage: 2 }))), id).toHaveLength(1);
    }
    for (const id of [STEELFANG, DRAGON, SUN_AND_MOON]) {
      expect(sparks(air(id, land(0.05, { interrupted: true }))), id).toEqual([]);
    }
    const cut = air(SAVAGE, land(0.05, { interrupted: true }));
    expect(sparks(cut).length).toBeGreaterThan(0);
    expect(blades(cut)).toHaveLength(1);
    expect(coloured(cut, FOE_STEEL).length).toBeGreaterThan(0);
    // The parry is A's, mark for mark, laid over the clean cut.
    const parried = air("warrior.disarm", land(0.05, { interrupted: true }));
    const plain = air("warrior.disarm", land(0.05));
    const parry = parried.slice(plain.length);
    expect(parry.length).toBeGreaterThan(0);
    for (const mark of parry) {
      expect(cut).toContainEqual(mark);
    }
  });

  it("Hundred Blades' splash: one splash cut per struck hit, no lead-in, bite, stamp or crit mark, within 0.45 rad of level", () => {
    const ring = ringOfFoes(0.05);
    for (const frame of [land(0.05), land(0.05, { critical: true }, NORTH), ring]) {
      const drawn = air(HUNDRED, frame);
      const cuts = blades(drawn);
      // The ring's foe due north is the one left out, below.
      expect(cuts).toHaveLength(struck(frame).length - (frame === ring ? 1 : 0));
      for (const cut of cuts) {
        expect(bladeWidth(cut)).toBeLessThanOrEqual(SPLASH_WIDE + 1e-9);
        expect(Math.abs(tiltOf(cut))).toBeLessThanOrEqual(SPLASH_TILT + 1e-9);
        // 14 u from heel to needle.
        const { heel, tip } = endsOf(cut);
        expect(Math.hypot(tip.x - heel.x, tip.y - heel.y)).toBeCloseTo(14, 0);
      }
      expect(bites(drawn)).toEqual([]);
      expect(leadIns(drawn)).toEqual([]);
      expect(coloured(drawn, CRIT_FLASH)).toEqual([]);
      expect(ground(HUNDRED, frame)).toEqual([]);
    }
    // The ring: seven cuts of eight. The foe due north gets none, its chest, waist and
    // knee lines each crossing another foe's column; the cut is left out rather than
    // shortened or tilted to fit (#5593).
    const ringCuts = blades(air(HUNDRED, ring)).map((mark) => centre(mark.points));
    expect(ringCuts).toHaveLength(7);
    const north = { x: WARRIOR.casterFeet.x, y: WARRIOR.casterFeet.y - APART };
    for (const at of ringCuts) {
      expect(Math.hypot(at.x - north.x, at.y - north.y)).toBeGreaterThan(25);
    }
    // Through the near rim, the needle inside the disc.
    const [cut] = blades(air(HUNDRED, land(0.05)));
    if (cut === undefined) {
      throw new Error("no splash cut");
    }
    const { tip } = endsOf(cut);
    expect(Math.hypot(tip.x - 300, tip.y - 286)).toBeLessThan(14);
  });

  it("Hundred Blades' use paints nothing: the Warrior's own marked hit struck nothing", () => {
    const use = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [hit({ at: WARRIOR.casterFeet, damage: 0, marked: true, applied: ["hundred-blades"] })],
    });
    expect(painted(HUNDRED, use)).toEqual([]);
    // A swing with no foe adjacent makes no hit and draws nothing.
    expect(painted(HUNDRED, strike(0.05, { radius: 14, ...WARRIOR, hits: [] }))).toEqual([]);
  });

  it("the splash cut steps down to the waist, then the knee, where its chest line crosses a column", () => {
    const at = (frame: ImpactFrame): number => {
      const [cut] = blades(air(HUNDRED, frame));
      return cut === undefined ? Number.NaN : centre(cut.points).y;
    };
    const chest = at(land(0.05));
    expect(chest).toBeCloseTo(300 - 14 - 3, 0);
    // A neighbour south-west, its line over the foe's chest on the near side.
    expect(at(land(0.05, {}, { hits: [hit(FOE), beside(286, 318)] }))).toBeGreaterThan(chest + 3);
  });

  it("nothing changes with any amount", () => {
    for (const id of I2) {
      for (const field of I2_FIELDS) {
        const plain = painted(id, land(0.05, field));
        expect(painted(id, land(0.05, { ...field, healthLost: 60 })), id).toEqual(plain);
        expect(
          painted(id, land(0.05, field, { lengthened: true, casterPaid: 12, energy: true })),
          id,
        ).toEqual(plain);
      }
    }
  });

  it.each(I2)(
    "%s: nothing reaches r+8 over the foe, a neighbour or the Warrior, on any frame",
    (id) => {
      const over: string[] = [];
      for (const age of [0.01, 0.05, 0.1, 0.2, 0.3, 0.45]) {
        for (const frame of [
          ...hardFrames(age, I2_FIELDS),
          ...I2_FIELDS.flatMap((field) => nearRim(age, field)),
          ...(id === HUNDRED ? [ringOfFoes(age)] : []),
        ]) {
          const feet = warriorFeet(frame);
          const own = { at: feet, tall: CASTER_TALL };
          const stamps = new Set(weight(frame).map((mark) => JSON.stringify(mark)));
          for (const foe of struck(frame)) {
            // One struck foe at a time, so each mark is held to that foe's exemptions.
            const alone = { ...frame, hits: [foe, ...frame.hits.filter((each) => each !== foe)] };
            const chest = chestAt(foe.at, foe.tall);
            const bodies = [
              ...frame.hits.filter((each) => each === foe || !overBand(chest, each)),
              ...(overBand(chest, own) ? [] : [own]),
            ];
            const mine = painted(id, {
              ...alone,
              hits: alone.hits.map((each) =>
                each === foe ? each : { ...each, damage: 0, knocked: false },
              ),
            });
            for (const mark of mine) {
              const stamp = stamps.has(JSON.stringify(mark));
              for (const body of bodies) {
                if (stamp && body !== foe && body !== own) {
                  continue;
                }
                for (const point of mark.points) {
                  if (Math.abs(point.x - body.at.x) <= COLUMN && point.y < lineY(body)) {
                    over.push(
                      `${JSON.stringify(point)} over ${JSON.stringify(body.at)} at ${String(age)} s`,
                    );
                  }
                }
              }
            }
          }
        }
      }
      expect(over).toEqual([]);
    },
  );

  it.each(I2)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const age of [0.01, 0.05, 0.15, 0.45]) {
      for (const frame of [
        ...hardFrames(age, I2_FIELDS),
        ...I2_FIELDS.flatMap((field) => nearRim(age, field)),
        ringOfFoes(age),
      ]) {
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
    }
  });

  it.each(I2)("%s: stills under reduced motion, held to the over-body cap's still flash", (id) => {
    const still = (age: number) => land(age, ALL_I2, { reducedMotion: true });
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(STILL_FLASH - 0.01))).toEqual(early);
    expect(air(id, still(STILL_FLASH))).toEqual([]);
    expect(ground(id, still(0.01))).toEqual(ground(id, still(0.5)));
  });

  it("the blade ring: six teeth inside the rim band, none in the top sector, with any facing", () => {
    const art = bodyArt(HUNDRED);
    for (const facing of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: -1 },
      { x: 0, y: 1 },
    ]) {
      const frame = onBody(12, { facing, radius: 14 });
      const worn = teeth(art, frame);
      expect(worn).toHaveLength(6);
      for (const point of worn.flatMap((mark) => mark.points)) {
        const r = Math.hypot(point.x - frame.at.x, point.y - frame.at.y);
        expect(r).toBeGreaterThanOrEqual(14 - RIM_IN - 1e-9);
        expect(r).toBeLessThanOrEqual(14 - RIM_OUT + 1e-9);
        expect(offUp(frame.at, point)).toBeGreaterThan(TOP_FREE);
      }
      expect(teeth(art, frame)).toEqual(teeth(art, onBody(12, { radius: 14 })));
    }
    // Their lit outer edges.
    const lit = marks((painter) => {
      art.paintOver(painter, onBody(12));
    }).filter((mark) => mark.colour === STEEL_EDGE);
    expect(lit).toHaveLength(6);
  });

  it("the blade ring closes in from 6 u out over 300 ms from `startedAt`; in place under reduced motion or with none", () => {
    const art = bodyArt(HUNDRED);
    const settled = teeth(art, onBody(12));
    const reach = (worn: readonly Mark[]): number =>
      Math.max(...worn.flatMap((mark) => mark.points.map((p) => Math.hypot(p.x - 200, p.y - 300))));
    expect(reach(teeth(art, onBody(10)))).toBeCloseTo(14 - RIM_OUT + RING_OUT, 5);
    expect(reach(teeth(art, onBody(10 + RING_SECONDS / 2)))).toBeCloseTo(
      14 - RIM_OUT + RING_OUT / 2,
      5,
    );
    expect(teeth(art, onBody(10 + RING_SECONDS))).toEqual(settled);
    expect(teeth(art, onBody(10, { reducedMotion: true }))).toEqual(settled);
    expect(teeth(art, onBody(10, { startedAt: null }))).toEqual(settled);
    // Reapplied: the arrival plays again from the new `startedAt`.
    expect(teeth(art, onBody(20, { startedAt: 20 }))).toEqual(teeth(art, onBody(10)));
    // Never in the top sector, closing in or not, and inside its bounds.
    for (const clock of [10, 10.1, 10.2, 12]) {
      const frame = onBody(clock);
      const box = art.bounds(frame.at.x, frame.at.y, frame.tall, frame.radius);
      for (const point of teeth(art, frame).flatMap((mark) => mark.points)) {
        expect(offUp(frame.at, point)).toBeGreaterThan(TOP_FREE);
        expect(inside(box, point)).toBe(true);
      }
    }
    expect(art.end).toBeUndefined();
  });

  it("1H1's, 1H2's and 1I1's rows keep their own signatures", () => {
    const mine = new Set(I2.map((id) => signatureOf(id)));
    for (const id of [...FOUR, ...H2, ...I1]) {
      expect(mine.has(signatureOf(id)), id).toBe(false);
    }
    expect(mine.size).toBe(5);
  });
});
