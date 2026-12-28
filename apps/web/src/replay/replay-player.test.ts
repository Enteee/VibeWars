import type { ReplayRun } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import {
  OPENING_SEEK,
  createReplayPlayer,
  type ReplayMessage,
  type ReplayTimer,
} from "./replay-player.js";

/** A clock moved by hand, with the player's one timer on it. */
function fakeTimer(): ReplayTimer & { advance(ms: number): void; spend(ms: number): void } {
  let now = 0;
  let due: { at: number; then: () => void } | undefined;
  return {
    now: () => now,
    after(ms, then) {
      const mine = { at: now + ms, then };
      due = mine;
      return () => {
        if (due === mine) {
          due = undefined;
        }
      };
    },
    advance(ms) {
      const end = now + ms;
      while (due !== undefined && due.at <= end) {
        const { at, then } = due;
        due = undefined;
        now = Math.max(now, at);
        then();
      }
      now = Math.max(now, end);
    },
    /** Time a tick's own work takes. */
    spend(ms) {
      now += ms;
    },
  };
}

function play(ticks: number, { cutShort = false, tickCost = 0, openTick = 0 } = {}) {
  const timer = fakeTimer();
  const posted: ReplayMessage[] = [];
  /** The ticks stepped by each run started. */
  const runs: number[] = [];
  const startRun = (): ReplayRun => {
    const mine = runs.push(0) - 1;
    let tick = 0;
    return {
      get tick() {
        return tick;
      },
      get done() {
        return tick >= ticks;
      },
      stepTick() {
        tick += 1;
        runs[mine] = tick;
        timer.spend(tickCost);
        return [];
      },
      frame: () => ({ roster: [], snapshot: {} }),
      summary: () => [],
      bar: (id: string) => (id === "gone" ? undefined : { id, at: tick }),
    } as unknown as ReplayRun;
  };
  const player = createReplayPlayer(
    startRun,
    openTick,
    cutShort,
    (message) => posted.push(message),
    timer,
  );
  const landings = (): [number, number][] =>
    posted.flatMap((message): [number, number][] =>
      message.kind === "tick" && message.landed !== undefined
        ? [[message.landed, message.tick]]
        : [],
    );
  const shown = (): number[] =>
    posted.flatMap((message) => (message.kind === "tick" ? [message.tick] : []));
  return { player, timer, posted, shown, runs, landings };
}

describe("createReplayPlayer (#6133)", () => {
  it("shows where it stands, waits for play, then posts every tick in order, 20 a second", () => {
    const { player, timer, shown } = play(100);
    timer.advance(1000);
    expect(shown()).toEqual([0]);
    player.play();
    timer.advance(250);
    expect(shown()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("sends the followed seat's bar at once, paused too, with each tick, and where a seek lands (#6135)", () => {
    const { player, timer, posted } = play(100);
    const bars = (): unknown[] =>
      posted
        .splice(0)
        .flatMap((message) =>
          message.kind === "tick" || message.kind === "bar" ? [[message.kind, message.bar]] : [],
        );
    timer.advance(0);
    expect(bars()).toEqual([["tick", null]]);
    player.follow("me");
    expect(bars()).toEqual([["bar", { id: "me", at: 0 }]]);
    player.play();
    timer.advance(50);
    expect(bars()).toEqual([["tick", { id: "me", at: 1 }]]);
    player.pause();
    player.seek(60, 1);
    player.follow("foe");
    timer.advance(0);
    expect(bars()).toEqual([["tick", { id: "foe", at: 60 }]]);
    player.follow("gone");
    player.follow(null);
    expect(bars()).toEqual([
      ["bar", null],
      ["bar", null],
    ]);
  });

  it("stands still while paused, and goes on from there", () => {
    const { player, timer, shown } = play(100);
    player.play();
    timer.advance(100);
    player.pause();
    timer.advance(5000);
    expect(shown()).toEqual([0, 1, 2]);
    player.play();
    timer.advance(50);
    expect(shown()).toEqual([0, 1, 2, 3]);
  });

  it("plays 4x and 0.5x as fast, also when told while paused", () => {
    const { player, timer, shown } = play(1000);
    player.setSpeed(4);
    player.play();
    timer.advance(1000);
    expect(shown()).toHaveLength(1 + 80);
    player.setSpeed(0.5);
    timer.advance(1000);
    expect(shown().length).toBeLessThanOrEqual(1 + 80 + 11);
    expect(shown().length).toBeGreaterThanOrEqual(1 + 80 + 9);
  });

  it("runs late when a tick costs more than its slot, and skips none", () => {
    const { player, timer, shown } = play(1000, { tickCost: 25 });
    player.setSpeed(4);
    player.play();
    timer.advance(1000);
    const ticks = shown();
    expect(ticks).toEqual(ticks.map((_, index) => index));
    expect(ticks.length).toBeLessThanOrEqual(1 + 41);
  });

  it("ends with the totals, and says so of one cut short instead", () => {
    for (const cutShort of [false, true]) {
      const { player, timer, posted, shown } = play(2, { cutShort });
      player.play();
      timer.advance(1000);
      player.play();
      timer.advance(1000);
      expect(shown()).toEqual([0, 1, 2]);
      expect(posted.at(-1)).toEqual(
        cutShort ? { kind: "cut-short" } : { kind: "ended", summary: [] },
      );
      expect(posted.filter(({ kind }) => kind !== "progress")).toHaveLength(4);
    }
  });
});

describe("createReplayPlayer's seek (#6134)", () => {
  it("opens at its opening tick, the ticks before it stepped and not shown", () => {
    const { timer, shown, landings, runs } = play(500, { openTick: 130 });
    timer.advance(1000);
    expect(shown()).toEqual([130]);
    expect(landings()).toEqual([[OPENING_SEEK, 130]]);
    expect(runs).toEqual([130]);
  });

  it("goes forward in the same run, and back in a fresh one", () => {
    const { player, timer, shown, landings, runs } = play(500);
    timer.advance(0);
    player.seek(300, 1);
    timer.advance(0);
    player.seek(120, 2);
    timer.advance(1000);
    expect(shown()).toEqual([0, 300, 120]);
    expect(landings().slice(1)).toEqual([
      [1, 300],
      [2, 120],
    ]);
    expect(runs).toEqual([300, 120]);
  });

  it("plays on from where it lands if it was playing, at the speed chosen", () => {
    const { player, timer, shown } = play(500);
    timer.advance(0);
    player.setSpeed(2);
    player.play();
    player.seek(200, 1);
    timer.advance(100);
    expect(shown()).toEqual([0, 200, 201, 202, 203, 204]);
  });

  it("plays on from the end too, and ends again", () => {
    const { player, timer, posted, shown } = play(3);
    player.play();
    timer.advance(1000);
    player.seek(2, 1);
    timer.advance(1000);
    expect(shown()).toEqual([0, 1, 2, 3, 2, 3]);
    expect(posted.filter(({ kind }) => kind === "ended")).toHaveLength(2);
  });

  it("lets another seek in every 30 ms, which replaces it", () => {
    const steps: (() => void)[] = [];
    const landed: (number | undefined)[] = [];
    let tick = 0;
    let now = 0;
    const run = {
      get tick() {
        return tick;
      },
      done: false,
      stepTick() {
        tick += 1;
        now += 2;
        return [];
      },
      frame: () => ({ roster: [], snapshot: {} }),
    } as unknown as ReplayRun;
    const player = createReplayPlayer(
      () => run,
      0,
      false,
      (message) => {
        if (message.kind === "tick") {
          landed.push(message.landed);
        }
      },
      {
        now: () => now,
        after: (_, then) => {
          steps.push(then);
          return () => {
            steps.splice(steps.indexOf(then), 1);
          };
        },
      },
    );
    steps.shift()?.();
    player.seek(5000, 1);
    steps.shift()?.();
    expect(tick).toBe(15);
    player.seek(25, 2);
    expect(steps).toHaveLength(1);
    steps.shift()?.();
    expect(tick).toBe(25);
    expect(landed).toEqual([OPENING_SEEK, 2]);
  });

  it("says how far it is every 100 ms of a long one", () => {
    const { player, timer, posted } = play(1000, { tickCost: 1 });
    timer.advance(0);
    posted.length = 0;
    player.seek(450, 1);
    timer.advance(1000);
    expect(
      posted.flatMap((message) => (message.kind === "progress" ? [message.tick] : [])),
    ).toEqual([0, 100, 200, 300, 400]);
  });
});
