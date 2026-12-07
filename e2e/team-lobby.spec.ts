import { expect, test, type Locator, type Page } from "@playwright/test";

import { BUILD_FORMAT_VERSION } from "../apps/web/src/storage/build-transfer.js";
import { TEAM_FORMAT_VERSION } from "../apps/web/src/storage/team-transfer.js";
import { encodeTeamCode } from "../apps/web/src/storage/team-code.js";
import { PROFESSIONS } from "../packages/game-core/src/professions.js";
import { STARTER_BUILDS } from "../packages/game-core/src/starter-builds.js";
import { openLibraryGroup } from "./helpers/library.js";
import { joinFriend, openRail } from "./helpers/menu.js";
import { hostLobby, openPeers, proposeTeam, setTeamSize } from "./helpers/peers.js";
import { PIXEL_8A_LANDSCAPE } from "./helpers/phone.js";
import { namePlayer } from "./helpers/player.js";

/**
 * The Team Lobby screen (#1460): a lobby hosted from Hosted Game (#1525)
 * votes on Team Builds, then takes the chosen one's characters as seats.
 * The two pages share one context (#403), so their storage too: the Team
 * Build saved and picked on one is the other's as well.
 */

/** The first four starter builds (#2554): the Four's seats, in order. */
const FOUR = STARTER_BUILDS.slice(0, 4);

/** The first seat's professions as its card names them, `Assassin / Elementalist`. */
const FIRST_PROFESSIONS = [FOUR[0]?.primaryProfession, FOUR[0]?.secondaryProfession]
  .flatMap((id) => (id === undefined ? [] : [PROFESSIONS[id].name]))
  .join(" / ");

/** The vote's build cards: the proposals and Random, not Not Voted (#4939). */
const BUILD_CARDS = ".team-lobby-proposals .play-card:not(.team-lobby-waiting-card)";

/** Who a stage's Not Voted or Not Chosen card lists (#4939). */
function waitingNames(page: Page): Locator {
  return page.locator(".team-lobby-waiting-card .team-lobby-waiting-name");
}

/** `text` as a regular expression that matches it literally. */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Paste `text` onto `target`, as Ctrl+V would. */
async function paste(target: Locator, text: string): Promise<void> {
  await target.evaluate((element, pasted) => {
    const data = new DataTransfer();
    data.setData("text/plain", pasted);
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);
}

/**
 * A team code of four starter builds, as Share writes one. Its version
 * is spelled out: `team-transfer.ts` pulls in the UI, which e2e cannot
 * type, and a stale one fails the paste out loud.
 */
function fourCode(name = "Four"): string {
  const team = JSON.stringify({
    format: "vibewars.team",
    formatVersion: TEAM_FORMAT_VERSION,
    name,
    size: 4,
    members: FOUR.map((build) => ({
      format: "vibewars.character",
      formatVersion: BUILD_FORMAT_VERSION,
      ...build,
      secondaryProfession: build.secondaryProfession ?? null,
    })),
  });
  return encodeTeamCode(team);
}

/** On the menu, play as `name`: the name is read when the lobby is entered. */
async function nameOnMenu(page: Page, name: string): Promise<void> {
  await page.goto("./");
  await namePlayer(page, name);
}

test("#1460: two players and a bot propose, vote, take seats and play the claimed characters", async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    // Save the Four on Team Builder; it is proposed in the Team Lobby (#1515).
    await nameOnMenu(host, "Host");
    await openRail(host, "Team Builder");
    await expect(host.getByRole("button", { name: "New team build", exact: true })).toBeVisible();
    await paste(host.locator(".screen"), fourCode());
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await expect(host.locator(".toast")).toHaveText("Saved");

    const code = await hostLobby(host);
    // The Four's size (#2104).
    await setTeamSize(host, 4);

    await nameOnMenu(guest, "Guest");
    await joinFriend(guest, code);
    await expect(guest.locator(".lobby-panel")).toBeVisible();

    // One side of two players, of four a side: bots play the slots
    // nobody claims (#2029).
    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 1" }).click();
    await expect(host.locator(".lobby-panel")).toContainText("Guest");
    await host.getByRole("button", { name: "Ready", exact: true }).click();
    await guest.getByRole("button", { name: "Ready", exact: true }).click();
    await host.getByRole("button", { name: "start match" }).click();

    // Vote: entering proposes nothing; both propose the Four there, and
    // the guest votes for the host's.
    for (const page of [host, guest]) {
      await expect(page.locator(".screen-team-lobby")).toBeVisible();
      await expect(page.locator(".team-lobby-proposals")).toBeVisible();
    }
    // No clock (#4447); nobody proposed, so the one card is the random preset team.
    await expect(host.locator(".team-lobby-clock")).toHaveCount(0);
    await expect(host.locator(BUILD_CARDS)).toHaveCount(1);
    await expect(host.getByRole("button", { name: "Random preset team" })).toBeVisible();
    // Nobody voted yet: the Not Voted card, last, lists both (#4939).
    await expect(host.locator(".team-lobby-proposals .play-card").last()).toHaveAttribute(
      "aria-label",
      "Not Voted",
    );
    await expect(waitingNames(host)).toHaveText(["Host", "Guest"]);
    // Proposing is from the Your Team Builds drawer (#2116): open it,
    // and click the Four's row (#4383).
    for (const page of [host, guest]) {
      await proposeTeam(page, "Four");
    }
    // Opened again, the drawer marks it as yours, whose click withdraws it.
    const tab = host.getByRole("button", { name: "Your Team Builds", exact: true });
    await tab.click();
    const drawer = host.getByRole("complementary", { name: "Your Team Builds" });
    await expect(drawer.locator(".team-lobby-drawer-row.is-proposed")).toContainText("proposed");
    await expect(
      drawer.getByRole("button", { name: "Withdraw proposal: Four", exact: true }),
    ).toBeVisible();
    await host.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(host.locator(".screen-team-lobby")).toBeVisible();
    for (const page of [host, guest]) {
      await expect(page.locator(BUILD_CARDS)).toHaveCount(3);
    }

    // Edit opens it in Team Builder, and the seat stays (#4383, Q230):
    // Back is the lobby again, its drawer closed, the proposal standing.
    await tab.click();
    await drawer.getByRole("button", { name: "Edit Four", exact: true }).click();
    await expect(host.locator(".team-editor")).toBeVisible();
    await host.keyboard.press("Escape");
    await expect(host.locator(".team-lobby-proposals")).toBeVisible();
    await expect(drawer).toBeHidden();
    for (const page of [host, guest]) {
      await expect(page.locator(BUILD_CARDS)).toHaveCount(3);
    }
    // Edited and saved, the proposed build is proposed again, as it is now:
    // the guest's card of it shows the skill put on its first member's bar.
    await tab.click();
    await drawer.getByRole("button", { name: "Edit Four", exact: true }).click();
    await host.getByRole("textbox", { name: "team name" }).fill("Four Renamed");
    await host.getByRole("tab", { name: "Skills", exact: true }).click();
    await openLibraryGroup(host);
    const added = host.locator(".team-picker .skill-box:not(.is-elite):not(.is-equipped)").first();
    const addedName = (await added.locator(".skill-box-name").textContent()) ?? "";
    expect(addedName).not.toBe("");
    const addedId = (await added.getAttribute("data-skill-id")) ?? "";
    expect(addedId).not.toBe("");
    const last = host.locator(".team-grid .team-row").first().locator(".team-skill").last();
    await added.dragTo(last);
    await expect(last).toHaveAttribute("data-skill-id", addedId);
    await host.getByRole("button", { name: "Save", exact: true }).click();
    await expect(
      guest
        .getByRole("button", { name: "Host's team build" })
        .locator(".play-card-member")
        .first()
        .locator(".mini-skill-bar"),
    ).toHaveAttribute("aria-label", new RegExp(`(^|, )${escapeRegExp(addedName)}$`));
    // Proposed again under its new name, its card's top row (#4941).
    await expect(
      guest.getByRole("button", { name: "Host's team build" }).locator(".play-card-name"),
    ).toHaveText("Four Renamed");
    await expect(host.locator(".team-lobby-proposals")).toBeVisible();
    await tab.click();
    await expect(drawer.locator(".team-lobby-drawer-row.is-proposed")).toContainText(
      "Four Renamed",
    );
    await host.keyboard.press("Escape");
    for (const page of [host, guest]) {
      await expect(page.locator(BUILD_CARDS)).toHaveCount(3);
    }
    // Each card shows its members holding their weapons, with their
    // skills, sent once it stands (#1811, #1864).
    const guestsCard = host.getByRole("button", { name: "Guest's team build" });
    await expect(guestsCard.locator(".play-card-member")).toHaveCount(4);
    await expect(guestsCard.locator("canvas.character-figure[data-weapon-id]")).toHaveCount(4);
    await expect(
      guestsCard.locator(".play-card-member").first().locator(".mini-skill:not(.is-empty)"),
    ).toHaveCount(FOUR[0]?.skillBar.filter((id) => id !== null).length ?? 0);
    const hostsCard = guest.getByRole("button", { name: "Host's team build" });
    await hostsCard.click();
    await expect(hostsCard).toHaveAttribute("aria-pressed", "true");
    await expect(
      host.getByRole("button", { name: "Host's team build" }).locator(".team-lobby-token"),
    ).toHaveText(["G"]);
    // One of two voted: the vote waits for the other, with no clock to end it (#4447).
    await expect(guest.locator(".team-lobby-proposals")).toBeVisible();
    await expect(waitingNames(guest)).toHaveText(["Host"]);

    // The last vote ends the stage.
    await host.getByRole("button", { name: "Host's team build" }).click();
    for (const page of [host, guest]) {
      await expect(page.locator(".team-lobby-seats")).toBeVisible();
      await expect(page.locator(".team-lobby-seat")).toHaveCount(4);
    }

    // A seat is its character held over its skills, not its name (#1863).
    const first = host.locator(".team-lobby-seat").nth(0);
    await expect(first.locator("canvas.character-figure")).toHaveCount(1);
    await expect(first.locator(".mini-skill")).toHaveCount(8);
    await expect(first).toContainText(FIRST_PROFESSIONS);
    // Seats: the host the first, the guest the second; bots get the other two.
    await host.locator(".team-lobby-seat").nth(0).click();
    await expect(guest.locator(".team-lobby-seat").nth(0)).toBeDisabled();
    // The other seats are nobody's yet: bots are made for them at the end, unmarked here.
    await expect(host.locator(".screen-team-lobby .bot-tag")).toHaveCount(0);
    // The guest has no seat yet, so the claim waits for it (#4447), and says so (#4939).
    await expect(host.locator(".team-lobby-seats")).toBeVisible();
    await expect(
      host.getByRole("group", { name: "Not Chosen" }).locator(".team-lobby-waiting-name"),
    ).toHaveText(["Guest"]);
    // The last human seated ends the stage.
    await guest.locator(".team-lobby-seat").nth(1).click();

    await expect(host.locator(".hud-skills .hud-skill").first()).toHaveAttribute(
      "data-skill-id",
      FOUR[0]?.skillBar[0] ?? "",
    );
    await expect(guest.locator(".hud-skills .hud-skill").first()).toHaveAttribute(
      "data-skill-id",
      FOUR[1]?.skillBar[0] ?? "",
    );
  } finally {
    await context.close();
  }
});

test("#3929: on a phone, someone's proposal keeps the open drawer where it was scrolled", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const context = await browser.newContext(PIXEL_8A_LANDSCAPE);
  const host = await context.newPage();
  const guest = await context.newPage();

  try {
    // More Team Builds than the drawer shows at once; the pages share them.
    for (let i = 1; i <= 10; i += 1) {
      await host.goto("./");
      await openRail(host, "Team Builder");
      await expect(host.getByRole("button", { name: "New team build", exact: true })).toBeVisible();
      await paste(host.locator(".screen"), fourCode(`Four ${String(i)}`));
      await host.getByRole("button", { name: "Save", exact: true }).click();
      await expect(host.locator(".toast")).toHaveText("Saved");
    }

    await nameOnMenu(host, "Host");
    const code = await hostLobby(host, { size: 4 });
    await nameOnMenu(guest, "Guest");
    await joinFriend(guest, code);
    await expect(guest.locator(".lobby-panel")).toBeVisible();
    for (const page of [host, guest]) {
      await page.bringToFront();
      await page.getByRole("button", { name: "join team 1" }).click();
    }
    await expect(host.locator(".lobby-panel")).toContainText("Guest");
    for (const page of [host, guest]) {
      await page.bringToFront();
      await page.getByRole("button", { name: "Ready", exact: true }).click();
    }
    await host.bringToFront();
    await host.getByRole("button", { name: "start match" }).click();
    for (const page of [host, guest]) {
      await expect(page.locator(".team-lobby-proposals")).toBeVisible();
    }

    // The host opens the drawer and scrolls down its list of builds.
    await host.getByRole("button", { name: "Your Team Builds", exact: true }).click();
    const drawer = host.getByRole("complementary", { name: "Your Team Builds" });
    const body = drawer.locator(".team-lobby-drawer-body");
    await expect(drawer.getByRole("button", { name: "Propose Four 10", exact: true })).toHaveCount(
      1,
    );
    expect(
      await body.evaluate((element) => element.scrollHeight - element.clientHeight),
    ).toBeGreaterThanOrEqual(100);
    await body.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect
      .poll(() => body.evaluate((element) => element.scrollTop))
      .toBeGreaterThanOrEqual(100);
    const scrolled = await body.evaluate((element) => element.scrollTop);

    // The guest's proposal arrives in the host's snapshot: the drawer stays
    // open where it was, rather than drawn again from its top.
    await guest.bringToFront();
    await proposeTeam(guest, "Four 1");
    await host.bringToFront();
    await expect(host.locator(BUILD_CARDS)).toHaveCount(2);
    await expect(drawer).toBeVisible();
    const after = await body.evaluate((element) => element.scrollTop);
    expect(Math.abs(after - scrolled)).toBeLessThanOrEqual(1);

    // The host proposes from down the list; the drawer closes as before.
    await drawer.getByRole("button", { name: "Propose Four 10", exact: true }).click();
    await expect(drawer).toBeHidden();
    for (const page of [host, guest]) {
      await expect(page.locator(BUILD_CARDS)).toHaveCount(3);
    }
  } finally {
    await context.close();
  }
});
