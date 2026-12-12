/**
 * Held items more than one figure carries (#5083, #4922's component
 * library): the caster's wand and focus, first drawn for the Monk
 * (#5066) and carried by the Necromancer too, and the Assassin's pair
 * of daggers, the one drawing in both hands (#5171). Each takes the wearer's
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
import { cuff, magic, moved, rear, type MaterialTable } from "./shapes.js";

/** Where a figure's hands hold what it carries: a caster's wand and focus, a dual wielder's pair. */
export interface HeldHands {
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
  { handX, gripZ }: HeldHands,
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
  { handX, gripZ }: HeldHands,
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
 * A dagger, held reversed in the right hand (screen left in the front
 * view): a small steel pommel above the fist, a wrapped leather grip
 * through it, a short guard and a narrow blade running point-down along
 * the forearm. Authored about the hand at (`cx`, `gripZ`).
 */
function dagger({ shape }: MaterialTable, cx: number, gripZ: number): GeometryShape[] {
  const guard = gripZ - 0.1;
  const point = gripZ - 0.6;
  const blade = path()
    .move(cx - 0.04, guard)
    .line(cx + 0.04, guard)
    .line(cx + 0.03, point + 0.14)
    .line(cx, point)
    .line(cx - 0.03, point + 0.14)
    .close()
    .done();
  const grip = path()
    .move(cx - 0.03, gripZ + 0.1)
    .line(cx + 0.03, gripZ + 0.1)
    .line(cx + 0.03, guard)
    .line(cx - 0.03, guard)
    .close()
    .done();
  return [
    shape("blade", blade, { material: "metal", tone: "steel" }, 0, "cylinder"),
    shape("grip", grip, { material: "cloth", tone: "leather" }, 1, "cylinder"),
    shape(
      "guard",
      cuff(cx, guard + 0.02, guard - 0.02, 0.07),
      { material: "metal", tone: "accent" },
      2,
      "cylinder",
    ),
    shape(
      "pommel",
      discPath(cx, gripZ + 0.12, 0.04),
      { material: "metal", tone: "steel" },
      3,
      "dome",
    ),
  ];
}

/** The off hand's dagger, from the side, is in the far hand: behind the body. */
const DAGGER_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(SIDE_VIEWS.map((view) => [view, { layer: "rear-equipment" as const }]));
/**
 * One of a pair of daggers (#5171), the weapon both hands hold: the main
 * hand's in the `main-weapon` slot, the off hand's in the `off-hand` slot
 * as its pair. The off hand's is the same drawing mirrored across the
 * body, never a second shape. From the side the main hand's is in the
 * near hand, forward of the hip, and the off hand's in the far one,
 * behind the body and under its arm, as the focus is. The wearer's tones
 * name `steel`, `leather` and `accent`.
 */
export function daggerComponent(
  table: MaterialTable,
  { nearest }: Rig,
  { handX, gripZ }: HeldHands,
  hand: "main" | "off",
): CharacterComponent {
  const front = dagger(table, -handX, gripZ);
  const material = table.material({ material: "metal", tone: "steel" });
  if (hand === "main") {
    return {
      id: "dagger",
      slot: "main-weapon",
      weapon: "daggers",
      geometry: nearest(front, moved(dagger(table, 0.16, gripZ), 0, -NEAR_ARM), rear(front)),
      material,
      anchor: "weapon-grip",
      depth: 0,
      layer: "weapon",
    };
  }
  return {
    id: "dagger-off",
    slot: "off-hand",
    weapon: "daggers",
    geometry: nearest(rear(front), moved(dagger(table, -0.16, gripZ), 0, NEAR_ARM), front),
    material,
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: DAGGER_TURN },
  };
}
