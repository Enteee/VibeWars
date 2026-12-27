import { STARTER_BUILDS } from "@vibewars/game-core";
import type { MatchRecordPlayer, MatchRecordTeam } from "@vibewars/game-protocol";
import { MATCH_RECORD_VERSION, recordTemplate, type MatchRecord } from "@vibewars/game-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { t } from "../i18n/index.js";
import { arenaIds } from "../net/maps.js";
import type { MatchRecordWatchHandlers } from "../net/transport/match-records.js";
import type { MatchRecord as KeptMatch } from "../storage/match-history.js";
import type * as Charts from "./match-charts.js";
import { renderMatchCharts } from "./match-charts.js";
import type * as Summary from "./match-summary.js";
import { renderSummary } from "./match-summary.js";
import { sessionFilter } from "./matches-filter.js";
import {
  MATCHES_KEPT,
  MATCHES_MAX_AGE_SECONDS,
  recentMatches,
  relativeTime,
  renderMatchesScreen,
} from "./matches-screen.js";

const NOW = 1_800_000_000_000;

const fail = (): never => {
  throw new Error("no such starter build");
};

const played = (index: number) => recordTemplate(STARTER_BUILDS.at(index) ?? fail());

// A table and charts need a real DOM: here each only leaves its mark.
vi.mock("./match-summary.js", async (actual) => ({
  ...(await actual<typeof Summary>()),
  renderSummary: vi.fn((parent: { appendChild: (child: unknown) => unknown }) =>
    parent.appendChild(Object.assign(document.createElement("div"), { className: "fake-summary" })),
  ),
}));
vi.mock("./match-charts.js", async (actual) => ({
  ...(await actual<typeof Charts>()),
  renderMatchCharts: vi.fn((parent: { appendChild: (child: unknown) => unknown }) =>
    parent.appendChild(Object.assign(document.createElement("div"), { className: "fake-charts" })),
  ),
}));

const RECORD: MatchRecord = {
  v: MATCH_RECORD_VERSION,
  mode: "random-arena",
  map: arenaIds()[0] ?? "",
  endedAt: NOW / 1000 - 120,
  durationSeconds: 305,
  winningTeam: 0,
  endReason: "annihilation",
  teams: [
    {
      players: [
        { name: "Ann", guildTag: "VIBE", bot: false, pubkey: "a".repeat(64), template: played(0) },
      ],
    },
    {
      players: [
        { name: "Elementalist Bot", guildTag: null, bot: true, pubkey: null, template: played(1) },
      ],
    },
  ],
};

/** A 2v2: each team can be a Team Build (#2585). */
const PAIRS: MatchRecord = {
  ...RECORD,
  mode: "team-arena",
  teams: [
    {
      players: [
        { name: "Ann", guildTag: "VIBE", bot: false, pubkey: "a".repeat(64), template: played(0) },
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

/** Just enough DOM to render the Matches page; the unit tests run in Node. */
/** The player key's public key, whose kept matches are My matches (#3903). */
const OWN = "c".repeat(64);

/** A 2v2 this browser kept (#3903): the player on team 2, which lost. */
const KEPT: KeptMatch = {
  id: "kept-1",
  endedAt: NOW - 3_600_000,
  mapId: RECORD.map,
  mode: "team-arena",
  teamCount: 2,
  selfId: "me",
  pubkey: OWN,
  selfTeam: 1,
  durationSeconds: 125,
  bots: [],
  ended: {
    winningTeam: 0,
    endReason: "score",
    summary: [],
    clearSeconds: null,
    teams: PAIRS.teams,
  },
  chart: null,
  replayHash: null,
};

class FakeElement {
  className = "";
  #text = "";
  title = "";
  src = "";
  alt = "";
  hidden = false;
  disabled = false;
  type = "";
  readonly children: FakeElement[] = [];
  parent: FakeElement | undefined;
  readonly attributes = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  readonly getContext = (): null => null;
  readonly listeners = new Map<string, () => void>();
  readonly classList = { add: () => undefined, toggle: () => undefined };
  readonly style = { setProperty: () => undefined };

  get textContent(): string {
    return this.#text + this.children.map((child) => child.textContent).join("");
  }

  set textContent(text: string) {
    this.#text = text;
    this.children.splice(0);
  }

  readonly setAttribute = (name: string, value: string): void => {
    this.attributes.set(name, value);
  };

  readonly addEventListener = (type: string, listener: () => void): void => {
    this.listeners.set(type, listener);
  };

  appendChild(child: FakeElement): FakeElement {
    child.remove();
    this.children.push(child);
    child.parent = this;
    return child;
  }

  insertBefore(child: FakeElement, before: FakeElement | null): FakeElement {
    child.remove();
    const at = before === null ? -1 : this.children.indexOf(before);
    this.children.splice(at === -1 ? this.children.length : at, 0, child);
    child.parent = this;
    return child;
  }

  remove(): void {
    const siblings = this.parent?.children ?? [];
    const at = siblings.indexOf(this);
    if (at !== -1) {
      siblings.splice(at, 1);
    }
    this.parent = undefined;
  }

  replaceWith(next: FakeElement): void {
    const siblings = this.parent?.children ?? [];
    siblings.splice(siblings.indexOf(this), 1, next);
    next.parent = this.parent;
  }

  append(...children: (FakeElement | string)[]): void {
    for (const child of children) {
      if (typeof child === "string") {
        const text = new FakeElement();
        text.textContent = child;
        this.appendChild(text);
      } else {
        this.appendChild(child);
      }
    }
  }

  replaceChildren(...children: FakeElement[]): void {
    this.children.splice(0, this.children.length, ...children);
    for (const child of children) {
      child.parent = this;
    }
  }

  /** Every element under this one with class `name`, in document order. */
  all(name: string): FakeElement[] {
    return this.children.flatMap((child) => [
      ...(child.className.split(" ").includes(name) ? [child] : []),
      ...child.all(name),
    ]);
  }

  /** The one element under this one with class `name`. */
  one(name: string): FakeElement {
    const [found] = this.all(name);
    if (found === undefined) {
      throw new Error(`no .${name}`);
    }
    return found;
  }

  focus(): void {
    // Nothing to show it on.
  }

  /** As a browser does, a disabled button hears no click. */
  click(): void {
    if (this.disabled) {
      return;
    }
    this.listeners.get("click")?.();
  }
}

describe("the Matches page (#2532)", () => {
  let on: MatchRecordWatchHandlers | undefined;
  let closed: number;
  let cloned: MatchRecordTeam[];
  let nowMs: number;
  let kept: readonly KeptMatch[];
  /** The build each kept match's replay is of (#6133), by its hash. */
  let replayBuilds: ReadonlyMap<string, string>;
  let watched: string[];

  const render = (): { root: FakeElement; close: () => void } => {
    const root = new FakeElement();
    const screen = renderMatchesScreen(root as unknown as HTMLElement, {
      onSwitch: () => undefined,
      watch: (handlers) => {
        on = handlers;
        return {
          close: () => {
            closed += 1;
          },
        };
      },
      now: () => nowMs,
      onCloneTeam: (team) => {
        cloned.push(team);
      },
      history: () => Promise.resolve(kept),
      replayOf: ({ replayHash }) => {
        const buildHash = replayBuilds.get(replayHash ?? "");
        return Promise.resolve(buildHash === undefined ? undefined : { buildHash });
      },
      onWatch: ({ id }) => {
        watched.push(id);
      },
      pubkey: OWN,
    });
    return { root, close: () => screen.close() };
  };

  const hear = (id: string, record: MatchRecord = RECORD): void => {
    on?.record({ id, record });
  };

  beforeEach(() => {
    on = undefined;
    closed = 0;
    cloned = [];
    nowMs = NOW;
    sessionFilter.kinds.clear();
    sessionFilter.sizes.clear();
    sessionFilter.mine = false;
    kept = [KEPT];
    replayBuilds = new Map();
    watched = [];
    vi.stubGlobal("__VIBEWARS_BUILD__", "this-build");
    vi.mocked(renderSummary).mockClear();
    vi.mocked(renderMatchCharts).mockClear();
    vi.stubGlobal("localStorage", { getItem: () => null });
    vi.stubGlobal("window", { addEventListener: () => undefined });
    vi.stubGlobal("matchMedia", () => ({ addEventListener: () => undefined }));
    vi.stubGlobal("document", {
      addEventListener: () => undefined,
      createElement: () => new FakeElement(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("says no match has been played yet, and that the relays are out of reach", () => {
    const { root } = render();
    const note = root.one("matches-note");
    expect(note.textContent).toBe(t("matches.noMatches"));
    expect(note.hidden).toBe(false);
    expect(root.all("match-row")).toEqual([]);

    on?.noRelay();
    expect(note.textContent).toBe(t("matches.offline"));
  });

  it("shows a record as one line: kind icon, map, duration, when, badge; no teams (#2585, #4419)", () => {
    const { root } = render();
    hear("a");
    const [row] = root.all("match-row");
    expect(root.one("matches-note").hidden).toBe(true);
    // The kind is the row's icon, not its text (#4419).
    expect(row?.all("match-mode")).toEqual([]);
    expect(row?.one("match-row-head").children.map((each) => each.textContent)).not.toContain(
      "Random Arena",
    );
    expect(row?.one("match-when-long").textContent).toBe(t("matches.minutesAgo", { count: 2 }));
    // A phone's row has the short form (#4504).
    expect(row?.one("match-when-short").textContent).toBe(
      t("matches.minutesAgoShort", { count: 2 }),
    );
    expect(row?.one("match-duration").textContent).toBe("5:05");
    const badge = row?.one("match-host-reported");
    expect(badge?.title).toBe(t("matches.hostReportedTitle"));
    // A match you did not play has a winner the opened row names (#4419).
    expect(row?.all("match-result")).toEqual([]);
    // No teams, no team card and no names until the row is opened.
    expect(row?.all("match-team")).toEqual([]);
    expect(row?.all("play-card")).toHaveLength(0);
    expect(row?.all("match-player-name")).toHaveLength(0);
  });

  it("marks a draw on the row of a match you did not play (#4419)", () => {
    const { root } = render();
    hear("a", { ...RECORD, winningTeam: null });
    expect(root.one("match-result").textContent).toBe(t("matches.draw"));
  });

  describe("the closed row's players (#4504)", () => {
    const human = (key: string, template = played(0)): MatchRecordPlayer => ({
      name: `Player ${key}`,
      guildTag: null,
      bot: false,
      pubkey: key.repeat(64),
      template,
    });
    const bot: MatchRecordPlayer = {
      name: "Bot",
      guildTag: null,
      bot: true,
      pubkey: null,
      template: played(1),
    };
    const team = (...players: MatchRecordPlayer[]): MatchRecordTeam => ({ players });
    /** The row's groups and dividers, as class names, in order. */
    const shape = (row: FakeElement): string[] =>
      row.one("match-row-players").children.map((child) => child.className);

    it("puts the winners first, then a divider and the losers, whichever team won", () => {
      const { root } = render();
      hear("a", {
        ...RECORD,
        winningTeam: 1,
        teams: [team(human("a"), bot), team(human("b"), human("c"))],
      });
      const row = root.one("match-row-head");
      expect(shape(row)).toEqual([
        "match-players is-winner",
        "match-split",
        "match-players is-loser",
      ]);
      const [winners, losers] = row.all("match-players");
      expect(winners?.attributes.get("aria-label")).toBe(t("matches.winners"));
      expect(losers?.attributes.get("aria-label")).toBe(t("matches.losers"));
      expect(row.one("match-split").attributes.get("aria-hidden")).toBe("true");
      // A bot is no unit: one human lost, two won.
      expect(winners?.all("match-unit")).toHaveLength(2);
      expect(losers?.all("match-unit")).toHaveLength(1);
    });

    it("shows each player's signet alone, no profession icon, no name and no title (#4520)", () => {
      const { root } = render();
      hear("a");
      const row = root.one("match-row-head");
      const [unit] = row.all("match-unit");
      expect(unit?.children.map((child) => child.className)).toEqual(["signet"]);
      expect(row.all("match-player-icon")).toEqual([]);
      expect(row.all("match-player-name")).toEqual([]);
      expect(row.all("match-unit").every((each) => each.title === "")).toBe(true);
    });

    it("keeps a draw's teams in order, nobody won", () => {
      const { root } = render();
      hear("a", { ...RECORD, winningTeam: null, teams: [team(human("a")), team(human("b"))] });
      const row = root.one("match-row-head");
      expect(shape(row)).toEqual(["match-players", "match-split", "match-players"]);
      expect(row.all("match-players").map((group) => group.attributes.get("aria-label"))).toEqual([
        t("matches.teamN", { n: 1 }),
        t("matches.teamN", { n: 2 }),
      ]);
    });

    it("keeps an unfinished match's teams in order, whatever its winning team says", async () => {
      kept = [{ ...KEPT, ended: { ...KEPT.ended, winningTeam: 0, endReason: "host-left" } }];
      const { root } = render();
      await historyRead();
      root.one("match-chip-mine").click();
      // Team 2's bots are no units, and its group stays, empty, past the divider.
      expect(shape(root.one("match-row-head"))).toEqual([
        "match-players",
        "match-split",
        "match-players",
      ]);
    });

    it("puts both of three teams' losers together, after the winner (#2684)", () => {
      const { root } = render();
      hear("a", {
        ...RECORD,
        winningTeam: 2,
        teams: [team(human("a")), team(human("b")), team(human("c"), human("d"))],
      });
      const row = root.one("match-row-head");
      expect(shape(row)).toEqual([
        "match-players is-winner",
        "match-split",
        "match-players is-loser",
      ]);
      expect(row.all("match-players").map((group) => group.all("match-unit").length)).toEqual([
        2, 2,
      ]);
    });

    it("shows a build it can't read as its signet, as any other (#4520)", () => {
      const { root } = render();
      hear("a", { ...RECORD, teams: [team(human("a", "not a template")), team(bot)] });
      const [unit] = root.one("match-row-head").all("match-unit");
      expect(unit?.children.map((child) => child.className)).toEqual(["signet"]);
    });

    it("steps a side through 1, 2, 4 and 8 with the row's width, then +N for the rest", () => {
      const { root } = render();
      const many = (count: number, key: string): MatchRecordPlayer[] =>
        Array.from({ length: count }, () => human(key));
      hear("a", {
        ...RECORD,
        winningTeam: 0,
        teams: [team(...many(6, "a")), team(...many(5, "b")), team(...many(5, "c"))],
      });
      const [winners, losers] = root.one("match-row-head").all("match-players");
      const steps = (group: typeof winners, className: string): (string | undefined)[] =>
        group?.all(className).map((each) => each.attributes.get("data-step")) ?? [];
      expect(steps(winners, "match-unit")).toEqual(["0", "1", "2", "2", "3", "3"]);
      expect(winners?.all("match-more").map((more) => more.textContent)).toEqual([
        "+5",
        "+4",
        "+2",
      ]);
      expect(steps(winners, "match-more")).toEqual(["0", "1", "2"]);
      // Ten losers: at most eight shown, and a count at every step.
      expect(losers?.all("match-unit")).toHaveLength(8);
      expect(losers?.all("match-more").map((more) => more.textContent)).toEqual([
        "+9",
        "+8",
        "+6",
        "+2",
      ]);
    });

    it("shows nothing for a match of bots only", () => {
      const { root } = render();
      hear("a", { ...RECORD, teams: [team(bot), team(bot)] });
      expect(root.one("match-row-head").all("match-row-players")).toEqual([]);
    });
  });

  it("puts a record heard live at the top when it is the newest", () => {
    const { root } = render();
    hear("old", { ...RECORD, endedAt: RECORD.endedAt - 600 });
    hear("new");
    hear("older", { ...RECORD, endedAt: RECORD.endedAt - 3600 });
    expect(root.all("match-when-long").map((when) => when.textContent)).toEqual([
      t("matches.minutesAgo", { count: 2 }),
      t("matches.minutesAgo", { count: 12 }),
      t("matches.hoursAgo", { count: 1 }),
    ]);
  });

  it(`keeps ${String(MATCHES_KEPT)}, dropping the oldest for a newer one`, () => {
    const { root } = render();
    for (let index = 0; index <= MATCHES_KEPT; index += 1) {
      hear(String(index), { ...RECORD, endedAt: RECORD.endedAt + index, durationSeconds: index });
    }
    const durations = () => root.all("match-duration").map((duration) => duration.textContent);
    expect(durations()).toHaveLength(MATCHES_KEPT);
    // The first heard ended earliest, and went; the newest is on top.
    expect(durations()).not.toContain("0:00");
    expect(durations()[0]).toBe(`0:${String(MATCHES_KEPT)}`);
    // One older than a full page is not shown at all.
    hear("older", { ...RECORD, endedAt: RECORD.endedAt - 1, durationSeconds: 7000 });
    expect(durations()).toHaveLength(MATCHES_KEPT);
    expect(durations()).not.toContain("116:40");
  });

  it("opens a record's detail in place: the team card, and no list under it (#2637)", () => {
    const { root } = render();
    hear("a");
    const head = root.one("match-row-head");
    expect(root.all("match-detail")).toHaveLength(0);
    head.click();
    expect(head.attributes.get("aria-expanded")).toBe("true");
    const detail = root.one("match-detail");
    expect(detail.all("play-card")).toHaveLength(1);
    expect(detail.all("match-players")).toHaveLength(0);
    expect(detail.all("match-player")).toHaveLength(0);
    // The card member rows carry the only skill bars.
    expect(detail.all("mini-skill-bar")).toEqual(detail.one("play-card").all("mini-skill-bar"));
    expect(detail.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 1, result: t("matches.won") }),
    );
    expect(detail.one("match-detail-summary").textContent).toBe(
      t("matches.endSummary", { reason: t("matches.endAnnihilation"), duration: "5:05" }),
    );

    head.click();
    expect(root.all("match-detail")).toHaveLength(0);
  });

  it("puts the winner's tab first and opens it, keeping each team's number (#2637)", () => {
    const { root } = render();
    hear("a", { ...PAIRS, winningTeam: 1 });
    root.one("match-row-head").click();
    const detail = root.one("match-detail");
    const tabs = detail.all("match-tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      t("matches.teamTab", { team: 2, result: t("matches.won") }),
      t("matches.teamTab", { team: 1, result: t("matches.lost") }),
    ]);
    expect(tabs.map((tab) => tab.attributes.get("aria-selected"))).toEqual(["true", "false"]);
    expect(detail.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 2, result: t("matches.won") }),
    );
    tabs[1]?.click();
    expect(detail.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 1, result: t("matches.lost") }),
    );
  });

  it("draws a signet for each human and none for a bot (#2739)", () => {
    const { root } = render();
    hear("a");
    root.one("match-row-head").click();
    const detail = root.one("match-detail");
    const headings = detail.all("match-player-heading");
    expect(headings[0]?.title).toBe("Ann [VIBE]");
    expect(headings[0]?.all("signet")).toHaveLength(1);
    detail.all("match-tab")[1]?.click();
    expect(root.one("match-detail").one("match-player-heading").all("signet")).toHaveLength(0);
  });

  it("shows three teams a tab each, the winner's first (#2684)", () => {
    const { root } = render();
    const third = {
      players: [
        { name: "Cid", guildTag: null, bot: false, pubkey: "a".repeat(64), template: played(2) },
      ],
    };
    hear("a", { ...RECORD, teams: [...RECORD.teams, third], winningTeam: 2 });
    root.one("match-row-head").click();
    expect(
      root
        .one("match-detail")
        .all("match-tab")
        .map((tab) => tab.textContent),
    ).toEqual([
      t("matches.teamTab", { team: 3, result: t("matches.won") }),
      t("matches.teamTab", { team: 1, result: t("matches.lost") }),
      t("matches.teamTab", { team: 2, result: t("matches.lost") }),
    ]);
  });

  it("keeps Team 1 first on a draw (#2637)", () => {
    const { root } = render();
    hear("a", { ...PAIRS, winningTeam: null });
    root.one("match-row-head").click();
    const tabs = root.one("match-detail").all("match-tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      t("matches.teamTab", { team: 1, result: t("matches.draw") }),
      t("matches.teamTab", { team: 2, result: t("matches.draw") }),
    ]);
    expect(root.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 1, result: t("matches.draw") }),
    );
  });

  it("shows one team at a time as a team card, a tab for each, a member row per player (#2585)", () => {
    const { root } = render();
    hear("a", PAIRS);
    root.one("match-row-head").click();
    const detail = root.one("match-detail");
    const tabs = detail.all("match-tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      t("matches.teamTab", { team: 1, result: t("matches.won") }),
      t("matches.teamTab", { team: 2, result: t("matches.lost") }),
    ]);
    const shown = () => {
      const cards = detail.all("play-card");
      expect(cards).toHaveLength(1);
      return [
        cards[0]?.one("match-detail-result").textContent,
        cards[0]?.all("play-card-member").map((member) => member.attributes.get("aria-label")),
        tabs.map((tab) => tab.attributes.get("aria-selected")),
      ];
    };
    expect(shown()).toEqual([
      t("matches.teamResult", { team: 1, result: t("matches.won") }),
      [expect.stringContaining("Ann"), "Bob"],
      ["true", "false"],
    ]);
    tabs[1]?.click();
    expect(shown()).toEqual([
      t("matches.teamResult", { team: 2, result: t("matches.lost") }),
      [t("matches.bot", { name: "Bot A" }), t("matches.bot", { name: "Bot B" })],
      ["false", "true"],
    ]);
  });

  it("clones a team once however often its Clone is pressed (#2585)", () => {
    const { root } = render();
    hear("a", PAIRS);
    root.one("match-row-head").click();
    const first = root.one("play-card-clone");
    first.click();
    first.click();
    expect(first.disabled).toBe(true);
    // The other team's Clone, and the first's, outlive a switch of tabs.
    root.all("match-tab")[1]?.click();
    expect(root.one("play-card-clone").disabled).toBe(false);
    root.all("match-tab")[0]?.click();
    expect(root.one("play-card-clone").disabled).toBe(true);
    expect(cloned).toEqual([PAIRS.teams[0]]);
  });

  it("clones a 1v1's side once however often its Clone is pressed (#2885)", () => {
    const { root } = render();
    hear("solo");
    root.one("match-row-head").click();
    const clone = root.one("play-card-clone");
    expect(clone.disabled).toBe(false);
    clone.click();
    clone.click();
    expect(clone.disabled).toBe(true);
    expect(cloned).toEqual([RECORD.teams[0]]);
  });

  it("disables a 1v1's Clone when its build can't be read (#2885)", () => {
    const { root } = render();
    const [first, second] = RECORD.teams;
    const [player] = first?.players ?? [];
    if (player === undefined || second === undefined) {
      return;
    }
    hear("solo", { ...RECORD, teams: [{ players: [{ ...player, template: "!!!" }] }, second] });
    root.one("match-row-head").click();
    const clone = root.one("play-card-clone");
    expect(clone.disabled).toBe(true);
    expect(clone.title).toBe(t("matches.buildUnreadable"));
    clone.click();
    expect(cloned).toEqual([]);
  });

  it("has no Clone for a size with no build, like a team of three (#2885)", () => {
    const { root } = render();
    const [ann, bob] = PAIRS.teams[0]?.players ?? [];
    const second = PAIRS.teams[1];
    if (ann === undefined || bob === undefined || second === undefined) {
      return;
    }
    hear("three", { ...PAIRS, teams: [{ players: [ann, bob, ann] }, second] });
    root.one("match-row-head").click();
    expect(root.all("play-card-clone")).toHaveLength(0);
  });

  it("disables a team's Clone when a build in it can't be read (#2585)", () => {
    const { root } = render();
    const [ann, bob] = PAIRS.teams[0]?.players ?? [];
    const second = PAIRS.teams[1];
    if (ann === undefined || bob === undefined || second === undefined) {
      return;
    }
    const unreadable: MatchRecord = {
      ...PAIRS,
      endedAt: RECORD.endedAt + 1,
      teams: [{ players: [ann, { ...bob, template: "!!!" }] }, second],
    };
    hear("pairs", unreadable);
    const head = root.all("match-row-head")[0];
    head?.click();
    const [clone] = root.all("play-card-clone");
    expect(clone?.disabled).toBe(true);
    expect(clone?.title).toBe(t("matches.teamUnreadable"));
    clone?.click();
    expect(cloned).toEqual([]);
  });

  /** The chip whose label is `label`, in the group named `group`. */
  const chip = (root: FakeElement, group: string, label: string): FakeElement => {
    const found = root
      .all("match-chip-group")
      .find(
        (each) =>
          each.attributes.get("aria-label") ===
          t(group === "kind" ? "matches.filterKind" : "matches.filterSize"),
      )
      ?.all("match-chip")
      .find((each) => each.one("match-chip-label").textContent === label);
    if (found === undefined) {
      throw new Error(`no chip ${label}`);
    }
    return found;
  };

  it("shows a chip for each kind and size, every kind's with its icon (#2741)", () => {
    const { root } = render();
    const [kinds, sizes] = root.all("match-chip-group");
    expect(kinds?.all("match-chip").map((each) => each.attributes.get("data-kind"))).toEqual([
      "random-arena",
      "team-arena",
      "heroes-ascent",
      "gvg",
      "hosted-game",
    ]);
    expect(kinds?.all("match-kind-icon")).toHaveLength(5);
    expect(sizes?.all("match-chip-label").map((each) => each.textContent)).toEqual([
      "1v1",
      "2v2",
      "4v4",
      "8v8",
    ]);
    for (const each of root.all("match-chip")) {
      expect(each.attributes.get("aria-pressed")).toBe("false");
    }
  });

  it("starts each row with its kind's icon, coloured by its kind (#2741)", () => {
    const { root } = render();
    hear("a");
    hear("b", { ...PAIRS, endedAt: RECORD.endedAt - 60 });
    const rows = root.all("match-row");
    expect(rows.map((row) => row.attributes.get("data-kind"))).toEqual([
      "random-arena",
      "team-arena",
    ]);
    expect(rows[0]?.one("match-row-head").children[0]?.className).toBe("match-kind-icon");
  });

  it("names the kind on the row's icon, and leaves a chip's icon to its label (#4419)", () => {
    const { root } = render();
    hear("a");
    const icon = root.one("match-row").one("match-kind-icon");
    expect(icon.attributes.get("role")).toBe("img");
    expect(icon.attributes.get("aria-label")).toBe("Random Arena");
    expect(icon.title).toBe("Random Arena");
    expect(icon.attributes.get("aria-hidden")).toBeUndefined();
    const chip = root.one("match-chip").one("match-kind-icon");
    expect(chip.attributes.get("aria-hidden")).toBe("true");
    expect(chip.attributes.get("role")).toBeUndefined();
  });

  it("filters by kind AND size, toggling aria-pressed, and says when nothing fits (#2741)", () => {
    const { root } = render();
    hear("a");
    hear("b", { ...PAIRS, endedAt: RECORD.endedAt - 60 });
    const team = chip(root, "kind", t("matches.kindTeam"));
    team.click();
    expect(team.attributes.get("aria-pressed")).toBe("true");
    expect(root.all("match-row").map((row) => row.attributes.get("data-kind"))).toEqual([
      "team-arena",
    ]);

    chip(root, "size", "1v1").click();
    expect(root.all("match-row")).toEqual([]);
    const note = root.one("matches-note");
    expect(note.hidden).toBe(false);
    expect(note.textContent).toBe(t("matches.noneFit"));

    team.click();
    expect(team.attributes.get("aria-pressed")).toBe("false");
    expect(root.all("match-row").map((row) => row.attributes.get("data-kind"))).toEqual([
      "random-arena",
    ]);
    expect(note.hidden).toBe(true);
  });

  it("hides the Hall strip with no Hall win (#2703)", () => {
    const { root } = render();
    hear("a");
    expect(root.one("matches-hall").hidden).toBe(true);
  });

  it("shows a Hall win as heard, whatever the filter chips say (#2703)", () => {
    const { root } = render();
    const hallWin: MatchRecord = { ...RECORD, mode: "heroes-ascent", map: "hall-of-heroes-king" };
    hear("a");
    hear("hall", hallWin);
    chip(root, "kind", t("matches.kindTeam")).click();
    expect(root.one("matches-hall").hidden).toBe(false);
    expect(root.all("matches-hall-row")).toHaveLength(1);
    expect(root.one("matches-hall-holder").textContent).toBe("VIBE");
    expect(root.one("matches-hall-people").textContent).toBe("Ann");
    // Each of the people wears their signet (#3227).
    expect(root.one("matches-hall-people").children[0]?.className).toBe("signet");
  });

  it("filters a record heard live, and closes an open row it hides (#2741)", () => {
    const { root } = render();
    hear("a");
    root.one("match-row-head").click();
    expect(root.all("match-detail")).toHaveLength(1);
    const gvg = chip(root, "kind", t("matches.kindGvg"));
    gvg.click();
    expect(root.all("match-row")).toEqual([]);
    hear("b", { ...PAIRS, endedAt: RECORD.endedAt - 60 });
    expect(root.all("match-row")).toEqual([]);
    gvg.click();
    expect(root.all("match-row")).toHaveLength(2);
    expect(root.all("match-detail")).toHaveLength(0);
  });

  it("keeps the filter when the page is left and opened again (#2741)", () => {
    const first = render();
    chip(first.root, "size", "2v2").click();
    first.close();
    const { root } = render();
    expect(chip(root, "size", "2v2").attributes.get("aria-pressed")).toBe("true");
    hear("a");
    hear("b", { ...PAIRS, endedAt: RECORD.endedAt - 60 });
    expect(root.all("match-row").map((row) => row.attributes.get("data-kind"))).toEqual([
      "team-arena",
    ]);
  });

  /** The history is read once the page is up: wait for it. */
  const historyRead = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

  it("shows, with My matches, the matches kept under the player's key instead (#3903)", async () => {
    kept = [KEPT, { ...KEPT, id: "kept-2", pubkey: "d".repeat(64) }];
    const { root } = render();
    await historyRead();
    hear("a");
    const mine = root.one("match-chip-mine");
    expect(mine.textContent).toBe(t("matches.mine"));
    expect(mine.attributes.get("aria-pressed")).toBe("false");
    expect(root.all("match-row").map((row) => row.attributes.get("data-kind"))).toEqual([
      "random-arena",
    ]);

    mine.click();
    expect(mine.attributes.get("aria-pressed")).toBe("true");
    const rows = root.all("match-row");
    expect(rows.map((row) => row.attributes.get("data-kind"))).toEqual(["team-arena"]);
    // Never published, so not marked as the host's report; your result on the row (#4419).
    expect(rows[0]?.all("match-host-reported")).toEqual([]);
    expect(rows[0]?.one("match-result").textContent).toBe(t("matches.lost"));
    expect(rows[0]?.one("match-when-long").textContent).toBe(t("matches.hoursAgo", { count: 1 }));
    expect(rows[0]?.one("match-duration").textContent).toBe("2:05");

    mine.click();
    expect(root.all("match-row").map((row) => row.attributes.get("data-kind"))).toEqual([
      "random-arena",
    ]);
  });

  it("offers Watch on a kept match whose replay is here and of this build (#6133)", async () => {
    replayBuilds = new Map([
      ["mine", "this-build"],
      ["old", "old-build"],
    ]);
    kept = ["mine", "old", "pruned", null].map((replayHash, index) => ({
      ...KEPT,
      id: replayHash ?? "none",
      endedAt: KEPT.endedAt - index,
      replayHash,
    }));
    const { root } = render();
    await historyRead();
    root.one("match-chip-mine").click();
    const rows = root.all("match-row");
    for (const row of rows) {
      row.one("match-row-head").click();
    }
    await historyRead();
    expect(rows.map((row) => row.all("match-watch").length)).toEqual([1, 0, 0, 0]);
    expect(rows.map((row) => row.all("match-not-watchable").length)).toEqual([0, 1, 0, 0]);
    expect(rows[1]?.one("match-not-watchable").textContent).toBe(
      t("replay.notWatchable", { version: "old-build" }),
    );
    rows[0]?.one("match-watch").click();
    expect(watched).toEqual(["mine"]);
  });

  it("combines My matches with the kind and size chips, and says when none is kept (#3903)", async () => {
    const { root } = render();
    await historyRead();
    root.one("match-chip-mine").click();
    chip(root, "size", "2v2").click();
    expect(root.all("match-row")).toHaveLength(1);
    chip(root, "kind", t("matches.kindRandom")).click();
    expect(root.all("match-row")).toEqual([]);
    expect(root.one("matches-note").textContent).toBe(t("matches.noneFit"));

    kept = [];
    const empty = render();
    await historyRead();
    // Not the relays' fault: My matches never asks them.
    on?.noRelay();
    const note = empty.root.one("matches-note");
    expect(note.hidden).toBe(false);
    expect(note.textContent).toBe(t("matches.emptyMine"));
  });

  it("shows a kept match its host left: no winner, no draw, the host left (#3903)", async () => {
    kept = [{ ...KEPT, ended: { ...KEPT.ended, winningTeam: null, endReason: "host-left" } }];
    const { root } = render();
    await historyRead();
    root.one("match-chip-mine").click();
    const rows = root.all("match-row");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.one("match-result").textContent).toBe(t("matches.unfinished"));
    root.one("match-row-head").click();
    expect(root.one("match-detail-summary").textContent).toBe(
      t("matches.endSummary", { reason: t("matches.endHostLeft"), duration: "2:05" }),
    );
    expect(root.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 1, result: t("matches.unfinished") }),
    );
  });

  it("opens a kept match on Builds, beside its Stats and Diagram (#3903)", async () => {
    const { root } = render();
    await historyRead();
    root.one("match-chip-mine").click();
    root.one("match-row-head").click();
    const views = root.one("match-view-tabs").all("match-tab");
    expect(views.map((tab) => tab.textContent)).toEqual([
      t("matches.tabBuilds"),
      t("matches.tabStats"),
      t("matches.tabDiagram"),
    ]);
    expect(views.map((tab) => tab.attributes.get("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    // Builds: the teams, the winner's first, each with its Clone.
    expect(root.one("match-detail-result").textContent).toBe(
      t("matches.teamResult", { team: 1, result: t("matches.won") }),
    );
    root.one("play-card-clone").click();
    expect(cloned).toEqual([PAIRS.teams[0]]);

    views[1]?.click();
    expect(root.all("play-card")).toEqual([]);
    expect(root.all("fake-summary")).toHaveLength(1);
    expect(vi.mocked(renderSummary).mock.calls[0]?.[1].map(({ caption }) => caption)).toHaveLength(
      2,
    );

    views[2]?.click();
    expect(root.all("fake-summary")).toEqual([]);
    expect(root.all("fake-charts")).toHaveLength(1);
    // Its charts never came: Diagram's own empty line, from no chart.
    expect(vi.mocked(renderMatchCharts).mock.calls[0]?.[1]).toBeUndefined();

    // Closed and opened again, it opens on Builds.
    root.one("match-row-head").click();
    root.one("match-row-head").click();
    expect(root.one("match-view-tabs").all("match-tab")[0]?.attributes.get("aria-selected")).toBe(
      "true",
    );
  });

  it("opens a published match on its teams alone: no Stats, no Diagram (#3903)", () => {
    const { root } = render();
    hear("a");
    root.one("match-row-head").click();
    expect(root.all("match-view-tabs")).toEqual([]);
    expect(root.all("match-tab").map((tab) => tab.textContent)).not.toContain(
      t("matches.tabStats"),
    );
  });

  it("adds no note on how recent the matches are (#3186)", () => {
    const { root } = render();
    hear("one");
    expect(root.all("matches-recent")).toEqual([]);
  });

  it("asks only for matches of the past week (#3133)", () => {
    render();
    expect(on?.since).toBe(NOW / 1000 - MATCHES_MAX_AGE_SECONDS);
  });

  it("lets a match go once it is over a week old, on its next refresh (#3133)", () => {
    vi.useFakeTimers();
    try {
      const { root, close } = render();
      hear("old", { ...RECORD, endedAt: NOW / 1000 - MATCHES_MAX_AGE_SECONDS + 30 });
      hear("new");
      expect(root.all("match-row")).toHaveLength(2);
      nowMs = NOW + 60_000;
      vi.advanceTimersByTime(60_000);
      expect(root.all("match-row")).toHaveLength(1);
      close();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops listening when the page closes", () => {
    const { close } = render();
    close();
    expect(closed).toBe(1);
  });
});

describe("a match's relative time (#2532)", () => {
  it("reads just now, minutes, hours, then days", () => {
    const now = 1_000_000;
    expect(relativeTime(now - 30, now)).toBe(t("matches.justNow"));
    expect(relativeTime(now - 125, now)).toBe(t("matches.minutesAgo", { count: 2 }));
    expect(relativeTime(now - 2 * 3600, now)).toBe(t("matches.hoursAgo", { count: 2 }));
    expect(relativeTime(now - 3 * 86_400, now)).toBe(t("matches.daysAgo", { count: 3 }));
    expect(relativeTime(now + 60, now)).toBe(t("matches.justNow"));
  });

  it("has a short form for a phone's row (#4504)", () => {
    const now = 1_000_000;
    expect(relativeTime(now - 30, now, "short")).toBe(t("matches.justNowShort"));
    expect(relativeTime(now - 125, now, "short")).toBe(t("matches.minutesAgoShort", { count: 2 }));
    expect(relativeTime(now - 2 * 3600, now, "short")).toBe(
      t("matches.hoursAgoShort", { count: 2 }),
    );
    expect(relativeTime(now - 3 * 86_400, now, "short")).toBe(
      t("matches.daysAgoShort", { count: 3 }),
    );
  });
});

describe("the matches the page shows (#3133)", () => {
  const nowSeconds = NOW / 1000;
  const heard = (id: string, endedAt: number) => ({ id, record: { ...RECORD, endedAt } });

  it("drops a match over a week old, and keeps one exactly a week old", () => {
    const shown = recentMatches(
      [
        heard("older", nowSeconds - MATCHES_MAX_AGE_SECONDS - 1),
        heard("week", nowSeconds - MATCHES_MAX_AGE_SECONDS),
        heard("future", nowSeconds + 60),
      ],
      nowSeconds,
    );
    expect(shown.map((one) => one.id)).toEqual(["future", "week"]);
  });

  it(`keeps the newest ${String(MATCHES_KEPT)} of more, newest first`, () => {
    const many = Array.from({ length: MATCHES_KEPT + 10 }, (_, index) =>
      heard(String(index), nowSeconds - 3600 + index),
    );
    const shown = recentMatches(many, nowSeconds);
    expect(shown).toHaveLength(MATCHES_KEPT);
    expect(shown[0]?.id).toBe(String(MATCHES_KEPT + 9));
    expect(shown.at(-1)?.id).toBe("10");
  });
});
