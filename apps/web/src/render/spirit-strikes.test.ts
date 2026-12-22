import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { area, areaArt, hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  pulseTimes,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { take } from "./spirit-ash-vocab.js";
import { GATHER_SECONDS } from "./spirit-channel.js";
import {
  type ChannelBody,
  gather,
  gatherPoint,
  shardIn,
  shardTip,
} from "./spirit-channel-vocab.js";
import { castHand } from "./spirit-heal-vocab.js";
import { lineOf, mend, underBar } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, TALLEST_BODY } from "./spirit-menders.js";
import {
  BAR_HIGH,
  BAR_SPAN,
  handStrike,
  LENS_FILL,
  rageFlash,
  rageRing,
  rageShards,
  release,
  RELEASE_CEIL,
  RELEASE_LEN,
  releaseEnd,
  rift,
  riftClose,
  riftFlash,
  riftShards,
  RIFT_SEAM,
  ringFrom,
  ringPt,
  siphonRun,
} from "./spirit-strike-vocab.js";
import {
  BOON_STRIKE,
  HAND_STRIKE,
  PULSE_SECONDS,
  RAGE_PULSE,
  RAGE_RING,
  RIFT_SECONDS,
  RIFT_SHARDS,
  SIPHON_SECONDS,
  SPIRIT_SIPHON,
  STRIKE_SECONDS,
} from "./spirit-strikes.js";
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

// --- Board G's second slice: past the foe (#5647) ----------------------------------

const RIFT_ID = "ritualist.spirit-rift";

function bodyOf(at: ImpactHit): ChannelBody {
  return { at: at.at, tall: at.tall, radius: ACTOR_RADIUS };
}

/** Whether every point of `mark` lies in one of `boxes`, its half width counted. */
function inAny(boxes: readonly Box[], mark: Mark): boolean {
  const w = isStroke(mark) ? mark.width / 2 : 0;
  return mark.points.every((p) =>
    boxes.some(
      (box) =>
        p.x - w >= box.left && p.x + w <= box.right && p.y - w >= box.top && p.y + w <= box.bottom,
    ),
  );
}

function painted(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return visible(
    marks((p) => {
      art.paintGround(p, frame);
      art.paintAir(p, frame);
    }),
  );
}

/** Board C's climb: its core thread up the body, 2.2 wide. */
const climbs = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_CORE && mark.width === 2.2,
  ).length;
/** Board C's thread along the ground, or any run: its ash-dark underline, 1.6 wide. */
const threads = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH_DARK && mark.width === 1.6,
  ).length;
/** Board F's flight: its core head, 1.8 across. */
const flights = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE && mark.width === 1.8,
  );
/** Board F's shard standing, anywhere: its dark under-stroke, 2.7 wide. */
const anyShards = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" && mark.colour === ASH_DARK && Math.abs(mark.width - 2.7) < 1e-9,
  );
/** The rage ring's shards: their dark under-strokes, 2.4 wide. */
const ringShards = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH_DARK && mark.width === 2.4,
  );
/** A flake: its pale rim. */
const flakes = (seen: readonly Mark[]): Mark[] =>
  seen.filter((mark) => mark.name === "strokePoints" && mark.colour === ASH_PALE);

/** Spirit Boon Strike's message: the foe, and a spirit of hers at 420, 300 its heal reached. */
const spirit = (at: Partial<ImpactHit> = {}) =>
  hit({ at: { x: 420, y: 300 }, tall: 30, damage: 0, healed: 1, healedFor: 56, ...at });
const boon = (age: number, at: Partial<ImpactFrame> = {}) =>
  strike(age, { hits: [foe(), spirit()], ...at });

describe("Spirit Boon Strike (#5647)", () => {
  it("paints the hand strike and a climb at a hit with healed 1 that is not the targeted foe", () => {
    const seen = painted(BOON_STRIKE, boon(0.3));
    expect(BOON_STRIKE.life(boon(0))).toBe(Math.max(STRIKE_SECONDS, MEND_SECONDS));
    expect(releases(seen)).toBe(1);
    expect(shards(seen.filter((mark) => (mark.points[0]?.x ?? 0) < 380))).toBe(1);
    expect(climbs(seen)).toBe(1);
    const climb = seen.find((mark) => mark.colour === SPIRIT_CORE && mark.width === 2.2);
    expect(climb?.points[0]?.x).toBeCloseTo(420, 6);
    // Two spirits healed: two climbs.
    const two = boon(0.3, { hits: [foe(), spirit(), spirit({ at: { x: 460, y: 330 } })] });
    expect(climbs(painted(BOON_STRIKE, two))).toBe(2);
  });

  it("paints no climb for a spirit with healed 0, and the hand strike alone", () => {
    const full = boon(0.3, { hits: [foe(), spirit({ healed: 0, healedFor: 0 })] });
    expect(climbs(painted(BOON_STRIKE, full))).toBe(0);
    expect(painted(BOON_STRIKE, full)).toEqual(struck(full));
    // The foe's own hit, though healed, is never climbed: it is the targeted one.
    expect(climbs(painted(BOON_STRIKE, boon(0.3, { hits: [foe({ healed: 1 })] })))).toBe(0);
  });

  it("paints no run and no thread: nothing spans the foe and the spirit, or the caster and the spirit", () => {
    for (const age of [0.05, 0.2, 0.35, 0.5]) {
      const seen = painted(BOON_STRIKE, boon(age));
      expect(threads(seen)).toBe(0);
      for (const mark of seen) {
        const xs = mark.points.map((p) => p.x);
        expect(Math.min(...xs) < 370 && Math.max(...xs) > 370).toBe(false);
      }
    }
  });

  it("paints the same climb for any healedFor", () => {
    for (const age of [0.05, 0.3, 0.5]) {
      const one = painted(BOON_STRIKE, boon(age));
      const big = boon(age, { hits: [foe(), spirit({ healedFor: 1 })] });
      expect(painted(BOON_STRIKE, big)).toEqual(one);
    }
  });

  it("stands as one still under reduced motion, the climb at its top", () => {
    const still = (age: number) => painted(BOON_STRIKE, boon(age, { reducedMotion: true }));
    expect(still(0.01)).toEqual(still(0.55));
    expect(climbs(still(0.01))).toBe(1);
  });
});

describe("Spirit Rift's area (#5647)", () => {
  const riftArt = (): GroundPulseArt => areaArt(RIFT_ID);
  const ground = (clock: number, at: Partial<GroundPulseFrame> = {}) =>
    visible(marks((p) => riftArt().paintGround(p, area(RIFT_ID, clock, at))));
  const burst = (clock: number, at: Partial<GroundPulseFrame> = {}) =>
    visible(marks((p) => riftArt().paintBurst(p, area(RIFT_ID, clock, at))));
  const after = (clock: number, alpha: number, at: Partial<GroundPulseFrame> = {}) =>
    visible(marks((p) => riftArt().paintAftermath(p, area(RIFT_ID, clock, at), alpha)));

  it("lands its one pulse 3 s after it starts", () => {
    const skill = getSkill(RIFT_ID);
    expect(skill === undefined ? [] : pulseTimes(skill, 7)).toEqual([10]);
    expect(area(RIFT_ID, 10).pulses).toEqual([13]);
    expect(area(RIFT_ID, 10).endsAt).toBeCloseTo(13.1, 9);
  });

  it("paints the lens open in the ground for the area's life, and nothing past it", () => {
    for (const clock of [10.05, 11, 12.5, 13.05]) {
      const seen = ground(clock);
      expect(
        seen.filter((mark) => mark.colour === LENS_FILL && mark.name === "fillPoints"),
      ).toHaveLength(1);
      // The seam, at the study's lit 0.5 on every floor.
      const seam = seen.find((mark) => mark.colour === SPIRIT_CORE && mark.name === "lineBetween");
      expect(seam?.alpha).toBeCloseTo(RIFT_SEAM, 9);
    }
    expect(ground(13.11)).toEqual([]);
    // The shards are the burst message's: the area flies nothing.
    expect(visible(marks((p) => riftArt().paintAir(p, area(RIFT_ID, 13.05))))).toEqual([]);
  });

  it("flashes in paintBurst only within its beat of a pulse in pulses", () => {
    expect(burst(12.9)).toEqual([]);
    expect(burst(11)).toEqual([]);
    const lit = burst(13.02);
    expect(lit.some((mark) => mark.colour === SPIRIT_CORE && mark.name === "fillPoints")).toBe(
      true,
    );
    // Its beat carries on into the aftermath once the area has gone.
    expect(
      after(13.3, 1 - 0.2 / 1.4).some(
        (mark) => mark.colour === SPIRIT_CORE && mark.name === "fillPoints",
      ),
    ).toBe(true);
    expect(
      after(13.6, 1 - 0.5 / 1.4).some(
        (mark) => mark.colour === SPIRIT_CORE && mark.name === "fillPoints",
      ),
    ).toBe(false);
    // A rift whose schedule names no pulse never flashes.
    expect(burst(13.02, { pulses: [] })).toEqual([]);
    expect(burst(13.02, { reducedMotion: true })).toEqual([]);
  });

  it("closes in paintAftermath: the lens narrows to a hairline over an ash pile", () => {
    const fillOf = (seen: readonly Mark[]) =>
      seen.find((mark) => mark.colour === LENS_FILL && mark.name === "fillPoints");
    const pile = (seen: readonly Mark[]) =>
      seen.filter((mark) => mark.name === "fillCircle" && mark.colour === ASH).length;
    const open = after(13.1, 1);
    expect(fillOf(open)).toBeDefined();
    expect(pile(open)).toBe(0);
    // Its flash spent and the close run: the lens is a hairline, the pile lies.
    const shut = after(14.1, 1 - 1 / 1.4);
    expect(fillOf(shut)).toBeUndefined();
    expect(pile(shut)).toBeGreaterThan(0);
    const height = (seen: readonly Mark[]) => {
      const edge = seen.find((mark) => mark.colour === ASH_DARK && mark.name === "fillPoints");
      const ys = edge?.points.map((p) => p.y) ?? [0];
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(height(shut)).toBeLessThan(0.01);
    expect(after(14.5, 0)).toEqual([]);
    // Under reduced motion, the hairline and the pile in one step.
    const still = after(13.1, 1, { reducedMotion: true });
    expect(fillOf(still)).toBeUndefined();
    expect(pile(still)).toBeGreaterThan(0);
  });

  it("keeps a still lens under reduced motion, and dims the pool under it", () => {
    expect(ground(10.5, { reducedMotion: true })).toEqual(ground(12.5, { reducedMotion: true }));
    expect(riftArt().poolShare(area(RIFT_ID, 11))).toBe(0.4);
  });
});

describe("Spirit Rift's shards (#5647)", () => {
  const centre: Point = { x: 300, y: 300 };
  const foes = [
    hit({ at: { x: 270, y: 310 }, damage: 1, applied: ["cracked-armor"] }),
    hit({ at: { x: 335, y: 290 }, damage: 1, applied: ["cracked-armor"] }),
  ];
  const burstAt = (age: number, at: Partial<ImpactFrame> = {}) =>
    strike(age, { at: centre, radius: 40, hits: foes, ...at });

  it("flies a shard from the area centre to each hit with damage 1, then stands it in", () => {
    expect(RIFT_SHARDS.life(burstAt(0))).toBe(RIFT_SECONDS);
    const early = painted(RIFT_SHARDS, burstAt(RIFT_SECONDS * 0.25));
    const heads = flights(early);
    expect(heads).toHaveLength(2);
    foes.forEach((foeHit, index) => {
      const tip = shardTip(bodyOf(foeHit), centre);
      const head = heads[index]?.points ?? [];
      const at = { x: ((head[0]?.x ?? 0) + (head[1]?.x ?? 0)) / 2, y: head[2]?.y ?? 0 };
      const want = {
        x: centre.x + (tip.x - centre.x) * 0.3,
        y: centre.y + (tip.y - centre.y) * 0.3,
      };
      expect(at.x).toBeCloseTo(want.x, 6);
      expect(at.y + 1.8).toBeCloseTo(want.y, 6);
    });
    expect(anyShards(early)).toHaveLength(0);
    const late = painted(RIFT_SHARDS, burstAt(RIFT_SECONDS * 0.8));
    expect(flights(late)).toHaveLength(0);
    expect(anyShards(late)).toHaveLength(2);
  });

  it("paints nothing for a frame with no hit, nor for hits with no damage", () => {
    for (const frame of [
      burstAt(0.2, { hits: [] }),
      burstAt(0.2, { hits: [hit({ damage: 0 })] }),
    ]) {
      expect(RIFT_SHARDS.life(frame)).toBe(0);
      expect(painted(RIFT_SHARDS, frame)).toEqual([]);
    }
  });

  it("stands every shard at once under reduced motion", () => {
    const still = (age: number) => painted(RIFT_SHARDS, burstAt(age, { reducedMotion: true }));
    expect(still(0.01)).toEqual(still(0.55));
    expect(anyShards(still(0.01))).toHaveLength(2);
    expect(flights(still(0.01))).toHaveLength(0);
  });
});

describe("Ancestors' Rage worn (#5647)", () => {
  const worn = (clock: number, at: Partial<OnBodyFrame> = {}) =>
    visible(
      marks((p) => {
        RAGE_RING.paintUnder(p, onBody(clock, { statusId: "ancestors-rage", tall: 28, ...at }));
        RAGE_RING.paintOver(p, onBody(clock, { statusId: "ancestors-rage", tall: 28, ...at }));
      }),
    );

  it("paints four shards at the hem, unlit", () => {
    const seen = worn(11);
    expect(ringShards(seen)).toHaveLength(4);
    expect(seen.filter((mark) => mark.colour === SPIRIT_CORE)).toEqual([]);
    for (const mark of ringShards(seen)) {
      for (const p of mark.points) {
        expect(p.y).toBeGreaterThan(300 - 7);
      }
    }
  });

  it("turns with the status life from startedAt and endsAt", () => {
    for (const clock of [10.5, 12, 13.5, 15.5]) {
      const t = (clock - 10) / 6;
      const bases = ringShards(worn(clock)).map((mark) => mark.points[0]);
      const want = [0, 1, 2, 3].map((index) => ringPt({ x: 200, y: 300 }, index, 4, t));
      for (const p of want) {
        expect(bases.some((b) => Math.hypot((b?.x ?? 0) - p.x, (b?.y ?? 0) - p.y) < 1e-6)).toBe(
          true,
        );
      }
    }
    // The same phase for the same share of a longer life.
    const share = (clock: number, endsAt: number) =>
      ringShards(worn(clock, { endsAt })).map((m) => m.points);
    expect(share(13, 16)).toEqual(share(14.5, 19));
    // It fades in its last beat.
    const alpha = (clock: number) => ringShards(worn(clock))[0]?.alpha ?? 0;
    expect(alpha(15.9)).toBeLessThan(alpha(12));
  });

  it("holds one phase under reduced motion", () => {
    expect(worn(10.5, { reducedMotion: true })).toEqual(worn(15.5, { reducedMotion: true }));
  });

  it("holds everything it paints in its bounds", () => {
    for (const clock of [10.2, 11, 12.4, 13.3, 15.9]) {
      const box = RAGE_RING.bounds(200, 300, 28, 14);
      expect(inside(box, worn(clock))).toBe(true);
    }
  });
});

describe("Ancestors' Rage's pulse (#5647)", () => {
  const bearer: Point = { x: 300, y: 300 };
  const foes = [
    hit({ at: { x: 340, y: 305 }, damage: 1 }),
    hit({ at: { x: 265, y: 285 }, damage: 1 }),
  ];
  const pulse = (age: number, at: Partial<ImpactFrame> = {}) =>
    strike(age, {
      at: foes[0]?.at ?? bearer,
      radius: ACTOR_RADIUS,
      hits: foes,
      source: bearer,
      ...at,
    });

  it("with source set, flashes the ellipse and flies a shard from the ring's leaving point to each hit", () => {
    expect(RAGE_PULSE.life(pulse(0))).toBe(PULSE_SECONDS);
    expect(RAGE_PULSE.bearerStatus).toBe("ancestors-rage");
    const age = 0.05;
    const seen = painted(RAGE_PULSE, pulse(age));
    expect(seen.some((mark) => mark.name === "strokePoints" && mark.colour === SPIRIT_CORE)).toBe(
      true,
    );
    const heads = flights(seen);
    expect(heads).toHaveLength(2);
    const flown = age / PULSE_SECONDS / 0.6;
    foes.forEach((foeHit, index) => {
      const from = ringFrom(bearer, foeHit.at);
      const tip = shardTip(bodyOf(foeHit), from);
      const head = heads[index]?.points ?? [];
      expect(((head[0]?.x ?? 0) + (head[1]?.x ?? 0)) / 2).toBeCloseTo(
        from.x + (tip.x - from.x) * flown,
        6,
      );
      // The leaving point is lit core.
      expect(
        seen.some(
          (mark) =>
            mark.name === "fillCircle" &&
            mark.colour === SPIRIT_CORE &&
            Math.abs((mark.points[2]?.y ?? 0) + mark.width - from.y) < 1e-6 &&
            Math.abs((mark.points[2]?.x ?? 0) - from.x) < 1e-6,
        ),
      ).toBe(true);
    });
    const late = painted(RAGE_PULSE, pulse(PULSE_SECONDS * 0.9));
    expect(flights(late)).toHaveLength(0);
    expect(anyShards(late)).toHaveLength(2);
    expect(late.some((mark) => mark.name === "strokePoints" && mark.colour === SPIRIT_CORE)).toBe(
      false,
    );
  });

  it("with source undefined, stands an upright shard in each foe and flies none", () => {
    for (const age of [0.02, 0.2, 0.5]) {
      const seen = painted(RAGE_PULSE, pulse(age, { source: undefined }));
      expect(flights(seen)).toHaveLength(0);
      const standing = anyShards(seen);
      expect(standing).toHaveLength(2);
      for (const mark of standing) {
        expect(mark.points[0]?.x).toBeCloseTo(mark.points[1]?.x ?? NaN, 6);
      }
      expect(seen.some((mark) => mark.name === "strokePoints" && mark.colour === SPIRIT_CORE)).toBe(
        false,
      );
    }
  });

  it("paints nothing for the cast's marked hit with damage 0, and never reads caster", () => {
    const cast = pulse(0.1, { hits: [hit({ damage: 0, marked: true, targeted: true })] });
    expect(RAGE_PULSE.life(cast)).toBe(0);
    expect(painted(RAGE_PULSE, cast)).toEqual([]);
    for (const age of [0.05, 0.3]) {
      const one = painted(RAGE_PULSE, pulse(age));
      expect(
        painted(
          RAGE_PULSE,
          pulse(age, { caster: undefined, casterFeet: undefined, shoutedFrom: undefined }),
        ),
      ).toEqual(one);
      expect(
        painted(RAGE_PULSE, pulse(age, { caster: { x: 0, y: 0 }, casterFeet: { x: 0, y: 20 } })),
      ).toEqual(one);
    }
  });

  it("stands lit with the shards in under reduced motion", () => {
    const still = (age: number) => painted(RAGE_PULSE, pulse(age, { reducedMotion: true }));
    expect(still(0.01)).toEqual(still(0.55));
    expect(flights(still(0.01))).toHaveLength(0);
    expect(anyShards(still(0.01))).toHaveLength(2);
    expect(
      still(0.01).some((mark) => mark.name === "strokePoints" && mark.colour === SPIRIT_CORE),
    ).toBe(true);
  });
});

describe("Spirit Siphon (#5647)", () => {
  const drained = (at: Partial<ImpactHit> = {}) =>
    hit({ at: { x: 340, y: 230 }, tall: 30, damage: 0, energyLost: 1, ...at });
  const siphoned = (age: number, at: Partial<ImpactFrame> = {}) =>
    strike(age, { hits: [drained()], ...at });
  const run = (seen: readonly Mark[]) =>
    seen.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 0.8);

  it("paints the take at a hit with energyLost 1, and the run and point only with energy", () => {
    expect(SPIRIT_SIPHON.life(siphoned(0))).toBe(SIPHON_SECONDS);
    expect(SPIRIT_SIPHON.energyLossHits).toBe(true);
    const alone = painted(SPIRIT_SIPHON, siphoned(0.3));
    expect(flakes(alone).length).toBeGreaterThan(0);
    expect(run(alone)).toHaveLength(0);
    expect(cores(alone)).toBe(0);
    const gained = painted(SPIRIT_SIPHON, siphoned(0.3, { energy: true }));
    expect(run(gained).length).toBeGreaterThan(0);
    const chest = { x: 340, y: 230 - 30 * 0.55 };
    expect(run(gained)[0]?.points[0]?.x).toBeCloseTo(chest.x, 6);
    expect(run(gained)[0]?.points[0]?.y).toBeCloseTo(chest.y, 6);
    // The point forms at the hand past 0.7 of the run.
    const arrived = painted(SPIRIT_SIPHON, siphoned(SIPHON_SECONDS * 0.95, { energy: true }));
    expect(cores(arrived)).toBe(2);
    const hand = castHand(FEET, CASTER_TALL, dir(FEET, { x: 340, y: 230 }));
    const point = arrived.find((mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE);
    expect(point?.points[2]?.x).toBeCloseTo(hand.x, 6);
    // The caster gone: the take alone.
    const gone = siphoned(0.5, { energy: true, caster: undefined, casterFeet: undefined });
    expect(run(painted(SPIRIT_SIPHON, gone))).toHaveLength(0);
  });

  it("paints nothing with no hit, and the same for any energyLost", () => {
    for (const frame of [siphoned(0.2, { hits: [] }), siphoned(0.2, { hits: [], energy: true })]) {
      expect(SPIRIT_SIPHON.life(frame)).toBe(0);
      expect(painted(SPIRIT_SIPHON, frame)).toEqual([]);
    }
    expect(painted(SPIRIT_SIPHON, siphoned(0.3, { hits: [drained({ energyLost: 12 })] }))).toEqual(
      painted(SPIRIT_SIPHON, siphoned(0.3)),
    );
  });

  it("lays the take scattered and the line whole with its point under reduced motion", () => {
    const still = (age: number) =>
      painted(SPIRIT_SIPHON, siphoned(age, { energy: true, reducedMotion: true }));
    expect(still(0.01)).toEqual(still(0.55));
    expect(cores(still(0.01))).toBe(2);
    expect(run(still(0.01)).length).toBeGreaterThan(0);
  });

  it("passes behind a health bar it would cross: no run over either body's line", () => {
    const spiritBody = { at: { x: 300, y: 300 }, tall: 30 };
    for (const d of COMPASS) {
      const feet = { x: 300 + d.x * 90, y: 300 + d.y * 90 };
      const seen = visible(marks((p) => siphonRun(p, spiritBody, feet, 28, 1, seeded(3))));
      for (const body of [spiritBody, { at: feet, tall: 28 }]) {
        const line = lineOf(body.at, body.tall);
        for (const mark of seen) {
          for (const p of mark.points) {
            if (Math.abs(p.x - body.at.x) <= BAR_SPAN && p.y > line - BAR_HIGH) {
              expect(p.y - (isStroke(mark) ? mark.width / 2 : 0)).toBeGreaterThanOrEqual(
                line - 0.01,
              );
            }
          }
        }
      }
    }
  });
});

describe("board G's second slice under the line (#5647)", () => {
  it.each(Object.entries(BODIES))(
    "keeps every look over a %s under its health bar line, at every facing",
    (_, body) => {
      const line = lineOf(body.at, body.tall);
      const over = (
        paint: (painter: SignaturePainter) => void,
        what: string,
        keep = (_m: Mark) => true,
      ) => {
        const seen = visible(marks(paint)).filter(keep);
        if (seen.length > 0) {
          expect(topOf(seen), what).toBeGreaterThanOrEqual(line - 0.01);
        }
      };
      // The reach ring lies on the ground round the lens, behind a body on it: never over it.
      const notReach = (mark: Mark) =>
        !(mark.name === "lineBetween" && mark.width === 1 && mark.colour === ASH);
      for (let k = 0; k <= 1.0001; k += 0.1) {
        const rnd = seeded(Math.round(k * 10) + 1);
        over((p) => rift(p, body.at, 1, rnd, { rise: k }), "the rift's ash", notReach);
        over((p) => riftFlash(p, body.at, k, rnd), "the burst's ash");
        over((p) => riftClose(p, body.at, k, rnd, 1, k), "the close", notReach);
        over((p) => mend(p, body.at, body.tall, k, rnd), "the climb");
        over((p) => take(underBar(p, body.at, body.tall), body.at, k, rnd), "the take");
        over((p) => rageRing(p, body.at, k, rnd, { lit: true }), "the ring");
      }
      for (const d of COMPASS) {
        const from = { x: body.at.x - d.x * 40, y: body.at.y - d.y * 40 };
        const to = { x: body.at.x + d.x * 40, y: body.at.y + d.y * 40 };
        for (const k of [0, 0.1, 0.3, 0.5, 0.7, 1]) {
          const rnd = seeded(Math.round(k * 10) + 1);
          over((p) => riftShards(p, from, [body], k, rnd), "the rift's shards");
          over((p) => rageShards(p, from, [body], k, rnd), "the rage's shards");
          over((p) => rageShards(p, undefined, [body], k, rnd), "the upright shard");
          over((p) => rageFlash(p, body.at, [to], k), "the ring's flash");
          over((p) => release(p, body.at, body.tall, to, k, rnd), "Boon's release");
          // The siphon from this body as the spirit, and to its hand as the caster, the other
          // body clear of its bar: the run passes behind the bar it would cross.
          const away = { x: body.at.x + d.x * 90, y: body.at.y + d.y * 90 };
          const spiritEnd = visible(marks((p) => siphonRun(p, body, away, 28, k, rnd)));
          const casterEnd = visible(
            marks((p) => siphonRun(p, { at: away, tall: 30 }, body.at, body.tall, k, rnd)),
          );
          for (const mark of [...spiritEnd, ...casterEnd]) {
            for (const p of mark.points) {
              if (Math.abs(p.x - body.at.x) <= BAR_SPAN && p.y > line - BAR_HIGH) {
                expect(
                  p.y - (isStroke(mark) ? mark.width / 2 : 0),
                  "the siphon",
                ).toBeGreaterThanOrEqual(line - 0.01);
              }
            }
          }
        }
      }
    },
  );

  it.each(Object.entries(BODIES))(
    "keeps the rift's rising ash whole over a %s on the lens, never pressed flat",
    (_, body) => {
      for (const k of [0, 0.3, 0.6, 0.9]) {
        for (const seen of [
          marks((p) => rift(p, body.at, 1, seeded(5), { rise: k })),
          marks((p) => riftFlash(p, body.at, k, seeded(5))),
        ]) {
          for (const flake of seen.filter(
            (mark) => mark.name === "fillPoints" && mark.colour === ASH,
          )) {
            const ys = flake.points.map((p) => p.y);
            expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.5);
          }
        }
      }
    },
  );
});

describe("board G's second slice: bounds (#5647)", () => {
  it("holds Boon's climb in hitBounds and its hand strike in bounds and casterBounds", () => {
    for (const d of COMPASS) {
      const at = { x: FEET.x + d.x * 60, y: FEET.y + d.y * 60 };
      for (const tall of [7, 30, TALLEST_BODY]) {
        for (const age of [0.05, 0.2, 0.4, 0.55]) {
          const climbOnly = painted(
            BOON_STRIKE,
            strike(age, { caster: undefined, casterFeet: undefined, hits: [spirit({ at, tall })] }),
          );
          expect(climbOnly.length).toBeGreaterThan(0);
          expect(
            inside(BOON_STRIKE.hitBounds?.(at) ?? BOON_STRIKE.bounds(0, 0, 0), climbOnly),
          ).toBe(true);
          const whole = painted(
            BOON_STRIKE,
            strike(age, { at, radius: ACTOR_RADIUS, hits: [foe({ at, tall })] }),
          );
          const box = BOON_STRIKE.bounds(at.x, at.y, ACTOR_RADIUS);
          const atHand = BOON_STRIKE.casterBounds?.({ x: 200, y: 260 }) ?? box;
          for (const mark of whole) {
            expect(inside(box, [mark]) || inside(atHand, [mark])).toBe(true);
          }
        }
      }
    }
  });

  it("holds the rift in its bounds, and its shards in hitBounds", () => {
    const art = areaArt(RIFT_ID);
    for (const clock of [10.1, 12, 13.02, 13.08]) {
      const frame = area(RIFT_ID, clock, { x: 300, y: 300 });
      const seen = visible(
        marks((p) => {
          art.paintGround(p, frame);
          art.paintBurst(p, frame);
        }),
      );
      expect(inside(art.bounds(300, 300, 40), seen)).toBe(true);
    }
    for (const [clock, alpha] of [
      [13.1, 1],
      [13.4, 0.7],
      [14.0, 0.3],
    ] as const) {
      const seen = visible(
        marks((p) => art.paintAftermath(p, area(RIFT_ID, clock, { x: 300, y: 300 }), alpha)),
      );
      expect(inside(art.bounds(300, 300, 40), seen)).toBe(true);
    }
    for (const d of COMPASS) {
      const at = { x: 300 + d.x * 52, y: 300 + d.y * 52 };
      for (const tall of [7, 28, TALLEST_BODY]) {
        for (const age of [0.05, 0.15, 0.3, 0.5]) {
          const frame = strike(age, {
            at: { x: 300, y: 300 },
            radius: 40,
            hits: [hit({ at, tall })],
          });
          const seen = painted(RIFT_SHARDS, frame);
          const box = RIFT_SHARDS.bounds(300, 300, 40);
          expect(inside(box, seen)).toBe(true);
          const near = anyShards(seen);
          expect(inside(RIFT_SHARDS.hitBounds?.(at) ?? box, near)).toBe(true);
        }
      }
    }
  });

  it("holds the rage's ring light in sourceBounds and its shards in hitBounds", () => {
    const bearer = { x: 300, y: 300 };
    for (const d of COMPASS) {
      const at = { x: bearer.x + d.x * 50, y: bearer.y + d.y * 50 };
      for (const tall of [7, 28, TALLEST_BODY]) {
        for (const age of [0.02, 0.1, 0.25, 0.5]) {
          const frame = strike(age, {
            at,
            radius: ACTOR_RADIUS,
            source: bearer,
            hits: [hit({ at, tall })],
          });
          const seen = painted(RAGE_PULSE, frame);
          const atHit = RAGE_PULSE.hitBounds?.(at) ?? RAGE_PULSE.bounds(0, 0, 0);
          const atSource = RAGE_PULSE.sourceBounds?.(bearer) ?? atHit;
          for (const mark of seen) {
            expect(inAny([atHit, atSource], mark)).toBe(true);
          }
        }
      }
    }
  });

  it("holds the siphon's take in hitBounds and its arrival in casterBounds", () => {
    const hand = { x: 200, y: 260 };
    for (const d of COMPASS) {
      const at = { x: FEET.x + d.x * 60, y: FEET.y + d.y * 60 };
      for (const age of [0.05, 0.2, 0.4, 0.55]) {
        const frame = strike(age, {
          at,
          hits: [hit({ at, tall: 30, damage: 0, energyLost: 1 })],
          energy: true,
        });
        const seen = painted(SPIRIT_SIPHON, frame);
        const atHit = SPIRIT_SIPHON.hitBounds?.(at) ?? SPIRIT_SIPHON.bounds(0, 0, 0);
        const atHand = SPIRIT_SIPHON.casterBounds?.(hand) ?? atHit;
        for (const mark of seen) {
          expect(inAny([atHit, atHand], mark)).toBe(true);
        }
      }
    }
  });
});
