import { PROTOCOL_VERSION, type JsonValue } from "@vibewars/game-protocol";
import { MESSAGE_BURST, MESSAGES_PER_SECOND } from "./intent-budget.js";
import { describe, expect, it } from "vitest";

import {
  openLobby,
  playersOf,
  provenPeer,
  WIRE_PLAYER_KEY,
  seat,
  start,
  type TestLobby,
} from "./lobby-harness.test-support.js";
import { settle } from "./match-harness.test-support.js";
import { RECONNECT_WINDOW_SECONDS } from "./match-host.js";
import { testCosmetics, testPlayerKey } from "./player-key.test-support.js";
import type { Transport } from "./transport.js";

/**
 * A hostile peer against the lobby host (#379), ported from the lobby
 * parts of the server's `apps/server/src/fuzz.test.ts`, and the cases
 * only P2P has: anyone in the room can send anything, to anyone,
 * claiming nothing but its own peer id.
 */

/** Values chosen to break naive parsers. */
const HOSTILE: JsonValue[] = [
  null,
  0,
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.MAX_SAFE_INTEGER,
  "",
  "0",
  "\u0000",
  "x".repeat(500),
  true,
  [],
  [1, 2, 3],
  {},
  { kind: "choose-team" },
  { kind: "choose-team", team: "1" },
  { kind: "choose-team", team: 2 },
  { kind: "ready" },
  { kind: "ready", ready: "true" },
  { kind: "select-map" },
  { kind: "select-map", mapId: 7 },
  { kind: "select-map", mapId: "x".repeat(500) },
  { kind: "start", extra: { deeply: { nested: "junk" } } },
  { kind: "__proto__" },
  { kind: "constructor" },
  { protocolVersion: 42, name: "x" },
  { protocolVersion: "x".repeat(500), name: "x" },
];

/**
 * A peer in the room that holds the key (#1681) but has not joined the
 * lobby, and speaks the wire by hand.
 */
async function stranger(lobby: TestLobby): Promise<Transport> {
  const transport = await provenPeer(lobby);
  await settle();
  return transport;
}

/** A coded lobby's join as `name`, carrying `rejoinToken` (#2157). */
const joinAs = (name: string, rejoinToken: string | null) => ({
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

/**
 * A guest joined by hand, then dropped from the room: away, its seat held
 * (#1764). Its id, the token the host gave it, and every lobby-state the
 * room was told while it was in, seen by a bystander.
 */
async function droppedGuest(
  lobby: TestLobby,
): Promise<{ id: string; token: string | undefined; states: unknown[] }> {
  const guest = await stranger(lobby);
  const bystander = await lobby.join("Bystander");
  const states: unknown[] = [];
  bystander.transport.on("lobby-state", (data) => states.push(data));
  guest.on("lobby-state", (data) => states.push(data));
  let token: string | undefined;
  guest.on("lobby-seat", (data) => {
    token = (data as { rejoinToken?: string }).rejoinToken;
  });
  guest.send("lobby-join", joinAs("Guest", null), "host");
  await settle();
  const id = guest.selfId;
  await guest.leave();
  await settle();
  return { id, token, states };
}

/** The guest's row as the host has it: name, team, ready, away. */
const guestRow = (lobby: TestLobby) =>
  lobby.host.connection
    .getSnapshot()
    .players.filter(({ name }) => name !== "Host" && name !== "Bystander")
    .map(({ name, team, ready, away }) => [name, team, ready, away]);

describe("lobby host against hostile peers", () => {
  it("ignores every hostile lobby message and keeps the lobby healthy", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    for (const value of HOSTILE) {
      guest.transport.send("lobby-cmd", value, "host");
      guest.transport.send("lobby-join", value, "host");
    }
    await settle();
    // Nothing hostile put anyone on a team, marked them ready, changed the
    // map or started a match.
    expect(playersOf(lobby.host)).toEqual([
      { name: "Host", team: null, ready: false },
      { name: "Guest", team: null, ready: false },
    ]);
    expect(lobby.host.connection.getSnapshot().mapId).toBe("test-arena");
    expect(lobby.host.connection.getSnapshot().phase).toBe("waiting");
    // And it still listens.
    guest.connection.chooseTeam(1);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBe(1);
  });

  it("acts on nothing a peer says before its lobby-join", async () => {
    const lobby = await openLobby();
    const peer = await stranger(lobby);
    peer.send("lobby-cmd", { kind: "choose-team", team: 0 }, "host");
    peer.send("lobby-cmd", { kind: "ready", ready: true }, "host");
    peer.send("lobby-cmd", { kind: "start" }, "host");
    await settle();
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host"]);
    expect(lobby.matches).toHaveLength(0);
  });

  it("takes no lobby state from a peer other than the host", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    const peer = await stranger(lobby);
    // A state on the wire, so without what only a connection keeps (#1811).
    const {
      proposalBuilds: _kept,
      proposalNames: _named,
      ...state
    } = guest.connection.getSnapshot();
    const forged = {
      ...structuredClone(state),
      hostId: peer.selfId,
      phase: "in-match",
      players: [{ id: guest.transport.selfId, name: "Owned", team: 0, ready: true, isHost: true }],
      matchId: "match-1",
    };
    peer.send("lobby-state", forged, guest.transport.selfId);
    // Claiming to be the host does not make it so either.
    peer.send("lobby-state", { ...forged, hostId: "host" }, guest.transport.selfId);
    peer.send(
      "match-start",
      { mapId: "test-arena", matchId: "match-1", teamPlanRejected: false },
      guest.transport.selfId,
    );
    peer.send("lobby-note", { kind: "refused", reason: "host-left" }, guest.transport.selfId);
    await settle();
    expect(guest.connection.getSnapshot().phase).toBe("waiting");
    expect(playersOf(guest).map(({ name }) => name)).toEqual(["Host", "Guest"]);
    expect(guest.starts).toEqual([]);
  });

  it("lets a member's lobby-cmd name no one but itself", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    // A command carries no player id: what it changes is its sender.
    guest.transport.send(
      "lobby-cmd",
      { kind: "choose-team", team: 1, id: lobby.host.transport.selfId },
      "host",
    );
    await settle();
    expect(playersOf(lobby.host).map(({ team }) => team)).toEqual([null, 1]);
  });

  it("ignores a member's commands over its budget, then listens again", async () => {
    const lobby = await openLobby();
    const flooder = await lobby.join("Flooder");
    // Each one a change, so each would cost everyone a state.
    for (let i = 0; i < MESSAGE_BURST + 100; i += 1) {
      flooder.connection.chooseTeam(i % 2 === 0 ? 0 : 1);
    }
    await settle();
    // The burst was spent on its join, which goes once, to the host alone
    // once it proved the key (#1681), its player-key proof (#2706), its
    // `lobby-seat-ack` (#5804), and the first MESSAGE_BURST - 3; the rest were dropped.
    expect(playersOf(lobby.host)[1]?.team).toBe(MESSAGE_BURST % 2 === 0 ? 0 : 1);
    flooder.connection.chooseTeam(null);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).not.toBeNull();
    await lobby.step(2 / MESSAGES_PER_SECOND);
    flooder.connection.chooseTeam(null);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBeNull();
  });

  it("does not refill a peer's budget for joining again under the same id", async () => {
    const lobby = await openLobby();
    const flooder = await lobby.join("Flooder");
    for (let i = 0; i < MESSAGE_BURST; i += 1) {
      flooder.connection.setReady(false);
    }
    await settle();
    flooder.transport.send("lobby-join", { protocolVersion: "x", name: "Again" }, "host");
    flooder.connection.chooseTeam(0);
    await settle();
    expect(playersOf(lobby.host)[1]?.team).toBeNull();
  });

  it("re-seats a dropped guest only for its token, never for its peer id alone (#2157)", async () => {
    const lobby = await openLobby();
    const { id, token, states } = await droppedGuest(lobby);
    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect(guestRow(lobby)).toEqual([["Guest", null, false, true]]);

    // Another peer that saw the guest's id in the room takes it.
    const impostor = await provenPeer(lobby, id);
    await settle();
    const told: string[] = [];
    for (const channel of ["lobby-state", "lobby-note", "lobby-seat"] as const) {
      impostor.on(channel, () => told.push(channel));
    }
    for (const wrong of [null, "0f".repeat(16)]) {
      impostor.send("lobby-join", joinAs("Thief", wrong), "host");
      await settle();
    }
    // The seat stays away and as it was, and nothing says it exists.
    expect(guestRow(lobby)).toEqual([["Guest", null, false, true]]);
    expect(told).toEqual([]);

    // The guest itself, back with its token, has its seat again.
    impostor.send("lobby-join", joinAs("Guest", token ?? null), "host");
    await settle();
    expect(guestRow(lobby)).toEqual([["Guest", null, false, false]]);
    // No state the room was told ever carried a token.
    expect(JSON.stringify(states)).not.toContain(token);
  });

  it("spends the token on each return: only the newest takes the seat back (#5804)", async () => {
    const lobby = await openLobby();
    const { token: first } = await droppedGuest(lobby);
    const page = await provenPeer(lobby);
    const given: unknown[] = [];
    page.on("lobby-seat", (data) => given.push(data));
    await settle();
    page.send("lobby-join", joinAs("Guest", first ?? null), "host");
    await settle();
    expect(given).toHaveLength(1);
    const second = (given[0] as { rejoinToken: string }).rejoinToken;
    expect(second).toMatch(/^[0-9a-f]{32}$/);
    expect(second).not.toBe(first);
    page.send("lobby-seat-ack", { rejoinToken: second }, "host");
    await settle();
    await page.leave();
    await settle();
    expect(guestRow(lobby)).toEqual([["Guest", null, false, true]]);

    // The spent token names no seat, even with the guest's own key and id.
    const replayer = await provenPeer(lobby, page.selfId);
    const told: string[] = [];
    for (const channel of ["lobby-state", "lobby-note", "lobby-seat"] as const) {
      replayer.on(channel, () => told.push(channel));
    }
    await settle();
    replayer.send("lobby-join", joinAs("Guest", first ?? null), "host");
    await settle();
    expect(told).toEqual([]);
    expect(guestRow(lobby)).toEqual([["Guest", null, false, true]]);

    const back = await provenPeer(lobby);
    await settle();
    back.send("lobby-join", joinAs("Guest", second), "host");
    await settle();
    expect(guestRow(lobby)).toEqual([["Guest", null, false, false]]);
  });

  it("keeps the seat for a page that goes before its new token reached it (#5874, #5804)", async () => {
    const lobby = await openLobby();
    const { token: first } = await droppedGuest(lobby);
    /** A page back with `token`: itself, and the token it was given for the next. */
    const back = async (token: string) => {
      const page = await provenPeer(lobby);
      let given = "";
      page.on("lobby-seat", (data) => {
        given = (data as { rejoinToken: string }).rejoinToken;
      });
      await settle();
      page.send("lobby-join", joinAs("Guest", token), "host");
      await settle();
      return { page, given };
    };
    const seated = [["Guest", null, false, false]];
    const held = [["Guest", null, false, true]];

    // Twice in a row, neither page acking: the first token keeps opening the seat.
    for (let reload = 0; reload < 2; reload += 1) {
      const { page } = await back(first ?? "");
      expect(guestRow(lobby)).toEqual(seated);
      // An ack of any other token ends nothing.
      page.send("lobby-seat-ack", { rejoinToken: "0f".repeat(16) }, "host");
      page.send("lobby-seat-ack", { rejoinToken: first ?? "" }, "host");
      await settle();
      await page.leave();
      await settle();
      expect(guestRow(lobby)).toEqual(held);
    }

    // A return with the newest, unacked, ends the one before it.
    const third = await back(first ?? "");
    await third.page.leave();
    await settle();
    const fourth = await back(third.given);
    expect(guestRow(lobby)).toEqual(seated);
    await fourth.page.leave();
    await settle();
    await back(first ?? "");
    expect(guestRow(lobby)).toEqual([...held, ["Guest", null, false, false]]);
  });

  it("re-seats a dropped guest under a new peer id for its token and key, telling a wrong one nothing (#4110)", async () => {
    const lobby = await openLobby();
    const { id, token } = await droppedGuest(lobby);

    // A reloaded page is a new peer: a wrong token, or the right one under
    // another key, takes nothing, and is answered as a join with no token.
    const otherKey = testPlayerKey();
    const prober = await provenPeer(lobby, undefined, otherKey);
    const guesser = await provenPeer(lobby);
    const page = await provenPeer(lobby);
    await settle();
    prober.send(
      "lobby-join",
      { ...joinAs("Thief", token ?? null), playerPubkey: otherKey.pubkey },
      "host",
    );
    guesser.send("lobby-join", joinAs("Guesser", "0f".repeat(16)), "host");
    await settle();
    expect(guestRow(lobby)).toContainEqual(["Guest", null, false, true]);
    expect(lobby.host.connection.getSnapshot().players.map((p) => p.sessionId)).toContain(id);

    // With both, the page has the seat, in its place, under its own id.
    page.send("lobby-join", joinAs("Guest", token ?? null), "host");
    await settle();
    expect(guestRow(lobby)).toContainEqual(["Guest", null, false, false]);
    const ids = lobby.host.connection.getSnapshot().players.map((player) => player.sessionId);
    expect(ids).toContain(page.selfId);
    expect(ids).not.toContain(id);
  });

  it("seats a guest back too late for its hold as a fresh join, as before #4110", async () => {
    const lobby = await openLobby();
    const { id, token } = await droppedGuest(lobby);
    await lobby.step(RECONNECT_WINDOW_SECONDS + 1);
    expect(guestRow(lobby)).toEqual([]);

    // Its seat is gone, and its token with it: still, it is let in.
    const back = await provenPeer(lobby);
    back.send("lobby-join", joinAs("Guest", token ?? null), "host");
    await settle();
    expect(guestRow(lobby)).toEqual([["Guest", null, false, false]]);
    const ids = lobby.host.connection.getSnapshot().players.map((player) => player.sessionId);
    expect(ids).toContain(back.selfId);
    expect(ids).not.toContain(id);
  });

  it("ignores a hello for its match from a member it did not seat, and the match plays on", async () => {
    const lobby = await openLobby();
    const guest = await lobby.join();
    await seat([lobby.host, guest], [0, null]);
    await start(lobby);
    guest.transport.send("hello", { junk: true }, "host");
    await lobby.step(0.1);
    expect(lobby.matches[0]?.host.phase).toBe("active");
  });
});
