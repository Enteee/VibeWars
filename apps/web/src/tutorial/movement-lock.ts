import type { ClientIntent } from "@vibewars/game-protocol";

import type { MessageKey } from "../i18n/index.js";

/** The station the player stands frozen through and only looks (#3970). */
export const LOOK_STATION = "look";

/** The line the freeze lifts on (#4588): the step-in's intro, "now walk into it". */
export const UNFREEZE_LINE: MessageKey = "tutorial.stepIn.intro";

/** Whether the player may walk yet (#4588). */
export interface MovementLock {
  /**
   * Hears the line the tutor says this tick, if any: `UNFREEZE_LINE` lifts
   * the freeze, and returns, once, the move the player still holds (#4623).
   */
  hear(line: MessageKey | undefined): ClientIntent | undefined;
  /**
   * Whether `intent` is dropped now: walking, by keys or by a click, tap
   * or press and hold, while frozen. The camera still pans and zooms, and
   * everything else passes. A dropped move is held until a stop (#4623);
   * a click is one-shot, and is not.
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
  let held: ClientIntent | undefined;
  return {
    hear: (line) => {
      if (!locked || line !== UNFREEZE_LINE) {
        return undefined;
      }
      locked = false;
      const move = held;
      held = undefined;
      return move;
    },
    drops: (intent) => {
      if (!locked) {
        return false;
      }
      if (intent.kind === "move") {
        held = intent;
      } else if (intent.kind === "stop") {
        held = undefined;
      }
      return intent.kind === "move" || intent.kind === "walk-to";
    },
  };
}
