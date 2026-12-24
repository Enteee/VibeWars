import {
  NO_GUILD,
  RECONNECT_WINDOW_SECONDS,
  generateLobbyCode,
  type LobbyConnection,
  type MatchStarting,
  type PlayerKey,
} from "@vibewars/game-session";
import type * as GameSession from "@vibewars/game-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  guardRejoinRecord,
  releaseRejoinRecord,
  takeRejoinRecord,
  type RejoinRecord,
} from "./rejoin-record.js";
import { connectMatchFor, forgetRejoin, joinLobbyByCode } from "./session.js";
import type * as Transport from "./transport/index.js";

const net = vi.hoisted(() => ({ joinLobby: vi.fn<() => Promise<unknown>>() }));

vi.mock("@vibewars/game-session", async (original) => ({
  ...(await original<typeof GameSession>()),
  deriveLobbyRoom: () =>
    Promise.resolve({ roomId: "room", proofKey: new Uint8Array(), relay: null }),
  joinLobby: net.joinLobby,
  connectMatch: () => Promise.resolve({ selfSessionId: "player-1", rejoinToken: "match-secret" }),
}));
vi.mock("./transport/index.js", async (original) => ({
  ...(await original<typeof Transport>()),
  joinGuestRoom: () => ({
    transport: { leave: () => Promise.resolve() },
    relayPub: () => Promise.resolve(null),
    reached: () => undefined,
  }),
  holdLobbyRelay: () => undefined,
}));

const NOW = 1_000_000;
const CODE = generateLobbyCode((size) => new Uint8Array(size));

/** Taken by a page back 10 s into the hold. */
const RECORD: RejoinRecord = {
  code: CODE,
  hostId: "host-peer",
  matchId: "match-1",
  playerId: "player-1",
  lobbyToken: "lobby-secret",
  matchToken: "match-secret",
  expiresAt: NOW + 20_000,
};

const PLAYER_KEY = {
  pubkey: "ab".repeat(32),
  signCosmetics: () => "cd".repeat(64),
} as unknown as PlayerKey;

/** A seated guest's lobby, saying how it was left; `playing` is the match it says is on. */
function seated(): { lobby: LobbyConnection; left: string[]; playing: { matchId: string | null } } {
  const left: string[] = [];
  const playing: { matchId: string | null } = { matchId: "match-1" };
  const lobby = {
    getSnapshot: () => ({ hostId: "host-peer", mapId: "ember-pits", mode: "hosted-game" }),
    returnTicket: () => ({ hostId: "host-peer", token: "new-lobby-secret" }),
    watchMatch: () => (playing.matchId === null ? undefined : { matchId: playing.matchId }),
    disconnect: () => {
      left.push("leave");
      return Promise.resolve();
    },
    leaveAsDrop: () => {
      left.push("drop");
      return Promise.resolve();
    },
    onChange: () => undefined,
    onClosed: () => undefined,
    onRelayOffers: () => undefined,
    onRelayCred: () => undefined,
  } as unknown as LobbyConnection;
  return { lobby, left, playing };
}

const join = (rejoin?: RejoinRecord): Promise<LobbyConnection> =>
  joinLobbyByCode(CODE, "Pyro", NO_GUILD, PLAYER_KEY, undefined, undefined, rejoin);

const enter = (lobby: LobbyConnection, rejoin?: RejoinRecord): Promise<unknown> =>
  connectMatchFor(
    lobby,
    { matchId: "match-1" } as MatchStarting,
    "Pyro",
    NO_GUILD,
    undefined,
    () => undefined,
    rejoin,
  );

describe("a page going away while it takes its seat back (#5874)", () => {
  const hide = (): void => {
    window.dispatchEvent(new Event("pagehide"));
  };

  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    });
    vi.stubGlobal("window", new EventTarget());
    vi.spyOn(Date, "now").mockReturnValue(NOW);
  });

  afterEach(() => {
    releaseRejoinRecord();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("leaves its record as it was while it loads, before it joins its lobby", () => {
    guardRejoinRecord(RECORD);
    hide();
    expect(takeRejoinRecord(NOW)).toEqual(RECORD);
  });

  it("leaves nothing once the rejoin was given up before it joined its lobby", () => {
    guardRejoinRecord(RECORD);
    releaseRejoinRecord();
    hide();
    expect(takeRejoinRecord(NOW)).toBeUndefined();
  });

  it("hands its record to the lobby join, which alone writes it from then on", async () => {
    const { lobby } = seated();
    net.joinLobby.mockResolvedValue(lobby);
    guardRejoinRecord(RECORD);
    const joining = join(RECORD);
    // Its room is still being derived: the guard has the record.
    hide();
    expect(takeRejoinRecord(NOW)).toEqual(RECORD);

    await joining;
    const written = vi.spyOn(localStorage, "setItem");
    hide();
    expect(written).toHaveBeenCalledOnce();
    expect(takeRejoinRecord(NOW)).toEqual({ ...RECORD, lobbyToken: "new-lobby-secret" });
  });

  it("leaves its record as it was before its lobby answers", async () => {
    net.joinLobby.mockReturnValue(new Promise(() => undefined));
    void join(RECORD);
    await vi.waitFor(() => {
      expect(net.joinLobby).toHaveBeenCalled();
    });
    hide();
    expect(takeRejoinRecord(NOW)).toEqual(RECORD);
  });

  it("drops out before its match starts, the hold no longer and the lobby's token its newest", async () => {
    const { lobby, left } = seated();
    net.joinLobby.mockResolvedValue(lobby);
    await join(RECORD);
    hide();
    expect(left).toEqual(["drop"]);
    expect(takeRejoinRecord(NOW)).toEqual({ ...RECORD, lobbyToken: "new-lobby-secret" });
  });

  it("leaves a fresh hold once it is back in its match, and none once that match is over", async () => {
    const { lobby, left, playing } = seated();
    net.joinLobby.mockResolvedValue(lobby);
    await enter(await join(RECORD), RECORD);
    hide();
    expect(left).toEqual(["drop"]);
    expect(takeRejoinRecord(NOW)).toEqual({
      ...RECORD,
      lobbyToken: "new-lobby-secret",
      expiresAt: NOW + RECONNECT_WINDOW_SECONDS * 1000,
    });

    playing.matchId = null;
    hide();
    expect(left).toEqual(["drop", "leave"]);
    expect(takeRejoinRecord(NOW)).toBeUndefined();
  });

  it("leaves nothing once the rejoin was given up", async () => {
    const { lobby, left } = seated();
    net.joinLobby.mockResolvedValue(lobby);
    forgetRejoin(await join(RECORD));
    hide();
    expect(left).toEqual(["leave"]);
    expect(takeRejoinRecord(NOW)).toBeUndefined();
  });

  it("frees its seat and leaves nothing from a lobby it joined afresh", async () => {
    const { lobby, left } = seated();
    net.joinLobby.mockResolvedValue(lobby);
    await join();
    hide();
    expect(left).toEqual(["leave"]);
    expect(takeRejoinRecord(NOW)).toBeUndefined();
  });
});
