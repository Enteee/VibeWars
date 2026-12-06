import { describe, expect, it } from "vitest";

import {
  captureMatchTick,
  captureStart,
  createCaptureClock,
  publishMatchTick,
  settle,
  steppedCapture,
} from "./capture-clock.js";

const noWait = { settle: () => Promise.resolve(), presented: () => Promise.resolve() };

describe("steppedCapture", () => {
  it("is only ?capture=step", () => {
    expect(steppedCapture("?capture=step")).toBe(true);
    expect(steppedCapture("?capture")).toBe(false);
    expect(steppedCapture("")).toBe(false);
  });
});

describe("createCaptureClock", () => {
  it("reads the real clock unless stepping", () => {
    let real = 100;
    const clock = createCaptureClock("?capture", () => real, noWait);
    real = 250;
    expect(clock.now()).toBe(250);
  });

  it("moves now() by exactly frames x 1000/20 and ignores the real clock", async () => {
    const clock = createCaptureClock("?capture=step", () => 1000, noWait);
    await clock.step(3);
    expect(clock.now()).toBeCloseTo(1150, 9);
  });

  it("starts the virtual time at ?capture-at, whatever the real clock reads (#4664)", async () => {
    const clock = createCaptureClock("?capture=step&capture-at=0", () => 1000, noWait);
    expect(clock.now()).toBe(0);
    await clock.step(2);
    expect(clock.now()).toBeCloseTo(100, 9);
  });

  it("ignores a ?capture-at that is not a number", () => {
    expect(captureStart("?capture-at=soon")).toBeUndefined();
    expect(captureStart("?capture-at=")).toBeUndefined();
  });

  it("ticks the host 1/20 s per frame, then draws the frame", async () => {
    const clock = createCaptureClock("?capture=step", () => 0, noWait);
    const seen: string[] = [];
    clock.onHostTick((seconds) => seen.push(`tick ${seconds.toFixed(5)}`));
    clock.onFrame((time, delta) => seen.push(`frame ${time.toFixed(2)} ${delta.toFixed(2)}`));
    await clock.step(2);
    expect(seen).toEqual([
      "tick 0.05000",
      "frame 50.00 50.00",
      "tick 0.05000",
      "frame 100.00 50.00",
    ]);
  });

  it("stops what was stopped", async () => {
    const clock = createCaptureClock("?capture=step", () => 0, noWait);
    let ticks = 0;
    const stop = clock.onHostTick(() => (ticks += 1));
    await clock.step(1);
    stop();
    await clock.step(1);
    expect(ticks).toBe(1);
  });
});

describe("a step's settle (#4866)", () => {
  it("runs what the host queued on a microtask before it resolves", async () => {
    let delivered = false;
    queueMicrotask(() => {
      queueMicrotask(() => {
        delivered = true;
      });
    });
    await settle();
    expect(delivered).toBe(true);
  });
});

describe("captureMatchTick (#4866)", () => {
  it("is null while no match is hosted, then the tick the host last published", () => {
    expect(captureMatchTick()).toBeNull();
    publishMatchTick({ tick: 42, phase: "countdown" });
    expect(captureMatchTick()).toEqual({ tick: 42, phase: "countdown" });
    publishMatchTick(null);
    expect(captureMatchTick()).toBeNull();
  });
});
