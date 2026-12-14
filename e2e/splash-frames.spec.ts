import { expect, test } from "@playwright/test";

import { FLAT_MAP } from "./helpers/tutorial.js";

/**
 * The longest the page may go without a frame while the fight behind the
 * splash warms up and is shown (#5229). A fight frame on a software GPU
 * takes 300-450 ms; the freeze this catches took 3-10 s.
 */
const MAX_GAP_MS = 1000;

test("the page keeps drawing while the fight behind the splash warms up and shows (#5229)", async ({
  page,
}) => {
  // Every animation frame's time from the first script on.
  await page.addInitScript(() => {
    const times: number[] = [];
    Object.assign(window, { frameTimes: times });
    const tick = (time: number): void => {
      times.push(time);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto(`./?splash&menu-background=${FLAT_MAP}`);
  const splash = page.locator(".splash");
  await expect(splash.locator(".splash-hint")).toBeVisible();
  const fight = page.locator("#menu-background");
  await expect(fight).toHaveAttribute("data-map", FLAT_MAP);
  await page.keyboard.press("Space");
  await expect(splash.locator(".splash-prompt")).toBeVisible({ timeout: 10_000 });
  // The fight shows on its first frame, or after FIRST_FRAME_CAP_MS: the
  // freeze was the frame that showed it. A few frames past it, too.
  await expect(fight).toHaveAttribute("data-shown", "");
  const shownAt = await page.evaluate(() => performance.now());
  await expect
    .poll(() =>
      page.evaluate(
        (since) =>
          (window as unknown as { frameTimes: number[] }).frameTimes.filter((time) => time > since)
            .length,
        shownAt,
      ),
    )
    .toBeGreaterThanOrEqual(5);
  const longest = await page.evaluate(() => {
    const times = (window as unknown as { frameTimes: number[] }).frameTimes;
    let gap = 0;
    for (let i = 1; i < times.length; i += 1) {
      gap = Math.max(gap, (times[i] ?? 0) - (times[i - 1] ?? 0));
    }
    return gap;
  });
  expect(longest).toBeLessThanOrEqual(MAX_GAP_MS);
});
