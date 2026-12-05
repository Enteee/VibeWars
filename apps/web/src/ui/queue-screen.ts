import type { QueueMode, WireMatchChart } from "@vibewars/game-protocol";
import {
  RANKED_START_TIMEOUT_MS,
  type LobbyPlayerSnapshot,
  type LobbySnapshot,
} from "@vibewars/game-session";

import { mapName } from "../i18n/game-names.js";
import { t } from "../i18n/index.js";
import { ASCENT_PROGRESSION, ascentMapId } from "../net/maps.js";
import { teamColour } from "../render/arena-snapshot.js";
import { cssColour } from "./character-preview.js";
import { RANDOM_ARENA_MODES } from "./menu.js";
import { button, h, screenBar, wordmark } from "./kit.js";
import { SIGNET_ROW_PX, playerLabelElement, signetElement, signetOf } from "./player-label.js";
import { chartRoster, renderMatchCharts } from "./match-charts.js";
import { renderSummary, type SummaryTable } from "./match-summary.js";

/**
 * The Random Arena queue screen (#880, #854 B3–B4): mounted once a match
 * is found (#2743), the queue having waited in the background, for the
 * versus splash while the queued lobby counts down and the ended view
 * after the match. Built once and updated in place: the ended view ticks
 * several times a second, and a button rebuilt under the pointer would
 * eat the click.
 */

const TITLE_FLASH_MS = 1000;

/** "4v4". */
export function modeLabel(mode: QueueMode): string {
  return RANDOM_ARENA_MODES.find((choice) => choice.mode === mode)?.label ?? mode;
}

/** "Random Arena 4v4 · Mhenlo". */
export function queueTitle(mode: QueueMode, characterName: string): string {
  return t("queue.title", { mode: modeLabel(mode), character: characterName });
}

/** Time waited as m:ss. */
export function waitedLabel(ms: number): string {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How a queued match ended for the streak (#881). */
export type QueuedResult = "win" | "loss" | "forfeit" | "host-left";

/**
 * The session streak after `result` (#854 D4): a win adds one, a defeat
 * or leaving before the end clears it, and a match lost to its host
 * leaving does not count either way.
 */
export function nextStreak(streak: number, result: QueuedResult): number {
  switch (result) {
    case "win":
      return streak + 1;
    case "loss":
    case "forfeit":
      return 0;
    case "host-left":
      return streak;
  }
}

/**
 * The Heroes' Ascent round after `result` of a party at `round` that
 * played round `played` (#1996): a win moves on from the map played,
 * which a party skipping ahead had not reached (#2687), and in the Hall
 * defends it; a defeat or leaving before the end starts again at the
 * first; a match lost to its host leaving stands.
 */
export function nextAscentRound(round: number, played: number, result: QueuedResult): number {
  switch (result) {
    case "win":
      return Math.min(played + 1, ASCENT_PROGRESSION.length - 1);
    case "loss":
    case "forfeit":
      return 0;
    case "host-left":
      return round;
  }
}

/**
 * The Heroes' Ascent run's streak of wins after `result` of a party at
 * `round` (#2702): a win at the first round starts a run, which each
 * member reads from the host's round, not from what this tab saw.
 */
export function nextAscentWins(wins: number, round: number, result: QueuedResult): number {
  switch (result) {
    case "win":
      return round === 0 ? 1 : wins + 1;
    case "loss":
    case "forfeit":
      return 0;
    case "host-left":
      return wins;
  }
}

/**
 * The morale a player carries into the next Heroes' Ascent map (#2686):
 * a win carries the morale `ended` the map at, a defeat or leaving ends
 * the run back at 0, and a match lost to its host leaving keeps
 * `carried`, the morale it started at.
 */
export function nextAscentMorale(carried: number, ended: number, result: QueuedResult): number {
  switch (result) {
    case "win":
      return ended;
    case "loss":
    case "forfeit":
      return 0;
    case "host-left":
      return carried;
  }
}

/**
 * The morale a join sends for a ticket at `round` (#2686): `carried`,
 * which at round 0 is the Elite Zaishen Battle's boost (#2692); outside
 * Heroes' Ascent, none.
 */
export function ascentStartMorale(round: number | null, carried: number): number {
  return round === null ? 0 : carried;
}

/**
 * Since when a party holds the Hall after `result` of a match it played
 * at round `played` (#2701): from `now` on a win in the Hall; a defeat or
 * leaving before the end loses it; a match lost to its host leaving keeps it.
 */
export function nextHallHold(
  held: number | null,
  played: number,
  result: QueuedResult,
  now: number,
): number | null {
  switch (result) {
    case "win":
      return played === ASCENT_PROGRESSION.length - 1 ? now : held;
    case "loss":
    case "forfeit":
      return null;
    case "host-left":
      return held;
  }
}

/** "3 wins in a row this visit (not a rating)"; nothing at 0. */
export function streakLine(streak: number): string | undefined {
  if (streak <= 0) {
    return undefined;
  }
  return t("queue.streak", { count: streak });
}

/**
 * The next match a won queued match goes on to by itself (#4752), in
 * `secondsLeft`: with the whole team, *Stay together* pressed for this
 * player (#882), or alone.
 */
export type NextMatch =
  | { readonly kind: "together"; readonly secondsLeft: number }
  | { readonly kind: "alone"; readonly secondsLeft: number };

/** What the screen shows: the queue, the lobby's splash, why the queue ended, or how the match did. */
export type QueueView =
  | { readonly kind: "splash"; readonly snapshot: LobbySnapshot }
  | { readonly kind: "refused"; readonly notice: string }
  | {
      readonly kind: "ended";
      readonly outcome: string;
      readonly streak: number;
      /** The match summary (#1057); `undefined` if the host never sent one. */
      readonly summary: readonly SummaryTable[] | undefined;
      /** The match's charts (#3564); `undefined` if the host never sent them all. */
      readonly chart: WireMatchChart | undefined;
      readonly next?: NextMatch;
    };

export interface QueueScreenCallbacks {
  /** *Back to menu*, once the queue is over. */
  readonly onBack: () => void;
  /** *Queue again*, after a match (#881): same mode, the active character. */
  readonly onQueueAgain: () => void;
  /** *Leave team* or *Stop* (#4752): no next match by itself after a win. */
  readonly onStop: () => void;
}

export interface QueueScreen {
  show(view: QueueView): void;
  /**
   * "Confirming ranked match…" over the screen (#3680), from this player's
   * start signature until the match starts, the host cancels it, or
   * `RANKED_START_TIMEOUT_MS` is up; `false` takes it down.
   */
  confirming(on: boolean): void;
  /** Its ranked result went out (#3680): said under the outcome, with when the rating moves. */
  published(): void;
  /** Stops the title flashing; the next screen replaces the DOM. */
  dispose(): void;
}

export interface QueueScreenOptions {
  readonly mode: QueueMode;
  readonly characterName: string;
  /** The arena's name, for the splash. */
  readonly mapName: (mapId: string) => string;
}

/** What the queue screen says, and which button it offers. */
export interface QueueLines {
  readonly status: string;
  readonly problem?: string;
  readonly streak?: string;
  /**
   * While a win goes on to the next match by itself (#4752): its line, and
   * the one button that stops it, in place of *Queue again* and *Back to menu*.
   */
  readonly next?: { readonly text: string; readonly button: string };
  /**
   * *Back to menu* once it is over, both that and *Queue again* after a
   * match, nothing on the splash.
   */
  readonly action: "back" | "ended" | "none";
}

/** The line for `next` (#4752), and its button: *Leave team* with the team, else *Stop*. */
export function nextMatchLine(next: NextMatch): { text: string; button: string } {
  return next.kind === "together"
    ? {
        text: t("queue.stayingTogether", { seconds: next.secondsLeft }),
        button: t("queue.leaveTeam"),
      }
    : { text: t("queue.requeueIn", { seconds: next.secondsLeft }), button: t("queue.stopRequeue") };
}

/**
 * The screen after a queued match (#881): how it ended, the streak, and
 * *Queue again* and *Back to menu*, or the next match a win goes on to.
 */
export function endedLines(outcome: string, streak: number, next?: NextMatch): QueueLines {
  const line = streakLine(streak);
  return {
    status: outcome,
    action: "ended",
    ...(line === undefined ? {} : { streak: line }),
    ...(next === undefined ? {} : { next: nextMatchLine(next) }),
  };
}

/**
 * What a team match's end leads to (#1997): a queued party's winners
 * queue again, its losers (a draw too) go back to the menu; a coded
 * lobby's players go back to it.
 */
export type TeamEndAction = "requeue" | "menu" | "lobby";

/** The end of a team match that `won`, queued by its party or not (#1997). */
export function teamEndAction(won: boolean, queued: boolean): TeamEndAction {
  if (!queued) {
    return "lobby";
  }
  return won ? "requeue" : "menu";
}

/**
 * Whether a member out of its party's team match finds the party queued
 * again (#1997), under a nonce other than the `played` match's: its host
 * left the match first and queued while this tab was still in it.
 */
export function requeuedSince(
  snapshot: Pick<LobbySnapshot, "phase" | "queueNonce">,
  played: string,
): boolean {
  return (
    snapshot.phase === "queued" && snapshot.queueNonce !== null && snapshot.queueNonce !== played
  );
}

/**
 * The line under a team match's result (#1997), `seconds` before
 * `action`, and its button. A Heroes' Ascent won at `ascentRound`
 * names where it goes on to (#1996); `null` in any other mode. A
 * Team Arena party's `teamKept` says whether it keeps its team (#3815),
 * `null` with none to keep. A team that did not `won` may stop the
 * countdown (#3847): `stop` is that button's label, never a winner's.
 */
export function teamEndLine(
  action: TeamEndAction,
  seconds: number,
  ascentRound: number | null,
  teamKept: boolean | null,
  won: boolean,
): { text: string; button: string; stop: string | undefined } {
  const stop = won ? undefined : t("queue.stopCountdown");
  switch (action) {
    case "requeue":
      if (ascentRound === null) {
        const key =
          teamKept === null
            ? "queue.nextMatchIn"
            : teamKept
              ? "queue.sameTeamIn"
              : "queue.newTeamIn";
        return { text: t(key, { seconds }), button: t("queue.leave"), stop: undefined };
      }
      return ascentRound === ASCENT_PROGRESSION.length - 1
        ? {
            text: t("queue.defending", { map: mapName(ascentMapId(ascentRound)), seconds }),
            button: t("queue.leave"),
            stop: undefined,
          }
        : {
            text: t("queue.ascending", { map: mapName(ascentMapId(ascentRound + 1)), seconds }),
            button: t("queue.leave"),
            stop: undefined,
          };
    case "menu":
      return { text: t("queue.backToMenuIn", { seconds }), button: t("queue.now"), stop };
    case "lobby":
      return { text: t("queue.backToLobbyIn", { seconds }), button: t("queue.now"), stop };
  }
}

/**
 * The line under a finished warmup's result (#4749), `seconds` before
 * the host starts the next, and its button back to the party lobby,
 * still queued. At 0 the next is the host's to start: it says so until
 * it comes.
 */
export function warmupEndLine(seconds: number): { text: string; button: string } {
  return {
    text: seconds > 0 ? t("queue.warmupNextIn", { seconds }) : t("queue.warmupStarting"),
    button: t("queue.backToLobby"),
  };
}

/** The end line once its countdown was stopped (#3847): it stays, and its button goes. */
export function stoppedEndLine(action: "menu" | "lobby"): { text: string; button: string } {
  return {
    text: t("queue.countdownStopped"),
    button: t(action === "menu" ? "queue.backToMenu" : "queue.backToLobby"),
  };
}

/** The splash's two sides and its countdown line, from a queued lobby's snapshot. */
export interface VersusTeams {
  readonly ours: readonly LobbyPlayerSnapshot[];
  readonly theirs: readonly LobbyPlayerSnapshot[];
  readonly countdown: string;
}

/** Your side first, then theirs; a spectator watches team 1 as its own. */
export function versusTeams(snapshot: LobbySnapshot): VersusTeams {
  const self = snapshot.players.find((p) => p.sessionId === snapshot.selfSessionId);
  const ours = self?.team === 1 ? 1 : 0;
  return {
    ours: snapshot.players.filter((p) => p.team === ours),
    theirs: snapshot.players.filter((p) => p.team === 1 - ours),
    countdown:
      snapshot.countdownSeconds === null
        ? t("queue.waitingForEveryone")
        : t("queue.startingIn", { seconds: snapshot.countdownSeconds }),
  };
}

/** A player on the splash, by name alone (#2029): what they play is not the lobby's to say. */
function splashRow(player: LobbyPlayerSnapshot): HTMLElement {
  const row = h("div", "versus-player");
  const text = h("span", "versus-player-text");
  const label = text.appendChild(
    playerLabelElement("versus-player-name", player.name, player.guildTag, player.heroRank),
  );
  const signet = signetOf(player);
  if (signet !== undefined) {
    label.prepend(signetElement(signet, SIGNET_ROW_PX));
  }
  row.appendChild(text);
  return row;
}

/**
 * The versus splash (GW1): the map, and both teams side by side in team
 * colours, each player's name, from the queued lobby's
 * snapshot. Yours on the left.
 */
export function renderVersusSplash(
  snapshot: LobbySnapshot,
  mapName: (mapId: string) => string,
): HTMLElement {
  const splash = h("div", "versus-splash");
  splash.appendChild(h("div", "versus-map", mapName(snapshot.mapId)));
  const teams = h("div", "versus-teams");
  const { ours, theirs, countdown } = versusTeams(snapshot);
  const column = (players: readonly LobbyPlayerSnapshot[], isOurs: boolean): HTMLElement => {
    const node = h("div", `versus-team ${isOurs ? "is-ours" : "is-theirs"}`);
    node.style.setProperty("--team-colour", cssColour(teamColour(isOurs ? "ally" : "enemy")));
    node.appendChild(
      h("h3", "versus-team-title", t(isOurs ? "queue.yourTeam" : "queue.theirTeam")),
    );
    for (const player of players) {
      node.appendChild(splashRow(player));
    }
    return node;
  };
  teams.append(
    column(ours, true),
    h("span", "versus-vs", t("queue.versus")),
    column(theirs, false),
  );
  splash.append(teams, h("div", "versus-countdown", countdown));
  return splash;
}

/**
 * Flash the tab title until the tab is visible; returns how to stop early.
 * A visible tab is not flashed at all.
 */
export function flashTitle(doc: Document): () => void {
  if (doc.visibilityState === "visible") {
    return () => undefined;
  }
  const original = doc.title;
  // The tab title while a match found in a background tab is unseen.
  const found = t("queue.matchFoundTitle");
  const timer = setInterval(() => {
    doc.title = doc.title === found ? original : found;
  }, TITLE_FLASH_MS);
  doc.title = found;
  const stop = (): void => {
    clearInterval(timer);
    doc.removeEventListener("visibilitychange", onVisible);
    doc.title = original;
  };
  const onVisible = (): void => {
    if (doc.visibilityState === "visible") {
      stop();
    }
  };
  doc.addEventListener("visibilitychange", onVisible);
  return stop;
}

/** How many rows a phone shows besides yours until *Show all* (#3565). */
const COLLAPSED_OTHERS = 2;

/**
 * The summary tables in a `.queue-scores` column. On a phone only your
 * row and two more show, with *Show all* to open the rest (#3565): every
 * other row and table is marked `is-extra`, which the CSS hides there.
 */
export function renderScores(parent: HTMLElement, tables: readonly SummaryTable[]): HTMLElement {
  const scores = parent.appendChild(h("div", "queue-scores is-collapsed"));
  const summary = renderSummary(scores, tables);
  let others = 0;
  for (const row of summary.querySelectorAll("tbody tr")) {
    const kept = row.classList.contains("is-self") || (others += 1) <= COLLAPSED_OTHERS;
    row.classList.toggle("is-extra", !kept);
  }
  for (const panel of summary.querySelectorAll(".match-summary-panel")) {
    panel.classList.toggle("is-extra", panel.querySelector("tbody tr:not(.is-extra)") === null);
  }
  if (summary.querySelector(".is-extra") !== null) {
    const toggle = button(t("summary.showAll"), "queue-scores-toggle", () => {
      const collapsed = scores.classList.toggle("is-collapsed");
      toggle.textContent = t(collapsed ? "summary.showAll" : "summary.showFewer");
      toggle.setAttribute("aria-expanded", String(!collapsed));
    });
    toggle.setAttribute("aria-expanded", "false");
    scores.appendChild(toggle);
  }
  return scores;
}

export function mountQueueScreen(
  root: HTMLElement,
  options: QueueScreenOptions,
  callbacks: QueueScreenCallbacks,
): QueueScreen {
  root.replaceChildren();
  const panel = h("div", "screen screen-queue");
  screenBar({
    crumbs: [wordmark("topbar-wordmark"), queueTitle(options.mode, options.characterName)],
    actions: [],
  });
  const status = h("div", "queue-status");
  status.setAttribute("role", "status");
  const problem = h("div", "screen-problem queue-problem");
  const streak = h("div", "queue-streak");
  const ranked = h("div", "queue-ranked");
  ranked.hidden = true;
  const summaryHost = h("div", "queue-results");
  const body = h("div", "queue-body");
  const next = h("div", "queue-next");
  body.append(status, problem, streak, next, ranked, summaryHost);
  const splashHost = h("div", "queue-splash");
  const stop = button("", "primary", callbacks.onStop);
  const again = button(t("queue.queueAgain"), "primary", callbacks.onQueueAgain);
  const back = button(t("queue.backToMenu"), "primary", callbacks.onBack);
  const actions = h("div", "menu-row queue-actions");
  actions.append(stop, again, back);
  panel.append(body, splashHost, actions);
  const confirm = h("div", "ranked-confirm");
  confirm.setAttribute("role", "status");
  confirm.hidden = true;
  confirm.appendChild(h("div", "ranked-confirm-box", t("queue.rankedConfirming")));
  panel.appendChild(confirm);
  let confirmTimer: number | undefined;
  const confirming = (on: boolean): void => {
    window.clearTimeout(confirmTimer);
    confirm.hidden = !on;
    if (on) {
      confirmTimer = window.setTimeout(() => {
        confirm.hidden = true;
      }, RANKED_START_TIMEOUT_MS);
    }
  };
  root.appendChild(panel);

  let stopFlash: (() => void) | undefined;
  let found = false;
  // What the results show: kept across repaints, so the tabs, toggles, *Show all*
  // and focus survive the next match's countdown ticks (#3565).
  let results: { summary: readonly SummaryTable[]; chart: WireMatchChart | undefined } | undefined;

  /** The scores and charts of `summary`, built again only when they change; none for `undefined`. */
  const showResults = (
    summary: readonly SummaryTable[] | undefined,
    chart: WireMatchChart | undefined,
  ): void => {
    if (summary === results?.summary && chart === results?.chart) {
      return;
    }
    results = summary === undefined ? undefined : { summary, chart };
    summaryHost.replaceChildren();
    panel.classList.toggle("has-results", summary !== undefined);
    if (summary !== undefined) {
      renderScores(summaryHost, summary);
      renderMatchCharts(summaryHost, chart, chartRoster(summary));
    }
  };

  const set = (lines: QueueLines, splash?: HTMLElement): void => {
    status.textContent = lines.status;
    problem.textContent = lines.problem ?? "";
    problem.hidden = lines.problem === undefined;
    streak.textContent = lines.streak ?? "";
    streak.hidden = lines.streak === undefined;
    if (splash === undefined) {
      splashHost.replaceChildren();
    } else {
      splashHost.replaceChildren(splash);
    }
    next.textContent = lines.next?.text ?? "";
    next.hidden = lines.next === undefined;
    stop.textContent = lines.next?.button ?? "";
    stop.hidden = lines.next === undefined;
    // While a win counts down to its next match, its button is the only one (#4752).
    again.hidden = lines.action !== "ended" || lines.next !== undefined;
    back.hidden = (lines.action !== "back" && lines.action !== "ended") || lines.next !== undefined;
    // After a match, *Queue again* is the default; *Back to menu* is not.
    back.classList.toggle("primary", lines.action !== "ended");
  };

  /** Flash the title once per match found, not on every repaint of it. */
  const matchFound = (): void => {
    if (!found) {
      found = true;
      stopFlash?.();
      stopFlash = flashTitle(document);
    }
  };

  return {
    confirming,
    published: () => {
      confirming(false);
      ranked.textContent = `${t("queue.rankedPublished")} ${t("queue.rankedPending")}`;
      ranked.hidden = false;
    },
    show: (view) => {
      switch (view.kind) {
        case "splash":
          matchFound();
          showResults(undefined, undefined);
          set(
            { status: t("queue.matchFound"), action: "none" },
            renderVersusSplash(view.snapshot, options.mapName),
          );
          return;
        case "refused":
          showResults(undefined, undefined);
          set({ status: t("queue.couldNotJoin"), problem: view.notice, action: "back" });
          return;
        case "ended":
          set(endedLines(view.outcome, view.streak, view.next));
          // Under the outcome line: the scores, and the charts beside them (#3565).
          showResults(view.summary, view.chart);
          return;
      }
    },
    dispose: () => {
      window.clearTimeout(confirmTimer);
      stopFlash?.();
      stopFlash = undefined;
    },
  };
}
