import { expect, test, type Locator, type Page } from "@playwright/test";

import { openLibraryGroup } from "./helpers/library.js";
import { openRail } from "./helpers/menu.js";
import { professionField } from "./helpers/professions.js";
import { FLAT_MAP, duoCode, pastTheSplash } from "./helpers/tutorial.js";

test.describe("the menu quest (#3540)", () => {
  test("dims the menu but the beat's target, and opens on the main menu said (#4632)", async ({
    page,
  }) => {
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=spec`);
    const panel = page.locator(".coach-panel");
    await expect(panel).toContainText("Change your spec.");
    const bubble = page.locator(".coach-bubble");
    await expect(bubble.locator(".coach-bubble-lead")).toHaveText(
      "This is the main menu. Down the side are the ways to play and build your team.",
    );
    await expect(bubble.locator(".coach-bubble-line")).toHaveText("Open Character Builder.");
    const characters = page.locator('[data-tutorial="rail-characters"]');
    await expect(characters).toHaveClass(/tutorial-pulse/);
    await expect(page.locator(".coach-hole")).toBeVisible();

    // Teams is dimmed: a click on it never reaches the menu.
    const teams = page.locator('[data-tutorial="rail-teams"]');
    await expect(teams).toHaveAttribute("aria-pressed", "false");
    await teams.click({ force: true });
    await expect(page.locator(".screen-teams")).toHaveCount(0);

    // The rail entry itself moves it on: there is nothing else to press.
    await characters.click();
    await expect(page.locator('[data-tutorial~="character-new"]')).toHaveClass(/tutorial-pulse/);
    await expect(bubble.locator(".coach-bubble-lead")).toBeHidden();
  });

  test("at 800x600 the docked panel never covers the bubble or the cut-out", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=spec`);
    const panel = page.locator(".coach-panel");
    const bubble = page.locator(".coach-bubble");
    const characters = page.locator('[data-tutorial="rail-characters"]');
    await expect(characters).toHaveClass(/tutorial-pulse/);
    const panelBox = await panel.boundingBox();
    for (const other of [bubble, page.locator(".coach-hole")]) {
      const box = await other.boundingBox();
      const apart =
        panelBox === null ||
        box === null ||
        panelBox.y >= box.y + box.height ||
        box.y >= panelBox.y + panelBox.height;
      expect(apart, `the panel clears ${String(await other.getAttribute("class"))}`).toBe(true);
    }
    // A real click, not forced: nothing may sit on top of the target.
    await characters.click();
    await expect(page.locator('[data-tutorial~="character-new"]')).toHaveClass(/tutorial-pulse/);
  });

  test("changes the spec in the builder, one locked target at a time (#3541)", async ({ page }) => {
    // A walk through the whole builder: ~50 s on a loaded runner, past the default.
    test.setTimeout(180_000);
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=spec`);
    await walkSpec(page);
  });

  test("a character other than the one saved counts in the team (#4335)", async ({ page }) => {
    // The whole builder, then the team editor: past the default on a loaded runner.
    test.setTimeout(240_000);
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=spec`);
    await walkSpec(page);
    const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);
    await target("rail-teams").click();
    const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-build-size"]');
    await stepper.getByRole("button", { name: "Smaller team" }).click();
    await target("team-new").click();

    const panel = page.locator(".coach-panel");
    await expect(panel).toContainText("Put your character in the team");
    // The roster's first is the Random character, not the one just saved.
    const picks = page.locator(".team-pick");
    await expect(picks).toHaveCount(2);
    const rows = page.locator(".team-grid .team-row");
    await picks.first().dragTo(rows.nth(0));
    await expect(panel).toContainText("Fill the team");
    await picks.first().dragTo(rows.nth(1));
    await expect(page.locator('#topbar [data-tutorial~="team-save"]')).toHaveClass(
      /tutorial-pulse/,
    );
  });

  test("builds and saves a team of two in the team editor (#3542)", async ({ page }) => {
    // A walk through the team editor, drags included: past the default on a loaded runner.
    test.setTimeout(180_000);
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=team`);
    const panel = page.locator(".coach-panel");
    const bubble = page.locator(".coach-bubble");
    await expect(panel).toContainText("Build a team to be successful.");
    const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);

    await expect(target("rail-teams")).toHaveClass(/tutorial-pulse/);
    await target("rail-teams").click();

    // The sidebar's size first, at 4v4, with New team build dimmed (#3794).
    const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-build-size"]');
    await expect(stepper).toHaveClass(/tutorial-pulse/);
    await expect(stepper).toContainText("4v4");
    await expect(bubble).toContainText("Set the team size to 2v2.");
    await expect(target("team-new")).not.toHaveClass(/tutorial-pulse/);
    await stepper.getByRole("button", { name: "Smaller team" }).click();
    await expect(stepper).toContainText("2v2");
    // Then New team build alone.
    await expect(target("team-new")).toHaveClass(/tutorial-pulse/);
    await expect(bubble).toContainText("Now make a new team build.");
    await target("team-new").click();
    await expect(page.locator(".team-grid .team-row")).toHaveCount(2);

    // Save is dimmed until its beat: a click on it stores nothing.
    const save = page.locator('#topbar [data-tutorial~="team-save"]');
    await save.click({ force: true });
    await expect(page.locator(".team-grid")).toBeVisible();

    await expect(panel).toContainText("Put your character in the team");
    const rows = page.locator(".team-grid .team-row");
    const pick = page.locator(".team-pick").first();
    await pick.dragTo(rows.nth(0));
    await expect(panel).toContainText("Fill the team");
    await pick.dragTo(rows.nth(1));

    await expect(save).toHaveClass(/tutorial-pulse/);
    await expect(bubble).toHaveText("Save your team.");
    await save.click();
    // The editor is left, and straight on to the arena (#4632).
    await expect(page.locator(".team-grid")).toHaveCount(0);
    await expect(panel).toContainText("Prove your team in a 2v2 Team Arena match.");
    await expect(bubble).toContainText(
      "Open Team Arena, and take your just built team to a fight.",
    );
  });

  test("a member's name opens its build, and Back carries on in the team (#3785)", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=team`);
    const panel = page.locator(".coach-panel");
    const bubble = page.locator(".coach-bubble");
    const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);

    await target("rail-teams").click();
    const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-build-size"]');
    const smaller = stepper.getByRole("button", { name: "Smaller team" });
    while (!(await smaller.isDisabled())) {
      await smaller.click();
    }
    await page.locator(".play-card-new").click();
    await expect(panel).toContainText("Put your character in the team");

    // A name, in the lit grid: its build, with Back pointed at and nothing locked.
    await page.locator(".team-grid .team-row-name").first().click();
    await expect(bubble).toContainText("This is that member's build.");
    const back = page.locator('#topbar [data-tutorial~="screen-back"]');
    await expect(back).toHaveClass(/tutorial-pulse/);
    await expect(page.locator(".coach-dim")).toBeHidden();
    await back.click();

    // The team editor again, on the beat it was on: the character, then Save.
    await expect(page.locator(".team-grid")).toBeVisible();
    const rows = page.locator(".team-grid .team-row");
    const pick = page.locator(".team-pick").first();
    await expect(panel).toContainText("Put your character in the team");
    await pick.dragTo(rows.nth(0));
    await expect(panel).toContainText("Fill the team");
    await pick.dragTo(rows.nth(1));
    const save = page.locator('#topbar [data-tutorial~="team-save"]');
    await expect(save).toHaveClass(/tutorial-pulse/);
    await save.click();
    await expect(panel).toContainText("Prove your team in a 2v2 Team Arena match.");
  });

  test("queues a team of two for Team Arena, then lifts and is done (#3544)", async ({ page }) => {
    test.setTimeout(120_000);
    // A saved, playable team of two, as the team step leaves one.
    await page.goto("./");
    await openRail(page, "Team Builder");
    await expect(page.getByRole("button", { name: "New team build", exact: true })).toBeVisible();
    await page.locator(".screen").evaluate((element, pasted) => {
      const data = new DataTransfer();
      data.setData("text/plain", pasted);
      element.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, duoCode());
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator(".toast")).toHaveText("Saved");

    // A clock of the test's own, so the farewell's 5 s timer cannot run out under a click's retries (#4945).
    await page.clock.install();
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=arena`);
    const panel = page.locator(".coach-panel");
    const bubble = page.locator(".coach-bubble");
    const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);
    await expect(panel).toContainText("Prove your team in a 2v2 Team Arena match.");

    // Team Arena opens its party's vote at once, its size in the bar (#4812).
    await target("rail-team-arena").click();
    await expect(page.locator(".team-lobby-proposals")).toBeVisible();
    const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-size"]');
    await expect(stepper).toHaveClass(/tutorial-pulse/);
    await expect(bubble).toContainText("Only teams of the same size are matched");
    const smaller = stepper.getByRole("button", { name: "Smaller team" });
    while (!(await smaller.isDisabled())) {
      await smaller.click();
    }
    await expect(stepper).toContainText("2v2");

    // The Team Lobby's builds drawer: the duo is the one it offers at 2v2.
    const tab = page.getByRole("button", { name: "Your Team Builds", exact: true });
    await expect(tab).toHaveClass(/tutorial-pulse/);
    await tab.click();
    const drawer = page.getByRole("complementary", { name: "Your Team Builds" });
    await drawer.getByRole("button", { name: "Propose Duo", exact: true }).click();

    await expect(target("team-lobby")).toHaveClass(/tutorial-pulse/);
    // The only vote ends the stage, the only seat taken the next.
    await page.locator(".team-lobby-proposals .play-card-open").first().click();
    await expect(page.locator(".team-lobby-seats")).toBeVisible();
    await expect(bubble.locator(".coach-bubble-line")).toHaveText(
      "Pick the character you want to play. The game starts as soon as everybody has picked; free seats are filled with bots.",
    );
    // The Team Lobby says it no more (#4632): the coach does.
    await expect(page.locator(".team-lobby-seats-line")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Got it" })).toHaveCount(0);
    // Paused before the seat is taken: the queue search, and with it the 5 s line, starts under it.
    await page.clock.pauseAt(Date.now() + 5_000);
    await page.locator(".team-lobby-seat").first().click();

    // Queued: the closing line shows. It dismisses itself after 5 s of the paused clock,
    // which does not run while this test looks and clicks.
    await expect(panel).toHaveText(/You're in the queue\. Good luck\./);
    // A click takes the line away; the party stays queued.
    await panel.click();
    await expect(page.locator(".coach")).toHaveCount(0);
    await expect(page.locator(".coach-dim")).toBeHidden();
    await expect(page.locator(".coach-hole")).toBeHidden();
    await expect(page.locator("#topbar .topbar-queue")).toBeVisible();
    expect(
      await page.evaluate(() =>
        Object.keys(localStorage)
          .filter((key) => key.endsWith(".tutorial"))
          .map((key) => localStorage.getItem(key)),
      ),
    ).toEqual(["done"]);
  });

  test("a vote for the random preset team carries the quest on (#3785, #4447)", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=arena`);
    const panel = page.locator(".coach-panel");
    const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);
    await target("rail-team-arena").click();
    await expect(page.locator(".team-lobby-proposals")).toBeVisible();
    const stepper = page.locator('.mode-rail-stepper[data-tutorial~="team-size"]');
    await expect(stepper).toHaveClass(/tutorial-pulse/);
    const smaller = stepper.getByRole("button", { name: "Smaller team" });
    while (!(await smaller.isDisabled())) {
      await smaller.click();
    }
    await expect(stepper).toContainText("2v2");
    await expect(target("team-builds").first()).toHaveClass(/tutorial-pulse/);

    // Nothing proposed: the only vote, for a random preset team, ends the
    // stage, and the quest goes on.
    await page
      .locator('.team-lobby-proposals .play-card-open[aria-label="Random preset team"]')
      .click();
    await expect(page.locator(".team-lobby-seats")).toBeVisible();
    await expect(target("team-lobby")).toHaveClass(/tutorial-pulse/);
    await page.clock.pauseAt(Date.now() + 5_000);
    await page.locator(".team-lobby-seat").first().click();
    await expect(panel).toHaveText(/You're in the queue\. Good luck\./);
    // Left alone, the line dismisses itself after 5 s (#4945): its one timer
    // fires, and the warmup behind is not rendered frame by frame (#4961).
    await page.clock.fastForward(5_000);
    await expect(page.locator(".coach")).toHaveCount(0);
  });

  test("Skip tutorial, confirmed, ends it for good", async ({ page }) => {
    await page.goto(`./?menu-background=${FLAT_MAP}&tutorial-menu=spec`);
    const panel = page.locator(".coach-panel");
    await panel.getByRole("button", { name: "Skip tutorial" }).click();
    await panel.getByRole("button", { name: "Skip", exact: true }).click();
    await expect(page.locator(".coach")).toHaveCount(0);
    await expect(page.locator(".screen-rail")).toBeVisible();

    await pastTheSplash(page, FLAT_MAP);
    await expect(page.locator(".screen-rail")).toBeVisible();
    await expect(page.locator(".coach")).toHaveCount(0);
    await expect(page.locator(".tutorial-offer")).toHaveCount(0);
  });
});

/** The spec step, from its first beat to the character saved (#3541). */
async function walkSpec(page: Page): Promise<void> {
  const panel = page.locator(".coach-panel");
  await expect(panel).toContainText("Change your spec.");
  const target = (id: string): Locator => page.locator(`[data-tutorial~="${id}"]`);

  await expect(target("rail-characters")).toHaveClass(/tutorial-pulse/);
  await target("rail-characters").click();
  const bubble = page.locator(".coach-bubble");
  await expect(target("character-new")).toHaveClass(/tutorial-pulse/);
  // Teams is dimmed: a click on it never reaches the menu.
  await target("rail-teams").click({ force: true });
  await expect(page.locator(".screen-teams")).toHaveCount(0);
  await expect(bubble).toContainText("Make your own: press New character.");
  await target("character-new").click();

  await expect(target("professions")).toHaveClass(/tutorial-pulse/);
  await expect(panel).toContainText("Switch a profession");
  await expect(bubble).toContainText("Change your first or second profession.");
  // Save is dimmed until its beat: a click on it saves nothing.
  await target("save").click({ force: true });
  await expect(page.locator(".editor-professions")).toBeVisible();
  // A new character has no secondary: take one.
  await professionField(page, "secondary").click();
  const cells = target("professions").locator(".profession-grid .profession-cell");
  await cells.and(page.locator(':not([data-profession="none"])')).first().click();

  await expect(target("attributes").first()).toHaveClass(/tutorial-pulse/);
  await expect(panel).toContainText("Spend all attribute points");
  // The switch reset every rank: 12 and 12 cost 97 each, and 3 the last 6 of 200.
  const pip = (row: number, rank: number): Locator =>
    page
      .locator(".editor-attribute")
      .nth(row)
      .locator(`.attribute-pip[data-pip="${String(rank)}"]`);
  await pip(0, 12).click();
  await pip(1, 12).click();
  // Points are left: the beat holds (#4632).
  await expect(target("attributes").first()).toHaveClass(/tutorial-pulse/);
  await pip(2, 3).click();

  await expect(target("skills").first()).toHaveClass(/tutorial-pulse/);
  await expect(panel).toContainText("Fill all 8 slots");
  await openLibraryGroup(page);
  const fresh = page.locator(".skill-library .skill-box:not(.is-equipped):not(.is-elite)");
  const filled = page.locator(".skill-slot img.skill-icon");
  // Each Equip takes the first empty slot; the beat holds until the eighth (#4632).
  for (let slot = 0; slot < 8; slot += 1) {
    await expect(target("skills").first()).toHaveClass(/tutorial-pulse/);
    await fresh.first().locator(".skill-box-equip").click();
    await expect(filled).toHaveCount(slot + 1);
  }

  await expect(target("weapons").first()).toHaveClass(/tutorial-pulse/);
  const weapon = page.locator(".gear-slot").first();
  const held = (await weapon.textContent()) ?? "";
  await weapon.click();
  await page
    .locator(".gear-box")
    .filter({ hasText: held.includes("Hammer") ? "Axe" : "Hammer" })
    .first()
    .click();

  await expect(target("gear").first()).toHaveClass(/tutorial-pulse/);
  await page.locator('.paper-doll-hotspot[data-slot="head"]').click();
  const popover = page.locator(".paper-doll-popover");
  await popover.locator('.paper-doll-choice[aria-selected="false"]').first().click();
  await page.keyboard.press("Escape");

  await expect(target("save")).toHaveClass(/tutorial-pulse/);
  await target("save").click();
  // The builder is left, and the quest goes on to the team step (#3542).
  await expect(page.locator(".editor-professions")).toHaveCount(0);
  await expect(panel).toContainText("Build a team to be successful.");
  await expect(target("rail-teams")).toHaveClass(/tutorial-pulse/);
  await expect(page.getByRole("button", { name: "Got it" })).toHaveCount(0);
}
