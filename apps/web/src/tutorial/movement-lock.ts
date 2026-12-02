import type { ClientIntent } from "@vibewars/game-protocol";

import type { MessageKey } from "../i18n/index.js";

/** The station the player stands frozen through and only looks (#3970). */
export const LOOK_STATION = "look";

/** The line the freeze lifts on (#4588): the step-in's intro, "now walk into it". */
export const UNFREEZE_LINE: MessageKey = "tutorial.stepIn.intro";

/** Whether the player may walk yet (#4588). */
export interface MovementLock {
  /** Hears the line the tutor says this tick, if any: `UNFREEZE_LINE` lifts the freeze. */
  hear(line: MessageKey | undefined): void;
  /**
   * Whether `intent` is dropped now: walking, by keys or by a click, tap
   * or press and hold, while frozen. The camera still pans and zooms, and
   * everything else passes.
   */
  drops(intent: ClientIntent): boolean;
}

/**
 * The tutorial's freeze (#3970, #4588): from the first frame, when the run
 * starts `frozen`, until the tutor first says `UNFREEZE_LINE`. It lives
 * with the session's connection, so a skip or a leave leaves nothing behind.
 */
export function createMovementLock(frozen: boolean): MovementLock {
  let locked = frozen;
  return {
    hear: (line) => {
      locked &&= line !== UNFREEZE_LINE;
    },
    drops: (intent) => locked && (intent.kind === "move" || intent.kind === "walk-to"),
  };
}
