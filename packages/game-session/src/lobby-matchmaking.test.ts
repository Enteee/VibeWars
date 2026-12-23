import { ELITE_ZAISHEN_MAP, pickStarterTeam } from "@vibewars/game-core";
import { type LobbyMode, type WirePartyFormed } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { openLobby, type Member, type TestLobby } from "./lobby-harness.test-support.js";
import type { MatchPlan } from "./lobby-host.js";
import type { MatchHost } from "./match-host.js";
import { PARTY_CONSENT_MS, WARMUP_AFTER_MS, WARMUP_GAP_MS } from "./lobby-host.js";
import { settle, starterBuild } from "./match-harness.test-support.js";
import { admissionDigest, partyGroupId, type VerifyTicketSig } from "./queue-admission.js";
import type { TicketKey } from "./queue-client.js";

/**
 * A party lobby's matchmaking (#1766, ADR-0042): Find a match runs the
 * party's one-sided Team Lobby, then queues it under a fresh nonce, and
 * a party of more than one gathers each member's key and consent.
 * Signatures are a stand-in, the digest and the key side by side: what
 * is under test is that each side signs and checks the right digest.
 */

const ROOM_ID = "c".repeat(64);
const NONCE = "d".repeat(64);
const [GUEST_KEY, HOST_KEY] = ["1", "9"].map((digit) => digit.repeat(64)) as [string, string];

const hex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

function keyOf(ticketId: string): TicketKey {
  return { ticketId, sign: (digest) => `${hex(digest)}${ticketId}` };
}

const verifyTicketSig: VerifyTicketSig = (ticketId, digest, sig) =>
  sig === `${hex(digest)}${ticketId}`;

/** Let the hashing land: `crypto.subtle` answers outside the microtask queue. */
async function landed(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    await settle();
  }
}

/**
 * A party lobby of `mode`, Team Arena's by default, of the host and
 * `guests`; its matches `match`, or each a fresh one `match` makes.
 */
async function partyLobby(
  guests: readonly string[],
  mode: LobbyMode = "team-arena",
  match?: FakeMatch | (() => FakeMatch),
): Promise<{ lobby: TestLobby; party: Member[] }> {
  const next = typeof match === "function" ? match : () => match;
  const lobby = await openLobby({
    ...(match === undefined ? {} : { startMatch: () => next() as unknown as MatchHost }),
    teamLobby: true,
    matchmaking: { roomId: ROOM_ID, verifyTicketSig, newNonce: () => NONCE },
  });
  const party = [lobby.host];
  for (const name of guests) {
    party.push(await lobby.join(name));
  }
  lobby.host.connection.selectMode(mode);
  party.forEach((who, i) => {
    who.connection.chooseTeam(i % 2 === 0 ? 0 : 1);
  });
  await settle();
  return { lobby, party };
}

interface FakeMatch {
  readonly phase: "active" | "finished";
  readonly winningTeam: 0 | 1 | null;
  /** Still sending its end, until a test says otherwise. */
  draining: boolean;
  /** Every human gone from it, when a test says (#4480). */
  noHumans: boolean;
  /** How it was let go: retired to drain, or closed as `close` does. */
  readonly retired: boolean;
  readonly closed: boolean;
  advance(): void;
  retire(): void;
  close(): Promise<void>;
  finish(winningTeam: 0 | 1): void;
}

/** A match that ends when a test says. */
function fakeMatch(): FakeMatch {
  let phase: "active" | "finished" = "active";
  let winner: 0 | 1 | null = null;
  let retired = false;
  let closed = false;
  return {
    get phase() {
      return phase;
    },
    get winningTeam() {
      return winner;
    },
    draining: false,
    noHumans: false,
    get retired() {
      return retired;
    },
    get closed() {
      return closed;
    },
    advance: () => undefined,
    retire: () => {
      retired = true;
    },
    close: () => {
      closed = true;
      return Promise.resolve();
    },
    finish(winningTeam) {
      phase = "finished";
      winner = winningTeam;
    },
  };
}

/** A Heroes' Ascent party, through its Elite Zaishen Battle (#2692) and queued at round 0. */
async function ascentQueued(guests: readonly string[]): Promise<{
  lobby: TestLobby;
  party: Member[];
}> {
  const match = fakeMatch();
  const run = await partyLobby(guests, "heroes-ascent", match);
  await queue(run.lobby, run.party, 0);
  match.finish(0);
  await run.lobby.step(1);
  run.lobby.host.connection.findMatch(0, false);
  await landed();
  return run;
}

/**
 * Find a match, at `ascentRound` in Heroes' Ascent, and see the Team
 * Lobby through, which has no clock (#4447): each of `party` who has not
 * voted votes for a preset team, then each without a seat takes the first
 * free one.
 */
async function queue(
  lobby: TestLobby,
  party: readonly Member[],
  ascentRound: number | null = null,
): Promise<void> {
  lobby.host.connection.findMatch(ascentRound, false);
  await settle();
  for (const who of party) {
    const id = who.transport.selfId;
    const shown = who.connection.getSnapshot().teamLobby;
    const side = shown?.sides[0];
    const voted =
      side?.presetVoterIds.includes(id) === true ||
      side?.proposals.some(({ voterIds }) => voterIds.includes(id)) === true;
    if (shown?.stage === "vote" && side !== undefined && side !== null && !voted) {
      who.connection.vote(null);
      await settle();
    }
  }
  for (const who of party) {
    const id = who.transport.selfId;
    const shown = who.connection.getSnapshot().teamLobby;
    const claims = shown?.sides[0]?.claims ?? [];
    const free = claims.indexOf(null);
    if (shown?.stage === "claim" && !claims.includes(id) && free >= 0) {
      who.connection.claim(free);
      await settle();
    }
  }
  await landed();
}

/** The host and Ann, queued in Team Arena with both keys sent, so the party stays queued. */
async function keyedPair(match?: () => FakeMatch): Promise<{ lobby: TestLobby; party: Member[] }> {
  const run = await partyLobby(["Ann"], "team-arena", match);
  const [host, ann] = run.party as [Member, Member];
  await queue(run.lobby, run.party);
  ann.connection.queueParty(keyOf(GUEST_KEY));
  host.connection.queueParty(keyOf(HOST_KEY));
  await landed();
  return run;
}

/** Every answer `who` gets to its key, as it gets them. */
function answers(who: Member): (WirePartyFormed | null)[] {
  const got: (WirePartyFormed | null)[] = [];
  who.connection.onParty((party) => got.push(party));
  return got;
}

const phaseOf = (who: Member) => who.connection.getSnapshot().phase;

describe("a party lobby's matchmaking (#1766)", () => {
  it("runs the Team Lobby for the party's one side of the mode's size, every human on it", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    lobby.host.connection.findMatch(null, false);
    await settle();

    for (const who of party) {
      const shown = who.connection.getSnapshot();
      expect(shown.phase).toBe("team-lobby");
      expect(shown.teamLobby?.sides[0]?.size).toBe(4);
      expect(shown.teamLobby?.sides[1]).toBeNull();
      // Nobody is a bot yet: the party's free seats are, once claimed (#2029).
      expect(shown.players.map((player) => [player.name, player.team])).toEqual([
        ["Host", 0],
        ["Ann", 0],
      ]);
    }
  });

  it("seats a newcomer to its vote on its side, and the vote waits for it (#4812)", async () => {
    const { lobby } = await partyLobby([]);
    lobby.host.connection.findMatch(null, false);
    await settle();
    const late = await lobby.join("Late");

    const shown = late.connection.getSnapshot();
    expect(shown.teamLobby?.stage).toBe("vote");
    expect(shown.players.map((player) => [player.name, player.team])).toEqual([
      ["Host", 0],
      ["Late", 0],
    ]);
    lobby.host.connection.vote(null);
    await settle();
    expect(late.connection.getSnapshot().teamLobby?.stage).toBe("vote");
    late.connection.vote(null);
    await settle();
    expect(late.connection.getSnapshot().teamLobby?.stage).toBe("claim");
  });

  it("is the host's alone, and Start is not how a team mode plays", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [, ann] = party as [Member, Member];
    const refused: string[] = [];
    ann.connection.onRefused((reason) => refused.push(reason));
    ann.connection.findMatch(null, false);
    await settle();
    expect(refused).toEqual(["not-host"]);

    const rejected: string[] = [];
    lobby.host.connection.onStartRejected((reason) => rejected.push(reason));
    for (const who of party) {
      who.connection.setReady(true);
    }
    await settle();
    lobby.host.connection.startMatch();
    await settle();
    expect(rejected).toEqual(["a team mode finds a match instead"]);
    expect(lobby.matches).toHaveLength(0);
    expect(phaseOf(lobby.host)).toBe("waiting");
  });

  it("queues the party under a fresh nonce once its Team Lobby ends, its seats planned", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    await queue(lobby, party);

    for (const who of party) {
      expect(who.connection.getSnapshot().phase).toBe("queued");
      expect(who.connection.getSnapshot().queueNonce).toBe(NONCE);
    }
    // No proposal: a random preset team, the host and Ann in the first two
    // seats, in join order, and two bots.
    const plan = lobby.lobby.teamPlan(HOST_KEY);
    expect(plan?.map((seat) => seat.memberKey)).toEqual([HOST_KEY, null, null, null]);
    expect(plan).toHaveLength(4);
  });

  it("keeps its mode and size while queued: the host.s picks are ignored (#2781)", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [host] = party as [Member];
    await queue(lobby, party);
    host.connection.selectMode("gvg");
    host.connection.selectTeamSize(8);
    await settle();

    for (const who of party) {
      const snapshot = who.connection.getSnapshot();
      expect([snapshot.phase, snapshot.mode, snapshot.teamSize]).toEqual([
        "queued",
        "team-arena",
        4,
      ]);
    }
  });

  it("lets the host change a Team Arena's size in the vote, withdrawing each proposal of another (#4812)", async () => {
    const { party } = await partyLobby(["Ann"]);
    const [host, ann] = party as [Member, Member];
    host.connection.findMatch(null, false);
    await settle();
    const build = starterBuild("Warrior/Monk");
    ann.connection.propose({ name: "Team", members: [build, build, build, build] });
    await settle();
    const told: string[] = [];
    ann.connection.onNotice((text) => told.push(text));

    host.connection.selectTeamSize(2);
    await settle();

    expect(told).toEqual(["Team size is now 2: your proposal was withdrawn"]);
    for (const who of party) {
      const shown = who.connection.getSnapshot();
      expect([shown.phase, shown.teamSize, shown.teamLobby?.stage]).toEqual([
        "team-lobby",
        2,
        "vote",
      ]);
      expect(shown.teamLobby?.sides[0]).toMatchObject({ size: 2, proposals: [] });
    }
  });

  it("refuses a Team Arena size change once its party claims seats (#4812)", async () => {
    const { party } = await partyLobby(["Ann"]);
    const [host, ann] = party as [Member, Member];
    host.connection.findMatch(null, false);
    await settle();
    for (const who of party) {
      who.connection.vote(null);
    }
    await settle();
    expect(ann.connection.getSnapshot().teamLobby?.stage).toBe("claim");
    const refused: string[] = [];
    host.connection.onRefused((reason) => refused.push(reason));

    host.connection.selectTeamSize(2);
    await settle();

    expect(refused).toEqual(["not-pickable"]);
    expect(ann.connection.getSnapshot().teamSize).toBe(4);
  });

  it("gathers each member's key, the host's first, and forms the party once each consented", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [host, ann] = party as [Member, Member];
    const toHost = answers(host);
    const toAnn = answers(ann);
    await queue(lobby, party);

    ann.connection.queueParty(keyOf(GUEST_KEY));
    host.connection.queueParty(keyOf(HOST_KEY));
    await landed();

    const groupId = await partyGroupId(ROOM_ID, NONCE);
    const members = [HOST_KEY, GUEST_KEY];
    const digest = await admissionDigest(
      "vibewars-party",
      groupId,
      members.join(""),
      "team-arena-4v4",
    );
    const formed = {
      groupId,
      members,
      consents: members.map((key) => `${hex(digest)}${key}`),
      claims: members.map(() => ({ rating: 800, asOf: 0 })),
    };
    expect(toHost).toEqual([formed]);
    expect(toAnn).toEqual([formed]);
    expect(lobby.lobby.teamPlan(HOST_KEY)?.map((seat) => seat.memberKey)).toEqual([
      HOST_KEY,
      GUEST_KEY,
      null,
      null,
    ]);
  });

  it("leaves the queue when a member's key never comes", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [host] = party as [Member, Member];
    const toHost = answers(host);
    await queue(lobby, party);
    host.connection.queueParty(keyOf(HOST_KEY));
    await landed();

    lobby.lobby.advance(PARTY_CONSENT_MS / 1000);
    await settle();
    expect(phaseOf(host)).toBe("waiting");
    expect(toHost).toEqual([null]);
  });

  it("takes the party out of the queue on Leave the queue, and when a member leaves", async () => {
    const { lobby, party } = await partyLobby(["Ann", "Bob"]);
    const [host, , bob] = party as [Member, Member, Member];
    await queue(lobby, party);
    host.connection.leaveQueue();
    await settle();
    expect(party.map(phaseOf)).toEqual(["waiting", "waiting", "waiting"]);
    expect(host.connection.getSnapshot().queueNonce).toBeNull();

    await queue(lobby, party);
    expect(phaseOf(host)).toBe("queued");
    await bob.connection.disconnect();
    await settle();
    expect(phaseOf(host)).toBe("waiting");
  });

  it("takes the party out of its Team Lobby on the host's Leave Queue, every member kept (#4751)", async () => {
    const { lobby, party } = await partyLobby(["Ann", "Bob"]);
    const [host, ann] = party as [Member, Member, Member];
    const refused: string[] = [];
    for (const who of party) {
      who.connection.onRefused((reason) => refused.push(reason));
    }
    host.connection.findMatch(null, false);
    await settle();
    expect(host.connection.getSnapshot().teamLobby?.forQueue).toBe(true);

    // A guest's is not the party's to undo.
    ann.connection.leaveQueue();
    await settle();
    expect(party.map(phaseOf)).toEqual(["team-lobby", "team-lobby", "team-lobby"]);

    host.connection.leaveQueue();
    await settle();
    for (const who of party) {
      const shown = who.connection.getSnapshot();
      expect(shown.phase).toBe("waiting");
      expect(shown.teamLobby).toBeNull();
      expect(shown.players.map((player) => [player.name, player.team])).toEqual([
        ["Host", 0],
        ["Ann", 0],
        ["Bob", 0],
      ]);
    }
    expect(refused).toEqual([]);

    // And it may search again.
    await queue(lobby, party);
    expect(phaseOf(host)).toBe("queued");
  });

  it("takes the party out of the queue when a member's peer drops, its seat held (#1764)", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [host, ann] = party as [Member, Member];
    await queue(lobby, party);
    expect(phaseOf(host)).toBe("queued");
    // Away, it can neither consent nor play: the party is not queued without it.
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    expect(phaseOf(host)).toBe("waiting");
    expect(host.connection.getSnapshot().queueNonce).toBeNull();
    expect(host.connection.getSnapshot().players.map(({ name, away }) => [name, away])).toEqual([
      ["Host", false],
      ["Ann", true],
    ]);
  });

  it("consents to no group but the one a member works out itself, nor to another mode", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    const [, ann] = party as [Member, Member];
    let signed = 0;
    ann.connection.onPartyProposal(() => (signed += 1));
    await queue(lobby, party);
    ann.connection.queueParty(keyOf(GUEST_KEY));
    await landed();

    const members = [HOST_KEY, GUEST_KEY];
    const groupId = await partyGroupId(ROOM_ID, NONCE);
    const annId = ann.transport.selfId;
    lobby.room.send(
      "party-proposal",
      { groupId: "e".repeat(64), members, mode: "team-arena-4v4" },
      annId,
    );
    lobby.room.send("party-proposal", { groupId, members, mode: "random-arena-4v4" }, annId);
    await landed();
    expect(signed).toBe(0);

    lobby.room.send("party-proposal", { groupId, members, mode: "team-arena-4v4" }, annId);
    await landed();
    expect(signed).toBe(1);
  });

  it("keeps a newcomer out of a queued party: it waits in the lobby, on no side", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    await queue(lobby, party);
    const late = await lobby.join("Late");
    expect(phaseOf(late)).toBe("queued");
    expect(
      late.connection.getSnapshot().players.find((player) => player.name === "Late")?.team,
    ).toBeNull();
  });

  it("plays a warmup once queued 30 s: the party's seats, bots in the free ones, still queued (#3899)", async () => {
    const { lobby, party } = await keyedPair();
    lobby.lobby.advance(WARMUP_AFTER_MS / 1000 - 1);
    await settle();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(lobby.matches).toHaveLength(0);

    lobby.lobby.advance(1);
    await settle();
    expect(party.map(phaseOf)).toEqual(["in-match", "in-match"]);
    expect(party.map((who) => who.connection.getSnapshot().warmup)).toEqual([true, true]);
    // It counts for nothing, so its host publishes no record (#4418).
    expect(lobby.matches[0]?.plan.warmup).toBe(true);
    expect(party.map((who) => who.connection.getSnapshot().queueNonce)).toEqual([NONCE, NONCE]);
    const seats = [...(lobby.matches[0]?.plan.seats.values() ?? [])];
    expect(seats.filter((seat) => seat.team === 0).map((seat) => seat.bot)).toEqual([
      false,
      false,
      true,
      true,
    ]);
    expect(seats.filter((seat) => seat.team === 1 && seat.bot)).toHaveLength(4);
    // The bots play the 4v4 preset team the lobby's RNG, 0.5, draws (#2148).
    expect(seats.filter((seat) => seat.team === 1).map((seat) => seat.build?.name)).toEqual(
      pickStarterTeam(() => 0.5, 4)?.members.map(({ name }) => name),
    );
  });

  it("starts a warmup at once on the host's word, never on a guest's (#3899)", async () => {
    const { lobby, party } = await keyedPair();
    const [host, ann] = party as [Member, Member];
    ann.connection.startWarmup();
    await settle();
    expect(phaseOf(host)).toBe("queued");

    host.connection.startWarmup();
    await settle();
    expect(phaseOf(host)).toBe("in-match");
    expect(lobby.matches).toHaveLength(1);
  });

  it("plays the next warmup 10 s after one ends, with no vote and the same queueing (#3899, #4749)", async () => {
    const matches: FakeMatch[] = [];
    const { lobby, party } = await keyedPair(() => {
      const match = fakeMatch();
      matches.push(match);
      return match;
    });
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    matches[0]?.finish(1);
    await lobby.step(1);

    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(host.connection.getSnapshot()).toMatchObject({ warmup: false, queueNonce: NONCE });
    expect(WARMUP_GAP_MS).toBe(10_000);
    lobby.lobby.advance(WARMUP_GAP_MS / 1000 - 1);
    await settle();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(matches).toHaveLength(1);
    lobby.lobby.advance(1);
    await settle();
    expect(party.map(phaseOf)).toEqual(["in-match", "in-match"]);
    expect(matches).toHaveLength(2);
  });

  it("drains a finished warmup as any match, so its players get the end (#3899)", async () => {
    const match = fakeMatch();
    const { lobby, party } = await keyedPair(() => match);
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    match.draining = true;
    match.finish(1);
    await lobby.step(1);

    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(match.closed).toBe(false);
    // It answers its players until the next match takes the room (#5808).
    expect(match.retired).toBe(false);
    await lobby.step(WARMUP_GAP_MS / 1000);
    expect(match.retired).toBe(true);
  });

  it("closes a warmup cut short, so its players see it end, not a lost host (#3899)", async () => {
    const match = fakeMatch();
    const { party } = await keyedPair(() => match);
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    host.connection.endWarmup();
    await settle();

    expect(match.closed).toBe(true);
    expect(match.retired).toBe(false);
  });

  it("ends a warmup with no result on the host's word, still queued (#3899)", async () => {
    const { party } = await keyedPair();
    const [host, ann] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    ann.connection.endWarmup();
    await settle();
    expect(phaseOf(host)).toBe("in-match");

    host.connection.endWarmup();
    await settle();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(host.connection.getSnapshot()).toMatchObject({ warmup: false, queueNonce: NONCE });
    expect(host.connection.getSnapshot().players.filter((player) => player.bot)).toEqual([]);
  });

  it("found before the first warmup, plays none: end-warmup leaves no warmup to come (#3899)", async () => {
    const { lobby, party } = await keyedPair();
    const [host] = party as [Member, Member];
    lobby.lobby.advance(10);
    await settle();
    host.connection.endWarmup();
    await settle();
    lobby.lobby.advance(WARMUP_AFTER_MS / 1000);
    await settle();

    expect(lobby.matches).toHaveLength(0);
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
  });

  it("found in the gap between two warmups, plays no next one (#3899)", async () => {
    const matches: FakeMatch[] = [];
    const { lobby, party } = await keyedPair(() => {
      const match = fakeMatch();
      matches.push(match);
      return match;
    });
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    matches[0]?.finish(1);
    await lobby.step(1);
    host.connection.endWarmup();
    await settle();
    lobby.lobby.advance(WARMUP_GAP_MS / 1000);
    await settle();

    expect(matches).toHaveLength(1);
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
  });

  it("drops a warmup its last human left, still queued, and plays no next one on its own (#4480)", async () => {
    const matches: FakeMatch[] = [];
    const { lobby, party } = await keyedPair(() => {
      const match = fakeMatch();
      matches.push(match);
      return match;
    });
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    await lobby.step(1);
    expect(party.map(phaseOf)).toEqual(["in-match", "in-match"]);

    if (matches[0] !== undefined) {
      matches[0].noHumans = true;
    }
    await lobby.step(1);
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(host.connection.getSnapshot()).toMatchObject({ warmup: false, queueNonce: NONCE });
    expect(host.connection.getSnapshot().players.filter((player) => player.bot)).toEqual([]);
    expect(matches[0]?.closed).toBe(true);
    lobby.lobby.advance((WARMUP_GAP_MS + WARMUP_AFTER_MS) / 1000);
    await settle();
    expect(matches).toHaveLength(1);

    // "Start warmup now" is how they get back in.
    host.connection.startWarmup();
    await settle();
    expect(party.map(phaseOf)).toEqual(["in-match", "in-match"]);
    expect(matches).toHaveLength(2);
  });

  it("takes the party out of the queue on Leave the queue mid-warmup (#3899)", async () => {
    const { party } = await keyedPair();
    const [host] = party as [Member, Member];
    host.connection.startWarmup();
    await settle();
    host.connection.leaveQueue();
    await settle();

    expect(party.map(phaseOf)).toEqual(["waiting", "waiting"]);
    expect(host.connection.getSnapshot()).toMatchObject({ warmup: false, queueNonce: null });
  });
});

describe("a Heroes' Ascent party's round (#1996)", () => {
  it("queues every member at the host's round, whatever the guest's own run was", async () => {
    const { lobby, party } = await partyLobby(["Ann"], "heroes-ascent");
    // Ann's own run, had she hosted, would be at round 0: the party's is the host's.
    await queue(lobby, party, 2);

    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(party.map((who) => who.connection.getSnapshot().ascentRound)).toEqual([2, 2]);
  });

  it("has no round outside Heroes' Ascent, nor once out of the queue", async () => {
    const { lobby, party } = await partyLobby(["Ann"]);
    await queue(lobby, party);
    expect(party.map((who) => who.connection.getSnapshot().ascentRound)).toEqual([null, null]);

    const ascent = await partyLobby(["Ann"], "heroes-ascent");
    await queue(ascent.lobby, ascent.party, 3);
    ascent.lobby.host.connection.leaveQueue();
    await settle();
    expect(ascent.party.map(phaseOf)).toEqual(["waiting", "waiting"]);
    expect(ascent.party.map((who) => who.connection.getSnapshot().ascentRound)).toEqual([
      null,
      null,
    ]);
  });

  it("finds no match in Heroes' Ascent without a round, nor with one in Team Arena", async () => {
    const ascent = await partyLobby(["Ann"], "heroes-ascent");
    ascent.lobby.host.connection.findMatch(null, false);
    await settle();
    expect(ascent.party.map(phaseOf)).toEqual(["waiting", "waiting"]);

    const arena = await partyLobby(["Ann"]);
    arena.lobby.host.connection.findMatch(0, false);
    await settle();
    expect(arena.party.map(phaseOf)).toEqual(["waiting", "waiting"]);
  });

  it("never plays a warmup: it waits for a side at its round (#3899)", async () => {
    const { lobby, party } = await ascentQueued(["Ann"]);
    const [host, ann] = party as [Member, Member];
    ann.connection.queueParty(keyOf(GUEST_KEY));
    host.connection.queueParty(keyOf(HOST_KEY));
    await landed();
    host.connection.startWarmup();
    lobby.lobby.advance(WARMUP_AFTER_MS / 1000);
    await settle();

    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    // The Elite Zaishen Battle's alone (#2692).
    expect(lobby.matches).toHaveLength(1);
  });
});

describe("a Heroes' Ascent run's Elite Zaishen Battle (#2692)", () => {
  async function fought(): Promise<{
    lobby: TestLobby;
    party: Member[];
    match: FakeMatch;
    plans: MatchPlan[];
  }> {
    const match = fakeMatch();
    const plans: MatchPlan[] = [];
    const lobby = await openLobby({
      startMatch: (plan) => {
        plans.push(plan);
        return match as unknown as MatchHost;
      },
      teamLobby: true,
      matchmaking: { roomId: ROOM_ID, verifyTicketSig, newNonce: () => NONCE },
    });
    const party = [lobby.host, await lobby.join("Ann")];
    lobby.host.connection.selectMode("heroes-ascent");
    party.forEach((who) => {
      who.connection.chooseTeam(0);
    });
    await settle();
    await queue(lobby, party, 0);
    return { lobby, party, match, plans };
  }

  it("starts a run: six Zaishen bots on team 1, on its map, with no queue", async () => {
    const { party, plans } = await fought();
    expect(plans.map((plan) => plan.mapId)).toEqual([ELITE_ZAISHEN_MAP]);
    const foes = [...(plans[0]?.seats.values() ?? [])].filter((seat) => seat.team === 1);
    expect(foes).toHaveLength(6);
    expect(foes.every((seat) => seat.bot)).toBe(true);
    expect(foes.map((seat) => seat.name)).toContain("Zaishen Monk 2");
    expect(party.map(phaseOf)).toEqual(["in-match", "in-match"]);
  });

  it("queues the run's first map once won, without choosing again", async () => {
    const { lobby, party, match, plans } = await fought();
    match.finish(0);
    await lobby.step(1);
    lobby.host.connection.findMatch(0, false);
    await landed();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(plans).toHaveLength(1);
  });

  it("is fought again after a wipe", async () => {
    const { lobby, party, match, plans } = await fought();
    match.finish(1);
    await lobby.step(1);
    await queue(lobby, party, 0);
    expect(plans).toHaveLength(2);
  });

  it("is not fought past the first map", async () => {
    const { lobby, party } = await partyLobby(["Ann"], "heroes-ascent", fakeMatch());
    await queue(lobby, party, 1);
    expect(lobby.matches).toHaveLength(0);
  });
});

describe("a Heroes' Ascent run's locked Team Build (#2539)", () => {
  const lockOf = (who: Member) =>
    who.connection.getSnapshot().ascentLock?.slots.map(({ claimedBy }) => claimedBy) ?? null;
  /** `held`, then vacant seats to a side of Heroes' Ascent's 8. */
  const seats = (...held: (string | null)[]) => [
    ...held,
    ...Array.from({ length: 8 - held.length }, () => null),
  ];
  const builds = (lobby: TestLobby) => lobby.lobby.teamPlan(HOST_KEY)?.map(({ build }) => build);

  /** Every refusal `who` is sent from now on. */
  function refusals(who: Member): string[] {
    const got: string[] = [];
    who.connection.onRefused((reason) => got.push(reason));
    return got;
  }

  /**
   * The host and Ann's run past its first map: queued at round 0, its
   * Team Lobby over, then out of the queue again, as after a win.
   */
  async function won(): Promise<{
    lobby: TestLobby;
    party: Member[];
    first: ReturnType<typeof builds>;
  }> {
    const run = await ascentQueued(["Ann"]);
    const first = builds(run.lobby);
    run.lobby.host.connection.leaveQueue();
    await settle();
    return { ...run, first };
  }

  it("queues the next map at once, with the first map's Team Build and seats", async () => {
    const { lobby, party, first } = await won();
    const ids = party.map((who) => who.transport.selfId);
    expect(party.map(lockOf)).toEqual([seats(...ids), seats(...ids)]);

    // No vote and no claim: queued as soon as the host finds a match.
    lobby.host.connection.findMatch(1, false);
    await landed();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(builds(lobby)).toEqual(first);
    expect(lobby.lobby.teamPlan(HOST_KEY)?.[0]?.memberKey).toBe(HOST_KEY);
    expect(party.map((who) => who.connection.getSnapshot().ascentRound)).toEqual([1, 1]);
  });

  it("opens the first map's Team Lobby again at round 0, and on a new mode", async () => {
    const { lobby, party } = await won();
    lobby.host.connection.findMatch(0, false);
    await settle();
    expect(lobby.host.connection.getSnapshot().teamLobby?.stage).toBe("vote");
    expect(party.map(lockOf)).toEqual([null, null]);

    const other = await won();
    other.lobby.host.connection.selectMode("team-arena");
    other.lobby.host.connection.selectMode("heroes-ascent");
    await settle();
    expect(other.party.map(lockOf)).toEqual([null, null]);
    other.lobby.host.connection.findMatch(1, false);
    await settle();
    // Past round 0 with no run recorded: it picks again.
    expect(other.lobby.host.connection.getSnapshot().teamLobby?.stage).toBe("vote");
  });

  it("readies a locked seat from the start of the claim, a newcomer only by taking theirs (#2872)", async () => {
    const { lobby, party } = await won();
    const [host, ann] = party as [Member, Member];
    await ann.connection.disconnect();
    await settle();
    const bea = await lobby.join("Bea");
    await settle();
    const readiness = () =>
      host.connection
        .getSnapshot()
        .players.map((player) => [player.name === "Bea", player.ready] as const);

    lobby.host.connection.findMatch(1, false);
    await settle();
    expect(host.connection.getSnapshot().teamLobby?.stage).toBe("claim");
    expect(readiness()).toEqual([
      [false, true],
      [true, false],
    ]);

    // Bea's seat is the last to be taken, so it ends the stage, with no clock.
    bea.connection.claim(1);
    await landed();
    expect(phaseOf(host)).toBe("queued");
  });

  it("gives a newcomer only the vacant seats, each with its locked build, and a bot the rest", async () => {
    const { lobby, party, first } = await won();
    const [host, ann] = party as [Member, Member];
    // Ann leaves mid-run: her seat stays the run's, vacant.
    await ann.connection.disconnect();
    await settle();
    expect(lockOf(host)).toEqual(seats(host.transport.selfId));
    const bea = await lobby.join("Bea");
    const cid = await lobby.join("Cid");
    await settle();
    const [hostRefused, beaRefused, cidRefused] = [host, bea, cid].map(refusals);

    lobby.host.connection.findMatch(1, false);
    await settle();
    expect(host.connection.getSnapshot().teamLobby?.stage).toBe("claim");
    // The run's members keep their seats; a newcomer takes no held one.
    host.connection.claim(1);
    host.connection.vote(host.transport.selfId);
    host.connection.chooseTeam(1);
    bea.connection.claim(0);
    await settle();
    expect(hostRefused).toEqual(["ascent-locked", "ascent-locked", "ascent-locked"]);
    expect(beaRefused).toEqual(["ascent-locked"]);
    // Two newcomers race for Ann's seat: the first has it.
    bea.connection.claim(1);
    await settle();
    cid.connection.claim(1);
    await settle();
    expect(cidRefused).toEqual(["slot-taken"]);
    expect(host.connection.getSnapshot().teamLobby?.sides[0]?.claims).toEqual(
      seats(host.transport.selfId, bea.transport.selfId),
    );

    // Cid takes the lowest vacant seat, the last to be taken: no clock ends the claim (#4447).
    cid.connection.claim(2);
    await landed();
    expect(phaseOf(host)).toBe("queued");
    // Same builds, seat by seat; Cid in the lowest vacant seat, bots in the rest.
    expect(builds(lobby)).toEqual(first);
    expect(lockOf(host)).toEqual(
      seats(host.transport.selfId, bea.transport.selfId, cid.transport.selfId),
    );
  });
});

describe("a Team Arena party after a win (#3815)", () => {
  const plan = (lobby: TestLobby) =>
    lobby.lobby.teamPlan(HOST_KEY)?.map(({ memberKey, build }) => [memberKey, build]);
  const keptOf = (who: Member) => who.connection.getSnapshot().teamKept;

  /**
   * The host and Ann queued, the host in seat 2 and Ann in seat 0, both
   * consented, then out of the queue again, as after their match.
   */
  async function played(): Promise<{
    lobby: TestLobby;
    party: Member[];
    first: ReturnType<typeof plan>;
  }> {
    const run = await partyLobby(["Ann"]);
    const [host, ann] = run.party as [Member, Member];
    host.connection.findMatch(null, false);
    await settle();
    host.connection.vote(null);
    ann.connection.vote(null);
    await settle();
    host.connection.claim(2);
    // Both seated: the claim is over.
    ann.connection.claim(0);
    await landed();
    await consent(run.party);
    const first = plan(run.lobby);
    host.connection.leaveQueue();
    await settle();
    return { ...run, first };
  }

  async function consent(party: readonly Member[]): Promise<void> {
    const [host, ann] = party as [Member, Member];
    ann.connection.queueParty(keyOf(GUEST_KEY));
    host.connection.queueParty(keyOf(HOST_KEY));
    await landed();
  }

  it("queues again at once, with the same Team Build and each member in their seat", async () => {
    const { lobby, party, first } = await played();
    expect(first?.map(([key]) => key)).toEqual([GUEST_KEY, null, HOST_KEY, null]);
    expect(party.map(keptOf)).toEqual([true, true]);

    lobby.host.connection.findMatch(null, true);
    await landed();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
    expect(party.map((who) => who.connection.getSnapshot().teamLobby)).toEqual([null, null]);
    await consent(party);
    expect(plan(lobby)).toEqual(first);

    // And after the next win too.
    lobby.host.connection.leaveQueue();
    await settle();
    lobby.host.connection.findMatch(null, true);
    await landed();
    expect(party.map(phaseOf)).toEqual(["queued", "queued"]);
  });

  it("opens the Team Lobby for a Find a match, and after it", async () => {
    const { lobby, party } = await played();
    lobby.host.connection.findMatch(null, false);
    await settle();
    expect(party.map(phaseOf)).toEqual(["team-lobby", "team-lobby"]);
    expect(party.map(keptOf)).toEqual([null, null]);
  });

  it("opens the Team Lobby when a member left, or a newcomer joined", async () => {
    const left = await played();
    const [, ann] = left.party as [Member, Member];
    await ann.connection.disconnect();
    await settle();
    expect(keptOf(left.lobby.host)).toBe(false);
    left.lobby.host.connection.findMatch(null, true);
    await settle();
    expect(phaseOf(left.lobby.host)).toBe("team-lobby");

    const joined = await played();
    const cid = await joined.lobby.join("Cid");
    await settle();
    expect([...joined.party, cid].map(keptOf)).toEqual([false, false, false]);
    joined.lobby.host.connection.findMatch(null, true);
    await settle();
    expect(phaseOf(joined.lobby.host)).toBe("team-lobby");
  });

  it("does not keep a party with a member away", async () => {
    const { lobby, party } = await played();
    const [, ann] = party as [Member, Member];
    lobby.network.partition("host", ann.transport.selfId);
    await settle();
    expect(keptOf(lobby.host)).toBe(false);
    lobby.host.connection.findMatch(null, true);
    await settle();
    expect(phaseOf(lobby.host)).toBe("team-lobby");
  });

  it("forgets the team on a new arena size", async () => {
    const { lobby } = await played();
    lobby.host.connection.selectTeamSize(2);
    await settle();
    expect(keptOf(lobby.host)).toBeNull();
  });
});
