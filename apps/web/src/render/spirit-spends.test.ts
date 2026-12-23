import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, nearCaster, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  onBodyOf,
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { bindLinks } from "./spirit-bindings.js";
import { SPIRIT_GATHER } from "./spirit-channel.js";
import { castHand } from "./spirit-heal-vocab.js";
import { SHARD_W } from "./spirit-channel-vocab.js";
import { HAND_CAST } from "./spirit-heals.js";
import { HAND_STRIKE } from "./spirit-strikes.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import {
  CONSUME_SOUL,
  FEAST_OF_SOULS,
  LORD_PRICE,
  LORD_WORN,
  RECLAIM_ESSENCE,
  RUPTURE_SOUL,
  SPIRIT_TAKE_CAST,
  SPIRIT_TAKEN,
  SPIRIT_TO_FLESH,
  spendHitBounds,
  spentBounds,
} from "./spirit-spends.js";
import {
  BIND_SHORT,
  BIND_STEP,
  lordHand,
  SPENT_R,
  SPENT_R0,
  SPENT_RY,
  SPENT_SECONDS,
  spentReach,
  spentRing,
} from "./spirit-spend-vocab.js";
import { ASH, ASH_DARK, IRON, IRON_LIT, SPIRIT_CORE } from "./spirit-vocab.js";
import { SETTLE_LIT_SECONDS, SETTLE_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

const FIVE: readonly [string, ImpactArt][] = [
  ["ritualist.rupture-soul", RUPTURE_SOUL],
  ["ritualist.spirit-to-flesh", SPIRIT_TO_FLESH],
  ["ritualist.feast-of-souls", FEAST_OF_SOULS],
  ["ritualist.reclaim-essence", RECLAIM_ESSENCE],
  ["ritualist.consume-soul", CONSUME_SOUL],
];

/** Her, standing far off at the left: nothing a hit's art draws reaches her. */
const HER = { casterFeet: { x: 60, y: 300 }, caster: { x: 60, y: 279 } };
const SPENT = { x: 250, y: 320 };

function paid(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** A frame at `age` with her far off, no Energy, nothing spent, and `hits`. */
function spend(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { ...HER, hits, energy: false, spent: undefined, ...at });
}

/** The spend's ring: its ash-dark under-stroke, 3 px, closed. */
const rings = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === ASH_DARK && mark.width === 3,
  );
/** The spend's flash: core circles. */
const flashes = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE);
/** Board F's shard: the ash splinter, its body stroke. */
const shards = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === SHARD_W,
  );
/** Board A's band: the 3.2 px ash stroke across the eyes. */
const bands = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 3.2);
/** The climb's core thread: board C's mend, 2.2 px of core. */
const climbs = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_CORE && mark.width === 2.2,
  );
/** The take's ground: 7D1's ring, ash dark, 1.4 px. */
const takes = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === ASH_DARK && mark.width === 1.4,
  );
/** Anything within 30 px of her hand. */
const gathers = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.points.some((p) => Math.hypot(p.x - 60, p.y - 279) <= 30));

const near = (mark: Mark, at: Point, reach = 30): boolean =>
  mark.points.every((p) => Math.hypot(p.x - at.x, p.y - at.y) <= reach + 40);

/** Whether `shard` points away from `from`: its tail to its tip runs along `from` to the body. */
function pointsAwayFrom(shard: Mark, from: Point, body: Point): boolean {
  const [tail, tip] = shard.points;
  if (tail === undefined || tip === undefined) {
    return false;
  }
  return (tip.x - tail.x) * (body.x - from.x) + (tip.y - tail.y) * (body.y - from.y) > 0;
}

function upright(shard: Mark): boolean {
  const [tail, tip] = shard.points;
  return Math.abs((tail?.x ?? 0) - (tip?.x ?? 1)) < 1e-6;
}

const FACINGS: readonly Point[] = Array.from({ length: 8 }, (_, k) => ({
  x: Math.cos((k / 8) * Math.PI * 2),
  y: Math.sin((k / 8) * Math.PI * 2),
}));

describe("Spawning Power board J, the spent spirits (#5681)", () => {
  it.each(FIVE)("%s is board E's hand cast and its spend", (id, art) => {
    expect(RITUALIST_SIGNATURES[id]).toEqual({ cast: HAND_CAST, impact: art });
    expect(signatureOf(id)?.impact).toBe(art);
    expect(signatureOf(id)?.cast).toBe(HAND_CAST);
  });

  describe("spentRing", () => {
    const feet = { x: 200, y: 200 };
    const ringOf = (t: number): Mark[] =>
      marks((painter) => {
        spentRing(painter, painter, feet, t, () => 0.5);
      });

    it("grows its ring from SPENT_R0 to SPENT_R, foreshortened by SPENT_RY", () => {
      for (const [t, r] of [
        [0, SPENT_R0],
        [1, SPENT_R],
      ] as const) {
        const [ring] = rings(ringOf(t));
        const xs = ring?.points.map((p) => p.x) ?? [];
        const ys = ring?.points.map((p) => p.y) ?? [];
        expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * r, 0);
        expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(2 * r * SPENT_RY, 0);
      }
    });

    it("flashes at the feet only over its first half", () => {
      expect(flashes(ringOf(0.2)).length).toBeGreaterThan(0);
      expect(flashes(ringOf(0.6))).toEqual([]);
    });

    it("goes level and out, never up past the ring's own depth", () => {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        for (const point of ringOf(t).flatMap((mark) => mark.points)) {
          expect(point.y).toBeGreaterThanOrEqual(feet.y - spentReach.up);
          expect(point.y).toBeGreaterThanOrEqual(feet.y - SPENT_R * SPENT_RY * 1.12 - 4);
        }
      }
    });

    it("leaves a half undrawn for a painter left out", () => {
      const ground = marks((painter) => {
        spentRing(painter, undefined, feet, 0.2, () => 0.5);
      });
      const air = marks((painter) => {
        spentRing(undefined, painter, feet, 0.2, () => 0.5);
      });
      expect(flashes(ground)).toEqual([]);
      expect(rings(air)).toEqual([]);
      expect(flashes(air).length).toBeGreaterThan(0);
    });
  });

  describe.each(FIVE)("%s's spend", (_id, art) => {
    it("plays only with spent set, the same far from the hits", () => {
      const healedFoe = [hit({ damage: 1, healed: 1 })];
      expect(rings(paid(art, spend(0.2, healedFoe)))).toEqual([]);
      for (const spent of [SPENT, { x: 1600, y: -900 }]) {
        const frame = spend(0.2, healedFoe, { spent });
        const [ring] = rings(paid(art, frame));
        expect(ring).toBeDefined();
        expect(ring !== undefined && near(ring, spent)).toBe(true);
        expect(art.life(frame)).toBeGreaterThanOrEqual(SPENT_SECONDS);
      }
    });

    it("plays the spend alone when nothing else was paid", () => {
      const frame = spend(0.2, [], { spent: SPENT });
      expect(art.life(frame)).toBe(SPENT_SECONDS);
      expect(rings(paid(art, frame))).toHaveLength(1);
      expect(art.life(spend(0.2, []))).toBe(0);
    });

    it("holds the spend inside spentBounds", () => {
      expect(art.spentBounds?.(SPENT)).toEqual(spentBounds(SPENT));
      const box = spentBounds(SPENT);
      for (const age of [0, 0.15, 0.3, 0.59]) {
        const all = paid(art, spend(age, [], { spent: SPENT }));
        for (const point of all.flatMap((mark) => mark.points)) {
          expect(point.x).toBeGreaterThanOrEqual(box.left);
          expect(point.x).toBeLessThanOrEqual(box.right);
          expect(point.y).toBeGreaterThanOrEqual(box.top);
          expect(point.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    });

    it("draws the same for any amount", () => {
      const at = (damage: number, healed: number, healedFor: number): Mark[] =>
        paid(
          art,
          spend(0.3, [hit({ damage, healed, healedFor, targeted: true })], {
            spent: SPENT,
            energy: true,
          }),
        );
      expect(at(3, 2, 500)).toEqual(at(1, 1, 50));
    });

    it("stills under reduced motion: the ring at its last radius, no flash", () => {
      const frame = spend(0, [], { spent: SPENT, reducedMotion: true });
      const all = paid(art, frame);
      const [ring] = rings(all);
      const xs = ring?.points.map((p) => p.x) ?? [];
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * SPENT_R, 0);
      expect(flashes(all)).toEqual([]);
    });
  });

  describe("RUPTURE_SOUL", () => {
    const foes = [hit({ at: { x: 300, y: 300 } }), hit({ at: { x: 200, y: 380 }, damage: 3 })];

    it("throws a shard into each foe hurt, away from the spent spirit", () => {
      const all = shards(paid(RUPTURE_SOUL, spend(0.2, foes, { spent: SPENT })));
      expect(all).toHaveLength(2);
      all.forEach((shard, index) => {
        expect(pointsAwayFrom(shard, SPENT, foes[index]?.at ?? SPENT)).toBe(true);
      });
    });

    it("stands the shards upright when the spirit's place is not known", () => {
      const all = shards(paid(RUPTURE_SOUL, spend(0.2, foes)));
      expect(all).toHaveLength(2);
      expect(all.every(upright)).toBe(true);
    });

    it("bands only a foe Blinded, and shards none unhurt", () => {
      const all = paid(
        RUPTURE_SOUL,
        spend(0.2, [hit({ applied: ["blind"] }), hit({ at: { x: 400, y: 300 }, damage: 0 })], {
          spent: SPENT,
        }),
      );
      expect(bands(all)).toHaveLength(1);
      expect(shards(all)).toHaveLength(1);
    });

    it("draws nothing at a marked hit", () => {
      const all = paid(RUPTURE_SOUL, spend(0.2, [hit({ applied: ["blind"], marked: true })]));
      expect(bands(all)).toEqual([]);
      expect(shards(all)).toEqual([]);
    });
  });

  describe.each([
    ["SPIRIT_TO_FLESH", SPIRIT_TO_FLESH],
    ["FEAST_OF_SOULS", FEAST_OF_SOULS],
  ] as const)("%s", (_name, art) => {
    it("climbs each hit healed, none unhealed, and draws no ring but the spend", () => {
      const all = paid(
        art,
        spend(
          0.3,
          [
            hit({ at: { x: 300, y: 300 }, damage: 0, healed: 1 }),
            hit({ at: { x: 900, y: 100 }, damage: 0, healed: 2 }),
            hit({ at: { x: 400, y: 300 }, damage: 1, healed: 0 }),
          ],
          { spent: SPENT },
        ),
      );
      expect(climbs(all)).toHaveLength(2);
      expect(rings(all)).toHaveLength(1);
      expect(shards(all)).toEqual([]);
      expect(takes(all)).toEqual([]);
    });
  });

  describe("RECLAIM_ESSENCE", () => {
    it("gathers at her hand only when it gave Energy", () => {
      expect(
        gathers(paid(RECLAIM_ESSENCE, spend(0.3, [], { energy: true }))).length,
      ).toBeGreaterThan(0);
      expect(gathers(paid(RECLAIM_ESSENCE, spend(0.3, [], { spent: SPENT })))).toEqual([]);
    });

    it("gathers nothing once she has gone, and keeps the spend", () => {
      const all = paid(
        RECLAIM_ESSENCE,
        spend(0.3, [], { energy: true, caster: undefined, casterFeet: undefined, spent: SPENT }),
      );
      expect(gathers(all)).toEqual([]);
      expect(rings(all)).toHaveLength(1);
    });

    it("declares casterBounds that hold the gather at its hand", () => {
      const { near: count, outside } = nearCaster(
        RECLAIM_ESSENCE,
        spend(0.3, [], { energy: true }),
        40,
      );
      expect(count).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  describe("CONSUME_SOUL", () => {
    const foe = hit({ at: { x: 300, y: 300 }, targeted: true });
    const pets = [hit({ at: { x: 380, y: 340 } }), hit({ at: { x: 240, y: 380 }, damage: 2 })];
    const her = hit({ at: { x: 60, y: 300 }, damage: 0, healed: 1 });

    it("takes from the foe, climbs on her, and shards each other foe hurt away from the foe", () => {
      const all = paid(CONSUME_SOUL, spend(0.2, [foe, ...pets, her], { spent: SPENT }));
      expect(takes(all)).toHaveLength(1);
      expect(takes(all).every((mark) => near(mark, foe.at, 12))).toBe(true);
      expect(climbs(all)).toHaveLength(1);
      const thrown = shards(all);
      expect(thrown).toHaveLength(2);
      thrown.forEach((shard, index) => {
        expect(pointsAwayFrom(shard, foe.at, pets[index]?.at ?? foe.at)).toBe(true);
      });
    });

    it("stands the shards upright with no foe named, and takes from none", () => {
      const all = paid(CONSUME_SOUL, spend(0.2, pets));
      expect(takes(all)).toEqual([]);
      expect(shards(all)).toHaveLength(2);
      expect(shards(all).every(upright)).toBe(true);
    });

    it("takes alone from a foe with no creature near, at full Health", () => {
      const all = paid(CONSUME_SOUL, spend(0.2, [foe]));
      expect(takes(all)).toHaveLength(1);
      expect(shards(all)).toEqual([]);
      expect(climbs(all)).toEqual([]);
    });
  });

  describe("the line over each body (r+8)", () => {
    const BODIES = [
      ["a player", 28],
      ["a binding spirit", 22],
      ["a short creature", 14],
      ["the tallest body", TALLEST_BODY],
    ] as const;

    it.each(FIVE)("%s keeps every point under r+8 of the body it is on", (_id, art) => {
      for (const [name, tall] of BODIES) {
        for (const facing of FACINGS) {
          const at = { x: 300, y: 300 };
          const body = hit({
            at,
            tall,
            facing,
            damage: 1,
            healed: 1,
            targeted: true,
            applied: ["blind"],
          });
          for (const age of [0, 0.1, 0.2, 0.3, 0.5, 0.7]) {
            for (const reducedMotion of [false, true]) {
              const all = paid(art, spend(age, [body], { reducedMotion }));
              for (const point of all.flatMap((mark) => mark.points)) {
                expect(point.y, `${name} ${String(age)}`).toBeGreaterThanOrEqual(at.y - tall - 8);
              }
            }
          }
        }
      }
    });

    it("keeps the gather under her line at every facing", () => {
      for (const facing of FACINGS) {
        const all = paid(
          RECLAIM_ESSENCE,
          spend(0.3, [], {
            energy: true,
            shoutedFrom: { at: HER.casterFeet, facing, radius: 13 },
          }),
        );
        const tall = (HER.casterFeet.y - HER.caster.y) / 0.75;
        for (const point of all.flatMap((mark) => mark.points)) {
          expect(point.y).toBeGreaterThanOrEqual(HER.casterFeet.y - tall - 8);
        }
      }
    });

    it("keeps the spend under a binding spirit's line where it stood", () => {
      for (const [, art] of FIVE) {
        const all = paid(art, spend(0.1, [], { spent: SPENT }));
        for (const point of all.flatMap((mark) => mark.points)) {
          expect(point.y).toBeGreaterThanOrEqual(SPENT.y - 22 - 8);
        }
      }
    });
  });

  it.each(FIVE)("%s holds each hit's payoff inside hitBounds", (_id, art) => {
    const at = { x: 300, y: 300 };
    const box = spendHitBounds(at.x, at.y, 0);
    expect(art.hitBounds?.(at)).toEqual(box);
    for (const tall of [14, 28, TALLEST_BODY]) {
      for (const age of [0, 0.2, 0.4, 0.7]) {
        const all = paid(
          art,
          spend(age, [hit({ at, tall, healed: 1, targeted: true, applied: ["blind"] })]),
        );
        for (const point of all.flatMap((mark) => mark.points)) {
          expect(point.x).toBeGreaterThanOrEqual(box.left);
          expect(point.x).toBeLessThanOrEqual(box.right);
          expect(point.y).toBeGreaterThanOrEqual(box.top);
          expect(point.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it.each(FIVE)("%s draws nothing once its life has played", (_id, art) => {
    const paidAll = {
      spent: SPENT,
      energy: true,
    };
    const hits = [
      hit({ healed: 1, targeted: true, applied: ["blind"] }),
      hit({ at: { x: 380, y: 300 } }),
    ];
    for (const reducedMotion of [false, true]) {
      const life = art.life(spend(0, hits, { ...paidAll, reducedMotion }));
      expect(life).toBeGreaterThan(0);
      expect(paid(art, spend(life + 0.01, hits, { ...paidAll, reducedMotion }))).toEqual([]);
    }
  });

  it("puts no shard, band, climb or take where nothing was paid", () => {
    for (const [, art] of FIVE) {
      const all = paid(art, spend(0.2, [hit({ damage: 0, healed: 0 })]));
      expect(shards(all)).toEqual([]);
      expect(bands(all)).toEqual([]);
      expect(climbs(all)).toEqual([]);
      expect(takes(all)).toEqual([]);
    }
  });
});

describe("Spawning Power board J, the signets and the lords (#5678)", () => {
  const SPIRIT_AT = { x: 300, y: 300 };
  /** Her, 100 px left of the spirit, standing as the scene stands a player. */
  const SHE = { casterFeet: { x: 200, y: 300 }, caster: { x: 200, y: 279 } };
  const spirit = (at: Partial<ImpactHit> = {}): ImpactHit =>
    hit({ at: SPIRIT_AT, tall: 22, damage: 0, targeted: true, ...at });
  const taken = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, { ...SHE, at: SPIRIT_AT, hits: [spirit()], energy: false, ...at });
  /** Board A's chain: its oval links, 1.7 px of iron. */
  const links = (all: readonly Mark[]): Mark[] =>
    all.filter(
      (mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.width === 1.7,
    );
  /** Board A's stake: its iron body. */
  const stakes = (all: readonly Mark[]): Mark[] =>
    all.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON);
  const ys = (all: readonly Mark[]): number[] => all.flatMap((mark) => mark.points.map((p) => p.y));
  const xs = (all: readonly Mark[]): number[] => all.flatMap((mark) => mark.points.map((p) => p.x));
  const centre = (mark: Mark): Point => {
    const n = mark.points.length;
    return {
      x: mark.points.reduce((sum, p) => sum + p.x, 0) / n,
      y: mark.points.reduce((sum, p) => sum + p.y, 0) / n,
    };
  };

  it("resolves the five through signatureOf with their hooks", () => {
    expect(signatureOf("ritualist.signet-of-creation")).toEqual({ impact: SPIRIT_GATHER });
    expect(signatureOf("ritualist.signet-of-binding")).toEqual({
      cast: SPIRIT_TAKE_CAST,
      impact: SPIRIT_TAKEN,
    });
    expect(signatureOf("ritualist.doom")).toEqual({ cast: HAND_CAST, impact: HAND_STRIKE });
    expect(signatureOf("ritualist.ritual-lord")).toEqual({ onBody: LORD_WORN, impact: LORD_PRICE });
    expect(signatureOf("ritualist.soul-twisting")).toEqual({ onBody: LORD_WORN });
    expect(onBodyOf("ritual-lord")).toEqual({ skillId: "ritualist.ritual-lord", art: LORD_WORN });
    expect(onBodyOf("soul-twisting")).toEqual({
      skillId: "ritualist.soul-twisting",
      art: LORD_WORN,
    });
  });

  describe("SPIRIT_TAKE_CAST", () => {
    const feet = { x: 100, y: 100 };
    const castOf = (beat: CastFrame["beat"], at: Partial<CastFrame> = {}): CastFrame => ({
      hand: { x: 112, y: 83 },
      feet,
      facing: { x: 1, y: 0 },
      beat,
      corpses: [],
      clock: 3,
      reducedMotion: false,
      seed: 5,
      ...at,
    });
    const casting = (progress: number): CastFrame["beat"] => ({
      phase: "casting",
      skillId: "ritualist.signet-of-binding",
      progress,
      seconds: 2,
    });
    const laid = (frame: CastFrame): Mark[] =>
      marks((painter) => {
        SPIRIT_TAKE_CAST.paintGround(painter, frame);
        SPIRIT_TAKE_CAST.paintAir(painter, frame);
      });

    it("lays bindLinks links along her facing while casting", () => {
      for (const progress of [0.1, 0.5, 1]) {
        const frame = castOf(casting(progress));
        const chainLinks = links(laid(frame)).map(centre);
        expect(chainLinks).toHaveLength(Math.ceil(bindLinks(frame) / 2));
        const hand = castHand(feet, CASTER_TALL, frame.facing);
        for (const link of chainLinks) {
          expect(link.x).toBeGreaterThan(hand.x);
          expect(link.x).toBeLessThanOrEqual(hand.x + bindLinks(frame) * BIND_STEP);
        }
      }
    });

    it("paints nothing on release: the land is the impact's", () => {
      expect(laid(castOf({ phase: "released", skillId: "x", since: 0.05 }))).toEqual([]);
    });

    it("drops the laid links loose when stopped, unlit", () => {
      const stopped = castOf({ phase: "stopped", skillId: "x", since: 0.1, progress: 0.5 });
      const all = laid(stopped);
      expect(links(all).length).toBeGreaterThan(0);
      expect(all.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
      expect(laid(castOf({ phase: "stopped", skillId: "x", since: 0.4, progress: 0.5 }))).toEqual(
        [],
      );
    });

    it("draws nothing while casting under reduced motion, nor when stopped", () => {
      expect(laid(castOf(casting(0.6), { reducedMotion: true }))).toEqual([]);
      const stopped = { phase: "stopped", skillId: "x", since: 0.1, progress: 0.5 } as const;
      expect(laid(castOf(stopped, { reducedMotion: true }))).toEqual([]);
    });

    it("holds the lay under her bar line at every facing", () => {
      for (const facing of FACINGS) {
        for (const progress of [0.3, 1]) {
          const top = feet.y - CASTER_TALL - 8;
          for (const y of ys(laid(castOf(casting(progress), { facing })))) {
            expect(y).toBeGreaterThanOrEqual(top - 1e-6);
          }
        }
      }
    });
  });

  describe("SPIRIT_TAKEN", () => {
    it("snaps the chain from her hand to 6 px short of the spirit's feet, the stake and the flash there", () => {
      const frame = taken(0.05);
      const all = paid(SPIRIT_TAKEN, frame);
      const hand = castHand(SHE.casterFeet, 28, { x: 1, y: 0 });
      const end = { x: SPIRIT_AT.x - BIND_SHORT, y: SPIRIT_AT.y };
      const want = Math.max(4, Math.round((end.x - hand.x) / BIND_STEP));
      expect(links(all)).toHaveLength(Math.ceil(want / 2));
      for (const link of links(all).map(centre)) {
        expect(link.x).toBeGreaterThan(hand.x);
        expect(link.x).toBeLessThan(end.x);
      }
      const [body] = stakes(all);
      expect(body).toBeDefined();
      expect(Math.min(...xs(body ? [body] : []))).toBeCloseTo(end.x - 2.2, 6);
      const flash = all.filter(
        (mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE && mark.width === 1.6,
      );
      expect(flash.map(centre)).toEqual([{ x: end.x, y: end.y - 4 }]);
    });

    it("draws at least four links for a spirit at her feet", () => {
      const close = taken(0.05, { hits: [spirit({ at: { x: 230, y: 300 } })] });
      expect(links(paid(SPIRIT_TAKEN, close))).toHaveLength(2);
    });

    it("pays the price only when she paid, the same for any amount", () => {
      const rings = (frame: ImpactFrame): Mark[] => takes(paid(SPIRIT_TAKEN, frame));
      expect(rings(taken(0.2))).toEqual([]);
      const one = paid(SPIRIT_TAKEN, taken(0.2, { casterPaid: 1 }));
      expect(takes(one).length).toBeGreaterThan(0);
      expect(paid(SPIRIT_TAKEN, taken(0.2, { casterPaid: 500 }))).toEqual(one);
    });

    it("paints nothing with no hit, and the stake alone once she has gone", () => {
      expect(SPIRIT_TAKEN.life(taken(0, { hits: [] }))).toBe(0);
      expect(paid(SPIRIT_TAKEN, taken(0.1, { hits: [] }))).toEqual([]);
      const gone = paid(
        SPIRIT_TAKEN,
        taken(0.1, { caster: undefined, casterFeet: undefined, casterPaid: 80 }),
      );
      expect(links(gone)).toEqual([]);
      expect(takes(gone)).toEqual([]);
      expect(stakes(gone)).toHaveLength(1);
    });

    it("plays on the spirit it was cast on", () => {
      expect(SPIRIT_TAKEN.emptyTarget).toBe(true);
    });

    it("keeps the stake and the chain's spirit end in bounds, the hand end and the price in casterBounds", () => {
      const frame = taken(0.1, { casterPaid: 80 });
      const box = SPIRIT_TAKEN.bounds(SPIRIT_AT.x, SPIRIT_AT.y, 0);
      const all = paid(SPIRIT_TAKEN, frame);
      for (const p of all.flatMap((mark) => mark.points)) {
        if (Math.hypot(p.x - SPIRIT_AT.x, p.y - SPIRIT_AT.y) <= BIND_SHORT + BIND_STEP) {
          expect(p.x).toBeGreaterThanOrEqual(box.left);
          expect(p.x).toBeLessThanOrEqual(box.right);
          expect(p.y).toBeGreaterThanOrEqual(box.top);
          expect(p.y).toBeLessThanOrEqual(box.bottom);
        }
      }
      for (const p of stakes(all).flatMap((mark) => mark.points)) {
        expect(p.y).toBeGreaterThanOrEqual(box.top);
      }
      expect(nearCaster(SPIRIT_TAKEN, frame, 30).outside).toEqual([]);
    });

    it("holds the reduced-motion chain whole for the land", () => {
      const still = (age: number): Mark[] =>
        links(paid(SPIRIT_TAKEN, taken(age, { reducedMotion: true })));
      expect(still(0.5)).toEqual(still(0));
    });
  });

  describe("LORD_PRICE", () => {
    const her = hit({ at: SHE.casterFeet, marked: true, damage: 0 });
    it("pays the price only when she paid", () => {
      const lord = (casterPaid: number): ImpactFrame =>
        strike(0.2, { ...SHE, at: SHE.casterFeet, hits: [her], casterPaid });
      expect(LORD_PRICE.life(lord(0))).toBe(0);
      expect(paid(LORD_PRICE, lord(0))).toEqual([]);
      expect(takes(paid(LORD_PRICE, lord(56))).length).toBeGreaterThan(0);
      expect(paid(LORD_PRICE, lord(1))).toEqual(paid(LORD_PRICE, lord(500)));
      expect(nearCaster(LORD_PRICE, lord(56), 60).outside).toEqual([]);
    });
    it("plays nothing for its end, a message with no hit and nothing paid", () => {
      const end = strike(0.1, { ...SHE, hits: [], casterPaid: 0 });
      expect(LORD_PRICE.life(end)).toBe(0);
      expect(paid(LORD_PRICE, end)).toEqual([]);
    });
  });

  describe("LORD_WORN", () => {
    const PLAYER = { at: { x: 200, y: 300 }, tall: CASTER_TALL };
    const lordAt = (statusId: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
      onBody(clock, { statusId, ...PLAYER, startedAt: 10, ...at });
    const over = (frame: OnBodyFrame): Mark[] =>
      marks((painter) => {
        LORD_WORN.paintUnder(painter, frame);
        LORD_WORN.paintOver(painter, frame);
      });
    const ended = (frame: OnBodyFrame, t: number): Mark[] =>
      marks((painter) => LORD_WORN.end?.paint(painter, frame, t));
    const weights = (all: readonly Mark[]): Mark[] =>
      all.filter(
        (mark) => mark.name === "fillCircle" && mark.colour === IRON && mark.width === 1.3,
      );
    const worn = (statusId: string, facing: Point = { x: 1, y: 0 }): Mark[] =>
      over(lordAt(statusId, 12, { facing }));

    it("paints the lead for Ritual Lord and the twist for Soul Twisting, at the hand", () => {
      const lead = worn("ritual-lord");
      const twisted = worn("soul-twisting");
      const hand = lordHand(PLAYER.at, PLAYER.tall, { x: 1, y: 0 });
      expect(weights(lead)).toHaveLength(1);
      expect(links(lead)).toHaveLength(1);
      expect(weights(twisted)).toEqual([]);
      expect(links(twisted)).toHaveLength(4);
      for (const all of [lead, twisted]) {
        for (const p of all.flatMap((mark) => mark.points)) {
          expect(Math.hypot(p.x - hand.x, p.y - hand.y)).toBeLessThanOrEqual(10);
        }
      }
      expect(over(lordAt("ritual-lord", 12, { seed: 99, endsAt: 99 }))).toEqual(lead);
      expect(worn("test")).toEqual([]);
    });

    it("forms only in the settle, lit only in its lit part", () => {
      const lit = (all: readonly Mark[]): boolean =>
        all.some((mark) => mark.colour === SPIRIT_CORE && mark.width === 3.2);
      for (const statusId of ["ritual-lord", "soul-twisting"]) {
        const early = over(lordAt(statusId, 10 + SETTLE_SECONDS * 0.3));
        expect(weights(early)).toEqual([]);
        expect(lit(over(lordAt(statusId, 10 + SETTLE_SECONDS * 0.4)))).toBe(false);
        expect(lit(over(lordAt(statusId, 10 + SETTLE_SECONDS - SETTLE_LIT_SECONDS / 2)))).toBe(
          true,
        );
        expect(lit(over(lordAt(statusId, 10 + SETTLE_SECONDS + 0.01)))).toBe(false);
        expect(
          lit(over(lordAt(statusId, 10 + SETTLE_SECONDS * 0.9, { reducedMotion: true }))),
        ).toBe(true);
      }
    });

    it("ends laid, taut and lit, for any spender; dropped, loose and unlit, when it ran out", () => {
      for (const statusId of ["ritual-lord", "soul-twisting"]) {
        for (const spentBy of ["ritualist.ritual-lord", "ritualist.shelter"]) {
          const laid = ended(lordAt(statusId, 40, { spentBy }), 0.2);
          expect(laid.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
          expect(links(laid).length).toBeGreaterThanOrEqual(2);
        }
        const dropped = ended(lordAt(statusId, 40, { spentBy: null }), 0.2);
        expect(dropped.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
        for (const link of links(dropped).map(centre)) {
          expect(Math.abs(link.y - PLAYER.at.y)).toBeLessThanOrEqual(3);
        }
      }
    });

    it("paints nothing on the shoulders and nothing on the ground while worn", () => {
      for (const facing of FACINGS) {
        for (const statusId of ["ritual-lord", "soul-twisting"]) {
          const all = worn(statusId, facing);
          const chest = PLAYER.at.y - PLAYER.tall * 0.55;
          expect(Math.max(...ys(all))).toBeLessThan(PLAYER.at.y);
          // Never round the head and shoulders: no point over the chest beside the hand.
          const hand = lordHand(PLAYER.at, PLAYER.tall, facing);
          for (const p of all.flatMap((mark) => mark.points)) {
            if (p.y < chest - 6) {
              expect(Math.abs(p.x - hand.x)).toBeLessThanOrEqual(6);
            }
          }
        }
      }
    });

    it("at 1 px per unit: the lead's weight 4 px over the feet, the twist 4 px wider than the lead", () => {
      for (const facing of FACINGS) {
        const lead = worn("ritual-lord", facing);
        expect(PLAYER.at.y - Math.max(...ys(weights(lead)))).toBeGreaterThanOrEqual(4);
        const width = (all: readonly Mark[]): number => Math.max(...xs(all)) - Math.min(...xs(all));
        expect(width(worn("soul-twisting", facing)) - width(lead)).toBeGreaterThanOrEqual(4);
      }
    });

    it("keeps the tells, the forming and both ends in bounds", () => {
      const box = LORD_WORN.bounds(PLAYER.at.x, PLAYER.at.y, PLAYER.tall, ACTOR_RADIUS);
      for (const facing of FACINGS) {
        for (const statusId of ["ritual-lord", "soul-twisting"]) {
          const frames = [10.05, 10.25, 10.38, 12].map((clock) =>
            lordAt(statusId, clock, { facing }),
          );
          const all = [
            ...frames.flatMap(over),
            ...[0, 0.5, 1].flatMap((t) => [
              ...ended(lordAt(statusId, 40, { facing, spentBy: "x" }), t),
              ...ended(lordAt(statusId, 40, { facing }), t),
            ]),
          ];
          for (const p of all.flatMap((mark) => mark.points)) {
            expect(p.x).toBeGreaterThanOrEqual(box.left);
            expect(p.x).toBeLessThanOrEqual(box.right);
            expect(p.y).toBeGreaterThanOrEqual(box.top);
            expect(p.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    });

    it("holds the reduced-motion ends still, with no drift", () => {
      for (const spentBy of ["x", null]) {
        const frame = lordAt("soul-twisting", 40, { spentBy, reducedMotion: true });
        expect(ended(frame, 0.8)).toEqual(ended(frame, 0));
        expect(ended(frame, 0).some((mark) => mark.colour === ASH)).toBe(false);
      }
    });
  });

  describe("r+8, per body and per facing", () => {
    const BODIES = [
      { name: "a player", tall: CASTER_TALL },
      { name: "a binding spirit", tall: 22 },
      { name: "a short creature", tall: 10 },
      { name: "the tallest body", tall: TALLEST_BODY },
    ];
    const at = { x: 200, y: 300 };

    it.each(BODIES)("holds the lord tells under the line on $name", ({ tall }) => {
      for (const facing of FACINGS) {
        for (const statusId of ["ritual-lord", "soul-twisting"]) {
          for (const spentBy of ["x", null]) {
            const frame = onBody(0, { statusId, at, tall, facing, startedAt: -10, spentBy });
            const all = [
              ...[-9.99, -9.8, -9.65, -9.61, 0].flatMap((clock) =>
                marks((painter) => LORD_WORN.paintOver(painter, { ...frame, clock })),
              ),
              ...[0, 0.3, 0.7, 1].flatMap((t) =>
                marks((painter) => LORD_WORN.end?.paint(painter, frame, t)),
              ),
            ];
            for (const y of ys(all)) {
              expect(y).toBeGreaterThanOrEqual(at.y - tall - 8 - 1e-6);
            }
          }
        }
      }
    });

    it.each(BODIES)(
      "holds the chain's hand end and the price under her line as $name",
      ({ tall }) => {
        for (const facing of FACINGS) {
          // The spirit far off along `facing`: its end is held by its own line, not here.
          const feet = { x: 200, y: 300 };
          const far = { x: feet.x + facing.x * 400, y: feet.y + facing.y * 400 };
          const frame = strike(0.1, {
            caster: { x: feet.x, y: feet.y - tall * 0.75 },
            casterFeet: feet,
            at: far,
            hits: [spirit({ at: far })],
            casterPaid: 80,
            shoutedFrom: { at: feet, facing, radius: ACTOR_RADIUS },
          });
          for (const art of [SPIRIT_TAKEN, LORD_PRICE]) {
            // Her end of the chain: its links within two steps of her hand; the middle runs free.
            const hand = castHand(feet, tall, facing);
            const all = paid(art, frame).filter((mark) =>
              mark.colour === IRON || mark.colour === IRON_LIT
                ? mark.points.every((p) => Math.hypot(p.x - hand.x, p.y - hand.y) <= 2 * BIND_STEP)
                : mark.points.every((p) => Math.hypot(p.x - feet.x, p.y - feet.y) <= 100),
            );
            expect(all.length).toBeGreaterThan(0);
            // Her height as 7E1 reads it off her hand: 8 px over her feet at the least.
            const read = Math.max(8, tall * 0.75) / 0.75;
            for (const y of ys(all)) {
              expect(y).toBeGreaterThanOrEqual(feet.y - read - 8 - 1e-6);
            }
          }
        }
      },
    );

    it.each(BODIES)(
      "holds the stake, the flash and the chain's end under the line of a spirit as $name",
      ({ tall }) => {
        for (const facing of FACINGS) {
          // Her far off against `facing`: the spirit's end alone, near it.
          const feet = { x: SPIRIT_AT.x - facing.x * 400, y: SPIRIT_AT.y - facing.y * 400 };
          const frame = strike(0.1, {
            caster: { x: feet.x, y: feet.y - 21 },
            casterFeet: feet,
            at: SPIRIT_AT,
            hits: [spirit({ tall })],
          });
          // The spirit's end of the chain: its links within two steps of the end; the middle runs free.
          const end = {
            x: SPIRIT_AT.x - facing.x * BIND_SHORT,
            y: SPIRIT_AT.y - facing.y * BIND_SHORT,
          };
          const all = paid(SPIRIT_TAKEN, frame).filter((mark) =>
            mark.points.every(
              (p) =>
                Math.hypot(p.x - end.x, p.y - end.y) <=
                (mark.name === "fillPoints" || mark.colour === SPIRIT_CORE ? 100 : 2 * BIND_STEP),
            ),
          );
          expect(stakes(all)).toHaveLength(1);
          for (const y of ys(all)) {
            expect(y).toBeGreaterThanOrEqual(SPIRIT_AT.y - tall - 8 - 1e-6);
          }
        }
      },
    );
  });
});
