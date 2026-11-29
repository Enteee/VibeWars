/**
 * Input scripts for the trailer's action shots (#3982). Each helper drives
 * the page through the keyboard and steps the frame clock, so the video is
 * smooth. They read the page only through `?capture`: its `__capture` combat
 * events (each marked `own` when the local player caused it) and `__captureState`
 * (the player's spot, the gates). A scene's script is a loop of these until its
 * event shows.
 */

/** @typedef {{ steps(count: number): Promise<void>, seconds(): number }} Steps */
/** @typedef {{ t: number, kind: string, skillId: string, own: boolean }} Seen */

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
 * Take yourself (F, Classic keys) and press every skill slot once, left to
 * right: a heal lands on the player, who the fight has hurt, where Tab would
 * hand it a foe. Offensive slots find a friendly target and do nothing.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 */
export async function healSelf(page, stepper) {
  await page.keyboard.press("KeyF");
  for (let slot = 1; slot <= 8; slot += 1) {
    await page.keyboard.press(`Digit${String(slot)}`);
    await stepper.steps(frames(250));
  }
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
 * @returns {Promise<{ position: { x: number, y: number } | null, gatesOpen: boolean[] }>}
 */
export async function captureState(page) {
  return page.evaluate(() => {
    const read = /** @type {unknown} */ (Reflect.get(globalThis, "__captureState"));
    const none = { position: null, gatesOpen: /** @type {boolean[]} */ ([]) };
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
