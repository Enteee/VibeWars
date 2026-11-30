import { expect, test } from "@playwright/test";

import { openRail, type RailLabel } from "./helpers/menu.js";
import { scrollToEnd } from "./helpers/overlay.js";
import { PIXEL_8A_PORTRAIT, TOUCH_TARGET } from "./helpers/phone.js";

/**
 * What floats over a phone's menu (#3934), outside `#screens`: the closed
 * chat's icon, bottom left. The icon is a finger's size on every screen
 * and no screen's end stays under it.
 */

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** A Rail screen's editor, opened by its New button. */
const EDITORS = [
  ["Character Builder", "New character", ".editor-layout"],
  ["Team Builder", "New team build", ".team-editor"],
] as const satisfies readonly (readonly [RailLabel, string, string])[];

for (const [phone, device] of [
  ["a Pixel 8a", PIXEL_8A_PORTRAIT],
  ["a 360 px phone", { ...PIXEL_8A_PORTRAIT, viewport: { width: 360, height: 800 } }],
] as const) {
  test.describe(`on ${phone}`, () => {
    test.use(device);

    for (const [label, button, editor] of EDITORS) {
      test(`the ${label}'s chat icon is a finger's size, and its end scrolls clear of it (#3934)`, async ({
        page,
      }) => {
        await page.goto("./");
        // Upright, the rail is a drawer behind its toggle (#3924).
        await expect(page.locator(".rail-drawer-toggle")).toBeVisible();
        await openRail(page, label);
        await page.getByRole("button", { name: button, exact: true }).tap();
        await expect(page.locator(editor)).toBeVisible();

        const icon = await page.locator(".chat-toggle").boundingBox();
        expect(icon).not.toBeNull();
        if (icon === null) return;
        expect(icon.width).toBeGreaterThanOrEqual(TOUCH_TARGET);
        expect(icon.height).toBeGreaterThanOrEqual(TOUCH_TARGET);

        // Scrolled to its end, the editor ends above the icon: its last
        // row, wherever it sits across the screen, is clear of it.
        await scrollToEnd(page, editor);
        const end = await page.locator(editor).boundingBox();
        expect(end).not.toBeNull();
        if (end !== null) {
          expect(overlaps(end, icon), `the ${label}'s end is under the chat's icon`).toBe(false);
        }
      });
    }
  });
}
