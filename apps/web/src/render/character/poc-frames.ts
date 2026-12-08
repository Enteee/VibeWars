import type { StackPose } from "../sprite-stack.js";
import { POC_VIEWS, type PocPoseId, type PocViewId } from "./poc-dervish.js";

/**
 * Which direction and pose of the PoC Dervish (#4912) stands for a
 * stacker heading and pose, so the character-sheet tool can put it on
 * the stacker's sheet. The definition has a direction every 22.5° from
 * the front round to the rear (#4916); the stacker's other half shows
 * them mirrored, as it mirrors (#4060). Pure: names and numbers only.
 */

/**
 * A PoC frame, px at the bake's 21 px per body radius. The design asks
 * for 54×80 (design.md, Findings), but the side view's cast sweeps its
 * crescent 29.4 px ahead of the feet, and a frame mirrors about its
 * feet: 62 wide holds it with the outline's pixel. 68 above the feet
 * holds the lifted blade; 20 below holds the hem's near half and the
 * contact shadow, seen from the map's camera (#4971). Frame sizing for
 * the game is #4918.
 */
export const POC_FRAME = { width: 62, height: 88, feetX: 31, feetY: 68 } as const;

/** What a stacker heading bucket shows: a direction, and whether mirrored. */
export function pocView(
  bucket: number,
  headings: number,
): { readonly direction: PocViewId; readonly flipped: boolean } {
  const facing = (bucket * Math.PI * 2) / headings;
  // The world's y runs down the screen, towards the camera.
  const across = Math.cos(facing);
  const towards = Math.sin(facing);
  // Rounding: a heading straight up or down the screen is not mirrored.
  const flipped = across < -1e-9;
  // The figure's heading: 0 towards the camera, 90 across, 180 away.
  const heading = (Math.atan2(Math.abs(across), towards) * 180) / Math.PI;
  const direction = POC_VIEWS[Math.round(heading / 22.5)];
  if (direction === undefined) throw new Error(`no PoC direction for heading ${String(heading)}`);
  return { direction, flipped };
}

/**
 * The drawn pose a stacker pose shows: a contact is the stride's reach,
 * one way or the other; the pass between them stands upright, as does a
 * breath.
 */
export function pocPose(pose: StackPose): PocPoseId {
  switch (pose) {
    case "contact-a":
      return "walk-a";
    case "contact-b":
      return "walk-b";
    case "cast":
      return "cast";
    default:
      return "stand";
  }
}
