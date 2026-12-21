import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FLAKE_COLOUR } from "./body-conditions.js";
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
import { CRIT_FLASH, DULL } from "./steel-axe.js";
import { BLOW_SECONDS, paintWeight, struck } from "./steel-blows.js";
import { HEAVY_PRINT, HEAVY_WIDE, overBand, PRINT_HALF, SMASH_WIDE } from "./steel-hammers.js";
import { CASTER_TALL, chestAt, ELITE_GOLD, IRON, RIM, STEEL, SWING_REACH } from "./steel-vocab.js";

const SIX = [
  "warrior.hammer-bash",
  "warrior.backbreaker",
  "warrior.devastating-hammer",
  "warrior.counter-blow",
  "warrior.heavy-blow",
  "warrior.enraged-smash",
] as const;
const HEAVY_TWO: readonly string[] = ["warrior.backbreaker", "warrior.devastating-hammer"];
const ELITES: readonly string[] = [...HEAVY_TWO, "warrior.enraged-smash"];

/** The Warrior beside the foe, in melee: hand out toward it, feet a body and a half off. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
/** The foe: test-support's hit, feet at 300, 300, 28 px tall, facing the Warrior. */
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const FACING_NORTH: Partial<ImpactHit> = { facing: { x: 0, y: -1 } };
const FACING_SOUTH: Partial<ImpactHit> = { facing: { x: 0, y: 1 } };
/** Every flag a look keys on, at once. */
const ALL: Partial<ImpactHit> = { knocked: true, critical: true, applied: ["weakness"] };
/** A knocked foe as drawn: lying, as high as its head lies (`figureTall`). */
const LYING = (5 / 12) * 14;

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

function apart(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** The smash's face: its translucent steel fill. */
function smashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
}

/** The head-print's slab: its iron fill. */
function prints(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON);
}

/** The smash's blunt end: the iron stroke across where the head stopped, its length the trail's width. */
function capWidth(drawn: readonly Mark[]): number {
  const cap = drawn.find(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === IRON &&
      mark.width === 3 &&
      mark.points.length === 2,
  );
  const [a, b] = cap?.points ?? [];
  if (a === undefined || b === undefined) {
    throw new Error("no blunt end");
  }
  return apart(a, b);
}

/** The slab's width across the blow: its first and last corners. */
function printAcross(drawn: readonly Mark[]): number {
  const [a, , , d] = prints(drawn)[0]?.points ?? [];
  if (a === undefined || d === undefined) {
    throw new Error("no print");
  }
  return apart(a, d);
}

/** The crit mark: its pale six-point flash. */
function flashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.colour === CRIT_FLASH);
}

/** The dulling's flakes. */
function flakes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillCircle" && mark.colour === FLAKE_COLOUR);
}

/** What A's `paintWeight` paints under `frame`'s struck hits at weight `k`. */
function weight(frame: ImpactFrame, k: number): Mark[] {
  return marks((painter: SignaturePainter) => {
    for (const each of struck(frame)) {
      paintWeight(painter, frame, each, k);
    }
  });
}

/** Every Warrior placing the clamp is held to, with its fields: west, east, north, south and gone. */
function hardFrames(age: number): ImpactFrame[] {
  return [{}, { knocked: true, tall: LYING }, { critical: true }, { ...ALL, tall: LYING }].flatMap(
    (field) => [
      land(age, field),
      land(age, field, EAST),
      land(age, field, NORTH),
      land(age, field, SOUTH),
      land(age, { ...field, ...FACING_NORTH }, GONE),
      land(age, { ...field, ...FACING_SOUTH }, GONE),
      land(age, { ...field, dead: true }, NORTH),
    ],
  );
}

/** Where the Warrior stands for `frame`: its feet, or with it gone a swing's length off the side the foe faces. */
function warriorFeet(frame: ImpactFrame): Point {
  const foe = frame.hits[0] ?? hit();
  return (
    frame.casterFeet ?? {
      x: foe.at.x + foe.facing.x * SWING_REACH,
      y: foe.at.y + foe.facing.y * SWING_REACH,
    }
  );
}

describe("Hammer Mastery, the smash, the print and the single knockdowns (#5553)", () => {
  it.each(SIX)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(SIX)("%s: the elite weight follows the catalog's elite", (id) => {
    expect(getSkill(id)?.elite === true).toBe(ELITES.includes(id));
  });

  it.each(SIX)(
    "%s: one smash and one print per struck hit, none on a hit that struck nothing",
    (id) => {
      expect(smashes(air(id, land(0.05)))).toHaveLength(1);
      expect(prints(air(id, land(0.05)))).toHaveLength(1);
      expect(smashes(air(id, land(0.05, { knocked: true, damage: 0 })))).toHaveLength(1);
      const two = strike(0.05, {
        radius: 14,
        ...WARRIOR,
        hits: [
          hit({ ...FOE }),
          hit({ at: { x: 330, y: 330 } }),
          hit({ at: { x: 330, y: 270 }, damage: 0 }),
        ],
      });
      expect(smashes(air(id, two))).toHaveLength(2);
      expect(prints(air(id, two))).toHaveLength(2);
      expect(painted(id, land(0.05, { damage: 0 }))).toEqual([]);
    },
  );

  it.each(SIX)("%s: nothing changes with the damage", (id) => {
    expect(painted(id, land(0.05, { ...ALL, damage: 40 }))).toEqual(painted(id, land(0.05, ALL)));
  });

  it.each(SIX)(
    "%s: the trail 9 u on the heavy two, 7 u on the rest; the hairline on the elites only",
    (id) => {
      const drawn = air(id, land(0.05));
      expect(capWidth(drawn)).toBeCloseTo(HEAVY_TWO.includes(id) ? HEAVY_WIDE : SMASH_WIDE, 5);
      const gold = drawn.filter((mark) => mark.colour === ELITE_GOLD);
      expect(gold.length > 0).toBe(ELITES.includes(id));
    },
  );

  it.each(SIX)("%s: the print 1.25 on the heavy two, 1 on the rest", (id) => {
    const k = HEAVY_TWO.includes(id) ? HEAVY_PRINT : 1;
    for (const frame of [land(0.05), land(0.05, { knocked: true }), land(0.05, {}, NORTH)]) {
      expect(printAcross(air(id, frame))).toBeCloseTo(2 * PRINT_HALF * k, 5);
    }
  });

  it.each(SIX)("%s: A's fall on a knocked hit, the row's stamp otherwise", (id) => {
    const k = HEAVY_TWO.includes(id) ? 1.4 : 1;
    for (const age of [0.05, 0.2, 0.5]) {
      const fell = land(age, { knocked: true });
      expect(ground(id, fell)).toEqual(weight(fell, k));
      expect(ground(id, fell)).not.toEqual(weight(land(age), k));
      const stood = land(age);
      expect(ground(id, stood)).toEqual(weight(stood, k));
    }
    expect(impactOf(id).life(land(0, { knocked: true }))).toBeGreaterThan(
      impactOf(id).life(land(0)),
    );
  });

  it("Backbreaker's stamp is wider than Hammer Bash's", () => {
    const across = (id: string): number => {
      const rim = ground(id, land(0.05)).find((mark) => mark.colour === RIM);
      const xs = rim?.points.map((p) => p.x) ?? [];
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(across("warrior.backbreaker")).toBeGreaterThan(across("warrior.hammer-bash"));
  });

  it("Counter Blow and Heavy Blow paint as Hammer Bash; Enraged Smash adds the hairline only", () => {
    for (const field of [{}, ALL]) {
      const bash = painted("warrior.hammer-bash", land(0.05, field));
      expect(painted("warrior.counter-blow", land(0.05, field))).toEqual(bash);
      expect(painted("warrior.heavy-blow", land(0.05, field))).toEqual(bash);
      const enraged = painted("warrior.enraged-smash", land(0.05, field));
      expect(enraged.filter((mark) => mark.colour !== ELITE_GOLD)).toEqual(bash);
    }
  });

  it.each(SIX)(
    "%s: the crit mark only on a critical hit, once per critted body, at the print",
    (id) => {
      expect(flashes(air(id, land(0.05)))).toEqual([]);
      const k = HEAVY_TWO.includes(id) ? HEAVY_PRINT : 1;
      for (const field of [{ critical: true }, { critical: true, knocked: true }]) {
        const drawn = air(id, land(0.05, field));
        const [flash] = flashes(drawn);
        const slab = prints(drawn)[0];
        expect(flashes(drawn)).toHaveLength(1);
        if (flash === undefined || slab === undefined) {
          throw new Error("no mark");
        }
        expect(apart(centre(flash.points), centre(slab.points))).toBeCloseTo(3 * k, 5);
      }
      const two = strike(0.05, {
        radius: 14,
        ...WARRIOR,
        hits: [
          hit({ ...FOE, critical: true }),
          hit({ at: { x: 330, y: 330 }, critical: true }),
          hit({ at: { x: 330, y: 270 } }),
          hit({ at: { x: 360, y: 300 }, critical: true, damage: 0 }),
        ],
      });
      expect(flashes(air(id, two))).toHaveLength(2);
    },
  );

  it.each(SIX)("%s: the dulling only with Weakness applied, on Devastating Hammer only", (id) => {
    const dulls = id === "warrior.devastating-hammer";
    const drawn = air(id, land(0.05, { applied: ["weakness"] }));
    expect(flakes(drawn)).toHaveLength(dulls ? 3 : 0);
    expect(drawn.filter((mark) => mark.colour === DULL)).toHaveLength(dulls ? 3 : 0);
    expect(flakes(air(id, land(0.05, { applied: ["crippled"] })))).toEqual([]);
    expect(flakes(air(id, land(0.05)))).toEqual([]);
    expect(flakes(air(id, land(0.05, { applied: ["weakness"], knocked: true })))).toHaveLength(
      dulls ? 3 : 0,
    );
  });

  it("the dulling's flakes are 1.5, 1.25 and 1 u, each with a 0.7 dull core", () => {
    const drawn = air("warrior.devastating-hammer", land(0.05, { applied: ["weakness"] }));
    expect(flakes(drawn).map((mark) => mark.width)).toEqual([1.5, 1.25, 1]);
    expect(drawn.filter((mark) => mark.colour === DULL).map((mark) => mark.width)).toEqual([
      0.7, 0.7, 0.7,
    ]);
  });

  it.each(SIX)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.2].flatMap(hardFrames)) {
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

  it.each(SIX)("%s: nothing reaches r+8 over the foe or the Warrior, on any frame", (id) => {
    for (const frame of [0.01, 0.05, 0.1, 0.2, 0.3, 0.5].flatMap(hardFrames)) {
      const foe = frame.hits[0] ?? hit();
      const top = foe.at.y - foe.tall - 8;
      const feet = warriorFeet(frame);
      const own = feet.y - CASTER_TALL - 8;
      // A foe in the Warrior's column over its line, the Warrior due south, is over that line itself.
      const ownHolds = !overBand(chestAt(foe.at, foe.tall), { at: feet, tall: CASTER_TALL });
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        const where = `${id} at ${JSON.stringify(point)}`;
        if (Math.abs(point.x - foe.at.x) <= 14 + 8) {
          expect(point.y, `${where}, over the foe`).toBeGreaterThanOrEqual(top);
        }
        if (ownHolds && Math.abs(point.x - feet.x) <= 14 + 8) {
          expect(point.y, `${where}, over the Warrior`).toBeGreaterThanOrEqual(own);
        }
      }
    }
  });

  it.each(SIX)(
    "%s: from due north the smash steps round the foe's column and comes in below its line",
    (id) => {
      for (const frame of [land(0.05, {}, NORTH), land(0.05, FACING_NORTH, GONE)]) {
        const foe = frame.hits[0] ?? hit();
        const top = foe.at.y - foe.tall - 8;
        const face = smashes(air(id, frame))[0];
        if (face === undefined) {
          throw new Error("no smash");
        }
        // The run starts above the foe's line, on the Warrior's side, and leaves the column to get round it.
        expect(face.points.some((p) => p.y < top)).toBe(true);
        expect(face.points.some((p) => Math.abs(p.x - foe.at.x) > 14 + 8)).toBe(true);
        for (const p of face.points) {
          if (Math.abs(p.x - foe.at.x) <= 14 + 8) {
            expect(p.y).toBeGreaterThanOrEqual(top);
          }
        }
      }
    },
  );

  it.each(SIX)("%s: stills under reduced motion, the fall and stamp held for their life", (id) => {
    for (const field of [{ critical: true, applied: ["weakness"] }, ALL]) {
      const still = (age: number) => land(age, field, { reducedMotion: true });
      const early = air(id, still(0.01));
      expect(early.length).toBeGreaterThan(0);
      expect(early.every((mark) => mark.alpha > 0)).toBe(true);
      expect(air(id, still(0.1))).toEqual(early);
      expect(air(id, still(0.3))).toEqual([]);
      const floor = ground(id, still(0.5));
      expect(floor.length).toBeGreaterThan(0);
      expect(floor).toEqual(ground(id, still(0.01)));
    }
  });

  it.each(SIX)("%s: the smash is gone by the blow's end", (id) => {
    expect(smashes(air(id, land(BLOW_SECONDS + 0.01)))).toEqual([]);
    expect(air(id, land(0.6, ALL))).toEqual([]);
  });
});
