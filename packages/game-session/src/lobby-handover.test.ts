import type { WireLobbyHandover } from "@vibewars/game-protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HEIR_GRACE_MS, LobbyNoAnswerError, LobbyRefusedError } from "./lobby-client.js";
import {
  CODE,
  openLobby,
  playersOf,
  seat,
  start,
  type Member,
  type TestLobby,
} from "./lobby-harness.test-support.js";
import { HANDOVER_WAIT_MS, handoverSuccessor } from "./lobby-host.js";
import { settle, starterBuild, until } from "./match-harness.test-support.js";
import { testPlayerKey, verifyTestHostProof } from "./player-key.test-support.js";
import type { VerifyTicketSig } from "./queue-admission.js";

/**
 * A party host leaving hands its lobby over (#4753, ADR-0064): each
 * member is told `lobby-heir` ahead, the next human the lobby on a
 * fresh key, the rest that key and its host's player key; on the host's
 * `host-left` they go, or on its leaving the room without a word once it
 * has not come back within `HEIR_GRACE_MS` (#4803). A lobby
 * searching, in a match or in its Team Lobby just closes.
 */

const NEW_CODE = "hAnDeDoVeRr0123456789_-AbCdEfGhIjKlMnOpQrSw"; // pragma: allowlist secret

/** What `who` is told as the host leaves: handovers and moves, in order. */
function heardBy(who: Member): string[] {
  const heard: string[] = [];
  who.connection.onHandover((handover) => heard.push(`handover ${handover.code}`));
  who.connection.onMove((code) => heard.push(`move ${code}`));
  return heard;
}

/** Each handover `who` is handed. */
function handoversTo(who: Member): WireLobbyHandover[] {
  const got: WireLobbyHandover[] = [];
  who.connection.onHandover((handover) => got.push(handover));
  return got;
}

/** A Team Arena party that may queue, with `guests` in it, in its Team Lobby's vote (#4812). */
async function voting(guests: readonly string[]): Promise<{ lobby: TestLobby; members: Member[] }> {
  const hex = (bytes: Uint8Array): string =>
    Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const verifyTicketSig: VerifyTicketSig = (ticketId, digest, sig) =>
    sig === `${hex(digest)}${ticketId}`;
  const run = await party(guests, {
    teamLobby: true,
    matchmaking: { roomId: "c".repeat(64), verifyTicketSig, newNonce: () => "d".repeat(64) },
  });
  run.lobby.host.connection.selectMode("team-arena");
  run.lobby.host.connection.chooseTeam(0);
  run.members.forEach((who, i) => {
    who.connection.chooseTeam(i % 2 === 0 ? 1 : 0);
  });
  await settle();
  run.lobby.host.connection.findMatch(null, false);
  await settle();
  return run;
}

/** A party lobby that hands over on `NEW_CODE`, with `guests` in it. */
async function party(
  guests: readonly string[],
  options: Parameters<typeof openLobby>[0] = {},
): Promise<{ lobby: TestLobby; members: Member[] }> {
  const lobby = await openLobby({ newCode: () => NEW_CODE, ...options });
  const members: Member[] = [];
  for (const name of guests) {
    members.push(await lobby.join(name));
  }
  await settle();
  return { lobby, members };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("the party host leaving (#4753)", () => {
  it("hands the lobby to the first other human, and sends the rest after it", async () => {
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    lobby.host.connection.selectMode("hosted-game");
    lobby.host.connection.selectTeamSize(2);
    lobby.host.connection.selectMap("other-arena");
    await seat([lobby.host, ann, bo], [0, 1, null]);
    const handed = handoversTo(ann);
    const annHeard = heardBy(ann);
    const boHeard = heardBy(bo);
    const hostHeard = heardBy(lobby.host);

    await lobby.lobby.close();
    await settle();

    expect(annHeard).toEqual([`handover ${NEW_CODE}`]);
    expect(boHeard).toEqual([`move ${NEW_CODE}`]);
    expect(hostHeard).toEqual([]);
    const annKey = ann.connection.getSnapshot().players.find(({ name }) => name === "Ann");
    const boKey = bo.connection.getSnapshot().players.find(({ name }) => name === "Bo");
    expect(handed).toEqual([
      {
        code: NEW_CODE,
        mode: "hosted-game",
        mapId: "other-arena",
        teamSize: 2,
        open: true,
        // Not the host leaving.
        teams: [
          { playerPubkey: annKey?.playerPubkey, team: 1 },
          { playerPubkey: boKey?.playerPubkey, team: null },
        ],
        removedKeys: [],
      },
    ]);
  });

  it("carries the keys the host removed", async () => {
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    const removed = bo.connection.getSnapshot().players.find(({ name }) => name === "Bo");
    lobby.host.connection.removeMember(bo.connection.selfSessionId);
    await settle();
    const handed = handoversTo(ann);
    await lobby.lobby.close();
    await settle();
    expect(handed.map(({ removedKeys }) => removedKeys)).toEqual([[removed?.playerPubkey]]);
  });

  it("closes a lobby with no other human, as before, telling nobody to go anywhere", async () => {
    const { lobby } = await party([]);
    const hostHeard = heardBy(lobby.host);
    const closed: string[] = [];
    lobby.host.connection.onClosed((reason) => closed.push(reason));
    await lobby.lobby.close();
    await settle();
    expect(hostHeard).toEqual([]);
    expect(closed).toEqual(["host-left"]);
  });

  it("hands nothing over while a match is on", async () => {
    const { lobby, members } = await party(["Ann"]);
    const [ann] = members as [Member];
    await seat([lobby.host, ann], [0, 1]);
    await start(lobby);
    const annHeard = heardBy(ann);
    await lobby.lobby.close();
    await settle();
    expect(annHeard).toEqual([]);
  });

  it("hands nothing over in a Hosted Game's Team Lobby", async () => {
    const { lobby, members } = await party(["Ann"], { teamLobby: true });
    const [ann] = members as [Member];
    lobby.host.connection.selectMode("hosted-game");
    await seat([lobby.host, ann], [0, 1]);
    lobby.host.connection.startMatch();
    await settle();
    expect(ann.connection.getSnapshot().phase).toBe("team-lobby");
    const annHeard = heardBy(ann);
    await lobby.lobby.close();
    await settle();
    expect(annHeard).toEqual([]);
  });

  it("hands a team mode's party over in its vote, its picks dropped, after the grace (#4812)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const { lobby, members } = await voting(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    const build = starterBuild("Warrior/Monk");
    ann.connection.propose([build, build, build, build]);
    await settle();
    const handed = handoversTo(ann);
    const boHeard = heardBy(bo);

    // Its connection gone with nothing said.
    await lobby.room.leave();
    await settle();
    vi.advanceTimersByTime(HEIR_GRACE_MS);
    await settle();

    expect(boHeard).toEqual([`move ${NEW_CODE}`]);
    expect(handed.map(({ mode, teamSize }) => [mode, teamSize])).toEqual([["team-arena", 4]]);
    // The successor's lobby waits, as any handed over: its client opens a fresh vote.
    vi.useRealTimers();
    const [handover] = handed as [WireLobbyHandover];
    const next = await openLobby({ handover: { ...handover, code: CODE } });
    const shown = next.host.connection.getSnapshot();
    expect([shown.phase, shown.mode, shown.teamLobby]).toEqual(["waiting", "team-arena", null]);
  });

  it("hands nothing over once a team mode's party claims seats (#4812)", async () => {
    const { lobby, members } = await voting(["Ann"]);
    const [ann] = members as [Member];
    for (const who of [lobby.host, ann]) {
      who.connection.vote(null);
      await settle();
    }
    expect(ann.connection.getSnapshot().teamLobby?.stage).toBe("claim");
    const annHeard = heardBy(ann);
    await lobby.lobby.close();
    await settle();
    expect(annHeard).toEqual([]);
  });

  it("hands nothing over while the party searches", async () => {
    const { lobby, members } = await voting(["Ann"]);
    const [ann] = members as [Member];
    for (const who of [lobby.host, ann]) {
      who.connection.vote(null);
      await settle();
    }
    for (const who of [lobby.host, ann]) {
      const claims = who.connection.getSnapshot().teamLobby?.sides[0]?.claims ?? [];
      who.connection.claim(claims.indexOf(null));
      await settle();
    }
    for (let i = 0; i < 5; i += 1) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      });
      await settle();
    }
    expect(ann.connection.getSnapshot().phase).toBe("queued");
    const annHeard = heardBy(ann);
    await lobby.lobby.close();
    await settle();
    expect(annHeard).toEqual([]);
  });

  it("sends its members where to go before it leaves, for a page closed without a word", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    await seat([lobby.host, ann, bo], [0, 1, null]);
    const handed = handoversTo(ann);
    const annHeard = heardBy(ann);
    const boHeard = heardBy(bo);
    const closed: string[] = [];
    for (const { connection } of [ann, bo]) {
      connection.onClosed((reason) => closed.push(reason));
    }

    // Its room gone with nothing said, as a closed page's last frames
    // over a relay are lost.
    await lobby.room.leave();
    await settle();
    // Not before the grace (#4803): it may only have blipped.
    vi.advanceTimersByTime(HEIR_GRACE_MS - 1);
    expect([annHeard, boHeard, closed]).toEqual([[], [], []]);
    vi.advanceTimersByTime(1);
    await settle();

    expect(annHeard).toEqual([`handover ${NEW_CODE}`]);
    expect(boHeard).toEqual([`move ${NEW_CODE}`]);
    expect(handed.map(({ teams }) => teams.map(({ team }) => team))).toEqual([[1, null]]);
    expect(closed).toEqual(["host-left", "host-left"]);
  });

  it("names its successor's player key to the rest, to join under alone", async () => {
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    const successors: (string | null)[] = [];
    bo.connection.onMove((_, successor) => successors.push(successor));
    await lobby.lobby.close();
    await settle();
    const annKey = ann.connection.getSnapshot().players.find(({ name }) => name === "Ann");
    expect(successors).toEqual([annKey?.playerPubkey]);
  });

  it("tells its members of no handover once its match is on, so they wait for it", async () => {
    const { lobby, members } = await party(["Ann"]);
    const [ann] = members as [Member];
    await seat([lobby.host, ann], [0, 1]);
    await start(lobby);
    const annHeard = heardBy(ann);
    const closed: string[] = [];
    ann.connection.onClosed((reason) => closed.push(reason));
    await lobby.room.leave();
    await settle();
    expect(annHeard).toEqual([]);
    expect(closed).toEqual([]);
  });

  it("goes to the first member not away, or the first if every one is", () => {
    const player = (name: string, isHost: boolean, bot: boolean, away: boolean) => ({
      name,
      isHost,
      bot,
      away,
    });
    const host = player("Host", true, false, false);
    const bot = player("Bot", false, true, false);
    const ann = player("Ann", false, false, true);
    const bo = player("Bo", false, false, false);
    expect(handoverSuccessor([host, bot, ann, bo])?.name).toBe("Bo");
    expect(handoverSuccessor([host, bot, ann])?.name).toBe("Ann");
    expect(handoverSuccessor([host, bot])).toBeUndefined();
  });
});

/**
 * A host gone without a word is waited for (#4803, Q291): back within
 * `HEIR_GRACE_MS` it keeps its party, later and its members go where it
 * said, as a late timer would find it.
 */
describe("the party host's connection dropping (#4803)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  });

  /** A seated party of Ann and Bo, its host cut off from both. */
  async function dropped() {
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    await seat([lobby.host, ann, bo], [0, 1, null]);
    const heard = [heardBy(ann), heardBy(bo)];
    const closed: string[] = [];
    for (const { connection } of [ann, bo]) {
      connection.onClosed((reason) => closed.push(reason));
    }
    for (const { transport } of [ann, bo]) {
      lobby.network.partition(lobby.room.selfId, transport.selfId);
    }
    await settle();
    return { lobby, ann, bo, heard, closed };
  }

  it("keeps the party when the host is back within the grace", async () => {
    const { lobby, ann, bo, heard, closed } = await dropped();

    vi.advanceTimersByTime(HEIR_GRACE_MS - 1000);
    // Changed while they cannot hear it, and heard once they are back.
    lobby.host.connection.selectMode("hosted-game");
    lobby.host.connection.selectMap("other-arena");
    lobby.network.heal();
    // Both back before the grace would have run out for either.
    await until(() =>
      [ann, bo].every(({ connection }) => connection.getSnapshot().mapId === "other-arena"),
    );
    vi.advanceTimersByTime(HEIR_GRACE_MS);
    await settle();

    expect(heard).toEqual([[], []]);
    expect(closed).toEqual([]);
  });

  it("hands over once the grace runs out", async () => {
    const { heard, closed } = await dropped();

    vi.advanceTimersByTime(HEIR_GRACE_MS - 1);
    expect(closed).toEqual([]);
    vi.advanceTimersByTime(1);
    await settle();

    expect(heard).toEqual([[`handover ${NEW_CODE}`], [`move ${NEW_CODE}`]]);
    expect(closed).toEqual(["host-left", "host-left"]);
  });

  it("hands over when the host is back only after the grace, as a late timer would find it", async () => {
    const { lobby, heard, closed } = await dropped();

    vi.setSystemTime(Date.now() + HEIR_GRACE_MS + 1000);
    lobby.network.heal();
    await until(() => closed.length === 2);

    expect(heard).toEqual([[`handover ${NEW_CODE}`], [`move ${NEW_CODE}`]]);
    expect(closed).toEqual(["host-left", "host-left"]);
  });

  it("hands over at once when the host leaves on purpose", async () => {
    const { lobby, members } = await party(["Ann", "Bo"]);
    const [ann, bo] = members as [Member, Member];
    await seat([lobby.host, ann, bo], [0, 1, null]);
    const heard = [heardBy(ann), heardBy(bo)];

    await lobby.lobby.close();
    await settle();

    expect(heard).toEqual([[`handover ${NEW_CODE}`], [`move ${NEW_CODE}`]]);
  });
});

describe("a handed-over lobby (#4753)", () => {
  /** A seed for the test lobby, closed, carrying `teams` and refusing `removedKeys`. */
  const seed = (
    teams: WireLobbyHandover["teams"],
    removedKeys: readonly string[],
    open = false,
  ): WireLobbyHandover => ({
    code: CODE,
    mode: "hosted-game",
    mapId: "other-arena",
    teamSize: 2,
    open,
    teams,
    removedKeys,
  });

  it("takes the old lobby's settings", async () => {
    const lobby = await openLobby({ handover: seed([], []), open: false });
    const shown = lobby.host.connection.getSnapshot();
    expect([shown.mode, shown.mapId, shown.teamSize, shown.open]).toEqual([
      "hosted-game",
      "other-arena",
      2,
      false,
    ]);
  });

  it("lets a carried member in while closed, on its team, and nobody else", async () => {
    const key = testPlayerKey();
    const lobby = await openLobby({
      handover: seed([{ playerPubkey: key.pubkey, team: 1 }], []),
      open: false,
    });
    await lobby.join("Ann", null, null, null, key);
    await settle();
    expect(playersOf(lobby.host)).toEqual([
      { name: "Host", team: null, ready: false },
      { name: "Ann", team: 1, ready: false },
    ]);
    const stranger = await lobby.join("Bo").catch((error: unknown) => error);
    expect(stranger).toEqual(new LobbyRefusedError("closed"));
  });

  it("refuses a key the old host removed", async () => {
    const key = testPlayerKey();
    const lobby = await openLobby({ handover: seed([], [key.pubkey], true) });
    const again = await lobby.join("Ann", null, null, null, key).catch((error: unknown) => error);
    expect(again).toEqual(new LobbyRefusedError("removed"));
  });

  it("proves its host's key to a follower, who joins under no other (#4753)", async () => {
    const hostKey = testPlayerKey();
    const lobby = await openLobby({ handover: seed([], [], true), hostKey });
    const under = (pubkey: string) => ({ pubkey, verify: verifyTestHostProof });
    const join = (name: string, pubkey: string) =>
      lobby.join(name, null, null, null, undefined, undefined, undefined, under(pubkey));
    await join("Ann", hostKey.pubkey);
    await settle();
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Ann"]);
    // Another member hosting the key first: no proof of the successor's, no join.
    const taken = await join("Bo", testPlayerKey().pubkey).catch((error: unknown) => error);
    expect(taken).toBeInstanceOf(LobbyNoAnswerError);
    expect(playersOf(lobby.host).map(({ name }) => name)).toEqual(["Host", "Ann"]);
  });

  it("stops waiting for its carried members after a while", async () => {
    const key = testPlayerKey();
    const lobby = await openLobby({
      handover: seed([{ playerPubkey: key.pubkey, team: 0 }], []),
      open: false,
    });
    const reaches: number[] = [];
    lobby.lobby.onReach((reach) => reaches.push(reach.guests));
    await lobby.step(HANDOVER_WAIT_MS / 1000 + 1);
    expect(reaches).toEqual([1, 0]);
    const late = await lobby.join("Ann", null, null, null, key).catch((error: unknown) => error);
    expect(late).toEqual(new LobbyRefusedError("closed"));
  });
});
