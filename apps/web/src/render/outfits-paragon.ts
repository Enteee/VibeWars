import { ellipse, type Figure } from "./sprite-stack.js";

/**
 * The slices the paragon's outfit adds to the stacked figure (#4180),
 * from the outfit study (`docs/art/profession-outfit-study.svg`): a
 * tabard over its plate and the spears on its back. The Ritualist is
 * drawn by its character definition (#5176).
 * `stackSlices` dispatches each kind here.
 */

/**
 * A tabard's stripe of cloth down the plate, front to back, on torso
 * slice `i` of radius `r` at `x`: the study's plate, with the outfit's
 * cloth showing on it.
 */
export function tabardSlices({ push }: Figure, i: number, x: number, r: number): void {
  if (i < 3) {
    return;
  }
  push([ellipse(x, 0, r * 0.68, 0.16, 12)], "cloth", 0.7 + 0.04 * i, true);
}

/** Three spears on the back at torso slice `i`, `x` behind its centre: shafts, then heads. */
export function spearsSlices({ push }: Figure, i: number, x: number): void {
  push(
    [
      ellipse(x, -0.16, 0.05, 0.05, 6),
      ellipse(x, 0, 0.05, 0.05, 6),
      ellipse(x, 0.16, 0.05, 0.05, 6),
    ],
    i === 6 ? "metal" : "leather",
    0.6 + 0.06 * i,
    true,
  );
}
