import { describe, expect, it } from "vitest";

import { OnBodyEnds, type WornLook } from "./on-body-ends.js";
import { none } from "./signature-kit.js";
import type { OnBodyArt, OnBodyFrame } from "./skill-signatures.js";

const box = { left: 0, top: 0, right: 0, bottom: 0 };
const plain: OnBodyArt = { paintUnder: none, paintOver: none, bounds: () => box };
const ending: OnBodyArt = { ...plain, end: { seconds: 0.5, paint: none } };

const frame: OnBodyFrame = {
  statusId: "test",
  at: { x: 0, y: 0 },
  tall: 14,
  radius: 14,
  moving: undefined,
  facing: { x: 1, y: 0 },
  clock: 3,
  startedAt: 1,
  endsAt: 7,
  reducedMotion: false,
  guardBeat: undefined,
  turnBeat: undefined,
  worn: [],
  wornStartedAt: new Map(),
  castProgress: null,
  castType: null,
  castSkillId: null,
  backfiredAt: null,
  firedAt: null,
  renewedAt: null,
  spentBy: null,
  endedBySwing: false,
  health: 1,
  releasedBy: null,
  stoppedKnockdown: false,
  hexed: false,
  minion: undefined,
  bound: 0,
  tip: undefined,
  seed: 0,
};

function look(statusId: string, art: OnBodyArt = ending): WornLook {
  return { statusId, art, frame };
}

describe("OnBodyEnds (#5313)", () => {
  it("starts exactly one end beat when a status drops out", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil"), look("aura")], 1);
    ends.wear("a", [look("aura")], 1.1);
    ends.wear("a", [look("aura")], 1.2);
    expect(ends.playing("a", 1.2).map((end) => end.statusId)).toEqual(["veil"]);
    expect(ends.playing("a", 1.2)[0]?.t).toBeCloseTo(0.2);
  });

  it("drops it once its seconds have passed", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil")], 1);
    ends.wear("a", [], 2);
    expect(ends.playing("a", 2.4)).toHaveLength(1);
    expect(ends.playing("a", 2.5)).toEqual([]);
    expect(ends.holds("a")).toBe(false);
  });

  it("cancels it when the status comes back", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil")], 1);
    ends.wear("a", [], 2);
    ends.wear("a", [look("veil")], 2.1);
    expect(ends.playing("a", 2.1)).toEqual([]);
  });

  it("plays none on a body that died", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil")], 1);
    ends.wear("a", [], 2);
    ends.forget("a");
    expect(ends.playing("a", 2.1)).toEqual([]);
    expect(ends.holds("a")).toBe(false);
  });

  it("plays none for a look without an end beat", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("chill", plain)], 1);
    ends.wear("a", [], 2);
    expect(ends.playing("a", 2.1)).toEqual([]);
    expect(ends.holds("a")).toBe(false);
  });

  it("forgets a body that left, and keeps the rest", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil")], 1);
    ends.wear("b", [look("veil")], 1);
    ends.wear("b", [], 2);
    ends.keep(new Set(["b"]));
    expect(ends.holds("a")).toBe(false);
    expect(ends.playing("b", 2.1)).toHaveLength(1);
  });

  it("starts it on the first frame past its end, from the last frame that held", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil")], 1);
    ends.wear("a", [{ statusId: "veil", art: ending, frame: { ...frame, clock: 7.02 } }], 1.1);
    expect(ends.playing("a", 1.1)).toHaveLength(1);
    ends.wear("a", [], 1.15);
    const playing = ends.playing("a", 1.2);
    expect(playing.map((end) => end.statusId)).toEqual(["veil"]);
    expect(playing[0]?.t).toBeCloseTo(0.2);
    expect(playing[0]?.frame.clock).toBe(3);
  });

  it("is empty only while no body has anything", () => {
    const ends = new OnBodyEnds();
    expect(ends.empty).toBe(true);
    ends.wear("a", [look("veil")], 1);
    expect(ends.empty).toBe(false);
    ends.forget("a");
    expect(ends.empty).toBe(true);
  });

  it("plays each of several ending at once on its own", () => {
    const ends = new OnBodyEnds();
    ends.wear("a", [look("veil"), look("aura"), look("mist")], 1);
    ends.wear("a", [], 2);
    expect(ends.playing("a", 2.1).map((end) => end.statusId)).toEqual(["veil", "aura", "mist"]);
  });
});
