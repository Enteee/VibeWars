import type { StackPose } from "../sprite-stack.js";
import type { PocPoseId, PocViewId } from "./poc-dervish.js";

/**
 * Which drawn view and pose of the PoC Dervish (#4912) stands for a
 * heading and a stacker pose, so the character-sheet tool can put it on
 * the stacker's sheet. Three views were drawn by hand; the direction
 * system that derives all 16 headings is #4916. Until then the headings
 * nearest the camera show the front, the furthest the rear, and east and
 * west the side, mirrored for the west, as the stacker mirrors (#4060).
 * Pure: names and numbers only.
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

/** What a stacker heading bucket shows: a view, and whether mirrored. */
export function pocView(
  bucket: number,
  headings: number,
): { readonly view: PocViewId; readonly flipped: boolean } {
  const facing = (bucket * Math.PI * 2) / headings;
  // The world's y runs down the screen, towards the camera.
  const across = Math.cos(facing);
  const towards = Math.sin(facing);
  // Rounding: a heading straight up or down the screen is not mirrored.
  const flipped = across < -1e-9;
  // Three-quarters on, exactly between, is the front or the rear.
  if (Math.abs(across) > Math.abs(towards) + 1e-9) {
    return { view: "side", flipped };
  }
  return { view: towards > 0 ? "front" : "rear", flipped };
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

/**
 * How much the figure's magic glows in a stacker pose: it breathes
 * across the two breath frames, so the pulse costs no frame of its own
 * (#4914, materials.md "Magic"). Every other pose glows as its material
 * does: null.
 */
export function pocEmissive(pose: StackPose): number | null {
  switch (pose) {
    case "breath-a":
      return 0.45;
    case "breath-b":
      return 0.9;
    default:
      return null;
  }
}
