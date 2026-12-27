import { describe, expect, it } from "vitest";

import { getSkill } from "../../packages/game-core/src/index.ts";
import {
  actInFight,
  castOne,
  damageSkill,
  healHurt,
  healTarget,
  clearWay,
  scrollSteps,
  waitEvent,
  walkTo,
} from "./actions.mjs";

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
});

/**
 * A fake page whose HUD shows `slots` (an id, or "" for an empty slot;
 * `far` lists the ids out of range of the target) and `members`; it
 * records the party rows clicked and the keys pressed. A pressed slot
 * shows casting until the cast is over.
 *
 * @param {string[]} slots
 * @param {{ id: string, self: boolean, health: number }[]} members
 * @param {string[]} [far]
 * @param {(object | null)[]} [targets]  what `__captureState` shows as targeted, read by read; the last stays
 * @param {number} [castFrames]  how long a pressed slot shows casting
 */
function hud(slots, members, far = [], targets = [null], castFrames = 2 * FPS) {
  /** @type {string[]} */
  const done = [];
  let casting = -1;
  let stepped = 0;
  let read = 0;
  let castLeft = 0;
  const page = {
    /** @param {string} selector */
    locator: (selector) => ({
      // Every slot button, empty ones too, so a slot's index is its key.
      evaluateAll: () =>
        Promise.resolve(
          selector === ".hud-skills .hud-skill"
            ? slots.map((id, i) => ({
                id,
                ready: id !== "" && i !== casting,
                far: far.includes(id),
                casting: i === casting,
              }))
            : selector.startsWith(".party-row")
              ? members
              : [],
        ),
      dispatchEvent: () => Promise.resolve(void done.push(`click ${selector}`)),
    }),
    evaluate: () => Promise.resolve({ target: targets[Math.min(read++, targets.length - 1)] }),
    keyboard: {
      /** @param {string} key */
      press: (key) => {
        done.push(key);
        if (key.startsWith("Digit")) {
          casting = Number(key.slice(5)) - 1;
          castLeft = castFrames;
        }
        return Promise.resolve();
      },
    },
  };
  const stepper = {
    seconds: () => 0,
    /** @param {number} count */
    steps: (count) => {
      stepped += count;
      castLeft -= count;
      if (castLeft <= 0) {
        casting = -1;
      }
      return Promise.resolve();
    },
  };
  return { page: /** @type {never} */ (page), stepper, done, stepped: () => stepped };
}
/** Every skill casts in a second. */
const oneSecond = () => 1;

describe("healHurt (#4373)", () => {
  /** @type {Record<string, string>} */
  const rules = { heal: "single-ally", other: "single-other-ally", mend: "self" };
  /** @param {string} id */
  const healRule = (id) => rules[id];
  /** @param {Parameters<typeof hud>} args */
  const heal = (...args) => {
    const fake = hud(...args);
    return { ...fake, did: healHurt(fake.page, fake.stepper, healRule, oneSecond) };
  };

  it("aims at the most hurt ally by their party row, never Tab, and casts one heal", async () => {
    const { did, done } = heal(
      ["bolt", "heal", "other", "mend"],
      [
        { id: "me", self: true, health: 100 },
        { id: "a", self: false, health: 80 },
        { id: "b", self: false, health: 40 },
      ],
    );
    expect(await did).toBe("healed an ally");
    expect(done).toEqual(['click .party-row[data-member="b"]', "Digit2"]);
  });

  it("presses a heal by its slot when an empty slot comes before it", async () => {
    const { did, done } = heal(
      ["bolt", "", "heal"],
      [
        { id: "me", self: true, health: 100 },
        { id: "a", self: false, health: 50 },
      ],
    );
    expect(await did).toBe("healed an ally");
    expect(done).toEqual(['click .party-row[data-member="a"]', "Digit3"]);
  });

  it("heals self first, even with an ally lower, with a heal that may target self (#4646)", async () => {
    const { did, done } = heal(
      ["other", "mend"],
      [
        { id: "me", self: true, health: 80 },
        { id: "a", self: false, health: 30 },
      ],
    );
    expect(await did).toBe("healed self");
    expect(done).toEqual(['click .party-row[data-member="me"]', "Digit2"]);
  });

  it("leaves an ally out of range alone: no key, no walk over (#4646)", async () => {
    const { did, done } = heal(
      ["heal"],
      [
        { id: "me", self: true, health: 100 },
        { id: "a", self: false, health: 40 },
      ],
      ["heal"],
    );
    expect(await did).toBe("hurt ally out of range");
    expect(done).toEqual(['click .party-row[data-member="a"]']);
  });

  it("presses nothing when nobody is hurt or the bar has no heal", async () => {
    const full = heal(["heal"], [{ id: "me", self: true, health: 100 }]);
    expect(await full.did).toBe("nobody hurt");
    const none = heal(["bolt"], [{ id: "me", self: true, health: 10 }]);
    expect(await none.did).toBe("no heal on the bar");
    expect([...full.done, ...none.done]).toEqual([]);
  });
});

describe("castOne (#4646)", () => {
  /** @param {string} id */
  const damages = (id) => id.startsWith("bolt");

  it("presses one ready damage slot a round, and nothing while it casts", async () => {
    const { page, stepper, done } = hud(["ward", "bolt", "bolt-2"], []);
    expect(await castOne(page, stepper, damages, oneSecond, true)).toBe("cast bolt");
    expect(await castOne(page, stepper, damages, oneSecond, true)).toBe("cast bolt");
    expect(done).toEqual(["Tab", "Digit2", "Tab", "Digit2"]);
  });

  it("walks to a far foe only when it may", async () => {
    const stay = hud(["bolt"], [], ["bolt"]);
    expect(await castOne(stay.page, stay.stepper, damages, oneSecond, false)).toBe(
      "foe out of range",
    );
    expect(stay.done).toEqual(["Tab"]);
    const go = hud(["bolt"], [], ["bolt"]);
    expect(await castOne(go.page, go.stepper, damages, oneSecond, true)).toBe("cast bolt");
  });

  it("presses nothing with no damage skill on the bar", async () => {
    const { page, stepper, done } = hud(["ward", ""], []);
    expect(await castOne(page, stepper, damages, oneSecond, true)).toBe("no damage skill ready");
    expect(done).toEqual(["Tab"]);
  });
});

describe("actInFight (#6118)", () => {
  const me = [{ id: "me", self: true, health: 100 }];
  const foe = { alive: true, foe: true, distance: 40 };
  /** @param {(object | null)[]} targets */
  const beat = async (targets, far = /** @type {string[]} */ ([])) => {
    const fake = hud(["bolt"], me, far, targets);
    const did = await actInFight(
      fake.page,
      fake.stepper,
      () => undefined,
      (id) => id === "bolt",
      oneSecond,
    );
    return { did, done: fake.done, stepped: fake.stepped() };
  };

  it("holds a living foe in range: no KeyC", async () => {
    expect((await beat([foe])).done).toEqual(["Digit1"]);
  });

  it.each([
    ["no target", null],
    ["a dead one", { ...foe, alive: false }],
    ["an ally", { ...foe, foe: false }],
    ["one past 420", { ...foe, distance: 421 }],
  ])("takes the closest foe with %s", async (_name, target) => {
    expect((await beat([target, foe])).done).toEqual(["KeyC", "Digit1"]);
  });

  it("presses nothing more with no foe to take", async () => {
    const { did, done } = await beat([null]);
    expect([did, done]).toEqual(["no foe", ["KeyC"]]);
  });

  it("attacks rather than walk to a skill out of range, in 250 ms", async () => {
    const { did, done, stepped } = await beat([foe], ["bolt"]);
    expect([did, done, stepped]).toEqual(["attacked", ["Space"], FPS / 4]);
  });
});

describe("a cast cut off (#6118)", () => {
  it("is not waited out, and gets no aftercast", async () => {
    const fake = hud(["bolt"], [], [], [null], FPS / 2);
    await castOne(
      fake.page,
      fake.stepper,
      () => true,
      () => 3,
      false,
      null,
    );
    expect(fake.stepped()).toBe(FPS / 2);
  });
});

describe("damageSkill (#4646)", () => {
  /** @param {string} id */
  const damage = (id) => damageSkill(getSkill(id));

  it("accepts a plain damage spell", () => {
    expect(damage("elementalist.fireball")).toBe(true);
    expect(damage("elementalist.flare")).toBe(true);
  });

  it("rejects a heal, a stance and an enchantment", () => {
    expect(damage("monk.orison-of-healing")).toBe(false);
    expect(damage("warrior.frenzy")).toBe(false);
    expect(damage("elementalist.aura-of-restoration")).toBe(false);
    expect(damageSkill(undefined)).toBe(false);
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

describe("clearWay (#4646)", () => {
  /** A 100x100 wall at (500, 500). */
  const wall = (/** @type {{ x: number, y: number }} */ p) =>
    p.x >= 500 && p.x <= 600 && p.y >= 500 && p.y <= 600;
  it("is clear when the line misses the wall by more than the body", () => {
    expect(clearWay({ x: 0, y: 400 }, { x: 1000, y: 400 }, wall, 25)).toBe(true);
  });
  it("is blocked when the line crosses the wall", () => {
    expect(clearWay({ x: 0, y: 550 }, { x: 1000, y: 550 }, wall, 25)).toBe(false);
  });
  it("is blocked when only the body's edge grazes the wall", () => {
    expect(clearWay({ x: 0, y: 480 }, { x: 1000, y: 480 }, wall, 25)).toBe(false);
  });
});
