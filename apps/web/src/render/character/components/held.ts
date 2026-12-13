/**
 * Held items more than one figure carries (#5083, #4922's component
 * library): the caster's wand and focus, first drawn for the Monk
 * (#5066) and carried by the Necromancer too, and the Assassin's pair
 * of daggers, the one drawing in both hands (#5171), the Warrior's
 * heater shield, carried by the Paragon too (#5178), the Paragon's
 * upright spear, carried by the Guard too (#5191), the Guard's
 * kite shield (#5191), the Priest's staff (#5193), and the Ghostly Hero's
 * axe (#5194). Each takes the wearer's
 * material table, rig and hands, so the one drawing sits in the
 * wearer's own grip and registers its materials with the wearer; a
 * wearer tints it through its tones, never by copying it.
 */
import { project } from "../../camera.js";
import { ellipsePath, path, type PathCommand } from "../../vector/path.js";
import type { CharacterComponent, GeometryShape } from "../definition.js";
import { discPath, type MaterialRef } from "../geometry.js";
import type { Transform } from "../transform.js";
import { RIG_VIEWS, rigHeading, type Rig, type RigViewId } from "./rig.js";
import {
  cloth,
  cuff,
  fold,
  magic,
  moved,
  rear,
  ridge,
  sliver,
  type MaterialTable,
} from "./shapes.js";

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

/** An upright spear (#5191): its hand's distance from the axis, its tip's height, its butt cap's metal. */
export interface SpearCut {
  /** How far out from the axis the right hand hangs: the spear at `-handX`. */
  readonly handX: number;
  /** The spear's tip, stand pose. */
  readonly tip: number;
  /** The butt cap below the hand: the Paragon's gold, the Guard's steel. */
  readonly butt: MaterialRef;
}

/**
 * The spear, upright in the right hand (screen left in the front view):
 * a dark shaft from a butt cap below the hand to a gold collar, a
 * leather grip through the hand, and a leaf-shaped head in the
 * wearer's `steel` to its tip at `tip`. Authored about the hand at
 * (`cx`, 0.92), the weapon grip.
 */
function spear(
  { shape }: MaterialTable,
  cx: number,
  { tip, butt: cap }: SpearCut,
): GeometryShape[] {
  const hand = 0.92;
  const butt = 0.3;
  const collar = tip - 0.4;
  const shaft = path()
    .move(cx - 0.03, butt)
    .line(cx + 0.03, butt)
    .line(cx + 0.03, collar)
    .line(cx - 0.03, collar)
    .close()
    .done();
  const blade = path()
    .move(cx - 0.02, collar - 0.02)
    .cubic(cx - 0.1, collar + 0.1, cx - 0.08, tip - 0.14, cx, tip)
    .cubic(cx + 0.08, tip - 0.14, cx + 0.1, collar + 0.1, cx + 0.02, collar - 0.02)
    .close()
    .done();
  const gold = { material: "gold", tone: "accent" } as const;
  return [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape(
      "grip",
      cuff(cx, hand + 0.12, hand - 0.14, 0.036),
      { material: "leather", tone: "leather" },
      1,
      "cylinder",
    ),
    shape("butt", cuff(cx, butt + 0.06, butt - 0.02, 0.036), cap, 2, "cylinder"),
    shape("blade", blade, { material: "metal", tone: "steel" }, 3, "cylinder"),
    shape("blade-ridge", sliver(cx, collar + 0.06, cx, tip - 0.1, 0.02, 0), ridge(0.3), 4, "flat"),
    shape("collar", cuff(cx, collar + 0.04, collar - 0.06, 0.05), gold, 5, "cylinder"),
  ];
}

/**
 * The upright spear in the main hand, first the Paragon's (#5178) and
 * carried by the Guard too (#5191): from the side it is in the near
 * hand, forward of the hip and lower.
 */
export function spearComponent(
  table: MaterialTable,
  { turning }: Rig,
  cut: SpearCut,
): CharacterComponent {
  return {
    id: "spear",
    slot: "main-weapon",
    weapon: "spear",
    geometry: turning(spear(table, -cut.handX, cut), moved(spear(table, 0.16, cut), 0, -NEAR_ARM)),
    material: table.material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  };
}

/**
 * An upright sword (#5192): its hand's distance from the axis, its tip's
 * height, and the metals of its blade and its crossguard.
 */
export interface SwordCut {
  /** How far out from the axis the right hand hangs: the sword at `-handX`. */
  readonly handX: number;
  /** The blade's tip, stand pose. */
  readonly tip: number;
  /** The blade and the pommel: the Warrior's steel. */
  readonly blade: MaterialRef;
  /** The crossguard: the Warrior's steel, the Guild Lord's gold. */
  readonly guard: MaterialRef;
}

/**
 * The sword, upright in the right hand (screen left in the front view):
 * a leather grip through the gauntlet, a pommel below it, a crossguard,
 * and a straight blade with a fuller to its tip. Authored about the hand
 * at (`cx`, 0.92), the weapon grip; `reach` is the crossguard's
 * half-width, short when seen edge-on.
 */
function sword(
  { shape }: MaterialTable,
  cx: number,
  reach: number,
  { tip, blade: metal, guard }: SwordCut,
): GeometryShape[] {
  const hand = 0.92;
  const guardZ = 1.14;
  const grip = path()
    .move(cx - 0.04, hand - 0.1)
    .line(cx + 0.04, hand - 0.1)
    .line(cx + 0.04, guardZ)
    .line(cx - 0.04, guardZ)
    .close()
    .done();
  const cross = path()
    .move(cx - reach, guardZ)
    .line(cx + reach, guardZ)
    .line(cx + reach - 0.02, guardZ + 0.08)
    .line(cx - reach + 0.02, guardZ + 0.08)
    .close()
    .done();
  const blade = path()
    .move(cx - 0.07, guardZ + 0.06)
    .line(cx + 0.07, guardZ + 0.06)
    .line(cx + 0.05, tip - 0.24)
    .line(cx, tip)
    .line(cx - 0.05, tip - 0.24)
    .close()
    .done();
  return [
    shape("grip", grip, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape("pommel", discPath(cx, hand - 0.12, 0.06), metal, 1, "dome"),
    shape("blade", blade, metal, 2, "cylinder"),
    shape("fuller", sliver(cx, guardZ + 0.16, cx, tip - 0.36, 0.03, 0), fold(0.3), 3, "flat"),
    shape("cross", cross, guard, 4, "cylinder"),
  ];
}

/**
 * The upright sword in the main hand, first the Warrior's (#5035) and
 * raised by the Guild Lord too (#5192): from the side it is in the near
 * hand, forward of the hip and lower, its crossguard edge-on.
 */
export function swordComponent(
  table: MaterialTable,
  { turning }: Rig,
  cut: SwordCut,
): CharacterComponent {
  return {
    id: "sword",
    slot: "main-weapon",
    weapon: "sword",
    geometry: turning(
      sword(table, -cut.handX, 0.22, cut),
      moved(sword(table, 0.16, 0.08, cut), 0, -NEAR_ARM),
    ),
    material: table.material(cut.blade),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  };
}

/** An upright staff (#5193): its hand's distance from the axis, and its orb's height. */
export interface StaffCut {
  /** How far out from the axis the right hand hangs: the staff at `-handX`. */
  readonly handX: number;
  /** The orb's centre, stand pose: over the head. */
  readonly orb: number;
}

/**
 * The staff, upright in the right hand (screen left in the front view):
 * a long plain shaft of wood from just off the ground, through the
 * fist, to a gold cup holding a gold orb, a glint of the wearer's
 * `magic` on it. Authored about the hand at (`cx`, 0.92), the weapon grip.
 */
function staff({ shape }: MaterialTable, cx: number, { orb }: StaffCut): GeometryShape[] {
  const butt = 0.06;
  const cup = orb - 0.1;
  const r = 0.11;
  const wood = { material: "wood", tone: "wood" } as const;
  const gold = { material: "gold", tone: "accent" } as const;
  const shaft = path()
    .move(cx - 0.032, butt)
    .line(cx + 0.032, butt)
    .line(cx + 0.026, cup)
    .line(cx - 0.026, cup)
    .close()
    .done();
  return [
    shape("shaft", shaft, wood, 0, "cylinder"),
    shape(
      "shaft-ridge",
      sliver(cx - 0.01, butt + 0.1, cx - 0.008, cup - 0.06, 0.012, 0),
      ridge(0.2),
      1,
      "flat",
    ),
    shape("butt", cuff(cx, butt + 0.05, butt - 0.01, 0.036), wood, 2, "cylinder"),
    shape("cup", cuff(cx, cup + 0.04, cup - 0.06, 0.06), gold, 3, "cylinder"),
    shape("orb", discPath(cx, orb, r), gold, 4, "dome"),
    shape(
      "orb-shade",
      sliver(cx + 0.04, orb + 0.06, cx + 0.05, orb - 0.07, 0.03, 0.02),
      fold(0.25),
      5,
      "flat",
    ),
    shape("glint", discPath(cx - 0.035, orb + 0.035, 0.04), magic(0.9), 6, "dome"),
  ];
}

/**
 * The upright staff in the main hand, first the Priest's (#5193): from
 * the side it is in the near hand, forward of the hip and lower.
 */
export function staffComponent(
  table: MaterialTable,
  { turning }: Rig,
  cut: StaffCut,
): CharacterComponent {
  return {
    id: "staff",
    slot: "main-weapon",
    weapon: "staff",
    geometry: turning(staff(table, -cut.handX, cut), moved(staff(table, 0.16, cut), 0, -NEAR_ARM)),
    material: table.material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  };
}

/** An upright axe (#5194): its hand's distance from the axis, and the top of its haft. */
export interface AxeCut {
  /** How far out from the axis the right hand hangs: the axe at `-handX`. */
  readonly handX: number;
  /** The haft's top, stand pose: the head hangs just under it. */
  readonly top: number;
}

/**
 * The axe, upright in the right hand (screen left in the front view): a
 * wooden haft through the fist, a cap of metal at its top, and a wedge
 * head under it, its curved bit flaring out to the `out` side (`-1`
 * screen left, `1` right) and a short poll behind it. Authored about
 * the hand at (`cx`, 0.92), the weapon grip.
 */
function axe({ shape }: MaterialTable, cx: number, out: number, { top }: AxeCut): GeometryShape[] {
  const hand = 0.92;
  const wood = { material: "wood", tone: "wood" } as const;
  const metal = { material: "metal", tone: "bone" } as const;
  const x = (dx: number): number => cx + out * dx;
  const haft = path()
    .move(cx - 0.036, hand - 0.16)
    .line(cx + 0.036, hand - 0.16)
    .line(cx + 0.03, top)
    .line(cx - 0.03, top)
    .close()
    .done();
  // The head: a narrow eye round the haft, flaring to a curved bit.
  const neck = top - 0.12;
  const heel = top - 0.42;
  const head = path()
    .move(x(0.03), neck)
    .line(x(0.18), neck + 0.06)
    .cubic(x(0.27), neck + 0.12, x(0.33), neck + 0.06, x(0.35), neck - 0.02)
    .cubic(x(0.37), neck - 0.14, x(0.36), heel - 0.08, x(0.33), heel - 0.18)
    .cubic(x(0.3), heel - 0.12, x(0.25), heel - 0.08, x(0.18), heel)
    .line(x(0.03), heel + 0.04)
    .close()
    .done();
  const poll = path()
    .move(x(-0.03), neck - 0.02)
    .line(x(-0.12), neck - 0.06)
    .line(x(-0.12), heel + 0.14)
    .line(x(-0.03), heel + 0.1)
    .close()
    .done();
  return [
    shape("haft", haft, wood, 0, "cylinder"),
    shape(
      "haft-ridge",
      sliver(cx - 0.01, hand - 0.06, cx - 0.008, top - 0.08, 0.012, 0),
      ridge(0.2),
      1,
      "flat",
    ),
    shape("poll", poll, metal, 2, "flat"),
    shape("head", head, metal, 3, "flat"),
    shape(
      "bit",
      sliver(x(0.33), neck - 0.04, x(0.31), heel - 0.1, 0.02, 0.01),
      ridge(0.35),
      4,
      "flat",
    ),
    shape("cap", cuff(cx, top + 0.03, top - 0.03, 0.042), metal, 5, "cylinder"),
  ];
}

/**
 * The upright axe in the main hand, first the Ghostly Hero's (#5194):
 * facing the camera its bit flares away from the body; from the side it
 * is in the near hand, forward of the hip and lower, its bit forward.
 */
export function axeComponent(
  table: MaterialTable,
  { turning }: Rig,
  cut: AxeCut,
): CharacterComponent {
  return {
    id: "axe",
    slot: "main-weapon",
    weapon: "axe",
    geometry: turning(
      axe(table, -cut.handX, -1, cut),
      moved(axe(table, 0.16, 1, cut), 0, -NEAR_ARM),
    ),
    material: table.material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  };
}
/**
 * A shield's plate (#5178), a heater's or a kite's (#5191): `x0`..`x1`
 * across the off forearm, its top at `top`, its point at `point`, in
 * the wearer's body frame. The boss and the strap behind sit where the
 * plate puts them.
 */
export interface ShieldCut {
  readonly x0: number;
  readonly x1: number;
  readonly top: number;
  readonly point: number;
}

/** A plate's outline, its top at `top`, its point at `point`, `x0`..`x1` across; `inset` shrinks it. */
type Plate = (x0: number, x1: number, top: number, point: number, inset: number) => PathCommand[];

/**
 * The kite's plate (#5191): a rounded top, its sides tapering nearly
 * straight to a long point, taller for its width than the heater.
 */
function kite(x0: number, x1: number, top: number, point: number, inset: number): PathCommand[] {
  const l = x0 + inset;
  const r = x1 - inset;
  const t = top - inset;
  const p = point + inset * 1.6;
  const cx = (x0 + x1) / 2;
  return path()
    .move(l, t)
    .cubic(l, t + 0.16, r, t + 0.16, r, t)
    .cubic(r, t - 0.46, cx + 0.12, p + 0.3, cx, p)
    .cubic(cx - 0.12, p + 0.3, l, t - 0.46, l, t)
    .close()
    .done();
}

/** The heater's plate: a flat top, its sides curving in to a short point. */
function heater(x0: number, x1: number, top: number, point: number, inset: number): PathCommand[] {
  const l = x0 + inset;
  const r = x1 - inset;
  const t = top - inset;
  const p = point + inset * 1.4;
  const cx = (x0 + x1) / 2;
  return path()
    .move(l, t)
    .line(r, t)
    .cubic(r, t - 0.42, cx + 0.26, p + 0.18, cx, p)
    .cubic(cx - 0.26, p + 0.18, l, t - 0.42, l, t)
    .close()
    .done();
}

/**
 * The shield on the left forearm, facing the camera: a steel rim round
 * a face in the team's colour, a steel boss, a gold chevron. Its top
 * hides the elbow.
 */
function shieldFront({ shape }: MaterialTable, { x0, x1, top, point }: ShieldCut): GeometryShape[] {
  const cx = (x0 + x1) / 2;
  const bossZ = (top + point) / 2 + 0.05;
  const chevron = path()
    .move(x0 + 0.1, top - 0.12)
    .line(cx, top - 0.3)
    .line(x1 - 0.1, top - 0.12)
    .line(x1 - 0.1, top - 0.2)
    .line(cx, top - 0.38)
    .line(x0 + 0.1, top - 0.2)
    .close()
    .done();
  return [
    shape("rim", heater(x0, x1, top, point, 0), { material: "metal", tone: "steel" }, 0, "flat"),
    shape("face", heater(x0, x1, top, point, 0.06), cloth("team"), 1, "flat"),
    shape("chevron", chevron, { material: "gold", tone: "accent" }, 2, "flat"),
    shape("boss", discPath(cx, bossZ, 0.11), { material: "metal", tone: "steel" }, 3, "dome"),
  ];
}

/**
 * The shield from behind: its steel back with the leather strap the
 * forearm goes through. The front mirrored puts it on the figure's left,
 * screen left from behind.
 */
function shieldBack(
  { shape }: MaterialTable,
  { x0, x1, top, point }: ShieldCut,
  plate: Plate,
): GeometryShape[] {
  const strap = path()
    .move(x0 + 0.14, top - 0.3)
    .line(x1 - 0.14, top - 0.3)
    .line(x1 - 0.14, top - 0.5)
    .line(x0 + 0.14, top - 0.5)
    .close()
    .done();
  return rear([
    shape("back", plate(x0, x1, top, point, 0), { material: "metal", tone: "steel" }, 0, "flat"),
    shape("back-shade", plate(x0, x1, top, point, 0.06), fold(0.18), 1, "flat"),
    shape("strap", strap, { material: "leather", tone: "leather" }, 2, "cylinder"),
  ]);
}

/**
 * The shield from the figure's right side: on the far arm, behind the
 * body, only its steel edge forward of the hip, higher on screen for
 * being away from the camera.
 */
function sideShield({ shape }: MaterialTable, { top, point }: ShieldCut): GeometryShape[] {
  const edge = path()
    .move(0.12, top)
    .line(0.2, top)
    .line(0.2, point + 0.3)
    .line(0.16, point)
    .line(0.12, point + 0.3)
    .close()
    .done();
  return moved(
    [shape("edge", edge, { material: "metal", tone: "steel" }, 0, "cylinder")],
    0,
    NEAR_ARM,
  );
}

/**
 * The shield faces the way the figure does: turned, it foreshortens to
 * the cosine of the heading. Edge-on from the side, it is its own
 * drawing. From behind, it hangs behind the arm and the body.
 */
const SHIELD_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(
    RIG_VIEWS.map((view) => {
      const heading = rigHeading(view);
      const facing = Math.abs(Math.cos((heading * Math.PI) / 180));
      const behind = SIDE_VIEWS.includes(view) || REAR_VIEWS.includes(view);
      return [
        view,
        {
          ...(SIDE_VIEWS.includes(view) ? {} : { scale: { x: Math.max(facing, 0.5), y: 1 } }),
          ...(behind ? { layer: "rear-equipment" as const } : {}),
        },
      ];
    }),
  );

/**
 * The heater shield strapped to the off forearm, first the Warrior's
 * (#5035) and carried by the Paragon too (#5178). The wearer's tones
 * name `steel`, `accent` and `leather`; its face is the team's colour.
 */
export function shieldComponent(
  table: MaterialTable,
  { nearest }: Rig,
  cut: ShieldCut,
): CharacterComponent {
  return {
    id: "shield",
    slot: "off-hand",
    offhand: "shield",
    geometry: nearest(
      shieldFront(table, cut),
      sideShield(table, cut),
      shieldBack(table, cut, heater),
    ),
    material: table.material({ material: "metal", tone: "steel" }),
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: SHIELD_TURN },
  };
}

/**
 * The kite shield facing the camera (#5191): a steel rim round a face
 * in the wearer's `team` tone and a gold boss high on it, plainer than
 * the heater: no chevron.
 */
function kiteFront({ shape }: MaterialTable, { x0, x1, top, point }: ShieldCut): GeometryShape[] {
  const cx = (x0 + x1) / 2;
  const bossZ = top - (top - point) * 0.34;
  return [
    shape("rim", kite(x0, x1, top, point, 0), { material: "metal", tone: "steel" }, 0, "flat"),
    shape("face", kite(x0, x1, top, point, 0.06), cloth("team"), 1, "flat"),
    shape("boss", discPath(cx, bossZ, 0.12), { material: "gold", tone: "accent" }, 2, "dome"),
  ];
}

/**
 * The kite shield strapped to the off forearm, first the Guard's
 * (#5191): turned, edge-on and from behind as the heater is.
 */
export function kiteShieldComponent(
  table: MaterialTable,
  rig: Rig,
  cut: ShieldCut,
): CharacterComponent {
  return {
    ...shieldComponent(table, rig, cut),
    geometry: rig.nearest(
      kiteFront(table, cut),
      sideShield(table, cut),
      shieldBack(table, cut, kite),
    ),
  };
}
