/**
 * What plays a replay (#6133, ADR-0071): the run of its match, stepped on a
 * timer. It lives in `replay.worker.ts`; the clock and the timer are handed
 * in, so a test drives it without one.
 */
import { MINIMAL_GW_INSPIRED_PVP_V1 as RULESET, type MatchRules } from "@vibewars/game-core";
import type { WireCombat, WireSummaryRow } from "@vibewars/game-protocol";
import type {
  HostMap,
  MatchReplay,
  ReplayFrame,
  ReplayRun,
  ReplaySeatName,
} from "@vibewars/game-session";

/** A tick's length at 1x, ms. */
const TICK_MS = 1000 / RULESET.tickRateHz;

/** How a replay may be played: times the speed it was. */
export const REPLAY_SPEEDS = [0.5, 1, 2, 4] as const;
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number];

/** What the page asks of the worker: first what to play, which it then waits on, paused. */
export type ReplayCommand =
  | {
      readonly kind: "load";
      readonly replay: MatchReplay;
      readonly map: HostMap;
      readonly matchRules: MatchRules;
      readonly names: readonly ReplaySeatName[];
    }
  | { readonly kind: "play" }
  | { readonly kind: "pause" }
  | { readonly kind: "speed"; readonly speed: ReplaySpeed };

/** What the worker says back: every tick in order, then how it came to its end. */
export type ReplayMessage =
  | (ReplayFrame & {
      readonly kind: "tick";
      readonly tick: number;
      readonly combat: readonly WireCombat[];
    })
  /** The match is over: its totals. */
  | { readonly kind: "ended"; readonly summary: readonly WireSummaryRow[] }
  /** The recording stops here, before the match did (`overrunBy`). */
  | { readonly kind: "cut-short" };

/** The clock and timer a player runs on, ms. */
export interface ReplayTimer {
  now(): number;
  /** Calls `then` once, `ms` from now; returns the stop. */
  after(ms: number, then: () => void): () => void;
}

export interface ReplayPlayer {
  play(): void;
  pause(): void;
  setSpeed(speed: ReplaySpeed): void;
}

/**
 * Plays `run` over `post`, paused until told: where it stands is posted at
 * once, and then each tick as it is stepped. Every tick is stepped, so when
 * one costs more than its slot the playback runs late, and never skips.
 */
export function createReplayPlayer(
  run: ReplayRun,
  cutShort: boolean,
  post: (message: ReplayMessage) => void,
  timer: ReplayTimer,
): ReplayPlayer {
  let playing = false;
  let slot = TICK_MS;
  /** When the next tick is due, ms. */
  let dueAt = 0;
  let stop: (() => void) | undefined;

  const show = (combat: readonly WireCombat[]): void => {
    post({ kind: "tick", tick: run.tick, combat, ...run.frame() });
    if (run.done) {
      playing = false;
      post(cutShort ? { kind: "cut-short" } : { kind: "ended", summary: run.summary() });
    }
  };
  const wait = (): void => {
    stop?.();
    stop = playing ? timer.after(Math.max(0, dueAt - timer.now()), beat) : undefined;
  };
  const beat = (): void => {
    show(run.stepTick());
    // From when this one was due, so late timers do not add up; from now
    // once a whole tick behind, so nothing is ever caught up in a burst.
    dueAt = Math.max(dueAt + slot, timer.now());
    wait();
  };
  show([]);
  return {
    play() {
      if (playing || run.done) {
        return;
      }
      playing = true;
      dueAt = timer.now() + slot;
      wait();
    },
    pause() {
      playing = false;
      wait();
    },
    setSpeed(speed) {
      slot = TICK_MS / speed;
      dueAt = Math.min(dueAt, timer.now() + slot);
      wait();
    },
  };
}
