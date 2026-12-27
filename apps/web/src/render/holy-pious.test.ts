import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  onBodyOf,
  type Point,
  signatureOf,
} from "./skill-signatures.js";
import { GRAINS_ALONE, HELD_RADIUS, SAND_EDGE } from "./holy-pious.js";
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
  bodyArt,
  hit,
  type Mark,
  marks,
  nearCaster,
  onBody,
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
import { chestAt, IRON, IRON_DARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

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

describe("the stances and the charge (G3) (#6037)", () => {
  const FURY = "dervish.heart-of-fury";
  const PIOUS_FURY = "dervish.pious-fury";
  const HASTE = "dervish.pious-haste";
  const EXTEND = "dervish.extend-enchantments";
  const worn = (id: string, frame: OnBodyFrame): Mark[] =>
    marks((painter) => {
      bodyArt(id).paintUnder(painter, frame);
      bodyArt(id).paintOver(painter, frame);
    });
  const ending = (id: string, frame: OnBodyFrame, t: number): Mark[] =>
    marks((painter) => {
      bodyArt(id).end?.paint(painter, frame, t);
    });
  /** The colours the lit side of its marks is drawn in, its iron outline aside. */
  const edges = (drawn: readonly Mark[]): Set<number> =>
    new Set(
      drawn.filter((m) => m.name === "strokePoints" && m.colour !== IRON).map((m) => m.colour),
    );
  const steel = (drawn: readonly Mark[]): number => inked(drawn, "fillPoints", STEEL).length;

  it("give Heart of Fury three teeth and Pious Fury two, lit in sand, gone in the plain fade", () => {
    for (const [id, teeth] of [
      [FURY, 3],
      [PIOUS_FURY, 2],
    ] as const) {
      const drawn = worn(id, onBody(12));
      expect(steel(drawn), id).toBe(teeth);
      expect(edges(drawn), id).toEqual(new Set([SAND_EDGE]));
      const half = ending(id, onBody(16), 0.5);
      expect(steel(half), id).toBe(teeth);
      expect(half[0]?.alpha, id).toBeCloseTo(0.5, 5);
    }
  });

  it("light Pious Haste's stride in sand, and the run's in Holy's light, worn and fading", () => {
    const moving = { x: 0, y: -1 };
    for (const [statusId, colour] of [
      ["pious-haste", SAND_EDGE],
      ["pious-haste-run", HOLY_LIGHT],
    ] as const) {
      expect(onBodyOf(statusId)?.art, statusId).toBe(signatureOf(HASTE)?.onBody);
      const drawn = worn(HASTE, onBody(12, { statusId, moving }));
      expect(steel(drawn), statusId).toBe(2);
      expect(edges(drawn), statusId).toEqual(new Set([colour]));
      const fading = ending(HASTE, onBody(16, { statusId, moving }), 0.5);
      expect(edges(fading), statusId).toEqual(new Set([colour]));
    }
  });

  it("shed the grains as the two Pious stances are taken, only when they took an enchantment", () => {
    const lost = { kind: "status-removed", targetId: "me", statusId: "mystic-vigor" } as const;
    for (const id of [HASTE, PIOUS_FURY]) {
      expect(strikeSent(id, [lost])?.casterRemoved, id).toEqual(["mystic-vigor"]);
      expect(strikeSent(id, []), id).toBeUndefined();
      const drawn = air(id, reap(0.1, [], { casterRemoved: ["mystic-vigor"] }));
      expect(inked(drawn, "fillCircle", SAND_GRAIN), id).not.toEqual([]);
    }
    expect(signatureOf(FURY)?.impact).toBeUndefined();
  });

  const FEET: Point = { x: 200, y: 300 };
  const TALL = 14;
  const HEART = chestAt(FEET, TALL);
  const discs = (drawn: readonly Mark[]): Mark[] => inked(drawn, "fillCircle", HOLY_LIGHT);
  const rings = (drawn: readonly Mark[]): Mark[] => inked(drawn, "strokeCircle", HOLY_LIGHT);
  const radiusOf = (mark: Mark | undefined): number =>
    mark === undefined ? 0 : Math.max(...mark.points.map((p) => p.x)) - middle(mark).x;

  it("hold Extend Enchantments' light at the chest, four discs inside the wash, open in 0.2 s", () => {
    const whole = discs(worn(EXTEND, onBody(12)));
    expect(whole).toHaveLength(4);
    for (const disc of whole) {
      expect(middle(disc).x).toBeCloseTo(HEART.x, 5);
      expect(middle(disc).y).toBeCloseTo(HEART.y, 5);
      expect(disc.alpha).toBeCloseTo(0.3, 5);
    }
    expect(whole.map(radiusOf).map((r) => Math.round(r * 10) / 10)).toEqual([5.5, 4.4, 3.3, 2.2]);
    expect(HELD_RADIUS).toBeLessThan(14 - 3.5);
    for (const [clock, radius] of [
      [10.1, HELD_RADIUS / 2],
      [10.2, HELD_RADIUS],
    ] as const) {
      expect(radiusOf(discs(worn(EXTEND, onBody(clock)))[0])).toBeCloseTo(radius, 5);
    }
    expect(discs(worn(EXTEND, onBody(10, { reducedMotion: true })))).toEqual(whole);
    expect(discs(worn(EXTEND, onBody(10, { startedAt: null })))).toEqual(whole);
  });

  it("send it out into the rim when a prayer spent it, sliding from the chest to the feet", () => {
    const spent = onBody(12, { spentBy: "dervish.mystic-vigor" });
    expect(bodyArt(EXTEND).end?.seconds).toBe(0.3);
    for (const [t, radius, centre] of [
      [0, HELD_RADIUS, HEART],
      [1, 13, FEET],
    ] as const) {
      const drawn = rings(ending(EXTEND, spent, t));
      expect(drawn).toHaveLength(2);
      for (const ring of drawn) {
        expect(radiusOf(ring)).toBeCloseTo(radius, 5);
        expect(middle(ring).x).toBeCloseTo(centre.x, 5);
        expect(middle(ring).y).toBeCloseTo(centre.y, 5);
      }
    }
    expect(discs(ending(EXTEND, spent, 0.5))[0]?.alpha).toBeCloseTo(0.15, 5);
  });

  it("fade it in place when it ran out, and spent too under reduced motion", () => {
    for (const at of [{}, { spentBy: "dervish.mystic-vigor", reducedMotion: true }]) {
      const drawn = ending(EXTEND, onBody(20, at), 0.5);
      expect(rings(drawn)).toEqual([]);
      expect(discs(drawn)).toHaveLength(4);
      for (const disc of discs(drawn)) {
        expect(middle(disc).y).toBeCloseTo(HEART.y, 5);
        expect(disc.alpha).toBeCloseTo(0.15, 5);
      }
    }
  });

  it("keep the held light inside its bounds, worn and ending", () => {
    const box = bodyArt(EXTEND).bounds(FEET.x, FEET.y, TALL, 14);
    const spent = onBody(12, { spentBy: "dervish.mystic-vigor" });
    const drawn = [
      ...worn(EXTEND, onBody(12)),
      ...[0, 0.5, 1].flatMap((t) => ending(EXTEND, spent, t)),
    ];
    for (const p of drawn.flatMap((mark) => mark.points)) {
      expect(p.x).toBeGreaterThanOrEqual(box.left);
      expect(p.x).toBeLessThanOrEqual(box.right);
      expect(p.y).toBeGreaterThanOrEqual(box.top);
      expect(p.y).toBeLessThanOrEqual(box.bottom);
    }
  });
});
