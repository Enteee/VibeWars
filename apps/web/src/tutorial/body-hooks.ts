import type { MatchSimulation } from "@vibewars/game-core";

import { SELF_ID, TUTOR_ID } from "./tutorial-world.js";

/**
 * Where the tutor and the player are, and on which layer (#4554), for the
 * e2e specs to wait on: the tutor's charge too (#4580), measured from the
 * player, since a first read may come after it (#6080).
 */
export function showBodies(
  frame: Pick<HTMLElement, "dataset">,
  world: Pick<MatchSimulation, "get">,
): void {
  const at = (id: string): string | undefined => {
    const body = world.get(id);
    return body === undefined
      ? undefined
      : `${String(Math.round(body.position.x))},${String(Math.round(body.position.y))},${String(body.layer)}`;
  };
  hideBodies(frame);
  const tutor = at(TUTOR_ID);
  if (tutor !== undefined) {
    frame.dataset.tutor = tutor;
  }
  const self = at(SELF_ID);
  if (self !== undefined) {
    frame.dataset.self = self;
  }
}

/** Neither body: the last world's are not the next one's (#4580). */
export function hideBodies(frame: Pick<HTMLElement, "dataset">): void {
  delete frame.dataset.tutor;
  delete frame.dataset.self;
}
