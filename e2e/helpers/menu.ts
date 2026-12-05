import { expect, type Locator, type Page } from "@playwright/test";

/**
 * The menu's mode rail (#1525): Random Arena, Team Arena, Heroes'
 * Ascent, GvG and Hosted Game, then Character Builder, Team Builder and Matches.
 */
export type RailLabel =
  | "Random Arena"
  | "Team Arena"
  | "Heroes' Ascent"
  | "GvG"
  | "Hosted Game"
  | "Character Builder"
  | "Team Builder"
  | "Matches";

/**
 * Until the drawer (#3947) has stopped sliding. A box measured mid-slide
 * is mapped through its transform in floats, so a 44 px step can read
 * 43.999996 (#4196): what a check measures is the settled screen.
 */
async function railSettled(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page
        .locator(".mode-rail")
        .evaluateAll((rails) => rails.some((rail) => rail.getAnimations().length > 0)),
    )
    .toBe(false);
}

/**
 * The rail in view: on a phone held upright it is a drawer (#3924), which
 * its toggle opens; elsewhere it is always there. A page that opened on a
 * team mode, as its tabs last left it, is in that mode's vote (#4812),
 * which it backs out of first. Whether it opened the drawer.
 */
export async function showRail(page: Page): Promise<boolean> {
  const toggle = page.locator(".rail-drawer-toggle");
  const railShown = page.locator(".mode-rail:visible, .rail-drawer-toggle:visible");
  // The screen drawn first: one or the other is in view.
  await expect(railShown.or(page.locator(".team-lobby-stage")).first()).toBeVisible();
  if (!(await railShown.first().isVisible())) {
    await leaveVote(page);
    await expect(railShown.first()).toBeVisible();
  }
  if (!(await toggle.isVisible()) || (await toggle.getAttribute("aria-expanded")) === "true") {
    return false;
  }
  await toggle.click();
  await expect(page.locator(".mode-rail")).toBeVisible();
  await railSettled(page);
  return true;
}

/** Open `label`'s screen from the rail, as a player would. */
export async function openRail(page: Page, label: RailLabel): Promise<void> {
  await showRail(page);
  // Hidden too: the click puts a drawer away.
  const entry = page
    .locator(".mode-rail")
    .getByRole("button", { name: label, exact: true, includeHidden: true });
  await entry.click();
  // A team mode's host is in its party's vote at once (#4812): the Team
  // Lobby takes the screen, rail and all.
  await expect
    .poll(() =>
      page.evaluate(
        (name) =>
          document.querySelector(".team-lobby-stage") !== null ||
          document
            .querySelector(`.mode-rail .mode-rail-entry[aria-label="${name}"]`)
            ?.getAttribute("aria-pressed") === "true",
        label,
      ),
    )
    .toBe(true);
  await railSettled(page);
}

/** Back out of a team mode's vote (#4812): on Character Builder, rail and all. */
export async function leaveVote(page: Page): Promise<void> {
  const stage = page.locator(".team-lobby-stage");
  await expect(stage).toHaveText("Choose a team build");
  await page.locator(".topbar-back-button").click();
  await expect(stage).toHaveCount(0);
}

/** The card of the character `name`, newest first should two share it. */
export function characterCard(page: Page, name: string): Locator {
  return page.locator(".character-card", { hasText: name }).first();
}

/** Play as `name`: its card picked on Random Arena, which shows after. */
export async function pickCharacter(page: Page, name: string): Promise<void> {
  await openRail(page, "Random Arena");
  const card = characterCard(page, name).locator(".play-card-open");
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
}

/** An invite link (#2100): this page's origin and path, then `#lobby=` and a 43-character key. */
export const INVITE_URL = /^https?:\/\/[^#]+#lobby=[A-Za-z0-9_-]{43}$/;

/**
 * Open `invite`, a lobby's invite link (#2100), in `page`: on the
 * same page only its fragment changes, so the open tab joins from it.
 */
export async function joinByCode(page: Page, invite: string): Promise<void> {
  await page.goto(invite);
}

/**
 * Join `invite` and wait until the Lobby window offers a friend's lobby
 * Leave (#1526, #2385): the page's own lobby shows its panel too, so a
 * seen panel is no sign the join is in. The invite is out of the address
 * bar by then, and the window shut again.
 */
export async function joinFriend(page: Page, invite: string): Promise<void> {
  await joinByCode(page, invite);
  await expect((await lobbyWindow(page)).locator(".topbar-leave")).toBeVisible();
  await shutLobbyWindow(page);
  expect(new URL(page.url()).hash).toBe("");
}

/**
 * The top bar's Lobby window (#2385), opened if it is shut: the lobby's
 * controls, and who is in it with `page`. A press anywhere else shuts it
 * again, so open it right before each look. On a phone the Lobby button is
 * in the ⋯.
 */
export async function lobbyWindow(page: Page): Promise<Locator> {
  const lobby = page.locator("#topbar .topbar-lobby-button");
  if ((await lobby.getAttribute("aria-expanded")) !== "true") {
    const more = page.locator("#topbar .topbar-more");
    if (!(await lobby.isVisible()) && (await more.isVisible())) {
      await more.click();
    }
    await lobby.click();
  }
  const panel = page.locator("#topbar .lobby-window");
  await expect(panel).toBeVisible();
  return panel;
}

/** Shut the Lobby window (#2385) if it is open, so it covers nothing under it. */
export async function shutLobbyWindow(page: Page): Promise<void> {
  const panel = page.locator("#topbar .lobby-window");
  if (await panel.isVisible()) {
    await panel.press("Escape");
  }
  await expect(panel).toHaveCount(0);
}

/**
 * Wait until the lobby this page is in is up (#1526): its Lobby window
 * (#2385) names it, shut again after.
 */
export async function awaitLobby(page: Page): Promise<void> {
  await expect((await lobbyWindow(page)).locator(".topbar-lobby")).toBeVisible();
  await shutLobbyWindow(page);
}
