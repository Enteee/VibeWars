import { describe, expect, it } from "vitest";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, nearCaster, strike, type Mark } from "./signatures/test-support.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { SHARD_W } from "./spirit-channel-vocab.js";
import { HAND_CAST } from "./spirit-heals.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import {
  CONSUME_SOUL,
  FEAST_OF_SOULS,
  RECLAIM_ESSENCE,
  RUPTURE_SOUL,
  SPIRIT_TO_FLESH,
  spendHitBounds,
  spentBounds,
} from "./spirit-spends.js";
import {
  SPENT_R,
  SPENT_R0,
  SPENT_RY,
  SPENT_SECONDS,
  spentReach,
  spentRing,
} from "./spirit-spend-vocab.js";
import { ASH, ASH_DARK, SPIRIT_CORE } from "./spirit-vocab.js";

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
