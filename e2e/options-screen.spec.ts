import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  DEFAULT_KEYMAP,
  codeLabel,
  presetOf,
  type KeyAction,
} from "../apps/web/src/input/keymap.js";
import { openLibraryGroup } from "./helpers/library.js";
import { openRail } from "./helpers/menu.js";
import {
  OVERLAY_VIEWPORTS,
  clickTopbarIcon,
  expectCloseAtTopRight,
  expectOnlyThePageScrolls,
  optionsEntry,
} from "./helpers/overlay.js";
import { chooseProfession } from "./helpers/professions.js";
import { key } from "./keys.js";

/**
 * The Options screen (#423) and its Controls section (#309): what only a
 * browser can tell is that a key bound there is the key the Training Ground
 * casts with, and that it is still bound after a reload.
 */

const WIDE = { width: 1500, height: 950 };

/** What the Controls table shows for `action`'s default key. */
const label = (action: KeyAction): string => codeLabel(key(action));

const cell = (page: Page, action: string, index = 0): Locator =>
  page.locator(`.key-cell[data-action="${action}"][data-index="${String(index)}"]`);

async function openKeys(page: Page): Promise<void> {
  await page.locator(".topbar-options").click();
  await expect(page.locator(".options-screen")).toBeVisible();
  // Options opens on its first section, Player (#1513).
  await optionsEntry(page, "controls").click();
  // Narrow, the list is hidden once a section is drilled into (#4216).
  await expect(page.locator('.flyout-rail-entry[data-id="controls"]')).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.locator(".keys-screen")).toBeVisible();
}

test("(1) Skill 1 bound to Z in Controls casts on Z, not its default key, and survives a reload", async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  await page.goto("./");
  await openKeys(page);
  await expect(page.locator(".keys-preset")).toHaveValue(String(presetOf(DEFAULT_KEYMAP)));
  await expect(cell(page, "skill-1")).toHaveText(label("skill-1"));

  await cell(page, "skill-1").click();
  await expect(cell(page, "skill-1")).toHaveText("press a key...");
  await page.keyboard.press("z");
  await expect(cell(page, "skill-1")).toHaveText("Z");
  await expect(page.locator(".keys-preset")).toHaveValue("custom");

  // Esc outside a capture is the way back.
  await page.keyboard.press("Escape");
  await expect(page.locator(".options-screen")).toHaveCount(0);

  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "new character" }).click();
  await chooseProfession(page, "primary", "elementalist");
  await openLibraryGroup(page, "Fire Magic");
  await page.locator(".skill-box", { hasText: "Fireball" }).locator(".skill-box-equip").click();
  await expect(page.locator(".training-skill").first()).toHaveText("Z");
  await expect(page.locator(".training-skill").first()).toHaveAccessibleName("Fireball");
  await page.locator(".training-stage").click({ position: { x: 12, y: 12 } });
  await expect(page.locator(".training")).toHaveClass(/is-armed/);

  // The default key is nobody's now. Fireball is a 1 s cast; were it still
  // Skill 1, its hit would be in the log well inside this wait.
  await page.keyboard.press(key("skill-1"));
  await page.waitForTimeout(2500);
  await expect(page.locator(".training-log-row", { hasText: "Fireball" })).toHaveCount(0);

  await page.keyboard.press("z");
  await expect(page.locator('.training-log-row[data-tone="damage"]').first()).toContainText(
    "Fireball",
  );

  await page.reload();
  await openKeys(page);
  await expect(cell(page, "skill-1")).toHaveText("Z");
});

test("(1b) Skill 1 bound to Shift+X in Controls casts on Shift+X, and plain X casts nothing (#4183)", async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  await page.goto("./");
  await openKeys(page);
  await cell(page, "skill-1").click();
  await page.keyboard.down("Shift");
  await expect(cell(page, "skill-1")).toHaveText("Shift + …");
  await page.keyboard.press("KeyX");
  await page.keyboard.up("Shift");
  await expect(cell(page, "skill-1")).toHaveText("Shift + X");
  await page.keyboard.press("Escape");
  await expect(page.locator(".options-screen")).toHaveCount(0);

  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "new character" }).click();
  await chooseProfession(page, "primary", "elementalist");
  await openLibraryGroup(page, "Fire Magic");
  await page.locator(".skill-box", { hasText: "Fireball" }).locator(".skill-box-equip").click();
  // The slot's badge is the compact label, as the HUD's.
  await expect(page.locator(".training-skill").first()).toHaveText("⇧X");
  await page.locator(".training-stage").click({ position: { x: 12, y: 12 } });
  await expect(page.locator(".training")).toHaveClass(/is-armed/);

  // Fireball is a 1 s cast; were X Skill 1, its hit would be in the log
  // well inside this wait.
  await page.keyboard.press("KeyX");
  await page.waitForTimeout(2500);
  await expect(page.locator(".training-log-row", { hasText: "Fireball" })).toHaveCount(0);

  await page.keyboard.press("Shift+KeyX");
  await expect(page.locator('.training-log-row[data-tone="damage"]').first()).toContainText(
    "Fireball",
  );
});

test("(2) taking a key from another action empties its cell and says so", async ({ page }) => {
  await page.goto("./");
  await openKeys(page);
  await cell(page, "skill-2").click();
  await page.keyboard.press(key("skill-1"));
  await expect(cell(page, "skill-2")).toHaveText(label("skill-1"));
  await expect(cell(page, "skill-1")).toHaveText("-");
  await expect(cell(page, "skill-1")).toHaveClass(/is-flashing/);
  await expect(page.locator(".keys-line")).toHaveText(
    `${label("skill-1")} was Skill 1; Skill 1 now has no key.`,
  );
  await expect(page.locator('tr:has(.key-cell[data-action="skill-1"]) .keys-warning')).toHaveText(
    "no key",
  );

  // Esc in a capture cancels it, and stays on the screen.
  await cell(page, "skill-3").click();
  await page.keyboard.press("Escape");
  await expect(cell(page, "skill-3")).toHaveText(label("skill-3"));
  await expect(page.locator(".keys-screen")).toBeVisible();

  // The Preset list is the way back to a preset; there is no reset button (#3631).
  await expect(page.locator(".keys-preset")).toHaveValue("custom");
  await expect(page.getByRole("button", { name: /reset/i })).toHaveCount(0);
  await page.locator(".keys-preset").selectOption("vibewars");
  await expect(cell(page, "skill-1")).toHaveText("Q");
  await expect(page.locator(".keys-preset")).toHaveValue("vibewars");
});

test("(3) Space binds and stays bound: its keyup does not click the cell again", async ({
  page,
}) => {
  await page.goto("./");
  await openKeys(page);
  await cell(page, "mute").click();
  await page.keyboard.press("Space");
  await expect(cell(page, "mute")).toHaveText("Space");
  await expect(page.locator(".key-cell.is-capturing")).toHaveCount(0);
  await expect(cell(page, "attack")).toHaveText("-");
});

test("Previous target sits under Next target as Shift + its key, in Next target's columns (#3630)", async ({
  page,
}) => {
  await page.setViewportSize(WIDE);
  await page.goto("./");
  await openKeys(page);
  const next = page.locator('tr:has(.key-cell[data-action="target-next"])');
  const previous = next.locator("xpath=following-sibling::tr[1]");
  await expect(previous.locator(".keys-action")).toHaveText("Previous target");
  await expect(previous.locator(".key-cell").first()).toHaveText(`Shift + ${label("target-next")}`);
  // One key on Next target: the second cell is blank, not an empty box.
  await expect(previous.locator(".key-cell").nth(1)).toBeHidden();

  await cell(page, "target-next", 1).click();
  await page.keyboard.press("x");
  await expect(previous.locator(".key-cell").nth(1)).toHaveText("Shift + X");
  // Each under its own Next target cell, and the row no taller than its neighbour.
  for (const index of [0, 1]) {
    const above = await cell(page, "target-next", index).boundingBox();
    const below = await previous.locator(".key-cell").nth(index).boundingBox();
    expect(Math.abs((below?.x ?? 0) - (above?.x ?? -100))).toBeLessThan(2);
  }
  const nextBox = await next.boundingBox();
  const previousBox = await previous.boundingBox();
  expect(previousBox?.height ?? 0).toBeLessThanOrEqual((nextBox?.height ?? 0) + 1);
});

test("(4) Back leaves Options for the menu; on a narrow screen a section is drilled into from the list (#4216)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await page.goto("./");
  // On a phone the menu's join controls and the global icons fold into ⋯ (#1272, #2053).
  await page.locator("#topbar .topbar-more").click();
  await openKeys(page);
  // Drilled in: the list gives way to the section, under a back arrow and its title.
  await expect(optionsEntry(page, "controls")).toBeHidden();
  await expect(page.locator(".flyout-rail-title")).toHaveText("controls");
  await expect(page.locator(".flyout-rail-title")).toBeFocused();
  await page.getByRole("button", { name: "Back to the list", exact: true }).click();
  await expect(page.locator(".keys-screen")).toBeHidden();
  await expect(optionsEntry(page, "controls")).toBeFocused();

  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator(".options-screen")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "VibeWars" })).toBeVisible();
});

test("Controls scrolls in its pane; the section list stays in view, as Help's (#4441)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("./");
  await openKeys(page);
  await expectOnlyThePageScrolls(page.locator(".options-window"), page.locator(".options-pane"));
});

test("the top bar's ⚙ opens Options over the screen; Esc closes it and leaves the screen as it was (#454)", async ({
  page,
}) => {
  await page.goto("./");
  await openRail(page, "Team Builder");
  await page.getByRole("button", { name: "new team" }).click();
  const teamName = page.locator("#topbar").getByRole("textbox", { name: "team name", exact: true });
  await expect(teamName).toBeVisible();

  await page.locator("#topbar").getByRole("button", { name: "Options" }).click();
  const options = page.getByRole("dialog", { name: "Options" });
  await expect(options).toBeVisible();
  // Esc is the overlay's: it closes, and the team editor does not also go back.
  await page.keyboard.press("Escape");
  await expect(options).toHaveCount(0);
  await expect(teamName).toBeVisible();

  // Its × does the same; then Esc is the screen's again.
  await page.locator("#topbar").getByRole("button", { name: "Options" }).click();
  // The × is the window's own, at its top right (#2381).
  await options.getByRole("button", { name: "Close", exact: true }).click();
  await expect(options).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(teamName).toHaveCount(0);
});

for (const viewport of OVERLAY_VIEWPORTS) {
  test(`Options' × sits at its own top right at ${String(viewport.width)} px; it and Esc close it (#2381)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("./");
    const options = page.getByRole("dialog", { name: "Options" });

    await clickTopbarIcon(page, ".topbar-options");
    const close = await expectCloseAtTopRight(page, options);
    await close.click();
    await expect(options).toHaveCount(0);

    await clickTopbarIcon(page, ".topbar-options");
    await expect(options).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(options).toHaveCount(0);
  });
}

for (const viewport of OVERLAY_VIEWPORTS) {
  test(`Options is a window under the bar at ${String(viewport.width)} px, the screen still there behind it (#2386)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("./");
    const options = page.getByRole("dialog", { name: "Options" });
    await clickTopbarIcon(page, ".topbar-options");
    await expect(options).toBeVisible();
    await expect(options).not.toHaveAttribute("aria-modal", /.*/);

    const bar = await page.locator("#topbar").boundingBox();
    const box = await options.boundingBox();
    expect(bar).not.toBeNull();
    expect(box).not.toBeNull();
    if (bar !== null && box !== null) {
      expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    }
    // No backdrop: the menu behind it shows, and a press on it closes Options.
    const heading = page.getByRole("heading", { name: "VibeWars" });
    await expect(heading).toBeVisible();
    await heading.click();
    await expect(options).toHaveCount(0);
  });
}

test("⚙ toggles Options; Esc, × and a press outside give the focus back to ⚙ (#2386)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("./");
  const gear = page.locator("#topbar .topbar-options");
  const options = page.getByRole("dialog", { name: "Options" });

  await gear.click();
  await expect(options).toBeVisible();
  await expect(gear).toHaveAttribute("aria-expanded", "true");
  await expect(optionsEntry(page, "player")).toBeFocused();
  await gear.click();
  await expect(options).toHaveCount(0);
  await expect(gear).toBeFocused();

  for (const shut of [
    () => page.keyboard.press("Escape"),
    () => options.getByRole("button", { name: "Close", exact: true }).click(),
    () => page.getByRole("heading", { name: "VibeWars" }).click(),
  ]) {
    await gear.click();
    await expect(options).toBeVisible();
    await shut();
    await expect(options).toHaveCount(0);
    await expect(gear).toHaveAttribute("aria-expanded", "false");
  }
  // The press outside is the player's to place; the others hand ⚙ the focus.
  await gear.click();
  await page.keyboard.press("Escape");
  await expect(gear).toBeFocused();
});

test("closing Options leaves the menu as it was, and a press outside lands where it was pressed (#2386)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("./");
  await openRail(page, "Random Arena");
  const options = page.getByRole("dialog", { name: "Options" });
  const menu = page.locator(".screen-rail");
  await menu.evaluate((element) => {
    element.setAttribute("data-e2e-kept", "");
  });

  // No cape changed: the menu is not drawn again under it.
  await clickTopbarIcon(page, ".topbar-options");
  await expect(options).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(options).toHaveCount(0);
  await expect(page.locator(".screen-rail[data-e2e-kept]")).toHaveCount(1);

  // A human's press, its release a moment after: it closes Options and
  // still opens the entry pressed.
  await clickTopbarIcon(page, ".topbar-options");
  await expect(options).toBeVisible();
  const team = page.locator(".mode-rail").getByRole("button", { name: "Team Arena", exact: true });
  await team.click({ delay: 150 });
  await expect(options).toHaveCount(0);
  // Team Arena opens its party's vote at once (#4812).
  await expect(page.locator(".team-lobby-stage")).toHaveText("Choose a team build");
});

test("a key still being rebound keeps Options open through a press outside; Esc cancels only it (#2386)", async ({
  page,
}) => {
  await page.goto("./");
  await openKeys(page);
  await cell(page, "skill-1").click();
  await expect(cell(page, "skill-1")).toHaveText("press a key...");
  await page.getByRole("heading", { name: "VibeWars" }).click();
  await expect(page.locator(".options-screen")).toBeVisible();
  await cell(page, "skill-1").focus();
  await page.keyboard.press("Escape");
  await expect(cell(page, "skill-1")).toHaveText(label("skill-1"));
  await expect(page.locator(".options-screen")).toBeVisible();
});

test("Options and the Lobby window shut each other: one top-bar window at a time (#2386)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("./");
  const options = page.getByRole("dialog", { name: "Options" });
  const lobby = page.locator("#topbar .lobby-window");
  await page.locator("#topbar .topbar-options").click();
  await expect(options).toBeVisible();
  await page.locator("#topbar .topbar-lobby-button").click();
  await expect(lobby).toBeVisible();
  await expect(options).toHaveCount(0);
  await page.locator("#topbar .topbar-options").click();
  await expect(options).toBeVisible();
  await expect(lobby).toHaveCount(0);
});

for (const width of [320, 360]) {
  test(`the emblem editor fits a ${String(width)} px phone: no sideways scroll, preview, Mirror, the colours and Start from in the pane (#3555, #3628)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./");
    await page.locator("#topbar .topbar-more").click();
    await page.locator("#topbar .topbar-options").click();
    await expect(page.locator(".options-screen")).toBeVisible();
    // Narrow, Options opens on its list (#4216).
    await optionsEntry(page, "player").click();
    // The cape designer, its emblem editor always open (#3628), shows once there is a guild tag.
    await page.getByRole("textbox", { name: "Guild tag", exact: true }).fill("VW");
    const pane = page.locator(".options-pane");
    await expect(page.locator(".emblem-editor-grid")).toBeVisible();
    // Measured once the drill-down's slide (#4216) has settled.
    await expect
      .poll(() => pane.evaluate((element) => element.parentElement?.getAnimations().length ?? 0))
      .toBe(0);

    const overflow = await pane.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const paneBox = await pane.boundingBox();
    expect(paneBox).not.toBeNull();
    for (const part of [
      page.locator(".emblem-editor-grid"),
      page.locator(".emblem-editor-preview"),
      page.getByRole("button", { name: "Mirror", exact: true }),
      page.getByRole("button", { name: "Add colour", exact: true }),
      page.locator(".emblem-editor-recolour"),
      page.getByRole("button", { name: "half-disc", exact: true }),
    ]) {
      const box = await part.boundingBox();
      expect(box).not.toBeNull();
      if (box !== null && paneBox !== null) {
        expect(box.x).toBeGreaterThanOrEqual(paneBox.x);
        expect(box.x + box.width).toBeLessThanOrEqual(paneBox.x + paneBox.width + 0.5);
      }
    }
    // The cells stay square as they shrink.
    const grid = await page.locator(".emblem-editor-grid").boundingBox();
    if (grid !== null) {
      expect(Math.abs(grid.width - grid.height)).toBeLessThanOrEqual(1);
    }
  });
}
