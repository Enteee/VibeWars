import { ANNIHILATION_MATCH_RULES } from "@vibewars/game-core";
import { parseWireRosterPart, parseWireSnapshotPart } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { createLocalPeer } from "./local-peer.js";
import { connectMatch } from "./match-client.js";
import {
  ARENA,
  TEST_MATCH_ID,
  TEST_NOW_SECONDS,
  TICK_SECONDS,
  hello,
  settle,
  starterBuild,
  testSignet,
} from "./match-harness.test-support.js";
import {
  PRE_MATCH,
  createMatchHost,
  type MatchHost,
  type PlannedSeat,
  type PreMatchTimes,
} from "./match-host.js";
import { createMemoryNetwork } from "./memory-transport.js";
import { testCosmetics } from "./player-key.test-support.js";
import { snapshotApplier } from "./snapshot-delta.js";
import type { Transport } from "./transport.js";

/** Ticks the runs are compared over: 30 s of match, the wait before it included. */
const TICKS = 600;

const bot = (team: 0 | 1, name: string, build: string): PlannedSeat => ({
  team,
  name,
  guildTag: null,
  heroRank: 0,
  guildCape: null,
  bot: true,
  build: starterBuild(build),
});

/** The host's own human with a bot beside it, against two bots. */
const SEATS = new Map<string, PlannedSeat>([
  [
    "host/local",
    {
      team: 0,
      name: "Me",
      guildTag: null,
      heroRank: 0,
      guildCape: null,
      bot: false,
      playerPubkey: "ab".repeat(32),
      startMorale: 0,
      cosmetics: testCosmetics,
      build: null,
    },
  ],
  ["Ally", bot(0, "Ally", "Monk/Elementalist")],
  ["Foe-1", bot(1, "Foe-1", "Warrior/Monk")],
  ["Foe-2", bot(1, "Foe-2", "Elementalist/Mesmer")],
]);

/** FNV-1a over `text`, as 8 hex digits: a tick's messages, short enough to diff. */
function fnv(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/** The match as a client has it, by tick, from what `run` was sent: its snapshots and rosters put together (#5797). */
function rebuilt(run: Run): Map<number, string> {
  const apply = snapshotApplier();
  const byTick = new Map<number, string>();
  let roster: unknown;
  for (const line of [...run.sent.values()].flat()) {
    const [channel, data] = JSON.parse(line) as [string, unknown];
    if (channel === "roster") {
      roster = parseWireRosterPart(data, 2)?.entries;
    }
    const part = channel === "snapshot" ? parseWireSnapshotPart(data, 2) : undefined;
    const whole = part === undefined ? undefined : apply(part);
    if (whole !== undefined) {
      byTick.set(whole.tick, fnv(JSON.stringify([roster, whole])));
    }
  }
  return byTick;
}

/** `transport`, its sends written into `log` under the host's tick when sent. */
function tapped(transport: Transport, tickOf: () => number, log: Map<number, string[]>): Transport {
  return {
    ...transport,
    selfId: transport.selfId,
    send(channel, data, to) {
      const tick = tickOf();
      const sent = log.get(tick) ?? [];
      sent.push(JSON.stringify([channel, data, to ?? null]));
      log.set(tick, sent);
      transport.send(channel, data, to);
    },
  };
}

interface Run {
  readonly host: MatchHost;
  /** Everything the host sent, by the tick it sent it on. */
  readonly sent: Map<number, string[]>;
}

/** A match on the test seed, its human joined: says its scene is drawn only if `sceneReady`. */
async function hostMatch(preMatch: PreMatchTimes, sceneReady: boolean): Promise<Run> {
  const network = createMemoryNetwork();
  const sent = new Map<number, string[]>();
  const made: { host?: MatchHost } = {};
  const { host: hostTransport, local } = createLocalPeer(network.join("host"));
  let draws = 0;
  const host = createMatchHost({
    transport: tapped(hostTransport, () => made.host?.tick ?? 0, sent),
    map: ARENA,
    seed: "16:match-1",
    matchRules: ANNIHILATION_MATCH_RULES,
    random: () => ((draws += 1) * 0.6180339887) % 1,
    maxPlayers: 8,
    seats: SEATS,
    matchId: TEST_MATCH_ID,
    isSpectator: () => false,
    mode: "random-arena",
    publishRecord: () => undefined,
    warmup: false,
    nowSeconds: () => TEST_NOW_SECONDS,
    signetOf: testSignet,
    recordReplay: false,
    holdBots: false,
    preMatch,
  });
  made.host = host;
  await settle();
  const connection = await connectMatch({
    transport: local,
    hostId: "host",
    hello: hello(),
    timeoutMs: 1000,
    replays: null,
  });
  if (sceneReady) {
    connection.sceneReady();
  }
  await settle();
  return { host, sent };
}

/** Advance `run` by `chunks`, round and round, until it is `TICKS` in; each tick's messages hashed. */
async function play(run: Run, chunks: readonly number[]): Promise<string[]> {
  for (let i = 0; run.host.tick < TICKS; i += 1) {
    run.host.advance(chunks[i % chunks.length] ?? TICK_SECONDS);
    await settle();
  }
  return Array.from({ length: TICKS }, (_, tick) => fnv((run.sent.get(tick) ?? []).join("\n")));
}

/** The tick the countdown started on, stepping a tick at a time. */
async function countdownStart(run: Run): Promise<number> {
  while (run.host.phase === "waiting") {
    run.host.advance(TICK_SECONDS);
    await settle();
  }
  return run.host.tick;
}

const CAPTURE: PreMatchTimes = { ...PRE_MATCH, waitForScenes: false };

describe("a hosted match on one seed is the same match every run (#4866)", () => {
  it("sends the same thing on every tick, however its time is chunked", async () => {
    const runs = {
      byTick: await hostMatch(CAPTURE, false),
      byQuarter: await hostMatch(CAPTURE, false),
      jittered: await hostMatch(CAPTURE, false),
    };
    const byTick = await play(runs.byTick, [TICK_SECONDS]);
    const byQuarter = await play(runs.byQuarter, [0.25]);
    // Jitter, as a loaded page's beats come: a part of a tick, several, none.
    const jittered = await play(
      runs.jittered,
      [0.013, 0.05, 0.2, 0.037, 0, 0.11, 0.25, 0.071, 0.004, 0.16],
    );
    expect(new Set(byTick).size).toBeGreaterThan(TICKS / 2);
    expect(byQuarter).toEqual(byTick);
    expect(jittered).toEqual(byTick);
    // And the client puts the same match together from it, no tick missed.
    const whole = [...rebuilt(runs.byTick)].slice(0, TICKS - 1);
    expect(whole.map(([tick]) => tick)).toEqual(whole.map((_, i) => i + 1));
    expect(whole).toHaveLength(TICKS - 1);
    expect([...rebuilt(runs.byQuarter)].slice(0, TICKS - 1)).toEqual(whole);
    expect([...rebuilt(runs.jittered)].slice(0, TICKS - 1)).toEqual(whole);
  });

  it("starts the countdown on the same tick whether or not the human's scene is drawn", async () => {
    const drawn = await countdownStart(await hostMatch(CAPTURE, true));
    const undrawn = await countdownStart(await hostMatch(CAPTURE, false));
    expect(undrawn).toBe(drawn);
  });

  it("waits for the human's scene outside a capture", async () => {
    const run = await hostMatch(PRE_MATCH, false);
    run.host.advance(0.25);
    await settle();
    expect(run.host.phase).toBe("waiting");
  });
});
