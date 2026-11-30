/**
 * A P2P match in one process, for tests (#375): a host over the memory
 * transport, its own player through `createLocalPeer`, and as many remote
 * clients as a test joins. No timers: a test moves the match on with
 * `step`, and `settle` lets every message in flight land.
 *
 * Not a test file itself (vitest runs `*.test.ts` only), and left out of
 * the build.
 */
import {
  ANNIHILATION_MATCH_RULES,
  STARTER_BUILDS,
  STARTER_TEAMS,
  segment,
  type MatchLayers,
  type MatchRules,
  type Segment,
  type PlayerBuild,
} from "@vibewars/game-core";
import { TEST_BUILDS } from "@vibewars/game-core/testing";
import {
  PROTOCOL_VERSION,
  parsePeerRejoinChallenge,
  type JsonValue,
  type LobbyMode,
  type PeerHello,
  type PeerRejoinProof,
  type WireCape,
} from "@vibewars/game-protocol";

import { createLocalPeer } from "./local-peer.js";
import { connectMatch, type PeerMatchConnection, type ReplayKeeper } from "./match-client.js";
import type { MatchSnapshot, PlayerSnapshot } from "./match-connection.js";
import {
  createMatchHost,
  RULESET,
  type HostMap,
  type MatchHost,
  type PlannedSeats,
  type PreMatchTimes,
  type ReplayRecording,
} from "./match-host.js";
import type { MatchRecord } from "./match-record.js";
import { createMemoryNetwork, type MemoryNetwork } from "./memory-transport.js";
import { rejoinProof } from "./rejoin-proof.js";
import type { Transport } from "./transport.js";

export const TICK_SECONDS = 1 / RULESET.tickRateHz;

/** A flat map's layers (#3017): one, the ground, with `walls` on it and nothing else. */
export function flatLayers(walls: readonly Segment[]): MatchLayers {
  return {
    count: 1,
    ground: 0,
    walls: [walls],
    decks: [],
    pits: [],
    transitions: [],
    dropOffs: [],
    outline: undefined,
    deepWater: [[]],
    shallowWater: [[]],
  };
}

const ARENA_WALLS: readonly Segment[] = [
  segment({ x: 990, y: 900 }, { x: 1010, y: 900 }),
  segment({ x: 1010, y: 900 }, { x: 1010, y: 1100 }),
  segment({ x: 1010, y: 1100 }, { x: 990, y: 1100 }),
  segment({ x: 990, y: 1100 }, { x: 990, y: 900 }),
];

/**
 * A plain arena: 2000 by 1200, two spawns a side, one wall in the middle
 * well away from both, so a test can walk into it on purpose.
 */
export const ARENA: HostMap = {
  descriptor: {
    id: "test-arena",
    name: "Test Arena",
    teamCount: 2,
    width: 2000,
    height: 1200,
    bounds: { kind: "rect" },
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    walls: [{ kind: "rect", x: 990, y: 900, width: 20, height: 200 }],
  },
  mode: "annihilation",
  walls: ARENA_WALLS,
  layers: flatLayers(ARENA_WALLS),
  zones: [],
  bounds: { width: 2000, height: 1200 },
  spawns: [
    { team: 0, layer: 0, position: { x: 400, y: 500 } },
    { team: 1, layer: 0, position: { x: 700, y: 500 } },
    { team: 0, layer: 0, position: { x: 400, y: 600 } },
    { team: 1, layer: 0, position: { x: 700, y: 600 } },
  ],
  shrines: [],
  guildLords: [],
  flagField: undefined,
  relicField: undefined,
  ghostField: undefined,
  capturePoints: [],
  startLine: undefined,
  gates: [],
  switches: [],
  teleports: [],
  breakables: [],
  switchedDecks: [],
  lifts: [],
  guards: [],
};

/** Let every message in flight land, and every message those send in turn. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    await new Promise<void>((resolve) => {
      queueMicrotask(resolve);
    });
  }
}

// Real time and a real event-loop turn, which the tests' fake timers leave alone.
declare const performance: { now(): number };
declare function setImmediate(callback: () => void): unknown;

/**
 * Long enough for an HMAC on `crypto.subtle` to resolve, which it does
 * on the event loop, not on a microtask: what a test that expects nothing
 * back waits for (#1681). One that expects an answer waits `until` it.
 */
export async function cryptoTurns(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await settle();
    await new Promise<void>((resolve) => {
      setImmediate(resolve);
    });
  }
}

/**
 * Wait until `condition` holds, for at most a second of real time. A
 * rejoin proof is an HMAC on `crypto.subtle`, which resolves on the event
 * loop rather than on a microtask, so `settle` alone cannot wait for it.
 */
export async function until(condition: () => boolean): Promise<void> {
  const deadline = performance.now() + 1000;
  while (!condition()) {
    if (performance.now() > deadline) {
      throw new Error("until: the condition never held");
    }
    await settle();
    await new Promise<void>((resolve) => {
      setImmediate(resolve);
    });
  }
}

/**
 * Answer every rejoin challenge `transport` hears from the host with a
 * proof of `token`, as a returning player's page would.
 */
export function answerChallenges(transport: Transport, token: string, hostId = "host"): void {
  transport.on("rejoin-challenge", (data, from) => {
    const challenge = parsePeerRejoinChallenge(data);
    if (challenge === undefined || from !== hostId) {
      return;
    }
    void rejoinProof(token, challenge.nonce, challenge.playerId, transport.selfId).then((proof) => {
      const message: PeerRejoinProof = { playerId: challenge.playerId, proof };
      transport.send("rejoin-proof", message, hostId);
    });
  });
}

export function hello(
  overrides: Partial<{
    name: string;
    guildTag: string | null;
    heroRank: number;
    guildCape: WireCape | null;
    build: JsonValue;
    rejoin: PeerHello["rejoin"];
  }> = {},
): PeerHello {
  return {
    protocolVersion: PROTOCOL_VERSION,
    name: overrides.name ?? "Tester",
    guildTag: overrides.guildTag ?? null,
    heroRank: overrides.heroRank ?? 0,
    guildCape: overrides.guildCape ?? null,
    build: overrides.build ?? null,
    rejoin: overrides.rejoin ?? null,
  };
}

/** The match id every test match has. */
export const TEST_MATCH_ID = "match-1";

export interface TestMatch {
  readonly network: MemoryNetwork;
  readonly host: MatchHost;
  /** The host's transport, as remote peers see it. */
  readonly hostTransport: Transport;
  /** The host's own player's side of `createLocalPeer`. */
  readonly local: Transport;
  /** Run `seconds` of match time, a tick at a time, letting messages land between. */
  step(seconds: number): Promise<void>;
  /** A remote peer joining with `hello`; resolves once it is in. */
  join(peerHello?: PeerHello): Promise<{ connection: PeerMatchConnection; transport: Transport }>;
  /**
   * `dropped`'s player back as a new peer, proving it holds its token;
   * resolves once it is in.
   */
  rejoin(
    dropped: PeerMatchConnection,
  ): Promise<{ connection: PeerMatchConnection; transport: Transport }>;
  /** The host's own player joining, through `createLocalPeer`. */
  joinLocal(peerHello?: PeerHello): Promise<PeerMatchConnection>;
}

/** A stand-in signet (#2805): a key's first 13 bits, so two keys differ. */
export function testSignet(pubkey: string): number {
  return Number.parseInt(pubkey.slice(0, 4), 16) & 0x1fff;
}

/** The harness's wall clock, unix seconds: what a record's `endedAt` reads. */
export const TEST_NOW_SECONDS = 1_800_000_000;

export function startMatch(
  options: {
    map?: HostMap;
    matchRules?: MatchRules;
    maxPlayers?: number;
    random?: () => number;
    seats?: PlannedSeats;
    /** The peers the lobby has on no team, who may watch (#480). */
    spectators?: readonly string[];
    /** Where the finished match's record goes (#2528). */
    publishRecord?: (record: MatchRecord) => void;
    /** A queued party's warmup (#4418): it publishes no record; off by default. */
    warmup?: boolean;
    /** A key's signet bits (#2805); `testSignet` by default. */
    signetOf?: (pubkey: string) => number;
    /** What the lobby is for (#2528); Random Arena by default. */
    mode?: LobbyMode;
    /** Record a replay (#3572); off by default. */
    recordReplay?: false | ReplayRecording;
    /** Where `joinLocal`'s player keeps the replay (#3572); nowhere by default. */
    replays?: ReplayKeeper;
    /** The wait before the start (#3818); none by default. */
    preMatch?: PreMatchTimes | null;
    /** Each player says its scene is drawn as soon as it is welcomed (#3852); `false` leaves that to the test. */
    sceneReady?: boolean;
  } = {},
): TestMatch {
  const network = createMemoryNetwork();
  const remote = network.join("host");
  const { host: hostTransport, local } = createLocalPeer(remote);
  let draws = 0;
  /** As a page would once its first frame is up (#3852). */
  const drawn = async <C extends PeerMatchConnection>(connection: C): Promise<C> => {
    if (options.sceneReady !== false) {
      connection.sceneReady();
      await settle();
    }
    return connection;
  };
  const host = createMatchHost({
    transport: hostTransport,
    map: options.map ?? ARENA,
    seed: "test",
    matchRules: options.matchRules ?? ANNIHILATION_MATCH_RULES,
    // Reproducible, and different each draw.
    random: options.random ?? (() => ((draws += 1) * 0.6180339887) % 1),
    maxPlayers: options.maxPlayers ?? 8,
    seats: options.seats ?? null,
    matchId: TEST_MATCH_ID,
    isSpectator: (peerId) => options.spectators?.includes(peerId) ?? false,
    mode: options.mode ?? "random-arena",
    publishRecord: options.publishRecord ?? (() => undefined),
    warmup: options.warmup ?? false,
    nowSeconds: () => TEST_NOW_SECONDS,
    signetOf: options.signetOf ?? testSignet,
    recordReplay: options.recordReplay ?? false,
    holdBots: false,
    preMatch: options.preMatch ?? null,
  });
  return {
    network,
    host,
    hostTransport,
    local,
    async step(seconds) {
      const ticks = Math.round(seconds / TICK_SECONDS);
      for (let i = 0; i < ticks; i += 1) {
        host.advance(TICK_SECONDS);
        await settle();
      }
    },
    async join(peerHello = hello()) {
      const transport = network.join();
      await settle();
      const connection = await connectMatch({
        transport,
        hostId: "host",
        hello: peerHello,
        timeoutMs: 1000,
        replays: null,
      });
      return { connection: await drawn(connection), transport };
    },
    async rejoin(dropped) {
      const transport = network.join();
      answerChallenges(transport, dropped.rejoinToken);
      await settle();
      const connection = await connectMatch({
        transport,
        hostId: "host",
        hello: hello({ rejoin: { playerId: dropped.selfSessionId } }),
        timeoutMs: 1000,
        replays: null,
      });
      return { connection: await drawn(connection), transport };
    },
    async joinLocal(peerHello = hello()) {
      await settle();
      return drawn(
        await connectMatch({
          transport: local,
          hostId: "host",
          hello: peerHello,
          timeoutMs: 1000,
          replays: options.replays ?? null,
        }),
      );
    },
  };
}

/** `connection`'s own player in its latest snapshot. */
export function self(connection: {
  getSnapshot(): MatchSnapshot;
  selfSessionId: string;
}): PlayerSnapshot | undefined {
  return playerIn(connection.getSnapshot(), connection.selfSessionId);
}

export function playerIn(snapshot: MatchSnapshot, id: string): PlayerSnapshot | undefined {
  return snapshot.players.find((player) => player.sessionId === id);
}

/**
 * `value` as it would cross the wire: `undefined` fields dropped, the
 * rest checked to be plain JSON. A build is a TypeScript object; a hello
 * carries JSON.
 */
export function toJson(value: unknown): JsonValue {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown) => toJson(item));
  }
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, field]) => field !== undefined)
        .map(([key, field]: [string, unknown]) => [key, toJson(field)]),
    );
  }
  throw new Error(`not JSON: ${typeof value}`);
}

/**
 * The build named `name`: a PvX one (#2554), "Gust (E/Me)", a starter team
 * member's, or a test build, "Warrior/Monk" and so on.
 */
export function starterBuild(name: string): PlayerBuild {
  const build = [
    ...STARTER_BUILDS,
    ...STARTER_TEAMS.flatMap((team) => team.members.map((member) => member.build)),
    ...TEST_BUILDS,
  ].find((starter) => starter.name === name);
  if (build === undefined) {
    throw new Error(`no starter build ${name}`);
  }
  return build;
}

/** A hello that brings the starter build named `name`, so a test knows its bar. */
export function helloAs(name: string): PeerHello {
  return hello({ build: toJson(starterBuild(name)) });
}

/** Whether `skillIds` is the bar of one of the starter builds, as a player with no build gets. */
export function isStarterBar(skillIds: readonly (string | null | undefined)[]): boolean {
  return STARTER_BUILDS.some(
    (build) =>
      build.skillBar.length === skillIds.length &&
      build.skillBar.every((id, slot) => id === skillIds[slot]),
  );
}
