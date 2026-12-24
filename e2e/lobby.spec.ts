import { expect, test, type Page } from "@playwright/test";

import { STARTER_BUILDS } from "../packages/game-core/src/starter-builds.js";
import { STARTER_TEAMS } from "../packages/game-core/src/starter-teams.js";
import { sanitizeCharacterName } from "../packages/game-session/src/names.js";
import { STORAGE_NAMESPACE } from "./helpers/base.js";
import { watchCsp } from "./helpers/csp.js";
import { hudCorner, leaveMatch } from "./helpers/hud-menu.js";
import { openLibraryGroup } from "./helpers/library.js";
import {
  INVITE_URL,
  joinByCode,
  joinFriend,
  lobbyWindow,
  openRail,
  pickCharacter,
  shutLobbyWindow,
} from "./helpers/menu.js";
import {
  copyInvite,
  expectTeamSize,
  hostLobby as hostFromMenu,
  openPeers,
  openToFriends,
  playHouseTeams,
  playOwnTeams,
  setTeamSize,
} from "./helpers/peers.js";
import { PIXEL_8A_PORTRAIT } from "./helpers/phone.js";
import { namePlayer, openMenu, ownPlayerKey } from "./helpers/player.js";
import { expectTopbarFits } from "./helpers/topbar.js";
import { key } from "./keys.js";

/**
 * Browser tests for the lobby flow (brief §31): create lobby, join
 * lobby, start match.
 *
 * The host and the guest are two pages, each with its own lobby and
 * match code, talking over BroadcastChannel (#403). They share one
 * `BrowserContext`, because a BroadcastChannel reaches nothing outside
 * it; what is shared is only storage, not a connection, so each page
 * still joins the other's room exactly as a browser across the room does.
 */

/** Host a lobby and return the invite link the host sends its friends (#2100). */
async function hostLobby(page: Page, playerName: string): Promise<string> {
  await openMenu(page, playerName);
  return hostFromMenu(page);
}

/** Open `invite` as `playerName` and wait for the lobby screen. */
async function joinLobby(page: Page, playerName: string, invite: string): Promise<void> {
  await openMenu(page, playerName);
  await joinFriend(page, invite);
  await expect(page.locator(".lobby-panel")).toBeVisible();
}

/**
 * A 1v1: host on team 1, guest on team 2, both ready, and the host starts;
 * each plays its active character (#2141), so no bot plays (#2029).
 * On Crossroads, an Annihilation map: a quitter wipes their side and ends
 * the match, and the scoreboard counts the living (#846).
 */
async function startTwoPlayerMatch(host: Page, guest: Page): Promise<string> {
  await openMenu(host, "Host");
  const invite = await hostFromMenu(host, { map: "arena-crossroads" });
  await joinLobby(guest, "Guest", invite);
  await host.getByRole("button", { name: "join team 1" }).click();
  await guest.getByRole("button", { name: "join team 2" }).click();
  await host.getByRole("button", { name: "Ready", exact: true }).click();
  await guest.getByRole("button", { name: "Ready", exact: true }).click();
  await host.getByRole("button", { name: "start match" }).click();
  await playOwnTeams([{ page: host }, { page: guest }]);
  return invite;
}

/**
 * A patch of the arena's floor below the middle of a 1280 x 720 page, clear
 * of the bodies and the HUD: its mean and the spread of its pixels, each
 * pixel the sum of its red, green and blue.
 */
async function floorPatch(page: Page): Promise<{ mean: number; spread: number }> {
  const shot = await page.screenshot({ clip: { x: 468, y: 408, width: 64, height: 64 } });
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
    if (context === null) throw new Error("no 2d context");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const sums: number[] = [];
    for (let at = 0; at < data.length; at += 4) {
      sums.push((data[at] ?? 0) + (data[at + 1] ?? 0) + (data[at + 2] ?? 0));
    }
    return {
      mean: sums.reduce((all, sum) => all + sum, 0) / sums.length,
      spread: Math.max(...sums) - Math.min(...sums),
    };
  }, shot.toString("base64"));
}

const NO_ANSWER = "Couldn't reach that lobby. Check the invite link, and ask the host to open it.";
const CLOSED = "That lobby is closed. Ask the host to open it.";

test("a host creates a lobby and is given a joinable invite link (#2100)", async ({ page }) => {
  const invite = await hostLobby(page, "Host");

  // The host is in the lobby, and the invite link is the thing they send.
  await expect(page.locator(".lobby-panel")).toBeVisible();
  expect(invite).toMatch(INVITE_URL);
});

test("a second player joins with the invite link and both see each other", async ({ browser }) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const violations = [await watchCsp(host), await watchCsp(guest)];
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);

    // The real assertion: each page sees the *other* player. That is
    // what proves state is synchronising between two peers, not just
    // that each rendered its own optimistic view.
    await expect(host.locator(".lobby-panel")).toContainText("Guest");
    await expect(guest.locator(".lobby-panel")).toContainText("Host");
    expect(violations.flatMap((seen) => seen())).toEqual([]);
  } finally {
    await context.close();
  }
});

test("a guest renamed in Options shows under the new name in the lobby at once (#3548)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);
    await expect(host.locator(".lobby-panel")).toContainText("Guest");

    await namePlayer(guest, "Renamed");
    await expect(host.locator(".lobby-panel")).toContainText("Renamed");
    // Still the host's lobby: the guest was not sent anywhere.
    await expect(guest.locator(".lobby-panel")).toContainText("Host");
    await expect(guest.locator(".lobby-panel")).toContainText("Renamed");
  } finally {
    await context.close();
  }
});

test("a host with a guest who joins another lobby is asked once, and its guest follows it there (#1553)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 3);
  const [alpha, bravo, charlie] = pages as [Page, Page, Page];

  try {
    const alphaInvite = await hostLobby(alpha, "Alpha");
    await joinLobby(bravo, "Bravo", alphaInvite);
    const charlieInvite = await hostLobby(charlie, "Charlie");
    // Storage is shared: Alpha's name is read at the press.
    await namePlayer(alpha, "Alpha");

    await joinByCode(alpha, charlieInvite);
    const confirm = alpha.locator(".topbar-join-confirm");
    await expect(confirm.locator(".topbar-join-confirm-text")).toHaveText(
      "Your party of 2 joins with you.",
    );
    // Asked, not gone yet: still its own lobby, the invite out of the
    // address bar all the same (#2100).
    await expect((await lobbyWindow(alpha)).locator(".lobby-code-label")).toHaveText("Your lobby");
    await shutLobbyWindow(alpha);
    // The ask stays in the bar, the Lobby window shut or not (#2385).
    await expect(confirm).toBeVisible();
    expect(new URL(alpha.url()).hash).toBe("");
    await confirm.getByRole("button", { name: "Join", exact: true }).click();

    for (const page of [alpha, bravo]) {
      const panel = await lobbyWindow(page);
      await expect(panel.locator(".lobby-code-label")).toHaveText("Lobby");
      await expect(panel.locator(".topbar-leave")).toBeVisible();
      await shutLobbyWindow(page);
    }
    await expect(charlie.locator(".lobby-panel")).toContainText("Alpha");
    await expect(charlie.locator(".lobby-panel")).toContainText("Bravo");
    // Followed quietly: no "the host closed the lobby" on the way.
    await expect(bravo.locator(".screen-connection-problem")).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("a closed lobby takes nobody with its invite link; opened it does, and closed again it keeps its guest (#1682)", async ({
  browser,
}) => {
  // The first join waits out the 20 s no-answer: a closed, empty lobby's
  // host is in no room at all.
  test.setTimeout(90_000);
  const { context, pages } = await openPeers(browser, 3);
  const [host, guest, late] = pages as [Page, Page, Page];

  try {
    await openMenu(host, "Host");
    await openRail(host, "Hosted Game");
    // A closed lobby's invite link copies all the same (#2100).
    const invite = await copyInvite(host);
    // The toggle is in the Lobby window (#2385).
    const toggle = (await lobbyWindow(host)).locator(".topbar-lobby-open");
    await expect(toggle).toHaveAccessibleName("Lobby closed");
    await expect(toggle).toHaveAttribute(
      "title",
      "Friends with your invite link can't join until you open the lobby.",
    );

    await openMenu(guest, "Guest");
    await joinByCode(guest, invite);
    await expect(guest.locator(".screen-connection-problem")).toHaveText(NO_ANSWER, {
      timeout: 30_000,
    });

    await openToFriends(host);
    await lobbyWindow(host);
    await expect(toggle).toHaveAccessibleName("Lobby open");
    await expect(toggle).toHaveAttribute("title", "Anyone with your invite link can join.");
    await joinFriend(guest, invite);
    await expect(host.locator(".lobby-panel")).toContainText("Guest");
    // Only the host has the toggle; a guest's Lobby window says when it is closed.
    const guestLobby = await lobbyWindow(guest);
    await expect(guestLobby.locator(".topbar-lobby-open")).toBeHidden();
    await expect(guestLobby.locator(".party-closed")).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(guestLobby.locator(".party-closed")).toHaveText("Lobby closed");

    await openMenu(late, "Late");
    await joinByCode(late, invite);
    await expect(late.locator(".screen-connection-problem")).toHaveText(CLOSED);
    await expect(host.locator(".lobby-panel")).not.toContainText("Late");
    await expect(guestLobby.locator(".topbar-leave")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("the host sets the team size in the sidebar, and the guest sees it there, locked (#2104)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);
    const rail = guest.locator(".mode-rail");
    await expectTeamSize(rail, 1);
    await setTeamSize(host, 2);
    await expectTeamSize(rail, 2, { locked: true });
  } finally {
    await context.close();
  }
});

test("a wrong invite link says Connecting…, finds no lobby after the 20 s wait, and says so once (#707)", async ({
  browser,
}) => {
  // A key is its own room: a wrong one must never land the guest in the
  // host's lobby, even with a lobby open next door.
  test.setTimeout(60_000);
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const invite = await hostLobby(host, "Host");
    // A well-formed key, one symbol off the host's (#2100): its last
    // symbol carries padding bits, so the first is the one changed.
    const at = invite.indexOf("#lobby=") + "#lobby=".length;
    const wrong = `${invite.slice(0, at)}${invite[at] === "A" ? "B" : "A"}${invite.slice(at + 1)}`;
    expect(wrong).toMatch(INVITE_URL);

    await openMenu(guest, "Guest");
    // Its own lobby stays open until a join is in (#1526).
    const own = (await lobbyWindow(guest)).locator(".lobby-code-label");
    await expect(own).toHaveText("Your lobby");
    const ownInvite = await copyInvite(guest);
    await joinByCode(guest, wrong);
    await expect(guest.locator("#status")).toHaveText("connecting…");
    // Not at once: only a join that is taking a while says so.
    const connecting = guest.locator(".topbar-connecting");
    await expect(connecting).toBeHidden();
    await expect(connecting).toHaveText("Connecting…");
    await expect(connecting).toBeVisible({ timeout: 5_000 });

    const problem = guest.locator(".screen-connection-problem");
    await expect(problem).toHaveText(NO_ANSWER, { timeout: 25_000 });
    await expect(connecting).toBeHidden();
    await expect(problem).toHaveCount(1);
    // On the screen the join was tried from (#579, #1525).
    await expect(guest.locator(".rail-body .screen-connection-problem")).toBeVisible();
    // Back on the menu, but the error must not be reset to "ready".
    await expect(guest.locator("#status")).toHaveText("could not join");
    await expect(host.locator(".lobby-panel")).not.toContainText("Guest");
    await lobbyWindow(guest);
    await expect(own).toHaveText("Your lobby");
    expect(await copyInvite(guest)).toBe(ownInvite);
  } finally {
    await context.close();
  }
});

test("a broken invite link is taken out of the address bar and says so, joining nothing (#2100)", async ({
  page,
}) => {
  await openMenu(page, "Guest");
  await page.goto("./#lobby=nope");
  await expect(page.locator(".toast")).toHaveText("That invite link is broken.");
  expect(new URL(page.url()).hash).toBe("");
  await expect((await lobbyWindow(page)).locator(".topbar-leave")).toBeHidden();
});

test("a broken invite link opened in a new tab says so once, on the first menu (#2100)", async ({
  page,
}) => {
  await page.goto("./#lobby=nope");
  const broken = page.getByText("That invite link is broken.");
  await expect(
    page.locator(".screen-problem", { hasText: "That invite link is broken." }),
  ).toBeVisible();
  await expect(broken).toHaveCount(1);
  expect(new URL(page.url()).hash).toBe("");
  await expect((await lobbyWindow(page)).locator(".topbar-leave")).toBeHidden();
});

test("a guest opening the host's invite link in a new tab joins from boot, and the address bar keeps no key (#2100)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 1);
  const [host] = pages as [Page];

  try {
    const invite = await hostLobby(host, "Host");
    const guest = await context.newPage();
    await openMenu(guest, "Guest");
    // A fresh load, as a link opened from a chat is: no page to hashchange.
    await guest.goto("about:blank");
    await guest.goto(invite);
    const guestLobby = await lobbyWindow(guest);
    await expect(guestLobby.locator(".topbar-leave")).toBeVisible();
    await expect(guestLobby.locator(".lobby-code-label")).toHaveText("Lobby");
    await shutLobbyWindow(guest);
    expect(guest.url()).not.toContain("lobby=");
    await expect(host.locator(".lobby-panel")).toContainText("Guest");
    await expect(guest.locator(".lobby-panel")).toContainText("Host");
  } finally {
    await context.close();
  }
});

test("the status bar says nothing in a lobby, which the title bar names, on any screen (#454, #1526)", async ({
  page,
}) => {
  // The status used to keep saying "lobby CODE" on the menu (#206), and
  // then repeated the code beside the lobby's own (#1272). The key is
  // shown nowhere now (#2100).
  const invite = await hostLobby(page, "Host");
  const secret = invite.slice(invite.indexOf("#lobby=") + "#lobby=".length);
  await expect((await lobbyWindow(page)).locator(".lobby-code-label")).toHaveText("Your lobby");
  await expect(page.locator("#status")).toBeHidden();
  await expect(page.locator("body")).not.toContainText(secret);
  await shutLobbyWindow(page);

  await openRail(page, "Team Builder");
  await expect((await lobbyWindow(page)).locator(".lobby-code-label")).toHaveText("Your lobby");
  await expect(page.locator("#status")).toBeHidden();
});

test("#3926: a Hosted Game's map tops the lobby, over the teams; the host picks it, and the guest sees it", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);
    for (const page of [host, guest]) {
      // The map is the panel's first row, and the title bar has none.
      await expect(page.locator(".lobby-panel > .lobby-map:first-child")).toBeVisible();
      await expect(page.locator(".lobby-panel > .lobby-map ~ .lobby-teams")).toHaveCount(1);
      await expect(page.locator("#topbar .lobby-map")).toHaveCount(0);
    }
    await expect(guest.locator(".lobby-map select")).toHaveCount(0);

    await host.bringToFront();
    await host.locator(".lobby-panel .lobby-map select").selectOption("arena-crossroads");
    await expect(guest.locator(".lobby-panel .lobby-map")).toHaveText(/^Map: Crossroads \(/);

    // Without the map the bar still fits on one row, nothing overlapping (#1368).
    for (const width of [700, 721, 800, 940, 1100, 1201]) {
      await expectTopbarFits(host, width, "#topbar > :not(.topbar-status)");
    }
  } finally {
    await context.close();
  }
});

test("#3926: on a phone held upright, the host's map picker sits above the first team, inside the panel", async ({
  browser,
}) => {
  const context = await browser.newContext(PIXEL_8A_PORTRAIT);
  const page = await context.newPage();

  try {
    await hostLobby(page, "Host");
    const select = page.locator(".lobby-panel > .lobby-map select");
    await expect(select).toBeVisible();
    const map = await page.locator(".lobby-panel > .lobby-map").boundingBox();
    const panel = await page.locator(".lobby-panel").boundingBox();
    const team = await page.locator(".lobby-team").first().boundingBox();
    const picker = await select.boundingBox();
    expect(map && panel && team && picker).toBeTruthy();
    if (map === null || panel === null || team === null || picker === null) {
      return;
    }
    expect(map.y + map.height).toBeLessThanOrEqual(team.y);
    // A finger's height, and no wider than the panel.
    expect(picker.height).toBeGreaterThanOrEqual(44);
    expect(picker.x + picker.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
  } finally {
    await context.close();
  }
});

test("the host closing its page hands its guest the lobby, and says so (#4753)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);
    await expect(host.locator(".lobby-panel")).toContainText("Guest");

    // A navigation fires pagehide, as a closed tab does; page.close() does
    // not run unload handlers (#1085).
    await host.goto("about:blank");

    await expect(guest.locator(".screen-problem")).toHaveText("Host left. Guest is now the host.");
    await expect((await lobbyWindow(guest)).locator(".lobby-code-label")).toHaveText("Your lobby");
    await expect(guest.locator(".screen-connection-problem")).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("a host pressing Leave hands its party to the next member; the rest follow it (#4753)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 3);
  const [alpha, bravo, charlie] = pages as [Page, Page, Page];
  // A handover carries each member by its key: one each, as on their own devices.
  for (const page of pages) {
    await ownPlayerKey(page);
  }

  try {
    const invite = await hostLobby(alpha, "Alpha");
    // Bravo last picked Random Arena itself, as on its own device: the
    // pages share storage, where Alpha has just stored Hosted Game.
    await alpha.evaluate((rail) => {
      localStorage.setItem(rail, "random-arena");
    }, `${STORAGE_NAMESPACE}.rail`);
    await joinLobby(bravo, "Bravo", invite);
    await joinLobby(charlie, "Charlie", invite);
    await bravo.getByRole("button", { name: "join team 1" }).click();
    await charlie.getByRole("button", { name: "join team 2" }).click();
    await expect(alpha.locator(".lobby-panel")).toContainText("Spectating: Alpha");

    await (await lobbyWindow(alpha)).locator(".topbar-leave").click();

    for (const page of [bravo, charlie]) {
      await expect(page.locator(".screen-problem")).toHaveText(
        "Alpha left. Bravo is now the host.",
      );
    }
    await expect((await lobbyWindow(bravo)).locator(".lobby-code-label")).toHaveText("Your lobby");
    await shutLobbyWindow(bravo);
    // Alpha is gone from it: Bravo and Charlie alone, each on the team it was on.
    for (const page of [bravo, charlie]) {
      await expect(page.locator(".lobby-team").nth(0)).toContainText("Bravo (host)");
      await expect(page.locator(".lobby-team").nth(1)).toContainText("Charlie");
      await expect(page.locator(".lobby-panel")).not.toContainText("Spectating");
    }
    // Alpha is in a fresh lobby of its own, alone.
    await expect((await lobbyWindow(alpha)).locator(".lobby-code-label")).toHaveText("Your lobby");
    await shutLobbyWindow(alpha);
    await expect(alpha.locator(".lobby-panel")).not.toContainText("Bravo");
  } finally {
    await context.close();
  }
});

test("a lobby match shows the clock and both fighters", async ({ browser }) => {
  // The scoreboard was blank for a long time: the host tracked score and
  // clock, the HUD could draw them, and the two were never connected.
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    await expect(host.locator("#viewport canvas:not(.compass)")).toBeVisible();
    await expect(guest.locator("#viewport canvas:not(.compass)")).toBeVisible();

    const scoreboard = host.locator(".hud-scoreboard");
    // An Annihilation bar is the clock alone (#4630), and it advances.
    await expect(scoreboard).toHaveText(/^\d+:\d\d$/);
    const firstReading = (await scoreboard.textContent()) ?? "";
    await expect(scoreboard).not.toHaveText(firstReading, { timeout: 5000 });

    // Both fighters are still in the match after moving — a player who
    // walks must not vanish from anyone else's arena.
    const camera = (page: Page): Promise<string | null> =>
      page.locator("#viewport").getAttribute("data-camera");
    // Written on a peer's first camera frame: before it, no position to leave.
    await expect.poll(() => camera(host)).not.toBeNull();
    await expect.poll(() => camera(guest)).not.toBeNull();
    const stood = [await camera(host), await camera(guest)];
    await host.keyboard.down(key("move-right"));
    await guest.keyboard.down(key("move-left"));
    await host.waitForTimeout(800); // hold
    await host.keyboard.up(key("move-right"));
    await guest.keyboard.up(key("move-left"));
    await expect.poll(() => camera(host)).not.toBe(stood[0]);
    await expect.poll(() => camera(guest)).not.toBe(stood[1]);

    await expect(host.locator(".hud-scoreboard")).toBeVisible();
    await expect(guest.locator(".hud-scoreboard")).toBeVisible();
    // At full health, whatever starter build each was handed (#852).
    await expect(host.locator(".hud-bar-health .hud-bar-label")).toContainText(/\b(\d+) \/ \1\b/);
    await expect(guest.locator(".hud-bar-health .hud-bar-label")).toContainText(/\b(\d+) \/ \1\b/);
  } finally {
    await context.close();
  }
});

/** The key the rejoin record is kept under (#4110), whatever the build's storage namespace. */
async function rejoinKey(page: Page): Promise<string> {
  const found = await page.evaluate(() =>
    Object.keys(localStorage).find((name) => name.endsWith(".rejoin")),
  );
  expect(found, "the guest's page should leave a rejoin record").toBeDefined();
  return found ?? "";
}

/** The rejoin record under `key`, as `page` reads it. */
async function rejoinRecordIn(page: Page, key: string): Promise<Record<string, unknown>> {
  return page.evaluate(
    (name) => JSON.parse(localStorage.getItem(name) ?? "{}") as Record<string, unknown>,
    key,
  );
}

test("a guest whose page reloads mid-match is put back in its seat (#4110)", async ({
  browser,
}) => {
  test.slow();
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    // Left as the match is entered, with no hold yet (#4329).
    const name = await rejoinKey(guest);
    expect((await rejoinRecordIn(guest, name)).expiresAt).toBeNull();
    // Every overlay text the reloaded page shows, as it shows it (#4329).
    await guest.addInitScript(() => {
      const seen: string[] = [];
      Object.assign(window, { overlayTexts: seen });
      new MutationObserver(() => {
        for (const detail of document.querySelectorAll(
          ".reconnect-overlay:not([hidden]) .reconnect-overlay-detail",
        )) {
          const text = detail.textContent;
          if (seen.at(-1) !== text) {
            seen.push(text);
          }
        }
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    });
    // Closing or reloading still asks first: the player says yes.
    guest.on("dialog", (dialog) => void dialog.accept());
    await guest.reload();

    // No menu: the countdown, then the same seat in the same match. The
    // host is fine, and the overlay does not say otherwise until the
    // match is drawn (#4329).
    await expect(guest.locator(".reconnect-overlay")).toBeVisible();
    await expect(guest.locator(".reconnect-overlay-detail")).toHaveText(
      "Putting you back in your match. Your seat is held.",
    );
    await expect(guest.locator(".hud-scoreboard")).toHaveText(/^\d+:\d\d$/, { timeout: 25_000 });
    await expect(guest.locator(".reconnect-overlay:visible")).toHaveCount(0);
    // The ground is never the cleared canvas, which reads 34: flat in its
    // floor's colour, then paved (#5945). How soon is the machine's to say:
    // software GL takes some 300 ms a frame (#5955 is to make it faster).
    let darkest = Infinity;
    await expect
      .poll(
        async () => {
          const { mean, spread } = await floorPatch(guest);
          darkest = Math.min(darkest, mean);
          return spread;
        },
        { intervals: [250], timeout: 90_000 },
      )
      .toBeGreaterThan(60);
    expect(darkest, "the ground's darkest shot").toBeGreaterThan(60);
    expect(
      await guest.evaluate(() => (window as unknown as { overlayTexts: string[] }).overlayTexts),
    ).toEqual(["Putting you back in your match. Your seat is held."]);
    await expect(guest.locator(".screen-rail")).toHaveCount(0);
    await expect(host.locator(".hud-scoreboard")).toHaveText(/^\d+:\d\d$/);
    // The old one taken as it was read; the match entered again leaves a new one, no hold yet.
    expect((await rejoinRecordIn(guest, name)).expiresAt).toBeNull();
  } finally {
    await context.close();
  }
});

test("a guest whose page reloads twice mid-match is still put back in its seat (#5874)", async ({
  browser,
}) => {
  test.slow();
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    const name = await rejoinKey(guest);
    guest.on("dialog", (dialog) => void dialog.accept());
    await guest.reload();
    // Again while the first reload is still taking the seat back.
    await expect(guest.locator(".reconnect-overlay")).toBeVisible();
    await guest.reload();

    await expect(guest.locator(".reconnect-overlay")).toBeVisible();
    await expect(guest.locator(".hud-scoreboard")).toHaveText(/^\d+:\d\d$/, { timeout: 25_000 });
    await expect(guest.locator(".reconnect-overlay:visible")).toHaveCount(0);
    await expect(host.locator(".hud-scoreboard")).toHaveText(/^\d+:\d\d$/);
    expect((await rejoinRecordIn(guest, name)).expiresAt).toBeNull();
  } finally {
    await context.close();
  }
});

test("a guest reloading after its host went lands on the menu, told once (#4329)", async ({
  browser,
}) => {
  test.slow();
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    guest.on("dialog", (dialog) => void dialog.accept());
    host.on("dialog", (dialog) => void dialog.accept());
    await guest.goto("about:blank");
    // The hold as good as over (no test hook shortens the host's window),
    // and the host gone for good: no snapshot can come.
    const name = await rejoinKey(host);
    await host.evaluate((key) => {
      const record = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...record, expiresAt: Date.now() + 5000 }));
    }, name);
    await host.goto("about:blank");

    await guest.goto("./");
    await expect(guest.locator(".reconnect-overlay")).toBeVisible();
    await expect(
      guest.getByText("Could not rejoin the match: your seat was not held."),
    ).toHaveCount(1, { timeout: 15_000 });
    await expect(guest.locator(".reconnect-overlay:visible")).toHaveCount(0);
    await expect(guest.locator(".hud-scoreboard")).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("a guest back after its seat's hold lands on the menu, told once (#4110)", async ({
  browser,
}) => {
  test.slow();
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    guest.on("dialog", (dialog) => void dialog.accept());
    await guest.goto("about:blank");
    // The hold as good as over, and a seat that does not prove (no test
    // hook shortens the host's window): the record says so, as one would.
    const name = await rejoinKey(host);
    await host.evaluate((key) => {
      const record = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
      localStorage.setItem(
        key,
        JSON.stringify({ ...record, lobbyToken: "not-the-token", expiresAt: Date.now() + 3000 }),
      );
    }, name);

    await guest.goto("./");
    await expect(guest.locator(".reconnect-overlay")).toBeVisible();
    await expect(
      guest.getByText("Could not rejoin the match: your seat was not held."),
    ).toHaveCount(1, { timeout: 15_000 });
    await expect(guest.locator(".reconnect-overlay:visible")).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("a guest back once its seat's hold is over lands on the menu, told once (#4110)", async ({
  browser,
}) => {
  test.slow();
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    guest.on("dialog", (dialog) => void dialog.accept());
    await guest.goto("about:blank");
    // The hold over, as after 30 s away, without waiting them out.
    const name = await rejoinKey(host);
    await host.evaluate((key) => {
      const record = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...record, expiresAt: Date.now() - 1000 }));
    }, name);

    await guest.goto("./");
    await expect(
      guest.getByText("Could not rejoin the match: your seat was not held."),
    ).toHaveCount(1);
    await expect(guest.locator(".reconnect-overlay")).toHaveCount(0);
    expect(
      await guest.evaluate(() => Object.keys(localStorage).some((k) => k.endsWith(".rejoin"))),
    ).toBe(false);
  } finally {
    await context.close();
  }
});

test("a player who quits early is told the match still runs, until it ends", async ({
  browser,
}) => {
  // Back from a running match, the lobby used to look open and say "in
  // match" in the status bar, while the host refused every click (#200).
  // Teammates: a 1v1 quitter wipes their team, which ends the match (#846).
  // Their foes are two players who stand still, not bots: two bots wipe a
  // guest alone before it can leave, and end the match first (#3960).
  // Four pages draw four arenas.
  test.slow();
  const { context, pages } = await openPeers(browser, 4);
  const [host, guest, ...foes] = pages as [Page, Page, Page, Page];

  try {
    await openMenu(host, "Host");
    const invite = await hostFromMenu(host, { size: 2, map: "arena-crossroads" });
    await joinLobby(guest, "Guest", invite);
    for (const [index, foe] of foes.entries()) {
      await joinLobby(foe, `Foe ${String(index + 1)}`, invite);
    }
    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 1" }).click();
    for (const foe of foes) {
      await foe.getByRole("button", { name: "join team 2" }).click();
    }
    for (const page of pages) {
      await page.getByRole("button", { name: "Ready", exact: true }).click();
    }
    await host.getByRole("button", { name: "start match" }).click();
    await playHouseTeams(pages, [0, 1, 0, 1]);
    await expect(host.locator("#viewport canvas:not(.compass)")).toBeVisible();
    await expect(guest.locator("#viewport canvas:not(.compass)")).toBeVisible();

    // The canvas shows before the join resolves, and the leave button only
    // exists once the match view is up. The top bar hides in a match (#454).
    await expect(hudCorner(host)).toBeVisible();
    await expect(host.locator("#topbar")).toBeHidden();
    await expect(hudCorner(guest)).toBeVisible();

    // The host quits; the guest is still fighting.
    await leaveMatch(host);
    const running = host.locator(".lobby-running");
    await expect(running).toHaveText(
      "A match is still running. The lobby opens again when it ends.",
    );
    await expect(host.locator(".lobby-panel")).toBeVisible();
    // Readiness is only cleared once the match is over, so it still reads "not ready".
    await expect(host.getByRole("button", { name: "not ready" })).toBeDisabled();
    await expect(host.getByRole("button", { name: "start match" })).toBeDisabled();
    await expect(host.getByRole("button", { name: "join team 2" })).toBeDisabled();
    // The host would drop a map change too, so the picker is locked as well.
    await expect(host.locator(".lobby-map select")).toBeDisabled();

    // The last player leaves, the match is over, and the lobby opens.
    await leaveMatch(guest);
    await expect(running).toHaveCount(0);
    await expect(guest.locator(".lobby-panel")).toBeVisible();
    const ready = host.getByRole("button", { name: "Ready", exact: true });
    await expect(ready).toBeEnabled();
    await expect(host.locator(".lobby-map select")).toBeEnabled();
    await ready.click();
    await expect(host.getByRole("button", { name: "not ready" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("a player who quits a 1v1 forfeits it, and is back in an open lobby; its winner follows (#846, #1997)", async ({
  browser,
}) => {
  // Annihilation: the quitter's team has nobody left, so it is wiped and
  // the match ends at once, rather than running on with nobody to fight.
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    await expect(hudCorner(host)).toBeVisible();
    await expect(hudCorner(guest)).toBeVisible();

    await leaveMatch(host);
    await expect(host.locator(".lobby-panel")).toBeVisible();
    await expect(host.locator(".lobby-panel")).toBeVisible();
    await expect(host.locator(".lobby-running")).toHaveCount(0);
    await expect(host.getByRole("button", { name: "Ready", exact: true })).toBeEnabled();

    // The guest won: a coded lobby's match counts down back to it, or Now (#1997).
    const line = guest.locator(".hud-end-line");
    await expect(line).toContainText(/Back to lobby in \d+ s/);
    await line.getByRole("button", { name: "Now" }).click();
    await expect(guest.locator(".lobby-panel")).toBeVisible();
    await expect(line).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("a hosted match's end panel shows its charts under the scores, not only the queue screen (#3790)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    await startTwoPlayerMatch(host, guest);
    await expect(hudCorner(guest)).toBeVisible();
    // The guest quits, so the host wins at once and stays on its end panel.
    await leaveMatch(guest);
    const summary = host.locator(".hud-summary");
    await expect(summary.locator(".match-summary-panel").first()).toBeVisible();
    // The charts come in their own message after `ended`, and are mounted once.
    const charts = summary.locator(".match-charts");
    await expect(charts.locator(".match-charts-svg")).toBeVisible();
    await expect(charts).toHaveCount(1);
    await expect(charts.getByRole("tab", { name: "You" })).toBeEnabled();
    await expect(charts.locator(".match-charts-chip").first()).toBeVisible();
    await expect(charts.locator(".match-charts-none")).toHaveCount(0);
    // Nothing is cast any more: your bars and skill bar do not draw over the charts.
    await expect(host.locator(".hud-bar-health")).toBeHidden();
    await expect(host.locator(".hud-skill-row")).toBeHidden();
  } finally {
    await context.close();
  }
});

/** This page's own address and `#lobby=`, as an invite link to its lobby starts (#2100). */
function invitePrefix(page: Page): string {
  const { origin, pathname } = new URL(page.url());
  return `${origin}${pathname}#lobby=`;
}

test("Copy invite link puts the lobby's invite link on the clipboard and says so (#580, #2100)", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openMenu(page, "Host");
  await openRail(page, "Hosted Game");
  await (
    await lobbyWindow(page)
  )
    .getByRole("button", { name: "Copy invite link", exact: true })
    .click();
  await expect(page.locator(".toast")).toHaveText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(INVITE_URL);
  expect(copied.startsWith(invitePrefix(page))).toBe(true);
});

test("a refused clipboard shows the invite link selected, to copy by hand (#580, #2100)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () =>
      Promise.reject(new DOMException("Write permission denied.", "NotAllowedError"));
  });
  await openMenu(page, "Host");
  await openRail(page, "Hosted Game");
  await (
    await lobbyWindow(page)
  )
    .getByRole("button", { name: "Copy invite link", exact: true })
    .click();
  await expect(page.locator(".toast")).toHaveText(
    "Could not copy: the invite link is selected, copy it by hand",
  );
  const line = page.getByRole("textbox", { name: "lobby invite link", exact: true });
  await expect(line).toBeVisible();
  const shown = await line.inputValue();
  expect(shown).toMatch(INVITE_URL);
  expect(shown.startsWith(invitePrefix(page))).toBe(true);
  await expect(line).toBeFocused();
});

test("each row shows a player's name alone, and Start says who it waits for (#580, #2029)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    // Each picked a character, but a lobby lists names alone: what a
    // player plays is the Team Build slot they claim (#2029). Both pages
    // share one storage, so the guest picks its own after the host is in.
    await host.goto("./");
    await openRail(host, "Character Builder");
    await host.getByRole("button", { name: "New character", exact: true }).click();
    await host.locator("input.editor-name").fill("Cynn");
    await openLibraryGroup(host);
    await host.locator(".skill-box").first().locator(".skill-box-equip").click();
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await host.getByRole("button", { name: "New character", exact: true }).click();
    await host.locator("input.editor-name").fill("Blank");
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await pickCharacter(host, "Cynn");
    const invite = await hostLobby(host, "Host");
    await guest.goto("./");
    await pickCharacter(guest, "Blank");
    await joinLobby(guest, "Guest", invite);

    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 2" }).click();
    const hostRow = guest.locator(".lobby-team").nth(0).locator(".lobby-slot");
    const guestRow = host.locator(".lobby-team").nth(1).locator(".lobby-slot");
    await expect(hostRow.locator(".player-label-name")).toHaveText("Host");
    await expect(guestRow.locator(".player-label-name")).toHaveText("Guest");
    await expect(host.locator(".lobby-panel")).not.toContainText("Cynn");
    await expect(guest.locator(".lobby-panel")).not.toContainText("Blank");
    await expect(guestRow.locator(".lobby-ready")).toHaveText("Not ready");

    await host.getByRole("button", { name: "Ready", exact: true }).click();
    await expect(host.locator(".lobby-waiting")).toHaveText("Waiting for Guest to ready up");
    await expect(host.getByRole("button", { name: "start match" })).toBeDisabled();

    await guest.getByRole("button", { name: "Ready", exact: true }).click();
    await expect(guestRow.locator(".lobby-ready")).toHaveText("Ready");
    await expect(host.locator(".lobby-waiting")).toHaveCount(0);
    await expect(host.getByRole("button", { name: "start match" })).toBeEnabled();
  } finally {
    await context.close();
  }
});

test("a 1v1 plays the host's active character as it hosted, not one selected after joining (#1070, #1525, #2141)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    // Both pages share one storage, so the guest selecting Blank changes
    // the host's selection too. A 1v1 proposes each player's active
    // character as it joined (#2141): the host takes Cynn's seat and plays
    // Cynn, the one it hosted with.
    await host.goto("./");
    await openRail(host, "Character Builder");
    await host.getByRole("button", { name: "New character", exact: true }).click();
    await host.locator("input.editor-name").fill("Cynn");
    await openLibraryGroup(host);
    await host.locator(".skill-box").first().locator(".skill-box-equip").click();
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await host.getByRole("button", { name: "New character", exact: true }).click();
    await host.locator("input.editor-name").fill("Blank");
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await pickCharacter(host, "Cynn");
    const invite = await hostLobby(host, "Host");
    await guest.goto("./");
    await pickCharacter(guest, "Blank");
    await joinLobby(guest, "Guest", invite);

    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 2" }).click();
    await host.getByRole("button", { name: "Ready", exact: true }).click();
    await guest.getByRole("button", { name: "Ready", exact: true }).click();
    await host.getByRole("button", { name: "start match" }).click();
    await expect(host.locator(".team-lobby-stage")).toHaveText("Choose your character");
    await expect(
      host.locator('.team-lobby-solo .play-card-open[aria-pressed="true"] .play-card-name'),
    ).toHaveText("Cynn");
    await playHouseTeams([host, guest]);

    // Cynn's one skill, not Blank's empty bar.
    await expect(host.locator("#viewport canvas:not(.compass)")).toBeVisible();
    await expect(host.locator(".hud-skills .hud-skill:not(.is-empty)")).toHaveCount(1);
  } finally {
    await context.close();
  }
});

test("a 1v1 lists every character, team members too, and one click plays the one clicked (#2387)", async ({
  page,
}) => {
  // Cynn has one skill, Blank none. The Team Build Duo seats Blank, then
  // Cynn; Blank is the active character.
  await page.goto("./");
  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "New character", exact: true }).click();
  await page.locator("input.editor-name").fill("Cynn");
  await openLibraryGroup(page);
  await page.locator(".skill-box").first().locator(".skill-box-equip").click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "New character", exact: true }).click();
  await page.locator("input.editor-name").fill("Blank");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await openRail(page, "Team Builder");
  await setTeamSize(page, 2);
  await page.getByRole("button", { name: "New team build", exact: true }).click();
  await page.getByLabel("team name").fill("Duo");
  await page.getByRole("tab", { name: "My characters", exact: true }).click();
  const names = page.locator(".team-grid .team-row-name");
  for (const [seat, name] of ["Blank", "Cynn"].entries()) {
    await page
      .locator(".team-pick")
      .filter({ has: page.locator(".team-pick-name").getByText(name, { exact: true }) })
      .dragTo(page.locator(".team-grid .team-row").nth(seat));
    await expect(names.nth(seat)).toHaveText(name);
  }
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".screen-teams")).toBeVisible();
  await pickCharacter(page, "Blank");

  await hostLobby(page, "Host");
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  await expect(page.locator(".team-lobby-stage")).toHaveText("Choose your character");
  const cards = page.locator(".team-lobby-solo .play-card");
  await expect(cards.locator('.play-card-open[aria-pressed="true"] .play-card-name')).toHaveText(
    "Blank",
  );
  const duo = cards.filter({ has: page.getByText("Team: Duo", { exact: true }) });
  await expect(duo).toHaveCount(2);
  // One click: proposed, ready, its one seat taken, and on.
  await duo.nth(1).locator(".play-card-open").click();
  await expect(page.locator(".hud-bar-health .hud-bar-label")).toContainText("hp");
  // Duo's Cynn's one skill, not Blank's empty bar.
  await expect(page.locator(".hud-skills .hud-skill:not(.is-empty)")).toHaveCount(1);
});

test("a spectator presses Watch and follows the match 10 s late, with nothing to act with (#480)", async ({
  browser,
}) => {
  // The pre-match countdown (#3818), the boot and the 10 s delay come before
  // the first look, the arena built inside the delay (#4462): 22-23 s after
  // the click, 75-79 s for the whole test locally: 120 s is 1.5x that.
  test.setTimeout(120_000);
  const { context, pages } = await openPeers(browser, 3);
  const [host, guest, watcher] = pages as [Page, Page, Page];

  try {
    const invite = await startTwoPlayerMatch(host, guest);
    await expect(hudCorner(host)).toBeVisible();
    // Joined mid-match, on no team: Watch, not Ready.
    await joinLobby(watcher, "Watcher", invite);
    await expect(watcher.getByRole("button", { name: "Ready", exact: true })).toHaveCount(0);
    await watcher.getByRole("button", { name: "Watch", exact: true }).click();

    // Booting its arena beside two pages that draw a match, the watcher's
    // page freezes 10-14 s on software GL before it can say observe (#4139;
    // the boot's cost is #4130's). Then the delay fills behind a notice, with
    // no empty score or target frame, while its arena builds (#4462). Seen at
    // once: the page may freeze again as it builds, and checked one by one
    // the first snapshot could land between them.
    await expect
      .poll(
        () =>
          watcher.evaluate(() => ({
            notice: document.querySelector(".arena-notice")?.textContent,
            hudTop: document.querySelector<HTMLElement>(".hud-top")?.hidden,
          })),
        { timeout: 25_000 },
      )
      .toEqual({ notice: "Watching, 10 s behind…", hudTop: true });
    // The first delayed snapshot: the arena, following team 1's first seat.
    // 10.5-11.5 s after the notice locally: the delay, its build fitting in
    // it on software GL since #4432 (#4462).
    const target = watcher.locator(".hud-target-text");
    await expect(target).toHaveText("Host", { timeout: 20_000 });
    await expect(watcher.locator(".hud-watching")).toHaveText("Watching · 10 s delay");
    await expect(watcher.locator(".arena-notice")).toHaveCount(0);
    await expect(watcher.locator("#viewport canvas:not(.compass)")).toBeVisible();
    await expect(watcher.locator(".hud-scoreboard")).toHaveText(/^\d+:\d\d$/);
    // Nothing to act with: no skills, no bars, no compass.
    await expect(watcher.locator(".hud-skills")).toBeHidden();
    await expect(watcher.locator(".hud-bar-health")).toBeHidden();
    await expect(watcher.locator("canvas.compass")).toBeHidden();

    await watcher.keyboard.press(key("target-next"));
    await expect(target).toHaveText("Guest");
    await watcher.keyboard.press(`Shift+${key("target-next")}`);
    await expect(target).toHaveText("Host");

    // Leaving is back to the lobby; the match goes on.
    await watcher.keyboard.press("Escape");
    await expect(watcher.locator(".lobby-panel")).toBeVisible();
    await expect(watcher.getByRole("button", { name: "Watch", exact: true })).toBeVisible();
    await expect(hudCorner(host)).toBeVisible();
  } finally {
    await context.close();
  }
});

test("a bot plays every slot nobody claims, tagged BOT in the match alone (#1194, #2029)", async ({
  page,
}) => {
  await hostLobby(page, "Host");
  await page.getByRole("button", { name: "join team 1" }).click();
  // No bot count: the host adds none, and the lobby lists people only.
  await expect(page.locator(".lobby-bots")).toHaveCount(0);
  await expect(page.locator(".lobby-team").nth(1).locator(".lobby-slot")).toHaveCount(0);
  await expect(page.locator(".bot-tag")).toHaveCount(0);

  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  await playHouseTeams([page]);

  // Every foe in the arena is a bot, playing its preset team's slot under
  // that member's job, or a built-in build under its name (#1458, #2148,
  // #2554), cut short when long.
  const names = [
    ...STARTER_BUILDS.map(({ name }) => name),
    ...STARTER_TEAMS.flatMap(({ members }) => members.map(({ name }) => name)),
  ].map((name) => sanitizeCharacterName(name, ""));
  await page.keyboard.press(key("target-closest"));
  await expect
    .poll(async () => names.includes((await page.locator(".hud-target-text").textContent()) ?? ""))
    .toBe(true);
  await expect(page.locator(".hud-target-bot")).toBeVisible();
  await expect(page.locator(".hud-target-bot")).toHaveText("BOT");
});

test("a player leaves their team without leaving the lobby, and their Ready clears (#2199)", async ({
  page,
}) => {
  await hostLobby(page, "Host");
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await expect(page.getByRole("button", { name: "Not ready", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "leave team 1" }).click();
  await expect(page.locator(".lobby-spectators")).toContainText("Host");
  await expect(page.locator(".lobby-team").first()).toContainText("Empty");
  await expect(page.getByRole("button", { name: "Ready", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "join team 1" })).toBeEnabled();
});

test("the host removes a guest with the (x), who cannot come back to that lobby (#2746)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];
  try {
    const invite = await hostLobby(host, "Host");
    await joinLobby(guest, "Guest", invite);

    await expect((await lobbyWindow(host)).locator(".party-member")).toHaveCount(2);
    await expect((await lobbyWindow(guest)).locator(".party-member-remove")).toHaveCount(0);
    await shutLobbyWindow(guest);
    await (await lobbyWindow(host)).locator(".party-member-remove").click();

    await expect(guest.getByText("The host removed you from the lobby.")).toBeVisible();
    await expect(await lobbyWindow(host)).toContainText("Just you.");

    await joinByCode(guest, invite);
    await expect(guest.getByText("The host removed you from the lobby.")).toBeVisible();
    await expect(await lobbyWindow(host)).toContainText("Just you.");
  } finally {
    await context.close();
  }
});
