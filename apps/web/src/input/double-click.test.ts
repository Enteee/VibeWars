import { describe, expect, it } from "vitest";

import { createDoubleClick } from "./double-click.js";

describe("createDoubleClick", () => {
  it("fires on a second press on the same body within 350 ms, not after", () => {
    const inTime = createDoubleClick();
    expect(inTime.press("dummy", 0)).toBeUndefined();
    expect(inTime.press("dummy", 349)).toBe("dummy");

    const late = createDoubleClick();
    expect(late.press("dummy", 0)).toBeUndefined();
    expect(late.press("dummy", 351)).toBeUndefined();
  });

  it("does not fire for two different bodies", () => {
    const clicks = createDoubleClick();
    expect(clicks.press("a", 0)).toBeUndefined();
    expect(clicks.press("b", 100)).toBeUndefined();
  });

  it("does not fire for empty ground twice", () => {
    const clicks = createDoubleClick();
    expect(clicks.press(undefined, 0)).toBeUndefined();
    expect(clicks.press(undefined, 100)).toBeUndefined();
  });

  it("fires once for a triple-click, on the second press", () => {
    const clicks = createDoubleClick();
    expect([0, 100, 200].map((at) => clicks.press("dummy", at))).toEqual([
      undefined,
      "dummy",
      undefined,
    ]);
  });

  it("starts over after firing", () => {
    const clicks = createDoubleClick();
    clicks.press("dummy", 0);
    expect(clicks.press("dummy", 100)).toBe("dummy");
    expect(clicks.press("dummy", 200)).toBeUndefined();
    expect(clicks.press("dummy", 300)).toBe("dummy");
  });

  it("fires on the first press's body for a second press on the same screen spot (#4745)", () => {
    // The first click walked, the camera followed, and the foe slid out
    // from under the cursor: the second press hits the ground.
    const clicks = createDoubleClick();
    expect(clicks.press("foe", 0, { x: 400, y: 300 })).toBeUndefined();
    expect(clicks.press(undefined, 200, { x: 403, y: 304 })).toBe("foe");
  });

  it("does not pair presses more than 6 px apart on screen unless on the same body", () => {
    const far = createDoubleClick();
    far.press("foe", 0, { x: 400, y: 300 });
    expect(far.press(undefined, 200, { x: 407, y: 300 })).toBeUndefined();

    const moved = createDoubleClick();
    moved.press("foe", 0, { x: 400, y: 300 });
    expect(moved.press("foe", 200, { x: 440, y: 300 })).toBe("foe");
  });

  it("does not pair on the same spot after the window", () => {
    const clicks = createDoubleClick();
    clicks.press("foe", 0, { x: 400, y: 300 });
    expect(clicks.press(undefined, 351, { x: 400, y: 300 })).toBeUndefined();
  });

  it("does not pair a press on the ground with one after it on the same spot", () => {
    const clicks = createDoubleClick();
    clicks.press(undefined, 0, { x: 400, y: 300 });
    expect(clicks.press("foe", 100, { x: 400, y: 300 })).toBeUndefined();
  });
});
