/**
 * Input scripts for the trailer's action shots (#3982). Each helper drives
 * the page through the keyboard and steps the frame clock, so the video is
 * smooth. They read the page only through `?capture`: its `__capture` combat
 * events (each marked `own` when the local player caused it) and `__captureState`
 * (the player's spot, the gates). A scene's script is a loop of these until its
 * event shows.
 */

/** @typedef {{ steps(count: number): Promise<void>, seconds(): number }} Steps */
/** @typedef {{ t: number, kind: string, skillId: string, own: boolean, layer: number | null }} Seen */

const FPS = 20;
const frames = (/** @type {number} */ ms) => Math.round((ms * FPS) / 1000);
/** < GATE_PLATE_REACH_UNITS 30 in game-core gates.ts: a plate opens within that, so stop well inside it. */
const PLATE_STOP_UNITS = 12;
/** Within this of the target `walkTo` steps one frame at a time, so it cannot jump a 30 u disc. */
const FINE_UNITS = 120;

/** @param {number | undefined} deadline */
const passed = (deadline) => deadline !== undefined && Date.now() >= deadline;

/** @param {import("@playwright/test").Page} page */
export async function seenEvents(page) {
  return page.evaluate(
    () =>
      /** @type {Seen[]} */ (/** @type {unknown} */ (Reflect.get(globalThis, "__capture")) ?? []),
  );
}

/**
 * Step the clock, `ms` at a time, until an event matches `predicate`,
 * `limitMs` of stepped time has passed (the time `between` steps counts
 * too), or the wall clock reaches `deadline`.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(event: Seen) => boolean} predicate
 * @param {number} limitMs
 * @param {() => Promise<void>} [between]  run before each wait: the scene's input
 * @param {number} [deadline]  `Date.now()` value after which the wait gives up
 * @returns {Promise<Seen | undefined>}
 */
export async function waitEvent(page, stepper, predicate, limitMs, between, deadline) {
  const from = stepper.seconds();
  while ((stepper.seconds() - from) * 1000 < limitMs && !passed(deadline)) {
    await between?.();
    await stepper.steps(frames(500));
    const hit = (await seenEvents(page)).find(predicate);
    if (hit !== undefined) {
      return hit;
    }
  }
  return undefined;
}

/**
 * One line on how a try stood when it gave up: where the player is and
 * the counts of its own events by kind.
 *
 * @param {import("@playwright/test").Page} page
 */
export async function describeTry(page) {
  const state = await captureState(page);
  /** @type {Record<string, number>} */
  const own = {};
  for (const event of await seenEvents(page)) {
    if (event.own) {
      own[event.kind] = (own[event.kind] ?? 0) + 1;
    }
  }
  return `position ${JSON.stringify(state.position)}, own events ${JSON.stringify(own)}`;
}

/**
 * Take the nearest foe (Tab) and press skill `slot` (1 to 8).
 *
 * @param {import("@playwright/test").Page} page
 * @param {number} slot
 */
export async function castAt(page, slot) {
  await page.keyboard.press("Tab");
  await page.keyboard.press(`Digit${String(slot)}`);
}

/**
 * Press every skill slot once, left to right, then attack: the build's
 * own mix goes off, and whichever slot is the AoE or the heal is among them.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 */
export async function cycleSkills(page, stepper) {
  await page.keyboard.press("Tab");
  for (let slot = 1; slot <= 8; slot += 1) {
    await page.keyboard.press(`Digit${String(slot)}`);
    await stepper.steps(frames(250));
  }
  await page.keyboard.press("Space");
}

/** The target rules a heal may be cast with on yourself, and on another ally. */
const ON_SELF = new Set(["self", "single-ally", "single-any", "single-ally-not-spirit"]);
const ON_OTHER = new Set([
  "single-ally",
  "single-other-ally",
  "single-any",
  "single-ally-not-spirit",
]);

/**
 * What the HUD shows a player: the skill bar's skill ids by slot, slot 1
 * first and "" for an empty slot, and the party window's living members
 * with their health in percent.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<{ slots: string[], members: { id: string, self: boolean, health: number }[] }>}
 */
export async function readHud(page) {
  const slots = await page
    .locator(".hud-skills .hud-skill")
    .evaluateAll((all) => all.map((slot) => slot.getAttribute("data-skill-id") ?? ""));
  const members = await page.locator(".party-row:not(.is-dead)").evaluateAll((all) =>
    all.map((row) => ({
      id: row.getAttribute("data-member") ?? "",
      self: row.classList.contains("is-self"),
      // The bar's fill (#4629): the row shows no number.
      health: Number.parseFloat(
        row.querySelector(".party-health .hud-bar-fill")?.getAttribute("style")?.split(":")[1] ??
          "",
      ),
    })),
  );
  return { slots, members };
}

/**
 * What a heal effect may say and still land on any hurt target: its
 * amount and how that is scaled. Any other field is a precondition, as
 * Restore Condition's `perRemoved` (no condition removed: no heal), or is
 * one this list has not met yet, so the heal does not count.
 */
const PLAIN_HEAL = new Set([
  "kind",
  "amount",
  "received",
  "recipient",
  "per",
  "divineFavorBonus",
  "perAlly",
  "ofCasterHealth",
]);

/**
 * A skill's target rule when it heals whoever it targets on every use
 * (#4373), undefined otherwise: the heal is one of its own effects, not
 * under an `if` or a trigger, goes to the target (or to the caster, for a
 * skill on self), and asks nothing of the target, the caster or a corpse.
 *
 * @param {{ target: string, corpse: unknown, activationWhile?: unknown, effects: readonly object[] } | undefined} skill
 */
export function healTarget(skill) {
  if (skill === undefined || skill.corpse !== undefined || skill.activationWhile !== undefined) {
    return undefined;
  }
  const lands = skill.effects.some((effect) => {
    const fields = /** @type {Record<string, unknown>} */ (effect);
    return (
      fields.kind === "heal" &&
      (fields.recipient === undefined ||
        (fields.recipient === "caster" && skill.target === "self")) &&
      Object.keys(fields).every((key) => PLAIN_HEAL.has(key))
    );
  });
  return lands ? skill.target : undefined;
}

/**
 * Heal whoever in the party is hurt (#4373): the member with the least
 * health is targeted by a click on their party row, as a player would,
 * and every heal on the bar that can land on them goes off. Never Tab,
 * which takes a foe.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(skillId: string) => string | undefined} healRule  a heal's target rule; undefined for any other skill
 * @returns {Promise<string>}  what it did, for the try's log
 */
export async function healHurt(page, stepper, healRule) {
  const hud = await readHud(page);
  const heals = hud.slots.flatMap((id, i) => {
    const rule = healRule(id);
    return rule === undefined ? [] : [{ slot: i + 1, rule }];
  });
  if (heals.length === 0) {
    return "no heal on the bar";
  }
  const hurt = hud.members
    .filter((member) => member.health < 100)
    .sort((a, b) => a.health - b.health)[0];
  if (hurt === undefined) {
    return "nobody hurt";
  }
  // Dispatched: the stepped clock holds the frames Playwright's actionability check waits for.
  await page.locator(`.party-row[data-member="${hurt.id}"]`).dispatchEvent("click");
  const fits = hurt.self ? ON_SELF : ON_OTHER;
  for (const heal of heals.filter((h) => fits.has(h.rule))) {
    await page.keyboard.press(`Digit${String(heal.slot)}`);
    await stepper.steps(frames(250));
  }
  return hurt.self ? "healed self" : "healed an ally";
}

/**
 * Walk forward for `ms` (W is toward the cursor, held at the centre).
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {number} ms
 */
export async function advance(page, stepper, ms) {
  await page.keyboard.down("KeyW");
  await stepper.steps(frames(ms));
  await page.keyboard.up("KeyW");
}

/**
 * The page's `__captureState` (`?capture` only): the local player's spot
 * and which gates are open.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<{ position: { x: number, y: number } | null, layer: number | null, gatesOpen: boolean[] }>}
 */
export async function captureState(page) {
  return page.evaluate(() => {
    const read = /** @type {unknown} */ (Reflect.get(globalThis, "__captureState"));
    const none = { position: null, layer: null, gatesOpen: /** @type {boolean[]} */ ([]) };
    return typeof read === "function"
      ? /** @type {typeof none} */ (Reflect.apply(read, globalThis, []))
      : none;
  });
}

/**
 * Walk onto `target` (world units) with the move keys: W is north (y
 * down the map), D east. Each key is held while the target lies that
 * way by more than a stride, and the position read back closes the
 * loop. Returns once `done` says so, `limitMs` of stepped time has
 * passed, or the wall clock reaches `deadline`. Near the target it steps
 * a frame at a time.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {{ x: number, y: number }} target
 * @param {(state: Awaited<ReturnType<typeof captureState>>) => boolean} done
 * @param {number} limitMs
 * @param {number} [deadline]  `Date.now()` value after which the walk gives up
 */
export async function walkTo(page, stepper, target, done, limitMs, deadline) {
  const held = /** @type {Set<string>} */ (new Set());
  /** @param {string} key @param {boolean} on */
  const hold = async (key, on) => {
    if (on && !held.has(key)) {
      held.add(key);
      await page.keyboard.down(key);
    } else if (!on && held.has(key)) {
      held.delete(key);
      await page.keyboard.up(key);
    }
  };
  try {
    const from = stepper.seconds();
    let logged = -1;
    while ((stepper.seconds() - from) * 1000 < limitMs && !passed(deadline)) {
      const waited = Math.round((stepper.seconds() - from) * 1000);
      const state = await captureState(page);
      if (Math.floor(waited / 2000) > logged) {
        logged = Math.floor(waited / 2000);
        console.log(
          `walkTo ${String(waited)} ms: ${JSON.stringify(state)} -> ${JSON.stringify(target)}`,
        );
      }
      if (done(state)) {
        return true;
      }
      let near = false;
      if (state.position !== null) {
        const wx = target.x - state.position.x;
        const wy = target.y - state.position.y;
        near = Math.hypot(wx, wy) < FINE_UNITS;
        await hold("KeyD", wx > PLATE_STOP_UNITS);
        await hold("KeyA", wx < -PLATE_STOP_UNITS);
        await hold("KeyS", wy > PLATE_STOP_UNITS);
        await hold("KeyW", wy < -PLATE_STOP_UNITS);
      }
      await stepper.steps(near ? 1 : frames(250));
    }
    return false;
  } finally {
    for (const key of held) {
      await page.keyboard.up(key);
    }
  }
}

/**
 * A steady scroll (#4627): `distance` px over `ms`, one whole-pixel step
 * every `stepMs`, the remainder spread so the steps never differ by more
 * than a pixel and add up to `distance`.
 *
 * @param {number} distance px
 * @param {number} ms
 * @param {number} stepMs
 */
export function scrollSteps(distance, ms, stepMs) {
  const count = Math.max(1, Math.round(ms / stepMs));
  const total = Math.round(distance);
  return Array.from(
    { length: count },
    (_, i) => Math.floor((total * (i + 1)) / count) - Math.floor((total * i) / count),
  );
}
