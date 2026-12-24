import { createRng, type PlayerBuild } from "@vibewars/game-core";
import { mapMatchRules } from "@vibewars/game-maps/match-fields";
import {
  FORMATION_TIMEOUT_MS,
  MAX_LOBBY_PLAYERS,
  PROTOCOL_VERSION,
  TEAM_ARENA_SIZES,
  isLobbyCode,
  isTeamQueueMode,
  teamSizeOf,
  type JsonValue,
  type LobbyNotice,
  type LobbyRefusal,
  type LobbyStartRejection,
  type LobbyTeamSize,
  type PeerHello,
  type QueueMode,
  type WireLobbyHandover,
} from "@vibewars/game-protocol";
import {
  LobbyNoAnswerError,
  LobbyRefusedError,
  MatchRefusedError,
  PARTY_CONSENT_MS,
  RECONNECT_WINDOW_SECONDS,
  connectMatch,
  connectObserver,
  createLobbyHost,
  createMatchHost,
  createQueueClient,
  deriveLobbyRoom,
  generateLobbyCode,
  joinLobby,
  publicRoom,
  startingQueueState,
  type FormedGroup,
  type Guild,
  type LobbyClosedReason,
  type LobbyConnection,
  type MatchHost,
  type MatchPlan,
  type MatchStarting,
  type MatchToWatch,
  type ObserverConnection,
  type RecordedReplay,
  type PartyPlanSeat,
  type PeerMatchConnection,
  type QueueClient,
  type QueueParty,
  type QueueState,
  type QueuedPlan,
  type QueuedSeat,
  type PlayerKey,
  type RankedHostOptions,
  type RankedPlay,
  type TicketKey,
  type ConnectionState,
} from "@vibewars/game-session";
import type { RankedReceipt } from "@vibewars/ranking";

import { signSelection } from "../cosmetics/selection.js";
import { cosmeticsStore } from "../cosmetics/store.js";
import { isStaleChunkError } from "../build-check.js";
import { publishMatchTick, type CaptureMatchTick } from "../capture-clock.js";
import { keySignet } from "../identity/key-signet.js";
import { TRACKS } from "../music/tracks/index.js";
import { frameTiming } from "../render/frame-timing.js";
import { formatList, t, type MessageKey } from "../i18n/index.js";
import { leaderboard } from "./leaderboard.js";
import { linkLobbyRoom, needsRoom } from "./lobby-room.js";
import { holdBots } from "./hold-bots.js";
import { preMatchTimes } from "./pre-match-times.js";
import {
  arenaIds,
  fileMap,
  hostMap,
  loadArenaMap,
  loadArenaMaps,
  loadFileMap,
  lobbyMapsAhead,
  mapTeamSizes,
  modeMapIds,
  ASCENT_PROGRESSION,
  queueMapPool,
  queueSkipping,
  queueSlotted,
  queueTeamCount,
} from "./maps.js";
import { startHostClock } from "./transport/host-clock.js";
import {
  checkTransportNat,
  type GuestRoom,
  joinGuestRoom,
  joinHostRoom,
  joinQueueBoard,
  joinRoom,
  publishReceipt,
  publishRecord,
  roomSelfId,
  holdLobbyRelay,
  watchLobbyRelayAsks,
} from "./transport/index.js";
import type { NostrQueue } from "./transport/nostr-queue.js";
import { relayRoomsSwitch } from "./relay-room.js";
import {
  clearRejoinRecord,
  type RejoinRecord,
  releaseRejoinRecord,
  writeRejoinRecord,
} from "./rejoin-record.js";
import type { RelayHold } from "./transport/relay-offer.js";
import { receiptCrypto, verifyHostProof, verifyPlayerProof } from "./transport/player-key.js";
import { rankedWork } from "./transport/ranked-work.js";
import { loadRankedPrev, saveRankedPrev } from "./transport/ranked-prev.js";
import { hostLeftAddress, partialAddress, receiptAddress } from "./transport/ranked-receipts.js";
import { verifyTicketSig } from "./transport/ticket-key.js";
import { loadRelay } from "./transport/turn-config.js";

/**
 * The glue between the app shell and a peer-to-peer lobby (#15, #403):
 * host one in this tab, join one by its key, and play its match. The
 * shell sees a `LobbyConnection` either way; only `hostLobby` knows the
 * lobby is here.
 */

/**
 * How long a joiner waits for the lobby host to answer: longer than
 * Trystero's own 15 s for ICE (#707), so a slow but working path is not cut
 * off before it gives up. The menu says "Connecting…" meanwhile.
 */
export const JOIN_TIMEOUT_MS = 20_000;
/**
 * How long a seated player waits for the match host to let them in: as
 * long as a queue's group waits for its seats, as a host that just closed
 * a warmup can take longer than 10 s to boot the found match (#4127).
 */
const MATCH_TIMEOUT_MS = FORMATION_TIMEOUT_MS;

/** What was given cannot be a lobby key, so it was never looked for (#1681). */
export class NotALobbyKeyError extends Error {
  public constructor() {
    super("That is not a lobby key.");
    this.name = "NotALobbyKeyError";
  }
}
/** A lobby hosted in this tab, and how to end it for everyone. */
export interface HostedLobby {
  readonly lobby: LobbyConnection;
  /**
   * Let friends with the key join, or stop them (#1682): a coded lobby
   * starts closed. Closing keeps the guests already in.
   */
  setOpen(open: boolean): void;
  /**
   * A queued lobby's match is over and nobody waits on it (#882): its
   * winners have their Stay together answer, or its window ran out. A
   * coded lobby's never settles.
   */
  readonly done: Promise<void>;
  /**
   * End it for everyone. With `moveTo`, the key of the lobby this tab
   * just joined, its guests follow there (#1553).
   */
  close(moveTo?: string): Promise<void>;
  /**
   * A queued team mode's party (#1766): its side's seats, in order, the
   * host's own under `selfKey`; `undefined` while not queued.
   */
  teamPlan(selfKey: string): readonly PartyPlanSeat[] | undefined;
}

/** `n` bytes from `crypto`: a lobby key is only as good as its randomness (#1681). */
function secureBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

/** A queue nonce (#1766): 32 bytes from `crypto`, as 64 lowercase hex digits. */
function newQueueNonce(): string {
  return [...secureBytes(32)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** In [0, 1), from `crypto`: a rejoin token is only as good as its randomness. */
export function secureRandom(): number {
  const [value = 0] = crypto.getRandomValues(new Uint32Array(1));
  return value / 2 ** 32;
}

/**
 * What a Team Lobby picks at random from (#2148: preset foes, ties, maps):
 * `secureRandom`, or, with `seed` (`VITE_VIBEWARS_LOBBY_SEED`, set only by
 * the e2e and trailer builds), a fresh seeded RNG per lobby, so every solo
 * match meets the same foe (#2213). A hosted match's host draws from one
 * too (#4866), a joiner's build and its rejoin token. Lobby codes, keys and
 * queue nonces stay on `crypto` whatever the seed. Throws for a seed that
 * is not a decimal integer.
 */
export function lobbyRandom(seed: string | undefined): () => number {
  if (seed === undefined) {
    return secureRandom;
  }
  if (!/^\d+$/.test(seed)) {
    throw new Error(
      `VITE_VIBEWARS_LOBBY_SEED must be a decimal integer, got ${JSON.stringify(seed)}`,
    );
  }
  const rng = createRng(Number(seed));
  return () => rng.nextFloat();
}

/**
 * What a hosted match's sim is seeded from. A match is reproducible from
 * its seed; the lobby's match id is unique only within the lobby, so the
 * host's id goes in too. With a lobby seed (#4866) the lobby seed goes in
 * instead: the host's id is a random UUID, and the trailer's match must be
 * the same every run.
 */
export function matchSeed(lobbySeed: string | undefined, selfId: string, matchId: string): string {
  return `${lobbySeed ?? selfId}:${matchId}`;
}

/** Where `match` is for a capture script (#4866): `null` before one starts and once it is over. */
function matchTickOf(match: MatchHost | undefined): CaptureMatchTick | null {
  if (match === undefined || match.phase === "finished") {
    return null;
  }
  return { tick: match.tick, phase: match.phase === "active" ? "match" : match.phase };
}

/** SHA-256 by the page's Web Crypto: a replay's hash (#3572). */
async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

/**
 * Load the maps `lobby` may play next as it moves on (#5798), so its host
 * builds a match, and its members draw it, without waiting for one. A file
 * that does not come is asked for again on the lobby's next change.
 */
function loadMapsOf(lobby: LobbyConnection): void {
  const load = (): void => {
    loadArenaMaps(lobbyMapsAhead(lobby.getSnapshot())).catch((error: unknown) => {
      console.warn("[web] could not load the lobby's maps", error);
    });
  };
  lobby.onChange(load);
  load();
}

/**
 * Build the match the lobby planned, on its map and by its mode. Throws for
 * a map it does not have, or whose file is not loaded.
 */
function startMatch(plan: MatchPlan) {
  const map = hostMap(plan.mapId, plan.teamCount);
  const made = hostMap(plan.mapId);
  if (map === undefined || made === undefined) {
    throw new Error(`no arena named ${JSON.stringify(plan.mapId)}`);
  }
  if (plan.teamCount > made.descriptor.teamCount) {
    throw new Error(`${plan.mapId} is not made for ${String(plan.teamCount)} teams`);
  }
  return createMatchHost({
    transport: plan.transport,
    // A two-team match on a three-team map (#2683) plays, and says, two.
    map,
    seed: matchSeed(import.meta.env.VITE_VIBEWARS_LOBBY_SEED, plan.transport.selfId, plan.matchId),
    matchRules: mapMatchRules(fileMap(plan.mapId), map.mode),
    // Seeded too with a lobby seed (#4866): it draws a joiner's build.
    random: lobbyRandom(import.meta.env.VITE_VIBEWARS_LOBBY_SEED),
    maxPlayers: MAX_LOBBY_PLAYERS,
    seats: plan.seats,
    matchId: plan.matchId,
    isSpectator: plan.isSpectator,
    mode: plan.mode,
    warmup: plan.warmup,
    // The 13 bits a signet is drawn from (#2805).
    signetOf: keySignet,
    // Called mid-tick, before the observers hear "ended": a throw here
    // must not cost them the end of the match.
    publishRecord: (record) => {
      try {
        publishRecord(record);
      } catch (error) {
        console.warn("[web] could not publish the match record", error);
      }
    },
    nowSeconds: () => Date.now() / 1000,
    // Every match for now (#3572): the ranked flow (#3569) will set it for its own.
    recordReplay: { buildHash: __VIBEWARS_BUILD__, sha256 },
    // Everyone held in its spawn until all are in, then 10 s (#3818); 1 s in e2e (#3855).
    preMatch: preMatchTimes(import.meta.env.VITE_VIBEWARS_PRE_MATCH, window.location.search),
    // Bots that stand still, when an e2e spec asks (#4146).
    holdBots: holdBots(import.meta.env.VITE_VIBEWARS_BOTS, window.location.search),
  });
}

/** What a lobby's screen says about relays (#2531). */
export interface LobbyRelayStatus {
  /** The holder whose relay this page reaches its host through: `undefined` direct, or through its own. */
  relayedVia(): string | undefined;
  /** How many players this page's shared relay holds a live login for: 0 when it shares none. */
  sharingWith(): number;
  /** `handler` when either may have changed. */
  onChange(handler: () => void): () => void;
}

const relayStatuses = new WeakMap<LobbyConnection, LobbyRelayStatus>();

/** `lobby`'s relay status (#2531): `undefined` for a lobby that neither shares nor is relayed. */
export function lobbyRelayStatus(lobby: LobbyConnection): LobbyRelayStatus | undefined {
  return relayStatuses.get(lobby);
}

/**
 * A member's relay in its lobby (#2527, #2529): it seals for each joiner
 * the host admits and for each seated member the host lists, through the
 * host, and the host hears whether it holds one, until the lobby closes.
 * The lobby's screen hears whose relay `guest` goes through, and how many
 * players `hold` shares with (#2531).
 */
export function holdInLobby(
  lobby: LobbyConnection,
  hold: RelayHold | undefined,
  guest?: Pick<GuestRoom, "relayedVia" | "onRelayedVia">,
): void {
  if (hold === undefined && guest === undefined) {
    return;
  }
  relayStatuses.set(lobby, {
    relayedVia: () => guest?.relayedVia(),
    sharingWith: () => hold?.sharingWith() ?? 0,
    onChange(handler) {
      const offs = [hold?.onChange(handler), guest?.onRelayedVia(handler)];
      return () => {
        for (const off of offs) {
          off?.();
        }
      };
    },
  });
  if (hold === undefined) {
    return;
  }
  const stopSeated = lobby.onRelayOffers(({ members }) => {
    hold.seated(members);
  });
  const stopSeals = hold.onSeal((to, seal) => {
    lobby.sendRelayCred(to, seal);
  });
  const stopAdmits = lobby.onRelayAdmit((admit) => {
    hold.admit(admit);
  });
  let told: boolean | undefined;
  const tell = (): void => {
    const holding = hold.holding();
    if (holding !== told) {
      told = holding;
      lobby.setRelayHolding(holding);
    }
  };
  const stopHolding = hold.onChange(tell);
  tell();
  lobby.onClosed(() => {
    stopSeated();
    stopSeals();
    stopAdmits();
    stopHolding();
    hold.close();
  });
}

/**
 * Host a lobby in this tab: a fresh key, the room derived from it, the
 * lobby host on it, and this player joined to it as one more peer. A
 * coded lobby starts closed, and its host is in its room only while it
 * is open or has guests (#1682); its room is derived once, here, for the
 * lobby's life.
 *
 * One clock runs the whole lobby, from now until `close()`: the lobby's
 * message budget counts on it, and its match runs on it.
 *
 * `queued` hosts a Random Arena group's lobby (#880) in the group's room
 * instead of under a fresh code. `handover` hosts the lobby a leaving
 * host handed this player (#4753, ADR-0064), under the key it minted. `ranked`, for a ranked group (#3680), is
 * how its own player plays it; the lobby runs the signing rounds with the
 * same build and curve code.
 */
export async function hostLobby(
  name: string,
  guild: Guild,
  playerKey: PlayerKey,
  teamLobby: boolean,
  hostedTeamSize: LobbyTeamSize,
  queued?: Omit<QueuedPlan, "onDone">,
  ranked?: RankedPlay,
  handover?: WireLobbyHandover,
): Promise<HostedLobby> {
  // A queued lobby meets in its group's room, which no lobby key can
  // name, and goes by the group's id, as every member of it knows it.
  const code = queued?.group.groupId ?? handover?.code ?? generateLobbyCode(secureBytes);
  const lobbyRoom =
    queued === undefined ? await deriveLobbyRoom(code) : publicRoom(queued.group.room);
  /** The match this lobby last started: `__captureMatchTick` reads its tick (#4866). */
  let playing: MatchHost | undefined;
  let settle: () => void = () => undefined;
  const done = new Promise<void>((resolve) => {
    settle = resolve;
  });
  // Best effort: a page going away tells its guests, rather than leaving
  // them to wait out a dropped host's reconnect window (#515). Added
  // before the room exists, so it runs before a transport's own pagehide
  // leave, while there is still a room to say it in.
  const onPageHide = (): void => {
    void close();
  };
  window.addEventListener("pagehide", onPageHide);
  // Whether the host sits in its relay rooms: the lobby host, made below, says (#2527).
  const relayRooms = relayRoomsSwitch();
  // A queued lobby is open from the start, and its group is on its way.
  const link =
    queued === undefined
      ? linkLobbyRoom({ selfId: roomSelfId(), join: () => joinHostRoom(lobbyRoom, relayRooms) })
      : undefined;
  // Offered while the host is in its room, a match included: a guest
  // reconnecting through the relay (#1764) needs it then too.
  const hold =
    queued === undefined ? holdLobbyRelay(lobbyRoom, roomSelfId(), () => name) : undefined;
  const host = createLobbyHost({
    transport: link ?? joinRoom(lobbyRoom),
    code,
    proofKey: lobbyRoom.proofKey,
    mapIds: arenaIds(),
    trackIds: TRACKS.map((track) => track.id),
    modeMaps: modeMapIds(),
    mapTeamSizes: mapTeamSizes(),
    hostedTeamSize,
    startMatch: (plan) => (playing = startMatch(plan)),
    teamLobby,
    random: lobbyRandom(import.meta.env.VITE_VIBEWARS_LOBBY_SEED),
    verifyPlayerProof,
    ...(ranked === undefined ? {} : { ranked: rankedHost(ranked) }),
    ...(handover === undefined ? {} : { handover, hostKey: playerKey }),
    ...(queued === undefined
      ? // Its party queues for a team mode under a group its room id names
        // (#1766), and its host leaving hands it over on a fresh key (#4753).
        {
          matchmaking: { roomId: lobbyRoom.roomId, verifyTicketSig, newNonce: newQueueNonce },
          newCode: () => generateLobbyCode(secureBytes),
        }
      : {
          queued: {
            ...queued,
            onDone: () => {
              settle();
            },
          },
        }),
  });
  // Asks heard while the host is in its room; who they admit is the host's call.
  const asks =
    queued === undefined
      ? watchLobbyRelayAsks(lobbyRoom, (peerId, pub, askedAtMs) => {
          host.relayAsk(peerId, pub, askedAtMs);
        })
      : undefined;
  const stopRelayMembers = relayRooms.follow(host);
  const stopRelayRooms = host.onRelayRooms((wanted) => {
    relayRooms.set(wanted);
  });
  const stopFollowing =
    link === undefined
      ? () => undefined
      : host.onReach((reach) => {
          link.follow(reach);
          asks?.follow(needsRoom(reach));
        });
  // `?frametiming` (#3499): what each host beat costs the page's main thread.
  const timing = frameTiming();
  const stopClock = startHostClock((seconds) => {
    const start = timing === undefined ? 0 : performance.now();
    host.advance(seconds);
    timing?.host.push(performance.now() - start);
    publishMatchTick(matchTickOf(playing));
  });
  let closed = false;
  const close = async (moveTo?: string): Promise<void> => {
    if (closed) {
      return;
    }
    closed = true;
    window.removeEventListener("pagehide", onPageHide);
    stopFollowing();
    stopClock();
    publishMatchTick(null);
    stopRelayRooms();
    stopRelayMembers();
    asks?.close();
    hold?.close();
    await host.close(moveTo);
  };
  try {
    const lobby = await joinLobby({
      transport: host.local,
      code,
      // On its local link, inside the host's key gate.
      proofKey: null,
      name,
      // The host reaches itself without a relay.
      relayPub: null,
      playerKey,
      claim: () => leaderboard.claim(playerKey.pubkey),
      cosmetics: signSelection(playerKey, cosmeticsStore.choice(), Date.now()),
      ...guild,
      timeoutMs: JOIN_TIMEOUT_MS,
      // The host is one of its own group: it proves its ticket like the rest.
      ...(queued === undefined ? { roomId: lobbyRoom.roomId } : { queued }),
      ...(ranked === undefined ? {} : { ranked }),
    });
    holdInLobby(lobby, hold);
    loadMapsOf(lobby);
    return {
      lobby,
      done,
      close,
      setOpen: (open) => {
        host.setOpen(open);
      },
      teamPlan: (selfKey) => host.teamPlan(selfKey),
    };
  } catch (error) {
    await close();
    throw error;
  }
}

/** The match each guest's lobby plays now (#4110), for its page's `pagehide`. */
const playing = new WeakMap<
  LobbyConnection,
  { readonly matchId: string; readonly connection: PeerMatchConnection }
>();

/** Each coded lobby's code, by its guest's connection: a queued room's match is not taken back. */
const codedLobbies = new WeakMap<LobbyConnection, string>();

/** The seat each guest's lobby is still taking back (#5874), until it is in its match or gave up. */
const takingBack = new WeakMap<LobbyConnection, RejoinRecord>();

/**
 * What a page going away from `lobby`, whose code is `code`, leaves for
 * the next one to take its seat back (#4110): only while its match runs,
 * and once the host gave both tokens.
 */
function rejoinRecordOf(
  lobby: LobbyConnection,
  code: string,
): Omit<RejoinRecord, "expiresAt"> | undefined {
  const now = playing.get(lobby);
  const ticket = lobby.returnTicket();
  if (now === undefined || ticket === undefined || lobby.watchMatch()?.matchId !== now.matchId) {
    return undefined;
  }
  return {
    code,
    hostId: ticket.hostId,
    matchId: now.matchId,
    playerId: now.connection.selfSessionId,
    lobbyToken: ticket.token,
    matchToken: now.connection.rejoinToken,
  };
}

/**
 * The guest of `lobby` is out of its match (#4329): the record its entry
 * left goes. Another tab's, such as its host's in the same browser, stays.
 * A rejoin still under way is given up: its page leaves nothing (#5874).
 */
export function forgetRejoin(lobby: LobbyConnection | undefined): void {
  if (lobby === undefined) {
    return;
  }
  takingBack.delete(lobby);
  if (codedLobbies.has(lobby) && playing.has(lobby)) {
    clearRejoinRecord();
  }
}

/**
 * Join the lobby `code` names, hosted on another peer's browser; with
 * `queued`, a Random Arena group's lobby in the group's room, `code` the
 * group's id. With `rejoin`, a page back from a reload takes its seat
 * back (#4110), and gives up when the host's hold does. With `heir`, a
 * player key, it follows a handover (#4753): only a host proving that
 * key is joined.
 */
export async function joinLobbyByCode(
  code: string,
  name: string,
  guild: Guild,
  playerKey: PlayerKey,
  queued?: QueuedSeat,
  ranked?: RankedPlay,
  rejoin?: RejoinRecord,
  heir?: string,
): Promise<LobbyConnection> {
  // Refused before any derivation or relay traffic.
  if (queued === undefined && !isLobbyCode(code)) {
    throw new NotALobbyKeyError();
  }
  const lobbyRoom =
    queued === undefined ? await deriveLobbyRoom(code) : publicRoom(queued.group.room);
  // Best effort, as a host's: a page going away frees its seat now, rather
  // than having it held as for a drop (#1764). Added before the room
  // exists, so it runs before the transport's own pagehide leave. In a
  // coded lobby's match, the seat is held and the next page takes it
  // back (#4110); a queued room's is not.
  let joined: LobbyConnection | undefined;
  const onPageHide = (): void => {
    const record =
      joined === undefined || queued !== undefined ? undefined : rejoinRecordOf(joined, code);
    if (record !== undefined) {
      writeRejoinRecord({
        ...record,
        expiresAt: Date.now() + RECONNECT_WINDOW_SECONDS * 1000,
      });
      void joined?.leaveAsDrop();
      return;
    }
    const held = joined === undefined ? rejoin : takingBack.get(joined);
    if (held !== undefined) {
      // Gone again before it was back in (#5874): the next page tries, until
      // the hold the first drop set. Between the host's refusal and the
      // lobby's close this leaves a dead seat's: that page is refused and told.
      const ticket = joined?.returnTicket();
      writeRejoinRecord(
        ticket === undefined ? held : { ...held, hostId: ticket.hostId, lobbyToken: ticket.token },
      );
      void joined?.leaveAsDrop();
      return;
    }
    // Out of its match: the record its entry left is no seat (#4329).
    forgetRejoin(joined);
    void joined?.disconnect();
  };
  window.addEventListener("pagehide", onPageHide);
  if (rejoin !== undefined) {
    // This listener has the record from here (#5874): one writer, never two.
    releaseRejoinRecord();
  }
  const guest = joinGuestRoom(lobbyRoom);
  const room = guest.transport;
  try {
    // Every `lobby-join` carries it, so holders can seal this page logins (#2529).
    const relayPub = await guest.relayPub();
    joined = await joinLobby({
      transport: room,
      code,
      proofKey: lobbyRoom.proofKey,
      name,
      relayPub,
      playerKey,
      claim: () => leaderboard.claim(playerKey.pubkey),
      cosmetics: signSelection(playerKey, cosmeticsStore.choice(), Date.now()),
      ...guild,
      timeoutMs:
        rejoin === undefined ? JOIN_TIMEOUT_MS : Math.max(0, rejoin.expiresAt - Date.now()),
      ...(queued === undefined ? { roomId: lobbyRoom.roomId } : { queued }),
      ...(ranked === undefined ? {} : { ranked }),
      ...(heir === undefined ? {} : { heir: { pubkey: heir, verify: verifyHostProof } }),
      ...(rejoin === undefined
        ? {}
        : { rejoin: { hostId: rejoin.hostId, token: rejoin.lobbyToken } }),
    });
    guest.reached(joined.getSnapshot().hostId);
    if (queued === undefined) {
      codedLobbies.set(joined, code);
    }
    if (rejoin !== undefined) {
      takingBack.set(joined, rejoin);
    }
    joined.onRelayOffers(({ holders }) => {
      guest.listed(holders);
    });
    joined.onRelayCred(({ from, seal }) => {
      guest.fromMember(from, seal);
    });
    joined.onClosed(() => {
      window.removeEventListener("pagehide", onPageHide);
    });
    // Any member's relay is offered to the lobby's joiners, not only the host's (#2527).
    holdInLobby(
      joined,
      holdLobbyRelay(lobbyRoom, roomSelfId(), () => name),
      guest,
    );
    loadMapsOf(joined);
    return joined;
  } catch (error) {
    window.removeEventListener("pagehide", onPageHide);
    await room.leave();
    throw error;
  }
}

/** A queued lobby's countdown, from everyone seated to the match: the versus splash's time. */
export const QUEUED_COUNTDOWN_SECONDS = 5;
/** How long a queued match's result stays on the HUD before the queue's ended view (#881). */
export const QUEUED_RESULT_SECONDS = 4;
/** How long a team match's result stays, counting down to its next match or the menu (#1997). */
export const TEAM_RESULT_SECONDS = 20;
/**
 * How long a winning team's ended view, once up, counts down to its next
 * match together (#882, #4752): it comes up `QUEUED_RESULT_SECONDS` after
 * the result.
 */
export const STAY_TOGETHER_SECONDS = 15;
/** How long the ended view, from when it is up, counts down a win with no whole team to queueing again alone (#4752). */
export const AUTO_REQUEUE_SECONDS = 10;
/**
 * The host's window for Stay together runs from the moment its lobby is
 * back from the match, which is the result: the HUD's seconds, the ended
 * view's, and this much for the last vote to arrive.
 */
export const STAY_TOGETHER_GRACE_SECONDS = 2;
export const STAY_TOGETHER_WINDOW_SECONDS =
  QUEUED_RESULT_SECONDS + STAY_TOGETHER_SECONDS + STAY_TOGETHER_GRACE_SECONDS;
/**
 * When a winning team's countdown reaches 0, by `Date.now`, its lobby
 * back from the match at `matchOverAt` (#4781): when the host's window
 * runs out and it forms the party, so the team queues on the 0.
 */
export function stayTogetherEndsAt(matchOverAt: number): number {
  return matchOverAt + STAY_TOGETHER_WINDOW_SECONDS * 1000;
}
/**
 * From signing the host's party proposal (#1078), how long a member waits
 * for its answer: the host's consent window, and the same grace.
 */
export const PARTY_ANSWER_MS = PARTY_CONSENT_MS + STAY_TOGETHER_GRACE_SECONDS * 1000;
/**
 * How often the queue client ticks, in seconds of the host clock: often
 * enough that the wait reads smoothly, and a settle window ends close to
 * on time, without a formation hash every beat.
 */
const QUEUE_TICK_SECONDS = 0.25;

/** How long entering a bot-free queue waits for the leaderboard (#3575). */
const LEADERBOARD_QUEUE_WAIT_MS = 3_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** What the shell hears from a Random Arena queue. */
export interface RandomArenaEvents {
  /** The queue moved on: every state, `searching` again after a group fell through. */
  readonly onState: (state: QueueState) => void;
  /** Seated in the group's lobby; `hosted` when this tab hosts it. The shell owns both now. */
  readonly onLobby: (lobby: LobbyConnection, hosted: HostedLobby | undefined) => void;
  /** The group's lobby would not have this ticket: the queue is over, and this says why. */
  readonly onRefused: (notice: string) => void;
  /** The group's lobby could not be entered; the queue goes on. */
  readonly onEnterFailed: (error: unknown) => void;
  /** A party member's leader is gone from the queue (#882): this place is over. */
  readonly onPartyGone: () => void;
  /** This player signed its ranked match's start (#3680): the match waits on the other seats. */
  readonly onRankedConfirming: () => void;
  /** Its ranked match was cancelled before it began (#3680): a seat did not confirm. */
  readonly onRankedCancelled: () => void;
  /** Its ranked match's receipt went out to the relays (#3680). */
  readonly onRankedPublished: () => void;
}

/**
 * How this tab plays a ranked group's match (ADR-0055, #3680), as
 * the player key with `characterId`: chained on its last receipt, it
 * publishes every result round it signs under that round's own address,
 * as the evidence that it signed, and then the receipt, once, keeping its
 * hash as the next `prev`.
 */
export function rankedPlayOf(
  playerKey: PlayerKey,
  characterId: string,
  events: Pick<RandomArenaEvents, "onRankedConfirming" | "onRankedCancelled" | "onRankedPublished">,
  storage: Storage,
): RankedPlay {
  // A host hands its receipt on twice: as the lobby's host, and to its own player.
  let published = false;
  // Called mid-tick, as a match record is: a throw must not cost the match its end.
  const publish = (receipt: RankedReceipt, address: string): void => {
    try {
      publishReceipt(receipt, address);
    } catch (error) {
      console.warn("[web] could not publish the ranked receipt", error);
    }
  };
  return {
    characterId,
    prev: loadRankedPrev(storage, playerKey.pubkey),
    buildHash: __VIBEWARS_BUILD__,
    crypto: receiptCrypto,
    work: (startHash) => rankedWork(startHash, playerKey.pubkey),
    leaderboard,
    onStartSigned: events.onRankedConfirming,
    onCancel: events.onRankedCancelled,
    onResultSigned: (partial, round) => {
      publish(partial, partialAddress(partial.start.matchId, round, playerKey.pubkey));
    },
    onReceipt: (receipt, partial) => {
      if (published) {
        return;
      }
      published = true;
      const { matchId } = receipt.start;
      // A host-left receipt holds this player's signature alone, as a round's does.
      publish(
        receipt,
        partial ? hostLeftAddress(matchId, playerKey.pubkey) : receiptAddress(matchId),
      );
      saveRankedPrev(storage, playerKey.pubkey, receipt, receiptCrypto.sha256);
      events.onRankedPublished();
    },
  };
}

/** The lobby host's side of `play` (#3680): its signing rounds, and its receipt published first. */
function rankedHost(play: RankedPlay): RankedHostOptions {
  return {
    buildHash: play.buildHash,
    crypto: play.crypto,
    nowSeconds: () => Date.now() / 1000,
    onReceipt: (receipt) => {
      play.onReceipt(receipt, false);
    },
  };
}

/**
 * A board, and a fresh member key made on it, for a winner who presses
 * *Stay together* (#882): the key goes to the host, and the board to the
 * party's queue if it forms. Closed by whoever drops it.
 */
export function openPartyBoard(): { readonly board: NostrQueue; readonly key: TicketKey } {
  const board = joinQueueBoard();
  return { board, key: board.newTicketKey() };
}

/** A team that stayed together (#882), as this member brings it to the queue. */
export interface PartyPlace {
  readonly party: QueueParty;
  /** The board `party.key` was made on: the Nostr board signs only with its own keys. */
  readonly board: NostrQueue;
}

/** This page's `checkTransportNat`, once it was asked for: a NAT does not change under a tab. */
let natCheck: Promise<boolean> | undefined;

/**
 * Start this page's NAT check (#2090) if it has not been, so it runs
 * while the player is still on their way into the queue.
 */
export function startNatCheck(): void {
  void natHint();
}

function natChecked(): Promise<boolean> {
  natCheck ??= checkTransportNat();
  return natCheck;
}

/**
 * The `hardNat` this tab's tickets carry (#2090): never with a relay of
 * the player's own (#972), which makes them reachable, else `checkTransportNat`.
 */
function natHint(): Promise<boolean> {
  return loadRelay() === undefined ? natChecked() : Promise.resolve(false);
}

/** One player's place in the Random Arena queue (#880). */
export interface RandomArenaQueue {
  /**
   * Withdraw at once and close the board. A lobby already handed to the
   * shell is the shell's to leave; one still being joined is left here.
   */
  leave(): void;
}

/**
 * Call `leave` when `target`'s page goes away (#1881), so a closed tab
 * withdraws its ticket rather than leaving others to match it until it
 * expires. Best effort; the returned call stops listening.
 */
export function leaveOnPageHide(target: EventTarget, leave: () => void): () => void {
  const onPageHide = (): void => {
    leave();
  };
  target.addEventListener("pagehide", onPageHide);
  return () => {
    target.removeEventListener("pagehide", onPageHide);
  };
}

/**
 * Queue for a Random Arena of `mode` as `name` of `guild`
 * (#854 C1–C7): a ticket on the board `joinQueueBoard` picks, ticked from
 * the host clock so a background tab keeps its place. When a group
 * settles, this tab hosts its lobby or joins it; a lobby that never fills,
 * or loses its host before the match, puts the player back in the queue
 * with their place. The board closes when the player leaves or the match
 * starts, not on entering the lobby, since a lobby that falls through
 * queues again on it. With `party`, it queues as a member of a team that
 * stayed together, or of a team mode's party (#1766); with `teamPlan`,
 * as that party's host, which sends the match's host its side's seats
 * once in the match's lobby (ADR-0042). A Heroes' Ascent queues at
 * `ascentRound` (#1996), every other mode at `null`, and its player
 * brings `ascentMorale` (#2686), the run's from the last map; 0 elsewhere.
 * A party still holding the Hall says since when, in `holdsHallSince` (#2701).
 * It plays as `characterId`, which a ranked group's match (#3680) signs with.
 */
export function enterQueue(
  mode: QueueMode,
  ascentRound: number | null,
  ascentMorale: number,
  holdsHallSince: number | null,
  name: string,
  guild: Guild,
  playerKey: PlayerKey,
  characterId: string,
  events: RandomArenaEvents,
  party?: PartyPlace,
  teamPlan?: HostedLobby["teamPlan"],
): RandomArenaQueue {
  const queue = party?.board ?? joinQueueBoard();
  /** Made once the NAT hint is in (#2090), unless the player left first. */
  let client: QueueClient | undefined;
  let done = false;
  let sinceTick = 0;
  const stopClock = startHostClock((seconds) => {
    sinceTick += seconds;
    if (sinceTick >= QUEUE_TICK_SECONDS) {
      sinceTick = 0;
      void client?.tick();
    }
  });
  const stopPageHide = leaveOnPageHide(window, () => {
    finish();
  });

  /** Stop queueing for good; whether this call was the one that stopped it. */
  const finish = (): boolean => {
    if (done) {
      return false;
    }
    done = true;
    stopClock();
    stopPageHide();
    client?.leave();
    queue.close();
    return true;
  };

  /** Host the group's lobby, or join it, and hand it to the shell. */
  const meet = async (
    group: FormedGroup,
    key: TicketKey,
    queueClient: QueueClient,
  ): Promise<void> => {
    queueClient.enteredLobby();
    // Every ticket brought no bot: this player signs the match, and it is published (#3680).
    const ranked = group.ranked
      ? rankedPlayOf(playerKey, characterId, events, localStorage)
      : undefined;
    let lobby: LobbyConnection;
    let hosted: HostedLobby | undefined;
    try {
      // Its one map (#5798): the match starts as soon as the group is seated.
      await loadArenaMap(group.mapId);
      if (group.hostTicketId === key.ticketId) {
        // A queued lobby plays its group's size, never a Hosted Game's.
        hosted = await hostLobby(
          name,
          guild,
          playerKey,
          false,
          4,
          {
            group,
            key,
            verifyTicketSig,
            ascentMorale,
            countdownSeconds: QUEUED_COUNTDOWN_SECONDS,
            timeoutSeconds: FORMATION_TIMEOUT_MS / 1000,
            stayTogetherSeconds: STAY_TOGETHER_WINDOW_SECONDS,
            onFellThrough: (noShows) => {
              if (!done) {
                queueClient.fellThrough(noShows);
              }
            },
          },
          ranked,
        );
        lobby = hosted.lobby;
      } else {
        lobby = await joinLobbyByCode(
          group.groupId,
          name,
          guild,
          playerKey,
          {
            group,
            key,
            verifyTicketSig,
            ascentMorale,
          },
          ranked,
        );
      }
    } catch (error) {
      if (done) {
        return;
      }
      if (
        error instanceof LobbyRefusedError &&
        (error.reason === "not-admitted" || error.reason === "ticket-used")
      ) {
        finish();
        events.onRefused(joinFailureNotice(error, location, loadRelay() !== undefined));
        return;
      }
      events.onEnterFailed(error);
      // A host that never answered is skipped next time, as a no-show is.
      queueClient.fellThrough(error instanceof LobbyNoAnswerError ? [group.hostTicketId] : []);
      return;
    }
    if (done) {
      await lobby.disconnect();
      await hosted?.close();
      return;
    }
    if (isTeamQueueMode(mode)) {
      const seats = teamPlan?.(key.ticketId);
      if (seats !== undefined) {
        lobby.sendTeamPlan(seats);
      }
    }
    lobby.onMatchStarting(() => {
      finish();
    });
    lobby.onClosed((reason) => {
      if (done) {
        return;
      }
      if (hosted !== undefined) {
        void hosted.close();
        if (reason === "fell-through") {
          // `onFellThrough` has queued again, naming who never came.
          return;
        }
      }
      // The group is gone before its match: queue again, keeping the place.
      queueClient.fellThrough([]);
    });
    events.onLobby(lobby, hosted);
  };

  /** A side with no empty seat brings no bot, so its match is ranked (ADR-0055). */
  const botFree = !isTeamQueueMode(mode) || (party?.party.members.length ?? 1) === teamSizeOf(mode);

  const start = async (): Promise<void> => {
    // A bot-free ticket claims from a board as fresh as can be (#3575),
    // so the other seats' copies mostly agree; a slow fetch is not waited
    // for past `LEADERBOARD_QUEUE_WAIT_MS`, as every heartbeat reads it again.
    const [hardNat] = await Promise.all([
      natHint(),
      botFree ? Promise.race([leaderboard.refetch(), delay(LEADERBOARD_QUEUE_WAIT_MS)]) : undefined,
    ]);
    if (done) {
      return;
    }
    const started = createQueueClient({
      board: queue.board,
      mode,
      ascentRound,
      holdsHallSince,
      ...(party === undefined ? {} : { party: party.party }),
      claim: () => leaderboard.claim(playerKey.pubkey),
      now: () => Date.now(),
      newTicketKey: () => queue.newTicketKey(),
      round: (round) =>
        round !== null && round >= ASCENT_PROGRESSION.length
          ? undefined
          : {
              mapPool: queueMapPool(mode, round),
              teamCount: queueTeamCount(mode, round),
              skipping: queueSkipping(mode, round),
              slotted: queueSlotted(mode, round),
            },
      hardNat,
    });
    client = started;
    started.onChange((state) => {
      if (state.kind === "party-gone") {
        finish();
        events.onPartyGone();
        return;
      }
      events.onState(state);
      if (state.kind === "in-lobby") {
        void meet(state.group, state.key, started);
      }
    });
    events.onState(started.state);
  };
  // The screen is searching at once, not once the NAT hint is in (#2090).
  events.onState(startingQueueState(mode));
  void start();

  return {
    leave: () => {
      finish();
    },
  };
}

/**
 * The last line of an unreachable host's notice on a page that may have
 * come over IPv6 loopback (#707): Firefox gathers no ICE candidates there,
 * and `localhost` goes to `::1` first when something listens on it.
 * Nothing redirects, since saved characters live with the origin and
 * would seem lost.
 */
export function loopbackHint(port: string): string {
  return t("session.loopbackHint", {
    address: `http://127.0.0.1${port === "" ? "" : `:${port}`}`,
  });
}

/** Hostnames a page may have reached over `::1`. */
const IPV6_LOOPBACK_NAMES: readonly string[] = ["localhost", "[::1]"];

/**
 * What the menu says when hosting or joining failed with `error`, on the
 * page at `where` (the app passes `location`). `relayed` is whether the
 * player has a TURN relay saved (#972): without one, an unreachable host
 * is the thing a relay fixes, so the notice says so.
 */
export function joinFailureNotice(
  error: unknown,
  where: { readonly hostname: string; readonly port: string },
  relayed: boolean,
): string {
  if (error instanceof NotALobbyKeyError) {
    // Not a 43-character lobby key (#2100). Nothing was sent anywhere.
    return t("session.notAKey");
  }
  if (error instanceof LobbyNoAnswerError) {
    // As far as the join got: past that, a wrong key and an unreachable
    // host still cannot be told apart.
    switch (error.trouble) {
      // No relay socket opened: the joiner never got as far as looking (#707).
      case "no-relay":
        return t("session.noRelay");
      // A host was found and offered a connection that never came up (#707);
      // a TURN relay is what fixes it, if none is saved (#972).
      case "peer-unreachable":
        return [
          t("session.peerUnreachable"),
          ...(relayed ? [] : [t("session.turnRelayHint")]),
          ...(IPV6_LOOPBACK_NAMES.includes(where.hostname) ? [loopbackHint(where.port)] : []),
        ].join("\n");
      // #15's wording: a wrong key, an unreachable host and a closed, empty
      // lobby, whose host is in no room (#1682), cannot be told apart.
      case null:
        return t("session.noAnswer");
    }
  }
  if (error instanceof LobbyRefusedError) {
    switch (error.reason) {
      case "protocol-mismatch":
        return t("session.protocolMismatch");
      case "lobby-full":
        return t("session.lobbyFull");
      // A Team Arena whose party has as many players as a side (#2107).
      case "party-full":
        return t("session.partyFull");
      // Told only after the key proof (#1682): a closed lobby with guests is still in its room.
      case "closed":
        return t("session.lobbyClosed");
      case "host-left":
        return t("session.hostClosed");
      case "removed":
        return t("session.removed");
      // A queued lobby (#871) turned this ticket away: its proof did not hold, or it is seated already.
      case "not-admitted":
        return t("session.notAdmitted");
      case "ticket-used":
        return t("session.ticketUsed");
      // A join whose player key the host could not confirm (#2706).
      case "unproven":
        return t("session.unproven");
      // #854 C7's wording.
      case "fell-through":
        return t("session.fellThrough");
    }
  }
  return t("session.couldNotJoin");
}

/** Where a guest's host went (#1553): the key it left for, and who it is. */
export interface HostMove {
  readonly code: string;
  readonly host: string;
  /**
   * The player keys of the lobby's other humans as it moved (#4753): a
   * lobby whose host is one of them was handed over, not moved to.
   */
  readonly fellows: readonly string[];
  /** The player key a handover names its host (#4753): `code` is joined only under it. */
  readonly successor: string | null;
  /** The lobby handed to this player (#4753): it hosts `code` on these. */
  readonly handover: WireLobbyHandover | undefined;
}

/** A lobby member as `watchHostMove` and `handoverNotice` read it. */
interface MovePlayer {
  readonly name: string;
  readonly isHost: boolean;
  readonly playerPubkey: string | null;
}

/**
 * Note where `lobby`'s host goes if it moves on (#1553), or hands this
 * player the lobby (#4753). The returned function, called once the lobby
 * has closed, says where to follow and forgets it: a lobby that closed
 * after a move gets no host-left notice, since its guests are already on
 * their way.
 */
export function watchHostMove(lobby: {
  onMove(handler: (code: string, successor: string | null) => void): void;
  onHandover(handler: (handover: WireLobbyHandover) => void): void;
  getSnapshot(): { readonly players: readonly MovePlayer[] };
}): () => HostMove | undefined {
  let moved: HostMove | undefined;
  const note = (
    code: string,
    successor: string | null,
    handover: WireLobbyHandover | undefined,
  ): void => {
    const { players } = lobby.getSnapshot();
    moved = {
      code,
      host: players.find((p) => p.isHost)?.name ?? "",
      fellows: players.flatMap(({ isHost, playerPubkey }) =>
        isHost || playerPubkey === null ? [] : [playerPubkey],
      ),
      successor,
      handover,
    };
  };
  lobby.onMove((code, successor) => {
    note(code, successor, undefined);
  });
  lobby.onHandover((handover) => {
    note(handover.code, null, handover);
  });
  return () => {
    const taken = moved;
    moved = undefined;
    return taken;
  };
}

/**
 * What a follower of `move` is told once in the lobby of `players`
 * (#4753): its host was one of the old lobby's own, so the lobby was
 * handed over; `undefined` for a host followed elsewhere.
 */
export function handoverNotice(move: HostMove, players: readonly MovePlayer[]): string | undefined {
  const host = players.find((p) => p.isHost);
  const key = host?.playerPubkey;
  return host !== undefined && key != null && move.fellows.includes(key)
    ? t("lobby.hostHandedOver", { name: move.host, successor: host.name })
    : undefined;
}

/** What following a host takes from the shell (#1553); `T` is a joined lobby. */
export interface FollowSteps<T> {
  /** Join the lobby `code`; rejects when it cannot. */
  readonly join: (code: string) => Promise<T>;
  /** Whether the tab moved on while the join waited. */
  readonly movedOn: () => boolean;
  /** In: the tab sits in it. */
  readonly seat: (joined: T) => void;
  /** In, but the tab moved on meanwhile: leave it again. */
  readonly drop: (joined: T) => Promise<void>;
  /**
   * Not in: the tab opens a fresh own lobby, Closed as every new one is,
   * and shows `notice`, unless it moved on and there is none to show.
   */
  readonly fallBack: (notice: string | undefined) => void;
}

/**
 * Follow a guest's host to the lobby it moved to (#1553). A join that
 * fails, or is refused because that lobby is closed, falls back to a
 * fresh own lobby and says whom it could not follow; `where` and
 * `relayed` are as for `joinFailureNotice`.
 */
export async function followHost<T>(
  move: HostMove,
  steps: FollowSteps<T>,
  where: { readonly hostname: string; readonly port: string },
  relayed: boolean,
): Promise<void> {
  let joined: T;
  try {
    joined = await steps.join(move.code);
  } catch (error) {
    console.warn("[web] could not follow the host", error);
    steps.fallBack(
      steps.movedOn()
        ? undefined
        : t("session.couldNotFollow", {
            host: move.host,
            reason: joinFailureNotice(error, where, relayed),
          }),
    );
    return;
  }
  if (steps.movedOn()) {
    await steps.drop(joined);
    return;
  }
  steps.seat(joined);
}

/** What the lobby says when the host refused something this player asked for, once joined (#1194). */
export function lobbyRefusalNotice(reason: LobbyRefusal): string {
  switch (reason) {
    case "lobby-full":
      return t("session.lobbyFull");
    case "party-full":
      return t("session.partyFull");
    case "not-host":
      return t("session.notHost");
    // A map picked outside a Hosted Game (#1994).
    case "not-pickable":
      return t("session.notPickable");
    // A Team Lobby's refusals (#1460).
    case "invalid-proposal":
      return t("session.proposalRefused");
    case "invalid-vote":
      return t("session.voteRefused");
    case "slot-taken":
      return t("session.seatTaken");
    case "invalid-slot":
      return t("session.seatRefused");
    case "ascent-locked":
      return t("session.ascentLocked");
    case "in-match":
      return t("session.removeInMatch");
    default:
      return t("session.refused");
  }
}

/** What the lobby says when the host's own start did not happen (#5849); `detail` as `WireLobbyNote`'s. */
export function startRejectionNotice(reason: LobbyStartRejection, detail = 0): string {
  switch (reason) {
    case "no-team":
      return t("session.startNoTeam");
    case "not-ready":
      return t("session.startNotReady");
    case "team-too-big":
      return t("session.startTeamTooBig", { size: detail });
    case "side-too-big":
      return t("session.startSideTooBig", { size: detail });
    case "team-mode-queues":
      return t("session.startTeamModeQueues");
    case "match-not-created":
      return t("session.startMatchNotCreated");
  }
}

/** What the lobby says of a host's notice (#5849); `detail` and `team` as `WireLobbyNote`'s. */
export function lobbyNoticeText(notice: LobbyNotice, detail = 0, team = 0): string {
  switch (notice) {
    case "team-full":
      return t("session.teamFull", { team });
    case "party-too-big": {
      const fits = TEAM_ARENA_SIZES.filter((size) => size >= detail);
      const sizes = formatList(
        fits.map((size) => t("matches.sizeChip", { size })),
        "or",
      );
      return t("session.partyTooBig", { players: detail, sizes });
    }
    case "team-size-too-small":
      return t("session.teamSizeTooSmall", { team, players: detail });
    case "proposal-withdrawn":
      return t("session.proposalWithdrawn", { size: detail });
  }
}

/** What the menu says when the lobby closed for `reason`. */
export function lobbyClosedNotice(reason: LobbyClosedReason): string {
  switch (reason) {
    case "host-left":
      return t("session.hostClosed");
    // True whichever side dropped: a guest cannot tell its own drop from the host's.
    case "connection-lost":
      return t("session.connectionLost");
    case "fell-through":
      return t("session.fellThrough");
    case "removed":
      return t("session.removed");
  }
}

/** What ends a match for `state`: nothing while the host may still be there. */
export function matchEndedNotice(state: ConnectionState): string | undefined {
  switch (state) {
    case "online":
    case "reconnecting":
      return undefined;
    // True whichever side dropped: a guest cannot tell its own drop from the host's.
    case "lost":
      return t("app.lostMatch");
    case "host-left":
      return t("queue.hostLeft");
  }
}

/** How each of the match host's refusals reads (the wire carries only the reason). */
const MATCH_REFUSALS: Readonly<Record<MatchRefusedError["reason"], MessageKey>> = {
  "protocol-mismatch": "session.protocolMismatch",
  "match-full": "session.matchFull",
  "match-over": "session.matchOver",
  "not-a-spectator": "session.notASpectator",
  "wrong-match": "session.wrongMatch",
};

/**
 * What the player is told when the match would not let them in. A lazy
 * import that failed is a chunk a newer deploy removed (#1268) or the
 * network dropped (#5848): a reload mends both, and the build banner says
 * which.
 */
export function matchFailureNotice(error: unknown): string | undefined {
  if (error instanceof MatchRefusedError) {
    return t(MATCH_REFUSALS[error.reason]);
  }
  if (isStaleChunkError(error)) {
    return t("buildBanner.chunkLost");
  }
  return undefined;
}

/**
 * `build` as the plain JSON a `hello` carries: an absent secondary
 * profession is dropped, which the host's parser reads as none.
 */
function wireBuild(build: PlayerBuild | undefined): JsonValue {
  return build === undefined ? null : (JSON.parse(JSON.stringify(build)) as JsonValue);
}

/**
 * Play the lobby's match `start` announced, as `name` of `guild`, with
 * `build`; with `rejoin`, a page back from a reload takes the seat it
 * held back (#4110).
 */
export async function connectMatchFor(
  lobby: LobbyConnection,
  start: MatchStarting,
  name: string,
  guild: Guild,
  build: PlayerBuild | undefined,
  keepReplay: (recorded: RecordedReplay) => void,
  rejoin?: RejoinRecord,
): Promise<PeerMatchConnection> {
  const hello: PeerHello = {
    protocolVersion: PROTOCOL_VERSION,
    name,
    ...guild,
    build: wireBuild(build),
    rejoin: null,
  };
  const connection = await connectMatch({
    transport: start.transport,
    hostId: lobby.getSnapshot().hostId,
    hello,
    timeoutMs: MATCH_TIMEOUT_MS,
    replays: { sha256, keep: keepReplay },
    ...(rejoin === undefined
      ? {}
      : { rejoin: { playerId: rejoin.playerId, token: rejoin.matchToken } }),
  });
  playing.set(lobby, { matchId: start.matchId, connection });
  takingBack.delete(lobby);
  // Left as the match is entered (#4329), so a reload finds it whatever
  // else the page did on its way out; the hold is set as it goes.
  const code = codedLobbies.get(lobby);
  const record = code === undefined ? undefined : rejoinRecordOf(lobby, code);
  if (record !== undefined) {
    writeRejoinRecord({ ...record, expiresAt: null });
  }
  return connection;
}

/**
 * `connection` with its map loaded (#5798): a watcher learns which only from
 * the host. Rejects if the host is lost meanwhile, as nobody listens yet.
 */
export async function withItsMap(connection: ObserverConnection): Promise<ObserverConnection> {
  let state: ConnectionState = "online";
  connection.onConnectionChange((next) => {
    state = next;
  });
  try {
    await loadFileMap(connection.map.id);
    if (matchEndedNotice(state) !== undefined) {
      throw new Error("the host was lost while the match's map loaded");
    }
  } catch (error) {
    void connection.disconnect();
    throw error;
  }
  return connection;
}

/** Watch the lobby's match `watch` names (#480), from no team. */
export async function observeMatchFor(
  lobby: LobbyConnection,
  watch: MatchToWatch,
): Promise<ObserverConnection> {
  const connection = await connectObserver({
    transport: watch.transport,
    hostId: lobby.getSnapshot().hostId,
    matchId: watch.matchId,
    timeoutMs: MATCH_TIMEOUT_MS,
  });
  return withItsMap(connection);
}
