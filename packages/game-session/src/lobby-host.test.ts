import {
  ANNIHILATION_MATCH_RULES,
  SOLO_FOE_BUILDS,
  STARTER_BUILDS,
  STARTER_TEAMS,
  type StarterTeam,
} from "@vibewars/game-core";
import {
  CHANNELS,
  type Channel,
  type JsonValue,
  type LobbyMode,
  type LobbyTeamSize,
  LOBBY_TEAM_SIZES,
  PROTOCOL_VERSION,
  parsePeerLobbySeat,
  parseWireLobbyNote,
  parseWireTeamProposalBuilds,
  MAX_LOBBY_PLAYERS,
  parseWireKeyChallenge,
  parseWireKeyProof,
  parseWireKeyProven,
  parseWireLobbyState,
  type WireLobbyNote,
  type WireLobbyCommand,
  type WireLobbyState,
  packEmblem,
} from "@vibewars/game-protocol";
import { describe, expect, it, vi } from "vitest";

import { MESSAGE_BURST, MESSAGES_PER_SECOND } from "./intent-budget.js";
import { KEY_PROOF_TIMEOUT_MS, keyGated } from "./key-gate.js";
import { LobbyNoAnswerError, LobbyRefusedError, joinLobby } from "./lobby-client.js";
import {
  CODE,
  MAP_IDS,
  PROOF_KEY,
  openLobby,
  play,
  playersOf,
  provenPeer,
  WIRE_PLAYER_KEY,
  answerChallenges,
  seat,
  start,
  type Member,
  type TestLobby,
} from "./lobby-harness.test-support.js";
import { canStart, PROFILE_INTERVAL_MS, type MatchPlan } from "./lobby-host.js";
import { cryptoTurns, hello, settle, starterBuild, until } from "./match-harness.test-support.js";
import { connectMatch } from "./match-client.js";
import { RECONNECT_WINDOW_SECONDS, type MatchHost } from "./match-host.js";
import { createMemoryNetwork } from "./memory-transport.js";
import { testCosmetics, testPlayerKey } from "./player-key.test-support.js";
import { sanitizeCharacterName } from "./names.js";
import type { Transport, TransportTrouble } from "./transport.js";

/**
 * The server's lobby-room tests (`apps/server/src/lobby.test.ts`), ported
 * to the P2P lobby host (#379): the same rules, asked of
 * `createLobbyHost` over the memory transport instead of a Colyseus room.
 * Where P2P means to differ, such as the lobby ending with its host, the
 * test says so.
 */

/** Every message `transport` is sent on one channel, through `parse`. */
function collect<T>(
  transport: Transport,
  channel: "lobby-state" | "lobby-note",
  parse: (value: unknown) => T | undefined,
): T[] {
  const got: T[] = [];
  transport.on(channel, (data) => {
    const message = parse(data);
    if (message !== undefined) {
      got.push(message);
    }
  });
  return got;
}

/** A peer in the room that speaks the wire by hand. */
async function rawPeer(lobby: TestLobby): Promise<{
  transport: Transport;
  states: WireLobbyState[];
  notes: WireLobbyNote[];
}> {
  const transport = await provenPeer(lobby);
  const states = collect(transport, "lobby-state", parseWireLobbyState);
  const notes = collect(transport, "lobby-note", parseWireLobbyNote);
  await settle();
  return { transport, states, notes };
}

/** A host and one guest, the guest's peer id, and the lobby. */
async function hostAndGuest(): Promise<{ lobby: TestLobby; guest: Member }> {
  const lobby = await openLobby();
  return { lobby, guest: await lobby.join() };
}

describe("lobby host", () => {
  it("lists the code it was given, in the phase a fresh lobby starts in", async () => {
    const lobby = await openLobby();
    const snapshot = lobby.host.connection.getSnapshot();
    expect(snapshot.code).toBe(CODE);
    expect(snapshot.phase).toBe("waiting");
    expect(snapshot.mapId).toBe(MAP_IDS[0]);
  });

  it("refuses a guest with a wrong or missing protocol version, and keeps no trace", async () => {
    const lobby = await openLobby();
    const peer = await rawPeer(lobby);
    peer.transport.send("lobby-join", { protocolVersion: "stale", name: "Old" });
    peer.transport.send("lobby-join", { name: "None" });
    await settle();
    expect(peer.notes).toEqual([
      { kind: "refused", reason: "protocol-mismatch" },
      { kind: "refused", reason: "protocol-mismatch" },
    ]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });

  it("makes the host's own player the host", async () => {
    const { lobby, guest } = await hostAndGuest();
    expect(lobby.host.connection.getSnapshot().isHost).toBe(true);
    expect(guest.connection.getSnapshot().isHost).toBe(false);
    expect(lobby.host.connection.getSnapshot().players.map(({ isHost }) => isHost)).toEqual([
      true,
      false,
    ]);
  });

  it("sanitises the display name a client asks for", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("  ‮evil\u0000name that goes on and on  ");
    expect(playersOf(guest)[1]?.name).toBe("evilname that go");
  });

  it("lists a joiner's guild tag to everyone, a bad one as none (#1406)", async () => {
    const lobby = await openLobby();
    const tagged = await lobby.join("Ann", " VIBE ");
    const bad = await lobby.join("Bob", "[VB]");
    for (const member of [lobby.host, tagged, bad]) {
      expect(member.connection.getSnapshot().players.map(({ guildTag }) => guildTag)).toEqual([
        null,
        "VIBE",
        null,
      ]);
    }
  });

  it("plays a member's guild tag in the lobby's match (#1406)", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("Ann", "Vb");
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    const seats = lobby.matches[0]?.plan.seats;
    expect(seats?.get(guest.transport.selfId)?.guildTag).toBe("Vb");
    expect(seats?.get(lobby.host.transport.selfId)?.guildTag).toBeNull();
  });

  it("plans a hosted match as no warmup, so it publishes its record (#4418)", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("Ann");
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    expect(lobby.matches[0]?.plan.warmup).toBe(false);
  });

  it("plays a member's cape in the lobby's match, and none without a valid tag (#1422)", async () => {
    const lobby = await openLobby();
    const cape = {
      main: "e6c04a",
      trim: "23272e",
      emblemColours: ["9bd445"],
      emblem: packEmblem([1, 1, 1]),
    } as const;
    const ann = await lobby.join("Ann", "Vb", cape);
    const bob = await lobby.join("Bob", null, cape);
    const cy = await lobby.join("Cy", "[x]", cape);
    await seat([lobby.host, ann, bob, cy], [0, 1, 0, 1]);
    await start(lobby);
    const seats = lobby.matches[0]?.plan.seats;
    expect(seats?.get(ann.transport.selfId)?.guildCape).toEqual(cape);
    expect(seats?.get(bob.transport.selfId)?.guildCape).toBeNull();
    expect(seats?.get(cy.transport.selfId)?.guildCape).toBeNull();
    expect(seats?.get(lobby.host.transport.selfId)?.guildCape).toBeNull();
  });

  it("lets a second player join with the code and does not make them host", async () => {
    const { lobby, guest } = await hostAndGuest();
    await settle();
    for (const who of [lobby.host, guest]) {
      expect(playersOf(who)).toEqual([
        { name: "Host", team: null, ready: false },
        { name: "Guest", team: null, ready: false },
      ]);
    }
  });

  it("assigns a team when a player chooses one", async () => {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.chooseTeam(1);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBe(1);
  });

  it("rejects a nonsense team value rather than accepting it", async () => {
    const { lobby, guest } = await hostAndGuest();
    const nonsense = (team: number | string) => {
      guest.transport.send("lobby-cmd", { kind: "choose-team", team }, "host");
    };
    for (const team of [2, -1, 0.5, "0"]) {
      nonsense(team);
    }
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBeNull();
    guest.connection.chooseTeam(0);
    nonsense(7);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBe(0);
  });

  it("clears readiness when a player switches teams", async () => {
    const { lobby, guest } = await hostAndGuest();
    await seat([guest], [0]);
    expect(playersOf(lobby.host)[1]?.ready).toBe(true);
    guest.connection.chooseTeam(1);
    await settle();
    expect(playersOf(lobby.host)[1]).toEqual({ name: "Guest", team: 1, ready: false });
  });

  it("refuses to mark a spectator ready", async () => {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.setReady(true);
    await settle();
    expect(playersOf(lobby.host)[1]?.ready).toBe(false);
  });

  it("rejects starting when nobody is on a team", async () => {
    const lobby = await openLobby();
    const rejected: string[] = [];
    lobby.host.connection.onStartRejected((reason) => rejected.push(reason));
    await start(lobby);
    expect(rejected).toEqual(["no-team"]);
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
  });

  it("rejects starting while someone on a team is not ready, telling the host alone", async () => {
    const { lobby, guest } = await hostAndGuest();
    await seat([lobby.host], [0]);
    guest.connection.chooseTeam(1);
    await settle();
    const told = { host: [] as string[], guest: [] as string[] };
    lobby.host.connection.onStartRejected((reason) => told.host.push(reason));
    guest.connection.onStartRejected((reason) => told.guest.push(reason));
    await start(lobby);
    expect(told).toEqual({ host: ["not-ready"], guest: [] });
    expect(lobby.matches).toHaveLength(0);
  });

  it("ignores a start request from a non-host", async () => {
    const { lobby, guest } = await hostAndGuest();
    await seat([lobby.host, guest], [0, 1]);
    const rejected: string[] = [];
    guest.connection.onStartRejected((reason) => rejected.push(reason));
    guest.connection.startMatch();
    await settle();
    expect(lobby.matches).toHaveLength(0);
    expect(rejected).toEqual([]);
    expect(guest.connection.getSnapshot().phase).toBe("waiting");
  });

  it("starts the match when the host asks and everyone on a team is ready", async () => {
    const { lobby, guest } = await hostAndGuest();
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    expect(lobby.matches).toHaveLength(1);
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().phase).toBe("in-match");
      expect(who.starts.map(({ mapId }) => mapId)).toEqual([MAP_IDS[0]]);
    }
  });

  it("ends the lobby for everyone when the host leaves, rather than handing hosting on", async () => {
    // The server passed hosting on; in P2P the host *is* the server.
    const { lobby, guest } = await hostAndGuest();
    const other = await lobby.join("Other");
    const closed: string[] = [];
    for (const who of [lobby.host, guest, other]) {
      who.connection.onClosed((reason) => closed.push(reason));
    }
    await lobby.lobby.close();
    await settle();
    expect(closed).toEqual(["host-left", "host-left", "host-left"]);
  });

  it("tells each guest, and only them, the lobby its host left for, before it closes (#1553)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const other = await lobby.join("Other");
    await settle();
    const heard: string[] = [];
    for (const who of [lobby.host, guest, other]) {
      const name = who === lobby.host ? "Host" : who === guest ? "Guest" : "Other";
      who.connection.onMove((code) => heard.push(`${name} move ${code}`));
      who.connection.onClosed((reason) => heard.push(`${name} ${reason}`));
    }
    await lobby.lobby.close("mOvEdToHeRe0123456789_-AbCdEfGhIjKlMnOpQrSw"); // pragma: allowlist secret
    await settle();
    expect(heard.filter((line) => line.startsWith("Guest"))).toEqual([
      "Guest move mOvEdToHeRe0123456789_-AbCdEfGhIjKlMnOpQrSw", // pragma: allowlist secret
      "Guest host-left",
    ]);
    expect(heard.filter((line) => line.startsWith("Other"))).toEqual([
      "Other move mOvEdToHeRe0123456789_-AbCdEfGhIjKlMnOpQrSw", // pragma: allowlist secret
      "Other host-left",
    ]);
    expect(heard.filter((line) => line.startsWith("Host"))).toEqual(["Host host-left"]);
  });

  it("follows a move from the host alone (#1553)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const moves: string[] = [];
    guest.connection.onMove((code) => moves.push(code));
    const peer = await rawPeer(lobby);
    peer.transport.send(
      "lobby-move",
      { code: "mOvEdToHeRe0123456789_-AbCdEfGhIjKlMnOpQrSw" }, // pragma: allowlist secret
      guest.transport.selfId,
    );
    await settle();
    expect(moves).toEqual([]);
  });

  it("waits for a host whose peer drops in the lobby, and is in again when it is back (#1764)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const closed: string[] = [];
    guest.connection.onClosed((reason) => closed.push(reason));
    lobby.network.partition("host", guest.transport.selfId);
    await settle();
    expect(closed).toEqual([]);
    lobby.network.heal();
    // Back, it proves the key again (#1681): an HMAC, on the event loop.
    await until(() => lobby.host.connection.getSnapshot().players[1]?.away === false);
    guest.connection.chooseTeam(1);
    await until(() => playersOf(lobby.host)[1]?.team === 1);
    expect(closed).toEqual([]);
  });

  it("ends the lobby once the window runs out for a host whose peer dropped (#1764)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const closed: string[] = [];
    guest.connection.onClosed((reason) => closed.push(reason));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      lobby.network.partition("host", guest.transport.selfId);
      await settle();
      vi.advanceTimersByTime(RECONNECT_WINDOW_SECONDS * 1000 - 1);
      expect(closed).toEqual([]);
      vi.advanceTimersByTime(1);
      expect(closed).toEqual(["connection-lost"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores a map selection from a non-host, and an unknown map from the host", async () => {
    const { lobby, guest } = await hostAndGuest();
    lobby.host.connection.selectMode("hosted-game");
    guest.connection.selectMap(MAP_IDS[1]);
    lobby.host.connection.selectMap("no-such-map");
    await settle();
    expect(guest.connection.getSnapshot().mapId).toBe(MAP_IDS[0]);
    lobby.host.connection.selectMap(MAP_IDS[1]);
    await settle();
    expect(guest.connection.getSnapshot().mapId).toBe(MAP_IDS[1]);
  });

  it("seats no join that arrives while it closes (#1526)", async () => {
    const lobby = await openLobby();
    const joining = lobby.join();
    const closing = lobby.lobby.close();
    // Not yet key-proven, it hears nothing from the host (#1681), not even
    // that it left: its join runs out unanswered.
    await expect(joining).rejects.toBeInstanceOf(LobbyNoAnswerError);
    await closing;
    expect(lobby.host.connection.getSnapshot().players).toHaveLength(1);
  });

  it("starts on Random Arena, and lets only the host pick the mode (#1526)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const notes: string[] = [];
    guest.transport.on("lobby-note", (data) => {
      notes.push(parseWireLobbyNote(data)?.reason ?? "");
    });
    expect(guest.connection.getSnapshot().mode).toBe("random-arena");
    guest.connection.selectMode("hosted-game");
    await settle();
    expect(notes).toEqual(["not-host"]);
    expect(guest.connection.getSnapshot().mode).toBe("random-arena");
    lobby.host.connection.selectMode("team-arena");
    await settle();
    expect(guest.connection.getSnapshot().mode).toBe("team-arena");
    expect(lobby.host.connection.getSnapshot().mode).toBe("team-arena");
  });

  it("moves the map into the mode in the mode's own broadcast (#1526)", async () => {
    const { lobby, guest } = await hostAndGuest();
    await seat([lobby.host, guest], [0, 1]);
    const seen: [string, string][] = [];
    guest.connection.onChange(() => {
      const { mode, mapId } = guest.connection.getSnapshot();
      seen.push([mode, mapId]);
    });
    lobby.host.connection.selectMode("gvg");
    await settle();
    expect(seen).toEqual([["gvg", MAP_IDS[1]]]);
    expect(playersOf(guest).map(({ ready }) => ready)).toEqual([false, false]);
    // A map the next mode plays stays.
    lobby.host.connection.selectMode("hosted-game");
    await settle();
    expect(seen.at(-1)).toEqual(["hosted-game", MAP_IDS[1]]);
  });

  it("clears everyone's readiness when the host picks another map", async () => {
    const { lobby, guest } = await hostAndGuest();
    lobby.host.connection.selectMode("hosted-game");
    await seat([lobby.host, guest], [0, 1]);
    lobby.host.connection.selectMap(MAP_IDS[1]);
    await settle();
    expect(playersOf(guest).map(({ ready }) => ready)).toEqual([false, false]);
  });

  it("refuses a map pick outside a Hosted Game, and changes nothing (#1994)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const notes: string[] = [];
    guest.transport.on("lobby-note", (data) => {
      notes.push(parseWireLobbyNote(data)?.reason ?? "");
    });
    await seat([lobby.host, guest], [0, 1]);
    for (const mode of ["team-arena", "heroes-ascent"] as const) {
      lobby.host.connection.selectMode(mode);
      await settle();
      await seat([lobby.host, guest], [0, 1]);
      lobby.host.connection.selectMap(MAP_IDS[1]);
      guest.connection.selectMap(MAP_IDS[1]);
      await settle();
      expect(guest.connection.getSnapshot().mapId).toBe(MAP_IDS[0]);
      expect(playersOf(guest).map(({ ready }) => ready)).toEqual([true, true]);
    }
    expect(notes).toEqual(["not-pickable", "not-pickable"]);
  });

  it("draws Team Arena's map at each start from the lobby's RNG (#1994)", async () => {
    for (const [draw, mapId] of [
      [0, MAP_IDS[0]],
      [0.9, MAP_IDS[1]],
    ] as const) {
      const lobby = await openLobby({ random: () => draw });
      const guest = await lobby.join();
      lobby.host.connection.selectMode("team-arena");
      await seat([lobby.host, guest], [0, 1]);
      await start(lobby);
      expect(lobby.matches[0]?.plan.mapId).toBe(mapId);
      expect(guest.starts[0]?.mapId).toBe(mapId);
      expect(guest.connection.getSnapshot().mapId).toBe(mapId);
    }
  });

  it("starts Heroes' Ascent on its first map, whatever the Hosted Game picked (#1994)", async () => {
    const { lobby, guest } = await hostAndGuest();
    lobby.host.connection.selectMode("hosted-game");
    lobby.host.connection.selectMap(MAP_IDS[1]);
    lobby.host.connection.selectMode("heroes-ascent");
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    expect(lobby.matches[0]?.plan.mapId).toBe(MAP_IDS[0]);
    expect(guest.starts[0]?.mapId).toBe(MAP_IDS[0]);
  });

  it("turns a member away once it holds MAX_LOBBY_PLAYERS, and says so", async () => {
    const lobby = await openLobby();
    for (let i = 1; i < MAX_LOBBY_PLAYERS; i += 1) {
      await lobby.join(`Guest ${String(i)}`);
    }
    await expect(
      joinLobby({
        transport: lobby.network.join(),
        code: CODE,
        proofKey: PROOF_KEY,
        name: "Late",
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        timeoutMs: 1000,
        relayPub: null,
        playerKey: testPlayerKey(),
        cosmetics: testCosmetics,
        claim: () => ({ rating: 800, asOf: 0 }),
      }),
    ).rejects.toEqual(new LobbyRefusedError("lobby-full"));
    expect(playersOf(lobby.host)).toHaveLength(MAX_LOBBY_PLAYERS);
  });

  it("drops a member who leaves the room from the lobby", async () => {
    const { lobby, guest } = await hostAndGuest();
    await guest.connection.disconnect();
    await settle();
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });
});

describe("a guest whose peer drops while the lobby waits (#1764)", () => {
  /** A host and a ready guest on team 1, whose peer has just dropped. */
  async function dropped(): Promise<{ lobby: TestLobby; guest: Member }> {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.chooseTeam(1);
    guest.connection.setReady(true);
    await settle();
    lobby.network.partition("host", guest.transport.selfId);
    await settle();
    return { lobby, guest };
  }

  it("is still listed, away and not ready, on its team, and keeps the host in the room", async () => {
    const reaches: number[] = [];
    const { lobby } = await dropped();
    lobby.lobby.onReach((reach) => reaches.push(reach.guests));
    await settle();
    expect(
      lobby.host.connection
        .getSnapshot()
        .players.map(({ name, team, ready, away }) => [name, team, ready, away]),
    ).toEqual([
      ["Host", null, false, false],
      ["Guest", 1, false, true],
    ]);
    // Told once, as it was: the guest still counts.
    expect(reaches).toEqual([1]);
    lobby.host.connection.chooseTeam(0);
    lobby.host.connection.setReady(true);
    lobby.host.connection.startMatch();
    await settle();
    expect(lobby.matches).toHaveLength(0);
  });

  it("is in its seat again when it is back in the window, though the lobby is closed now", async () => {
    const { lobby, guest } = await dropped();
    lobby.lobby.setOpen(false);
    await lobby.step(10);
    lobby.network.heal();
    // Back, it proves the key again (#1681): an HMAC, on the event loop.
    await until(() => lobby.host.connection.getSnapshot().players[1]?.away === false);
    expect(playersOf(lobby.host)).toEqual([
      { name: "Host", team: null, ready: false },
      { name: "Guest", team: 1, ready: false },
    ]);
    expect(guest.connection.getSnapshot().players.map(({ name }) => name)).toEqual([
      "Host",
      "Guest",
    ]);
  });

  it("is gone once the window runs out, and the reach says so", async () => {
    const { lobby } = await dropped();
    const reaches: number[] = [];
    lobby.lobby.onReach((reach) => reaches.push(reach.guests));
    await lobby.step(RECONNECT_WINDOW_SECONDS - 1);
    expect(playersOf(lobby.host)).toHaveLength(2);
    await lobby.step(1);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
    expect(reaches).toEqual([1, 0]);
  });

  it("is gone at once when, back, it says it leaves", async () => {
    const { lobby, guest } = await dropped();
    lobby.network.heal();
    await until(() => lobby.host.connection.getSnapshot().players[1]?.away === false);
    await guest.connection.disconnect();
    await settle();
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });
});

describe("an open or closed lobby (#1682)", () => {
  /** Join `lobby` as `name` with the key, and how it went. */
  const tryJoin = (lobby: TestLobby, name: string): Promise<unknown> =>
    joinLobby({
      transport: lobby.network.join(),
      code: CODE,
      proofKey: PROOF_KEY,
      name,
      guildTag: null,
      heroRank: 0,
      guildCape: null,
      timeoutMs: 1000,
      relayPub: null,
      playerKey: testPlayerKey(),
      cosmetics: testCosmetics,
      claim: () => ({ rating: 800, asOf: 0 }),
    }).catch((error: unknown) => error);

  it("starts closed, and refuses a peer with the key as closed", async () => {
    const lobby = await openLobby({ open: false });
    expect(lobby.host.connection.getSnapshot().open).toBe(false);
    expect(await tryJoin(lobby, "Early")).toEqual(new LobbyRefusedError("closed"));
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });

  it("takes a peer with the key once opened, and says it is open", async () => {
    const lobby = await openLobby({ open: false });
    lobby.lobby.setOpen(true);
    const guest = await lobby.join();
    expect(guest.connection.getSnapshot().open).toBe(true);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Guest"]);
  });

  it("keeps its guests when closed, tells them, and refuses the next", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    lobby.lobby.setOpen(false);
    await settle();
    expect(guest.connection.getSnapshot().open).toBe(false);
    expect(await tryJoin(lobby, "Late")).toEqual(new LobbyRefusedError("closed"));
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Guest"]);
  });

  it("tells its reach on every change: open, and guests other than the host", async () => {
    const lobby = await openLobby({ open: false });
    const reaches: { open: boolean; guests: number }[] = [];
    lobby.lobby.onReach((reach) => reaches.push({ ...reach }));
    lobby.lobby.setOpen(true);
    const guest = await lobby.join();
    await settle();
    lobby.lobby.setOpen(false);
    await guest.connection.disconnect();
    await settle();
    expect(reaches).toEqual([
      { open: false, guests: 0 },
      { open: true, guests: 0 },
      { open: true, guests: 1 },
      { open: false, guests: 1 },
      { open: false, guests: 0 },
    ]);
  });
});

describe("canStart", () => {
  it("wants somebody on a team, and everyone on a team ready; spectators do not count", () => {
    expect(canStart([])).toEqual({ ok: false, reason: "no-team" });
    expect(canStart([{ team: null, ready: false }])).toEqual({
      ok: false,
      reason: "no-team",
    });
    expect(
      canStart([
        { team: 0, ready: true },
        { team: 1, ready: false },
      ]),
    ).toEqual({ ok: false, reason: "not-ready" });
    expect(
      canStart([
        { team: 0, ready: true },
        { team: null, ready: false },
      ]),
    ).toEqual({ ok: true });
  });
});

describe("playing more than one match in a lobby", () => {
  /** A host on team 0 and a guest on team 1, unless `teams` says otherwise, both playing the lobby's first match. */
  async function startAMatch(
    options: { timeLimitSeconds?: number; teams?: readonly [0 | 1, 0 | 1] } = {},
  ) {
    const lobby = await openLobby({
      matchRules: {
        ...ANNIHILATION_MATCH_RULES,
        timeLimitSeconds: options.timeLimitSeconds ?? 600,
      },
    });
    const guest = await lobby.join();
    await seat([lobby.host, guest], options.teams ?? [0, 1]);
    await start(lobby);
    const matches = [await play(lobby.host, "Host"), await play(guest, "Guest")];
    return { lobby, guest, matches };
  }

  /** Everyone leaves the match, which is how one that never finished ends. */
  async function leaveTheMatch(
    lobby: TestLobby,
    matches: readonly { disconnect(): Promise<void> }[],
  ) {
    for (const match of matches) {
      await match.disconnect();
    }
    await lobby.step(0.05);
  }

  it("returns to waiting the moment its match finishes, with readiness cleared and teams kept", async () => {
    const { lobby, guest } = await startAMatch({ timeLimitSeconds: 1 });
    await lobby.step(1);
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().phase).toBe("waiting");
      expect(playersOf(who)).toEqual([
        { name: "Host", team: 0, ready: false },
        { name: "Guest", team: 1, ready: false },
      ]);
    }
  });

  it("returns to waiting once, at the finish, and not again after", async () => {
    const { lobby } = await startAMatch({ timeLimitSeconds: 1 });
    let changes = 0;
    lobby.host.connection.onChange(() => {
      changes += 1;
    });
    await lobby.step(1);
    expect(changes).toBe(1);
    await lobby.step(1);
    expect(changes).toBe(1);
  });

  it("lets its match finish quietly when the lobby itself is already gone", async () => {
    const { lobby, matches } = await startAMatch({ timeLimitSeconds: 1 });
    const lost: string[] = [];
    for (const match of matches) {
      match.onConnectionChange((state) => lost.push(state));
    }
    await lobby.lobby.close();
    await settle();
    // The match ended with its host: nothing more is ticked, nothing throws.
    await lobby.step(2);
    expect(lobby.matches[0]?.host.phase).toBe("finished");
    expect(lost).toEqual(["host-left", "host-left"]);
  });

  it("returns to waiting by itself once everyone has left its match", async () => {
    const { lobby, matches } = await startAMatch();
    await leaveTheMatch(lobby, matches);
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
  });

  it("stays in its match while anyone is still playing it", async () => {
    // Teammates: walking out of a 1v1 wipes your team, which ends it.
    const { lobby, matches } = await startAMatch({ teams: [0, 0] });
    const [hostMatch, guestMatch] = matches;
    // The host walking out early must not end the match for the guest.
    await hostMatch?.disconnect();
    await lobby.step(1);
    expect(lobby.host.connection.getSnapshot().phase).toBe("in-match");
    await guestMatch?.disconnect();
    await lobby.step(0.05);
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
  });

  it("will not let a member reset or change a lobby whose match is still on (#44)", async () => {
    const { lobby, guest } = await startAMatch();
    guest.connection.chooseTeam(null);
    guest.connection.setReady(false);
    lobby.host.connection.selectMap(MAP_IDS[1]);
    lobby.host.connection.startMatch();
    await lobby.step(0.5);
    expect(lobby.host.connection.getSnapshot().phase).toBe("in-match");
    expect(playersOf(lobby.host)).toEqual([
      { name: "Host", team: 0, ready: true },
      { name: "Guest", team: 1, ready: true },
    ]);
    expect(lobby.matches).toHaveLength(1);
  });

  it("clears readiness on return, so nobody is dragged into a match they did not confirm", async () => {
    const { lobby, matches } = await startAMatch();
    await leaveTheMatch(lobby, matches);
    expect(playersOf(lobby.host).map(({ ready }) => ready)).toEqual([false, false]);
  });

  it("keeps team assignments, so sides do not have to be re-picked every round", async () => {
    const { lobby, matches } = await startAMatch();
    await leaveTheMatch(lobby, matches);
    expect(playersOf(lobby.host).map(({ team }) => team)).toEqual([0, 1]);
  });

  it("can actually start a second match after returning", async () => {
    const { lobby, guest, matches } = await startAMatch();
    await leaveTheMatch(lobby, matches);
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    expect(lobby.host.connection.getSnapshot().phase).toBe("in-match");
    expect(lobby.matches.map(({ plan }) => plan.matchId)).toEqual(["match-1", "match-2"]);
    const second = [await play(lobby.host, "Host"), await play(guest, "Guest")];
    expect(second.map((match) => match.selfSessionId)).toHaveLength(2);
  });

  /** The guest's peer drops off the host's room, and the host's off the guest's. */
  async function drop(lobby: TestLobby, guest: Member): Promise<void> {
    lobby.network.partition("host", guest.transport.selfId);
    await settle();
  }

  it("keeps the team of a guest who drops during the match and comes back (#596)", async () => {
    const { lobby, guest, matches } = await startAMatch({ timeLimitSeconds: 15 });
    await drop(lobby, guest);
    const states: string[] = [];
    matches[1]?.onConnectionChange((state) => states.push(state));
    // Still listed while away: the seat is held.
    expect(playersOf(lobby.host)).toEqual([
      { name: "Host", team: 0, ready: true },
      { name: "Guest", team: 1, ready: true },
    ]);
    await lobby.step(10);
    lobby.network.heal();
    // Back, it proves the key again (#1681): an HMAC, on the event loop.
    await until(() => states.includes("online"));
    await settle();
    await lobby.step(6);
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().phase).toBe("waiting");
      expect(playersOf(who)).toEqual([
        { name: "Host", team: 0, ready: false },
        { name: "Guest", team: 1, ready: false },
      ]);
    }
  });

  it("keeps the seat of a guest only the host saw drop: it proves the key again, and the host does (#1681)", async () => {
    const { lobby, guest, matches } = await startAMatch({ timeLimitSeconds: 15 });
    const states: string[] = [];
    matches[1]?.onConnectionChange((state) => states.push(state));
    lobby.network.blip("host", guest.transport.selfId);
    // The host challenges it as a stranger; the guest stops hearing the
    // host until it has proven itself again, and then comes back.
    await until(() => states.length === 2);
    expect(states).toEqual(["reconnecting", "online"]);
    await settle();
    await lobby.step(16);
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().phase).toBe("waiting");
      expect(playersOf(who)).toEqual([
        { name: "Host", team: 0, ready: false },
        { name: "Guest", team: 1, ready: false },
      ]);
    }
  });

  it("keeps the seat of a guest only it saw drop: it asks the host to challenge it again (#1681)", async () => {
    const { lobby, guest, matches } = await startAMatch({ timeLimitSeconds: 15 });
    const states: string[] = [];
    matches[1]?.onConnectionChange((state) => states.push(state));
    // The host never sees it go, and still holds it proven.
    lobby.network.blip(guest.transport.selfId, "host");
    await until(() => states.length === 2);
    expect(states).toEqual(["reconnecting", "online"]);
    await settle();
    await lobby.step(16);
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().phase).toBe("waiting");
      expect(playersOf(who)).toEqual([
        { name: "Host", team: 0, ready: false },
        { name: "Guest", team: 1, ready: false },
      ]);
    }
  });

  it("sends a guest whose link stalled the match that started meanwhile (#5810)", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    await seat([lobby.host, guest], [0, 1]);
    // The guest alone sees the host go: the host never holds it away.
    lobby.network.stall(guest.transport.selfId, "host");
    await settle();
    await start(lobby);
    expect(lobby.host.starts).toHaveLength(1);
    expect(guest.starts).toEqual([]);

    lobby.network.wake(guest.transport.selfId, "host");
    await until(() => guest.starts.length > 0);
    await settle();
    expect(guest.starts.map(({ matchId }) => matchId)).toEqual(["match-1"]);
    expect(guest.connection.getSnapshot().phase).toBe("in-match");
    await play(guest, "Guest");
  });

  it("puts a page back from a reload into its seat, under its new peer id (#4110)", async () => {
    const lobby = await openLobby({
      matchRules: { ...ANNIHILATION_MATCH_RULES, timeLimitSeconds: 600 },
    });
    const key = testPlayerKey();
    const guest = await lobby.join("Guest", null, null, null, key);
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    await play(lobby.host, "Host");
    const before = await play(guest, "Guest");
    const ticket = guest.connection.returnTicket();
    const held = { playerId: before.selfSessionId, token: before.rejoinToken };
    expect(ticket?.hostId).toBe(lobby.host.connection.getSnapshot().hostId);

    // The page goes without a leave: a drop, and the seat is held.
    await guest.connection.leaveAsDrop();
    await settle();
    await lobby.step(2);
    const back = await lobby.join("Guest", null, null, null, key, testCosmetics, ticket);
    await settle();
    expect(back.transport.selfId).not.toBe(guest.transport.selfId);
    expect(back.starts).toHaveLength(1);
    const starting = back.starts[0];
    if (starting === undefined) {
      throw new Error("the page was handed no match");
    }
    const match = await connectMatch({
      transport: starting.transport,
      hostId: back.connection.getSnapshot().hostId,
      hello: hello({ name: "Guest", rejoin: { playerId: held.playerId } }),
      timeoutMs: 1000,
      replays: null,
      rejoin: held,
    });
    expect(match.selfSessionId).toBe(held.playerId);
    expect(
      lobby.host.connection
        .getSnapshot()
        .players.map(({ sessionId, team, away }) => [sessionId, team, away]),
    ).toEqual([
      [lobby.host.transport.selfId, 0, false],
      [back.transport.selfId, 1, false],
    ]);
  });

  it("puts a page reloaded twice back each time, on the token of its last return (#5804)", async () => {
    const lobby = await openLobby();
    const key = testPlayerKey();
    let page = await lobby.join("Guest", null, null, null, key);
    await settle();
    const tokens = new Set<string | undefined>();
    for (let reload = 0; reload < 2; reload += 1) {
      const ticket = page.connection.returnTicket();
      tokens.add(ticket?.token);
      await page.connection.leaveAsDrop();
      await settle();
      page = await lobby.join("Guest", null, null, null, key, testCosmetics, ticket);
      await settle();
      expect(
        lobby.host.connection.getSnapshot().players.map(({ sessionId, away }) => [sessionId, away]),
      ).toEqual([
        [lobby.host.transport.selfId, false],
        [page.transport.selfId, false],
      ]);
    }
    tokens.add(page.connection.returnTicket()?.token);
    expect(tokens.size).toBe(3);
    expect(tokens).not.toContain(undefined);
  });

  it("lets go of a guest who drops and does not come back, when the match ends (#596)", async () => {
    const { lobby, guest } = await startAMatch({ timeLimitSeconds: 5 });
    await drop(lobby, guest);
    // A second past the limit, so the end has landed.
    await lobby.step(6);
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });

  it("lets go of a guest away for the reconnect window, though the match goes on (#596)", async () => {
    const { lobby, guest } = await startAMatch();
    await drop(lobby, guest);
    await lobby.step(RECONNECT_WINDOW_SECONDS - 1);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Guest"]);
    await lobby.step(1);
    expect(lobby.host.connection.getSnapshot().phase).toBe("in-match");
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });
});

describe("joining by code", () => {
  it("is refused by another lobby's host, so it never joins the wrong one", async () => {
    const lobby = await openLobby();
    const transport = lobby.network.join();
    await expect(
      joinLobby({
        transport,
        code: "zYxWvUtSrQpOnMlKjIhGfEdCbA9876543210_-ZyXwA", // pragma: allowlist secret
        proofKey: PROOF_KEY,
        name: "Lost",
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        timeoutMs: 50,
        relayPub: null,
        playerKey: testPlayerKey(),
        cosmetics: testCosmetics,
        claim: () => ({ rating: 800, asOf: 0 }),
      }),
      // Its player-key proof names the code it dialled (#2706).
    ).rejects.toEqual(new LobbyRefusedError("unproven"));
  });

  it("says the last trouble its transport told it before the timeout, none if none (#707)", async () => {
    // A room no host is in.
    const network = createMemoryNetwork();
    const failure = (peerId: string, troubles: readonly TransportTrouble[]): Promise<unknown> => {
      const joining = joinLobby({
        transport: network.join(peerId),
        code: "zYxWvUtSrQpOnMlKjIhGfEdCbA9876543210_-ZyXwA", // pragma: allowlist secret
        proofKey: PROOF_KEY,
        name: peerId,
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        timeoutMs: 50,
        relayPub: null,
        playerKey: testPlayerKey(),
        cosmetics: testCosmetics,
        claim: () => ({ rating: 800, asOf: 0 }),
      });
      for (const trouble of troubles) {
        network.trouble(peerId, trouble);
      }
      return joining.catch((error: unknown) => error);
    };

    const told = await failure("told", ["no-relay", "peer-unreachable"]);
    expect(told).toBeInstanceOf(LobbyNoAnswerError);
    expect(told instanceof LobbyNoAnswerError && told.trouble).toBe("peer-unreachable");
    const untold = await failure("untold", []);
    expect(untold instanceof LobbyNoAnswerError && untold.trouble).toBeNull();
  });

  it("gives up with no-answer when nobody in the room hosts", async () => {
    const lonely = createMemoryNetwork().join();
    await expect(
      joinLobby({
        transport: lonely,
        code: CODE,
        proofKey: PROOF_KEY,
        name: "Alone",
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        timeoutMs: 50,
        relayPub: null,
        playerKey: testPlayerKey(),
        cosmetics: testCosmetics,
        claim: () => ({ rating: 800, asOf: 0 }),
      }),
    ).rejects.toBeInstanceOf(LobbyNoAnswerError);
  });

  it("is told a protocol mismatch as a refusal, not left to time out", async () => {
    const lobby = await openLobby();
    const peer = await rawPeer(lobby);
    peer.transport.send("lobby-join", { protocolVersion: `${PROTOCOL_VERSION}x`, name: "Old" });
    await settle();
    expect(peer.notes).toEqual([{ kind: "refused", reason: "protocol-mismatch" }]);
  });
});

describe("a Team Lobby (#1458)", () => {
  const WARRIOR = starterBuild("Warrior/Monk");
  const RANGER = starterBuild("Ranger/Mesmer");
  const MONK = starterBuild("Monk/Elementalist");
  const NECRO = starterBuild("Necromancer/Elementalist");
  const ELE = starterBuild("Elementalist/Mesmer");

  /** The draws the lobby's RNG makes, in order, then 0 for good. */
  function draws(...values: number[]): () => number {
    return () => values.shift() ?? 0;
  }

  /**
   * A lobby hosted from Team Play: the host and `guests`, seated on
   * `teams`, all ready. A Hosted Game of `size` a side unless `mode` is a
   * team mode (#2029, #2104).
   */
  async function teamLobby(
    names: readonly string[],
    teams: readonly (0 | 1 | null)[],
    random: () => number = draws(),
    mode?: LobbyMode,
    startMatch?: (plan: MatchPlan) => MatchHost | undefined,
    size?: LobbyTeamSize,
  ): Promise<{ lobby: TestLobby; members: Member[] }> {
    const lobby = await openLobby({
      teamLobby: true,
      random,
      ...(startMatch === undefined ? {} : { startMatch }),
    });
    const guests: Member[] = [];
    for (const name of names) {
      guests.push(await lobby.join(name));
    }
    if (mode !== undefined) {
      lobby.host.connection.selectMode(mode);
      await settle();
    }
    if (size !== undefined) {
      lobby.host.connection.selectMode(mode ?? "hosted-game");
      lobby.host.connection.selectTeamSize(size);
      await settle();
    }
    const members = [lobby.host, ...guests];
    await seat(members, teams);
    return { lobby, members };
  }

  /** Have the host start: into the Team Lobby, everyone ready. */
  async function begin(lobby: TestLobby): Promise<void> {
    await start(lobby);
    expect(lobby.host.connection.getSnapshot().phase).toBe("team-lobby");
  }

  async function ask(lobby: TestLobby, who: Member, command: WireLobbyCommand): Promise<void> {
    who.transport.send("lobby-cmd", command, lobby.room.selfId);
    await settle();
  }

  const teamOf = (who: Member) => who.connection.getSnapshot().teamLobby;
  const sideOf = (who: Member) => {
    const team = who.connection
      .getSnapshot()
      .players.find((player) => player.sessionId === who.transport.selfId)?.team;
    return team === undefined || team === null || team === 2
      ? null
      : (teamOf(who)?.sides[team] ?? null);
  };
  const idOf = (who: Member) => who.transport.selfId;

  /** Every refusal `who` is sent from now on. */
  function refusals(who: Member): string[] {
    const got: string[] = [];
    who.connection.onRefused((reason) => got.push(reason));
    return got;
  }

  /** Whether `who` has voted, as its own side shows it (#4447). */
  const hasVoted = (who: Member): boolean => {
    const side = sideOf(who);
    return (
      side !== null &&
      (side.presetVoterIds.includes(idOf(who)) ||
        side.proposals.some(({ voterIds }) => voterIds.includes(idOf(who))))
    );
  };

  /**
   * Each of `members` on a side who has not voted votes for `proposerId`,
   * a random preset team by default: the vote ends only on the last (#4447).
   */
  async function finishVote(
    members: readonly Member[],
    proposerId: string | null = null,
  ): Promise<void> {
    for (const who of members) {
      if (teamOf(who)?.stage === "vote" && sideOf(who) !== null && !hasVoted(who)) {
        who.connection.vote(proposerId);
        await settle();
      }
    }
  }

  /** Each of `members` on a side without a seat takes the first free one: the claim ends on the last (#4447). */
  async function finishClaim(members: readonly Member[]): Promise<void> {
    for (const who of members) {
      const claims = sideOf(who)?.claims ?? [];
      const free = claims.indexOf(null);
      if (teamOf(who)?.stage === "claim" && !claims.includes(idOf(who)) && free >= 0) {
        who.connection.claim(free);
        await settle();
      }
    }
  }

  /** Ten minutes on the lobby's clock, which ends no stage (#4447). */
  async function waitLong(lobby: TestLobby): Promise<void> {
    lobby.lobby.advance(600);
    await settle();
  }

  it("starts the match at once without Team Play, and with it begins the vote instead", async () => {
    const plain = await openLobby();
    const guest = await plain.join();
    await seat([plain.host, guest], [0, 1]);
    await start(plain);
    expect(plain.matches).toHaveLength(1);

    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    await begin(lobby);
    expect(lobby.matches).toEqual([]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    expect(teamOf(host)).toMatchObject({ stage: "vote", forQueue: false });
    // A Hosted Game's sides are its team size, 4 until the host picks (#2104).
    expect(host.connection.getSnapshot().teamSize).toBe(4);
    expect(sideOf(host)?.size).toBe(4);
    expect(sideOf(bob)?.size).toBe(4);
    // Everyone confirms again, for the vote, and nobody is a bot yet.
    expect(host.connection.getSnapshot().players.map(({ ready, bot }) => [ready, bot])).toEqual([
      [false, false],
      [false, false],
      [false, false],
    ]);
  });

  it("sizes each side of a team mode as the mode, whoever is on it (#2029)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1], draws(), "team-arena");
    await begin(lobby);
    const [host, ann] = members;
    expect(host === undefined ? null : sideOf(host)?.size).toBe(4);
    expect(ann === undefined ? null : sideOf(ann)?.size).toBe(4);
  });

  it("refuses a start with a side of more players than it plays, saying why to the host (#2029)", async () => {
    // Five on a Hosted Game's side of eight, then a mode of four a side.
    const { lobby } = await teamLobby(
      ["G0", "G1", "G2", "G3"],
      [0, 0, 0, 0, 0],
      draws(),
      undefined,
      undefined,
      8,
    );
    lobby.host.connection.selectMode("team-arena");
    await settle();
    const rejected: unknown[] = [];
    lobby.host.connection.onStartRejected((...why) => rejected.push(why));
    await start(lobby);
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
    expect(rejected).toEqual([["team-too-big", 4]]);
  });

  it("refuses a join to a side of as many players as it plays, telling the joiner (#2104)", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Bob"],
      [0, 0, 1],
      draws(),
      undefined,
      undefined,
      2,
    );
    const [, , bob] = members;
    if (bob === undefined) {
      throw new Error("three members");
    }
    const told: unknown[] = [];
    bob.connection.onNotice((...notice) => told.push(notice));
    bob.connection.chooseTeam(0);
    await settle();
    expect(told).toEqual([["team-full", undefined, 1]]);
    expect(playersOf(lobby.host).map(({ team }) => team)).toEqual([0, 0, 1]);
  });

  it("lets only a Hosted Game's host pick its team size, before its Team Lobby or in its vote (#2104)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1], draws(), "hosted-game");
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    const refused = refusals(ann);
    ann.connection.selectTeamSize(2);
    await settle();
    expect(refused).toEqual(["not-host"]);
    // The host's pick: everyone sees it, and confirms again.
    host.connection.selectTeamSize(8);
    await settle();
    expect(ann.connection.getSnapshot().teamSize).toBe(8);
    expect(playersOf(ann).map(({ ready }) => ready)).toEqual([false, false]);
    // Every other mode plays its own.
    const hostRefused = refusals(host);
    host.connection.selectMode("heroes-ascent");
    await settle();
    expect(ann.connection.getSnapshot().teamSize).toBe(8);
    host.connection.selectTeamSize(2);
    await settle();
    expect(hostRefused).toEqual(["not-pickable"]);
    host.connection.selectMode("hosted-game");
    await settle();
    expect(ann.connection.getSnapshot().teamSize).toBe(8);
    // In the vote it may change; in the claim the builds are chosen.
    await seat([host, ann], [0, 1]);
    await begin(lobby);
    host.connection.selectTeamSize(2);
    await settle();
    expect(sideOf(ann)?.size).toBe(2);
    await finishVote([host, ann]);
    host.connection.selectTeamSize(4);
    await settle();
    expect(hostRefused).toEqual(["not-pickable", "not-pickable"]);
    expect(sideOf(ann)?.claims).toHaveLength(2);
  });

  it("starts a Hosted Game at the host's team size, on the first map made for it (#2104)", async () => {
    const lobby = await openLobby({ teamLobby: true, hostedTeamSize: 1 });
    lobby.host.connection.selectMode("hosted-game");
    await settle();
    expect(lobby.host.connection.getSnapshot()).toMatchObject({ teamSize: 1, mapId: "test-arena" });
  });

  it("plays a Hosted Game only on a map made for its team size (#2104)", async () => {
    const { members } = await teamLobby(["Ann"], [0, 1], draws(), "hosted-game");
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    host.connection.selectMap("other-arena");
    await settle();
    expect(ann.connection.getSnapshot().mapId).toBe("other-arena");
    // The other arena plays no 1v1: the lobby moves to the first that does.
    host.connection.selectTeamSize(1);
    await settle();
    expect(ann.connection.getSnapshot()).toMatchObject({ teamSize: 1, mapId: "test-arena" });
    host.connection.selectMap("other-arena");
    await settle();
    expect(ann.connection.getSnapshot().mapId).toBe("test-arena");
  });

  it("refuses a team size below a side's players, and tells the host why (#2104)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 1, 1], draws(), "hosted-game");
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("three members");
    }
    const told: unknown[] = [];
    host.connection.onNotice((...notice) => told.push(notice));
    host.connection.selectTeamSize(1);
    await settle();
    expect(told).toEqual([["team-size-too-small", 2, 2]]);
    expect(lobby.host.connection.getSnapshot().teamSize).toBe(4);
    // Nobody is moved, and nobody needs to confirm again.
    expect(playersOf(ann).map(({ team, ready }) => [team, ready])).toEqual([
      [0, true],
      [1, true],
      [1, true],
    ]);
  });

  it("lets only a Team Arena's leader pick 2v2, 4v4 or 8v8, while it waits (#2107)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1], draws(), "team-arena");
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    expect(ann.connection.getSnapshot().teamSize).toBe(4);
    const refused = refusals(ann);
    ann.connection.selectTeamSize(2);
    await settle();
    expect(refused).toEqual(["not-host"]);
    // The leader's pick: everyone sees it, and confirms again.
    ann.connection.setReady(true);
    host.connection.selectTeamSize(2);
    await settle();
    expect(ann.connection.getSnapshot().teamSize).toBe(2);
    expect(playersOf(ann).map(({ ready }) => ready)).toEqual([false, false]);
    host.connection.selectTeamSize(8);
    await settle();
    expect(ann.connection.getSnapshot().teamSize).toBe(8);
    // 1v1 is no Team Arena, and once the lobby has moved on nothing changes.
    const hostRefused = refusals(host);
    host.connection.selectTeamSize(1);
    await settle();
    expect(hostRefused).toEqual(["not-pickable"]);
    await seat([host, ann], [0, 1]);
    await begin(lobby);
    host.connection.selectTeamSize(4);
    await settle();
    expect(hostRefused).toEqual(["not-pickable", "not-pickable"]);
    expect(sideOf(ann)?.size).toBe(8);
  });

  it("refuses a Team Arena size below its party, and tells the leader which fit (#2107)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0], draws(), "team-arena");
    const [host] = members;
    if (host === undefined) {
      throw new Error("three members");
    }
    const told: unknown[] = [];
    host.connection.onNotice((...notice) => told.push(notice));
    host.connection.selectTeamSize(2);
    await settle();
    expect(told).toEqual([["party-too-big", 3, undefined]]);
    expect(lobby.host.connection.getSnapshot().teamSize).toBe(4);
  });

  it("turns a joiner away from a Team Arena whose party is its size (#2107)", async () => {
    const { lobby } = await teamLobby(["Ann"], [0, 0], draws(), "team-arena");
    lobby.host.connection.selectTeamSize(2);
    await settle();
    await expect(
      joinLobby({
        transport: lobby.network.join(),
        code: CODE,
        proofKey: PROOF_KEY,
        name: "Late",
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        timeoutMs: 1000,
        relayPub: null,
        playerKey: testPlayerKey(),
        cosmetics: testCosmetics,
        claim: () => ({ rating: 800, asOf: 0 }),
      }),
    ).rejects.toEqual(new LobbyRefusedError("party-full"));
    expect(playersOf(lobby.host)).toHaveLength(2);
  });

  it("withdraws each proposal of another size in the vote, and its votes, telling its proposer, and asks everyone again (#2104)", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Bob"],
      [0, 0, 1],
      draws(),
      undefined,
      undefined,
      2,
    );
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    bob.connection.propose({ name: "Team", members: [RANGER, ELE] });
    await settle();
    ann.connection.vote(idOf(host));
    ann.connection.setReady(true);
    await settle();
    const told = members.map((who) => {
      const got: unknown[] = [];
      who.connection.onNotice((...notice) => got.push(notice));
      return got;
    });
    host.connection.selectTeamSize(4);
    await settle();
    expect(told).toEqual([
      [["proposal-withdrawn", 4, undefined]],
      [],
      [["proposal-withdrawn", 4, undefined]],
    ]);
    expect(sideOf(ann)).toMatchObject({ size: 4, proposals: [] });
    expect(sideOf(bob)).toMatchObject({ size: 4, proposals: [] });
    expect(playersOf(ann).map(({ ready }) => ready)).toEqual([false, false, false]);
    // Nobody has voted again, so no time ends the vote (#4447).
    await waitLong(lobby);
    expect(teamOf(ann)?.stage).toBe("vote");
    // Of the new size, a proposal stands; of the old, it is refused.
    const refused = refusals(ann);
    ann.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK, RANGER, ELE] });
    await settle();
    expect(refused).toEqual(["invalid-proposal", "invalid-proposal"]);
    expect(sideOf(ann)?.proposals.map(({ proposerId }) => proposerId)).toEqual([idOf(host)]);
  });

  it("takes only a proposal of exactly a team mode's size of legal builds", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0], draws(), "team-arena");
    const [host] = members;
    if (host === undefined) {
      throw new Error("a host");
    }
    await begin(lobby);
    const refused = refusals(host);
    host.connection.propose({ name: "Team", members: [WARRIOR] });
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK] });
    host.connection.propose({
      name: "Team",
      members: [
        WARRIOR,
        MONK,
        RANGER,
        { ...RANGER, attributes: [], skillBar: ["no.such-skill", ...RANGER.skillBar.slice(1)] },
      ],
    });
    await settle();
    // One a slot: each slot of the wrong size, and the illegal build.
    expect(refused).toEqual(Array.from({ length: 5 }, () => "invalid-proposal"));
    expect(sideOf(host)?.proposals).toEqual([]);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK, RANGER, NECRO] });
    await settle();
    expect(sideOf(host)?.proposals).toEqual([
      {
        proposerId: idOf(host),
        members: [
          { primary: "warrior", secondary: "monk" },
          { primary: "monk", secondary: "elementalist" },
          { primary: "ranger", secondary: "mesmer" },
          { primary: "necromancer", secondary: NECRO.secondaryProfession ?? null },
        ],
        voterIds: [],
      },
    ]);
  });

  it("takes only a proposal of exactly a Hosted Game's team size (#2104)", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Bob", "Cy"],
      [0, 0, 0, 1],
      draws(),
      undefined,
      undefined,
      4,
    );
    const [host, ann, , cy] = members;
    if (host === undefined || ann === undefined || cy === undefined) {
      throw new Error("four members");
    }
    await begin(lobby);
    const refused = refusals(host);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK, RANGER] });
    await settle();
    // One refusal a slot.
    expect(refused).toHaveLength(5);
    expect(sideOf(host)?.proposals).toEqual([]);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    cy.connection.propose({ name: "Team", members: [NECRO, ELE, MONK, WARRIOR] });
    await settle();
    expect(refused).toHaveLength(5);
    expect(sideOf(host)?.proposals.map(({ members: builds }) => builds.length)).toEqual([4]);
    expect(sideOf(cy)?.proposals.map(({ members: builds }) => builds.length)).toEqual([4]);
  });

  it("lets a proposal stand only once all its slots are in, the old one until then", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0], draws(), undefined, undefined, 2);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    await settle();
    const slot = (index: number, build: typeof WARRIOR) =>
      ask(lobby, host, {
        kind: "propose",
        slot: index,
        size: 2,
        name: "Team",
        build: JSON.parse(JSON.stringify(build)) as JsonValue,
      });
    await slot(1, ELE);
    expect(sideOf(ann)?.proposals[0]?.members).toMatchObject([
      { primary: "warrior" },
      { primary: "monk" },
    ]);
    await slot(0, RANGER);
    expect(sideOf(ann)?.proposals[0]?.members).toMatchObject([
      { primary: "ranger" },
      { primary: "elementalist" },
    ]);
    // Half a proposal when the vote ends is none.
    await ask(lobby, ann, {
      kind: "propose",
      slot: 0,
      size: 2,
      name: "Team",
      build: JSON.parse(JSON.stringify(NECRO)) as JsonValue,
    });
    await finishVote([host, ann], idOf(host));
    expect(sideOf(ann)?.chosen?.proposerId).toBe(idOf(host));
  });

  it("shows teammates a proposal's name cleaned as a player's is (#5802)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0], draws(), undefined, undefined, 2);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    for (const [sent, shown] of [
      ["\u202eSun\u200brise Spike", "Sunrise Spike"],
      ["\u200b\u202e", "Team Build"],
      // Twice as long once normalised: past the wire's cap, Ann would refuse it.
      ["\u0958".repeat(40), "\u0915\u093c".repeat(20)],
    ] as const) {
      for (const [slot, build] of [WARRIOR, MONK].entries()) {
        await ask(lobby, host, {
          kind: "propose",
          slot,
          size: 2,
          name: sent,
          build: JSON.parse(JSON.stringify(build)) as JsonValue,
        });
      }
      expect(ann.connection.getSnapshot().proposalNames.get(idOf(host))).toBe(shown);
    }
  });

  it("replaces a member's proposal with a new one, clearing its votes, and withdraws it", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0], draws(), undefined, undefined, 2);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    await settle();
    ann.connection.vote(idOf(host));
    await settle();
    expect(sideOf(ann)?.proposals[0]?.voterIds).toEqual([idOf(ann)]);
    host.connection.propose({ name: "Team", members: [RANGER, MONK] });
    await settle();
    expect(sideOf(ann)?.proposals).toMatchObject([
      {
        proposerId: idOf(host),
        members: [{ primary: "ranger" }, { primary: "monk" }],
        voterIds: [],
      },
    ]);
    host.connection.propose(null);
    await settle();
    expect(sideOf(ann)?.proposals).toEqual([]);
  });

  it("takes a vote for a proposal of one's own side only, one's own included, and withdraws it", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Bob"],
      [0, 0, 1],
      draws(),
      undefined,
      undefined,
      2,
    );
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    bob.connection.propose({ name: "Team", members: [ELE, MONK] });
    await settle();
    const refused = refusals(ann);
    ann.connection.vote(idOf(bob));
    ann.connection.vote("nobody");
    await settle();
    expect(refused).toEqual(["invalid-vote", "invalid-vote"]);
    host.connection.vote(idOf(host));
    ann.connection.vote(idOf(host));
    await settle();
    expect(sideOf(host)?.proposals[0]?.voterIds).toEqual([idOf(host), idOf(ann)]);
  });

  it("sends a proposal's builds once it stands, to its side alone, again on a rejoin, never for a withdrawal, named (#1811, #4941)", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Cy"],
      [0, 0, 1],
      draws(),
      undefined,
      undefined,
      2,
    );
    const [host, ann, cy] = members;
    if (host === undefined || ann === undefined || cy === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    const told = members.map((member) => {
      const got: (string | undefined)[] = [];
      member.transport.on("team-proposal-builds", (data) => {
        got.push(parseWireTeamProposalBuilds(data)?.proposerId);
      });
      return got;
    });
    host.connection.propose({ name: "Sunrise Spike", members: [WARRIOR, MONK] });
    await settle();
    // Two slots, two messages to the host: one proposal, told once.
    expect(told).toEqual([[idOf(host)], [idOf(host)], []]);
    // Its Team Build's name comes with it (#4941).
    expect(ann.connection.getSnapshot().proposalNames.get(idOf(host))).toBe("Sunrise Spike");
    const [set] = WARRIOR.equipment.weaponSets;
    expect(ann.connection.getSnapshot().proposalBuilds.get(idOf(host))?.[0]).toEqual({
      skills: WARRIOR.skillBar,
      mainHand: set.mainHand.weaponId,
      offHand: set.offHand?.offhandId ?? null,
    });
    expect(cy.connection.getSnapshot().proposalBuilds.size).toBe(0);
    expect(cy.connection.getSnapshot().proposalNames.size).toBe(0);

    // A name past the wire's is cut by its sender, never inside a character.
    ann.connection.propose({ name: `${"a".repeat(39)}𝔄 Spike`, members: [MONK, WARRIOR] });
    await settle();
    expect(host.connection.getSnapshot().proposalNames.get(idOf(ann))).toBe("a".repeat(39));
    ann.connection.propose(null);
    await settle();
    expect(told).toEqual([[idOf(host), idOf(ann)], [idOf(host), idOf(ann)], []]);
    // Gone from the state, so gone from the cards.
    expect([...host.connection.getSnapshot().proposalBuilds.keys()]).toEqual([idOf(host)]);
    expect([...host.connection.getSnapshot().proposalNames.keys()]).toEqual([idOf(host)]);

    // Back from a drop, it is told of what its side lists.
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    lobby.network.heal();
    await until(() => told[1]?.length === 3);
    expect(told[1]).toEqual([idOf(host), idOf(ann), idOf(host)]);
    expect(told[0]).toHaveLength(2);
    expect(ann.connection.getSnapshot().proposalNames.get(idOf(host))).toBe("Sunrise Spike");

    // Proposed again, under a new name, the new name stands.
    host.connection.propose({ name: "Dusk Spike", members: [MONK, WARRIOR] });
    await until(() => ann.connection.getSnapshot().proposalNames.get(idOf(host)) === "Dusk Spike");
  });

  it("shows each side only its own vote, and a spectator neither", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann", "Cy"],
      [0, 1, null],
      draws(),
      undefined,
      undefined,
      1,
    );
    const [host, ann, cy] = members;
    if (host === undefined || ann === undefined || cy === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR] });
    ann.connection.propose({ name: "Team", members: [MONK] });
    await settle();
    expect(teamOf(host)?.sides[1]).toBeNull();
    expect(teamOf(host)?.sides[0]?.proposals.map(({ proposerId }) => proposerId)).toEqual([
      idOf(host),
    ]);
    expect(teamOf(ann)?.sides[0]).toBeNull();
    expect(teamOf(ann)?.sides[1]?.proposals.map(({ proposerId }) => proposerId)).toEqual([
      idOf(ann),
    ]);
    expect(teamOf(cy)?.sides).toEqual([null, null]);
  });

  it("picks the most votes, then the captain's among a tie, then at random, a preset team among the options (#4447)", async () => {
    // Five on a side of eight: the host (its captain), Ann, Bob, Cy and Di.
    const run = async (votes: readonly (0 | 1 | 2 | "preset")[], random = draws()) => {
      const { lobby, members } = await teamLobby(
        ["Ann", "Bob", "Cy", "Di"],
        [0, 0, 0, 0, 0],
        random,
        undefined,
        undefined,
        8,
      );
      await begin(lobby);
      const [a, b, c] = members;
      a?.connection.propose({
        name: "Team",
        members: [WARRIOR, RANGER, MONK, NECRO, ELE, WARRIOR, RANGER, MONK],
      });
      b?.connection.propose({
        name: "Team",
        members: [RANGER, MONK, NECRO, ELE, WARRIOR, RANGER, MONK, NECRO],
      });
      c?.connection.propose({
        name: "Team",
        members: [MONK, NECRO, ELE, WARRIOR, RANGER, MONK, NECRO, ELE],
      });
      await settle();
      const proposers = [a, b, c].map((who) => (who === undefined ? "" : idOf(who)));
      votes.forEach((choice, i) => {
        members[i]?.connection.vote(choice === "preset" ? null : (proposers[choice] ?? ""));
      });
      await settle();
      // Every human's vote ends the stage by itself.
      expect(teamOf(lobby.host)?.stage).toBe("claim");
      const chosen = sideOf(lobby.host)?.chosen;
      return [proposers.indexOf(chosen?.proposerId ?? ""), chosen?.reason];
    };
    expect(await run([1, 1, 0, 1, 2])).toEqual([1, "votes"]);
    expect(await run([2, 1, 2, 1, 0])).toEqual([2, "captain"]);
    // A tie the captain did not vote in: the second of the tied, as drawn.
    expect(await run([0, 1, 1, 2, 2], draws(0.75))).toEqual([2, "random"]);
    // A preset team is one of the tied, last, and drawn like any other.
    expect(await run([0, "preset", "preset", 1, 1], draws(0.9))).toEqual([-1, "preset"]);
    expect(await run([0, "preset", "preset", 1, 1], draws(0.1))).toEqual([1, "random"]);
  });

  it("plays a random preset team of the team size without a proposal, under its name and its members' professions (#2148, #2683)", async () => {
    const chosen = async (draw: number) => {
      const { lobby, members } = await teamLobby(
        ["Ann"],
        [0, 1],
        draws(draw),
        undefined,
        undefined,
        8,
      );
      await begin(lobby);
      members[1]?.connection.propose({
        name: "Team",
        members: [WARRIOR, RANGER, MONK, NECRO, ELE, MONK, WARRIOR, RANGER],
      });
      await settle();
      const [host, ann] = members;
      await finishVote(host === undefined ? [] : [host]);
      await finishVote(ann === undefined ? [] : [ann], ann === undefined ? null : idOf(ann));
      expect(teamOf(lobby.host)).toMatchObject({ stage: "claim" });
      expect(sideOf(lobby.host)?.claims).toHaveLength(8);
      return sideOf(lobby.host)?.chosen;
    };
    const presets = STARTER_TEAMS.filter((team) => team.members.length === 8);
    const wire = (preset: StarterTeam) => ({
      proposerId: null,
      reason: "preset",
      presetName: preset.name,
      members: preset.members.map(({ build }) => ({
        primary: build.primaryProfession,
        secondary: build.secondaryProfession ?? null,
      })),
    });
    const [first] = presets;
    const last = presets.at(-1);
    expect(presets.length).toBeGreaterThan(1);
    expect(await chosen(0)).toEqual(first === undefined ? undefined : wire(first));
    expect(await chosen(0.999)).toEqual(last === undefined ? undefined : wire(last));
  });

  it("plays one starter build at random for a side of one, a preset with no name (#2148)", async () => {
    const { lobby, members } = await teamLobby([], [0], draws(0.999), undefined, undefined, 1);
    await begin(lobby);
    await finishVote(members);
    const build = SOLO_FOE_BUILDS.at(-1);
    const [seat0] = [...(lobby.matches[0]?.plan.seats.values() ?? [])];
    expect(seat0?.build?.primaryProfession).toBe(build?.primaryProfession);
  });

  it("never deals both sides the same preset, so no bot's name is on both (#3891)", async () => {
    for (const size of LOBBY_TEAM_SIZES) {
      for (const draw of [0, 0.37, 0.5, 0.999]) {
        const { lobby, members } = await teamLobby(
          ["Ann"],
          [0, 1],
          () => draw,
          undefined,
          undefined,
          size,
        );
        await begin(lobby);
        await finishVote(members);
        await finishClaim(members);
        const seats = [...(lobby.matches[0]?.plan.seats.values() ?? [])];
        const names = (team: 0 | 1) =>
          seats.flatMap((seat) => (seat.team === team ? [seat.build?.name] : []));
        expect(names(0)).toHaveLength(size);
        expect(
          names(1).filter((name) => names(0).includes(name)),
          `${String(size)} at ${String(draw)}`,
        ).toEqual([]);
      }
    }
  });

  it("never gives a side of one's bot a healer's bar (#3888)", async () => {
    const bars = SOLO_FOE_BUILDS.map((build) => build.skillBar);
    // The draws that would land on a healer among all the starter builds.
    const healers = STARTER_BUILDS.flatMap((build, i) =>
      SOLO_FOE_BUILDS.includes(build) ? [] : [(i + 0.5) / STARTER_BUILDS.length],
    );
    expect(healers.length).toBeGreaterThan(0);
    for (const r of [0, 0.999, ...healers]) {
      // Both sides play a preset: the host's, then the empty one's.
      const { lobby, members } = await teamLobby([], [0], draws(r, r), undefined, undefined, 1);
      await begin(lobby);
      await finishVote(members);
      const seats = [...(lobby.matches[0]?.plan.seats.values() ?? [])];
      expect(seats).toHaveLength(2);
      for (const seat of seats) {
        expect(bars, String(r)).toContainEqual(seat.build?.skillBar);
      }
    }
  });

  it("plays preset teams of the team size when neither side chose, and a team mode's of its size (#2104)", async () => {
    const sizes = async (lobby: TestLobby, members: readonly Member[]) => {
      await begin(lobby);
      await finishVote(members);
      return members.map((who) => sideOf(who)?.chosen?.members.length);
    };
    // 4 a side until the host picks, then the pick.
    const hosted = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    expect(await sizes(hosted.lobby, hosted.members)).toEqual([4, 4, 4]);
    const many = await teamLobby(
      ["Ann", "Bob", "Cy", "Di", "Ed"],
      [0, 0, 0, 0, 0, 1],
      draws(),
      undefined,
      undefined,
      8,
    );
    expect(await sizes(many.lobby, many.members)).toEqual([8, 8, 8, 8, 8, 8]);
    // A side alone: the empty side plays as many, all bots.
    const alone = await teamLobby([], [0]);
    expect(await sizes(alone.lobby, alone.members)).toEqual([4]);
    await finishClaim(alone.members);
    expect(
      [...(alone.lobby.matches[0]?.plan.seats.values() ?? [])].map(({ team, bot }) => [team, bot]),
    ).toEqual([
      [0, false],
      [0, true],
      [0, true],
      [0, true],
      [1, true],
      [1, true],
      [1, true],
      [1, true],
    ]);
    const arena = await teamLobby(["Ann"], [0, 1], draws(), "team-arena");
    expect(await sizes(arena.lobby, arena.members)).toEqual([4, 4]);
  });

  it("ends the vote only once every human voted, and the claim once every human sits, however long it waits (#4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    await waitLong(lobby);
    expect(teamOf(host)?.stage).toBe("vote");
    host.connection.vote(null);
    await settle();
    await waitLong(lobby);
    expect(teamOf(host)?.stage).toBe("vote");
    ann.connection.vote(null);
    await settle();
    expect(teamOf(host)?.stage).toBe("claim");

    await waitLong(lobby);
    expect(teamOf(host)?.stage).toBe("claim");
    host.connection.claim(0);
    await settle();
    await waitLong(lobby);
    expect(teamOf(host)?.stage).toBe("claim");
    expect(lobby.matches).toEqual([]);
    ann.connection.claim(0);
    await settle();
    expect(lobby.matches).toHaveLength(1);
  });

  it("lists who votes for a preset team, and plays one when it has the most votes (#4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    host.connection.vote(idOf(host));
    ann.connection.vote(null);
    await settle();
    expect(sideOf(bob)?.presetVoterIds).toEqual([idOf(ann)]);
    expect(sideOf(bob)?.proposals[0]?.voterIds).toEqual([idOf(host)]);
    bob.connection.vote(null);
    await settle();
    expect(teamOf(host)?.stage).toBe("claim");
    expect(sideOf(host)?.chosen).toMatchObject({ proposerId: null, reason: "preset" });
    // The claim lists no votes.
    expect(sideOf(host)?.presetVoterIds).toEqual([]);
  });

  it("never waits for a proposal: a side with none votes for a preset team (#4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    const refused = refusals(ann);
    host.connection.vote(null);
    ann.connection.vote(null);
    await settle();
    expect(refused).toEqual([]);
    expect(teamOf(host)?.stage).toBe("claim");
    expect(sideOf(host)).toMatchObject({ proposals: [], chosen: { reason: "preset" } });
  });

  it("ends the vote when the one human it waited for leaves (#4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    host.connection.vote(idOf(host));
    bob.connection.vote(null);
    await settle();
    expect(teamOf(host)?.stage).toBe("vote");
    await ann.connection.disconnect();
    await settle();
    expect(teamOf(host)?.stage).toBe("claim");
    expect(sideOf(host)?.chosen).toMatchObject({ proposerId: idOf(host), reason: "votes" });
  });

  it.each(["withdraws", "re-proposes", "leaves"] as const)(
    "asks a voter again when the proposer it voted for %s (#4447)",
    async (how) => {
      const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0]);
      const [host, ann, bob] = members;
      if (host === undefined || ann === undefined || bob === undefined) {
        throw new Error("three members");
      }
      await begin(lobby);
      ann.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
      await settle();
      bob.connection.vote(idOf(ann));
      await settle();
      if (how === "withdraws") {
        ann.connection.propose(null);
      } else if (how === "re-proposes") {
        ann.connection.propose({ name: "Team", members: [RANGER, WARRIOR, MONK, NECRO] });
      } else {
        await ann.connection.disconnect();
      }
      await settle();
      expect(hasVoted(bob)).toBe(false);
      host.connection.vote(null);
      if (how !== "leaves") {
        ann.connection.vote(null);
      }
      await settle();
      expect(teamOf(host)?.stage).toBe("vote");
      bob.connection.vote(null);
      await settle();
      expect(teamOf(host)?.stage).toBe("claim");
    },
  );

  it("waits in the vote for a human away until its window runs out, then goes on without it (#4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    lobby.network.partition("host", idOf(ann));
    await settle();
    host.connection.vote(null);
    await settle();
    lobby.lobby.advance(RECONNECT_WINDOW_SECONDS - 1);
    await settle();
    expect(teamOf(host)?.stage).toBe("vote");
    expect(playersOf(host).map(({ name }) => name)).toEqual(["Host", "Ann"]);
    lobby.lobby.advance(1);
    await settle();
    expect(playersOf(host).map(({ name }) => name)).toEqual(["Host"]);
    expect(teamOf(host)?.stage).toBe("claim");
  });

  it("readies a voter for good, and the last vote ends the stage (#2872)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    ann.connection.propose({ name: "Team", members: [ELE, MONK, RANGER, WARRIOR] });
    bob.connection.propose({ name: "Team", members: [ELE, MONK, RANGER, WARRIOR] });
    await settle();
    const readyOf = (name: string): boolean | undefined =>
      playersOf(host).find((player) => player.name === name)?.ready;
    ann.connection.vote(idOf(host));
    await settle();
    expect(readyOf("Ann")).toBe(true);
    ann.connection.vote(idOf(ann));
    await settle();
    expect(readyOf("Ann")).toBe(true);
    // A toggle no longer counts in here.
    ann.connection.setReady(false);
    bob.connection.setReady(true);
    await settle();
    expect(readyOf("Ann")).toBe(true);
    expect(readyOf("Bob")).toBe(false);
    // The proposal it voted for withdrawn: the vote drops, and it is asked again (#4447).
    ann.connection.vote(idOf(host));
    await settle();
    host.connection.propose(null);
    await settle();
    expect(sideOf(ann)?.proposals.flatMap(({ voterIds }) => voterIds)).toEqual([]);
    expect(readyOf("Ann")).toBe(false);
    host.connection.vote(idOf(ann));
    bob.connection.vote(idOf(bob));
    await settle();
    expect(teamOf(host)?.stage).toBe("vote");
    ann.connection.vote(idOf(ann));
    await settle();
    expect(teamOf(host)?.stage).toBe("claim");
  });

  it("readies a seat taker for good, and the last seat ends the stage (#2872)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    await finishVote(members);
    const refused = refusals(ann);
    ann.connection.claim(0);
    await settle();
    ann.connection.claim(1);
    await settle();
    expect(sideOf(ann)?.claims).toEqual([null, idOf(ann), null, null]);
    expect(playersOf(host).map(({ ready }) => ready)).toEqual([false, true]);
    expect(refused).toEqual([]);
    expect(lobby.matches).toEqual([]);
    host.connection.claim(0);
    await settle();
    expect(lobby.matches).toHaveLength(1);
  });

  it("gives a lone human on a side of one its seat and ends the claim at once (#2872)", async () => {
    const { lobby, members } = await teamLobby(
      ["Ann"],
      [0, 1],
      draws(),
      "hosted-game",
      undefined,
      1,
    );
    await begin(lobby);
    await finishVote(members);
    expect(members).toHaveLength(2);
    expect(lobby.matches).toHaveLength(1);
  });

  it("gives a returner its ready back only with a standing vote (#2872)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    ann.connection.vote(idOf(host));
    await settle();
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    lobby.network.heal();
    await until(() => host.connection.getSnapshot().players[1]?.away === false);
    const readyOf = (name: string): boolean | undefined =>
      playersOf(host).find((player) => player.name === name)?.ready;
    expect(readyOf("Ann")).toBe(true);
    expect(readyOf("Bob")).toBe(false);
  });

  /** How many `relay-offers` `who` receives from now on. */
  function countOffers(who: Member): () => number {
    let received = 0;
    who.transport.on("relay-offers", () => {
      received += 1;
    });
    return () => received;
  }

  /** A Team Lobby where Ann voted and then dropped, and only she is waited for. */
  async function annAwayInTheVote() {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 1]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    bob.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    ann.connection.vote(idOf(host));
    bob.connection.vote(idOf(bob));
    await settle();
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    host.connection.vote(idOf(host));
    await settle();
    return { lobby, host, ann, bob };
  }

  it("tells a returner the relay offers when its standing vote ends the vote (#2912)", async () => {
    const { lobby, host, ann } = await annAwayInTheVote();
    expect(teamOf(host)?.stage).toBe("vote");
    const offers = countOffers(ann);
    lobby.network.heal();
    await until(() => teamOf(host)?.stage === "claim");
    expect(offers()).toBeGreaterThan(0);
  });

  it("tells a returner the relay offers when its standing seat ends the claim (#2912)", async () => {
    const { lobby, host, ann, bob } = await annAwayInTheVote();
    lobby.network.heal();
    await until(() => teamOf(host)?.stage === "claim");
    await settle();
    ann.connection.claim(1);
    bob.connection.claim(0);
    await settle();
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    host.connection.claim(0);
    await settle();
    expect(host.connection.getSnapshot().phase).toBe("team-lobby");
    const offers = countOffers(ann);
    lobby.network.heal();
    await until(() => host.connection.getSnapshot().phase !== "team-lobby");
    expect(offers()).toBeGreaterThan(0);
  });

  it("seats claims first come first served, then bots in the slots nobody took", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    ann.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    ann.connection.vote(idOf(ann));
    await settle();
    ann.connection.claim(0);
    ann.connection.claim(2);
    await settle();
    await finishVote([host, bob], idOf(ann));
    // Ann's claims in the vote did not count.
    expect(sideOf(host)?.claims).toEqual([null, null, null, null]);
    const refused = refusals(bob);
    ann.connection.claim(2);
    await settle();
    bob.connection.claim(2);
    bob.connection.claim(4);
    // No slot of any side: the wire drops it, unanswered (#5802).
    bob.connection.claim(-1);
    await settle();
    expect(refused).toEqual(["slot-taken", "invalid-slot"]);
    bob.connection.claim(3);
    await settle();
    expect(sideOf(host)?.claims).toEqual([null, null, idOf(ann), idOf(bob)]);
    expect(sideOf(host)?.proposals).toEqual([]);
    expect(lobby.matches).toEqual([]);
    host.connection.claim(0);
    await settle();

    const seats = lobby.matches[0]?.plan.seats;
    const seatOf = (id: string) => {
      const seat = seats?.get(id);
      return [seat?.team, seat?.name, seat?.bot, seat?.build?.name];
    };
    const [bot0, ...preset] = [...(seats?.keys() ?? [])].filter((id) => id.startsWith("bot-"));
    expect(seatOf(idOf(host))).toEqual([0, "Host", false, WARRIOR.name]);
    expect(seatOf(idOf(ann))).toEqual([0, "Ann", false, MONK.name]);
    expect(seatOf(idOf(bob))).toEqual([0, "Bob", false, NECRO.name]);
    // A bot plays the slot nobody took, under its character's name.
    expect(seatOf(bot0 ?? "")).toEqual([0, RANGER.name, true, RANGER.name]);
    // Nobody on the other side: its preset team is as many, all bots (#2029).
    // The first 4v4 preset, as drawn, under its members' jobs (#2148).
    const drawn = STARTER_TEAMS.find((team) => team.members.length === 4);
    expect(preset.map(seatOf)).toEqual(
      drawn?.members.map(({ name }) => [1, sanitizeCharacterName(name, ""), true, name]),
    );
    expect(host.starts).toHaveLength(1);
  });

  it("drops a leaver's proposal and the votes for it, and seats no bot for it yet (#2029)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    ann.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    host.connection.vote(idOf(ann));
    bob.connection.vote(idOf(ann));
    await settle();
    await ann.connection.disconnect();
    await settle();
    expect(sideOf(host)).toMatchObject({ size: 4, proposals: [] });
    const players = host.connection.getSnapshot().players;
    expect(players.map(({ name, team, bot }) => [name, team, bot])).toEqual([
      ["Host", 0, false],
      ["Bob", 0, false],
    ]);
    // The rest voted for it, so are asked again (#4447).
    expect(teamOf(host)?.stage).toBe("vote");
    await finishVote([host, bob]);
    expect(sideOf(host)?.chosen?.reason).toBe("preset");
  });

  it("leaves the slot of a member who leaves in the claim to a bot, made at its end (#2029)", async () => {
    const { lobby, members } = await teamLobby(["Ann", "Bob"], [0, 0, 0]);
    const [host, ann, bob] = members;
    if (host === undefined || ann === undefined || bob === undefined) {
      throw new Error("three members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    await settle();
    await finishVote(members, idOf(host));
    ann.connection.claim(0);
    await settle();
    expect(sideOf(host)?.claims).toEqual([idOf(ann), null, null, null]);
    await ann.connection.disconnect();
    await settle();
    // Its claim is free, and nobody plays it until the claim is over.
    expect(sideOf(host)?.claims).toEqual([null, null, null, null]);
    expect(host.connection.getSnapshot().players.some(({ bot }) => bot)).toBe(false);
    expect(lobby.matches).toEqual([]);
    host.connection.claim(0);
    bob.connection.claim(1);
    await settle();
    const seats = [...(lobby.matches[0]?.plan.seats.values() ?? [])].filter(
      (seat) => seat.team === 0,
    );
    // The humans where they sat, the bots in the slots nobody took.
    expect(seats.map(({ name, bot, build }) => [name, bot, build?.name])).toEqual([
      ["Host", false, WARRIOR.name],
      ["Bob", false, RANGER.name],
      [MONK.name, true, MONK.name],
      [NECRO.name, true, NECRO.name],
    ]);
  });

  it("waits in the claim for a guest away, and plays a bot in its slot once its window runs out (#1764, #4447)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    await finishVote(members);
    expect(teamOf(host)?.stage).toBe("claim");
    const size = sideOf(host)?.claims.length;
    host.connection.claim(0);
    lobby.network.partition("host", idOf(ann));
    await settle();
    // No clock ends the claim: it waits for Ann as long as her window lasts.
    lobby.lobby.advance(RECONNECT_WINDOW_SECONDS - 1);
    await settle();
    expect(teamOf(host)?.stage).toBe("claim");
    expect(lobby.matches).toEqual([]);
    lobby.lobby.advance(1);
    await settle();
    expect(lobby.matches).toHaveLength(1);
    const seats = lobby.matches[0]?.plan.seats;
    expect(seats?.has(idOf(ann))).toBe(false);
    // Its side is never a body short: a bot plays the slot it would have.
    const side = [...(seats?.values() ?? [])].filter((seat) => seat.team === 0);
    expect(side).toHaveLength(size ?? 0);
    expect(side.map(({ name, bot }) => [name, bot])).toEqual([
      ["Host", false],
      [expect.any(String), true],
      [expect.any(String), true],
      [expect.any(String), true],
    ]);
    expect(playersOf(host).map(({ name }) => name)).not.toContain("Ann");
  });

  it("plays a Hosted Game of two as both sides chose, a bot named for its slot in each one nobody claimed (#2029)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER, MONK, NECRO] });
    ann.connection.propose({ name: "Team", members: [ELE, MONK, RANGER, WARRIOR] });
    await settle();
    host.connection.vote(idOf(host));
    ann.connection.vote(idOf(ann));
    await settle();
    host.connection.claim(2);
    ann.connection.claim(0);
    await settle();
    const seats = [...(lobby.matches[0]?.plan.seats.values() ?? [])];
    const sideSeats = (team: 0 | 1) =>
      seats
        .filter((seat) => seat.team === team)
        .map(({ name, bot, build }) => [name, bot, build?.name]);
    expect(sideSeats(0)).toEqual([
      ["Host", false, MONK.name],
      ["Warrior/Monk", true, WARRIOR.name],
      ["Ranger/Mesmer", true, RANGER.name],
      [NECRO.name, true, NECRO.name],
    ]);
    expect(sideSeats(1)).toEqual([
      ["Ann", false, ELE.name],
      [MONK.name, true, MONK.name],
      ["Ranger/Mesmer", true, RANGER.name],
      ["Warrior/Monk", true, WARRIOR.name],
    ]);
    // Its bots are in the lobby while the match is on: always ready,
    // never the host, nobody's guild (#1406).
    const bots = ann.connection.getSnapshot().players.filter((player) => player.bot);
    expect(bots).toHaveLength(6);
    expect(bots.every(({ ready, isHost, guildTag }) => ready && !isHost && guildTag === null)).toBe(
      true,
    );
    // A bot has no player key (#2706); each human seat plays the one it proved.
    expect(bots.every(({ playerPubkey }) => playerPubkey === null)).toBe(true);
    const keyOf = (who: Member) =>
      who.connection.getSnapshot().players.find(({ sessionId }) => sessionId === idOf(who))
        ?.playerPubkey;
    expect(seats.flatMap((seat) => (seat.bot ? [] : [seat.playerPubkey]))).toEqual([
      keyOf(host),
      keyOf(ann),
    ]);
  });

  it("keeps no bot in a coded lobby once its match is over: the next makes its own (#2029)", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 1], draws(), undefined, undefined, 2);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    host.connection.propose({ name: "Team", members: [WARRIOR, RANGER] });
    await settle();
    host.connection.vote(idOf(host));
    ann.connection.vote(null);
    await settle();
    await finishClaim(members);
    expect(host.connection.getSnapshot().phase).toBe("in-match");
    expect(host.connection.getSnapshot().players.filter(({ bot }) => bot)).toHaveLength(2);
    await lobby.matches[0]?.host.close("host-left");
    await lobby.step(0.1);
    expect(host.connection.getSnapshot().phase).toBe("waiting");
    expect(
      host.connection.getSnapshot().players.map(({ name, team, bot }) => [name, team, bot]),
    ).toEqual([
      ["Host", 0, false],
      ["Ann", 1, false],
    ]);
  });

  it("drops a failed start's bots and everyone's ready, so a retry makes one set (#2086)", async () => {
    let failures = 1;
    const { lobby, members } = await teamLobby(
      ["Ann"],
      [0, 1],
      draws(),
      undefined,
      () => {
        if (failures > 0) {
          failures -= 1;
          throw new Error("no match today");
        }
        return undefined;
      },
      2,
    );
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    const rejected: string[] = [];
    host.connection.onStartRejected((reason) => rejected.push(reason));
    const toStart = async (): Promise<void> => {
      await begin(lobby);
      host.connection.propose({ name: "Team", members: [WARRIOR, RANGER] });
      await settle();
      host.connection.vote(idOf(host));
      ann.connection.vote(null);
      await settle();
      await finishClaim(members);
    };
    await toStart();
    const snapshot = host.connection.getSnapshot();
    expect(snapshot.phase).toBe("waiting");
    expect(rejected).toEqual(["match-not-created"]);
    expect(snapshot.players.map(({ name, bot, ready }) => [name, bot, ready])).toEqual([
      ["Host", false, false],
      ["Ann", false, false],
    ]);

    host.connection.setReady(true);
    ann.connection.setReady(true);
    await settle();
    await toStart();
    expect(host.connection.getSnapshot().phase).toBe("in-match");
    expect(host.connection.getSnapshot().players.filter(({ bot }) => bot)).toHaveLength(2);
  });

  it("lets a joiner in only to watch, and ignores what a spectator or a command out of its stage asks", async () => {
    const { lobby, members } = await teamLobby(["Ann"], [0, 0]);
    const [host, ann] = members;
    if (host === undefined || ann === undefined) {
      throw new Error("two members");
    }
    await begin(lobby);
    const late = await lobby.join("Late");
    late.connection.chooseTeam(0);
    late.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    host.connection.claim(0);
    await settle();
    expect(
      host.connection.getSnapshot().players.find(({ name }) => name === "Late")?.team,
    ).toBeNull();
    expect(sideOf(host)?.proposals).toEqual([]);
    expect(teamOf(late)?.sides).toEqual([null, null]);
    await finishVote([host, ann]);
    host.connection.propose({ name: "Team", members: [WARRIOR, MONK] });
    host.connection.vote(idOf(host));
    await settle();
    expect(sideOf(host)?.chosen?.reason).toBe("preset");
    expect(sideOf(host)?.proposals).toEqual([]);
  });
});

describe("the key gate (#1681, ADR-0043)", () => {
  /** Every message `transport` is sent, by channel, in order. */
  function heard(transport: Transport): [Channel, unknown][] {
    const got: [Channel, unknown][] = [];
    for (const channel of CHANNELS) {
      transport.on(channel, (data) => got.push([channel, data]));
    }
    return got;
  }

  /** `side`'s MAC, as a peer holding `PROOF_KEY` makes it. */
  async function mac(
    side: "guest" | "host",
    hostNonce: string,
    guestNonce: string,
    guestId: string,
    hostId: string,
  ): Promise<string> {
    const key = await crypto.subtle.importKey(
      "raw",
      PROOF_KEY,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const input = `vibewars-key\n${side}\n${hostNonce}\n${guestNonce}\n${guestId}\n${hostId}`;
    const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input));
    return Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  }

  const GUEST_NONCE = "1a".repeat(16);

  /** A well-formed coded join, as `name`. */
  const joinAs = (name: string, rejoinToken: string | null = null) => ({
    protocolVersion: PROTOCOL_VERSION,
    name,
    guildTag: null,
    heroRank: 0,
    guildCape: null,
    admission: null,
    rejoinToken,
    relayPub: null,
    playerPubkey: WIRE_PLAYER_KEY.pubkey,
    ascentMorale: 0,
    ranked: null,
    cosmetics: testCosmetics,
  });

  /** The nonce `got` was challenged with. */
  function challengeIn(got: readonly [Channel, unknown][]): string {
    const challenge = got.find(([channel]) => channel === "key-challenge");
    const nonce = parseWireKeyChallenge(challenge?.[1])?.nonce;
    if (nonce === undefined) {
      throw new Error("no key challenge");
    }
    return nonce;
  }

  /** Answer the host's challenge in `got` from `peer`, right or with junk. */
  async function prove(peer: Transport, got: readonly [Channel, unknown][], right = true) {
    const proof = right
      ? await mac("guest", challengeIn(got), GUEST_NONCE, peer.selfId, "host")
      : "00".repeat(32);
    peer.send("key-proof", { nonce: GUEST_NONCE, mac: proof }, "host");
    await cryptoTurns();
  }

  const channels = (got: readonly [Channel, unknown][]): Channel[] =>
    got.map(([channel]) => channel);

  const proven = (got: readonly [Channel, unknown][]): boolean =>
    channels(got).includes("key-proven");

  it("tells a peer that has not proven the key only its challenge, whatever happens", async () => {
    const lobby = await openLobby();
    const stranger = lobby.network.join();
    const got = heard(stranger);
    await settle();
    stranger.send("lobby-join", joinAs("Sneak"), "host");
    const guest = await lobby.join("Guest");
    guest.connection.chooseTeam(0);
    lobby.host.connection.sendChat("all", "hi");
    await settle();
    expect(channels(got)).toEqual(["key-challenge"]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Guest"]);
  });

  it("lets a peer in on a right proof, and proves itself back", async () => {
    const lobby = await openLobby();
    const peer = lobby.network.join();
    answerChallenges(peer);
    const got = heard(peer);
    await settle();
    await prove(peer, got);
    await until(() => proven(got));
    const [, said] = got.find(([channel]) => channel === "key-proven") ?? [];
    expect(parseWireKeyProven(said)?.mac).toBe(
      await mac("host", challengeIn(got), GUEST_NONCE, peer.selfId, "host"),
    );
    peer.send("lobby-join", joinAs("Proven"), "host");
    await until(() => playersOf(lobby.host).length === 2);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Proven"]);
  });

  it("forgets a proven peer that leaves: the same id back hears only a fresh challenge (#1681)", async () => {
    const lobby = await openLobby();
    const peer = lobby.network.join();
    answerChallenges(peer);
    const got = heard(peer);
    await settle();
    await prove(peer, got);
    await until(() => proven(got));
    peer.send("lobby-join", joinAs("Proven"), "host");
    await until(() => playersOf(lobby.host).length === 2);
    const seat = parsePeerLobbySeat(got.find(([channel]) => channel === "lobby-seat")?.[1]);

    got.length = 0;
    lobby.network.blip("host", peer.selfId);
    await settle();
    peer.send("lobby-join", joinAs("Again"), "host");
    lobby.host.connection.sendChat("all", "hi");
    await settle();
    expect(channels(got)).toEqual(["key-challenge"]);
    // Its seat is held for the window (#1764), but nothing it says counts yet.
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Proven"]);

    await prove(peer, got);
    await until(() => proven(got));
    // Back with the seat's token (#2157).
    peer.send("lobby-join", joinAs("Again", seat?.rejoinToken ?? null), "host");
    await until(() => playersOf(lobby.host)[1]?.name === "Again");
  });

  it("challenges a proven peer that asks again inside the gate: it keeps its seat and its spent budget (#1681)", async () => {
    const lobby = await openLobby();
    const peer = lobby.network.join();
    answerChallenges(peer);
    const got = heard(peer);
    await settle();
    await prove(peer, got);
    await until(() => proven(got));
    peer.send("lobby-join", joinAs("Flooder"), "host");
    await until(() => playersOf(lobby.host).length === 2);
    for (let i = 0; i < MESSAGE_BURST; i += 1) {
      peer.send("lobby-cmd", { kind: "ready", ready: false }, "host");
    }
    await settle();

    got.length = 0;
    peer.send("key-ask", {}, "host");
    await until(() => channels(got).includes("key-challenge"));
    // Unheard while it proves the key again, though still listed.
    peer.send("lobby-cmd", { kind: "choose-team", team: 1 }, "host");
    await settle();
    expect(playersOf(lobby.host)[1]).toEqual({ name: "Flooder", team: null, ready: false });
    await prove(peer, got);
    await until(() => proven(got));
    // A leave would have refilled its budget: there was none.
    peer.send("lobby-cmd", { kind: "choose-team", team: 0 }, "host");
    await settle();
    expect(playersOf(lobby.host)[1]).toEqual({ name: "Flooder", team: null, ready: false });
    await lobby.step(2 / MESSAGES_PER_SECOND);
    peer.send("lobby-cmd", { kind: "choose-team", team: 0 }, "host");
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBe(0);
  });

  it("drops a peer on a wrong proof: the nonce is spent, so a right one after it is not heard", async () => {
    const lobby = await openLobby();
    const peer = lobby.network.join();
    const got = heard(peer);
    await settle();
    await prove(peer, got, false);
    await prove(peer, got);
    peer.send("lobby-join", joinAs("Wrong"), "host");
    await settle();
    expect(channels(got)).toEqual(["key-challenge"]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });

  it("drops a peer on a malformed proof, and on one over another nonce", async () => {
    const lobby = await openLobby();
    const malformed = lobby.network.join();
    const other = lobby.network.join();
    const [gotMalformed, gotOther] = [heard(malformed), heard(other)];
    await settle();
    malformed.send("key-proof", { nonce: GUEST_NONCE }, "host");
    await settle();
    await prove(malformed, gotMalformed);
    // `other` answers with the MAC over the nonce `malformed` was sent.
    other.send(
      "key-proof",
      {
        nonce: GUEST_NONCE,
        mac: await mac("guest", challengeIn(gotMalformed), GUEST_NONCE, other.selfId, "host"),
      },
      "host",
    );
    await settle();
    await prove(other, gotOther);
    expect(channels(gotMalformed)).toEqual(["key-challenge"]);
    expect(channels(gotOther)).toEqual(["key-challenge"]);
  });

  it("drops a peer with no proof in KEY_PROOF_TIMEOUT_MS", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      const lobby = await openLobby();
      const late = lobby.network.join();
      const got = heard(late);
      await settle();
      vi.advanceTimersByTime(KEY_PROOF_TIMEOUT_MS);
      await prove(late, got);
      // Not proven by it, but heard again as long after its challenge: challenged anew.
      expect(channels(got)).toEqual(["key-challenge", "key-challenge"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps at most MAX_LOBBY_PLAYERS peers unproven, dropping the oldest", async () => {
    const lobby = await openLobby();
    const waiting = Array.from({ length: MAX_LOBBY_PLAYERS + 1 }, () => lobby.network.join());
    const got = waiting.map(heard);
    await settle();
    for (const [i, peer] of waiting.entries()) {
      await prove(peer, got[i] ?? []);
    }
    await until(() => got.slice(1).every(proven));
    expect(got.map(proven)).toEqual([false, ...waiting.slice(1).map(() => true)]);
  });

  it("hears nothing from a stranger back on the id of a host it had proven, which it asks for a challenge", async () => {
    const HOST_NONCE = "2b".repeat(16);
    const network = createMemoryNetwork();
    const host = network.join("host");
    const guest = keyGated(network.join(), PROOF_KEY, "guest");
    const joins: string[] = [];
    guest.onPeerJoin((peerId) => joins.push(peerId));
    const states: unknown[] = [];
    guest.on("lobby-state", (data) => states.push(data));
    // A host that proves itself, then is gone.
    host.on("key-proof", (data, from) => {
      const nonce = parseWireKeyProof(data)?.nonce ?? "";
      void mac("host", HOST_NONCE, nonce, from, "host").then((signed) => {
        host.send("key-proven", { mac: signed }, from);
      });
    });
    host.onPeerJoin((peerId) => {
      host.send("key-challenge", { nonce: HOST_NONCE }, peerId);
    });
    await until(() => joins.length === 1);
    await host.leave();
    await settle();

    const stranger = network.join("host");
    const asked: string[] = [];
    stranger.on("key-ask", (_data, from) => asked.push(from));
    stranger.on("key-proof", (_data, from) => {
      stranger.send("key-proven", { mac: "00".repeat(32) }, from);
      stranger.send("lobby-state", { forged: true }, from);
    });
    stranger.onPeerJoin((peerId) => {
      stranger.send("key-challenge", { nonce: HOST_NONCE }, peerId);
    });
    await until(() => asked.length === 1);
    await cryptoTurns();
    expect(asked).toEqual([guest.selfId]);
    expect(joins).toEqual(["host"]);
    expect(states).toEqual([]);
  });

  /** `transport`, and a way to say `peerId` joined again with no leave first. */
  function rejoinable(transport: Transport): {
    transport: Transport;
    rejoin(peerId: string): void;
  } {
    const joins = new Set<(peerId: string) => void>();
    return {
      transport: {
        ...transport,
        onPeerJoin(handler) {
          joins.add(handler);
          const off = transport.onPeerJoin(handler);
          return () => {
            joins.delete(handler);
            off();
          };
        },
      },
      rejoin(peerId) {
        for (const handler of [...joins]) {
          handler(peerId);
        }
      },
    };
  }

  it("challenges a proven peer that joins again with no leave, and hears it only once it proves the key (#1681)", async () => {
    const network = createMemoryNetwork();
    const room = rejoinable(network.join("host"));
    const host = keyGated(room.transport, PROOF_KEY, "host");
    const joins: string[] = [];
    host.onPeerJoin((peerId) => joins.push(peerId));
    const chats: unknown[] = [];
    host.on("chat", (data) => chats.push(data));
    const peer = network.join();
    const got = heard(peer);
    await settle();
    await prove(peer, got);
    await until(() => proven(got));

    got.length = 0;
    room.rejoin(peer.selfId);
    await settle();
    expect(channels(got)).toEqual(["key-challenge"]);
    peer.send("chat", { said: "unproven" }, "host");
    await settle();
    expect(chats).toEqual([]);
    await prove(peer, got);
    await until(() => proven(got));
    peer.send("chat", { said: "proven" }, "host");
    await settle();
    expect(chats).toEqual([{ said: "proven" }]);
    expect(joins).toEqual([peer.selfId]);
  });

  it("asks a proven host that joins again with no leave for a challenge, and hears nothing until it proves itself (#1681)", async () => {
    const HOST_NONCE = "2b".repeat(16);
    const network = createMemoryNetwork();
    const host = network.join("host");
    const room = rejoinable(network.join());
    const guest = keyGated(room.transport, PROOF_KEY, "guest");
    const joins: string[] = [];
    guest.onPeerJoin((peerId) => joins.push(peerId));
    const states: unknown[] = [];
    guest.on("lobby-state", (data) => states.push(data));
    const answer = (data: unknown, from: string): void => {
      const nonce = parseWireKeyProof(data)?.nonce ?? "";
      void mac("host", HOST_NONCE, nonce, from, "host").then((signed) => {
        host.send("key-proven", { mac: signed }, from);
        host.send("lobby-state", { proven: true }, from);
      });
    };
    host.on("key-proof", answer);
    host.onPeerJoin((peerId) => {
      host.send("key-challenge", { nonce: HOST_NONCE }, peerId);
    });
    await until(() => states.length === 1);

    const asked: string[] = [];
    host.on("key-ask", (_data, from) => asked.push(from));
    room.rejoin("host");
    await until(() => asked.length === 1);
    host.send("lobby-state", { unproven: true }, guest.selfId);
    await cryptoTurns();
    expect(states).toEqual([{ proven: true }]);
    host.send("key-challenge", { nonce: HOST_NONCE }, guest.selfId);
    await until(() => states.length === 2);
    expect(states).toEqual([{ proven: true }, { proven: true }]);
    expect(joins).toEqual(["host"]);
  });

  it("leaves a host whose key-proven does not hold unheard: the join times out", async () => {
    const network = createMemoryNetwork();
    const impostor = network.join("impostor");
    impostor.on("key-proof", (_data, from) => {
      impostor.send("key-proven", { mac: "00".repeat(32) }, from);
      impostor.send("lobby-state", { forged: true }, from);
    });
    impostor.onPeerJoin((peerId) => {
      impostor.send("key-challenge", { nonce: "2b".repeat(16) }, peerId);
    });
    const joining = joinLobby({
      transport: network.join(),
      code: CODE,
      proofKey: PROOF_KEY,
      name: "Fooled",
      guildTag: null,
      heroRank: 0,
      guildCape: null,
      timeoutMs: 50,
      relayPub: null,
      playerKey: testPlayerKey(),
      cosmetics: testCosmetics,
      claim: () => ({ rating: 800, asOf: 0 }),
    });
    await expect(joining).rejects.toEqual(new LobbyNoAnswerError(50, null));
  });
});

describe("the host removes a member (#2746)", () => {
  it("sends the member off as a leave would, and tells them why", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("Ann");
    const closed: string[] = [];
    guest.connection.onClosed((reason) => closed.push(reason));
    lobby.host.connection.removeMember(guest.connection.selfSessionId);
    await settle();
    expect(closed).toEqual(["removed"]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
  });

  it("refuses a guest's remove as not the host's, and ignores the host's of itself", async () => {
    const lobby = await openLobby();
    const ann = await lobby.join("Ann");
    const bo = await lobby.join("Bo");
    const refused: string[] = [];
    ann.connection.onRefused((reason) => refused.push(reason));
    ann.connection.removeMember(bo.connection.selfSessionId);
    lobby.host.connection.removeMember(lobby.host.connection.selfSessionId);
    await settle();
    expect(refused).toEqual(["not-host"]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Ann", "Bo"]);
  });

  it("removes nobody while the match is on, and tells the host so", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("Ann");
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    const refused: string[] = [];
    lobby.host.connection.onRefused((reason) => refused.push(reason));
    lobby.host.connection.removeMember(guest.connection.selfSessionId);
    await settle();
    expect(refused).toEqual(["in-match"]);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Ann"]);
  });

  it("refuses the removed player's key for as long as the lobby lasts, and no other", async () => {
    const lobby = await openLobby();
    const key = testPlayerKey();
    const guest = await lobby.join("Ann", null, null, null, key);
    lobby.host.connection.removeMember(guest.connection.selfSessionId);
    await settle();
    const again = await lobby.join("Ann", null, null, null, key).catch((error: unknown) => error);
    expect(again).toEqual(new LobbyRefusedError("removed"));
    await lobby.join("Bo");
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Bo"]);
  });
});

describe("a member's profile changed in Options (#3548)", () => {
  const PROFILE = {
    name: "Ann",
    guildTag: "Vb",
    heroRank: 3,
    guildCape: null,
    cosmetics: testCosmetics,
  } as const;

  /** What `who`'s roster says of each member: name and tag. */
  const rosterOf = (who: Member) =>
    who.connection.getSnapshot().players.map(({ name, guildTag }) => ({ name, guildTag }));

  it("shows a guest's new name and tag to every member at once", async () => {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.setProfile(PROFILE);
    await settle();
    for (const who of [lobby.host, guest]) {
      expect(rosterOf(who)).toEqual([
        { name: "Host", guildTag: null },
        { name: "Ann", guildTag: "Vb" },
      ]);
    }
  });

  it("shows the host's own new name to its guests", async () => {
    const { lobby, guest } = await hostAndGuest();
    lobby.host.connection.setProfile({ ...PROFILE, name: "Hoster", guildTag: null });
    await settle();
    expect(playersOf(guest)[0]?.name).toBe("Hoster");
  });

  it("sanitises the name as at a join, and keeps the old one for an empty name", async () => {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.setProfile({ ...PROFILE, name: "A".repeat(200) });
    await settle();
    const long = playersOf(lobby.host)[1]?.name ?? "";
    expect(long.length).toBeLessThan(200);
    expect(long.startsWith("AAA")).toBe(true);
    lobby.lobby.advance(PROFILE_INTERVAL_MS / 1000);
    guest.connection.setProfile({ ...PROFILE, name: "   " });
    await settle();
    expect(playersOf(lobby.host)[1]?.name).toBe(long);
  });

  it("drops a second change within the interval, and takes one after it", async () => {
    const { lobby, guest } = await hostAndGuest();
    guest.connection.setProfile(PROFILE);
    await settle();
    guest.connection.setProfile({ ...PROFILE, name: "Bo" });
    await settle();
    expect(playersOf(lobby.host)[1]?.name).toBe("Ann");
    lobby.lobby.advance(PROFILE_INTERVAL_MS / 1000);
    guest.connection.setProfile({ ...PROFILE, name: "Bo" });
    await settle();
    expect(playersOf(lobby.host)[1]?.name).toBe("Bo");
  });

  it("shows a guest's new cosmetics to every member at once (ADR-0056)", async () => {
    const { lobby, guest } = await hostAndGuest();
    const picked = {
      ids: ["frame-rose"],
      at: 1,
      sig: "11".repeat(64),
    };
    guest.connection.setProfile({ ...PROFILE, cosmetics: picked });
    await settle();
    for (const who of [lobby.host, guest]) {
      expect(who.connection.getSnapshot().players[1]?.cosmetics).toEqual(picked);
    }
  });

  it("leaves a running match's seat with the name and cosmetics it started with", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join("Ann", "Vb");
    await seat([lobby.host, guest], [0, 1]);
    await start(lobby);
    guest.connection.setProfile({
      ...PROFILE,
      name: "Bo",
      guildTag: null,
      cosmetics: { ...testCosmetics, at: 1 },
    });
    await settle();
    const seated = lobby.matches[0]?.plan.seats.get(guest.transport.selfId);
    expect(seated?.name).toBe("Ann");
    expect(seated?.guildTag).toBe("Vb");
    expect(seated?.bot === false ? seated.cosmetics : undefined).toEqual(testCosmetics);
    expect(playersOf(lobby.host)[1]?.name).toBe("Bo");
  });
});
