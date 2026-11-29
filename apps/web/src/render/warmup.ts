/**
 * How a scene makes its first frame (#4318): all in its first update, as
 * a match does, or in steps before it, one unit a task, as the menu fight
 * does so the splash never stalls on it.
 */
export type Warmup = "now" | "steps";

/** Runs a task later, off the current one: a `setTimeout` in a scene. */
export type Schedule = (task: () => void) => void;

/**
 * Runs `units` in order, one a task, through `schedule`, while `alive()`
 * holds. Resolves once the last has run, or at the first task that finds
 * `alive()` false: the units after it never run.
 */
export function runInSteps(
  units: readonly (() => void)[],
  schedule: Schedule,
  alive: () => boolean,
): Promise<void> {
  return new Promise<void>((resolve) => {
    const step = (at: number): void => {
      const unit = units[at];
      if (unit === undefined || !alive()) {
        resolve();
        return;
      }
      unit();
      schedule(() => {
        step(at + 1);
      });
    };
    schedule(() => {
      step(0);
    });
  });
}
