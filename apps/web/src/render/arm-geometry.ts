/**
 * Where a hand holding an item reaches (#4349, docs/art/weapon-stack-study.md):
 * one of five classes, each a hand point in the average body's numbers. A
 * held item's grip snaps to its class's hand, and a figure drawn by its
 * character definition moves it on to its own grip (#4919).
 */

/** Where a hand reaches: held at the side, raised, forward, overhead or across the body. */
export type ArmClass = "carry" | "raised" | "forward" | "overhead" | "cross";

/** The hand of each class, the right one's; the left one's y is the other way. */
const HANDS: Readonly<Record<ArmClass, readonly [number, number, number]>> = {
  carry: [0.45, 0.72, 13.4],
  raised: [0.6, 0.5, 17],
  forward: [0.8, 0.25, 14.5],
  overhead: [-0.1, 0.85, 20],
  cross: [0.35, -0.45, 14],
};

/** Where the hand of `cls` reaches, the average body's numbers; `hand` picks the side. */
export function armHandOf(cls: ArmClass, hand: "r" | "l"): readonly [number, number, number] {
  const [x, y, z] = HANDS[cls];
  return [x, hand === "r" ? y : -y, z];
}

/** The class of a hand held at `anchor`, the average body's numbers (a key frame's). */
export function armClassOf(
  anchor: readonly [number, number, number],
  hand: "r" | "l" = "r",
): ArmClass {
  const [x, y, z] = anchor;
  if ((hand === "r" ? y : -y) < 0 && z < 18.5) {
    return "cross";
  }
  if (z >= 18.5) {
    return "overhead";
  }
  if (x >= 0.65) {
    return "forward";
  }
  return z >= 15.5 ? "raised" : "carry";
}
