import { expect, test, type Locator, type Page } from "@playwright/test";

import { en } from "../apps/web/src/i18n/en.js";
import { RECORDS_CHANNEL, recordMessage } from "../apps/web/src/net/transport/broadcast-records.js";
import { matchRecordEvent } from "../apps/web/src/net/transport/match-records.js";
import { STARTER_BUILDS } from "../packages/game-core/src/starter-builds.js";
import {
  MATCH_RECORD_VERSION,
  recordTemplate,
  type MatchRecord,
} from "../packages/game-session/src/match-record.js";
import { overlaps, type Box } from "./helpers/boxes.js";
import { hudCorner, hudMenuRow, leaveMatch } from "./helpers/hud-menu.js";
import { joinFriend, openRail } from "./helpers/menu.js";
import { hostLobby, openPeers, playOwnTeams } from "./helpers/peers.js";
import { openMenu } from "./helpers/player.js";

const played = (index: number): string => {
  const build = STARTER_BUILDS[index];
  if (build === undefined) {
    throw new Error("no such starter build");
  }
  return recordTemplate(build);
};

test("Clone saves a finished match's team as a Team Build and opens it (#2585)", async ({
  page,
}) => {
  const now = Date.now();
  const record: MatchRecord = {
    v: MATCH_RECORD_VERSION,
    mode: "team-arena",
    map: "arena-crossroads",
    endedAt: Math.floor(now / 1000) - 60,
    durationSeconds: 245,
    winningTeam: 0,
    endReason: "annihilation",
    teams: [
      {
        players: [
          { name: "Ann", guildTag: null, bot: false, pubkey: "a".repeat(64), template: played(0) },
          { name: "Bob", guildTag: null, bot: false, pubkey: "a".repeat(64), template: played(1) },
        ],
      },
      {
        players: [
          { name: "Bot A", guildTag: null, bot: true, pubkey: null, template: played(2) },
          { name: "Bot B", guildTag: null, bot: true, pubkey: null, template: played(3) },
        ],
      },
    ],
  };
  const event = matchRecordEvent(record, now);
  if (event === undefined) {
    throw new Error("record too big");
  }

  await page.goto("./");
  await openRail(page, "Matches");
  // Posted as a finished match's host does in this build: the Matches page hears it.
  await page.evaluate(
    ([channel, message]) => {
      const post = new BroadcastChannel(channel);
      post.postMessage(message);
      post.close();
    },
    [RECORDS_CHANNEL, recordMessage(event)] as const,
  );
  await page.locator(".match-row-head").click();
  const teams = page.locator(".match-detail .play-card");
  await expect(page.getByRole("tab")).toHaveText(["Team 1 · Won", "Team 2 · Lost"]);
  await expect(teams).toHaveCount(1);
  await expect(teams.first().locator(".play-card-member")).toHaveCount(2);
  await teams.first().getByRole("button", { name: "Clone", exact: true }).click();

  await expect(page.locator(".team-editor")).toBeVisible();
  await expect(page.getByLabel("team name")).toHaveValue("Ann's team");
  await expect(page.locator(".team-row-name")).toHaveText(["Ann", "Bob"]);

  // Saved already: leaving goes straight back to Matches.
  await page.keyboard.press("Escape");
  await expect(page.locator(".screen-matches")).toBeVisible();
  await openRail(page, "Team Builder");
  await expect(
    page.locator(".screen-teams .play-card-name", { hasText: /^Ann's team$/ }),
  ).toBeVisible();
});

test("Clone saves a finished 1v1's side as a character and opens it (#2885)", async ({ page }) => {
  const now = Date.now();
  const record: MatchRecord = {
    v: MATCH_RECORD_VERSION,
    mode: "team-arena",
    map: "arena-crossroads",
    endedAt: Math.floor(now / 1000) - 60,
    durationSeconds: 245,
    winningTeam: 0,
    endReason: "annihilation",
    teams: [
      {
        players: [
          { name: "Ann", guildTag: null, bot: false, pubkey: "a".repeat(64), template: played(0) },
        ],
      },
      {
        players: [{ name: "Bot A", guildTag: null, bot: true, pubkey: null, template: played(2) }],
      },
    ],
  };
  const event = matchRecordEvent(record, now);
  if (event === undefined) {
    throw new Error("record too big");
  }

  await page.goto("./");
  await openRail(page, "Matches");
  await page.evaluate(
    ([channel, message]) => {
      const post = new BroadcastChannel(channel);
      post.postMessage(message);
      post.close();
    },
    [RECORDS_CHANNEL, recordMessage(event)] as const,
  );
  await page.locator(".match-row-head").click();
  await page
    .locator(".match-detail .play-card")
    .getByRole("button", { name: "Clone", exact: true })
    .click();

  await expect(page.getByLabel("character name")).toHaveValue("Ann");
  await expect(page.getByText("Cloned Ann")).toBeVisible();
});

test("shows only the 50 most recent matches of the past 7 days (#3133), with no note saying so (#3186)", async ({
  page,
}) => {
  const now = Date.now();
  const nowSeconds = Math.floor(now / 1000);
  const record = (endedAt: number, durationSeconds: number): MatchRecord => ({
    v: MATCH_RECORD_VERSION,
    mode: "team-arena",
    map: "arena-crossroads",
    endedAt,
    durationSeconds,
    winningTeam: 0,
    endReason: "annihilation",
    teams: [
      {
        players: [
          { name: "Ann", guildTag: null, bot: false, pubkey: "a".repeat(64), template: played(0) },
        ],
      },
      {
        players: [{ name: "Bot A", guildTag: null, bot: true, pubkey: null, template: played(2) }],
      },
    ],
  });
  // 55 recent ones, a minute apart, each its own duration; and one 8 days old, lasting 99:59.
  const records = [
    ...Array.from({ length: 55 }, (_, index) => record(nowSeconds - 60 * (index + 1), 60 + index)),
    record(nowSeconds - 8 * 24 * 3600, 5999),
  ];
  const messages = records.map((one) => {
    const event = matchRecordEvent(one, now);
    if (event === undefined) {
      throw new Error("record too big");
    }
    return recordMessage(event);
  });

  await page.goto("./");
  await openRail(page, "Matches");
  await expect(page.locator(".matches-note")).toBeVisible();
  await page.evaluate(
    ([channel, all]) => {
      const post = new BroadcastChannel(channel);
      for (const message of all) {
        post.postMessage(message);
      }
      post.close();
    },
    [RECORDS_CHANNEL, messages] as const,
  );
  await expect(page.locator(".match-row")).toHaveCount(50);
  await expect(page.locator(".match-duration", { hasText: "99:59" })).toHaveCount(0);
  // The newest is on top; the five oldest recent ones went.
  await expect(page.locator(".match-duration").first()).toHaveText("1:00");
  await expect(page.locator(".match-duration").last()).toHaveText("1:49");
  await expect(page.locator(".matches-recent")).toHaveCount(0);
});

test("My matches keeps the ended match: builds, scores and charts; not one left before its end (#3848, #3903)", async ({
  browser,
}) => {
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    // On Crossroads, an Annihilation map: the guest quitting ends it (#846).
    await openMenu(host, "Host");
    const invite = await hostLobby(host, { size: 1, map: "arena-crossroads" });
    await openMenu(guest, "Guest");
    await joinFriend(guest, invite);
    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 2" }).click();
    await host.getByRole("button", { name: "Ready", exact: true }).click();
    await guest.getByRole("button", { name: "Ready", exact: true }).click();
    await host.getByRole("button", { name: "start match" }).click();
    await playOwnTeams([{ page: host }, { page: guest, seat: 0 }]);
    await expect(hudCorner(guest)).toBeVisible();
    // The guest quits before the end: no record. The host wins, and keeps
    // the match as it leaves, the charts in.
    const leave = await hudMenuRow(guest, "leave");
    await leave.getByRole("button", { name: "leave match" }).click();
    await leave.getByRole("button", { name: "yes" }).click();
    await expect(host.locator(".hud-summary .match-charts-svg")).toBeVisible();
    await host.locator(".hud-end-line").getByRole("button", { name: "Now" }).click();
    await expect(host.locator(".lobby-panel")).toBeVisible();

    await openRail(host, "Matches");
    const mine = host.getByRole("button", { name: "My matches" });
    await mine.click();
    await expect(mine).toHaveAttribute("aria-pressed", "true");
    // The pages share one storage, so the guest's would be listed too.
    const rows = host.locator(".match-row");
    await expect(rows).toHaveCount(1);
    // Your result on the row, the teams in the opened row (#4419).
    await expect(rows.first().locator(".match-result")).toHaveText(/^(Won|Lost|Draw|Unfinished)$/);
    await rows.first().locator(".match-row-head").click();
    const views = host.locator(".match-view-tabs");
    await expect(views.getByRole("tab")).toHaveText(["Builds", "Stats", "Diagram"]);
    await expect(host.locator(".match-detail .play-card")).toBeVisible();
    await views.getByRole("tab", { name: "Stats" }).click();
    await expect(host.locator(".match-detail .match-summary-panel").first()).toBeVisible();
    await views.getByRole("tab", { name: "Diagram" }).click();
    await expect(host.locator(".match-detail .match-charts-svg")).toBeVisible();
  } finally {
    await context.close();
  }
});

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error("nothing drawn to measure");
  }
  return box;
}

test("Watch plays a kept match again, from its end screen and from Matches (#6133)", async ({
  browser,
}) => {
  // A match, then twice its replay, in software-rendered frames.
  test.setTimeout(300_000);
  const { context, pages } = await openPeers(browser, 2);
  const [host, guest] = pages as [Page, Page];

  try {
    // As above: the guest quitting ends it, and the host wins.
    await openMenu(host, "Host");
    const invite = await hostLobby(host, { size: 1, map: "arena-crossroads" });
    await openMenu(guest, "Guest");
    await joinFriend(guest, invite);
    await host.getByRole("button", { name: "join team 1" }).click();
    await guest.getByRole("button", { name: "join team 2" }).click();
    await host.getByRole("button", { name: "Ready", exact: true }).click();
    await guest.getByRole("button", { name: "Ready", exact: true }).click();
    await host.getByRole("button", { name: "start match" }).click();
    await playOwnTeams([{ page: host }, { page: guest, seat: 0 }]);
    await expect(hudCorner(guest)).toBeVisible();
    await leaveMatch(guest);
    const endLine = host.locator(".hud-end-line");
    const watch = endLine.getByRole("button", { name: en["replay.watch"], exact: true });
    const now = endLine.getByRole("button", { name: en["queue.now"], exact: true });
    await expect(watch).toBeVisible();
    await guest.close();

    // The live end first (#6141): upright the chat's button is under the whole
    // column, on a phone on its side left of it.
    const desk = host.viewportSize();
    const chatToggle = host.locator(".chat-toggle");
    const endColumn = host.locator(".hud-end");
    const summary = host.locator(".hud-summary");
    const panels = summary.locator(".match-summary-panel");
    const expectEndClearsChat = async (): Promise<void> => {
      const toggle = await boxOf(chatToggle);
      expect(overlaps(await boxOf(endLine), toggle)).toBe(false);
      for (const above of [endColumn, summary]) {
        const box = await boxOf(above);
        expect(box.y + box.height).toBeLessThanOrEqual(toggle.y);
      }
    };
    const expectEndBesideChat = async (): Promise<void> => {
      const toggle = await boxOf(chatToggle);
      expect(toggle.x + toggle.width).toBeLessThanOrEqual((await boxOf(endColumn)).x);
    };
    await expect(panels.first()).toBeVisible();
    // The way back to the lobby counts down by Date.now: it stands still while
    // the layout is measured, however slow the frames, and runs on after.
    const resumeCountdown = await host.evaluateHandle(() => {
      const now = Date.now.bind(Date);
      const held = now();
      Date.now = () => held;
      return () => {
        const late = now() - held;
        Date.now = () => now() - late;
      };
    });
    for (const width of [390, 360]) {
      await host.setViewportSize({ width, height: 740 });
      await expect(expectEndClearsChat).toPass({ timeout: 20_000 });
      // The compass is gone, so both buttons take the click (#6144).
      await expect(host.locator(".compass")).toHaveCSS("visibility", "hidden");
      for (const button of [now, watch]) {
        await button.click({ trial: true });
      }
    }
    await host.setViewportSize({ width: 740, height: 360 });
    await expect(expectEndBesideChat).toPass({ timeout: 20_000 });
    if (desk !== null) {
      await host.setViewportSize(desk);
    }
    await resumeCountdown.evaluate((resume) => {
      resume();
    });
    await watch.click();

    const bar = host.locator(".replay-bar");
    await expect(bar).toBeVisible();
    await expect(host.locator(".hud-watching")).toHaveText(en["replay.title"]);
    // It opens on whoever kept it.
    await expect(host.locator(".hud-target")).toContainText("Host");
    // Space pauses and plays.
    await expect(bar.locator(".replay-time")).not.toHaveText(/^0:00 /);
    await host.keyboard.press("Space");
    await expect(bar.locator(".replay-play")).toHaveText(en["replay.play"]);
    // The timeline goes to any moment, forward and back, and pause holds (#6134).
    const time = bar.locator(".replay-time");
    const [, total] = (await time.innerText()).split(" / ");
    const track = bar.locator(".replay-track");
    const box = await track.boundingBox();
    if (box === null || total === undefined) {
      throw new Error("no timeline to drag");
    }
    await host.mouse.move(box.x + 1, box.y + box.height / 2);
    await host.mouse.down();
    await host.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 4 });
    await host.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await host.mouse.up();
    await expect(bar.locator(".replay-seeking")).toBeEmpty({ timeout: 60_000 });
    await expect(time).not.toHaveText(/^0:00 /);
    await expect(time).not.toHaveText(new RegExp(`^${total} `));
    await host.keyboard.press("Home");
    await expect(bar.locator(".replay-seeking")).toBeEmpty({ timeout: 60_000 });
    await expect(time).toHaveText(`0:00 / ${total}`);
    // The countdown, not the wait for players nor the match.
    await expect(host.locator(".hud-pre-match")).toContainText(/\d/);
    // The followed player's bar is there to read, paused too (#6135).
    const label = bar.locator(".replay-following");
    await expect(label).toHaveText(en["replay.following"].replace("{name}", "Host"));
    await expect(bar.locator("button.hud-skill")).toHaveCount(8);
    await expect(bar.locator("button.hud-skill:enabled")).toHaveCount(0);
    // On a desktop and a phone held either way, nothing is under the strip.
    for (const size of [
      { width: 1280, height: 720 },
      { width: 740, height: 360 },
      { width: 390, height: 700 },
    ]) {
      await host.setViewportSize(size);
      await expect(async () => {
        const strip = await boxOf(bar);
        for (const above of [host.locator(".party-dock"), host.locator(".chat-toggle")]) {
          const box = await boxOf(above);
          expect(box.y + box.height).toBeLessThanOrEqual(strip.y);
        }
        const name = await boxOf(label);
        const free = await boxOf(bar.locator(".replay-free"));
        expect(free.y).toBeLessThan(name.y + name.height);
      }).toPass({ timeout: 20_000 });
    }
    if (desk !== null) {
      await host.setViewportSize(desk);
    }
    // Tab follows the other side's player, V frees the camera and brings it back.
    await host.keyboard.press("Tab");
    await expect(label).not.toContainText("Host");
    await host.keyboard.press("KeyV");
    await expect(label).toHaveText(en["replay.freeCamera"]);
    await host.keyboard.press("Tab");
    await expect(label).toHaveText(/^Following /);
    await host.keyboard.press("Space");
    await expect(bar.locator(".replay-play")).toHaveText(en["replay.pause"]);
    await leaveMatch(host);
    await expect(bar).toHaveCount(0);

    // Back on the Matches page: the match is kept once, and no replay of it is.
    await host.getByRole("button", { name: "My matches" }).click();
    const rows = host.locator(".match-row");
    await expect(rows).toHaveCount(1);
    await rows.first().locator(".match-row-head").click();
    await host.locator(".match-watch").click();
    await bar.getByRole("button", { name: "4x" }).click();
    await expect(endLine.getByRole("button", { name: en["replay.watchAgain"] })).toBeVisible({
      timeout: 60_000,
    });
    // A watcher is on no side, so the winner reads by team, not as "you".
    await expect(host.locator(".hud-result")).toContainText("Team 1");
    await expect(panels.first()).toBeVisible();
    // On an upright phone the end screen's whole column ends above the chat's
    // button, so no table is long enough to reach under it (#6139).
    for (const width of [390, 360]) {
      await host.setViewportSize({ width, height: 740 });
      await expect(async () => {
        await expectEndClearsChat();
        const toggle = await boxOf(chatToggle);
        for (const panel of await panels.all()) {
          expect(overlaps(await boxOf(panel), toggle)).toBe(false);
        }
        const strip = await boxOf(bar);
        expect(toggle.y + toggle.height).toBeLessThanOrEqual(strip.y);
      }).toPass({ timeout: 20_000 });
    }
    // On its side, the scoreboard alone is above the column: a table shows
    // whole, the next by scrolling (#6141).
    for (const size of [
      { width: 740, height: 360 },
      { width: 667, height: 375 },
    ]) {
      await host.setViewportSize(size);
      await expect(async () => {
        await expectEndBesideChat();
        await expect(host.locator(".hud-target")).toBeHidden();
        await expect(host.locator(".hud-watching")).toBeHidden();
        const room = await boxOf(summary);
        expect(room.y + room.height).toBeLessThanOrEqual((await boxOf(bar)).y);
        const table = await boxOf(panels.first());
        expect(table.y).toBeGreaterThanOrEqual(room.y);
        expect(table.y + table.height).toBeLessThanOrEqual(room.y + room.height);
      }).toPass({ timeout: 20_000 });
    }
    if (desk !== null) {
      await host.setViewportSize(desk);
    }
    await endLine.getByRole("button", { name: en["replay.backToMatches"] }).click();
    await expect(rows).toHaveCount(1);
  } finally {
    await context.close();
  }
});

/** Two rows of humans (#4504): an 8v8 draw and a won 4v4, heard on the Matches page. */
async function hearCrowdedRows(page: Page): Promise<Locator> {
  const now = Date.now();
  const side = (team: string, size: number) => ({
    players: Array.from({ length: size }, (_, at) => ({
      name: `${team} ${String(at)}`,
      guildTag: null,
      bot: false,
      pubkey: `${team === "Red" ? "a" : "b"}${String(at)}`.padEnd(64, "0"),
      template: played(at % 4),
    })),
  });
  const records: MatchRecord[] = [
    {
      v: MATCH_RECORD_VERSION,
      mode: "gvg",
      map: "arena-crossroads",
      endedAt: Math.floor(now / 1000) - 60,
      durationSeconds: 845,
      // A draw, so the row carries a result mark too.
      winningTeam: null,
      endReason: "annihilation",
      teams: [side("Red", 8), side("Blue", 8)],
    },
    {
      v: MATCH_RECORD_VERSION,
      mode: "team-arena",
      map: "arena-canyon",
      endedAt: Math.floor(now / 1000) - 600,
      durationSeconds: 245,
      winningTeam: 0,
      endReason: "annihilation",
      teams: [side("Red", 4), side("Blue", 4)],
    },
  ];
  const messages = records.map((record) => {
    const event = matchRecordEvent(record, now);
    if (event === undefined) {
      throw new Error("record too big");
    }
    return recordMessage(event);
  });

  await page.goto("./");
  await openRail(page, "Matches");
  await page.evaluate(
    ([channel, sent]) => {
      const post = new BroadcastChannel(channel);
      for (const message of sent) {
        post.postMessage(message);
      }
      post.close();
    },
    [RECORDS_CHANNEL, messages] as const,
  );
  const heads = page.locator(".match-row-head");
  await expect(heads).toHaveCount(2);
  return heads;
}

test("a row stays one line on a 360 px phone and keeps some of its map name (#4419)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const heads = await hearCrowdedRows(page);
  await expect(heads.first().getByRole("img", { name: "GvG" })).toBeVisible();
  // One of a side's eight humans, then +7, and no duration (#4504): no more fit beside the map.
  await expect(heads.first().locator(".match-unit:visible")).toHaveCount(2);
  await expect(heads.first().locator(".match-more:visible")).toHaveText(["+7", "+7"]);
  await expect(heads.first().locator(".match-duration")).toBeHidden();
  await expect(heads.first().locator(".match-when-short")).toBeVisible();
  await expect(heads.first().locator(".match-result")).toHaveText("Draw");
  // On a phone the host badge shrinks to a mark, still named, so the map name has room.
  await expect(
    heads.first().getByRole("img", { name: en["matches.hostReportedTitle"] }),
  ).toBeVisible();
  await expectOneLine(heads);
});

test("a row on a wide screen shows every human of an 8v8, on one line (#4504)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const heads = await hearCrowdedRows(page);
  await expect(heads.first().locator(".match-unit:visible")).toHaveCount(16);
  await expect(heads.first().locator(".match-more:visible")).toHaveCount(0);
  await expectOneLine(heads);
});

test("between a phone and a wide screen a row shows fewer of each side, on one line (#4504)", async ({
  page,
}) => {
  const heads = await hearCrowdedRows(page);
  // Tablets, landscape phones and small laptops: the caps step with the row's width.
  for (const [width, cap] of [
    [600, 1],
    [800, 2],
    [1024, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 720 });
    await expect(heads.first().locator(".match-unit:visible")).toHaveCount(2 * cap);
    await expect(heads.first().locator(".match-more:visible")).toHaveText([
      `+${String(8 - cap)}`,
      `+${String(8 - cap)}`,
    ]);
    await expectOneLine(heads);
  }
});

/** Every piece of each row on one line, inside it, with some of its map name (#4419). */
async function expectOneLine(heads: Locator): Promise<void> {
  for (const head of await heads.all()) {
    const { tops, overflow, map } = await head.evaluate((row) => {
      // What shows: a hidden child has no box to measure.
      const children = [...row.children]
        .filter((child) => child.getClientRects().length > 0)
        .map((child) => child.getBoundingClientRect());
      const edge = row.getBoundingClientRect().right;
      return {
        tops: children.map(({ top }) => Math.round(top)),
        overflow: Math.max(...children.map(({ right }) => right)) - edge,
        map: row.querySelector(".match-map")?.clientWidth ?? 0,
      };
    });
    // Every piece on one line, and inside the row: nothing wraps, nothing spills.
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(12);
    expect(overflow).toBeLessThanOrEqual(0);
    // The map tells a match apart: the badge gives way first, so some of it shows.
    expect(map).toBeGreaterThan(24);
  }
}
