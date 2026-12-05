import { expect, test, type Page } from "@playwright/test";

import { openRail } from "./helpers/menu.js";
import { scrollToEnd, underChatIcon } from "./helpers/overlay.js";
import { PIXEL_8A_LANDSCAPE, PIXEL_8A_PORTRAIT, expectFitsPhone } from "./helpers/phone.js";
import { chooseProfession } from "./helpers/professions.js";

/**
 * The build, gear and team editors on a Pixel 8a (#3777), by finger
 * alone: every step a `tap()`, never a click or a hover. A build is made
 * from nothing, its bar filled, saved and opened again; a skill's details
 * open and close by tap; and each editor passes #3776's three checks.
 */

test.use(PIXEL_8A_PORTRAIT);

/** The Character Builder on the phone, with a new character open. */
async function newCharacter(page: Page): Promise<void> {
  await page.goto("./");
  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "New character", exact: true }).tap();
  await expect(page.locator("input.editor-name")).toBeVisible();
}

/** The names on the bar, slot by slot; "" for an empty one. */
async function barNames(page: Page): Promise<string[]> {
  return page
    .locator(".editor-skills .skill-slot")
    .evaluateAll((slots) =>
      slots.map((slot) => slot.querySelector(".skill-slot-name")?.textContent ?? ""),
    );
}

for (const [held, device] of [
  ["upright", PIXEL_8A_PORTRAIT],
  ["on its side", PIXEL_8A_LANDSCAPE],
] as const) {
  test.describe(`held ${held}`, () => {
    test.use(device);

    test(`a build is made by tap, its 8 slots filled, saved and reopened (#3777)`, async ({
      page,
    }) => {
      await newCharacter(page);
      await page.locator("input.editor-name").fill("Thumbs");
      await page.locator(".editor-attribute").first().locator('.attribute-pip[data-pip="8"]').tap();
      await expect(page.locator(".editor-points-text")).not.toContainText("0/200");

      // Tap a slot, then a skill's Equip: it goes to that slot.
      await page.locator('.editor-skills .skill-slot[data-slot="4"]').tap();
      await page.locator(".skill-library button.skill-group-header").first().tap();
      const equip = page.locator(
        ".skill-library .skill-box:not(.is-elite) .skill-box-equip:visible",
      );
      await expect(equip.first()).toContainText("5");
      await equip.first().tap();
      await expect(page.locator('.editor-skills .skill-slot[data-slot="4"]')).not.toHaveClass(
        /is-empty/,
      );
      // The rest fill in order, one Equip a skill.
      for (let filled = 1; filled < 8; filled += 1) {
        await equip.first().tap();
      }
      const names = await barNames(page);
      expect(names.filter((name) => name !== "")).toHaveLength(8);

      await page.getByRole("button", { name: "Save", exact: true }).tap();
      await expect(page.locator(".toast")).toHaveText("Saved");
      await page
        .locator(".character-card", { hasText: "Thumbs" })
        .getByRole("button", { name: "edit" })
        .tap();
      await expect(page.locator("input.editor-name")).toHaveValue("Thumbs");
      expect(await barNames(page)).toEqual(names);
    });

    test(`a skill's details open and close by tap, and no tooltip covers the list (#3777)`, async ({
      page,
    }) => {
      await newCharacter(page);
      await page.locator(".skill-library button.skill-group-header").first().tap();
      const card = page.locator(".skill-library .skill-box-card").first();
      await card.tap();
      await expect(card).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".skill-library .skill-box-details:visible")).toHaveCount(1);
      await expect(page.locator(".skill-tip")).toBeHidden();
      await card.tap();
      await expect(card).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator(".skill-library .skill-box-details:visible")).toHaveCount(0);
    });
  });
}

test("upright, the bar scrolls with the page and covers nothing (#3952)", async ({ page }) => {
  await newCharacter(page);
  await page.locator(".skill-library button.skill-group-header").first().tap();
  const bar = page.locator(".editor-skills");
  // The training panel, last on the page (#4737), has drawn, so nothing moves the bar after.
  await expect(page.locator(".editor-attributes")).toBeVisible();
  await expect(page.locator(".training canvas")).toBeVisible();
  // Not pinned, the bar has room for each slot's cost (Q175).
  await page
    .locator(".skill-library .skill-box:not(.is-elite) .skill-box-equip:visible")
    .first()
    .tap();
  const slot = bar.locator(".skill-slot:not(.is-empty)").first();
  await expect(slot).toBeVisible();
  await expect(slot.locator(".skill-slot-cost")).toBeVisible();
  // Scroll whatever scrolls the screen until the gear's first control is
  // at its top, where a pinned bar would sit over it.
  const scroll = await bar.evaluate((node) => {
    let scroller = node.parentElement;
    while (scroller !== null) {
      const { overflowY } = getComputedStyle(scroller);
      const scrolls = overflowY === "auto" || overflowY === "scroll";
      if (scrolls && scroller.scrollHeight > scroller.clientHeight) break;
      scroller = scroller.parentElement;
    }
    const control = document.querySelector(".editor-gear button");
    if (scroller === null || control === null) return null;
    scroller.scrollTop = 0;
    const top = scroller.getBoundingClientRect().top;
    scroller.scrollTop = control.getBoundingClientRect().top - top;
    const box = control.getBoundingClientRect();
    return { top, x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  expect(scroll).not.toBeNull();
  const box = await bar.boundingBox();
  expect(box).not.toBeNull();
  if (scroll !== null && box !== null) {
    // It went up with the page, and the gear under it is what a tap hits.
    expect(box.y + box.height).toBeLessThanOrEqual(scroll.top + 1);
    const covered = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest(".editor-skills") !== null,
      { x: scroll.x, y: scroll.y },
    );
    expect(covered).toBe(false);
  }
});

test("the build editor, its skills and its gear, fits the phone (#3777)", async ({ page }) => {
  await newCharacter(page);
  await page.locator(".skill-library button.skill-group-header").first().tap();
  for (let filled = 0; filled < 8; filled += 1) {
    await page
      .locator(".skill-library .skill-box:not(.is-elite) .skill-box-equip:visible")
      .first()
      .tap();
  }
  await expectFitsPhone(page, "build editor, skills");
  await page.locator(".library-tab", { hasText: "gear" }).tap();
  await expect(page.locator(".gear-box").first()).toBeVisible();
  await page.locator(".gear-box").first().tap();
  // What a bonus comes from shows under its attribute, with no hover to ask.
  await expect(page.locator(".editor-attribute-sources:visible").first()).not.toBeEmpty();
  await expectFitsPhone(page, "build editor, gear");
});

test("the team editor fits the phone, its bars on screen (#3777)", async ({ page }) => {
  await page.goto("./");
  await openRail(page, "Team Builder");
  await page.getByRole("button", { name: "New team build", exact: true }).tap();
  await expect(page.locator(".team-editor")).toBeVisible();
  // Every member's eighth slot is inside the screen, not scrolled off it.
  const width = page.viewportSize()?.width ?? 0;
  for (const slot of await page.locator('.team-row .team-skill[data-slot="7"]').all()) {
    const box = await slot.boundingBox();
    expect((box?.x ?? width) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
  }
  await expectFitsPhone(page, "team editor");
});

test("a saved character goes into a team member by tap and Put here (#3876)", async ({ page }) => {
  await newCharacter(page);
  await page.locator("input.editor-name").fill("Thumbs");
  await page.getByRole("button", { name: "Save", exact: true }).tap();
  await expect(page.locator(".toast")).toHaveText("Saved");
  await openRail(page, "Team Builder");
  await page.getByRole("button", { name: "New team build", exact: true }).tap();
  const rows = page.locator(".team-grid .team-row");
  await expect(rows.first()).toBeVisible();
  await page.locator(".library-tab", { hasText: "My characters" }).tap();
  const pick = page.locator(".team-pick", { hasText: "Thumbs" });
  await pick.tap();
  await expect(pick).toHaveAttribute("aria-pressed", "true");
  await rows.nth(1).locator(".team-row-put").tap();
  await expect(rows.nth(1).locator(".team-row-name")).toHaveText("Thumbs");
  await expect(pick).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".team-row-put:visible")).toHaveCount(0);
});

// The Pixel 8a; a height where the bar's own place is under the icon; a
// narrow phone, where eight fingers fit only once the gaps give way (#3927).
for (const viewport of [
  { width: 412, height: 915 },
  { width: 412, height: 800 },
  { width: 360, height: 780 },
]) {
  test(`at ${String(viewport.width)}x${String(viewport.height)} the training bar is one row of 8 under its weapon sets, clear of the chat's icon (#3887)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await newCharacter(page);
    // What a player does first: the profession's row moves the bar down.
    await chooseProfession(page, "primary", "elementalist");
    await expect(page.locator(".training canvas")).toBeVisible();
    const slots = await page
      .locator(".training-skill")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect),
      );
    expect(slots).toHaveLength(8);
    expect(new Set(slots.map((slot) => slot.top)).size).toBe(1);
    for (const slot of slots) expect(slot.right).toBeLessThanOrEqual(viewport.width);
    const sets = await page
      .locator(".training-skills .weapon-set")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect),
      );
    expect(sets).toHaveLength(4);
    for (const set of sets) expect(set.bottom).toBeLessThanOrEqual(slots[0]?.top ?? 0);
    expect(await underChatIcon(page, ".training-skill, .weapon-set")).toEqual([]);
    await scrollToEnd(page, ".editor-layout");
    expect(
      await underChatIcon(page, ".editor-layout :is(button, input, select, label, span)"),
    ).toEqual([]);
  });
}
