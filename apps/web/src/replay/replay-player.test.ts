import type { ReplayRun } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import { createReplayPlayer, type ReplayMessage, type ReplayTimer } from "./replay-player.js";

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

function play(ticks: number, { cutShort = false, tickCost = 0 } = {}) {
  const timer = fakeTimer();
  const posted: ReplayMessage[] = [];
  let tick = 0;
  const run = {
    get tick() {
      return tick;
    },
    get done() {
      return tick >= ticks;
    },
    stepTick() {
      tick += 1;
      timer.spend(tickCost);
      return [];
    },
    frame: () => ({ roster: [], snapshot: {} }),
    summary: () => [],
  } as unknown as ReplayRun;
  const player = createReplayPlayer(run, cutShort, (message) => posted.push(message), timer);
  const shown = (): number[] =>
    posted.flatMap((message) => (message.kind === "tick" ? [message.tick] : []));
  return { player, timer, posted, shown };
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
      expect(posted).toHaveLength(4);
    }
  });
});
