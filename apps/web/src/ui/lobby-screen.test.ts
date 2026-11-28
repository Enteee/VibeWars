import {
  WARMUP_AFTER_MS,
  type LobbyPlayerSnapshot,
  type LobbySnapshot,
} from "@vibewars/game-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { t } from "../i18n/index.js";
import {
  hostMaps,
  inviteUrl,
  lobbyControls,
  lobbyPanel,
  mapLabel,
  matchmakingButtons,
  teamColumn,
  waitingFor,
  waitingLine,
} from "./lobby-screen.js";
import { saveRelay } from "../net/transport/turn-config.js";
import { sharedRelayExplanation } from "./relay-section.js";

function snapshot(phase: LobbySnapshot["phase"]): LobbySnapshot {
  return {
    selfSessionId: "host",
    code: "ACDEFG",
    phase,
    mode: "hosted-game",
    mapId: "arena",
    teamSize: 4,
    open: true,
    hostId: "host-peer",
    players: [
      {
        sessionId: "host",
        name: "Host",
        guildTag: null,
        heroRank: 0,
        team: 0,
        ready: true,
        isHost: true,
        bot: false,
        away: false,
        playerPubkey: "ab".repeat(32),
        cosmetics: null,
      },
      {
        sessionId: "guest",
        name: "Guest",
        guildTag: null,
        heroRank: 0,
        team: 1,
        ready: true,
        isHost: false,
        bot: false,
        away: false,
        playerPubkey: "ab".repeat(32),
        cosmetics: null,
      },
    ],
    isHost: true,
    countdownSeconds: null,
    teamLobby: null,
    queueNonce: null,
    warmup: false,
    ascentRound: null,
    ascentLock: null,
    teamKept: null,
    proposalBuilds: new Map(),
  };
}

describe("lobbyControls", () => {
  it("says the match is running and locks everything but leave", () => {
    expect(lobbyControls(snapshot("in-match"))).toEqual({
      running: t("lobby.matchRunning"),
      mapDisabled: true,
      teamsDisabled: true,
      readyProblem: t("lobby.readyMatchStarted"),
      startDisabled: true,
      canWatch: false,
    });
  });

  it("locks the controls while a match is starting, without saying one runs", () => {
    expect(lobbyControls(snapshot("starting"))).toEqual({
      running: undefined,
      mapDisabled: true,
      teamsDisabled: true,
      readyProblem: t("lobby.readyMatchStarted"),
      startDisabled: true,
      canWatch: false,
    });
  });

  it("says ready waits on the queue while queued, not that a match started (#2802)", () => {
    expect(lobbyControls(snapshot("queued")).readyProblem).toBe(t("queue.busy"));
  });

  it("shows no line and opens the controls once the lobby is waiting", () => {
    expect(lobbyControls(snapshot("waiting"))).toEqual({
      running: undefined,
      mapDisabled: false,
      teamsDisabled: false,
      readyProblem: undefined,
      startDisabled: false,
      canWatch: false,
    });
  });

  it("still refuses ready without a team, and start until everyone is ready", () => {
    const waiting = snapshot("waiting");
    const controls = lobbyControls({
      ...waiting,
      players: [
        {
          sessionId: "host",
          name: "Host",
          guildTag: null,
          heroRank: 0,
          team: null,
          ready: false,
          isHost: true,
          bot: false,
          away: false,
          playerPubkey: "ab".repeat(32),
          cosmetics: null,
        },
        {
          sessionId: "guest",
          name: "Guest",
          guildTag: null,
          heroRank: 0,
          team: 1,
          ready: false,
          isHost: false,
          bot: false,
          away: false,
          playerPubkey: "ab".repeat(32),
          cosmetics: null,
        },
      ],
    });
    expect(controls.readyProblem).toBe(t("lobby.readyJoinATeam"));
    expect(controls.startDisabled).toBe(true);
  });

  it("asks one not in the lobby yet to join a team first (#2124)", () => {
    const shown = { ...snapshot("waiting"), selfSessionId: "stranger" };
    expect(lobbyControls(shown).readyProblem).toBe(t("lobby.readyJoinATeam"));
  });

  it("offers Watch to a member on no team, only while the match runs (#480)", () => {
    const teamless = (phase: LobbySnapshot["phase"]): LobbySnapshot => {
      const shown = snapshot(phase);
      return {
        ...shown,
        selfSessionId: "watcher",
        isHost: false,
        players: [
          ...shown.players,
          {
            sessionId: "watcher",
            name: "Watcher",
            guildTag: null,
            heroRank: 0,
            team: null,
            ready: false,
            isHost: false,
            bot: false,
            away: false,
            playerPubkey: "ab".repeat(32),
            cosmetics: null,
          },
        ],
      };
    };
    expect(lobbyControls(teamless("in-match")).canWatch).toBe(true);
    expect(lobbyControls(teamless("waiting")).canWatch).toBe(false);
    expect(lobbyControls(teamless("starting")).canWatch).toBe(false);
    // Seated, the match is played, not watched.
    expect(lobbyControls(snapshot("in-match")).canWatch).toBe(false);
  });
});

describe("inviteUrl (#2100)", () => {
  const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8";

  it("is the page's own origin and path, with the key as its fragment", () => {
    expect(inviteUrl(KEY, { origin: "https://enteee.github.io", pathname: "/VibeWars/" })).toBe(
      `https://enteee.github.io/VibeWars/#lobby=${KEY}`,
    );
  });

  it("works for a fork or a dev server", () => {
    expect(inviteUrl(KEY, { origin: "http://localhost:5173", pathname: "/" })).toBe(
      `http://localhost:5173/#lobby=${KEY}`,
    );
  });

  it("drops the page's query and old fragment", () => {
    const where = new URL("https://example.org/fork/index.html?stress=1#turn=abc");
    expect(inviteUrl(KEY, where)).toBe(`https://example.org/fork/index.html#lobby=${KEY}`);
  });
});

describe("mapLabel (#444)", () => {
  it("names an arena, then how big it plays", () => {
    expect(
      mapLabel({
        id: "arena-long-hall",
        size: "small",
        mode: "annihilation",
        teamSizes: [4],
      }),
    ).toBe("Long Hall (small)");
  });
});

describe("hostMaps (#1453)", () => {
  const maps = [
    {
      id: "arena-crossroads",
      size: "small",
      mode: "annihilation",
      teamSizes: [4],
    },
    {
      id: "guild-hall-isle",
      size: "large",
      mode: "guild-battle",
      teamSizes: [4],
    },
    {
      id: "broken-tower",
      size: "large",
      mode: "relic-run",
      teamSizes: [4],
    },
    { id: "ember-pits", size: "small", mode: "kill-count", teamSizes: [4] },
  ] as const;

  it("offers every map without a filter", () => {
    expect(hostMaps(maps, undefined)).toEqual(maps);
  });

  it("offers only the maps playing one of the filter's modes, in their order", () => {
    expect(hostMaps(maps, ["kill-count", "annihilation"]).map((map) => map.id)).toEqual([
      "arena-crossroads",
      "ember-pits",
    ]);
    expect(hostMaps(maps, ["guild-battle"]).map((map) => map.id)).toEqual(["guild-hall-isle"]);
  });
});

describe("a Hall of Heroes map in the lobby (#2700)", () => {
  const map = { id: "hall-of-heroes-king", size: "small", teamSizes: [8] } as const;

  it("is told apart in the picker by its mode", () => {
    expect(mapLabel({ ...map, mode: "king-of-the-hill" })).toBe(
      "Hall of Heroes (King of the Hill)",
    );
    expect(mapLabel({ ...map, id: "hall-of-heroes-relic", mode: "relic-run" })).toBe(
      "Hall of Heroes (Relic Run)",
    );
    expect(mapLabel({ ...map, id: "hall-of-heroes-capture", mode: "capture-points" })).toBe(
      "Hall of Heroes (Capture Points)",
    );
  });
});

describe("waitingFor (#580)", () => {
  const player = (name: string, team: 0 | 1 | null, ready: boolean) => ({
    sessionId: name,
    name,
    guildTag: null,
    heroRank: 0,
    team,
    ready,
    isHost: false,
    bot: false,
    away: false,
    playerPubkey: "ab".repeat(32),
    cosmetics: null,
  });

  it("names everyone on a team who is not ready, in lobby order", () => {
    expect(
      waitingFor({
        ...snapshot("waiting"),
        players: [
          player("Host", 0, true),
          player("Mhenlo", 0, false),
          player("Watcher", null, false),
          player("Cynn", 1, false),
        ],
      }),
    ).toMatchObject([{ name: "Mhenlo" }, { name: "Cynn" }]);
  });

  it("asks for someone on a team when nobody is on one", () => {
    expect(waitingFor({ ...snapshot("waiting"), players: [player("Host", null, false)] })).toEqual(
      [],
    );
  });

  it("waits for nobody once everyone on a team is ready, or a match is on", () => {
    expect(waitingFor(snapshot("waiting"))).toBeUndefined();
    expect(
      waitingFor({ ...snapshot("in-match"), players: [player("Mhenlo", 0, false)] }),
    ).toBeUndefined();
  });

  it("agrees with Start: it names someone exactly when Start is disabled while waiting", () => {
    for (const players of [
      [player("A", 0, true)],
      [player("A", 0, false)],
      [player("A", null, false)],
      [player("A", 0, true), player("B", 1, false)],
    ]) {
      const lobby = { ...snapshot("waiting"), players };
      expect(waitingFor(lobby) !== undefined).toBe(lobbyControls(lobby).startDisabled);
    }
  });
});

/** Just enough DOM for a team column; the unit tests run in Node. */
class FakeElement {
  tagName = "";
  className = "";
  textContent = "";
  value = "";
  disabled = false;
  hidden = false;
  title = "";
  type = "";
  src = "";
  alt = "";
  width = 0;
  height = 0;
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  readonly listeners = new Map<string, () => void>();

  readonly setAttribute = (name: string, value: string): void => {
    this.attributes.set(name, value);
  };

  readonly addEventListener = (type: string, listener: () => void): void => {
    this.listeners.set(type, listener);
  };

  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    // A select's value is its first option's until one is chosen.
    if (this.value === "" && child.value !== "") {
      this.value = child.value;
    }
    return child;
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

  prepend(child: FakeElement): void {
    this.children.unshift(child);
  }

  /** Its words and its children's, as they read. */
  text(): string {
    return this.textContent + this.children.map((child) => child.text()).join("");
  }

  /** Every element under this one with class `name`, in document order. */
  all(name: string): FakeElement[] {
    return this.children.flatMap((child) => [
      ...(child.className.split(" ").includes(name) ? [child] : []),
      ...child.all(name),
    ]);
  }

  click(): void {
    this.listeners.get("click")?.();
  }
}

describe("teamColumn: names only (#2029)", () => {
  const callbacks = {
    onSelectMap: () => undefined,
    onChooseTeam: () => undefined,
    onToggleReady: () => undefined,
    onStart: () => undefined,
    onWatch: () => undefined,
    onLeave: () => undefined,
  };
  /** A bot playing a slot nobody claimed, under its character's name. */
  const bot: LobbyPlayerSnapshot = {
    sessionId: "bot-1",
    name: "Mhenlo",
    guildTag: null,
    heroRank: 0,
    team: 1,
    ready: true,
    isHost: false,
    bot: true,
    away: false,
    playerPubkey: null,
    cosmetics: null,
  };
  const lobby: LobbySnapshot = {
    ...snapshot("waiting"),
    players: [...snapshot("waiting").players, bot],
  };
  const column = (team: 0 | 1): FakeElement =>
    teamColumn(team, lobby, lobbyControls(lobby), callbacks) as unknown as FakeElement;

  beforeEach(() => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists each player by name and ready pill, with no character and no bot count", () => {
    const team = column(1);
    expect(team.all("player-label-name").map((name) => name.textContent)).toEqual([
      "Guest",
      "Mhenlo",
    ]);
    expect(team.all("lobby-character")).toEqual([]);
    expect(team.all("character-dot")).toEqual([]);
    expect(team.all("lobby-bots")).toEqual([]);
  });

  it("draws a signet before each human's name, and no slot for a bot (#2805)", () => {
    const [guest, mhenlo] = column(1).all("lobby-player");
    expect(guest?.children[0]?.className).toBe("signet");
    expect(guest?.children[0]?.src).toMatch(/^data:image\/svg\+xml,/);
    expect(mhenlo?.all("signet")).toEqual([]);
  });

  it("writes the waiting line with each name an element, signed, commas kept (#2820)", () => {
    const line = waitingLine([
      { ...bot, name: "Mhenlo", playerPubkey: "ab".repeat(32) },
      { ...bot, name: "Cynn" },
    ]) as unknown as FakeElement;
    const [first, comma, second, after] = line.children;
    expect(line.textContent).toBe("Waiting for ");
    expect(first?.all("player-label-name")[0]?.textContent).toBe("Mhenlo");
    expect(first?.children[0]?.className).toBe("signet");
    expect(comma?.textContent).toBe(", ");
    expect(second?.all("player-label-name")[0]?.textContent).toBe("Cynn");
    expect(second?.all("signet")).toEqual([]);
    expect(after?.textContent).toBe(" to ready up");
  });

  it("writes nobody-on-a-team as plain words", () => {
    const line = waitingLine([]) as unknown as FakeElement;
    expect(line.textContent).toBe("Waiting for someone to join a team");
    expect(line.children).toEqual([]);
  });

  it("marks no bot: it shows as its slot's character, ready", () => {
    const team = column(1);
    expect(team.all("bot-tag")).toEqual([]);
    expect(team.all("lobby-ready").map((pill) => pill.textContent)).toEqual(["Ready", "Ready"]);
  });

  it("offers Leave on one's own team and Join on the other (#2199)", () => {
    const chosen: (0 | 1 | null)[] = [];
    const choosing = { ...callbacks, onChooseTeam: (team: 0 | 1 | null) => chosen.push(team) };
    const [own] = (
      teamColumn(0, lobby, lobbyControls(lobby), choosing) as unknown as FakeElement
    ).all("lobby-join");
    const [other] = (
      teamColumn(1, lobby, lobbyControls(lobby), choosing) as unknown as FakeElement
    ).all("lobby-join");
    expect([own?.textContent, own?.attributes.get("aria-label"), own?.disabled]).toEqual([
      "Leave",
      "Leave team 1",
      false,
    ]);
    expect([other?.textContent, other?.attributes.get("aria-label")]).toEqual([
      "Join",
      "Join team 2",
    ]);
    own?.click();
    other?.click();
    expect(chosen).toEqual([null, 1]);
  });

  it("disables Leave as it disables Join, outside the waiting phase (#2199)", () => {
    const starting = { ...lobby, phase: "starting" as const };
    const buttons = ([0, 1] as const).flatMap((team) =>
      (
        teamColumn(team, starting, lobbyControls(starting), callbacks) as unknown as FakeElement
      ).all("lobby-join"),
    );
    expect(buttons.map((shown) => [shown.textContent, shown.disabled])).toEqual([
      ["Leave", true],
      ["Join", true],
    ]);
  });
});

describe("matchmakingButtons (#1766)", () => {
  const pressed: string[] = [];
  const matchmaking = (queuedMs: number | null) => ({
    queuedMs,
    onFindMatch: () => pressed.push("find"),
  });
  const buttons = (queuedMs: number | null, phase: LobbySnapshot["phase"] = "waiting") => {
    const shown = matchmakingButtons(matchmaking(queuedMs), lobbyControls(snapshot(phase)));
    return { queueAction: shown.queueAction as unknown as FakeElement | undefined };
  };

  beforeEach(() => {
    pressed.length = 0;
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("offers Find a match as the queue action until queued, and only while the lobby waits (#2980)", () => {
    const waiting = buttons(null);
    expect(waiting.queueAction?.textContent).toBe("Find a match");
    expect(waiting.queueAction?.disabled).toBe(false);
    expect(buttons(null, "team-lobby").queueAction?.disabled).toBe(true);
    waiting.queueAction?.click();
    expect(pressed).toEqual(["find"]);
  });

  it("offers nothing once queued: the queue's flyout holds Leave and Play against bots (#2980, #3547)", () => {
    for (const queuedMs of [0, 10_000, 3_600_000]) {
      expect(buttons(queuedMs)).toEqual({ queueAction: undefined });
    }
  });
});

describe("lobbyPanel: the map (#1994)", () => {
  const callbacks = {
    onSelectMap: () => undefined,
    onChooseTeam: () => undefined,
    onToggleReady: () => undefined,
    onStart: () => undefined,
    onWatch: () => undefined,
    onSetBots: () => undefined,
  };
  const maps = [
    {
      id: "arena-crossroads",
      size: "small",
      mode: "annihilation",
      teamSizes: [2, 4],
    },
    { id: "ember-pits", size: "small", mode: "kill-count", teamSizes: [4] },
  ] as const;
  /** The map row of the lobby `shown`, if it has one: atop the panel (#3926). */
  const mapOf = (shown: LobbySnapshot): FakeElement | undefined =>
    (lobbyPanel(shown, callbacks, undefined, maps).body as unknown as FakeElement).children.find(
      (child) => child.className === "lobby-map",
    );
  /** The host's map row in `mode`, on Crossroads. */
  const mapPart = (mode: LobbySnapshot["mode"]): FakeElement => {
    const part = mapOf({ ...snapshot("waiting"), mode, mapId: "arena-crossroads" });
    if (part === undefined) {
      throw new Error(`no map row in ${mode}`);
    }
    return part;
  };
  const selects = (part: FakeElement | undefined): FakeElement[] =>
    part?.children.filter((child) => child.tagName === "select") ?? [];

  beforeEach(() => {
    vi.stubGlobal("document", {
      createElement: (tagName: string) => Object.assign(new FakeElement(), { tagName }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lets only a Hosted Game's host pick it", () => {
    expect(selects(mapPart("hosted-game"))).toHaveLength(1);
  });

  it("puts the map first in the panel, above the teams, not in the bar (#3926)", () => {
    const shown = {
      ...snapshot("waiting"),
      mode: "hosted-game",
      mapId: "arena-crossroads",
    } as const;
    const panel = lobbyPanel(shown, callbacks, undefined, maps, undefined);
    const body = panel.body as unknown as FakeElement;
    expect(body.children[0]?.className).toBe("lobby-map");
    expect(body.children.findIndex((child) => child.className === "lobby-teams")).toBeGreaterThan(
      0,
    );
    expect(panel).not.toHaveProperty("status");
  });

  it("labels the host's picker Map:, as a guest's map reads (#3626)", () => {
    const [label] = mapPart("hosted-game").children;
    expect(label?.textContent).toBe(t("lobby.map"));
    expect(t("lobby.map")).toBe("Map:");
  });

  it("gives the host Ready, then Start match (#3626)", () => {
    const { actions } = lobbyPanel(snapshot("waiting"), callbacks, undefined, maps);
    expect(actions.map((action) => action.className)).toEqual([
      expect.stringContaining("screen-ready"),
      "primary",
    ]);
    expect(actions[1]?.textContent).toBe(t("lobby.startMatch"));
  });

  it("lists only the maps made for a Hosted Game's team size (#2104)", () => {
    const [select] = selects(mapPart("hosted-game"));
    expect(select?.children.map((option) => option.value)).toEqual([
      "arena-crossroads",
      "ember-pits",
    ]);
    const twos = { ...snapshot("waiting"), mapId: "arena-crossroads", teamSize: 2 };
    const part = mapOf(twos);
    // Crossroads alone: nothing to pick, but the map is still named.
    expect(part?.textContent).toBe("Map: Crossroads (small)");
    expect(selects(part)).toEqual([]);
  });

  it("shows no map outside a Hosted Game: the match says it (#3925)", () => {
    for (const mode of ["random-arena", "team-arena", "heroes-ascent", "gvg"] as const) {
      const shown = { ...snapshot("waiting"), mode, mapId: "arena-crossroads", ascentRound: null };
      expect(mapOf(shown)).toBeUndefined();
    }
  });

  it("names a Hosted Game's map to a guest, with no picker", () => {
    const shown = {
      ...snapshot("waiting"),
      mode: "hosted-game",
      mapId: "arena-crossroads",
      isHost: false,
    } as const;
    const part = mapOf(shown);
    expect(selects(part)).toEqual([]);
    expect(part?.textContent).toBe("Map: Crossroads (small)");
  });

  it("says on a disabled Ready why, and nothing on an enabled one (#2124)", () => {
    const readyOf = (shown: LobbySnapshot): FakeElement => {
      const [ready] = lobbyPanel(shown, callbacks, undefined, maps).actions;
      return ready as unknown as FakeElement;
    };
    const started = readyOf(snapshot("starting"));
    expect(started.disabled).toBe(true);
    expect(started.title).toBe(t("lobby.readyMatchStarted"));
    const open = readyOf(snapshot("waiting"));
    expect(open.disabled).toBe(false);
    expect(open.title).toBe("");
  });

  it("names no mode under the bar, a map set or not (#3186)", () => {
    for (const mode of ["hosted-game", "team-arena"] as const) {
      const shown = { ...snapshot("waiting"), mode, mapId: "arena-crossroads" };
      const { body } = lobbyPanel(shown, callbacks, undefined, maps);
      expect((body as unknown as FakeElement).all("lobby-mode")).toEqual([]);
    }
  });
});

describe("lobbyPanel: relay status lives in Options (#2981)", () => {
  const callbacks = {
    onSelectMap: () => undefined,
    onChooseTeam: () => undefined,
    onToggleReady: () => undefined,
    onStart: () => undefined,
    onWatch: () => undefined,
  };
  const stored = new Map<string, string>();

  beforeEach(() => {
    stored.clear();
    vi.stubGlobal("document", {
      createElement: (tagName: string) => Object.assign(new FakeElement(), { tagName }),
    });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("never shows a relay line, with a relay saved", () => {
    saveRelay({ kind: "static", urls: ["turn:turn.example:3478"], username: "u", credential: "c" });
    const { body } = lobbyPanel(snapshot("waiting"), callbacks, undefined);
    const shown = body as unknown as FakeElement;
    for (const name of ["relay-line", "relay-shared-by", "relay-sharing"]) {
      expect(shown.all(name)).toEqual([]);
    }
  });
});

describe("Options: what sharing a relay means (#2531)", () => {
  it("says any lobby you are in, a 1 hour login each, the per-lobby cap and the hardening", () => {
    expect(sharedRelayExplanation()).toContain("any lobby you are in, not only ones you host");
    expect(sharedRelayExplanation()).toContain("their own login, good for 1 hour");
    expect(sharedRelayExplanation()).toContain("at most 8 players a lobby");
    expect(sharedRelayExplanation()).toContain("denied-peer-ip");
  });
});

describe("lobbyPanel: the warmup countdown (#4292)", () => {
  const callbacks = {
    onSelectMap: () => undefined,
    onChooseTeam: () => undefined,
    onToggleReady: () => undefined,
    onStart: () => undefined,
    onWatch: () => undefined,
  };
  /** The countdowns on the lobby of `mode` queued `queuedMs`, as a guest's. */
  const counts = (mode: LobbySnapshot["mode"], queuedMs: number | null): string[] => {
    const shown = { ...snapshot("waiting"), mode, selfSessionId: "guest" };
    const { body } = lobbyPanel(shown, callbacks, undefined, [], {
      queuedMs,
      onFindMatch: () => undefined,
    });
    return (body as unknown as FakeElement).all("lobby-warmup-count").map((count) => count.text());
  };

  beforeEach(() => {
    vi.stubGlobal("document", {
      createElement: (tagName: string) => Object.assign(new FakeElement(), { tagName }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows every member the seconds until the warmup, digits only", () => {
    expect(counts("team-arena", 9_000)).toEqual(["21"]);
    expect(counts("gvg", WARMUP_AFTER_MS - 800)).toEqual(["1"]);
  });

  it("shows none once it is due, in Heroes' Ascent, or out of the queue", () => {
    expect(counts("team-arena", WARMUP_AFTER_MS)).toEqual([]);
    expect(counts("heroes-ascent", 9_000)).toEqual([]);
    expect(counts("team-arena", null)).toEqual([]);
  });
});
