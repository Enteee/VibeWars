import { ASCENT_PROGRESSION } from "../net/maps.js";
import { describe, expect, it, vi } from "vitest";

import type { LobbySnapshot, MatchSummaryRow } from "@vibewars/game-session";

import { t } from "../i18n/index.js";
import { FakeElement } from "./fake-dom.test-support.js";
import {
  ascentStartMorale,
  endedLines,
  modeLabel,
  nextAscentMorale,
  nextHallHold,
  nextAscentRound,
  nextAscentWins,
  nextMatchLine,
  nextStreak,
  queueTitle,
  streakLine,
  requeuedSince,
  teamEndAction,
  teamEndLine,
  warmupEndLine,
  stoppedEndLine,
  mountQueueScreen,
  type NextMatch,
  type QueueView,
  renderVersusSplash,
  versusTeams,
  waitedLabel,
} from "./queue-screen.js";
import { summaryTables } from "./match-summary.js";
import { describeOutcome } from "./hud.js";

function snapshot(selfTeam: 0 | 1, countdownSeconds: number | null): LobbySnapshot {
  return {
    selfSessionId: "me",
    code: "g",
    phase: countdownSeconds === null ? "waiting" : "starting",
    mode: "random-arena",
    mapId: "ember-pits",
    teamSize: 1,
    open: true,
    hostId: "host",
    players: [
      {
        sessionId: "me",
        name: "Me",
        guildTag: null,
        heroRank: 0,
        team: selfTeam,
        ready: false,
        isHost: false,
        bot: false,
        away: false,
        playerPubkey: "ab".repeat(32),
        cosmetics: null,
      },
      {
        sessionId: "mate",
        name: "Mate",
        guildTag: null,
        heroRank: 0,
        team: selfTeam,
        ready: false,
        isHost: false,
        bot: false,
        away: false,
        playerPubkey: "ab".repeat(32),
        cosmetics: null,
      },
      {
        sessionId: "foe",
        name: "Foe",
        guildTag: null,
        heroRank: 0,
        team: selfTeam === 0 ? 1 : 0,
        ready: false,
        isHost: true,
        bot: false,
        away: false,
        playerPubkey: "ab".repeat(32),
        cosmetics: null,
      },
    ],
    isHost: false,
    countdownSeconds,
    teamLobby: null,
    queueNonce: null,
    warmup: false,
    ascentRound: null,
    ascentLock: null,
    teamKept: null,
    proposalBuilds: new Map(),
    proposalNames: new Map(),
  };
}

describe("the queue screen's words (#880)", () => {
  it("names the mode and the character in its title", () => {
    expect(modeLabel("random-arena-4v4")).toBe("4v4");
    expect(modeLabel("random-arena-1v1")).toBe("1v1");
    expect(queueTitle("random-arena-2v2", "Mhenlo")).toBe("Random Arena 2v2 · Mhenlo");
  });

  it("shows the wait as m:ss", () => {
    expect(waitedLabel(0)).toBe("0:00");
    expect(waitedLabel(9_999)).toBe("0:09");
    expect(waitedLabel(75_000)).toBe("1:15");
    expect(waitedLabel(-5)).toBe("0:00");
  });
});

describe("nextMatchLine (#4752)", () => {
  it("counts down staying together, with Leave team", () => {
    for (const seconds of [10, 1, 0]) {
      expect(nextMatchLine({ kind: "together", secondsLeft: seconds })).toEqual({
        text: `Staying together — next match in ${String(seconds)} s`,
        button: "Leave team",
      });
    }
  });

  it("counts down queueing again alone, with Stop", () => {
    for (const seconds of [10, 1, 0]) {
      expect(nextMatchLine({ kind: "alone", secondsLeft: seconds })).toEqual({
        text: `Queueing again in ${String(seconds)} s`,
        button: "Stop",
      });
    }
  });
});

describe("nextStreak (#881)", () => {
  it("adds a win, clears on a defeat or a forfeit, and keeps it when the host left", () => {
    expect(nextStreak(2, "win")).toBe(3);
    expect(nextStreak(2, "loss")).toBe(0);
    expect(nextStreak(2, "forfeit")).toBe(0);
    expect(nextStreak(2, "host-left")).toBe(2);
  });
});

describe("nextAscentWins (#2702)", () => {
  it("counts a run's wins, and a win at the first round starts a new run", () => {
    expect(nextAscentWins(0, 0, "win")).toBe(1);
    expect(nextAscentWins(1, 1, "win")).toBe(2);
    // A member who stayed while the host left the queue still holds the old streak.
    expect(nextAscentWins(5, 0, "win")).toBe(1);
  });

  it("ends with the run, and stands when the host left", () => {
    expect(nextAscentWins(5, 3, "loss")).toBe(0);
    expect(nextAscentWins(5, 3, "forfeit")).toBe(0);
    expect(nextAscentWins(5, 3, "host-left")).toBe(5);
  });
});

describe("nextAscentRound (#1996)", () => {
  it("moves on with a win, to the Hall and no further", () => {
    expect(nextAscentRound(0, 0, "win")).toBe(1);
    expect(nextAscentRound(7, 7, "win")).toBe(8);
    expect(nextAscentRound(8, 8, "win")).toBe(8);
  });

  it("moves on from the map played when it skipped ahead (#2687)", () => {
    expect(nextAscentRound(2, 4, "win")).toBe(5);
    expect(nextAscentRound(2, 4, "loss")).toBe(0);
    expect(nextAscentRound(2, 4, "host-left")).toBe(2);
  });

  it("starts again at the first after a defeat or a forfeit, and stands when the host left", () => {
    expect(nextAscentRound(2, 2, "loss")).toBe(0);
    expect(nextAscentRound(3, 3, "forfeit")).toBe(0);
    expect(nextAscentRound(2, 2, "host-left")).toBe(2);
  });
});

describe("nextAscentMorale (#2686)", () => {
  it("carries the morale a won map ended at into the next", () => {
    expect(nextAscentMorale(0, -30, "win")).toBe(-30);
    expect(nextAscentMorale(-30, 10, "win")).toBe(10);
  });

  it("ends the run at 0 after a defeat or a forfeit, and keeps the start when the host left", () => {
    expect(nextAscentMorale(-15, -45, "loss")).toBe(0);
    expect(nextAscentMorale(-15, -45, "forfeit")).toBe(0);
    expect(nextAscentMorale(-15, -45, "host-left")).toBe(-15);
  });
});

describe("ascentStartMorale (#2686)", () => {
  it("sends 0 outside Heroes' Ascent and the carried morale in it", () => {
    expect(ascentStartMorale(null, -30)).toBe(0);
    expect(ascentStartMorale(0, 10)).toBe(10);
    expect(ascentStartMorale(2, -30)).toBe(-30);
  });
});

describe("streakLine (#881)", () => {
  it("says nothing at 0, and counts the wins after", () => {
    expect(streakLine(0)).toBeUndefined();
    expect(streakLine(1)).toBe("1 win in a row this visit (not a rating)");
    expect(streakLine(3)).toBe("3 wins in a row this visit (not a rating)");
  });
});

describe("endedLines (#881)", () => {
  it("shows the outcome, the streak and both buttons", () => {
    expect(endedLines("Victory", 1)).toEqual({
      status: "Victory",
      streak: "1 win in a row this visit (not a rating)",
      action: "ended",
    });
  });

  it("adds the next match a win goes on to by itself (#4752)", () => {
    expect(endedLines("Victory", 1, { kind: "together", secondsLeft: 15 })).toMatchObject({
      action: "ended",
      next: { text: "Staying together — next match in 15 s", button: "Leave team" },
    });
  });

  it("shows no streak at 0", () => {
    expect(endedLines("Defeat (morale)", 0)).toEqual({
      status: "Defeat (morale)",
      action: "ended",
    });
  });
});

describe("warmupEndLine (#4749)", () => {
  it("counts down to the next warmup, then says it is starting, with its way back", () => {
    expect(warmupEndLine(10)).toEqual({
      text: "Next warmup in 10 s, still in the queue.",
      button: "Back to lobby",
    });
    expect(warmupEndLine(1).text).toBe("Next warmup in 1 s, still in the queue.");
    expect(warmupEndLine(0)).toEqual({
      text: "Starting the next warmup…",
      button: "Back to lobby",
    });
  });
});

describe("teamEndAction and teamEndLine (#1997)", () => {
  it("queues a party's winners again and sends its losers to the menu", () => {
    expect(teamEndAction(true, true)).toBe("requeue");
    expect(teamEndAction(false, true)).toBe("menu");
  });

  it("takes a coded lobby's players back to it, won or lost", () => {
    expect(teamEndAction(true, false)).toBe("lobby");
    expect(teamEndAction(false, false)).toBe("lobby");
  });

  it("counts down to each, with its button", () => {
    expect(teamEndLine("requeue", 20, null, null, true)).toEqual({
      text: "Next match in 20 s",
      button: "Leave",
      stop: undefined,
    });
    expect(teamEndLine("menu", 3, null, null, false)).toEqual({
      text: "Back to menu in 3 s",
      button: "Now",
      stop: "Stop",
    });
    expect(teamEndLine("lobby", 1, null, null, false)).toEqual({
      text: "Back to lobby in 1 s",
      button: "Now",
      stop: "Stop",
    });
  });

  it("says whether a won Team Arena keeps its team (#3815)", () => {
    expect(teamEndLine("requeue", 20, null, true, true)).toEqual({
      text: "You won: next match with the same team in 20 s",
      button: "Leave",
      stop: undefined,
    });
    expect(teamEndLine("requeue", 4, null, false, true)).toEqual({
      text: "Your party changed: choose your team again in 4 s",
      button: "Leave",
      stop: undefined,
    });
    expect(teamEndLine("requeue", 9, null, null, true)).toEqual({
      text: "Next match in 9 s",
      button: "Leave",
      stop: undefined,
    });
  });

  it("names where a won Heroes' Ascent goes on to, and the Hall held (#1996)", () => {
    expect(teamEndLine("requeue", 20, 0, null, true)).toEqual({
      text: "Ascending to Blackwater Ford in 20 s",
      button: "Leave",
      stop: undefined,
    });
    expect(teamEndLine("requeue", 20, 7, null, true)).toEqual({
      text: "Ascending to Hall of Heroes in 20 s",
      button: "Leave",
      stop: undefined,
    });
    expect(teamEndLine("requeue", 5, 8, null, true)).toEqual({
      text: "You hold the Hall of Heroes · defending in 5 s",
      button: "Leave",
      stop: undefined,
    });
    // A lost Ascent goes back to the menu as any other team match.
    expect(teamEndLine("menu", 3, 2, null, false)).toEqual({
      text: "Back to menu in 3 s",
      button: "Now",
      stop: "Stop",
    });
  });

  it("lets only a team that did not win stop its countdown (#3847)", () => {
    expect(teamEndLine("menu", 3, null, null, false).stop).toBe("Stop");
    expect(teamEndLine("lobby", 3, null, null, false).stop).toBe("Stop");
    expect(teamEndLine("lobby", 3, null, null, true).stop).toBeUndefined();
    for (const round of [null, ...ASCENT_PROGRESSION.keys()]) {
      expect(teamEndLine("requeue", 3, round, null, true).stop).toBeUndefined();
      expect(teamEndLine("requeue", 3, round, true, true).stop).toBeUndefined();
    }
  });

  it("says a stopped countdown is stopped, and where its button goes (#3847)", () => {
    expect(stoppedEndLine("menu")).toEqual({ text: "Countdown stopped", button: "Back to menu" });
    expect(stoppedEndLine("lobby")).toEqual({ text: "Countdown stopped", button: "Back to lobby" });
  });
});

describe("requeuedSince (#1997)", () => {
  it("catches a member up on a queue its host started while it was still in the match", () => {
    expect(requeuedSince({ phase: "queued", queueNonce: "next" }, "played")).toBe(true);
  });

  it("leaves a member out before its host to the host's own requeue", () => {
    // Its host is still in the played match's queue, or out of it and not queued again.
    expect(requeuedSince({ phase: "queued", queueNonce: "played" }, "played")).toBe(false);
    expect(requeuedSince({ phase: "waiting", queueNonce: null }, "played")).toBe(false);
  });
});

describe("the versus splash's names (#2820)", () => {
  it("signs a human, and leaves a bot bare", () => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
    try {
      const shown = snapshot(0, 3);
      const players = shown.players.map((p) =>
        p.name === "Foe" ? { ...p, bot: true, playerPubkey: null } : p,
      );
      const splash = renderVersusSplash(
        { ...shown, players },
        (id) => id,
      ) as unknown as FakeElement;
      expect(splash.all("versus-player-name").map((name) => name.all("signet").length)).toEqual([
        1, 1, 0,
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("versusTeams (#880)", () => {
  it("puts your team first, whichever side you are on", () => {
    for (const side of [0, 1] as const) {
      const teams = versusTeams(snapshot(side, 3));
      expect(teams.ours.map((p) => p.name)).toEqual(["Me", "Mate"]);
      expect(teams.theirs.map((p) => p.name)).toEqual(["Foe"]);
    }
  });

  it("counts down once everyone is seated, and says it is waiting before", () => {
    expect(versusTeams(snapshot(0, 4)).countdown).toBe("Starting in 4");
    expect(versusTeams(snapshot(0, null)).countdown).toBe("Waiting for everyone to arrive");
  });
});

describe("nextHallHold (#2701)", () => {
  const HALL = ASCENT_PROGRESSION.length - 1;

  it("starts on a win in the Hall, and a defended Hall is held from the newer win", () => {
    expect(nextHallHold(null, HALL, "win", 9_000)).toBe(9_000);
    expect(nextHallHold(5_000, HALL, "win", 9_000)).toBe(9_000);
  });

  it("does not start on a win anywhere else", () => {
    expect(nextHallHold(null, HALL - 1, "win", 9_000)).toBeNull();
  });

  it("goes on a defeat or leaving, and stands when the host left", () => {
    expect(nextHallHold(5_000, HALL, "loss", 9_000)).toBeNull();
    expect(nextHallHold(5_000, HALL, "forfeit", 9_000)).toBeNull();
    expect(nextHallHold(5_000, HALL, "host-left", 9_000)).toBe(5_000);
  });
});

describe("the queue screen's results (#3565)", () => {
  it("keeps its scores and charts across the next match's countdown repaints", () => {
    vi.stubGlobal("HTMLElement", FakeElement);
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      createElementNS: () => new FakeElement(),
      createTextNode: (text: string) => Object.assign(new FakeElement(), { textContent: text }),
    });
    vi.stubGlobal("window", { addEventListener: () => undefined });
    try {
      const root = new FakeElement();
      const noop = (): void => undefined;
      const screen = mountQueueScreen(
        root as unknown as HTMLElement,
        { mode: "team-arena-8v8", characterName: "Me", mapName: (id) => id },
        { onBack: noop, onQueueAgain: noop, onStop: noop },
      );
      const row = (id: string, team: number): MatchSummaryRow => ({
        id,
        name: id,
        guildTag: null,
        heroRank: 0,
        team,
        signet: null,
        damage: 0,
        healing: 0,
        taken: 0,
        kills: 0,
        deaths: 0,
        interrupts: 0,
      });
      const summary = summaryTables([row("me", 0), row("foe", 1)], "me", 0, 0, new Set());
      const ended = (secondsLeft: number): QueueView => ({
        kind: "ended",
        outcome: describeOutcome(0, "time", 0, []),
        streak: 1,
        summary,
        chart: undefined,
        next: { kind: "together", secondsLeft },
      });
      screen.show(ended(9));
      const scores = root.querySelector(".queue-scores");
      const charts = root.querySelector(".match-charts");
      expect(scores).not.toBeNull();
      screen.show(ended(8));
      expect(root.querySelector(".queue-scores")).toBe(scores);
      expect(root.querySelector(".match-charts")).toBe(charts);
      screen.show({ kind: "refused", notice: "gone" });
      expect(root.querySelector(".queue-scores")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("the queue screen's ended view (#4752)", () => {
  /** What the ended view of `next` says under its outcome, and the buttons it shows. */
  const endedView = (
    next: NextMatch | undefined,
  ): { line: string | undefined; buttons: string[]; stops: number } => {
    vi.stubGlobal("HTMLElement", FakeElement);
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      createElementNS: () => new FakeElement(),
      createTextNode: (text: string) => Object.assign(new FakeElement(), { textContent: text }),
    });
    vi.stubGlobal("window", { addEventListener: () => undefined });
    try {
      const root = new FakeElement();
      let stops = 0;
      const noop = (): void => undefined;
      const screen = mountQueueScreen(
        root as unknown as HTMLElement,
        { mode: "random-arena-2v2", characterName: "Me", mapName: (id) => id },
        {
          onBack: noop,
          onQueueAgain: noop,
          onStop: () => {
            stops += 1;
          },
        },
      );
      screen.show({
        kind: "ended",
        outcome: "Victory",
        streak: 1,
        summary: undefined,
        chart: undefined,
        ...(next === undefined ? {} : { next }),
      });
      const shown = (root.querySelector(".queue-actions")?.children ?? []).filter((b) => !b.hidden);
      for (const each of shown) {
        each.click();
      }
      const line = root.querySelector(".queue-next");
      return {
        line: line === null || line.hidden ? undefined : line.textContent,
        buttons: shown.map((b) => b.textContent),
        stops,
      };
    } finally {
      vi.unstubAllGlobals();
    }
  };

  it("shows a team staying together counting down, with Leave team alone", () => {
    expect(endedView({ kind: "together", secondsLeft: 12 })).toEqual({
      line: "Staying together — next match in 12 s",
      buttons: ["Leave team"],
      stops: 1,
    });
  });

  it("shows a lone winner queueing again counting down, with Stop alone", () => {
    expect(endedView({ kind: "alone", secondsLeft: 10 })).toEqual({
      line: "Queueing again in 10 s",
      buttons: ["Stop"],
      stops: 1,
    });
  });

  it("shows a loss Queue again and Back to menu, and no countdown", () => {
    expect(endedView(undefined)).toEqual({
      line: undefined,
      buttons: [t("queue.queueAgain"), t("queue.backToMenu")],
      stops: 0,
    });
  });
});
