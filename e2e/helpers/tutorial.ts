import { expect, test, type Locator, type Page } from "@playwright/test";

import { BUILD_FORMAT_VERSION } from "../../apps/web/src/storage/build-transfer.js";
import { TEAM_FORMAT_VERSION } from "../../apps/web/src/storage/team-transfer.js";
import { encodeTeamCode } from "../../apps/web/src/storage/team-code.js";
import { STARTER_BUILDS } from "../../packages/game-core/src/starter-builds.js";
import { projection } from "../camera.js";
import { hudMenuRow } from "./hud-menu.js";

/**
 * A map whose ground is layer 0, and one whose ground is layer 1 (#3248):
 * the tutorial walks on either. No player map is flat (#3444), so the flat
 * one is the bench's frozen flat map, which the e2e build offers.
 */
export const FLAT_MAP = "bench-flat";

/** A team code of two starter builds, each with a skill (#3544): a playable team of two. */
export function duoCode(): string {
  const team = JSON.stringify({
    format: "vibewars.team",
    formatVersion: TEAM_FORMAT_VERSION,
    name: "Duo",
    size: 2,
    members: STARTER_BUILDS.slice(1, 3).map((build) => ({
      format: "vibewars.character",
      formatVersion: BUILD_FORMAT_VERSION,
      ...build,
      secondaryProfession: build.secondaryProfession ?? null,
    })),
  });
  return encodeTeamCode(team);
}
export const RAISED_MAP = "arena-crossroads";
/** Where the pair arrives in the canyon (#3247), its arrival pad. */
export const CANYON_ARRIVAL = { x: 1000, y: 3500 };
/**
 * Beside the canyon's first rockfall, 200 south of its middle (#3247):
 * near enough for each of its strikes to count as a dodge, out of its reach.
 */
export const DODGE_SPOT = { x: 1860, y: 3620 };
/**
 * Beside the tutor waiting at the boulder run's east end (#4587), at
 * (2790, 3330): within station 4's `CATCH_UP`.
 */
export const BY_THE_RUN_TUTOR = { x: 2790, y: 3400 };
/** The middle of the canyon's cracked wall (#3302), station 5's. */
export const WALL_MIDDLE = { x: 3600, y: 3500 };
/** Just west of that wall's west face, where the trail meets it. */
export const BEFORE_THE_WALL = { x: 3480, y: 3500 };
/**
 * West of the canyon's clearing (#3303), out of its rockfall's reach and
 * in a heal's range of the tutor waiting east of it.
 */
export const BY_CLEARING = { x: 4900, y: 3500 };
/**
 * Station 7's way round the mire (#3310): up the north leg's east side and
 * through the bulge east of the mud, in no zone; then past it, north of it.
 */
export const CLEAR_WAY = [
  { x: 7000, y: 3150 },
  { x: 7150, y: 2800 },
];
export const PAST_THE_MUD = { x: 6900, y: 2420 };
/**
 * On the high ground (#3323, #4591), just west of its ramp's top and near
 * its north edge: a click here picks the deck, never the ground under it,
 * so the walk up ends on it (the deck spans x 3290-3910, y 1800-2400, the
 * ramp y 1800-2040).
 */
export const ON_THE_LEDGE = { x: 3850, y: 1830 };
/**
 * Station 10's target (#4527), beyond the drawbridge's wall: its middle.
 */
export const BRIDGE_TARGET = { x: 2940, y: 1890 };
/**
 * How far south of the ground under it a click on the high ground lands
 * (#4527): it picks the deck, a layer up, drawn this far above its floor.
 */
export const LEDGE_LIFT = 56;
/**
 * The high ground's low entry (#4591): on the ground east of the deck,
 * south of its ramp, where the way in under it starts.
 */
export const BY_THE_LOW_ENTRY = { x: 4150, y: 2250 };
/**
 * How far above the view's middle a walk's click may land, in CSS px
 * (#3363): below the target frame at the top, which a click calls.
 */
export const CLEAR_ABOVE = 200;
/** A long walk's stride: at the Near view (640 u high) 500 u clicks into the HUD's edge. */
export const LONG_STRIDE = 400;
/**
 * The holy hall (#4553, #4586), west of the statue door: the relic on the
 * floor by the door, the shrine 1160 u west at the far end.
 */
export const HALL_RELIC = { x: 2260, y: 1990 };
export const HALL_SHRINE = { x: 1100, y: 2000 };
/** The hall's hidden lever by its north wall, and its teleporter in the far south-west corner (#4586). */
export const HALL_LEVER = { x: 1010, y: 1640 };
export const HALL_TELEPORTER = { x: 960, y: 2320 };
/** The ghost's line once the lever shows, the one said as the teleporter comes on, and the praise (#4586). */
const LEVER_INTRO = 'The ghost speaks: "Pull the lever to return to the battle."';
const LEVER_DEAD = "The dead rise to fight with us! They follow me, all the way to the front.";
const LEVER_PRAISE = "A hidden lever, and a way back. Look for what a lever works.";
/** The wash's pool west of the drawbridge (#4584), its middle, and a ping well off it. */
const WASH_POOL = { x: 2700, y: 2060 };
const OFF_THE_POOL = { x: 3020, y: 2250 };
const WASH_WRONG = "That's not water… Look for the pool by the reeds.";
/** The statue door's two statues (#4585), the north one with a shield, the south one with a spear. */
const STATUE_SHIELD = { x: 2480, y: 1860 };
const STATUE_SPEAR = { x: 2480, y: 2140 };
/** The holy hall's first line, the ghost's, and the line the blessing is said with (#4553). */
const CHAMBER_INTRO =
  'A ghost speaks: "Bring the relic to the shrine, traveller, and receive the Blessing of the shrine."';
const CHAMBER_BLESSED =
  "You and I have the Blessing of the shrine: four enchantments each, and a new one whenever one ends.";
/** The tutor's id, as its party row names it. */
export const TUTOR_ID = "tutorial-tutor";

/** The tutor's latest line in the chat (#4486). */
export function tutorSaid(page: Page): Locator {
  return page
    .locator(`#viewport > .chat .chat-line[data-from="${TUTOR_ID}"] .chat-line-text`)
    .last();
}

/** The latest hint under a tutor's line, what to press: a notice of the chat's own (#4486). */
export function tutorHow(page: Page): Locator {
  return page.locator("#viewport > .chat .chat-notice").last();
}
/** The furthest a click in the canyon sends the player, in world units: well inside the view. */
export const STRIDE = 250;
/** Station 10's first line (#4527), whichever key it names for the bow. */
const BRIDGE_INTRO = /\|Up the ramp, then take out your bow/;

/**
 * Through the splash to its end, where a first-timer is offered the
 * tutorial (#3218), with the menu fight, which the tutorial plays on,
 * pinned to `mapId`.
 */
export async function pastTheSplash(page: Page, mapId: string, fragment = ""): Promise<void> {
  await page.goto(`./?splash&menu-background=${mapId}${fragment}`);
  const splash = page.locator(".splash");
  await expect(splash.locator(".splash-hint")).toBeVisible();
  // The fight is drawn before the offer reads its map.
  await expect(page.locator("#menu-background")).toHaveAttribute("data-map", mapId);
  await page.keyboard.press("Space");
  await expect(splash.locator(".splash-prompt")).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press("Space");
  await expect(splash).toHaveCount(0);
}

/** What a stage of the tutorial reads and does (#3383). */
export interface Lesson {
  readonly frame: Locator;
  /** The match view, its `data-camera` where the view looks. */
  readonly stage: Locator;
  /** The body, every line said kept on its `data-said-log`. */
  readonly saidLog: Locator;
  readonly hasSaid: (line: string) => Promise<boolean>;
  /** A click toward `point`, `stride` away at most. */
  readonly walkTo: (point: { x: number; y: number }, stride?: number) => Promise<void>;
}

/**
 * The tutorial on `mapId` begun at `station`: the first through the splash
 * and "Learn to play"; a later one seeded by the e2e build (#3383), which
 * opens straight on it, so each stage is its own test and the shards can
 * spread them.
 */
export async function learn(page: Page, mapId: string, station: number): Promise<Lesson> {
  if (station === 1) {
    await pastTheSplash(page, mapId);
    await page.getByRole("button", { name: "Learn to play" }).click();
  } else {
    await page.goto(`./?menu-background=${mapId}&tutorial-station=${String(station)}`);
  }
  const frame = page.locator(".tutorial-frame");
  const stage = page.locator("#viewport");
  // A seeded start shows it once its canyon map is built, which a slow
  // runner takes a while over.
  await expect(frame).toHaveCount(1, { timeout: 30_000 });
  // The guide's praise is its latest line for 2.5 s only, which a slow
  // runner can outlast: keep every line it says in the chat on the body,
  // which outlives the tutorial, starting with the one said already.
  await page.locator("#viewport > .chat .chat-lines").evaluate((element, tutor) => {
    // Every line not kept yet, not the latest alone: a slow runner can get
    // here, or to a batch of mutations, after the guide has said two (#6068).
    const kept = new WeakSet<Element>();
    const keep = (): void => {
      const lines = element.querySelectorAll(`.chat-line[data-from="${tutor}"] .chat-line-text`);
      for (const line of lines) {
        if (kept.has(line)) {
          continue;
        }
        kept.add(line);
        const said = document.body.getAttribute("data-said-log") ?? "";
        document.body.setAttribute("data-said-log", `${said}|${line.textContent}`);
      }
    };
    keep();
    new MutationObserver(keep).observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }, TUTOR_ID);
  const saidLog = page.locator("body");
  const hasSaid = async (line: string): Promise<boolean> =>
    ((await saidLog.getAttribute("data-said-log")) ?? "").split("|").includes(line);
  const walkTo = async (point: { x: number; y: number }, stride = STRIDE): Promise<void> => {
    // A stride toward it at most, so the click stays clear of the HUD
    // at the screen's edges, whoever follows it up clicks again.
    // Aimed from the camera the click is placed by: a second read, on a
    // slow runner seconds later, lands the click off the point (#4586).
    const view = await projection(stage, page.locator("#viewport canvas:not(.compass)"));
    const { x: cx, y: cy } = view.camera;
    const far = Math.hypot(point.x - cx, point.y - cy);
    // Never up into the target frame, either: a click there calls the
    // target, and a statue called on the way would count (#3363, #4585).
    const up = Math.max(0, (cy - point.y) * view.zoom);
    const reach = Math.min(1, stride / Math.max(far, 1), CLEAR_ABOVE / Math.max(up, 1));
    const at = view.onPage({ x: cx + (point.x - cx) * reach, y: cy + (point.y - cy) * reach });
    await page.mouse.click(at.x, at.y);
  };
  return { frame, stage, saidLog, hasSaid, walkTo };
}

/**
 * The tutorial played through on `mapId` (#3218), from the start and from
 * each seeded station (#3383): a spec per map, so no one spec outgrows an
 * e2e-repeat job (#3873).
 */
export function learnTests(mapId: string): void {
  test(`Learn on ${mapId}, from the start`, async ({ page }) => {
    // A drag and a walk in a sim that runs no faster than the page draws:
    // a loaded runner takes most of a minute (#3222).
    test.setTimeout(240_000);
    const { frame, stage, hasSaid } = await learn(page, mapId, 1);
    // Station 2 (#4588): beside the tutor, frozen, told to look north.
    await expect(tutorSaid(page)).toHaveText(
      "This war never ends. A teleporter to the north could get us around the battlefield. Look north!",
    );
    await expect(tutorHow(page)).toHaveText("Hold the right button and drag to look.");
    // Only the pair in the party window, and no scoreline (#3221).
    await expect(page.locator(".party-window .party-row")).toHaveCount(2);
    await expect(page.locator(".hud-scoreboard")).toBeHidden();
    // No relic carrier row, though the canyon's relic exists from the start (#4631).
    await expect(page.locator(".hud-carriers")).toBeHidden();
    // No empty target frame over the teleporter's pad (#3222).
    await expect(page.locator(".hud-target")).toBeHidden();
    // Nothing glows on the ground (#4588).
    await expect(frame).not.toHaveAttribute("data-mark", /.+/);
    // Frozen from the first frame (#4588): neither W held nor a click on
    // the ground moves the view's centre.
    const camera = async (): Promise<readonly number[]> =>
      ((await stage.getAttribute("data-camera")) ?? "").split(",").map(Number);
    let settled: readonly number[] = [];
    await expect
      .poll(
        async () => {
          const was = settled;
          settled = await camera();
          return settled.join() === was.join();
        },
        { message: "the view should hold still", intervals: [300], timeout: 10_000 },
      )
      .toBe(true);
    const box = await page.locator("#viewport canvas:not(.compass)").boundingBox();
    if (box === null) {
      throw new Error("no canvas");
    }
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(500); // hold
    await page.keyboard.up("KeyW");
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.6);
    await page.waitForTimeout(500);
    expect(await camera()).toEqual(settled);
    // W held from here, through the freeze, walks once it lifts (#4623).
    await page.keyboard.down("KeyW");
    // A right-drag north to the leash finds it, no wheel (#3970).
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(centre.x, box.y + 1, { steps: 10 });
    await expect.poll(() => hasSaid("There it is! Our way around the fight.")).toBe(true);
    await page.mouse.up({ button: "right" });

    // Station 3: unfrozen with its intro; walk into the teleporter. The
    // view has glided back, so the pad may be off the top: click toward
    // it until it shows, then on it.
    await expect
      .poll(() => hasSaid("Come on, into the teleporter with me!"), { timeout: 10_000 })
      .toBe(true);
    // The W never let go walks with no second press (#4623): the view glides
    // home southward, so only a walk moves it north, past the frozen spot. On
    // a slow runner W has already reached the pad, which closes the view.
    const together = "Together. Hold your breath.";
    let lastY = -Infinity;
    await expect
      .poll(
        async () => {
          const [, y = 0] = await camera();
          const north = y < lastY;
          lastY = y;
          return (north && y < (settled[1] ?? 0) - 100) || (await hasSaid(together));
        },
        { message: "W held through the freeze should walk", intervals: [250], timeout: 10_000 },
      )
      .toBe(true);
    await page.keyboard.up("KeyW");
    await expect(frame).not.toHaveAttribute("data-mark", /.+/);
    const [padX = 0, padY = 0] = ((await frame.getAttribute("data-teleporter")) ?? "")
      .split(",")
      .map(Number);
    // Once on the pad the guide speaks and the view closes: a retry that
    // starts after that has nothing to project, so it asks the log first.
    await expect(async () => {
      if (await hasSaid(together)) {
        return;
      }
      const view = await projection(
        page.locator("#viewport"),
        page.locator("#viewport canvas:not(.compass)"),
      );
      const at = view.onPage({ x: padX, y: padY });
      const inset = 40;
      await page.mouse.click(
        Math.min(box.x + box.width - inset, Math.max(box.x + inset, at.x)),
        Math.min(box.y + box.height - inset, Math.max(box.y + inset, at.y)),
      );
      await expect.poll(() => hasSaid(together), { timeout: 5_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });

    // On to station 4 (#3247), in the canyon.
    await expect(frame).toHaveAttribute("data-world", "canyon", { timeout: 15_000 });
  });

  test(`Learn on ${mapId}, from the canyon`, async ({ page }) => {
    // The three dodges at least 18 s (#3247): slower where the page draws slowly.
    test.setTimeout(240_000);
    const { frame, stage, hasSaid, walkTo } = await learn(page, mapId, 4);
    // Station 4 (#3247): the canyon, the player on its arrival.
    await expect(frame).toHaveAttribute("data-world", "canyon", { timeout: 15_000 });
    await expect
      .poll(async () => {
        const [cx = 0, cy = 0] = ((await stage.getAttribute("data-camera")) ?? "")
          .split(",")
          .map(Number);
        return Math.hypot(cx - CANYON_ARRIVAL.x, cy - CANYON_ARRIVAL.y);
      })
      .toBeLessThan(150);
    await expect
      .poll(() => hasSaid("Rocks fall here. When a shadow grows, step aside!"), {
        timeout: 10_000,
      })
      .toBe(true);
    // Beside the first landing, until three of its strikes have missed.
    await expect(async () => {
      await walkTo(DODGE_SPOT);
      await expect(frame).toHaveAttribute("data-dodges", /^[3-9]$/, { timeout: 3_000 });
    }).toPass({ timeout: 90_000 });
    // Nothing glows on the ground (#4587): the tutor's row points at it.
    await expect(frame).not.toHaveAttribute("data-mark", /./);
    await expect(page.locator(`.party-row[data-member="${TUTOR_ID}"]`)).toHaveClass(
      /tutorial-pulse/,
    );
    const quick = "Quick feet! The rocks can't catch you.";
    await expect(async () => {
      if (await hasSaid(quick)) {
        return;
      }
      await walkTo(BY_THE_RUN_TUTOR);
      await expect.poll(() => hasSaid(quick), { timeout: 3_000 }).toBe(true);
    }).toPass({ timeout: 90_000 });

    // On to station 5 (#3302), by the wall.
    await expect
      .poll(() => hasSaid("A wall blocks the trail. Right click it, then hit it."), {
        timeout: 10_000,
      })
      .toBe(true);
  });

  test(`Learn on ${mapId}, from the wall`, async ({ page }) => {
    // The wall some 10 to 15 s (#3302), the clearing and the heal some 30 s
    // (#3303), the bad ground some 20 s (#3310): slower where the page
    // draws slowly.
    test.setTimeout(300_000);
    const { frame, stage, hasSaid, walkTo } = await learn(page, mapId, 5);
    // Station 5 (#3302): from the boulder run's end up to the wall, target
    // the wall, strike it until it falls.
    await expect(frame).toHaveAttribute("data-world", "canyon", { timeout: 15_000 });
    await expect
      .poll(() => hasSaid("A wall blocks the trail. Right click it, then hit it."), {
        timeout: 10_000,
      })
      .toBe(true);
    await expect(frame).toHaveAttribute("data-wall", "700");
    // No mark by the wall (#4587); the target frame pulses.
    await expect(frame).not.toHaveAttribute("data-mark", /./);
    const target = page.locator(".hud-target");
    await expect(async () => {
      await walkTo(BEFORE_THE_WALL);
      const view = await projection(stage, page.locator("#viewport canvas:not(.compass)"));
      const at = view.onPage(WALL_MIDDLE);
      await page.mouse.click(at.x, at.y, { button: "right" });
      await expect(target).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 60_000 });
    await expect(target).toHaveClass(/tutorial-pulse/);
    // The frame shows the wall's health, as it does a body's (#3317): a
    // fill, its name inside, no number (#4629).
    const wallBar = target.locator(".hud-target-health");
    const wallFill = wallBar.locator(".hud-bar-fill");
    await expect(wallBar).toBeVisible();
    await expect(wallFill).toHaveAttribute("style", /width: 100%/);
    await page.keyboard.press("Space");
    await expect
      .poll(() => hasSaid("There! It cracks. Keep going."), { timeout: 15_000 })
      .toBe(true);
    await expect(wallFill).not.toHaveAttribute("style", /width: 100%/);
    await expect(frame).toHaveAttribute("data-wall", "0", { timeout: 90_000 });
    await expect
      .poll(() => hasSaid("Down it goes! The trail is open."), { timeout: 5_000 })
      .toBe(true);

    // Station 6 (#3303): into the clearing behind the tutor, which a rock
    // hits; target it by its name in the party window, then heal it.
    await expect
      .poll(() => hasSaid("Through the gap and into the clearing. Follow me!"), {
        timeout: 10_000,
      })
      .toBe(true);
    const tutorRow = page.locator(`.party-row[data-member="${TUTOR_ID}"]`);
    await expect(tutorRow).toHaveClass(/tutorial-pulse/);
    await expect(async () => {
      await walkTo(BY_CLEARING);
      const [cx = 0, cy = 0] = ((await stage.getAttribute("data-camera")) ?? "")
        .split(",")
        .map(Number);
      expect(Math.hypot(cx - BY_CLEARING.x, cy - BY_CLEARING.y)).toBeLessThan(150);
    }).toPass({ timeout: 60_000 });
    await expect
      .poll(() => hasSaid("Ow! The rock got me. A little help?"), { timeout: 30_000 })
      .toBe(true);
    await tutorRow.click();
    const healSlot = page.locator(".hud-skill:nth-child(8)");
    await expect(healSlot).toHaveClass(/tutorial-pulse/);
    const thanks = "Much better, thank you! You're a healer too.";
    await expect(async () => {
      if (await hasSaid(thanks)) {
        return;
      }
      await page.keyboard.press("Digit8");
      await expect.poll(() => hasSaid(thanks), { timeout: 4_000 }).toBe(true);
    }).toPass({ timeout: 30_000 });
    expect(await hasSaid("That blue bar is energy. Skills spend it.")).toBe(true);

    // Station 7 (#3310): past the bad ground, the clear way round; nothing
    // glows on the ground (#4587).
    await expect
      .poll(() => hasSaid("Mud slows you. Lava burns. Your call."), { timeout: 10_000 })
      .toBe(true);
    await expect(frame).not.toHaveAttribute("data-mark", /./);
    for (const point of CLEAR_WAY) {
      await expect(async () => {
        await walkTo(point);
        const [cx = 0, cy = 0] = ((await stage.getAttribute("data-camera")) ?? "")
          .split(",")
          .map(Number);
        expect(Math.hypot(cx - point.x, cy - point.y)).toBeLessThan(150);
      }).toPass({ timeout: 60_000 });
    }
    const across = "Across! Now you know what the ground can do.";
    await expect(async () => {
      if (await hasSaid(across)) {
        return;
      }
      await walkTo(PAST_THE_MUD);
      await expect.poll(() => hasSaid(across), { timeout: 3_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });
    // Round the mud, no status: the effects monitor was never pointed at.
    expect(await hasSaid("See that icon? Mud. It wears off.")).toBe(false);

    // On to station 8 (#3316), on the same map (#3792).
    await expect
      .poll(() => hasSaid("Rats! Different skills, different jobs."), { timeout: 15_000 })
      .toBe(true);
    await expect(frame).toHaveAttribute("data-world", "canyon");
  });

  test(`Learn on ${mapId}, from the rat pocket`, async ({ page }) => {
    // The rats some 60 s (#3316), the high ground some 30 s (#4591).
    test.setTimeout(240_000);
    const { frame, stage, saidLog, hasSaid, walkTo } = await learn(page, mapId, 8);
    // Station 8 (#3316): from past station 7's bad ground, its three rats at the
    // pocket west along the second row; the closest targeted again and
    // again, two skills and the plain attack kill them all.
    await expect
      .poll(() => hasSaid("Rats! Different skills, different jobs."), { timeout: 15_000 })
      .toBe(true);
    await expect(frame).toHaveAttribute("data-world", "canyon");
    await expect(frame).toHaveAttribute("data-rats", "3", { timeout: 10_000 });
    await expect(frame).toHaveAttribute("data-mark", /^-?\d+,-?\d+$/);
    const [pocketX = 0, pocketY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
      .split(",")
      .map(Number);
    // Near enough to fight: the rats meet the player on the way in and
    // can hold them some 150 short of the pocket's middle (#3792).
    await expect(async () => {
      await walkTo({ x: pocketX, y: pocketY });
      const [cx = 0, cy = 0] = ((await stage.getAttribute("data-camera")) ?? "")
        .split(",")
        .map(Number);
      const d = Math.hypot(cx - pocketX, cy - pocketY);
      expect(
        d,
        `camera ${String(cx)},${String(cy)}, pocket ${String(pocketX)},${String(pocketY)}`,
      ).toBeLessThan(250);
    }).toPass({ timeout: 90_000 });
    const fought = "Well fought! Every skill has its job.";
    await expect(async () => {
      if (await hasSaid(fought)) {
        return;
      }
      // The closest rat, attacked, then Protector's Strike and Crushing Blow.
      for (const key of ["KeyC", "Space", "Digit4", "Digit3"]) {
        await page.keyboard.press(key);
      }
      await expect.poll(() => hasSaid(fought), { timeout: 3_000 }).toBe(true);
    }).toPass({ timeout: 120_000 });

    // The high ground (#4591): the tutor goes under the deck with a bow,
    // set 2 still empty. Up the ramp, told how to go under; then an
    // Alt+click on the mark, the ground under the deck, walks down to the
    // tutor, who hands the bow over.
    await expect
      .poll(() => hasSaid("I can see a drawbridge ahead, and a target behind it."), {
        timeout: 15_000,
      })
      .toBe(true);
    const bow = page.locator(".hud .weapon-set").nth(1);
    await expect(bow).toHaveClass(/is-empty/);
    await expect(frame).toHaveAttribute("data-mark-layer", "1");
    const [underX = 0, underY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
      .split(",")
      .map(Number);
    const how = "Hold Alt and click. The dashed ring is below you.";
    await expect(async () => {
      if (await hasSaid(how)) {
        return;
      }
      await walkTo(ON_THE_LEDGE);
      await expect.poll(() => hasSaid(how), { timeout: 3_000 }).toBe(true);
    }).toPass({ timeout: 90_000 });
    const handed = "Take it. Now get up there and shoot the target.";
    await expect(async () => {
      if (await hasSaid(handed)) {
        return;
      }
      await page.keyboard.down("Alt");
      await walkTo({ x: underX, y: underY });
      await page.keyboard.up("Alt");
      await expect.poll(() => hasSaid(handed), { timeout: 5_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });
    await expect(bow).not.toHaveClass(/is-empty/);

    // On to station 10 (#4527), by the drawbridge.
    await expect(saidLog).toHaveAttribute("data-said-log", BRIDGE_INTRO, { timeout: 15_000 });
  });

  test(`Learn on ${mapId}, at the high ground by its low entry`, async ({ page }) => {
    // Seeded at the foot of the high ground's ramp (#3383, #4591), set 2
    // empty. In on the ground by the low entry beside the ramp, under the
    // deck to the tutor, who hands the bow over; some 20 s.
    test.setTimeout(120_000);
    const { frame, hasSaid, walkTo } = await learn(page, mapId, 9);
    await expect
      .poll(() => hasSaid("I can see a drawbridge ahead, and a target behind it."), {
        timeout: 15_000,
      })
      .toBe(true);
    const bow = page.locator(".hud .weapon-set").nth(1);
    await expect(bow).toHaveClass(/is-empty/);
    // The bow's key before the handover: an empty set, nothing happens.
    await page.keyboard.press("F2");
    await expect(bow).toHaveClass(/is-empty/);
    await expect(page.locator(".hud .weapon-set").nth(0)).toHaveClass(/is-active/);
    const [underX = 0, underY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
      .split(",")
      .map(Number);
    const handed = "Take it. Now get up there and shoot the target.";
    await walkTo(BY_THE_LOW_ENTRY);
    await expect(async () => {
      if (await hasSaid(handed)) {
        return;
      }
      // On the ground, an Alt+click under the deck walks in by the low entry.
      await page.keyboard.down("Alt");
      await walkTo({ x: underX, y: underY });
      await page.keyboard.up("Alt");
      await expect.poll(() => hasSaid(handed), { timeout: 5_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });
    // In by the low entry: never told how to go under from the deck.
    expect(await hasSaid("Hold Alt and click. The dashed ring is below you.")).toBe(false);
    await expect(bow).not.toHaveClass(/is-empty/);
    await expect(frame).toHaveAttribute("data-mark-layer", "2", { timeout: 15_000 });
  });

  test(`Learn on ${mapId}, from the drawbridge`, async ({ page }) => {
    // Seeded at the foot of the high ground's ramp (#3383), the bow in
    // set 2 (#4591). The climb, the shot and the walk across some 60 s.
    test.setTimeout(240_000);
    const { frame, stage, saidLog, hasSaid, walkTo } = await learn(page, mapId, 10);
    // Station 10 (#4527): up the ramp onto the high ground to its west end,
    // the bow out, the target beyond the wall shot until it falls, then
    // down and across the bridge it lowers.
    await expect(saidLog).toHaveAttribute("data-said-log", BRIDGE_INTRO, { timeout: 15_000 });
    await expect(frame).toHaveAttribute("data-mark-layer", "2");
    const [shootX = 0, shootY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
      .split(",")
      .map(Number);
    // Onto `point`, which on the ledge lands LEDGE_LIFT south of it.
    const onTo = async (point: { x: number; y: number }, leg: string, lift = 0): Promise<void> => {
      await expect(async () => {
        await walkTo(point, LONG_STRIDE);
        // A click aimed while the camera still follows lands further west, off the ledge.
        let last = "";
        await expect
          .poll(
            async () => {
              const seen = last;
              last = (await stage.getAttribute("data-camera")) ?? "";
              return last === seen;
            },
            { intervals: [250], timeout: 10_000 },
          )
          .toBe(true);
        const [cx = 0, cy = 0] = last.split(",").map(Number);
        expect(
          Math.hypot(cx - point.x, cy - point.y - lift),
          `${leg}: at ${String(cx)},${String(cy)}`,
        ).toBeLessThan(40);
      }).toPass({ timeout: 90_000 });
    };
    await expect(page.locator(".hud .weapon-set").nth(1)).not.toHaveClass(/is-empty/);
    await onTo(ON_THE_LEDGE, "up the ramp", LEDGE_LIFT);
    await onTo({ x: shootX, y: shootY }, "to the ledge's end", LEDGE_LIFT);
    await page.keyboard.press("F2");
    const target = page.locator(".hud-target");
    await expect(async () => {
      const view = await projection(stage, page.locator("#viewport canvas:not(.compass)"));
      const at = view.onPage(BRIDGE_TARGET);
      await page.mouse.click(at.x, at.y, { button: "right" });
      await expect(target).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(target).toContainText("Target");
    await page.keyboard.press("Space");
    // Down: the mark goes west of the bridge, on the ground.
    await expect(frame).toHaveAttribute("data-mark-layer", "1", { timeout: 30_000 });
    // Said as it comes down, not after the walk across (#4527).
    await expect
      .poll(() => hasSaid("Down it comes! Now walk across."), { timeout: 5_000 })
      .toBe(true);
    // Up on the ledge all along: never told it cannot be seen from below.
    expect(await hasSaid("You can't see it from down here. Get up on the ledge.")).toBe(false);
    const [acrossX = 0, acrossY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
      .split(",")
      .map(Number);
    // Across, the station done, and on to the wash (#4584): a click past
    // the bridge, on the ground, routes down the ramp and in under the deck.
    // Alt held, as a stride short of it may land under the deck, which a
    // plain click would take for the deck.
    await expect(async () => {
      if (await hasSaid("High ground sees further.")) {
        return;
      }
      await page.keyboard.down("Alt");
      await walkTo({ x: acrossX, y: acrossY }, LONG_STRIDE);
      await page.keyboard.up("Alt");
      await expect.poll(() => hasSaid("High ground sees further."), { timeout: 5_000 }).toBe(true);
    }).toPass({ timeout: 90_000 });
  });

  test(`Learn on ${mapId}, washing the blinded tutor`, async ({ page }) => {
    // Seeded west of station 10's drawbridge, the tutor blinded by its
    // dust (#3383, #4584). Two pings and the tutor's walk, some 20 s.
    test.setTimeout(120_000);
    const { stage, hasSaid } = await learn(page, mapId, 11);
    await expect.poll(() => hasSaid("AAAH! I can't see!"), { timeout: 15_000 }).toBe(true);
    // The tutor is targeted, its Blind a condition's mark on the target frame's bar (#4629).
    const conditions = page.locator(".hud-target .effect-mark.is-condition");
    await expect(conditions).toHaveCount(1, { timeout: 10_000 });
    await expect
      .poll(() => hasSaid("There's water just ahead. Guide me: ping where I should go!"), {
        timeout: 15_000,
      })
      .toBe(true);
    const canvas = page.locator("#viewport canvas:not(.compass)");
    const ping = async (point: { x: number; y: number }): Promise<void> => {
      const at = (await projection(stage, canvas)).onPage(point);
      await page.mouse.click(at.x, at.y, { button: "middle" });
    };
    // A ping well off the pool is not water, and the tutor says so.
    await expect(async () => {
      await ping(OFF_THE_POOL);
      await expect.poll(() => hasSaid(WASH_WRONG), { timeout: 4_000 }).toBe(true);
    }).toPass({ timeout: 30_000 });
    // Pinged into the pool, the tutor walks there and washes.
    await expect(async () => {
      await ping(WASH_POOL);
      await expect.poll(() => hasSaid("Ahh, I can see again!"), { timeout: 10_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });
    await expect(conditions).toHaveCount(0);
  });

  test(`Learn on ${mapId}, opening the statue door`, async ({ page }) => {
    // Seeded east of the statue door, past the wash (#3383, #4585). A call,
    // two strikes and the tutor's walk to the door, some 20 s.
    test.setTimeout(120_000);
    const { stage, hasSaid } = await learn(page, mapId, 12);
    await expect
      .poll(() => hasSaid("We must strike both statues at the same time to open the door."), {
        timeout: 15_000,
      })
      .toBe(true);
    const target = page.locator(".hud-target");
    await expect(target).toHaveClass(/tutorial-pulse/);
    const canvas = page.locator("#viewport canvas:not(.compass)");
    const targetAt = async (point: { x: number; y: number }): Promise<void> => {
      await expect(async () => {
        const at = (await projection(stage, canvas)).onPage(point);
        await page.mouse.click(at.x, at.y, { button: "right" });
        await expect(target).toBeVisible({ timeout: 2_000 });
      }).toPass({ timeout: 30_000 });
    };
    // A statue targeted is called with a click on the target frame, and T finds the call.
    await targetAt(STATUE_SHIELD);
    await expect(target).toHaveClass(/is-callable/);
    await target.click();
    await page.keyboard.press("KeyT");
    await expect
      .poll(() => hasSaid("That's it. T finds the call."), { timeout: 10_000 })
      .toBe(true);
    // Striking the tutor's statue too gets a word: the other one.
    await page.keyboard.press("Space");
    await expect.poll(() => hasSaid("Not that one — the other!"), { timeout: 15_000 }).toBe(true);
    // The other struck while the tutor is on the first: the door opens. Both
    // frames read "Statue", so the first is let go (Esc stops the attack, Esc
    // again clears the target) and a miss cannot pass for the second.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(target).toBeHidden();
    await targetAt(STATUE_SPEAR);
    await page.keyboard.press("Space");
    await expect.poll(() => hasSaid("Together! The door is open."), { timeout: 30_000 }).toBe(true);
  });

  test(`Learn on ${mapId}, in the holy hall`, async ({ page }) => {
    // Seeded just in from the statue door (#3383, #4586). The relic by the
    // door, the walk the hall's length to the shrine, some 30 s; a loaded
    // runner, sharing the machine, twice that.
    test.setTimeout(240_000);
    const { frame, stage, hasSaid, walkTo } = await learn(page, mapId, 13);
    // The ghost, beside the relic, is heard at once; the mark is on the relic until it is taken.
    await expect.poll(() => hasSaid(CHAMBER_INTRO), { timeout: 15_000 }).toBe(true);
    await expect(frame).toHaveAttribute(
      "data-mark",
      `${String(HALL_RELIC.x)},${String(HALL_RELIC.y)}`,
    );
    const onTo = async (point: { x: number; y: number }, leg: string): Promise<void> => {
      await expect(async () => {
        await walkTo(point, LONG_STRIDE);
        // Judged where the walk stops, not on the way (#4586).
        let camera = "";
        await expect
          .poll(
            async () => {
              const was = camera;
              camera = (await stage.getAttribute("data-camera")) ?? "";
              return camera === was;
            },
            { timeout: 15_000, intervals: [500] },
          )
          .toBe(true);
        const [cx = 0, cy = 0] = camera.split(",").map(Number);
        expect(
          Math.hypot(cx - point.x, cy - point.y),
          `${leg}: at ${String(cx)},${String(cy)}`,
        ).toBeLessThan(20);
      }).toPass({ timeout: 90_000 });
    };
    // Taken as a match's relic is (#4631): targeted, then Space walks to it and takes it up.
    const target = page.locator(".hud-target");
    await expect(async () => {
      const view = await projection(stage, page.locator("#viewport canvas:not(.compass)"));
      const at = view.onPage(HALL_RELIC);
      await page.mouse.click(at.x, at.y, { button: "right" });
      await expect(target).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await page.keyboard.press("Space");
    // Taken: the mark moves to the shrine at the hall's far end.
    await expect(frame).toHaveAttribute(
      "data-mark",
      `${String(HALL_SHRINE.x)},${String(HALL_SHRINE.y)}`,
      { timeout: 5_000 },
    );
    // Carried, and still no carrier row in the HUD (#4631).
    await expect(page.locator(".hud-carriers")).toBeHidden();
    await onTo(HALL_SHRINE, "onto the shrine");
    await expect.poll(() => hasSaid(CHAMBER_BLESSED), { timeout: 10_000 }).toBe(true);
    await expect
      .poll(
        () => hasSaid("Enchantments keep you in the fight. Watch for them on your allies too."),
        { timeout: 10_000 },
      )
      .toBe(true);
    // The ghost runs to the hidden lever, which shows, and bids the player pull it.
    await expect.poll(() => hasSaid(LEVER_INTRO), { timeout: 30_000 }).toBe(true);
    await expect(frame).toHaveAttribute(
      "data-mark",
      `${String(HALL_LEVER.x)},${String(HALL_LEVER.y)}`,
    );
  });

  test(`Learn on ${mapId}, through the hall's teleporter to the front and the menu`, async ({
    page,
  }) => {
    // Seeded in the holy hall by the shrine, the relic on it (#3383,
    // #4586). The ghost's run to the lever, the lever, the dead rising,
    // the teleporter, then the front: some 40 s.
    test.setTimeout(240_000);
    const { frame, stage, hasSaid, walkTo } = await learn(page, mapId, 14);
    // Nothing is marked until the ghost has shown the lever.
    await expect.poll(() => hasSaid(LEVER_INTRO), { timeout: 30_000 }).toBe(true);
    await expect(frame).toHaveAttribute(
      "data-mark",
      `${String(HALL_LEVER.x)},${String(HALL_LEVER.y)}`,
    );
    // Near enough the lever that the view, which follows you (#721), shows it.
    await walkTo({ x: 1120, y: 1800 });
    const target = page.locator(".hud-target");
    await expect(async () => {
      const view = await projection(stage, page.locator("#viewport canvas:not(.compass)"));
      const at = view.onPage(HALL_LEVER);
      await page.mouse.click(at.x, at.y, { button: "right" });
      await expect(target).toBeVisible({ timeout: 2_000 });
      await expect(target).toContainText("Lever", { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await page.keyboard.press("Space");
    await expect.poll(() => hasSaid(LEVER_DEAD), { timeout: 15_000 }).toBe(true);
    // On: the mark moves onto the teleporter in the hall's far corner.
    await expect(frame).toHaveAttribute(
      "data-mark",
      `${String(HALL_TELEPORTER.x)},${String(HALL_TELEPORTER.y)}`,
      { timeout: 5_000 },
    );
    await expect(async () => {
      if (await hasSaid(LEVER_PRAISE)) {
        return;
      }
      // A short stride: the teleporter is south, and a long one clicks the skill bar.
      await walkTo(HALL_TELEPORTER);
      await expect.poll(() => hasSaid(LEVER_PRAISE), { timeout: 5_000 }).toBe(true);
    }).toPass({ timeout: 60_000 });

    // Straight to the front: a match like any other, its HUD and no marks;
    // Leave leads into the menu quest (#3540), and the menu never offers it again.
    await expect(page.locator(".hud-scoreboard")).toBeVisible({ timeout: 30_000 });
    await expect(frame).toHaveAttribute("data-world", "front");
    await expect(page.locator(".tutorial-frame[data-mark]")).toHaveCount(0);
    // #4580: the tutor yells and storms off toward the foes, never stuck at the spawn.
    await expect.poll(() => hasSaid("CHAAAAARGE!"), { timeout: 15_000 }).toBe(true);
    // Measured from the idle player (#6080): a late first read may find the tutor already there.
    const bodyAt = async (hook: "data-tutor" | "data-self"): Promise<number[]> =>
      ((await frame.getAttribute(hook)) ?? "").split(",").map(Number);
    for (const hook of ["data-tutor", "data-self"] as const) {
      await expect.poll(async () => (await bodyAt(hook)).length, { timeout: 15_000 }).toBe(3);
    }
    await expect
      .poll(
        async () => {
          const [tutorX = NaN, tutorY = NaN] = await bodyAt("data-tutor");
          const [selfX = NaN, selfY = NaN] = await bodyAt("data-self");
          return Math.hypot(tutorX - selfX, tutorY - selfY);
        },
        { timeout: 20_000 },
      )
      .toBeGreaterThanOrEqual(100);
    const leave = await hudMenuRow(page, "leave");
    await leave.getByRole("button", { name: "leave match" }).click();
    await leave.getByRole("button", { name: "yes" }).click();
    await expect(page.locator(".screen-rail")).toBeVisible({ timeout: 15_000 });
    await expect(frame).toHaveCount(0);
    await expect(page.locator(".coach-panel")).toBeVisible();

    await pastTheSplash(page, mapId);
    await expect(page.locator(".tutorial-offer")).toHaveCount(0);
  });
}
