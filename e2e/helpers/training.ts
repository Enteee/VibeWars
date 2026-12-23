import { expect, type Page } from "@playwright/test";

/** Until the camera's zoom and centre hold still. */
export async function settleCamera(page: Page): Promise<void> {
  const stage = page.locator(".training-stage");
  let last = "";
  await expect
    .poll(
      async () => {
        const now = `${String(await stage.getAttribute("data-zoom"))} ${String(await stage.getAttribute("data-camera"))}`;
        const settled = now === last;
        last = now;
        return settled;
      },
      { intervals: [250] },
    )
    .toBe(true);
}
