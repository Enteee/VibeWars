/**
 * A replay as the match view watches it (#6133, ADR-0071): an
 * `ObserverConnection` whose host is a worker running the match again.
 */
import { MINIMAL_GW_INSPIRED_PVP_V1 as RULESET, type MatchRules } from "@vibewars/game-core";
import type { WireSummaryRow } from "@vibewars/game-protocol";
import {
  combatMessage,
  observedSnapshot,
  playerSnapshots,
  type CombatMessage,
  type ConnectionState,
  type HostMap,
  type MatchReplay,
  type ObservedSnapshot,
  type ObserverConnection,
  type ReplaySeatName,
} from "@vibewars/game-session";

import { recordedHere } from "./recorded-here.js";
import type { ReplayCommand, ReplayMessage, ReplaySpeed } from "./replay-player.js";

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

export interface ReplayConnection extends ObserverConnection {
  /** The whole recording's length, s. */
  readonly totalSeconds: number;
  /** The recording stops before its match did (`overrunBy`). */
  readonly cutShort: boolean;
  /** How much of it has played, s. */
  elapsedSeconds(): number;
  /** It starts paused: whoever watches says when it can be seen. */
  play(): void;
  pause(): void;
  setSpeed(speed: ReplaySpeed): void;
  /** Its last tick has come: nothing more to play. */
  onOver(handler: () => void): void;
}

/** What to play, and where: `map` and `matchRules` as the match's host built them. */
export interface ReplayToPlay {
  readonly replay: MatchReplay;
  readonly map: HostMap;
  readonly matchRules: MatchRules;
  readonly names: readonly ReplaySeatName[];
}

/** Throws for a replay of another game version, which nothing should have offered. */
export function connectReplay(
  toPlay: ReplayToPlay,
  createWorker: () => ReplayWorker = createReplayWorker,
): ReplayConnection {
  const { replay, map, matchRules } = toPlay;
  if (!recordedHere(replay)) {
    throw new Error(`the replay was recorded on ${JSON.stringify(replay.buildHash)}`);
  }
  const combatHandlers: ((message: CombatMessage) => void)[] = [];
  const stateHandlers: ((state: ConnectionState) => void)[] = [];
  const overHandlers: (() => void)[] = [];
  let latest: ObservedSnapshot | undefined;
  let tick = 0;
  let summary: readonly WireSummaryRow[] | undefined;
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
        for (const combat of data.combat) {
          const message = combatMessage(combat);
          for (const handler of combatHandlers) {
            handler(message);
          }
        }
        return;
      }
      case "ended":
        ({ summary } = data);
        over();
        return;
      case "cut-short":
        over();
        return;
    }
  };
  worker.postMessage({ kind: "load", ...toPlay });

  return {
    map: map.descriptor,
    timeLimitSeconds: matchRules.timeLimitSeconds,
    delaySeconds: 0,
    totalSeconds: replay.ticks / RULESET.tickRateHz,
    cutShort: replay.overrunBy !== null,
    elapsedSeconds: () => tick / RULESET.tickRateHz,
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
