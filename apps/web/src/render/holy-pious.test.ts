import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  signatureOf,
} from "./skill-signatures.js";
import { GRAINS_ALONE } from "./holy-pious.js";
import {
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_GOLD,
  HOLY_LIGHT,
  HOLY_MOTE,
  RAY_HEIGHT,
} from "./holy-strikes.js";
import { answerBloom } from "./holy-worn.js";
import { AIR_CAP, STILL_FLASH } from "./signature-kit.js";
import {
  blowOn,
  hit,
  type Mark,
  marks,
  nearCaster,
  seen,
  strike,
  strikeSent,
} from "./signatures/test-support.js";
import {
  bodiesOf,
  GRAINS,
  RELEASE_OUT,
  releaseGrains,
  RING_TO,
  SAND_GRAIN,
} from "./steel-scythes.js";
import { MOTION } from "./steel-swords.js";
import { chestAt, IRON_DARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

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

const RENDING = "dervish.rending-touch";
const IMBUE = "dervish.imbue-health";
const HER: Point = { x: 262, y: 300 };
/** Where the foe or the ally's chest is. */
const CHEST = chestAt(PRIMARY, hit().tall);

/** The middle of a mark. */
const middle = ({ points }: Mark): Point => ({
  x: (Math.min(...points.map((p) => p.x)) + Math.max(...points.map((p) => p.x))) / 2,
  y: (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2,
});
const inked = (drawn: readonly Mark[], name: string, colour: number): Mark[] =>
  drawn.filter((mark) => mark.name === name && mark.colour === colour);

describe("the touches (G2) (#6036)", () => {
  const spent = { casterRemoved: ["mystic-vigor"] };
  const took = [{ removedEnchantments: 1 }];
  const grains = (drawn: readonly Mark[]): Mark[] => inked(drawn, "fillCircle", SAND_GRAIN);
  const taken = (drawn: readonly Mark[]): Mark[] => inked(drawn, "strokePoints", HOLY_LIGHT);

  it("let the grains go with no swing, and only when she lost an enchantment", () => {
    const frame = reap(0.1, [{}], spent);
    const drawn = marks((painter) => {
      GRAINS_ALONE.paintAir(painter, frame);
    });
    expect(grains(drawn)).toHaveLength(
      releaseGrains(HER, bodiesOf(frame), 0.1 / RELEASE_OUT).length,
    );
    expect(new Set(drawn.map((mark) => mark.colour)).has(STEEL)).toBe(false);
    expect(air(RENDING, reap(0.1))).toEqual([]);
    expect(GRAINS_ALONE.casterRemovedOnly).toBe(true);
  });

  it("decline Rending Touch when she wore nothing, and take it when she did", () => {
    const lost = (targetId: string) =>
      ({ kind: "status-removed", targetId, statusId: "mystic-vigor" }) as const;
    expect(strikeSent(RENDING, [blowOn("foe")])).toBeUndefined();
    const sent = strikeSent(RENDING, [blowOn("foe"), lost("me"), lost("foe")]);
    expect(sent?.casterRemoved).toEqual(["mystic-vigor"]);
    expect(sent?.hits).toMatchObject([{ id: "foe", removedEnchantments: 1 }]);
  });

  it("rest the grains where they end under reduced motion", () => {
    const at = { ...spent, reducedMotion: true };
    const reach = (age: number): number =>
      Math.max(
        ...grains(air(RENDING, reap(age, [{}], at)))
          .map(middle)
          .map((p) => Math.hypot(p.x - HER.x, p.y - HER.y)),
      );
    expect(reach(0)).toBeCloseTo(ACTOR_RADIUS + RING_TO, 5);
    expect(reach(STILL_FLASH - 0.01)).toBeCloseTo(ACTOR_RADIUS + RING_TO, 5);
    expect(grains(air(RENDING, reap(0, [{}], at))).length).toBeLessThanOrEqual(GRAINS);
  });

  it("send the light of each foe that lost an enchantment up off its far rim, from 0.1 to 0.3 s", () => {
    const arcs = (age: number, foes: readonly Partial<ImpactHit>[]): Mark[] =>
      taken(air(RENDING, reap(age, foes, spent)));
    expect(arcs(0.15, [{}])).toEqual([]);
    expect(arcs(0.15, [...took, { at: CLEAVED }])).toHaveLength(1);
    expect(arcs(0.15, [...took, { at: CLEAVED, removedEnchantments: 2 }])).toHaveLength(2);
    expect(arcs(0.099, took)).toEqual([]);
    expect(arcs(0.301, took)).toEqual([]);
    const [first] = arcs(0.1, took);
    expect(first?.points).toHaveLength(13);
    for (const p of first?.points ?? []) {
      expect(Math.hypot(p.x - CHEST.x, p.y - CHEST.y)).toBeCloseTo(ACTOR_RADIUS - 1, 5);
      expect(p.x).toBeGreaterThan(CHEST.x);
    }
    const [late] = arcs(0.29, took);
    expect(late?.points[6]?.y).toBeLessThan((first?.points[6]?.y ?? 0) - 4);
    expect(late?.alpha).toBeLessThan(first?.alpha ?? 0);
  });

  it("keep the taken light on the rim and fading under reduced motion", () => {
    const still = (age: number): Mark | undefined =>
      taken(air(RENDING, reap(age, took, { ...spent, reducedMotion: true })))[0];
    expect(still(0.1)?.points).toEqual(still(0)?.points);
    expect(still(0.1)?.alpha).toBeLessThan(still(0)?.alpha ?? 0);
    expect(still(STILL_FLASH)).toBeUndefined();
  });

  const gift = (age: number, at: Partial<ImpactFrame> = {}, healedFor = 180): Mark[] =>
    air(IMBUE, reap(age, [{ damage: 0, healed: 1, healedFor }], at));
  const washed = (drawn: readonly Mark[]): Mark[] => inked(drawn, "strokeCircle", HOLY_LIGHT);
  const motes = (drawn: readonly Mark[]): Mark[] => inked(drawn, "fillCircle", HOLY_MOTE);
  const blooms = (drawn: readonly Mark[]): Mark[] => inked(drawn, "fillCircle", HOLY_CORE);

  it("light the wash in her alone, inside her rim, and put it out as the motes leave", () => {
    const drawn = washed(gift(0.1));
    expect(drawn).not.toEqual([]);
    for (const ring of drawn) {
      expect(middle(ring).x).toBeCloseTo(HER.x, 5);
      expect(middle(ring).y).toBeCloseTo(HER.y, 5);
      expect(Math.max(...ring.points.map((p) => p.x)) - HER.x).toBeLessThanOrEqual(ACTOR_RADIUS);
    }
    expect(washed(gift(0.35))).toEqual([]);
  });

  it("carry seven motes from her chest to the ally's, thinning to the last", () => {
    const from = chestAt(HER, 2 * ACTOR_RADIUS);
    expect(motes(gift(0.09))).toEqual([]);
    const drawn = motes(gift(0.4));
    expect(drawn).toHaveLength(7);
    for (const p of drawn.map(middle)) {
      expect(p.x).toBeGreaterThan(from.x);
      expect(p.x).toBeLessThan(CHEST.x);
      expect(p.y).toBeLessThan(Math.max(from.y, CHEST.y));
    }
    const widths = drawn.map((mark) => mark.width);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(motes(gift(0.8))).toEqual([]);
  });

  it("open the bloom at the ally's chest, sized by the heal, past the cap a strike is held to", () => {
    // Its heart at full size, as reduced motion holds it.
    for (const healedFor of [0, 180]) {
      const [heart] = blooms(gift(0, { reducedMotion: true }, healedFor));
      expect(heart?.width).toBeCloseTo(answerBloom(healedFor) * 0.55, 5);
      expect(heart && middle(heart)).toEqual(CHEST);
    }
    expect(blooms(gift(0.44))).toEqual([]);
    expect(blooms(gift(AIR_CAP + 0.1))).toHaveLength(1);
    expect(artOf(IMBUE).life(reap(0))).toBe(1);
    expect(gift(1)).toEqual([]);
    expect(blooms(gift(1))).toEqual([]);
  });

  it("play on an ally already full, and give the bloom alone with her unseen", () => {
    const used = { kind: "skill-used", casterId: "me", targetId: "ally", skillId: IMBUE } as const;
    expect(strikeSent(IMBUE, [used])?.hits).toMatchObject([{ id: "ally", healedFor: 0 }]);
    const unseen = { casterFeet: undefined, caster: undefined };
    expect(gift(0.3, unseen)).toEqual([]);
    const drawn = gift(0.7, unseen);
    expect(blooms(drawn)).toHaveLength(1);
    expect([...washed(drawn), ...motes(drawn)]).toEqual([]);
  });

  it("hold what they paint round her inside casterBounds", () => {
    for (const [id, age] of [
      [RENDING, 0.29],
      [IMBUE, 0.15],
    ] as const) {
      const { near, outside } = nearCaster(artOf(id), reap(age, took, spent), 36);
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    }
  });

  it("show Imbue Health's wash and bloom together under reduced motion, with no motes", () => {
    const still = gift(0, { reducedMotion: true });
    expect(washed(still)).not.toEqual([]);
    expect(blooms(still)).toHaveLength(1);
    expect(motes(still)).toEqual([]);
    expect(gift(STILL_FLASH - 0.001, { reducedMotion: true })).toEqual(still);
    expect(gift(STILL_FLASH, { reducedMotion: true })).toEqual([]);
  });
});
