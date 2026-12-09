import { describe, expect, it } from "vitest";

import { CAPE_STATES, STACK_BAKED_HEADINGS, STACK_HEADINGS } from "../sprite-stack.js";
import { assemble } from "./assemble.js";
import { bakeCharacterCape, characterLayers, characterLyingFrame, characterView } from "./atlas.js";
import { DERVISH_POC, POC_VIEWS } from "./poc-dervish.js";
import { Recorder } from "./recorder.test-support.js";

const TONES = { ...DERVISH_POC.palette, team: "#59c2ff" };
/** The stacker's bake: 21 px a body radius. */
const PX = 21;

describe("characterView", () => {
  it("shows the front towards the camera, the rear away, the side east, mirrored west", () => {
    // The world's y runs down the screen: a quarter turn faces the camera.
    expect(characterView(DERVISH_POC, 4)).toEqual({ direction: "h000", mirrored: false });
    expect(characterView(DERVISH_POC, 12)).toEqual({ direction: "h180", mirrored: false });
    expect(characterView(DERVISH_POC, 0)).toEqual({ direction: "h090", mirrored: false });
    expect(characterView(DERVISH_POC, 8)).toEqual({ direction: "h090", mirrored: true });
    expect(characterView(DERVISH_POC, 2)).toEqual({ direction: "h045", mirrored: false });
    expect(characterView(DERVISH_POC, 6)).toEqual({ direction: "h045", mirrored: true });
    expect(characterView(DERVISH_POC, 10)).toEqual({ direction: "h135", mirrored: true });
  });

  it("maps the 16 buckets onto the 9 directions, b and 8 - b the same one mirrored", () => {
    const ids = new Set<string>();
    for (let b = 0; b < STACK_HEADINGS; b++) {
      const one = characterView(DERVISH_POC, b);
      const other = characterView(DERVISH_POC, (8 - b + STACK_HEADINGS) % STACK_HEADINGS);
      ids.add(one.direction);
      expect(other.direction).toBe(one.direction);
      if (b !== 4 && b !== 12) expect(other.mirrored).toBe(!one.mirrored);
    }
    expect([...ids].sort()).toEqual([...POC_VIEWS].sort());
  });
});

describe("characterLayers", () => {
  it.each(STACK_BAKED_HEADINGS.flatMap((b) => CAPE_STATES.map((s) => [b, s] as const)))(
    "bucket %i, %s: the figure and its cape are the whole assembly, nothing twice",
    (bucket, state) => {
      const { body, cape, over } = characterLayers(DERVISH_POC, bucket, "stand", state);
      const whole = assemble(
        DERVISH_POC,
        characterView(DERVISH_POC, bucket).direction,
        "stand",
        state,
      );
      expect(cape.map((g) => g.id)).toEqual(["cape"]);
      expect([...body, ...cape].map((g) => g.id).sort()).toEqual(whole.map((g) => g.id).sort());
      // What draws over the cape is what the assembly draws after it.
      const after = whole.slice(whole.findIndex((g) => g.id === "cape") + 1).map((g) => g.id);
      expect(over.map((g) => g.id)).toEqual(after);
    },
  );

  it("leaves the hood and its tail over the cape facing away (#5010)", () => {
    const { over } = characterLayers(DERVISH_POC, 12, "stand", "hang");
    expect(over.map((g) => g.id)).toEqual(expect.arrayContaining(["hood", "hood-tail"]));
  });
});

describe("bakeCharacterCape", () => {
  it("draws the cape, then cuts out what lies over it, inside one frame", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, PX, DERVISH_POC, 12, "hang", TONES);
    const fills = recorder.calls.filter((call) => call.startsWith("fill"));
    const drawn = fills.findLastIndex((call) => !call.endsWith("erase"));
    // Cuts after the last drawn fill: the hole goes through the whole cape.
    expect(drawn).toBeLessThan(fills.length - 1);
    expect(fills.slice(drawn + 1).every((call) => call.endsWith("erase"))).toBe(true);
    // And the canvas is back to drawing over what it holds.
    expect(recorder.globalCompositeOperation).toBe("source-over");
  });

  it("cuts nothing out of a cape the scene lays under the figure", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, PX, DERVISH_POC, 4, "hang", TONES);
    expect(recorder.calls.some((call) => call.endsWith("erase"))).toBe(false);
  });

  it("mirrors a bucket facing left of the screen about the feet", () => {
    const recorder = new Recorder();
    bakeCharacterCape(recorder, 100, 100, PX, DERVISH_POC, 8, "hang", TONES);
    expect(recorder.calls.slice(0, 4)).toEqual([
      "save",
      "translate 100 0",
      "scale -1 1",
      "translate -100 0",
    ]);
  });
});

describe("characterLyingFrame", () => {
  it("holds the figure lying at every baked heading, its middle at the frame's centre", () => {
    const frame = characterLyingFrame(DERVISH_POC, STACK_BAKED_HEADINGS, "average", PX);
    expect(frame.width).toBe(2 * frame.feetX);
    expect(frame.height).toBe(2 * frame.feetY);
    // Lying across the screen: wider than tall, and as long as it stands
    // high (its standing frame is as wide as a swing reaches, #4920).
    expect(frame.width).toBeGreaterThan(frame.height);
    expect(frame.width).toBeGreaterThan(DERVISH_POC.bounds.feetY);
  });
});
