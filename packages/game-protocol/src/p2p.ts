/**
 * The peer-to-peer match messages (#15, #82): what a host and its clients
 * say to each other over a `Transport`, one channel per message.
 *
 * Everything that arrives is `unknown` until a `parse*` below accepts it.
 * That holds for clients too: the host is trusted for outcomes, not for
 * well-formed bytes. Each parser returns a fresh object holding only the
 * fields it knows, so unknown fields are ignored rather than rejected, and
 * returns `undefined` for anything malformed, never throwing. Every field
 * is present: an empty value is `null`, never absent, so a message
 * survives a JSON round trip unchanged.
 */

import type {
  CastRefusedMessage,
  MapBoundsDescriptor,
  MapDescriptor,
  OutsideKind,
  WireTeamCount,
  AdrenalineMessage,
  ChainMarksMessage,
  RechargeMessage,
  RechargeSlot,
  SkillBarSlot,
  GateDescriptor,
  GateOpenerDescriptor,
  SwitchDescriptor,
  TeleportDescriptor,
  BreakableDescriptor,
  WallDescriptor,
} from "./protocol.js";
import {
  CHAIN_ROLES,
  COMPANION_MODES,
  LOBBY_MODES,
  MAX_LOBBY_PLAYERS,
  isLobbyCode,
  isWireLayer,
  MAX_TEAM_LOBBY_SIDE,
  LOBBY_TEAM_SIZES,
  type LobbyTeamSize,
  type CompanionMode,
  type LobbyMode,
  type LobbyPhase,
  type WireChainMark,
} from "./protocol.js";
import {
  ASCENT_ROUNDS,
  inPartyOrder,
  isQueueMode,
  parseTicketClaim,
  type QueueMode,
  type TicketClaim,
} from "./queue.js";
import {
  fields,
  type Fields,
  HEX_16_BYTES,
  HEX_32_BYTES,
  HEX_64_BYTES,
  HEX_8_BYTES,
  isCount,
  isNumber,
  isString as isBoundedString,
  parseArray,
} from "./wire-validate.js";
import {
  MAX_RANKED_SEATS,
  parseRankedReceipt,
  parseRankedResult,
  parseRankedStart,
  type RankedReceipt,
  type RankedResult,
  type RankedStart,
} from "@vibewars/ranking";

/**
 * The channels a lobby and its match use. Trystero caps an action name at
 * 32 bytes (#16), so each fits.
 */
export const CHANNELS = [
  "hello",
  "welcome",
  "refuse",
  "intent",
  "roster",
  "snapshot",
  "combat",
  "refused",
  "skill-bar",
  "weapon-sets",
  "recharge",
  "adrenaline",
  "chain",
  "ended",
  "match-replay",
  "match-chart",
  "bye",
  "scene-ready",
  "lobby-join",
  "lobby-challenge",
  "lobby-proof",
  "lobby-state",
  "lobby-cmd",
  "lobby-note",
  "team-proposal-builds",
  "lobby-hello",
  "lobby-welcome",
  "lobby-leave",
  "lobby-seat",
  "lobby-seat-ack",
  "relay-admit",
  "relay-holding",
  "relay-offers",
  "relay-cred",
  "stay-together",
  "party-proposal",
  "party-consent",
  "party-formed",
  "party-split",
  "lobby-move",
  "lobby-heir",
  "match-start",
  "rejoin-challenge",
  "rejoin-proof",
  "seat-dropped",
  "key-challenge",
  "key-proof",
  "key-proven",
  "key-ask",
  "observe",
  "observing",
  "call",
  "calls",
  "strokes",
  "traps",
  "respawns",
  "capes",
  "cosmetics",
  "chat",
  "chat-line",
  "shared-track",
  "ranked-start",
  "ranked-start-sig",
  "ranked-start-sigs",
  "ranked-result",
  "ranked-result-sig",
  "ranked-receipt",
  "ranked-cancel",
] as const;

export type Channel = (typeof CHANNELS)[number];

/** The longest id, name or reason a message may carry. */
export const MAX_WIRE_STRING = 64;

/** The longest sentence a player is shown, such as a refusal's `message`. */
export const MAX_WIRE_TEXT = 256;

/**
 * The longest Team Build name a proposal carries (#4941), in UTF-16
 * units: a ranked seat's name's length. The sender cuts it.
 */
export const MAX_TEAM_BUILD_NAME_WIRE = 40;

/** The highest number a `WireLobbyNote` carries as its `detail`: a size or a count. */
const MAX_NOTE_NUMBER = 99;

/** The highest hero rank (#2702). */
export const MAX_HERO_RANK = 15;

/** The most statuses one player carries in a snapshot. */
export const MAX_WIRE_STATUSES = 32;

/**
 * `WirePlayer.team` for a masterless creature (#2092): one Verata's Gaze
 * broke off its master, or one that rose masterless. A foe to both teams.
 */
export const MASTERLESS_WIRE_TEAM = -1;

/**
 * A match team (#2682): 0, 1 and, in a three-team match, 2. A message
 * of a match is checked against its `MapDescriptor.teamCount`.
 */
export type WireTeam = 0 | 1 | 2;

/**
 * A side a player picks in a lobby: one of two. A queued three-team match
 * seats its third itself (#2683), so a lobby's players are `WireTeam`s.
 */
export type LobbyTeam = 0 | 1;

/** The most teams a match has (#2682). */
const MAX_WIRE_TEAMS = 3;

/**
 * The most creatures a snapshot carries (#1052): game-core's
 * `MAX_CREATURES` summons plus its `MAX_MAP_CREATURES` map creatures
 * (#1281), mirrored, with a test holding them together.
 */
export const MAX_WIRE_CREATURES = 56;

/**
 * The most ground effects a snapshot carries (#1087): game-core's
 * `MAX_GROUND_EFFECTS`, mirrored, with a test holding the two together.
 */
export const MAX_WIRE_GROUND_EFFECTS = 32;

/** The most bodies a snapshot carries: every player and every creature. */
export const MAX_WIRE_ACTORS = MAX_LOBBY_PLAYERS + MAX_WIRE_CREATURES;

/**
 * What kind of creature a body is (#1052); a priest (#1186), a Guild Lord
 * (#1222), a base guard (#1223) and a Ghostly Hero (#1377) are a map's, a
 * critter (#3315) a world's.
 */
export const CREATURE_KINDS = [
  "spirit",
  "minion",
  "pet",
  "priest",
  "guild-lord",
  "guard",
  "ghostly-hero",
  "critter",
] as const;

/** How a creature is drawn (#1162); game-core's `CREATURE_LOOKS`, mirrored. */
export const CREATURE_LOOKS = [
  "beast",
  "bone-minion",
  "bone-horror",
  "bone-fiend",
  "vampiric-horror",
  "flesh-golem",
  "shambling-horror",
  "jagged-horror",
  "binding-spirit",
  "nature-spirit",
  "priest",
  "guild-lord",
  "guard",
  "ghostly-hero",
  "rat",
] as const;

/** A guild emblem's side in pixels (#3554): it is a square grid of `EMBLEM_GRID`². */
export const EMBLEM_GRID = 16;

/** The most colours one emblem carries (#3628): what a 4-bit pixel names past empty. */
export const MAX_EMBLEM_COLOURS = 15;

/** An emblem's length on the wire: 128 bytes as base64url without padding. */
const EMBLEM_TEXT_LENGTH = 171;

const BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** A cape colour (#3628): six lowercase hex digits, no `#`. */
const CAPE_HEX = /^[0-9a-f]{6}$/;

/** Whether `value` is a cape colour (#3628): six lowercase hex digits, no `#`. */
export function isCapeColour(value: unknown): value is string {
  return typeof value === "string" && CAPE_HEX.test(value);
}

/**
 * An emblem grid (#3554) as the wire carries it: `EMBLEM_GRID`² pixels,
 * row-major, each 0 for empty or `i` for its cape's `emblemColours[i - 1]`
 * (#3628), packed two to a byte, high nibble first, as base64url without
 * padding, the convention of the public keys. Pure, so this package needs
 * neither `Buffer` nor `atob`.
 */
export function packEmblem(pixels: readonly number[]): string {
  const bytes: number[] = [];
  for (let index = 0; index < EMBLEM_GRID * EMBLEM_GRID; index += 2) {
    bytes.push(((pixels[index] ?? 0) << 4) | (pixels[index + 1] ?? 0));
  }
  let text = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const chunk =
      ((bytes[index] ?? 0) << 16) | ((bytes[index + 1] ?? 0) << 8) | (bytes[index + 2] ?? 0);
    const digits = Math.min(4, Math.ceil(((bytes.length - index) * 8) / 6));
    for (let digit = 0; digit < digits; digit += 1) {
      text += BASE64URL.charAt((chunk >> (18 - digit * 6)) & 63);
    }
  }
  return text;
}

/**
 * The pixels of a packed emblem, or `undefined` for a string of the wrong
 * length, a character outside base64url, trailing bits that are not 0
 * (so each grid has one spelling), or a pixel past `colourCount` (#3628).
 */
export function unpackEmblem(text: string, colourCount: number): number[] | undefined {
  if (text.length !== EMBLEM_TEXT_LENGTH) {
    return undefined;
  }
  const bytes: number[] = [];
  let bits = 0;
  let held = 0;
  for (const char of text) {
    const digit = BASE64URL.indexOf(char);
    if (digit < 0) {
      return undefined;
    }
    held = ((held << 6) | digit) & 0xfff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((held >> bits) & 0xff);
    }
  }
  if ((held & ((1 << bits) - 1)) !== 0) {
    return undefined;
  }
  const pixels: number[] = [];
  for (const byte of bytes) {
    pixels.push(byte >> 4, byte & 15);
  }
  return pixels.every((pixel) => pixel <= colourCount) ? pixels : undefined;
}

/**
 * `pixels` and `colours` in their one spelling (#3628): the colours no
 * pixel uses dropped, the rest listed in order of first use, row-major,
 * and the pixels renumbered to match. Pure; a pixel naming no colour is
 * empty.
 */
export function canonicalEmblem(
  pixels: readonly number[],
  colours: readonly string[],
): { pixels: number[]; colours: string[] } {
  const renumbered = new Map<number, number>();
  const used: string[] = [];
  const canonical = pixels.map((pixel) => {
    const colour = colours[pixel - 1];
    if (pixel === 0 || colour === undefined) {
      return 0;
    }
    let index = renumbered.get(pixel);
    if (index === undefined) {
      used.push(colour);
      index = used.length;
      renumbered.set(pixel, index);
    }
    return index;
  });
  return { pixels: canonical, colours: used };
}

/**
 * A guild cape (#1422): its cloth, its trim, and its emblem grid as
 * `packEmblem` packs it (#3554), each pixel naming one of `emblemColours`
 * (#3628). Every colour is six lowercase hex digits, any the player picked.
 */
export interface WireCape {
  readonly main: string;
  readonly trim: string;
  readonly emblemColours: readonly string[];
  readonly emblem: string;
}

/**
 * The largest status index a snapshot may carry (#632): a bound of its
 * own, so this package needs no status catalogue.
 */
export const MAX_WIRE_STATUS_INDEX = 1023;

/** The most events one combat message carries. */
export const MAX_WIRE_EVENTS = 64;

/** The most slots a skill bar or a recharge list holds. */
export const MAX_WIRE_SLOTS = 8;

/** The most attributes a skill bar's ranks name. */
export const MAX_WIRE_RANKS = 16;

/** The highest rank an attribute reaches, runes and headgear included (game-core's MAX_EFFECTIVE_RANK). */
export const MAX_WIRE_RANK = 16;

/** The most pings a team's calls carry at once, the newest kept (#443). */
export const MAX_WIRE_PINGS = 32;

/** The most points one compass stroke segment carries (#2391). */
export const MAX_STROKE_POINTS = 16;

/** The most compass stroke segments one `"strokes"` message carries (#2391). */
export const MAX_WIRE_STROKES = 64;

/** How long a compass line segment stays up, seconds (#2391); a longer `remaining` is refused. */
export const STROKE_SECONDS = 4;

/** The most graphemes a chat line keeps (#479); the host cuts the rest. */
export const MAX_CHAT_GRAPHEMES = 200;

/**
 * The longest chat text on the wire, in UTF-16 units (#479): room for
 * `MAX_CHAT_GRAPHEMES` of nearly anything. Longer is malformed and
 * dropped whole; the host's clamp is what keeps a line short. Small
 * enough that a line of control characters, six bytes each once
 * JSON-escaped, still fits one message (#403).
 */
export const MAX_WIRE_CHAT_TEXT = 2048;

/**
 * The most a shared music track's source may weigh (#2745): the UTF-8
 * bytes of its JSON-escaped form, `sharedSourceBytes`, so a source of
 * control characters, six bytes each escaped, still fits one message.
 */
export const MAX_SHARED_SOURCE_BYTES = 8 * 1024;

/** What `source` weighs on the wire (#2745): the UTF-8 bytes of `JSON.stringify(source)`. */
export function sharedSourceBytes(source: string): number {
  let bytes = 0;
  for (const char of JSON.stringify(source)) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** The most net pips either way (game-core's MAX_PIPS, #504). */
export const MAX_WIRE_PIPS = 10;

/** Morale's range, in percent (game-core's MORALE_FLOOR and MORALE_CEILING, #843). */
export const MIN_WIRE_MORALE = -60;
export const MAX_WIRE_MORALE = 10;

/** A signet's bits (#2805): the 13 a player key's signet reads, `0..MAX_WIRE_SIGNET`. */
export const MAX_WIRE_SIGNET = 0x1fff;

/** The most walls a map holds, and points a polygon wall holds. */
export const MAX_WIRE_WALLS = 1024;
export const MAX_WIRE_POINTS = 256;

/**
 * The most gates a map holds (#2691), switched decks (#3068) or lifts (#3079), as
 * `MAX_TOGGLES` in game-maps; a peer keeps walls per combination.
 */
export const MAX_WIRE_TOGGLES = 8;

/**
 * The most cracks a switched deck shows (#3068), as `MAX_AFTER_CROSSINGS`
 * in game-maps: a deck counts no further, and a guest draws each one.
 */
export const MAX_WIRE_CRACKS = 16;

/** The most switches a map holds (#3025), as `MAX_SWITCHES` in game-maps. */
export const MAX_WIRE_SWITCHES = 6;

/** The most corners of a ground outline (#3066), as `MAX_OUTLINE_POINTS` in game-maps. */
export const MAX_WIRE_OUTLINE_POINTS = 512;

/** The most teleports a map holds (#3030), as `MAX_TELEPORTS` in game-maps. */
export const MAX_WIRE_TELEPORTS = 6;

/** The most breakable walls a map holds (#3031), as `MAX_BREAKABLES` in game-maps. */
export const MAX_WIRE_BREAKABLES = 6;

/**
 * The widest area a combat message may draw: `AREA_EARSHOT` in game-core,
 * where a shout or chant reaches (#3301). Past it, the client refuses the
 * whole tick's combat batch, so `wire-radius.test.ts` in game-session holds
 * every area the simulation logs to this bound.
 */
export const MAX_WIRE_RADIUS = 350;

/** The most combat entries one tick's `"combat"` message carries. */
export const MAX_WIRE_COMBATS = 64;

/** The most shots in flight one snapshot carries. */
export const MAX_WIRE_PROJECTILES = 256;

/**
 * The most `"snapshot"` messages one tick's snapshot is split into (#662):
 * enough for 8 players at every status, every creature (#1052) and every
 * shot in flight, each carrying its attack skill (#5472).
 */
export const MAX_SNAPSHOT_PARTS = 13;

/** The most `"roster"` messages one roster is split into (#5797): enough for `MAX_WIRE_ACTORS` bodies. */
export const MAX_ROSTER_PARTS = 4;

/**
 * The deepest nesting, and the most values in all, an opaque JSON field
 * such as a hello's build may hold. A real build is a few levels deep and
 * a few hundred values; past either, a peer is attacking the parser.
 */
export const MAX_WIRE_JSON_DEPTH = 16;
export const MAX_WIRE_JSON_VALUES = 4096;

/**
 * Plain JSON: what every message on a `Transport` is (#16). A value that
 * is not, such as `undefined` or a `Map`, would not survive the trip.
 */
export type JsonValue =
  null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

/** A rejoin token, or a rejoin challenge's nonce: 128 random bits, as 32 lowercase hex digits. */
const REJOIN_TOKEN = HEX_16_BYTES;

/** A rejoin proof: an HMAC-SHA-256, as 64 lowercase hex digits. */
const REJOIN_PROOF = HEX_32_BYTES;

/** Client to host, first: who is joining, and with what build. */
export interface PeerHello {
  /** `PROTOCOL_VERSION`; the host refuses any other, so it is not checked here. */
  readonly protocolVersion: string;
  /**
   * As the player typed it, cut to `MAX_WIRE_TEXT`: the host sanitises
   * it, so a long one is shortened rather than refused.
   */
  readonly name: string;
  /**
   * The guild tag the player typed (#1406), cut to `MAX_WIRE_TEXT`;
   * `null` for none. The host sanitises it: an invalid one becomes `null`.
   */
  readonly guildTag: string | null;
  /** Hero rank (#2702), self-reported, 0 to `MAX_HERO_RANK`; 0 for none and for a bot. */
  readonly heroRank: number;
  /**
   * The guild cape the player designed (#1422); `null` for none, and for
   * anything that is not a cape. The host drops it without a valid tag.
   */
  readonly guildCape: WireCape | null;
  /** Opaque here: the host validates it by the build-join rules. */
  readonly build: JsonValue;
  /**
   * The seat this peer held before it dropped; `null` for a fresh join. A
   * peer id lasts one page load, so this is how a returning player is
   * known. It carries no token: the host answers with a
   * `PeerRejoinChallenge`, and the token never leaves the guest (#593).
   */
  readonly rejoin: { readonly playerId: string } | null;
}

/** Host to a peer asking for a held seat back: prove it with this nonce. */
export interface PeerRejoinChallenge {
  readonly playerId: string;
  /** 128 fresh random bits, as 32 lowercase hex digits. */
  readonly nonce: string;
}

/** Peer to host: the answer to a `PeerRejoinChallenge`. */
export interface PeerRejoinProof {
  readonly playerId: string;
  /**
   * HMAC-SHA-256 keyed by the seat's rejoin token over the nonce, the
   * player id and the peer's own id (`rejoinProof` in game-session), as
   * 64 lowercase hex digits.
   */
  readonly proof: string;
}

/**
 * Host to a peer whose seat it dropped, heard from again (#3772). Only the
 * host saw the drop, so the peer would not know to ask for its seat back.
 */
export interface PeerSeatDropped {
  readonly playerId: string;
  /** The seat is gone: the reconnect window ran out, or another page took it. */
  readonly expired: boolean;
}

/**
 * Host to a peer that just arrived (#1681): prove you hold the lobby key,
 * over this nonce. The host sends that peer nothing else until it has.
 */
export interface WireKeyChallenge {
  /** 128 fresh random bits, as 32 lowercase hex digits. */
  readonly nonce: string;
}

/** Peer to host: the answer to a `WireKeyChallenge`. */
export interface WireKeyProof {
  /** The peer's own 128 fresh random bits, as 32 lowercase hex digits. */
  readonly nonce: string;
  /**
   * HMAC-SHA-256 keyed by the key's proof key over both nonces and both
   * peer ids (`keyProofMac` in game-session), as 64 lowercase hex digits.
   */
  readonly mac: string;
}

/** Host to a peer whose `WireKeyProof` held: the host holds the key too. */
export interface WireKeyProven {
  /** As the proof's, with the host's side named in it. */
  readonly mac: string;
}

/**
 * Guest to a host it had proven, back after a drop only the guest saw
 * (#1681): forget me and challenge me again. Its payload is `{}` and
 * not read; only a peer the host holds proven is heard.
 */
export type WireKeyAsk = Record<string, never>;

/** Host to one client: it is in, as `playerId`, on `map`. */
export interface PeerWelcome {
  readonly protocolVersion: string;
  readonly playerId: string;
  /** What this peer proves it holds to take its seat back after a drop; never sent back. */
  readonly rejoinToken: string;
  readonly tickIntervalMs: number;
  /**
   * The match time it was sent at: the client's clock until its first
   * snapshot, so a recharge told along with it counts down from now, not
   * from the start of the match.
   */
  readonly elapsedSeconds: number;
  /** How long the match runs, by its map's mode (#476): the clock counts down from it. */
  readonly timeLimitSeconds: number;
  readonly map: MapDescriptor;
}

/**
 * A lobby spectator to the match host (#480): let me watch `matchId`. The
 * host answers `observing`, or `refuse`. A viewer is never a player: it
 * says this, not `hello`, and has no seat to come back to.
 */
export interface PeerObserve {
  /** `PROTOCOL_VERSION`; the host refuses any other, so it is not checked here. */
  readonly protocolVersion: string;
  readonly matchId: string;
}

/**
 * Host to one viewer: it may watch. What it needs before its first
 * snapshot, which comes `delaySeconds` late, as everything after it does.
 */
export interface PeerObserving {
  readonly protocolVersion: string;
  readonly tickIntervalMs: number;
  /** How long the match runs, by its map's mode (#476): the clock counts down from it. */
  readonly timeLimitSeconds: number;
  /** How far behind the match every snapshot, combat and `ended` it is sent is. */
  readonly delaySeconds: number;
  readonly map: MapDescriptor;
}

/** The reasons a match host turns a peer away. */
export const PEER_REFUSALS = [
  "protocol-mismatch",
  "match-full",
  "match-over",
  // An `observe` (#480) from a peer the lobby has on a team, or not at all;
  // one for a match that is not the one being played.
  "not-a-spectator",
  "wrong-match",
] as const;

/** Host to one client: it is not in, and why. The client words `reason`. */
export interface PeerRefuse {
  readonly reason: (typeof PEER_REFUSALS)[number];
}

/**
 * One player as a snapshot carries it. Every field of the client's
 * `PlayerSnapshot` has one here or in `WireRosterEntry`, `undefined` there
 * being `null` here: a client builds the one from the two, and a test holds
 * the key sets together, so a field added to one cannot be forgotten in
 * the other.
 */
export interface WirePlayer {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  /** Radians, `atan2` convention, 0 = +x (#187). */
  readonly facing: number;
  /** The discrete layer it stands on (ADR-0051), 0 to `MAX_WIRE_LAYER`. */
  readonly layer: number;
  readonly targetId: string | null;
  /** Who this player is attacking with their weapon (#160). */
  readonly attackTargetId: string | null;
  /** Walking to a clicked point (#310, #342), or in to cast a skill pressed out of range (#499). */
  readonly walking: boolean;
  readonly health: number;
  readonly maxHealth: number;
  /** Absent for a foe (#5806), as `maxEnergy`, `overcast` and `energyPips` are: all four or none. */
  readonly energy?: number;
  readonly maxEnergy?: number;
  /** Maximum energy lost to overcast (#461); energy fills to `maxEnergy − overcast`. */
  readonly overcast?: number;
  /** Morale in percent (#843): an integer in [`MIN_WIRE_MORALE`, `MAX_WIRE_MORALE`]. */
  readonly morale: number;
  readonly armor: number;
  readonly weaponId: string | null;
  readonly offhandId: string | null;
  readonly dead: boolean;
  /** Its corpse was exploited (#466); only ever true while `dead`. */
  readonly corpseExploited: boolean;
  readonly castingSkillId: string | null;
  readonly castRemaining: number;
  /** The current cast's whole length, dazed included; 0 when not casting. */
  readonly castTotal: number;
  /** Seconds left lying down from a knockdown (#468); 0 standing. */
  readonly knockdownRemaining: number;
  /** Seconds left of a shrine raise's invulnerability (#1208, #1233); 0 when not. */
  readonly invulnerableSeconds: number;
  /** Match clock (`elapsedSeconds`) from which it may take a teleport again (#3030), rounded up to 0.1 s; 0 if it never took one. */
  readonly teleportReadyAt: number;
  /**
   * Net health and energy regeneration (+) or degeneration (−), in pips,
   * as the host applies them (#504): integers in ±`MAX_WIRE_PIPS`, 0 dead.
   */
  readonly healthPips: number;
  readonly energyPips?: number;
  /**
   * The swing under way (#560): seconds into it, and its whole length, the
   * hit landing at the end. `swingTotal` is 0 when not attacking. The
   * weapon mark's pose follows them; nothing is predicted.
   */
  readonly swingElapsed: number;
  readonly swingTotal: number;
  /** Its statuses, in the order applied, oldest first (#803). */
  readonly statuses: readonly WireStatus[];
}

/**
 * Who one body is (#5797), as `WirePlayer` is how it stands: what seldom
 * changes, so it goes in a `"roster"` and not in every snapshot.
 */
export interface WireRosterEntry {
  /** The `WirePlayer.id` it names. */
  readonly id: string;
  readonly name: string;
  /** 2–4 letters or digits (#1406), as the host sanitised it; `null` for none and for every bot. */
  readonly guildTag: string | null;
  /** Hero rank (#2702), self-reported, 0 to `MAX_HERO_RANK`; 0 for none and for a bot. */
  readonly heroRank: number;
  /** A match team, or `MASTERLESS_WIRE_TEAM` for a masterless creature (#2092). */
  readonly team: WireTeam | typeof MASTERLESS_WIRE_TEAM;
  readonly primaryProfession: string | null;
  readonly secondaryProfession: string | null;
  /**
   * A creature's owner, kind, look and mode (#1052, #1162, #1110); `null` for a player
   * or a dummy. A creature's `name` is its kind's, and its professions are `null`.
   */
  readonly creature: WireCreature | null;
  /** A lobby's bot plays it (#1193), not a peer. */
  readonly bot: boolean;
  /**
   * Its player key's signet (#2805), the 13 bits `0..MAX_WIRE_SIGNET`
   * the shield is drawn from; `null` for a seat with no key, a bot and
   * every creature. The host reports it: a recognition aid, not a proof.
   */
  readonly signet: number | null;
}

/** Every body in the snapshots from `tick` on. Never sent as it is. */
export interface WireRoster {
  readonly tick: number;
  readonly entries: readonly WireRosterEntry[];
}

/**
 * Host to every client, before the snapshot of the tick it changed on
 * (#5797): one of the `parts` a `WireRoster` is split into so that each
 * fits one Trystero frame. Sent in order; the whole replaces the last.
 */
export interface WireRosterPart extends WireRoster {
  /** Which part this is, from 0. */
  readonly part: number;
  /** How many parts this roster has, 1 to `MAX_ROSTER_PARTS`. */
  readonly parts: number;
}

/** What makes a body a creature (#1052). */
export interface WireCreature {
  /** Whom it answers to; `null` for a map's NPC, as a priest (#1186). */
  readonly ownerId: string | null;
  readonly kind: (typeof CREATURE_KINDS)[number];
  readonly look: (typeof CREATURE_LOOKS)[number];
  /** How a companion fights (#1110); `null` for a creature that is not one. */
  readonly mode: CompanionMode | null;
  /**
   * The pet attack its next blow is armed with (#1167), and the match
   * clock (`elapsedSeconds`) at which it lapses, rounded to 0.1 s; `null`
   * when nothing is armed. The skill id is checked against the catalog
   * where the catalog is known, as `castingSkillId` is.
   */
  readonly armedAttack: WireArmedAttack | null;
  /** Whom a Ghostly Hero follows (#1377); `null` while it stays, and for any other creature. */
  readonly leaderId: string | null;
  /**
   * How far its aura reaches (#3306), world units rounded to an integer:
   * a spirit's range ring. `null` for a creature without an aura.
   */
  readonly auraRadius: number | null;
  /**
   * The skill that summoned it (#5511), as a binding spirit's; `null` for
   * a creature no skill summoned, as a map's NPC. Not checked against the
   * catalog: it only picks how the body is drawn.
   */
  readonly skillId: string | null;
}

/** A companion's armed pet attack (#1167). */
export interface WireArmedAttack {
  readonly skillId: string;
  readonly endsAt: number;
}

/** One status on a player (#803): what the effects monitor draws. */
export interface WireStatus {
  /**
   * Its index in the sorted status-id table (#632), which
   * `src/wire-schema.json` carries, so a build with another table is refused
   * at join.
   */
  readonly status: number;
  /**
   * Match clock (`elapsedSeconds`) at which it runs out, rounded to 0.1 s;
   * `null` for a maintained enchantment (#837), which has no end.
   */
  readonly endsAt: number | null;
  /**
   * The length of the application that set it, rounded to 0.1 s; > 0.
   * `null` exactly when `endsAt` is.
   */
  readonly durationSeconds: number | null;
  /** Who applied it. */
  readonly casterId: string;
}

/** A ranged weapon's shot in flight, from `from` to `to` over `flightSeconds` from `launchedAt` (#160). */
export interface WireProjectile {
  readonly id: number;
  readonly attackerId: string;
  /**
   * The spell it carries (#535); `null` for a weapon's shot, which is
   * drawn from its shooter's weapon. Once weapons swap mid-match (#489),
   * an arrow in flight takes the new weapon's sprite; that is acceptable.
   */
  readonly skillId: string | null;
  /**
   * The attack skill a weapon's shot carries (#5472), for its look only;
   * `null` for a plain shot or a spell. Its sprite stays the weapon's.
   */
  readonly attackSkillId: string | null;
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  /** The shooter's layer at release, and the target's (#2972). */
  readonly fromLayer: number;
  readonly toLayer: number;
  /** The match clock (`elapsedSeconds`) at release. */
  readonly launchedAt: number;
  readonly flightSeconds: number;
}

/**
 * A circle on the ground (#1087): a ward, drawn where it was placed, in
 * its team's colour, until `endsAt`.
 */
export interface WireGroundEffect {
  readonly id: number;
  /** The skill that placed it, for its icon. */
  readonly skillId: string;
  readonly team: WireTeam;
  readonly x: number;
  readonly y: number;
  /** The discrete layer it lies on (ADR-0051), 0 to `MAX_WIRE_LAYER`. */
  readonly layer: number;
  /** In (0, `MAX_WIRE_RADIUS`]. */
  readonly radius: number;
  /** Match clock (`elapsedSeconds`) at which it ends, rounded to 0.1 s. */
  readonly endsAt: number;
  /** How long it was placed for, rounded to 0.1 s; > 0. */
  readonly durationSeconds: number;
}

/** Where any bundle may be (#1225, #1374): game-core's `CarriedPlace` kinds. */
const BUNDLE_PLACES = ["spawn", "carried", "ground"] as const;

/** Where a relic is (#1374): game-core's `RelicPlace` kinds, a bundle's and the altar it rests on (#4631). */
export const RELIC_PLACES = [...BUNDLE_PLACES, "altar"] as const;

/** Where a Guild Battle's flag is (#1225): game-core's `FlagPlace` kinds, a bundle's and the stand. */
export const FLAG_PLACES = [...BUNDLE_PLACES, "stand"] as const;

/** A team's bundle (#1225, #1374), in one of `Place`. */
export interface WireCarried<Place extends string> {
  readonly team: WireTeam;
  readonly place: Place;
  /** Who carries it, while `carried`; `null` otherwise. */
  readonly carrierId: string | null;
  /** Where it lies, while `ground`; `null` otherwise. */
  readonly x: number | null;
  readonly y: number | null;
  /** The discrete layer it lies on (ADR-0051), while `ground`; `null` otherwise. */
  readonly layer: number | null;
}

/** A Guild Battle's flag (#1225): one a team, or none on a map without a stand. */
export type WireFlag = WireCarried<(typeof FLAG_PLACES)[number]>;

/** A Relic Run's relic (#1374): one a team, or none on a map without an altar. */
export type WireRelic = WireCarried<(typeof RELIC_PLACES)[number]>;

/** A Capture Points shrine (#1378): where it is, who owns it, and how far toward whom. */
export interface WireCapturePoint {
  readonly x: number;
  readonly y: number;
  /** The discrete layer it stands on (ADR-0051), 0 to `MAX_WIRE_LAYER`. */
  readonly layer: number;
  readonly owner: WireTeam | null;
  readonly capturer: WireTeam | null;
  /** From 0 to 1, toward `capturer`. */
  readonly progress: number;
  /** The teams on it, in team order, when two or more are and it holds still; else `[]` (#4385). */
  readonly contested: readonly WireTeam[];
}

/** A switched deck (#3068): whether it can be walked on, and how many bodies have stepped onto it. */
export interface WireDeck {
  readonly up: boolean;
  /** Its cracks: steps onto it so far, for a floor that collapses under them. */
  readonly cracks: number;
}

/** Where a lift is (#3079): resting at its bottom or top, or on its way to one. */
export const WIRE_LIFT_PHASES = ["low", "rising", "high", "sinking"] as const;

/** A lift (#3079): where it is, and how high its platform, 0 at its bottom and 1 at its top. */
export interface WireLift {
  readonly phase: (typeof WIRE_LIFT_PHASES)[number];
  readonly progress: number;
}

/** The most shrines a map has (#1378); the map schema's `MAX_CAPTURE_POINTS`. */
export const MAX_WIRE_CAPTURE_POINTS = 7;

/** Who holds the flag stand (#1225), and for how long since the taking or the last boost. */
export interface WireStand {
  readonly holder: WireTeam | null;
  readonly heldSeconds: number;
}

/**
 * Why a match ended (#846): kill-count's score, time and sudden death (#4069), annihilation's
 * wipe and morale at time, a Guild Battle's slain lord and aggression (#1222).
 */
const END_REASONS = [
  "score",
  "time",
  "sudden-death",
  "annihilation",
  "morale",
  "guild-lord",
  "aggression",
] as const;

type EndReason = (typeof END_REASONS)[number];

/**
 * Where a match is (#3818): `waiting` for its planned players, each held
 * in its spawn bubble; `countdown` to the start, still held; `active`;
 * `finished`.
 */
export const WIRE_MATCH_PHASES = ["waiting", "countdown", "active", "finished"] as const;
export type WireMatchPhase = (typeof WIRE_MATCH_PHASES)[number];

/** The wait before a match starts (#3818), while it is `waiting` or `countdown`. */
export interface WirePreMatch {
  /** Who has a seat and its first frame drawn (#3852), bots included, of `expected`. */
  readonly joined: number;
  readonly expected: number;
  /**
   * Whole seconds to the start in `countdown`; while `waiting`, to the
   * countdown starting without whoever is missing, or `null` before that
   * is announced.
   */
  readonly secondsLeft: number | null;
  /**
   * Where each body is held (#3909): the centre of its spawn bubble, of
   * radius `SPAWN_BUBBLE_RADIUS`, so a client can draw its own.
   */
  readonly spawns: readonly WireSpawn[];
}

/** One body's spawn bubble centre (#3909), by its player id. */
export interface WireSpawn {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  /** The map layer it spawned on (ADR-0051), whose height it is drawn at. */
  readonly layer: number;
}

/**
 * The whole match at one tick, not a delta: what a client puts together
 * from that tick's `WireSnapshotPart`s and the tick before. Never sent as
 * it is.
 */
export interface WireSnapshot {
  /** Only ever grows; a client drops a snapshot whose tick is not above the last it kept. */
  readonly tick: number;
  readonly elapsedSeconds: number;
  /** Each team's points by team index (#2682): `teamCount` of them. */
  readonly score: readonly number[];
  readonly phase: WireMatchPhase;
  /** The wait before the start (#3818); `null` once `active`. */
  readonly preMatch: WirePreMatch | null;
  readonly winningTeam: WireTeam | null;
  readonly endReason: EndReason | null;
  readonly players: readonly WirePlayer[];
  /** Oldest first. */
  readonly projectiles: readonly WireProjectile[];
  /** Oldest first (#1087). */
  readonly groundEffects: readonly WireGroundEffect[];
  /** Every flag (#1225); `[]` on a map without a stand. */
  readonly flags: readonly WireFlag[];
  /** The flag stand (#1225); `null` on a map without one. */
  readonly stand: WireStand | null;
  /** Each team's aggression by team index, rounded (#1226); `[]` but on a Guild Battle. */
  readonly aggression: readonly number[];
  /** Every relic (#1374); `[]` on a map without an altar. */
  readonly relics: readonly WireRelic[];
  /** The altar a relic is run to (#1374), or a ghost claims (#1377); `null` on a map without one. */
  readonly altar: { readonly x: number; readonly y: number } | null;
  /** The team that holds King of the Hill's altar (#1377); `null` for nobody, and off such a map. */
  readonly altarHolder: WireTeam | null;
  /** Seconds its holder has kept it since the claim or the last point (#1377); `0` off such a map. */
  readonly altarHeldSeconds: number;
  /** Every Capture Points shrine (#1378); `[]` on a map without them. */
  readonly capturePoints: readonly WireCapturePoint[];
  /** Whether each of the map's gates is open (#2691), in its descriptor's order. */
  readonly gates: readonly boolean[];
  /**
   * Whether each of the map's switches points up (#3025), in its
   * descriptor's order; `null` while a hidden one (#4581) is not yet revealed.
   */
  readonly switches: readonly (boolean | null)[];
  /** Whether each of the map's teleports is on (#3030), in its descriptor's order. */
  readonly teleports: readonly boolean[];
  /** Each of the map's breakable walls' health (#3031), in its descriptor's order; 0 once crumbled. */
  readonly breakables: readonly number[];
  /** Each of the map's switched decks (#3068), in its map file's order. */
  readonly decks: readonly WireDeck[];
  /** Each of the map's lifts (#3079), in its map file's order of transitions. */
  readonly lifts: readonly WireLift[];
}

/** What changed of a player since the last tick (#5797): a field left out is as it was. */
export type WirePlayerPatch = Pick<WirePlayer, "id"> & Partial<Omit<WirePlayer, "id">>;

/**
 * Host to every client, each tick: one of the `parts` a `WireSnapshot`
 * is split into so that each fits one Trystero frame (#662). Every part
 * repeats the header; `players`, `projectiles` and `groundEffects` are
 * this part's run of the whole lists, in that order. In a delta (#5797)
 * `players` are only those new since the tick `since`, and `patches`,
 * a run too, what changed of the others.
 */
export interface WireSnapshotPart extends WireSnapshot {
  /** Which part this is, from 0. */
  readonly part: number;
  /** How many parts this tick's snapshot has, 1 to `MAX_SNAPSHOT_PARTS`. */
  readonly parts: number;
  /** The tick this is a delta from; `null` in a keyframe, whose `players` are everyone. */
  readonly since: number | null;
  /** The players there at `since` who changed, at most once each; `[]` in a keyframe. */
  readonly patches: readonly WirePlayerPatch[];
  /** The ids of the players gone since `since`; `[]` in a keyframe. */
  readonly gone: readonly string[];
}

/** One thing a combat resolution did, flattened so this package needs no game-core. */
export interface WireCombatEvent {
  readonly kind: string;
  readonly targetId: string | null;
  readonly amount: number | null;
  /** The skill an interrupt or a cancel cut short, or a disable held back (#914). */
  readonly skillId: string | null;
  /** The status applied, removed or expired. */
  readonly statusId: string | null;
  /**
   * How long an applied status, a knockdown or a disable lasts; `null` too for a
   * maintained enchantment applied (#837), which lasts until ended.
   */
  readonly durationSeconds: number | null;
  /**
   * Whether a damage event was a critical hit (#533); `null` for any other
   * kind. Short because every event carries it, and the worst-case combat
   * batch must fit in one message.
   */
  readonly crit: boolean | null;
  /**
   * Whom a spreading status was caught from (#765), who could not pay
   * a maintained enchantment's upkeep (#837), or whom a shadow step went
   * to (#988) or a teleport put it beside (#474); `null` for any other kind.
   */
  readonly fromId: string | null;
  /**
   * The share of maximum energy a resurrection gives back, 0..1 (#812),
   * its health share riding in `amount`; `null` for any other kind.
   */
  readonly energy: number | null;
}

/** One cast, swing or status tick, and what it did. */
export interface WireCombat {
  readonly casterId: string;
  readonly cause: "skill" | "weapon" | "degeneration" | "attribute" | "beacon" | "zone";
  /** The skill, when `cause` is `"skill"`; `""` otherwise. */
  readonly skillId: string;
  /** The weapon, when `cause` is `"weapon"`; `""` otherwise. */
  readonly weaponId: string;
  /** The primary attribute, when `cause` is `"attribute"`; `""` otherwise (#633). */
  readonly attributeId: string;
  /** Where an area skill landed, and how far it reached (#5). */
  readonly area: { readonly x: number; readonly y: number; readonly radius: number } | null;
  /** A weapon swing that struck twice, so the off hand stabs too (#561); `false` otherwise. */
  readonly doubleStrike: boolean;
  readonly events: readonly WireCombatEvent[];
}

/**
 * Host to one client: its bar, every slot in its place, `null` where empty
 * (#347). On welcome, and again on the tick a slot changes, such as a cost
 * a glyph lowers (#637).
 */
export interface WireSkillBar {
  readonly slots: readonly (SkillBarSlot | null)[];
  /** Attribute id to effective rank, as the host resolved the build (#485). */
  readonly ranks: Readonly<Record<string, number>>;
}

/** One carried weapon set, as its owner sees it (#489). */
export interface WireWeaponSet {
  readonly weaponId: string;
  readonly offhandId: string | null;
}

/**
 * Host to one client: the weapon sets it carries and which is in hand
 * (#489). On welcome, and again on the tick the active or queued set
 * changes. Spare sets stay private: others see the swap in
 * `WirePlayer.weaponId`.
 */
export interface WireWeaponSets {
  /** Set 1 first, always four; `null` for an empty set. */
  readonly sets: readonly (WireWeaponSet | null)[];
  readonly active: 0 | 1 | 2 | 3;
  /** A swap waiting for the cast, aftercast, swing or knockdown to end. */
  readonly pending: 0 | 1 | 2 | 3 | null;
}

/**
 * Host to every client, each tick that logged anything: that tick's
 * entries, in combat-log order (#288).
 */
export type WireCombatBatch = readonly WireCombat[];

/**
 * Client to host, last: the player meant to go, so the seat is freed at
 * once. A peer that drops without it keeps its seat for the reconnect
 * window.
 */
export type PeerBye = Readonly<Record<string, never>>;

/**
 * Client to host, once (#3852): its first frame of the match is drawn.
 * The pre-match countdown waits for every seated player's.
 */
export type PeerSceneReady = Readonly<Record<string, never>>;

/** A world point, `[x, y]`. */
export type WirePoint = readonly [number, number];

/**
 * Client to host (#443): call a foe for your team, ping a spot, or draw
 * a segment of a line on the compass (#2391): `strokeId` counts up per
 * drag, client-local, and `points` are 2 to `MAX_STROKE_POINTS` world
 * points, the first the previous segment's last. Not a `ClientIntent`:
 * it changes nothing in the simulation, only what your team is shown.
 */
export type PeerCall =
  | { readonly kind: "target"; readonly targetId: string }
  | { readonly kind: "ping"; readonly x: number; readonly y: number }
  | {
      readonly kind: "stroke";
      readonly strokeId: number;
      readonly points: readonly WirePoint[];
    };

/** One ping, as its team is shown it. */
export interface WirePing {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** Who pinged. */
  readonly byId: string;
  /** Seconds left of it, when sent. */
  readonly remaining: number;
}

/**
 * Host to each seated peer of one team, never the other (#443): the foe
 * that team has called, if any, and its live pings, at most
 * `MAX_WIRE_PINGS`. Sent on the tick either changes (#730), and after a welcome.
 */
export interface WireCalls {
  readonly target: { readonly targetId: string; readonly callerId: string } | null;
  readonly pings: readonly WirePing[];
}

/** One segment of a compass line (#2391), as its team is shown it. */
export interface WireStroke {
  readonly id: number;
  /** Who drew it. */
  readonly byId: string;
  /** The drawer's own count of their drags: segments of one drag join. */
  readonly strokeId: number;
  readonly points: readonly WirePoint[];
  /** Seconds left of it, when sent. */
  readonly remaining: number;
}

/**
 * Host to each seated peer of one team, never the other (#2391): the
 * compass line segments that team drew since it was last sent them, at
 * most `MAX_WIRE_STROKES`. Append-only: each client keeps and ages its
 * own list. After a welcome, the team's live ones.
 */
export interface WireStrokes {
  readonly segments: readonly WireStroke[];
}

/**
 * Host to each seated peer of one team, never the other (#1105): that
 * team's traps, at most `MAX_WIRE_GROUND_EFFECTS`, the newest kept, a
 * full replacement list. A foe's trap is hidden information, so it is
 * never in a snapshot (SECURITY.md). Sent on the tick the team's traps
 * change, and after a welcome.
 */
export interface WireTraps {
  readonly traps: readonly WireGroundEffect[];
}

/**
 * When one of a team's dead bodies comes back (#3367): whole seconds,
 * rounded up, or `null` for never, as under `"resurrection-only"`.
 */
export interface WireRespawn {
  readonly id: string;
  readonly respawnIn: number | null;
}

/**
 * Host to each seated peer of one team, never the other (#3367): that
 * team's dead bodies and when each comes back, a full replacement list;
 * a body not in it is alive. A foe's respawn is hidden information, so it
 * is never in a snapshot. Sent on the tick the list changes, and after a
 * welcome.
 */
export interface WireRespawns {
  readonly respawns: readonly WireRespawn[];
}

/** One seated player's cape (#3554). */
export interface WireSeatCape {
  readonly id: string;
  readonly cape: WireCape;
}

/**
 * Host to its players and its observers (#3554): every seat's cape, a
 * full replacement list; a seat not in it wears none. An emblem is 171
 * bytes, too many to send per body per snapshot, and a seat's cape never
 * changes in a match, so it is sent after a welcome or an observe, and
 * whenever a seat with a cape sits down.
 */
export interface WireCapes {
  readonly capes: readonly WireSeatCape[];
}

/**
 * The most ids a cosmetic selection holds, one a slot, and the longest an
 * id is (ADR-0056). Each seat's selection is a `"cosmetics"` message of
 * its own, so this is the catalog's cap, not the roster's.
 */
export const MAX_COSMETIC_IDS = 12;
export const MAX_COSMETIC_ID_LENGTH = 32;

/**
 * What a player wears (ADR-0056): catalog ids its key signed
 * at `at`, ms since the epoch, `sig` the `vibewars/cosmetics` signature.
 * No host and no simulation reads it: hosts relay it untouched, and each
 * viewer checks it against its own leaderboard. An empty list is a
 * selection too, signed the same.
 */
export interface WireCosmetics {
  readonly ids: readonly string[];
  readonly at: number;
  readonly sig: string;
}

/**
 * A lobby or match host to its players and its observers (ADR-0056): one
 * seated player's cosmetics, with the key that signed them, a message a
 * seat. The latest for an id replaces the one before; a seat never told
 * is drawn default.
 */
export interface WireSeatCosmetics {
  readonly id: string;
  readonly playerPubkey: string;
  readonly cosmetics: WireCosmetics;
}

/** Who a chat line reaches (#479): everyone in the lobby, or your team. */
export const CHAT_CHANNELS = ["all", "team"] as const;

export type ChatChannel = (typeof CHAT_CHANNELS)[number];

/**
 * Peer to its lobby host (#479), in the lobby and through its match: a
 * line for `channel`. Peers never send chat to each other; the host
 * checks, cleans and routes it.
 */
export interface PeerChat {
  readonly channel: ChatChannel;
  readonly text: string;
}

/**
 * Lobby host to each peer a line reaches, one send each, never a
 * broadcast (#479): team chat goes to that team alone. `name` and
 * `team` are the sender's as it was sent, so a line keeps them.
 */
export interface WireChatLine {
  readonly channel: ChatChannel;
  readonly fromId: string;
  readonly name: string;
  /** `null`: a spectator, who speaks on all chat only. */
  readonly team: WireTeam | null;
  readonly text: string;
}

/**
 * One player's line in the match summary (#1057): every player who held a
 * seat, under the name they joined with. Whole numbers.
 */
export interface WireSummaryRow {
  readonly id: string;
  readonly name: string;
  /** The seat's guild tag (#1406); `null` for none. */
  readonly guildTag: string | null;
  /** Hero rank (#2702), self-reported, 0 to `MAX_HERO_RANK`; 0 for none and for a bot. */
  readonly heroRank: number;
  readonly team: WireTeam;
  /** The seat's signet bits (#2822); `null` for a bot. */
  readonly signet: number | null;
  readonly damage: number;
  readonly healing: number;
  readonly taken: number;
  readonly kills: number;
  readonly deaths: number;
  readonly interrupts: number;
}

/**
 * One seat of a finished match as its record holds it (#2528): what a
 * match record publishes and `ended` carries (#3903). Nothing in it
 * identifies a player beyond the name and guild tag they played under
 * and their public player key (#2739).
 */
export interface MatchRecordPlayer {
  readonly name: string;
  readonly guildTag: string | null;
  readonly bot: boolean;
  /**
   * The public player key the host reports for this seat (#2739), which
   * draws the player's signet; `null` for a bot, and in `ended` for a
   * human the host knows no key of (a published record has one). A host can
   * attach any key to a name, so it proves nothing.
   */
  readonly pubkey: string | null;
  /**
   * The build as played (the lobby's, or the hello's once the host
   * accepted it) as a GW1 template code: professions, ranks and bar in
   * about 40 bytes, where the whole build takes over a kilobyte.
   */
  readonly template: string;
}

export interface MatchRecordTeam {
  readonly players: readonly MatchRecordPlayer[];
}

/** The longest template code a record may hold: GW1's longest is 64 characters. */
export const MAX_TEMPLATE_LENGTH = 64;

/** Host to every client, once: the match is over, and what each player did in it. */
export interface WireEnded {
  readonly winningTeam: WireTeam | null;
  readonly endReason: EndReason | "host-left";
  readonly summary: readonly WireSummaryRow[];
  /** Seconds on the Elite Zaishen Battle's clock (#2692); `null` in any other match. */
  readonly clearSeconds: number | null;
  /**
   * Who played on each team and with what build, by team id (#3903):
   * what the match's published record holds, sent for every match, so a
   * player's own Matches can show builds and clone them.
   */
  readonly teams: readonly MatchRecordTeam[];
}

/** The most samples a `WireMatchChart` series holds (#3564). */
export const MAX_CHART_SAMPLES = 120;

/** The most events a `WireMatchChart` holds (#3564). */
export const MAX_CHART_EVENTS = 200;

/** What changed hands: a shrine, the flag stand or the altar (#3564). */
export const CHART_OBJECTIVES = ["point", "stand", "altar"] as const;

/** One thing that happened in a match, `t` whole seconds after it began (#3564). */
export type WireChartEvent =
  | { readonly t: number; readonly kind: "death"; readonly id: string; readonly by: string | null }
  | { readonly t: number; readonly kind: "resurrected"; readonly id: string }
  | {
      readonly t: number;
      readonly kind: "interrupt";
      readonly by: string;
      readonly id: string;
      readonly skillId: string;
    }
  | {
      readonly t: number;
      readonly kind: "objective";
      readonly team: WireTeam;
      readonly what: (typeof CHART_OBJECTIVES)[number];
    };

/** One player's series (#3564): every array one entry per sample. */
export interface WireChartSeries {
  readonly id: string;
  /** Damage dealt to foes, taken and healing done; cumulative whole numbers. */
  readonly dealt: readonly number[];
  readonly taken: readonly number[];
  readonly healed: readonly number[];
  /** Percent of maximum, 0 to 100. */
  readonly health: readonly number[];
  readonly energy: readonly number[];
}

/**
 * A match's time series and events (#3564), for the charts after it. A
 * sample every `period` seconds; `dropped` events past `MAX_CHART_EVENTS`.
 */
export interface WireMatchChart {
  readonly period: number;
  readonly players: readonly WireChartSeries[];
  readonly events: readonly WireChartEvent[];
  readonly dropped: number;
}

/** The most parts a `WireMatchChart` is sent in. */
export const MAX_CHART_PARTS = 16;

/**
 * Host to every client, right after `ended` (#3564): one of `parts`
 * messages that together are the match's `WireMatchChart`. A whole one
 * is too big for one message (#403), so each part carries some of its
 * series and events, and every part the same `period` and `dropped`.
 */
export interface WireMatchChartPart extends WireMatchChart {
  readonly parts: number;
}

/**
 * Peer to lobby host, first (#379): who is joining. Nothing a peer sends
 * before it is acted on. The build comes later, in the match `hello`.
 */
export interface PeerLobbyJoin {
  /** `PROTOCOL_VERSION`; the host refuses any other, so it is not checked here. */
  readonly protocolVersion: string;
  /** As the player typed it, cut to `MAX_WIRE_TEXT`; the host sanitises it. */
  readonly name: string;
  /** As `PeerHello.guildTag` (#1406). */
  readonly guildTag: string | null;
  /** Hero rank (#2702), self-reported, 0 to `MAX_HERO_RANK`; 0 for none and for a bot. */
  readonly heroRank: number;
  /** As `PeerHello.guildCape` (#1422). */
  readonly guildCape: WireCape | null;
  /**
   * The seat's proof in a queued lobby (#871, ADR-0032 §6); `null` in a
   * coded lobby, which refuses one.
   */
  readonly admission: WireAdmission | null;
  /**
   * The seat's `PeerLobbySeat.rejoinToken` on a return after a drop, sent
   * to the host alone (#2157); `null` on a first join and on any join
   * sent to the whole room.
   */
  readonly rejoinToken: string | null;
  /**
   * Its page's raw P-256 public key (`isRelayPub`, #2529): what lobby
   * members seal its relay logins to. `null` for a page that has none,
   * which no relay is shared with.
   */
  readonly relayPub: string | null;
  /**
   * The player's key (#2706): its x-only secp256k1 public key, as 64
   * lowercase hex digits. The host seats the join only once its
   * `lobby-proof` shows the joiner holds the secret half.
   */
  readonly playerPubkey: string;
  /**
   * The morale, in percent, its Heroes' Ascent run carries into the next
   * map (#2686), as the joiner claims it, `MIN_WIRE_MORALE` to
   * `MAX_WIRE_MORALE`; 0 in any other lobby. The host clamps it, and seats
   * it only in a queued Heroes' Ascent.
   */
  readonly ascentMorale: number;
  /**
   * What its seat of a ranked match says of it (ADR-0055, #3573): the
   * character it plays and `prev`, the hash of its own last receipt, or
   * 64 zeros for its first. `null` from a page that plays no ranked match.
   */
  readonly ranked: WireRankedJoin | null;
  /** What it wears (ADR-0056), signed by `playerPubkey`. The host relays it unread. */
  readonly cosmetics: WireCosmetics;
}

/** A joiner's part of its ranked seat (#3573): see `PeerLobbyJoin.ranked`. */
export interface WireRankedJoin {
  /** 1 to `MAX_WIRE_STRING` characters. */
  readonly characterId: string;
  /** 64 lowercase hex digits. */
  readonly prev: string;
}

/**
 * Lobby host to a joiner, on each `lobby-join` (#2706): sign this. It
 * carries only the nonce: the joiner takes everything else the proof
 * names from its own connection.
 */
export interface PeerLobbyChallenge {
  /** 32 fresh random bytes as 64 lowercase hex digits. */
  readonly nonce: string;
}

/**
 * Joiner to its lobby host, answering `lobby-challenge` (#2706): its
 * player key's BIP-340 signature of the `vibewars/lobby-proof` digest,
 * which names the host, the joiner, the lobby and the nonce.
 */
export interface PeerLobbyProof {
  /** 128 lowercase hex digits. */
  readonly sig: string;
}

/**
 * A queued joiner's proof of its seat (#871, #882): `admissionSig` is its
 * seat key's BIP-340 signature of the `vibewars-admit` digest, which
 * names the group, the planned host and the joiner's own peer id, so it
 * is good for that host and that peer alone. The key never leaves it.
 */
export interface WireAdmission {
  /**
   * 64 lowercase hex digits: a solo's ticket id, or a party member's own
   * x-only public key.
   */
  readonly seatKey: string;
  /** 128 lowercase hex digits. */
  readonly admissionSig: string;
}

/**
 * A queued joiner to the room, and to each peer as it arrives (#871):
 * "if you host here, welcome me". It carries nothing, so it may go to
 * the room; the join, with its proof, goes only to a peer whose welcome
 * proved it the planned host.
 */
export type PeerLobbyHello = Readonly<Record<string, never>>;

/**
 * A guest to its lobby's host, as it leaves on purpose (#1764): free my
 * seat now. A peer that only drops sends nothing, and its seat is held.
 */
export type PeerLobbyLeave = Readonly<Record<string, never>>;

/**
 * Lobby host to one admitted guest, and only to it (#2157): the token
 * that guest's `PeerLobbyJoin` carries to get its seat back after a
 * drop. A peer id is no proof, as every peer in the room sees it.
 */
export interface PeerLobbySeat {
  /** 128 random bits as 32 hex digits. */
  readonly rejoinToken: string;
}

/**
 * A guest to its lobby host alone (#5804): it has the `PeerLobbySeat`
 * with this token, so the one it returned with is dead.
 */
export type PeerLobbySeatAck = PeerLobbySeat;

/** The most characters a sealed relay login has on `relay-cred` (#2529). */
export const MAX_RELAY_SEAL_CHARS = 2048;

/** A seated member as `relay-offers` lists it (#2529): who holders mint for. */
export interface WireRelayMember {
  readonly peerId: string;
  /** Its page's raw P-256 public key, as `PeerLobbyJoin.relayPub`. */
  readonly pub: string;
}

/**
 * Lobby host to each seated member, on its seat and on every change
 * (#2529, ADR-0049): the seated members holding a relay, in seat order,
 * so a member takes logins only from them; and the seated members with
 * a relay key, so a holder knows whom to mint for.
 */
export interface PeerRelayOffers {
  readonly holders: readonly string[];
  readonly members: readonly WireRelayMember[];
}

/**
 * A holder to its lobby host (#2529): a login for seated member `to`,
 * sealed to `to`'s key, so the host forwarding it cannot read it. There
 * is no `from`: the host stamps the sender's own seat.
 */
export interface PeerRelayCredOut {
  readonly to: string;
  readonly seal: string;
}

/** Lobby host to member `to` of a `PeerRelayCredOut` (#2529): the seal, and its seated sender. */
export interface PeerRelayCredIn {
  readonly from: string;
  readonly seal: string;
}

/** The most characters a peer id on `relay-admit` has: Trystero's are 20. */
export const MAX_RELAY_PEER_ID = 64;

/**
 * A joiner over Nostr to its lobby's host (#2527, ADR-0049), sealed under
 * the lobby's relay key: it needs a relay to be reached.
 */
export interface RelayAsk {
  readonly kind: "ask";
  /** The joiner's peer id. */
  readonly peerId: string;
  /** The joiner's raw P-256 public key, 65 bytes, base64url without padding. */
  readonly pub: string;
  /**
   * When it asked, ms since the epoch on the joiner's clock (#5804): the
   * host answers no copy past `RELAY_ASK_SKEW_MS`.
   */
  readonly at: number;
}

/**
 * Lobby host to every member (#2527, ADR-0049): a joiner it would seat
 * now asked for a relay, so a member holding one may mint it a login and
 * seal it to `pub` for 30 s. Never anyone's credential.
 */
export interface PeerRelayAdmit {
  /** The joiner's peer id, which the holder's login names. */
  readonly peerId: string;
  /** The joiner's raw P-256 public key, 65 bytes, base64url without padding. */
  readonly pub: string;
}

/**
 * A member to its lobby host (#2527): whether it holds a relay it shares
 * now. The host opens its relay rooms only while someone does.
 */
export interface PeerRelayHolding {
  readonly on: boolean;
}

/**
 * Queued lobby host to one joiner, and only to it (#871): `hostSig` is
 * the host ticket's signature of the `vibewars-host` digest for that
 * joiner. A queued joiner takes lobby messages only from a peer whose
 * welcome verifies against the planned host.
 */
export interface WireLobbyWelcome {
  readonly hostSig: string;
}

/**
 * A winner of a queued match to its host, while the host holds the lobby
 * open after it (#882): a fresh member key, 64 lowercase hex digits, to
 * stay together as a party, or `null` not to.
 */
export interface PeerStayTogether {
  readonly memberKey: string | null;
}

/**
 * The host to each winner who said yes, and only to it, once every winner
 * did (#1078): the group they won, their keys in party order, and the mode the
 * party queues for (#1766). Each signs its consent to exactly this party,
 * or the party does not form.
 */
export interface WirePartyProposal {
  readonly groupId: string;
  readonly members: readonly string[];
  readonly mode: QueueMode;
}

/**
 * A yes-voter to its host (#1078): `consent`, 128 hex digits, is
 * `memberKey`'s signature over `admissionDigest("vibewars-party",
 * groupId, members.join(""), mode)` for the proposal it answers: a
 * consent to one mode's party is none to another's (#1766). The
 * party's ticket publishes every consent, so nobody can name a member who
 * did not agree to that very party. `claim` is the member's own, read
 * from its own copy of the leaderboard (#3575): the ticket carries it.
 */
export interface PeerPartyConsent {
  readonly memberKey: string;
  readonly consent: string;
  readonly claim: TicketClaim;
}

/**
 * The host to each winner who said yes, and only to it (#882): every
 * winner consented, and these are their keys in party order, with each one's
 * consent, `consents[i]` by `members[i]` (#1078), and its claim,
 * `claims[i]` (#3575). They queue as one party.
 */
export interface WirePartyFormed {
  readonly groupId: string;
  readonly members: readonly string[];
  readonly consents: readonly string[];
  readonly claims: readonly TicketClaim[];
}

/** The host to each winner who said yes (#882): someone did not; queue alone. */
export type WirePartySplit = Readonly<Record<string, never>>;

/**
 * The host to each of its guests, as it leaves for another lobby
 * (#1553): follow it there. `code` is that lobby's key, normalised
 * (#1681), which a guest, a proven peer of this lobby, may be told
 * (ADR-0043); it is never logged or stored.
 */
export interface WireLobbyMove {
  readonly code: string;
}

/**
 * The lobby a party host hands its successor (#4753, ADR-0064), in
 * `lobby-heir`: host the lobby `code`, a fresh key, on these settings,
 * where every other member follows. Carried
 * `teams` are the members it lets in while closed, each on its side;
 * `removedKeys` stay out, as they were.
 */
export interface WireLobbyHandover {
  readonly code: string;
  readonly mode: LobbyMode;
  readonly mapId: string;
  readonly teamSize: LobbyTeamSize;
  readonly open: boolean;
  readonly teams: readonly WireHandoverSeat[];
  readonly removedKeys: readonly string[];
}

/**
 * The removed keys a handover carries at most (#4753): a host removes
 * one at a time, so a lobby's life seldom holds more; past it, the
 * latest are carried.
 */
export const MAX_HANDOVER_REMOVED = 64;

/**
 * The party host to each member, while its lobby waits (#4753,
 * ADR-0064): where it goes when the host leaves, said ahead, since a
 * closed page's last frames over a relay may never arrive. `code` is
 * the fresh key `successor`, a player key, would host; a follower takes
 * only a host that proves that key there. `handover` is that lobby, sent
 * to the successor alone. `code: null` is no handover, as in a match or
 * queueing, and then so are the rest.
 */
export interface WireLobbyHeir {
  readonly code: string | null;
  readonly successor: string | null;
  readonly handover: WireLobbyHandover | null;
}

/** A member a handover carries (#4753): its player key, and its team, `null` spectating. */
export interface WireHandoverSeat {
  readonly playerPubkey: string;
  readonly team: WireTeam | null;
}

/**
 * The character a lobby member brings (#580), for the others to see:
 * `null` is a starter build. What it plays with is the match `hello`'s
 * build; this is only its professions: its name would cost a 24-seat
 * lobby its one message (#2683).
 */
export interface WireLobbyCharacter {
  /** A `ProfessionId`, which the host checks. */
  readonly primary: string;
  readonly secondary: string | null;
}

/** One lobby member, as `lobby-state` lists them. */
export interface WireLobbyPlayer {
  /** The member's peer id. */
  readonly id: string;
  readonly name: string;
  /** As `WirePlayer.guildTag` (#1406). */
  readonly guildTag: string | null;
  /** Hero rank (#2702), self-reported, 0 to `MAX_HERO_RANK`; 0 for none and for a bot. */
  readonly heroRank: number;
  /** `null` spectates. */
  readonly team: WireTeam | null;
  readonly ready: boolean;
  /** The host's own player: the one who picks the map and starts. */
  readonly isHost: boolean;
  /** A bot the host added (#1193): no peer, always ready, never the host. */
  readonly bot: boolean;
  /** Its peer dropped (#1764): its seat is held while it may come back. */
  readonly away: boolean;
  /**
   * The player key the host saw it prove (#2706), `null` exactly for a
   * bot. The host's word: only the host checked it.
   */
  readonly playerPubkey: string | null;
}

/** Lobby host to every peer, on every change: the whole lobby, not a delta. */
export interface WireLobbyState {
  readonly code: string;
  readonly phase: LobbyPhase;
  /** The host's pick (#1526): every member's rail shows it. */
  readonly mode: LobbyMode;
  readonly mapId: string;
  /**
   * Players a side (#2104): a Hosted Game's, the host's pick, one of
   * `LOBBY_TEAM_SIZES`; every other mode's, its own.
   */
  readonly teamSize: number;
  /**
   * Whether a peer with the key may join (#1682): a closed lobby takes
   * nobody new, and keeps those already in. A queued lobby is always open.
   */
  readonly open: boolean;
  /** The peer every lobby and match message comes from. */
  readonly hostId: string;
  /** The match being played, while `phase` is not `"waiting"`. */
  readonly matchId: string | null;
  readonly players: readonly WireLobbyPlayer[];
  /**
   * Whole seconds until a queued lobby's match starts (#871), while
   * `phase` is `"starting"`; `null` otherwise.
   */
  readonly countdownSeconds: number | null;
  /** The Team Lobby (#1458), while `phase` is `"team-lobby"`; `null` otherwise. */
  readonly teamLobby: WireTeamLobby | null;
  /**
   * While the party is queued (#1766), the nonce of this queueing, 64
   * hex digits; `null` otherwise. `phase` is `"queued"`, or a match's
   * while `warmup` (#3899). The party's group is
   * `sha256(roomId ‖ queueNonce)`, which each member works out for itself
   * before it consents. Public: the room id never is.
   */
  readonly queueNonce: string | null;
  /**
   * The match on is a warmup (#3899): the queued party against bots
   * while no other team comes, still in the queue, counting for nothing.
   */
  readonly warmup: boolean;
  /**
   * While `phase` is `"queued"` in Heroes' Ascent (#1996), the round the
   * party queues at, the host's run: every member's ticket is at it.
   * `null` otherwise.
   */
  readonly ascentRound: number | null;
  /**
   * While a Heroes' Ascent run is locked (#2539), from its first win on:
   * the slots its Team Build keeps, and who holds each. `null` otherwise.
   */
  readonly ascentLock: WireAscentLock | null;
  /**
   * After a Team Arena win (#3815): whether the party is still the one
   * that played, so it queues again with the same Team Build and slots.
   * `null` with no win to keep.
   */
  readonly teamKept: boolean | null;
}

/**
 * A Heroes' Ascent run's lock (#2539): the slots of the Team Build its
 * first map voted in, each with its member's id, `null` for one vacant.
 * A vacant slot is the one thing an unseated member may claim.
 */
export interface WireAscentLock {
  readonly slots: readonly { readonly slot: number; readonly claimedBy: string | null }[];
}

/**
 * A Team Lobby (#1458): each side votes on a proposed Team Build, then
 * its players claim its characters. Both sides share one stage, which
 * ends once every human has done its part, on no clock (#4447).
 */
export interface WireTeamLobby {
  readonly stage: "vote" | "claim";
  /** Whether it leads to a queue (#4751): the host's Find a match, which its Leave Queue undoes. */
  readonly forQueue: boolean;
  /** By team; `null` for a side the recipient is not on, which is hidden from it. */
  readonly sides: readonly [WireTeamSide | null, WireTeamSide | null];
}

/** One side of a Team Lobby, as only its own members see it. */
export interface WireTeamSide {
  /** The size every proposal is, and the side plays: the lobby's team size (#2104). */
  readonly size: number;
  /** Who breaks a tie; `null` for a side with no humans. */
  readonly captainId: string | null;
  /** In `"vote"`, in the order they were proposed, at most one per member; `[]` in `"claim"`. */
  readonly proposals: readonly WireTeamProposal[];
  /** In `"vote"`, who voted for a random preset team (#4447), always an option; `[]` in `"claim"`. */
  readonly presetVoterIds: readonly string[];
  /** `null` until the vote is over. */
  readonly chosen: WireTeamChoice | null;
  /** In `"claim"`, the peer holding each slot of `chosen`, `null` for free; `[]` in `"vote"`. */
  readonly claims: readonly (string | null)[];
}

/**
 * A proposed Team Build: its members' professions only, which is what a
 * vote is about. The names come with the chosen one.
 */
export interface WireTeamProposal {
  readonly proposerId: string;
  readonly members: readonly { readonly primary: string; readonly secondary: string | null }[];
  readonly voterIds: readonly string[];
}

/** The Team Build a side plays, and why it was picked. */
export interface WireTeamChoice {
  /** `null` for a preset team. */
  readonly proposerId: string | null;
  readonly reason: "votes" | "captain" | "random" | "preset";
  /** The preset team's name (#2148): `null` unless `reason` is `"preset"`, and at size 1. */
  readonly presetName: string | null;
  readonly members: readonly WireLobbyCharacter[];
}

/**
 * Lobby host to a side's members (#1811): each member's skills and
 * weapons of `proposerId`'s proposal, once it stands, so its card can
 * show them. Sent once per proposal, as `lobby-state` goes out on every
 * change and would not hold eight of them.
 */
export interface WireTeamProposalBuilds {
  readonly proposerId: string;
  /** The Team Build's name, as its author named it (#4941): see `isTeamBuildName`. */
  readonly name: string;
  /** By slot, as the proposal's `members`. */
  readonly builds: readonly WireProposalBuild[];
}

/** A proposed member's bar and set 1 (#1811): ids only, no name or attributes. */
export interface WireProposalBuild {
  /** Exactly `MAX_WIRE_SLOTS`, `null` an empty slot. */
  readonly skills: readonly (string | null)[];
  readonly mainHand: string | null;
  readonly offHand: string | null;
}

/** Peer to lobby host: what the member asks for. The host decides. */
export type WireLobbyCommand =
  | { readonly kind: "choose-team"; readonly team: LobbyTeam | null }
  | { readonly kind: "ready"; readonly ready: boolean }
  | { readonly kind: "select-map"; readonly mapId: string }
  /** Host only, in a Hosted Game (#2104): players a side, one of `LOBBY_TEAM_SIZES`. */
  | { readonly kind: "select-team-size"; readonly size: LobbyTeamSize }
  /** Host only (#1526): the lobby's mode; a map outside it moves to the mode's first. */
  | { readonly kind: "select-mode"; readonly mode: LobbyMode }
  | { readonly kind: "start" }
  /**
   * Host only (#2746): send the member `id`, a `WireLobbyPlayer.id`, out
   * of the lobby, not to come back while it lasts.
   */
  | { readonly kind: "remove-member"; readonly id: string }
  /**
   * Host only, in a team mode (#1766): the party's Team Lobby, then the
   * queue; `leave-queue` takes it out again. `start-warmup` plays a
   * warmup against bots in this lobby, still queued, and `end-warmup`
   * ends it with no result (#3899), as the party's match is found. In Heroes' Ascent it queues at the
   * host's `ascentRound` (#1996), `null` in every other mode. `again` is
   * the queue after a Team Arena win (#3815), which keeps the team.
   */
  | {
      readonly kind: "find-match";
      readonly ascentRound: number | null;
      readonly again: boolean;
    }
  | { readonly kind: "leave-queue" }
  | { readonly kind: "start-warmup" }
  | { readonly kind: "end-warmup" }
  /**
   * A music track's code, `source`, the member's edit of the shipped
   * track `trackId`, for every other member of a coded lobby (#2745).
   * The host relays it as a `WireSharedTrack`; it runs nowhere but in
   * a receiver's music frame, and only when they press Play.
   */
  | { readonly kind: "share-track"; readonly trackId: string; readonly source: string }
  /**
   * In a Team Lobby's vote (#1458): slot `slot` of a Team Build of `size`,
   * its build opaque here. One build a message, so a side of large builds
   * still fits: the host collects them, and the proposal stands once all
   * `size` are in, named as the last one says (#4941). `slot: null`
   * withdraws it.
   */
  | {
      readonly kind: "propose";
      readonly slot: number;
      readonly size: number;
      /** The Team Build's name: see `isTeamBuildName`. */
      readonly name: string;
      readonly build: JsonValue;
    }
  | { readonly kind: "propose"; readonly slot: null }
  /** In a Team Lobby's vote: vote for a proposal on one's own side, or `null`, a random preset team (#4447). */
  | { readonly kind: "vote"; readonly proposerId: string | null }
  /** In a Team Lobby's claim: take that slot of the chosen build, under `MAX_TEAM_LOBBY_SIDE`. */
  | { readonly kind: "claim"; readonly slot: number }
  /**
   * A team mode's party host to its match host (ADR-0042): seat `slot` of
   * its side of `size`, played by the human `memberKey` or, `null`, a
   * bot, with `build`, opaque here. One seat a message, as `propose`,
   * so a whole side of large builds still fits.
   */
  | {
      readonly kind: "team-plan";
      readonly slot: number;
      readonly size: number;
      readonly memberKey: string | null;
      readonly build: JsonValue;
    }
  /**
   * The member's own name, guild and cosmetics, changed in Options
   * (#3548, ADR-0056): as its `PeerLobbyJoin` carried them, the name and
   * guild sanitised by the host as at a join, the cosmetics relayed unread.
   */
  | {
      readonly kind: "set-profile";
      readonly name: string;
      readonly guildTag: string | null;
      readonly heroRank: number;
      readonly guildCape: WireCape | null;
      readonly cosmetics: WireCosmetics;
    };

/**
 * Lobby host to each other member of a coded lobby (#2745): `from`'s
 * shared track. `from` is the host's word, the sender as its transport
 * named it; `trackId` and `source` are rebuilt from the parsed command.
 */
export interface WireSharedTrack {
  readonly from: string;
  readonly trackId: string;
  readonly source: string;
}

/**
 * Lobby host to one peer: a start it turned down, or a member it turned
 * away. No kind carries words (#5849): `reason` is a code, and the peer
 * puts it into its player's language.
 */
export type WireLobbyNote =
  | {
      readonly kind: "start-rejected";
      readonly reason: LobbyStartRejection;
      /** How many a side plays, for `"team-too-big"` and `"side-too-big"`. */
      readonly detail?: number;
    }
  | {
      /** What the host did to this peer's choice, or would not do (#2104). */
      readonly kind: "notice";
      readonly reason: LobbyNotice;
      /**
       * The players of the party or team that is too big for the size
       * picked, or the new team size of `"proposal-withdrawn"`.
       */
      readonly detail?: number;
      /** The team meant, counted from 1, for `"team-full"` and `"team-size-too-small"`. */
      readonly team?: number;
    }
  | {
      /**
       * For `"refused"`, `reason` is one of `LOBBY_REFUSALS`. For
       * `"chat-throttled"` (#479), empty: this peer's chat lines are being
       * dropped, too many too fast. For `"share-throttled"` (#2745), empty:
       * this peer shared a track too soon.
       */
      readonly kind: "refused" | "chat-throttled" | "share-throttled";
      readonly reason: string;
    };

/** Why the host did not start the match its player asked for. */
export const LOBBY_START_REJECTIONS = [
  "no-team",
  "not-ready",
  "team-too-big",
  "side-too-big",
  "team-mode-queues",
  "match-not-created",
] as const;

/** One of `LOBBY_START_REJECTIONS`. */
export type LobbyStartRejection = (typeof LOBBY_START_REJECTIONS)[number];

/** What the host did to a peer's choice, or would not do (#2104). */
export const LOBBY_NOTICES = [
  "team-full",
  "party-too-big",
  "team-size-too-small",
  "proposal-withdrawn",
] as const;

/** One of `LOBBY_NOTICES`. */
export type LobbyNotice = (typeof LOBBY_NOTICES)[number];

/** Why a lobby host turns a peer away, or sends everyone off. */
export const LOBBY_REFUSALS = [
  "protocol-mismatch",
  "lobby-full",
  // A Team Arena's (#2107): its party already has as many humans as a side plays.
  "party-full",
  "host-left",
  // A join whose player key was not proven (#2706): a proof that does not
  // verify, or none within `LOBBY_PROOF_MS`.
  "unproven",
  // A queued lobby's (#871): no proof, one that does not verify, or one
  // brought to a coded lobby; a ticket already seated; the group never filled.
  "not-admitted",
  "ticket-used",
  "fell-through",
  // A host's command (a mode, a match search) from anyone but the host.
  "not-host",
  // A map picked outside a Hosted Game (#1994): other modes choose their own.
  "not-pickable",
  // A Team Lobby's (#1458): a proposal not of the side's size or with a
  // build that is not legal; a vote for no proposal of the voter's side;
  // a slot someone holds, or no slot of the chosen build.
  "invalid-proposal",
  "invalid-vote",
  "slot-taken",
  "invalid-slot",
  // A coded lobby its host has closed (#1682), told only after the key proof.
  "closed",
  // A Heroes' Ascent run's locked Team Build (#2539): no proposal, vote or
  // side, and a claim only of a vacant slot by a member who holds none.
  "ascent-locked",
  // A member its host removed (#2746), and that player's every later join
  // to the same lobby, told after the key proof.
  "removed",
  // A remove-member order while its match is on or starting (#2746).
  "in-match",
] as const;

export type LobbyRefusal = (typeof LOBBY_REFUSALS)[number];

/**
 * Lobby host to each seated peer, and only to them: the match is on, on
 * `mapId`. The peer then says `hello` to the host on the same transport.
 * `teamPlanRejected`: the peer's party sent a team plan (ADR-0042) that
 * was not whole, so a random preset team plays for its side.
 */
export interface WireMatchStart {
  readonly mapId: string;
  readonly matchId: string;
  readonly teamPlanRejected: boolean;
}

function isString(value: unknown, max = MAX_WIRE_STRING): value is string {
  return isBoundedString(value, max);
}

/** A Team Build's name (#4941): 1 to `MAX_TEAM_BUILD_NAME_WIRE` units, no control character. */
function isTeamBuildName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_TEAM_BUILD_NAME_WIRE &&
    !/\p{Cc}/u.test(value)
  );
}

/** Whether `value` is a Heroes' Ascent round (#1996), or `null` for none. */
function isAscentRound(value: unknown): value is number | null {
  return value === null || (isCount(value) && value < ASCENT_ROUNDS);
}

/** A lobby's team size (#2104): one of `LOBBY_TEAM_SIZES`. */
function isTeamSize(value: unknown): value is LobbyTeamSize {
  return LOBBY_TEAM_SIZES.some((size) => size === value);
}

function isPips(value: unknown): value is number {
  return isNumber(value) && Number.isInteger(value) && Math.abs(value) <= MAX_WIRE_PIPS;
}

function isMorale(value: unknown): value is number {
  return (
    isNumber(value) &&
    Number.isInteger(value) &&
    value >= MIN_WIRE_MORALE &&
    value <= MAX_WIRE_MORALE
  );
}

function isNullableSignet(value: unknown): value is number | null {
  return (
    value === null ||
    (isNumber(value) && Number.isInteger(value) && value >= 0 && value <= MAX_WIRE_SIGNET)
  );
}

/** A skill-bar slot index. */
function isSlot(value: unknown): value is number {
  return isCount(value) && value < MAX_WIRE_SLOTS;
}

/** A team of some match: whose `teamCount` it is checked against once the message is whole. */
function isTeam(value: unknown): value is WireTeam {
  return value === 0 || value === 1 || value === 2;
}

function isLobbyTeam(value: unknown): value is LobbyTeam {
  return value === 0 || value === 1;
}

/** A body's `WirePlayer.team` (#2092): a match team, or masterless. */
function isBodyTeam(value: unknown): value is WireTeam | typeof MASTERLESS_WIRE_TEAM {
  return isTeam(value) || value === MASTERLESS_WIRE_TEAM;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value);
}

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return options.some((option) => option === value);
}

function parseStatus(value: unknown): WireStatus | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isCount(raw.status) ||
    raw.status > MAX_WIRE_STATUS_INDEX ||
    !isString(raw.casterId)
  ) {
    return undefined;
  }
  // Both times, or neither: a maintained enchantment's (#837).
  if (raw.endsAt === null && raw.durationSeconds === null) {
    return { status: raw.status, endsAt: null, durationSeconds: null, casterId: raw.casterId };
  }
  if (
    !isNumber(raw.endsAt) ||
    raw.endsAt < 0 ||
    !isNumber(raw.durationSeconds) ||
    raw.durationSeconds <= 0
  ) {
    return undefined;
  }
  return {
    status: raw.status,
    endsAt: raw.endsAt,
    durationSeconds: raw.durationSeconds,
    casterId: raw.casterId,
  };
}

function parseString(value: unknown): string | undefined {
  return isString(value) ? value : undefined;
}

function isHeroRank(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_HERO_RANK;
}

/** A client's guild tag as typed (#1406), cut to `MAX_WIRE_TEXT`: the host sanitises it. */
function parseRawGuildTag(value: unknown): string | null | undefined {
  if (value === null) {
    return null;
  }
  return typeof value === "string" ? value.slice(0, MAX_WIRE_TEXT) : undefined;
}

/**
 * `value` as a cape (#1422) if it is exactly one, else `undefined`: in
 * its one spelling (#3628), every listed colour used, in order of first
 * use, as `canonicalEmblem` leaves it.
 */
export function parseWireCape(value: unknown): WireCape | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    Object.keys(raw).length !== 4 ||
    !isCapeColour(raw.main) ||
    !isCapeColour(raw.trim) ||
    !Array.isArray(raw.emblemColours) ||
    raw.emblemColours.length > MAX_EMBLEM_COLOURS ||
    typeof raw.emblem !== "string"
  ) {
    return undefined;
  }
  const colours: unknown[] = raw.emblemColours;
  if (!colours.every(isCapeColour)) {
    return undefined;
  }
  const pixels = unpackEmblem(raw.emblem, colours.length);
  if (pixels === undefined) {
    return undefined;
  }
  const canonical = canonicalEmblem(pixels, colours);
  return canonical.colours.length === colours.length &&
    canonical.pixels.every((pixel, index) => pixel === pixels[index])
    ? { main: raw.main, trim: raw.trim, emblemColours: canonical.colours, emblem: raw.emblem }
    : undefined;
}

function isRejoinToken(value: unknown): value is string {
  return typeof value === "string" && REJOIN_TOKEN.test(value);
}

function parseRejoin(value: unknown): PeerHello["rejoin"] | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined && isString(raw.playerId) ? { playerId: raw.playerId } : undefined;
}

/**
 * A copy of `value` if it is plain JSON: no `undefined`, no non-finite
 * number, no prototype other than an array's or an object's, at most
 * `MAX_WIRE_JSON_DEPTH` deep and `MAX_WIRE_JSON_VALUES` in all. Past
 * either it is `undefined`, never a thrown stack overflow.
 */
function parseJson(value: unknown): JsonValue | undefined {
  let budget = MAX_WIRE_JSON_VALUES;
  const parse = (item: unknown, depth: number): JsonValue | undefined => {
    budget -= 1;
    if (budget < 0) {
      return undefined;
    }
    if (item === null || typeof item === "boolean" || typeof item === "string") {
      return item;
    }
    if (typeof item === "number") {
      return Number.isFinite(item) ? item : undefined;
    }
    if (depth >= MAX_WIRE_JSON_DEPTH) {
      return undefined;
    }
    if (Array.isArray(item)) {
      const items: JsonValue[] = [];
      for (const element of item as unknown[]) {
        const one = parse(element, depth + 1);
        if (one === undefined) {
          return undefined;
        }
        items.push(one);
      }
      return items;
    }
    const raw = fields(item);
    if (raw === undefined || Object.getPrototypeOf(raw) !== Object.prototype) {
      return undefined;
    }
    const entries: [string, JsonValue][] = [];
    for (const [key, field] of Object.entries(raw)) {
      const one = parse(field, depth + 1);
      if (one === undefined) {
        return undefined;
      }
      entries.push([key, one]);
    }
    // Not `out[key] = one`: for a "__proto__" key, which JSON.parse makes
    // an own key, that runs the prototype setter and the key is lost.
    return Object.fromEntries(entries);
  };
  return parse(value, 0);
}

/**
 * The `protocolVersion` a hello or a lobby-join carries, read before the rest is parsed,
 * so a client of another version is told so whatever else it sent.
 */
export function helloProtocolVersion(value: unknown): string | undefined {
  return parseString(fields(value)?.protocolVersion);
}

export function parsePeerHello(value: unknown): PeerHello | undefined {
  const raw = fields(value);
  if (raw === undefined || !isString(raw.protocolVersion) || typeof raw.name !== "string") {
    return undefined;
  }
  const guildTag = parseRawGuildTag(raw.guildTag);
  const build = parseJson(raw.build);
  const rejoin = parseRejoin(raw.rejoin);
  return guildTag === undefined ||
    build === undefined ||
    rejoin === undefined ||
    !isHeroRank(raw.heroRank)
    ? undefined
    : {
        protocolVersion: raw.protocolVersion,
        name: raw.name.slice(0, MAX_WIRE_TEXT),
        guildTag,
        heroRank: raw.heroRank,
        // A client's: what is not a cape is no cape, never a refused join.
        guildCape: parseWireCape(raw.guildCape) ?? null,
        build,
        rejoin,
      };
}

export function parsePeerObserve(value: unknown): PeerObserve | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.protocolVersion) && isString(raw.matchId)
    ? { protocolVersion: raw.protocolVersion, matchId: raw.matchId }
    : undefined;
}

export function parsePeerRejoinChallenge(value: unknown): PeerRejoinChallenge | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.playerId) && isRejoinToken(raw.nonce)
    ? { playerId: raw.playerId, nonce: raw.nonce }
    : undefined;
}

export function parsePeerRejoinProof(value: unknown): PeerRejoinProof | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.playerId) &&
    typeof raw.proof === "string" &&
    REJOIN_PROOF.test(raw.proof)
    ? { playerId: raw.playerId, proof: raw.proof }
    : undefined;
}

export function parsePeerSeatDropped(value: unknown): PeerSeatDropped | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.playerId) && typeof raw.expired === "boolean"
    ? { playerId: raw.playerId, expired: raw.expired }
    : undefined;
}

export function parseWireKeyChallenge(value: unknown): WireKeyChallenge | undefined {
  const raw = fields(value);
  return raw !== undefined && isRejoinToken(raw.nonce) ? { nonce: raw.nonce } : undefined;
}

export function parseWireKeyProof(value: unknown): WireKeyProof | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isRejoinToken(raw.nonce) &&
    typeof raw.mac === "string" &&
    REJOIN_PROOF.test(raw.mac)
    ? { nonce: raw.nonce, mac: raw.mac }
    : undefined;
}

export function parseWireKeyProven(value: unknown): WireKeyProven | undefined {
  const raw = fields(value);
  return raw !== undefined && typeof raw.mac === "string" && REJOIN_PROOF.test(raw.mac)
    ? { mac: raw.mac }
    : undefined;
}

export function parsePeerCall(value: unknown): PeerCall | undefined {
  const raw = fields(value);
  if (raw?.kind === "target") {
    return isString(raw.targetId) ? { kind: "target", targetId: raw.targetId } : undefined;
  }
  if (raw?.kind === "ping") {
    return isNumber(raw.x) && isNumber(raw.y) ? { kind: "ping", x: raw.x, y: raw.y } : undefined;
  }
  if (raw?.kind === "stroke") {
    const points = parseStrokePoints(raw.points);
    return isCount(raw.strokeId) && points !== undefined
      ? { kind: "stroke", strokeId: raw.strokeId, points }
      : undefined;
  }
  return undefined;
}

function parseWirePoint(value: unknown): WirePoint | undefined {
  return Array.isArray(value) && value.length === 2 && isNumber(value[0]) && isNumber(value[1])
    ? [value[0], value[1]]
    : undefined;
}

/** 2 to `MAX_STROKE_POINTS` finite world points (#2391). */
function parseStrokePoints(value: unknown): WirePoint[] | undefined {
  const points = parseArray(value, MAX_STROKE_POINTS, parseWirePoint);
  return points !== undefined && points.length >= 2 ? points : undefined;
}

function parseWireStroke(value: unknown): WireStroke | undefined {
  const raw = fields(value);
  const points = raw === undefined ? undefined : parseStrokePoints(raw.points);
  return raw !== undefined &&
    isCount(raw.id) &&
    isString(raw.byId) &&
    isCount(raw.strokeId) &&
    points !== undefined &&
    isNumber(raw.remaining) &&
    raw.remaining >= 0 &&
    raw.remaining <= STROKE_SECONDS
    ? {
        id: raw.id,
        byId: raw.byId,
        strokeId: raw.strokeId,
        points,
        remaining: raw.remaining,
      }
    : undefined;
}

export function parseWireStrokes(value: unknown): WireStrokes | undefined {
  const raw = fields(value);
  const segments =
    raw === undefined ? undefined : parseArray(raw.segments, MAX_WIRE_STROKES, parseWireStroke);
  return segments === undefined ? undefined : { segments };
}

function parseWirePing(value: unknown): WirePing | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isCount(raw.id) &&
    isNumber(raw.x) &&
    isNumber(raw.y) &&
    isString(raw.byId) &&
    isNumber(raw.remaining) &&
    raw.remaining >= 0
    ? { id: raw.id, x: raw.x, y: raw.y, byId: raw.byId, remaining: raw.remaining }
    : undefined;
}

export function parseWireCalls(value: unknown): WireCalls | undefined {
  const raw = fields(value);
  if (raw === undefined) {
    return undefined;
  }
  const target = fields(raw.target);
  const pings = parseArray(raw.pings, MAX_WIRE_PINGS, parseWirePing);
  if (pings === undefined) {
    return undefined;
  }
  if (raw.target === null) {
    return { target: null, pings };
  }
  return target !== undefined && isString(target.targetId) && isString(target.callerId)
    ? { target: { targetId: target.targetId, callerId: target.callerId }, pings }
    : undefined;
}

export function parseWireTraps(value: unknown): WireTraps | undefined {
  const raw = fields(value);
  const traps =
    raw === undefined
      ? undefined
      : parseArray(raw.traps, MAX_WIRE_GROUND_EFFECTS, parseGroundEffect);
  return traps === undefined ? undefined : { traps };
}

function parseRespawn(value: unknown): WireRespawn | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.id) && (raw.respawnIn === null || isCount(raw.respawnIn))
    ? { id: raw.id, respawnIn: raw.respawnIn }
    : undefined;
}

export function parseWireRespawns(value: unknown): WireRespawns | undefined {
  const raw = fields(value);
  const respawns =
    raw === undefined ? undefined : parseArray(raw.respawns, MAX_WIRE_ACTORS, parseRespawn);
  return respawns === undefined ? undefined : { respawns };
}

function parseSeatCape(value: unknown): WireSeatCape | undefined {
  const raw = fields(value);
  const cape = raw === undefined ? undefined : parseWireCape(raw.cape);
  return raw !== undefined && isString(raw.id) && cape !== undefined
    ? { id: raw.id, cape }
    : undefined;
}

export function parseWireCapes(value: unknown): WireCapes | undefined {
  const raw = fields(value);
  const capes =
    raw === undefined ? undefined : parseArray(raw.capes, MAX_LOBBY_PLAYERS, parseSeatCape);
  return capes === undefined ? undefined : { capes };
}

const parseCosmeticId = (value: unknown): string | undefined =>
  isString(value, MAX_COSMETIC_ID_LENGTH) ? value : undefined;

/** A selection's shape (ADR-0056); whether its signature holds is each viewer's to check. */
export function parseWireCosmetics(value: unknown): WireCosmetics | undefined {
  const raw = fields(value);
  const ids =
    raw === undefined ? undefined : parseArray(raw.ids, MAX_COSMETIC_IDS, parseCosmeticId);
  return raw !== undefined &&
    ids !== undefined &&
    typeof raw.at === "number" &&
    Number.isSafeInteger(raw.at) &&
    raw.at >= 0 &&
    isTicketSig(raw.sig)
    ? { ids, at: raw.at, sig: raw.sig }
    : undefined;
}

/** The `"cosmetics"` channel. */
export function parseWireSeatCosmetics(value: unknown): WireSeatCosmetics | undefined {
  const raw = fields(value);
  const cosmetics = raw === undefined ? undefined : parseWireCosmetics(raw.cosmetics);
  return raw !== undefined &&
    isString(raw.id) &&
    isTicketId(raw.playerPubkey) &&
    cosmetics !== undefined
    ? { id: raw.id, playerPubkey: raw.playerPubkey, cosmetics }
    : undefined;
}

export function parsePeerChat(value: unknown): PeerChat | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isOneOf(raw.channel, CHAT_CHANNELS) &&
    isString(raw.text, MAX_WIRE_CHAT_TEXT)
    ? { channel: raw.channel, text: raw.text }
    : undefined;
}

export function parseWireChatLine(value: unknown): WireChatLine | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isOneOf(raw.channel, CHAT_CHANNELS) &&
    isString(raw.fromId) &&
    isString(raw.name) &&
    (raw.team === null || isTeam(raw.team)) &&
    isString(raw.text, MAX_WIRE_CHAT_TEXT)
    ? { channel: raw.channel, fromId: raw.fromId, name: raw.name, team: raw.team, text: raw.text }
    : undefined;
}

/** A shared track's source: a string of at most `MAX_SHARED_SOURCE_BYTES` on the wire. */
function isSharedSource(value: unknown): value is string {
  // Its escaped form is never shorter than it: a long one is not escaped to find out.
  return (
    isString(value, MAX_SHARED_SOURCE_BYTES) && sharedSourceBytes(value) <= MAX_SHARED_SOURCE_BYTES
  );
}

/** The `"shared-track"` channel (#2745): nothing but its three fields. */
export function parseWireSharedTrack(value: unknown): WireSharedTrack | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    Object.keys(raw).length === 3 &&
    isString(raw.from) &&
    isString(raw.trackId) &&
    isSharedSource(raw.source)
    ? { from: raw.from, trackId: raw.trackId, source: raw.source }
    : undefined;
}

export function parsePeerSceneReady(value: unknown): PeerSceneReady | undefined {
  const raw = fields(value);
  return raw !== undefined && Object.keys(raw).length === 0 ? {} : undefined;
}

export function parsePeerBye(value: unknown): PeerBye | undefined {
  const raw = fields(value);
  return raw !== undefined && Object.keys(raw).length === 0 ? {} : undefined;
}

function parseWall(value: unknown): WallDescriptor | undefined {
  const raw = fields(value);
  if (raw?.kind === "rect") {
    return isNumber(raw.x) && isNumber(raw.y) && isNumber(raw.width) && isNumber(raw.height)
      ? { kind: "rect", x: raw.x, y: raw.y, width: raw.width, height: raw.height }
      : undefined;
  }
  if (raw?.kind === "polygon") {
    const points = parseArray(raw.points, MAX_WIRE_POINTS, parsePoint);
    return points === undefined ? undefined : { kind: "polygon", points };
  }
  return undefined;
}

function parsePoint(value: unknown): { x: number; y: number } | undefined {
  const raw = fields(value);
  return raw !== undefined && isNumber(raw.x) && isNumber(raw.y)
    ? { x: raw.x, y: raw.y }
    : undefined;
}

/** A point in whole units, as a ground outline's corners are (#4303). */
function parseWholePoint(value: unknown): { x: number; y: number } | undefined {
  const point = parsePoint(value);
  return point !== undefined && Number.isInteger(point.x) && Number.isInteger(point.y)
    ? point
    : undefined;
}

function parseMap(value: unknown): MapDescriptor | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.id) ||
    !isString(raw.name) ||
    !isNumber(raw.width) ||
    !isNumber(raw.height) ||
    raw.width <= 0 ||
    raw.height <= 0 ||
    !(raw.teamCount === 2 || raw.teamCount === 3)
  ) {
    return undefined;
  }
  const walls = parseArray(raw.walls, MAX_WIRE_WALLS, parseWall);
  const gates = parseArray(raw.gates, MAX_WIRE_TOGGLES, parseGate);
  const switches = parseArray(raw.switches, MAX_WIRE_SWITCHES, parseSwitch);
  const teleports = parseArray(raw.teleports, MAX_WIRE_TELEPORTS, parseTeleport);
  const breakables = parseArray(raw.breakables, MAX_WIRE_BREAKABLES, parseBreakable);
  const bounds = parseBounds(raw.bounds);
  return bounds === undefined ||
    walls === undefined ||
    gates === undefined ||
    switches === undefined ||
    teleports === undefined ||
    breakables === undefined
    ? undefined
    : {
        id: raw.id,
        name: raw.name,
        width: raw.width,
        height: raw.height,
        teamCount: raw.teamCount,
        bounds,
        walls,
        gates,
        switches,
        teleports,
        breakables,
      };
}

const OUTSIDE_KINDS: readonly OutsideKind[] = ["cliff", "rock", "forest", "deep-water", "basalt"];

function parseBounds(value: unknown): MapBoundsDescriptor | undefined {
  const raw = fields(value);
  if (raw?.kind === "rect") {
    return { kind: "rect" };
  }
  if (raw?.kind !== "outline") {
    return undefined;
  }
  const outline = parseArray(raw.outline, MAX_WIRE_OUTLINE_POINTS, parseWholePoint);
  const outside = OUTSIDE_KINDS.find((kind) => kind === raw.outside);
  return outline === undefined || outline.length < 3 || outside === undefined
    ? undefined
    : { kind: "outline", outline, outside };
}

function parseGate(value: unknown): GateDescriptor | undefined {
  const raw = fields(value);
  const wall = raw === undefined ? undefined : parseWall(raw.wall);
  const opener = raw === undefined ? undefined : parseGateOpener(raw.opener);
  const blocks = raw?.blocks;
  return wall === undefined ||
    opener === undefined ||
    !(blocks === "all" || blocks === "bodies-and-shots")
    ? undefined
    : { wall, opener, blocks };
}

function parseBreakable(value: unknown): BreakableDescriptor | undefined {
  const raw = fields(value);
  const wall = raw === undefined ? undefined : parseWall(raw.wall);
  return raw !== undefined &&
    isString(raw.id) &&
    isLayer(raw.layer) &&
    wall !== undefined &&
    isNumber(raw.maxHealth) &&
    raw.maxHealth > 0
    ? { id: raw.id, layer: raw.layer, wall, maxHealth: raw.maxHealth }
    : undefined;
}

function parseGateOpener(value: unknown): GateOpenerDescriptor | undefined {
  const raw = fields(value);
  if (raw?.kind === "switch") {
    return { kind: "switch" };
  }
  const plate = raw?.kind === "plate" ? parsePoint(raw.plate) : undefined;
  return raw !== undefined &&
    plate !== undefined &&
    (raw.team === null || raw.team === 0 || raw.team === 1 || raw.team === 2)
    ? { kind: "plate", plate, team: raw.team }
    : undefined;
}

function parseSwitch(value: unknown): SwitchDescriptor | undefined {
  const raw = fields(value);
  const position = raw === undefined ? undefined : parsePoint(raw.position);
  return raw !== undefined &&
    isString(raw.id) &&
    Number.isInteger(raw.layer) &&
    isNumber(raw.layer) &&
    raw.layer >= 0 &&
    position !== undefined
    ? { id: raw.id, layer: raw.layer, position }
    : undefined;
}

function parseTeleport(value: unknown): TeleportDescriptor | undefined {
  const raw = fields(value);
  const from = raw === undefined ? undefined : fields(raw.from);
  const to = raw === undefined ? undefined : fields(raw.to);
  const area = from === undefined ? undefined : parseWall(from.area);
  const position = to === undefined ? undefined : parsePoint(to.position);
  return raw !== undefined &&
    isString(raw.id) &&
    from !== undefined &&
    isLayer(from.layer) &&
    area?.kind === "polygon" &&
    to !== undefined &&
    isLayer(to.layer) &&
    position !== undefined
    ? { id: raw.id, from: { layer: from.layer, area }, to: { layer: to.layer, position } }
    : undefined;
}

/** Whether `value` is a layer's index (ADR-0051). */
function isLayer(value: unknown): value is number {
  return isNumber(value) && Number.isInteger(value) && value >= 0;
}

function parseBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

/** A switch's state (#3025): up or not, or `null` while hidden (#4581). */
function parseLever(value: unknown): boolean | null | undefined {
  return value === null ? null : parseBoolean(value);
}

export function parsePeerWelcome(value: unknown): PeerWelcome | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.protocolVersion) ||
    !isString(raw.playerId) ||
    !isRejoinToken(raw.rejoinToken) ||
    !isNumber(raw.tickIntervalMs) ||
    raw.tickIntervalMs <= 0 ||
    !isNumber(raw.elapsedSeconds) ||
    raw.elapsedSeconds < 0 ||
    !isNumber(raw.timeLimitSeconds) ||
    raw.timeLimitSeconds <= 0
  ) {
    return undefined;
  }
  const map = parseMap(raw.map);
  return map === undefined
    ? undefined
    : {
        protocolVersion: raw.protocolVersion,
        playerId: raw.playerId,
        rejoinToken: raw.rejoinToken,
        tickIntervalMs: raw.tickIntervalMs,
        elapsedSeconds: raw.elapsedSeconds,
        timeLimitSeconds: raw.timeLimitSeconds,
        map,
      };
}

export function parsePeerObserving(value: unknown): PeerObserving | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.protocolVersion) ||
    !isNumber(raw.tickIntervalMs) ||
    raw.tickIntervalMs <= 0 ||
    !isNumber(raw.timeLimitSeconds) ||
    raw.timeLimitSeconds <= 0 ||
    !isNumber(raw.delaySeconds) ||
    raw.delaySeconds < 0
  ) {
    return undefined;
  }
  const map = parseMap(raw.map);
  return map === undefined
    ? undefined
    : {
        protocolVersion: raw.protocolVersion,
        tickIntervalMs: raw.tickIntervalMs,
        timeLimitSeconds: raw.timeLimitSeconds,
        delaySeconds: raw.delaySeconds,
        map,
      };
}

export function parsePeerRefuse(value: unknown): PeerRefuse | undefined {
  const raw = fields(value);
  return raw !== undefined && isOneOf(raw.reason, PEER_REFUSALS)
    ? { reason: raw.reason }
    : undefined;
}

type WireEnergy = Pick<WirePlayer, "energy" | "maxEnergy" | "overcast" | "energyPips">;

/** The four energy fields of a player: none for a foe (#5806), and a mix is malformed. */
function parseEnergy(raw: Fields): WireEnergy | undefined {
  const { energy, maxEnergy, overcast, energyPips } = raw;
  if ([energy, maxEnergy, overcast, energyPips].every((field) => field === undefined)) {
    return {};
  }
  return isNumber(energy) && isNumber(maxEnergy) && isNumber(overcast) && isPips(energyPips)
    ? { energy, maxEnergy, overcast, energyPips }
    : undefined;
}

function parsePlayer(value: unknown): WirePlayer | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.id) ||
    !isNumber(raw.x) ||
    !isNumber(raw.y) ||
    !isNumber(raw.facing) ||
    !isWireLayer(raw.layer) ||
    !isNullableString(raw.targetId) ||
    !isNullableString(raw.attackTargetId) ||
    typeof raw.walking !== "boolean" ||
    !isNumber(raw.health) ||
    !isNumber(raw.maxHealth) ||
    !isMorale(raw.morale) ||
    !isNumber(raw.armor) ||
    !isNullableString(raw.weaponId) ||
    !isNullableString(raw.offhandId) ||
    typeof raw.dead !== "boolean" ||
    typeof raw.corpseExploited !== "boolean" ||
    // Only a corpse can have been exploited: malformed, not old.
    (raw.corpseExploited && !raw.dead) ||
    !isNullableString(raw.castingSkillId) ||
    !isNumber(raw.castRemaining) ||
    !isNumber(raw.castTotal) ||
    !isNumber(raw.swingElapsed) ||
    !isNumber(raw.swingTotal) ||
    !isNumber(raw.knockdownRemaining) ||
    !isNumber(raw.invulnerableSeconds) ||
    !isNumber(raw.teleportReadyAt) ||
    !isPips(raw.healthPips)
  ) {
    return undefined;
  }
  const energy = parseEnergy(raw);
  const statuses = parseArray(raw.statuses, MAX_WIRE_STATUSES, parseStatus);
  return energy === undefined || statuses === undefined
    ? undefined
    : {
        id: raw.id,
        x: raw.x,
        y: raw.y,
        facing: raw.facing,
        layer: raw.layer,
        targetId: raw.targetId,
        attackTargetId: raw.attackTargetId,
        walking: raw.walking,
        health: raw.health,
        maxHealth: raw.maxHealth,
        ...energy,
        morale: raw.morale,
        armor: raw.armor,
        weaponId: raw.weaponId,
        offhandId: raw.offhandId,
        dead: raw.dead,
        corpseExploited: raw.corpseExploited,
        castingSkillId: raw.castingSkillId,
        castRemaining: raw.castRemaining,
        castTotal: raw.castTotal,
        swingElapsed: raw.swingElapsed,
        swingTotal: raw.swingTotal,
        knockdownRemaining: raw.knockdownRemaining,
        invulnerableSeconds: raw.invulnerableSeconds,
        teleportReadyAt: raw.teleportReadyAt,
        healthPips: raw.healthPips,
        statuses,
      };
}

function parseRosterEntry(value: unknown): WireRosterEntry | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.id) ||
    !isString(raw.name) ||
    !isNullableString(raw.guildTag) ||
    !isHeroRank(raw.heroRank) ||
    !isBodyTeam(raw.team) ||
    !isNullableString(raw.primaryProfession) ||
    !isNullableString(raw.secondaryProfession) ||
    typeof raw.bot !== "boolean" ||
    !isNullableSignet(raw.signet)
  ) {
    return undefined;
  }
  const creature = raw.creature === null ? null : parseCreature(raw.creature);
  return creature === undefined
    ? undefined
    : {
        id: raw.id,
        name: raw.name,
        guildTag: raw.guildTag,
        heroRank: raw.heroRank,
        team: raw.team,
        primaryProfession: raw.primaryProfession,
        secondaryProfession: raw.secondaryProfession,
        creature,
        bot: raw.bot,
        signet: raw.signet,
      };
}

/** A player whom nothing is wrong with, so `parsePlayer` judges a change by the fields it has. Dead, as only a corpse is exploited. */
const UNCHANGED: Omit<WirePlayer, "id"> = {
  x: 0,
  y: 0,
  facing: 0,
  layer: 0,
  targetId: null,
  attackTargetId: null,
  walking: false,
  health: 0,
  maxHealth: 0,
  energy: 0,
  maxEnergy: 0,
  overcast: 0,
  morale: 0,
  armor: 0,
  weaponId: null,
  offhandId: null,
  dead: true,
  corpseExploited: false,
  castingSkillId: null,
  castRemaining: 0,
  castTotal: 0,
  knockdownRemaining: 0,
  invulnerableSeconds: 0,
  teleportReadyAt: 0,
  healthPips: 0,
  energyPips: 0,
  swingElapsed: 0,
  swingTotal: 0,
  statuses: [],
};

function parsePlayerPatch(value: unknown): WirePlayerPatch | undefined {
  const raw = fields(value);
  const player = raw === undefined ? undefined : parsePlayer({ ...UNCHANGED, ...raw });
  if (
    raw === undefined ||
    player === undefined ||
    !Object.keys(raw).every((field) => Object.hasOwn(player, field))
  ) {
    return undefined;
  }
  const sent = Object.entries(player).filter(([field]) => Object.hasOwn(raw, field));
  return { ...(Object.fromEntries(sent) as Partial<WirePlayer>), id: player.id };
}

/** A part of the roster of a match of `teamCount` teams (#2682): a body on any other team is refused. */
export function parseWireRosterPart(
  value: unknown,
  teamCount: WireTeamCount,
): WireRosterPart | undefined {
  const raw = fields(value);
  const entries =
    raw === undefined ? undefined : parseArray(raw.entries, MAX_WIRE_ACTORS, parseRosterEntry);
  return raw === undefined ||
    entries === undefined ||
    !entries.every(({ team }) => team === MASTERLESS_WIRE_TEAM || team < teamCount) ||
    !isCount(raw.tick) ||
    !isCount(raw.parts) ||
    raw.parts < 1 ||
    raw.parts > MAX_ROSTER_PARTS ||
    !isCount(raw.part) ||
    raw.part >= raw.parts
    ? undefined
    : { tick: raw.tick, entries, part: raw.part, parts: raw.parts };
}

function parseCreature(value: unknown): WireCreature | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !(raw.ownerId === null || isString(raw.ownerId)) ||
    !isOneOf(raw.kind, CREATURE_KINDS) ||
    !isOneOf(raw.look, CREATURE_LOOKS) ||
    !(raw.mode === null || isOneOf(raw.mode, COMPANION_MODES)) ||
    !(raw.leaderId === null || isString(raw.leaderId)) ||
    !(raw.auraRadius === null || isCount(raw.auraRadius)) ||
    !isNullableString(raw.skillId)
  ) {
    return undefined;
  }
  const armedAttack = raw.armedAttack === null ? null : parseArmedAttack(raw.armedAttack);
  return armedAttack === undefined
    ? undefined
    : {
        ownerId: raw.ownerId,
        kind: raw.kind,
        look: raw.look,
        mode: raw.mode,
        armedAttack,
        leaderId: raw.leaderId,
        auraRadius: raw.auraRadius,
        skillId: raw.skillId,
      };
}

function parseArmedAttack(value: unknown): WireArmedAttack | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.skillId) && isNumber(raw.endsAt)
    ? { skillId: raw.skillId, endsAt: raw.endsAt }
    : undefined;
}

function parseProjectile(value: unknown): WireProjectile | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isCount(raw.id) ||
    !isString(raw.attackerId) ||
    !isNullableString(raw.skillId) ||
    !isNullableString(raw.attackSkillId) ||
    !isCount(raw.fromLayer) ||
    !isCount(raw.toLayer) ||
    !isNumber(raw.launchedAt) ||
    !isNumber(raw.flightSeconds) ||
    raw.flightSeconds <= 0
  ) {
    return undefined;
  }
  const from = parsePoint(raw.from);
  const to = parsePoint(raw.to);
  return from === undefined || to === undefined
    ? undefined
    : {
        id: raw.id,
        attackerId: raw.attackerId,
        skillId: raw.skillId,
        attackSkillId: raw.attackSkillId,
        from,
        to,
        fromLayer: raw.fromLayer,
        toLayer: raw.toLayer,
        launchedAt: raw.launchedAt,
        flightSeconds: raw.flightSeconds,
      };
}

function parseGroundEffect(value: unknown): WireGroundEffect | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isCount(raw.id) &&
    isString(raw.skillId) &&
    isTeam(raw.team) &&
    isNumber(raw.x) &&
    isNumber(raw.y) &&
    isWireLayer(raw.layer) &&
    isNumber(raw.radius) &&
    raw.radius > 0 &&
    raw.radius <= MAX_WIRE_RADIUS &&
    isNumber(raw.endsAt) &&
    isNumber(raw.durationSeconds) &&
    raw.durationSeconds > 0
    ? {
        id: raw.id,
        skillId: raw.skillId,
        team: raw.team,
        x: raw.x,
        y: raw.y,
        layer: raw.layer,
        radius: raw.radius,
        endsAt: raw.endsAt,
        durationSeconds: raw.durationSeconds,
      }
    : undefined;
}

/** A part of a match of `teamCount` teams (#2682): any other team, or a score for another count, is refused. */
export function parseWireSnapshotPart(
  value: unknown,
  teamCount: WireTeamCount,
): WireSnapshotPart | undefined {
  const raw = fields(value);
  const snapshot = raw === undefined ? undefined : parseSnapshot(raw);
  const patches =
    raw === undefined ? undefined : parseArray(raw.patches, MAX_WIRE_ACTORS, parsePlayerPatch);
  const gone = raw === undefined ? undefined : parseArray(raw.gone, MAX_WIRE_ACTORS, parseString);
  return raw === undefined ||
    snapshot === undefined ||
    patches === undefined ||
    gone === undefined ||
    !snapshotTeamsWithin(snapshot, teamCount) ||
    !isCount(raw.parts) ||
    raw.parts < 1 ||
    raw.parts > MAX_SNAPSHOT_PARTS ||
    !isCount(raw.part) ||
    raw.part >= raw.parts ||
    !(raw.since === null || (isCount(raw.since) && raw.since < snapshot.tick)) ||
    // A keyframe is from nothing, so nobody changed or is gone since.
    (raw.since === null && patches.length + gone.length > 0)
    ? undefined
    : { ...snapshot, part: raw.part, parts: raw.parts, since: raw.since, patches, gone };
}

function parsePreMatch(value: unknown): WirePreMatch | undefined {
  const raw = fields(value);
  if (raw === undefined) {
    return undefined;
  }
  const { joined, expected, secondsLeft } = raw;
  const spawns = parseArray(raw.spawns, MAX_WIRE_ACTORS, parseSpawn);
  return isCount(joined) &&
    isCount(expected) &&
    joined <= expected &&
    (secondsLeft === null || isCount(secondsLeft)) &&
    spawns !== undefined
    ? { joined, expected, secondsLeft, spawns }
    : undefined;
}

function parseSpawn(value: unknown): WireSpawn | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.id) &&
    isNumber(raw.x) &&
    isNumber(raw.y) &&
    isLayer(raw.layer)
    ? { id: raw.id, x: raw.x, y: raw.y, layer: raw.layer }
    : undefined;
}

function parseSnapshot(raw: Fields): WireSnapshot | undefined {
  const score = parseArray(raw.score, MAX_WIRE_TEAMS, parseScore);
  if (
    !isCount(raw.tick) ||
    !isNumber(raw.elapsedSeconds) ||
    score === undefined ||
    !isOneOf(raw.phase, WIRE_MATCH_PHASES) ||
    !(raw.winningTeam === null || isTeam(raw.winningTeam)) ||
    !(raw.endReason === null || isOneOf(raw.endReason, END_REASONS))
  ) {
    return undefined;
  }
  const players = parseArray(raw.players, MAX_WIRE_ACTORS, parsePlayer);
  const projectiles = parseArray(raw.projectiles, MAX_WIRE_PROJECTILES, parseProjectile);
  const groundEffects = parseArray(raw.groundEffects, MAX_WIRE_GROUND_EFFECTS, parseGroundEffect);
  const flags = parseArray(raw.flags, MAX_WIRE_TEAMS, parseCarried(FLAG_PLACES));
  const stand = raw.stand === null ? null : parseStand(raw.stand);
  const aggression = parseArray(raw.aggression, MAX_WIRE_TEAMS, parseScore);
  const relics = parseArray(raw.relics, MAX_WIRE_TEAMS, parseCarried(RELIC_PLACES));
  const altar = raw.altar === null ? null : parsePoint(raw.altar);
  const gates = parseArray(raw.gates, MAX_WIRE_TOGGLES, parseBoolean);
  const switches = parseArray(raw.switches, MAX_WIRE_SWITCHES, parseLever);
  const teleports = parseArray(raw.teleports, MAX_WIRE_TELEPORTS, parseBoolean);
  const breakables = parseArray(raw.breakables, MAX_WIRE_BREAKABLES, parseHealth);
  const decks = parseArray(raw.decks, MAX_WIRE_TOGGLES, parseDeck);
  const lifts = parseArray(raw.lifts, MAX_WIRE_TOGGLES, parseLift);
  const capturePoints = parseArray(raw.capturePoints, MAX_WIRE_CAPTURE_POINTS, parseCapturePoint);
  const preMatch = raw.preMatch === null ? null : parsePreMatch(raw.preMatch);
  const { altarHolder, altarHeldSeconds } = raw;
  return !(altarHolder === null || isTeam(altarHolder)) ||
    !isNumber(altarHeldSeconds) ||
    altarHeldSeconds < 0 ||
    players === undefined ||
    projectiles === undefined ||
    groundEffects === undefined ||
    flags === undefined ||
    stand === undefined ||
    aggression === undefined ||
    relics === undefined ||
    altar === undefined ||
    capturePoints === undefined ||
    preMatch === undefined ||
    gates === undefined ||
    switches === undefined ||
    teleports === undefined ||
    breakables === undefined ||
    decks === undefined ||
    lifts === undefined
    ? undefined
    : {
        tick: raw.tick,
        elapsedSeconds: raw.elapsedSeconds,
        score,
        phase: raw.phase,
        preMatch,
        winningTeam: raw.winningTeam,
        endReason: raw.endReason,
        players,
        projectiles,
        groundEffects,
        flags,
        stand,
        aggression,
        relics,
        altar,
        altarHolder,
        altarHeldSeconds,
        capturePoints,
        gates,
        switches,
        teleports,
        breakables,
        decks,
        lifts,
      };
}

/** A breakable wall's health (#3031): a whole number, 0 once it has crumbled. */
function parseHealth(value: unknown): number | undefined {
  return isNumber(value) && Number.isInteger(value) && value >= 0 ? value : undefined;
}

/**
 * Whether `snapshot` scores each of `teamCount` teams (#2682), has at
 * most a flag, a relic and an aggression a team, and names no other team.
 */
function snapshotTeamsWithin(snapshot: WireSnapshot, teamCount: WireTeamCount): boolean {
  const teams = [
    snapshot.winningTeam,
    snapshot.altarHolder,
    snapshot.stand?.holder ?? null,
    ...snapshot.groundEffects.map(({ team }) => team),
    ...snapshot.flags.map(({ team }) => team),
    ...snapshot.relics.map(({ team }) => team),
    ...snapshot.capturePoints.flatMap(({ owner, capturer, contested }) => [
      owner,
      capturer,
      ...contested,
    ]),
  ];
  return (
    snapshot.score.length === teamCount &&
    snapshot.aggression.length <= teamCount &&
    snapshot.flags.length <= teamCount &&
    snapshot.relics.length <= teamCount &&
    teams.every((team) => team === null || team < teamCount)
  );
}

function parseDeck(value: unknown): WireDeck | undefined {
  const raw = fields(value);
  const cracks = raw === undefined ? undefined : parseHealth(raw.cracks);
  return raw !== undefined &&
    typeof raw.up === "boolean" &&
    cracks !== undefined &&
    cracks <= MAX_WIRE_CRACKS
    ? { up: raw.up, cracks }
    : undefined;
}

function parseLift(value: unknown): WireLift | undefined {
  const raw = fields(value);
  const phase = WIRE_LIFT_PHASES.find((each) => each === raw?.phase);
  return raw !== undefined &&
    phase !== undefined &&
    isNumber(raw.progress) &&
    raw.progress >= 0 &&
    raw.progress <= 1
    ? { phase, progress: raw.progress }
    : undefined;
}

function parseCapturePoint(value: unknown): WireCapturePoint | undefined {
  const raw = fields(value);
  const contested =
    raw === undefined
      ? undefined
      : parseArray(raw.contested, 3, (team) => (isTeam(team) ? team : undefined));
  return raw !== undefined &&
    contested !== undefined &&
    isNumber(raw.x) &&
    isNumber(raw.y) &&
    isWireLayer(raw.layer) &&
    (raw.owner === null || isTeam(raw.owner)) &&
    (raw.capturer === null || isTeam(raw.capturer)) &&
    isNumber(raw.progress) &&
    raw.progress >= 0 &&
    raw.progress <= 1
    ? {
        x: raw.x,
        y: raw.y,
        layer: raw.layer,
        owner: raw.owner,
        capturer: raw.capturer,
        progress: raw.progress,
        contested,
      }
    : undefined;
}

/**
 * A parser of bundles in one of `places`, a flag's or a relic's: whose
 * fields say what its place has, and nothing else (#1225, #1374).
 */
function parseCarried<Place extends string>(
  places: readonly Place[],
): (value: unknown) => WireCarried<Place> | undefined {
  return (value) => {
    const raw = fields(value);
    return raw === undefined || !isTeam(raw.team) || !isOneOf(raw.place, places)
      ? undefined
      : carriedFields(raw.team, raw.place, raw);
  };
}

/** A bundle's carrier and spot, as its `place` has them. */
function carriedFields<Place extends string>(
  team: WireTeam,
  place: Place,
  raw: Fields,
): WireCarried<Place> | undefined {
  const { carrierId, x, y, layer } = raw;
  const kind: string = place;
  const carrier = kind === "carried" ? (isString(carrierId) ? carrierId : undefined) : null;
  const spot =
    kind === "ground"
      ? isNumber(x) && isNumber(y) && isWireLayer(layer)
        ? { x, y, layer }
        : undefined
      : x === null && y === null && layer === null
        ? { x: null, y: null, layer: null }
        : undefined;
  return carrier === undefined || (carrier === null && carrierId !== null) || spot === undefined
    ? undefined
    : { team, place, carrierId: carrier, ...spot };
}

function parseStand(value: unknown): WireStand | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    (raw.holder === null || isTeam(raw.holder)) &&
    isNumber(raw.heldSeconds) &&
    raw.heldSeconds >= 0
    ? { holder: raw.holder, heldSeconds: raw.heldSeconds }
    : undefined;
}

function parseScore(value: unknown): number | undefined {
  return isCount(value) ? value : undefined;
}

function parseCombatEvent(value: unknown): WireCombatEvent | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.kind) &&
    isNullableString(raw.targetId) &&
    (raw.amount === null || isNumber(raw.amount)) &&
    isNullableString(raw.skillId) &&
    isNullableString(raw.statusId) &&
    (raw.durationSeconds === null || isNumber(raw.durationSeconds)) &&
    (raw.crit === null || typeof raw.crit === "boolean") &&
    isNullableString(raw.fromId) &&
    (raw.energy === null || isNumber(raw.energy))
    ? {
        kind: raw.kind,
        targetId: raw.targetId,
        amount: raw.amount,
        skillId: raw.skillId,
        statusId: raw.statusId,
        durationSeconds: raw.durationSeconds,
        crit: raw.crit,
        fromId: raw.fromId,
        energy: raw.energy,
      }
    : undefined;
}

function parseArea(value: unknown): WireCombat["area"] | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined &&
    isNumber(raw.x) &&
    isNumber(raw.y) &&
    isNumber(raw.radius) &&
    raw.radius > 0 &&
    raw.radius <= MAX_WIRE_RADIUS
    ? { x: raw.x, y: raw.y, radius: raw.radius }
    : undefined;
}

function parseWireCombat(value: unknown): WireCombat | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    !isString(raw.casterId) ||
    !isOneOf(raw.cause, [
      "skill",
      "weapon",
      "degeneration",
      "attribute",
      "beacon",
      "zone",
    ] as const) ||
    !isString(raw.skillId) ||
    !isString(raw.weaponId) ||
    !isString(raw.attributeId) ||
    (raw.cause === "attribute") !== (raw.attributeId !== "") ||
    typeof raw.doubleStrike !== "boolean" ||
    (raw.doubleStrike && raw.cause !== "weapon")
  ) {
    return undefined;
  }
  const area = parseArea(raw.area);
  const events = parseArray(raw.events, MAX_WIRE_EVENTS, parseCombatEvent);
  return area === undefined || events === undefined
    ? undefined
    : {
        casterId: raw.casterId,
        cause: raw.cause,
        skillId: raw.skillId,
        weaponId: raw.weaponId,
        attributeId: raw.attributeId,
        area,
        doubleStrike: raw.doubleStrike,
        events,
      };
}

/** The `"combat"` channel: one tick's entries, in log order. */
export function parseWireCombatBatch(value: unknown): WireCombatBatch | undefined {
  return parseArray(value, MAX_WIRE_COMBATS, parseWireCombat);
}

function parseSlot(value: unknown): SkillBarSlot | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.id) &&
    isString(raw.name) &&
    isNumber(raw.energyCost) &&
    isNumber(raw.adrenalineCost) &&
    isNumber(raw.activationSeconds) &&
    isNumber(raw.rechargeSeconds) &&
    ((raw.copyEndsAt === null && raw.copySeconds === null) ||
      (isNumber(raw.copyEndsAt) && isNumber(raw.copySeconds) && raw.copySeconds > 0))
    ? {
        id: raw.id,
        name: raw.name,
        energyCost: raw.energyCost,
        adrenalineCost: raw.adrenalineCost,
        activationSeconds: raw.activationSeconds,
        rechargeSeconds: raw.rechargeSeconds,
        copyEndsAt: raw.copyEndsAt,
        copySeconds: raw.copySeconds,
      }
    : undefined;
}

/** An attribute id, `<profession>.<attribute>`: never `__proto__` or the like. */
const ATTRIBUTE_ID = /^[a-z]+\.[a-z-]+$/;

function parseRanks(value: unknown): Record<string, number> | undefined {
  const raw = fields(value);
  if (raw === undefined) {
    return undefined;
  }
  const entries = Object.entries(raw);
  if (entries.length > MAX_WIRE_RANKS) {
    return undefined;
  }
  const ranks: Record<string, number> = {};
  for (const [attributeId, rank] of entries) {
    if (!isString(attributeId) || !ATTRIBUTE_ID.test(attributeId)) {
      return undefined;
    }
    if (!isCount(rank) || rank > MAX_WIRE_RANK) {
      return undefined;
    }
    ranks[attributeId] = rank;
  }
  return ranks;
}

export function parseWireSkillBar(value: unknown): WireSkillBar | undefined {
  const raw = fields(value);
  const slots = parseArray(raw?.slots, MAX_WIRE_SLOTS, parseSlot);
  const ranks = parseRanks(raw?.ranks);
  return slots === undefined || ranks === undefined ? undefined : { slots, ranks };
}

/**
 * Exactly four sets, set 1 carried, and `active` and `pending` each naming
 * a carried set.
 */
export function parseWireWeaponSets(value: unknown): WireWeaponSets | undefined {
  const raw = fields(value);
  const sets = parseArray(raw?.sets, WEAPON_SET_COUNT, parseWeaponSetOrEmpty);
  if (raw === undefined || sets?.length !== WEAPON_SET_COUNT) {
    return undefined;
  }
  const carried = (index: unknown): index is 0 | 1 | 2 | 3 =>
    (index === 0 || index === 1 || index === 2 || index === 3) && sets[index] !== null;
  const { active, pending } = raw;
  return carried(0) && carried(active) && (pending === null || carried(pending))
    ? { sets, active, pending }
    : undefined;
}

const WEAPON_SET_COUNT = 4;

function parseWeaponSetOrEmpty(value: unknown): WireWeaponSet | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined && isString(raw.weaponId) && isNullableString(raw.offhandId)
    ? { weaponId: raw.weaponId, offhandId: raw.offhandId }
    : undefined;
}

function parseSummaryRow(value: unknown): WireSummaryRow | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.id) &&
    typeof raw.name === "string" &&
    isNullableString(raw.guildTag) &&
    isHeroRank(raw.heroRank) &&
    isTeam(raw.team) &&
    isNullableSignet(raw.signet) &&
    isCount(raw.damage) &&
    isCount(raw.healing) &&
    isCount(raw.taken) &&
    isCount(raw.kills) &&
    isCount(raw.deaths) &&
    isCount(raw.interrupts)
    ? {
        id: raw.id,
        name: raw.name.slice(0, MAX_WIRE_TEXT),
        guildTag: raw.guildTag,
        heroRank: raw.heroRank,
        team: raw.team,
        signet: raw.signet,
        damage: raw.damage,
        healing: raw.healing,
        taken: raw.taken,
        kills: raw.kills,
        deaths: raw.deaths,
        interrupts: raw.interrupts,
      }
    : undefined;
}

/**
 * A record's seat as the host sent it, shape only: `game-session`'s
 * `validateMatchRecord` holds a published one to the game's rules.
 */
function parseRecordPlayer(value: unknown): MatchRecordPlayer | undefined {
  const raw = fields(value);
  const pubkey = raw?.pubkey;
  return raw !== undefined &&
    typeof raw.name === "string" &&
    raw.name.length <= MAX_WIRE_TEXT &&
    isNullableString(raw.guildTag) &&
    typeof raw.bot === "boolean" &&
    (pubkey === null || isTicketId(pubkey)) &&
    // A bot has no key; a human the host knows no key of has none either.
    (pubkey === null || !raw.bot) &&
    typeof raw.template === "string" &&
    raw.template.length <= MAX_TEMPLATE_LENGTH
    ? {
        name: raw.name,
        guildTag: raw.guildTag,
        bot: raw.bot,
        pubkey,
        template: raw.template,
      }
    : undefined;
}

function parseRecordTeam(value: unknown): MatchRecordTeam | undefined {
  const players = parseArray(fields(value)?.players, MAX_LOBBY_PLAYERS, parseRecordPlayer);
  return players === undefined ? undefined : { players };
}

/** The end of a match of `teamCount` teams (#2682): any other team is refused. */
export function parseWireEnded(value: unknown, teamCount: WireTeamCount): WireEnded | undefined {
  const raw = fields(value);
  const summary = parseArray(raw?.summary, MAX_LOBBY_PLAYERS, parseSummaryRow);
  const teams = parseArray(raw?.teams, teamCount, parseRecordTeam);
  return raw !== undefined &&
    teams?.length === teamCount &&
    (raw.winningTeam === null || (isTeam(raw.winningTeam) && raw.winningTeam < teamCount)) &&
    isOneOf(raw.endReason, [...END_REASONS, "host-left"] as const) &&
    summary?.every(({ team }) => team < teamCount) === true &&
    (raw.clearSeconds === null || (isNumber(raw.clearSeconds) && raw.clearSeconds >= 0))
    ? {
        winningTeam: raw.winningTeam,
        endReason: raw.endReason,
        summary,
        clearSeconds: raw.clearSeconds,
        teams,
      }
    : undefined;
}

function isPercent(value: unknown): value is number {
  return isCount(value) && value <= 100;
}

function parseChartSeries(
  value: unknown,
  roster: ReadonlySet<string>,
): WireChartSeries | undefined {
  const raw = fields(value);
  if (raw === undefined || !isString(raw.id) || !roster.has(raw.id)) {
    return undefined;
  }
  const counts = (series: unknown): number[] | undefined =>
    parseArray(series, MAX_CHART_SAMPLES, (item) => (isCount(item) ? item : undefined));
  const percents = (series: unknown): number[] | undefined =>
    parseArray(series, MAX_CHART_SAMPLES, (item) => (isPercent(item) ? item : undefined));
  const dealt = counts(raw.dealt);
  const taken = counts(raw.taken);
  const healed = counts(raw.healed);
  const health = percents(raw.health);
  const energy = percents(raw.energy);
  return dealt !== undefined &&
    taken !== undefined &&
    healed !== undefined &&
    health !== undefined &&
    energy !== undefined
    ? { id: raw.id, dealt, taken, healed, health, energy }
    : undefined;
}

function parseChartEvent(
  value: unknown,
  roster: ReadonlySet<string>,
  teamCount: WireTeamCount,
): WireChartEvent | undefined {
  const raw = fields(value);
  if (raw === undefined || !isCount(raw.t)) {
    return undefined;
  }
  const t = raw.t;
  const member = (id: unknown): id is string => isString(id) && roster.has(id);
  switch (raw.kind) {
    case "death":
      return member(raw.id) && (raw.by === null || member(raw.by))
        ? { t, kind: "death", id: raw.id, by: raw.by }
        : undefined;
    case "resurrected":
      return member(raw.id) ? { t, kind: "resurrected", id: raw.id } : undefined;
    case "interrupt":
      return member(raw.by) && member(raw.id) && isString(raw.skillId)
        ? { t, kind: "interrupt", by: raw.by, id: raw.id, skillId: raw.skillId }
        : undefined;
    case "objective":
      return isTeam(raw.team) && raw.team < teamCount && isOneOf(raw.what, CHART_OBJECTIVES)
        ? { t, kind: "objective", team: raw.team, what: raw.what }
        : undefined;
    default:
      return undefined;
  }
}

/** A chart's period, drop count, series and events (#3564), between the ids of `roster`. */
function parseChartBody(
  raw: Fields,
  roster: ReadonlySet<string>,
  teamCount: WireTeamCount,
): WireMatchChart | undefined {
  if (!isCount(raw.period) || raw.period < 1 || !isCount(raw.dropped)) {
    return undefined;
  }
  const players = parseArray(raw.players, roster.size, (item) => parseChartSeries(item, roster));
  const events = parseArray(raw.events, MAX_CHART_EVENTS, (item) =>
    parseChartEvent(item, roster, teamCount),
  );
  return players !== undefined && events !== undefined
    ? { period: raw.period, players, events, dropped: raw.dropped }
    : undefined;
}

/**
 * Whether `chart` holds together as a whole one: at most
 * `MAX_CHART_EVENTS`, no player twice, every series the same length.
 */
function wholeChart(chart: WireMatchChart): boolean {
  const length = chart.players[0]?.dealt.length ?? 0;
  return (
    chart.events.length <= MAX_CHART_EVENTS &&
    new Set(chart.players.map(({ id }) => id)).size === chart.players.length &&
    chart.players.every((series) =>
      [series.dealt, series.taken, series.healed, series.health, series.energy].every(
        (samples) => samples.length === length,
      ),
    )
  );
}

/**
 * One part of a match's charts (#3564), between the ids of `roster`, its
 * summary's. `joinMatchChart` checks the parts against each other.
 */
export function parseWireMatchChartPart(
  value: unknown,
  roster: ReadonlySet<string>,
  teamCount: WireTeamCount,
): WireMatchChartPart | undefined {
  const raw = fields(value);
  if (raw === undefined || !isCount(raw.parts) || raw.parts < 1 || raw.parts > MAX_CHART_PARTS) {
    return undefined;
  }
  const body = parseChartBody(raw, roster, teamCount);
  return body !== undefined ? { ...body, parts: raw.parts } : undefined;
}

/**
 * A whole chart as `joinMatchChart` made it (#3848), kept with a match
 * in the browser's history: its parts' checks, and the whole one's.
 */
export function parseWireMatchChart(
  value: unknown,
  roster: ReadonlySet<string>,
  teamCount: WireTeamCount,
): WireMatchChart | undefined {
  const raw = fields(value);
  const chart = raw === undefined ? undefined : parseChartBody(raw, roster, teamCount);
  return chart !== undefined && wholeChart(chart) ? chart : undefined;
}

/**
 * The whole chart, once every one of its parts has come: `undefined`
 * while one is missing, and for parts that disagree, name a player twice,
 * hold series of different lengths or more than `MAX_CHART_EVENTS`.
 */
export function joinMatchChart(parts: readonly WireMatchChartPart[]): WireMatchChart | undefined {
  const first = parts[0];
  if (
    parts.length !== first?.parts ||
    parts.some(
      (part) =>
        part.parts !== first.parts ||
        part.period !== first.period ||
        part.dropped !== first.dropped,
    )
  ) {
    return undefined;
  }
  const chart: WireMatchChart = {
    period: first.period,
    players: parts.flatMap((part) => part.players),
    events: parts.flatMap((part) => part.events),
    dropped: first.dropped,
  };
  return wholeChart(chart) ? chart : undefined;
}

/** The `"refused"` channel: a `CastRefusedMessage`, to the caster alone. */
export function parseCastRefused(value: unknown): CastRefusedMessage | undefined {
  const raw = fields(value);
  if (raw?.kind === "skill") {
    return isSlot(raw.slot) && isString(raw.skillId) && isString(raw.reason)
      ? { kind: "skill", slot: raw.slot, skillId: raw.skillId, reason: raw.reason }
      : undefined;
  }
  if (raw?.kind === "attack") {
    return isString(raw.reason) ? { kind: "attack", reason: raw.reason } : undefined;
  }
  return undefined;
}

function parseRechargeSlot(value: unknown): RechargeSlot | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isSlot(raw.slot) &&
    isNumber(raw.remainingSeconds) &&
    isNumber(raw.totalSeconds)
    ? { slot: raw.slot, remainingSeconds: raw.remainingSeconds, totalSeconds: raw.totalSeconds }
    : undefined;
}

/** The `"recharge"` channel: a `RechargeMessage`, to one player alone (#152). */
export function parseRecharge(value: unknown): RechargeMessage | undefined {
  const raw = fields(value);
  const slots = parseArray(raw?.slots, MAX_WIRE_SLOTS, parseRechargeSlot);
  const spent = parseArray(raw?.spent, MAX_WIRE_SLOTS, (slot) => (isSlot(slot) ? slot : undefined));
  const queued = raw?.queued;
  return slots === undefined || spent === undefined || !(queued === null || isSlot(queued))
    ? undefined
    : { slots, spent, queued };
}

/** The `"adrenaline"` channel: an `AdrenalineMessage`, to one player alone (#463). */
export function parseAdrenaline(value: unknown): AdrenalineMessage | undefined {
  const raw = fields(value);
  const slots = parseArray(raw?.slots, MAX_WIRE_SLOTS, (slot) =>
    isNumber(slot) && slot >= 0 ? slot : undefined,
  );
  const lossInSeconds = raw?.lossInSeconds;
  if (
    slots === undefined ||
    !(lossInSeconds === null || (isNumber(lossInSeconds) && lossInSeconds >= 0))
  ) {
    return undefined;
  }
  return { slots, lossInSeconds };
}

function parseChainMark(value: unknown): WireChainMark | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.targetId) &&
    isOneOf(raw.role, CHAIN_ROLES) &&
    isNumber(raw.remainingSeconds) &&
    raw.remainingSeconds >= 0
    ? { targetId: raw.targetId, role: raw.role, remainingSeconds: raw.remainingSeconds }
    : undefined;
}

/**
 * The `"chain"` channel: a `ChainMarksMessage`, to one player alone
 * (#916). At most one mark per other player in the lobby.
 */
export function parseChainMarks(value: unknown): ChainMarksMessage | undefined {
  const marks = parseArray(fields(value)?.marks, MAX_LOBBY_PLAYERS, parseChainMark);
  return marks === undefined ? undefined : { marks };
}

/**
 * A lobby character, its professions only (#2683); `null` is a starter
 * build, a missing one or one with any other field is malformed.
 */
function parseLobbyCharacter(value: unknown): WireLobbyCharacter | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined &&
    Object.keys(raw).length === 2 &&
    isString(raw.primary) &&
    isNullableString(raw.secondary)
    ? { primary: raw.primary, secondary: raw.secondary }
    : undefined;
}

const TICKET_ID = HEX_32_BYTES;
const TICKET_SIG = HEX_64_BYTES;

export function isTicketId(value: unknown): value is string {
  return typeof value === "string" && TICKET_ID.test(value);
}

function isTicketSig(value: unknown): value is string {
  return typeof value === "string" && TICKET_SIG.test(value);
}

/** An admission; `null` is none, a malformed one is `undefined`. */
function parseAdmission(value: unknown): WireAdmission | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined && isTicketId(raw.seatKey) && isTicketSig(raw.admissionSig)
    ? { seatKey: raw.seatKey, admissionSig: raw.admissionSig }
    : undefined;
}

/** A join's ranked seat; `null` is none, a malformed one is `undefined`. */
function parseRankedJoin(value: unknown): WireRankedJoin | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.characterId) &&
    raw.characterId.length > 0 &&
    isTicketId(raw.prev)
    ? { characterId: raw.characterId, prev: raw.prev }
    : undefined;
}

/** The `"lobby-join"` channel. */
export function parsePeerLobbyJoin(value: unknown): PeerLobbyJoin | undefined {
  const raw = fields(value);
  const guildTag = parseRawGuildTag(raw?.guildTag);
  const admission = parseAdmission(raw?.admission);
  const ranked = parseRankedJoin(raw?.ranked);
  const cosmetics = parseWireCosmetics(raw?.cosmetics);
  if (
    raw === undefined ||
    !isString(raw.protocolVersion) ||
    typeof raw.name !== "string" ||
    guildTag === undefined ||
    !isHeroRank(raw.heroRank) ||
    admission === undefined ||
    (raw.rejoinToken !== null && !isRejoinToken(raw.rejoinToken)) ||
    (raw.relayPub !== null && !isRelayPub(raw.relayPub)) ||
    !isTicketId(raw.playerPubkey) ||
    !isMorale(raw.ascentMorale) ||
    ranked === undefined ||
    cosmetics === undefined
  ) {
    return undefined;
  }
  return {
    protocolVersion: raw.protocolVersion,
    name: raw.name.slice(0, MAX_WIRE_TEXT),
    guildTag,
    heroRank: raw.heroRank,
    // As the hello's.
    guildCape: parseWireCape(raw.guildCape) ?? null,
    admission,
    rejoinToken: raw.rejoinToken,
    relayPub: raw.relayPub,
    playerPubkey: raw.playerPubkey,
    ascentMorale: raw.ascentMorale,
    ranked,
    cosmetics,
  };
}

/** The `"lobby-challenge"` channel. */
export function parsePeerLobbyChallenge(value: unknown): PeerLobbyChallenge | undefined {
  const raw = fields(value);
  return raw !== undefined && isTicketId(raw.nonce) ? { nonce: raw.nonce } : undefined;
}

/** The `"lobby-proof"` channel. */
export function parsePeerLobbyProof(value: unknown): PeerLobbyProof | undefined {
  const raw = fields(value);
  return raw !== undefined && isTicketSig(raw.sig) ? { sig: raw.sig } : undefined;
}

/** The `"lobby-hello"` channel. */
export function parsePeerLobbyHello(value: unknown): PeerLobbyHello | undefined {
  const raw = fields(value);
  return raw !== undefined && Object.keys(raw).length === 0 ? {} : undefined;
}

/** The `"lobby-leave"` channel. */
export function parsePeerLobbyLeave(value: unknown): PeerLobbyLeave | undefined {
  const raw = fields(value);
  return raw !== undefined && Object.keys(raw).length === 0 ? {} : undefined;
}

/** The `"lobby-seat"` and `"lobby-seat-ack"` channels. */
export function parsePeerLobbySeat(value: unknown): PeerLobbySeat | undefined {
  const raw = fields(value);
  return raw !== undefined && isRejoinToken(raw.rejoinToken)
    ? { rejoinToken: raw.rejoinToken }
    : undefined;
}

/** A peer id on a relay channel: Trystero's are 20 characters. */
function isRelayPeerId(value: unknown): value is string {
  return isString(value, MAX_RELAY_PEER_ID) && value.length > 0;
}

/** A sealed login: the app opens it, so only its size and alphabet are checked here. */
function isRelaySealText(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_RELAY_SEAL_CHARS &&
    /^[A-Za-z0-9_.-]+$/.test(value)
  );
}

/** The `"relay-offers"` channel (#2529). */
export function parsePeerRelayOffers(value: unknown): PeerRelayOffers | undefined {
  const raw = fields(value);
  const holders = parseArray(raw?.holders, MAX_LOBBY_PLAYERS, (id) =>
    isRelayPeerId(id) ? id : undefined,
  );
  const members = parseArray(raw?.members, MAX_LOBBY_PLAYERS, (item) => {
    const member = fields(item);
    return member !== undefined && isRelayPeerId(member.peerId) && isRelayPub(member.pub)
      ? { peerId: member.peerId, pub: member.pub }
      : undefined;
  });
  return holders !== undefined && members !== undefined ? { holders, members } : undefined;
}

/** The `"relay-cred"` channel as a lobby host hears it from a holder (#2529). */
export function parsePeerRelayCredOut(value: unknown): PeerRelayCredOut | undefined {
  const raw = fields(value);
  return raw !== undefined && isRelayPeerId(raw.to) && isRelaySealText(raw.seal)
    ? { to: raw.to, seal: raw.seal }
    : undefined;
}

/** The `"relay-cred"` channel as a member hears it from its host (#2529). */
export function parsePeerRelayCredIn(value: unknown): PeerRelayCredIn | undefined {
  const raw = fields(value);
  return raw !== undefined && isRelayPeerId(raw.from) && isRelaySealText(raw.seal)
    ? { from: raw.from, seal: raw.seal }
    : undefined;
}

/** A raw P-256 public key (65 bytes) as base64url without padding: 87 characters. */
export function isRelayPub(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{87}$/.test(value);
}

/** An opened relay ask (#2527, #5804). */
export function parseRelayAsk(value: unknown): RelayAsk | undefined {
  const raw = fields(value);
  return raw?.kind === "ask" &&
    isRelayPeerId(raw.peerId) &&
    isRelayPub(raw.pub) &&
    typeof raw.at === "number" &&
    Number.isSafeInteger(raw.at) &&
    raw.at >= 0
    ? { kind: "ask", peerId: raw.peerId, pub: raw.pub, at: raw.at }
    : undefined;
}

/** The `"relay-admit"` channel (#2527). */
export function parsePeerRelayAdmit(value: unknown): PeerRelayAdmit | undefined {
  const raw = fields(value);
  return raw !== undefined && isRelayPeerId(raw.peerId) && isRelayPub(raw.pub)
    ? { peerId: raw.peerId, pub: raw.pub }
    : undefined;
}

/** The `"relay-holding"` channel (#2527). */
export function parsePeerRelayHolding(value: unknown): PeerRelayHolding | undefined {
  const raw = fields(value);
  return raw !== undefined && typeof raw.on === "boolean" ? { on: raw.on } : undefined;
}

/** The `"lobby-welcome"` channel. */
export function parseWireLobbyWelcome(value: unknown): WireLobbyWelcome | undefined {
  const raw = fields(value);
  return raw !== undefined && isTicketSig(raw.hostSig) ? { hostSig: raw.hostSig } : undefined;
}

/** The `"stay-together"` channel. */
export function parsePeerStayTogether(value: unknown): PeerStayTogether | undefined {
  const raw = fields(value);
  return raw !== undefined && (raw.memberKey === null || isTicketId(raw.memberKey))
    ? { memberKey: raw.memberKey }
    : undefined;
}

/** The longest party there is: an 8v8 side (`teamSizeOf`). */
const MAX_PARTY_MEMBERS = 8;

/** A party's members: two or more keys, each once, in party order (`inPartyOrder`). */
function parsePartyMembers(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || value.length < 2 || value.length > MAX_PARTY_MEMBERS) {
    return undefined;
  }
  const keys: string[] = [];
  for (const member of value as readonly unknown[]) {
    if (!isTicketId(member)) {
      return undefined;
    }
    keys.push(member);
  }
  return inPartyOrder(keys) ? keys : undefined;
}

/** The `"party-proposal"` channel: a group id, the party's members and its mode. */
export function parseWirePartyProposal(value: unknown): WirePartyProposal | undefined {
  const raw = fields(value);
  const groupId: unknown = raw?.groupId;
  const mode: unknown = raw?.mode;
  const members = parsePartyMembers(raw?.members);
  return isTicketId(groupId) && members !== undefined && isQueueMode(mode)
    ? { groupId, members, mode }
    : undefined;
}

/** The `"party-consent"` channel. */
export function parsePeerPartyConsent(value: unknown): PeerPartyConsent | undefined {
  const raw = fields(value);
  const claim = parseTicketClaim(raw?.claim);
  return raw !== undefined &&
    isTicketId(raw.memberKey) &&
    isTicketSig(raw.consent) &&
    claim !== undefined
    ? { memberKey: raw.memberKey, consent: raw.consent, claim }
    : undefined;
}

/**
 * The `"party-formed"` channel: a group id, the party's members, and one
 * consent and one claim a member.
 */
export function parseWirePartyFormed(value: unknown): WirePartyFormed | undefined {
  const raw = fields(value);
  const groupId: unknown = raw?.groupId;
  const members = parsePartyMembers(raw?.members);
  const consents: unknown = raw?.consents;
  const claims: unknown = raw?.claims;
  if (
    !isTicketId(groupId) ||
    members === undefined ||
    !Array.isArray(consents) ||
    consents.length !== members.length ||
    !Array.isArray(claims) ||
    claims.length !== members.length
  ) {
    return undefined;
  }
  const signed: string[] = [];
  for (const consent of consents as readonly unknown[]) {
    if (!isTicketSig(consent)) {
      return undefined;
    }
    signed.push(consent);
  }
  const claimed: TicketClaim[] = [];
  for (const claim of claims as readonly unknown[]) {
    const parsed = parseTicketClaim(claim);
    if (parsed === undefined) {
      return undefined;
    }
    claimed.push(parsed);
  }
  return { groupId, members, consents: signed, claims: claimed };
}

/** The `"party-split"` channel. */
export function parseWirePartySplit(value: unknown): WirePartySplit | undefined {
  const raw = fields(value);
  return raw !== undefined && Object.keys(raw).length === 0 ? {} : undefined;
}

/** The `"lobby-move"` channel: a well-formed key, or nothing. */
export function parseWireLobbyMove(value: unknown): WireLobbyMove | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    Object.keys(raw).length === 1 &&
    isString(raw.code) &&
    isLobbyCode(raw.code)
    ? { code: raw.code }
    : undefined;
}

/** A handover's carried member (#4753): a player key and its team, nothing more. */
function parseHandoverSeat(value: unknown): WireHandoverSeat | undefined {
  const raw = fields(value);
  const team = parseNullableTeam(raw?.team);
  return raw !== undefined &&
    Object.keys(raw).length === 2 &&
    isTicketId(raw.playerPubkey) &&
    team !== undefined
    ? { playerPubkey: raw.playerPubkey, team }
    : undefined;
}

/** A lobby handed over in `lobby-heir` (#4753): a well-formed key and settings, or nothing. */
export function parseWireLobbyHandover(value: unknown): WireLobbyHandover | undefined {
  const raw = fields(value);
  if (
    raw === undefined ||
    Object.keys(raw).length !== 7 ||
    !isString(raw.code) ||
    !isLobbyCode(raw.code) ||
    !isOneOf(raw.mode, LOBBY_MODES) ||
    !isString(raw.mapId) ||
    !isTeamSize(raw.teamSize) ||
    typeof raw.open !== "boolean"
  ) {
    return undefined;
  }
  const teams = parseArray(raw.teams, MAX_LOBBY_PLAYERS, parseHandoverSeat);
  const removedKeys = parseArray(raw.removedKeys, MAX_HANDOVER_REMOVED, (item) =>
    isTicketId(item) ? item : undefined,
  );
  return teams === undefined || removedKeys === undefined
    ? undefined
    : {
        code: raw.code,
        mode: raw.mode,
        mapId: raw.mapId,
        teamSize: raw.teamSize,
        open: raw.open,
        teams,
        removedKeys,
      };
}

/**
 * The `"lobby-heir"` channel (#4753): no handover; or a key, its
 * successor's player key and, for the successor, the lobby handed over
 * on that key; or nothing.
 */
export function parseWireLobbyHeir(value: unknown): WireLobbyHeir | undefined {
  const raw = fields(value);
  if (raw === undefined || Object.keys(raw).length !== 3) {
    return undefined;
  }
  if (raw.code === null) {
    return raw.successor === null && raw.handover === null
      ? { code: null, successor: null, handover: null }
      : undefined;
  }
  if (!isString(raw.code) || !isLobbyCode(raw.code) || !isTicketId(raw.successor)) {
    return undefined;
  }
  if (raw.handover === null) {
    return { code: raw.code, successor: raw.successor, handover: null };
  }
  const handover = parseWireLobbyHandover(raw.handover);
  return handover?.code === raw.code
    ? { code: raw.code, successor: raw.successor, handover }
    : undefined;
}

function parseNullableTeam(value: unknown): WireTeam | null | undefined {
  return value === null || isTeam(value) ? value : undefined;
}

function parseLobbyTeam(value: unknown): LobbyTeam | null | undefined {
  return value === null || isLobbyTeam(value) ? value : undefined;
}

function parseLobbyPlayer(value: unknown): WireLobbyPlayer | undefined {
  const raw = fields(value);
  const team = parseNullableTeam(raw?.team);
  // A bot has no key, and every human one (#2706).
  const playerPubkey =
    raw?.bot === true
      ? raw.playerPubkey === null
        ? null
        : undefined
      : isTicketId(raw?.playerPubkey)
        ? raw.playerPubkey
        : undefined;
  return raw !== undefined &&
    isString(raw.id) &&
    isString(raw.name) &&
    isNullableString(raw.guildTag) &&
    isHeroRank(raw.heroRank) &&
    team !== undefined &&
    typeof raw.ready === "boolean" &&
    typeof raw.isHost === "boolean" &&
    typeof raw.bot === "boolean" &&
    typeof raw.away === "boolean" &&
    playerPubkey !== undefined
    ? {
        id: raw.id,
        name: raw.name,
        guildTag: raw.guildTag,
        heroRank: raw.heroRank,
        team,
        ready: raw.ready,
        isHost: raw.isHost,
        bot: raw.bot,
        away: raw.away,
        playerPubkey,
      }
    : undefined;
}

function parseProfessions(
  value: unknown,
): { readonly primary: string; readonly secondary: string | null } | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.primary) && isNullableString(raw.secondary)
    ? { primary: raw.primary, secondary: raw.secondary }
    : undefined;
}

function parseTeamProposal(value: unknown): WireTeamProposal | undefined {
  const raw = fields(value);
  const members = parseArray(raw?.members, MAX_TEAM_LOBBY_SIDE, parseProfessions);
  const voterIds = parseArray(raw?.voterIds, MAX_TEAM_LOBBY_SIDE, parseString);
  return raw !== undefined &&
    isString(raw.proposerId) &&
    members !== undefined &&
    voterIds !== undefined
    ? { proposerId: raw.proposerId, members, voterIds }
    : undefined;
}

function parseTeamChoice(value: unknown): WireTeamChoice | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  const members = parseArray(raw?.members, MAX_TEAM_LOBBY_SIDE, (item) =>
    item === null ? undefined : (parseLobbyCharacter(item) ?? undefined),
  );
  return raw !== undefined &&
    isNullableString(raw.proposerId) &&
    isOneOf(raw.reason, ["votes", "captain", "random", "preset"] as const) &&
    isNullableString(raw.presetName) &&
    (raw.presetName === null || raw.reason === "preset") &&
    members !== undefined
    ? { proposerId: raw.proposerId, reason: raw.reason, presetName: raw.presetName, members }
    : undefined;
}

function parseTeamSide(value: unknown): WireTeamSide | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  if (
    raw === undefined ||
    !(isCount(raw.size) && raw.size <= MAX_TEAM_LOBBY_SIDE) ||
    !isNullableString(raw.captainId)
  ) {
    return undefined;
  }
  const proposals = parseArray(raw.proposals, MAX_TEAM_LOBBY_SIDE, parseTeamProposal);
  const presetVoterIds = parseArray(raw.presetVoterIds, MAX_TEAM_LOBBY_SIDE, parseString);
  const chosen = parseTeamChoice(raw.chosen);
  const claims = parseArray(raw.claims, raw.size, (item) =>
    item === null ? null : parseString(item),
  );
  return proposals === undefined ||
    presetVoterIds === undefined ||
    chosen === undefined ||
    claims === undefined
    ? undefined
    : { size: raw.size, captainId: raw.captainId, proposals, presetVoterIds, chosen, claims };
}

function parseAscentLock(value: unknown): WireAscentLock | null | undefined {
  if (value === null) {
    return null;
  }
  const slots = parseArray(fields(value)?.slots, MAX_TEAM_LOBBY_SIDE, (item) => {
    const raw = fields(item);
    return raw !== undefined &&
      isCount(raw.slot) &&
      raw.slot < MAX_TEAM_LOBBY_SIDE &&
      isNullableString(raw.claimedBy)
      ? { slot: raw.slot, claimedBy: raw.claimedBy }
      : undefined;
  });
  return slots === undefined ? undefined : { slots };
}

function parseTeamLobby(value: unknown): WireTeamLobby | null | undefined {
  if (value === null) {
    return null;
  }
  const raw = fields(value);
  const sides = Array.isArray(raw?.sides) && raw.sides.length === 2 ? raw.sides : undefined;
  const ours = parseTeamSide(sides?.[0]);
  const theirs = parseTeamSide(sides?.[1]);
  return raw !== undefined &&
    isOneOf(raw.stage, ["vote", "claim"] as const) &&
    typeof raw.forQueue === "boolean" &&
    ours !== undefined &&
    theirs !== undefined
    ? { stage: raw.stage, forQueue: raw.forQueue, sides: [ours, theirs] }
    : undefined;
}

/** The `"lobby-state"` channel. */
export function parseWireLobbyState(value: unknown): WireLobbyState | undefined {
  const raw = fields(value);
  const teamLobby = parseTeamLobby(raw?.teamLobby);
  const ascentLock = parseAscentLock(raw?.ascentLock);
  if (
    raw === undefined ||
    teamLobby === undefined ||
    ascentLock === undefined ||
    !isString(raw.code) ||
    !isOneOf(raw.phase, ["waiting", "team-lobby", "queued", "starting", "in-match"] as const) ||
    !(raw.queueNonce === null || isTicketId(raw.queueNonce)) ||
    typeof raw.warmup !== "boolean" ||
    !isAscentRound(raw.ascentRound) ||
    !(raw.teamKept === null || typeof raw.teamKept === "boolean") ||
    !isOneOf(raw.mode, LOBBY_MODES) ||
    !isString(raw.mapId) ||
    !isTeamSize(raw.teamSize) ||
    typeof raw.open !== "boolean" ||
    !isString(raw.hostId) ||
    !isNullableString(raw.matchId) ||
    !(raw.countdownSeconds === null || isCount(raw.countdownSeconds))
  ) {
    return undefined;
  }
  const players = parseArray(raw.players, MAX_LOBBY_PLAYERS, parseLobbyPlayer);
  return players === undefined
    ? undefined
    : {
        code: raw.code,
        phase: raw.phase,
        mode: raw.mode,
        mapId: raw.mapId,
        teamSize: raw.teamSize,
        open: raw.open,
        hostId: raw.hostId,
        matchId: raw.matchId,
        players,
        countdownSeconds: raw.countdownSeconds,
        teamLobby,
        queueNonce: raw.queueNonce,
        warmup: raw.warmup,
        ascentRound: raw.ascentRound,
        ascentLock,
        teamKept: raw.teamKept,
      };
}

/** The `"lobby-cmd"` channel. */
export function parseWireLobbyCommand(value: unknown): WireLobbyCommand | undefined {
  const raw = fields(value);
  switch (raw?.kind) {
    case "choose-team": {
      const team = parseLobbyTeam(raw.team);
      return team === undefined ? undefined : { kind: "choose-team", team };
    }
    case "ready":
      return typeof raw.ready === "boolean" ? { kind: "ready", ready: raw.ready } : undefined;
    case "select-map":
      return isString(raw.mapId) ? { kind: "select-map", mapId: raw.mapId } : undefined;
    case "select-team-size":
      return isTeamSize(raw.size) ? { kind: "select-team-size", size: raw.size } : undefined;
    case "select-mode":
      return isOneOf(raw.mode, LOBBY_MODES) ? { kind: "select-mode", mode: raw.mode } : undefined;
    case "find-match":
      return isAscentRound(raw.ascentRound) && typeof raw.again === "boolean"
        ? { kind: "find-match", ascentRound: raw.ascentRound, again: raw.again }
        : undefined;
    case "remove-member":
      return isString(raw.id) ? { kind: "remove-member", id: raw.id } : undefined;
    case "start":
    case "leave-queue":
    case "start-warmup":
    case "end-warmup":
      return { kind: raw.kind };
    case "share-track":
      return Object.keys(raw).length === 3 && isString(raw.trackId) && isSharedSource(raw.source)
        ? { kind: "share-track", trackId: raw.trackId, source: raw.source }
        : undefined;
    case "propose": {
      if (raw.slot === null) {
        return { kind: "propose", slot: null };
      }
      const build = parseJson(raw.build);
      return isCount(raw.slot) &&
        isCount(raw.size) &&
        raw.size <= MAX_TEAM_LOBBY_SIDE &&
        raw.slot < raw.size &&
        isTeamBuildName(raw.name) &&
        build !== undefined
        ? { kind: "propose", slot: raw.slot, size: raw.size, name: raw.name, build }
        : undefined;
    }
    case "vote":
      return isNullableString(raw.proposerId)
        ? { kind: "vote", proposerId: raw.proposerId }
        : undefined;
    case "claim":
      return isCount(raw.slot) && raw.slot < MAX_TEAM_LOBBY_SIDE
        ? { kind: "claim", slot: raw.slot }
        : undefined;
    case "team-plan": {
      const build = parseJson(raw.build);
      return isCount(raw.slot) &&
        isCount(raw.size) &&
        raw.size <= MAX_TEAM_LOBBY_SIDE &&
        raw.slot < raw.size &&
        (raw.memberKey === null || isTicketId(raw.memberKey)) &&
        build !== undefined
        ? {
            kind: "team-plan",
            slot: raw.slot,
            size: raw.size,
            memberKey: raw.memberKey,
            build,
          }
        : undefined;
    }
    case "set-profile": {
      // As `parsePeerLobbyJoin` reads the same five fields.
      const guildTag = parseRawGuildTag(raw.guildTag);
      const cosmetics = parseWireCosmetics(raw.cosmetics);
      return typeof raw.name === "string" &&
        guildTag !== undefined &&
        isHeroRank(raw.heroRank) &&
        cosmetics !== undefined
        ? {
            kind: "set-profile",
            name: raw.name.slice(0, MAX_WIRE_TEXT),
            guildTag,
            heroRank: raw.heroRank,
            guildCape: parseWireCape(raw.guildCape) ?? null,
            cosmetics,
          }
        : undefined;
    }
    default:
      return undefined;
  }
}

/** The `"lobby-note"` channel. */
export function parseWireLobbyNote(value: unknown): WireLobbyNote | undefined {
  const raw = fields(value);
  if (raw === undefined) {
    return undefined;
  }
  const { kind, reason, detail, team } = raw;
  switch (kind) {
    case "start-rejected":
      return isOneOf(reason, LOBBY_START_REJECTIONS) && isNoteNumber(detail)
        ? { kind, reason, ...(detail === undefined ? {} : { detail }) }
        : undefined;
    case "notice":
      return isOneOf(reason, LOBBY_NOTICES) && isNoteNumber(detail) && isNoteTeam(team)
        ? {
            kind,
            reason,
            ...(detail === undefined ? {} : { detail }),
            ...(team === undefined ? {} : { team }),
          }
        : undefined;
    case "refused":
    case "chat-throttled":
    case "share-throttled":
      return isString(reason, MAX_WIRE_TEXT) ? { kind, reason } : undefined;
    default:
      return undefined;
  }
}

/** The `detail` of a `WireLobbyNote`: none, or a whole one from 0 to `MAX_NOTE_NUMBER`. */
function isNoteNumber(value: unknown): value is number | undefined {
  return (
    value === undefined ||
    (isNumber(value) && Number.isInteger(value) && value >= 0 && value <= MAX_NOTE_NUMBER)
  );
}

/** The `team` of a `WireLobbyNote`: none, or one of the two teams, counted from 1. */
function isNoteTeam(value: unknown): value is 1 | 2 | undefined {
  return value === undefined || value === 1 || value === 2;
}

function parseProposalBuild(value: unknown): WireProposalBuild | undefined {
  const raw = fields(value);
  const skills = parseArray(raw?.skills, MAX_WIRE_SLOTS, (item) =>
    item === null ? null : parseString(item),
  );
  return raw !== undefined &&
    skills?.length === MAX_WIRE_SLOTS &&
    isNullableString(raw.mainHand) &&
    isNullableString(raw.offHand)
    ? { skills, mainHand: raw.mainHand, offHand: raw.offHand }
    : undefined;
}

/** The `"team-proposal-builds"` channel. */
export function parseWireTeamProposalBuilds(value: unknown): WireTeamProposalBuilds | undefined {
  const raw = fields(value);
  const builds = parseArray(raw?.builds, MAX_TEAM_LOBBY_SIDE, parseProposalBuild);
  return raw !== undefined &&
    isString(raw.proposerId) &&
    isTeamBuildName(raw.name) &&
    builds !== undefined
    ? { proposerId: raw.proposerId, name: raw.name, builds }
    : undefined;
}

/** The `"match-start"` channel. */
export function parseWireMatchStart(value: unknown): WireMatchStart | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.mapId) &&
    isString(raw.matchId) &&
    typeof raw.teamPlanRejected === "boolean"
    ? { mapId: raw.mapId, matchId: raw.matchId, teamPlanRejected: raw.teamPlanRejected }
    : undefined;
}

/** The most parts a match's replay is sent in (#3572): 32 M characters, 5000 a part. */
export const MAX_REPLAY_PARTS = 6400;

/**
 * Host to each player, after `ended` (#3572): one of `of` slices of the
 * match's replay, encoded. Joined in `part` order, the slices are the
 * text whose sha256 is `hash`, hex. The replay itself is game-session's.
 */
export interface WireMatchReplayPart {
  readonly hash: string;
  readonly part: number;
  readonly of: number;
  readonly text: string;
}

/** A replay part, or `undefined`: its text bounded by one message (#403). */
export function parseWireMatchReplayPart(value: unknown): WireMatchReplayPart | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    typeof raw.hash === "string" &&
    HEX_32_BYTES.test(raw.hash) &&
    isCount(raw.of) &&
    raw.of >= 1 &&
    raw.of <= MAX_REPLAY_PARTS &&
    isCount(raw.part) &&
    raw.part < raw.of &&
    typeof raw.text === "string" &&
    raw.text.length > 0 &&
    raw.text.length <= 16 * 1024
    ? { hash: raw.hash, part: raw.part, of: raw.of, text: raw.text }
    : undefined;
}

/**
 * Host to every seat of a ranked match (ADR-0055, #3573), before its
 * first tick: sign this. Each player checks it against the group it
 * formed and its own seat first.
 */
export interface WireRankedStart {
  readonly start: RankedStart;
}

/** A seat to its host (#3573): its BIP-340 signature of the start's digest. */
export interface PeerRankedStartSig {
  /** The start's `matchId`. */
  readonly matchId: string;
  /** 128 lowercase hex digits. */
  readonly sig: string;
}

/** Host to every seat (#3573): every seat's start signature, the match on. */
export interface WireRankedStartSigs {
  readonly matchId: string;
  /** By pubkey, 128 lowercase hex digits each. */
  readonly sigs: Readonly<Record<string, string>>;
}

/** Host to every seat (#3573), after the match: sign this, unless you left. */
export interface WireRankedResult {
  readonly result: RankedResult;
}

/** A seat to its host (#3573): its BIP-340 signature of the result's digest, and its stamp (#3746). */
export interface PeerRankedResultSig {
  /** The result's `startHash`. */
  readonly startHash: string;
  /** 128 lowercase hex digits. */
  readonly sig: string;
  /** The proof-of-work stamp of `validWork`: 16 lowercase hex digits. */
  readonly work: string;
}

/** Host to every seat (#3573): the whole receipt, every signature in. */
export interface WireRankedReceipt {
  readonly receipt: RankedReceipt;
}

/**
 * Host to every seat (#3573): a start signature never came, or did not
 * verify, so the match is not played, and everybody queues again.
 */
export interface WireRankedCancel {
  readonly matchId: string;
}

const RANKED_HASH = HEX_32_BYTES;
const RANKED_WORK = HEX_8_BYTES;

/** The `"ranked-start"` channel. */
export function parseWireRankedStart(value: unknown): WireRankedStart | undefined {
  const start = parseRankedStart(fields(value)?.start);
  return start === undefined ? undefined : { start };
}

/** The `"ranked-start-sig"` channel. */
export function parsePeerRankedStartSig(value: unknown): PeerRankedStartSig | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    isString(raw.matchId) &&
    raw.matchId.length > 0 &&
    isTicketSig(raw.sig)
    ? { matchId: raw.matchId, sig: raw.sig }
    : undefined;
}

/** The `"ranked-start-sigs"` channel: one signature a seat at most. */
export function parseWireRankedStartSigs(value: unknown): WireRankedStartSigs | undefined {
  const raw = fields(value);
  const sigs = fields(raw?.sigs);
  if (
    raw === undefined ||
    !isString(raw.matchId) ||
    raw.matchId.length === 0 ||
    sigs === undefined ||
    Object.keys(sigs).length > MAX_RANKED_SEATS
  ) {
    return undefined;
  }
  const parsed: Record<string, string> = {};
  for (const [pubkey, sig] of Object.entries(sigs)) {
    if (!RANKED_HASH.test(pubkey) || !isTicketSig(sig)) {
      return undefined;
    }
    parsed[pubkey] = sig;
  }
  return { matchId: raw.matchId, sigs: parsed };
}

/** The `"ranked-result"` channel. */
export function parseWireRankedResult(value: unknown): WireRankedResult | undefined {
  const result = parseRankedResult(fields(value)?.result);
  return result === undefined ? undefined : { result };
}

/** The `"ranked-result-sig"` channel. */
export function parsePeerRankedResultSig(value: unknown): PeerRankedResultSig | undefined {
  const raw = fields(value);
  return raw !== undefined &&
    typeof raw.startHash === "string" &&
    RANKED_HASH.test(raw.startHash) &&
    isTicketSig(raw.sig) &&
    typeof raw.work === "string" &&
    RANKED_WORK.test(raw.work)
    ? { startHash: raw.startHash, sig: raw.sig, work: raw.work }
    : undefined;
}

/** The `"ranked-receipt"` channel: shape only; `validateReceipt` says whether it holds. */
export function parseWireRankedReceipt(value: unknown): WireRankedReceipt | undefined {
  const receipt = parseRankedReceipt(fields(value)?.receipt);
  return receipt === undefined ? undefined : { receipt };
}

/** The `"ranked-cancel"` channel. */
export function parseWireRankedCancel(value: unknown): WireRankedCancel | undefined {
  const raw = fields(value);
  return raw !== undefined && isString(raw.matchId) && raw.matchId.length > 0
    ? { matchId: raw.matchId }
    : undefined;
}
