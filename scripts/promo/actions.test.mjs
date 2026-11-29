import { describe, expect, it } from "vitest";

import { healSelf, waitEvent, walkTo } from "./actions.mjs";

const FPS = 20;
/** The player's speed, units per second: about what the game gives a walking character. */
const SPEED = 100;
const PLATE_REACH = 30;

/**
 * A fake page and stepper: a player on a plane, moved by the held keys.
 *
 * @param {{ x: number, y: number }} start
 * @param {{ x: number, y: number }} plate
 */
function world(start, plate) {
  const at = { ...start };
  const held = new Set();
  let frame = 0;
  let nearest = Infinity;
  const page = {
    keyboard: {
      /** @param {string} key */
      down: (key) => Promise.resolve(void held.add(key)),
      /** @param {string} key */
      up: (key) => Promise.resolve(void held.delete(key)),
    },
    evaluate: () => Promise.resolve({ position: { ...at }, gatesOpen: [] }),
  };
  const stepper = {
    seconds: () => frame / FPS,
    /** @param {number} count */
    steps(count) {
      for (let i = 0; i < count; i += 1) {
        frame += 1;
        at.x += ((held.has("KeyD") ? 1 : 0) - (held.has("KeyA") ? 1 : 0)) * (SPEED / FPS);
        at.y += ((held.has("KeyS") ? 1 : 0) - (held.has("KeyW") ? 1 : 0)) * (SPEED / FPS);
        nearest = Math.min(nearest, Math.hypot(plate.x - at.x, plate.y - at.y));
      }
      return Promise.resolve();
    },
  };
  return { page, stepper, nearest: () => nearest };
}

describe("walkTo (#4365)", () => {
  it.each([
    ["40 u off on one axis", { x: 1810, y: 500 }],
    ["200 u off diagonally", { x: 1690, y: 360 }],
  ])("ends on the plate disc from %s", async (_name, start) => {
    const plate = { x: 1850, y: 500 };
    const w = world(start, plate);
    const done = () => w.nearest() < PLATE_REACH;
    const reached = await walkTo(/** @type {never} */ (w.page), w.stepper, plate, done, 20_000);
    expect(reached).toBe(true);
  });
});

describe("waitEvent (#4365)", () => {
  it("counts the time the between steps take", async () => {
    const w = world({ x: 0, y: 0 }, { x: 0, y: 0 });
    const page = /** @type {never} */ ({ evaluate: () => Promise.resolve([]) });
    const hit = await waitEvent(
      page,
      w.stepper,
      () => true,
      10_000,
      () => w.stepper.steps(FPS * 3),
    );
    expect(hit).toBeUndefined();
    // 3 s between + 0.5 s wait per loop: stops in the loop that passes 10 s
    expect(w.stepper.seconds()).toBeLessThan(14);
    expect(w.stepper.seconds()).toBeGreaterThanOrEqual(10);
  });

  it("gives up at the wall deadline", async () => {
    const w = world({ x: 0, y: 0 }, { x: 0, y: 0 });
    const page = /** @type {never} */ ({ evaluate: () => Promise.resolve([]) });
    const hit = await waitEvent(page, w.stepper, () => true, 10_000, undefined, Date.now() - 1);
    expect(hit).toBeUndefined();
    expect(w.stepper.seconds()).toBe(0);
  });
});

describe("healSelf (#4373)", () => {
  it("takes yourself, never a foe, then presses the eight slots", async () => {
    const w = world({ x: 0, y: 0 }, { x: 0, y: 0 });
    /** @type {string[]} */
    const pressed = [];
    const page = /** @type {never} */ ({
      keyboard: { press: (/** @type {string} */ key) => Promise.resolve(void pressed.push(key)) },
    });
    await healSelf(page, w.stepper);
    expect(pressed[0]).toBe("KeyF");
    expect(pressed).not.toContain("Tab");
    expect(pressed.slice(1)).toEqual(Array.from({ length: 8 }, (_, i) => `Digit${String(i + 1)}`));
  });
});
