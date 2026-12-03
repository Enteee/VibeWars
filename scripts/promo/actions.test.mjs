import { describe, expect, it } from "vitest";

import { getSkill } from "../../packages/game-core/src/index.ts";
import { healHurt, healTarget, scrollSteps, waitEvent, walkTo } from "./actions.mjs";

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

describe("healHurt (#4373)", () => {
  /**
   * A fake page whose HUD shows `slots` and `members`; it records the
   * party rows clicked and the keys pressed.
   *
   * @param {string[]} slots
   * @param {{ id: string, self: boolean, health: number }[]} members
   */
  function hud(slots, members) {
    /** @type {string[]} */
    const done = [];
    const page = {
      /** @param {string} selector */
      locator: (selector) => ({
        // Every slot button, empty ones too, so a slot's index is its key.
        evaluateAll: () =>
          Promise.resolve(
            selector === ".hud-skills .hud-skill"
              ? slots
              : selector.startsWith(".party-row")
                ? members
                : [],
          ),
        dispatchEvent: () => Promise.resolve(void done.push(`click ${selector}`)),
      }),
      keyboard: {
        /** @param {string} key */
        press: (key) => Promise.resolve(void done.push(key)),
      },
    };
    const stepper = { seconds: () => 0, steps: () => Promise.resolve() };
    return { page: /** @type {never} */ (page), stepper, done };
  }
  /** @type {Record<string, string>} */
  const rules = { heal: "single-ally", other: "single-other-ally", mend: "self" };
  /** @param {string} id */
  const healRule = (id) => rules[id];

  it("aims at the most hurt ally by their party row, never Tab", async () => {
    const { page, stepper, done } = hud(
      ["bolt", "heal", "other", "mend"],
      [
        { id: "me", self: true, health: 100 },
        { id: "a", self: false, health: 80 },
        { id: "b", self: false, health: 40 },
      ],
    );
    expect(await healHurt(page, stepper, healRule)).toBe("healed an ally");
    expect(done).toEqual(['click .party-row[data-member="b"]', "Digit2", "Digit3"]);
  });

  it("presses a heal by its slot when an empty slot comes before it", async () => {
    const { page, stepper, done } = hud(
      ["bolt", "", "heal"],
      [
        { id: "me", self: true, health: 100 },
        { id: "a", self: false, health: 50 },
      ],
    );
    expect(await healHurt(page, stepper, healRule)).toBe("healed an ally");
    expect(done).toEqual(['click .party-row[data-member="a"]', "Digit3"]);
  });

  it("heals self with the heals that may target self", async () => {
    const { page, stepper, done } = hud(
      ["heal", "other", "mend"],
      [
        { id: "me", self: true, health: 60 },
        { id: "a", self: false, health: 100 },
      ],
    );
    expect(await healHurt(page, stepper, healRule)).toBe("healed self");
    expect(done).toEqual(['click .party-row[data-member="me"]', "Digit1", "Digit3"]);
  });

  it("presses nothing when nobody is hurt or the bar has no heal", async () => {
    const full = hud(["heal"], [{ id: "me", self: true, health: 100 }]);
    expect(await healHurt(full.page, full.stepper, healRule)).toBe("nobody hurt");
    const none = hud(["bolt"], [{ id: "me", self: true, health: 10 }]);
    expect(await healHurt(none.page, none.stepper, healRule)).toBe("no heal on the bar");
    expect([...full.done, ...none.done]).toEqual([]);
  });
});

describe("healTarget", () => {
  /** @param {string} id */
  const rule = (id) => healTarget(getSkill(id));

  it("counts a heal that lands on its target on every use", () => {
    expect(rule("monk.orison-of-healing")).toBe("single-ally");
    expect(rule("monk.heal-other")).toBe("single-other-ally");
  });

  it("does not count a heal per condition removed: without one it heals nobody", () => {
    expect(rule("monk.restore-condition")).toBeUndefined();
  });

  it("does not count a skill that heals nobody", () => {
    expect(rule("monk.smite")).toBeUndefined();
    expect(healTarget(undefined)).toBeUndefined();
  });
});

describe("scrollSteps (#4627)", () => {
  it("covers the distance in one step a tick, for the whole time", () => {
    const steps = scrollSteps(1020, 6000, 50);
    expect(steps).toHaveLength(120);
    expect(steps.reduce((sum, step) => sum + step, 0)).toBe(1020);
  });

  it("is steady: no step differs from another by more than a pixel", () => {
    const steps = scrollSteps(1000, 6000, 50);
    expect(Math.max(...steps) - Math.min(...steps)).toBeLessThanOrEqual(1);
  });
});
