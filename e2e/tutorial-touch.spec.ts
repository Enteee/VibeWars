import { expect, test } from "@playwright/test";

import { projection } from "./camera.js";
import { PIXEL_8A_PORTRAIT } from "./helpers/phone.js";
import { TUTOR_ID, learn, tutorHow, tutorSaid } from "./helpers/tutorial.js";

/**
 * Phones are welcome (#3782): a Pixel 8a is offered the tutorial after the
 * splash like any other device, its tutor names the gesture rather than a
 * key, and its start is frozen to a tap as to a click (#4588). Only that
 * one station: the rest is `tutorial.spec`'s, which is at its per-spec
 * ceiling.
 */

test.use(PIXEL_8A_PORTRAIT);

test("a phone is told to drag to look, and a tap walks nowhere while frozen (#3782, #4588)", async ({
  page,
}) => {
  // A solo start on a loaded runner, as tutorial.spec's first station.
  test.setTimeout(240_000);
  await page.goto("./?splash&menu-background=bench-flat");
  const splash = page.locator(".splash");
  await expect(splash.locator(".splash-hint")).toBeVisible();
  await expect(page.locator("#menu-background")).toHaveAttribute("data-map", "bench-flat");
  await page.touchscreen.tap(200, 450);
  await expect(splash.locator(".splash-prompt")).toBeVisible({ timeout: 10_000 });
  await page.touchscreen.tap(200, 450);
  await expect(splash).toHaveCount(0);
  await page.getByRole("button", { name: "Learn to play" }).tap();

  const frame = page.locator(".tutorial-frame");
  await expect(frame).toHaveCount(1, { timeout: 30_000 });
  await expect(tutorHow(page)).toHaveText("Drag one finger to look.");
  // The tutor's line shows with the chat closed, then fades like any line
  // (#4486); the hint repeats it every 10 s, so each wait spans a repeat.
  const chat = page.locator("#viewport > .chat");
  await expect(chat).not.toHaveClass(/\bis-open\b/);
  // A faded line is see-through, which Playwright still counts as visible.
  const row = chat.locator(`.chat-line[data-from="${TUTOR_ID}"]`).last();
  await expect(async () => {
    await expect(tutorSaid(page)).toBeVisible({ timeout: 1000 });
    await expect(row).not.toHaveClass(/\bis-faded\b/, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(row).toHaveClass(/\bis-faded\b/, { timeout: 15_000 });
  await expect(chat).not.toHaveClass(/\bis-open\b/);
  // Frozen (#4588): a tap on the ground does not move the view's centre.
  const stage = page.locator("#viewport");
  const camera = async (): Promise<string> => (await stage.getAttribute("data-camera")) ?? "";
  let settled = "";
  await expect(async () => {
    settled = await camera();
    await page.waitForTimeout(300);
    expect(await camera()).toBe(settled);
  }).toPass({ timeout: 10_000 });
  const box = await page.locator("#viewport canvas:not(.compass)").boundingBox();
  if (box === null) {
    throw new Error("no canvas");
  }
  await page.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height * 0.6);
  await page.waitForTimeout(800);
  expect(await camera()).toBe(settled);
});

test("a phone opens Character Builder from the first bubble by tap alone (#4632)", async ({
  page,
}) => {
  await page.goto("./?menu-background=bench-flat&tutorial-menu=spec");
  const bubble = page.locator(".coach-bubble");
  await expect(bubble.locator(".coach-bubble-lead")).toContainText("This is the main menu.");
  const toggle = page.locator(".rail-drawer-toggle");
  await expect(toggle).toHaveClass(/tutorial-pulse/);
  await toggle.tap();
  const characters = page.locator('[data-tutorial~="rail-characters"]');
  await expect(characters).toHaveClass(/tutorial-pulse/);
  await characters.tap();
  await expect(page.locator('[data-tutorial~="character-new"]')).toHaveClass(/tutorial-pulse/);
  await expect(page.getByRole("button", { name: "Got it" })).toHaveCount(0);
});

test("a phone puts its character in the team by tap and Put here (#3876)", async ({ page }) => {
  // A walk through the team editor on a loaded runner, as tutorial.spec's.
  test.setTimeout(180_000);
  await page.goto("./?menu-background=bench-flat&tutorial-menu=team");
  const panel = page.locator(".coach-panel");
  const bubble = page.locator(".coach-bubble");
  const target = (id: string) => page.locator(`[data-tutorial~="${id}"]`);
  // Upright, the rail is a drawer (#3924): the coach points at its toggle,
  // then, the drawer open, at what is in it.
  const toggle = page.locator(".rail-drawer-toggle");
  await expect(toggle).toHaveClass(/tutorial-pulse/);
  await toggle.tap();
  await expect(target("rail-teams")).toHaveClass(/tutorial-pulse/);
  await target("rail-teams").tap();
  const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-build-size"]');
  await expect(toggle).toHaveClass(/tutorial-pulse/);
  await toggle.tap();
  await expect(stepper).toHaveClass(/tutorial-pulse/);
  await stepper.getByRole("button", { name: "Smaller team" }).tap();
  await expect(stepper).toContainText("2v2");
  // The coach's next target is out of the drawer: focus going to it puts the drawer away.
  await expect(page.locator(".mode-rail")).toBeHidden();
  await target("team-new").tap();
  await expect(page.locator(".team-grid .team-row")).toHaveCount(2);
  // Nothing to read and dismiss (#4632): the team editor asks for the character at once.
  await expect(page.getByRole("button", { name: "Got it" })).toHaveCount(0);

  // The touch line, not the drag one, and the step waits for it done.
  await expect(panel).toContainText("Put your character in the team");
  await expect(bubble).toContainText("Tap your character, then Put here on a member.");
  await page.locator(".library-tab", { hasText: "My characters" }).tap();
  const pick = page.locator(".team-pick").first();
  await pick.tap();
  await expect(pick).toHaveAttribute("aria-pressed", "true");
  const put = page.locator(".team-grid .team-row").nth(1).locator(".team-row-put");
  await put.tap();
  await expect(put).toBeHidden();
  await expect(pick).toHaveAttribute("aria-pressed", "false");
  await expect(panel).toContainText("Fill the team");
});

/** On the high ground, as `tutorial.spec`'s ON_THE_LEDGE: a tap here picks the deck. */
const ON_THE_LEDGE = { x: 3850, y: 1830 };
/** Screen px a tap goes sideways from the camera's centre at most, inside a Pixel 8a's width. */
const REACH_PX = 160;
/** Screen px a tap goes up at most: the tutor's lines sit over the arena above that. */
const CLEAR_ABOVE_PX = 100;

test("a phone goes down under the high ground with a long-press (#3878, #4591)", async ({
  page,
}) => {
  // From the ramp's foot, up and down again on a loaded runner.
  test.setTimeout(300_000);
  // Through `learn`, which keeps every line said on the body.
  const { frame, stage, hasSaid } = await learn(page, "bench-flat", 9);
  await expect(frame).toHaveAttribute("data-mark", /^-?\d+,-?\d+$/);
  const [underX = 0, underY = 0] = ((await frame.getAttribute("data-mark")) ?? "")
    .split(",")
    .map(Number);
  const canvas = page.locator("#viewport canvas:not(.compass)");
  /** Where `point` is on the page, a stride toward it at most, clear of the tutor's lines. */
  const toward = async (point: { x: number; y: number }): Promise<{ x: number; y: number }> => {
    const view = await projection(stage, canvas);
    const there = view.onPage(point);
    const mid = await canvas.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
    const dx = there.x - mid.x;
    const dy = there.y - mid.y;
    const reach = Math.min(
      1,
      REACH_PX / Math.max(Math.abs(dx), 1),
      CLEAR_ABOVE_PX / Math.max(-dy, 1),
    );
    return { x: mid.x + dx * reach, y: mid.y + dy * reach };
  };

  // Up by taps, a stride at a time, until the tutor says how to go under.
  const said = tutorSaid(page);
  const under = "Press and hold. The dashed ring is below you.";
  const saidUnder = (): Promise<boolean> => hasSaid(under);
  await expect(async () => {
    if (await saidUnder()) {
      return;
    }
    const at = await toward(ON_THE_LEDGE);
    await page.touchscreen.tap(at.x, at.y);
    await expect.poll(saidUnder, { timeout: 3_000 }).toBe(true);
  }).toPass({ timeout: 180_000 });
  await expect(tutorHow(page)).toHaveText(
    "Tap where to stand. Press and hold picks the ground below.",
  );

  // Held still 600 ms on the mark: the walk goes under the deck, to the tutor, not onto it.
  // The handover stands 2.5 s only, then station 10's intro: either is past it.
  const climbed =
    /Take it\. Now get up there and shoot the target\.|Up the ramp, then tap weapon set 2/;
  const cdp = await page.context().newCDPSession(page);
  await expect(async () => {
    if (climbed.test((await said.textContent()) ?? "")) {
      return;
    }
    const at = await toward({ x: underX, y: underY });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ ...at, id: 0 }],
    });
    await page.waitForTimeout(600);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(said).toHaveText(climbed, { timeout: 10_000 });
  }).toPass({ timeout: 90_000 });
  await cdp.detach();
});
