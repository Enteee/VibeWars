import { expect, test, type Page } from "@playwright/test";

import { joinFriend } from "./helpers/menu.js";
import { hostLobby, playHouseTeams } from "./helpers/peers.js";

/**
 * Guild links (#3167): a link carries a guild tag and cape into another
 * player's Options, but only once they say Join.
 */

/** A cross in its one colour, as `packEmblem` packs it (#3554). */
const CROSS =
  "AAAAARAAAAAAAAABEAAAAAAAAAEQAAAAAAAAARAAAAAAAAABEAAAAAAAAAEQAAAAAAAAARAAAAARERERERERERERERERERERAAAAARAAAAAAAAABEAAAAAAAAAEQAAAAAAAAARAAAAAAAAABEAAAAAAAAAEQAAAAAAAAARAAAAA"; // pragma: allowlist secret
/** No emblem at all, so no colours: its link ends in an empty run (#3628). */
const EMPTY = "A".repeat(171);

async function expectGuild(page: Page, tag: string, main: string): Promise<void> {
  await page.locator(".topbar-options").click();
  await expect(page.locator(".options-screen")).toBeVisible();
  await expect(page.locator(".player-guild-tag input")).toHaveValue(tag);
  await expect(page.locator(`.player-cape-colour[data-part="main"]`)).toHaveValue(`#${main}`);
  await page.keyboard.press("Escape");
  await expect(page.locator(".options-screen")).toHaveCount(0);
}

test("a guild link asks first: Join wears its tag and cape, No changes nothing", async ({
  page,
}) => {
  await page.goto(`./#guild=VW.e6c04a.23272e.${CROSS}.e6c04a`);
  const prompt = page.getByRole("dialog", { name: "Guild link" });
  await expect(prompt).toContainText("Join guild [VW]?");
  // Taken out of the address bar at once, so a reload never asks again.
  expect(new URL(page.url()).hash).toBe("");
  await prompt.getByRole("button", { name: "Join" }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.locator(".toast")).toHaveText("You now wear [VW]'s cape.");
  await expectGuild(page, "VW", "e6c04a");

  // Opened again in this tab, another guild's link names the one it would replace.
  await page.goto(`./#guild=AB.2fb8a0.f2f2f2.${EMPTY}.`);
  await expect(prompt).toContainText("Replace [VW] with [AB]?");
  await prompt.getByRole("button", { name: "No" }).click();
  await expect(prompt).toHaveCount(0);
  await expectGuild(page, "VW", "e6c04a");

  // The guild the player already wears asks nothing.
  await page.goto(`./#guild=VW.e6c04a.23272e.${CROSS}.e6c04a`);
  await page.goto("./#guild=V!");
  await expect(page.locator(".toast")).toHaveText("That guild link is broken.");
  await expect(prompt).toHaveCount(0);
});

test("framed by another page, a guild link asks nothing: it says to open it in its own tab", async ({
  page,
}) => {
  // A framing page could lay a decoy over Join (#972).
  await page.goto("./");
  const src = new URL(`./#guild=VW.e6c04a.23272e.${CROSS}.e6c04a`, page.url()).href;
  await page.setContent(`<iframe src="${src}" width="1024" height="768"></iframe>`);
  const game = page.frameLocator("iframe");
  await expect(
    game.locator(".screen-problem", { hasText: "Open the guild link in its own tab" }),
  ).toBeVisible();
  await expect(game.getByRole("dialog", { name: "Guild link" })).toHaveCount(0);
});

test("a guild joined by link plays in the lobby the menu already opened (#5113)", async ({
  page,
}) => {
  test.slow();
  await page.goto(`./#guild=VW.e6c04a.23272e.${CROSS}.e6c04a`);
  const prompt = page.getByRole("dialog", { name: "Guild link" });
  await prompt.getByRole("button", { name: "Join" }).click();
  await expect(prompt).toHaveCount(0);
  // Two a side, so the party window shows.
  const code = await hostLobby(page, { size: 2 });
  const foe = await page.context().newPage();
  await foe.goto("./");
  await joinFriend(foe, code);
  await foe.getByRole("button", { name: "join team 2" }).click();
  await foe.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  await playHouseTeams([page, foe]);
  // The match seats the lobby's member, its tag and cape together
  // (lobby-host.test.ts, #1422): the tag is in the party window only if
  // the guild reached the lobby.
  await expect(page.locator(".party-window .guild-tag").first()).toHaveText("[VW]");
});
