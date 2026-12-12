/**
 * Held items more than one figure carries (#5083, #4922's component
 * library): the caster's wand and focus, first drawn for the Monk
 * (#5066) and carried by the Necromancer too, and the Assassin's pair
 * of daggers (#5171), one drawing in two hands. Each takes the wearer's
 * material table, rig and hands, so the one drawing sits in the
 * wearer's own grip and registers its materials with the wearer; a
 * wearer tints it through its tones, never by copying it.
 */
import { project } from "../../camera.js";
import { ellipsePath, path } from "../../vector/path.js";
import type { CharacterComponent, GeometryShape } from "../definition.js";
import { discPath } from "../geometry.js";
import type { Transform } from "../transform.js";
import type { Rig, RigViewId } from "./rig.js";
import { cuff, fold, magic, moved, rear, ridge, sliver, type MaterialTable } from "./shapes.js";

/** Where a caster's hands hold the wand and the focus. */
export interface CasterHands {
  /** How far out from the axis each hand hangs: the wand's in the right, at `-handX`. */
  readonly handX: number;
  /** The drawn hand's height: the wand's and the focus's grip. */
  readonly gripZ: number;
}

/** The headings that show a held item from the side, and from behind. */
const SIDE_VIEWS: readonly RigViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/**
 * The wand, upright in the right hand (screen left in the front view): a
 * short turned shaft of pale wood through the fist, a carved collar and
 * a small light at its tip. Authored about the hand at (`cx`, `gripZ`).
 */
function wand({ shape }: MaterialTable, cx: number, gripZ: number): GeometryShape[] {
  const tip = gripZ + 0.62;
  const shaft = path()
    .move(cx - 0.035, gripZ - 0.14)
    .line(cx + 0.035, gripZ - 0.14)
    .line(cx + 0.028, tip - 0.06)
    .line(cx - 0.028, tip - 0.06)
    .close()
    .done();
  return [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape(
      "pommel",
      discPath(cx, gripZ - 0.15, 0.045),
      { material: "wood", tone: "wood" },
      1,
      "dome",
    ),
    shape(
      "collar",
      cuff(cx, tip - 0.04, tip - 0.1, 0.05),
      { material: "gold", tone: "accent" },
      2,
      "cylinder",
    ),
    shape("glow", discPath(cx, tip + 0.02, 0.1), magic(0.35), 3, "dome"),
    shape("light", discPath(cx, tip + 0.02, 0.05), magic(0.85), 4, "dome"),
  ];
}

/**
 * The wand in the main hand: from the side it is in the near hand,
 * forward of the hip and lower.
 */
export function wandComponent(
  table: MaterialTable,
  { turning }: Rig,
  { handX, gripZ }: CasterHands,
): CharacterComponent {
  return {
    id: "wand",
    slot: "main-weapon",
    weapon: "wand",
    geometry: turning(wand(table, -handX, gripZ), moved(wand(table, 0.16, gripZ), 0, -NEAR_ARM)),
    material: table.material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  };
}

/**
 * The focus, held up in the open left hand: a small smooth stone in a
 * gold cradle, a soft light in it. Front and rear are one drawing; from
 * the side it shows edge-on, its cradle thinner. Authored about the hand
 * at (`cx`, `gripZ`).
 */
function focus({ shape }: MaterialTable, cx: number, gripZ: number, deep: number): GeometryShape[] {
  const z = gripZ + 0.14;
  return [
    shape(
      "cradle",
      ellipsePath(cx, z - 0.06, 0.12 * deep, 0.07),
      { material: "gold", tone: "accent" },
      0,
      "dome",
    ),
    shape(
      "stone",
      ellipsePath(cx, z + 0.02, 0.1 * deep, 0.11),
      { material: "metal", tone: "magic" },
      1,
      "dome",
    ),
    shape("glow", ellipsePath(cx, z + 0.02, 0.07 * deep, 0.08), magic(0.6), 2, "dome"),
  ];
}

/**
 * The focus, in the side view, is in the far hand: it is held behind the
 * body there, the arm over it. From behind, it is in front of the body,
 * hidden by it.
 */
const FOCUS_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(
    [...SIDE_VIEWS, ...REAR_VIEWS].map((view) => [view, { layer: "rear-equipment" as const }]),
  );

/** The focus in the off hand. */
export function focusComponent(
  table: MaterialTable,
  { nearest }: Rig,
  { handX, gripZ }: CasterHands,
): CharacterComponent {
  return {
    id: "focus",
    slot: "off-hand",
    offhand: "focus",
    geometry: nearest(
      focus(table, handX, gripZ, 1),
      moved(focus(table, -0.16, gripZ, 0.6), 0, NEAR_ARM),
      focus(table, handX, gripZ, 1),
    ),
    material: table.material({ material: "metal", tone: "magic" }),
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: FOCUS_TURN },
  };
}

/**
 * A dagger in a reversed grip (#5171): the blade down along the forearm
 * from the fist, so at rest it hangs point-down at the hip, a short
 * steel guard under the fist, a leather grip through it and a small
 * brass pommel above. Short and bright: it must read as a blade and not
 * a stick at Wide, so the steel is the figure's brightest tone and an
 * edge line darkens one side. Authored about the hand at (`cx`,
 * `gripZ`), the blade's tip `0.52` below it.
 */
function dagger({ shape }: MaterialTable, cx: number, gripZ: number): GeometryShape[] {
  const guardZ = gripZ - 0.09;
  const tip = gripZ - 0.52;
  const grip = path()
    .move(cx - 0.035, guardZ)
    .line(cx + 0.035, guardZ)
    .line(cx + 0.03, gripZ + 0.12)
    .line(cx - 0.03, gripZ + 0.12)
    .close()
    .done();
  const guard = path()
    .move(cx - 0.095, guardZ + 0.035)
    .line(cx + 0.095, guardZ + 0.035)
    .line(cx + 0.08, guardZ - 0.02)
    .line(cx - 0.08, guardZ - 0.02)
    .close()
    .done();
  // A straight back and a bellied edge, the point drawn in towards the body.
  const blade = path()
    .move(cx - 0.05, guardZ)
    .line(cx + 0.05, guardZ)
    .line(cx + 0.045, tip + 0.22)
    .line(cx + 0.012, tip)
    .line(cx - 0.03, tip + 0.2)
    .close()
    .done();
  return [
    shape("grip", grip, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape(
      "pommel",
      discPath(cx, gripZ + 0.13, 0.04),
      { material: "metal", tone: "accent" },
      1,
      "dome",
    ),
    shape("blade", blade, { material: "metal", tone: "steel" }, 2, "cylinder"),
    shape(
      "edge",
      sliver(cx + 0.028, guardZ - 0.04, cx + 0.02, tip + 0.1, 0.018, 0),
      fold(0.35),
      3,
      "flat",
    ),
    shape(
      "fuller",
      sliver(cx - 0.012, guardZ - 0.05, cx - 0.008, tip + 0.18, 0.014, 0),
      ridge(0.4),
      3,
      "flat",
    ),
    shape("guard", guard, { material: "metal", tone: "steel" }, 4, "cylinder"),
  ];
}

/** Which hand a dagger is in: the main hand is the figure's right, the off hand its left. */
export type DaggerHand = "main" | "off";

/** The side views put the off hand's dagger behind the body, where the far arm is. */
const FAR_HAND: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(SIDE_VIEWS.map((view) => [view, { layer: "rear-equipment" as const }]));

/**
 * One dagger of a pair, the same drawing in either hand (#5171): the
 * main hand's at the figure's right, in the near hand from the side and
 * forward of the hip; the off hand's is its mirror image across the
 * body's axis, in the far hand from the side, behind the body. The two
 * are one component drawn twice, never a second shape, so a dual-dagger
 * figure bakes both from the one `weapon: "daggers"` signature.
 */
export function daggerComponent(
  table: MaterialTable,
  { nearest }: Rig,
  { handX, gripZ }: CasterHands,
  hand: DaggerHand,
): CharacterComponent {
  const front = dagger(table, -handX, gripZ);
  const near = moved(dagger(table, 0.16, gripZ), 0, -NEAR_ARM);
  const far = moved(dagger(table, -0.16, gripZ), 0, NEAR_ARM);
  const main = hand === "main";
  return {
    id: main ? "dagger-main" : "dagger-off",
    slot: "main-weapon",
    weapon: "daggers",
    geometry: main ? nearest(front, near, rear(front)) : nearest(rear(front), far, front),
    material: table.material({ material: "metal", tone: "steel" }),
    anchor: main ? "weapon-grip" : "offhand-grip",
    depth: main ? 0 : 1,
    layer: "weapon",
    ...(main ? {} : { transform: { directional: FAR_HAND } }),
  };
}
