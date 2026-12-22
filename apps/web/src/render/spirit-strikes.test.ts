import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import type { ImpactFrame, ImpactHit, Point, SignaturePainter } from "./skill-signatures.js";
import { GATHER_SECONDS } from "./spirit-channel.js";
import { type ChannelBody, gather, gatherPoint, shardIn } from "./spirit-channel-vocab.js";
import { castHand } from "./spirit-heal-vocab.js";
import { lineOf } from "./spirit-mend-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import {
  handStrike,
  release,
  RELEASE_CEIL,
  RELEASE_LEN,
  releaseEnd,
} from "./spirit-strike-vocab.js";
import { HAND_STRIKE, STRIKE_SECONDS } from "./spirit-strikes.js";
import { ASH, ASH_DARK, ASH_PALE, dir, SPIRIT_CORE } from "./spirit-vocab.js";

/** Eight directions round the compass. */
const COMPASS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});

/** The bodies the line is held over: a player, a binding spirit, a short creature, the tallest. */
const BODIES: Readonly<Record<string, ChannelBody>> = {
  player: { at: { x: 300, y: 300 }, tall: 14 * (28 / 12), radius: 14 },
  "binding spirit": { at: { x: 300, y: 300 }, tall: 30, radius: 12.5 },
  "short creature": { at: { x: 300, y: 300 }, tall: 7, radius: 6 },
  tallest: { at: { x: 300, y: 300 }, tall: TALLEST_BODY, radius: 26 },
};

/** The test frame's caster (`strike`): its feet, and its height read off its hand. */
const FEET: Point = { x: 200, y: 281 };
const CASTER_TALL = (281 - 260) / 0.75;

const isStroke = (mark: Mark): boolean =>
  mark.name === "strokePoints" || mark.name === "lineBetween" || mark.name === "strokeCircle";

const visible = (seen: readonly Mark[]): Mark[] => seen.filter((mark) => mark.alpha > 0.001);

/** The highest any of `seen` reaches, world y: a stroke's half width counted. */
function topOf(seen: readonly Mark[]): number {
  return Math.min(
    ...seen.flatMap((mark) => mark.points.map((p) => p.y - (isStroke(mark) ? mark.width / 2 : 0))),
  );
}

function inside(box: Box, seen: readonly Mark[]): boolean {
  return seen.every((mark) =>
    mark.points.every((p: Point) => {
      const w = isStroke(mark) ? mark.width / 2 : 0;
      return (
        p.x - w >= box.left && p.x + w <= box.right && p.y - w >= box.top && p.y + w <= box.bottom
      );
    }),
  );
}

function struck(frame: ImpactFrame): Mark[] {
  return visible(
    marks((p) => {
      HAND_STRIKE.paintGround(p, frame);
      HAND_STRIKE.paintAir(p, frame);
    }),
  );
}

/** The strike's targeted foe with damage, as `signatureStrikeOf` makes it. */
const foe = (at: Partial<ImpactHit> = {}) => hit({ targeted: true, damage: 1, ...at });
const landed = (age: number, at: Partial<ImpactFrame> = {}) =>
  strike(age, { hits: [foe()], ...at });

/** The release's streaks: its dark under-stroke from the hand, near the caster. */
const releases = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" && mark.colour === ASH_DARK && (mark.points[0]?.x ?? 0) < 250,
  ).length;
/** A shard standing: its dark under-stroke, 2.7 wide, in the foe. */
const shards = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" &&
      mark.colour === ASH_DARK &&
      Math.abs(mark.width - 2.7) < 1e-9 &&
      (mark.points[0]?.x ?? 0) >= 250,
  ).length;
/** The core points at the hand: the release's two discs, the gather's two. */
const cores = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE).length;
/** The gather's streaks drawn in toward the hand. */
const gatherStreaks = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 0.7)
    .length;
/** Board A's band across the eyes: its pale rim. */
const bands = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH_PALE && mark.width === 4.4,
  ).length;

describe("the hand strike (#5646)", () => {
  it("paints the release at the hand and the shard at a targeted hit with damage 1", () => {
    const seen = struck(landed(0.05));
    expect(HAND_STRIKE.life(landed(0))).toBe(STRIKE_SECONDS);
    expect(releases(seen)).toBe(1);
    expect(shards(seen)).toBe(1);
    expect(cores(seen)).toBe(2);
    const hand = castHand(FEET, CASTER_TALL, dir(FEET, { x: 300, y: 300 }));
    const streak = seen.find((mark) => mark.colour === ASH_DARK && mark.name === "lineBetween");
    expect(streak?.points[0]?.x).toBeCloseTo(hand.x, 6);
    expect(streak?.points[0]?.y).toBeCloseTo(hand.y, 6);
    // Unlit: the shard's edge is the pale ash, and nothing flies between them.
    expect(
      seen.filter((mark) => mark.colour === SPIRIT_CORE && (mark.points[0]?.x ?? 0) >= 250),
    ).toEqual([]);
    expect(seen.some((mark) => mark.colour === ASH_PALE && mark.width === 0.9)).toBe(true);
  });

  it("paints nothing for a frame with no hit, nor for a hit that is not the targeted damage", () => {
    for (const frame of [
      landed(0.05, { hits: [] }),
      landed(0.05, { hits: [], energy: true }),
      landed(0.05, { hits: [hit({ targeted: false, damage: 1 })] }),
      landed(0.05, { hits: [foe({ damage: 0 })] }),
    ]) {
      expect(HAND_STRIKE.life(frame)).toBe(0);
      expect(struck(frame)).toEqual([]);
    }
    expect(struck(landed(STRIKE_SECONDS))).toEqual([]);
  });

  it("paints the gather only with energy, and the band only with blind in the hit's applied", () => {
    const plain = struck(landed(0.05));
    expect(gatherStreaks(plain)).toBe(0);
    expect(bands(plain)).toBe(0);
    const gained = struck(landed(0.05, { energy: true }));
    expect(gatherStreaks(gained)).toBeGreaterThan(0);
    expect(bands(gained)).toBe(0);
    expect(cores(struck(landed(GATHER_SECONDS * 0.9, { energy: true })))).toBe(4);
    const blinded = struck(landed(0.05, { hits: [foe({ applied: ["blind"] })] }));
    expect(bands(blinded)).toBe(1);
    expect(gatherStreaks(blinded)).toBe(0);
    // Another condition is no band; Burning is the renderer's.
    expect(bands(struck(landed(0.05, { hits: [foe({ applied: ["weakness"] })] })))).toBe(0);
    // A blind with the damage cut to nothing: the band alone, no release and no shard.
    const alone = struck(landed(0.05, { hits: [foe({ damage: 0, applied: ["blind"] })] }));
    expect(bands(alone)).toBe(1);
    expect(releases(alone) + shards(alone)).toBe(0);
  });

  it("paints the same release and shard for damage 1 and damage 3, and ignores burnSeconds", () => {
    for (const age of [0.05, 0.2, 0.3, 0.5]) {
      const one = struck(landed(age, { burnSeconds: 0 }));
      expect(struck(landed(age, { hits: [foe({ damage: 3 })], burnSeconds: 0 }))).toEqual(one);
      expect(struck(landed(age, { burnSeconds: 4.2 }))).toEqual(one);
      expect(struck(landed(age, { hits: [foe({ burned: true })], burnSeconds: 4.2 }))).toEqual(one);
    }
  });

  it("thins the release to a hairline over its life while the shard stays", () => {
    const width = (seen: readonly Mark[]): number =>
      seen.find((mark) => mark.colour === ASH_DARK && (mark.points[0]?.x ?? 0) < 250)?.width ?? 0;
    const early = struck(landed(0.02));
    const late = struck(landed(0.45));
    expect(width(late)).toBeLessThan(width(early));
    expect(cores(late)).toBeLessThanOrEqual(cores(early));
    expect(shards(late)).toBe(1);
  });

  it("with caster undefined, paints the shard and no release or gather", () => {
    const gone = landed(0.05, { caster: undefined, casterFeet: undefined, energy: true });
    expect(HAND_STRIKE.life(gone)).toBe(STRIKE_SECONDS);
    const seen = struck(gone);
    expect(shards(seen)).toBe(1);
    expect(releases(seen)).toBe(0);
    expect(gatherStreaks(seen)).toBe(0);
    expect(cores(seen)).toBe(0);
    // Upright, thrown from straight under, with nowhere it was shouted from either.
    const upright = struck({ ...gone, shoutedFrom: undefined });
    const shard = upright.find((mark) => mark.colour === ASH_DARK);
    expect(shard?.points[0]?.x).toBeCloseTo(shard?.points[1]?.x ?? NaN, 6);
  });
});

describe("the release's far end (#5646)", () => {
  it("is never more than RELEASE_CEIL under the caster's line, for the foe at sixteen angles", () => {
    for (const body of Object.values(BODIES)) {
      const line = lineOf(body.at, body.tall);
      for (let index = 0; index < 16; index += 1) {
        const a = (index / 16) * 2 * Math.PI;
        const to = { x: body.at.x + Math.cos(a) * 60, y: body.at.y + Math.sin(a) * 60 };
        const e = releaseEnd(body.at, body.tall, to);
        expect(e.y).toBeGreaterThanOrEqual(line + RELEASE_CEIL - 1e-9);
        const h = castHand(body.at, body.tall, dir(body.at, to));
        expect(Math.hypot(e.x - h.x, e.y - h.y)).toBeLessThanOrEqual(RELEASE_LEN + 1e-9);
      }
    }
    // A foe straight up the screen: unclamped it would cross the line; it is held.
    const { at, tall } = BODIES.player ?? { at: FEET, tall: 30 };
    const up = releaseEnd(at, tall, { x: at.x, y: at.y - 60 });
    expect(up.y).toBeCloseTo(lineOf(at, tall) + RELEASE_CEIL, 6);
  });

  it("keeps its flakes whole under the line, never pressed flat into a hairline along it", () => {
    for (const body of Object.values(BODIES)) {
      for (let index = 0; index < 16; index += 1) {
        const a = (index / 16) * 2 * Math.PI;
        const to = { x: body.at.x + Math.cos(a) * 60, y: body.at.y + Math.sin(a) * 60 };
        for (const k of [0, 0.5, 1]) {
          const flakes = marks((p) => {
            release(p, body.at, body.tall, to, k, seeded(index + 1));
          }).filter((mark) => mark.name === "fillPoints");
          expect(flakes).toHaveLength(2);
          for (const flake of flakes) {
            const ys = flake.points.map((p) => p.y);
            expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.5);
          }
        }
      }
    }
  });

  it.each(Object.entries(BODIES))(
    "keeps the band's drift whole under the line of a %s, never pressed flat",
    (_, body) => {
      for (const age of [0.05, 0.15, 0.3, 0.45]) {
        const band = strike(age, {
          caster: undefined,
          casterFeet: undefined,
          hits: [foe({ at: body.at, tall: body.tall, damage: 0, applied: ["blind"] })],
        });
        const flakes = visible(marks((p) => HAND_STRIKE.paintAir(p, band))).filter(
          (mark) => mark.name === "fillPoints",
        );
        for (const flake of flakes) {
          const ys = flake.points.map((p) => p.y);
          expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.5);
        }
      }
    },
  );
});

describe("the hand strike under the line (#5646)", () => {
  it.each(Object.entries(BODIES))(
    "keeps every look over a %s under its health bar line, at every facing",
    (_, body) => {
      const line = lineOf(body.at, body.tall);
      const over = (paint: (painter: SignaturePainter) => void, what: string) => {
        const seen = visible(marks(paint));
        if (seen.length > 0) {
          expect(topOf(seen), what).toBeGreaterThanOrEqual(line - 0.01);
        }
      };
      for (const d of COMPASS) {
        const to = { x: body.at.x + d.x * 80, y: body.at.y + d.y * 80 };
        const from = { x: body.at.x - d.x * 100, y: body.at.y - d.y * 100 };
        for (const k of [0, 0.15, 0.3, 0.5, 0.7, 0.9, 1]) {
          const rnd = seeded(Math.round(k * 10) + 1);
          over((p) => release(p, body.at, body.tall, to, k, rnd), "the release");
          over((p) => shardIn(p, body, from, rnd, { lit: false }), "the shard");
          over((p) => gather(p, body.at, body.tall, d, k, rnd), "the gather");
          over((p) => gatherPoint(p, body.at, body.tall, d, k), "the gather's point");
        }
        for (const age of [0.01, 0.05, 0.12, 0.2, 0.3, 0.45, 0.55]) {
          for (const reducedMotion of [false, true]) {
            // The foe's side alone: the shard and the band, from the caster's side.
            const hurt = strike(age, {
              caster: undefined,
              casterFeet: undefined,
              shoutedFrom: { at: from, facing: d, radius: ACTOR_RADIUS },
              hits: [foe({ at: body.at, tall: body.tall, applied: ["blind"] })],
              reducedMotion,
            });
            over((p) => HAND_STRIKE.paintAir(p, hurt), "the shard and the band");
          }
        }
      }
    },
  );
});

describe("the hand strike's bounds and stills (#5646)", () => {
  it("holds the shard and the band in bounds, the release and the gather in casterBounds", () => {
    for (const d of COMPASS) {
      for (const tall of [7, 28, TALLEST_BODY]) {
        for (const casterTall of [8 / 0.75, 28, TALLEST_BODY]) {
          const at = { x: FEET.x + d.x * 60, y: FEET.y + d.y * 60 };
          const hand = { x: FEET.x, y: FEET.y - casterTall * 0.75 };
          const hits = [foe({ at, tall, applied: ["blind"] })];
          for (const age of [0.02, 0.05, 0.2, 0.3, 0.45, 0.55]) {
            const t = age / STRIKE_SECONDS;
            const rnd = seeded(7);
            const near = visible(
              marks((p) => {
                release(p, FEET, casterTall, at, t, rnd);
                gather(p, FEET, casterTall, dir(FEET, at), age / GATHER_SECONDS, rnd);
              }),
            );
            expect(
              inside(HAND_STRIKE.casterBounds?.(hand) ?? HAND_STRIKE.bounds(0, 0, 0), near),
            ).toBe(true);
            const far = struck(
              strike(age, {
                at,
                radius: ACTOR_RADIUS,
                caster: undefined,
                casterFeet: undefined,
                shoutedFrom: { at: FEET, facing: d, radius: ACTOR_RADIUS },
                hits,
              }),
            );
            expect(far.length).toBeGreaterThan(0);
            expect(inside(HAND_STRIKE.bounds(at.x, at.y, ACTOR_RADIUS), far)).toBe(true);
            // The whole strike, the hand's shard among it, is inside the two boxes together.
            const whole = struck(
              strike(age, {
                at,
                radius: ACTOR_RADIUS,
                caster: hand,
                casterFeet: FEET,
                hits,
                energy: true,
              }),
            );
            const box = HAND_STRIKE.bounds(at.x, at.y, ACTOR_RADIUS);
            const atHand = HAND_STRIKE.casterBounds?.(hand) ?? box;
            for (const mark of whole) {
              expect(inside(box, [mark]) || inside(atHand, [mark])).toBe(true);
            }
          }
        }
      }
    }
  });

  it("stands as one still under reduced motion: the shard, the hairline, the point and the band", () => {
    const still = (age: number) =>
      struck(
        landed(age, {
          hits: [foe({ applied: ["blind"] })],
          energy: true,
          reducedMotion: true,
        }),
      );
    expect(still(0.01)).toEqual(still(0.55));
    const seen = still(0.01);
    expect(shards(seen)).toBe(1);
    expect(releases(seen)).toBe(1);
    // The release at its hairline: its point spent, the gather's point formed in the hand.
    const hairline = seen.find(
      (mark) => mark.colour === ASH_DARK && (mark.points[0]?.x ?? 0) < 250,
    );
    expect(hairline?.width).toBeCloseTo(3 * 0.4, 6);
    expect(cores(seen)).toBe(2);
    expect(gatherStreaks(seen)).toBe(0);
    expect(bands(seen)).toBe(1);
    expect(struck(landed(STRIKE_SECONDS, { reducedMotion: true }))).toEqual([]);
  });

  it("draws for the plain land exactly what the kit's handStrike draws", () => {
    const strikeOnly = landed(0.2);
    const body: ChannelBody = { at: { x: 300, y: 300 }, tall: 28, radius: ACTOR_RADIUS };
    const direct = visible(
      marks((p) =>
        handStrike(p, FEET, CASTER_TALL, body, 0.2 / STRIKE_SECONDS, seeded(strikeOnly.seed + 101)),
      ),
    );
    expect(direct.length).toBeGreaterThan(0);
    expect(direct).toEqual(struck(strikeOnly));
  });
});
