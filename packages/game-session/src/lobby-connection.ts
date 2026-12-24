import type { PlayerBuild, ProfessionId } from "@vibewars/game-core";
import type {
  ChatChannel,
  LobbyMode,
  LobbyPhase,
  LobbyNotice,
  LobbyRefusal,
  LobbyStartRejection,
  LobbyTeamSize,
  WireAscentLock,
  WirePartyFormed,
  WireProposalBuild,
  WireSharedTrack,
  PeerRelayAdmit,
  PeerRelayCredIn,
  PeerRelayOffers,
  WireCape,
  WireTeamLobby,
  WireCosmetics,
  WireLobbyHandover,
} from "@vibewars/game-protocol";

import type { TicketKey } from "./queue-client.js";
import type { Transport } from "./transport.js";

/**
 * A lobby as the lobby screen sees it (#379): plain snapshots and
 * callbacks, whoever hosts it.
 */

/**
 * The character a member brings (#580): its professions, never its build
 * nor its name, which would cost a 24-seat lobby its one message (#2683).
 */
export interface LobbyCharacter {
  readonly primary: ProfessionId;
  readonly secondary: ProfessionId | null;
}

export interface LobbyPlayerSnapshot {
  readonly sessionId: string;
  readonly name: string;
  /** The member's guild tag (#1406), after its name; `null` for none. */
  readonly guildTag: string | null;
  /** The member's hero rank (#2702), 0 for none. */
  readonly heroRank: number;
  /** `null` spectates. */
  readonly team: 0 | 1 | 2 | null;
  readonly ready: boolean;
  readonly isHost: boolean;
  /** A bot the host added (#1193): no peer behind it. */
  readonly bot: boolean;
  /** Dropped, its seat held while it may come back (#1764). */
  readonly away: boolean;
  /** The player key its host saw it prove (#2706), `null` for a bot: the host's word, no proof. */
  readonly playerPubkey: string | null;
  /** What it says it wears (ADR-0056), `null` for a bot. Unchecked: the viewer draws only what it verifies. */
  readonly cosmetics: WireCosmetics | null;
}

export interface LobbySnapshot {
  readonly selfSessionId: string;
  readonly code: string;
  readonly phase: LobbyPhase;
  /** The host's mode (#1526): every member's rail follows it. */
  readonly mode: LobbyMode;
  readonly mapId: string;
  /** Players a side (#2104): a Hosted Game's, its host's pick; every other mode's, its own. */
  readonly teamSize: number;
  /** Whether a peer with the key may join (#1682): a guest's Lobby window says when not. */
  readonly open: boolean;
  /** The peer the lobby and its match are hosted on. */
  readonly hostId: string;
  readonly players: readonly LobbyPlayerSnapshot[];
  /** Whether this player is the host's own: the one who picks the map and starts. */
  readonly isHost: boolean;
  /** Whole seconds until a queued lobby's match starts (#871); `null` when none is counting. */
  readonly countdownSeconds: number | null;
  /**
   * The Team Lobby (#1458), while `phase` is `"team-lobby"`, else `null`:
   * this player's side only, the other side `null`.
   */
  readonly teamLobby: WireTeamLobby | null;
  /**
   * The skills and weapons of each proposal of this player's side the
   * host has sent (#1811), by proposer: the vote's, and the chosen one's
   * in the claim. A proposal not here yet shows its balls only.
   */
  readonly proposalBuilds: ReadonlyMap<string, readonly WireProposalBuild[]>;
  /** Each proposal's Team Build name (#4941), sent and forgotten with its `proposalBuilds`. */
  readonly proposalNames: ReadonlyMap<string, string>;
  /** While the party is queued (#1766), a warmup too (#3899), this queueing's nonce; `null` otherwise. */
  readonly queueNonce: string | null;
  /** The match on is a queued party's warmup against bots (#3899): it counts for nothing. */
  readonly warmup: boolean;
  /** While `phase` is `"queued"` in Heroes' Ascent (#1996), the party's round; `null` otherwise. */
  readonly ascentRound: number | null;
  /** A Heroes' Ascent run's slots, once its party queued (#2539); `null` otherwise. */
  readonly ascentLock: WireAscentLock | null;
  /**
   * After a Team Arena win (#3815), whether the party is still the one
   * that played and so keeps its team; `null` with no win to keep.
   */
  readonly teamKept: boolean | null;
}

/** A seat of a party's team plan as its host sends it (ADR-0042): its human's member key, `null` for a bot. */
export interface PartyPlanSeat {
  readonly memberKey: string | null;
  readonly build: PlayerBuild;
}

/**
 * Why a lobby closed: the host closed it or left, or its peer was gone
 * for the whole reconnect window, which this side cannot tell from its
 * own connection dropping, or a queued lobby's group never filled (#871),
 * or the host removed this member (#2746).
 */
export type LobbyClosedReason = "host-left" | "connection-lost" | "fell-through" | "removed";

/** A chat line (#479), with its sender's name and team as it was sent. */
export interface ChatLine {
  readonly channel: ChatChannel;
  readonly fromId: string;
  readonly name: string;
  /** `null`: a spectator. */
  readonly team: 0 | 1 | 2 | null;
  readonly text: string;
}

/** The lobby's match is on, and this player is seated in it. */
export interface MatchStarting {
  readonly mapId: string;
  readonly matchId: string;
  /** This peer's party sent a team plan that was not whole: a random preset team plays. */
  readonly teamPlanRejected: boolean;
  /**
   * The room, for this match alone: hand it to `connectMatch`. Leaving it
   * leaves the match, not the lobby.
   */
  readonly transport: Transport;
}

/** The lobby's match, to watch from no team (#480): hand it to `connectObserver`. */
export interface MatchToWatch {
  readonly matchId: string;
  /** The room, for this match alone: leaving it leaves the match, not the lobby. */
  readonly transport: Transport;
}

export interface LobbyConnection {
  readonly selfSessionId: string;
  getSnapshot(): LobbySnapshot;
  chooseTeam(team: 0 | 1 | null): void;
  setReady(ready: boolean): void;
  selectMap(mapId: string): void;
  /** Host only, in a Hosted Game (#2104): players a side. */
  selectTeamSize(size: LobbyTeamSize): void;
  /** Host only (#1526): the lobby's mode, and a map of it. */
  selectMode(mode: LobbyMode): void;
  startMatch(): void;
  /** Host only (#2746): the member `id` out of the lobby, not to come back. */
  removeMember(id: string): void;
  /**
   * Host only, in a team mode (#1766): the party's Team Lobby, then the
   * queue; in Heroes' Ascent at `ascentRound` (#1996), `null` otherwise.
   * `again`, after a Team Arena win, keeps the team that won (#3815).
   */
  findMatch(ascentRound: number | null, again: boolean): void;
  /** Host only (#1766): the queued party back in its lobby. */
  leaveQueue(): void;
  /** Host only (#3899): the queued party plays a warmup against bots, here, still queued. */
  startWarmup(): void;
  /** Host only (#3899): the party's match is found: the warmup on ends with no result, and none comes after. */
  endWarmup(): void;
  /**
   * The party is queued (#1766): this member's `key`, fresh, which signs
   * its consent to the party, once per queueing. The answer comes through
   * `onParty`, unless the party leaves the queue first.
   */
  queueParty(key: TicketKey): void;
  /** A team mode's party host, in its match's lobby (ADR-0042): its side's seats, in order. */
  sendTeamPlan(seats: readonly PartyPlanSeat[]): void;
  /**
   * In a Team Lobby's vote (#1458): propose the Team Build `name` (#4941),
   * `members`, for this side, or withdraw with `null`.
   */
  propose(
    proposal: { readonly name: string; readonly members: readonly PlayerBuild[] } | null,
  ): void;
  /** In a Team Lobby's vote: vote for `proposerId`'s proposal, or `null`, a random preset team (#4447). */
  vote(proposerId: string | null): void;
  /** In a Team Lobby's claim: take slot `slot` of the chosen build. */
  claim(slot: number): void;
  /** Say `text` on `channel` (#479), in the lobby or its match; the host cleans and routes it. */
  sendChat(channel: ChatChannel, text: string): void;
  /**
   * Share `source`, this player's edit of the shipped track `trackId`,
   * with every other member (#2745). The host relays it, or not.
   */
  shareTrack(trackId: string, source: string): void;
  /**
   * This player's name, guild and signed cosmetics, changed in Options
   * (#3548, ADR-0056): the lobby shows them at once. A match on keeps the
   * ones it started with.
   */
  setProfile(profile: {
    readonly name: string;
    readonly guildTag: string | null;
    readonly heroRank: number;
    readonly guildCape: WireCape | null;
    readonly cosmetics: WireCosmetics;
  }): void;
  onChange(handler: () => void): void;
  onMatchStarting(handler: (start: MatchStarting) => void): void;
  /** The match on now, to watch (#480); `undefined` while none is. */
  watchMatch(): MatchToWatch | undefined;
  /** The host's own player alone: why the start it asked for did not happen, and the size it names. */
  onStartRejected(handler: (reason: LobbyStartRejection, detail?: number) => void): void;
  /**
   * What the host did to this player's choice, or would not do (#2104),
   * with the count or size and the team (from 1) it names.
   */
  onNotice(handler: (notice: LobbyNotice, detail?: number, team?: number) => void): void;
  /** Once joined: the host refused something this player asked for, such as a bot (#1194). */
  onRefused(handler: (reason: LobbyRefusal) => void): void;
  /** A chat line reached this player. */
  onChat(handler: (line: ChatLine) => void): void;
  /** The host is dropping this player's lines, too many too fast: once a burst. */
  onChatThrottled(handler: () => void): void;
  /** A member shared a track (#2745): who, as the host says, and its code, run nowhere here. */
  onSharedTrack(handler: (share: WireSharedTrack) => void): void;
  /** The host did not relay this player's share: one in ten seconds. */
  onShareThrottled(handler: () => void): void;
  /** The lobby is over for this player, and why. */
  onClosed(handler: (reason: LobbyClosedReason) => void): void;
  /**
   * The host left for the lobby `code` (#1553): follow it there. Its
   * `onClosed` comes next, as for any host leaving. With `successor`,
   * a player key, the host handed its lobby over (#4753, ADR-0064): join
   * `code` only under a host that proves that key (`JoinLobbyOptions.heir`).
   */
  onMove(handler: (code: string, successor: string | null) => void): void;
  /**
   * The host left and handed this player its lobby (#4753, ADR-0064):
   * host `handover.code` on its settings, where the rest follow. Its
   * `onClosed` comes next, as for any host leaving.
   */
  onHandover(handler: (handover: WireLobbyHandover) => void): void;
  /**
   * The lobby's relay holders and the members they mint for (#2529):
   * on admission and on each change, from the host alone. A handler
   * added after one came is called with the last at once.
   */
  onRelayOffers(handler: (offers: PeerRelayOffers) => void): () => void;
  /**
   * A holder's login sealed to this page's key (#2529), forwarded by the
   * host, which stamped `from`. Not yet opened, nor checked against the
   * holders.
   */
  onRelayCred(handler: (cred: PeerRelayCredIn) => void): () => void;
  /** As a holder, send seated member `to` a login sealed to its key, through the host (#2529). */
  sendRelayCred(to: string, seal: string): void;
  /**
   * The host admitted a joiner's relay ask (#2527): a member holding a
   * relay may mint it a login and seal it to `pub`. From the host alone.
   */
  onRelayAdmit(handler: (admit: PeerRelayAdmit) => void): () => void;
  /** Tell the host whether this member holds a relay it shares now (#2527). */
  setRelayHolding(on: boolean): void;
  /**
   * After a queued match this player's side won (#882): stay together as
   * a party with `key`, fresh, which signs its consent to the party
   * (#1078), or `null` for no.
   */
  stayTogether(key: TicketKey | null): void;
  /**
   * The host's answer to a yes, once: every winner's key, sorted, with
   * each one's consent, when they all stay together, or `null` when the
   * team split up.
   */
  onParty(handler: (party: WirePartyFormed | null) => void): void;
  /**
   * This player signed the host's party proposal (#1078): its answer
   * comes up to the host's `PARTY_CONSENT_MS` after this, once.
   */
  onPartyProposal(handler: () => void): void;
  disconnect(): Promise<void>;
  /**
   * Leave the room without a leave, as a drop does (#4110): the host holds
   * this seat for the reconnect window, for a page back from a reload.
   */
  leaveAsDrop(): Promise<void>;
  /**
   * What a page back from a reload needs to take this seat back (#4110):
   * the host and the seat's token, once the host gave one; never sent to
   * anyone else.
   */
  returnTicket(): { readonly hostId: string; readonly token: string } | undefined;
}
