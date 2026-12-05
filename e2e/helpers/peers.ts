import {
  expect,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";

import {
  awaitLobby,
  INVITE_URL,
  lobbyWindow,
  openRail,
  showRail,
  shutLobbyWindow,
} from "./menu.js";

/**
 * Pages that play with each other (#403).
 *
 * e2e plays over BroadcastChannel, which reaches only pages of one
 * `BrowserContext`: two contexts would never find each other, and the
 * test would fail as a lobby that never answers. Every multi-player test
 * opens its pages here, so none opens a second context by accident.
 */
export async function openPeers(
  browser: Browser,
  count: number,
): Promise<{ context: BrowserContext; pages: Page[] }> {
  const context = await browser.newContext();
  const pages: Page[] = [];
  for (let i = 0; i < count; i += 1) {
    pages.push(await context.newPage());
  }
  return { context, pages };
}

/**
 * Open this page's own lobby to friends with its key (#1682): every
 * lobby starts closed, and a closed one takes nobody new. The toggle is
 * in the Lobby window (#2385), shut again after.
 */
export async function openToFriends(page: Page): Promise<void> {
  const toggle = (await lobbyWindow(page)).locator(".topbar-lobby-open");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await shutLobbyWindow(page);
}

/**
 * The invite link to the lobby `page` is in (#2100), from Copy invite
 * link in the Lobby window (#2385) and the clipboard, granted, as a
 * player would send it.
 */
export async function copyInvite(page: Page): Promise<string> {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await (await lobbyWindow(page)).locator(".lobby-copy").click();
  await expect(page.locator(".toast")).toHaveText("Copied");
  await shutLobbyWindow(page);
  const invite = await page.evaluate(() => navigator.clipboard.readText());
  expect(invite).toMatch(INVITE_URL);
  return invite;
}

/**
 * The sidebar's Team size, `size`: a Hosted Game host's plays that many a
 * side (#2104), and Team Builder lists and makes Team Builds of it (#2109).
 */
export async function setTeamSize(page: Page, size: 1 | 2 | 4 | 8): Promise<void> {
  // The stepper leaves an upright phone's drawer open (#3924): a tap on its dim puts it away.
  const drawer = await showRail(page);
  await stepTo(teamSizeStepper(page.locator(".mode-rail")), size);
  if (drawer) {
    await page.locator(".rail-drawer-scrim").click();
    await expect(page.locator(".mode-rail")).toBeHidden();
  }
}

/** A Team Arena host's size in its party's vote (#4812): the Team Lobby bar's stepper. */
export async function setVoteTeamSize(page: Page, size: 2 | 4 | 8): Promise<void> {
  await stepTo(teamSizeStepper(page.locator(".team-lobby-size")), size);
}

/** Step `stepper` towards `size`, one size at a time, until it shows (#2141). */
async function stepTo(stepper: Locator, size: 1 | 2 | 4 | 8): Promise<void> {
  const shown = stepper.locator(".mode-rail-size-value");
  const label = `${String(size)}v${String(size)}`;
  for (let steps = 0; steps < 3; steps += 1) {
    const before = (await shown.textContent()) ?? "";
    if (before === label) {
      break;
    }
    const name = Number.parseInt(before, 10) > size ? "Smaller team" : "Larger team";
    await stepper.getByRole("button", { name }).click();
    await expect(shown).not.toHaveText(before);
  }
  await expect(shown).toHaveText(label);
}

/** The team size stepper (#2141) in `scope`: ‹ 4v4 ›. */
function teamSizeStepper(scope: Page | Locator): Locator {
  return scope.getByRole("group", { name: "Team size" });
}

/**
 * The Team size in `scope` shows `size`, and with `locked` cannot be
 * changed there, both arrows off: a party member's follows its leader
 * (#2107), a Team Build's editor shows the size it was made at (#2109).
 */
export async function expectTeamSize(
  scope: Page | Locator,
  size: 1 | 2 | 4 | 8,
  { locked = false }: { readonly locked?: boolean } = {},
): Promise<void> {
  const stepper = teamSizeStepper(scope);
  await expect(stepper.locator(".mode-rail-size-value")).toHaveText(
    `${String(size)}v${String(size)}`,
  );
  if (locked) {
    await expect(stepper.getByRole("button", { disabled: true })).toHaveCount(2);
  }
}

/** The Team size in `scope` is at `size`, and › goes no larger: 8v8 is no Random Arena (#2022). */
export async function expectTeamSizeAtMost(scope: Page | Locator, size: 1 | 2 | 4): Promise<void> {
  await expectTeamSize(scope, size);
  await expect(teamSizeStepper(scope).getByRole("button", { name: "Larger team" })).toBeDisabled();
}

/**
 * The lobby every page hosts from load (#1526), on Hosted Game (#1525),
 * opened to friends (#1682); its invite link (#2100). It plays `size`
 * a side on `map`, 1v1 on ember-pits unless said: the sidebar's
 * stored size (#2104) is 4v4, which most specs do not want.
 */
export async function hostLobby(
  page: Page,
  { size = 1, map = "ember-pits" }: { readonly size?: 1 | 2 | 4 | 8; readonly map?: string } = {},
): Promise<string> {
  await openRail(page, "Hosted Game");
  await expect(page.locator(".lobby-panel")).toBeVisible();
  await awaitLobby(page);
  await setTeamSize(page, size);
  // A size keeps a map that suits it: pick the map after the size.
  const maps = page.locator(".lobby-map select");
  await maps.selectOption(map);
  await expect(maps).toHaveValue(map);
  await openToFriends(page);
  return copyInvite(page);
}

/**
 * Save `size` copies of the active character as a Team Build, named
 * after it, so a side can propose it in the Team Lobby and play it
 * (#1525): every hosted lobby is a Team Lobby, and a spec plays the
 * character it brought. `size` copies make a side of that many with no
 * bot (#2029), in a lobby of that team size (#2104): a Team Build of that
 * size (#2109), picked in the sidebar first. A 1v1 needs none: it plays
 * the active character (#2141). Ends on Team Builder; returns the Team
 * Build's name.
 */
export async function saveSoloTeam(page: Page, size: 2 | 4 | 8): Promise<string> {
  await openRail(page, "Random Arena");
  const picked = page.locator('.play-card-open[aria-pressed="true"] .play-card-name');
  const name = (await picked.textContent())?.trim() ?? "";
  expect(name, "a character is picked").not.toBe("");
  await openRail(page, "Team Builder");
  await setTeamSize(page, size);
  await page.getByRole("button", { name: "New team build", exact: true }).click();
  const teamName = `${String(size)} × ${name}`;
  await page.getByLabel("team name").fill(teamName);
  // A Team Build is its size in blank members (#2225): the character is
  // dragged onto each.
  await page.getByRole("tab", { name: "My characters", exact: true }).click();
  const pick = page.locator(".team-pick").filter({
    has: page.locator(".team-pick-name").getByText(name, { exact: true }),
  });
  const names = page.locator(".team-grid .team-row-name");
  for (let copy = 0; copy < size; copy += 1) {
    await pick.dragTo(page.locator(".team-grid .team-row").nth(copy));
    await expect(names.nth(copy)).toHaveText(name);
  }
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator(".toast")).toHaveText("Saved");
  await expect(page.locator(".screen-teams")).toBeVisible();
  return teamName;
}

/** The vote's title: a 1v1 chooses a character, not a Team Build (#2387). */
export const VOTE_STAGE = /^(Choose a team build|Choose your character)$/;

const SOLO_PICK = '.team-lobby-solo .play-card-open[aria-pressed="true"]';

/** The vote's random preset team card (#4447), always the last. */
const PRESET_VOTE = '.team-lobby-proposals .play-card-open[aria-label="Random preset team"]';

/** Take seat `seat` of the claim stage, which readies the player (#2872). */
async function takeSeat(page: Page, seat: number): Promise<void> {
  await expect(page.locator(".team-lobby-stage")).toHaveText("Take a character");
  await page.locator(".team-lobby-seat").nth(seat).click();
}

/** Whether `page` is a 1v1's: its click ends both stages, with no seat to take (#2387). */
async function isSolo(page: Page): Promise<boolean> {
  const stage = page.locator(".team-lobby-stage");
  await expect(stage).toHaveText(VOTE_STAGE);
  return (await stage.textContent()) === "Choose your character";
}

/**
 * Propose `team` in the Team Lobby's vote, as a player does (#2116):
 * open Your Team Builds and click its row (#4383). A
 * page that brought its starter twice has two Team Builds of that name,
 * which propose the same: the first is as good as any. Resolves once
 * the proposal is the side's.
 */
export async function proposeTeam(page: Page, team: string): Promise<void> {
  const proposals = page.locator(".team-lobby-proposals .play-card");
  const before = await proposals.count();
  await page.getByRole("button", { name: "Your Team Builds", exact: true }).click();
  const drawer = page.getByRole("complementary", { name: "Your Team Builds" });
  await drawer
    .getByRole("button", { name: `Propose ${team}`, exact: true })
    .first()
    .click();
  await expect(drawer).toBeHidden();
  await expect(proposals).not.toHaveCount(before);
}

/**
 * The Team Lobby (#1460) of each page's own build: each page proposes its
 * Team Build `team`, or in a 1v1, with no `team`, sees its active
 * character picked for it (#2141, #2387). Everyone is ready, then each takes
 * its side's seat `seat`, the first unless said, and is ready again.
 * Resolves once each page's HUD shows the player, held in its spawn
 * until the match starts (#3818).
 */
export async function enterOwnTeams(
  players: readonly {
    readonly page: Page;
    readonly team?: string | undefined;
    readonly seat?: number;
  }[],
): Promise<void> {
  for (const { page, team } of players) {
    await expect(page.locator(".team-lobby-stage")).toHaveText(VOTE_STAGE);
    if (team === undefined) {
      await expect(
        page.locator('.team-lobby-solo .play-card-open[aria-pressed="true"]'),
      ).toHaveCount(1);
    } else {
      await proposeTeam(page, team);
    }
  }
  // A vote readies (#2872): the 1v1's pick, or the side's first proposal.
  const solo = players[0] !== undefined && (await isSolo(players[0].page));
  for (const { page } of players) {
    await page
      .locator(solo ? SOLO_PICK : ".team-lobby-proposals .play-card-open")
      .first()
      .click();
  }
  for (const { page, seat } of solo ? [] : players) {
    await takeSeat(page, seat ?? 0);
  }
  for (const { page } of players) {
    await expect(page.locator(".hud-bar-health .hud-bar-label")).toContainText("hp");
  }
}

/**
 * `enterOwnTeams`, then the pre-match waited out: resolves once the
 * match is running on each page.
 */
export async function playOwnTeams(players: Parameters<typeof enterOwnTeams>[0]): Promise<void> {
  await enterOwnTeams(players);
  await waitForMatchStart(players.map(({ page }) => page));
}

/**
 * The Team Lobby (#1460) for a spec that needs a match and not a
 * particular character: nobody proposes, and everyone votes for a random
 * preset team (#4447), so each side plays one. Everyone is ready, then each takes its side's seat `seats[i]`,
 * the first unless said, and is ready again. Resolves once each page's
 * HUD shows the player, held in its spawn until the match starts (#3818).
 */
export async function enterHouseTeams(
  pages: readonly Page[],
  seats: readonly number[] = [],
): Promise<void> {
  for (const page of pages) {
    await expect(page.locator(".team-lobby-stage")).toHaveText(VOTE_STAGE);
  }
  const solo = pages[0] !== undefined && (await isSolo(pages[0]));
  for (const page of pages) {
    await page.locator(solo ? SOLO_PICK : PRESET_VOTE).click();
  }
  for (const [index, page] of (solo ? [] : pages).entries()) {
    await takeSeat(page, seats[index] ?? 0);
  }
  for (const page of pages) {
    await expect(page.locator(".hud-bar-health .hud-bar-label")).toContainText("hp");
  }
}

/**
 * `enterHouseTeams`, then the pre-match waited out: resolves once the
 * match is running on each page.
 */
export async function playHouseTeams(
  pages: readonly Page[],
  seats: readonly number[] = [],
): Promise<void> {
  await enterHouseTeams(pages, seats);
  await waitForMatchStart(pages);
}

/**
 * Wait out the pre-match (#3818): the host holds everyone in the spawn
 * until all are in, at most 20 s, then counts down, 1 s in the e2e build
 * (#3855). Resolves once each page's centre line is gone, so the match is
 * really running, and its spawn bubble (#3909) has faded out, so a spec
 * that reads the pixels round you right after reads none of the curtain.
 */
export async function waitForMatchStart(pages: readonly Page[]): Promise<void> {
  for (const page of pages) {
    await expect(page.locator(".hud-pre-match")).toBeHidden({ timeout: 25_000 });
    await expect(page.locator("#viewport")).not.toHaveAttribute("data-spawn-bubble");
  }
}

/**
 * A match in a lobby of one, which `canStart` allows: what Quick Match
 * was for the tests that need nobody else, but for the one bot of the
 * preset team its empty side plays (#2029). The player plays the active
 * character, as a 1v1 does (#2141). Resolves once the HUD shows the
 * player, so the match is really on. Starts from the menu.
 *
 * It costs about 22 s on CI (#3866): about 7.5 s of it is the wait for the
 * drawn scene (#3852), about 6.6 s the team lobby. A test that starts one
 * and then polls pixels or takes screenshots budgets for it, with
 * `test.slow()` once it nears its 60 s.
 */
export async function startSoloMatch(page: Page): Promise<void> {
  await hostLobby(page);
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  await playOwnTeams([{ page }]);
}
