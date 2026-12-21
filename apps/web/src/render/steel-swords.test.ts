import { getSkill, RANGE_MELEE } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { DROP_COLOUR, DUST_COLOUR } from "./body-conditions.js";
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
import { CRIT_FLASH } from "./steel-axe.js";
import { BLOW_SECONDS, paintWeight, struck } from "./steel-blows.js";
import { overBand } from "./steel-hammers.js";
import { DUST_SHADE } from "./steel-smashes.js";
import {
  BLADE_WIDE,
  GUARD_OUT,
  KNEE_DOWN,
  MOTION,
  SCUFF_HALF,
  SLASH_BITE,
} from "./steel-swords.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  SPARK,
  STAIN,
  STEEL,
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

/** Every Warrior placing and field the clamp is held to: west, east, north, south and gone, rows 12 and 13, and neighbours. */
function hardFrames(age: number): ImpactFrame[] {
  return [{}, ALL, { applied: ["crippled"] }, { applied: ["bleeding"] }].flatMap((field) => [
    land(age, field),
    land(age, field, EAST),
    land(age, field, NORTH),
    land(age, field, SOUTH),
    land(age, field, NORTH_12),
    land(age, field, SOUTH_13),
    land(age, { ...field, ...FACING_NORTH }, GONE),
    land(age, { ...field, ...FACING_SOUTH }, GONE),
    land(age, { ...field, dead: true }, NORTH),
    land(age, field, { hits: [hit({ ...FOE, ...field }), beside(330, 330), beside(330, 268)] }),
    land(age, field, { ...NORTH, hits: [hit({ ...FOE, ...field }), beside(338, 300)] }),
    land(age, field, { ...EAST, hits: [hit({ ...FOE, ...field }), beside(268, 332)] }),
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
    for (const frame of [0.01, 0.05, 0.15, 0.25].flatMap(hardFrames)) {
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
      for (const frame of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5].flatMap(hardFrames)) {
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
