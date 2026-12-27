import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { HOLY_CORE, HOLY_EDGE, HOLY_GOLD, HOLY_LIGHT, RAY_HEIGHT } from "./holy-strikes.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  signatureOf,
} from "./skill-signatures.js";
import { hit, type Mark, marks, seen, strike } from "./signatures/test-support.js";
import { SAND_GRAIN } from "./steel-scythes.js";
import { MOTION } from "./steel-swords.js";
import { IRON_DARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

const SWEEP = "dervish.mystic-sweep";
const BANISHING = "dervish.banishing-strike";
const SLICER = "dervish.aura-slicer";

function artOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

const PRIMARY: Point = { x: 300, y: 300 };
const CLEAVED: Point = { x: 293, y: 322 };
/** A seed per strike, so the side one frame chose never steers the next. */
let seed = 4000;

/** A strike `age` s old on `foes`, the Dervish west of the primary. */
function reap(
  age: number,
  foes: readonly Partial<ImpactHit>[] = [{}],
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  seed += 1;
  return strike(age, {
    casterFeet: { x: 262, y: 300 },
    caster: { x: 278, y: 284 },
    hits: foes.map((foe, index) => hit({ at: PRIMARY, targeted: index === 0, ...foe })),
    seed,
    ...at,
  });
}

const air = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    artOf(id).paintAir(painter, frame);
  });
const ground = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    artOf(id).paintGround(painter, frame);
  });
/** Whether any edge is drawn in `colour` at `width`. */
const edged = (drawn: readonly Mark[], colour: number, width: number): boolean =>
  drawn.some((m) => m.name === "strokePoints" && m.colour === colour && m.width === width);
const lit = (drawn: readonly Mark[]): boolean => edged(drawn, HOLY_LIGHT, 1.6);
const plain = (drawn: readonly Mark[]): boolean => edged(drawn, STEEL_EDGE, 1.1);

describe("the attacks (G1) (#6035)", () => {
  it("light Mystic Sweep's edge only while she is enchanted", () => {
    const bare = air(SWEEP, reap(0.1));
    expect([lit(bare), plain(bare)]).toEqual([false, true]);
    const worn = air(SWEEP, reap(0.1, [{}], { casterEnchantments: 1 }));
    expect([lit(worn), plain(worn)]).toEqual([true, false]);
    // The foe's enchantments are not hers.
    expect(lit(air(SWEEP, reap(0.1, [{ enchantments: 2 }])))).toBe(false);
  });

  it("light Aura Slicer's edge only when it cracked armor", () => {
    expect(lit(air(SLICER, reap(0.1, [{ applied: ["bleeding"] }])))).toBe(false);
    // Her count does not light it: the strike says itself what she paid for.
    expect(lit(air(SLICER, reap(0.1, [{}], { casterEnchantments: 3 })))).toBe(false);
    const cracked = [{ applied: ["bleeding"] }, { at: CLEAVED, applied: ["cracked-armor"] }];
    expect(lit(air(SLICER, reap(0.1, cracked)))).toBe(true);
  });

  it("make Banishing Strike's crescent of light alone", () => {
    const colours = new Set(air(BANISHING, reap(0.1)).map((mark) => mark.colour));
    expect(colours).toEqual(new Set([HOLY_LIGHT, HOLY_EDGE, HOLY_CORE]));
    for (const colour of [STEEL, STEEL_EDGE, MOTION, SAND_GRAIN, IRON_DARK]) {
      expect(colours.has(colour)).toBe(false);
    }
  });

  it("drop one ray at the feet of each summoned body it struck, and of no other", () => {
    const rays = (foes: readonly Partial<ImpactHit>[]): number =>
      // A ray's gold step, one per band up the shaft.
      ground(BANISHING, reap(0.15, foes)).filter((mark) => mark.colour === HOLY_GOLD).length / 3;
    expect(rays([{}])).toBe(0);
    expect(rays([{ summoned: true }])).toBe(1);
    expect(rays([{ summoned: true }, { at: CLEAVED }])).toBe(1);
    expect(rays([{ summoned: true }, { at: CLEAVED, summoned: true }])).toBe(2);
    expect(rays([{ summoned: true, damage: 0 }])).toBe(0);
    for (const id of [SWEEP, SLICER]) {
      expect(ground(id, reap(0.15, [{ summoned: true }]))).toEqual([]);
    }
  });

  it("hold the ray inside its box, on the primary and on a cleaved body", () => {
    const art = artOf(BANISHING);
    const primary = art.bounds(PRIMARY.x, PRIMARY.y, ACTOR_RADIUS);
    const cleaved = art.hitBounds?.(CLEAVED);
    expect(primary.top).toBeLessThanOrEqual(PRIMARY.y - RAY_HEIGHT);
    expect(cleaved?.top).toBeLessThanOrEqual(CLEAVED.y - RAY_HEIGHT);
    const shapes = seen((painter) => {
      art.paintGround(painter, reap(0.15, [{ summoned: true }]));
    });
    const ys = shapes.flatMap(({ args }) => args.filter((_, index) => index % 2 === 1));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(primary.top);
    expect(Math.max(...ys)).toBeLessThanOrEqual(primary.bottom);
  });

  it("stand still under reduced motion, crescent and ray whole, gone after the still flash", () => {
    seed += 1;
    const own = seed;
    const still = (age: number): ImpactFrame =>
      reap(age, [{ summoned: true }], { reducedMotion: true, seed: own });
    const crescent = air(BANISHING, still(0));
    const ray = ground(BANISHING, still(0));
    expect(crescent).not.toEqual([]);
    expect(ray).not.toEqual([]);
    expect(air(BANISHING, still(STILL_FLASH - 0.001))).toEqual(crescent);
    expect(ground(BANISHING, still(STILL_FLASH - 0.001))).toEqual(ray);
    expect(air(BANISHING, still(STILL_FLASH))).toEqual([]);
    expect(ground(BANISHING, still(STILL_FLASH))).toEqual([]);
  });
});
