import type {
  WireProposalBuild,
  WireTeamLobby,
  WireTeamProposal,
  WireTeamSide,
} from "@vibewars/game-protocol";
import { defaultBuildEquipment, STARTER_TEAMS } from "@vibewars/game-core";
import type { LobbyPlayerSnapshot, LobbySnapshot } from "@vibewars/game-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { t } from "../i18n/index.js";
import type { StoredCharacter, StoredTeam, TeamBuildSize } from "../storage/schema.js";
import type { FigureLook } from "./character-card.js";
import type * as Figure from "./character-figure.js";
import type * as Kit from "./kit.js";
import {
  drawerRows,
  forcedOffered,
  drawerShowing,
  initial,
  mountTeamLobbyScreen,
  noTeamBuildNamed,
  proposableTeams,
  soloCharacterKey,
  soloEntries,
  teamSelectionExit,
  type SoloChoice,
  type TeamLobbyCallbacks,
  type TeamLobbyScreen,
  waitingFor,
} from "./team-lobby-screen.js";

// The figure draws on a canvas, which Node has none of: a bare one,
// naming what it holds as the real one does.
/** The title bar's crumbs and status, as the last screen drawn put them there, and how often. */
const bar = vi.hoisted(() => ({
  crumbs: [] as readonly unknown[],
  shown: 0,
  status: [] as readonly unknown[],
  actions: [] as readonly unknown[],
  back: undefined as { readonly label: string; readonly onBack: () => void } | undefined,
  button: undefined as HTMLButtonElement | undefined,
}));

vi.mock("./kit.js", async (original) => ({
  ...(await original<typeof Kit>()),
  screenBar: (options: {
    readonly crumbs?: readonly unknown[];
    readonly status?: readonly unknown[];
    readonly actions?: readonly unknown[];
    readonly back?: { readonly label: string; readonly onBack: () => void };
  }) => {
    bar.crumbs = options.crumbs ?? [];
    bar.back = options.back;
    bar.shown += 1;
    bar.status = options.status ?? [];
    bar.actions = options.actions ?? [];
    // The Back button, its label kept on it, for a screen that relabels it.
    bar.button = new FakeElement() as unknown as HTMLButtonElement;
    bar.button.setAttribute("aria-label", options.back?.label ?? "");
    return { back: bar.button, release: () => undefined };
  },
}));

vi.mock("./character-figure.js", async (original) => ({
  ...(await original<typeof Figure>()),
  createCharacterFigure: (look: FigureLook) => {
    const canvas = document.createElement("canvas");
    canvas.className = "character-figure";
    if (look.appearance.weaponId !== undefined) {
      canvas.setAttribute("data-weapon-id", look.appearance.weaponId);
    }
    return canvas;
  },
}));

/** Just enough DOM for the Team Lobby's body; the unit tests run in Node. */
class FakeElement {
  tagName = "";
  className = "";
  textContent = "";
  title = "";
  value = "";
  disabled = false;
  hidden = false;
  placeholder = "";
  type = "";
  scrollTop = 0;
  parentElement: FakeElement | null = null;
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  readonly listeners = new Map<string, () => void>();
  /** The custom properties set on its style, by name. */
  readonly properties = new Map<string, string>();
  readonly style = {
    setProperty: (name: string, value: string): void => {
      this.properties.set(name, value);
    },
    width: "",
    height: "",
  };
  readonly classList = {
    add: (name: string): void => {
      this.classList.toggle(name, true);
    },
    toggle: (name: string, on: boolean): void => {
      const names = this.className.split(" ").filter((part) => part !== "" && part !== name);
      this.className = (on ? [...names, name] : names).join(" ");
    },
  };

  readonly setAttribute = (name: string, value: string): void => {
    this.attributes.set(name, value);
  };

  readonly getAttribute = (name: string): string | null => this.attributes.get(name) ?? null;

  readonly addEventListener = (type: string, listener: () => void): void => {
    this.listeners.set(type, listener);
  };

  appendChild(child: FakeElement): FakeElement {
    return this.insertBefore(child, null);
  }

  insertBefore(child: FakeElement, before: FakeElement | null): FakeElement {
    child.remove();
    const at = before === null ? -1 : this.children.indexOf(before);
    this.children.splice(at === -1 ? this.children.length : at, 0, child);
    child.parentElement = this;
    return child;
  }

  remove(): void {
    const siblings = this.parentElement?.children;
    siblings?.splice(siblings.indexOf(this), 1);
    this.parentElement = null;
  }

  replaceChildren(...children: FakeElement[]): void {
    for (const child of [...this.children]) {
      child.remove();
    }
    this.append(...children);
  }

  contains(other: FakeElement | null): boolean {
    return other === this || this.children.some((child) => child.contains(other));
  }

  /** The first element under this one with tag `selector`. */
  querySelector(selector: string): FakeElement | null {
    for (const child of this.children) {
      const found =
        child.tagName === selector.toUpperCase() ? child : child.querySelector(selector);
      if (found !== null) {
        return found;
      }
    }
    return null;
  }

  focus(): void {
    focusLog.push(this);
  }

  append(...children: FakeElement[]): void {
    for (const child of children) {
      this.appendChild(child);
    }
  }

  prepend(child: FakeElement): void {
    this.insertBefore(child, this.children[0] ?? null);
  }

  has(name: string): boolean {
    return this.className.split(" ").includes(name);
  }

  /** Every element under this one with class `name`, in document order. */
  all(name: string): FakeElement[] {
    return this.children.flatMap((child) => [
      ...(child.has(name) ? [child] : []),
      ...child.all(name),
    ]);
  }

  /** All the text under this one, as a reader would get it. */
  text(): string {
    return this.textContent + this.children.map((child) => child.text()).join("");
  }

  click(): void {
    this.listeners.get("click")?.();
  }
}

/** Each element focused, in order: the last is `document.activeElement`. */
const focusLog: FakeElement[] = [];

/** The cards of builds under `root`: not who the stage waits for (#4939). */
function buildCards(root: FakeElement): FakeElement[] {
  return root.all("play-card").filter((card) => !card.has("team-lobby-waiting-card"));
}

/** A card's own press, which votes and carries its state. */
function press(card: FakeElement | undefined): FakeElement | undefined {
  return card?.all("play-card-open")[0];
}

function player(
  sessionId: string,
  name: string,
  team: 0 | 1 | null,
  bot = false,
): LobbyPlayerSnapshot {
  return {
    sessionId,
    name,
    guildTag: null,
    heroRank: 0,
    team,
    ready: false,
    isHost: sessionId === "aria",
    bot,
    away: false,
    playerPubkey: bot ? null : "ab".repeat(32),
    cosmetics: null,
  };
}

const PLAYERS = [
  player("aria", "Aria", 0),
  player("brann", "Brann", 0),
  player("cass", "Cass", 0),
  player("bot", "Monk Bot", 0, true),
  player("eli", "Eli", 1),
  player("watcher", "Watcher", null),
];

const WAR_MONK = [
  { primary: "warrior", secondary: "monk" },
  { primary: "monk", secondary: null },
  { primary: "elementalist", secondary: null },
  { primary: "ranger", secondary: null },
];

function proposal(proposerId: string, voterIds: readonly string[]): WireTeamProposal {
  return { proposerId, members: WAR_MONK, voterIds };
}

function voteSide(
  proposals: readonly WireTeamProposal[],
  presetVoterIds: readonly string[] = [],
): WireTeamSide {
  return { size: 4, captainId: "aria", proposals, presetVoterIds, chosen: null, claims: [] };
}

const SUNRISE = {
  proposerId: "aria",
  reason: "captain" as const,
  presetName: null,
  members: [
    { name: "Bram", primary: "warrior", secondary: null },
    { name: "Mira", primary: "monk", secondary: null },
    { name: "Ash", primary: "elementalist", secondary: null },
    { name: "Tove", primary: "ranger", secondary: null },
  ],
};

function claimSide(claims: readonly (string | null)[]): WireTeamSide {
  return { size: 4, captainId: "aria", proposals: [], presetVoterIds: [], chosen: SUNRISE, claims };
}

function lobby(
  self: string,
  stage: WireTeamLobby["stage"],
  side: WireTeamSide,
  players: readonly LobbyPlayerSnapshot[] = PLAYERS,
  proposalBuilds: LobbySnapshot["proposalBuilds"] = new Map(),
  forQueue = false,
  proposalNames: LobbySnapshot["proposalNames"] = new Map(),
): LobbySnapshot {
  const team = players.find((p) => p.sessionId === self)?.team ?? null;
  return {
    selfSessionId: self,
    code: "ACDEFG",
    phase: "team-lobby",
    mode: "hosted-game",
    mapId: "arena",
    teamSize: 4,
    open: true,
    hostId: "aria",
    players,
    isHost: self === "aria",
    countdownSeconds: null,
    queueNonce: null,
    warmup: false,
    ascentRound: null,
    ascentLock: null,
    teamKept: null,
    proposalBuilds,
    proposalNames,
    teamLobby: {
      stage,
      forQueue,
      sides: team === 0 ? [side, null] : team === 1 ? [null, side] : [null, null],
    },
  };
}

/** A saved character `id`: legal, unless its bar holds a skill that does not exist. */
function saved(id: string, name: string, legal = true): StoredCharacter {
  return {
    schemaVersion: 1,
    id,
    name,
    primaryProfession: "monk",
    secondaryProfession: undefined,
    attributes: [],
    skillBar: [legal ? null : "no-such-skill", ...Array.from({ length: 7 }, () => null)],
    equipment: defaultBuildEquipment("monk"),
    updatedAt: 0,
  };
}

/** A chooser with nothing in it: every side here but the 1v1 ones. */
const NO_SOLO: SoloChoice = { entries: [], picked: undefined };

/** A Team Build of `size`, `filled` of its slots taken: all of them unless said. */
function team(id: string, name: string, size: TeamBuildSize, filled: number = size): StoredTeam {
  const character = {
    id: "c",
    name: "Member",
    primaryProfession: "warrior" as const,
    secondaryProfession: undefined,
    attributes: [],
    skillBar: Array.from({ length: 8 }, () => null),
    equipment: defaultBuildEquipment("warrior"),
  };
  return {
    schemaVersion: 1,
    id,
    name,
    size,
    members: Array.from({ length: filled }, () => ({ character })),
    rulesetId: "r",
    updatedAt: 0,
  };
}

describe("the Team Lobby's words (#1460)", () => {
  it("shows a voter as an initial", () => {
    expect([initial("aria"), initial(" Brann"), initial("")]).toEqual(["A", "B", "?"]);
  });

  it("never offers a Team Build with problems: it saves, but is not playable (#2110)", () => {
    const unnamed = team("a", "", 4);
    const four = team("b", "Four", 4);
    expect(proposableTeams([unnamed, four], 4)).toEqual([four]);
  });

  it("offers only the Team Builds of the side's exact size (#2104)", () => {
    const duo = team("b", "Duo", 2);
    const four = team("c", "Four", 4);
    const eight = team("d", "Eight", 8);
    expect(proposableTeams([duo, four, eight], 4)).toEqual([four]);
    expect(proposableTeams([duo, four, eight], 1)).toEqual([]);
    expect(proposableTeams([duo, four], 8)).toEqual([]);
  });

  it("offers no Team Build short of its size, and counts none as hidden (#2109)", () => {
    const four = team("a", "Four", 4);
    const three = team("b", "Three of four", 4, 3);
    const half = team("c", "Half of eight", 8, 4);
    expect(proposableTeams([four, three, half], 4)).toEqual([four]);
    expect(drawerRows([four, three, half], 4, "")).toEqual({ rows: [four], hiddenOtherSizes: 0 });
  });

  it("lists the drawer's Team Builds by size and name, and counts the other sizes (#2116)", () => {
    const four = team("a", "Ward & Spike", 4);
    const hexway = team("b", "Hexway", 4);
    const duo = team("c", "Duo", 2);
    const broken = team("d", "", 2);
    const all = [four, hexway, duo, broken];
    // A Team Build with problems is no row, and not one hidden either.
    expect(drawerRows(all, 4, "")).toEqual({ rows: [four, hexway], hiddenOtherSizes: 1 });
    expect(drawerRows(all, 4, " WARD ").rows).toEqual([four]);
    expect(drawerRows(all, 4, "spike").rows).toEqual([four]);
    expect(drawerRows(all, 4, "zzz")).toEqual({ rows: [], hiddenOtherSizes: 1 });
    expect(drawerRows(all, 2, "")).toEqual({ rows: [duo], hiddenOtherSizes: 2 });
    expect(drawerShowing(4, 0)).toBe("Showing 4-player builds");
    expect(drawerShowing(4, 1)).toBe("Showing 4-player builds · 1 other hidden");
    expect(drawerShowing(4, 2)).toBe("Showing 4-player builds · 2 others hidden");
    expect(noTeamBuildNamed("zzz")).toBe("No Team Build named “zzz”.");
  });
});

describe("who the Team Lobby waits for (#4529)", () => {
  const team0 = PLAYERS.filter((p) => p.team === 0);
  const away = { ...player("dara", "Dara", 0), away: true };
  const names = (stage: "vote" | "claim", side: WireTeamSide, members = team0): string[] =>
    waitingFor(stage, side, members).map((p) => p.name);

  it("in the vote, only a human who voted for nothing: not a proposal's voter, a preset voter, a bot or the away", () => {
    const side = voteSide([proposal("aria", ["aria"])], ["brann"]);
    expect(names("vote", side, [...team0, away])).toEqual(["Cass"]);
    // A moved vote still counts as one.
    expect(names("vote", voteSide([proposal("aria", ["cass", "aria", "brann"])]))).toEqual([]);
  });

  it("in the claim, a human without a seat while one is free, not once every seat is taken", () => {
    expect(names("claim", claimSide(["aria", null, "bot", null]), [...team0, away])).toEqual([
      "Brann",
      "Cass",
    ]);
    expect(names("claim", claimSide(["aria", "brann", "bot", "eli"]))).toEqual([]);
  });
});

describe("Team Selection's rail, its way out (#4894)", () => {
  const arena = (self: string, stage: WireTeamLobby["stage"], forQueue = true): LobbySnapshot => ({
    ...lobby(self, stage, voteSide([]), PLAYERS, new Map(), forQueue),
    mode: "team-arena",
  });

  it("leaves the vote for another entry, and does nothing on its own", () => {
    expect(teamSelectionExit(arena("aria", "vote"), "characters")).toBe("leave");
    expect(teamSelectionExit(arena("aria", "vote"), "gvg")).toBe("leave");
    expect(teamSelectionExit(arena("aria", "vote"), "team-arena")).toBe("stay");
  });

  it("has a claiming or searching host leave the search first; a guest only leaves", () => {
    expect(teamSelectionExit(arena("aria", "claim"), "teams")).toBe("leave-queue");
    expect(teamSelectionExit(arena("brann", "claim"), "teams")).toBe("leave");
    expect(teamSelectionExit(arena("brann", "vote"), "characters")).toBe("leave");
  });

  it("switches as anywhere else outside a team mode's Team Selection", () => {
    expect(teamSelectionExit(undefined, "characters")).toBeUndefined();
    expect(teamSelectionExit(arena("aria", "vote", false), "characters")).toBeUndefined();
    expect(
      teamSelectionExit({ ...arena("aria", "vote"), phase: "waiting", teamLobby: null }, "gvg"),
    ).toBeUndefined();
  });
});

describe("the Team Lobby's body (#1460)", () => {
  let sent: { kind: string; value: string | number | null | undefined }[];
  const callbacks: TeamLobbyCallbacks = {
    onVote: (proposerId) => sent.push({ kind: "vote", value: proposerId }),
    onPropose: (teamId) => sent.push({ kind: "propose", value: teamId }),
    onEdit: (teamId) => sent.push({ kind: "edit", value: teamId }),
    onClaim: (slot) => sent.push({ kind: "claim", value: slot }),
    onPickSolo: (key) => sent.push({ kind: "pick", value: key }),
    onLeave: () => sent.push({ kind: "leave", value: undefined }),
  };
  /** The screen last mounted, which `refresh` updates as the next snapshot would. */
  let screen: TeamLobbyScreen | undefined;
  const refresh = (
    shown: LobbySnapshot,
    teams: readonly StoredTeam[] = [],
    proposed?: string,
    solo: SoloChoice = NO_SOLO,
    forced?: string,
  ): void => {
    screen?.update({
      snapshot: shown,
      teams,
      proposedTeamId: proposed,
      forcedTeamId: forced,
      solo,
      notice: undefined,
    });
  };
  /** A Team Lobby mounted on a root of its own, showing `shown`; the root. */
  const body = (
    shown: LobbySnapshot,
    teams: readonly StoredTeam[] = [],
    proposed?: string,
    solo: SoloChoice = NO_SOLO,
    forced?: string,
  ): FakeElement => {
    const root = new FakeElement();
    screen?.dispose();
    screen = mountTeamLobbyScreen(root as unknown as HTMLElement, callbacks);
    refresh(shown, teams, proposed, solo, forced);
    return root;
  };

  beforeEach(() => {
    sent = [];
    vi.useFakeTimers();
    vi.stubGlobal("HTMLElement", FakeElement);
    vi.stubGlobal("HTMLInputElement", FakeElement);
    vi.stubGlobal("document", {
      createElement: (tag: string) =>
        Object.assign(new FakeElement(), { tagName: tag.toUpperCase() }),
      getElementById: () => null,
      get activeElement() {
        return focusLog.at(-1) ?? null;
      },
    });
    focusLog.length = 0;
  });

  afterEach(() => {
    screen?.dispose();
    screen = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("the drawer under a top bar that grows between snapshots (#4541)", () => {
    /** The stub observers made, each with what it watches and whether it is cut off. */
    let observers: { callback: () => void; watched: unknown[]; connected: boolean }[];
    let height: number;
    const topbar = Object.assign(new FakeElement(), {
      getBoundingClientRect: () => ({ height }),
    });

    beforeEach(() => {
      observers = [];
      height = 48;
      vi.stubGlobal("document", {
        createElement: (tag: string) =>
          Object.assign(new FakeElement(), { tagName: tag.toUpperCase() }),
        getElementById: (id: string) => (id === "topbar" ? topbar : null),
        get activeElement() {
          return focusLog.at(-1) ?? null;
        },
      });
      vi.stubGlobal(
        "ResizeObserver",
        class {
          readonly entry = {
            callback: (): void => undefined,
            watched: [] as unknown[],
            connected: true,
          };
          constructor(callback: () => void) {
            this.entry.callback = callback;
            observers.push(this.entry);
          }
          observe(target: unknown): void {
            this.entry.watched.push(target);
          }
          disconnect(): void {
            this.entry.connected = false;
          }
        },
      );
    });

    /** The top bar's height on the lobby's panel, as last measured. */
    const topbarHeight = (root: FakeElement): string | undefined =>
      root.children[0]?.properties.get("--team-lobby-topbar-height");

    it("moves the drawer the moment the top bar grows, with no new snapshot", () => {
      const root = body(lobby("aria", "vote", voteSide([])));
      expect(topbarHeight(root)).toBe("48px");
      expect(observers.map(({ watched }) => watched)).toEqual([[topbar]]);
      height = 96;
      observers[0]?.callback();
      expect(topbarHeight(root)).toBe("96px");
      // The banner above the bar is CSS's to add (#4543): no top is measured.
      expect(root.children[0]?.properties.has("--team-lobby-drawer-top")).toBe(false);
    });

    it("cuts its observer off when disposed, and a remount watches with one alone", () => {
      body(lobby("aria", "claim", voteSide([])));
      body(lobby("aria", "claim", voteSide([])));
      expect(observers.map(({ connected }) => connected)).toEqual([false, true]);
      screen?.dispose();
      screen = undefined;
      expect(observers.map(({ connected }) => connected)).toEqual([false, false]);
    });
  });

  it("gives a team mode's bar no Back and no size, at any stage, host or guest (#4894)", () => {
    for (const [self, stage] of [
      ["aria", "vote"],
      ["aria", "claim"],
      ["brann", "vote"],
    ] as const) {
      body({ ...lobby(self, stage, voteSide([]), PLAYERS, new Map(), true), mode: "team-arena" });
      expect(bar.back).toBeUndefined();
      expect(bar.actions).toEqual([]);
    }
  });

  it("keeps a Hosted Game's Back, which leaves the lobby (#4894)", () => {
    body(lobby("aria", "vote", voteSide([])));
    expect(bar.back?.label).toBe("Leave");
    bar.back?.onBack();
    expect(sent).toEqual([{ kind: "leave", value: undefined }]);
  });

  it("puts no Team size in the bar's status, at any stage, host or guest (#2141)", () => {
    const screens = [
      lobby("aria", "vote", voteSide([])),
      lobby("aria", "claim", voteSide([])),
      lobby("brann", "vote", voteSide([])),
    ];
    for (const shown of screens) {
      body(shown);
      const status = bar.status as readonly FakeElement[];
      expect(status).toHaveLength(1);
      expect(status[0]?.text()).not.toMatch(/Team size|\dv\d/);
    }
  });

  it("draws a card per proposal with its proposer, captain crown and voters' initials", () => {
    const shown = body(
      lobby(
        "brann",
        "vote",
        voteSide([proposal("aria", ["aria", "cass"]), proposal("brann", ["brann"])]),
      ),
    );
    // The proposals, then the random preset team's card (#4447).
    const cards = shown.all("play-card");
    const preset = cards.pop();
    expect(preset?.all("roster-random-tag").map((tag) => tag.textContent)).toEqual([
      t("teamPlay.random"),
    ]);
    expect(cards.map((card) => card.all("team-lobby-name-text")[0]?.textContent)).toEqual([
      "Aria",
      "Brann",
    ]);
    expect(cards.map((card) => card.all("team-lobby-captain").length)).toEqual([1, 0]);
    expect(cards[0]?.all("team-lobby-token").map((token) => token.textContent)).toEqual(["A", "C"]);
    expect(cards.map((card) => card.all("team-lobby-card-name")[0]?.all("signet").length)).toEqual([
      1, 1,
    ]);
    expect(cards[0]?.all("team-lobby-token").map((token) => token.all("signet").length)).toEqual([
      1, 1,
    ]);
    expect(cards.map((card) => card.all("team-lobby-count")[0]?.textContent)).toEqual(["2", "1"]);
    expect(cards[0]?.all("character-figure")).toHaveLength(4);
    // Brann's own vote is marked, and only it.
    expect(cards.map((card) => press(card)?.attributes.get("aria-pressed"))).toEqual([
      "false",
      "true",
    ]);
    expect(cards.map((card) => card.has("is-voted"))).toEqual([false, true]);
    expect(press(cards[0])?.attributes.get("aria-label")).toBe("Aria's team build");
    expect(cards[1]?.text()).toContain("Your vote ✓");
    // No hint that the cards are clicked (#2642): they look pressable.
    expect(shown.text()).not.toContain("Click a card");
  });

  it("tops a proposal with its Team Build's name, the proposer under it, the votes after the members (#4941)", () => {
    const shown = body(
      lobby(
        "brann",
        "vote",
        voteSide([proposal("aria", ["aria", "brann"]), proposal("cass", [])]),
        PLAYERS,
        new Map(),
        false,
        new Map([["aria", "Sunrise Spike"]]),
      ),
    );
    const [named, unnamed] = buildCards(shown);
    const parts = (card: FakeElement | undefined) =>
      press(card)?.children.map((child) => child.className);
    expect(parts(named)).toEqual([
      "play-card-head",
      "team-lobby-card-name",
      "play-card-members",
      "team-lobby-votes",
      "team-lobby-your-vote",
    ]);
    const title = named?.all("play-card-name")[0];
    expect(title?.textContent).toBe("Sunrise Spike");
    // Cut with an ellipsis, the whole name in its title.
    expect(title?.title).toBe("Sunrise Spike");
    expect(named?.all("team-lobby-card-name")[0]?.text()).toContain("Aria");
    expect(named?.all("team-lobby-captain")).toHaveLength(1);
    // Its builds and name not here yet: the proposer is the title, as before.
    expect(parts(unnamed)).toEqual(["play-card-head", "play-card-members", "team-lobby-votes"]);
    expect(unnamed?.all("play-card-head")[0]?.all("team-lobby-name-text")[0]?.textContent).toBe(
      "Cass",
    );
  });

  it("names the chosen proposal over its seats, and a preset team's nothing (#4941)", () => {
    const named = new Map([["aria", "Sunrise Spike"]]);
    const chosenName = (side: WireTeamSide) =>
      body(lobby("brann", "claim", side, PLAYERS, new Map(), false, named)).all(
        "team-lobby-chosen-name",
      )[0];
    const proposed = chosenName(claimSide([null, null, null, null]));
    expect(proposed?.hidden).toBe(false);
    expect(proposed?.textContent).toBe("Sunrise Spike");
    const preset = chosenName({
      ...claimSide([null, null, null, null]),
      chosen: { ...SUNRISE, proposerId: null, reason: "preset" },
    });
    expect(preset?.hidden).toBe(true);
  });

  it("votes for a card on a click, and a click on its own vote sends nothing", () => {
    const cards = body(
      lobby("brann", "vote", voteSide([proposal("aria", []), proposal("brann", ["brann"])])),
    ).all("play-card");
    press(cards[0])?.click();
    press(cards[1])?.click();
    expect(sent).toEqual([{ kind: "vote", value: "aria" }]);
  });

  /** The drawer's tab, the drawer, its rows' heads and Edit buttons, in `shown`. */
  const drawerOf = (shown: FakeElement) => ({
    tab: shown.all("team-lobby-drawer-tab")[0],
    drawer: shown.all("team-lobby-drawer")[0],
    search: shown.all("team-lobby-drawer-search")[0],
    rows: () => shown.all("team-lobby-drawer-row"),
    heads: () => shown.all("team-lobby-drawer-row-head"),
    edits: () => shown.all("team-lobby-drawer-edit"),
  });

  it("keeps Your Team Builds in a closed drawer behind a tab, which opens it on the search (#2116)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [team("four", "Four", 4)]);
    const { tab, drawer, search } = drawerOf(shown);
    expect(tab?.text()).toBe("Your Team Builds ▾");
    expect(drawer?.hidden).toBe(true);
    expect(tab?.attributes.get("aria-expanded")).toBe("false");
    // No card of your own in the page: only the proposals' row, the random preset team's card (#4447).
    expect(buildCards(shown).map((card) => card.all("roster-random-tag").length)).toEqual([1]);
    tab?.click();
    expect(drawer?.hidden).toBe(false);
    expect(tab?.attributes.get("aria-expanded")).toBe("true");
    expect(focusLog.at(-1)).toBe(search);
    expect(shown.all("team-lobby-drawer-showing").map((line) => line.textContent)).toEqual([
      "Showing 4-player builds",
    ]);
  });

  it("proposes a row on its click and closes, with no member preview (#2116, #4383)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [
      team("four", "Four", 4),
      team("quad", "Quad", 4),
    ]);
    const { tab, drawer, rows, heads } = drawerOf(shown);
    tab?.click();
    expect(rows().map((row) => row.all("team-lobby-drawer-row-name")[0]?.textContent)).toEqual([
      "Four",
      "Quad",
    ]);
    expect(rows()[0]?.text()).toContain("4 members");
    expect(
      rows()[0]
        ?.all("team-lobby-drawer-chip")
        .map((chip) => chip.textContent),
    ).toEqual(["W", "W", "W", "W"]);
    expect(heads().map((head) => head.attributes.get("aria-label"))).toEqual([
      "Propose Four",
      "Propose Quad",
    ]);
    expect(shown.all("team-lobby-drawer")[0]?.all("character-figure")).toEqual([]);
    heads()[1]?.click();
    expect(sent).toEqual([{ kind: "propose", value: "quad" }]);
    expect(drawer?.hidden).toBe(true);
    expect(focusLog.at(-1)).toBe(tab);
  });

  it("proposes a double click once, and a later click again (#4383)", () => {
    const teams = [team("four", "Four", 4)];
    const shown = body(lobby("aria", "vote", voteSide([])), teams);
    const { tab, heads } = drawerOf(shown);
    tab?.click();
    heads()[0]?.click();
    // The proposal lands before the second click: it would withdraw it.
    refresh(lobby("aria", "vote", voteSide([])), teams, "four");
    tab?.click();
    vi.advanceTimersByTime(399);
    heads()[0]?.click();
    expect(sent).toEqual([{ kind: "propose", value: "four" }]);
    vi.advanceTimersByTime(1);
    heads()[0]?.click();
    expect(sent).toEqual([
      { kind: "propose", value: "four" },
      { kind: "propose", value: undefined },
    ]);
  });

  it("opens a row in Team Builder on its Edit button, a button of its own beside the row's (#4383)", () => {
    const shown = body(
      lobby("aria", "vote", voteSide([])),
      [team("four", "Four", 4), team("quad", "Quad", 4)],
      "four",
    );
    const { tab, drawer, rows, edits } = drawerOf(shown);
    tab?.click();
    const quad = rows()[1];
    const edit = edits()[1];
    expect(edit?.tagName).toBe("BUTTON");
    expect(edit?.textContent).toBe("Edit");
    expect(edit?.attributes.get("aria-label")).toBe("Edit Quad");
    // Not inside the row's button: a tap on Edit never also proposes.
    expect(quad?.children.map((child) => child.className)).toEqual([
      "team-lobby-drawer-row-head",
      "team-lobby-drawer-edit",
    ]);
    // Enter and Space on a button are its click.
    edit?.click();
    edits()[0]?.click();
    expect(sent).toEqual([
      { kind: "edit", value: "quad" },
      { kind: "edit", value: "four" },
    ]);
    expect(drawer?.hidden).toBe(false);
  });

  it("updates in place: a proposal or a vote keeps the screen, its scroll and the drawer's (#3929)", () => {
    const teams = [team("four", "Four", 4), team("quad", "Quad", 4)];
    const root = body(lobby("aria", "vote", voteSide([proposal("brann", ["brann"])])), teams);
    const { tab, drawer, rows } = drawerOf(root);
    const panel = root.children[0];
    const drawerBody = root.all("team-lobby-drawer-body")[0];
    const [brannCard] = root.all("play-card");
    tab?.click();
    const [fourRow] = rows();
    if (panel === undefined || drawerBody === undefined) {
      throw new Error("no Team Lobby drawn");
    }
    panel.scrollTop = 300;
    drawerBody.scrollTop = 120;
    const redraws = vi.spyOn(root, "replaceChildren");
    const panelRedraws = vi.spyOn(panel, "replaceChildren");

    // Aria proposes Quad, then Cass proposes too.
    refresh(
      lobby("aria", "vote", voteSide([proposal("brann", ["brann"]), proposal("aria", ["aria"])])),
      teams,
      "quad",
    );
    const later = lobby(
      "aria",
      "vote",
      voteSide([
        proposal("brann", ["brann"]),
        proposal("aria", ["aria"]),
        proposal("cass", ["cass"]),
      ]),
    );
    refresh(later, teams, "quad");

    expect(redraws).not.toHaveBeenCalled();
    expect(panelRedraws).not.toHaveBeenCalled();
    expect(root.children[0]).toBe(panel);
    expect(root.all("team-lobby-drawer-body")[0]).toBe(drawerBody);
    expect(panel.scrollTop).toBe(300);
    expect(drawerBody.scrollTop).toBe(120);
    expect(drawer?.hidden).toBe(false);
    // No clock (#4447): the stage's name alone.
    expect((bar.status as readonly FakeElement[])[0]?.all("team-lobby-clock")).toEqual([]);
    // Brann's card and the Four row did not change, so they are the same elements.
    // Three proposals, then the random preset team (#4447).
    const cards = root.all("play-card");
    expect(cards).toHaveLength(4);
    expect(cards[0]).toBe(brannCard);
    expect(rows()[0]).toBe(fourRow);
    expect(rows()[1]?.has("is-proposed")).toBe(true);
  });

  it("keeps the pressed card's button the same element through an unchanged snapshot (#3945)", () => {
    /** The pressed card's button under `region`, of a fresh snapshot each time. */
    const pressedIn = (root: FakeElement, region: string): FakeElement | undefined => {
      const pressed = (root.all(region)[0]?.all("play-card-open") ?? []).filter(
        (open) => open.attributes.get("aria-pressed") === "true",
      );
      expect(pressed).toHaveLength(1);
      return pressed[0];
    };
    // A 1v1: the picked character, entries drawn again from the same saves.
    const characters = [saved("kai", "Kai"), saved("lin", "Lin")];
    const soloOf = (): SoloChoice => ({
      entries: soloEntries(characters, []),
      picked: soloCharacterKey("lin"),
    });
    const soloLobby = () => lobby("eli", "vote", { ...voteSide([proposal("eli", [])]), size: 1 });
    const solo = body(soloLobby(), [], undefined, soloOf());
    const lin = pressedIn(solo, "team-lobby-solo");
    refresh(soloLobby(), [], undefined, soloOf());
    expect(pressedIn(solo, "team-lobby-solo")).toBe(lin);
    refresh(soloLobby(), [], undefined, soloOf());
    expect(pressedIn(solo, "team-lobby-solo")).toBe(lin);

    // A vote: the card Aria voted for.
    const voteLobby = () =>
      lobby("aria", "vote", voteSide([proposal("brann", ["brann", "aria"]), proposal("cass", [])]));
    const vote = body(voteLobby());
    const brann = pressedIn(vote, "team-lobby-proposals");
    refresh(voteLobby());
    expect(pressedIn(vote, "team-lobby-proposals")).toBe(brann);
    refresh(voteLobby());
    expect(pressedIn(vote, "team-lobby-proposals")).toBe(brann);
  });

  it("marks your proposal, whose click withdraws it (#1862, #2116, #4383)", () => {
    const shown = body(
      lobby("aria", "vote", voteSide([])),
      [team("four", "Four", 4), team("quad", "Quad", 4)],
      "four",
    );
    const { tab, drawer, rows, heads } = drawerOf(shown);
    tab?.click();
    expect(rows().map((row) => row.has("is-proposed"))).toEqual([true, false]);
    expect(
      rows()[0]
        ?.all("team-lobby-drawer-tag")
        .map((tag) => tag.textContent),
    ).toEqual(["proposed"]);
    expect(heads()[0]?.attributes.get("aria-label")).toBe("Withdraw proposal: Four");
    expect(heads().map((head) => head.attributes.get("aria-pressed"))).toEqual(["true", "false"]);
    heads()[0]?.click();
    expect(sent).toEqual([{ kind: "propose", value: undefined }]);
    expect(drawer?.hidden).toBe(true);
  });

  it("filters as you type, and says so when no name matches (#2116)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [
      team("four", "Four", 4),
      team("quad", "Quad", 4),
      team("duo", "Duo", 2),
    ]);
    const { tab, search, rows } = drawerOf(shown);
    tab?.click();
    expect(shown.all("team-lobby-drawer-showing")[0]?.textContent).toBe(
      "Showing 4-player builds · 1 other hidden",
    );
    if (search !== undefined) {
      search.value = "QU";
      search.listeners.get("input")?.();
    }
    expect(rows().map((row) => row.all("team-lobby-drawer-row-name")[0]?.textContent)).toEqual([
      "Quad",
    ]);
    if (search !== undefined) {
      search.value = "zzz";
      search.listeners.get("input")?.();
    }
    expect(rows()).toEqual([]);
    expect(shown.all("team-lobby-drawer-empty")[0]?.textContent).toBe("No Team Build named “zzz”.");
    // The next snapshot keeps the search.
    refresh(lobby("aria", "vote", voteSide([])), [team("quad", "Quad", 4)]);
    const again = drawerOf(shown);
    expect(again.drawer?.hidden).toBe(false);
    expect(again.search?.value).toBe("zzz");
  });

  it("puts the drawer away on Esc, focus back on its tab, before Esc leaves (#2116)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [team("four", "Four", 4)]);
    const { tab, drawer } = drawerOf(shown);
    expect(screen?.putAway()).toBe(false);
    tab?.click();
    expect(screen?.putAway()).toBe(true);
    expect(drawer?.hidden).toBe(true);
    expect(focusLog.at(-1)).toBe(tab);
    expect(screen?.putAway()).toBe(false);
  });

  it("leaves out a Team Build of the wrong size, and says so when none is the side's (#2104)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [
      team("duo", "Duo", 2),
      team("eight", "Eight", 8),
    ]);
    expect(drawerOf(shown).rows()).toEqual([]);
    expect(drawerOf(shown).search?.hidden).toBe(true);
    expect(shown.all("team-lobby-no-teams").map((line) => line.textContent)).toEqual([
      "No 4-player Team Builds — make one in the Team Builder.",
    ]);
  });

  it("says to fix a Team Build when none is playable (#2110)", () => {
    const shown = body(lobby("aria", "vote", voteSide([])), [team("unnamed", "", 4)]);
    expect(drawerOf(shown).rows()).toEqual([]);
    expect(shown.all("team-lobby-no-teams").map((line) => line.textContent)).toEqual([
      t("teamLobby.noPlayableTeamBuilds"),
    ]);
  });

  it("says where to make a Team Build when you have none, with no rows and no dropdown", () => {
    const shown = body(lobby("aria", "vote", voteSide([])));
    expect(drawerOf(shown).rows()).toEqual([]);
    expect(shown.all("team-lobby-no-teams").map((line) => line.textContent)).toEqual([
      t("teamLobby.noTeamBuilds"),
    ]);
    const tags = (element: FakeElement): string[] => [
      element.tagName,
      ...element.children.flatMap(tags),
    ];
    expect(tags(shown)).not.toContain("SELECT");
  });

  it("lets only the forced Team Build be proposed, the preset team locked too (#4632)", () => {
    const quest = team("quest", "Quest", 4);
    const other = team("other", "Other", 4);
    const shown = body(
      lobby("aria", "vote", voteSide([])),
      [quest, other],
      undefined,
      NO_SOLO,
      "quest",
    );
    const heads = drawerOf(shown).heads();
    expect(heads.map((head) => head.disabled)).toEqual([false, true]);
    expect(heads[1]?.attributes.get("aria-disabled")).toBe("true");
    expect(heads[1]?.title).toBe(t("teamLobby.proposeForced"));
    const [preset] = shown.all("play-card");
    expect(press(preset)?.disabled).toBe(true);
    expect(preset?.title).toBe(t("teamLobby.proposeForced"));
    // Once it is proposed, the beat is past: every team is free again.
    refresh(lobby("aria", "vote", voteSide([])), [quest, other], "quest");
    expect(
      drawerOf(shown)
        .heads()
        .map((head) => head.disabled),
    ).toEqual([false, false]);
    expect(press(shown.all("play-card")[0])?.disabled).toBe(false);
  });

  it("forces nothing when the forced Team Build is not one the side can propose (#4632)", () => {
    const other = team("other", "Other", 4);
    const shown = body(lobby("aria", "vote", voteSide([])), [other], undefined, NO_SOLO, "gone");
    expect(
      drawerOf(shown)
        .heads()
        .map((head) => head.disabled),
    ).toEqual([false]);
    expect(press(shown.all("play-card")[0])?.disabled).toBe(false);
    expect(forcedOffered([other], 4, "gone")).toBeUndefined();
    expect(forcedOffered([other], 4, "other")).toBe("other");
    expect(forcedOffered([other], 2, "other")).toBeUndefined();
  });

  it("always lists the random preset team last, which a click votes for (#4447)", () => {
    const none = buildCards(body(lobby("aria", "vote", voteSide([]))));
    expect(none.map((card) => card.all("roster-random-tag").length)).toEqual([1]);
    press(none[0])?.click();
    expect(sent).toEqual([{ kind: "vote", value: null }]);

    sent = [];
    const cards = body(
      lobby("brann", "vote", voteSide([proposal("aria", ["aria"])], ["brann", "cass"])),
    ).all("play-card");
    expect(cards).toHaveLength(2);
    const preset = cards[1];
    expect(press(preset)?.attributes.get("aria-label")).toBe(t("teamLobby.presetVote"));
    // Just the Random tag shows (#4633); the name is only the press's.
    expect(preset?.all("roster-random-tag").map((tag) => tag.textContent)).toEqual([
      t("teamPlay.random"),
    ]);
    expect(preset?.text()).not.toContain(t("teamLobby.presetVote"));
    expect(preset?.all("team-lobby-token").map((token) => token.textContent)).toEqual(["B", "C"]);
    expect(preset?.all("team-lobby-count")[0]?.textContent).toBe("2");
    // The menu quest lets it through, as well as the builds drawer.
    expect(preset?.attributes.get("data-tutorial")).toBe("team-builds");
    expect(preset?.text()).toContain("Your vote ✓");
    // Your own vote, pressed again, sends nothing; another card's vote moves it.
    press(preset)?.click();
    press(cards[0])?.click();
    expect(sent).toEqual([{ kind: "vote", value: "aria" }]);
  });

  it("lists a 1v1 every character, team members labelled, the active one pressed (#2387)", () => {
    const characters = [saved("kai", "Kai"), saved("lin", "Lin")];
    const teams = [team("z", "Zeal", 2), team("a", "Anvil", 2)];
    const entries = soloEntries(characters, teams);
    expect(entries.map((entry) => entry.key)).toEqual([
      "character:kai",
      "character:lin",
      "team:a:0",
      "team:a:1",
      "team:z:0",
      "team:z:1",
    ]);
    const solo = { entries, picked: soloCharacterKey("lin") };
    const shown = body(
      lobby("eli", "vote", { ...voteSide([proposal("eli", [])]), size: 1 }),
      teams,
      undefined,
      solo,
    );
    expect(shown.all("team-lobby-drawer-tab")).toEqual([]);
    expect(shown.all("team-lobby-proposals")).toEqual([]);
    const cards = shown.all("play-card");
    expect(cards.map((card) => card.all("play-card-name")[0]?.textContent)).toEqual([
      "Kai",
      "Lin",
      "Member",
      "Member",
      "Member",
      "Member",
    ]);
    expect(shown.all("play-card-note").map((label) => label.textContent)).toEqual([
      "Team: Anvil",
      "Team: Anvil",
      "Team: Zeal",
      "Team: Zeal",
    ]);
    expect(cards.map((card) => press(card)?.attributes.get("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
      "false",
      "false",
      "false",
    ]);
    // A side of two still picks from its Team Builds.
    const pair = body(lobby("eli", "vote", { ...voteSide([proposal("eli", [])]), size: 2 }));
    expect(pair.all("team-lobby-drawer-tab")).toHaveLength(1);
    expect(pair.all("team-lobby-solo")).toEqual([]);
  });

  it("plays a 1v1's clicked character, never an invalid one (#2387)", () => {
    const entries = soloEntries([saved("kai", "Kai"), saved("bad", "Bad", false)], []);
    expect(entries.map((entry) => entry.legal)).toEqual([true, false]);
    const shown = body(lobby("eli", "vote", { ...voteSide([]), size: 1 }), [], undefined, {
      entries,
      picked: undefined,
    });
    const [kai, bad] = shown.all("play-card");
    expect(bad?.all("roster-invalid-tag").map((tag) => tag.textContent)).toEqual(["Invalid"]);
    expect(bad?.title).not.toBe("");
    press(bad)?.click();
    expect(sent).toEqual([]);
    press(kai)?.click();
    expect(sent).toEqual([{ kind: "pick", value: "character:kai" }]);
  });

  it("starts a 1v1 with the chosen card and no seats (#2387)", () => {
    const solo = {
      ...claimSide([null]),
      size: 1,
      chosen: { ...SUNRISE, members: SUNRISE.members.slice(0, 1) },
    };
    const root = body(lobby("brann", "claim", solo));
    expect((bar.status as readonly FakeElement[])[0]?.text()).toContain(
      t("teamLobby.soloStarting"),
    );
    expect(root.all("team-lobby-seat")).toEqual([]);
    expect(root.all("play-card")).toEqual([]);
    refresh(lobby("brann", "vote", { ...voteSide([]), size: 1 }));
    expect((bar.status as readonly FakeElement[])[0]?.text()).toContain(t("teamLobby.soloTitle"));
  });

  it("draws the bar once for either side and a spectator, with no crumb or stage title past a 1v1 (#4446, #4939)", () => {
    for (const [self, stage] of [
      ["aria", "vote"],
      ["eli", "vote"],
      ["watcher", "vote"],
      ["brann", "claim"],
    ] as const) {
      const shown = lobby(self, stage, stage === "vote" ? voteSide([]) : claimSide([null]));
      bar.shown = 0;
      body(shown);
      refresh(shown);
      expect(bar.crumbs).toHaveLength(1);
      expect(bar.shown).toBe(1);
      const status = bar.status as readonly FakeElement[];
      expect(status.every((part) => part.hidden || part.text() === "")).toBe(true);
    }
  });

  it("lists who has not voted on a Not Voted card after Random, bots and the away left out (#4939)", () => {
    const away = { ...player("dara", "Dara", 0), away: true };
    const shown = body(
      lobby("brann", "vote", voteSide([proposal("aria", ["aria"])]), [...PLAYERS, away]),
    );
    expect(shown.text()).not.toContain("Proposals");
    const cards = shown.all("play-card");
    expect(cards).toHaveLength(3);
    expect(cards[1]?.all("roster-random-tag")[0]?.textContent).toBe(t("teamPlay.random"));
    const waiting = cards[2];
    expect(waiting?.has("team-lobby-waiting-card")).toBe(true);
    expect(waiting?.all("roster-random-tag")[0]?.textContent).toBe("Not Voted");
    expect(waiting?.all("team-lobby-waiting-name").map((name) => name.textContent)).toEqual([
      "Brann",
      "Cass",
    ]);
    expect(waiting?.all("team-lobby-waiting-name")[0]?.title).toBe("Brann");
    // Your own token is marked, as on a vote's footer.
    expect(
      waiting?.all("team-lobby-token").map((token) => [token.textContent, token.has("is-self")]),
    ).toEqual([
      ["B", true],
      ["C", false],
    ]);
  });

  it("is a group, not a press: no button, no aria-pressed, a click sends nothing (#4939)", () => {
    const waiting = body(lobby("brann", "vote", voteSide([]))).all("team-lobby-waiting-card")[0];
    expect(waiting?.attributes.get("role")).toBe("group");
    expect(waiting?.attributes.get("aria-label")).toBe("Not Voted");
    expect(waiting?.querySelector("button")).toBeNull();
    expect(waiting?.all("play-card-open")[0]?.attributes.has("aria-pressed")).toBe(false);
    waiting?.all("play-card-open")[0]?.click();
    expect(sent).toEqual([]);
  });

  it("updates Not Voted as votes land, and hides it once everyone has (#4939)", () => {
    const names = (root: FakeElement): string[] =>
      root.all("team-lobby-waiting-name").map((name) => name.textContent);
    const root = body(lobby("brann", "vote", voteSide([proposal("aria", ["aria"])])));
    expect(names(root)).toEqual(["Brann", "Cass"]);
    refresh(lobby("brann", "vote", voteSide([proposal("aria", ["aria", "brann"])])));
    expect(names(root)).toEqual(["Cass"]);
    refresh(lobby("brann", "vote", voteSide([proposal("aria", ["aria", "brann"])], ["cass"])));
    expect(root.all("team-lobby-waiting-card")).toEqual([]);
    expect(root.all("play-card")).toHaveLength(2);
    // A spectator, or a 1v1, has none.
    expect(body(lobby("watcher", "vote", voteSide([]))).all("team-lobby-waiting-card")).toEqual([]);
  });

  it("lists everyone without a seat on a Not Chosen card after the seats, hidden once seated (#4939)", () => {
    const many = ["dara", "eve", "finn", "gus"].map((id) => player(id, id.toUpperCase(), 0));
    const root = body(
      lobby("aria", "claim", claimSide(["aria", null, null, null]), [...PLAYERS, ...many]),
    );
    const seats = root.all("team-lobby-seats")[0];
    const last = seats?.children.at(-1);
    expect(seats?.children).toHaveLength(5);
    expect(last?.has("team-lobby-waiting-card")).toBe(true);
    expect(last?.all("roster-random-tag")[0]?.textContent).toBe("Not Chosen");
    // All of them, however many: no "+N more".
    expect(last?.all("team-lobby-waiting-name").map((name) => name.textContent)).toEqual([
      "Brann",
      "Cass",
      "DARA",
      "EVE",
      "FINN",
      "GUS",
    ]);
    refresh(lobby("aria", "claim", claimSide(["aria", "brann", "cass", "dara"]), PLAYERS));
    expect(root.all("team-lobby-waiting-card")).toEqual([]);
    expect(root.all("team-lobby-seat")).toHaveLength(4);
  });

  it("shows a spectator one line and nothing of either side", () => {
    const shown = body(lobby("watcher", "vote", voteSide([proposal("aria", [])])));
    expect(shown.text()).toBe(t("teamLobby.spectating"));
  });

  it("shows only the seats at the claim: no build card, no reason, no ready button (#2872)", () => {
    const shown = body(lobby("brann", "claim", claimSide([null, null, null, null])));
    expect(buildCards(shown)).toEqual([]);
    expect(shown.all("team-lobby-seat")).toHaveLength(4);
    expect(shown.text()).not.toContain(t("session.ascentLocked"));
    expect(
      (bar.actions as readonly FakeElement[])
        .filter((action) => !action.hidden)
        .map((action) => action.text()),
    ).toEqual([]);
  });

  it("sends nothing for a click on your own seat or your own vote (#2872)", () => {
    const seats = body(lobby("brann", "claim", claimSide(["brann", null, null, null]))).all(
      "team-lobby-seat",
    );
    seats[0]?.click();
    expect(sent).toEqual([]);
    seats[1]?.click();
    expect(sent).toEqual([{ kind: "claim", value: 1 }]);
    sent.length = 0;
    const cards = body(lobby("brann", "vote", voteSide([proposal("aria", ["brann"])]))).all(
      "play-card",
    );
    press(cards[0])?.click();
    expect(sent).toEqual([]);
  });

  it("seats: a free one is taken, your own stays, someone else's is locked", () => {
    const seats = body(lobby("brann", "claim", claimSide(["aria", "brann", null, null]))).all(
      "team-lobby-seat",
    );
    expect(seats.map((seat) => seat.all("play-card-line")[0]?.text())).toEqual([
      "Warrior",
      "Monk",
      "Elementalist",
      "Ranger",
    ]);
    expect(seats.map((seat) => seat.attributes.get("aria-label"))).toEqual([
      "Warrior: Aria",
      "Monk: Brann",
      "Elementalist: Sit here",
      "Ranger: Sit here",
    ]);
    expect(seats.map((seat) => seat.all("team-lobby-seat-holder")[0]?.text() ?? "free")).toEqual([
      "AriaC",
      "Brann",
      "free",
      "free",
    ]);
    expect(seats.map((seat) => seat.disabled)).toEqual([true, false, false, false]);
    expect(seats[1]?.has("is-mine")).toBe(true);
    seats[1]?.click();
    seats[2]?.click();
    expect(sent).toEqual([{ kind: "claim", value: 2 }]);
  });

  it("keeps a won Heroes' Ascent run's seats, a vacant one open to a newcomer alone (#2539)", () => {
    // Aria and Brann hold their seats; Elementalist's left, Ranger's was a bot's.
    const ascentLock = {
      slots: [
        { slot: 0, claimedBy: "aria" },
        { slot: 1, claimedBy: "brann" },
        { slot: 2, claimedBy: null },
        { slot: 3, claimedBy: null },
      ],
    };
    const locked = (self: string, claims: readonly (string | null)[]) =>
      body({ ...lobby(self, "claim", claimSide(claims)), ascentLock });
    const newcomer = locked("cass", ["aria", "brann", null, null]);
    const seats = newcomer.all("team-lobby-seat");
    expect(seats.map((seat) => seat.attributes.get("aria-label"))).toEqual([
      "Warrior: Aria",
      "Monk: Brann",
      "Elementalist: Open: Elementalist build",
      "Ranger: Open: Ranger build",
    ]);
    expect(seats.map((seat) => seat.disabled)).toEqual([true, true, false, false]);
    seats[2]?.click();
    expect(sent).toEqual([{ kind: "claim", value: 2 }]);
    // A newcomer seated in a vacant slot may still move.
    expect(
      locked("cass", ["aria", "brann", "cass", null])
        .all("team-lobby-seat")
        .map((seat) => seat.disabled),
    ).toEqual([true, true, false, false]);
    // A member of the run keeps its seat, and takes no other.
    expect(
      locked("brann", ["aria", "brann", null, null])
        .all("team-lobby-seat")
        .map((seat) => seat.disabled),
    ).toEqual([true, true, true, true]);
  });

  describe("each member's weapons and skills (#1811)", () => {
    const BUILD: WireProposalBuild = {
      skills: ["warrior.backbreaker", "gone.skill", null, null, null, null, null, null],
      mainHand: "sword",
      offHand: "gone.offhand",
    };
    const ARIAS = new Map([["aria", [BUILD, BUILD, BUILD, BUILD]]]);

    it("draws them held on a proposal once the host sent its builds, the bare body before (#1864)", () => {
      const cards = body(
        lobby(
          "brann",
          "vote",
          voteSide([proposal("aria", []), proposal("brann", [])]),
          PLAYERS,
          ARIAS,
        ),
      ).all("play-card");
      const [sent, waiting] = cards;
      expect(sent?.all("character-card-row")).toHaveLength(4);
      expect(
        sent?.all("character-figure").map((figure) => figure.attributes.get("data-weapon-id")),
      ).toEqual(["sword", "sword", "sword", "sword"]);
      const row = sent?.all("character-card-row")[0];
      expect(row?.attributes.get("aria-label")).toBe("Warrior / Monk");
      // A skill or off-hand this client does not know is an empty slot.
      const cells = row?.all("mini-skill") ?? [];
      expect(cells.map((cell) => cell.has("is-empty"))).toEqual([
        false,
        true,
        true,
        true,
        true,
        true,
        true,
        true,
      ]);
      expect(waiting?.all("character-card-row")).toHaveLength(4);
      expect(
        waiting?.all("character-figure").map((figure) => figure.attributes.get("data-weapon-id")),
      ).toEqual([undefined, undefined, undefined, undefined]);
      // No build yet: four empty bars.
      expect(waiting?.all("is-empty")).toHaveLength(32);
    });

    it("draws them on the seats, never by name; a house seat stays a '?' (#1863)", () => {
      body(lobby("brann", "vote", voteSide([proposal("aria", [])])));
      const shown = body(
        lobby(
          "brann",
          "claim",
          {
            ...claimSide([null, null, null, null]),
            chosen: {
              ...SUNRISE,
              members: [
                ...SUNRISE.members.slice(0, 3),
                { name: "Bot", primary: "?", secondary: null },
              ],
            },
          },
          PLAYERS,
          ARIAS,
        ),
      );
      const seats = shown.all("team-lobby-seat");
      const [warrior] = seats;
      expect(
        warrior?.all("character-figure").map((figure) => figure.attributes.get("data-weapon-id")),
      ).toEqual(["sword"]);
      expect(warrior?.all("mini-skill")).toHaveLength(8);
      expect(warrior?.all("play-card-line")[0]?.text()).toBe("Warrior");
      expect(seats[3]?.all("is-house")).toHaveLength(1);
      expect(seats[3]?.all("character-figure")).toHaveLength(0);
      for (const name of ["Bram", "Mira", "Ash", "Bot"]) {
        expect(shown.text()).not.toContain(name);
        for (const each of seats) {
          expect(each.title).not.toContain(name);
          expect(each.attributes.get("aria-label")).not.toContain(name);
        }
      }
    });
  });

  it("draws the preset's job names and skill bars on its seats (#2148)", () => {
    const preset = STARTER_TEAMS.find((team) => team.members.length === 4);
    if (preset === undefined) throw new Error("no 4-member starter team");
    const shown = body(
      lobby("aria", "claim", {
        ...claimSide([null, null, null, null]),
        chosen: {
          proposerId: null,
          reason: "preset",
          presetName: preset.name,
          members: preset.members.map(({ name, build }) => ({
            name,
            primary: build.primaryProfession,
            secondary: build.secondaryProfession ?? null,
          })),
        },
      }),
    );
    const jobs = preset.members.map(({ name }) => name);
    const seats = shown.all("team-lobby-seat");
    expect(seats.map((seat) => seat.attributes.get("aria-label"))).toEqual(
      jobs.map((job) => `${job}: Sit here`),
    );
    for (const seat of seats) {
      expect(
        seat.all("mini-skill").filter((cell) => !cell.className.includes("is-empty")),
      ).not.toHaveLength(0);
    }
  });
});
