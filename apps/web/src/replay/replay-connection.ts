/**
 * A replay as the match view watches it (#6133, ADR-0071): an
 * `ObserverConnection` whose host is a worker running the match again.
 */
import { MINIMAL_GW_INSPIRED_PVP_V1 as RULESET, type MatchRules } from "@vibewars/game-core";
import type { WireMatchChart, WireSummaryRow } from "@vibewars/game-protocol";
import {
  combatMessage,
  observedSnapshot,
  playerSnapshots,
  type CombatMessage,
  type ConnectionState,
  type HostMap,
  type MatchReplay,
  type ReplayBarState,
  type ObservedSnapshot,
  type ObserverConnection,
  type ReplaySeatName,
} from "@vibewars/game-session";

import { recordedHere } from "./recorded-here.js";
import {
  OPENING_SEEK,
  type ReplayCommand,
  type ReplayMessage,
  type ReplaySpeed,
} from "./replay-player.js";

/** What the connection needs of a `Worker`; a test hands in a fake. */
export interface ReplayWorker {
  onmessage: ((event: MessageEvent<ReplayMessage>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(command: ReplayCommand): void;
  terminate(): void;
}

function createReplayWorker(): ReplayWorker {
  return new Worker(new URL("./replay.worker.ts", import.meta.url), { type: "module" });
}

/** A player's death as the timeline marks it (#6134): the tick, and whose. */
export interface ReplayDeath {
  readonly tick: number;
  readonly id: string;
}

export interface ReplayConnection extends ObserverConnection {
  /** Its countdown's first tick, where it opens: the wait before it is not played (#6134). */
  readonly openTick: number;
  /** The tick the match started at, its countdown over: its clock counts from here. */
  readonly startTick: number;
  /** The recording's length from its opening, s. */
  readonly totalSeconds: number;
  /** The recording stops before its match did (`overrunBy`). */
  readonly cutShort: boolean;
  /**
   * The deaths known so far: those of the match's chart, and each one played
   * that it lacks. A new array when one is added.
   */
  readonly deaths: readonly ReplayDeath[];
  /** Who ever sat in it, by id. */
  readonly seats: ReadonlyMap<string, { readonly name: string; readonly team: number }>;
  /** How far past its opening it is, s. */
  elapsedSeconds(): number;
  /** It starts paused: whoever watches says when it can be seen. */
  play(): void;
  pause(): void;
  setSpeed(speed: ReplaySpeed): void;
  /** Whose skill bar `bar` is from now on (#6135); `null` for nobody's. */
  follow(id: string | null): void;
  /** The followed player's skill bar as of the last tick; `null` until it comes. */
  bar(): ReplayBarState | null;
  /** To `tick`, no further than either end; a later one replaces it. What is shown stands until it lands. */
  seek(tick: number): void;
  /** How much of a seek is done, 0 to 1. */
  onProgress(handler: (done: number) => void): void;
  /** A seek has landed: the snapshot is of another time than the last. */
  onLanded(handler: () => void): void;
  /** Its last tick has come, as it does again after a seek back: nothing more to play. */
  onOver(handler: () => void): void;
}

/** What to play, and where: `map` and `matchRules` as the match's host built them. */
export interface ReplayToPlay {
  readonly replay: MatchReplay;
  readonly map: HostMap;
  readonly matchRules: MatchRules;
  readonly names: readonly ReplaySeatName[];
  /** The match's chart, for its deaths; `null` when the host sent none. */
  readonly chart: WireMatchChart | null;
}

/** A chart tells whole seconds, rounded down: a death it has comes this long after at most. */
const CHART_SECOND_TICKS = RULESET.tickRateHz;

/** Throws for a replay of another game version, which nothing should have offered. */
export function connectReplay(
  toPlay: ReplayToPlay,
  createWorker: () => ReplayWorker = createReplayWorker,
): ReplayConnection {
  const { replay, map, matchRules, names, chart } = toPlay;
  if (!recordedHere(replay)) {
    throw new Error(`the replay was recorded on ${JSON.stringify(replay.buildHash)}`);
  }
  const combatHandlers: ((message: CombatMessage) => void)[] = [];
  const stateHandlers: ((state: ConnectionState) => void)[] = [];
  const overHandlers: (() => void)[] = [];
  const progressHandlers: ((done: number) => void)[] = [];
  const landedHandlers: (() => void)[] = [];
  const start = replay.inputs.find((input) => input[1] === "start")?.[0];
  const countdown = replay.inputs.find(
    (input) => input[1] === "countdown" && input[0] <= (start ?? replay.ticks),
  )?.[0];
  // An input is applied by the step after its tick, so the one after shows it.
  const openTick =
    countdown !== undefined ? countdown + 1 : start === undefined || start === 0 ? 0 : start + 1;
  const startTick = start ?? openTick;
  const named = new Map(names.map(({ id, name }) => [id, name]));
  const seats = new Map(
    replay.inputs.flatMap((input) =>
      input[1] === "add"
        ? [[input[2].id, { name: named.get(input[2].id) ?? input[2].id, team: input[2].team }]]
        : [],
    ),
  );
  let deaths: readonly ReplayDeath[] = (chart?.events ?? []).flatMap((event) =>
    event.kind === "death"
      ? [{ tick: startTick + Math.round(event.t * RULESET.tickRateHz), id: event.id }]
      : [],
  );
  const markDeath = (id: string): void => {
    const known = deaths.some(
      (death) => death.id === id && death.tick <= tick && tick <= death.tick + CHART_SECOND_TICKS,
    );
    if (!known && seats.has(id)) {
      deaths = [...deaths, { tick, id }];
    }
  };
  let latest: ObservedSnapshot | undefined;
  let tick = openTick;
  /** The last seek asked for, and while it is under way the tick it set out from. */
  let seek = OPENING_SEEK;
  let seeking: { from: number | undefined } | undefined = { from: undefined };
  let summary: readonly WireSummaryRow[] | undefined;
  let followed: string | null = null;
  let bar: ReplayBarState | null = null;
  let lost = false;

  const worker = createWorker();
  const lose = (reason: string): void => {
    if (lost) {
      return;
    }
    lost = true;
    console.error("[web] a replay broke off", reason);
    worker.terminate();
    for (const handler of [...stateHandlers]) {
      handler("lost");
    }
  };
  const over = (): void => {
    for (const handler of [...overHandlers]) {
      handler();
    }
  };
  worker.onerror = (event) => {
    lose(event.message);
  };
  worker.onmessage = ({ data }) => {
    if (lost) {
      return;
    }
    if (data.kind === "progress") {
      if (seeking !== undefined && data.seek === seek) {
        const from = (seeking.from ??= data.tick);
        const done = data.target > from ? (data.tick - from) / (data.target - from) : 1;
        for (const handler of [...progressHandlers]) {
          handler(Math.min(1, done));
        }
      }
      return;
    }
    const landed = data.kind === "tick" && data.landed === seek;
    // Posted before the worker heard of the seek.
    if (seeking !== undefined && !landed) {
      return;
    }
    switch (data.kind) {
      case "tick": {
        const players = playerSnapshots(
          data.snapshot,
          new Map(data.roster.map(({ id, ...who }) => [id, who])),
          // A replay records neither capes nor cosmetics.
          new Map(),
          new Map(),
        );
        if (players === undefined) {
          lose("a body the roster does not name");
          return;
        }
        tick = data.tick;
        latest = observedSnapshot(data.snapshot, players);
        ({ bar } = data);
        if (landed) {
          seeking = undefined;
          summary = undefined;
          for (const handler of [...landedHandlers]) {
            handler();
          }
        }
        for (const combat of data.combat) {
          const message = combatMessage(combat);
          for (const event of message.events) {
            if (event.kind === "death") {
              markDeath(event.targetId);
            }
          }
          for (const handler of combatHandlers) {
            handler(message);
          }
        }
        return;
      }
      case "bar":
        ({ bar } = data);
        return;
      case "ended":
        ({ summary } = data);
        over();
        return;
      case "cut-short":
        over();
        return;
    }
  };
  worker.postMessage({ kind: "load", replay, map, matchRules, names, openTick });

  return {
    map: map.descriptor,
    timeLimitSeconds: matchRules.timeLimitSeconds,
    delaySeconds: 0,
    openTick,
    startTick,
    totalSeconds: (replay.ticks - openTick) / RULESET.tickRateHz,
    cutShort: replay.overrunBy !== null,
    get deaths() {
      return deaths;
    },
    seats,
    elapsedSeconds: () => (tick - openTick) / RULESET.tickRateHz,
    getSnapshot: () =>
      latest === undefined || summary === undefined ? latest : { ...latest, summary },
    play() {
      worker.postMessage({ kind: "play" });
    },
    pause() {
      worker.postMessage({ kind: "pause" });
    },
    setSpeed(speed) {
      worker.postMessage({ kind: "speed", speed });
    },
    follow(id) {
      followed = id;
      worker.postMessage({ kind: "follow", id });
    },
    // One posted before the worker heard of the follow is another's.
    bar: () => (bar?.id === followed ? bar : null),
    seek(to) {
      seek += 1;
      seeking = { from: undefined };
      const target = Math.max(openTick, Math.min(replay.ticks, Math.round(to)));
      worker.postMessage({ kind: "seek", tick: target, seek });
    },
    onProgress(handler) {
      progressHandlers.push(handler);
    },
    onLanded(handler) {
      landedHandlers.push(handler);
    },
    onCombat(handler) {
      combatHandlers.push(handler);
    },
    onConnectionChange(handler) {
      stateHandlers.push(handler);
    },
    onOver(handler) {
      overHandlers.push(handler);
    },
    disconnect() {
      lost = true;
      worker.terminate();
      return Promise.resolve();
    },
  };
}
