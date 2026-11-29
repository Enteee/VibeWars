import { describe, expect, it } from "vitest";

import { runInSteps } from "./warmup.js";

/** A schedule that holds its tasks until the test runs the next. */
function heldSchedule(): { tasks: (() => void)[]; schedule: (task: () => void) => void } {
  const tasks: (() => void)[] = [];
  return { tasks, schedule: (task) => tasks.push(task) };
}

describe("runInSteps (#4318)", () => {
  it("runs one unit a task, in order, and resolves after the last", async () => {
    const { tasks, schedule } = heldSchedule();
    const ran: string[] = [];
    let done = false;
    void runInSteps(
      ["ground", "water", "map"].map((unit) => () => ran.push(unit)),
      schedule,
      () => true,
    ).then(() => {
      done = true;
    });
    expect(ran).toEqual([]);
    for (const expected of [["ground"], ["ground", "water"], ["ground", "water", "map"]]) {
      tasks.shift()?.();
      expect(ran).toEqual(expected);
    }
    await Promise.resolve();
    expect(done).toBe(false);
    tasks.shift()?.();
    await Promise.resolve();
    expect(done).toBe(true);
    expect(tasks).toHaveLength(0);
  });

  it("runs nothing more once it is no longer alive, and resolves", async () => {
    const { tasks, schedule } = heldSchedule();
    const ran: number[] = [];
    let alive = true;
    const done = runInSteps(
      [1, 2, 3].map((unit) => () => ran.push(unit)),
      schedule,
      () => alive,
    );
    tasks.shift()?.();
    alive = false;
    tasks.shift()?.();
    await done;
    expect(ran).toEqual([1]);
    expect(tasks).toHaveLength(0);
  });
});
