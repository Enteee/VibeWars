import type { Vec2 } from "@vibewars/game-core";

/** Two presses on one body, close enough together to mean "attack it" (#298). */
export interface DoubleClick {
  /**
   * A pointer-down on `hitId` (`undefined` for empty ground) at `nowMs`,
   * at `screen` CSS pixels when the pointer has one.
   *
   * @returns the body this press double-clicks, if it completes one
   */
  press(hitId: string | undefined, nowMs: number, screen?: Vec2): string | undefined;
}

/**
 * GW1's double-click, tracked on pointer-down rather than the DOM's
 * `dblclick`, which fires on the second release: by then the second
 * press has already sent its target. Phaser has none.
 *
 * The second press must come within `windowMs` and either hit the same
 * body, or land within `slopPx` on screen of the first, as an OS decides
 * a double-click (#4745). The first left click walks and the camera
 * follows, so by the second the body may no longer be under the cursor:
 * the double is on what the first press hit. A press that completes one
 * resets the tracker: a triple-click is one double-click and a single
 * click. The caller passes the clock in, so this stays pure.
 */
export function createDoubleClick(windowMs = 350, slopPx = 6): DoubleClick {
  let last:
    | { readonly hitId: string; readonly atMs: number; readonly screen: Vec2 | undefined }
    | undefined;
  return {
    press(hitId, nowMs, screen) {
      const sameSpot =
        screen !== undefined &&
        last?.screen !== undefined &&
        Math.hypot(screen.x - last.screen.x, screen.y - last.screen.y) <= slopPx;
      const fired =
        last !== undefined && nowMs - last.atMs <= windowMs && (last.hitId === hitId || sameSpot)
          ? last.hitId
          : undefined;
      last =
        fired !== undefined || hitId === undefined ? undefined : { hitId, atMs: nowMs, screen };
      return fired;
    },
  };
}
