import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import type { CastBeat } from "./attack-clock.js";
import { ASSASSIN_TONES } from "./character/definitions/assassin.js";
import type { Box } from "./graphics-cull.js";
import { AIR_CAP, CASTER_HAND } from "./signature-kit.js";
import {
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { heldPalmOf, laidPalmOf, palmPlaceOf } from "./steel-crits.js";
import { handOf, inBands, landingOf, latchOf, OFF_HAND, WHOLE_SECONDS } from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { MOTION } from "./steel-swords.js";
import { CASTER_TALL, COLUMN, ELITE_GOLD, IRON, lineY, STEEL_EDGE } from "./steel-vocab.js";

const PALM = "assassin.palm-strike";
const EYE = "assassin.critical-eye";
const CHARCOAL = Number.parseInt(ASSASSIN_TONES.cloth.slice(1), 16);
const FOE_AT = { x: 300, y: 300 };
const GONE = { caster: undefined, casterFeet: undefined };
const DEGREES = Array.from({ length: 360 }, (_, index) => index);

const wayOf = (degrees: number): Point => ({
  x: Math.cos((degrees * Math.PI) / 180),
  y: Math.sin((degrees * Math.PI) / 180),
});

/** A cast at `progress` by an Assassin facing `degrees`. */
function casting(progress: number, degrees = 0, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 210, y: 280 },
    feet: { x: 200, y: 300 },
    facing: wayOf(degrees),
    beat: { phase: "casting", skillId: PALM, progress, seconds: 0.75 },
    corpses: [],
    clock: 10,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function held(frame: CastFrame): Mark[] {
  const cast = signatureOf(PALM)?.cast;
  if (cast === undefined) {
    throw new Error("Palm Strike has no cast");
  }
  return marks((painter) => {
    cast.paintGround(painter, frame);
    cast.paintAir(painter, frame);
  });
}

function impact(): ImpactArt {
  const art = signatureOf(PALM)?.impact;
  if (art === undefined) {
    throw new Error("Palm Strike has no impact");
  }
  return art;
}

/** Palm Strike landed `age` s ago by an Assassin standing `degrees` round the foe, 39 u off. */
function landed(age: number, degrees = 180, at: Partial<ImpactFrame> = {}): ImpactFrame {
  const way = wayOf(degrees);
  const feet = { x: FOE_AT.x + way.x * 39, y: FOE_AT.y + way.y * 39 };
  return strike(age, {
    at: FOE_AT,
    radius: 14,
    caster: { x: feet.x, y: feet.y - CASTER_HAND * CASTER_TALL },
    casterFeet: feet,
    hits: [hit({ targeted: true, applied: ["crippled"] })],
    seed: degrees,
    ...at,
  });
}

function laid(frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    impact().paintGround(painter, frame);
    impact().paintAir(painter, frame);
  });
}

function landOn(frame: ImpactFrame): NonNullable<ReturnType<typeof landingOf>> {
  const [foe] = frame.hits;
  const land = foe && landingOf(frame, foe);
  if (land === undefined) {
    throw new Error("no landing clears");
  }
  return land;
}

function middleOf(mark: Mark | undefined): Point {
  const points = mark?.points ?? [];
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };
}

/** The glove's palm: the largest charcoal disc. */
function gloveOf(drawn: readonly Mark[]): Mark | undefined {
  return drawn
    .filter((mark) => mark.name === "fillCircle" && mark.colour === CHARCOAL)
    .sort((a, b) => b.width - a.width)[0];
}

const heightOf = (drawn: readonly Mark[]): number => {
  const ys = drawn.flatMap((mark) => mark.points).map((p) => p.y);
  return Math.max(...ys) - Math.min(...ys);
};

const inside = (box: Box, p: Point): boolean =>
  p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;

describe("the two's hooks (D2)", () => {
  it("draws Palm Strike with a cast and an impact, and Critical Eye on the body alone", () => {
    expect(Object.keys(signatureOf(PALM) ?? {}).sort()).toEqual(["cast", "impact"]);
    expect(Object.keys(signatureOf(EYE) ?? {})).toEqual(["onBody"]);
    expect(bodyArt(EYE).end).toBeUndefined();
  });

  it("takes Palm Strike's own message in place of the generic burst, and no other", () => {
    const sent = { hits: [hit({ targeted: true })] };
    const takes = (at: object): boolean | undefined =>
      impact().takes?.(at as Parameters<NonNullable<ImpactArt["takes"]>>[0]);
    expect(takes(sent)).toBe(true);
    expect(takes({ hits: [hit({ targeted: true, damage: 0 })] })).toBe(false);
    expect(takes({ hits: [] })).toBe(false);
  });
});

describe("the held palm (D2)", () => {
  it("is held at the off hand", () => {
    const frame = casting(0.5);
    const hand = handOf({ x: 200, y: 300 - CASTER_TALL * CASTER_HAND }, frame.facing, OFF_HAND);
    const at = middleOf(gloveOf(held(frame)));
    expect(at.x).toBeCloseTo(hand.x);
    expect(at.y).toBeCloseTo(hand.y);
  });

  it("opens as the cast runs", () => {
    const heights = [0, 0.25, 0.5, 0.75, 1].map((progress) => heightOf(held(casting(progress))));
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(new Set(heights).size).toBe(heights.length);
  });

  it("is gone once the cast is let go or stopped", () => {
    const over: CastBeat[] = [
      { phase: "released", skillId: PALM, since: 0.05 },
      { phase: "stopped", skillId: PALM, since: 0.05, progress: 0.5 },
    ];
    for (const beat of over) {
      expect(held(casting(1, 0, { beat }))).toEqual([]);
    }
  });

  it("is open from the first frame under reduced motion", () => {
    const still = { reducedMotion: true };
    expect(held(casting(0, 0, still))).toEqual(held(casting(1)));
    expect(held(casting(0, 0, still))).toEqual(held(casting(0.6, 0, still)));
  });

  it("is never left out, and never over her own bars, at any facing", () => {
    const her = [{ at: { x: 200, y: 300 }, tall: CASTER_TALL }];
    for (const degrees of DEGREES) {
      expect(heldPalmOf(casting(1, degrees))).toBeDefined();
      const ink = held(casting(1, degrees)).flatMap(inkOf);
      expect(ink.filter((p) => inBands(p, her))).toEqual([]);
    }
  });
});

describe("the laid palm (D2)", () => {
  it("lays the bolt with the hairline at the landing and the palm 1 u out", () => {
    const frame = landed(0.1);
    const land = landOn(frame);
    const drawn = laid(frame);
    const latch = latchOf(land, bandsOf(frame));
    expect(latch).toBeDefined();
    expect(drawn.some((m) => m.colour === IRON && m.points[0]?.x === latch?.[0].x)).toBe(true);
    expect(drawn.filter((m) => m.colour === ELITE_GOLD)).toHaveLength(1);
    const at = middleOf(gloveOf(drawn));
    expect(at.x).toBeCloseTo(land.at.x + Math.cos(land.angle));
    expect(at.y).toBeCloseTo(land.at.y + Math.sin(land.angle));
  });

  it("comes from the off hand, with three strokes behind it", () => {
    const frame = landed(0.1);
    const { caster } = frame;
    if (caster === undefined) {
      throw new Error("no caster");
    }
    const blur = laid(frame).filter((mark) => mark.colour === MOTION);
    expect(blur).toHaveLength(3);
    const hand = handOf(caster, { x: 1, y: 0 }, OFF_HAND);
    const land = landOn(frame);
    const [near, far] = blur[0]?.points ?? [];
    const wanted = Math.atan2(hand.y - land.at.y, hand.x - land.at.x);
    expect(Math.atan2((far?.y ?? 0) - (near?.y ?? 0), (far?.x ?? 0) - (near?.x ?? 0))).toBeCloseTo(
      wanted,
    );
  });

  it("slides to the nearest clear place in 0.2 u steps, 4 u at most", () => {
    const from = { x: 300, y: 270 };
    // The band's line at 272: the palm's edge must come down to it.
    const bodies = [{ at: { x: 300, y: 272 + 8 + 28 }, tall: 28 }];
    expect(lineY({ at: { x: 300, y: 308 }, tall: 28 })).toBe(272);
    expect(palmPlaceOf(from, 1, [])).toEqual({ at: from, thumb: 1 });
    expect(palmPlaceOf(from, 1, bodies)).toBeUndefined();
    const near = { x: 300, y: 278 };
    const slid = palmPlaceOf(near, 1, bodies)?.at;
    expect(slid?.x).toBe(near.x);
    const moved = (slid?.y ?? 0) - near.y;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThanOrEqual(4);
    expect(moved / 0.2).toBeCloseTo(Math.round(moved / 0.2));
  });

  it("turns its thumb away where only the thumb would reach a band", () => {
    // Beside the column of a band whose line is far below: only the thumb, 5.75 u out, would reach in.
    const bodies = [{ at: { x: 300, y: 400 }, tall: 28 }];
    const beside = { x: 300 + COLUMN + 5, y: 300 };
    expect(palmPlaceOf(beside, -1, bodies)).toEqual({ at: beside, thumb: 1 });
    expect(palmPlaceOf(beside, 1, bodies)).toEqual({ at: beside, thumb: 1 });
  });

  it("slides out of the bars of a foe up the screen and stays by the bolt", () => {
    const slides = DEGREES.map((degrees) => {
      const frame = landed(0.1, degrees);
      const [foe] = frame.hits;
      const land = foe && landingOf(frame, foe);
      if (land === undefined) {
        return undefined;
      }
      const palm = laidPalmOf(land, bandsOf(frame), false);
      expect(palm, `left out at ${String(degrees)}`).toBeDefined();
      const at = palm?.at ?? land.at;
      return Math.hypot(
        at.x - land.at.x - Math.cos(land.angle),
        at.y - land.at.y - Math.sin(land.angle),
      );
    }).filter((slide) => slide !== undefined);
    expect(slides.filter((slide) => slide > 0.1).length).toBeGreaterThan(0);
    expect(Math.max(...slides)).toBeLessThanOrEqual(4 + 1e-9);
  });

  it("keeps out of every bar band and inside its bounds, at every facing", () => {
    for (const degrees of DEGREES) {
      const frame = landed(0.1, degrees);
      // The bolt's iron is cut by its own rule, by its line and not its corners (C1).
      const ink = laid(frame).flatMap((mark) => (mark.colour === IRON ? mark.points : inkOf(mark)));
      const box = impact().bounds(FOE_AT.x, FOE_AT.y, 14);
      expect(
        ink.filter((p) => inBands(p, bandsOf(frame))),
        `bars at ${String(degrees)}`,
      ).toEqual([]);
      expect(ink.filter((p) => !inside(box, p))).toEqual([]);
    }
  });

  it("draws the bolt and the palm on its up-screen side, with no blur, once the Assassin has gone", () => {
    const facing = { x: 0, y: 1 };
    const frame = landed(0.1, 180, { ...GONE, hits: [hit({ targeted: true, facing })] });
    const drawn = laid(frame);
    expect(drawn.filter((mark) => mark.colour === MOTION)).toEqual([]);
    expect(drawn.filter((mark) => mark.colour === ELITE_GOLD)).toHaveLength(1);
    expect(middleOf(gloveOf(drawn)).y).toBeLessThan(landOn(frame).at.y);
  });

  it("is no attack: no star, no blade and no shadow on the ground", () => {
    expect(getSkill(PALM)?.attack).toBeUndefined();
    const frame = landed(0.1);
    expect(marks((painter) => impact().paintGround(painter, frame))).toEqual([]);
    expect(laid(frame).filter((mark) => mark.name === "fillPoints")).toEqual([]);
  });

  it("draws nothing for a strike that did no damage", () => {
    expect(laid(landed(0.1, 180, { hits: [hit({ targeted: true, damage: 0 })] }))).toEqual([]);
  });

  it("holds whole, then fades by the cap; reduced motion is one still", () => {
    const strength = (age: number, reducedMotion = false): number =>
      gloveOf(laid(landed(age, 180, { reducedMotion })))?.alpha ?? 0;
    expect(strength(WHOLE_SECONDS)).toBe(1);
    expect(strength((WHOLE_SECONDS + AIR_CAP) / 2)).toBeCloseTo(0.5);
    expect(strength(AIR_CAP)).toBe(0);
    expect(laid(landed(0.01, 180, { reducedMotion: true }))).toEqual(
      laid(landed(0.29, 180, { reducedMotion: true })),
    );
  });
});

describe("the worn eye (D2)", () => {
  const FEET = { x: 200, y: 300 };
  const worn = (at: Partial<OnBodyFrame> = {}, clock = 12): Mark[] =>
    marks((painter) => {
      const frame = onBody(clock, { statusId: "critical-eye", worn: ["critical-eye"], ...at });
      bodyArt(EYE).paintUnder(painter, frame);
      bodyArt(EYE).paintOver(painter, frame);
    });
  const ringOf = (drawn: readonly Mark[]): Mark | undefined =>
    drawn.find((mark) => mark.name === "strokeCircle" && mark.colour === STEEL_EDGE);

  it("is 4.8 u across on her rim, 0.65 rad left of the bottom, dark behind its slit", () => {
    const drawn = worn();
    const ring = ringOf(drawn);
    const xs = ring?.points.map((p) => p.x) ?? [];
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(4.8);
    const eye = middleOf(ring);
    expect(Math.atan2(eye.y - FEET.y, eye.x - FEET.x)).toBeCloseTo(Math.PI / 2 + 0.65);
    expect(eye.x).toBeLessThan(FEET.x);
    expect(gloveOf(drawn)?.width).toBeCloseTo(2.4);
  });

  it("stays put, below her bars, on four facings", () => {
    const first = worn();
    for (const degrees of [0, 90, 180, 270]) {
      const drawn = worn({ facing: wayOf(degrees) });
      expect(drawn).toEqual(first);
      expect(
        drawn.flatMap(inkOf).filter((p) => inBands(p, [{ at: FEET, tall: CASTER_TALL }])),
      ).toEqual([]);
    }
  });

  it("is still for its whole life, through a recast and under reduced motion", () => {
    const first = worn();
    for (const clock of [10, 10.05, 15.9]) {
      expect(worn({}, clock)).toEqual(first);
    }
    expect(worn({ renewedAt: 12 })).toEqual(first);
    expect(worn({ reducedMotion: true })).toEqual(first);
  });

  it("paints inside its bounds", () => {
    const box = bodyArt(EYE).bounds(FEET.x, FEET.y, 28, 14);
    expect(
      worn()
        .flatMap(inkOf)
        .filter((p) => !inside(box, p)),
    ).toEqual([]);
  });
});
