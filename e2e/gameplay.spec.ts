import { readFileSync } from "node:fs";

import { expect, test, type Page, type Locator } from "@playwright/test";

import { KEYMAP_PRESETS, type KeyAction } from "../apps/web/src/input/keymap.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../packages/game-core/src/ruleset.js";
import { STORAGE_NAMESPACE } from "./helpers/base.js";
import { projection } from "./camera.js";
import { key, skillKey } from "./keys.js";
import { hudMenuRow } from "./helpers/hud-menu.js";
import { joinFriend } from "./helpers/menu.js";
import {
  hostLobby,
  playHouseTeams,
  playOwnTeams,
  startSoloMatch as startMatchFromMenu,
} from "./helpers/peers.js";
import { bringStarter, starterKey } from "./helpers/starter.js";

// A match start and a few dozen reads of a page whose every frame is a
// 0.4-0.7 s task on CI's software GL ran 38-66 s against the default 60 s,
// two pages or one (#4453). Until frames are cheaper (#4432), every test
// here gets 120 s.
test.describe.configure({ timeout: 120_000 });

/**
 * Browser tests for playing (brief §31): start a match, basic movement,
 * skill activation.
 *
 * Movement and rendering are asserted by *looking at the canvas*. The
 * arena is WebGL, so there is no DOM to inspect, and adding a test-only
 * hook to the client would mean the test passes against a code path real
 * players never run. Comparing rendered frames is slower but it asserts
 * the thing that actually matters: the player moved, on screen, as a
 * result of a key press that went to the server and came back.
 */

/** No music: music has its own spec. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({ mode: "off", pinnedTrackId: null, musicVolume: 0.6, musicMuted: false }),
    );
  }, `${STORAGE_NAMESPACE}.music`);
});

/** Ember Pits, the map every lobby here plays. */
const ARENA = JSON.parse(
  readFileSync(new URL("../packages/game-maps/maps/ember-pits/map.json", import.meta.url), "utf8"),
) as {
  readonly width: number;
  readonly height: number;
  readonly spawnPoints: readonly {
    readonly team: number;
    readonly position: { readonly x: number; readonly y: number };
  }[];
  readonly bounds: { readonly outline: readonly { readonly x: number; readonly y: number }[] };
  readonly walls: readonly {
    readonly layer: number;
    readonly points?: readonly { readonly x: number; readonly y: number }[];
  }[];
};

/** Where a 1v1's hero on `team` starts: the team's first spawn. */
function spawnOf(team: number): { readonly x: number; readonly y: number } {
  const spawn = ARENA.spawnPoints.find((point) => point.team === team)?.position;
  if (spawn === undefined) {
    throw new Error(`ember-pits has no team ${String(team)} spawn`);
  }
  return spawn;
}

/** The middle of the ground-level rock nearest team 0's first spawn. */
function rockNearSpawn(): { readonly x: number; readonly y: number } {
  const spawn = spawnOf(0);
  const away = (point: { readonly x: number; readonly y: number }): number =>
    Math.hypot(point.x - spawn.x, point.y - spawn.y);
  const middles = ARENA.walls.flatMap(({ layer, points }) =>
    layer === 1 && points !== undefined
      ? [
          {
            x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
            y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
          },
        ]
      : [],
  );
  const nearest = middles.sort((a, b) => away(a) - away(b))[0];
  if (nearest === undefined) {
    throw new Error("ember-pits has no rock");
  }
  return nearest;
}

/** Ember Pits' middle lane: open from one side's spawns to the other's, between the pillar ring's rows. */
const LANE_Y = 900;

/**
 * Where a 1v1's opponent heads, by timed keys from its spawn along the
 * middle lane, to meet the host's attack partway (#2550). A loaded box
 * lets a key go hundreds of ms late, so it stops only roughly there, or
 * on a pillar: enough, as the attack walks the rest by the server's
 * pathing. No test steers a hero by its view, which a loaded tab draws
 * too late to steer by.
 */
const FOE_STOP = { x: spawnOf(0).x + 640, y: LANE_Y };

/** Holds `direction` on `page` for as long as a hero takes to walk `distance`. */
async function hold(page: Page, direction: KeyAction, distance: number): Promise<void> {
  await page.keyboard.down(key(direction));
  await page.waitForTimeout(
    (1000 * distance) / MINIMAL_GW_INSPIRED_PVP_V1.movement.maxSpeedUnitsPerSecond,
  );
  await page.keyboard.up(key(direction));
}

/**
 * Walks the opponent on `page` from team 1's spawn to `FOE_STOP` by held
 * keys: across onto the lane, then along it, toward the host. A key's
 * move goes to the server as it is pressed, so its tab, behind the
 * host's, need draw no frame for it.
 */
async function approach(page: Page): Promise<void> {
  const from = spawnOf(1);
  await hold(page, FOE_STOP.y < from.y ? "move-up" : "move-down", Math.abs(FOE_STOP.y - from.y));
  await hold(page, "move-left", from.x - FOE_STOP.x);
}

/**
 * Resolves with `page`'s `data-camera` once its view, which follows its
 * hero, has come within `near` of `point` along the lane and stands
 * still there. Still alone is not enough: a loaded tab draws late, so two
 * equal reads can be a view that has not moved yet (#2550).
 */
async function viewStopsNear(
  page: Page,
  point: { readonly x: number },
  near: number,
  message: string,
): Promise<string> {
  const stage = page.locator("#viewport");
  let seen = "";
  await expect
    .poll(
      async () => {
        const was = seen;
        await page.waitForTimeout(200);
        seen = (await stage.getAttribute("data-camera")) ?? "";
        const x = Number(seen.split(",")[0]);
        return seen !== "" && seen === was && Math.abs(x - point.x) < near;
      },
      { message, intervals: [0], timeout: 15_000 },
    )
    .toBe(true);
  return seen;
}

/**
 * Screenshot just the arena.
 *
 * An element screenshot is a clip of the page, so anything overlapping the
 * canvas — the HUD, and in particular the ticking match clock — lands in
 * the image. Masking those out keeps "did the arena change?" an honest
 * question about the arena.
 */
async function arenaShot(page: Page, canvas: Locator): Promise<Buffer> {
  return canvas.screenshot({
    mask: [
      page.locator(".hud"),
      page.locator(".hud-top"),
      page.locator(".hud-result"),
      page.locator(".hud-controls"),
    ],
  });
}

/**
 * Where your view stands once two reads 200 ms apart agree: `data-camera`,
 * which follows your hero. Your position, not the arena's pixels, which
 * go on moving with the marks and the foes around you (#3226).
 */
async function stillCamera(page: Page): Promise<string> {
  const stage = page.locator("#viewport");
  let seen = "";
  await expect
    .poll(
      async () => {
        const was = seen;
        await page.waitForTimeout(200);
        seen = (await stage.getAttribute("data-camera")) ?? "";
        return seen !== "" && seen === was;
      },
      { message: "the view should stand still", intervals: [0], timeout: 5_000 },
    )
    .toBe(true);
  return seen;
}

/**
 * A match against an idle player, which is what a test with nobody to
 * fight needs: nothing moves in it that the test did not move (#128). Not
 * a lobby of one: its empty side would play a bot (#2029). As slow as
 * `startSoloMatch` in `helpers/peers.ts` to start (#3866): the scene-ready wait and the lobby.
 */
async function startSoloMatch(page: Page): Promise<Locator> {
  return startLobbyMatch(page, [await page.context().newPage()]);
}

/**
 * A lobby match: `host` on team 1, every guest on team 2. The host's
 * arena canvas, once everyone is in.
 */
async function startLobbyMatch(
  host: Page,
  guests: readonly Page[],
  build = "Elementalist/Mesmer",
): Promise<Locator> {
  // A known bar (#852), the active character, which a 1v1 plays (#2141).
  // The pages of a test share one storage, so the guests play it too: a
  // side of one each.
  await bringStarter(host, build);
  const code = await hostLobby(host);
  for (const guest of guests) {
    await guest.goto("./");
    await joinFriend(guest, code);
    await guest.getByRole("button", { name: "join team 2" }).click();
    await guest.getByRole("button", { name: "Ready", exact: true }).click();
  }
  await host.getByRole("button", { name: "join team 1" }).click();
  await host.getByRole("button", { name: "Ready", exact: true }).click();
  await host.getByRole("button", { name: "start match" }).click();
  await playOwnTeams([host, ...guests].map((page) => ({ page })));
  // The last page opened is the tab in front, and a tab behind it can go
  // full screen no more than a person can see it (#2012).
  await host.bringToFront();
  return host.locator("#viewport canvas:not(.compass)");
}

/** Leave by the button, which leaves for good: a closed page is held for its reconnection. */
async function leaveMatch(page: Page): Promise<void> {
  const leave = await hudMenuRow(page, "leave");
  await leave.getByRole("button", { name: "leave match" }).click();
  await leave.getByRole("button", { name: "yes" }).click();
  await expect(page.locator(".hud-bar-health")).toHaveCount(0);
}

/** Energy as the HUD reports it, e.g. "50 / 50 en" -> 50. */
async function readEnergy(page: Page): Promise<number> {
  const text = (await page.locator(".hud-bar-energy .hud-bar-label").textContent()) ?? "";
  const match = /^(\d+)\s*\//.exec(text.trim());
  expect(match, `could not read energy from ${JSON.stringify(text)}`).not.toBeNull();
  return Number(match?.[1] ?? NaN);
}

test("a match renders the arena and a populated HUD", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await startSoloMatch(page);

  await expect(page.locator(".hud-skills .hud-skill")).toHaveCount(8);
  // No target, no frame (#4629).
  await expect(page.locator(".hud-target")).toBeHidden();
  expect(await readEnergy(page)).toBeGreaterThan(0);
  // The bar is as wide as its slots, so a knockdown drain over it ends at
  // the last one, not out over the floor (#545).
  const bar = await page.locator(".hud-skills").boundingBox();
  const last = await page.locator(".hud-skills .hud-skill").last().boundingBox();
  expect(bar !== null && last !== null && bar.x + bar.width - (last.x + last.width)).toBeLessThan(
    2,
  );

  // Laid out as GW1 (#1042): the target frame top centre under the
  // scoreboard, your bars and skill bar bottom centre, health left of
  // energy, each half the skill bar (#4629).
  await page.keyboard.press("Tab");
  await expect(page.locator(".hud-target")).toBeVisible();
  const box = async (
    selector: string,
  ): Promise<{ x: number; y: number; width: number; height: number }> => {
    const found = await page.locator(selector).boundingBox();
    if (found === null) {
      throw new Error(`${selector} has no box`);
    }
    return found;
  };
  const centre = (of: { x: number; width: number }): number => of.x + of.width / 2;
  const target = await box(".hud-target");
  const scoreboard = await box(".hud-scoreboard");
  expect(Math.abs(centre(target) - 640)).toBeLessThan(2);
  expect(target.y).toBeGreaterThan(scoreboard.y + scoreboard.height);
  expect(target.y).toBeLessThan(720 * 0.3);
  const skills = await box(".hud-skills");
  expect(Math.abs(centre(skills) - 640)).toBeLessThan(2);
  expect(720 - (skills.y + skills.height)).toBeLessThan(1.5 * 16);
  const health = await box(".hud-bar-health");
  const energy = await box(".hud-bar-energy");
  expect(health.x + health.width).toBeLessThanOrEqual(energy.x);
  expect(Math.abs(health.y - energy.y)).toBeLessThan(1);
  expect(energy.y + energy.height).toBeLessThanOrEqual(skills.y);
  expect(Math.abs(health.x - skills.x)).toBeLessThan(2);
  expect(Math.abs(energy.x + energy.width - (skills.x + skills.width))).toBeLessThan(2);
  expect(health.width).toBeGreaterThan(skills.width * 0.45);
  expect(Math.abs(health.width - energy.width)).toBeLessThan(2);
  // Your effects sit over energy, not health.
  const effects = page.locator(".hud-bars > .effects-monitor");
  await expect(effects).toHaveCount(1);
  // The compass (#1056): top right, on ☰'s row, left of it (#4427).
  await expect(page.locator(".compass")).toBeVisible();
  const compass = await box(".compass");
  // ☰ alone while its list is closed (#3923).
  const controls = await box(".hud-controls");
  expect(Math.abs(compass.y - controls.y)).toBeLessThanOrEqual(2);
  expect(compass.x + compass.width).toBeLessThan(controls.x);
  expect(controls.x - (compass.x + compass.width)).toBeLessThan(12);
});

test("the compass, ☰, the top centre and the party window stay apart on a desktop (#4427)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await startSoloMatch(page);
  await expect(page.locator(".compass")).toBeVisible();
  const parts = [".compass", ".hud-controls", ".hud-top", ".party-window"];
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    const boxes = [];
    for (const part of parts) {
      const found = page.locator(part);
      // A 1v1 shows no party window unless the house hands out a pet.
      if (await found.isVisible()) {
        const box = await found.boundingBox();
        expect(box, `${part} has a box`).not.toBeNull();
        if (box !== null) {
          boxes.push({ part, box });
        }
      }
    }
    expect(boxes.length).toBeGreaterThanOrEqual(3);
    for (const [i, { part, box }] of boxes.entries()) {
      for (const other of boxes.slice(i + 1)) {
        const apart =
          box.x + box.width <= other.box.x ||
          other.box.x + other.box.width <= box.x ||
          box.y + box.height <= other.box.y ||
          other.box.y + other.box.height <= box.y;
        expect(apart, `${part} and ${other.part} at ${String(viewport.width)}`).toBe(true);
      }
    }
  }
});

test("hovering a slot shows its tooltip at the host's ranks, above the bar (#485)", async ({
  page,
}) => {
  await startSoloMatch(page);
  // Found by name: the bar shows the icon alone (#719).
  const slot = page.locator(".hud-skills").getByRole("button", { name: "Fireball", exact: true });
  await expect(slot.locator(".skill-icon")).toBeVisible();
  await expect(slot.locator(".hud-skill-name")).toHaveCount(0);
  await slot.hover();
  const tip = page.locator(".skill-tip:visible");
  // The tooltip leads with the icon, then the name and the cost.
  await expect(tip.locator(".tip-header .skill-icon")).toBeVisible();
  await expect(tip).toContainText("Fireball");
  await expect(tip).toContainText("cost");
  await expect(tip).toContainText("Fire Magic");
  // The Elementalist/Mesmer's Fire Magic 12, its minor rune and its
  // headgear, 14, as the host resolved it; a client describing the skill
  // without its ranks would say 7.
  await expect(tip).toContainText("Deals 105 fire damage");
  const tipBox = await tip.boundingBox();
  const slotBox = await slot.boundingBox();
  expect((tipBox?.y ?? Infinity) + (tipBox?.height ?? 0)).toBeLessThanOrEqual(slotBox?.y ?? 0);

  await page.mouse.move(5, 5);
  await expect(tip).toHaveCount(0);
});

test("#2012: in full screen, hovering a slot still shows its tooltip", async ({ page }) => {
  await startSoloMatch(page);
  await (await hudMenuRow(page, "fullscreen")).click();
  // The whole document, so the tooltip hung off <body> is in the top layer.
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true);
  await page.locator(".hud-skills").getByRole("button", { name: "Fireball", exact: true }).hover();
  const tip = page.locator(".skill-tip");
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("Fireball");
  // toBeVisible alone passed with the bug: only the fullscreen element's
  // subtree is drawn, and the tip was outside it.
  expect(await tip.evaluate((node) => document.fullscreenElement?.contains(node))).toBe(true);
});

test("M mutes and unmutes the combat sounds", async ({ page }) => {
  await startSoloMatch(page);
  // M mutes with ☰'s list closed, its row hidden (#3923).
  const mute = page.locator(".hud-mute");
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press(key("mute"));
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press(key("mute"));
  await expect(mute).toHaveAttribute("aria-pressed", "false");
});

test("holding a movement key moves the player on screen", async ({ page }) => {
  // Ember Pits breathes, and never settles unless motion is reduced.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await startSoloMatch(page);

  // A still frame first. If the arena animated on its own, this control
  // would make the test below meaningless — so it is asserted, not
  // assumed.
  const idleBefore = await arenaShot(page, canvas);
  await page.waitForTimeout(700);
  const idleAfter = await arenaShot(page, canvas);
  expect(idleAfter.equals(idleBefore), "the idle arena should not animate").toBe(true);

  await page.keyboard.down(key("move-up"));
  await page.waitForTimeout(700);
  await page.keyboard.up(key("move-up"));
  await page.waitForTimeout(300);

  const moved = await arenaShot(page, canvas);
  expect(moved.equals(idleAfter), "holding the up arrow should have moved the player").toBe(false);
});

test("a fresh player gets Classic: 1 casts slot 1 (#3134)", async ({ page }) => {
  await startSoloMatch(page);
  await expect(page.locator(".hud-skill-key").first()).toHaveText("1");
});

test("in VibeWars, the arrows move; A, once move-left, casts slot 5 and moves nobody (#302)", async ({
  page,
}) => {
  // Classic is the default (#3134): this is about the VibeWars layout, so pin it.
  await page.addInitScript(
    ({ key, vibewars }) => {
      localStorage.setItem(key, JSON.stringify(vibewars));
    },
    { key: `${STORAGE_NAMESPACE}.keymap`, vibewars: KEYMAP_PRESETS.vibewars },
  );
  await startSoloMatch(page);
  await expect(page.locator(".hud-skill-key").first()).toHaveText("Q");
  expect(key("skill-5", KEYMAP_PRESETS.vibewars)).toBe("KeyA");

  // Slot 5 is Armor of Earth, a self-cast enchantment. Held, A casts it
  // once, and the player stays where they are while it is held.
  await page.keyboard.down("a");
  await expect(
    page.getByRole("list", { name: "your effects" }).getByRole("listitem"),
  ).not.toHaveCount(0);
  const held = await stillCamera(page);
  await page.waitForTimeout(500);
  expect(await stillCamera(page), "A should not move the player").toBe(held);
  await page.keyboard.up("a");

  await page.keyboard.down(key("move-right", KEYMAP_PRESETS.vibewars));
  await page.waitForTimeout(500);
  await page.keyboard.up(key("move-right", KEYMAP_PRESETS.vibewars));
  expect(await stillCamera(page), "the right arrow should move").not.toBe(held);
});

test("closing the tab mid-match asks first, as Ctrl+W would (#302)", async ({ page }) => {
  await startSoloMatch(page);
  // A browser only asks a page the player has touched.
  await page.keyboard.press(key("move-right"));
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
});

test("releasing the movement key stops the player", async ({ page }) => {
  // Ember Pits breathes, and never settles unless motion is reduced.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await startSoloMatch(page);

  await page.keyboard.down(key("move-right"));
  await page.waitForTimeout(400);
  await page.keyboard.up(key("move-right"));
  // Give the stop intent time to reach the server and come back.
  await page.waitForTimeout(500);

  const stopped = await arenaShot(page, canvas);
  await page.waitForTimeout(700);
  const stillStopped = await arenaShot(page, canvas);

  expect(stillStopped.equals(stopped), "the player should stay put after key release").toBe(true);
});

test("activating a self-cast skill spends energy and applies its effect", async ({ page }) => {
  await startSoloMatch(page);

  // Slot 5 is a self-target enchantment, so it needs no target — which
  // makes it the one skill a solo player can honestly test.
  await expect(page.getByRole("list", { name: "your effects" }).getByRole("listitem")).toHaveCount(
    0,
  );
  const before = await readEnergy(page);

  await page.keyboard.press(key("skill-5"));

  // The enchantment appearing is the host's word that the cast
  // resolved; energy alone could just be a client-side guess. Named, so a
  // status decoded from the wrong index (#632) fails here.
  await expect(
    page.getByRole("list", { name: "your effects" }).getByRole("img", { name: "Armor Boost" }),
  ).toBeVisible();
  expect(await readEnergy(page)).toBeLessThan(before);
});

test("a skill the player cannot afford is refused rather than cast", async ({ page }) => {
  await startSoloMatch(page);

  // Spam the bar. Every rejection must be safe: no crash, and energy must
  // never go negative, whatever the client asks for.
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press(skillKey(i % 8));
  }
  await page.waitForTimeout(500);

  expect(await readEnergy(page)).toBeGreaterThanOrEqual(0);
  await expect(page.locator("#viewport canvas:not(.compass)")).toBeVisible();
});

test("a refused cast says why, briefly, above the skill bar", async ({ page }) => {
  await startSoloMatch(page);
  const message = page.locator(".hud-message");
  await expect(message).not.toHaveClass(/is-visible/);

  // Slot 5 is a self-cast enchantment with a 15 s recharge: once it has
  // landed, pressing it again is refused whoever else is in the room.
  // Before issue #51 this key press did nothing at all.
  await page.keyboard.press(key("skill-5"));
  await expect(
    page.getByRole("list", { name: "your effects" }).getByRole("listitem"),
  ).not.toHaveCount(0);
  await page.keyboard.press(key("skill-5"));

  // Text and visibility in one assertion: the message keeps its text after
  // it fades, so two checks can see the text and miss the 2 s it shows on
  // a slow runner (#4124).
  await expect(page.locator(".hud-message.is-visible")).toHaveText("That skill is recharging.");
  // Gone again on its own, so it never becomes clutter.
  await expect(message).not.toHaveClass(/is-visible/, { timeout: 4000 });
});

test("an enemy skill with nothing targeted targets the nearest enemy", async ({ page }) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const target = page.locator(".hud-target-text");
  await expect(target).toBeHidden();

  // Slot 1 is Fireball. Whether it is then in range or not, the target
  // stays picked.
  await page.keyboard.press(key("skill-1"));

  await expect(target).toBeVisible();
  await opponent.close();
});

/** A foe's health as the target frame's fill shows it, in percent, e.g. "85%" -> 85 (#484, #4629). */
async function readTargetHealth(page: Page): Promise<number> {
  const width = await page
    .locator(".hud-target-health .hud-bar-fill")
    .evaluate((fill) => (fill as HTMLElement).style.width);
  const match = /^([\d.]+)%$/.exec(width);
  expect(match, `could not read target health from ${JSON.stringify(width)}`).not.toBeNull();
  return Number(match?.[1] ?? NaN);
}

test("Space attacks the nearest enemy with the weapon, and moving stops it (#160)", async ({
  page,
}) => {
  // A lobby of two, for the reason the test above gives.
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  // The opponent comes most of the way, so the swing comes within the poll below.
  const coming = approach(opponent);
  const attacking = page.locator(".hud-attacking");
  await expect(attacking).toBeHidden();

  // Nothing targeted: Space picks the nearest enemy, as an enemy skill does.
  await page.keyboard.press(key("attack"));
  await expect(page.locator(".hud-target-text")).toBeVisible();
  await expect(attacking).toBeVisible();
  await expect(attacking).toHaveText("attacking");
  const before = await readTargetHealth(page);

  // The attacker walks into reach and swings; the target gets hurt.
  await expect.poll(() => readTargetHealth(page), { timeout: 30_000 }).toBeLessThan(before);
  await coming;

  await page.keyboard.press(key("move-up"));
  await expect(attacking).toBeHidden();
  await opponent.close();
});

/** Where `world` is on the match's canvas, through its camera (#440). */
async function matchPoint(
  page: Page,
  canvas: Locator,
  world: { readonly x: number; readonly y: number },
): Promise<{ x: number; y: number }> {
  return (await projection(page.locator("#viewport"), canvas)).onCanvas(world);
}

/** A page screenshot of the arena round `world`, `half` canvas px each way. */
async function spotShot(
  page: Page,
  canvas: Locator,
  world: { readonly x: number; readonly y: number },
  half = 20,
): Promise<Buffer> {
  const at = (await projection(page.locator("#viewport"), canvas)).onPage(world);
  return page.screenshot({
    clip: { x: at.x - half, y: at.y - half, width: 2 * half, height: 2 * half },
  });
}

test("clicking the ground walks there, round a wall, and stops (#310)", async ({ page }) => {
  // The match start and a dozen pixel samples ran 1.3 min on a loaded
  // runner, too close to even the file's budget (#3866).
  test.slow();
  // Ember Pits breathes, and never settles unless motion is reduced.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await startSoloMatch(page);
  // Behind the rock nearest the first spawn, on the line from the spawn through it.
  const spawn = spawnOf(0);
  const rock = rockNearSpawn();
  const goal = { x: spawn.x + (rock.x - spawn.x) * 1.3, y: spawn.y + (rock.y - spawn.y) * 1.3 };
  const empty = await spotShot(page, canvas, goal);

  await canvas.click({ position: await matchPoint(page, canvas, goal) });
  // The marker there fades in 0.4 s; the walk round the wall takes about 3 s.
  // One shot of a page the walk keeps busy has taken ~38 s on a
  // loaded software renderer, so each poll's window outlasts a slow sample (#3866).
  await page.waitForTimeout(600);
  await expect
    .poll(async () => (await spotShot(page, canvas, goal)).equals(empty), { timeout: 60_000 })
    .toBe(false);

  // Arrived, it stays. The view follows the walk (#721), so the spot
  // holds still only once the hero, and the camera with it, does.
  let there = await spotShot(page, canvas, goal);
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(700);
        const now = await spotShot(page, canvas, goal);
        const still = now.equals(there);
        there = now;
        return still;
      },
      { message: "the hero should stop there", intervals: [0], timeout: 60_000 },
    )
    .toBe(true);
});

test("clicking the ground keeps the target, and Space attacks it from there (#310)", async ({
  page,
}) => {
  // A lobby of two, for the reason the tests above give.
  const opponent = await page.context().newPage();
  const canvas = await startLobbyMatch(page, [opponent]);
  const target = page.locator(".hud-target-text");
  await page.keyboard.press("Tab");
  await expect(target).toBeVisible();
  const before = await readTargetHealth(page);
  // The opponent comes most of the way, so the swing comes within the poll below.
  const coming = approach(opponent);

  // Open ground south of the host's spawn, toward the lane. The click has
  // landed once the view, after the hero, heads south for it.
  const cameraY = async (): Promise<number> =>
    Number(((await page.locator("#viewport").getAttribute("data-camera")) ?? "").split(",")[1]);
  const from = await cameraY();
  await canvas.click({
    position: await matchPoint(page, canvas, { x: spawnOf(0).x, y: spawnOf(0).y + 200 }),
  });
  await expect.poll(cameraY, { timeout: 10_000 }).toBeGreaterThan(from + 30);
  await expect(target).toBeVisible();

  await page.keyboard.press(" ");
  await expect(page.locator(".hud-attacking")).toBeVisible();
  await expect.poll(() => readTargetHealth(page), { timeout: 30_000 }).toBeLessThan(before);
  await expect(target).toBeVisible();
  await coming;
  await opponent.close();
});

test("Esc cancels the attack; leaving the match is a button that asks first (#160)", async ({
  page,
}) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const attacking = page.locator(".hud-attacking");

  await page.keyboard.press(key("attack"));
  await expect(attacking).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(attacking).toBeHidden();
  // Esc no longer leaves: still in the match.
  await expect(page.locator(".hud-bar-health")).toBeVisible();

  const leave = await hudMenuRow(page, "leave");
  await leave.getByRole("button", { name: "leave match" }).click();
  await expect(leave).toContainText("leave?");
  await leave.getByRole("button", { name: "no" }).click();
  await expect(leave.getByRole("button", { name: "leave match" })).toBeVisible();

  await leave.getByRole("button", { name: "leave match" }).click();
  await leave.getByRole("button", { name: "yes" }).click();
  await expect(page.locator(".hud-bar-health")).toHaveCount(0);
  await opponent.close();
});

test("F10, Tab, Enter on yes leaves the match without a mouse (#221)", async ({ page }) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  // The HUD, which comes with the match view and its keys (#454: no "in match").
  await expect(page.locator(".hud-menu-toggle")).toBeVisible();
  const leave = page.locator(".hud-leave");

  await page.keyboard.press("F10");
  await expect(leave).toContainText("leave?");
  // Focus starts on "no", so a stray Enter would only close the question.
  await expect(leave.getByRole("button", { name: "no" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(leave.getByRole("button", { name: "yes" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".hud-bar-health")).toHaveCount(0);
  await opponent.close();
});

test("F10 then Esc says no, and the attack goes on (#221)", async ({ page }) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  // The HUD, which comes with the match view and its keys (#454: no "in match").
  await expect(page.locator(".hud-menu-toggle")).toBeVisible();
  const attacking = page.locator(".hud-attacking");
  const leave = page.locator(".hud-leave");

  await page.keyboard.press(key("attack"));
  await expect(attacking).toBeVisible();
  await page.keyboard.press("F10");
  await expect(leave).toContainText("leave?");
  // Asking, keys answer the question: Tab stays between yes and no.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(leave.getByRole("button", { name: "no" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(leave.getByRole("button", { name: "leave match (F10)" })).toBeVisible();
  await expect(page.locator(".hud-bar-health")).toBeVisible();
  // Esc answered the question; it did not also cancel the attack.
  await expect(attacking).toBeVisible();
  await opponent.close();
});

test("on a desktop the match's buttons are in ☰; F10 asks in it, M mutes without it (#3923)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const toggle = page.locator(".hud-menu-toggle");
  const menu = page.locator(".hud-menu");
  await expect(toggle).toBeVisible();
  await expect(menu).toBeHidden();

  // M mutes, and the list stays shut.
  const mute = page.locator(".hud-mute");
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press(key("mute"));
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await expect(menu).toBeHidden();

  // F10 opens the list and asks in Leave's row; F10 again stops asking.
  await page.keyboard.press("F10");
  await expect(menu).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(menu.locator(".hud-leave")).toContainText("leave?");
  await page.keyboard.press("F10");
  await expect(menu.getByRole("button", { name: "leave match (F10)" })).toBeVisible();

  // Esc puts the list away, and does not also cancel the attack.
  const attacking = page.locator(".hud-attacking");
  await page.keyboard.press(key("attack"));
  await expect(attacking).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(attacking).toBeVisible();
  await opponent.close();
});

test("Tab targets the nearest enemy (#55)", async ({ page }) => {
  // A lobby of two, for the reason the test above gives.
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const target = page.locator(".hud-target-text");
  await expect(target).toBeHidden();

  await page.keyboard.press("Tab");
  await expect(target).toBeVisible();
  // The browser kept its focus where it was: Tab is the game's now.
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  // Nothing running, so Esc lets the target go (#1151): the frame and the
  // ring both, one round trip later (#4413).
  const ring = page.locator("#viewport");
  await expect(ring).toHaveAttribute("data-target", /^\S+$/);
  await page.keyboard.press("Escape");
  await expect(target).toBeHidden({ timeout: 2000 });
  await expect(ring).toHaveAttribute("data-target", "", { timeout: 2000 });
  await page.keyboard.press("Tab");
  await expect(target).toBeVisible();

  // Cleared again when the target leaves.
  await leaveMatch(opponent);
  await expect(target).toBeHidden();
  await opponent.close();
});

test("a recharging skill shows the clock-wipe and the seconds left, then clears (#152)", async ({
  page,
}) => {
  await startSoloMatch(page);

  // Slot 5 is Armor of Earth: self-cast, so it needs no
  // target, and it recharges in 15 s.
  await page.keyboard.press(key("skill-5"));
  const slot = page.locator(".hud-skill").nth(4);
  const overlay = slot.locator(".recharge-overlay");
  await expect(overlay).toHaveCount(1);
  expect(Number(await overlay.locator(".recharge-seconds").textContent())).toBeGreaterThan(0);
  const recharge = await overlay.evaluate((node) => node.style.getPropertyValue("--recharge"));
  expect(Number(recharge)).toBeGreaterThan(0);
  // No other slot started recharging.
  await expect(page.locator(".hud-skill .recharge-overlay")).toHaveCount(1);

  await expect(overlay).toHaveCount(0, { timeout: 20_000 });
});

test("a match whose host goes returns to the menu and says why (#195)", async ({ page }) => {
  // The guest's side: the host's page closes mid-match, which ends the
  // match and the lobby with it (#403).
  const host = await page.context().newPage();
  await startLobbyMatch(host, [page]);
  const canvas = page.locator("#viewport canvas:not(.compass)");

  // A navigation fires pagehide, as a closed tab does in a browser; Playwright's
  // page.close() does not run unload handlers, so it skips it (#1085).
  await host.goto("about:blank");

  const notice = page.getByText("The host closed the lobby.");
  await expect(notice).toBeVisible();
  await expect(page.locator(".mode-rail")).toBeVisible();
  await expect(canvas).toBeHidden();

  // A new match works, and the notice is gone with the menu. From the
  // menu on show: the starter is already picked, and bringing it again
  // would save a second one.
  await startMatchFromMenu(page);
  await expect(notice).toHaveCount(0);
  await host.close();
});

test("the target panel shows the target's professions before its name (#281)", async ({ page }) => {
  // The opponent plays the Elementalist/Mesmer starter build.
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const glyph = page.locator(".hud-target-professions .profession-glyph");
  const icons = page.locator(".hud-target-professions img");
  await expect(glyph).toHaveCount(0);
  await expect(icons).toHaveCount(0);

  await page.keyboard.press("Tab");
  await expect(page.locator(".hud-target-text")).toBeVisible();
  // One glyph, the primary's in the secondary's colour (#4520), then the
  // weapon it carries (#419).
  await expect(glyph).toHaveCount(1);
  await expect(glyph).toHaveAttribute("aria-label", "Elementalist / Mesmer");
  await expect(glyph).toHaveAttribute("style", /icons\/profession\/elementalist\.svg/);
  await expect(icons).toHaveCount(1);
  await expect(icons).toHaveAttribute("src", /icons\/weapon\/[a-z-]+\.svg$/);

  // Gone with the target, when it leaves.
  await leaveMatch(opponent);
  await expect(glyph).toHaveCount(0);
  await expect(icons).toHaveCount(0);
  await opponent.close();
});

test("at the arena's bottom edge, an RMB drag down looks past it, and springs back (#721)", async ({
  page,
}) => {
  await page.goto("./");
  await hostLobby(page);
  await expect(page.locator(".lobby-map select")).toHaveValue("ember-pits");
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  // Any character will do: the house team's one seat (#1525).
  await playHouseTeams([page]);
  const stage = page.locator("#viewport");
  const canvas = page.locator("#viewport canvas:not(.compass)");
  const box = await canvas.boundingBox();
  if (box === null) {
    throw new Error("the arena canvas has no box");
  }

  // Over the canvas, for the wheel.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (const _ of [1, 2]) {
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, -100);
  }
  await expect(stage).toHaveAttribute("data-zoom-step", "Close");

  // Down until the camera stops: you are at the bottom wall.
  await page.keyboard.down(key("move-down"));
  let last = "";
  await expect
    .poll(
      async () => {
        const now = (await stage.getAttribute("data-camera")) ?? "";
        const stopped = now === last;
        last = now;
        return stopped;
      },
      { intervals: [500], timeout: 15_000 },
    )
    .toBe(true);
  await page.keyboard.up(key("move-down"));

  const cameraY = async (): Promise<number> =>
    Number(((await stage.getAttribute("data-camera")) ?? "").split(",")[1]);
  const { zoom } = await projection(stage, canvas);
  const atWall = await cameraY();

  // Not clamped to the map: the view centre goes below the arena, 200 px on.
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(centre.x, centre.y - 200);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(centre.x, centre.y - 100, { steps: 5 });
  await page.mouse.move(centre.x, centre.y, { steps: 5 });
  const panned = atWall + 200 / zoom;
  await expect.poll(cameraY).toBeGreaterThan(panned - 3);
  expect(await cameraY()).toBeLessThan(panned + 3);
  // Below the arena's edge under you: a roughened edge (#4303) is ragged, so not its lowest point.
  const atX = Number(((await stage.getAttribute("data-camera")) ?? "").split(",")[0]);
  const outline = ARENA.bounds.outline;
  const edgeBelow = Math.max(
    ...outline.flatMap((a, at) => {
      const b = outline[(at + 1) % outline.length] ?? a;
      return (a.x - atX) * (b.x - atX) <= 0 && a.x !== b.x
        ? [a.y + ((atX - a.x) / (b.x - a.x)) * (b.y - a.y)]
        : [];
    }),
  );
  expect(panned).toBeGreaterThan(edgeBelow);

  // Let go: the view is on you again. RETURN_RATE (7/s)
  // brings it within 3 px in about 0.65 s; a loaded runner needs more than
  // 1 s to see it, and a pan that never returns still fails at 2 s (#876).
  await page.mouse.up({ button: "right" });
  await expect.poll(cameraY, { timeout: 2_000 }).toBeLessThan(atWall + 3);
  expect(await cameraY()).toBeGreaterThan(atWall - 3);
});

test("the target frame shows the target's health and the skill it casts, filling, then clears (#484)", async ({
  page,
}) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent], "Ranger/Mesmer");
  const health = page.locator(".hud-target-health");
  const cast = page.locator(".hud-target-cast");
  await expect(health).toBeHidden();
  await expect(cast).toBeHidden();

  // A foe at full health: a full bar with its name in it, and no number (#4629).
  await page.keyboard.press("Tab");
  await expect(health.locator(".hud-bar-fill")).toHaveAttribute("style", /width: 100%/);
  await expect(health.locator(".hud-target-text")).not.toBeEmpty();
  await expect(health).not.toContainText("%");
  await expect(cast).toBeHidden();

  // The 3 s cast can end before a slow runner reads the bar twice: keep
  // every width the fill takes, in the page, from before it starts.
  const fill = cast.locator(".hud-target-cast-fill");
  await fill.evaluate((node) => {
    const widths: number[] = [];
    new MutationObserver(() => {
      widths.push(parseFloat(node.style.width));
    }).observe(node, { attributes: true, attributeFilter: ["style"] });
    Object.assign(window, { castWidths: widths });
  });
  const widths = (): Promise<readonly number[]> =>
    page.evaluate(() => (window as unknown as { castWidths: readonly number[] }).castWidths);

  // Troll Unguent: a 3 s self cast, so it needs no target.
  await opponent.keyboard.press(starterKey("Ranger/Mesmer", "ranger.troll-unguent"));
  await expect(cast).toBeVisible();
  await expect(cast.locator(".hud-target-cast-name")).toHaveText("Troll Unguent");
  await expect(cast.locator(".skill-type-badge")).toHaveCount(1);
  // It fills: at least two widths short of full, rising.
  await expect
    .poll(async () => new Set((await widths()).filter((w) => w > 0 && w < 100)).size)
    .toBeGreaterThanOrEqual(2);
  const seen = await widths();
  expect(seen).toEqual([...seen].sort((a, b) => a - b));

  // The frame it ends, the row clears.
  await expect(cast).toBeHidden({ timeout: 5_000 });
  await opponent.close();
});

test("dead in Kill Count, you read when you are back, counting down, until you are (#3367)", async ({
  page,
}) => {
  // The starter build's spells take up to 90 s to kill a foe who stands
  // still on a loaded runner; then 8 s of respawn to read.
  test.setTimeout(150_000);
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const respawn = page.locator(".hud-respawn");
  await expect(respawn).toBeHidden();
  // The kill can take most of the 8 s to be seen on a loaded runner (#3423):
  // keep every text the line takes, in the page, from before the death
  // until it first hides again: a second death is not this one's count.
  await respawn.evaluate((node) => {
    const record = { texts: [] as string[], back: false };
    const observer = new MutationObserver(() => {
      if (node.hasAttribute("hidden")) {
        if (record.texts.length > 0) {
          record.back = true;
          observer.disconnect();
        }
        return;
      }
      const text = node.textContent;
      if (record.texts.at(-1) !== text) {
        record.texts.push(text);
      }
    });
    observer.observe(node, {
      attributes: true,
      attributeFilter: ["hidden"],
      childList: true,
      characterData: true,
      subtree: true,
    });
    Object.assign(window, { respawnRecord: record });
  });
  const recorded = (): Promise<{ readonly texts: readonly string[]; readonly back: boolean }> =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            respawnRecord: { readonly texts: readonly string[]; readonly back: boolean };
          }
        ).respawnRecord,
    );
  const counts = async (): Promise<readonly number[]> =>
    (await recorded()).texts.flatMap((text) => {
      const count = /^Back in (\d)$/.exec(text)?.[1];
      return count === undefined ? [] : [Number(count)];
    });
  // The opponent burns the host down, who stands still; the starter's
  // spells, as in Random Arena's fight.
  await opponent.keyboard.press(key("target-next"));
  await opponent.keyboard.press(key("attack"));
  const skills = [
    "elementalist.glyph-of-lesser-energy",
    "elementalist.fireball",
    "elementalist.chain-lightning",
    "elementalist.lightning-orb",
  ];
  await expect(async () => {
    for (const skill of skills) {
      await opponent.keyboard.press(starterKey("Elementalist/Mesmer", skill));
    }
    await expect(respawn).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 90_000 });
  // Ember Pits' 8 s, whole seconds down; never a foe's count. However late
  // it is read, the record holds every second the line showed. A starved
  // page can skip a second, so they only fall, never by a fixed step.
  await expect.poll(async () => (await recorded()).back, { timeout: 12_000 }).toBe(true);
  const seen = await counts();
  expect(seen.length).toBeGreaterThanOrEqual(2);
  for (const count of seen) {
    expect(count).toBeGreaterThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(8);
  }
  for (const [at, count] of seen.slice(1).entries()) {
    expect(count).toBeLessThan(seen[at] ?? 0);
  }
  await expect(opponent.locator(".hud-respawn")).toBeHidden();
  // Back on its feet, the line goes.
  await expect(respawn).toBeHidden({ timeout: 10_000 });
  await opponent.close();
});

test("the HUD's energy bar shows its regeneration as arrows (#504)", async ({ page }) => {
  await startSoloMatch(page);
  // The Elementalist/Mesmer starter build: an Elementalist's 4 pips.
  await expect(page.locator(".hud-bar-energy .vital-pips")).toHaveText("››››");
  await expect(page.locator(".hud-bar-health .vital-pips")).toBeHidden();
});

test("an RMB drag pans; a left click then walks to the panned point; letting go comes back (#442)", async ({
  page,
}) => {
  // Narrow and tall, so the arena is wider than the view and the pan has
  // room: every arena today fits a 16:9 window's view across.
  await page.setViewportSize({ width: 600, height: 900 });
  const canvas = await startSoloMatch(page);
  const stage = page.locator("#viewport");
  const box = await canvas.boundingBox();
  if (box === null) {
    throw new Error("the arena canvas has no box");
  }
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const cameraX = async (): Promise<number> =>
    Number(((await stage.getAttribute("data-camera")) ?? "").split(",")[0]);

  // A click walks right from the first spawn along its row, which is open to
  // well past the goal below, and near enough the centre to be on screen.
  const spawn = spawnOf(0);
  const middle = (await projection(stage, canvas)).onPage({ x: spawn.x + 220, y: spawn.y });
  await page.mouse.click(middle.x, middle.y);
  // Over the canvas, for the wheel; then Close.
  await page.mouse.move(centre.x, centre.y);
  for (const _ of [1, 2]) {
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, -100);
  }
  await expect(stage).toHaveAttribute("data-zoom-step", "Close");
  await expect.poll(cameraX, { timeout: 15_000 }).toBeGreaterThan(spawn.x + 190);
  // Both: the view still eases to Close after the camera has stopped, and every leg below uses zoom.
  let last = "";
  await expect
    .poll(
      async () => {
        const now = `${String(await cameraX())} ${String(await stage.getAttribute("data-zoom"))}`;
        const settled = now === last;
        last = now;
        return settled;
      },
      { intervals: [300] },
    )
    .toBe(true);
  const { zoom } = await projection(stage, canvas);
  const before = await cameraX();

  // Hold RMB and drag 100 px right: the view looks right by 100 px.
  await page.mouse.down({ button: "right" });
  await page.mouse.move(centre.x + 50, centre.y, { steps: 5 });
  await page.mouse.move(centre.x + 100, centre.y, { steps: 5 });
  const panned = before + 100 / zoom;
  await expect.poll(cameraX).toBeGreaterThan(panned - 3);
  expect(await cameraX()).toBeLessThan(panned + 3);

  // RMB still held, a left click walks to the point under the pointer,
  // 100 px right of the panned centre; the view keeps its offset from you.
  const goal = panned + 100 / zoom;
  await page.mouse.down({ button: "left" });
  await page.mouse.up({ button: "left" });
  await expect.poll(cameraX, { timeout: 10_000 }).toBeGreaterThan(goal + 100 / zoom - 3);

  // Let go, the pointer back at the centre: the view comes home to you, at the goal. The rate
  // is pinned by camera-rig.test.ts; a pan that never returns still fails at this deadline.
  await page.mouse.up({ button: "right" });
  await page.mouse.move(centre.x, centre.y);
  await expect.poll(cameraX, { timeout: 5_000 }).toBeLessThan(goal + 5);
  expect(await cameraX()).toBeGreaterThan(goal - 5);
});

test("a wheel click on a foe calls it for your team, and the other team never sees it (#443)", async ({
  page,
}) => {
  const opponent = await page.context().newPage();
  const canvas = await startLobbyMatch(page, [opponent]);
  const stage = page.locator("#viewport");
  await expect(stage).toHaveAttribute("data-called", "");

  // The opponent stands on its spawn, across the map. The host's attack
  // walks it there by the server's pathing, so no view steers it, and
  // stops it within a long bow's reach, well inside its view (#2550).
  await page.keyboard.press(key("attack"));
  const foeAt = spawnOf(1);
  const cameraX = async (): Promise<number> =>
    Number(((await stage.getAttribute("data-camera")) ?? "").split(",")[0]);
  await expect
    .poll(cameraX, { message: "the host should walk to the opponent", timeout: 40_000 })
    .toBeGreaterThan(foeAt.x - 600);
  await viewStopsNear(page, foeAt, 600, "the host should stop by the opponent");
  const foe = (await projection(stage, canvas)).onPage(foeAt);
  await page.mouse.click(foe.x, foe.y, { button: "middle" });
  await expect(stage).toHaveAttribute("data-called", /^\S+$/);
  // The called side hears nothing of it.
  await page.waitForTimeout(500);
  await expect(opponent.locator("#viewport")).toHaveAttribute("data-called", "");
  await opponent.close();
});

test("a click on the target bar calls your target for your team (#2737)", async ({ page }) => {
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  const stage = page.locator("#viewport");
  await expect(stage).toHaveAttribute("data-called", "");

  // Attack targets the opponent; the bar then holds a foe a click calls.
  await page.keyboard.press(key("attack"));
  const bar = page.locator(".hud-target.is-callable");
  await expect(bar).toBeVisible();
  await bar.click();
  await expect(stage).toHaveAttribute("data-called", /^\S+$/);
  await page.waitForTimeout(500);
  await expect(opponent.locator("#viewport")).toHaveAttribute("data-called", "");
  await opponent.close();
});

test("a click on the compass pings, and a drag on it draws a line gone by 4 s later (#2391)", async ({
  page,
}) => {
  await startSoloMatch(page);
  const stage = page.locator("#viewport");
  const compass = await page.locator(".compass").boundingBox();
  if (compass === null) {
    throw new Error("no compass");
  }
  const x = compass.x + compass.width / 2;
  const y = compass.y + compass.height / 2;
  await expect(stage).toHaveAttribute("data-calls", "0/0");

  await page.mouse.click(x + 20, y - 10);
  await expect(stage).toHaveAttribute("data-calls", /^1\//);

  await page.mouse.move(x - 40, y);
  await page.mouse.down();
  for (let step = 1; step <= 8; step += 1) {
    await page.mouse.move(x - 40 + step * 10, y + step * 3, { steps: 2 });
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-calls", /\/[1-9]\d*$/);
  await expect(stage).toHaveAttribute("data-calls", /\/0$/, { timeout: 8_000 });
});

test("⚙ opens Options over the match: Esc closes it, and the attack and the match go on (#454)", async ({
  page,
}) => {
  // A lobby of two, so there is an attack to keep going.
  const opponent = await page.context().newPage();
  await startLobbyMatch(page, [opponent]);
  // The top bar gives the match its height; the HUD has its buttons.
  await expect(page.locator("#topbar")).toBeHidden();
  const attacking = page.locator(".hud-attacking");
  await page.keyboard.press(key("attack"));
  await expect(attacking).toBeVisible();

  const clock = page.locator(".hud-scoreboard");
  const before = (await clock.textContent()) ?? "";
  await (await hudMenuRow(page, "options")).click();
  const options = page.getByRole("dialog", { name: "Options" });
  await expect(options).toBeVisible();
  // Not paused: the clock runs under it.
  await expect(clock).not.toHaveText(before);
  // Its keys are its own: F10 asks nothing beneath it.
  await page.keyboard.press("F10");
  await expect(page.locator(".hud-leave").getByRole("button", { name: "yes" })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(options).toHaveCount(0);
  // Esc closed Options; it did not also cancel the attack. Wait for the
  // clock to move, so snapshots after the Esc have arrived from the host.
  const afterEsc = (await clock.textContent()) ?? "";
  await expect(clock).not.toHaveText(afterEsc);
  await expect(attacking).toBeVisible();
  // Its row went with ☰'s list, so focus goes back to ☰ (#3923).
  await expect(page.locator(".hud-menu-toggle")).toBeFocused();
  await opponent.close();
});
