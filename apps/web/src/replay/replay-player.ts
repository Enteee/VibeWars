/**
 * What plays a replay (#6133, ADR-0071): the run of its match, stepped on a
 * timer, or as fast as it goes to the tick sought (#6134). It lives in
 * `replay.worker.ts`; the clock and the timer are handed in, so a test
 * drives it without one.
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

/** The seek a player opens with (#6134), to the tick its match started at. */
export const OPENING_SEEK = 0;

/** A seek lets the worker hear its messages this often, in ticks. */
const SEEK_YIELD_TICKS = 50;
/** And says how far it is this often, ms. */
const SEEK_PROGRESS_MS = 100;

/** What the page asks of the worker: first what to play, and from where, which it then waits on, paused. */
export type ReplayCommand =
  | {
      readonly kind: "load";
      readonly replay: MatchReplay;
      readonly map: HostMap;
      readonly matchRules: MatchRules;
      readonly names: readonly ReplaySeatName[];
      readonly startTick: number;
    }
  | { readonly kind: "play" }
  | { readonly kind: "pause" }
  | { readonly kind: "speed"; readonly speed: ReplaySpeed }
  /** To `tick`, forward or back; `seek` numbers it, and a later one replaces it. */
  | { readonly kind: "seek"; readonly tick: number; readonly seek: number };

/** What the worker says back: every tick in order from where a seek landed, then how it came to its end. */
export type ReplayMessage =
  | (ReplayFrame & {
      readonly kind: "tick";
      readonly tick: number;
      readonly combat: readonly WireCombat[];
      /** The seek that landed on this tick; `undefined` for one played. */
      readonly landed: number | undefined;
    })
  /** How far `seek` is; nothing else is said until it lands. */
  | {
      readonly kind: "progress";
      readonly tick: number;
      readonly target: number;
      readonly seek: number;
    }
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
  /** Goes to `tick`, or the last one; plays on from there if it was playing. */
  seek(tick: number, seek: number): void;
}

/**
 * Plays a run over `post`, paused until told: it seeks `startTick`, and
 * then posts each tick as it is stepped. Every tick is stepped, so when one
 * costs more than its slot the playback runs late, and never skips. A run
 * cannot step back, so a seek behind it starts a new one.
 */
export function createReplayPlayer(
  startRun: () => ReplayRun,
  startTick: number,
  cutShort: boolean,
  post: (message: ReplayMessage) => void,
  timer: ReplayTimer,
): ReplayPlayer {
  let run = startRun();
  let playing = false;
  let seeking: { readonly target: number; readonly seek: number } | undefined;
  let slot = TICK_MS;
  /** When the next tick is due, ms. */
  let dueAt = 0;
  let stop: (() => void) | undefined;

  const show = (combat: readonly WireCombat[], landed?: number): void => {
    post({ kind: "tick", tick: run.tick, combat, landed, ...run.frame() });
    if (run.done) {
      post(cutShort ? { kind: "cut-short" } : { kind: "ended", summary: run.summary() });
    }
  };
  const wait = (): void => {
    stop?.();
    stop =
      seeking !== undefined
        ? timer.after(0, stepOn)
        : playing && !run.done
          ? timer.after(Math.max(0, dueAt - timer.now()), beat)
          : undefined;
  };
  const beat = (): void => {
    show(run.stepTick());
    // From when this one was due, so late timers do not add up; from now
    // once a whole tick behind, so nothing is ever caught up in a burst.
    dueAt = Math.max(dueAt + slot, timer.now());
    wait();
  };
  /** When the seek under way last said how far it is, ms. */
  let toldAt = 0;
  const tell = (): void => {
    if (seeking !== undefined) {
      toldAt = timer.now();
      post({ kind: "progress", tick: run.tick, ...seeking });
    }
  };
  /** A seek's next stretch; what the skipped ticks did is dropped. */
  const stepOn = (): void => {
    if (seeking === undefined) {
      return;
    }
    const { target, seek } = seeking;
    for (let step = 0; step < SEEK_YIELD_TICKS && run.tick < target && !run.done; step += 1) {
      run.stepTick();
      if (timer.now() - toldAt >= SEEK_PROGRESS_MS) {
        tell();
      }
    }
    if (run.tick >= target || run.done) {
      seeking = undefined;
      show([], seek);
      dueAt = timer.now() + slot;
    }
    wait();
  };
  const seekTo = (target: number, seek: number): void => {
    if (target < run.tick) {
      run = startRun();
    }
    seeking = { target, seek };
    tell();
    wait();
  };
  seekTo(startTick, OPENING_SEEK);
  return {
    play() {
      if (playing) {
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
    seek: seekTo,
  };
}
