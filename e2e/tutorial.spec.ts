import { expect, test } from "@playwright/test";

import { openRail } from "./helpers/menu.js";
import { clickTopbarIcon } from "./helpers/overlay.js";
import { FLAT_MAP, pastTheSplash, tutorSaid } from "./helpers/tutorial.js";

test.describe("the first-time tutorial (#3218)", () => {
  test("Skip opens the menu, and it is not offered again", async ({ page }) => {
    await pastTheSplash(page, FLAT_MAP);
    const offer = page.locator(".tutorial-offer");
    await expect(offer).toBeVisible();
    await offer.getByRole("button", { name: "Skip" }).click();
    await expect(offer).toHaveCount(0);
    await expect(page.locator(".screen-rail")).toBeVisible();

    await pastTheSplash(page, FLAT_MAP);
    await expect(page.locator(".screen-rail")).toBeVisible();
    await expect(page.locator(".tutorial-offer")).toHaveCount(0);
  });

  test("a guild link, even through a forced splash, is never offered it", async ({ page }) => {
    await pastTheSplash(page, FLAT_MAP, `#guild=VW.e6c04a.23272e.${"A".repeat(171)}.`);
    await expect(page.locator(".screen-rail")).toBeVisible();
    await expect(page.locator(".tutorial-offer")).toHaveCount(0);
  });

  test("Help's Restart tutorial plays it again from the start, and is never re-offered (#4333)", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await pastTheSplash(page, FLAT_MAP);
    await page.locator(".tutorial-offer").getByRole("button", { name: "Skip" }).click();
    await expect(page.locator(".screen-rail")).toBeVisible();

    await clickTopbarIcon(page, ".topbar-help");
    const restart = page.locator(".help-window").getByRole("button", { name: "Restart tutorial" });
    await expect(restart).not.toHaveAttribute("aria-disabled", "true");
    await restart.click();
    await expect(page.locator(".help-window")).toHaveCount(0);
    const frame = page.locator(".tutorial-frame");
    await expect(frame).toHaveCount(1, { timeout: 30_000 });
    await expect(tutorSaid(page)).toHaveText(
      "This war never ends. A teleporter to the north could get us around the battlefield. Look north!",
    );

    // Quit midway: the record it had stays, so the offer never comes back.
    await pastTheSplash(page, FLAT_MAP);
    await expect(page.locator(".screen-rail")).toBeVisible();
    await expect(page.locator(".tutorial-offer")).toHaveCount(0);
  });

  test("Restart tutorial plays it from a team mode's vote, and leaving it goes back there (#5259)", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await pastTheSplash(page, FLAT_MAP);
    await page.locator(".tutorial-offer").getByRole("button", { name: "Skip" }).click();
    await openRail(page, "Team Arena");

    await clickTopbarIcon(page, ".topbar-help");
    const restart = page.locator(".help-window").getByRole("button", { name: "Restart tutorial" });
    await expect(restart).not.toHaveAttribute("aria-disabled", "true");
    await restart.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".tutorial-frame")).toHaveCount(1, { timeout: 30_000 });
    await expect(tutorSaid(page)).toHaveText(
      "This war never ends. A teleporter to the north could get us around the battlefield. Look north!",
    );

    await page.keyboard.press("F10");
    await page.locator(".hud-leave").getByRole("button", { name: "yes" }).click();
    await expect(page.locator(".tutorial-frame")).toHaveCount(0);
    await expect(
      page.locator('.mode-rail .mode-rail-entry[aria-label="Team Arena"]'),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
