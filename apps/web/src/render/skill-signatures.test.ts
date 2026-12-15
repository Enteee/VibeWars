import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { DEBRIS_SECONDS, ROCK, ROCK_GLOW, SHADOW, TELEGRAPH_SECONDS } from "./meteor-shower.js";
import {
  pulsesBetween,
  pulseTimes,
  signatureOf,
  SKILL_SIGNATURES,
  type GroundPulseArt,
  type GroundPulseFrame,
  type SignaturePainter,
} from "./skill-signatures.js";

const METEOR = "elementalist.meteor-shower";

/** A painter keeping each shape with the fill colour it was drawn in. */
function recorder(): SignaturePainter & {
  shapes: { name: string; colour: number; args: number[] }[];
} {
  const shapes: { name: string; colour: number; args: number[] }[] = [];
  let colour = -1;
  const shape =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, colour, args });
    };
  return {
    shapes,
    fillStyle: (fill: number) => {
      colour = fill;
    },
    fillCircle: shape("fillCircle"),
    fillPoints: (points: readonly unknown[]) => {
      shapes.push({ name: "fillPoints", colour, args: [points.length] });
    },
    strokePoints: () => undefined,
    fillTriangle: shape("fillTriangle"),
    lineStyle: () => undefined,
    lineBetween: shape("lineBetween"),
    strokeCircle: shape("strokeCircle"),
  };
}

function meteorArt(): GroundPulseArt {
  const art = signatureOf(METEOR)?.groundPulse;
  if (art === undefined) {
    throw new Error("Meteor Shower has no pulse art");
  }
  return art;
}

/** A Meteor Shower that began at 10 s: strikes at 10, 13 and 16, over at 19. */
function frame(clock: number, at: Partial<GroundPulseFrame> = {}): GroundPulseFrame {
  return {
    x: 200,
    y: 300,
    radius: 40,
    clock,
    startedAt: 10,
    endsAt: 19,
    pulses: [10, 13, 16],
    reducedMotion: false,
    seed: 7,
    ...at,
  };
}

function painted(at: GroundPulseFrame): ReturnType<typeof recorder>["shapes"] {
  const painter = recorder();
  const art = meteorArt();
  art.paintGround(painter, at);
  art.paintBurst(painter, at);
  art.paintAir(painter, at);
  return painter.shapes;
}

/** The widest shadow drawn, px: the telegraph's outer ring; 0 for none. */
function shadowWidth(at: GroundPulseFrame): number {
  return Math.max(
    0,
    ...painted(at)
      .filter((shape) => shape.name === "fillCircle" && shape.colour === SHADOW)
      .map((shape) => 2 * (shape.args[2] ?? 0)),
  );
}

/** The rock shapes drawn: the thrown chunks, between strikes. */
function chunks(at: GroundPulseFrame): number {
  return painted(at).filter((shape) => shape.name === "fillPoints" && shape.colour === ROCK).length;
}

function rocks(at: GroundPulseFrame): number {
  return painted(at).filter((shape) => shape.colour === ROCK_GLOW).length;
}

describe("the signature registry (#5272)", () => {
  it("names only real skills", () => {
    for (const id of Object.keys(SKILL_SIGNATURES)) {
      expect(getSkill(id), id).toBeDefined();
    }
  });

  it("has no look for a skill it does not name", () => {
    expect(signatureOf("no-such-skill")).toBeUndefined();
  });

  it("works out Meteor Shower's strikes from when it began", () => {
    const skill = getSkill(METEOR);
    expect(skill).toBeDefined();
    expect(skill === undefined ? [] : pulseTimes(skill, 10)).toEqual([10, 13, 16]);
  });

  it("names the strikes since the last frame, once each", () => {
    expect(pulsesBetween([10, 13, 16], 12.9, 13)).toEqual([13]);
    expect(pulsesBetween([10, 13, 16], 13, 13.1)).toEqual([]);
  });
});

describe("Meteor Shower's look (#5272)", () => {
  it("foretells no strike sooner than a second ahead", () => {
    expect(shadowWidth(frame(13 - TELEGRAPH_SECONDS - 0.05))).toBe(0);
    expect(rocks(frame(13 - TELEGRAPH_SECONDS - 0.05))).toBe(0);
    expect(rocks(frame(13 - TELEGRAPH_SECONDS + 0.05))).toBeGreaterThan(0);
  });

  it("grows the shadow to the whole area by the strike", () => {
    const widths = [0, 0.25, 0.5, 0.75, 0.999].map((t) =>
      shadowWidth(frame(13 - TELEGRAPH_SECONDS + t * TELEGRAPH_SECONDS)),
    );
    for (let index = 1; index < widths.length; index += 1) {
      expect(widths[index]).toBeGreaterThan(widths[index - 1] ?? 0);
    }
    expect(widths[0]).toBeCloseTo(2 * 40 * 0.3, 0);
    expect(widths[4]).toBeCloseTo(2 * 40, 0);
  });

  it("foretells no strike the area ends before", () => {
    const early = { endsAt: 14 };
    expect(shadowWidth(frame(15.5, early))).toBe(0);
    expect(rocks(frame(15.5, early))).toBe(0);
  });

  it("throws rock as a strike lands, and none once it has come down", () => {
    expect(chunks(frame(13.2))).toBeGreaterThanOrEqual(8);
    expect(chunks(frame(13.2))).toBeLessThanOrEqual(12);
    expect(chunks(frame(13 + DEBRIS_SECONDS + 0.01))).toBe(0);
  });

  it("holds still under reduced motion: no fall, no thrown rock, the shadow whole", () => {
    const still = { reducedMotion: true };
    expect(rocks(frame(12.5, still))).toBe(0);
    expect(chunks(frame(13.2, still))).toBe(0);
    expect(shadowWidth(frame(12.1, still))).toBeCloseTo(2 * 40, 5);
  });

  it("leaves a scorch from the first strike, fading once the area is gone", () => {
    const art = meteorArt();
    expect(painted(frame(9.5))).toEqual([]);
    expect(painted(frame(11)).length).toBeGreaterThan(0);
    const faded = recorder();
    art.paintAftermath(faded, frame(19.5), 0.5);
    expect(faded.shapes.length).toBeGreaterThan(0);
  });

  it("reaches up and to the left of the area, where the rock falls from", () => {
    const box = meteorArt().bounds(200, 300, 40);
    expect(box.left).toBeLessThan(200 - 40);
    expect(box.top).toBeLessThan(300 - 40);
    expect(box.right).toBeGreaterThanOrEqual(200 + 40);
  });
});
