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
/** @typedef {{ id: string, ready: boolean, far: boolean, casting: boolean }} SlotState */

const FPS = 20;
const frames = (/** @type {number} */ ms) => Math.round((ms * FPS) / 1000);
/** < GATE_PLATE_REACH_UNITS 30 in game-core gates.ts: a plate opens within that, so stop well inside it. */
const PLATE_STOP_UNITS = 12;
/** Within this of the target `walkTo` steps one frame at a time, so it cannot jump a 30 u disc. */
const FINE_UNITS = 120;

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
 * too).
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(event: Seen) => boolean} predicate
 * @param {number} limitMs
 * @param {() => Promise<void>} [between]  run before each wait: the scene's input
 * @returns {Promise<Seen | undefined>}
 */
export async function waitEvent(page, stepper, predicate, limitMs, between) {
  const from = stepper.seconds();
  while ((stepper.seconds() - from) * 1000 < limitMs) {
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

/** How long a pressed skill may take to start, ms, when the player walks into its range first. */
const APPROACH_MS = 6000;
/** The same for a skill already in range, ms. */
const START_MS = 1000;
/** The fight holds its target up to here: RANGE_SPELL in game-core distances.ts. */
const HOLD_UNITS = 420;
/** An ally out of heal range is not clicked again for this long, s: each click drops the swing. */
const HEAL_RETRY_SECONDS = 3;
/** Past a cast's activation, the aftercast before the next press, ms (#4646). */
const AFTERCAST_MS = 750;
/**
 * Wait out a cast just pressed in `slot` (1 to 8) (#4646): until the HUD
 * shows it casting, at most `startMs`, then until it stops, done or
 * interrupted. A cast that ran its course gets the aftercast too, since
 * another key pressed sooner cuts it off. Says whether it started.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {number} slot
 * @param {number} castSeconds  the skill's activation; 0 for an instant one
 * @param {number} startMs
 */
async function castOut(page, stepper, slot, castSeconds, startMs) {
  if (castSeconds === 0) {
    await stepper.steps(frames(AFTERCAST_MS));
    return true;
  }
  const casting = async () => (await readHud(page)).states[slot - 1]?.casting === true;
  let started = false;
  for (let waited = 0; !started && waited < startMs; waited += 250) {
    await stepper.steps(frames(250));
    started = await casting();
  }
  if (!started) {
    return false;
  }
  const activationMs = castSeconds * 1000;
  let ran = 0;
  // A slowed cast runs longer than its activation, at most about twice.
  for (let still = true; still && ran < 2 * activationMs; ran += 250) {
    await stepper.steps(frames(250));
    still = await casting();
  }
  // It was first seen casting up to one poll late.
  if (ran >= activationMs - 250) {
    await stepper.steps(frames(AFTERCAST_MS));
  }
  return true;
}

/**
 * Cast one damage skill at a foe (#4646): `targetKey` takes it, one
 * ready slot whose skill damages it is pressed, and the cast is waited
 * out (`castOut`), so no key cuts it off. With `approach` the player
 * walks into range of a far foe; without it (a terrace to keep) a far
 * foe is waited for instead.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(skillId: string) => boolean} damages  whether a skill damages its target on every use
 * @param {(skillId: string) => number} castSeconds  a skill's activation
 * @param {boolean} approach
 * @param {string | null} [targetKey]  the key that takes the foe: Tab cycles to the next one each time, KeyC always the closest; null keeps the target
 * @param {number} [idleMs]  stepped when there is nothing to press
 * @returns {Promise<string>}  what it did, for the try's log
 */
export async function castOne(
  page,
  stepper,
  damages,
  castSeconds,
  approach,
  targetKey = "Tab",
  idleMs = 500,
) {
  if (targetKey !== null) {
    await page.keyboard.press(targetKey);
    // A frame, so the HUD measures the range to the foe just taken.
    await stepper.steps(1);
  }
  const hud = await readHud(page);
  const ready = hud.slots.flatMap((id, i) => {
    const state = hud.states[i];
    return damages(id) && state?.ready === true ? [{ id, slot: i + 1, state }] : [];
  });
  const pick = ready.find(({ state }) => approach || !state.far);
  if (pick === undefined) {
    await stepper.steps(frames(idleMs));
    return ready.length === 0 ? "no damage skill ready" : "foe out of range";
  }
  await page.keyboard.press(`Digit${String(pick.slot)}`);
  const startMs = approach ? APPROACH_MS : START_MS;
  return (await castOut(page, stepper, pick.slot, castSeconds(pick.id), startMs))
    ? `cast ${pick.id}`
    : "no cast started";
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
 * first and "" for an empty slot, each slot's state (`ready`: neither
 * recharging, short of energy nor casting; `far`: the target is out of
 * its range; `casting`), and the party window's living members with
 * their health in percent.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<{ slots: string[], states: SlotState[], members: { id: string, self: boolean, health: number }[] }>}
 */
export async function readHud(page) {
  const states = await page.locator(".hud-skills .hud-skill").evaluateAll((all) =>
    all.map((slot) => {
      const is = (/** @type {string} */ name) => slot.classList.contains(name);
      const casting = is("is-casting");
      return {
        id: slot.getAttribute("data-skill-id") ?? "",
        ready: !is("is-empty") && !is("is-recharging") && !is("is-unaffordable") && !casting,
        far: is("is-out-of-range"),
        casting,
      };
    }),
  );
  const slots = states.map((state) => state.id);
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
  return { slots, states, members };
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
 * What a damage effect may say and still land on any foe it targets: its
 * amount, type, armour penetration and a bonus on top. A `per` count
 * (per condition, per energy lost) is a precondition.
 */
const PLAIN_DAMAGE = new Set(["kind", "amount", "type", "armorPenetration", "conditionalBonus"]);

/**
 * Whether a skill damages the foe it targets on every use (#4646): a
 * damage of its own, not under an `if` or a trigger, asking nothing of
 * the foe, the caster or a corpse.
 *
 * @param {{ target: string, corpse: unknown, effects: readonly object[] } | undefined} skill
 */
export function damageSkill(skill) {
  return (
    skill?.target === "single-enemy" &&
    skill.corpse === undefined &&
    skill.effects.some((effect) => {
      const fields = /** @type {Record<string, unknown>} */ (effect);
      return fields.kind === "damage" && Object.keys(fields).every((key) => PLAIN_DAMAGE.has(key));
    })
  );
}

/**
 * Heal whoever in the party is hurt (#4373): yourself first, else the
 * ally with the least health, targeted by a click on their party row, as
 * a player would. One ready heal that can land on them goes off and is
 * waited out (#4646); an ally out of its range is left alone, since
 * walking over to them takes longer than the next look at the party.
 * Never Tab, which takes a foe.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(skillId: string) => string | undefined} healRule  a heal's target rule; undefined for any other skill
 * @param {(skillId: string) => number} castSeconds  a skill's activation
 * @returns {Promise<string>}  what it did, for the try's log
 */
export async function healHurt(page, stepper, healRule, castSeconds) {
  const hud = await readHud(page);
  const heals = hud.slots.flatMap((id, i) => {
    const rule = healRule(id);
    return rule === undefined ? [] : [{ id, slot: i + 1, rule }];
  });
  if (heals.length === 0) {
    return "no heal on the bar";
  }
  const self = hud.members.find((member) => member.self && member.health < 100);
  const hurt =
    self ??
    hud.members.filter((member) => member.health < 100).sort((a, b) => a.health - b.health)[0];
  if (hurt === undefined) {
    return "nobody hurt";
  }
  const fits = hurt.self ? ON_SELF : ON_OTHER;
  const usable = heals.filter((h) => fits.has(h.rule) && hud.states[h.slot - 1]?.ready === true);
  if (usable.length === 0) {
    return "no heal ready";
  }
  // Dispatched: the stepped clock holds the frames Playwright's actionability check waits for.
  await page.locator(`.party-row[data-member="${hurt.id}"]`).dispatchEvent("click");
  // A frame, so the HUD measures the range to them.
  await stepper.steps(1);
  const states = (await readHud(page)).states;
  const heal = usable.find((h) => states[h.slot - 1]?.far !== true);
  if (heal === undefined) {
    return "hurt ally out of range";
  }
  await page.keyboard.press(`Digit${String(heal.slot)}`);
  if (!(await castOut(page, stepper, heal.slot, castSeconds(heal.id), START_MS))) {
    return "no cast started";
  }
  return hurt.self ? "healed self" : "healed an ally";
}

/** Below this percent of health, self or an ally is healed before anything else (#4791). */
const HEAL_BELOW = 60;

/** When each take may next try to heal, stepper seconds. */
const healAgain = /** @type {WeakMap<Steps, number>} */ (new WeakMap());

/**
 * One beat of a fight the player takes part in (#4791), real inputs only:
 * a heal on self or an ally below `HEAL_BELOW` percent when one is ready,
 * else a damage skill in range of the target, else a plain attack (Space).
 * The target is held while it is a living foe within `HOLD_UNITS`, since
 * a new one restarts the swing (#6118); Space keeps a swing running and
 * resumes it after a knockdown, which no beat can prevent. Says "dead" at
 * once when the player has no row left in the party window. Steps 250 ms
 * when there is nothing to wait out.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {(skillId: string) => string | undefined} healRule  a heal's target rule; undefined for any other skill
 * @param {(skillId: string) => boolean} damages  whether a skill damages its target on every use
 * @param {(skillId: string) => number} castSeconds  a skill's activation
 * @returns {Promise<string>}  what it did, for the try's log
 */
export async function actInFight(page, stepper, healRule, damages, castSeconds) {
  const hud = await readHud(page);
  if (!hud.members.some((member) => member.self)) {
    return "dead";
  }
  const hurt = hud.members.some((member) => member.health < HEAL_BELOW);
  if (hurt && stepper.seconds() >= (healAgain.get(stepper) ?? 0)) {
    const healed = await healHurt(page, stepper, healRule, castSeconds);
    if (healed.startsWith("healed")) {
      return healed;
    }
    if (healed === "hurt ally out of range" || healed === "no cast started") {
      healAgain.set(stepper, stepper.seconds() + HEAL_RETRY_SECONDS);
    }
  }
  const { target } = await captureState(page);
  if (target?.foe !== true || !target.alive || target.distance > HOLD_UNITS) {
    await page.keyboard.press("KeyC");
    await stepper.steps(1);
    const taken = (await captureState(page)).target;
    if (taken?.foe !== true || !taken.alive) {
      await stepper.steps(frames(250));
      return "no foe";
    }
  }
  const cast = await castOne(page, stepper, damages, castSeconds, false, null, 0);
  if (cast.startsWith("cast ")) {
    return cast;
  }
  await page.keyboard.press("Space");
  await stepper.steps(frames(250));
  return "attacked";
}

/**
 * Get hurt on purpose (#4646), so a heal has someone in range: walk
 * `into` a harmful zone, stand there until your own health is at most
 * `below` percent, then walk `back` out. Says how it went, for the log.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {{ into: { x: number, y: number }, back: { x: number, y: number } }} way
 * @param {number} below  percent
 * @param {number} limitMs  for each of the three legs
 */
export async function hurtSelf(page, stepper, way, below, limitMs) {
  /** @param {{ x: number, y: number }} to */
  const at = (to) => (/** @type {Awaited<ReturnType<typeof captureState>>} */ state) =>
    state.position !== null && Math.hypot(state.position.x - to.x, state.position.y - to.y) < 30;
  const health = async () =>
    (await readHud(page)).members.find((member) => member.self)?.health ?? 100;
  const hurt = async () => (await health()) <= below;
  if (!(await walkTo(page, stepper, way.into, at(way.into), limitMs)) && !(await hurt())) {
    return "never reached the zone";
  }
  const from = stepper.seconds();
  while (!(await hurt()) && (stepper.seconds() - from) * 1000 < limitMs) {
    await stepper.steps(frames(250));
  }
  await walkTo(page, stepper, way.back, at(way.back), limitMs);
  return `hurt to ${String(await health())} %`;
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
 * @returns {Promise<{ position: { x: number, y: number } | null, layer: number | null, gatesOpen: boolean[], target: { alive: boolean, foe: boolean, distance: number } | null }>}
 */
export async function captureState(page) {
  return page.evaluate(() => {
    const read = /** @type {unknown} */ (Reflect.get(globalThis, "__captureState"));
    const none = {
      position: null,
      layer: null,
      gatesOpen: /** @type {boolean[]} */ ([]),
      target: null,
    };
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
 * passed. Near the target it steps
 * a frame at a time.
 *
 * @param {import("@playwright/test").Page} page
 * @param {Steps} stepper
 * @param {{ x: number, y: number }} target
 * @param {(state: Awaited<ReturnType<typeof captureState>>) => boolean} done
 * @param {number} limitMs
 */
export async function walkTo(page, stepper, target, done, limitMs) {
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
    while ((stepper.seconds() - from) * 1000 < limitMs) {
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

/**
 * Whether a body `radius` wide walks straight from `from` to `to` without
 * touching a `blocked` spot (#4646): `walkTo` walks straight, so a wall
 * on the line stops it for good. Tests the line and its two edges every
 * `radius / 2`.
 *
 * @param {{ x: number, y: number }} from
 * @param {{ x: number, y: number }} to
 * @param {(point: { x: number, y: number }) => boolean} blocked
 * @param {number} radius
 */
export function clearWay(from, to, blocked, radius) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length === 0) {
    return !blocked(from);
  }
  const side = { x: (-(to.y - from.y) / length) * radius, y: ((to.x - from.x) / length) * radius };
  const count = Math.ceil(length / (radius / 2));
  for (let i = 0; i <= count; i++) {
    const at = {
      x: from.x + ((to.x - from.x) * i) / count,
      y: from.y + ((to.y - from.y) * i) / count,
    };
    for (const offset of [0, 1, -1]) {
      if (blocked({ x: at.x + side.x * offset, y: at.y + side.y * offset })) {
        return false;
      }
    }
  }
  return true;
}
