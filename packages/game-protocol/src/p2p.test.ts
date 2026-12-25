import { describe, expect, it } from "vitest";

import {
  CHANNELS,
  MAX_RELAY_SEAL_CHARS,
  MAX_HANDOVER_REMOVED,
  MAX_WIRE_CHAT_TEXT,
  MAX_SHARED_SOURCE_BYTES,
  sharedSourceBytes,
  MAX_WIRE_COMBATS,
  MAX_WIRE_CRACKS,
  MAX_WIRE_EVENTS,
  MAX_ROSTER_PARTS,
  MAX_SNAPSHOT_PARTS,
  MAX_CHART_EVENTS,
  MAX_CHART_PARTS,
  MAX_CHART_SAMPLES,
  MAX_WIRE_CAPTURE_POINTS,
  MAX_WIRE_TOGGLES,
  MAX_WIRE_PINGS,
  MAX_STROKE_POINTS,
  MAX_WIRE_STROKES,
  STROKE_SECONDS,
  MAX_WIRE_PROJECTILES,
  MAX_WIRE_GROUND_EFFECTS,
  MAX_WIRE_RADIUS,
  MAX_WIRE_MORALE,
  MAX_WIRE_SIGNET,
  MAX_WIRE_PIPS,
  MIN_WIRE_MORALE,
  MAX_WIRE_RANKS,
  MAX_WIRE_SLOTS,
  MASTERLESS_WIRE_TEAM,
  MAX_WIRE_STATUSES,
  MAX_WIRE_ACTORS,
  MAX_WIRE_STATUS_INDEX,
  MAX_WIRE_STRING,
  MAX_WIRE_TEXT,
  MAX_TEAM_BUILD_NAME_WIRE,
  MAX_WIRE_JSON_DEPTH,
  MAX_WIRE_JSON_VALUES,
  helloProtocolVersion,
  parseCastRefused,
  parsePeerRankedResultSig,
  parsePeerRankedStartSig,
  parseWireRankedCancel,
  parseWireRankedReceipt,
  parseWireRankedResult,
  parseWireRankedStart,
  parseWireRankedStartSigs,
  parsePeerBye,
  parsePeerSceneReady,
  parsePeerCall,
  parsePeerChat,
  parseWireCalls,
  parseWireStrokes,
  parseWireTraps,
  parseWireRespawns,
  parseWireCapes,
  parseWireCosmetics,
  parseWireSeatCosmetics,
  MAX_COSMETIC_IDS,
  MAX_COSMETIC_ID_LENGTH,
  packEmblem,
  unpackEmblem,
  canonicalEmblem,
  parseWireCape,
  MAX_EMBLEM_COLOURS,
  EMBLEM_GRID,
  parseWireChatLine,
  parseWireSharedTrack,
  parsePeerHello,
  parsePeerObserve,
  parsePeerObserving,
  parsePeerRefuse,
  parsePeerRejoinChallenge,
  parsePeerSeatDropped,
  parsePeerRejoinProof,
  parseWireKeyChallenge,
  parseWireKeyProof,
  parseWireKeyProven,
  parsePeerWelcome,
  parseAdrenaline,
  parseChainMarks,
  parseRecharge,
  parseWireCombatBatch,
  parseWireEnded as parseWireEndedOf,
  parseWireMatchChartPart,
  parseWireMatchChart,
  joinMatchChart,
  parseWireSkillBar,
  parseWireRosterPart as parseWireRosterPartOf,
  parseWireSnapshotPart as parseWireSnapshotPartOf,
  parseWireWeaponSets,
  parsePeerLobbyJoin,
  parseWireLobbyCommand,
  parseWireLobbyNote,
  parseWireTeamProposalBuilds,
  parsePeerLobbyHello,
  parsePeerLobbyLeave,
  parsePeerLobbySeat,
  parsePeerLobbyChallenge,
  parsePeerLobbyProof,
  parsePeerRelayCredIn,
  parsePeerRelayCredOut,
  parsePeerRelayOffers,
  parseRelayAsk,
  parsePeerRelayAdmit,
  parsePeerRelayHolding,
  parseWireLobbyWelcome,
  parsePeerStayTogether,
  parseWirePartyProposal,
  parsePeerPartyConsent,
  parseWirePartyFormed,
  parseWirePartySplit,
  parseWireLobbyMove,
  parseWireLobbyHandover,
  parseWireLobbyHeir,
  parseWireLobbyState,
  parseWireMatchStart,
} from "./p2p.js";
import type {
  PeerHello,
  PeerObserve,
  PeerObserving,
  PeerRefuse,
  PeerWelcome,
  WireCombat,
  WireCombatBatch,
  WireEnded,
  WireChartEvent,
  WireChartSeries,
  WireMatchChartPart,
  WirePlayer,
  WireRosterEntry,
  WireRosterPart,
  WireStatus,
  WireSkillBar,
  WireWeaponSets,
  WireSnapshotPart,
  PeerLobbyJoin,
  WireLobbyState,
  WireLobbyHandover,
  WireCape,
} from "./p2p.js";
import { MAX_LOBBY_PLAYERS, MAX_TEAM_LOBBY_SIDE } from "./protocol.js";
import type { CastRefusedMessage, RechargeMessage } from "./protocol.js";
import { PROTOCOL_VERSION } from "./protocol-version.js";
import { ASCENT_ROUNDS } from "./queue.js";

/** Every match here has two teams but the three-team cases' (#2682). */
const parseWireRosterPart = (value: unknown) => parseWireRosterPartOf(value, 2);
const parseWireSnapshotPart = (value: unknown) => parseWireSnapshotPartOf(value, 2);
const parseWireEnded = (value: unknown) => parseWireEndedOf(value, 2);

/** A guild cape (#1422), as the designer makes one: eight colours, in order of first use (#3628). */
const CAPE: WireCape = {
  main: "a078e0",
  trim: "f2f2f2",
  emblemColours: ["e6c04a", "a078e0", "f2f2f2", "23272e", "9bd445", "f0963c", "2fb8a0", "e86fb4"],
  emblem: packEmblem(Array.from({ length: EMBLEM_GRID * EMBLEM_GRID }, (_, index) => index % 9)),
};

const hello: PeerHello = {
  protocolVersion: PROTOCOL_VERSION,
  name: "Mhenlo",
  guildTag: "VIBE",
  heroRank: 0,
  guildCape: CAPE,
  build: { profession: "monk", skills: ["healing-breeze", null] },
  rejoin: null,
};

/** 128 bits of hex, as the host makes them; repeated so it reads as no secret. */
const TOKEN = "0f".repeat(16);
/** A raw P-256 public key's shape (#2527): 87 base64url characters. */
const PUB = "B" + "A".repeat(86);
/** A sealed relay login's text (#2529), at its bound. */
const SEAL = "s.".repeat(MAX_RELAY_SEAL_CHARS / 2);
const relayOffers = {
  holders: Array.from({ length: MAX_LOBBY_PLAYERS }, (_, i) => `peer-${String(i)}`),
  members: Array.from({ length: MAX_LOBBY_PLAYERS }, (_, i) => ({
    peerId: `peer-${String(i)}`,
    pub: PUB,
  })),
};

const challenge = { playerId: "peer-2", nonce: TOKEN };

/** An HMAC-SHA-256 as hex, as a returning guest sends it. */
const proof = { playerId: "peer-2", proof: "a1".repeat(32) };
const keyProof = { nonce: TOKEN, mac: "b2".repeat(32) };

const welcome: PeerWelcome = {
  protocolVersion: PROTOCOL_VERSION,
  playerId: "peer-2",
  rejoinToken: TOKEN,
  tickIntervalMs: 50,
  elapsedSeconds: 12.5,
  timeLimitSeconds: 180,
  map: {
    id: "isle",
    name: "Isle of the Nameless",
    width: 1600,
    bounds: { kind: "rect" },
    teamCount: 2,
    height: 1200,
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    walls: [
      { kind: "rect", x: 10, y: 20, width: 30, height: 40 },
      {
        kind: "polygon",
        points: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 0, y: 5 },
        ],
      },
    ],
  },
};

const refuse: PeerRefuse = { reason: "protocol-mismatch" };

const observe: PeerObserve = { protocolVersion: PROTOCOL_VERSION, matchId: "match-2" };

const observing: PeerObserving = {
  protocolVersion: PROTOCOL_VERSION,
  tickIntervalMs: 50,
  timeLimitSeconds: 180,
  delaySeconds: 10,
  map: welcome.map,
};

const status: WireStatus = { status: 3, endsAt: 12.5, durationSeconds: 8, casterId: "peer-2" };

const player: WirePlayer = {
  id: "peer-1",
  x: 120.5,
  y: -3,
  facing: -1.57,
  layer: 1,
  targetId: null,
  attackTargetId: "peer-2",
  walking: false,
  health: 480,
  maxHealth: 480,
  energy: 25,
  maxEnergy: 30,
  overcast: 5,
  morale: -15,
  armor: 60,
  weaponId: "staff",
  offhandId: null,
  dead: false,
  corpseExploited: false,
  castingSkillId: "healing-breeze",
  castRemaining: 0.75,
  castTotal: 1,
  swingElapsed: 0.4,
  swingTotal: 1.75,
  knockdownRemaining: 2.5,
  invulnerableSeconds: 3.25,
  teleportReadyAt: 17.5,
  healthPips: -3,
  energyPips: 4,
  statuses: [status],
};

const minion: WirePlayer = { ...player, id: "peer-1/c1" };

const ENERGY_FIELDS = ["energy", "maxEnergy", "overcast", "energyPips"] as const;

/** `player` as the other team is sent it (#5806). */
const foe = Object.fromEntries(
  Object.entries(player).filter(([field]) => !ENERGY_FIELDS.some((hidden) => hidden === field)),
) as unknown as WirePlayer;

const playerEntry: WireRosterEntry = {
  id: "peer-1",
  name: "Mhenlo",
  guildTag: "VIBE",
  heroRank: 0,
  team: 0,
  primaryProfession: "monk",
  secondaryProfession: null,
  creature: null,
  bot: false,
  signet: 4242,
};

/** A Bone Minion of `peer-1`'s (#1052): no professions, its kind's name. */
const minionEntry: WireRosterEntry = {
  ...playerEntry,
  id: "peer-1/c1",
  name: "Bone Minion",
  primaryProfession: null,
  creature: {
    ownerId: "peer-1",
    kind: "minion",
    look: "bone-minion",
    mode: null,
    armedAttack: null,
    leaderId: null,
    auraRadius: null,
    skillId: null,
  },
  signet: null,
};

const roster: WireRosterPart = {
  tick: 42,
  entries: [playerEntry, { ...playerEntry, id: "peer-2", team: 1 }],
  part: 0,
  parts: 1,
};

/** Two bodies held in their spawn bubbles (#3909). */
const spawns = [
  { id: "p1", x: -40, y: 12.5, layer: 0 },
  { id: "p2", x: 40, y: -12.5, layer: 1 },
];

const snapshot: WireSnapshotPart = {
  tick: 42,
  elapsedSeconds: 2.1,
  score: [1, 0],
  phase: "active",
  preMatch: null,
  winningTeam: null,
  endReason: null,
  part: 0,
  parts: 1,
  since: null,
  patches: [],
  gone: [],
  players: [player, { ...player, id: "peer-2", targetId: "peer-1", statuses: [] }],
  projectiles: [
    {
      id: 7,
      attackerId: "peer-2",
      skillId: null,
      attackSkillId: "ranger.power-shot",
      from: { x: 10, y: 20 },
      to: { x: 300, y: 20 },
      fromLayer: 0,
      toLayer: 0,
      launchedAt: 1.9,
      flightSeconds: 0.6,
    },
    {
      id: 8,
      attackerId: "peer-1",
      skillId: "elementalist.fireball",
      attackSkillId: null,
      from: { x: 300, y: 20 },
      to: { x: 10, y: 20 },
      fromLayer: 0,
      toLayer: 0,
      launchedAt: 2,
      flightSeconds: 0.7,
    },
  ],
  groundEffects: [
    {
      id: 1,
      skillId: "elementalist.ward-against-melee",
      team: 0,
      x: 120,
      y: 80,
      layer: 1,
      radius: 109,
      endsAt: 19.1,
      durationSeconds: 17,
    },
  ],
  flags: [],
  stand: null,
  aggression: [],
  relics: [],
  altar: null,
  altarHolder: null,
  altarHeldSeconds: 0,
  capturePoints: [],
  gates: [],
  switches: [],
  teleports: [],
  breakables: [],
  decks: [],
  lifts: [],
};

/** A Guild Battle's flags (#1225): one carried, one on the ground; and its aggression (#1226). */
const flagged: WireSnapshotPart = {
  ...snapshot,
  flags: [
    { team: 0, place: "carried", carrierId: "peer-1", x: null, y: null, layer: null },
    { team: 1, place: "ground", carrierId: null, x: 1400, y: 980, layer: 0 },
  ],
  stand: { holder: 0, heldSeconds: 37.5 },
  aggression: [1240, 980],
};

/** A Relic Run's relics (#1374): one carried, one lying; and its altar. */
const relicked: WireSnapshotPart = {
  ...snapshot,
  relics: [
    { team: 0, place: "carried", carrierId: "peer-1", x: null, y: null, layer: null },
    { team: 1, place: "ground", carrierId: null, x: 1300, y: 500, layer: 0 },
  ],
  altar: { x: 1100, y: 700 },
};

/** King of the Hill's altar (#1377), held by team 1 for 12.5 s. */
const hill: WireSnapshotPart = {
  ...snapshot,
  altar: { x: 1000, y: 700 },
  altarHolder: 1,
  altarHeldSeconds: 12.5,
};

/** Capture Points' shrines (#1378): one ours, one being drained by the foe, one neutral. */
const shrined: WireSnapshotPart = {
  ...snapshot,
  capturePoints: [
    { x: 480, y: 700, layer: 0, owner: 0, capturer: 0, progress: 1, contested: [] },
    { x: 1100, y: 700, layer: 0, owner: 0, capturer: 0, progress: 0.4, contested: [] },
    { x: 1720, y: 700, layer: 0, owner: null, capturer: null, progress: 0, contested: [] },
  ],
};

const combat: WireCombat = {
  casterId: "peer-1",
  cause: "skill",
  skillId: "fireball",
  weaponId: "",
  attributeId: "",
  area: { x: 300, y: 200, radius: 80 },
  doubleStrike: false,
  events: [
    {
      kind: "damage",
      targetId: "peer-2",
      amount: 64,
      skillId: null,
      statusId: null,
      durationSeconds: null,
      crit: true,
      fromId: null,
      energy: null,
    },
    {
      kind: "interrupted",
      targetId: "peer-2",
      amount: null,
      skillId: "healing-breeze",
      statusId: null,
      durationSeconds: null,
      crit: null,
      fromId: null,
      energy: null,
    },
    {
      kind: "status-applied",
      targetId: "peer-2",
      amount: null,
      skillId: null,
      statusId: "burning",
      durationSeconds: 3,
      crit: null,
      fromId: null,
      energy: null,
    },
    {
      kind: "status-spread",
      targetId: "peer-3",
      amount: null,
      skillId: null,
      statusId: "disease",
      durationSeconds: null,
      crit: null,
      fromId: "peer-2",
      energy: null,
    },
  ],
};

const combatBatch: WireCombatBatch = [
  combat,
  { ...combat, cause: "weapon", skillId: "", weaponId: "daggers", area: null, doubleStrike: true },
  {
    ...combat,
    cause: "attribute",
    skillId: "",
    attributeId: "necromancer.soul-reaping",
    area: null,
    events: [
      {
        kind: "energy-gain",
        targetId: "peer-1",
        amount: 12,
        skillId: null,
        statusId: null,
        durationSeconds: null,
        crit: null,
        fromId: null,
        energy: null,
      },
    ],
  },
];

/** A sword and shield in set 1, a bow in set 2, sets 3 and 4 empty. */
const weaponSets: WireWeaponSets = {
  sets: [
    { weaponId: "sword", offhandId: "shield" },
    { weaponId: "recurve-bow", offhandId: null },
    null,
    null,
  ],
  active: 0,
  pending: null,
};

const skillBar: WireSkillBar = {
  slots: [
    {
      id: "healing-breeze",
      name: "Healing Breeze",
      energyCost: 5,
      adrenalineCost: 0,
      activationSeconds: 1,
      rechargeSeconds: 5,
      copyEndsAt: null,
      copySeconds: null,
    },
    null,
    {
      id: "fireball",
      name: "Fireball",
      energyCost: 10,
      adrenalineCost: 0,
      activationSeconds: 1,
      rechargeSeconds: 5,
      copyEndsAt: 32.4,
      copySeconds: 30,
    },
  ],
  ranks: { "monk.healing-prayers": 12, "monk.divine-favor": 0 },
};

const summaryRow = {
  id: "player-1",
  name: "Ann",
  guildTag: "Ab1",
  heroRank: 0,
  team: 0,
  signet: 4242,
  damage: 1200,
  healing: 340,
  taken: 900,
  kills: 2,
  deaths: 1,
  interrupts: 3,
} as const;

/** A seat as a record holds it (#3903): Ann, and a bot. */
const recordPlayer = {
  name: "Ann",
  guildTag: "Ab1",
  bot: false,
  pubkey: "a".repeat(64),
  template: "OQBDAswDPiAAAAAAAAAAAAAA",
} as const;

const ended: WireEnded = {
  winningTeam: null,
  endReason: "host-left",
  summary: [summaryRow],
  clearSeconds: null,
  teams: [
    { players: [recordPlayer] },
    { players: [{ ...recordPlayer, name: "Monk", guildTag: null, bot: true, pubkey: null }] },
  ],
};

const refused: CastRefusedMessage = {
  kind: "skill",
  slot: 3,
  skillId: "fireball",
  reason: "out-of-range",
};

const recharge: RechargeMessage = {
  slots: [{ slot: 0, remainingSeconds: 3.5, totalSeconds: 5 }],
  spent: [2],
  queued: 1,
};

/** A selection (ADR-0056): its shape is all a parser checks. */
const COSMETICS = {
  ids: ["frame-bronze", "title-veteran"],
  at: 1_700_000_000_000,
  sig: "c0".repeat(64),
};

/** Each parser, with the one fixture it must round-trip. */
const lobbyJoin: PeerLobbyJoin = {
  protocolVersion: PROTOCOL_VERSION,
  name: "Mhenlo",
  guildTag: "vb",
  heroRank: 0,
  guildCape: null,
  admission: null,
  rejoinToken: null,
  relayPub: null,
  playerPubkey: "9a".repeat(32),
  ascentMorale: 0,
  ranked: null,
  cosmetics: COSMETICS,
};

/** A queued join's proof (#871): a ticket id and a signature, as hex. */
const admission = { seatKey: "ab".repeat(32), admissionSig: "cd".repeat(64) };

/** A party's consent to its proposal (#1078). */
const partyConsent = {
  memberKey: "ab".repeat(32),
  consent: "ef".repeat(64),
  claim: { rating: 1234, asOf: 1_795_000_000 },
};

/** A party-proposal of `members`, as given (#1078), for a 2v2 (#1766). */
function proposalOf(members: readonly string[]) {
  return { groupId: "12".repeat(32), members, mode: "random-arena-2v2" };
}

/** A party-formed of `members`, as given, each with a consent. */
function partyOf(members: readonly string[]) {
  return {
    groupId: "12".repeat(32),
    members,
    consents: members.map(() => "ef".repeat(64)),
    claims: members.map((_, i) => ({ rating: 800 + i, asOf: i })),
  };
}

const lobbyState: WireLobbyState = {
  code: "ACDEFG",
  phase: "in-match",
  mode: "gvg",
  mapId: "isle",
  teamSize: 8,
  open: true,
  hostId: "peer-1",
  matchId: "match-2",
  players: [
    {
      id: "peer-1/local",
      name: "Host",
      guildTag: "VIBE",
      heroRank: 0,
      team: 0,
      ready: true,
      isHost: true,
      bot: false,
      away: false,
      playerPubkey: "1f".repeat(32),
    },
    {
      id: "peer-3",
      name: "Watcher",
      guildTag: null,
      heroRank: 0,
      team: null,
      ready: false,
      isHost: false,
      bot: false,
      away: false,
      playerPubkey: "3e".repeat(32),
    },
    {
      id: "bot-1",
      name: "Monk Bot",
      guildTag: null,
      heroRank: 0,
      team: 1,
      ready: true,
      isHost: false,
      bot: true,
      away: false,
      playerPubkey: null,
    },
  ],
  countdownSeconds: null,
  queueNonce: null,
  warmup: false,
  ascentRound: null,
  ascentLock: null,
  teamKept: null,
  teamLobby: null,
};

/** One side of a Team Lobby in its claim (#1458), as its own members see it. */
const teamSide = {
  size: 2,
  captainId: "peer-1/local",
  proposals: [
    {
      proposerId: "peer-1/local",
      members: [
        { primary: "monk", secondary: null },
        { primary: "warrior", secondary: "monk" },
      ],
      voterIds: ["peer-1/local", "peer-2"],
    },
  ],
  presetVoterIds: [],
  chosen: {
    proposerId: "peer-1/local",
    reason: "votes",
    presetName: null,
    members: [
      { primary: "monk", secondary: null },
      { primary: "warrior", secondary: "monk" },
    ],
  },
  claims: ["peer-2", null],
} as const;

/** A Team Lobby's state, as a member of team 0 gets it. */
const teamLobbyState: WireLobbyState = {
  ...lobbyState,
  phase: "team-lobby",
  matchId: null,
  teamLobby: { stage: "claim", forQueue: false, sides: [teamSide, null] },
};

const ping = { id: 3, x: 200, y: 150.5, byId: "peer-1", remaining: 2.6 };
const trap = {
  id: 2,
  skillId: "ranger.barbed-trap",
  team: 1,
  x: 40,
  y: -20,
  layer: 0,
  radius: 81,
  endsAt: 92.5,
  durationSeconds: 90,
};

const strokeCall = {
  kind: "stroke",
  strokeId: 2,
  points: [
    [120.5, 40],
    [130, 44.25],
  ],
};
const stroke = {
  id: 7,
  byId: "peer-1",
  strokeId: 2,
  points: [
    [120.5, 40],
    [130, 44.25],
  ],
  remaining: 4,
};
const longest = Array.from({ length: MAX_STROKE_POINTS }, (_, i) => [i, i * 2]);

const calls = { target: { targetId: "peer-2", callerId: "peer-1" }, pings: [ping] };

const chatLine = { channel: "all", fromId: "peer-2", name: "Ann", team: 0, text: "gg" };
const sharedTrack = { from: "peer-2", trackId: "ruins", source: "s(`bd sd`).gain(0.8)" };

/** A proposed member's build (#1811): ids only. */
const proposalBuild = {
  skills: ["warrior.backbreaker", null, null, null, null, null, null, "warrior.frenzy"],
  mainHand: "sword",
  offHand: null,
};

/** A handover (#4753): a key, settings, one member on a team, one spectating, one removed. */
const handover: WireLobbyHandover = {
  code: "aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789-_aBcDE", // pragma: allowlist secret
  mode: "hosted-game",
  mapId: "test-arena",
  teamSize: 4,
  open: true,
  teams: [
    { playerPubkey: "ab".repeat(32), team: 1 },
    { playerPubkey: "cd".repeat(32), team: null },
  ],
  removedKeys: ["ef".repeat(32)],
};

const VALID: readonly [string, (value: unknown) => unknown, unknown][] = [
  ["hello", parsePeerHello, hello],
  ["rejoining hello", parsePeerHello, { ...hello, rejoin: { playerId: "peer-2" } }],
  ["untagged hello (#1406)", parsePeerHello, { ...hello, guildTag: null }],
  // The host sanitises it: a bad tag on the wire is still a hello.
  ["hello with a bad tag (#1406)", parsePeerHello, { ...hello, guildTag: "[x] " }],
  ["uncaped hello (#1422)", parsePeerHello, { ...hello, guildCape: null }],
  ["caped lobby-join (#1422)", parsePeerLobbyJoin, { ...lobbyJoin, guildCape: CAPE }],
  ["rejoin-challenge", parsePeerRejoinChallenge, challenge],
  ["seat-dropped (#3772)", parsePeerSeatDropped, { playerId: "p1", expired: false }],
  ["rejoin-proof", parsePeerRejoinProof, proof],
  ["key-challenge (#1681)", parseWireKeyChallenge, { nonce: TOKEN }],
  ["key-proof (#1681)", parseWireKeyProof, keyProof],
  ["key-proven (#1681)", parseWireKeyProven, { mac: keyProof.mac }],
  ["welcome", parsePeerWelcome, welcome],
  ["refuse", parsePeerRefuse, refuse],
  ["observe (#480)", parsePeerObserve, observe],
  ["observing (#480)", parsePeerObserving, observing],
  ["refuse a player watching (#480)", parsePeerRefuse, { ...refuse, reason: "not-a-spectator" }],
  ["refuse a past match (#480)", parsePeerRefuse, { ...refuse, reason: "wrong-match" }],
  ["snapshot", parseWireSnapshotPart, snapshot],
  [
    "snapshot that is a delta (#5797)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      since: 41,
      patches: [
        { id: "peer-2", x: 5, statuses: [] },
        { id: "peer-4" },
        { ...player, id: "peer-5" },
      ],
      gone: ["peer-3"],
      players: [player],
    },
  ],
  ["roster (#5797)", parseWireRosterPart, roster],
  ["last of three roster parts (#5797)", parseWireRosterPart, { ...roster, part: 2, parts: 3 }],
  [
    "roster with a creature",
    parseWireRosterPart,
    { ...roster, entries: [playerEntry, minionEntry] },
  ],
  [
    "roster with a spirit and its aura's reach (#3306)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        {
          ...minionEntry,
          name: "Favorable Winds",
          creature: {
            ...minionEntry.creature,
            kind: "spirit",
            look: "binding-spirit",
            auraRadius: 1190,
          },
        },
      ],
    },
  ],
  [
    "roster with a binding spirit and the skill that summoned it (#5511)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        {
          ...minionEntry,
          name: "Shelter",
          creature: {
            ...minionEntry.creature,
            kind: "spirit",
            look: "binding-spirit",
            auraRadius: 1190,
            skillId: "ritualist.shelter",
          },
        },
      ],
    },
  ],
  [
    "roster with a map's creature no skill summoned (#5511)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        { ...minionEntry, creature: { ...minionEntry.creature, ownerId: null, skillId: null } },
      ],
    },
  ],
  [
    "roster with a rat (#3315)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        {
          ...minionEntry,
          id: "rat/0",
          name: "Rat",
          creature: { ...minionEntry.creature, ownerId: null, kind: "critter", look: "rat" },
        },
      ],
    },
  ],
  [
    "roster with a pet on Heel (#1110)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        {
          ...minionEntry,
          name: "Wolf",
          creature: {
            ownerId: "peer-1",
            kind: "pet",
            look: "beast",
            mode: "heel",
            armedAttack: null,
            leaderId: null,
            auraRadius: null,
            skillId: null,
          },
        },
      ],
    },
  ],
  [
    "roster with a pet whose next blow is armed (#1167)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        playerEntry,
        {
          ...minionEntry,
          name: "Wolf",
          creature: {
            ownerId: "peer-1",
            kind: "pet",
            look: "beast",
            mode: "fight",
            armedAttack: { skillId: "ranger.brutal-strike", endsAt: 12.1 },
            leaderId: null,
            auraRadius: null,
            skillId: null,
          },
        },
      ],
    },
  ],
  [
    "snapshot with an exploited corpse (#466)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, dead: true, corpseExploited: true }] },
  ],
  [
    "snapshot with a foe, its energy left out (#5806)",
    parseWireSnapshotPart,
    { ...snapshot, players: [foe] },
  ],
  [
    "roster with every player and creature there may be",
    parseWireRosterPart,
    { ...roster, entries: Array.from({ length: MAX_WIRE_ACTORS }, () => minionEntry) },
  ],
  [
    "snapshot with a maintained enchantment (#837)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      players: [{ ...player, statuses: [{ ...status, endsAt: null, durationSeconds: null }] }],
    },
  ],
  [
    "snapshot with a spirit and a body wearing its aura (#1064)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      players: [
        {
          ...player,
          statuses: [{ ...status, endsAt: null, durationSeconds: null, casterId: "peer-1/c1" }],
        },
        minion,
      ],
    },
  ],
  [
    "roster with a map's priest, owned by nobody (#1186)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        {
          ...minionEntry,
          name: "Priest",
          creature: {
            ownerId: null,
            kind: "priest",
            look: "priest",
            mode: null,
            armedAttack: null,
            leaderId: null,
            auraRadius: null,
            skillId: null,
          },
        },
      ],
    },
  ],
  ["last of three snapshot parts", parseWireSnapshotPart, { ...snapshot, part: 2, parts: 3 }],
  ["snapshot with flags and a held stand (#1225)", parseWireSnapshotPart, flagged],
  [
    "snapshot with flags at spawn and on the stand, nobody holding it (#1225)",
    parseWireSnapshotPart,
    {
      ...flagged,
      flags: [
        { team: 0, place: "spawn", carrierId: null, x: null, y: null, layer: null },
        { team: 1, place: "stand", carrierId: null, x: null, y: null, layer: null },
      ],
      stand: { holder: null, heldSeconds: 0 },
      aggression: [],
    },
  ],
  ["snapshot with relics and an altar (#1374)", parseWireSnapshotPart, relicked],
  [
    "snapshot with a relic resting on its altar (#4631)",
    parseWireSnapshotPart,
    {
      ...relicked,
      relics: [{ team: 0, place: "altar", carrierId: null, x: null, y: null, layer: null }],
    },
  ],
  ["snapshot with a held altar (#1377)", parseWireSnapshotPart, hill],
  ["snapshot with capture points (#1378)", parseWireSnapshotPart, shrined],
  ["snapshot with gates (#2691)", parseWireSnapshotPart, { ...snapshot, gates: [true, false] }],
  [
    "snapshot with a floor cracked as far as it goes (#3068)",
    parseWireSnapshotPart,
    { ...snapshot, decks: [{ up: true, cracks: MAX_WIRE_CRACKS }] },
  ],
  [
    "welcome with a gate (#2691)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: [
          {
            wall: { kind: "rect", x: 0, y: 0, width: 8, height: 90 },
            opener: { kind: "plate", plate: { x: 50, y: 50 }, team: null },
            blocks: "all",
          },
        ],
      },
    },
  ],
  [
    "welcome with a switch and its gate (#3025)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: [
          {
            wall: { kind: "rect", x: 0, y: 0, width: 8, height: 90 },
            opener: { kind: "switch" },
            blocks: "all",
          },
        ],
        switches: [{ id: "lever", layer: 0, position: { x: 50, y: 50 } }],
      },
    },
  ],
  [
    "snapshot with switches (#3025)",
    parseWireSnapshotPart,
    { ...snapshot, switches: [true, false] },
  ],
  [
    "welcome with a teleport (#3030)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        teleports: [
          {
            id: "portal",
            from: {
              layer: 0,
              area: {
                kind: "polygon",
                points: [
                  { x: 10, y: 10 },
                  { x: 50, y: 10 },
                  { x: 50, y: 50 },
                ],
              },
            },
            to: { layer: 1, position: { x: 300, y: 300 } },
          },
        ],
      },
    },
  ],
  [
    "snapshot with teleports (#3030)",
    parseWireSnapshotPart,
    { ...snapshot, teleports: [true, false] },
  ],
  [
    "welcome with a barrier and a breakable wall (#3031)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: [
          {
            wall: { kind: "rect", x: 0, y: 0, width: 10, height: 100 },
            opener: { kind: "switch" },
            blocks: "bodies-and-shots",
          },
        ],
        breakables: [
          {
            id: "crack",
            layer: 0,
            wall: { kind: "rect", x: 100, y: 100, width: 20, height: 200 },
            maxHealth: 800,
          },
        ],
      },
    },
  ],
  [
    "snapshot with breakables (#3031)",
    parseWireSnapshotPart,
    { ...snapshot, breakables: [800, 0] },
  ],
  ["combat batch", parseWireCombatBatch, combatBatch],
  ["skill-bar", parseWireSkillBar, skillBar],
  [
    "skill bar at rank 16, a superior rune and headgear on 12 (#1140)",
    parseWireSkillBar,
    { ...skillBar, ranks: { "monk.healing-prayers": 16 } },
  ],
  ["weapon-sets (#489)", parseWireWeaponSets, weaponSets],
  ["weapon-sets with a swap queued", parseWireWeaponSets, { ...weaponSets, active: 1, pending: 0 }],
  ["ended", parseWireEnded, ended],
  [
    "ended by a wipe (#846)",
    parseWireEnded,
    { ...ended, winningTeam: 1, endReason: "annihilation", summary: [] },
  ],
  [
    "a bot's summary row, no signet (#2822)",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, signet: null }] },
  ],
  [
    "ended at time by morale (#846)",
    parseWireEnded,
    { ...ended, endReason: "morale", summary: [] },
  ],
  [
    "ended with a full summary (#1057)",
    parseWireEnded,
    {
      ...ended,
      summary: Array.from({ length: MAX_LOBBY_PLAYERS }, (_, i) => ({
        ...summaryRow,
        id: `player-${String(i)}`,
        team: i % 2 === 0 ? 0 : 1,
      })),
    },
  ],
  [
    "snapshot ended by a wipe (#846)",
    parseWireSnapshotPart,
    { ...snapshot, phase: "finished", winningTeam: 0, endReason: "annihilation" },
  ],
  [
    "snapshot ended by morale (#846)",
    parseWireSnapshotPart,
    { ...snapshot, phase: "finished", winningTeam: null, endReason: "morale" },
  ],
  [
    "snapshot waiting for players (#3818)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      phase: "waiting",
      preMatch: { joined: 3, expected: 4, secondsLeft: null, spawns },
    },
  ],
  [
    "snapshot counting down (#3818)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      phase: "countdown",
      preMatch: { joined: 4, expected: 4, secondsLeft: 7, spawns },
    },
  ],
  ["refused", parseCastRefused, refused],
  ["refused attack", parseCastRefused, { kind: "attack", reason: "no-weapon" }],
  ["recharge", parseRecharge, recharge],
  ["adrenaline", parseAdrenaline, { slots: [0, 0, 225, 0, 37.5, 0, 0, 0], lossInSeconds: 12.5 }],
  ["adrenaline, every slot empty", parseAdrenaline, { slots: [0, 0], lossInSeconds: null }],
  ["adrenaline for an empty bar", parseAdrenaline, { slots: [], lossInSeconds: null }],
  [
    "chain",
    parseChainMarks,
    {
      marks: [
        { targetId: "peer-2", role: "lead", remainingSeconds: 15 },
        { targetId: "peer-3", role: "off-hand", remainingSeconds: 3.25 },
        { targetId: "peer-4", role: "dual", remainingSeconds: 0 },
      ],
    },
  ],
  ["chain with no marks", parseChainMarks, { marks: [] }],
  ["bye", parsePeerBye, {}],
  ["scene ready (#3852)", parsePeerSceneReady, {}],
  ["call on a foe", parsePeerCall, { kind: "target", targetId: "peer-2" }],
  ["ping", parsePeerCall, { kind: "ping", x: 120.5, y: 40 }],
  ["a compass stroke (#2391)", parsePeerCall, strokeCall],
  [
    "a compass stroke as long as it gets (#2391)",
    parsePeerCall,
    { ...strokeCall, points: longest },
  ],
  ["strokes (#2391)", parseWireStrokes, { segments: [stroke] }],
  ["no strokes, a welcome's to a team that drew none (#2391)", parseWireStrokes, { segments: [] }],
  [
    "every stroke the wire carries, each as long as it gets (#2391)",
    parseWireStrokes,
    { segments: Array.from({ length: MAX_WIRE_STROKES }, () => ({ ...stroke, points: longest })) },
  ],
  ["calls", parseWireCalls, calls],
  ["calls with none", parseWireCalls, { target: null, pings: [] }],
  [
    "calls with every ping a team shows (#730)",
    parseWireCalls,
    { target: null, pings: Array.from({ length: 32 }, () => ping) },
  ],
  ["traps (#1105)", parseWireTraps, { traps: [{ ...trap }] }],
  ["no traps (#1105)", parseWireTraps, { traps: [] }],
  [
    "every trap the wire carries (#1105)",
    parseWireTraps,
    { traps: Array.from({ length: MAX_WIRE_GROUND_EFFECTS }, () => trap) },
  ],
  [
    "respawns (#3367)",
    parseWireRespawns,
    {
      respawns: [
        { id: "p1", respawnIn: 5 },
        { id: "p2", respawnIn: null },
      ],
    },
  ],
  ["no respawns (#3367)", parseWireRespawns, { respawns: [] }],
  ["capes (#3554)", parseWireCapes, { capes: [{ id: "p1", cape: CAPE }] }],
  ["no capes (#3554)", parseWireCapes, { capes: [] }],
  [
    "cosmetics (ADR-0056)",
    parseWireSeatCosmetics,
    { id: "p1", playerPubkey: "9a".repeat(32), cosmetics: COSMETICS },
  ],
  [
    "an empty selection, signed (ADR-0056)",
    parseWireSeatCosmetics,
    { id: "p1", playerPubkey: "9a".repeat(32), cosmetics: { ...COSMETICS, ids: [] } },
  ],
  ["chat (#479)", parsePeerChat, { channel: "team", text: "spike the monk" }],
  ["shared-track (#2745)", parseWireSharedTrack, sharedTrack],
  [
    "shared-track at the cap (#2745)",
    parseWireSharedTrack,
    { ...sharedTrack, source: "x".repeat(MAX_SHARED_SOURCE_BYTES - 2) },
  ],
  [
    "share-track (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: "ruins", source: sharedTrack.source },
  ],
  [
    "chat as long as the wire takes (#479)",
    parsePeerChat,
    { channel: "all", text: "x".repeat(MAX_WIRE_CHAT_TEXT) },
  ],
  ["chat-line (#479)", parseWireChatLine, chatLine],
  ["chat-line from a spectator (#479)", parseWireChatLine, { ...chatLine, team: null }],
  ["chat-throttled (#479)", parseWireLobbyNote, { kind: "chat-throttled", reason: "" }],
  ["lobby-join", parsePeerLobbyJoin, lobbyJoin],
  [
    "lobby-join of a ranked seat (#3573)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ranked: { characterId: "char-1", prev: "0".repeat(64) } },
  ],
  ["queued lobby-join (#871)", parsePeerLobbyJoin, { ...lobbyJoin, admission }],
  ["untagged lobby-join (#1406)", parsePeerLobbyJoin, { ...lobbyJoin, guildTag: null }],
  ["returning lobby-join (#2157)", parsePeerLobbyJoin, { ...lobbyJoin, rejoinToken: TOKEN }],
  ["lobby-seat and its ack (#2157, #5804)", parsePeerLobbySeat, { rejoinToken: TOKEN }],
  ["lobby-challenge (#2706)", parsePeerLobbyChallenge, { nonce: "5c".repeat(32) }],
  ["lobby-proof (#2706)", parsePeerLobbyProof, { sig: "d4".repeat(64) }],
  ["lobby-join with a relay key (#2529)", parsePeerLobbyJoin, { ...lobbyJoin, relayPub: PUB }],
  [
    "lobby-join carrying Ascent morale (#2686)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ascentMorale: -30 },
  ],
  ["relay-offers (#2529)", parsePeerRelayOffers, relayOffers],
  ["relay-offers of no holder (#2529)", parsePeerRelayOffers, { holders: [], members: [] }],
  ["relay-cred to the host (#2529)", parsePeerRelayCredOut, { to: "p".repeat(64), seal: SEAL }],
  ["relay-cred from the host (#2529)", parsePeerRelayCredIn, { from: "p", seal: SEAL }],
  ["relay ask (#5804)", parseRelayAsk, { kind: "ask", peerId: "p".repeat(64), pub: PUB, at: 0 }],
  ["relay-admit (#2527)", parsePeerRelayAdmit, { peerId: "p".repeat(64), pub: PUB }],
  ["relay-holding on (#2527)", parsePeerRelayHolding, { on: true }],
  ["relay-holding off (#2527)", parsePeerRelayHolding, { on: false }],
  ["lobby-hello (#871)", parsePeerLobbyHello, {}],
  ["lobby-leave (#1764)", parsePeerLobbyLeave, {}],
  ["lobby-welcome (#871)", parseWireLobbyWelcome, { hostSig: "ef".repeat(64) }],
  ["stay-together yes (#882)", parsePeerStayTogether, { memberKey: "ab".repeat(32) }],
  ["stay-together no (#882)", parsePeerStayTogether, { memberKey: null }],
  [
    "party-formed of two (#882, #1078)",
    parseWirePartyFormed,
    partyOf(["ab".repeat(32), "cd".repeat(32)]),
  ],
  [
    "party-formed of four (#882)",
    parseWirePartyFormed,
    partyOf(["1", "2", "3", "4"].map((digit) => digit.repeat(64))),
  ],
  [
    "party-proposal of two (#1078)",
    parseWirePartyProposal,
    proposalOf(["ab".repeat(32), "cd".repeat(32)]),
  ],
  [
    "party-proposal led by its host, the rest sorted (#1766)",
    parseWirePartyProposal,
    proposalOf(["ef".repeat(32), "ab".repeat(32), "cd".repeat(32)]),
  ],
  ["party-consent (#1078)", parsePeerPartyConsent, partyConsent],
  ["party-split (#882)", parseWirePartySplit, {}],
  [
    "lobby-move (#1553)",
    parseWireLobbyMove,
    { code: "aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789-_aBcDE" }, // pragma: allowlist secret
  ],
  ["a lobby handed over (#4753)", parseWireLobbyHandover, handover],
  [
    "a lobby handed over with nobody carried (#4753)",
    parseWireLobbyHandover,
    { ...handover, open: false, teams: [], removedKeys: [] },
  ],
  [
    "lobby-heir to the successor (#4753)",
    parseWireLobbyHeir,
    { code: handover.code, successor: "ab".repeat(32), handover },
  ],
  [
    "lobby-heir to a follower (#4753)",
    parseWireLobbyHeir,
    { code: handover.code, successor: "ab".repeat(32), handover: null },
  ],
  [
    "lobby-heir of no handover (#4753)",
    parseWireLobbyHeir,
    { code: null, successor: null, handover: null },
  ],
  [
    "counting-down lobby-state (#871)",
    parseWireLobbyState,
    { ...lobbyState, phase: "starting", matchId: null, countdownSeconds: 3 },
  ],
  ["lobby-state", parseWireLobbyState, lobbyState],
  [
    "queued lobby-state (#1766)",
    parseWireLobbyState,
    { ...lobbyState, phase: "queued", matchId: null, queueNonce: "ab".repeat(32) },
  ],
  [
    "lobby-state of a queued party's warmup (#3899)",
    parseWireLobbyState,
    { ...lobbyState, phase: "in-match", queueNonce: "ab".repeat(32), warmup: true },
  ],
  [
    "queued Heroes' Ascent lobby-state at its last round (#1996)",
    parseWireLobbyState,
    {
      ...lobbyState,
      mode: "heroes-ascent",
      phase: "queued",
      matchId: null,
      queueNonce: "ab".repeat(32),
      ascentRound: 3,
      ascentLock: {
        slots: [
          { slot: 0, claimedBy: "peer-a" },
          { slot: 1, claimedBy: null },
        ],
      },
    },
  ],
  ["waiting lobby-state", parseWireLobbyState, { ...lobbyState, phase: "waiting", matchId: null }],
  ["lobby-state of a kept team (#3815)", parseWireLobbyState, { ...lobbyState, teamKept: true }],
  [
    "lobby-state of a changed party (#3815)",
    parseWireLobbyState,
    { ...lobbyState, teamKept: false },
  ],
  ["choose-team", parseWireLobbyCommand, { kind: "choose-team", team: 1 }],
  ["spectate", parseWireLobbyCommand, { kind: "choose-team", team: null }],
  ["ready", parseWireLobbyCommand, { kind: "ready", ready: false }],
  ["select-map", parseWireLobbyCommand, { kind: "select-map", mapId: "isle" }],
  ["select-team-size (#2104)", parseWireLobbyCommand, { kind: "select-team-size", size: 8 }],
  ["select-team-size of one (#2104)", parseWireLobbyCommand, { kind: "select-team-size", size: 1 }],
  ["select-mode (#1526)", parseWireLobbyCommand, { kind: "select-mode", mode: "heroes-ascent" }],
  ["start", parseWireLobbyCommand, { kind: "start" }],
  ["remove-member (#2746)", parseWireLobbyCommand, { kind: "remove-member", id: "peer-2" }],
  [
    "find-match (#1766)",
    parseWireLobbyCommand,
    { kind: "find-match", ascentRound: null, again: false },
  ],
  [
    "find-match again after a Team Arena win (#3815)",
    parseWireLobbyCommand,
    { kind: "find-match", ascentRound: null, again: true },
  ],
  [
    "find-match at a Heroes' Ascent round (#1996)",
    parseWireLobbyCommand,
    { kind: "find-match", ascentRound: 2, again: false },
  ],
  ["leave-queue (#1766)", parseWireLobbyCommand, { kind: "leave-queue" }],
  ["start-warmup (#3899)", parseWireLobbyCommand, { kind: "start-warmup" }],
  ["end-warmup (#3899)", parseWireLobbyCommand, { kind: "end-warmup" }],
  ["Team Lobby lobby-state (#1458)", parseWireLobbyState, teamLobbyState],
  [
    "Hosted Game's Team Lobby lobby-state, a side of one (#2104)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamSize: 1,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [{ ...teamSide, size: 1, claims: [null] }, null],
      },
    },
  ],
  [
    "Team Lobby lobby-state in its vote, with a preset team chosen (#2148)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "vote",
        forQueue: false,
        sides: [
          { ...teamSide, proposals: [], presetVoterIds: ["peer-2"], chosen: null, claims: [] },
          {
            ...teamSide,
            captainId: null,
            chosen: {
              ...teamSide.chosen,
              proposerId: null,
              reason: "preset",
              presetName: "Balanced 4v4",
            },
          },
        ],
      },
    },
  ],
  [
    "propose a slot (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 1, size: 2, name: "Sunrise Spike", build: { name: "Devona" } },
  ],
  [
    "propose a slot of a Team Build named as long as allowed, in any script (#4941)",
    parseWireLobbyCommand,
    {
      kind: "propose",
      slot: 0,
      size: 1,
      name: "𝔄".repeat(MAX_TEAM_BUILD_NAME_WIRE / 2),
      build: {},
    },
  ],
  ["withdraw a proposal (#1458)", parseWireLobbyCommand, { kind: "propose", slot: null }],
  ["vote (#1458)", parseWireLobbyCommand, { kind: "vote", proposerId: "peer-2" }],
  [
    "vote for a random preset team (#4447)",
    parseWireLobbyCommand,
    { kind: "vote", proposerId: null },
  ],
  ["claim (#1458)", parseWireLobbyCommand, { kind: "claim", slot: 1 }],
  [
    "set-profile (#3548)",
    parseWireLobbyCommand,
    {
      kind: "set-profile",
      name: "Mhenlo",
      guildTag: "vb",
      heroRank: 3,
      guildCape: CAPE,
      cosmetics: COSMETICS,
    },
  ],
  [
    "set-profile with no guild (#3548)",
    parseWireLobbyCommand,
    {
      kind: "set-profile",
      name: "Mhenlo",
      guildTag: null,
      heroRank: 0,
      guildCape: null,
      cosmetics: COSMETICS,
    },
  ],
  [
    "a team plan's human seat (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 0, size: 4, memberKey: "ab".repeat(32), build: { name: "Devona" } },
  ],
  [
    "a team plan's bot seat (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 7, size: 8, memberKey: null, build: { name: "Mhenlo" } },
  ],
  [
    "a party of eight, an 8v8 side (ADR-0042)",
    parseWirePartyFormed,
    partyOf(["1", "2", "3", "4", "5", "6", "7", "8"].map((digit) => digit.repeat(64))),
  ],
  ["map pick refusal (#1994)", parseWireLobbyNote, { kind: "refused", reason: "not-pickable" }],
  ["Team Lobby refusal (#1458)", parseWireLobbyNote, { kind: "refused", reason: "slot-taken" }],
  ["start-rejected", parseWireLobbyNote, { kind: "start-rejected", reason: "not-ready" }],
  [
    "start-rejected with a size (#5849)",
    parseWireLobbyNote,
    { kind: "start-rejected", reason: "team-too-big", detail: 4 },
  ],
  [
    "notice with a team (#2104)",
    parseWireLobbyNote,
    { kind: "notice", reason: "team-full", team: 2 },
  ],
  [
    "notice with a count and a team (#5849)",
    parseWireLobbyNote,
    { kind: "notice", reason: "team-size-too-small", detail: 3, team: 1 },
  ],
  ["lobby refusal", parseWireLobbyNote, { kind: "refused", reason: "lobby-full" }],
  ["fell-through (#871)", parseWireLobbyNote, { kind: "refused", reason: "fell-through" }],
  [
    "match-start",
    parseWireMatchStart,
    { mapId: "isle", matchId: "match-2", teamPlanRejected: false },
  ],
  [
    "a proposal's builds, a whole side (#1811)",
    parseWireTeamProposalBuilds,
    {
      proposerId: "peer-1",
      name: "Sunrise Spike",
      builds: Array.from({ length: 8 }, () => proposalBuild),
    },
  ],
];

const long = "x".repeat(MAX_WIRE_STRING + 1);

/** One malformed message per rule. */
const MALFORMED: readonly [string, (value: unknown) => unknown, unknown][] = [
  [
    "a proposal's builds past a side (#1811)",
    parseWireTeamProposalBuilds,
    { proposerId: "peer-1", name: "Spike", builds: Array.from({ length: 9 }, () => proposalBuild) },
  ],
  [
    "a proposal's build of seven skills (#1811)",
    parseWireTeamProposalBuilds,
    {
      proposerId: "peer-1",
      name: "Spike",
      builds: [{ ...proposalBuild, skills: proposalBuild.skills.slice(1) }],
    },
  ],
  [
    "a proposal's build with a number for a weapon (#1811)",
    parseWireTeamProposalBuilds,
    { proposerId: "peer-1", name: "Spike", builds: [{ ...proposalBuild, mainHand: 1 }] },
  ],
  [
    "a proposal's builds with no proposer (#1811)",
    parseWireTeamProposalBuilds,
    { name: "Spike", builds: [] },
  ],
  ["a call of an unknown kind (#443)", parsePeerCall, { kind: "focus", targetId: "peer-2" }],
  ["a call with no target (#443)", parsePeerCall, { kind: "target" }],
  ["a remove-member with no id (#2746)", parseWireLobbyCommand, { kind: "remove-member" }],
  [
    "a set-profile with no name (#3548)",
    parseWireLobbyCommand,
    { kind: "set-profile", guildTag: null, heroRank: 0, guildCape: null, cosmetics: COSMETICS },
  ],
  [
    "a set-profile past the top hero rank (#3548)",
    parseWireLobbyCommand,
    {
      kind: "set-profile",
      name: "Mhenlo",
      guildTag: null,
      heroRank: 16,
      guildCape: null,
      cosmetics: COSMETICS,
    },
  ],
  [
    "a set-profile with a numeric guild tag (#3548)",
    parseWireLobbyCommand,
    {
      kind: "set-profile",
      name: "Mhenlo",
      guildTag: 7,
      heroRank: 0,
      guildCape: null,
      cosmetics: COSMETICS,
    },
  ],
  [
    "a set-profile with no cosmetics (ADR-0056)",
    parseWireLobbyCommand,
    { kind: "set-profile", name: "Mhenlo", guildTag: null, heroRank: 0, guildCape: null },
  ],
  [
    "a remove-member with an id past the wire's (#2746)",
    parseWireLobbyCommand,
    { kind: "remove-member", id: long },
  ],
  ["a ping at NaN (#443)", parsePeerCall, { kind: "ping", x: Number.NaN, y: 0 }],
  ["a ping with a string for y (#443)", parsePeerCall, { kind: "ping", x: 0, y: "0" }],
  ["a stroke of one point (#2391)", parsePeerCall, { ...strokeCall, points: [[1, 2]] }],
  [
    "a stroke of one point too many (#2391)",
    parsePeerCall,
    { ...strokeCall, points: [...longest, [0, 0]] },
  ],
  [
    "a stroke through Infinity (#2391)",
    parsePeerCall,
    {
      ...strokeCall,
      points: [
        [0, 0],
        [Number.POSITIVE_INFINITY, 1],
      ],
    },
  ],
  [
    "a stroke with a point of three (#2391)",
    parsePeerCall,
    {
      ...strokeCall,
      points: [
        [0, 0],
        [1, 2, 3],
      ],
    },
  ],
  ["a stroke with no id (#2391)", parsePeerCall, { kind: "stroke", points: strokeCall.points }],
  [
    "strokes with one segment too many (#2391)",
    parseWireStrokes,
    { segments: Array.from({ length: MAX_WIRE_STROKES + 1 }, () => stroke) },
  ],
  [
    "strokes with a segment of one point (#2391)",
    parseWireStrokes,
    { segments: [{ ...stroke, points: [[1, 2]] }] },
  ],
  [
    "strokes with a segment of NaN (#2391)",
    parseWireStrokes,
    {
      segments: [
        {
          ...stroke,
          points: [
            [0, 0],
            [Number.NaN, 1],
          ],
        },
      ],
    },
  ],
  [
    "strokes with a segment running backwards (#2391)",
    parseWireStrokes,
    { segments: [{ ...stroke, remaining: -1 }] },
  ],
  [
    "strokes with a segment that outlives a stroke (#2391)",
    parseWireStrokes,
    { segments: [{ ...stroke, remaining: STROKE_SECONDS + 0.001 }] },
  ],
  [
    "a call with a target id past the cap (#443)",
    parsePeerCall,
    { kind: "target", targetId: "x".repeat(MAX_WIRE_STRING + 1) },
  ],
  [
    "calls with one ping too many (#443)",
    parseWireCalls,
    { target: null, pings: Array.from({ length: MAX_WIRE_PINGS + 1 }, () => ping) },
  ],
  ["calls with no pings (#443)", parseWireCalls, { target: null }],
  ["traps without a list (#1105)", parseWireTraps, {}],
  [
    "one trap too many (#1105)",
    parseWireTraps,
    { traps: Array.from({ length: MAX_WIRE_GROUND_EFFECTS + 1 }, () => trap) },
  ],
  ["respawns without a list (#3367)", parseWireRespawns, {}],
  ["a respawn of no time (#3367)", parseWireRespawns, { respawns: [{ id: "p1" }] }],
  [
    "a respawn in part of a second (#3367)",
    parseWireRespawns,
    { respawns: [{ id: "p1", respawnIn: 2.5 }] },
  ],
  ["a respawn in the past (#3367)", parseWireRespawns, { respawns: [{ id: "p1", respawnIn: -1 }] }],
  ["a trap of no radius (#1105)", parseWireTraps, { traps: [{ ...trap, radius: 0 }] }],
  ["a trap with no skill (#1105)", parseWireTraps, { traps: [{ ...trap, skillId: 3 }] }],
  [
    "calls with a target and no caller (#443)",
    parseWireCalls,
    { ...calls, target: { targetId: "peer-2" } },
  ],
  [
    "calls with a ping running backwards (#443)",
    parseWireCalls,
    { target: null, pings: [{ ...ping, remaining: -1 }] },
  ],

  ["chat on a guild channel (#479)", parsePeerChat, { channel: "guild", text: "hi" }],
  ["chat without text (#479)", parsePeerChat, { channel: "all" }],
  ["chat with numeric text (#479)", parsePeerChat, { channel: "all", text: 7 }],
  [
    "chat past the wire's bound (#479)",
    parsePeerChat,
    { channel: "all", text: "x".repeat(MAX_WIRE_CHAT_TEXT + 1) },
  ],
  ["chat-line on team 3 (#479, #2683)", parseWireChatLine, { ...chatLine, team: 3 }],
  ["chat-line without a sender (#479)", parseWireChatLine, { ...chatLine, fromId: undefined }],
  [
    "a share-track one byte over the cap (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: "ruins", source: "x".repeat(MAX_SHARED_SOURCE_BYTES - 1) },
  ],
  [
    "a share-track over the cap in UTF-8 bytes, not in characters (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: "ruins", source: "é".repeat(MAX_SHARED_SOURCE_BYTES / 2) },
  ],
  [
    "a share-track over the cap once escaped (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: "ruins", source: "\u0001".repeat(MAX_SHARED_SOURCE_BYTES / 4) },
  ],
  [
    "a share-track naming its sender (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: "ruins", source: "s()", from: "someone" },
  ],
  [
    "a share-track without a track (#2745)",
    parseWireLobbyCommand,
    { kind: "share-track", trackId: 7, source: "s()" },
  ],
  [
    "a shared-track with an extra field (#2745)",
    parseWireSharedTrack,
    { ...sharedTrack, name: "x" },
  ],
  ["a shared-track without a sender (#2745)", parseWireSharedTrack, { ...sharedTrack, from: 1 }],
  ["chat-line with a long name (#479)", parseWireChatLine, { ...chatLine, name: long }],
  [
    "chat-line past the wire's bound (#479)",
    parseWireChatLine,
    { ...chatLine, text: "x".repeat(MAX_WIRE_CHAT_TEXT + 1) },
  ],

  ["not an object", parsePeerHello, "hello"],
  ["an array", parsePeerHello, [hello]],
  ["null", parseWireSnapshotPart, null],
  ["hello without a name", parsePeerHello, { ...hello, name: undefined }],
  ["hello without a guild tag (#1406)", parsePeerHello, { ...hello, guildTag: undefined }],
  ["hello with a numeric guild tag (#1406)", parsePeerHello, { ...hello, guildTag: 7 }],
  ["hello with hero rank 16 (#2702)", parsePeerHello, { ...hello, heroRank: 16 }],
  ["hello with a fractional hero rank (#2702)", parsePeerHello, { ...hello, heroRank: 1.5 }],
  ["lobby-join with hero rank 16 (#2702)", parsePeerLobbyJoin, { ...lobbyJoin, heroRank: 16 }],
  [
    "lobby-join with no ranked field (#3573)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ranked: undefined },
  ],
  [
    "lobby-join of a ranked seat with no character (#3573)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ranked: { characterId: "", prev: "0".repeat(64) } },
  ],
  [
    "lobby-join of a ranked seat with a short prev (#3573)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ranked: { characterId: "char-1", prev: "0".repeat(63) } },
  ],
  [
    "lobby-join without a guild tag (#1406)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, guildTag: undefined },
  ],
  [
    "roster of a player without a guild tag (#1406)",
    parseWireRosterPart,
    { ...roster, entries: [{ ...playerEntry, guildTag: undefined }] },
  ],
  ["capes of a seat with no id (#3554)", parseWireCapes, { capes: [{ cape: CAPE }] }],
  [
    "capes of a seat in a cape of no such colour (#3554)",
    parseWireCapes,
    { capes: [{ id: "p1", cape: { ...CAPE, main: "red" } }] },
  ],
  ["capes of a seat in no cape (#3554)", parseWireCapes, { capes: [{ id: "p1", cape: null }] }],
  [
    "a selection of 13 ids (ADR-0056)",
    parseWireCosmetics,
    {
      ...COSMETICS,
      ids: Array.from({ length: MAX_COSMETIC_IDS + 1 }, (_, i) => `id-${String(i)}`),
    },
  ],
  [
    "a cosmetic id of 33 characters (ADR-0056)",
    parseWireCosmetics,
    { ...COSMETICS, ids: ["x".repeat(MAX_COSMETIC_ID_LENGTH + 1)] },
  ],
  ["an unsigned selection (ADR-0056)", parseWireCosmetics, { ids: [], at: 0 }],
  ["a selection at a fraction of a ms (ADR-0056)", parseWireCosmetics, { ...COSMETICS, at: 0.5 }],
  [
    "cosmetics of a seat with no key (ADR-0056)",
    parseWireSeatCosmetics,
    { id: "p1", playerPubkey: null, cosmetics: COSMETICS },
  ],
  [
    "a lobby join with no cosmetics (ADR-0056)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, cosmetics: undefined },
  ],
  [
    "summary row without a guild tag (#1406)",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, guildTag: undefined }] },
  ],
  ["hello with a numeric version", parsePeerHello, { ...hello, protocolVersion: 2 }],
  ["bye with a field", parsePeerBye, { reason: "x" }],
  ["bye that is not an object", parsePeerBye, null],
  ["scene ready with a field (#3852)", parsePeerSceneReady, { tick: 3 }],
  ["scene ready that is not an object (#3852)", parsePeerSceneReady, null],
  ["hello without a rejoin", parsePeerHello, { ...hello, rejoin: undefined }],
  ["hello with an undefined in its build", parsePeerHello, { ...hello, build: { x: undefined } }],
  ["hello with a NaN in its build", parsePeerHello, { ...hello, build: [NaN] }],
  ["hello with a rejoin but no player", parsePeerHello, { ...hello, rejoin: { token: TOKEN } }],
  ["hello rejoining a long player id", parsePeerHello, { ...hello, rejoin: { playerId: long } }],
  ["challenge with a short nonce", parsePeerRejoinChallenge, { ...challenge, nonce: "0f" }],
  ["challenge with a long nonce", parsePeerRejoinChallenge, { ...challenge, nonce: `${TOKEN}0` }],
  [
    "challenge with an uppercase nonce",
    parsePeerRejoinChallenge,
    { ...challenge, nonce: TOKEN.toUpperCase() },
  ],
  ["challenge without a player", parsePeerRejoinChallenge, { nonce: TOKEN }],
  ["seat-dropped without expired", parsePeerSeatDropped, { playerId: "p1" }],
  ["seat-dropped with a string expired", parsePeerSeatDropped, { playerId: "p1", expired: "no" }],
  ["seat-dropped with a long player id", parsePeerSeatDropped, { playerId: long, expired: true }],
  ["challenge with a long player id", parsePeerRejoinChallenge, { ...challenge, playerId: long }],
  ["proof with a short proof", parsePeerRejoinProof, { ...proof, proof: TOKEN }],
  ["proof with a long proof", parsePeerRejoinProof, { ...proof, proof: `${proof.proof}a` }],
  ["proof in upper case", parsePeerRejoinProof, { ...proof, proof: proof.proof.toUpperCase() }],
  ["proof without a proof", parsePeerRejoinProof, { playerId: "peer-2" }],
  ["proof without a player", parsePeerRejoinProof, { proof: proof.proof }],
  ["proof with a numeric proof", parsePeerRejoinProof, { ...proof, proof: 7 }],
  ["key challenge with a short nonce", parseWireKeyChallenge, { nonce: "0f" }],
  ["key challenge with a long nonce", parseWireKeyChallenge, { nonce: `${TOKEN}0` }],
  ["key challenge without a nonce", parseWireKeyChallenge, {}],
  ["key proof with a short nonce", parseWireKeyProof, { ...keyProof, nonce: "0f" }],
  [
    "key proof with an uppercase nonce",
    parseWireKeyProof,
    { ...keyProof, nonce: TOKEN.toUpperCase() },
  ],
  ["key proof with a short mac", parseWireKeyProof, { ...keyProof, mac: TOKEN }],
  ["key proof with a long mac", parseWireKeyProof, { ...keyProof, mac: `${keyProof.mac}b` }],
  ["key proof without a mac", parseWireKeyProof, { nonce: TOKEN }],
  ["key proven with a short mac", parseWireKeyProven, { mac: TOKEN }],
  ["key proven with an uppercase mac", parseWireKeyProven, { mac: keyProof.mac.toUpperCase() }],
  ["key proven with a numeric mac", parseWireKeyProven, { mac: 7 }],
  ["welcome without a rejoin token", parsePeerWelcome, { ...welcome, rejoinToken: undefined }],
  ["welcome with a zero tick", parsePeerWelcome, { ...welcome, tickIntervalMs: 0 }],
  ["welcome with an infinite tick", parsePeerWelcome, { ...welcome, tickIntervalMs: Infinity }],
  ["welcome without a map", parsePeerWelcome, { ...welcome, map: null }],
  ["welcome without a time limit", parsePeerWelcome, { ...welcome, timeLimitSeconds: undefined }],
  ["welcome with a zero time limit", parsePeerWelcome, { ...welcome, timeLimitSeconds: 0 }],
  [
    "welcome with a NaN wall",
    parsePeerWelcome,
    {
      ...welcome,
      map: { ...welcome.map, walls: [{ kind: "rect", x: NaN, y: 0, width: 1, height: 1 }] },
    },
  ],
  [
    "welcome with an unknown wall",
    parsePeerWelcome,
    { ...welcome, map: { ...welcome.map, walls: [{ kind: "circle", x: 0, y: 0 }] } },
  ],
  ["refuse with an unknown reason", parsePeerRefuse, { ...refuse, reason: "banned" }],
  ["observe without a match", parsePeerObserve, { protocolVersion: PROTOCOL_VERSION }],
  ["observe with a long match id", parsePeerObserve, { ...observe, matchId: long }],
  ["observe with a numeric version", parsePeerObserve, { ...observe, protocolVersion: 2 }],
  ["observing without a map", parsePeerObserving, { ...observing, map: null }],
  ["observing with a zero tick", parsePeerObserving, { ...observing, tickIntervalMs: 0 }],
  ["observing with a negative delay", parsePeerObserving, { ...observing, delaySeconds: -1 }],
  ["observing without a delay", parsePeerObserving, { ...observing, delaySeconds: undefined }],
  ["observing with a zero time limit", parsePeerObserving, { ...observing, timeLimitSeconds: 0 }],
  ["snapshot without parts (#662)", parseWireSnapshotPart, { ...snapshot, parts: undefined }],
  ["snapshot without flags (#1225)", parseWireSnapshotPart, { ...snapshot, flags: undefined }],
  ["snapshot without a stand (#1225)", parseWireSnapshotPart, { ...snapshot, stand: undefined }],
  [
    "snapshot without aggression (#1226)",
    parseWireSnapshotPart,
    { ...snapshot, aggression: undefined },
  ],
  [
    "snapshot with three teams' aggression (#1226)",
    parseWireSnapshotPart,
    { ...flagged, aggression: [1, 2, 3] },
  ],
  [
    "snapshot with negative aggression (#1226)",
    parseWireSnapshotPart,
    { ...flagged, aggression: [-1, 0] },
  ],
  [
    "snapshot with three flags (#1225)",
    parseWireSnapshotPart,
    { ...flagged, flags: [...flagged.flags, ...flagged.flags.slice(1)] },
  ],
  [
    "snapshot with a carried flag and no carrier (#1225)",
    parseWireSnapshotPart,
    {
      ...flagged,
      flags: [{ team: 0, place: "carried", carrierId: null, x: null, y: null, layer: null }],
    },
  ],
  [
    "snapshot with a flag on an altar (#4631)",
    parseWireSnapshotPart,
    {
      ...flagged,
      flags: [{ team: 0, place: "altar", carrierId: null, x: null, y: null, layer: null }],
    },
  ],
  [
    "snapshot with a flag on the ground nowhere (#1225)",
    parseWireSnapshotPart,
    { ...flagged, flags: [{ team: 1, place: "ground", carrierId: null, x: null, y: 2, layer: 0 }] },
  ],
  [
    "snapshot with a flag at its spawn and a carrier (#1225)",
    parseWireSnapshotPart,
    {
      ...flagged,
      flags: [{ team: 1, place: "spawn", carrierId: "peer-1", x: null, y: null, layer: null }],
    },
  ],
  [
    "snapshot with a flag of team 2 (#1225)",
    parseWireSnapshotPart,
    {
      ...flagged,
      flags: [{ team: 2, place: "spawn", carrierId: null, x: null, y: null, layer: null }],
    },
  ],
  [
    "snapshot with a stand held for negative time (#1225)",
    parseWireSnapshotPart,
    { ...flagged, stand: { holder: 0, heldSeconds: -1 } },
  ],
  ["snapshot without relics (#1374)", parseWireSnapshotPart, { ...snapshot, relics: undefined }],
  ["snapshot without an altar (#1374)", parseWireSnapshotPart, { ...snapshot, altar: undefined }],
  [
    "welcome with more gates than a map holds (#2691)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: Array.from({ length: MAX_WIRE_TOGGLES + 1 }, () => ({
          wall: { kind: "rect", x: 0, y: 0, width: 8, height: 90 },
          opener: { kind: "plate", plate: { x: 50, y: 50 }, team: null },
          blocks: "all",
        })),
      },
    },
  ],
  [
    // A guest draws each crack: a hostile host's 1e9 would hang its tab.
    "snapshot with a floor cracked past any floor's count (#3068)",
    parseWireSnapshotPart,
    { ...snapshot, decks: [{ up: true, cracks: MAX_WIRE_CRACKS + 1 }] },
  ],
  [
    "snapshot with a gate that is not a boolean (#2691)",
    parseWireSnapshotPart,
    { ...snapshot, gates: [1] },
  ],
  [
    "welcome with a gate whose opener is no kind (#3025)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: [
          {
            wall: { kind: "rect", x: 0, y: 0, width: 8, height: 90 },
            opener: { kind: "lever" },
            blocks: "all",
          },
        ],
      },
    },
  ],
  [
    "welcome with a switch off every layer (#3025)",
    parsePeerWelcome,
    {
      ...welcome,
      map: { ...welcome.map, switches: [{ id: "lever", layer: -1, position: { x: 50, y: 50 } }] },
    },
  ],
  [
    "snapshot without switches (#3025)",
    parseWireSnapshotPart,
    { ...snapshot, switches: undefined },
  ],
  [
    "welcome without breakables (#3031)",
    parsePeerWelcome,
    { ...welcome, map: { ...welcome.map, breakables: undefined } },
  ],
  [
    "welcome with a gate that says not what it blocks (#3031)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        gates: [
          {
            wall: { kind: "rect", x: 0, y: 0, width: 10, height: 100 },
            opener: { kind: "switch" },
          },
        ],
      },
    },
  ],
  [
    "welcome with a breakable wall of no health (#3031)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        breakables: [
          {
            id: "crack",
            layer: 0,
            wall: { kind: "rect", x: 1, y: 1, width: 2, height: 2 },
            maxHealth: 0,
          },
        ],
      },
    },
  ],
  [
    "snapshot without breakables (#3031)",
    parseWireSnapshotPart,
    { ...snapshot, breakables: undefined },
  ],
  [
    "snapshot with a breakable below 0 (#3031)",
    parseWireSnapshotPart,
    { ...snapshot, breakables: [-1] },
  ],
  [
    "welcome without teleports (#3030)",
    parsePeerWelcome,
    { ...welcome, map: { ...welcome.map, teleports: undefined } },
  ],
  [
    "welcome with a teleport whose entry is a rect (#3030)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        teleports: [
          {
            id: "portal",
            from: { layer: 0, area: { kind: "rect", x: 0, y: 0, width: 9, height: 9 } },
            to: { layer: 0, position: { x: 300, y: 300 } },
          },
        ],
      },
    },
  ],
  [
    "welcome with a teleport to no layer (#3030)",
    parsePeerWelcome,
    {
      ...welcome,
      map: {
        ...welcome.map,
        teleports: [
          {
            id: "portal",
            from: { layer: 0, area: { kind: "polygon", points: [{ x: 1, y: 1 }] } },
            to: { layer: 0.5, position: { x: 300, y: 300 } },
          },
        ],
      },
    },
  ],
  [
    "snapshot without teleports (#3030)",
    parseWireSnapshotPart,
    { ...snapshot, teleports: undefined },
  ],
  [
    "snapshot with a player missing teleportReadyAt (#3030)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, teleportReadyAt: undefined }] },
  ],
  [
    "snapshot without capture points (#1378)",
    parseWireSnapshotPart,
    { ...snapshot, capturePoints: undefined },
  ],
  [
    "snapshot with a capture point past full (#1378)",
    parseWireSnapshotPart,
    { ...shrined, capturePoints: [{ x: 1, y: 1, layer: 0, owner: 0, capturer: 0, progress: 1.5 }] },
  ],
  [
    "snapshot with a capture point of a third team (#1378)",
    parseWireSnapshotPart,
    { ...shrined, capturePoints: [{ x: 1, y: 1, layer: 0, owner: 2, capturer: 2, progress: 1 }] },
  ],
  [
    "snapshot with one capture point too many (#1378)",
    parseWireSnapshotPart,
    {
      ...shrined,
      capturePoints: Array.from({ length: MAX_WIRE_CAPTURE_POINTS + 1 }, () => ({
        x: 1,
        y: 1,
        layer: 0,
        owner: null,
        capturer: null,
        progress: 0,
      })),
    },
  ],
  [
    "snapshot with a relic on the stand (#1374)",
    parseWireSnapshotPart,
    {
      ...relicked,
      relics: [{ team: 0, place: "stand", carrierId: null, x: null, y: null, layer: null }],
    },
  ],
  [
    "snapshot with a relic on the ground nowhere (#1374)",
    parseWireSnapshotPart,
    {
      ...relicked,
      relics: [{ team: 1, place: "ground", carrierId: null, x: 1, y: null, layer: 0 }],
    },
  ],
  [
    "snapshot with an altar nowhere (#1374)",
    parseWireSnapshotPart,
    { ...relicked, altar: { x: 1100 } },
  ],
  [
    "snapshot without an altar holder (#1377)",
    parseWireSnapshotPart,
    { ...hill, altarHolder: undefined },
  ],
  [
    "snapshot with an altar held by team 2 (#1377)",
    parseWireSnapshotPart,
    { ...hill, altarHolder: 2 },
  ],
  [
    "snapshot with an altar held for negative seconds (#1377)",
    parseWireSnapshotPart,
    { ...hill, altarHeldSeconds: -1 },
  ],
  ["snapshot without since (#5797)", parseWireSnapshotPart, { ...snapshot, since: undefined }],
  ["snapshot since its own tick (#5797)", parseWireSnapshotPart, { ...snapshot, since: 42 }],
  ["snapshot since a negative tick (#5797)", parseWireSnapshotPart, { ...snapshot, since: -1 }],
  ["snapshot without patches (#5797)", parseWireSnapshotPart, { ...snapshot, patches: undefined }],
  ...[
    { x: 5 },
    { id: 3, x: 5 },
    { id: "peer-2", x: "5" },
    { id: "peer-2", name: "Mhenlo" },
    { id: "peer-2", x: null },
    { id: "peer-2", walking: 1 },
    { id: "peer-2", statuses: [{}] },
    { id: "peer-2", dead: false, corpseExploited: true },
    null,
  ].map((change): [string, (value: unknown) => unknown, unknown] => [
    `snapshot with the change ${JSON.stringify(change)} (#5797)`,
    parseWireSnapshotPart,
    { ...snapshot, since: 41, patches: [change] },
  ]),
  [
    "snapshot with more patches than there may be bodies (#5797)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      since: 41,
      patches: Array.from({ length: MAX_WIRE_ACTORS + 1 }, () => ({ id: "peer-2" })),
    },
  ],
  [
    "keyframe with a change (#5797)",
    parseWireSnapshotPart,
    { ...snapshot, since: null, patches: [{ id: "peer-2" }] },
  ],
  ["snapshot without gone (#5797)", parseWireSnapshotPart, { ...snapshot, gone: undefined }],
  [
    "snapshot with a gone id that is no string (#5797)",
    parseWireSnapshotPart,
    { ...snapshot, since: 41, gone: [3] },
  ],
  [
    "snapshot with more gone than there may be (#5797)",
    parseWireSnapshotPart,
    { ...snapshot, since: 41, gone: Array.from({ length: MAX_WIRE_ACTORS + 1 }, () => "peer-3") },
  ],
  [
    "keyframe with somebody gone (#5797)",
    parseWireSnapshotPart,
    { ...snapshot, since: null, gone: ["peer-3"] },
  ],
  ["roster without a tick (#5797)", parseWireRosterPart, { ...roster, tick: undefined }],
  ["roster in zero parts (#5797)", parseWireRosterPart, { ...roster, parts: 0 }],
  [
    "roster in more parts than there may be (#5797)",
    parseWireRosterPart,
    { ...roster, parts: MAX_ROSTER_PARTS + 1 },
  ],
  ["roster part past its parts (#5797)", parseWireRosterPart, { ...roster, part: 1, parts: 1 }],
  [
    "roster with more bodies than there may be (#5797)",
    parseWireRosterPart,
    { ...roster, entries: Array.from({ length: MAX_WIRE_ACTORS + 1 }, () => playerEntry) },
  ],
  ["snapshot in zero parts", parseWireSnapshotPart, { ...snapshot, parts: 0 }],
  [
    "snapshot in too many parts",
    parseWireSnapshotPart,
    { ...snapshot, part: 0, parts: MAX_SNAPSHOT_PARTS + 1 },
  ],
  ["snapshot part past its parts", parseWireSnapshotPart, { ...snapshot, part: 1, parts: 1 }],
  ["snapshot with a negative part", parseWireSnapshotPart, { ...snapshot, part: -1 }],
  ["snapshot with a fractional part", parseWireSnapshotPart, { ...snapshot, part: 0.5, parts: 2 }],
  ["snapshot with a negative tick", parseWireSnapshotPart, { ...snapshot, tick: -1 }],
  ["snapshot with a fractional tick", parseWireSnapshotPart, { ...snapshot, tick: 1.5 }],
  ["snapshot with one score", parseWireSnapshotPart, { ...snapshot, score: [1] }],
  ["snapshot with three scores", parseWireSnapshotPart, { ...snapshot, score: [1, 0, 0] }],
  ["snapshot with an unknown phase", parseWireSnapshotPart, { ...snapshot, phase: "paused" }],
  ["snapshot without preMatch", parseWireSnapshotPart, { ...snapshot, preMatch: undefined }],
  [
    "snapshot with more joined than expected",
    parseWireSnapshotPart,
    { ...snapshot, preMatch: { joined: 5, expected: 4, secondsLeft: null, spawns } },
  ],
  [
    "snapshot with a fractional countdown",
    parseWireSnapshotPart,
    { ...snapshot, preMatch: { joined: 4, expected: 4, secondsLeft: 2.5, spawns } },
  ],
  [
    "snapshot without spawns (#3909)",
    parseWireSnapshotPart,
    { ...snapshot, preMatch: { joined: 4, expected: 4, secondsLeft: 7 } },
  ],
  [
    "snapshot with a spawn of no place (#3909)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      preMatch: { joined: 4, expected: 4, secondsLeft: 7, spawns: [{ id: "p1", x: 0, layer: 0 }] },
    },
  ],
  [
    "snapshot with a spawn of no id (#3909)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      preMatch: {
        joined: 4,
        expected: 4,
        secondsLeft: 7,
        spawns: [{ id: 3, x: 0, y: 0, layer: 0 }],
      },
    },
  ],
  [
    "snapshot with a spawn on a fractional layer (#3909)",
    parseWireSnapshotPart,
    {
      ...snapshot,
      preMatch: {
        joined: 4,
        expected: 4,
        secondsLeft: 7,
        spawns: [{ id: "p1", x: 0, y: 0, layer: 0.5 }],
      },
    },
  ],
  ["snapshot with team 2 winning", parseWireSnapshotPart, { ...snapshot, winningTeam: 2 }],
  ["snapshot ended by host-left", parseWireSnapshotPart, { ...snapshot, endReason: "host-left" }],
  [
    "snapshot with too many players",
    parseWireSnapshotPart,
    { ...snapshot, players: Array.from({ length: MAX_WIRE_ACTORS + 1 }, () => player) },
  ],
  [
    "roster with a creature of an unknown kind",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ownerId: "peer-1", kind: "golem", mode: null } }],
    },
  ],
  [
    "roster with a creature whose owner is neither a peer nor null (#1186)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, ownerId: 7 } }],
    },
  ],
  [
    "roster with a pet in an unknown mode (#1110)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ownerId: "peer-1", kind: "pet", mode: "sit" } }],
    },
  ],
  [
    "roster with a creature that does not say its mode (#1110)",
    parseWireRosterPart,
    { ...roster, entries: [{ ...minionEntry, creature: { ownerId: "peer-1", kind: "pet" } }] },
  ],
  [
    "roster with a creature of an unknown look (#1162)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ownerId: "peer-1", kind: "minion", look: "golem" } }],
    },
  ],
  [
    "roster with a creature that does not say how it looks (#1162)",
    parseWireRosterPart,
    { ...roster, entries: [{ ...minionEntry, creature: { ownerId: "peer-1", kind: "minion" } }] },
  ],
  [
    "roster with a creature that does not say whether its next blow is armed (#1167)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, armedAttack: undefined } }],
    },
  ],
  [
    "roster with an armed attack that never lapses (#1167)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        {
          ...minionEntry,
          creature: {
            ...minionEntry.creature,
            armedAttack: { skillId: "ranger.brutal-strike", endsAt: Number.POSITIVE_INFINITY },
            leaderId: null,
          },
        },
      ],
    },
  ],
  [
    "roster with a creature that does not say how far its aura reaches (#3306)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, auraRadius: undefined } }],
    },
  ],
  [
    "roster with a creature whose summoning skill is a number (#5511)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, skillId: 7 } }],
    },
  ],
  [
    "roster with a creature that does not say which skill summoned it (#5511)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, skillId: undefined } }],
    },
  ],
  [
    "roster with an aura of a fractional reach (#3306)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [{ ...minionEntry, creature: { ...minionEntry.creature, auraRadius: 1190.5 } }],
    },
  ],
  [
    "roster with an armed attack of no skill (#1167)",
    parseWireRosterPart,
    {
      ...roster,
      entries: [
        { ...minionEntry, creature: { ...minionEntry.creature, armedAttack: { endsAt: 12.1 } } },
      ],
    },
  ],
  [
    "roster with a creature with no owner",
    parseWireRosterPart,
    { ...roster, entries: [{ ...minionEntry, creature: { kind: "minion", mode: null } }] },
  ],
  [
    "roster with a player that does not say whether it is a creature",
    parseWireRosterPart,
    { ...roster, entries: [{ ...playerEntry, creature: undefined }] },
  ],
  [
    "roster with a player on team 2",
    parseWireRosterPart,
    { ...roster, entries: [{ ...playerEntry, team: 2 }] },
  ],
  [
    "snapshot with an infinite health",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, health: Infinity }] },
  ],
  [
    "snapshot with a layer past the highest",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, layer: 4 }] },
  ],
  [
    "snapshot with a negative layer",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, layer: -1 }] },
  ],
  [
    "snapshot with a fractional layer",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, layer: 0.5 }] },
  ],
  [
    "snapshot with no layer",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, layer: undefined }] },
  ],
  [
    "snapshot with an absent target",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, targetId: undefined }] },
  ],
  [
    "snapshot with a string for dead",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, dead: "no" }] },
  ],
  [
    "snapshot with a living player whose corpse was exploited (#466)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, dead: false, corpseExploited: true }] },
  ],
  [
    "snapshot with a player that does not say whether its corpse was exploited (#466)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, corpseExploited: undefined }] },
  ],
  [
    "snapshot with too many statuses",
    parseWireSnapshotPart,
    {
      ...snapshot,
      players: [
        { ...player, statuses: Array.from({ length: MAX_WIRE_STATUSES + 1 }, () => status) },
      ],
    },
  ],
  ...[-1, 1.5, "crippled", MAX_WIRE_STATUS_INDEX + 1].map(
    (index): [string, (value: unknown) => unknown, unknown] => [
      `snapshot with status index ${String(index)}`,
      parseWireSnapshotPart,
      { ...snapshot, players: [{ ...player, statuses: [{ ...status, status: index }] }] },
    ],
  ),
  ...(
    [
      ["endsAt", -0.1],
      ["endsAt", NaN],
      ["endsAt", Infinity],
      ["endsAt", undefined],
      ["durationSeconds", 0],
      ["durationSeconds", -1],
      ["durationSeconds", Infinity],
      ["durationSeconds", undefined],
      // Both times or neither (#837): one alone is malformed.
      ["endsAt", null],
      ["durationSeconds", null],
      ["casterId", 7],
      ["casterId", null],
      ["casterId", long],
    ] as const
  ).map(([field, value]): [string, (value: unknown) => unknown, unknown] => [
    `snapshot with a status's ${field} ${String(value).slice(0, 12)} (#803)`,
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, statuses: [{ ...status, [field]: value }] }] },
  ]),
  [
    "snapshot with a bare status index (#803)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, statuses: [3] }] },
  ],
  [
    "snapshot with a player missing a field",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, castTotal: undefined }] },
  ],
  [
    "roster with a player not saying whether it is a bot (#1193)",
    parseWireRosterPart,
    { ...roster, entries: [{ ...playerEntry, bot: undefined }] },
  ],
  ...(["swingElapsed", "swingTotal"] as const).map(
    (field): [string, (value: unknown) => unknown, unknown] => [
      `snapshot with a player without ${field} (#560)`,
      parseWireSnapshotPart,
      { ...snapshot, players: [{ ...player, [field]: undefined }] },
    ],
  ),
  ...ENERGY_FIELDS.flatMap((field): [string, (value: unknown) => unknown, unknown][] => [
    [
      `snapshot with a player's energy fields but ${field} (#5806)`,
      parseWireSnapshotPart,
      { ...snapshot, players: [{ ...player, [field]: undefined }] },
    ],
    [
      `snapshot with a foe's ${field} alone (#5806)`,
      parseWireSnapshotPart,
      { ...snapshot, players: [{ ...foe, [field]: player[field] }] },
    ],
  ]),
  ...(["healthPips", "energyPips"] as const).flatMap(
    (field): [string, (value: unknown) => unknown, unknown][] =>
      [undefined, 1.5, MAX_WIRE_PIPS + 1, -MAX_WIRE_PIPS - 1, "3"].map((value) => [
        `snapshot with a player's ${field} ${String(value)} (#504)`,
        parseWireSnapshotPart,
        { ...snapshot, players: [{ ...player, [field]: value }] },
      ]),
  ),
  ...[undefined, 2.5, MAX_WIRE_MORALE + 1, MIN_WIRE_MORALE - 1, "-15"].map(
    (value): [string, (value: unknown) => unknown, unknown] => [
      `snapshot with a player's morale ${String(value)} (#843)`,
      parseWireSnapshotPart,
      { ...snapshot, players: [{ ...player, morale: value }] },
    ],
  ),
  ...[undefined, 1.5, -1, MAX_WIRE_SIGNET + 1, "42"].map(
    (value): [string, (value: unknown) => unknown, unknown] => [
      `roster with a player's signet ${String(value)} (#2805)`,
      parseWireRosterPart,
      { ...roster, entries: [{ ...playerEntry, signet: value }] },
    ],
  ),
  [
    "snapshot with a player missing knockdownRemaining (#545)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, knockdownRemaining: undefined }] },
  ],
  [
    "snapshot with a player missing invulnerableSeconds (#1233)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, invulnerableSeconds: undefined }] },
  ],
  [
    "snapshot with a player missing overcast (#461)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, overcast: undefined }] },
  ],
  [
    "snapshot with a string for a player's overcast (#461)",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, overcast: "5" }] },
  ],
  [
    "snapshot with a string for walking",
    parseWireSnapshotPart,
    { ...snapshot, players: [{ ...player, walking: "yes" }] },
  ],
  ["snapshot without projectiles", parseWireSnapshotPart, { ...snapshot, projectiles: undefined }],
  [
    "snapshot with too many projectiles",
    parseWireSnapshotPart,
    {
      ...snapshot,
      projectiles: Array.from({ length: MAX_WIRE_PROJECTILES + 1 }, () => snapshot.projectiles[0]),
    },
  ],
  [
    "snapshot with a projectile that never lands",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], flightSeconds: 0 }] },
  ],
  [
    "snapshot with a projectile whose spell is not a string",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], skillId: 7 }] },
  ],
  [
    "snapshot with a projectile that does not say whether it carries a spell",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], skillId: undefined }] },
  ],
  [
    "snapshot with a projectile whose attack skill is a number",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], attackSkillId: 7 }] },
  ],
  [
    "snapshot with a projectile whose attack skill is an object",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], attackSkillId: { id: "x" } }] },
  ],
  [
    "snapshot with a projectile that does not say whether it carries an attack skill",
    parseWireSnapshotPart,
    { ...snapshot, projectiles: [{ ...snapshot.projectiles[0], attackSkillId: undefined }] },
  ],
  [
    "snapshot without ground effects",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: undefined },
  ],
  [
    "snapshot with too many ground effects",
    parseWireSnapshotPart,
    {
      ...snapshot,
      groundEffects: Array.from(
        { length: MAX_WIRE_GROUND_EFFECTS + 1 },
        () => snapshot.groundEffects[0],
      ),
    },
  ],
  [
    "snapshot with a ground effect of no radius",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: [{ ...snapshot.groundEffects[0], radius: 0 }] },
  ],
  [
    "snapshot with a ground effect wider than any area",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: [{ ...snapshot.groundEffects[0], radius: MAX_WIRE_RADIUS + 1 }] },
  ],
  [
    "snapshot with a ground effect on a third team",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: [{ ...snapshot.groundEffects[0], team: 2 }] },
  ],
  [
    "snapshot with a ground effect on no layer (#2979)",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: [{ ...snapshot.groundEffects[0], layer: undefined }] },
  ],
  [
    "snapshot with a ground effect above the highest layer (#2979)",
    parseWireSnapshotPart,
    { ...snapshot, groundEffects: [{ ...snapshot.groundEffects[0], layer: 4 }] },
  ],
  ["combat that is one entry, not a batch", parseWireCombatBatch, combat],
  [
    "combat batch with too many entries",
    parseWireCombatBatch,
    Array.from({ length: MAX_WIRE_COMBATS + 1 }, () => combat),
  ],
  ["combat with an unknown cause", parseWireCombatBatch, [{ ...combat, cause: "magic" }]],
  ["combat with an absent area", parseWireCombatBatch, [{ ...combat, area: undefined }]],
  [
    "combat with a zero radius",
    parseWireCombatBatch,
    [{ ...combat, area: { x: 0, y: 0, radius: 0 } }],
  ],
  [
    "combat with too wide a radius",
    parseWireCombatBatch,
    [{ ...combat, area: { x: 0, y: 0, radius: MAX_WIRE_RADIUS + 1 } }],
  ],
  [
    "combat with too many events",
    parseWireCombatBatch,
    [
      {
        ...combat,
        events: Array.from({ length: MAX_WIRE_EVENTS + 1 }, () => ({
          kind: "damage",
          targetId: null,
          amount: 1,
          skillId: null,
          statusId: null,
          durationSeconds: null,
          crit: false,
          fromId: null,
          energy: null,
        })),
      },
    ],
  ],
  [
    "combat with a NaN amount",
    parseWireCombatBatch,
    [{ ...combat, events: [{ ...combat.events[0], amount: NaN }] }],
  ],
  [
    "combat with an event missing its status",
    parseWireCombatBatch,
    [{ ...combat, events: [{ ...combat.events[0], statusId: undefined }] }],
  ],
  [
    "combat with a critical that is not a boolean",
    parseWireCombatBatch,
    [{ ...combat, events: [{ ...combat.events[0], crit: "yes" }] }],
  ],
  [
    "weapon-sets with three sets",
    parseWireWeaponSets,
    { ...weaponSets, sets: weaponSets.sets.slice(0, 3) },
  ],
  [
    "weapon-sets with five sets",
    parseWireWeaponSets,
    { ...weaponSets, sets: [...weaponSets.sets, null] },
  ],
  [
    "weapon-sets with set 1 empty",
    parseWireWeaponSets,
    { ...weaponSets, sets: [null, ...weaponSets.sets.slice(1)] },
  ],
  ["weapon-sets active on an empty set", parseWireWeaponSets, { ...weaponSets, active: 2 }],
  ["weapon-sets queued on an empty set", parseWireWeaponSets, { ...weaponSets, pending: 3 }],
  ["weapon-sets active past set 4", parseWireWeaponSets, { ...weaponSets, active: 4 }],
  [
    "weapon-sets with a numeric weapon",
    parseWireWeaponSets,
    { ...weaponSets, sets: [{ weaponId: 1, offhandId: null }, null, null, null] },
  ],
  ["weapon-sets without a pending", parseWireWeaponSets, { sets: weaponSets.sets, active: 0 }],
  [
    "skill bar with too many slots",
    parseWireSkillBar,
    { slots: Array.from({ length: MAX_WIRE_SLOTS + 1 }, () => null) },
  ],
  ["skill bar with an undefined slot", parseWireSkillBar, { slots: [undefined] }],
  [
    "skill bar with a string cost",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[0], energyCost: "5" }] },
  ],
  [
    "skill bar slot with a copy ending at no number (#1154)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[0], copyEndsAt: "32.4" }], ranks: skillBar.ranks },
  ],
  [
    "skill bar slot without copyEndsAt (#1154)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[0], copyEndsAt: undefined }], ranks: skillBar.ranks },
  ],
  [
    "skill bar slot with a copy's end and no life (#4236)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[2], copySeconds: null }], ranks: skillBar.ranks },
  ],
  [
    "skill bar slot with a copy's life and no end (#4236)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[0], copySeconds: 30 }], ranks: skillBar.ranks },
  ],
  [
    "skill bar slot with a copy that lives no time (#4236)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[2], copySeconds: 0 }], ranks: skillBar.ranks },
  ],
  [
    "skill bar slot without copySeconds (#4236)",
    parseWireSkillBar,
    { slots: [{ ...skillBar.slots[0], copySeconds: undefined }], ranks: skillBar.ranks },
  ],
  ["skill bar without ranks", parseWireSkillBar, { slots: skillBar.slots }],
  [
    "skill bar with a fractional rank",
    parseWireSkillBar,
    { ...skillBar, ranks: { "monk.healing-prayers": 11.5 } },
  ],
  [
    "skill bar at rank 17, past the most runes and headgear give",
    parseWireSkillBar,
    { ...skillBar, ranks: { "monk.healing-prayers": 17 } },
  ],
  [
    "skill bar with a negative rank",
    parseWireSkillBar,
    { ...skillBar, ranks: { "monk.healing-prayers": -1 } },
  ],
  [
    "skill bar with an attribute id of another shape",
    parseWireSkillBar,
    { ...skillBar, ranks: { Healing: 3 } },
  ],
  [
    "skill bar ranking __proto__",
    parseWireSkillBar,
    { ...skillBar, ranks: JSON.parse('{"__proto__": 3}') as unknown },
  ],
  [
    "skill bar with too many ranks",
    parseWireSkillBar,
    {
      ...skillBar,
      ranks: Object.fromEntries(
        Array.from({ length: MAX_WIRE_RANKS + 1 }, (_, i) => [
          `monk.attribute-${"a".repeat(i + 1)}`,
          1,
        ]),
      ),
    },
  ],
  ["ended by an unknown reason", parseWireEnded, { ...ended, endReason: "forfeit" }],
  ["ended without its teams (#3903)", parseWireEnded, { ...ended, teams: undefined }],
  ["ended with one team of two (#3903)", parseWireEnded, { ...ended, teams: [ended.teams[0]] }],
  [
    "ended with a bot holding a key (#3903)",
    parseWireEnded,
    { ...ended, teams: [{ players: [{ ...recordPlayer, bot: true }] }, ended.teams[1]] },
  ],
  [
    "ended with a template past GW1's longest (#3903)",
    parseWireEnded,
    {
      ...ended,
      teams: [{ players: [{ ...recordPlayer, template: "A".repeat(65) }] }, ended.teams[1]],
    },
  ],
  [
    "ended without a winner",
    parseWireEnded,
    { endReason: "score", summary: [], clearSeconds: null },
  ],
  ["ended without a summary", parseWireEnded, { winningTeam: null, endReason: "time" }],
  [
    "ended with a summary past the cap",
    parseWireEnded,
    { ...ended, summary: Array.from({ length: MAX_LOBBY_PLAYERS + 1 }, () => summaryRow) },
  ],
  [
    "summary row with a signet out of range (#2822)",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, signet: MAX_WIRE_SIGNET + 1 }] },
  ],
  [
    "summary row without a signet (#2822)",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, signet: undefined }] },
  ],
  [
    "ended with a negative tally",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, damage: -1 }] },
  ],
  [
    "ended with a fractional tally",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, kills: 1.5 }] },
  ],
  [
    "ended with a row on team 2",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, team: 2 }] },
  ],
  [
    "ended with a row missing a column",
    parseWireEnded,
    { ...ended, summary: [{ ...summaryRow, interrupts: undefined }] },
  ],
  ["refused with a negative slot", parseCastRefused, { ...refused, slot: -1 }],
  ["refused past the last slot", parseCastRefused, { ...refused, slot: MAX_WIRE_SLOTS }],
  [
    "recharge past the last slot",
    parseRecharge,
    { ...recharge, slots: [{ slot: MAX_WIRE_SLOTS, remainingSeconds: 1, totalSeconds: 5 }] },
  ],
  ["recharge spent past the last slot", parseRecharge, { ...recharge, spent: [MAX_WIRE_SLOTS] }],
  ["recharge spent not a slot", parseRecharge, { ...recharge, spent: ["0"] }],
  ["recharge with no spent list", parseRecharge, { slots: recharge.slots, queued: null }],
  ["recharge with no queued slot", parseRecharge, { slots: recharge.slots, spent: [] }],
  ["recharge queued past the last slot", parseRecharge, { ...recharge, queued: MAX_WIRE_SLOTS }],
  ["refused of an unknown kind", parseCastRefused, { kind: "move", reason: "stuck" }],
  ["adrenaline below 0", parseAdrenaline, { slots: [0, -25], lossInSeconds: null }],
  ["adrenaline lost in less than no time", parseAdrenaline, { slots: [25], lossInSeconds: -1 }],
  ["adrenaline with no loss time", parseAdrenaline, { slots: [25] }],
  ["adrenaline not a number", parseAdrenaline, { slots: ["25"] }],
  ["adrenaline past the last slot", parseAdrenaline, { slots: Array.from({ length: 9 }, () => 0) }],
  ["adrenaline with no slots", parseAdrenaline, {}],
  [
    "chain of an unknown role",
    parseChainMarks,
    { marks: [{ targetId: "peer-2", role: "triple", remainingSeconds: 15 }] },
  ],
  [
    "chain lasting less than no time",
    parseChainMarks,
    { marks: [{ targetId: "peer-2", role: "lead", remainingSeconds: -1 }] },
  ],
  [
    "chain lasting NaN",
    parseChainMarks,
    { marks: [{ targetId: "peer-2", role: "lead", remainingSeconds: NaN }] },
  ],
  [
    "chain past MAX_LOBBY_PLAYERS",
    parseChainMarks,
    {
      marks: Array.from({ length: MAX_LOBBY_PLAYERS + 1 }, (_, i) => ({
        targetId: `peer-${String(i)}`,
        role: "lead",
        remainingSeconds: 15,
      })),
    },
  ],
  ["chain with no marks list", parseChainMarks, {}],
  [
    "recharge with a NaN",
    parseRecharge,
    { ...recharge, slots: [{ slot: 0, remainingSeconds: NaN, totalSeconds: 5 }] },
  ],
  ["lobby-join without a name", parsePeerLobbyJoin, { protocolVersion: PROTOCOL_VERSION }],
  [
    "lobby-join without an admission (#871)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, admission: undefined },
  ],
  [
    "lobby-join with no Ascent morale (#2686)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ascentMorale: undefined },
  ],
  [
    "lobby-join with a text Ascent morale (#2686)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, ascentMorale: "-30" },
  ],
  [
    "lobby-join with an upper-case ticket id (#871)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, admission: { ...admission, seatKey: "AB".repeat(32) } },
  ],
  [
    "lobby-join with a short ticket id (#871)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, admission: { ...admission, seatKey: "ab".repeat(31) } },
  ],
  [
    "lobby-join with a long admission signature (#871)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, admission: { ...admission, admissionSig: "cd".repeat(65) } },
  ],
  [
    "lobby-join with an admission of no signature (#871)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, admission: { seatKey: admission.seatKey } },
  ],
  ["lobby-hello with a field (#871)", parsePeerLobbyHello, { ticketId: "ab".repeat(32) }],
  ["lobby-leave with a field (#1764)", parsePeerLobbyLeave, { reason: "bye" }],
  [
    "lobby-join without a rejoin token (#2157)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, rejoinToken: undefined },
  ],
  [
    "lobby-join with an upper-case rejoin token (#2157)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, rejoinToken: "0F".repeat(16) },
  ],
  [
    "lobby-join with a short rejoin token (#2157)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, rejoinToken: "0f".repeat(15) },
  ],
  ["lobby-seat of a null token (#2157)", parsePeerLobbySeat, { rejoinToken: null }],
  [
    "lobby-join without a player key (#2706)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, playerPubkey: undefined },
  ],
  [
    "lobby-join with an upper-case player key (#2706)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, playerPubkey: "9A".repeat(32) },
  ],
  [
    "lobby-join with a short player key (#2706)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, playerPubkey: "9a".repeat(31) },
  ],
  ["lobby-challenge of a short nonce (#2706)", parsePeerLobbyChallenge, { nonce: "5c".repeat(31) }],
  ["lobby-challenge of no nonce (#2706)", parsePeerLobbyChallenge, {}],
  ["lobby-proof of a long signature (#2706)", parsePeerLobbyProof, { sig: "d4".repeat(65) }],
  ["lobby-proof of a non-hex signature (#2706)", parsePeerLobbyProof, { sig: "zz".repeat(64) }],
  [
    "lobby-state of a human with no player key (#2706)",
    parseWireLobbyState,
    {
      ...lobbyState,
      players: lobbyState.players.map((member) => ({ ...member, playerPubkey: null })),
    },
  ],
  [
    "lobby-state of a bot with a player key (#2706)",
    parseWireLobbyState,
    {
      ...lobbyState,
      players: lobbyState.players.map((member) => ({ ...member, playerPubkey: "1f".repeat(32) })),
    },
  ],
  ["lobby-seat of a long token (#2157)", parsePeerLobbySeat, { rejoinToken: "0f".repeat(17) }],
  [
    "lobby-join without a relay key (#2529)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, relayPub: undefined },
  ],
  [
    "lobby-join of a short relay key (#2529)",
    parsePeerLobbyJoin,
    { ...lobbyJoin, relayPub: PUB.slice(1) },
  ],
  [
    "relay-offers of too many holders (#2529)",
    parsePeerRelayOffers,
    { ...relayOffers, holders: [...relayOffers.holders, "one-more"] },
  ],
  [
    "relay-offers of a member with a bad key (#2529)",
    parsePeerRelayOffers,
    { ...relayOffers, members: [{ peerId: "p", pub: `${PUB.slice(1)}=` }] },
  ],
  ["relay-offers of no members (#2529)", parsePeerRelayOffers, { holders: [] }],
  ["relay-cred of an overlong seal (#2529)", parsePeerRelayCredOut, { to: "p", seal: `${SEAL}s` }],
  [
    "relay-cred of a seal off its alphabet (#2529)",
    parsePeerRelayCredOut,
    { to: "p", seal: "a/b" },
  ],
  ["relay-cred to no one (#2529)", parsePeerRelayCredOut, { seal: SEAL }],
  ["relay-cred from no one (#2529)", parsePeerRelayCredIn, { to: "p", seal: SEAL }],
  ["relay-cred of a numeric seal (#2529)", parsePeerRelayCredIn, { from: "p", seal: 7 }],
  [
    "relay ask of another kind (#5804)",
    parseRelayAsk,
    { kind: "seal", peerId: "p", pub: PUB, at: 1 },
  ],
  [
    "relay ask of an empty peer id (#5804)",
    parseRelayAsk,
    { kind: "ask", peerId: "", pub: PUB, at: 1 },
  ],
  [
    "relay ask of a short key (#5804)",
    parseRelayAsk,
    { kind: "ask", peerId: "p", pub: PUB.slice(1), at: 1 },
  ],
  ["relay ask of no stamp (#5804)", parseRelayAsk, { kind: "ask", peerId: "p", pub: PUB }],
  [
    "relay ask of a string stamp (#5804)",
    parseRelayAsk,
    { kind: "ask", peerId: "p", pub: PUB, at: "1" },
  ],
  [
    "relay ask of a stamp before the epoch (#5804)",
    parseRelayAsk,
    { kind: "ask", peerId: "p", pub: PUB, at: -1 },
  ],
  [
    "relay ask of a fractional stamp (#5804)",
    parseRelayAsk,
    { kind: "ask", peerId: "p", pub: PUB, at: 1.5 },
  ],
  ["relay-admit of an empty peer id (#2527)", parsePeerRelayAdmit, { peerId: "", pub: PUB }],
  [
    "relay-admit of a long peer id (#2527)",
    parsePeerRelayAdmit,
    { peerId: "p".repeat(65), pub: PUB },
  ],
  ["relay-admit of a short key (#2527)", parsePeerRelayAdmit, { peerId: "p", pub: PUB.slice(1) }],
  [
    "relay-admit of a padded key (#2527)",
    parsePeerRelayAdmit,
    { peerId: "p", pub: `${PUB.slice(1)}=` },
  ],
  ["relay-holding of no flag (#2527)", parsePeerRelayHolding, {}],
  ["relay-holding of a string flag (#2527)", parsePeerRelayHolding, { on: "true" }],
  ["lobby-welcome of no signature (#871)", parseWireLobbyWelcome, {}],
  ["stay-together of no key (#882)", parsePeerStayTogether, {}],
  ["stay-together of a short key (#882)", parsePeerStayTogether, { memberKey: "ab".repeat(31) }],
  [
    "stay-together of an upper-case key (#882)",
    parsePeerStayTogether,
    { memberKey: "AB".repeat(32) },
  ],
  ["party-proposal of one (#1078)", parseWirePartyProposal, proposalOf(["ab".repeat(32)])],
  [
    "party-proposal unsorted after its leader (#1078, #1766)",
    parseWirePartyProposal,
    proposalOf(["ab".repeat(32), "ef".repeat(32), "cd".repeat(32)]),
  ],
  [
    "party-proposal with no group (#1078)",
    parseWirePartyProposal,
    { members: ["ab".repeat(32), "cd".repeat(32)] },
  ],
  [
    "party-proposal with no mode (#1766)",
    parseWirePartyProposal,
    { groupId: "12".repeat(32), members: ["ab".repeat(32), "cd".repeat(32)] },
  ],
  [
    "party-proposal of an unknown mode (#1766)",
    parseWirePartyProposal,
    { ...proposalOf(["ab".repeat(32), "cd".repeat(32)]), mode: "solo-arena" },
  ],
  ["party-consent with no consent (#1078)", parsePeerPartyConsent, { memberKey: "ab".repeat(32) }],
  [
    "party-consent with no claim (#3575)",
    parsePeerPartyConsent,
    { memberKey: partyConsent.memberKey, consent: partyConsent.consent },
  ],
  [
    "party-consent with a fractional claim (#3575)",
    parsePeerPartyConsent,
    { ...partyConsent, claim: { rating: 800.5, asOf: 0 } },
  ],
  [
    "party-consent with a short consent (#1078)",
    parsePeerPartyConsent,
    { ...partyConsent, consent: "ef".repeat(63) },
  ],
  [
    "party-consent of a non-hex key (#1078)",
    parsePeerPartyConsent,
    { ...partyConsent, memberKey: "zz".repeat(32) },
  ],
  ["party-formed of one (#882)", parseWirePartyFormed, partyOf(["ab".repeat(32)])],
  [
    "party-formed unsorted after its leader (#882, #1766)",
    parseWirePartyFormed,
    partyOf(["ab".repeat(32), "ef".repeat(32), "cd".repeat(32)]),
  ],
  [
    "party-formed with its leader twice (#1766)",
    parseWirePartyFormed,
    partyOf(["cd".repeat(32), "ab".repeat(32), "cd".repeat(32)]),
  ],
  [
    "party-formed with a key twice (#882)",
    parseWirePartyFormed,
    partyOf(["ab".repeat(32), "ab".repeat(32)]),
  ],
  [
    "party-formed of a non-hex key (#882)",
    parseWirePartyFormed,
    partyOf(["ab".repeat(32), "zz".repeat(32)]),
  ],
  [
    "party-formed with a consent too few (#1078)",
    parseWirePartyFormed,
    { ...partyOf(["ab".repeat(32), "cd".repeat(32)]), consents: ["ef".repeat(64)] },
  ],
  [
    "party-formed with a non-hex consent (#1078)",
    parseWirePartyFormed,
    {
      ...partyOf(["ab".repeat(32), "cd".repeat(32)]),
      consents: ["ef".repeat(64), "zz".repeat(64)],
    },
  ],
  [
    "party-formed with a claim too few (#3575)",
    parseWirePartyFormed,
    { ...partyOf(["ab".repeat(32), "cd".repeat(32)]), claims: [{ rating: 800, asOf: 0 }] },
  ],
  [
    "party-formed with a claim of no asOf (#3575)",
    parseWirePartyFormed,
    {
      ...partyOf(["ab".repeat(32), "cd".repeat(32)]),
      claims: [{ rating: 800, asOf: 0 }, { rating: 800 }],
    },
  ],
  [
    "party-formed with no group (#1078)",
    parseWirePartyFormed,
    { members: ["ab".repeat(32), "cd".repeat(32)], consents: ["ef".repeat(64), "ef".repeat(64)] },
  ],
  ["party-split with a field (#882)", parseWirePartySplit, { members: [] }],
  [
    "lobby-move with an old twelve-symbol key (#2100)",
    parseWireLobbyMove,
    { code: "ACDEFGHJKMNP" },
  ],
  ["lobby-move with a short key (#1553)", parseWireLobbyMove, { code: "ACDEFGHJKMN" }],
  ["lobby-move with a number (#1553)", parseWireLobbyMove, { code: 7 }],
  [
    "lobby-move with a field more (#1553)",
    parseWireLobbyMove,
    { code: "aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789-_aBcDE", to: "x" }, // pragma: allowlist secret
  ],
  [
    "a lobby handed over with a short key (#4753)",
    parseWireLobbyHandover,
    { ...handover, code: "ACDEFGHJKMN" },
  ],
  [
    "a lobby handed over of an unknown mode (#4753)",
    parseWireLobbyHandover,
    { ...handover, mode: "duel" },
  ],
  [
    "a lobby handed over of a team size of 5 (#4753)",
    parseWireLobbyHandover,
    { ...handover, teamSize: 5 },
  ],
  [
    "a lobby handed over with open a string (#4753)",
    parseWireLobbyHandover,
    { ...handover, open: "yes" },
  ],
  [
    "a lobby handed over without removed keys (#4753)",
    parseWireLobbyHandover,
    { ...handover, removedKeys: undefined },
  ],
  [
    "a lobby handed over with a field more (#4753)",
    parseWireLobbyHandover,
    { ...handover, to: "x" },
  ],
  [
    "a lobby handed over of a member on team 3 (#4753)",
    parseWireLobbyHandover,
    { ...handover, teams: [{ playerPubkey: "ab".repeat(32), team: 3 }] },
  ],
  [
    "a lobby handed over of a member with a short key (#4753)",
    parseWireLobbyHandover,
    { ...handover, teams: [{ playerPubkey: "ab", team: 0 }] },
  ],
  [
    "a lobby handed over of a member with a field more (#4753)",
    parseWireLobbyHandover,
    { ...handover, teams: [{ playerPubkey: "ab".repeat(32), team: 0, ready: true }] },
  ],
  [
    "lobby-heir of no key but a handover (#4753)",
    parseWireLobbyHeir,
    { code: null, successor: null, handover },
  ],
  [
    "lobby-heir of no key but a successor (#4753)",
    parseWireLobbyHeir,
    { code: null, successor: "ab".repeat(32), handover: null },
  ],
  [
    "lobby-heir whose handover is to another key (#4753)",
    parseWireLobbyHeir,
    {
      code: "ACDEFGHJKMNPQRSTUVWXYZacdefghjkmnpqrstuvwxw", // pragma: allowlist secret
      successor: "ab".repeat(32),
      handover,
    },
  ],
  [
    "lobby-heir with a short key (#4753)",
    parseWireLobbyHeir,
    { code: "ACDEFGHJKMN", successor: "ab".repeat(32), handover: null },
  ],
  [
    "lobby-heir with no successor (#4753)",
    parseWireLobbyHeir,
    { code: handover.code, successor: null, handover: null },
  ],
  [
    "lobby-heir with a short successor key (#4753)",
    parseWireLobbyHeir,
    { code: handover.code, successor: "ab", handover: null },
  ],
  [
    "lobby-heir without its handover (#4753)",
    parseWireLobbyHeir,
    { code: handover.code, successor: "ab".repeat(32) },
  ],
  [
    "a lobby handed over of more members than a lobby seats (#4753)",
    parseWireLobbyHandover,
    {
      ...handover,
      teams: Array.from({ length: MAX_LOBBY_PLAYERS + 1 }, () => ({
        playerPubkey: "ab".repeat(32),
        team: 0,
      })),
    },
  ],
  [
    "a lobby handed over of too many removed keys (#4753)",
    parseWireLobbyHandover,
    {
      ...handover,
      removedKeys: Array.from({ length: MAX_HANDOVER_REMOVED + 1 }, () => "ef".repeat(32)),
    },
  ],
  [
    "a lobby handed over of a removed key not hex (#4753)",
    parseWireLobbyHandover,
    { ...handover, removedKeys: ["zz".repeat(32)] },
  ],
  [
    "lobby-welcome of a non-hex signature (#871)",
    parseWireLobbyWelcome,
    { hostSig: "zz".repeat(64) },
  ],
  [
    "lobby-state without a countdown (#871)",
    parseWireLobbyState,
    { ...lobbyState, countdownSeconds: undefined },
  ],
  ["lobby-state without open (#1682)", parseWireLobbyState, { ...lobbyState, open: undefined }],
  ["lobby-state open as a string (#1682)", parseWireLobbyState, { ...lobbyState, open: "yes" }],
  [
    "lobby-state counting down a fraction (#871)",
    parseWireLobbyState,
    { ...lobbyState, countdownSeconds: 2.5 },
  ],
  [
    "lobby-state counting below zero (#871)",
    parseWireLobbyState,
    { ...lobbyState, countdownSeconds: -1 },
  ],
  ["lobby-state of an unknown phase", parseWireLobbyState, { ...lobbyState, phase: "over" }],
  [
    "lobby-state without a queue nonce (#1766)",
    parseWireLobbyState,
    { ...lobbyState, queueNonce: undefined },
  ],
  [
    "lobby-state without a warmup flag (#3899)",
    parseWireLobbyState,
    { ...lobbyState, warmup: undefined },
  ],
  ["play-bots, gone for start-warmup (#3899)", parseWireLobbyCommand, { kind: "play-bots" }],
  [
    "lobby-state without an ascent round (#1996)",
    parseWireLobbyState,
    { ...lobbyState, ascentRound: undefined },
  ],
  [
    "lobby-state past the Hall (#1996)",
    parseWireLobbyState,
    { ...lobbyState, ascentRound: ASCENT_ROUNDS },
  ],
  [
    "lobby-state without an ascent lock (#2539)",
    parseWireLobbyState,
    { ...lobbyState, ascentLock: undefined },
  ],
  [
    "lobby-state with an ascent lock slot past a side (#2539)",
    parseWireLobbyState,
    { ...lobbyState, ascentLock: { slots: [{ slot: 8, claimedBy: null }] } },
  ],
  [
    "lobby-state with an ascent lock slot held by a number (#2539)",
    parseWireLobbyState,
    { ...lobbyState, ascentLock: { slots: [{ slot: 0, claimedBy: 7 }] } },
  ],
  [
    "find-match without a round (#1996)",
    parseWireLobbyCommand,
    { kind: "find-match", again: false },
  ],
  [
    "find-match at a negative round (#1996)",
    parseWireLobbyCommand,
    { kind: "find-match", ascentRound: -1, again: false },
  ],
  [
    "find-match without again (#3815)",
    parseWireLobbyCommand,
    { kind: "find-match", ascentRound: null },
  ],
  [
    "lobby-state with a team kept not a boolean (#3815)",
    parseWireLobbyState,
    { ...lobbyState, teamKept: "yes" },
  ],
  [
    "lobby-state without team kept (#3815)",
    parseWireLobbyState,
    { ...lobbyState, teamKept: undefined },
  ],
  [
    "lobby-state of a short queue nonce (#1766)",
    parseWireLobbyState,
    { ...lobbyState, queueNonce: "ab" },
  ],
  [
    "lobby-state of an unknown mode (#1526)",
    parseWireLobbyState,
    { ...lobbyState, mode: "ranked" },
  ],
  ["lobby-state without a mode (#1526)", parseWireLobbyState, { ...lobbyState, mode: undefined }],
  ["lobby-state without a host", parseWireLobbyState, { ...lobbyState, hostId: undefined }],
  ["lobby-state with a long code", parseWireLobbyState, { ...lobbyState, code: long }],
  [
    "lobby-state with a fourth team (#2683)",
    parseWireLobbyState,
    { ...lobbyState, players: [{ ...lobbyState.players[0], team: 3 }] },
  ],
  [
    "lobby-state with a bot of a string (#1193)",
    parseWireLobbyState,
    { ...lobbyState, players: [{ ...lobbyState.players[2], bot: "true" }] },
  ],
  [
    "lobby-state with a member of no away (#1764)",
    parseWireLobbyState,
    { ...lobbyState, players: [{ ...lobbyState.players[2], away: undefined }] },
  ],
  [
    "lobby-state past MAX_LOBBY_PLAYERS",
    parseWireLobbyState,
    {
      ...lobbyState,
      players: Array.from({ length: MAX_LOBBY_PLAYERS + 1 }, () => lobbyState.players[1]),
    },
  ],
  [
    "lobby-state without teamLobby (#1458)",
    parseWireLobbyState,
    { ...lobbyState, teamLobby: undefined },
  ],
  [
    "Team Lobby of an unknown stage (#1458)",
    parseWireLobbyState,
    { ...teamLobbyState, teamLobby: { stage: "pick", forQueue: false, sides: [null, null] } },
  ],
  [
    "Team Lobby that does not say whether it queues (#4751)",
    parseWireLobbyState,
    { ...teamLobbyState, teamLobby: { stage: "vote", sides: [null, null] } },
  ],
  [
    "Team Lobby of one side (#1458)",
    parseWireLobbyState,
    { ...teamLobbyState, teamLobby: { stage: "vote", forQueue: false, sides: [null] } },
  ],
  [
    "Team Lobby side past MAX_TEAM_LOBBY_SIDE (#1458)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "vote",
        forQueue: false,
        sides: [{ ...teamSide, size: MAX_TEAM_LOBBY_SIDE + 1 }, null],
      },
    },
  ],
  [
    "Team Lobby claims past the side's size (#1458)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [{ ...teamSide, claims: [null, null, null] }, null],
      },
    },
  ],
  [
    "Team Lobby proposals past MAX_TEAM_LOBBY_SIDE (#1458)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "vote",
        forQueue: false,
        sides: [
          {
            ...teamSide,
            proposals: Array.from({ length: MAX_TEAM_LOBBY_SIDE + 1 }, () => teamSide.proposals[0]),
          },
          null,
        ],
      },
    },
  ],
  [
    "Team Lobby character with a name (#2683)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [
          {
            ...teamSide,
            chosen: {
              ...teamSide.chosen,
              members: [
                { name: "Mhenlo", primary: "monk", secondary: null },
                teamSide.chosen.members[1],
              ],
            },
          },
          null,
        ],
      },
    },
  ],
  [
    "Team Lobby preset voter that is not a peer id (#4447)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "vote",
        forQueue: false,
        sides: [{ ...teamSide, presetVoterIds: [7] }, null],
      },
    },
  ],
  [
    "Team Lobby choice of an unknown reason (#1458)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [{ ...teamSide, chosen: { ...teamSide.chosen, reason: "coin" } }, null],
      },
    },
  ],
  [
    "Team Lobby choice by votes with a preset name (#2148)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [{ ...teamSide, chosen: { ...teamSide.chosen, presetName: "Spike 8v8" } }, null],
      },
    },
  ],
  [
    "Team Lobby choice with no preset name at all (#2148)",
    parseWireLobbyState,
    {
      ...teamLobbyState,
      teamLobby: {
        stage: "claim",
        forQueue: false,
        sides: [{ ...teamSide, chosen: { ...teamSide.chosen, presetName: undefined } }, null],
      },
    },
  ],
  [
    "propose past MAX_TEAM_LOBBY_SIDE (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: MAX_TEAM_LOBBY_SIDE + 1, name: "Spike", build: {} },
  ],
  [
    "propose a slot past its size (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 2, size: 2, name: "Spike", build: {} },
  ],
  [
    "propose a fractional slot (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0.5, size: 2, name: "Spike", build: {} },
  ],
  [
    "propose of a non-JSON build (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: 1, name: "Spike", build: Number.NaN },
  ],
  ["propose without a slot (#1458)", parseWireLobbyCommand, { kind: "propose" }],
  [
    "propose without a name (#4941)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: 1, build: {} },
  ],
  [
    "propose of an empty name (#4941)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: 1, name: "", build: {} },
  ],
  [
    "propose of a name past MAX_TEAM_BUILD_NAME_WIRE (#4941)",
    parseWireLobbyCommand,
    {
      kind: "propose",
      slot: 0,
      size: 1,
      name: "x".repeat(MAX_TEAM_BUILD_NAME_WIRE + 1),
      build: {},
    },
  ],
  [
    "propose of a name with a control character (#4941)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: 1, name: "Spike\u0007", build: {} },
  ],
  [
    "a proposal's builds without a name (#4941)",
    parseWireTeamProposalBuilds,
    { proposerId: "peer-1", builds: [proposalBuild] },
  ],
  [
    "a proposal's builds named past MAX_TEAM_BUILD_NAME_WIRE (#4941)",
    parseWireTeamProposalBuilds,
    {
      proposerId: "peer-1",
      name: "x".repeat(MAX_TEAM_BUILD_NAME_WIRE + 1),
      builds: [proposalBuild],
    },
  ],
  [
    "a proposal's builds named with a newline (#4941)",
    parseWireTeamProposalBuilds,
    { proposerId: "peer-1", name: "Sunrise\nSpike", builds: [proposalBuild] },
  ],
  [
    "a team plan past MAX_TEAM_LOBBY_SIDE (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 0, size: MAX_TEAM_LOBBY_SIDE + 1, memberKey: null, build: {} },
  ],
  [
    "a team plan's slot past its size (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 4, size: 4, memberKey: null, build: {} },
  ],
  [
    "a team plan's member that is no key (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 0, size: 4, memberKey: "peer-2", build: {} },
  ],
  [
    "a team plan with no member (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 0, size: 4, build: {} },
  ],
  [
    "a team plan of a non-JSON build (ADR-0042)",
    parseWireLobbyCommand,
    { kind: "team-plan", slot: 0, size: 4, memberKey: null, build: Number.NaN },
  ],
  [
    "a party of nine (ADR-0042)",
    parseWirePartyFormed,
    partyOf(["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => digit.repeat(64))),
  ],
  [
    "propose without a build (#1458)",
    parseWireLobbyCommand,
    { kind: "propose", slot: 0, size: 1, name: "Spike" },
  ],
  ["vote of a number (#1458)", parseWireLobbyCommand, { kind: "vote", proposerId: 2 }],
  ["vote naming nobody (#4447)", parseWireLobbyCommand, { kind: "vote" }],
  ["claim of a string (#1458)", parseWireLobbyCommand, { kind: "claim", slot: "1" }],
  ["claim of null (#2872)", parseWireLobbyCommand, { kind: "claim", slot: null }],
  ["claim of NaN (#1458)", parseWireLobbyCommand, { kind: "claim", slot: Number.NaN }],
  ["choose-team without a team", parseWireLobbyCommand, { kind: "choose-team" }],
  ["choose-team of a string", parseWireLobbyCommand, { kind: "choose-team", team: "0" }],
  ["ready of a string", parseWireLobbyCommand, { kind: "ready", ready: "true" }],
  ["select-map with a long id", parseWireLobbyCommand, { kind: "select-map", mapId: long }],
  ["select-team-size of 0 (#2104)", parseWireLobbyCommand, { kind: "select-team-size", size: 0 }],
  ["select-team-size of 9 (#2104)", parseWireLobbyCommand, { kind: "select-team-size", size: 9 }],
  ["select-team-size of 3 (#2104)", parseWireLobbyCommand, { kind: "select-team-size", size: 3 }],
  [
    "select-team-size of 2.5 (#2104)",
    parseWireLobbyCommand,
    { kind: "select-team-size", size: 2.5 },
  ],
  ["lobby-state of team size 0 (#2104)", parseWireLobbyState, { ...lobbyState, teamSize: 0 }],
  [
    "select-mode of an unknown mode (#1526)",
    parseWireLobbyCommand,
    { kind: "select-mode", mode: "ranked" },
  ],
  [
    "set-character, which is gone (#2029)",
    parseWireLobbyCommand,
    { kind: "set-character", character: { name: "Mhenlo", primary: "monk", secondary: null } },
  ],
  [
    "add-bot, which is gone",
    parseWireLobbyCommand,
    { kind: "add-bot", team: 0, profession: "monk" },
  ],
  [
    "set-bots, which is gone (#2029)",
    parseWireLobbyCommand,
    { kind: "set-bots", team: 1, count: 3 },
  ],
  ["a command of an unknown kind", parseWireLobbyCommand, { kind: "kick", id: "peer-2" }],
  ["a note of an unknown kind", parseWireLobbyNote, { kind: "kicked", reason: "x" }],
  [
    "a note with a long reason",
    parseWireLobbyNote,
    { kind: "refused", reason: "x".repeat(MAX_WIRE_TEXT + 1) },
  ],
  [
    "a start-rejected in words (#5849)",
    parseWireLobbyNote,
    { kind: "start-rejected", reason: "the match could not be created" },
  ],
  [
    "a notice with a start-rejected code (#5849)",
    parseWireLobbyNote,
    { kind: "notice", reason: "no-team" },
  ],
  ...[-1, 3.5, 100, "4"].map((detail): [string, (value: unknown) => unknown, unknown] => [
    `a start-rejected with detail ${JSON.stringify(detail)} (#5849)`,
    parseWireLobbyNote,
    { kind: "start-rejected", reason: "team-too-big", detail },
  ]),
  ...[0, 3].map((team): [string, (value: unknown) => unknown, unknown] => [
    `a notice with team ${String(team)} (#5849)`,
    parseWireLobbyNote,
    { kind: "notice", reason: "team-full", team },
  ]),
  ["match-start without a match", parseWireMatchStart, { mapId: "isle" }],
  [
    "match-start without teamPlanRejected",
    parseWireMatchStart,
    { mapId: "isle", matchId: "match-2" },
  ],
  [
    "an attribute combat with no attribute",
    parseWireCombatBatch,
    [{ ...combatBatch[2], attributeId: "" }],
  ],
  ["a skill combat with an attribute", parseWireCombatBatch, [{ ...combat, attributeId: "x" }]],
  [
    "combat with no double-strike flag (#561)",
    parseWireCombatBatch,
    [{ ...combat, doubleStrike: undefined }],
  ],
  [
    "a skill combat that struck twice (#561)",
    parseWireCombatBatch,
    [{ ...combat, doubleStrike: true }],
  ],
];

describe("sharedSourceBytes (#2745)", () => {
  it("weighs a source as the UTF-8 bytes of its JSON form", () => {
    expect(sharedSourceBytes("ab")).toBe(4);
    expect(sharedSourceBytes('"')).toBe(4);
    expect(sharedSourceBytes("\u0001")).toBe(8);
    expect(sharedSourceBytes("é")).toBe(4);
    expect(sharedSourceBytes("🎵")).toBe(6);
  });
});

describe("the P2P channels (#82)", () => {
  it("each fit a Trystero action name, 32 bytes of UTF-8 (#16)", () => {
    for (const channel of CHANNELS) {
      // ASCII only, so a character is a byte.
      expect(channel, channel).toMatch(/^[a-z-]{1,32}$/);
    }
  });

  it("are distinct", () => {
    expect(new Set(CHANNELS).size).toBe(CHANNELS.length);
  });
});

describe("the P2P validators (#82)", () => {
  it("passes a snapshot with as many capture points as a map may have (#2698)", () => {
    const seven: WireSnapshotPart = {
      ...shrined,
      capturePoints: Array.from({ length: MAX_WIRE_CAPTURE_POINTS }, (_, x) => ({
        x,
        y: 1,
        layer: 0,
        owner: null,
        capturer: null,
        progress: 0,
        contested: [],
      })),
    };
    expect(parseWireSnapshotPart(seven)).toEqual(seven);
  });

  it.each(VALID)("accept a %s that survives a JSON round trip unchanged", (_, parse, fixture) => {
    const wire: unknown = JSON.parse(JSON.stringify(fixture));
    expect(wire).toEqual(fixture);
    expect(parse(wire)).toEqual(fixture);
  });

  it("take a lobby-join's ascentMorale within the wire's morale only (#5802)", () => {
    for (const ascentMorale of [-60, 0, 10]) {
      expect(parsePeerLobbyJoin({ ...lobbyJoin, ascentMorale })?.ascentMorale).toBe(ascentMorale);
    }
    for (const ascentMorale of [11, -61, 0.5, Number.NaN]) {
      expect(parsePeerLobbyJoin({ ...lobbyJoin, ascentMorale })).toBeUndefined();
    }
  });

  it("take a claim of a slot a side can have, and safe sizes only (#5802)", () => {
    const last = { kind: "claim", slot: MAX_TEAM_LOBBY_SIDE - 1 };
    expect(parseWireLobbyCommand(last)).toEqual(last);
    for (const slot of [-1, 1.5, MAX_TEAM_LOBBY_SIDE, 1e300]) {
      expect(parseWireLobbyCommand({ kind: "claim", slot }), String(slot)).toBeUndefined();
    }
    expect(
      parseWireLobbyCommand({ kind: "propose", slot: 0, size: 2 ** 53, name: "Spike", build: {} }),
    ).toBeUndefined();
  });

  it.each(MALFORMED)("reject %s", (_, parse, value) => {
    expect(parse(value)).toBeUndefined();
  });

  it("cut a hello's and a lobby-join's guild tag to MAX_WIRE_TEXT (#1406)", () => {
    const long = "x".repeat(MAX_WIRE_TEXT + 5);
    expect(parsePeerHello({ ...hello, guildTag: long })?.guildTag).toHaveLength(MAX_WIRE_TEXT);
    expect(parsePeerLobbyJoin({ ...lobbyJoin, guildTag: long })?.guildTag).toHaveLength(
      MAX_WIRE_TEXT,
    );
  });

  it("read what a client sends that is no cape as none, never a refused join (#1422)", () => {
    for (const guildCape of [
      undefined,
      "violet",
      { ...CAPE, trim: "red" },
      { ...CAPE, x: 1 },
      { ...CAPE, emblem: "diamond" },
      { ...CAPE, emblem: CAPE.emblem.slice(1) },
    ]) {
      expect(parsePeerHello({ ...hello, guildCape })?.guildCape).toBeNull();
      expect(parsePeerLobbyJoin({ ...lobbyJoin, guildCape })?.guildCape).toBeNull();
    }
  });

  it("take team 2 in a three-team match, and in a two-team one refuse it (#2682)", () => {
    const three: WireSnapshotPart = {
      ...relicked,
      score: [1, 0, 2],
      winningTeam: 2,
      altarHolder: 2,
      relics: [
        ...relicked.relics,
        { team: 2, place: "spawn", carrierId: null, x: null, y: null, layer: null },
      ],
      capturePoints: [
        { x: 10, y: 20, layer: 0, owner: 2, capturer: 1, progress: 0.5, contested: [1, 2] },
      ],
    };
    expect(parseWireSnapshotPartOf(three, 3)).toEqual(three);
    expect(parseWireSnapshotPartOf(three, 2)).toBeUndefined();
    expect(parseWireSnapshotPartOf({ ...three, score: [1, 0] }, 3)).toBeUndefined();
    const third = { ...roster, entries: [{ ...playerEntry, team: 2 }] };
    expect(parseWireRosterPartOf(third, 3)).toEqual(third);
    expect(parseWireRosterPartOf(third, 2)).toBeUndefined();
    const fourth = { ...roster, entries: [{ ...playerEntry, team: 3 }] };
    expect(parseWireRosterPartOf(fourth, 3)).toBeUndefined();
    const won: WireEnded = {
      ...ended,
      winningTeam: 2,
      summary: [{ ...summaryRow, team: 2 }],
      teams: [...ended.teams, { players: [recordPlayer] }],
    };
    expect(parseWireEndedOf(won, 3)).toEqual(won);
    expect(parseWireEndedOf(won, 2)).toBeUndefined();
    expect(parseWireEndedOf({ ...won, winningTeam: 1 }, 2)).toBeUndefined();
    for (const teamCount of [3, 1, 4, undefined]) {
      expect(
        parsePeerWelcome({ ...welcome, map: { ...welcome.map, teamCount } })?.map.teamCount,
      ).toBe(teamCount === 3 ? 3 : undefined);
    }
  });

  it("take a ground outline only in whole units (#4303)", () => {
    const outlined = (x: number) => ({
      ...welcome,
      map: {
        ...welcome.map,
        bounds: {
          kind: "outline",
          outline: [
            { x, y: 0 },
            { x: 100, y: 0 },
            { x: 100, y: 100 },
          ],
          outside: "rock",
        },
      },
    });
    expect(parsePeerWelcome(outlined(0))?.map.bounds).toEqual(outlined(0).map.bounds);
    expect(parsePeerWelcome(outlined(0.5))?.map.bounds).not.toEqual(outlined(0.5).map.bounds);
  });

  it("cut a summary name to MAX_WIRE_TEXT (#1057)", () => {
    const long = { ...ended, summary: [{ ...summaryRow, name: "x".repeat(MAX_WIRE_TEXT + 5) }] };
    expect(parseWireEnded(long)?.summary[0]?.name).toHaveLength(MAX_WIRE_TEXT);
  });

  it("ignore unknown fields, and drop them", () => {
    expect(parseWireEnded({ ...ended, cheat: true })).toEqual(ended);
    expect(parseWireSnapshotPart({ ...snapshot, players: [{ ...player, godMode: true }] })).toEqual(
      {
        ...snapshot,
        players: [player],
      },
    );
  });

  it("accept an ended with a human the host knows no key of (#3903)", () => {
    const keyless = {
      ...ended,
      teams: [{ players: [{ ...recordPlayer, pubkey: null }] }, ...ended.teams.slice(1)],
    };
    expect(parseWireEnded(keyless)).toEqual(keyless);
  });

  it("accept a masterless body on MASTERLESS_WIRE_TEAM (#2092)", () => {
    const loose = { ...playerEntry, team: MASTERLESS_WIRE_TEAM };
    expect(parseWireRosterPart({ ...roster, entries: [loose] })?.entries).toEqual([loose]);
  });

  it("accept a signet of 0 to MAX_WIRE_SIGNET, or none (#2805)", () => {
    for (const signet of [null, 0, MAX_WIRE_SIGNET]) {
      const marked = { ...playerEntry, signet };
      expect(parseWireRosterPart({ ...roster, entries: [marked] })?.entries).toEqual([marked]);
    }
  });

  it("drop a token from a hello's rejoin: a rejoin is proven, never told (#593)", () => {
    const parsed = parsePeerHello({ ...hello, rejoin: { playerId: "peer-2", token: TOKEN } });
    expect(parsed?.rejoin).toEqual({ playerId: "peer-2" });
  });

  it("cut a hello's long name to MAX_WIRE_TEXT: shortening it is the host's job", () => {
    const named = parsePeerHello({ ...hello, name: "x".repeat(5000) });
    expect(named?.name).toBe("x".repeat(MAX_WIRE_TEXT));
  });

  it("read a hello's version even when the rest of it is malformed", () => {
    expect(helloProtocolVersion({ protocolVersion: "000000000000", name: 7 })).toBe("000000000000");
    expect(helloProtocolVersion({ name: "Tester" })).toBeUndefined();
    expect(helloProtocolVersion("hello")).toBeUndefined();
  });

  it("parse a hello of another version: refusing it is the host's job", () => {
    expect(parsePeerHello({ ...hello, protocolVersion: "000000000000" })).toEqual({
      ...hello,
      protocolVersion: "000000000000",
    });
  });

  describe("a hello's build, which is opaque JSON", () => {
    /** `value` inside `depth` arrays. */
    const nested = (depth: number, value: unknown = 1): unknown => {
      let out = value;
      for (let i = 0; i < depth; i += 1) {
        out = [out];
      }
      return out;
    };

    it("refuses one nested past MAX_WIRE_JSON_DEPTH, and never throws on a deep one", () => {
      expect(parsePeerHello({ ...hello, build: nested(MAX_WIRE_JSON_DEPTH) })).toBeDefined();
      expect(parsePeerHello({ ...hello, build: nested(MAX_WIRE_JSON_DEPTH + 1) })).toBeUndefined();
      // Deep enough to overflow the stack of a parser that recursed freely.
      const deep: unknown = JSON.parse(`${"[".repeat(200_000)}${"]".repeat(200_000)}`);
      expect(() => parsePeerHello({ ...hello, build: deep })).not.toThrow();
      expect(parsePeerHello({ ...hello, build: deep })).toBeUndefined();
    });

    it("refuses one holding more than MAX_WIRE_JSON_VALUES values", () => {
      const values = (count: number): number[] => Array.from({ length: count }, () => 0);
      // The array itself is one value.
      expect(parsePeerHello({ ...hello, build: values(MAX_WIRE_JSON_VALUES - 1) })).toBeDefined();
      expect(parsePeerHello({ ...hello, build: values(MAX_WIRE_JSON_VALUES) })).toBeUndefined();
    });

    it("keeps a __proto__ key as an own key, not as the copy's prototype", () => {
      const build: unknown = JSON.parse('{"__proto__":{"skills":[1]}}');
      const parsed = parsePeerHello({ ...hello, build })?.build;

      expect(Object.keys(parsed ?? {})).toEqual(["__proto__"]);
      expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
      expect(parsed).not.toHaveProperty("skills");
    });
  });
});

describe("heroRank (#2702)", () => {
  it.each([0, 15])("takes rank %d in a hello", (heroRank) => {
    expect(parsePeerHello({ ...hello, heroRank })?.heroRank).toBe(heroRank);
  });

  it.each([16, -1, 1.5, "3", null, undefined])("refuses %s in a hello", (heroRank) => {
    expect(parsePeerHello({ ...hello, heroRank })).toBeUndefined();
  });
});

describe("the match's charts (#3564)", () => {
  const roster = new Set(["ann", "bob", "cat"]);
  const series = (id: string): WireChartSeries => ({
    id,
    dealt: [0, 10, 30],
    taken: [5, 5, 40],
    healed: [0, 0, 12],
    health: [100, 64, 0],
    energy: [80, 20, 0],
  });
  const death: WireChartEvent = { t: 3, kind: "death", id: "cat", by: "ann" };
  const part: WireMatchChartPart = {
    period: 14,
    parts: 1,
    players: [series("ann"), series("bob"), series("cat")],
    events: [
      death,
      { t: 4, kind: "death", id: "bob", by: null },
      { t: 9, kind: "resurrected", id: "bob" },
      { t: 12, kind: "interrupt", by: "ann", id: "cat", skillId: "monk.healing-breeze" },
      { t: 20, kind: "objective", team: 1, what: "point" },
    ],
    dropped: 2,
  };
  const parse = (value: unknown, teamCount: 2 | 3 = 2) =>
    parseWireMatchChartPart(value, roster, teamCount);

  it("round trips a part, and joins its parts into the whole", () => {
    expect(parse(JSON.parse(JSON.stringify(part)))).toEqual(part);
    const halves: WireMatchChartPart[] = [
      { ...part, parts: 2, players: [series("ann"), series("bob")], events: [] },
      { ...part, parts: 2, players: [series("cat")] },
    ];
    expect(joinMatchChart(halves)).toEqual({
      period: 14,
      players: part.players,
      events: part.events,
      dropped: 2,
    });
  });

  it("takes a third team's objective in a three-team match only", () => {
    const third = { ...part, events: [{ t: 1, kind: "objective", team: 2, what: "altar" }] };
    expect(parse(third)).toBeUndefined();
    expect(parse(third, 3)).toEqual(third);
  });

  const long = Array.from({ length: MAX_CHART_SAMPLES + 1 }, () => 1);
  it.each([
    ["a period of 0", { ...part, period: 0 }],
    ["a fractional dropped", { ...part, dropped: 1.5 }],
    ["0 parts", { ...part, parts: 0 }],
    ["more than MAX_CHART_PARTS parts", { ...part, parts: MAX_CHART_PARTS + 1 }],
    ["a stranger's series", { ...part, players: [series("eve")] }],
    ["more series than the roster", { ...part, players: [...part.players, series("ann")] }],
    ["a series past MAX_CHART_SAMPLES", { ...part, players: [{ ...series("ann"), dealt: long }] }],
    ["a negative sample", { ...part, players: [{ ...series("ann"), taken: [-1, 0, 0] }] }],
    ["a fractional sample", { ...part, players: [{ ...series("ann"), healed: [0.5, 1, 2] }] }],
    ["health over 100", { ...part, players: [{ ...series("ann"), health: [101, 0, 0] }] }],
    ["an infinite energy", { ...part, players: [{ ...series("ann"), energy: [Infinity, 0, 0] }] }],
    [
      "more than MAX_CHART_EVENTS events",
      {
        ...part,
        events: Array.from({ length: MAX_CHART_EVENTS + 1 }, () => death),
      },
    ],
    ["a stranger's death", { ...part, events: [{ t: 1, kind: "death", id: "eve", by: null }] }],
    ["a stranger's kill", { ...part, events: [{ t: 1, kind: "death", id: "ann", by: "eve" }] }],
    ["an unknown kind", { ...part, events: [{ t: 1, kind: "vanished", id: "ann" }] }],
    [
      "an unknown objective",
      { ...part, events: [{ t: 1, kind: "objective", team: 0, what: "lever" }] },
    ],
    ["a negative time", { ...part, events: [{ t: -1, kind: "resurrected", id: "ann" }] }],
  ])("refuses %s", (_, value) => {
    expect(parse(value)).toBeUndefined();
  });

  it.each<[string, WireMatchChartPart[]]>([
    ["a part missing", [{ ...part, parts: 2 }]],
    [
      "parts of different periods",
      [
        { ...part, parts: 2 },
        { ...part, parts: 2, period: 7, players: [] },
      ],
    ],
    [
      "a player twice",
      [
        { ...part, parts: 2 },
        { ...part, parts: 2, events: [] },
      ],
    ],
    [
      "series of different lengths",
      [{ ...part, players: [series("ann"), { ...series("bob"), health: [100, 100] }] }],
    ],
    [
      "more than MAX_CHART_EVENTS events in all",
      [
        { ...part, parts: 2, events: Array.from({ length: MAX_CHART_EVENTS }, () => death) },
        { ...part, parts: 2, players: [] },
      ],
    ],
  ])("joins nothing from %s", (_, parts) => {
    expect(joinMatchChart(parts)).toBeUndefined();
  });

  describe("a whole one, as kept in the match history (#3848)", () => {
    const halves: WireMatchChartPart[] = [
      { ...part, parts: 2, players: [series("ann"), series("bob")], events: [] },
      { ...part, parts: 2, players: [series("cat")] },
    ];
    const whole = joinMatchChart(halves);

    it("takes the chart joinMatchChart makes", () => {
      expect(whole).toBeDefined();
      expect(parseWireMatchChart(JSON.parse(JSON.stringify(whole)), roster, 2)).toEqual(whole);
    });

    it.each([
      ["a stranger's series", { ...whole, players: [series("eve")] }],
      [
        "a series past MAX_CHART_SAMPLES",
        { ...whole, players: [{ ...series("ann"), dealt: long }] },
      ],
      ["a player twice", { ...whole, players: [series("ann"), series("ann")] }],
      [
        "series of different lengths",
        { ...whole, players: [series("ann"), { ...series("bob"), health: [100, 100] }] },
      ],
      ["a stranger's death", { ...whole, events: [{ t: 1, kind: "death", id: "eve", by: null }] }],
      ["no period", { ...whole, period: undefined }],
    ])("refuses %s", (_, value) => {
      expect(parseWireMatchChart(value, roster, 2)).toBeUndefined();
    });
  });
});

describe("packEmblem and unpackEmblem (#3554)", () => {
  const PIXELS = EMBLEM_GRID * EMBLEM_GRID;

  /** A grid of pixels 0 to 15 from a small linear congruential sequence, so a failure reproduces. */
  function grid(seed: number): number[] {
    let state = seed;
    return Array.from({ length: PIXELS }, () => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return state % 16;
    });
  }

  it.each([1, 2, 3, 4, 5, 6, 7, 8])("round trip a random grid, seed %i", (seed) => {
    const packed = packEmblem(grid(seed));
    expect(packed).toHaveLength(171);
    expect(packed).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(unpackEmblem(packed, MAX_EMBLEM_COLOURS)).toEqual(grid(seed));
  });

  it("round trip an empty grid and a grid all of the last colour", () => {
    for (const pixel of [0, 15]) {
      const pixels = new Array<number>(PIXELS).fill(pixel);
      expect(unpackEmblem(packEmblem(pixels), MAX_EMBLEM_COLOURS)).toEqual(pixels);
    }
  });

  it("refuse a wrong length, a bad character, a pixel past its colours and stray trailing bits", () => {
    const packed = packEmblem(grid(1).map((pixel) => pixel % 9));
    expect(unpackEmblem(packed, 8)).toBeDefined();
    expect(unpackEmblem(packed.slice(1), 8)).toBeUndefined();
    expect(unpackEmblem(`${packed}A`, 8)).toBeUndefined();
    expect(unpackEmblem("", 8)).toBeUndefined();
    expect(unpackEmblem(`=${packed.slice(1)}`, 8)).toBeUndefined();
    expect(unpackEmblem(`.${packed.slice(1)}`, 8)).toBeUndefined();
    // "kA" sets the first pixel to 9: 0b100100 0b000000, past 8 colours, not 9.
    expect(unpackEmblem(`kA${packed.slice(2)}`, 8)).toBeUndefined();
    expect(unpackEmblem(`kA${packed.slice(2)}`, 9)).toBeDefined();
    // The last character carries 4 bits of the last byte and 2 bits beyond it.
    expect(unpackEmblem(`${packed.slice(0, -1)}B`, 8)).toBeUndefined();
  });
});

describe("a cape's colours (#3628)", () => {
  const PIXELS = EMBLEM_GRID * EMBLEM_GRID;
  /** 15 colours, each its own: `0000NN`. */
  const FIFTEEN = Array.from({ length: 15 }, (_, index) =>
    (index + 1).toString(16).padStart(6, "0"),
  );
  /** Pixel `i` in colour `i % 16`: every colour used, in order of first use. */
  const ALL = Array.from({ length: PIXELS }, (_, index) => index % 16);
  const cape = (emblemColours: readonly unknown[], pixels: readonly number[]): unknown => ({
    main: "a078e0",
    trim: "f2f2f2",
    emblemColours,
    emblem: packEmblem(pixels),
  });

  it("round trip a cape of 15 colours, and a blank one", () => {
    const fifteen = cape(FIFTEEN, ALL);
    expect(parseWireCape(fifteen)).toEqual(fifteen);
    const blank = cape([], new Array<number>(PIXELS).fill(0));
    expect(parseWireCape(blank)).toEqual(blank);
  });

  it.each<[string, unknown]>([
    ["16 colours", cape([...FIFTEEN, "ffffff"], ALL)],
    ["an upper-case colour", cape(["A078E0"], [1])],
    ["a colour with a #", cape(["#a078e0"], [1])],
    ["a short colour", cape(["a078e"], [1])],
    ["a colour that is no string", cape([0xa078e0], [1])],
    ["a cloth in a name", { ...(cape([], []) as object), main: "violet" }],
    ["a pixel past the colours", cape(["a078e0"], [1, 2])],
    ["a colour no pixel uses", cape(["a078e0", "f2f2f2"], [1])],
    ["colours out of first use", cape(["a078e0", "f2f2f2"], [2, 1])],
    ["no colour list", { main: "a078e0", trim: "f2f2f2", emblem: packEmblem([]) }],
  ])("refuse %s", (_, value) => {
    expect(parseWireCape(value)).toBeUndefined();
  });

  it("canonicalEmblem drops the unused colours and numbers the rest by first use", () => {
    expect(canonicalEmblem([0, 3, 1, 3, 0], ["aaaaaa", "bbbbbb", "cccccc"])).toEqual({
      pixels: [0, 1, 2, 1, 0],
      colours: ["cccccc", "aaaaaa"],
    });
    expect(canonicalEmblem([0, 0], ["aaaaaa"])).toEqual({ pixels: [0, 0], colours: [] });
    // A pixel naming no colour is empty.
    expect(canonicalEmblem([2], ["aaaaaa"])).toEqual({ pixels: [0], colours: [] });
  });
});

describe("the ranked rounds' messages (#3573)", () => {
  const seat = (digit: string) => ({
    pubkey: digit.repeat(64),
    characterId: `char-${digit}`,
    name: `Seat ${digit}`,
    claimedRating: 800,
    leaderboardAsOf: 0,
    prev: "0".repeat(64),
  });
  const start = {
    matchId: "a".repeat(64),
    buildHash: "build-1",
    mode: "random-arena-2v2",
    map: "test-arena",
    seed: 4_000_000_000,
    startedAt: 1_795_000_000,
    teams: [
      [seat("1"), seat("2")],
      [seat("3"), seat("4")],
    ],
  };
  const result = {
    startHash: "b".repeat(64),
    winningTeam: 1,
    endReason: "annihilation",
    leavers: ["3".repeat(64)],
    durationSeconds: 300,
    replayHash: "c".repeat(64),
  };
  const sig = "d".repeat(128);
  const receipt = {
    start,
    startSigs: { ["1".repeat(64)]: sig },
    result,
    resultSigs: { ["2".repeat(64)]: { sig, work: "0".repeat(16) } },
  };

  it.each<[string, (value: unknown) => unknown, unknown]>([
    ["ranked-start", parseWireRankedStart, { start }],
    ["ranked-start-sig", parsePeerRankedStartSig, { matchId: start.matchId, sig }],
    [
      "ranked-start-sigs",
      parseWireRankedStartSigs,
      { matchId: start.matchId, sigs: receipt.startSigs },
    ],
    ["ranked-result", parseWireRankedResult, { result }],
    ["a draw's ranked-result", parseWireRankedResult, { result: { ...result, winningTeam: null } }],
    [
      "ranked-result-sig",
      parsePeerRankedResultSig,
      { startHash: result.startHash, sig, work: "0".repeat(16) },
    ],
    ["ranked-receipt", parseWireRankedReceipt, { receipt }],
    ["ranked-cancel", parseWireRankedCancel, { matchId: start.matchId }],
  ])("accept a %s that survives a JSON round trip unchanged", (_, parse, fixture) => {
    const wire: unknown = JSON.parse(JSON.stringify(fixture));
    expect(parse(wire)).toEqual(fixture);
  });

  it.each<[string, (value: unknown) => unknown, unknown]>([
    [
      "a ranked-start of one team",
      parseWireRankedStart,
      { start: { ...start, teams: [start.teams[0]] } },
    ],
    [
      "a ranked-start with a fractional seed",
      parseWireRankedStart,
      { start: { ...start, seed: 1.5 } },
    ],
    [
      "a ranked-start with a fractional claim",
      parseWireRankedStart,
      { start: { ...start, teams: [[{ ...seat("1"), claimedRating: 800.5 }], start.teams[1]] } },
    ],
    ["a ranked-start with no start", parseWireRankedStart, {}],
    [
      "a ranked-start-sig with a short sig",
      parsePeerRankedStartSig,
      { matchId: "m", sig: "d".repeat(127) },
    ],
    ["a ranked-start-sig with no match", parsePeerRankedStartSig, { matchId: "", sig }],
    [
      "a ranked-start-sigs keyed by a non-key",
      parseWireRankedStartSigs,
      { matchId: "m", sigs: { seat: sig } },
    ],
    [
      "a ranked-start-sigs of more than 16 seats",
      parseWireRankedStartSigs,
      {
        matchId: "m",
        sigs: Object.fromEntries(
          Array.from({ length: 17 }, (_, i) => [i.toString(16).padStart(64, "0"), sig]),
        ),
      },
    ],
    [
      "a ranked-result of an unknown end",
      parseWireRankedResult,
      { result: { ...result, endReason: "boredom" } },
    ],
    [
      "a ranked-result-sig with no start hash",
      parsePeerRankedResultSig,
      { startHash: "", sig, work: "0".repeat(16) },
    ],
    [
      "a ranked-result-sig with no stamp",
      parsePeerRankedResultSig,
      { startHash: "ab".repeat(32), sig },
    ],
    [
      "a ranked-receipt with no result",
      parseWireRankedReceipt,
      { receipt: { ...receipt, result: null } },
    ],
    ["a ranked-cancel with a numeric match", parseWireRankedCancel, { matchId: 7 }],
  ])("reject %s", (_, parse, value) => {
    expect(parse(value)).toBeUndefined();
  });
});
