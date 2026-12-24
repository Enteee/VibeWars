import {
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MORALE_CEILING,
  MORALE_FLOOR,
  STARTER_BUILDS,
  getProfession,
  pickSoloFoeBuild,
  pickStarterTeam,
  parsePlayerBuild,
  validatePlayerBuild,
  type PlayerBuild,
  type TeamCount,
  ELITE_ZAISHEN_MAP,
  drawZaishen,
} from "@vibewars/game-core";
import {
  MAX_HANDOVER_REMOVED,
  MAX_LOBBY_PLAYERS,
  PROTOCOL_VERSION,
  helloProtocolVersion,
  isTeamArenaSize,
  isTeamQueueMode,
  parsePeerChat,
  parsePeerLobbyHello,
  parsePeerLobbyLeave,
  parsePeerLobbySeat,
  parsePeerLobbyJoin,
  parsePeerLobbyProof,
  parsePeerPartyConsent,
  parsePeerRankedResultSig,
  parsePeerRankedStartSig,
  parsePeerRelayCredOut,
  parsePeerRelayHolding,
  parsePeerStayTogether,
  parseWireLobbyCommand,
  lobbyModeOfQueue,
  teamQueueModeOf,
  teamSizeOf,
  type Channel,
  type LobbyMode,
  type LobbyPhase,
  type LobbyTeamSize,
  type TeamArenaSize,
  type PeerLobbyJoin,
  type PeerLobbyChallenge,
  type PeerLobbySeat,
  type PeerRelayAdmit,
  type PeerRelayCredIn,
  type PeerRelayOffers,
  type LobbyRefusal,
  type LobbyStartRejection,
  type WireCape,
  type WireChatLine,
  type WireSharedTrack,
  type WireLobbyCommand,
  type WireLobbyNote,
  type WireLobbyState,
  type WireLobbyWelcome,
  type WireMatchStart,
  type TicketClaim,
  type WirePartyFormed,
  type WirePartyProposal,
  type WireLobbyHandover,
  type WireLobbyHeir,
  type WireLobbyMove,
  type WirePartySplit,
  type WireTeamChoice,
  type WireTeamProposalBuilds,
  type WireTeamLobby,
  type WireTeam,
  type WireTeamSide,
  type WireRankedCancel,
  type WireCosmetics,
  type WireSeatCosmetics,
  type WireRankedJoin,
  type WireRankedReceipt,
  type WireRankedResult,
  type WireRankedStart,
  type WireRankedStartSigs,
} from "@vibewars/game-protocol";
import {
  MAX_SEAT_NAME_LENGTH,
  ZERO_HASH,
  parseRankedStart,
  resultDigest,
  startDigest,
  startHash,
  validWork,
  RANKED_WORK_GRACE_MS,
  type RankedReceipt,
  type RankedResult,
  type RankedSeat,
  type RankedStart,
  type ReceiptCrypto,
} from "@vibewars/ranking";

import { equalSecrets } from "./constant-time.js";
import { MESSAGE_BURST, MESSAGES_PER_SECOND, MessageBudget } from "./intent-budget.js";
import type { LobbyCharacter, PartyPlanSeat } from "./lobby-connection.js";
import { keyGated } from "./key-gate.js";
import { createLocalPeer } from "./local-peer.js";
import type { PlayerKey, VerifyPlayerProof } from "./player-key.js";
import {
  RECONNECT_WINDOW_SECONDS,
  type MatchHost,
  type PlannedSeat,
  type PlannedSeats,
} from "./match-host.js";
import {
  sanitizeCharacterName,
  sanitizeChatText,
  sanitizeGuild,
  sanitizeName,
  sanitizeTeamBuildName,
  UNNAMED_TEAM_BUILD,
} from "./names.js";
import {
  admissionDigest,
  partyGroupId,
  type QueuedSeat,
  type VerifyTicketSig,
} from "./queue-admission.js";
import { ticketsOf, type FormedGroup } from "./queue-formation.js";
import { keepsParty } from "./party-lock.js";
import { createRelayAdmission } from "./relay-admission.js";
import { scopeTransport } from "./scoped-transport.js";
import { decideStayTogether } from "./stay-together.js";
import type { Json, Transport } from "./transport.js";

/**
 * The pre-match lobby, hosted in one player's browser (#15, #379): the
 * server's lobby room over a `Transport`. Peers say `lobby-join` to come
 * in, send `lobby-cmd`s, and get the whole lobby back on every change.
 * The host's own player is one more peer (`createLocalPeer`), and the
 * lobby's host is its match's host: when it goes, the lobby ends.
 *
 * Nothing here reads a clock: whoever drives it calls `advance`, which
 * runs the match while there is one.
 */

/**
 * Chat lines a peer may send (#479): five in five seconds, refilling one
 * a second. Its own budget, apart from the lobby's commands.
 */
export const CHAT_LINES_PER_SECOND = 1;
export const CHAT_BURST = 5;

/** A peer shares one music track in this long (#2745). */
export const SHARE_INTERVAL_MS = 10_000;

/** A member changes its name and guild once in this long (#3548): more are dropped. */
export const PROFILE_INTERVAL_MS = 2000;

/**
 * How often a present member is sent everything again (#5810), and how many
 * times at once, for a link that flaps: a resend costs the host far more
 * than the join that asks for it.
 */
export const RESYNC_INTERVAL_MS = 2000;
export const RESYNC_BURST = 3;

/**
 * From a party's proposal, on the lobby's clock, until each member must
 * have sent a consent that verifies, or the team splits (#1078).
 */
export const PARTY_CONSENT_MS = 5000;

/**
 * On the lobby's clock, from a Team Arena or Guild vs Guild party's
 * queueing, until it plays a warmup against bots while it waits (#3899).
 */
export const WARMUP_AFTER_MS = 30_000;

/** From a warmup's end until the next, the party still queued (#3899), over its result (#4749). */
export const WARMUP_GAP_MS = 10_000;

/**
 * From a `lobby-join`, on the lobby's clock, until its `lobby-proof`
 * must have come (#2706), or the join is refused.
 */
export const LOBBY_PROOF_MS = 10_000;

/**
 * The least time between two `relay-cred` the host forwards from one
 * holder to one member (#2529), on the lobby's clock. A holder remints
 * every 50 min, so a real one never meets it.
 */
export const RELAY_CRED_EVERY_MS = 60_000;

/**
 * The least time between two `relay-holding` changes of one member the
 * host applies (#5801), on the lobby's clock. Inside it the latest one
 * waits, and is applied when it ends.
 */
export const RELAY_HOLDING_EVERY_MS = 5_000;

/**
 * From a ranked start, on the lobby's clock, until every seat must have
 * signed it (ADR-0055), or the match is cancelled, unrated.
 */
export const RANKED_START_TIMEOUT_MS = 15_000;

/**
 * From a ranked result, on the lobby's clock, until every seat that did
 * not leave must have signed it (ADR-0055): one that has not is a leaver,
 * and the rest sign again. `RANKED_WORK_GRACE_MS` is added for a stamp
 * still being computed (#3746).
 */
export const RANKED_RESULT_TIMEOUT_MS = 30_000;

/**
 * From a handed-over lobby's start, on its clock, how long it lets in
 * the members its handover carries while closed, and keeps its room for
 * them (#4753): well past a follower's join timeout.
 */
export const HANDOVER_WAIT_MS = 60_000;

/** `lobby-heir` of no handover (#4753). */
const NO_HEIR: WireLobbyHeir = { code: null, successor: null, handover: null };

/**
 * Whom a party host leaving hands its lobby to (#4753, ADR-0064): the
 * first human in `players`, lobby order, who is not the host and not
 * away; if every one is away, the first.
 */
export function handoverSuccessor<
  T extends { readonly isHost: boolean; readonly bot: boolean; readonly away: boolean },
>(players: readonly T[]): T | undefined {
  const humans = players.filter((player) => !player.bot && !player.isHost);
  return humans.find((player) => !player.away) ?? humans[0];
}

/** A party every winner said yes to, waiting for each one's consent (#1078). */
interface PartyProposal {
  /** Their keys in party order (`inPartyOrder`). */
  readonly members: readonly string[];
  /** Each yes-voter's peer to its key. */
  readonly keys: ReadonlyMap<string, string>;
  /** What each consent signs: the group won and exactly these members. */
  readonly digest: Promise<Uint8Array>;
  /** Each verified consent, and the claim it came with (#3575), by member key. */
  readonly consents: Map<string, { readonly consent: string; readonly claim: TicketClaim }>;
  /** Peers whose consent was checked, good or bad: one each (#5801). */
  readonly tried: Set<string>;
  /** On the lobby's clock. */
  readonly endsAt: number;
  /** Formed or split, and those it concerns told. */
  settled: boolean;
}

/** A standing proposal (#1458): its Team Build's name (#4941) and `size` legal builds. */
interface TeamProposal {
  readonly name: string;
  readonly builds: readonly PlayerBuild[];
}

/** One side of a Team Lobby (#1458), as its host keeps it. */
interface TeamSide {
  /** The lobby's team size (#2104): every proposal is this many; a party's foe side, 0. */
  size: number;
  /** Each proposer's proposal, in the order proposed. */
  readonly proposals: Map<string, TeamProposal>;
  /** Each proposer's slots of its next proposal, as they arrive, one a message. */
  readonly pending: Map<string, (PlayerBuild | undefined)[]>;
  /** Each voter's proposer, `null` for a random preset team (#4447). */
  readonly votes: Map<string, string | null>;
  /** Once the vote is over. */
  chosen:
    | {
        readonly proposerId: string | null;
        readonly reason: WireTeamChoice["reason"];
        /** The preset team's name when `reason` is `"preset"`, else `null`. */
        readonly presetName: string | null;
        /** The proposal's Team Build name (#4941), `null` for a preset team. */
        readonly proposalName: string | null;
        readonly builds: readonly PlayerBuild[];
      }
    | undefined;
  /** In the claim, the member holding each slot of `chosen`. */
  claims: (string | null)[];
}

/** A preset team (#2148): its name, `null` for size 1's lone build, and its builds in slot order. */
interface PresetTeam {
  readonly name: string | null;
  readonly builds: readonly PlayerBuild[];
}

/**
 * One seat of a team mode's side, as its party host plans it (ADR-0042):
 * the human `memberKey` or, `null`, a bot, and the build it plays,
 * `null` for one that is not legal here.
 */
interface TeamPlanSeat {
  readonly memberKey: string | null;
  readonly build: PlayerBuild | null;
}

/** A side's seat plan, its seats as they arrive, one a message. */
interface TeamPlan {
  readonly size: number;
  readonly seats: Map<number, TeamPlanSeat>;
}

/**
 * A Team Lobby (#1458): both sides vote, then claim. There is no clock
 * (#4447): a stage ends once every human has voted, or has a seat or
 * none is left to take.
 */
interface TeamLobby {
  stage: "vote" | "claim";
  readonly sides: readonly [TeamSide, TeamSide];
  /** A team mode's (#1766): side 0 alone, the party, which queues once it ends. */
  readonly forQueue: boolean;
  /** The Heroes' Ascent round the party queues at (#1996); `null` in other modes. */
  readonly ascentRound: number | null;
  /** A Heroes' Ascent run's claim after a win (#2539): its Team Build is the run's, and only a vacant slot is claimed. */
  readonly locked: boolean;
}

/**
 * A party's Team Build and who holds each slot, as its Team Lobby left
 * them: a Heroes' Ascent run's, kept for every map after a win (#2539),
 * and a Team Arena party's, for the next match after a win (#3815).
 */
interface PartyLock {
  readonly chosen: NonNullable<TeamSide["chosen"]>;
  /** Each slot's member; `null` for a vacant one, a bot's or one whose member left. */
  claimers: (string | null)[];
}

/** A ranked match's two signing rounds (ADR-0055, #3573), from its start to its receipt. */
interface RankedRound {
  readonly start: RankedStart;
  readonly startHash: string;
  /** Each seat's seat key, by its pubkey, in seat order. */
  readonly seatKeys: ReadonlyMap<string, string>;
  stage: "start" | "match" | "result" | "done";
  /** What the round on signs, and the signatures it has, by pubkey. */
  digest: Uint8Array;
  sigs: Map<string, string>;
  /** Whose result signature was checked this round, good or bad, by pubkey: one each (#5801). */
  tried: Set<string>;
  /** In the result round, each signer's stamp (#3746), by pubkey. */
  work: Map<string, string>;
  /** When the round on runs out, on the lobby's clock. */
  endsAt: number;
  /** Every seat's start signature, once the start round is over. */
  startSigs: Readonly<Record<string, string>>;
  /** The result being signed, in the result round. */
  result: RankedResult | undefined;
  /** Seats away as the match began: no bot plays one, and each is a leaver. */
  readonly absent: Set<string>;
  /** Its match, once over: the result waits for its replay's hash. */
  played: MatchHost | undefined;
  /** Start the match: every seat signed. */
  readonly play: () => void;
}

/**
 * `name` cut to a ranked seat's `MAX_SEAT_NAME_LENGTH` UTF-16 units, never
 * inside a character: a sanitised name may be longer in units than that.
 */
function seatName(name: string): string {
  let cut = "";
  for (const character of name) {
    if (cut.length + character.length > MAX_SEAT_NAME_LENGTH) {
      break;
    }
    cut += character;
  }
  return cut;
}

/** One seat of a queueing party's side (#1766): its human's peer, `null` for a bot, and its build. */
export interface PartySeat {
  readonly holder: string | null;
  readonly build: PlayerBuild;
}

/**
 * A coded lobby's team-mode matchmaking (#1766): what its party's group
 * and consents are worked out with.
 */
export interface LobbyMatchmakingOptions {
  /** The lobby's derived room id (`deriveLobbyRoom`), never its key (ADR-0043). */
  readonly roomId: string;
  readonly verifyTicketSig: VerifyTicketSig;
  /** A fresh queue nonce: 64 lowercase hex digits, from a CSPRNG. */
  readonly newNonce: () => string;
}

/** A lobby's match, as the lobby hands it to whoever builds the `MatchHost`. */
export interface MatchPlan {
  readonly matchId: string;
  readonly mapId: string;
  /** What the lobby is for, as the match began: its record's mode (#2528). */
  readonly mode: LobbyMode;
  /** Every member on a team, by peer id; spectators are not in it. */
  readonly seats: PlannedSeats;
  /**
   * Its teams: a queued group's, three on a three-team round (#2683),
   * else two, whatever the map is made for.
   */
  readonly teamCount: TeamCount;
  /** Whether `peerId` is a member on no team, now (#480): who may watch the match. */
  readonly isSpectator: (peerId: string) => boolean;
  /** The room, for this match alone: build the `MatchHost` on it. */
  readonly transport: Transport;
  /**
   * It must record its replay (#3573): a ranked match, whose result
   * names the replay's hash.
   */
  readonly recordReplay: boolean;
  /**
   * It is a queued party's warmup against bots (#3899): it counts for
   * nothing, so it publishes no record (#4418).
   */
  readonly warmup: boolean;
}

/** What a ranked queued lobby's host runs its two signing rounds with (ADR-0055, #3573). */
export interface RankedHostOptions {
  /** The game build, as the handshake names it: the start's `buildHash`. */
  readonly buildHash: string;
  /** What every seat's signatures are checked with. Injected: game-session has no curve code. */
  readonly crypto: ReceiptCrypto;
  /** Wall-clock unix seconds: the start's `startedAt`. */
  readonly nowSeconds: () => number;
  /** The match's receipt, every signature in: once, after the match. */
  readonly onReceipt: (receipt: RankedReceipt) => void;
}

/**
 * A lobby the queue started (#871, #854 C5-C7): the group's teams and map
 * are fixed, only its tickets get in, each on its planned team, and
 * nobody picks or readies. In a team mode (ADR-0042), each side's party
 * host sends its seat plan, and the side plays it, bots and all. Once all are seated a countdown
 * runs, then the match; not all seated by the timeout, and everyone is
 * sent off. `key` is the host's own ticket key, the group's host ticket.
 */
export interface QueuedPlan extends QueuedSeat {
  readonly countdownSeconds: number;
  /** From the lobby's start, on its clock. */
  readonly timeoutSeconds: number;
  /** The lobby timed out without the `noShows` ticket ids; it has closed. */
  readonly onFellThrough: (noShows: readonly string[]) => void;
  /**
   * How long after its match the lobby waits for the winners to say
   * whether they stay together (#882), on its clock. Only a team of more
   * than one votes.
   */
  readonly stayTogetherSeconds: number;
  /**
   * Its match is over and nobody waits on this lobby any more: the vote,
   * if there was one, is decided and its winners have left, or its window
   * ran out. Once; the caller closes the lobby.
   */
  readonly onDone: () => void;
}

export interface LobbyHostOptions {
  /** The room named by the code. */
  readonly transport: Transport;
  readonly code: string;
  /**
   * What a peer proves the lobby key with (#1681, `LobbyRoom`): nobody
   * is in the room for this lobby until they have. `null` exactly for
   * a queued lobby, whose room is public and whose tickets gate it.
   */
  readonly proofKey: Uint8Array | null;
  /** The playable maps, from game-maps by the caller. The first is the default. */
  readonly mapIds: readonly string[];
  /** The shipped music tracks' ids (#2745): a share of any other is not relayed. */
  readonly trackIds: readonly string[];
  /**
   * Each mode's maps (#1526), some of `mapIds`, the first its default: a
   * mode the host picks moves a map outside it to that one.
   */
  readonly modeMaps: Readonly<Record<LobbyMode, readonly string[]>>;
  /**
   * The team sizes each of `mapIds` suits (#2108): a Hosted Game plays
   * only a map made for its size (#2104).
   */
  readonly mapTeamSizes: Readonly<Record<string, readonly number[]>>;
  /** A Hosted Game's players a side to begin with (#2104): the host's sidebar Team size. */
  readonly hostedTeamSize: LobbyTeamSize;
  /** Build the match for `plan`. Injected, so a test can play a fake one. */
  readonly startMatch: (plan: MatchPlan) => MatchHost;
  /** The queue's lobby, not a coded one; its map must be one of `mapIds`. */
  readonly queued?: QueuedPlan;
  /**
   * Hosted from Team Play (#1458): everyone ready goes to a Team Lobby,
   * where each side votes on a Team Build, then claims its characters,
   * before the match. Never a queued lobby.
   */
  readonly teamLobby: boolean;
  /** A coded lobby's party may queue in a team mode (#1766); never a queued lobby's. */
  readonly matchmaking?: LobbyMatchmakingOptions;
  /** In [0, 1): what a Team Lobby picks at random. Injected, so a test can seed it. */
  readonly random: () => number;
  /**
   * The wall clock, ms since the epoch: what a relay ask's stamp is aged by
   * (#5804). `Date.now` by default; injected, so a test can pin it.
   */
  readonly epochNowMs?: () => number;
  /** Checks a joiner's player-key proof (#2706). Injected: game-session has no curve code. */
  readonly verifyPlayerProof: VerifyPlayerProof;
  /**
   * How a queued group that is `ranked` plays ranked (ADR-0055, #3573).
   * Without it, every group plays unranked.
   */
  readonly ranked?: RankedHostOptions;
  /**
   * A fresh lobby key (#4753): a coded lobby's host leaving its waiting
   * party hands it over on one. A queued lobby has none.
   */
  readonly newCode?: () => string;
  /**
   * The lobby a leaving host handed this one (#4753, ADR-0064): its
   * settings, as far as they hold here; its members, let in while
   * closed for `HANDOVER_WAIT_MS`, each on its team; and its removed keys.
   */
  readonly handover?: WireLobbyHandover;
  /**
   * With `handover`, this host's player key (#4753): the members
   * following it are told its key, and join only once it proves it.
   */
  readonly hostKey?: PlayerKey;
}

/**
 * Whether a lobby is open and how many guests it has (#1682): what
 * decides if its host must be in its room at all.
 */
export interface LobbyReach {
  readonly open: boolean;
  /** Peers in it other than the host's own player, away ones too; never bots. */
  readonly guests: number;
}

export interface LobbyHost {
  /** The host's own player's side of the room: it joins the lobby, and plays, through this. */
  readonly local: Transport;
  /**
   * A queued party's team plan (#1766, ADR-0042), seat by seat, its host's
   * own seat under `selfKey`; `undefined` while it is not queued.
   */
  teamPlan(selfKey: string): readonly PartyPlanSeat[] | undefined;
  /**
   * Let peers that prove the key join, or stop them (#1682). A coded
   * lobby starts closed; closing keeps the guests already in. A queued
   * lobby is always open, and this does nothing to it.
   */
  setOpen(open: boolean): void;
  /** `handler` now, and on every change of the lobby's `LobbyReach`. */
  onReach(handler: (reach: LobbyReach) => void): () => void;
  /** Run `seconds` of the lobby's match, if one is on, and notice when it ends. */
  advance(seconds: number): void;
  /**
   * A joiner asked for a relay over Nostr (#2527): if the lobby would seat
   * it now and a member holds one, every member is told `relay-admit`.
   * `askedAtMs` is the ask's stamp, ms since the epoch (#5804).
   */
  relayAsk(peerId: string, pub: string, askedAtMs: number): void;
  /**
   * `handler` now, and each time whether the host should sit in its relay
   * rooms changes (#2527): while a member holds a relay and an admit is
   * live, and `RELAY_ROOMS_LINGER_MS` after the last.
   */
  onRelayRooms(handler: (wanted: boolean) => void): () => void;
  /** Whether `peerId` is a member now, an away one (#1764) included. */
  isMember(peerId: string): boolean;
  /** `handler` each time a member is gone for good: it left, or did not come back in time. */
  onMemberGone(handler: (peerId: string) => void): () => void;
  /**
   * Send everyone off, end the match if one is on, and leave the room.
   * With `moveTo`, the key of the lobby its host has just joined
   * (#1553), each guest is told to follow it there first; bots belong to
   * this lobby and go with it. Without, a waiting party with another
   * human is handed over (#4753): each member was told `lobby-heir`, and
   * is told it once more before `host-left`.
   */
  close(moveTo?: string): Promise<void>;
}

type Member = MemberBase &
  (
    | {
        /**
         * A bot's build (#1193): it has no peer, is always ready and plays
         * this, a slot nobody claimed (#2029).
         */
        bot: PlayerBuild;
        readonly playerPubkey: null;
        readonly cosmetics: null;
      }
    | {
        bot: null;
        /** The player key it proved on joining (#2706). */
        readonly playerPubkey: string;
        /** Its join's Heroes' Ascent morale (#2686), clamped by `carriedMorale`. */
        readonly ascentMorale: number;
        /** Its join's part of a ranked seat (#3573); `null` for none. */
        readonly ranked: WireRankedJoin | null;
        /** Its cosmetics (ADR-0056), from its join or its last set-profile; relayed unread. */
        cosmetics: WireCosmetics;
      }
  );

interface MemberBase {
  readonly id: string;
  name: string;
  /** Sanitised (#1406); `null` for none, and for a bot. */
  guildTag: string | null;
  /** Self-reported (#2702); 0 for none, and for a bot. */
  heroRank: number;
  /** Sanitised (#1422); `null` for none, and whenever `guildTag` is. */
  guildCape: WireCape | null;
  team: WireTeam | null;
  ready: boolean;
  /** The seat key it was admitted on, in a queued lobby (#882). */
  readonly seatKey: string | null;
  /**
   * What its `lobby-join` must carry to get the seat back after a drop
   * (#2157); `null` for the host's own player and a bot, never re-seated so.
   */
  rejoinToken: string | null;
  /**
   * The token its last return came with (#5804), which still gets the seat
   * back until the guest acks `rejoinToken` or returns with it: a page that
   * goes before the new one reached it left this one behind. `null` for none.
   */
  spentToken: string | null;
  /** Its page's relay key from its `lobby-join` (#2529); `null` for none, and for a bot. */
  relayPub: string | null;
}

/**
 * A join's claimed Heroes' Ascent morale (#2686), clamped to GW1's
 * `MORALE_FLOOR`..`MORALE_CEILING`, a whole percent; a non-finite one is 0.
 */
export function carriedMorale(claimed: number): number {
  return Number.isFinite(claimed)
    ? Math.min(MORALE_CEILING, Math.max(MORALE_FLOOR, Math.trunc(claimed)))
    : 0;
}

/** `map`, with `from`'s entry under `to` in its place (#4110). */
function rekey<V>(map: Map<string, V>, from: string, to: string): void {
  const entries = [...map];
  map.clear();
  for (const [key, value] of entries) {
    map.set(key === from ? to : key, value);
  }
}

/**
 * A lobby rejoin token (#2157): 128 fresh random bits as 32 hex digits,
 * never from the seeded `random`, which a peer could predict.
 */
function newRejoinToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/**
 * `team`'s side in a Team Lobby, which has two (#1458): a third team, a
 * queued Heroes' Ascent match's (#2683), never holds one.
 */
const lobbySideOf = (team: WireTeam | null): 0 | 1 | null =>
  team === 0 || team === 1 ? team : null;

/** A queued group's teams: two, or three on a three-team round (#2683). */
const teamsOf = (group: FormedGroup): readonly WireTeam[] =>
  group.teams.length === 3 ? [0, 1, 2] : [0, 1];

/** A lobby proof's nonce (#2706): 32 fresh random bytes as 64 hex digits. */
function newProofNonce(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** Whether `member` counts as ready: a bot always is (#1193). */
const isReady = (member: Member): boolean => member.bot !== null || member.ready;

/** Whether the lobby satisfies the rules for starting, and if not, why. */
export function canStart(
  players: readonly { readonly team: WireTeam | null; readonly ready: boolean }[],
): { ok: true } | { ok: false; reason: LobbyStartRejection } {
  const assigned = players.filter((player) => player.team !== null);
  if (assigned.length === 0) {
    return { ok: false, reason: "no-team" };
  }
  if (!assigned.every((player) => player.ready)) {
    return { ok: false, reason: "not-ready" };
  }
  return { ok: true };
}

export function createLobbyHost(options: LobbyHostOptions): LobbyHost {
  const { code, mapIds, startMatch, random, epochNowMs = Date.now } = options;
  // A three-team group whose third side never came plays on as two (#2683).
  let { queued } = options;
  const [defaultMap] = mapIds;
  if (defaultMap === undefined) {
    throw new Error("a lobby needs at least one map");
  }
  if (queued !== undefined && !mapIds.includes(queued.group.mapId)) {
    throw new Error(`a queued lobby's map ${queued.group.mapId} is not one of its maps`);
  }
  if (queued !== undefined && queued.key.ticketId !== queued.group.hostTicketId) {
    throw new Error("a queued lobby is hosted by its group's host ticket");
  }
  for (const [mode, ids] of Object.entries(options.modeMaps)) {
    if (ids.length === 0 || !ids.every((id) => mapIds.includes(id))) {
      throw new Error(`mode ${mode}'s maps are not some of the lobby's`);
    }
  }
  if (queued !== undefined && options.teamLobby) {
    throw new Error("a queued lobby has no Team Lobby");
  }
  const { matchmaking } = options;
  if (queued !== undefined && matchmaking !== undefined) {
    throw new Error("a queued lobby's party does not queue again");
  }
  if ((queued === undefined) !== (options.proofKey !== null)) {
    throw new Error("a lobby is gated on its key unless it is queued");
  }
  // Its match is on a scope of this room, so the key gate keeps the
  // match's messages too from anyone who has not proven the key.
  const gated =
    options.proofKey === null
      ? options.transport
      : keyGated(options.transport, options.proofKey, "host");
  const { host: transport, local } = createLocalPeer(gated);
  /** In the order they joined, which is the order they are listed in. */
  const members = new Map<string, Member>();
  /** The member peer `peerId` is: never a bot, whatever a peer calls itself (#1193). */
  const peerMember = (peerId: string): Member | undefined => {
    const member = members.get(peerId);
    return member?.bot === null ? member : undefined;
  };
  /**
   * Members whose peer dropped (#596, #1764), and when, on the lobby's
   * clock: their seat is held, team and all, for the reconnect window,
   * or until the match it dropped from ends, whichever is first.
   */
  const away = new Map<string, number>();
  /** Relay asks the host admits, and who holds a relay (#2527). */
  const relayAdmission = createRelayAdmission({
    wouldSeat: (peerId) => {
      const member = members.get(peerId);
      if (member !== undefined) {
        return away.has(peerId);
      }
      return (
        !closed &&
        open &&
        queued === undefined &&
        phase !== "starting" &&
        phase !== "in-match" &&
        freeSeats() > 0
      );
    },
    isAway: (peerId) => away.has(peerId),
    freeSeats: () => freeSeats(),
  });
  /** The `relay-offers` last sent to every member, as JSON: only a change goes again (#2529). */
  let toldOffers = "";
  /** When the host last forwarded a `relay-cred` per sender and member, keyed `from\nto` (#2529). */
  const forwarded = new Map<string, number>();
  /** Seated members holding a relay, in seat order, and those with a relay key: never a bot. */
  const relayOffers = (): PeerRelayOffers => {
    const seated = [...members.values()].filter((member) => member.bot === null);
    return {
      holders: seated.filter(({ id }) => relayAdmission.holds(id)).map(({ id }) => id),
      // The host's own player reaches the host without a relay.
      members: seated.flatMap(({ id, relayPub }) =>
        id === local.selfId || relayPub === null ? [] : [{ peerId: id, pub: relayPub }],
      ),
    };
  };
  /**
   * The holders and members to every member, away and in a match too, if
   * they changed (#2529); else to `also` alone, a member back from a drop.
   */
  const tellRelayOffers = (also?: string): void => {
    const offers = relayOffers();
    const text = JSON.stringify(offers);
    if (text === toldOffers) {
      if (also !== undefined) {
        transport.send("relay-offers", offers, also);
      }
      return;
    }
    toldOffers = text;
    for (const member of members.values()) {
      if (member.bot === null) {
        transport.send("relay-offers", offers, member.id);
      }
    }
  };
  /**
   * Forget the forwards to `peerId`, so the first seal for it after a
   * seat always goes through; with `asSender`, also those from it.
   */
  const forgetForwards = (peerId: string, asSender: boolean): void => {
    for (const pair of [...forwarded.keys()]) {
      const [from, to] = pair.split("\n");
      if (to === peerId || (asSender && from === peerId)) {
        forwarded.delete(pair);
      }
    }
  };
  /**
   * Each member's last applied `relay-holding` (#5801): when, and the
   * latest one since, waiting for `RELAY_HOLDING_EVERY_MS` to end.
   */
  const holdings = new Map<string, { readonly at: number; next: boolean | undefined }>();
  const applyHolding = (peerId: string, on: boolean): void => {
    holdings.set(peerId, { at: nowMs(), next: undefined });
    relayAdmission.holding(peerId, on);
    tellRelayRooms();
    tellRelayOffers();
  };
  const relayRoomsHandlers = new Set<(wanted: boolean) => void>();
  const goneHandlers = new Set<(peerId: string) => void>();
  let relayRoomsWanted = false;
  /** Tell the relay-room handlers if whether the host should be in its relay rooms changed. */
  const tellRelayRooms = (): void => {
    const wanted = !closed && relayAdmission.roomsWanted(nowMs());
    if (wanted === relayRoomsWanted) {
      return;
    }
    relayRoomsWanted = wanted;
    for (const handler of [...relayRoomsHandlers]) {
      handler(wanted);
    }
  };
  const budget = new MessageBudget(MESSAGES_PER_SECOND, MESSAGE_BURST, () => undefined);
  const chatBudget = new MessageBudget(CHAT_LINES_PER_SECOND, CHAT_BURST, () => undefined);
  const shareBudget = new MessageBudget(1000 / SHARE_INTERVAL_MS, 1, () => undefined);
  const profileBudget = new MessageBudget(1000 / PROFILE_INTERVAL_MS, 1, () => undefined);
  const resyncBudget = new MessageBudget(1000 / RESYNC_INTERVAL_MS, RESYNC_BURST, () => undefined);
  const trackIds = new Set(options.trackIds);
  /** Peers already told their lines are dropped, until one gets through: once a burst. */
  const throttled = new Set<string>();
  /** Peers a queued lobby has welcomed: each once, while it is here. */
  const welcomed = new Set<string>();
  /** Peers whose queued join was checked, admitted or not: each once, while it is here. */
  const judged = new Set<string>();
  /** Joins waiting on their `lobby-proof` (#2706), by sender: since when, on the lobby's clock. */
  /**
   * Peers refused `unproven` (#2706): each is challenged no more while it
   * is here, so a loop of bad proofs costs the host one check, not one
   * per message its budget lets through.
   */
  const unproven = new Set<string>();
  const pendingProofs = new Map<
    string,
    { readonly join: PeerLobbyJoin; readonly nonce: string; readonly since: number }
  >();
  let phase: LobbyPhase = "waiting";
  /** The player keys of members the host removed (#2746): refused for the lobby's life. */
  const removedKeys = new Set<string>(options.handover?.removedKeys);
  let mapId = queued?.group.mapId ?? defaultMap;
  /** The match on is a run's Elite Zaishen Battle (#2692). */
  let zaishenFight = false;
  /** The match on is a queued party's warmup against bots (#3899). */
  let warmup = false;
  /** This party won it, and its next queue is the run's first (#2692). */
  let zaishenBeaten = false;
  /** A Hosted Game's players a side, the host's pick (#2104). */
  let hostedSize: LobbyTeamSize = options.hostedTeamSize;
  /** A Team Arena's players a side, its leader's pick (#2107). */
  let arenaSize: TeamArenaSize = 4;
  /** The host's pick on the rail (#1526). */
  let mode: LobbyMode = "random-arena";
  /** Whether a peer with the key may join (#1682). */
  let open = queued !== undefined;
  const reachHandlers = new Set<(reach: LobbyReach) => void>();
  /** The reach handlers were last told, to tell them only of a change. */
  let toldReach: LobbyReach = { open, guests: 0 };
  let joined = 0;
  /** Bots ever added (#1193), for their ids. */
  let bots = 0;
  let matches = 0;
  /** The lobby's clock: the seconds `advance` was given, for the budget. */
  let elapsed = 0;
  let match:
    | {
        readonly id: string;
        readonly host: MatchHost;
        readonly room: Transport;
        /** The `match-start` each seated peer was sent: a page back from a reload is sent it again (#4110). */
        readonly starts: Map<string, WireMatchStart>;
      }
    | undefined;
  /**
   * Matches over, still sending their observers the end, which reaches
   * them late (#480), or holding the result for a player whose connection
   * dropped across the end (#5808). Each room is left once its match has.
   */
  const draining: { readonly host: MatchHost; readonly room: Transport }[] = [];
  /** `over` is finished or abandoned: its room is left now, or once it is done with it. */
  const letGo = (over: { readonly host: MatchHost; readonly room: Transport }): void => {
    if (over.host.draining || over.host.holding) {
      draining.push(over);
    } else {
      void over.room.leave();
    }
  };
  let closed = false;
  /** A queued lobby's countdown: when it ends, in whole ms on the lobby's clock, while it runs. */
  let countdownEndsAt: number | undefined;
  /** A queued lobby starts its match once; after it, the lobby only waits. */
  let queuedStarted = false;
  /** A queued lobby's Stay together, from its match's end (#882). */
  let vote:
    | {
        readonly teamSize: number;
        /** The winning side's peers as the match ended. */
        readonly winners: readonly string[];
        readonly votes: Map<string, string | null>;
        /** On the lobby's clock. */
        readonly endsAt: number;
        decided: boolean;
        /** Once every winner said yes: the party each must consent to (#1078). */
        proposal: PartyProposal | undefined;
      }
    | undefined;
  /** `onDone` was called. */
  let queuedDone = false;
  /** While `phase` is `"team-lobby"`. */
  let teamLobby: TeamLobby | undefined;
  /** A team mode's party choosing its Team Build (#4812), not yet claiming. */
  const inQueueVote = (): boolean =>
    phase === "team-lobby" && teamLobby?.forQueue === true && teamLobby.stage === "vote";
  /**
   * A team mode's party, from its Team Lobby's end until it leaves the
   * queue (#1766): `phase` is `"queued"`, or a warmup's (#3899).
   */
  let queueing:
    | {
        readonly nonce: string;
        /** The Heroes' Ascent round it queues at (#1996); `null` in other modes. */
        readonly ascentRound: number | null;
        readonly seats: readonly PartySeat[];
        /** On the lobby's clock: by then a party of more than one has every key, or leaves the queue. */
        readonly endsAt: number;
        /** `partyGroupId(roomId, nonce)`, once worked out. */
        groupId: string | undefined;
        /** Each party member's key, by peer, as it sent it. */
        readonly keys: Map<string, string>;
        /** Once every member sent its key: the party each must consent to. */
        proposal: PartyProposal | undefined;
        /** On the lobby's clock, the next warmup's start (#3899); none in Heroes' Ascent or during one. */
        warmupAt: number | undefined;
      }
    | undefined;
  /** A team mode's queued lobby: each side's seat plan so far (ADR-0042). */
  const teamPlans: (TeamPlan | undefined)[] = [];
  /**
   * Heroes' Ascent's party (#2539): recorded each time it queues, applied
   * by a `find-match` past round 0, and gone with round 0 or a new mode.
   */
  let ascentLock: PartyLock | undefined;
  /**
   * Team Arena's party (#3815): recorded each time it queues, applied by
   * the `find-match` again after a win, and gone with any `find-match`,
   * a new mode or a new arena size.
   */
  let arenaLock: PartyLock | undefined;
  /** A ranked match's rounds (#3573), from its start round on; never in an unranked lobby. */
  let rankedRound: RankedRound | undefined;

  const nowMs = (): number => elapsed * 1000;
  /** The clock in whole ms, so a countdown of ticks that do not add up exactly still ends. */
  const clockMs = (): number => Math.round(nowMs());

  /**
   * Players a side (#2104): a queued lobby's group's, a team mode's own,
   * else the host's pick.
   */
  const teamSize = (): number => {
    const queueMode = queued?.group.mode ?? teamQueueModeOf(mode, arenaSize);
    return queueMode === undefined ? hostedSize : teamSizeOf(queueMode);
  };

  /** Whether `id` is made for a side of `size` (#2108). */
  const suits = (id: string, size: number): boolean =>
    options.mapTeamSizes[id]?.includes(size) === true;

  /** A Hosted Game's maps for its team size (#2104), in the mode's order. */
  const hostedMaps = (): string[] =>
    options.modeMaps["hosted-game"].filter((id) => suits(id, hostedSize));

  /** `of`'s maps, in its order: a Hosted Game's and a Team Arena's those its size suits (#2107). */
  const mapsOf = (of: LobbyMode): readonly string[] => {
    if (of === "hosted-game") {
      return hostedMaps();
    }
    const ids = options.modeMaps[of];
    return of === "team-arena" ? ids.filter((id) => suits(id, arenaSize)) : ids;
  };

  /**
   * The members a handover carries (#4753), by player key, each to its
   * team, until it is in or `HANDOVER_WAIT_MS` is up.
   */
  const carried = new Map<string, WireTeam | null>(
    options.handover?.teams.map(({ playerPubkey, team }) => [playerPubkey, team]),
  );
  // A handed-over lobby's settings (#4753): a size or map that does not
  // hold here is the mode's own.
  if (options.handover !== undefined && queued === undefined) {
    const seed = options.handover;
    mode = seed.mode;
    open = seed.open;
    toldReach = { open, guests: 0 };
    if (mode === "hosted-game") {
      hostedSize = seed.teamSize;
    }
    if (mode === "team-arena" && isTeamArenaSize(seed.teamSize)) {
      arenaSize = seed.teamSize;
    }
    const maps = mapsOf(mode);
    mapId = maps.includes(seed.mapId) ? seed.mapId : (maps[0] ?? mapId);
  }

  /** The humans here: a Team Arena's party (#2107). */
  const humans = (): number => [...members.values()].filter((member) => member.bot === null).length;
  /** Seats a new joiner could take now (#2527): a Team Arena's party plays no more humans than its size. */
  const freeSeats = (): number =>
    Math.max(
      0,
      Math.min(
        MAX_LOBBY_PLAYERS - members.size,
        mode === "team-arena" ? arenaSize - humans() : Infinity,
      ),
    );

  /** Each human on `team`, in join order. */
  const humansOn = (team: WireTeam): Member[] =>
    [...members.values()].filter((member) => member.bot === null && member.team === team);

  /**
   * Whether `lock` still holds Team Arena's party (#3815): every human
   * here, whichever side, since `find-match` seats them all on side 0.
   */
  const keepsArenaParty = (lock: PartyLock): boolean =>
    keepsParty(
      lock,
      [...members.values()]
        .filter((member) => member.bot === null)
        .map((member) => ({ id: member.id, away: away.has(member.id) })),
    );

  /** Who breaks a tie on `team`: the host on its own side, else its earliest-joined human. */
  const captainOf = (team: WireTeam): string | null => {
    const humans = humansOn(team);
    return (humans.find((member) => member.id === local.selfId) ?? humans[0])?.id ?? null;
  };

  /** What a build is called: its name, cut at a word. */
  const characterName = (build: PlayerBuild): string =>
    sanitizeCharacterName(build.name, getProfession(build.primaryProfession).name);

  /** A build on the wire: its professions. */
  const characterOf = (build: PlayerBuild): LobbyCharacter => ({
    primary: build.primaryProfession,
    secondary: build.secondaryProfession ?? null,
  });

  /** Who on `side` voted for `votedFor`: a proposer, or `null` for a preset team. */
  const votersFor = (side: TeamSide, votedFor: string | null): string[] =>
    [...side.votes].flatMap(([voterId, vote]) => (vote === votedFor ? [voterId] : []));

  /** `team`'s side as its own members see it. */
  const wireSide = (lobby: TeamLobby, team: 0 | 1): WireTeamSide => {
    const side = lobby.sides[team];
    return {
      size: side.size,
      captainId: captainOf(team),
      // The vote's, over in the claim: a side's state fits one message (#1458).
      proposals: (lobby.stage === "vote" ? [...side.proposals] : []).map(
        ([proposerId, { builds }]) => ({
          proposerId,
          members: builds.map((build) => ({
            primary: build.primaryProfession,
            secondary: build.secondaryProfession ?? null,
          })),
          voterIds: votersFor(side, proposerId),
        }),
      ),
      presetVoterIds: lobby.stage === "vote" ? votersFor(side, null) : [],
      chosen:
        side.chosen === undefined
          ? null
          : {
              proposerId: side.chosen.proposerId,
              reason: side.chosen.reason,
              presetName: side.chosen.presetName,
              members: side.chosen.builds.map(characterOf),
            },
      claims: lobby.stage === "claim" ? [...side.claims] : [],
    };
  };

  /** The Team Lobby as `team` sees it: the other side's choices are hidden from it. */
  const wireTeamLobby = (lobby: TeamLobby, team: 0 | 1 | null): WireTeamLobby => ({
    stage: lobby.stage,
    forQueue: lobby.forQueue,
    sides: [team === 0 ? wireSide(lobby, 0) : null, team === 1 ? wireSide(lobby, 1) : null],
  });

  /** The lobby as `to` sees it; only a Team Lobby differs by recipient. */
  const state = (to: Member | undefined): WireLobbyState => ({
    code,
    phase,
    mode,
    mapId,
    teamSize: teamSize(),
    open,
    hostId: transport.selfId,
    matchId: match?.id ?? null,
    players: [...members.values()].map((member) => ({
      id: member.id,
      name: member.name,
      guildTag: member.guildTag,
      heroRank: member.heroRank,
      team: member.team,
      ready: isReady(member),
      isHost: member.id === local.selfId,
      bot: member.bot !== null,
      away: away.has(member.id),
      playerPubkey: member.playerPubkey,
    })),
    countdownSeconds: countdownEndsAt === undefined ? null : countdownLeft(countdownEndsAt),
    queueNonce: queueing?.nonce ?? null,
    warmup,
    ascentRound: queueing?.ascentRound ?? null,
    ascentLock:
      ascentLock === undefined
        ? null
        : { slots: ascentLock.claimers.map((claimedBy, slot) => ({ slot, claimedBy })) },
    teamKept: arenaLock === undefined ? null : keepsArenaParty(arenaLock),
    teamLobby:
      teamLobby === undefined ? null : wireTeamLobby(teamLobby, lobbySideOf(to?.team ?? null)),
  });

  // A handover's members still on their way count (#4753): the host waits in its room for them.
  const reach = (): LobbyReach => ({
    open,
    guests:
      [...members.values()].filter((member) => member.bot === null && member.id !== local.selfId)
        .length + carried.size,
  });

  /** Tell the reach handlers, if it changed. */
  const tellReach = (): void => {
    const now = reach();
    if (toldReach.open === now.open && toldReach.guests === now.guests) {
      return;
    }
    toldReach = now;
    for (const handler of [...reachHandlers]) {
      handler(now);
    }
  };

  /**
   * Each keyed seat's cosmetics (ADR-0056), apart from `lobby-state` and
   * a message a seat: 24 signed selections would not fit one (#2683).
   * By seat, the selection last told and who has it: each is told it
   * once, again only when it changes.
   */
  const toldCosmetics = new Map<
    string,
    { readonly seat: WireSeatCosmetics; readonly to: Set<string> }
  >();

  const tellCosmetics = (): void => {
    const here = [...members.values()].filter(
      (member) => member.bot === null && !away.has(member.id),
    );
    for (const id of [...toldCosmetics.keys()]) {
      if (members.get(id)?.bot !== null) {
        toldCosmetics.delete(id);
      }
    }
    for (const member of members.values()) {
      if (member.bot !== null) {
        continue;
      }
      const last = toldCosmetics.get(member.id);
      const told =
        last?.seat.playerPubkey === member.playerPubkey && last.seat.cosmetics === member.cosmetics
          ? last
          : {
              seat: {
                id: member.id,
                playerPubkey: member.playerPubkey,
                cosmetics: member.cosmetics,
              },
              to: new Set<string>(),
            };
      toldCosmetics.set(member.id, told);
      // One who left or dropped may come back under the same id, with nothing.
      for (const id of [...told.to]) {
        if (!here.some((other) => other.id === id)) {
          told.to.delete(id);
        }
      }
      const to = here.filter(({ id }) => !told.to.has(id)).map(({ id }) => id);
      if (to.length > 0) {
        transport.send("cosmetics", told.seat, to);
        for (const id of to) {
          told.to.add(id);
        }
      }
    }
  };

  /** The key `handoverOf` hands the lobby over on (#4753): one for the lobby's life. */
  let heirCode: string | undefined;
  /**
   * What the host leaving hands over (#4753, ADR-0064): a coded lobby's
   * waiting party, or a team mode's party in its vote (#4812), its picks
   * dropped, not queueing, to `handoverSuccessor` of its humans, on a
   * fresh key, the same one each time; `undefined` with nothing to hand
   * or nobody to take it.
   */
  const handoverOf = ():
    | {
        readonly successor: { readonly id: string; readonly playerPubkey: string };
        readonly message: WireLobbyHandover;
      }
    | undefined => {
    if (
      options.newCode === undefined ||
      queued !== undefined ||
      !(phase === "waiting" || inQueueVote()) ||
      match !== undefined ||
      queueing !== undefined
    ) {
      return undefined;
    }
    const { players } = state(undefined);
    const successor = handoverSuccessor(players);
    if (successor === undefined || successor.playerPubkey === null) {
      return undefined;
    }
    return {
      successor: { id: successor.id, playerPubkey: successor.playerPubkey },
      message: {
        code: (heirCode ??= options.newCode()),
        mode,
        mapId,
        teamSize: mode === "team-arena" ? arenaSize : hostedSize,
        open,
        teams: players.flatMap(({ bot, isHost, playerPubkey, team }) =>
          bot || isHost || playerPubkey === null ? [] : [{ playerPubkey, team }],
        ),
        removedKeys: [...removedKeys].slice(-MAX_HANDOVER_REMOVED),
      },
    };
  };

  /** The `lobby-heir` each member was last told (#4753), as sent; none is `NO_HEIR`. */
  const toldHeir = new Map<string, string>();

  /**
   * Tell each member where it goes if the host is lost without a word
   * (#4753, ADR-0064), when that changed: a closed page's last frames
   * may never reach it. One away is told once it is back (#5810).
   */
  const tellHeir = (): void => {
    const plan = handoverOf();
    for (const member of members.values()) {
      if (member.bot !== null || member.id === local.selfId || away.has(member.id)) {
        continue;
      }
      const heir: WireLobbyHeir =
        plan === undefined
          ? NO_HEIR
          : {
              code: plan.message.code,
              successor: plan.successor.playerPubkey,
              handover: member.id === plan.successor.id ? plan.message : null,
            };
      const told = JSON.stringify(heir);
      if (told !== (toldHeir.get(member.id) ?? JSON.stringify(NO_HEIR))) {
        toldHeir.set(member.id, told);
        transport.send("lobby-heir", heir, member.id);
      }
    }
    for (const id of toldHeir.keys()) {
      if (!members.has(id)) {
        toldHeir.delete(id);
      }
    }
  };

  const broadcast = (): void => {
    tellReach();
    if (teamLobby === undefined) {
      transport.send("lobby-state", state(undefined));
    } else {
      // Each member its own: a side's vote is its own (#1458).
      for (const member of members.values()) {
        if (member.bot === null && !away.has(member.id)) {
          transport.send("lobby-state", state(member), member.id);
        }
      }
    }
    tellCosmetics();
    tellHeir();
  };

  const note = (message: WireLobbyNote, to?: string): void => {
    transport.send("lobby-note", message, to);
  };

  /**
   * `proposerId`'s proposal's skills and weapons (#1811), to `to`, or to
   * every human here on `team`: a side's proposals are its own.
   */
  const tellProposalBuilds = (
    team: 0 | 1,
    proposerId: string,
    { name, builds }: TeamProposal,
    to?: string,
  ): void => {
    const message: WireTeamProposalBuilds = {
      proposerId,
      name,
      builds: builds.map(({ skillBar, equipment }) => {
        const [set] = equipment.weaponSets;
        return {
          skills: [...skillBar],
          mainHand: set.mainHand.weaponId,
          offHand: set.offHand?.offhandId ?? null,
        };
      }),
    };
    for (const member of humansOn(team)) {
      if (!away.has(member.id) && (to === undefined || member.id === to)) {
        transport.send("team-proposal-builds", message, member.id);
      }
    }
  };

  /**
   * Everything `member` is owed as things stand, to it alone (#5810): it
   * was away, or lost the host for a moment, and may have missed any of it.
   */
  const resend = (member: Member): void => {
    // Its side's proposals, and the chosen one (#1811).
    const memberSide = lobbySideOf(member.team);
    if (teamLobby !== undefined && memberSide !== null) {
      const side = teamLobby.sides[memberSide];
      const shown = [...side.proposals];
      const { proposerId = null, proposalName = null, builds = [] } = side.chosen ?? {};
      if (proposerId !== null && proposalName !== null) {
        shown.push([proposerId, { name: proposalName, builds }]);
      }
      for (const [proposerId, proposal] of shown) {
        tellProposalBuilds(memberSide, proposerId, proposal, member.id);
      }
    }
    transport.send("lobby-state", state(teamLobby === undefined ? undefined : member), member.id);
    for (const { to } of toldCosmetics.values()) {
      to.delete(member.id);
    }
    tellCosmetics();
    // Like nothing sent, so that no heir is told too: it may hold an old one.
    toldHeir.set(member.id, "");
    tellHeir();
    tellRelayOffers(member.id);
    // After the state that says the match is on. A page that has it ignores it.
    const start = match?.starts.get(member.id);
    if (start !== undefined) {
      transport.send("match-start", start, member.id);
    }
  };

  const refuse = (peerId: string, reason: LobbyRefusal): void => {
    note({ kind: "refused", reason }, peerId);
  };

  /** Whole seconds left until `endsAt`. */
  const countdownLeft = (endsAt: number): number =>
    Math.max(0, Math.ceil((endsAt - clockMs()) / 1000));

  /**
   * Start the match. `assigned` is each member's build, a Team Lobby's
   * (#1458); without one a bot plays its own and a human its hello's.
   */
  const start = (
    assigned: ReadonlyMap<string, PlayerBuild> = new Map(),
    rejected: ReadonlySet<WireTeam> = new Set(),
    playedMap?: string,
  ): void => {
    countdownEndsAt = undefined;
    phase = "starting";
    matches += 1;
    const id = `match-${String(matches)}`;
    const seatOf = (member: Member, team: WireTeam): PlannedSeat => {
      const seat = {
        team,
        name: member.name,
        guildTag: member.guildTag,
        heroRank: member.heroRank,
        guildCape: member.guildCape,
      };
      const build = assigned.get(member.id) ?? null;
      // Only a queued Heroes' Ascent carries morale from map to map (#2686).
      return member.bot === null
        ? {
            ...seat,
            bot: false,
            build,
            playerPubkey: member.playerPubkey,
            cosmetics: member.cosmetics,
            startMorale: queued?.group.mode === "heroes-ascent" ? member.ascentMorale : 0,
          }
        : { ...seat, bot: true, build: build ?? member.bot };
    };
    // One away (#1764) is not seated: a bot plays its slot, as `remove`
    // fills a seat, and its window runs on through the match.
    const seats = new Map<string, PlannedSeat>();
    for (const member of members.values()) {
      if (member.team === null) {
        continue;
      }
      if (!away.has(member.id)) {
        seats.set(member.id, seatOf(member, member.team));
        continue;
      }
      // Never a bot in a ranked seat (ADR-0055): it stays empty, its player a leaver.
      if (rankedRound !== undefined) {
        if (member.bot === null) {
          rankedRound.absent.add(member.playerPubkey);
        }
        continue;
      }
      const build = assigned.get(member.id) ?? starterBuild();
      seats.set(freeBotId(), {
        team: member.team,
        name: characterName(build),
        guildTag: null,
        heroRank: 0,
        guildCape: null,
        bot: true,
        build,
      });
    }
    // Team Arena draws its map for each match (#1994); a queued lobby's
    // is its group's.
    if (mode === "team-arena" && queued === undefined) {
      mapId = pick(mapsOf(mode)) ?? mapId;
    }
    // The channels are the next match's now: those over answer nobody again.
    for (const over of draining) {
      over.host.retire();
    }
    const room = scopeTransport(transport);
    try {
      match = {
        id,
        host: startMatch({
          matchId: id,
          mapId: playedMap ?? mapId,
          mode: queued === undefined ? mode : lobbyModeOfQueue(queued.group.mode),
          seats,
          teamCount: queued?.group.teams.length === 3 ? 3 : 2,
          isSpectator: (peerId) => peerMember(peerId)?.team === null,
          transport: room,
          recordReplay: rankedRound !== undefined,
          warmup,
        }),
        room,
        starts: new Map(),
      };
    } catch {
      // The caller's to report; the lobby only has to stay usable.
      void room.leave();
      rankedRound = undefined;
      // A warmup that cannot start leaves the party queued (#3899), to try again later.
      phase = warmup ? "queued" : "waiting";
      if (warmup && queueing !== undefined) {
        queueing.warmupAt = clockMs() + WARMUP_AFTER_MS;
      }
      warmup = false;
      // Back as before the vote (#2086): no retry adds a second set of
      // bots, and nobody stays ready to start the same failure again.
      dropCodedBots();
      clearReady();
      note({ kind: "start-rejected", reason: "match-not-created" }, local.selfId);
      broadcast();
      return;
    }
    phase = "in-match";
    queuedStarted = queued !== undefined;
    // The state first: a peer takes a match-start only for the match the
    // lobby says is on, and each peer's messages arrive in order.
    broadcast();
    for (const [peerId, seat] of seats) {
      if (!seat.bot) {
        const message: WireMatchStart = {
          mapId: playedMap ?? mapId,
          matchId: id,
          teamPlanRejected: rejected.has(seat.team),
        };
        match.starts.set(peerId, message);
        transport.send("match-start", message, peerId);
      }
    }
  };

  /**
   * A coded lobby's bots were its match's alone (#2029): the next plays
   * its own unclaimed slots. A queued lobby's belong to its queue plan.
   */
  const dropCodedBots = (): void => {
    if (queued !== undefined) {
      return;
    }
    for (const member of [...members.values()]) {
      if (member.bot !== null) {
        members.delete(member.id);
      }
    }
  };

  /** Everyone re-confirms: a stage, or what they agreed to, changed. */
  const clearReady = (): void => {
    for (const member of members.values()) {
      member.ready = false;
    }
  };

  /**
   * Everyone ready, in a lobby hosted from Team Play (#1458): its vote
   * begins. Each side is the lobby's team size (#2104). A side with more
   * players than it plays is turned down. A party's side alone queues
   * (#1766).
   */
  const beginTeamLobby = (forQueue = false, ascentRound: number | null = null): boolean => {
    const size = teamSize();
    if (([0, 1] as const).some((team) => humansOn(team).length > size)) {
      note({ kind: "start-rejected", reason: "team-too-big", detail: size }, local.selfId);
      return false;
    }
    phase = "team-lobby";
    teamLobby = {
      stage: "vote",
      sides: [emptySide(size), emptySide(forQueue ? 0 : size)],
      forQueue,
      ascentRound,
      locked: false,
    };
    clearReady();
    return true;
  };

  /** A side of `size` before its vote. */
  const emptySide = (size: number): TeamSide => ({
    size,
    proposals: new Map(),
    pending: new Map(),
    votes: new Map(),
    chosen: undefined,
    claims: [],
  });

  /**
   * A Heroes' Ascent party queueing again after a win (#2539): it keeps
   * its run's Team Build and slots. With every member seated it queues at
   * once; a member who holds no slot first claims one of the vacant ones.
   */
  const requeueLocked = (lock: PartyLock, ascentRound: number): boolean => {
    if (humansOn(0).every((human) => lock.claimers.includes(human.id))) {
      const seats = lock.chosen.builds.map((build, slot) => ({
        holder: lock.claimers[slot] ?? null,
        build,
      }));
      beginQueueing(seats, ascentRound);
      return false;
    }
    phase = "team-lobby";
    const lobby: TeamLobby = {
      stage: "claim",
      sides: [
        {
          ...emptySide(lock.chosen.builds.length),
          chosen: lock.chosen,
          claims: [...lock.claimers],
        },
        emptySide(0),
      ],
      forQueue: true,
      ascentRound,
      locked: true,
    };
    teamLobby = lobby;
    clearReady();
    readyThoseWithNoSeatToPick(lobby);
    if (everyoneReady()) {
      endStage(lobby);
      return false;
    }
    return true;
  };

  /**
   * A claim's start (#2872): a lone human on a side of one holds its seat,
   * and whoever holds a seat already, or has none left to take, is ready.
   */
  const readyThoseWithNoSeatToPick = (lobby: TeamLobby): void => {
    for (const team of [0, 1] as const) {
      const side = lobby.sides[team];
      const humans = humansOn(team);
      const [lone] = humans;
      if (side.claims.length === 1 && side.claims[0] === null && lone !== undefined) {
        side.claims[0] = lone.id;
      }
      for (const human of humans) {
        // Nothing starts without one who is away (#2872).
        human.ready = !away.has(human.id) && hasNothingLeftToDo(lobby, side, human);
      }
    }
  };

  /** Whether `member` has done what `lobby`'s stage asks: voted, or sits (#2872). */
  const hasNothingLeftToDo = (lobby: TeamLobby, side: TeamSide, member: Member): boolean =>
    lobby.stage === "vote"
      ? side.votes.has(member.id)
      : side.claims.includes(member.id) || !side.claims.includes(null);

  /** Whether `team` plays a preset team unvoted: nobody is there to vote (#4447). */
  const playsPreset = (team: 0 | 1): boolean => humansOn(team).length === 0;

  /** One of `options`, at random from the lobby's RNG. */
  const pick = <T>(options: readonly T[]): T | undefined =>
    options[Math.min(options.length - 1, Math.floor(random() * options.length))];

  /**
   * A preset team of `size` at random from the lobby's RNG (#2148): its
   * name, and its builds in slot order under its members' job names.
   * Size 1 has no preset team: one starter build, never a healer
   * (#3888), and no name. A queued party's foe side is of size 0,
   * and plays none. Never one of `not`, the other sides' presets
   * (#3891): another team name, or for size 1 a build of other
   * professions, so no bot's name is on two sides.
   */
  const presetTeamFor = (size: number, not: readonly PresetTeam[] = []): PresetTeam => {
    if (size === 0) {
      return { name: null, builds: [] };
    }
    if (size === 1) {
      return {
        name: null,
        builds: [
          pickSoloFoeBuild(
            random,
            not.flatMap(({ builds }) => builds),
          ),
        ],
      };
    }
    const preset = pickStarterTeam(
      random,
      size,
      not.flatMap(({ name }) => (name === null ? [] : [{ name }])),
    );
    if (preset === undefined) {
      throw new Error(`there are no preset teams of ${String(size)}`);
    }
    return {
      name: preset.name,
      builds: preset.members.map(({ name, build }) => ({ ...build, name })),
    };
  };

  /**
   * The Team Build `team` plays, and why: the most votes, a random preset
   * team among the options (#4447); on a tie the captain's vote if it is
   * one of the tied, else one of them at random; with nobody to vote, a
   * random preset team of `size`.
   */
  const chooseFor = (
    team: 0 | 1,
    side: TeamSide,
    size: number,
    not: readonly PresetTeam[],
  ): NonNullable<TeamSide["chosen"]> => {
    const preset = (): NonNullable<TeamSide["chosen"]> => {
      const { name, builds } = presetTeamFor(size, not);
      return { proposerId: null, reason: "preset", presetName: name, proposalName: null, builds };
    };
    if (playsPreset(team)) {
      return preset();
    }
    const tally = new Map<string | null, number>(
      [...side.proposals.keys(), null].map((proposerId) => [proposerId, 0]),
    );
    for (const votedFor of side.votes.values()) {
      tally.set(votedFor, (tally.get(votedFor) ?? 0) + 1);
    }
    const most = Math.max(...tally.values());
    const tied = [...tally].flatMap(([proposerId, votes]) => (votes === most ? [proposerId] : []));
    const captain = captainOf(team);
    const captainsVote = captain === null ? undefined : side.votes.get(captain);
    const [only] = tied;
    const [proposerId, reason]: [string | null | undefined, WireTeamChoice["reason"]] =
      most > 0 && tied.length === 1
        ? [only, "votes"]
        : most > 0 && captainsVote !== undefined && tied.includes(captainsVote)
          ? [captainsVote, "captain"]
          : [pick(tied), "random"];
    if (proposerId === null) {
      return preset();
    }
    const proposal = proposerId === undefined ? undefined : side.proposals.get(proposerId);
    if (proposerId === undefined || proposal === undefined) {
      throw new Error("a side with proposals chose none");
    }
    return {
      proposerId,
      reason,
      presetName: null,
      proposalName: proposal.name,
      builds: proposal.builds,
    };
  };

  /**
   * End the Team Lobby's stage: the vote is decided and the claim begins,
   * or the claim is over, every slot is played, and the match starts.
   */
  const endStage = (lobby: TeamLobby): void => {
    if (lobby.stage === "vote") {
      for (const team of [0, 1] as const) {
        const side = lobby.sides[team];
        // A proposal still arriving is not one.
        side.pending.clear();
        const other = lobby.sides[0].chosen;
        side.chosen = chooseFor(
          team,
          side,
          side.size,
          team === 1 && other?.reason === "preset"
            ? [{ name: other.presetName, builds: other.builds }]
            : [],
        );
        side.claims = Array.from({ length: side.chosen.builds.length }, () => null);
      }
      lobby.stage = "claim";
      clearReady();
      readyThoseWithNoSeatToPick(lobby);
      if (everyoneReady()) {
        endStage(lobby);
        return;
      }
      broadcast();
      return;
    }
    if (lobby.forQueue) {
      // The party's side alone: every seat nobody holds is a bot (#1766).
      const claims = claimsOf(0, lobby.sides[0]);
      const { chosen } = lobby.sides[0];
      const seats = (chosen?.builds ?? []).map((build, slot) => ({
        holder: claims[slot] ?? null,
        build,
      }));
      // Heroes' Ascent keeps them for the run (#2539).
      if (lobby.ascentRound !== null && chosen !== undefined) {
        ascentLock = { chosen, claimers: seats.map((seat) => seat.holder) };
      }
      // Team Arena keeps them for the next match after a win (#3815).
      if (mode === "team-arena" && chosen !== undefined) {
        arenaLock = { chosen, claimers: seats.map((seat) => seat.holder) };
      }
      teamLobby = undefined;
      if (lobby.ascentRound === 0 && !zaishenBeaten) {
        fightZaishen(seats);
        return;
      }
      beginQueueing(seats, lobby.ascentRound);
      return;
    }
    const assigned = new Map<string, PlayerBuild>();
    for (const team of [0, 1] as const) {
      const side = lobby.sides[team];
      const builds = side.chosen?.builds ?? [];
      // A bot, made now, plays every slot nobody holds (#2029).
      for (const [slot, holder] of claimsOf(team, side).entries()) {
        const build = builds[slot];
        if (build !== undefined) {
          assigned.set(holder ?? addBot(team), build);
        }
      }
    }
    nameSlotBots(assigned);
    teamLobby = undefined;
    start(assigned);
  };

  /** `side`'s claims, and a human on `team` who claimed nothing in the lowest free slot, in join order. */
  const claimsOf = (team: 0 | 1, side: TeamSide): (string | null)[] => {
    const claims = [...side.claims];
    for (const human of humansOn(team)) {
      const free = claims.indexOf(null);
      if (!claims.includes(human.id) && free >= 0) {
        claims[free] = human.id;
      }
    }
    return claims;
  };

  /** A bot plays under its slot character's name. */
  const nameSlotBots = (assigned: ReadonlyMap<string, PlayerBuild>): void => {
    for (const member of members.values()) {
      const build = assigned.get(member.id);
      if (member.bot !== null && build !== undefined) {
        member.bot = build;
        member.name = characterName(build);
      }
    }
  };

  /**
   * The party's Team Lobby is over (#1766): it is queued, under a fresh
   * nonce, and once it is known which group that makes, a party of more
   * than one gathers its members' keys and consents.
   */
  const beginQueueing = (seats: readonly PartySeat[], ascentRound: number | null): void => {
    if (matchmaking === undefined) {
      return;
    }
    zaishenBeaten = false;
    const nonce = matchmaking.newNonce();
    const current: NonNullable<typeof queueing> = {
      nonce,
      ascentRound,
      seats,
      endsAt: clockMs() + PARTY_CONSENT_MS,
      groupId: undefined,
      keys: new Map(),
      proposal: undefined,
      // Heroes' Ascent waits for a side at its round, never for bots (#1996).
      warmupAt: mode === "heroes-ascent" ? undefined : clockMs() + WARMUP_AFTER_MS,
    };
    queueing = current;
    phase = "queued";
    clearReady();
    void partyGroupId(matchmaking.roomId, nonce).then((groupId) => {
      current.groupId = groupId;
      gatherParty();
    });
    broadcast();
  };

  /**
   * A party of more than one, once every member sent its key: propose it,
   * the host's own key first; once each consented, tell each it formed.
   * A key, or then a consent, still missing `PARTY_CONSENT_MS` on, and
   * it leaves the queue.
   */
  const gatherParty = (): void => {
    const current = queueing;
    const queueMode = teamQueueModeOf(mode, arenaSize);
    if (current?.groupId === undefined || queueMode === undefined) {
      return;
    }
    const { groupId, proposal } = current;
    if (proposal === undefined) {
      const leader = current.keys.get(local.selfId);
      const party = humansOn(0);
      if (party.length < 2) {
        return;
      }
      if (leader === undefined || current.keys.size < party.length) {
        if (clockMs() >= current.endsAt) {
          leaveQueue();
        }
        return;
      }
      const rest = [...current.keys]
        .filter(([peerId]) => peerId !== local.selfId)
        .map(([, memberKey]) => memberKey)
        .sort();
      const partyMembers = [leader, ...rest];
      current.proposal = {
        members: partyMembers,
        keys: new Map(current.keys),
        digest: admissionDigest("vibewars-party", groupId, partyMembers.join(""), queueMode),
        consents: new Map(),
        tried: new Set(),
        endsAt: clockMs() + PARTY_CONSENT_MS,
        settled: false,
      };
      const proposed: WirePartyProposal = { groupId, members: partyMembers, mode: queueMode };
      for (const to of current.keys.keys()) {
        transport.send("party-proposal", proposed, to);
      }
      return;
    }
    if (proposal.settled) {
      return;
    }
    const consents = proposal.members.flatMap((memberKey) => {
      const consent = proposal.consents.get(memberKey);
      return consent === undefined ? [] : [consent];
    });
    if (consents.length === proposal.members.length) {
      proposal.settled = true;
      const formed: WirePartyFormed = {
        groupId,
        members: proposal.members,
        consents: consents.map(({ consent }) => consent),
        claims: consents.map(({ claim }) => claim),
      };
      for (const to of proposal.keys.keys()) {
        transport.send("party-formed", formed, to);
      }
    } else if (clockMs() >= proposal.endsAt) {
      leaveQueue();
    }
  };

  /**
   * Out of the queue (#1766), or out of the Team Lobby that leads to it
   * (#4751): the party is back in its lobby, every member still in it, and
   * no party to any of it.
   */
  const leaveQueue = (): void => {
    const current = queueing;
    if (current === undefined && teamLobby?.forQueue !== true) {
      return;
    }
    dropWarmup();
    queueing = undefined;
    teamLobby = undefined;
    clearReady();
    phase = "waiting";
    for (const to of current?.keys.keys() ?? []) {
      if (members.has(to)) {
        transport.send("party-split", {} satisfies WirePartySplit, to);
      }
    }
    broadcast();
  };

  /**
   * No other team yet (#3899): the party plays its own seats here, a bot
   * in each seat nobody holds, against a random preset team of bots, and
   * stays queued. The warmup counts for nothing: no vote, no rating.
   */
  const startWarmup = (): void => {
    const current = queueing;
    if (current === undefined || phase !== "queued" || mode === "heroes-ascent") {
      return;
    }
    current.warmupAt = undefined;
    warmup = true;
    const assigned = new Map<string, PlayerBuild>();
    for (const seat of current.seats) {
      const holder = seat.holder === null ? undefined : peerMember(seat.holder);
      assigned.set(holder?.team === 0 ? holder.id : addBot(0), seat.build);
    }
    for (const build of presetTeamFor(current.seats.length).builds) {
      assigned.set(addBot(1), build);
    }
    nameSlotBots(assigned);
    start(assigned);
  };

  /**
   * A warmup on is over with no result (#3899): its bots gone, the party
   * still queued. One that finished drains as any match does; one cut
   * short tells its players it ended, as `close` does, not a lost host.
   */
  const dropWarmup = (): void => {
    if (!warmup) {
      return;
    }
    warmup = false;
    if (match !== undefined) {
      const over = match;
      match = undefined;
      if (over.host.phase === "finished" || over.host.abandoned) {
        letGo(over);
      } else {
        void over.host.close("host-left");
      }
    }
    phase = "queued";
    dropCodedBots();
    clearReady();
  };

  /** A run's first step (#2692): the party's seats against the six Zaishen, no queue. */
  const fightZaishen = (seats: readonly PartySeat[]): void => {
    const assigned = new Map<string, PlayerBuild>();
    for (const seat of seats) {
      const holder = seat.holder === null ? undefined : peerMember(seat.holder);
      assigned.set(holder?.team === 0 ? holder.id : addBot(0), seat.build);
    }
    const names = new Map<string, string>();
    for (const zaishen of drawZaishen(random)) {
      const id = addBot(1);
      assigned.set(id, zaishen.build);
      names.set(id, zaishen.name);
    }
    nameSlotBots(assigned);
    for (const [id, name] of names) {
      const bot = members.get(id);
      if (bot !== undefined) {
        bot.name = name;
      }
    }
    zaishenFight = true;
    start(assigned, new Set(), ELITE_ZAISHEN_MAP);
    if (match === undefined) {
      zaishenFight = false;
    }
  };

  /** A party member's key for its consent (#1766): once each, and no key twice. */
  const takePartyKey = (from: string, memberKey: string | null): void => {
    const current = queueing;
    const member = peerMember(from);
    if (
      current === undefined ||
      current.proposal !== undefined ||
      member?.team !== 0 ||
      memberKey === null ||
      current.keys.has(from) ||
      [...current.keys.values()].includes(memberKey)
    ) {
      return;
    }
    current.keys.set(from, memberKey);
    gatherParty();
  };

  /** Whether every human on a side is ready, which alone ends a Team Lobby's stage (#4447). */
  const everyoneReady = (): boolean =>
    [...members.values()].every(
      (member) => member.bot !== null || member.team === null || member.ready,
    );

  /**
   * `proposerId`'s proposal gone, and the votes for it back to none. In the
   * vote, its voters are asked again: readiness alone ends the stage (#4447).
   */
  const dropProposal = (side: TeamSide, proposerId: string): boolean => {
    for (const [voterId, votedFor] of side.votes) {
      if (votedFor === proposerId) {
        side.votes.delete(voterId);
        const voter = members.get(voterId);
        if (voter !== undefined && teamLobby?.stage === "vote") {
          voter.ready = false;
        }
      }
    }
    return side.proposals.delete(proposerId);
  };

  /**
   * The leader picks a Team Arena's size (#2107) while its lobby waits
   * or its party votes (#4812), not queued: 2v2, 4v4 or 8v8, never below
   * its party, which the leader is told. A map the size does not suit
   * moves to the first that does. In the vote, as `pickTeamSize`'s.
   * Everyone re-confirms.
   */
  const pickArenaSize = (member: Member, size: LobbyTeamSize): boolean => {
    if (!(phase === "waiting" || inQueueVote()) || !isTeamArenaSize(size)) {
      refuse(member.id, "not-pickable");
      return false;
    }
    if (size === arenaSize) {
      return false;
    }
    const party = humans();
    if (party > size) {
      note({ kind: "notice", reason: "party-too-big", detail: party }, member.id);
      return false;
    }
    arenaSize = size;
    arenaLock = undefined;
    if (!mapsOf(mode).includes(mapId)) {
      mapId = mapsOf(mode)[0] ?? mapId;
    }
    resizeVote(size);
    clearReady();
    return true;
  };

  /**
   * The host picks a Hosted Game's team size (#2104), before its Team
   * Lobby or in its vote; whether it changed. Never below a side's
   * players, which the host is told. A map the size does not suit moves
   * to the mode's first that does. In the vote, each proposal of another
   * size is withdrawn, its proposer told, and the vote's clock starts
   * again. Everyone re-confirms.
   */
  const pickTeamSize = (member: Member, size: LobbyTeamSize): boolean => {
    if (member.id !== local.selfId) {
      refuse(member.id, "not-host");
      return false;
    }
    if (mode === "team-arena") {
      return pickArenaSize(member, size);
    }
    // A build is chosen by the claim: its size is the side's.
    const between = phase === "waiting" || (phase === "team-lobby" && teamLobby?.stage === "vote");
    if (mode !== "hosted-game" || !between) {
      refuse(member.id, "not-pickable");
      return false;
    }
    if (size === hostedSize) {
      return false;
    }
    const players = Math.max(humansOn(0).length, humansOn(1).length);
    if (players > size) {
      const team = humansOn(0).length === players ? 1 : 2;
      note({ kind: "notice", reason: "team-size-too-small", detail: players, team }, member.id);
      return false;
    }
    hostedSize = size;
    if (!suits(mapId, size)) {
      mapId = hostedMaps()[0] ?? mapId;
    }
    resizeVote(size);
    clearReady();
    return true;
  };

  /**
   * In a vote, each side is `size` now: each proposal of another size is
   * withdrawn, its proposer told, and the vote starts again.
   */
  const resizeVote = (size: LobbyTeamSize): void => {
    if (teamLobby === undefined) {
      return;
    }
    for (const side of teamLobby.sides) {
      side.size = size;
      side.pending.clear();
      for (const [proposerId, { builds }] of [...side.proposals]) {
        if (builds.length !== size) {
          dropProposal(side, proposerId);
          note({ kind: "notice", reason: "proposal-withdrawn", detail: size }, proposerId);
        }
      }
    }
  };

  /** `member` has acted, so is ready (#2872). False when that ended the stage. */
  const markReady = (lobby: TeamLobby, member: Member): boolean => {
    member.ready = true;
    if (everyoneReady()) {
      endStage(lobby);
      return false;
    }
    return true;
  };

  /**
   * Apply `command` from `member` in a Team Lobby (#1458); whether
   * anything changed. Each command counts only in its own stage, and
   * only from a member on a side; the host's team size in the vote.
   */
  const applyTeam = (lobby: TeamLobby, member: Member, command: WireLobbyCommand): boolean => {
    if (command.kind === "select-team-size") {
      return pickTeamSize(member, command.size);
    }
    const team = lobbySideOf(member.team);
    if (team === null) {
      return false;
    }
    const side = lobby.sides[team];
    // A run's Team Build stays, and so does every member who holds a slot of it (#2539).
    const lock = lobby.locked ? ascentLock : undefined;
    if (
      lock !== undefined &&
      (command.kind === "propose" ||
        command.kind === "vote" ||
        command.kind === "choose-team" ||
        (command.kind === "claim" &&
          (lock.claimers.includes(member.id) || (lock.claimers[command.slot] ?? null) !== null)))
    ) {
      refuse(member.id, "ascent-locked");
      return false;
    }
    switch (command.kind) {
      case "propose": {
        if (lobby.stage !== "vote") {
          return false;
        }
        if (command.slot === null) {
          side.pending.delete(member.id);
          return dropProposal(side, member.id);
        }
        // Exactly the side's size (#2104), each build held to the rule a
        // hello's is.
        const build = parsePlayerBuild(command.build);
        if (
          command.size !== side.size ||
          build === undefined ||
          validatePlayerBuild(build, RULESET.attributes).length > 0
        ) {
          side.pending.delete(member.id);
          refuse(member.id, "invalid-proposal");
          return false;
        }
        const arriving = side.pending.get(member.id);
        const slots =
          arriving?.length === command.size
            ? arriving
            : Array.from({ length: command.size }, () => undefined);
        slots[command.slot] = build;
        const builds = slots.flatMap((slot) => (slot === undefined ? [] : [slot]));
        if (builds.length < command.size) {
          side.pending.set(member.id, slots);
          return false;
        }
        // Complete: a new proposal, last in the list, with no votes yet.
        side.pending.delete(member.id);
        dropProposal(side, member.id);
        const proposal = {
          name: sanitizeTeamBuildName(command.name, UNNAMED_TEAM_BUILD),
          builds,
        };
        side.proposals.set(member.id, proposal);
        tellProposalBuilds(team, member.id, proposal);
        return true;
      }
      case "vote": {
        if (lobby.stage !== "vote") {
          return false;
        }
        if (command.proposerId !== null && !side.proposals.has(command.proposerId)) {
          refuse(member.id, "invalid-vote");
          return false;
        }
        const changed = side.votes.get(member.id) !== command.proposerId || !member.ready;
        side.votes.set(member.id, command.proposerId);
        return markReady(lobby, member) && changed;
      }
      case "claim": {
        if (lobby.stage !== "claim") {
          return false;
        }
        const held = side.claims.indexOf(member.id);
        const { slot } = command;
        if (!Number.isInteger(slot) || slot < 0 || slot >= side.claims.length) {
          refuse(member.id, "invalid-slot");
          return false;
        }
        if (side.claims[slot] === member.id) {
          return false;
        }
        if (side.claims[slot] !== null) {
          refuse(member.id, "slot-taken");
          return false;
        }
        if (held >= 0) {
          side.claims[held] = null;
        }
        side.claims[slot] = member.id;
        return markReady(lobby, member);
      }
      default:
        // The lobby's own choices were made before the Team Lobby began.
        return false;
    }
  };

  /** Apply `command` from `member`; whether anything changed. */
  const apply = (member: Member, command: WireLobbyCommand): boolean => {
    switch (command.kind) {
      case "choose-team":
        if (member.team === command.team) {
          return false;
        }
        // A side of as many players as it plays takes nobody more (#2104).
        if (
          options.teamLobby &&
          command.team !== null &&
          humansOn(command.team).length >= teamSize()
        ) {
          note({ kind: "notice", reason: "team-full", team: command.team + 1 }, member.id);
          return false;
        }
        member.team = command.team;
        // A player re-confirms after the side they agreed to has changed.
        member.ready = false;
        return true;
      case "ready": {
        // A spectator cannot be ready: readiness is about being in the match.
        const ready = command.ready && member.team !== null;
        const changed = member.ready !== ready;
        member.ready = ready;
        return changed;
      }
      case "select-map":
        // Only a Hosted Game is picked (#1994); every other mode chooses its own.
        if (mode !== "hosted-game") {
          refuse(member.id, "not-pickable");
          return false;
        }
        // The host decides what maps exist, and only its own player picks.
        if (member.id !== local.selfId || !hostedMaps().includes(command.mapId)) {
          return false;
        }
        mapId = command.mapId;
        // A map change can undo what players agreed to, so everyone re-confirms.
        for (const other of members.values()) {
          other.ready = false;
        }
        return true;
      case "select-team-size":
        return pickTeamSize(member, command.size);
      case "select-mode": {
        if (member.id !== local.selfId) {
          refuse(member.id, "not-host");
          return false;
        }
        if (mode === command.mode) {
          return false;
        }
        mode = command.mode;
        ascentLock = undefined;
        arenaLock = undefined;
        const [first = defaultMap, ...rest] = mapsOf(mode);
        // In the same broadcast as the mode: no member ever sees a mode
        // with a map outside it. Only a Hosted Game keeps a picked one
        // (#1994), if it suits its team size (#2104): Heroes' Ascent starts
        // on its first, and Team Arena's is a placeholder until its draw.
        if (mapId !== first && (mode !== "hosted-game" || !rest.includes(mapId))) {
          mapId = first;
          for (const other of members.values()) {
            other.ready = false;
          }
        }
        return true;
      }
      // Taken before any phase's commands (#2746).
      case "remove-member":
        return false;
      case "start": {
        if (member.id !== local.selfId) {
          return false;
        }
        const check = canStart(
          [...members.values()].map((other) => ({ team: other.team, ready: isReady(other) })),
        );
        if (!check.ok) {
          note({ kind: "start-rejected", reason: check.reason }, member.id);
          return false;
        }
        if (matchmaking !== undefined && teamQueueModeOf(mode, arenaSize) !== undefined) {
          note({ kind: "start-rejected", reason: "team-mode-queues" }, member.id);
          return false;
        }
        if (options.teamLobby) {
          return beginTeamLobby();
        }
        start();
        return false;
      }
      case "find-match": {
        if (member.id !== local.selfId) {
          refuse(member.id, "not-host");
          return false;
        }
        const queueMode = teamQueueModeOf(mode, arenaSize);
        // Heroes' Ascent queues at a round, and no other mode does (#1996).
        if (
          matchmaking === undefined ||
          queueMode === undefined ||
          (queueMode === "heroes-ascent") !== (command.ascentRound !== null)
        ) {
          return false;
        }
        // Past round 0 a run keeps its Team Build (#2539), as does the queue
        // after its Elite Zaishen Battle (#2692); else it picks again.
        const lock =
          command.ascentRound !== null && (command.ascentRound > 0 || zaishenBeaten)
            ? ascentLock
            : undefined;
        ascentLock = lock;
        // The party is everyone here, on the one side; its seats nobody
        // claims are bots.
        const size = teamSizeOf(queueMode);
        if (members.size > size) {
          note({ kind: "start-rejected", reason: "side-too-big", detail: size }, member.id);
          return false;
        }
        for (const other of members.values()) {
          other.team = 0;
        }
        // Team Arena's winners queue again as they played (#3815), unless
        // the party changed since; any other find-match picks again.
        const arena = arenaLock;
        arenaLock = undefined;
        if (
          mode === "team-arena" &&
          command.again &&
          arena !== undefined &&
          keepsArenaParty(arena)
        ) {
          arenaLock = arena;
          beginQueueing(
            arena.chosen.builds.map((build, slot) => ({
              holder: arena.claimers[slot] ?? null,
              build,
            })),
            null,
          );
          return false;
        }
        return lock === undefined || command.ascentRound === null
          ? beginTeamLobby(true, command.ascentRound)
          : requeueLocked(lock, command.ascentRound);
      }
      case "leave-queue":
      case "start-warmup":
      case "end-warmup":
        // A queued party's, and this one is not.
        return false;
      case "propose":
      case "vote":
      case "claim":
        // A Team Lobby's, and this is not one yet.
        return false;
      case "team-plan":
        // A queued team mode's alone (ADR-0042).
        return false;
      case "share-track":
        // Relayed as it came (#2745), never a choice of the lobby's.
        return false;
      case "set-profile":
        // Taken before any phase's commands (#3548).
        return false;
    }
  };

  /** A bot's id that no member has. */
  const freeBotId = (): string => {
    let id: string;
    do {
      bots += 1;
      id = `bot-${String(bots)}`;
    } while (members.has(id));
    return id;
  };

  /** The build a bot plays until it is given one. */
  const starterBuild = (): PlayerBuild => {
    const [build] = STARTER_BUILDS;
    if (build === undefined) {
      throw new Error("there are no starter builds for a bot to play");
    }
    return build;
  };

  /**
   * Seat a bot on `team` (#1193), under an id no member has, and say
   * which; the build it is given makes it someone.
   */
  const addBot = (team: WireTeam): string => {
    const id = freeBotId();
    const build = starterBuild();
    members.set(id, {
      id,
      name: id,
      guildTag: null,
      heroRank: 0,
      guildCape: null,
      team,
      ready: true,
      seatKey: null,
      rejoinToken: null,
      spentToken: null,
      relayPub: null,
      bot: build,
      playerPubkey: null,
      cosmetics: null,
    });
    return id;
  };

  /**
   * Give each bot in `builds` its build, and its name from it: each is
   * `"<Profession> Bot"`, numbered from 2 when the name is taken, in the
   * order the bots were added.
   */
  const nameBots = (builds: ReadonlyMap<string, PlayerBuild>): void => {
    const names = new Set(
      [...members.values()].flatMap((member) => (member.bot === null ? [member.name] : [])),
    );
    for (const bot of members.values()) {
      const build = builds.get(bot.id);
      if (build === undefined) {
        continue;
      }
      const base = `${getProfession(build.primaryProfession).name} Bot`;
      let name = base;
      for (let n = 2; names.has(name); n += 1) {
        name = `${base} ${String(n)}`;
      }
      name = sanitizeName(name, bot.id);
      names.add(name);
      bot.bot = build;
      bot.name = name;
    }
  };

  /** Seat `from`, which `join` brought, on `team`. */
  const admit = (
    from: string,
    join: PeerLobbyJoin,
    team: WireTeam | null,
    seatKey: string | null,
  ): void => {
    if (members.size >= MAX_LOBBY_PLAYERS) {
      refuse(from, "lobby-full");
      return;
    }
    // A Team Arena's party is one side: no more humans than it plays (#2107).
    if (mode === "team-arena" && queued === undefined && humans() >= arenaSize) {
      refuse(from, "party-full");
      return;
    }
    // A team mode's party votes from its arrival (#4812): a newcomer is on
    // its side, which the vote then waits for, while the side has room.
    const party = inQueueVote() ? teamLobby?.sides[0] : undefined;
    if (party !== undefined && team === null && humansOn(0).length >= party.size) {
      refuse(from, "party-full");
      return;
    }
    joined += 1;
    const rejoinToken = from === local.selfId ? null : newRejoinToken();
    members.set(from, {
      id: from,
      name: sanitizeName(join.name, `player-${String(joined)}`),
      ...sanitizeGuild(join),
      team: team ?? (party === undefined ? null : 0),
      ready: false,
      seatKey,
      rejoinToken,
      spentToken: null,
      relayPub: join.relayPub,
      bot: null,
      playerPubkey: join.playerPubkey,
      ascentMorale: carriedMorale(join.ascentMorale),
      ranked: join.ranked,
      cosmetics: join.cosmetics,
    });
    relayAdmission.seated(from);
    forgetForwards(from, false);
    beginCountdown();
    broadcast();
    // After the state that lists it, so it knows the host by then.
    if (rejoinToken !== null) {
      transport.send("lobby-seat", { rejoinToken } satisfies PeerLobbySeat, from);
    }
    tellRelayOffers(from);
  };

  /**
   * Take one seat of a team mode's side plan (ADR-0042) from `member`, if
   * it is that side's party host, the ticket's own key, and the match has
   * not started. A plan of another size starts over; a build that is not
   * legal here, whatever the reason, spoils the plan.
   */
  const takeTeamPlan = (
    plan: QueuedPlan,
    member: Member,
    command: Extract<WireLobbyCommand, { kind: "team-plan" }>,
  ): void => {
    const { group } = plan;
    if (
      !isTeamQueueMode(group.mode) ||
      queuedStarted ||
      member.team === null ||
      member.seatKey === null ||
      member.seatKey !== group.teams[member.team]?.[0]
    ) {
      return;
    }
    const held = teamPlans[member.team];
    const side = held?.size === command.size ? held : { size: command.size, seats: new Map() };
    const build = parsePlayerBuild(command.build);
    side.seats.set(command.slot, {
      memberKey: command.memberKey,
      build:
        build !== undefined && validatePlayerBuild(build, RULESET.attributes).length === 0
          ? build
          : null,
    });
    teamPlans[member.team] = side;
  };

  /**
   * `plan`'s seats in slot order, if it is a whole side of `size` whose
   * humans are exactly `keys` and whose every build is legal.
   */
  const wholePlan = (
    plan: TeamPlan | undefined,
    keys: readonly string[],
    size: number,
  ): { readonly memberKey: string | null; readonly build: PlayerBuild }[] | undefined => {
    if (plan?.size !== size) {
      return undefined;
    }
    const seats: { readonly memberKey: string | null; readonly build: PlayerBuild }[] = [];
    for (let slot = 0; slot < size; slot += 1) {
      const seat = plan.seats.get(slot);
      if (seat?.build === undefined || seat.build === null) {
        return undefined;
      }
      seats.push({ memberKey: seat.memberKey, build: seat.build });
    }
    const humans = seats.flatMap(({ memberKey }) => (memberKey === null ? [] : [memberKey]));
    return humans.sort().join() === [...keys].sort().join() ? seats : undefined;
  };

  /**
   * Seat each side of a team mode's queued match by its plan (ADR-0042),
   * its bots added to the lobby, and say what each member plays. A side
   * with no whole plan plays a random preset team: its humans, then its
   * bots, the preset's builds in slot order. A human's own hello
   * build is never read: every seat has one here. `rejected` holds the
   * sides that sent a plan which was not whole.
   */
  const seatTeamPlans = (
    plan: QueuedPlan,
  ): {
    readonly assigned: Map<string, PlayerBuild>;
    readonly rejected: ReadonlySet<WireTeam>;
  } => {
    const size = teamSizeOf(plan.group.mode);
    const assigned = new Map<string, PlayerBuild>();
    const rejected = new Set<WireTeam>();
    const botBuilds = new Map<string, PlayerBuild>();
    // The presets drawn so far, which the next side's never repeats (#3891).
    const drawn: PresetTeam[] = [];
    for (const team of teamsOf(plan.group)) {
      const keys = plan.group.teams[team] ?? [];
      const whole = wholePlan(teamPlans[team], keys, size);
      if (teamPlans[team] !== undefined && whole === undefined) {
        rejected.add(team);
      }
      let seats = whole;
      if (seats === undefined) {
        const preset = presetTeamFor(size, drawn);
        drawn.push(preset);
        seats = preset.builds.map((build, slot) => ({ memberKey: keys[slot] ?? null, build }));
      }
      for (const { memberKey, build } of seats) {
        if (memberKey === null) {
          const id = addBot(team);
          assigned.set(id, build);
          botBuilds.set(id, build);
          continue;
        }
        const human = [...members.values()].find((member) => member.seatKey === memberKey);
        if (human !== undefined) {
          assigned.set(human.id, build);
        }
      }
    }
    nameBots(botBuilds);
    return { assigned, rejected };
  };

  /** The group's seat keys no member holds; one away (#1764) holds none until it is back. */
  const unseated = (plan: QueuedPlan): string[] => {
    const seated = new Set(
      [...members.values()]
        .filter((member) => !away.has(member.id))
        .map((member) => member.seatKey),
    );
    return plan.group.teams.flat().filter((seatKey) => !seated.has(seatKey));
  };

  /** A queued lobby with every ticket seated counts down to its match. */
  const beginCountdown = (): void => {
    if (
      queued === undefined ||
      queuedStarted ||
      countdownEndsAt !== undefined ||
      unseated(queued).length > 0
    ) {
      return;
    }
    countdownEndsAt = clockMs() + queued.countdownSeconds * 1000;
    phase = "starting";
  };

  /** The host's proof to `to`, over the `vibewars-host` digest made for it; once. */
  const sendWelcome = (plan: QueuedPlan, hostDigest: Uint8Array, to: string): void => {
    if (welcomed.has(to)) {
      return;
    }
    welcomed.add(to);
    const welcome: WireLobbyWelcome = { hostSig: plan.key.sign(hostDigest) };
    transport.send("lobby-welcome", welcome, to);
  };

  /**
   * Welcome `from` with the host's proof, whoever it is, so even a
   * refusal comes from the planned host; then seat it on its planned team
   * if its own proof is for this host, this peer and a ticket of the
   * group nobody holds yet (ADR-0032 §6). A signature check costs
   * milliseconds, so it is the last check, and made once per peer.
   */
  const admitQueued = async (plan: QueuedPlan, join: PeerLobbyJoin, from: string) => {
    const { group, key, verifyTicketSig } = plan;
    const [hostDigest, admitDigest] = await Promise.all([
      admissionDigest("vibewars-host", group.groupId, key.ticketId, from),
      admissionDigest("vibewars-admit", group.groupId, key.ticketId, from),
    ]);
    // Settled while the digests were made: closed, or this peer gone.
    if (closed || !judged.has(from)) {
      return;
    }
    sendWelcome(plan, hostDigest, from);
    // Seated by the lobby's teams now, not when the digests were begun:
    // played as two meanwhile (#2683), a dropped team has no seat.
    const seats = queued?.group ?? group;
    const { admission } = join;
    const team =
      admission === null
        ? undefined
        : teamsOf(seats).find((side) => seats.teams[side]?.includes(admission.seatKey) === true);
    if (admission === null || team === undefined) {
      refuse(from, "not-admitted");
      return;
    }
    if ([...members.values()].some((member) => member.seatKey === admission.seatKey)) {
      refuse(from, "ticket-used");
      return;
    }
    if (!verifyTicketSig(admission.seatKey, admitDigest, admission.admissionSig)) {
      refuse(from, "not-admitted");
      return;
    }
    admit(from, join, team, admission.seatKey);
  };

  // A queued joiner asks before it joins: its proof goes only to a peer
  // whose welcome proved it this lobby's host.
  transport.on("lobby-hello", (data, from) => {
    if (
      closed ||
      members.has(from) ||
      !budget.take(from, nowMs()) ||
      parsePeerLobbyHello(data) === undefined
    ) {
      return;
    }
    const { handover, hostKey } = options;
    if (queued === undefined) {
      // A member following its old host's handover (#4753): this host
      // proves the key it was told, to it and in this room alone.
      if (handover !== undefined && hostKey !== undefined && !welcomed.has(from)) {
        welcomed.add(from);
        const proof = { hostPeerId: transport.selfId, joinerPeerId: from, roomId: options.code };
        const welcome: WireLobbyWelcome = { hostSig: hostKey.signHostProof(proof) };
        transport.send("lobby-welcome", welcome, from);
      }
      return;
    }
    const plan = queued;
    const { group, key } = plan;
    void admissionDigest("vibewars-host", group.groupId, key.ticketId, from).then((digest) => {
      if (!closed && !members.has(from)) {
        sendWelcome(plan, digest, from);
      }
    });
  });

  /** Whether `given` is the token `held`; a `null` opens nothing. */
  const opens = (given: string | null, held: string | null): boolean =>
    given !== null && held !== null && equalSecrets(given, held);

  /**
   * Whether `join` may take back `returning`'s seat: only with the seat's
   * token (#2157), as a peer id is seen by the whole room, and only with
   * the key it proved (#2706). Another key is no re-key of the seat.
   */
  const mayReturn = (returning: Member, join: PeerLobbyJoin): boolean =>
    join.playerPubkey === returning.playerPubkey &&
    (opens(join.rejoinToken, returning.rejoinToken) ||
      opens(join.rejoinToken, returning.spentToken));

  /**
   * The away member `join` may take back from another peer id (#4110): a
   * reloaded page is a new peer (ADR-0049), so only its token and key
   * name the seat.
   */
  const awayFor = (join: PeerLobbyJoin): Member | undefined =>
    [...away.keys()]
      .map((peerId) => peerMember(peerId))
      .find((member) => member !== undefined && mayReturn(member, join));

  /**
   * Whether a present member, its old page not yet gone, holds the seat
   * `join` names by token and key (#4110): the reloaded page asks again
   * once it drops. Anything else with a token is a fresh join, as one too
   * late for its hold always was.
   */
  const heldLive = (join: PeerLobbyJoin): boolean =>
    [...members.values()].some((member) => !away.has(member.id) && mayReturn(member, join));

  /**
   * Move `member` to peer id `to` (#4110), in its place in the list, and
   * everything the lobby keeps by its old one with it: still away, to
   * come back by the path a drop takes.
   */
  const rebind = (member: Member, to: string): Member => {
    const from = member.id;
    const moved: Member = { ...member, id: to };
    const order = [...members.values()];
    members.clear();
    for (const each of order) {
      members.set(each === member ? to : each.id, each === member ? moved : each);
    }
    const leftAt = away.get(from);
    away.delete(from);
    if (leftAt !== undefined) {
      away.set(to, leftAt);
    }
    relayAdmission.gone(from);
    holdings.delete(from);
    forgetForwards(from, true);
    if (match !== undefined) {
      rekey(match.starts, from, to);
    }
    const swap = (holder: string | null): string | null => (holder === from ? to : holder);
    if (ascentLock !== undefined) {
      ascentLock.claimers = ascentLock.claimers.map(swap);
    }
    for (const side of teamLobby?.sides ?? []) {
      rekey(side.proposals, from, to);
      rekey(side.pending, from, to);
      rekey(side.votes, from, to);
      for (const [voter, proposer] of side.votes) {
        if (proposer === from) {
          side.votes.set(voter, to);
        }
      }
      if (side.chosen?.proposerId === from) {
        side.chosen = { ...side.chosen, proposerId: to };
      }
      side.claims = side.claims.map(swap);
    }
    return moved;
  };

  /** Seat `from`, whose `join` has proved its player key (#2706). */
  const seatProven = (join: PeerLobbyJoin, from: string): void => {
    // Seated while it proved.
    if (members.has(from) && !away.has(from)) {
      return;
    }
    const known = members.get(from);
    const elsewhere = known === undefined ? awayFor(join) : undefined;
    const returning = elsewhere === undefined ? known : rebind(elsewhere, from);
    if (returning === undefined && heldLive(join)) {
      return;
    }
    // Back from a drop, it was admitted already: as this peer, on its ticket.
    if (returning !== undefined) {
      // Not refused, which would tell a prober the seat exists.
      if (!mayReturn(returning, join)) {
        return;
      }
      // Back from a drop during the match (#596): the seat it held, on its
      // team, to confirm again like everyone else when the match is over.
      away.delete(from);
      relayAdmission.seated(from);
      // Each return spends its token (#5804), dead once the guest has the new one.
      const rejoinToken = newRejoinToken();
      returning.rejoinToken = rejoinToken;
      returning.spentToken = join.rejoinToken;
      returning.relayPub = join.relayPub;
      forgetForwards(from, false);
      returning.name = sanitizeName(join.name, returning.name);
      const guild = sanitizeGuild(join);
      returning.guildTag = guild.guildTag;
      returning.heroRank = guild.heroRank;
      returning.guildCape = guild.guildCape;
      returning.ready = false;
      const returningSide = lobbySideOf(returning.team);
      if (teamLobby !== undefined && returningSide !== null) {
        // Its vote or seat stands (#2872); it was all the stage waited for.
        returning.ready = hasNothingLeftToDo(teamLobby, teamLobby.sides[returningSide], returning);
      }
      // Ahead of the next stage's messages.
      resend(returning);
      if (teamLobby !== undefined && returningSide !== null && everyoneReady()) {
        endStage(teamLobby);
      } else {
        beginCountdown();
        broadcast();
      }
      transport.send("lobby-seat", { rejoinToken } satisfies PeerLobbySeat, from);
      return;
    }
    // A key its host removed stays out (#2746), told only after the proof.
    if (removedKeys.has(join.playerPubkey)) {
      refuse(from, "removed");
      return;
    }
    if (queued !== undefined) {
      // One proof per peer while it is here: a refused one stays refused.
      if (!judged.has(from)) {
        judged.add(from);
        void admitQueued(queued, join, from);
      }
      return;
    }
    // A proof means a queued lobby, which this is not.
    if (join.admission !== null) {
      refuse(from, "not-admitted");
      return;
    }
    // Past the key gate: only a peer with the key learns it is closed
    // (#1682). The host's own player is no guest: it is always let in,
    // as is a member a handover carries, on its team (#4753).
    const team = carried.get(join.playerPubkey);
    if (!open && from !== local.selfId && !carried.has(join.playerPubkey)) {
      refuse(from, "closed");
      return;
    }
    carried.delete(join.playerPubkey);
    admit(from, join, team ?? null, null);
  };

  /**
   * Whether a new joiner's `join` is one `seatProven` would refuse,
   * refusing it if so. Only what needs no proof: a queued lobby's ticket
   * is still checked once proven.
   */
  const refusedUnproven = (join: PeerLobbyJoin, from: string): boolean => {
    if (members.size >= MAX_LOBBY_PLAYERS) {
      refuse(from, "lobby-full");
      return true;
    }
    if (queued !== undefined) {
      // Judged once while it is here: a second ticket is not looked at.
      return judged.has(from);
    }
    if (join.admission !== null) {
      refuse(from, "not-admitted");
      return true;
    }
    if (!open && from !== local.selfId && !carried.has(join.playerPubkey)) {
      refuse(from, "closed");
      return true;
    }
    return false;
  };

  transport.on("lobby-join", (data, from) => {
    if (closed || !budget.take(from, nowMs())) {
      return;
    }
    const present = away.has(from) ? undefined : members.get(from);
    if (present !== undefined) {
      // It lost this host for a moment, unseen here (#5810). Without its
      // token it is nobody's resync, and told nothing.
      const again = parsePeerLobbyJoin(data);
      if (again !== undefined && mayReturn(present, again) && resyncBudget.take(from, nowMs())) {
        resend(present);
      }
      return;
    }
    // Checked first: a peer of another version is told so, rather than
    // left waiting for a state that never lists it.
    if (helloProtocolVersion(data) !== PROTOCOL_VERSION) {
      refuse(from, "protocol-mismatch");
      return;
    }
    const join = parsePeerLobbyJoin(data);
    if (join === undefined) {
      return;
    }
    if (unproven.has(from)) {
      return;
    }
    const returning = members.get(from) ?? awayFor(join);
    if (returning !== undefined && !mayReturn(returning, join)) {
      return;
    }
    // A seat its old page still holds (#4110): it asks again once that
    // page drops. Not refused, as for a wrong token.
    if (returning === undefined && heldLive(join)) {
      return;
    }
    // A join that would be refused once proven is refused unchallenged:
    // a check is spent only on a join that can take a seat.
    if (returning === undefined && refusedUnproven(join, from)) {
      return;
    }
    // One challenge a sender, and no more of them than the lobby has
    // seats: a flood grows nothing. A join to the room and then to the
    // host is two: the second is the one seated, on the first's nonce.
    const pending = pendingProofs.get(from);
    if (pending !== undefined) {
      pendingProofs.set(from, { ...pending, join });
      return;
    }
    if (pendingProofs.size >= MAX_LOBBY_PLAYERS) {
      refuse(from, "lobby-full");
      return;
    }
    const nonce = newProofNonce();
    pendingProofs.set(from, { join, nonce, since: nowMs() });
    transport.send("lobby-challenge", { nonce } satisfies PeerLobbyChallenge, from);
  });

  // Every join, the host's own player's too, proves its player key
  // (#2706) before anything else of it is acted on.
  transport.on("lobby-proof", (data, from) => {
    const pending = pendingProofs.get(from);
    // A check costs about a millisecond: made only for a pending challenge.
    if (closed || pending === undefined || !budget.take(from, nowMs())) {
      return;
    }
    // One proof a nonce, good or bad: a replay finds none pending.
    pendingProofs.delete(from);
    const proof = parsePeerLobbyProof(data);
    const fields = {
      hostPeerId: transport.selfId,
      joinerPeerId: from,
      roomId: code,
      nonce: pending.nonce,
    };
    if (
      proof === undefined ||
      !options.verifyPlayerProof(pending.join.playerPubkey, fields, proof.sig)
    ) {
      unproven.add(from);
      refuse(from, "unproven");
      return;
    }
    seatProven(pending.join, from);
  });

  // The guest has its new token (#5804): the one it returned with opens nothing now.
  transport.on("lobby-seat-ack", (data, from) => {
    const member = peerMember(from);
    if (closed || member === undefined || !budget.take(from, nowMs())) {
      return;
    }
    const ack = parsePeerLobbySeat(data);
    if (ack !== undefined && opens(ack.rejoinToken, member.rejoinToken)) {
      member.spentToken = null;
    }
  });

  // Whether a member holds a relay it shares (#2527): only a seated one counts.
  transport.on("relay-holding", (data, from) => {
    const member = peerMember(from);
    if (closed || member === undefined || !budget.take(from, nowMs())) {
      return;
    }
    const holding = parsePeerRelayHolding(data);
    if (holding === undefined) {
      return;
    }
    const last = holdings.get(from);
    if (last !== undefined && nowMs() - last.at < RELAY_HOLDING_EVERY_MS) {
      last.next = holding.on;
      return;
    }
    applyHolding(from, holding.on);
  });

  // A holder's sealed login for a seated member (#2529): forwarded seated
  // to seated only, stamped with the sender's own seat, at most one per
  // pair each `RELAY_CRED_EVERY_MS`. The host cannot open it.
  transport.on("relay-cred", (data, from) => {
    if (closed || peerMember(from) === undefined || !budget.take(from, nowMs())) {
      return;
    }
    const cred = parsePeerRelayCredOut(data);
    if (
      cred === undefined ||
      cred.to === from ||
      cred.to === local.selfId ||
      peerMember(cred.to) === undefined
    ) {
      return;
    }
    const pair = `${from}\n${cred.to}`;
    const last = forwarded.get(pair);
    if (last !== undefined && nowMs() - last < RELAY_CRED_EVERY_MS) {
      return;
    }
    forwarded.set(pair, nowMs());
    transport.send("relay-cred", { from, seal: cred.seal } satisfies PeerRelayCredIn, cred.to);
  });

  transport.on("lobby-cmd", (data, from) => {
    const member = peerMember(from);
    // Nothing a peer says before its lobby-join counts.
    if (closed || member === undefined || !budget.take(from, nowMs())) {
      return;
    }
    const command = parseWireLobbyCommand(data);
    if (command === undefined) {
      return;
    }
    if (command.kind === "share-track") {
      shareTrack(from, command.trackId, command.source);
      return;
    }
    // In any phase: a match's seats keep the names it started with (#3548).
    if (command.kind === "set-profile") {
      if (profileBudget.take(from, nowMs())) {
        setProfile(member, command);
      }
      return;
    }
    // A side's seat plan counts until the match starts, through the countdown.
    if (queued !== undefined && command.kind === "team-plan") {
      takeTeamPlan(queued, member, command);
      return;
    }
    if (command.kind === "remove-member") {
      removeMember(member, command.id);
      return;
    }
    // Queued, the host may only take its party out, or start or end a warmup (#1766, #3899).
    if (queueing !== undefined) {
      if (member.id !== local.selfId) {
        return;
      }
      if (command.kind === "leave-queue") {
        leaveQueue();
      } else if (command.kind === "start-warmup") {
        startWarmup();
      } else if (command.kind === "end-warmup") {
        // Found: no warmup now, and none to come, nor in the gap before the next.
        queueing.warmupAt = undefined;
        if (warmup) {
          dropWarmup();
        }
        broadcast();
      }
      return;
    }
    if (phase !== "waiting" && phase !== "team-lobby") {
      return;
    }
    // In a queued lobby nothing else is chosen.
    if (queued !== undefined) {
      return;
    }
    // Searching from a Team Lobby, the host may take its party back out (#4751).
    if (teamLobby?.forQueue === true && command.kind === "leave-queue") {
      if (member.id === local.selfId) {
        leaveQueue();
      }
      return;
    }
    if (teamLobby === undefined ? apply(member, command) : applyTeam(teamLobby, member, command)) {
      broadcast();
    }
  });

  /**
   * `member`'s new name, guild and cosmetics (#3548, ADR-0056), the name and
   * guild sanitised as at its join; an empty name keeps the one it had. Its
   * planned seat, if any, keeps what the match was planned with.
   */
  const setProfile = (
    member: Member,
    profile: Extract<WireLobbyCommand, { kind: "set-profile" }>,
  ): void => {
    member.name = sanitizeName(profile.name, member.name);
    const guild = sanitizeGuild(profile);
    member.guildTag = guild.guildTag;
    member.heroRank = guild.heroRank;
    member.guildCape = guild.guildCape;
    if (member.bot === null) {
      member.cosmetics = profile.cosmetics;
    }
    broadcast();
  };

  /**
   * `from`'s music track, for every other human member (#2745), the host
   * too: in the lobby and through its match, never in a matchmade one,
   * whose members did not choose each other. A track not shipped is
   * dropped before it costs the sender their one share in ten seconds.
   */
  const shareTrack = (from: string, trackId: string, source: string): void => {
    if (queued !== undefined || !trackIds.has(trackId)) {
      return;
    }
    if (!shareBudget.take(from, nowMs())) {
      note({ kind: "share-throttled", reason: "" }, from);
      return;
    }
    const shared: WireSharedTrack = { from, trackId, source };
    for (const to of members.values()) {
      if (to.bot === null && to.id !== from && !away.has(to.id)) {
        transport.send("shared-track", shared, to.id);
      }
    }
  };

  // Said on purpose (#1764), unlike a drop: its seat is freed now.
  transport.on("lobby-leave", (data, from) => {
    if (
      closed ||
      from === local.selfId ||
      peerMember(from) === undefined ||
      parsePeerLobbyLeave(data) === undefined
    ) {
      return;
    }
    remove(from);
  });

  // Chat (#479), in the lobby and through its match, whose teams are the
  // lobby's: all chat reaches every member, spectators too; team chat
  // only the sender's team, and a spectator has none.
  transport.on("chat", (data, from) => {
    const member = peerMember(from);
    if (closed || member === undefined || away.has(from)) {
      return;
    }
    if (!chatBudget.take(from, nowMs())) {
      if (!throttled.has(from)) {
        throttled.add(from);
        note({ kind: "chat-throttled", reason: "" }, from);
      }
      return;
    }
    throttled.delete(from);
    const chat = parsePeerChat(data);
    if (chat === undefined || (chat.channel === "team" && member.team === null)) {
      return;
    }
    const text = sanitizeChatText(chat.text);
    if (text === "") {
      return;
    }
    const line: WireChatLine = {
      channel: chat.channel,
      fromId: member.id,
      name: member.name,
      team: member.team,
      text,
    };
    for (const to of members.values()) {
      if (
        to.bot === null &&
        !away.has(to.id) &&
        (chat.channel === "all" || to.team === member.team)
      ) {
        transport.send("chat-line", line, to.id);
      }
    }
  });

  /**
   * `peerId` gone for good: it left, or did not come back in time. In a
   * Team Lobby (#1458) its proposal, vote and claim go with it, and a bot
   * plays its slot (#2029).
   */
  const remove = (peerId: string): void => {
    const leaving = members.get(peerId);
    away.delete(peerId);
    members.delete(peerId);
    relayAdmission.gone(peerId);
    holdings.delete(peerId);
    tellRelayRooms();
    forgetForwards(peerId, true);
    tellRelayOffers();
    for (const handler of [...goneHandlers]) {
      handler(peerId);
    }
    tellReach();
    // Its slot of a Heroes' Ascent run stays the run's build, vacant (#2539).
    if (ascentLock !== undefined) {
      ascentLock.claimers = ascentLock.claimers.map((holder) =>
        holder === peerId ? null : holder,
      );
    }
    // A party member gone takes the party out of the queue (#1766).
    if (queueing !== undefined && leaving?.team === 0) {
      leaveQueue();
      return;
    }
    const leavingSide = lobbySideOf(leaving?.team ?? null);
    if (teamLobby !== undefined && leavingSide !== null) {
      const side = teamLobby.sides[leavingSide];
      side.pending.delete(peerId);
      dropProposal(side, peerId);
      side.votes.delete(peerId);
      side.claims = side.claims.map((holder) => (holder === peerId ? null : holder));
      if (everyoneReady()) {
        endStage(teamLobby);
        return;
      }
    }
    if (queued !== undefined) {
      // A winner gone is a no; the last of them gone, and the lobby is done.
      runVote(queued);
    }
    // A queued lobby one short waits for it again, on the clock it started with.
    if (countdownEndsAt !== undefined) {
      countdownEndsAt = undefined;
      phase = "waiting";
    }
    broadcast();
  };

  /**
   * The host sends `id` off (#2746), as if it left, and refuses its key
   * for as long as this lobby lasts. Never itself or a bot, and not while
   * a match is on: its seat is the match's. A queued lobby has no host.
   */
  const removeMember = (member: Member, id: string): void => {
    if (member.id !== local.selfId) {
      refuse(member.id, "not-host");
      return;
    }
    const target = peerMember(id);
    if (queued !== undefined || target === undefined || target.id === local.selfId) {
      return;
    }
    if (phase === "starting" || phase === "in-match") {
      refuse(member.id, "in-match");
      return;
    }
    if (target.playerPubkey !== null) {
      removedKeys.add(target.playerPubkey);
    }
    refuse(target.id, "removed");
    remove(target.id);
  };

  /** Remove the away members `gone` picks. */
  const dropAway = (gone: (leftAt: number) => boolean): void => {
    for (const [peerId, leftAt] of [...away]) {
      if (gone(leftAt)) {
        remove(peerId);
      }
    }
  };

  /**
   * Of a three-team group not all seated in time, the two teams every
   * member of which is, when nobody of the third came (#2683): they play
   * each other. `undefined` otherwise, and the lobby falls through.
   */
  const twoOfThree = (plan: QueuedPlan): readonly WireTeam[] | undefined => {
    const missing = new Set(unseated(plan));
    const present = teamsOf(plan.group).filter(
      (team) => plan.group.teams[team]?.some((seatKey) => missing.has(seatKey)) !== true,
    );
    const absent = teamsOf(plan.group).find((team) => !present.includes(team));
    return plan.group.teams.length === 3 &&
      present.length === 2 &&
      absent !== undefined &&
      plan.group.teams[absent]?.every((seatKey) => missing.has(seatKey)) === true
      ? present
      : undefined;
  };

  /** Play `plan` with only the teams `kept`, renumbered 0 and 1, and count down. */
  const playAsTwo = (plan: QueuedPlan, kept: readonly WireTeam[]): void => {
    queued = {
      ...plan,
      group: { ...plan.group, teams: kept.map((team) => plan.group.teams[team] ?? []) },
    };
    const plans = kept.map((team) => teamPlans[team]);
    teamPlans.splice(0, teamPlans.length, ...plans);
    for (const member of members.values()) {
      const at = member.team === null ? -1 : kept.indexOf(member.team);
      member.team = at === 0 || at === 1 ? at : null;
    }
    beginCountdown();
    broadcast();
  };
  /** Not all seated in time: everyone is sent off, and the queue told who never came. */
  const fallThrough = (plan: QueuedPlan, noShows: readonly string[] = unseated(plan)): void => {
    closed = true;
    note({ kind: "refused", reason: "fell-through" satisfies LobbyRefusal });
    plan.onFellThrough(ticketsOf(plan.group, noShows));
    void transport.leave();
  };

  /** `message` on `channel` to every human member, away ones too. */
  const toHumans = <T>(channel: Channel, message: Json<T>): void => {
    for (const member of members.values()) {
      if (member.bot === null) {
        transport.send(channel, message, member.id);
      }
    }
  };

  /**
   * The ranked start of `plan`'s group (ADR-0055), each seat as its member
   * joined; or the seat keys whose member brought no ranked seat, or is
   * not here. `undefined` for a start that would not parse.
   */
  const rankedStartOf = (
    plan: QueuedPlan,
    buildHash: string,
    startedAt: number,
  ): RankedStart | { readonly unready: readonly string[] } | undefined => {
    const humans = [...members.values()].flatMap((member) => (member.bot === null ? [member] : []));
    const unready: string[] = [];
    const teams: RankedSeat[][] = [];
    for (const team of plan.group.teams) {
      const seats: RankedSeat[] = [];
      for (const seatKey of team) {
        const member = humans.find((human) => human.seatKey === seatKey);
        const claim = plan.group.claims[seatKey];
        if (member === undefined || member.ranked === null || claim === undefined) {
          unready.push(seatKey);
          continue;
        }
        seats.push({
          pubkey: member.playerPubkey,
          characterId: member.ranked.characterId,
          name: seatName(member.name),
          claimedRating: claim.rating,
          leaderboardAsOf: claim.asOf,
          prev: member.ranked.prev,
        });
      }
      teams.push(seats);
    }
    if (unready.length > 0) {
      return { unready };
    }
    return parseRankedStart({
      matchId: plan.group.groupId,
      buildHash,
      mode: plan.group.mode,
      map: plan.group.mapId,
      seed: plan.group.seed,
      startedAt,
      teams,
    } satisfies RankedStart);
  };

  /**
   * Not every seat signed the start, or one signed it wrong (ADR-0055):
   * the match is cancelled, unrated, and everyone queues again, `noShows`
   * reported as no-shows.
   */
  const cancelRanked = (plan: QueuedPlan, noShows: readonly string[]): void => {
    if (rankedRound !== undefined) {
      rankedRound.stage = "done";
    }
    toHumans("ranked-cancel", { matchId: plan.group.groupId } satisfies WireRankedCancel);
    fallThrough(plan, noShows);
  };

  /**
   * Instead of `play`ing a ranked group's match at once, have every seat
   * sign its start first (ADR-0055): the host's own player too, as one
   * more member.
   */
  const beginRankedStart = (
    plan: QueuedPlan,
    ranked: RankedHostOptions,
    play: () => void,
  ): void => {
    countdownEndsAt = undefined;
    const start = rankedStartOf(plan, ranked.buildHash, Math.floor(ranked.nowSeconds()));
    if (start === undefined || "unready" in start) {
      cancelRanked(plan, start?.unready ?? []);
      return;
    }
    const seatKeys = new Map(
      start.teams.flatMap((team, t) =>
        team.map((seat, i) => [seat.pubkey, plan.group.teams[t]?.[i] ?? ""] as const),
      ),
    );
    rankedRound = {
      start,
      startHash: startHash(start, ranked.crypto.sha256),
      seatKeys,
      stage: "start",
      digest: startDigest(start, ranked.crypto.sha256),
      sigs: new Map(),
      tried: new Set(),
      work: new Map(),
      endsAt: clockMs() + RANKED_START_TIMEOUT_MS,
      startSigs: {},
      result: undefined,
      absent: new Set(),
      played: undefined,
      play,
    };
    toHumans("ranked-start", { start } satisfies WireRankedStart);
    broadcast();
  };

  /** The seats of `round` that have not signed the round on, as seat keys. */
  const unsigned = (round: RankedRound, leavers: ReadonlySet<string> = new Set()): string[] =>
    [...round.seatKeys].flatMap(([pubkey, seatKey]) =>
      round.sigs.has(pubkey) || leavers.has(pubkey) ? [] : [seatKey],
    );

  /** Have every seat of `round` that did not leave sign `result` (ADR-0055). */
  const beginRankedResult = (
    round: RankedRound,
    ranked: RankedHostOptions,
    result: RankedResult,
  ): void => {
    round.stage = "result";
    round.result = result;
    round.digest = resultDigest(result, ranked.crypto.sha256);
    round.sigs = new Map();
    round.tried = new Set();
    // Every seat's stamp may still be running (#3746): the grace is its worst case.
    round.endsAt = clockMs() + RANKED_RESULT_TIMEOUT_MS + RANKED_WORK_GRACE_MS;
    toHumans("ranked-result", { result } satisfies WireRankedResult);
    settleRankedResult(round, ranked);
  };

  /** Every seat that did not leave signed: the receipt goes to every seat, and the caller. */
  const settleRankedResult = (round: RankedRound, ranked: RankedHostOptions): void => {
    const { result } = round;
    if (
      round.stage !== "result" ||
      result === undefined ||
      unsigned(round, new Set(result.leavers)).length > 0
    ) {
      return;
    }
    round.stage = "done";
    const receipt: RankedReceipt = {
      start: round.start,
      startSigs: round.startSigs,
      result,
      resultSigs: Object.fromEntries(
        [...round.sigs].flatMap(([pubkey, sig]) => {
          const work = round.work.get(pubkey);
          return work === undefined ? [] : [[pubkey, { sig, work }] as const];
        }),
      ),
    };
    toHumans("ranked-receipt", { receipt } satisfies WireRankedReceipt);
    ranked.onReceipt(receipt);
  };

  /**
   * The ranked rounds at the lobby's clock now: a start round out of
   * time cancels; a match over, once its replay is hashed, has its result
   * signed; a result round out of time makes its non-signers leavers,
   * and the rest sign again, until every seat that did not leave signed.
   * Whether the lobby is still open.
   */
  const runRanked = (plan: QueuedPlan, ranked: RankedHostOptions): boolean => {
    const round = rankedRound;
    if (round === undefined) {
      return true;
    }
    if (round.stage === "start" && clockMs() >= round.endsAt) {
      cancelRanked(plan, unsigned(round));
      return false;
    }
    const { played } = round;
    if (round.stage === "match" && played !== undefined) {
      if (played.replay === null && played.draining) {
        return true;
      }
      const { ending } = played;
      // Everyone walked out: nobody is left to sign anything.
      if (ending === null) {
        round.stage = "done";
        return true;
      }
      const left = new Set([...ending.leavers, ...round.absent]);
      beginRankedResult(round, ranked, {
        startHash: round.startHash,
        winningTeam: played.winningTeam,
        endReason: ending.endReason,
        leavers: [...round.seatKeys.keys()].filter((pubkey) => left.has(pubkey)),
        durationSeconds: ending.durationSeconds,
        replayHash: played.replay?.hash ?? ZERO_HASH,
      });
      return true;
    }
    const { result } = round;
    if (round.stage === "result" && result !== undefined && clockMs() >= round.endsAt) {
      // Refusing to sign is leaving (ADR-0055).
      const left = new Set([
        ...result.leavers,
        ...[...round.seatKeys.keys()].filter((pubkey) => !round.sigs.has(pubkey)),
      ]);
      beginRankedResult(round, ranked, {
        ...result,
        leavers: [...round.seatKeys.keys()].filter((pubkey) => left.has(pubkey)),
      });
    }
    return true;
  };

  /**
   * A queued lobby's countdown and timeout, at the lobby's clock now;
   * `shown` is the countdown everyone was last told. Whether the lobby
   * is still open.
   */
  const runQueue = (plan: QueuedPlan, shown: number | null): boolean => {
    if (queuedStarted) {
      return true;
    }
    // Its start being signed: `runRanked` starts the match, or cancels it.
    if (rankedRound !== undefined) {
      return true;
    }
    if (countdownEndsAt === undefined) {
      if (clockMs() < plan.timeoutSeconds * 1000) {
        return true;
      }
      const kept = twoOfThree(plan);
      if (kept !== undefined) {
        playAsTwo(plan, kept);
        return true;
      }
      fallThrough(plan);
      return false;
    }
    if (clockMs() >= countdownEndsAt) {
      const play = (): void => {
        if (isTeamQueueMode(plan.group.mode)) {
          const { assigned, rejected } = seatTeamPlans(plan);
          start(assigned, rejected);
        } else {
          start();
        }
      };
      if (plan.group.ranked && options.ranked !== undefined) {
        beginRankedStart(plan, options.ranked, play);
        return !closed;
      }
      play();
    } else if (countdownLeft(countdownEndsAt) !== shown) {
      broadcast();
    }
    return true;
  };

  /**
   * The winners of a queued match vote on staying together, if they are
   * a team: everyone on `winningTeam` still here, who has `stayTogetherSeconds`.
   */
  const beginVote = (plan: QueuedPlan, winningTeam: 0 | 1 | null): void => {
    // A team mode's side is a party already (ADR-0042): nothing to vote on.
    const teamSize =
      winningTeam === null || isTeamQueueMode(plan.group.mode)
        ? 0
        : (plan.group.teams[winningTeam]?.length ?? 0);
    vote = {
      teamSize,
      winners:
        teamSize > 1
          ? [...members.values()]
              .filter((member) => member.team === winningTeam && !away.has(member.id))
              .map((member) => member.id)
          : [],
      votes: new Map(),
      endsAt: clockMs() + plan.stayTogetherSeconds * 1000,
      // No team won, or a team of one: nothing to vote on.
      decided: teamSize <= 1,
      proposal: undefined,
    };
  };

  /** Decide the vote if it can be, tell those it concerns, and say when the lobby is done. */
  const runVote = (plan: QueuedPlan): void => {
    if (vote === undefined || queuedDone) {
      return;
    }
    const gone = new Set(vote.winners.filter((peerId) => !members.has(peerId)));
    const timedOut = clockMs() >= vote.endsAt;
    if (!vote.decided) {
      const decision = decideStayTogether({
        teamSize: vote.teamSize,
        winners: vote.winners,
        votes: vote.votes,
        gone,
        timedOut,
      });
      if (decision.kind !== "waiting") {
        vote.decided = true;
        // To each yes alone: the losers share these channels.
        if (decision.kind === "formed") {
          const { votes } = vote;
          const { groupId, mode } = plan.group;
          const party = decision.members;
          vote.proposal = {
            members: party,
            keys: new Map(
              decision.to.flatMap((peerId) => {
                const memberKey = votes.get(peerId);
                return typeof memberKey === "string" ? [[peerId, memberKey] as const] : [];
              }),
            ),
            digest: admissionDigest("vibewars-party", groupId, party.join(""), mode),
            consents: new Map(),
            tried: new Set(),
            endsAt: clockMs() + PARTY_CONSENT_MS,
            settled: false,
          };
          const proposed: WirePartyProposal = { groupId, members: party, mode };
          for (const to of decision.to) {
            transport.send("party-proposal", proposed, to);
          }
        } else {
          for (const to of decision.to) {
            transport.send("party-split", {} satisfies WirePartySplit, to);
          }
        }
      }
    }
    const { proposal } = vote;
    if (proposal !== undefined && !proposal.settled) {
      const told = [...proposal.keys.keys()];
      const consents = proposal.members.flatMap((memberKey) => {
        const consent = proposal.consents.get(memberKey);
        return consent === undefined ? [] : [consent];
      });
      // A member gone splits it even with every consent in: a consent can
      // verify after its sender left, and a party naming them never forms.
      const left = told.some((peerId) => !members.has(peerId));
      if (!left && consents.length === proposal.members.length) {
        proposal.settled = true;
        const formed: WirePartyFormed = {
          groupId: plan.group.groupId,
          members: proposal.members,
          consents: consents.map(({ consent }) => consent),
          claims: consents.map(({ claim }) => claim),
        };
        for (const to of told) {
          transport.send("party-formed", formed, to);
        }
      } else if (left || clockMs() >= proposal.endsAt) {
        // A consent missing, or bad, or a member gone: no party, and no
        // second proposal of fewer.
        proposal.settled = true;
        for (const to of told.filter((peerId) => members.has(peerId))) {
          transport.send("party-split", {} satisfies WirePartySplit, to);
        }
      }
    }
    if (proposal !== undefined && !proposal.settled) {
      return;
    }
    // A ranked match is not done until its receipt is.
    if (rankedRound !== undefined && rankedRound.stage !== "done") {
      return;
    }
    const waited = vote.winners.some((peerId) => peerId !== local.selfId && !gone.has(peerId));
    if (timedOut || (vote.decided && !waited)) {
      queuedDone = true;
      plan.onDone();
    }
  };

  // A winner's vote, once, while the vote is open; or a queueing party
  // member's key (#1766).
  transport.on("stay-together", (data, from) => {
    if (queueing !== undefined && !closed && budget.take(from, nowMs())) {
      takePartyKey(from, parsePeerStayTogether(data)?.memberKey ?? null);
      return;
    }
    if (
      queued === undefined ||
      closed ||
      vote === undefined ||
      vote.decided ||
      !vote.winners.includes(from) ||
      vote.votes.has(from) ||
      !budget.take(from, nowMs())
    ) {
      return;
    }
    const said = parsePeerStayTogether(data);
    if (said === undefined) {
      return;
    }
    vote.votes.set(from, said.memberKey);
    runVote(queued);
  });

  // A yes-voter's consent to the proposed party, once, while it is open (#1078).
  transport.on("party-consent", (data, from) => {
    const proposal = vote?.proposal ?? queueing?.proposal;
    const verify = queued?.verifyTicketSig ?? matchmaking?.verifyTicketSig;
    if (
      verify === undefined ||
      closed ||
      proposal === undefined ||
      proposal.settled ||
      !budget.take(from, nowMs())
    ) {
      return;
    }
    const memberKey = proposal.keys.get(from);
    const said = parsePeerPartyConsent(data);
    if (
      memberKey === undefined ||
      said?.memberKey !== memberKey ||
      proposal.consents.has(memberKey) ||
      proposal.tried.has(from)
    ) {
      return;
    }
    proposal.tried.add(from);
    void proposal.digest.then((digest) => {
      // One that does not verify is no consent, and its peer has no
      // other: the party splits at `PARTY_CONSENT_MS`.
      if (closed || proposal.settled || !verify(memberKey, digest, said.consent)) {
        return;
      }
      proposal.consents.set(memberKey, { consent: said.consent, claim: said.claim });
      if (queued === undefined) {
        gatherParty();
      } else {
        runVote(queued);
      }
    });
  });

  const host: LobbyHost = {
    local,
    teamPlan(selfKey) {
      const current = queueing;
      if (current === undefined) {
        return undefined;
      }
      return current.seats.map(({ holder, build }) => ({
        memberKey:
          holder === null
            ? null
            : holder === local.selfId
              ? selfKey
              : (current.keys.get(holder) ?? null),
        build,
      }));
    },
    setOpen(opened) {
      if (closed || queued !== undefined || open === opened) {
        return;
      }
      open = opened;
      broadcast();
    },
    relayAsk(peerId, pub, askedAtMs) {
      if (closed) {
        return;
      }
      const admit = relayAdmission.ask(peerId, pub, epochNowMs() - askedAtMs, nowMs());
      if (admit !== undefined) {
        // To every member, away ones too: a holder seals whatever its seat.
        for (const member of members.values()) {
          if (member.bot === null) {
            transport.send("relay-admit", admit satisfies PeerRelayAdmit, member.id);
          }
        }
      }
      tellRelayRooms();
    },
    isMember: (peerId) => members.has(peerId),
    onMemberGone(handler) {
      goneHandlers.add(handler);
      return () => {
        goneHandlers.delete(handler);
      };
    },
    onRelayRooms(handler) {
      relayRoomsHandlers.add(handler);
      handler(relayRoomsWanted);
      return () => {
        relayRoomsHandlers.delete(handler);
      };
    },
    onReach(handler) {
      reachHandlers.add(handler);
      handler(reach());
      return () => {
        reachHandlers.delete(handler);
      };
    },
    advance(seconds) {
      if (closed) {
        return;
      }
      const shown = countdownEndsAt === undefined ? null : countdownLeft(countdownEndsAt);
      elapsed += seconds;
      // A handover's members not in by now are not coming (#4753).
      if (carried.size > 0 && nowMs() >= HANDOVER_WAIT_MS) {
        carried.clear();
        tellReach();
      }
      for (const [peerId, pending] of pendingProofs) {
        if (nowMs() - pending.since >= LOBBY_PROOF_MS) {
          pendingProofs.delete(peerId);
          unproven.add(peerId);
          refuse(peerId, "unproven");
        }
      }
      for (const [peerId, { at, next }] of holdings) {
        if (next !== undefined && nowMs() - at >= RELAY_HOLDING_EVERY_MS) {
          applyHolding(peerId, next);
        }
      }
      tellRelayRooms();
      if (queueing !== undefined) {
        gatherParty();
      }
      if (queueing?.warmupAt !== undefined && clockMs() >= queueing.warmupAt) {
        startWarmup();
      }
      if (queued !== undefined && !runQueue(queued, shown)) {
        return;
      }
      if (queued !== undefined && options.ranked !== undefined) {
        if (!runRanked(queued, options.ranked)) {
          return;
        }
      }
      if (queued !== undefined) {
        runVote(queued);
      }
      // Not back within the window: its seat is gone, in a match too.
      dropAway((leftAt) => nowMs() - leftAt >= RECONNECT_WINDOW_SECONDS * 1000);
      for (const ending of [...draining]) {
        ending.host.advance(seconds);
        if (!ending.host.draining && !ending.host.holding) {
          draining.splice(draining.indexOf(ending), 1);
          void ending.room.leave();
        }
      }
      if (match === undefined) {
        return;
      }
      match.host.advance(seconds);
      // A warmup its last human left (#4480): dropped, and no next one
      // until someone asks for it with "Start warmup now".
      if (warmup && match.host.noHumans) {
        dropWarmup();
        if (queueing !== undefined) {
          queueing.warmupAt = undefined;
        }
        broadcast();
        return;
      }
      // A warmup over: the next after a moment, still queued (#3899).
      if (warmup && (match.host.phase === "finished" || match.host.abandoned)) {
        dropWarmup();
        if (queueing !== undefined) {
          queueing.warmupAt = clockMs() + WARMUP_GAP_MS;
        }
        broadcast();
        return;
      }
      // Over, or everyone walked out of it: either way, back to the lobby.
      if (match.host.phase === "finished" || match.host.abandoned) {
        // Back to the lobby: teams kept, so sides are not re-picked every
        // round, and ready cleared, so nobody is dragged into a match
        // they did not confirm.
        const { winningTeam } = match.host;
        if (rankedRound?.stage === "match") {
          rankedRound.played = match.host;
        }
        zaishenBeaten = zaishenFight && winningTeam === 0;
        // Only a win keeps a Team Arena party (#3815).
        if (winningTeam !== 0) {
          arenaLock = undefined;
        }
        zaishenFight = false;
        letGo(match);
        match = undefined;
        phase = "waiting";
        if (queued !== undefined) {
          // A lobby seats two teams until #2683: a third's win is none of theirs.
          beginVote(queued, winningTeam === 2 ? null : winningTeam);
        }
        dropCodedBots();
        // Whoever is still away is not coming back to this lobby.
        dropAway(() => true);
        for (const member of members.values()) {
          member.ready = false;
        }
        broadcast();
      }
    },
    async close(moveTo) {
      if (closed) {
        return;
      }
      // The handover each member holds, current, should the leave come through.
      if (moveTo === undefined) {
        tellHeir();
      }
      closed = true;
      pendingProofs.clear();
      tellRelayRooms();
      if (moveTo !== undefined) {
        const move: WireLobbyMove = { code: moveTo };
        for (const member of members.values()) {
          if (member.bot === null && member.id !== local.selfId) {
            transport.send("lobby-move", move, member.id);
          }
        }
      }
      const ending = [...(match === undefined ? [] : [match]), ...draining.splice(0)];
      match = undefined;
      await Promise.all(ending.map(({ host: over }) => over.close("host-left")));
      note({ kind: "refused", reason: "host-left" satisfies LobbyRefusal });
      await transport.leave();
    },
  };

  /** `from`'s seat of the ranked round on, if it is a seat's member and `budget` lets it speak. */
  const rankedSeatOf = (
    from: string,
  ):
    | { readonly round: RankedRound; readonly pubkey: string; readonly ranked: RankedHostOptions }
    | undefined => {
    const member = peerMember(from);
    const round = rankedRound;
    const { ranked } = options;
    if (
      closed ||
      queued === undefined ||
      round === undefined ||
      ranked === undefined ||
      member === undefined ||
      member.playerPubkey === null ||
      !round.seatKeys.has(member.playerPubkey) ||
      !budget.take(from, nowMs())
    ) {
      return undefined;
    }
    return { round, pubkey: member.playerPubkey, ranked };
  };

  // A seat's start signature (#3573): one that does not verify cancels the match.
  transport.on("ranked-start-sig", (data, from) => {
    const seat = rankedSeatOf(from);
    const said = parsePeerRankedStartSig(data);
    if (
      seat?.round.stage !== "start" ||
      queued === undefined ||
      said?.matchId !== seat.round.start.matchId ||
      seat.round.sigs.has(seat.pubkey)
    ) {
      return;
    }
    const { round, pubkey, ranked } = seat;
    if (!ranked.crypto.verify(pubkey, round.digest, said.sig)) {
      cancelRanked(queued, [round.seatKeys.get(pubkey) ?? pubkey]);
      return;
    }
    round.sigs.set(pubkey, said.sig);
    if (unsigned(round).length > 0) {
      return;
    }
    round.stage = "match";
    round.startSigs = Object.fromEntries(round.sigs);
    toHumans("ranked-start-sigs", {
      matchId: round.start.matchId,
      sigs: round.startSigs,
    } satisfies WireRankedStartSigs);
    round.play();
  });

  // A seat's result signature (#3573) and stamp (#3746): one that does not
  // verify, or is unpaid, is none, and its seat, which has no other this
  // round (#5801), leaves when the round runs out.
  transport.on("ranked-result-sig", (data, from) => {
    const seat = rankedSeatOf(from);
    const said = parsePeerRankedResultSig(data);
    const result = seat?.round.result;
    if (
      seat?.round.stage !== "result" ||
      result === undefined ||
      said?.startHash !== result.startHash ||
      result.leavers.includes(seat.pubkey) ||
      seat.round.tried.has(seat.pubkey)
    ) {
      return;
    }
    seat.round.tried.add(seat.pubkey);
    if (
      !seat.ranked.crypto.verify(seat.pubkey, seat.round.digest, said.sig) ||
      !validWork(
        result.startHash,
        seat.pubkey,
        said.work,
        seat.ranked.crypto.sha256,
        seat.ranked.crypto.workBits,
      )
    ) {
      return;
    }
    seat.round.sigs.set(seat.pubkey, said.sig);
    seat.round.work.set(seat.pubkey, said.work);
    settleRankedResult(seat.round, seat.ranked);
  });

  transport.onPeerLeave((peerId) => {
    budget.forget(peerId);
    chatBudget.forget(peerId);
    shareBudget.forget(peerId);
    profileBudget.forget(peerId);
    resyncBudget.forget(peerId);
    holdings.delete(peerId);
    throttled.delete(peerId);
    welcomed.delete(peerId);
    judged.delete(peerId);
    unproven.delete(peerId);
    pendingProofs.delete(peerId);
    if (peerId === local.selfId) {
      // The host's own player went: there is no lobby without its host.
      void host.close();
      return;
    }
    if (closed || peerMember(peerId) === undefined) {
      return;
    }
    // A drop may be a blip (#515, #596, #1764): the entry stays, still
    // listed, until the peer is back, the window runs out or the match it
    // dropped from ends. A peer that means to go says `lobby-leave` first.
    away.set(peerId, nowMs());
    if (match !== undefined) {
      return;
    }
    // Not ready while it is away, so nothing starts without it.
    const dropped = members.get(peerId);
    if (dropped !== undefined) {
      dropped.ready = false;
      // Nor does the queue: a party member dropped takes it out (#1766).
      if (queueing !== undefined && dropped.team === 0) {
        leaveQueue();
        return;
      }
    }
    // A queued lobby one short waits for it again, on the clock it started with.
    if (countdownEndsAt !== undefined) {
      countdownEndsAt = undefined;
      phase = "waiting";
    }
    broadcast();
  });

  return host;
}
