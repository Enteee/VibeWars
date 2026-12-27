/**
 * The Matches page (#2532): the finished matches hosts publish on Nostr
 * (#2528), newest first, live while the page is open. Every record is
 * the host's word only, and every row says so. My matches (#3903) shows
 * this browser's own ended matches instead, each with its score table
 * and charts.
 */

import { decodeTemplateCode, type MatchEndReason } from "@vibewars/game-core";
import {
  LOBBY_MODES,
  type LobbyMode,
  type MatchRecordPlayer,
  type MatchRecordTeam,
} from "@vibewars/game-protocol";
import { MATCH_RECORD_VERSION, type MatchRecord } from "@vibewars/game-session";

import { mapName } from "../i18n/game-names.js";
import { t, type MessageKey } from "../i18n/index.js";
import { keySignet } from "../identity/key-signet.js";
import type {
  HeardMatchRecord,
  MatchRecordWatch,
  MatchRecordWatchHandlers,
} from "../net/transport/match-records.js";
import { recordedHere } from "../replay/recorded-here.js";
import { decodeTemplate } from "../storage/gw1-template.js";
import type { MatchRecord as KeptMatch } from "../storage/match-history.js";
import { isTeamBuildSize } from "../storage/schema.js";
import { lookOfCharacter, teamFigureCard, type TeamFigureMember } from "./character-card.js";
import { formatClock } from "./hud.js";
import { button, h, screenBar, syncList, wordmark } from "./kit.js";
import { chartRoster, renderMatchCharts } from "./match-charts.js";
import { renderSummary, summaryTables } from "./match-summary.js";
import { MATCH_KINDS, MATCH_SIZES, matchesFilter, sessionFilter } from "./matches-filter.js";
import {
  SIGNET_HEADING_PX,
  SIGNET_ROW_PX,
  playerLabelText,
  signetElement,
} from "./player-label.js";
import { railIconUrl, railLabel, railScreen, type RailEntry } from "./rail.js";
import { hallHolds, type HallHold } from "./vault-screen.js";

/** The most records the page holds; the oldest goes first. */
export const MATCHES_KEPT = 50;

/** How long ago a match may have ended and still be on the page (#3133). */
export const MATCHES_MAX_AGE_SECONDS = 7 * 24 * 3600;

/** How often the page redraws its relative times, and lets aged-out matches go. */
const MATCHES_REFRESH_MS = 60_000;

const END_REASONS = {
  score: "matches.endScore",
  time: "matches.endTime",
  "sudden-death": "matches.endSuddenDeath",
  annihilation: "matches.endAnnihilation",
  morale: "matches.endMorale",
  "guild-lord": "matches.endGuildLord",
  aggression: "matches.endAggression",
  "host-left": "matches.endHostLeft",
} as const satisfies Readonly<Record<ShownRecord["endReason"], MessageKey>>;

/**
 * What a row shows (#3903): a published record, or a kept match as one,
 * which may have ended with its host leaving.
 */
type ShownRecord = Omit<MatchRecord, "endReason"> & {
  readonly endReason: MatchEndReason | "host-left";
};

export interface MatchesScreenOptions {
  readonly onSwitch: (entry: RailEntry) => void;
  /** Starts the relays' records coming; `index.ts`'s `watchRecords` in the app. */
  readonly watch: (on: MatchRecordWatchHandlers) => MatchRecordWatch;
  /** Unix milliseconds. */
  readonly now: () => number;
  /** A team's Clone (#2585): save it as a new Team Build and open it. */
  readonly onCloneTeam: (team: MatchRecordTeam) => void;
  /** This browser's kept matches (#3848), newest first: `MatchHistoryStore.list` in the app. */
  readonly history: () => Promise<readonly KeptMatch[]>;
  /** The replay a kept match has here (#6133), if any, by the build it was recorded on. */
  readonly replayOf: (kept: KeptMatch) => Promise<{ readonly buildHash: string } | undefined>;
  readonly onWatch: (kept: KeptMatch) => void;
  /** The player key's public key, hex: My matches are the ones kept under it. */
  readonly pubkey: string;
}

/** What an opened row can do. */
type RowActions = Pick<MatchesScreenOptions, "onCloneTeam" | "replayOf" | "onWatch">;

/** A row's match (#3903): a published record, or one this browser kept. */
interface ShownMatch {
  readonly id: string;
  readonly record: ShownRecord;
  /** This browser's own record of it, whose team was the player's, its table and charts. */
  readonly kept: KeptMatch | undefined;
}

/** A kept match as a row reads it (#3903), one its host left included. */
export function keptAsRecord(kept: KeptMatch): ShownRecord {
  const { ended } = kept;
  return {
    v: MATCH_RECORD_VERSION,
    mode: kept.mode,
    map: kept.mapId,
    endedAt: Math.floor(kept.endedAt / 1000),
    durationSeconds: kept.durationSeconds,
    winningTeam: ended.winningTeam,
    endReason: ended.endReason,
    teams: ended.teams,
  };
}

/** My matches (#3903): the ones kept under `pubkey`, newest first as `kept` comes. */
export function myMatches(kept: readonly KeptMatch[], pubkey: string): ShownMatch[] {
  return kept
    .filter((match) => match.pubkey === pubkey)
    .map((match) => ({ id: match.id, record: keptAsRecord(match), kept: match }));
}

export interface MatchesScreen {
  /** Stops listening: the page is gone. */
  close(): void;
}

/**
 * The records the page shows (#3133): none that ended more than
 * `MATCHES_MAX_AGE_SECONDS` before `nowSeconds`, newest first, at most
 * `MATCHES_KEPT`.
 */
export function recentMatches(
  records: readonly HeardMatchRecord[],
  nowSeconds: number,
): HeardMatchRecord[] {
  return records
    .filter((heard) => heard.record.endedAt >= nowSeconds - MATCHES_MAX_AGE_SECONDS)
    .sort((a, b) => b.record.endedAt - a.record.endedAt)
    .slice(0, MATCHES_KEPT);
}

/** The words for how long ago, in full and as a phone's row has room for (#4504). */
const AGO_KEYS = {
  long: ["matches.justNow", "matches.minutesAgo", "matches.hoursAgo", "matches.daysAgo"],
  short: [
    "matches.justNowShort",
    "matches.minutesAgoShort",
    "matches.hoursAgoShort",
    "matches.daysAgoShort",
  ],
} as const;

/** `endedAt` (unix seconds) as how long before `nowSeconds` it was. */
export function relativeTime(
  endedAt: number,
  nowSeconds: number,
  form: keyof typeof AGO_KEYS = "long",
): string {
  const [now, minutes, hours, days] = AGO_KEYS[form];
  const ago = Math.max(0, nowSeconds - endedAt);
  if (ago < 60) {
    return t(now);
  }
  if (ago < 3600) {
    return t(minutes, { count: Math.floor(ago / 60) });
  }
  if (ago < 86_400) {
    return t(hours, { count: Math.floor(ago / 3600) });
  }
  return t(days, { count: Math.floor(ago / 86_400) });
}

/** "Won", "Lost", "Draw" or, its host gone, "Unfinished", for team `team` of `record`. */
function teamResult(record: ShownRecord, team: number): string {
  if (record.endReason === "host-left") {
    return t("matches.unfinished");
  }
  if (record.winningTeam === null) {
    return t("matches.draw");
  }
  return t(record.winningTeam === team ? "matches.won" : "matches.lost");
}

/**
 * The closed row's result (#4419): yours when you played it, else only a
 * draw. Whoever else won waits for the opened row, which names the teams.
 */
function rowResult({ record, kept }: ShownMatch): string | undefined {
  if (kept !== undefined) {
    return teamResult(record, kept.selfTeam);
  }
  if (record.winningTeam === null && record.endReason !== "host-left") {
    return t("matches.draw");
  }
  return undefined;
}

/**
 * How many units a closed row's group shows before `+N` (#4504), one cap
 * per step of the row's width: the narrowest row shows the first.
 */
export const ROW_PLAYER_CAPS = [1, 2, 4, 8] as const;

/**
 * A human on the closed row (#4504): their signet alone (#4520), no name
 * and no profession; the opened match's cards show who played what.
 */
function playerUnit(pubkey: string): HTMLElement {
  const unit = h("span", "match-unit");
  unit.appendChild(signetElement(keySignet(pubkey), 12));
  return unit;
}

/**
 * One side of the closed row: its humans' units, up to the widest cap,
 * then a `+N` for the rest at each cap it passes. Each unit and each
 * count carries the step it shows from (`data-step`), and the row's width
 * picks the step (CSS), so a resize needs no redraw.
 */
function playerGroup(
  players: readonly MatchRecordPlayer[],
  label: string,
  result: "" | " is-winner" | " is-loser",
): HTMLElement {
  const group = h("span", `match-players${result}`);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", label);
  const humans = players.filter(
    (player): player is MatchRecordPlayer & { readonly pubkey: string } =>
      !player.bot && player.pubkey !== null,
  );
  humans.slice(0, ROW_PLAYER_CAPS.at(-1)).forEach(({ pubkey }, index) => {
    const step = ROW_PLAYER_CAPS.findIndex((cap) => index < cap);
    group.appendChild(playerUnit(pubkey)).setAttribute("data-step", String(step));
  });
  ROW_PLAYER_CAPS.forEach((cap, step) => {
    if (humans.length > cap) {
      group
        .appendChild(
          h("span", "match-more", t("matches.morePlayers", { count: humans.length - cap })),
        )
        .setAttribute("data-step", String(step));
    }
  });
  return group;
}

/**
 * The closed row's players (#4504), humans only: the winners, a divider,
 * then every other team's. A draw or an unfinished match is its teams in
 * order, a divider between each. A side of bots only shows nothing, and
 * with no humans at all there is nothing.
 */
function rowPlayers(record: ShownRecord): HTMLElement[] {
  const winner = record.endReason === "host-left" ? null : record.winningTeam;
  const groups =
    winner === null
      ? record.teams.map(({ players }, team) =>
          playerGroup(players, t("matches.teamN", { n: team + 1 }), ""),
        )
      : [
          playerGroup(record.teams[winner]?.players ?? [], t("matches.winners"), " is-winner"),
          playerGroup(
            record.teams.flatMap(({ players }, team) => (team === winner ? [] : players)),
            t("matches.losers"),
            " is-loser",
          ),
        ];
  if (groups.every((group) => group.children.length === 0)) {
    return [];
  }
  const row = h("span", "match-row-players");
  groups.forEach((group, at) => {
    if (at > 0) {
      row.appendChild(h("span", "match-split")).setAttribute("aria-hidden", "true");
    }
    row.appendChild(group);
  });
  return [row];
}

/** A player as a team card's member row: its name, and the look its template says. */
function playerMember(player: MatchRecordPlayer): TeamFigureMember {
  const name = playerLabelText(player.name, player.guildTag, 0);
  const decoded = decodeTemplate(player.template, "", 0);
  const label = player.bot ? t("matches.bot", { name }) : name;
  const heading = h("span", "match-player-heading");
  heading.title = label;
  if (player.pubkey !== null) {
    heading.appendChild(signetElement(keySignet(player.pubkey), SIGNET_HEADING_PX));
  }
  heading.appendChild(h("span", "match-player-name", label));
  return {
    look: decoded.ok ? lookOfCharacter(decoded.character, undefined) : undefined,
    label,
    heading,
  };
}

/**
 * A team's Clone (#2585): a Team Build, or a character for a 1v1's side
 * (#2885). None for any other size, disabled when a build in it can't be
 * read. One press, one copy.
 */
function cloneButton(players: MatchRecordTeam, onClone: () => void): HTMLElement[] {
  const size = players.players.length;
  if (size !== 1 && !isTeamBuildSize(size)) {
    return [];
  }
  const clone = button(t("matches.clone"), "play-card-clone", () => {
    clone.disabled = true;
    onClone();
  });
  if (players.players.some((player) => !decodeTemplateCode(player.template).ok)) {
    clone.disabled = true;
    clone.title = t(size === 1 ? "matches.buildUnreadable" : "matches.teamUnreadable");
  }
  return [clone];
}

function teamDetail(
  record: ShownRecord,
  team: number,
  players: MatchRecordTeam,
  onCloneTeam: (team: MatchRecordTeam) => void,
): HTMLElement {
  const section = h("section", "match-detail-team");
  section.appendChild(
    teamFigureCard({
      title: h(
        "h4",
        "match-detail-result",
        t("matches.teamResult", { team: team + 1, result: teamResult(record, team) }),
      ),
      members: players.players.map(playerMember),
      actions: cloneButton(players, () => {
        onCloneTeam(players);
      }),
    }),
  );
  return section;
}

/** A kept match's score table, as its end panel showed it (#3903). */
function keptTables(kept: KeptMatch): ReturnType<typeof summaryTables> {
  return summaryTables(
    kept.ended.summary,
    kept.selfId,
    kept.selfTeam,
    kept.ended.winningTeam ?? undefined,
    new Set(kept.bots),
  );
}

/**
 * A kept match's views (#3903): Builds, Stats and Diagram, a tab each,
 * Builds open. A match whose charts never came says so under Diagram.
 */
function keptViews(kept: KeptMatch, builds: HTMLElement, on: RowActions): HTMLElement {
  const views = h("div", "match-views");
  const top = views.appendChild(h("div", "match-views-top"));
  const tabs = top.appendChild(h("div", "match-tabs match-view-tabs"));
  tabs.setAttribute("role", "tablist");
  const panel = views.appendChild(h("div", "match-tab-panel"));
  panel.setAttribute("role", "tabpanel");
  const show: Record<"builds" | "stats" | "diagram", () => HTMLElement> = {
    builds: () => builds,
    stats: () => {
      const stats = h("div", "match-stats");
      renderSummary(stats, keptTables(kept));
      return stats;
    },
    diagram: () => {
      const diagram = h("div", "match-diagram");
      renderMatchCharts(diagram, kept.chart ?? undefined, chartRoster(keptTables(kept)));
      return diagram;
    },
  };
  const labels = {
    builds: "matches.tabBuilds",
    stats: "matches.tabStats",
    diagram: "matches.tabDiagram",
  } as const satisfies Readonly<Record<keyof typeof show, MessageKey>>;
  const buttons = (Object.keys(labels) as (keyof typeof labels)[]).map((view) => {
    const tab = button(t(labels[view]), "match-tab", () => {
      choose(view);
    });
    tab.setAttribute("role", "tab");
    tab.dataset.view = view;
    return tabs.appendChild(tab);
  });
  function choose(view: keyof typeof show): void {
    for (const tab of buttons) {
      tab.setAttribute("aria-selected", String(tab.dataset.view === view));
    }
    panel.replaceChildren(show[view]());
  }
  choose("builds");
  void offerWatch(top, kept, on);
  return views;
}

/**
 * Watch (#6133), beside a kept match's views, once its replay is found
 * here. One recorded on another build would play out as another match:
 * it says so instead.
 */
async function offerWatch(top: HTMLElement, kept: KeptMatch, on: RowActions): Promise<void> {
  const replay = await on.replayOf(kept).catch((error: unknown) => {
    // As a match with none: the row is still worth reading.
    console.warn("[web] could not read a match's replay", error);
    return undefined;
  });
  if (replay === undefined) {
    return;
  }
  top.appendChild(
    recordedHere(replay)
      ? button(t("replay.watch"), "match-watch", () => {
          on.onWatch(kept);
        })
      : h("p", "match-not-watchable", t("replay.notWatchable", { version: replay.buildHash })),
  );
}

/**
 * The opened row: its teams, one at a time, a tab for each (#2585); a
 * kept match's under Builds, beside its Stats and Diagram (#3903).
 */
function matchDetail(shown: ShownMatch, on: RowActions): HTMLElement {
  const { record } = shown;
  const detail = h("div", "match-detail");
  detail.appendChild(
    h(
      "p",
      "match-detail-summary",
      t("matches.endSummary", {
        reason: t(END_REASONS[record.endReason]),
        duration: formatClock(record.durationSeconds),
      }),
    ),
  );
  const builds = shown.kept === undefined ? detail : h("div", "match-builds");
  if (shown.kept !== undefined) {
    detail.appendChild(keptViews(shown.kept, builds, on));
  }
  const tabs = builds.appendChild(h("div", "match-tabs"));
  tabs.setAttribute("role", "tablist");
  const panel = builds.appendChild(h("div", "match-tab-panel"));
  panel.setAttribute("role", "tabpanel");
  // The winner's tab first, and open (#2637); the rest, or a draw's
  // every team, in order.
  const order = record.teams
    .map((players, team) => ({ players, team }))
    .sort((a, b) => Number(b.team === record.winningTeam) - Number(a.team === record.winningTeam));
  const sections = order.map(({ team, players }) =>
    teamDetail(record, team, players, on.onCloneTeam),
  );
  const buttons = order.map(({ team }, position) => {
    const tab = button(
      t("matches.teamTab", { team: team + 1, result: teamResult(record, team) }),
      "match-tab",
      () => {
        show(position);
      },
    );
    tab.setAttribute("role", "tab");
    return tabs.appendChild(tab);
  });
  function show(position: number): void {
    buttons.forEach((tab, index) => {
      tab.setAttribute("aria-selected", String(index === position));
    });
    panel.replaceChildren(sections[position] ?? h("div"));
  }
  show(0);
  return detail;
}

/**
 * A kind's icon, a mask in the kind's colour (#2741). Beside a label it is
 * decoration; `named`, it stands in for the label and says the kind (#4419).
 */
function kindIcon(mode: LobbyMode, named = false): HTMLElement {
  const icon = h("span", "match-kind-icon");
  if (named) {
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", railLabel(mode));
    icon.title = railLabel(mode);
  } else {
    icon.setAttribute("aria-hidden", "true");
  }
  icon.style.setProperty("--icon", `url("${railIconUrl(mode)}")`);
  return icon;
}

/** A chip toggling `value` in `chosen` (#2741); `label` follows its icon. */
function filterChip<T>(
  label: string,
  chosen: Set<T>,
  value: T,
  onChange: () => void,
  mode?: LobbyMode,
): HTMLButtonElement {
  const chip = button("", "skill-type-chip match-chip", () => {
    if (!chosen.delete(value)) {
      chosen.add(value);
    }
    chip.setAttribute("aria-pressed", String(chosen.has(value)));
    onChange();
  });
  chip.setAttribute("aria-pressed", String(chosen.has(value)));
  if (mode !== undefined) {
    chip.setAttribute("data-kind", mode);
    chip.append(kindIcon(mode));
  }
  chip.append(h("span", "match-chip-label", label));
  return chip;
}

function hallRow(hold: HallHold, nowSeconds: number): HTMLElement {
  const row = h("li", "matches-hall-row");
  const who = row.appendChild(h("span", "matches-hall-who"));
  const holder = who.appendChild(h("span", "matches-hall-holder", hold.holder));
  holder.dir = "auto";
  holder.title = hold.holder;
  const names = hold.people.map(({ name }) => name).join(" · ");
  const people = who.appendChild(h("span", "matches-hall-people"));
  hold.people.forEach(({ name, pubkey }, index) => {
    if (index > 0) {
      people.append(" · ");
    }
    if (pubkey !== null) {
      people.appendChild(signetElement(keySignet(pubkey), SIGNET_ROW_PX));
    }
    people.append(name);
  });
  people.dir = "auto";
  people.title = names;
  const meta = row.appendChild(h("span", "matches-hall-meta"));
  if (hold.wins >= 2) {
    meta.appendChild(
      h("span", "matches-hall-streak", t("matches.hallStreak", { count: hold.wins })),
    );
  }
  meta.appendChild(h("span", "matches-hall-when", relativeTime(hold.endedAt, nowSeconds)));
  return row;
}

/**
 * The chip groups (#2741): kinds, then sizes. Within a group a match
 * fits any pressed chip; it must fit both groups. Beside them My
 * matches (#3903), which switches whose matches the list holds.
 */
function filterChips(onChange: () => void): HTMLElement {
  const filters = h("div", "match-filters");
  const kinds = filters.appendChild(h("div", "skill-type-chips match-chip-group"));
  kinds.setAttribute("role", "group");
  kinds.setAttribute("aria-label", t("matches.filterKind"));
  for (const mode of LOBBY_MODES) {
    kinds.appendChild(filterChip(t(MATCH_KINDS[mode]), sessionFilter.kinds, mode, onChange, mode));
  }
  const sizes = filters.appendChild(h("div", "skill-type-chips match-chip-group"));
  sizes.setAttribute("role", "group");
  sizes.setAttribute("aria-label", t("matches.filterSize"));
  for (const size of MATCH_SIZES) {
    sizes.appendChild(
      filterChip(t("matches.sizeChip", { size }), sessionFilter.sizes, size, onChange),
    );
  }
  const mine = filters.appendChild(h("div", "skill-type-chips match-chip-group"));
  const mineChip = mine.appendChild(
    button("", "skill-type-chip match-chip match-chip-mine", () => {
      sessionFilter.mine = !sessionFilter.mine;
      mineChip.setAttribute("aria-pressed", String(sessionFilter.mine));
      onChange();
    }),
  );
  mineChip.setAttribute("aria-pressed", String(sessionFilter.mine));
  mineChip.append(h("span", "match-chip-label", t("matches.mine")));
  return filters;
}

/** Each row's "when", which a redraw brings up to date. */
const rowWhen = new WeakMap<HTMLElement, HTMLElement>();

/** A record's row: its summary, a button that opens its detail in place. */
function matchRow(shown: ShownMatch, on: RowActions): HTMLElement {
  const { record, kept } = shown;
  const row = h("li", "match-row");
  row.setAttribute("data-kind", record.mode);
  // Both forms of when: a phone's row shows the short one (#4504).
  const when = h("span", "match-when");
  when.append(h("span", "match-when-long"), h("span", "match-when-short"));
  rowWhen.set(row, when);
  const head = row.appendChild(document.createElement("button"));
  head.type = "button";
  head.className = "match-row-head";
  head.setAttribute("aria-expanded", "false");
  // The closed row is one line (#2585): the kind is its icon and colour alone,
  // and the players are their signets and professions (#4504): names wait
  // for the opened row (#4419).
  const result = rowResult(shown);
  head.append(
    kindIcon(record.mode, true),
    ...(result === undefined ? [] : [h("span", "match-result", result)]),
    ...rowPlayers(record),
    h("span", "match-map", mapName(record.map)),
    h("span", "match-duration", formatClock(record.durationSeconds)),
    when,
  );
  // A kept match was never published: it is the host's word only to its players.
  if (kept === undefined) {
    const badge = head.appendChild(h("span", "match-host-reported", t("matches.hostReported")));
    badge.title = t("matches.hostReportedTitle");
    // Named by its title, so a phone's compact mark still says what it means.
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", t("matches.hostReportedTitle"));
  }
  let detail: HTMLElement | undefined;
  head.addEventListener("click", () => {
    if (detail !== undefined) {
      detail.remove();
      detail = undefined;
      head.setAttribute("aria-expanded", "false");
      return;
    }
    detail = row.appendChild(matchDetail(shown, on));
    head.setAttribute("aria-expanded", "true");
  });
  return row;
}

/**
 * Render the Matches page into `root` and start listening for records.
 * The page holds `recentMatches`: a record older than all of a full page,
 * or than `MATCHES_MAX_AGE_SECONDS`, is not shown.
 */
export function renderMatchesScreen(
  root: HTMLElement,
  options: MatchesScreenOptions,
): MatchesScreen {
  screenBar({ crumbs: [wordmark("topbar-wordmark")], status: [], actions: [], join: true });
  const body = railScreen(root, "matches", options.onSwitch);
  const hall = body.appendChild(h("section", "matches-hall"));
  hall.hidden = true;
  hall.append(
    h("h2", "matches-hall-title", t("matches.hallTitle")),
    h("p", "matches-hall-reported", t("matches.hallReported")),
  );
  const hallList = hall.appendChild(h("ol", "matches-hall-list"));
  body.appendChild(
    filterChips(() => {
      draw();
    }),
  );
  const note = body.appendChild(h("p", "matches-note", t("matches.noMatches")));
  const list = body.appendChild(h("ol", "match-list"));
  let records: HeardMatchRecord[] = [];
  let offline = false;
  let mine: readonly ShownMatch[] = [];

  const draw = (): void => {
    const nowSeconds = Math.floor(options.now() / 1000);
    const holds = hallHolds(
      records.map((heard) => heard.record),
      options.now(),
    );
    hall.hidden = holds.length === 0;
    hallList.replaceChildren(...holds.map((hold) => hallRow(hold, nowSeconds)));
    // A row the filter hides leaves the list, so it comes back closed.
    const source: readonly ShownMatch[] = sessionFilter.mine
      ? mine
      : records.map((heard) => ({ ...heard, kept: undefined }));
    const shown = source.filter((match) => matchesFilter(match.record, sessionFilter));
    const offlineNow = offline && !sessionFilter.mine;
    note.textContent = t(
      offlineNow
        ? "matches.offline"
        : source.length > 0
          ? "matches.noneFit"
          : sessionFilter.mine
            ? "matches.emptyMine"
            : "matches.noMatches",
    );
    note.hidden = !offlineNow && shown.length > 0;
    syncList(
      list,
      shown,
      (match) => match.id,
      (match) => matchRow(match, options),
      (element, match) => {
        const when = rowWhen.get(element);
        if (when !== undefined) {
          const [long, short] = when.children;
          if (long !== undefined && short !== undefined) {
            long.textContent = relativeTime(match.record.endedAt, nowSeconds);
            short.textContent = relativeTime(match.record.endedAt, nowSeconds, "short");
          }
        }
      },
    );
  };

  const secondsNow = (): number => Math.floor(options.now() / 1000);
  const watch = options.watch({
    since: secondsNow() - MATCHES_MAX_AGE_SECONDS,
    record: (heard) => {
      offline = false;
      if (records.some((kept) => kept.id === heard.id)) {
        return;
      }
      records = recentMatches([...records, heard], secondsNow());
      draw();
    },
    noRelay: () => {
      offline = true;
      draw();
    },
  });
  let open = true;
  options.history().then(
    (kept) => {
      mine = myMatches(kept, options.pubkey);
      if (open) {
        draw();
      }
    },
    (error: unknown) => {
      // The history is a convenience: unreadable, it is empty.
      console.warn("[web] could not read the match history", error);
    },
  );
  const refresh = setInterval(() => {
    records = recentMatches(records, secondsNow());
    draw();
  }, MATCHES_REFRESH_MS);
  draw();
  return {
    close: () => {
      open = false;
      clearInterval(refresh);
      watch.close();
    },
  };
}
