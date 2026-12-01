import { MINIMAL_GW_INSPIRED_PVP_V1 } from "@vibewars/game-core";
import { EMBLEM_GRID, packEmblem } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import {
  CAPE_BAND_REACH,
  CAPE_HANGING,
  CAPE_LENGTH,
  capeDrawState,
  capeJumped,
  capeMotionShape,
  capeOver,
  newCapeMotion,
  reprimeCapeMotion,
  stepCapeMotion,
  type CapeMotion,
} from "./cape-motion.js";
import type { Point } from "./weapon-mark-geometry.js";

const R = 14;
const RUN = MINIMAL_GW_INSPIRED_PVP_V1.movement.maxSpeedUnitsPerSecond;
const FRAME = 1 / 60;

/** Step `state` for `seconds` at 60 fps, the body moving at (vx, vy); returns the largest unfold seen. */
function run(state: CapeMotion, seconds: number, vx: number, vy: number): number {
  let peak = state.unfold;
  for (let i = 0; i < Math.round(seconds / FRAME); i++) {
    stepCapeMotion(state, FRAME, { x: 0, y: 0, r: R, vx, vy, wind: 0 });
    peak = Math.max(peak, state.unfold);
  }
  return peak;
}

/** The angle from the body to the tab's tip, the notch's neighbours' midpoint, in degrees. */
function tipAngle(state: CapeMotion): number {
  const { trim } = capeMotionShape(state, { x: 0, y: 0, r: R }, "disc");
  const tip = {
    x: ((trim[0]?.x ?? 0) + (trim[2]?.x ?? 0)) / 2,
    y: ((trim[0]?.y ?? 0) + (trim[2]?.y ?? 0)) / 2,
  };
  return (Math.atan2(tip.y, tip.x) * 180) / Math.PI;
}

describe("cape motion (#1699)", () => {
  it("stays a folded band at rest, its tab under the disc", () => {
    const state = newCapeMotion();
    run(state, 1, 0, 0);
    expect(state.unfold).toBeCloseTo(0);
    const { cloth, band } = capeMotionShape(state, { x: 0, y: 0, r: R }, "disc");
    for (const point of cloth) {
      expect(Math.hypot(point.x, point.y)).toBeLessThan(R);
    }
    // The band sits on the rim behind a body that faces +x, swayed a little by the wind.
    const mid = (band.from + band.to) / 2;
    expect(Math.abs(Math.atan2(Math.sin(mid - Math.PI), Math.cos(mid - Math.PI)))).toBeLessThan(
      0.3,
    );
    expect(band.radius).toBeGreaterThan(R);
  });

  it("unfolds walking +x and trails the tab to -x, CAPE_LENGTH past the rim or so", () => {
    const state = newCapeMotion();
    run(state, 1, RUN, 0);
    expect(state.unfold).toBeGreaterThan(0.9);
    expect(Math.abs(tipAngle(state))).toBeGreaterThan(175);
    const { trim } = capeMotionShape(state, { x: 0, y: 0, r: R }, "disc");
    expect(Math.min(...trim.map((p) => p.x))).toBeLessThan(-(R + CAPE_LENGTH * 0.9));
    expect(Math.min(...trim.map((p) => p.x))).toBeGreaterThan(-(R + CAPE_LENGTH * 1.3));
  });

  it("trails the movement, not the facing: walking -y, it streams to +y", () => {
    const state = newCapeMotion();
    run(state, 1, 0, -RUN);
    expect(tipAngle(state)).toBeCloseTo(90, 0);
  });

  it("swings round a turn with a lag, through the angles between", () => {
    const state = newCapeMotion();
    run(state, 1, RUN, 0);
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) {
      run(state, FRAME, 0, RUN);
      seen.push(tipAngle(state));
    }
    // From -x (±180) to -y (-90), and some frames in between.
    expect(seen.at(-1)).toBeCloseTo(-90, 0);
    expect(seen.some((a) => a < -100 && a > -170)).toBe(true);
    expect(Math.abs(seen[0] ?? 0)).toBeGreaterThan(150);
  });

  it("folds back within a second of stopping", () => {
    const state = newCapeMotion();
    run(state, 1, RUN, 0);
    run(state, 1, 0, 0);
    expect(state.unfold).toBeLessThan(0.05);
  });

  // The study's own 0.2 s step peaks at 0.61: well short of a walk's full unfold, no flicker.
  it("does not fully unfold for one short step", () => {
    const state = newCapeMotion();
    run(state, 0.5, 0, 0);
    const peak = Math.max(run(state, 0.2, RUN, 0), run(state, 1, 0, 0));
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThan(0.65);
  });

  it("clamps a long frame, so a background tab does not explode the spring", () => {
    const long = newCapeMotion();
    const short = newCapeMotion();
    stepCapeMotion(long, FRAME, { x: 0, y: 0, r: R, vx: RUN, vy: 0, wind: 0 });
    stepCapeMotion(short, FRAME, { x: 0, y: 0, r: R, vx: RUN, vy: 0, wind: 0 });
    stepCapeMotion(long, 5, { x: 0, y: 0, r: R, vx: RUN, vy: 0, wind: 0 });
    stepCapeMotion(short, 1 / 20, { x: 0, y: 0, r: R, vx: RUN, vy: 0, wind: 0 });
    expect(long).toEqual(short);
  });

  it("re-primes after a jump: the tab is back on the rim, still folded", () => {
    expect(capeJumped(R * 3 + 1, R)).toBe(true);
    expect(capeJumped(RUN / 20, R)).toBe(false);
    const state = newCapeMotion();
    run(state, 1, RUN, 0);
    reprimeCapeMotion(state);
    stepCapeMotion(state, FRAME, { x: 0, y: 0, r: R, vx: 0, vy: 0, wind: 0 });
    expect(state.unfold).toBe(0);
    // On the rim, give or take the rest wind's sway along the trail.
    expect(Math.abs(Math.hypot(state.nodeX, state.nodeY) - (R - 1))).toBeLessThan(
      CAPE_LENGTH * 0.1,
    );
  });
});

describe("the cape layer's draw state (#4312)", () => {
  const TURN = (12 * Math.PI) / 180;

  /** Step `state` `seconds` at 60 fps; every frame's draw state for a body facing `facing`. */
  function drawn(
    state: CapeMotion,
    seconds: number,
    vx: number,
    vy: number,
    facing: number,
    wind = 0,
  ): ReturnType<typeof capeDrawState>[] {
    const frames = [];
    for (let i = 0; i < Math.round(seconds / FRAME); i++) {
      stepCapeMotion(state, FRAME, { x: 0, y: 0, r: R, vx, vy, wind });
      frames.push(capeDrawState(state, facing));
    }
    return frames;
  }

  it("trails while running, within the turn and stretch it may take", () => {
    const state = newCapeMotion();
    const frames = drawn(state, 1, RUN, 0, 0);
    expect(frames.at(-1)?.state).toBe("trail");
    for (const frame of frames) {
      expect(Math.abs(frame.angle)).toBeLessThanOrEqual(TURN + 1e-9);
      expect(frame.scaleY).toBeGreaterThanOrEqual(0.9 - 1e-9);
      expect(frame.scaleY).toBeLessThanOrEqual(1.1 + 1e-9);
    }
  });

  it("swings round late on a turn, to the side it turned from, then trails again", () => {
    const state = newCapeMotion();
    drawn(state, 1, RUN, 0, 0);
    // +x to +y on screen turns to the body's right: the cape lags on that side.
    const frames = drawn(state, 1, 0, RUN, Math.PI / 2);
    expect(frames.slice(0, 6).every((frame) => frame.state === "swing-right")).toBe(true);
    expect(frames.some((frame) => frame.state === "swing-left")).toBe(false);
    expect(frames.at(-1)?.state).toBe("trail");
  });

  it("swings forward past where it hangs when the body stops, and hangs within 1 s", () => {
    const state = newCapeMotion();
    drawn(state, 1, RUN, 0, 0);
    const frames = drawn(state, 1, 0, 0, 0);
    expect(frames.some((frame) => frame.state === "hang" && frame.scaleY < 1)).toBe(true);
    expect(frames.at(-1)?.state).toBe("hang");
    expect(state.unfold).toBeLessThan(0.05);
  });

  it("sways in the rest wind, hanging, within one state step, out of step by body", () => {
    const a = newCapeMotion();
    const b = newCapeMotion();
    // Facing the camera, its back to -y, the sway across its back shows as a turn.
    Object.assign(a, { trailX: 0, trailY: -1 });
    Object.assign(b, { trailX: 0, trailY: -1 });
    const swayA = drawn(a, 6, 0, 0, Math.PI / 2, 0.1);
    const swayB = drawn(b, 6, 0, 0, Math.PI / 2, 0.6);
    for (const frame of [...swayA, ...swayB]) {
      expect(frame.state).toBe("hang");
      expect(Math.abs(frame.angle)).toBeLessThanOrEqual(TURN);
    }
    const angles = swayA.map((frame) => frame.angle);
    // It moves, slowly: a sway, not a flap.
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(TURN / 2);
    for (let i = 1; i < angles.length; i++) {
      expect(Math.abs((angles[i] ?? 0) - (angles[i - 1] ?? 0))).toBeLessThan(0.01);
    }
    expect(
      swayA.some((frame, i) => Math.abs(frame.angle - (swayB[i]?.angle ?? 0)) > TURN / 2),
    ).toBe(true);
  });

  it("draws over the body only when it faces away from the camera", () => {
    expect(capeOver(-Math.PI / 2)).toBe(true);
    expect(capeOver(Math.PI / 2)).toBe(false);
    expect(capeOver(0)).toBe(false);
    expect(capeOver(Math.PI)).toBe(false);
    expect(CAPE_HANGING).toEqual({ state: "hang", angle: 0, scaleY: 1 });
  });
});

describe("the cape's emblem (#3627)", () => {
  /** Every pixel drawn: one part as wide as the emblem itself. */
  const FULL = packEmblem(Array.from({ length: EMBLEM_GRID * EMBLEM_GRID }, () => 1));

  /** Whether `point` lies in `polygon`, by the even-odd rule. */
  function inside(point: Point, polygon: readonly Point[]): boolean {
    let within = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i] ?? point;
      const b = polygon[j] ?? point;
      if (a.y > point.y !== b.y > point.y) {
        const crossX = a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y);
        if (point.x < crossX) {
          within = !within;
        }
      }
    }
    return within;
  }

  /** A cape `unfold` open, its node at rest on the trail to -x. */
  function rested(unfold: number): CapeMotion {
    const reach = R - 1 + CAPE_LENGTH * unfold;
    return { ...newCapeMotion(), unfold, nodeX: -reach, primed: true };
  }

  /** How far the segment from `a` to `b` comes to the origin. */
  function reach(a: Point, b: Point): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / length));
    return Math.hypot(a.x + t * dx, a.y + t * dy);
  }

  function expectOnCloth(state: CapeMotion): void {
    const { cloth, emblem } = capeMotionShape(state, { x: 0, y: 0, r: R }, FULL);
    for (const { points } of emblem) {
      // The cloth is convex where the emblem lies, so its corners suffice; the
      // disc is not, so every edge, whose nearest point may be its middle.
      for (const [i, point] of points.entries()) {
        expect(inside(point, cloth)).toBe(true);
        const next = points[(i + 1) % points.length] ?? point;
        expect(reach(point, next)).toBeGreaterThanOrEqual(R + CAPE_BAND_REACH - 1e-9);
      }
    }
  }

  it("lies wholly on the cloth, past the disc and its band, however far it has unfolded", () => {
    for (const unfold of [0.25, 0.5, 1]) {
      expectOnCloth(rested(unfold));
    }
  });

  it("stays on the cloth through a walk and a turn", () => {
    const state = newCapeMotion();
    for (const [vx, vy] of [
      [RUN, 0],
      [0, -RUN],
      [-RUN, RUN],
    ] as const) {
      for (let i = 0; i < 30; i++) {
        stepCapeMotion(state, FRAME, { x: 0, y: 0, r: R, vx, vy, wind: 0 });
        expectOnCloth(state);
      }
    }
  });

  it("is at least 1.5 times the old 5.5 across, unfolded", () => {
    const [part] = capeMotionShape(rested(1), { x: 0, y: 0, r: R }, FULL).emblem;
    const [a, b] = part?.points ?? [];
    expect(Math.hypot((b?.x ?? 0) - (a?.x ?? 0), (b?.y ?? 0) - (a?.y ?? 0))).toBeCloseTo(8.5);
  });
});
