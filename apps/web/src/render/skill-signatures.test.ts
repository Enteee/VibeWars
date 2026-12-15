import { getSkill, type Skill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import {
  meteorShowerArt,
  METEOR_SCORCH_FADE_SECONDS,
  METEOR_SHADOW_FROM,
  METEOR_TELEGRAPH_SECONDS,
  pulseTimes,
  signatureOf,
  SKILL_SIGNATURES,
  type GroundPulseInput,
  type SignaturePainter,
} from "./skill-signatures.js";

const SHOWER = "elementalist.meteor-shower";

function meteorShower(): Skill {
  const skill = getSkill(SHOWER);
  if (skill === undefined) {
    throw new Error("no Meteor Shower in the catalog");
  }
  return skill;
}

interface Call {
  readonly op: "fill" | "circle" | "line" | "impact";
  readonly colour?: number;
  readonly alpha?: number;
  readonly x?: number;
  readonly y?: number;
  readonly radius?: number;
}

/** Every call `meteorShowerArt` makes at one moment, with the fill each circle was drawn in. */
function record(input: Partial<GroundPulseInput>): Call[] {
  const calls: Call[] = [];
  let colour = 0;
  let alpha = 0;
  const painter: SignaturePainter = {
    fillStyle: (c, a) => {
      colour = c;
      alpha = a;
      calls.push({ op: "fill", colour: c, alpha: a });
    },
    fillCircle: (x, y, radius) => calls.push({ op: "circle", colour, alpha, x, y, radius }),
    lineStyle: () => undefined,
    lineBetween: () => calls.push({ op: "line" }),
    impact: (x, y, radius) => calls.push({ op: "impact", x, y, radius }),
  };
  const startedAt = input.startedAt ?? 10;
  const clock = input.clock ?? startedAt;
  meteorShowerArt(
    {
      id: 7,
      x: 100,
      y: 200,
      radius: 40,
      layer: 0,
      clock,
      since: clock - 1 / 60,
      startedAt,
      endsAt: startedAt + 9,
      pulses: pulseTimes(meteorShower(), startedAt),
      reducedMotion: false,
      ...input,
    },
    painter,
  );
  return calls;
}

const SHADOW = 0x140c08;

/** The shadow's radius, or `undefined` if it is not drawn. */
function shadow(calls: readonly Call[]): number | undefined {
  return calls.find((call) => call.op === "circle" && call.colour === SHADOW)?.radius;
}

/** Whether anything is drawn off the area's centre, high up: the falling rock or its trail. */
function falling(calls: readonly Call[]): boolean {
  return calls.some((call) => call.op === "circle" && call.y !== undefined && call.y < 200 - 1);
}

describe("skill signatures (#5272)", () => {
  it("keys every signature by a real skill", () => {
    for (const id of Object.keys(SKILL_SIGNATURES)) {
      expect(getSkill(id), id).toBeDefined();
    }
  });

  it("draws an unknown skill by its type alone", () => {
    expect(signatureOf("nobody.no-such-skill")).toBeUndefined();
    expect(signatureOf(SHOWER)?.groundPulse).toBe(meteorShowerArt);
  });

  it("works Meteor Shower's strikes out from its pulse", () => {
    expect(pulseTimes(meteorShower(), 10)).toEqual([10, 13, 16]);
  });

  it("finds no strikes for a skill with no pulse ground effect", () => {
    const fireball = getSkill("elementalist.fireball");
    expect(fireball).toBeDefined();
    if (fireball !== undefined) {
      expect(pulseTimes(fireball, 10)).toEqual([]);
    }
  });
});

describe("Meteor Shower's look (#5272)", () => {
  it("shows no shadow before a strike is a second off", () => {
    expect(shadow(record({ clock: 13 - METEOR_TELEGRAPH_SECONDS - 0.01 }))).toBeUndefined();
    expect(shadow(record({ clock: 12.5 }))).toBeDefined();
  });

  it("grows the shadow to the whole area as the strike lands", () => {
    let last = 0;
    for (let k = 1; k <= 20; k += 1) {
      const radius = shadow(record({ clock: 12 + k * 0.0499 }));
      expect(radius).toBeDefined();
      expect(radius ?? 0).toBeGreaterThanOrEqual(last);
      last = radius ?? 0;
    }
    expect(last).toBeCloseTo(40, 0);
    expect(shadow(record({ clock: 12.0001 }))).toBeCloseTo(40 * METEOR_SHADOW_FROM, 0);
  });

  it("drops the rock from the upper left onto the area", () => {
    const early = record({ clock: 12.2 }).find((call) => call.op === "circle" && call.radius === 6);
    const late = record({ clock: 12.95 }).find((call) => call.op === "circle" && call.radius === 6);
    expect(early?.x ?? 0).toBeLessThan(late?.x ?? 0);
    expect(early?.y ?? 0).toBeLessThan(late?.y ?? 0);
    expect(late?.x ?? 0).toBeLessThan(100);
  });

  it("foresees no strike that falls after the area ends", () => {
    const calls = record({ clock: 15.5, endsAt: 15 });
    expect(shadow(calls)).toBeUndefined();
    expect(falling(calls)).toBe(false);
  });

  it("streaks the first strike in, with no shadow: it lands as the area appears", () => {
    const calls = record({ clock: 9.95 });
    expect(shadow(calls)).toBeUndefined();
    expect(falling(calls)).toBe(true);
  });

  it("lands each strike once, on the frame it falls in", () => {
    const impacts = (since: number, clock: number): number =>
      record({ since, clock }).filter((call) => call.op === "impact").length;
    expect(impacts(12.99, 13.01)).toBe(1);
    expect(impacts(13.01, 13.03)).toBe(0);
    expect(impacts(12.97, 12.99)).toBe(0);
  });

  it("leaves a scorch from the first strike, fading out once the area ends", () => {
    const scorch = (clock: number): Call | undefined =>
      record({ clock }).find((call) => call.op === "circle" && call.colour === 0x1a120d);
    expect(scorch(9.9)).toBeUndefined();
    expect(scorch(11)?.alpha).toBeCloseTo(0.55);
    expect(scorch(19 + METEOR_SCORCH_FADE_SECONDS / 2)?.alpha).toBeCloseTo(0.55 / 2);
    expect(scorch(19 + METEOR_SCORCH_FADE_SECONDS + 0.1)).toBeUndefined();
  });

  it("holds still under reduced motion: no fall, no debris, the whole shadow", () => {
    const telegraph = record({ clock: 12.1, reducedMotion: true });
    expect(falling(telegraph)).toBe(false);
    expect(shadow(telegraph)).toBe(40);
    const strike = record({ since: 12.99, clock: 13.01, reducedMotion: true });
    expect(strike.some((call) => call.op === "impact")).toBe(false);
    // The flash is still drawn, held.
    expect(strike.some((call) => call.op === "circle" && call.radius === 40 * 1.3)).toBe(true);
  });
});
