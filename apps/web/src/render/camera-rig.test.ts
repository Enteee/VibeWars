import { describe, expect, it } from "vitest";

import {
  DEFAULT_STEP,
  FRAME_GAP_MAX,
  LEASH_MARGIN_PX,
  VIEW_ASPECT,
  VIEW_STEPS,
  WHEEL_IDLE,
  WHEEL_LOCKOUT_MS,
  createCameraRig,
  dropPan,
  feedWheel,
  frameClock,
  pacedTime,
  panBy,
  leash,
  releasePan,
  snapView,
  stepCamera,
  unleash,
  wheelNotch,
  zoomFor,
  type CameraInput,
  type CameraRig,
} from "./camera-rig.js";

const FRAME = 1 / 60;

/** A match's camera: the canvas sets its own zoom, unless a test says otherwise. */
const input = (overrides: Partial<CameraInput> = {}): CameraInput => ({
  self: { x: 5_000, y: 5_000 },
  viewport: overrides.viewport ?? { width: 1280, height: 720 },
  scaleTo: overrides.viewport ?? { width: 1280, height: 720 },
  reducedMotion: false,
  ...overrides,
});

const stepName = (rig: CameraRig): string | undefined => VIEW_STEPS[rig.step]?.name;

/** `frames` steps of the camera on one input. */
function run(rig: CameraRig, at: CameraInput, frames: number) {
  let state = { rig, view: { x: 0, y: 0, zoom: 1, targetZoom: 1 } };
  for (let i = 0; i < frames; i += 1) {
    state = stepCamera(state.rig, at, FRAME);
  }
  return state;
}

describe("the view steps", () => {
  it("walks the three steps with the wheel and clamps at both ends", () => {
    let rig = createCameraRig();
    expect(stepName(rig)).toBe("Near");
    rig = wheelNotch(rig, 1);
    expect(stepName(rig)).toBe("Wide");
    expect(wheelNotch(rig, 1)).toBe(rig);
    for (const name of ["Near", "Close"]) {
      rig = wheelNotch(rig, -1);
      expect(stepName(rig)).toBe(name);
    }
    expect(wheelNotch(rig, -1)).toBe(rig);
  });

  it("starts at the 640 step, and the widest is the last (#4625)", () => {
    expect(VIEW_STEPS.map((step) => step.height)).toEqual([460, 640, 860]);
    expect(VIEW_STEPS[DEFAULT_STEP].height).toBe(640);
    expect(VIEW_STEPS.at(-1)?.name).toBe("Wide");
  });

  it("shows the same box height on every 16:9 window, and the full box width on 21:9", () => {
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
    ]) {
      expect(viewport.height / zoomFor(DEFAULT_STEP, viewport)).toBeCloseTo(640);
      expect(viewport.width / zoomFor(DEFAULT_STEP, viewport)).toBeCloseTo(640 * VIEW_ASPECT);
    }
    const wide = { width: 3440, height: 1440 };
    expect(wide.width / zoomFor(DEFAULT_STEP, wide)).toBeCloseTo(640 * VIEW_ASPECT);
    expect(wide.height / zoomFor(DEFAULT_STEP, wide)).toBeLessThan(640);
  });
});

describe("stepCamera", () => {
  it("follows you, centred", () => {
    const { view } = run(createCameraRig(), input(), 1);
    expect(view).toMatchObject({ x: 5_000, y: 5_000 });
    expect(view.zoom).toBeCloseTo(720 / 640);
  });

  it("the pointer never moves the view: it stays on you as you walk (#1019)", () => {
    let state = run(createCameraRig(), input(), 120);
    for (let i = 0; i < 120; i += 1) {
      const self = { x: 5_000 + i * 3, y: 5_000 - i * 2 };
      state = stepCamera(state.rig, input({ self }), FRAME);
      expect(state.view.x).toBe(self.x);
      expect(state.view.y).toBe(self.y);
    }
  });

  it("lands the zoom in one step with reduced motion", () => {
    const first = run(createCameraRig(), input(), 1).rig;
    const snapped = stepCamera(wheelNotch(first, 1), input({ reducedMotion: true }), FRAME);
    expect(snapped.view.zoom).toBeCloseTo(zoomFor(DEFAULT_STEP + 1, input().viewport));
    expect(snapped.view).toMatchObject({ x: 5_000, y: 5_000 });
  });

  it("eases the zoom to its step", () => {
    const rig = wheelNotch(run(createCameraRig(), input(), 1).rig, -1);
    const next = stepCamera(rig, input(), FRAME).view.zoom;
    expect(next).toBeGreaterThan(zoomFor(DEFAULT_STEP, input().viewport));
    expect(next).toBeLessThan(zoomFor(DEFAULT_STEP - 1, input().viewport));
    expect(run(rig, input(), 120).view.zoom).toBeCloseTo(
      zoomFor(DEFAULT_STEP - 1, input().viewport),
    );
  });

  it("names the zoom it eases toward, its step's, from the first frame (#5096)", () => {
    const rig = wheelNotch(run(createCameraRig(), input(), 1).rig, -1);
    const target = zoomFor(DEFAULT_STEP - 1, input().viewport);
    const next = stepCamera(rig, input(), FRAME).view;
    expect(next.zoom).not.toBeCloseTo(target);
    expect(next.targetZoom).toBe(target);
    expect(run(rig, input(), 120).view.targetZoom).toBe(target);
  });

  it("looks past the map's edge as anywhere else: no clamp (#721)", () => {
    const at = input({ self: { x: 0, y: 0 } });
    const settled = run(createCameraRig(), at, 1).rig;
    const panned = panBy(settled, { x: -200, y: -100 }, at.viewport, at.scaleTo);
    const { view } = stepCamera(panned, at, FRAME);
    expect(view.x).toBeCloseTo(-200 / view.zoom, 9);
    expect(view.y).toBeCloseTo(-100 / view.zoom, 9);
  });

  it("snaps when you jump: no glide from the old place, and the pan is dropped", () => {
    const settled = run(createCameraRig(), input(), 1).rig;
    const panned = panBy(settled, { x: 300, y: 0 }, input().viewport, input().scaleTo);
    const jumped = stepCamera(panned, input({ self: { x: 5_300, y: 5_000 } }), FRAME);
    expect(jumped.view.x).toBe(5_300);
    expect(jumped.rig.offset).toEqual({ x: 0, y: 0 });
  });
});

describe("the RMB pan (#442)", () => {
  const VIEWPORT = { width: 1280, height: 720 };
  /** Where you are on the canvas, CSS px, through `view`. */
  const onScreen = (
    self: { x: number; y: number },
    view: { x: number; y: number; zoom: number },
  ) => ({
    x: (self.x - view.x) * view.zoom + VIEWPORT.width / 2,
    y: (self.y - view.y) * view.zoom + VIEWPORT.height / 2,
  });

  it("looks the way you drag, and keeps you 48 px inside the canvas at every zoom", () => {
    for (let step = 0; step < VIEW_STEPS.length; step += 1) {
      const settled = run({ ...createCameraRig(), step }, input(), 120).rig;
      const zoom = zoomFor(step, VIEWPORT);
      const right = stepCamera(
        panBy(settled, { x: 100, y: 0 }, VIEWPORT, VIEWPORT),
        input(),
        FRAME,
      );
      expect(right.view.x, VIEW_STEPS[step]?.name).toBeCloseTo(5_000 + 100 / zoom, 6);
      for (const drag of [
        { x: 10_000, y: 0 },
        { x: -10_000, y: 10_000 },
        { x: 0, y: -10_000 },
      ]) {
        const { view } = stepCamera(panBy(settled, drag, VIEWPORT, VIEWPORT), input(), FRAME);
        const at = onScreen(input().self, view);
        expect(at.x).toBeGreaterThanOrEqual(LEASH_MARGIN_PX - 1e-6);
        expect(at.x).toBeLessThanOrEqual(VIEWPORT.width - LEASH_MARGIN_PX + 1e-6);
        expect(at.y).toBeGreaterThanOrEqual(LEASH_MARGIN_PX - 1e-6);
        expect(at.y).toBeLessThanOrEqual(VIEWPORT.height - LEASH_MARGIN_PX + 1e-6);
      }
    }
  });

  it("holds its offset while you walk", () => {
    const settled = run(createCameraRig(), input(), 1).rig;
    const panned = panBy(settled, { x: 120, y: -40 }, VIEWPORT, VIEWPORT);
    const here = run(panned, input(), 30);
    expect(here.view.x - 5_000).toBeCloseTo(120 / here.view.zoom, 6);
    const there = run(here.rig, input({ self: { x: 5_100, y: 4_950 } }), 30);
    expect(there.view.x - here.view.x).toBeCloseTo(100, 6);
    expect(there.view.y - here.view.y).toBeCloseTo(-50, 6);
  });

  it("glides back once let go: under 1 u within 1 s at 60 Hz", () => {
    const settled = run(createCameraRig(), input(), 1).rig;
    const panned = run(panBy(settled, { x: 300, y: 200 }, VIEWPORT, VIEWPORT), input(), 1).rig;
    expect(Math.hypot(panned.offset.x, panned.offset.y)).toBeGreaterThan(100);
    const back = run(releasePan(panned), input(), 60).rig;
    expect(Math.hypot(back.offset.x, back.offset.y)).toBeLessThan(1);
  });

  it("snaps back in one step with reduced motion", () => {
    const settled = run(createCameraRig(), input(), 1).rig;
    const panned = panBy(settled, { x: 300, y: 200 }, VIEWPORT, VIEWPORT);
    const reduced = input({ reducedMotion: true });
    expect(stepCamera(panned, reduced, FRAME).rig.offset).not.toEqual({ x: 0, y: 0 });
    const back = stepCamera(releasePan(panned), reduced, FRAME).rig;
    expect(back.offset).toEqual({ x: 0, y: 0 });
  });

  it("drops at once, held or not, when you die", () => {
    const panned = panBy(createCameraRig(), { x: 300, y: 200 }, VIEWPORT, VIEWPORT);
    expect(dropPan(panned)).toMatchObject({ offset: { x: 0, y: 0 }, panning: false });
  });

  it("shrinks to the leash when you zoom in mid-pan", () => {
    const wide = run({ ...createCameraRig(), step: VIEW_STEPS.length - 1 }, input(), 120).rig;
    const panned = panBy(wide, { x: 10_000, y: 0 }, VIEWPORT, VIEWPORT);
    const closed = run({ ...panned, step: 0 }, input(), 120);
    const at = onScreen(input().self, closed.view);
    expect(at.x).toBeGreaterThanOrEqual(LEASH_MARGIN_PX - 1e-6);
  });

  it("has no leash in the free camera, and holds in the world as the followed body goes (#6135)", () => {
    const settled = run(createCameraRig(), input(), 120);
    const zoom = settled.view.zoom;
    const freed = stepCamera(unleash(settled.rig), input(), FRAME);
    expect(freed.view).toEqual(settled.view);
    const panned = releasePan(panBy(freed.rig, { x: 9_000, y: 0 }, VIEWPORT, VIEWPORT));
    for (const self of [
      { x: 5_000, y: 5_000 },
      { x: 5_010, y: 5_000 },
      { x: 1_000, y: 2_000 },
    ]) {
      const { view } = run(panned, input({ self }), 60);
      expect(view.x).toBeCloseTo(5_000 + 9_000 / zoom, 6);
      expect(view.y).toBeCloseTo(5_000, 6);
    }
  });

  it("glides out of the free camera onto a body near the view, and snaps onto a far one (#6135)", () => {
    const freed = run(unleash(run(createCameraRig(), input(), 2).rig), input(), 2).rig;
    const near = { x: 5_100, y: 5_000 };
    const first = stepCamera(leash(freed, near), input({ self: near }), FRAME);
    expect(first.view.x).toBeGreaterThan(5_000);
    expect(first.view.x).toBeLessThan(5_050);
    expect(run(first.rig, input({ self: near }), 120).view.x).toBeCloseTo(5_100, 0);
    const far = { x: 8_000, y: 5_000 };
    expect(stepCamera(leash(freed, far), input({ self: far }), FRAME).view.x).toBe(8_000);
  });

  it("pans past the map's corner by the full leash (#721)", () => {
    const corner = { x: 0, y: 0 };
    const at0 = input({ self: corner });
    const settled = run(createCameraRig(), at0, 120).rig;
    const { view } = stepCamera(
      panBy(settled, { x: -10_000, y: -10_000 }, VIEWPORT, VIEWPORT),
      at0,
      FRAME,
    );
    expect(view.x).toBeCloseTo(-(VIEWPORT.width / 2 - LEASH_MARGIN_PX) / view.zoom, 6);
    expect(view.y).toBeCloseTo(-(VIEWPORT.height / 2 - LEASH_MARGIN_PX) / view.zoom, 6);
    const at = onScreen(corner, view);
    expect(at.x).toBeCloseTo(VIEWPORT.width - LEASH_MARGIN_PX, 6);
    expect(at.y).toBeCloseTo(VIEWPORT.height - LEASH_MARGIN_PX, 6);
  });
});

describe("feedWheel", () => {
  it("steps once a notch's worth gathers, then ignores the lockout", () => {
    let state = WHEEL_IDLE;
    const notches: (number | undefined)[] = [];
    // A trackpad's stream of small deltas, every 8 ms.
    for (let at = 0; at < 100; at += 8) {
      const fed = feedWheel(state, 10, 0, at);
      state = fed.state;
      notches.push(fed.notch);
    }
    expect(notches.filter((notch) => notch !== undefined)).toEqual([1]);
    expect(feedWheel(state, 100, 0, 24 + WHEEL_LOCKOUT_MS).notch).toBe(1);
  });

  it("takes a mouse notch at once, in either direction and in lines", () => {
    expect(feedWheel(WHEEL_IDLE, 100, 0, 0).notch).toBe(1);
    expect(feedWheel(WHEEL_IDLE, -100, 0, 0).notch).toBe(-1);
    expect(feedWheel(WHEEL_IDLE, -3, 1, 0).notch).toBe(-1);
  });

  it("starts again when the wheel turns back", () => {
    const half = feedWheel(WHEEL_IDLE, 30, 0, 0).state;
    expect(feedWheel(half, -30, 0, 10).notch).toBeUndefined();
  });
});

describe("a small canvas at a match's scale (#709)", () => {
  const STAGE = { width: 384, height: 288 };
  const WINDOW = { width: 1280, height: 720 };
  const small = (overrides: Partial<CameraInput> = {}): CameraInput =>
    input({ viewport: STAGE, scaleTo: WINDOW, ...overrides });

  it("draws every step at the window's zoom, so it shows less of the world", () => {
    for (let step = 0; step < VIEW_STEPS.length; step += 1) {
      const { view } = run({ ...createCameraRig(), step }, small(), 120);
      expect(view.zoom, VIEW_STEPS[step]?.name).toBeCloseTo(zoomFor(step, WINDOW), 9);
    }
  });

  it("leashes a pan to the small canvas, not the window", () => {
    const settled = run(createCameraRig(), small(), 1).rig;
    const zoom = zoomFor(DEFAULT_STEP, WINDOW);
    const right = stepCamera(panBy(settled, { x: 100, y: 0 }, STAGE, WINDOW), small(), FRAME);
    expect(right.view.x).toBeCloseTo(5_000 + 100 / zoom, 6);
    const far = stepCamera(panBy(settled, { x: 10_000, y: 10_000 }, STAGE, WINDOW), small(), FRAME);
    expect(far.view.x - 5_000).toBeCloseTo((STAGE.width / 2 - LEASH_MARGIN_PX) / zoom, 6);
    expect(far.view.y - 5_000).toBeCloseTo((STAGE.height / 2 - LEASH_MARGIN_PX) / zoom, 6);
  });

  it("follows you at the map's corner, not centring the world (#721)", () => {
    const { view } = run(createCameraRig(), small({ self: { x: 10, y: 10 } }), 1);
    expect(view).toMatchObject({ x: 10, y: 10 });
  });
});

describe("snapView (#2393)", () => {
  const views = [
    { x: 1234.567, y: 890.123, zoom: 0.65, targetZoom: 0.65 },
    { x: 17.3, y: 4021.77, zoom: 1.37, targetZoom: 1.37 },
    { x: 500.5, y: 500.5, zoom: 1, targetZoom: 1 },
  ];
  const canvases = [
    { width: 1280, height: 720 },
    { width: 1279, height: 721 },
  ];

  it("keeps the zoom", () => {
    for (const view of views) {
      for (const canvas of canvases) {
        expect(snapView(view, canvas).zoom).toBe(view.zoom);
      }
    }
  });

  it("lands the world on whole CSS px, on even and odd canvases", () => {
    for (const view of views) {
      for (const canvas of canvases) {
        const snapped = snapView(view, canvas);
        const left = snapped.x * view.zoom - canvas.width / 2;
        const top = snapped.y * view.zoom - canvas.height / 2;
        expect(Math.abs(left - Math.round(left))).toBeLessThan(1e-6);
        expect(Math.abs(top - Math.round(top))).toBeLessThan(1e-6);
      }
    }
  });

  it("moves the view by half a CSS px at most", () => {
    for (const view of views) {
      for (const canvas of canvases) {
        const snapped = snapView(view, canvas);
        expect(Math.abs(snapped.x - view.x)).toBeLessThanOrEqual(0.5 / view.zoom + 1e-9);
        expect(Math.abs(snapped.y - view.y)).toBeLessThanOrEqual(0.5 / view.zoom + 1e-9);
      }
    }
  });
});

describe("pacedTime (#6133)", () => {
  it("is the frames' own time at 1x, still at 0, and never jumps as the pace changes", () => {
    let pace = 1;
    const time = pacedTime(() => pace);
    expect([1000, 1016, 1100].map(time)).toEqual([1000, 1016, 1100]);
    pace = 0;
    expect([1200, 9000].map(time)).toEqual([1100, 1100]);
    pace = 4;
    expect([9010, 9020].map(time)).toEqual([1140, 1180]);
  });
});

describe("frameClock", () => {
  it("measures a frame in wall time, however slow: 0, then the seconds between timestamps", () => {
    const seconds = frameClock();
    expect(seconds(1000)).toBe(0);
    expect(seconds(1016)).toBeCloseTo(0.016);
    // A 6 fps software renderer: Phaser's own delta says 1/60 s here.
    expect(seconds(1350)).toBeCloseTo(0.334);
    expect(seconds(1350)).toBe(0);
    // A tab back from the background: one frame's worth, not the minutes it was away.
    expect(seconds(91_350)).toBe(FRAME_GAP_MAX);
  });
});
