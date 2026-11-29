import { expect, test, type Page } from "@playwright/test";

import { clickTopbarIcon, optionsEntry } from "./helpers/overlay.js";

/**
 * Options > Cosmetics (#4177): the figure wearing the shown look stays in
 * view while the slot rows scroll, beside them on a wide window and on top
 * of them on a phone. A description never moves the rows (#4325), and the
 * profession pickers are the Character Builder's.
 */

/** A short wide window and a phone: the rows outgrow both. */
const VIEWPORTS = [
  { width: 1280, height: 480 },
  { width: 390, height: 844 },
] as const;

async function openCosmetics(page: Page): Promise<void> {
  await clickTopbarIcon(page, ".topbar-options");
  await expect(page.locator(".options-screen")).toBeVisible();
  await optionsEntry(page, "cosmetics").click();
  await expect(page.locator(".cosmetics-slots")).toBeVisible();
}

for (const viewport of VIEWPORTS) {
  test(`the preview stays in view with the rows scrolled to the end, at ${String(viewport.width)}x${String(viewport.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("./");
    await openCosmetics(page);
    const window = page.locator(".options-window");
    await window.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    // It did scroll: the rows are taller than the window, and the last is in view.
    expect(await window.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    await expect(page.locator(".cosmetics-slot").last()).toBeInViewport();
    await expect(page.locator(".cosmetics-preview")).toBeInViewport();
    await expect(primaryOpener(page)).toBeVisible();
  });
}

/** The cosmetics preview's Primary picker: the Character Builder's (#4325). */
function primaryOpener(page: Page) {
  return page.locator('.cosmetics-professions .editor-profession[data-which="primary"]');
}

/**
 * Opens the Primary picker's grid. A resize closes it by design, and a
 * phone's window can still be settling as the opener is clicked, so it is
 * clicked again until the grid shows.
 */
async function openPrimaryGrid(page: Page): Promise<void> {
  const grid = page.locator(".cosmetics-professions .profession-grid:not([hidden])");
  await expect(async () => {
    if (!(await grid.isVisible())) {
      await primaryOpener(page).click();
    }
    await expect(grid).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("a description is always two lines tall, so the rows below never move (#4325)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("./");
  await openCosmetics(page);
  const group = page.locator('.cosmetics-slot[data-slot="aura"]');
  const detail = group.locator(".cosmetics-detail");
  const next = page.locator('.cosmetics-slot[data-slot="trail"]');
  // None says one word; a locked aura its name, what earns it and that it is locked.
  await group.locator('.cosmetics-swatch[data-item="none"]').focus();
  const short = await detail.boundingBox();
  const nextShort = await next.boundingBox();
  await group.locator(".cosmetics-swatch").nth(1).focus();
  await expect(detail).not.toHaveText(/^None$/);
  const long = await detail.boundingBox();
  const nextLong = await next.boundingBox();
  expect(short?.height).toBeGreaterThan(0);
  expect(long?.height).toBe(short?.height);
  expect(nextLong?.y).toBe(nextShort?.y);
  await expect(detail).toHaveAttribute("title", (await detail.textContent()) ?? "");
});

test("the preview's profession picker opens its grid and picks on a phone (#4325)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await openCosmetics(page);
  const opener = primaryOpener(page);
  await opener.click();
  const grid = page.locator(".cosmetics-professions .profession-grid:not([hidden])");
  await expect(grid).toBeVisible();
  await expect(grid).toBeInViewport({ ratio: 1 });
  const cell = grid.locator(".profession-cell:not(.is-current)").first();
  const picked = await cell.getAttribute("data-profession");
  await cell.click();
  await expect(grid).toHaveCount(0);
  await expect(opener).toHaveAttribute("data-value", picked ?? "");
});

test("on a phone no profession is cut off, in the grid or on its button (#4342)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await openCosmetics(page);
  const opener = primaryOpener(page);
  const grid = page.locator(".cosmetics-professions .profession-grid:not([hidden])");
  await openPrimaryGrid(page);
  await grid.locator('.profession-cell[data-profession="elementalist"]').click();
  await expect(opener).toHaveAttribute("data-value", "elementalist");
  const fits = (node: Element): boolean => node.scrollWidth <= node.clientWidth;
  expect(await opener.evaluate(fits)).toBe(true);
  await openPrimaryGrid(page);
  const cells = grid.locator(".profession-cell");
  await expect(cells.first()).toBeVisible();
  for (const cell of await cells.all()) {
    // The grid scrolls in itself: a cell below its fold is brought up first.
    await cell.scrollIntoViewIfNeeded();
    const box = await cell.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(8);
    expect((box?.x ?? 0) + (box?.width ?? Infinity)).toBeLessThanOrEqual(390 - 8);
  }
  expect(
    await grid.locator('.profession-cell[data-profession="elementalist"]').evaluate(fits),
  ).toBe(true);
});
