/**
 * The Warrior as authored vector geometry (#5035, tracker #4922, epic
 * #4910): the second profession drawn by the new pipeline in a match,
 * after the Dervish (#4919), every part a designed outline over a
 * material fill the renderer lights from the upper left.
 *
 * Shape language (docs/art/character-2/poc/design.md): a block with a
 * head and a shield. Square shoulders under heavy domed pauldrons, a
 * plate cuirass in the team's colour over short tassets, two greaved
 * legs in boots standing close, a closed helm with a visor slit and a
 * nasal, steel vambraces and gauntlets. The widest profession at the
 * shoulders and the narrowest at the feet, the opposite of the
 * Dervish's bell. The signature loadout bakes in: a sword upright in the
 * right hand and a heater shield on the left forearm, which reads as the
 * figure's silhouette from the front and the left. No cape of its own;
 * a worn cape hangs from its back as the Dervish's does.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913):
 * components on the body's anchors, each authored as the camera sees it
 * at the drawn headings at rest, and poses that move anchors and
 * transform components. The rig and pose machinery below is the
 * Dervish's (`dervish.ts`), marked `shared with dervish.ts`: #4922 lifts
 * it into `../components/` as soon as it has its second user here.
 */
import { project, ringArc, type WorldPoint } from "../../camera.js";
import { STACK_POSES, type CapeState } from "../../sprite-stack.js";
import { path, type PathCommand, type Point } from "../../vector/path.js";
import { turned, type AnchorId, type AttachmentDefinition } from "../anchors.js";
import { minus, pitch, plus, roll } from "../components/joints.js";
import {
  CLOSE,
  cloth,
  cuff,
  flat,
  fold,
  join,
  materialTable,
  moved,
  nearAngle,
  onFront,
  rear,
  ridge,
  sliver,
} from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPoseDefinition,
  type GeometryShape,
  type VectorGeometry,
} from "../definition.js";
import { type ToneId, discPath } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import type { Deformation, PoseTransform, Transform } from "../transform.js";

// shared with dervish.ts: views and poses
export type WarriorViewId =
  "h000" | "h022" | "h045" | "h067" | "h090" | "h112" | "h135" | "h157" | "h180";

export const WARRIOR_VIEWS: readonly WarriorViewId[] = [
  "h000",
  "h022",
  "h045",
  "h067",
  "h090",
  "h112",
  "h135",
  "h157",
  "h180",
];

/** A view's heading, degrees: 0 faces the camera, 90 screen right, 180 away. */
export function warriorHeading(view: WarriorViewId): number {
  return WARRIOR_VIEWS.indexOf(view) * 22.5;
}

/**
 * Every pose the figure has (#4999): the stacker's eight by name, the
 * knockdown's `lying` and the swing's `attack-a` and `attack-b` (#4920).
 */
export const WARRIOR_POSES = [...STACK_POSES, "lying", "attack-a", "attack-b"] as const;
export type WarriorPoseId = (typeof WARRIOR_POSES)[number];

/**
 * The Warrior's own colours. `cloth` is the legacy Warrior's dark grey
 * (`profession-outfits.ts`), the padding under the plate; `accent` is
 * the gold trim of `visual-style.md`'s plate, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side.
 */
export const WARRIOR_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#4a4e58",
  lining: "#262830",
  accent: "#c9a227",
  skin: "#b89a84",
  steel: "#c4ccd6",
  wood: "#4a3220",
  leather: "#3a2a20",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const WARRIOR_MEASURE = {
  waist: 0.44,
  waistY: 1.0,
  /** The cuirass's half-width at the shoulders: square, nearly straight down to the waist. */
  shoulder: 0.74,
  shoulderY: 1.7,
  /** The pauldrons' reach from the axis: the widest the body gets, 0.92 like the legacy Warrior's 0.86. */
  reach: 0.92,
  /** The tassets' hem: short, so the legs show under them. */
  hem: 0.56,
  hemY: 0.64,
  /** Each foot's distance from the axis: the feet stand close, the narrowest point. */
  stance: 0.26,
  /** Top of the helm's dome. */
  topY: 2.38,
  /** The sword's tip, stand pose. */
  bladeY: 2.72,
} as const;

// ------------------------------------------------------------------ helpers

const { material, shape, materials } = materialTable();

/** The cuirass's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = WARRIOR_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** The tassets' radius at height `z`: a short cone from the waist to the hem. */
function tassetRadius(z: number): number {
  const { hem, hemY, waist, waistY } = WARRIOR_MEASURE;
  return hem + ((waist - hem) * (z - hemY)) / (waistY - hemY);
}

/** A fold or ridge on the cuirass, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function chestSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, chestRadius(z0));
  const b = onFront(x1, z1, chestRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/**
 * A plate's seam round a body of radius `r` at height `z`: a thin band
 * whose near half dips with the camera, the line between two lames.
 */
function seam(z: number, r: number, cx = 0): PathCommand[] {
  return cuff(cx, z + 0.014, z - 0.014, r);
}

/**
 * A rectangle lying on the front of a round body of radius `r`, `x0`..`x1`
 * across, `z0`..`z1` up: its top and bottom edges bend with the surface,
 * so a wide one dips at the front as the camera sees it.
 */
function onPlate(x0: number, x1: number, z0: number, z1: number, r: number): PathCommand[] {
  const steps = 6;
  const p = path();
  for (let i = 0; i <= steps; i += 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z1, r);
    if (i === 0) p.move(at.x, at.y);
    else p.line(at.x, at.y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z0, r);
    p.line(at.x, at.y);
  }
  return p.close().done();
}

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -WARRIOR_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: a steel greave from the hip to the ankle, a knee cop, a leather
 * boot with its toe towards the camera. Authored for the figure's right
 * leg, screen left; a mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  const greave = join(
    path()
      .move(cx - 0.2, 0.98)
      .done(),
    ringArc(cx, 0.98, 0.2, Math.PI, Math.PI * 2),
    path()
      .cubic(cx + 0.2, 0.72, cx + 0.16, 0.44, cx + 0.15, 0.2)
      .done(),
    ringArc(cx, 0.2, 0.15, 0, Math.PI),
    path()
      .cubic(cx - 0.16, 0.44, cx - 0.2, 0.72, cx - 0.2, 0.98)
      .done(),
    CLOSE,
  );
  return [
    shape("greave", greave, { material: "metal", tone: "steel" }, 0, "cylinder"),
    shape("greave-shade", sliver(cx + 0.12, 0.9, cx + 0.1, 0.3, 0.06, 0.02), fold(0.2), 1, "flat"),
    shape("knee", discPath(cx, 0.58, 0.12), { material: "metal", tone: "steel" }, 2, "dome"),
    shape(
      "boot",
      cuff(cx, 0.4, 0.06, 0.17),
      { material: "leather", tone: "leather" },
      3,
      "cylinder",
    ),
    shape("toe", discPath(cx, 0.06, 0.18), { material: "leather", tone: "leather" }, 4, "dome"),
  ];
}

// ------------------------------------------------------------------- tassets

/**
 * The tassets: a short skirt of plates from the belt to above the knee,
 * the team's colour, its hem the near half of a ring and a gold seam
 * between its two lames. The same in every view, turned by the revolve.
 */
function tassets(): GeometryShape[] {
  const { hem, hemY, waist, waistY } = WARRIOR_MEASURE;
  const skirt = join(
    path().move(-waist, waistY).done(),
    ringArc(0, waistY, waist, Math.PI, Math.PI * 2),
    path().line(hem, hemY).done(),
    ringArc(0, hemY, hem, 0, Math.PI),
    CLOSE,
  );
  const lameZ = 0.84;
  return [
    shape("plates", skirt, { material: "metal", tone: "team" }, 0, "cylinder"),
    shape(
      "lame",
      onPlate(-0.44, 0.44, lameZ - 0.012, lameZ + 0.012, tassetRadius(lameZ)),
      fold(0.3),
      1,
      "flat",
    ),
    shape(
      "hem-trim",
      cuff(0, hemY + 0.05, hemY - 0.01, hem - 0.004),
      { material: "gold", tone: "accent" },
      2,
      "cylinder",
    ),
    shape("tasset-fold", sliver(0.34, 0.96, 0.4, 0.7, 0.06, 0.02), fold(0.22), 3, "flat"),
  ];
}

// ------------------------------------------------------------------ cuirass

/**
 * The cuirass: a plate block from the belt to the shoulders, flaring
 * fast above the waist and then straight up, so the shoulders read
 * square. A centre ridge down the breastplate, a seam where the
 * breastplate meets the fauld, a steel gorget at the neck.
 */
function cuirass(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = WARRIOR_MEASURE;
  const top = shoulderY - 0.04;
  const plate = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.62, 1.14, -shoulder, 1.32, -shoulder, top)
      .done(),
    ringArc(0, top, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder, 1.32, 0.62, 1.14, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("plate", plate, { material: "metal", tone: "team" }, 0, "cylinder"),
    shape("breast-ridge", chestSliver(0, 1.62, 0, 1.24, 0.08, 0), ridge(0.3), 1, "flat"),
    shape("fauld-seam", onPlate(-0.34, 0.34, 1.21, 1.235, chestRadius(1.22)), fold(0.3), 1, "flat"),
    shape("side-shade", chestSliver(0.5, 1.56, 0.36, 1.08, 0.08, 0.03), fold(0.2), 1, "flat"),
    shape(
      "gorget",
      cuff(0, shoulderY + 0.12, shoulderY - 0.04, 0.3),
      { material: "metal", tone: "steel" },
      2,
      "cylinder",
    ),
  ];
}

/** The belt: a leather band round the waist with a gold plate at the front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = WARRIOR_MEASURE;
  const band = join(
    path()
      .move(-waist - 0.03, waistY + 0.07)
      .done(),
    ringArc(0, waistY + 0.07, waist + 0.03, Math.PI, 0),
    path()
      .line(waist + 0.02, waistY - 0.07)
      .done(),
    ringArc(0, waistY - 0.07, waist + 0.02, 0, Math.PI),
    CLOSE,
  );
  const buckle = onFront(0, waistY, waist + 0.04);
  return [
    shape("band", band, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape(
      "buckle",
      discPath(buckle.x, buckle.y, 0.07),
      { material: "gold", tone: "accent" },
      1,
      "dome",
    ),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand; the pauldron rides on top. */
const ARM_AXIS = -0.72;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a domed steel pauldron over a second
 * lame at the shoulder, the dark padded upper arm, a steel vambrace and
 * a gauntlet. Authored for the figure's right arm, screen left; a
 * mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const { reach } = WARRIOR_MEASURE;
  const cx = ARM_AXIS;
  // The pauldron sits a little inboard of the arm, over the shoulder: a
  // squared plate, its outer edge straight down, its top nearly flat and
  // sloping in to the neck, so the shoulders read as a block's corners.
  const px = -(reach - 0.3);
  const pauldron = join(
    path()
      .move(px - 0.3, 1.58)
      .line(px - 0.3, 1.82)
      .cubic(px - 0.3, 1.92, px - 0.22, 1.98, px - 0.1, 1.98)
      .line(px + 0.22, 1.93)
      .cubic(px + 0.28, 1.92, px + 0.3, 1.88, px + 0.3, 1.84)
      .line(px + 0.3, 1.58)
      .done(),
    ringArc(px, 1.58, 0.3, 0, Math.PI),
    CLOSE,
  );
  const steel = { material: "metal", tone: "steel" } as const;
  return [
    shape("upper-arm", cuff(cx, 1.7, 1.24, 0.15), cloth("cloth"), 0, "cylinder"),
    shape("vambrace", cuff(cx, 1.27, 0.98, 0.14), steel, 1, "cylinder"),
    shape(
      "vambrace-ridge",
      sliver(cx - 0.05, 1.24, cx - 0.05, 1.02, 0.04, 0),
      ridge(0.3),
      2,
      "flat",
    ),
    shape("lame", cuff(px, 1.6, 1.46, 0.27), steel, 3, "cylinder"),
    shape("pauldron", pauldron, steel, 4, "cylinder"),
    shape(
      "pauldron-ridge",
      sliver(px - 0.24, 1.84, px - 0.06, 1.94, 0.05, -0.02),
      ridge(0.35),
      5,
      "flat",
    ),
    shape("gauntlet", discPath(cx, 0.9, 0.12), steel, 6, "dome"),
  ];
}

// --------------------------------------------------------------------- helm

/** The helm turns about the head: a little deeper than it is wide. */
const HELM: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };
const HELM_R = 0.4;
const HELM_BRIM = 1.74;
/**
 * The eyes' height. On the front of the helm the camera sees a point
 * `0.82 × HELM_R` lower than its height (`onFront`), so the slit sits in
 * the lower half of the dome's drawing, where a face is read.
 */
const EYE_Z = 2.02;

/**
 * The helm: a closed steel dome, a little flattened, down over the
 * cheeks; a brow ring above the eyes, a dark visor slit at them with a
 * nasal bar down over it, and the dark of the face opening below. Front
 * only: the revolve turns it.
 */
function helm(): GeometryShape[] {
  const { topY } = WARRIOR_MEASURE;
  const dome = join(
    path()
      .move(-HELM_R, EYE_Z)
      .cubic(-HELM_R, topY - 0.12, -0.26, topY, 0, topY)
      .cubic(0.26, topY, HELM_R, topY - 0.12, HELM_R, EYE_Z)
      .line(HELM_R, HELM_BRIM)
      .done(),
    ringArc(0, HELM_BRIM, HELM_R, 0, Math.PI),
    CLOSE,
  );
  const steel = { material: "metal", tone: "steel" } as const;
  return [
    shape("dome", dome, steel, 0, "dome"),
    shape("brow", seam(EYE_Z + 0.2, HELM_R + 0.004), ridge(0.35), 1, "flat"),
    shape("mouth", onPlate(-0.12, 0.12, 1.8, EYE_Z - 0.07, HELM_R), flat("ink", 0.6), 2, "flat"),
    shape(
      "visor",
      onPlate(-0.3, 0.3, EYE_Z - 0.05, EYE_Z + 0.05, HELM_R),
      flat("ink", 0.85),
      3,
      "flat",
    ),
    shape("nasal", onPlate(-0.045, 0.045, 1.84, EYE_Z + 0.1, HELM_R + 0.01), steel, 4, "cylinder"),
  ];
}

// -------------------------------------------------------------------- sword

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/**
 * The sword, upright in the right hand (screen left in the front view):
 * a leather grip through the gauntlet, a steel pommel below it, a
 * crossguard, and a straight blade with a fuller to its tip at
 * `bladeY`. Authored about the hand at (`cx`, 0.92), the weapon grip;
 * `guard` is the crossguard's half-width, short when seen edge-on.
 */
function sword(cx: number, guard: number): GeometryShape[] {
  const { bladeY } = WARRIOR_MEASURE;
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
    .move(cx - guard, guardZ)
    .line(cx + guard, guardZ)
    .line(cx + guard - 0.02, guardZ + 0.08)
    .line(cx - guard + 0.02, guardZ + 0.08)
    .close()
    .done();
  const blade = path()
    .move(cx - 0.07, guardZ + 0.06)
    .line(cx + 0.07, guardZ + 0.06)
    .line(cx + 0.05, bladeY - 0.24)
    .line(cx, bladeY)
    .line(cx - 0.05, bladeY - 0.24)
    .close()
    .done();
  return [
    shape("grip", grip, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape(
      "pommel",
      discPath(cx, hand - 0.12, 0.06),
      { material: "metal", tone: "steel" },
      1,
      "dome",
    ),
    shape("blade", blade, { material: "metal", tone: "steel" }, 2, "cylinder"),
    shape("fuller", sliver(cx, guardZ + 0.16, cx, bladeY - 0.36, 0.03, 0), fold(0.3), 3, "flat"),
    shape("cross", cross, { material: "metal", tone: "steel" }, 4, "cylinder"),
  ];
}

/** The sword in the near hand of the side view: forward of the hip, lower, its crossguard edge-on. */
function sideSword(): GeometryShape[] {
  return moved(sword(0.16, 0.08), 0, -NEAR_ARM);
}

// ------------------------------------------------------------------- shield

/** The heater's plate, its top at `top`, its point at `point`, `x0`..`x1` across; `inset` shrinks it. */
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

const SHIELD = { x0: 0.4, x1: 1.16, top: 1.72, point: 0.86 } as const;

/**
 * The shield on the left forearm, facing the camera: a steel rim round
 * a face in the team's colour, a steel boss, a gold chevron. Its top
 * hides the elbow; the pauldron shows above it.
 */
function shieldFront(): GeometryShape[] {
  const { x0, x1, top, point } = SHIELD;
  const cx = (x0 + x1) / 2;
  const bossZ = 1.34;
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
function shieldBack(): GeometryShape[] {
  const { x0, x1, top, point } = SHIELD;
  const strap = path()
    .move(x0 + 0.14, 1.42)
    .line(x1 - 0.14, 1.42)
    .line(x1 - 0.14, 1.22)
    .line(x0 + 0.14, 1.22)
    .close()
    .done();
  return rear([
    shape("back", heater(x0, x1, top, point, 0), { material: "metal", tone: "steel" }, 0, "flat"),
    shape("back-shade", heater(x0, x1, top, point, 0.06), fold(0.18), 1, "flat"),
    shape("strap", strap, { material: "leather", tone: "leather" }, 2, "cylinder"),
  ]);
}

/**
 * The shield from the figure's right side: on the far arm, behind the
 * body, only its steel edge forward of the hip, higher on screen for
 * being away from the camera.
 */
function sideShield(): GeometryShape[] {
  const { top, point } = SHIELD;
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

// --------------------------------------------------------------------- cape

/** The worn cape's hem: just outside the tassets' hem, above the knees. */
const CAPE_HEM = { r: 0.66, z: 0.4, sag: 0.05 } as const;

/**
 * The short cape: behind the body in the front view, over it in the
 * rear. It hangs straight from the shoulders to its hem, narrowing a
 * little at the waist from behind, where its folds and lining show.
 */
function cape(back: boolean): GeometryShape[] {
  const { shoulderY, waist, waistY } = WARRIOR_MEASURE;
  const { r, z, sag } = CAPE_HEM;
  const left = back
    ? path()
        .move(-0.64, shoulderY - 0.02)
        .cubic(-0.7, 1.46, -(waist + 0.16), 1.2, -(waist + 0.16), waistY)
        .cubic(-(waist + 0.16), 0.84, -r + 0.02, 0.6, -r, z)
        .done()
    : path()
        .move(-0.64, shoulderY - 0.02)
        .cubic(-0.72, 1.3, -0.72, 0.8, -r, z)
        .done();
  const right = back
    ? path()
        .cubic(r - 0.02, 0.6, waist + 0.16, 0.84, waist + 0.16, waistY)
        .cubic(waist + 0.16, 1.2, 0.7, 1.46, 0.64, shoulderY - 0.02)
        .done()
    : path()
        .cubic(0.72, 0.8, 0.72, 1.3, 0.64, shoulderY - 0.02)
        .done();
  const cloak = join(
    left,
    ringArc(0, z, r, Math.PI, 0, sag, 2),
    right,
    path()
      .cubic(0.3, shoulderY + 0.1, -0.3, shoulderY + 0.1, -0.64, shoulderY - 0.02)
      .done(),
    CLOSE,
  );
  const shapes: GeometryShape[] = [shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder")];
  if (back) {
    const hemAt = (x: number): number => onFront(x, z + 0.06, r).y;
    shapes.push(
      shape(
        "cape-fold-l",
        sliver(-0.3, shoulderY - 0.1, -0.42, hemAt(-0.42), 0.08, -0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-fold-r",
        sliver(0.26, shoulderY - 0.1, 0.38, hemAt(0.38), 0.08, 0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-ridge",
        sliver(-0.06, shoulderY - 0.14, 0, hemAt(0), 0.08, -0.02),
        ridge(0.14),
        1,
        "flat",
      ),
      shape(
        "cape-lining",
        join(
          path().move(-r, z).done(),
          ringArc(0, z, r, Math.PI, 0, sag, 2),
          path()
            .line(r - 0.02, z + 0.08)
            .done(),
          ringArc(0, z + 0.08, r - 0.02, 0, Math.PI, sag, 2),
          CLOSE,
        ),
        cloth("cloth"),
        2,
        "flat",
      ),
    );
  }
  return shapes;
}

/** The side view's cape, facing screen right: hanging at the back, only its near half's hem shows. */
function sideCape(): GeometryShape[] {
  const { shoulderY } = WARRIOR_MEASURE;
  const capeBack = nearAngle(-0.36, 0.84);
  const cloak = join(
    path()
      .move(-0.3, shoulderY + 0.04)
      .cubic(-0.58, 1.5, -0.8, 1.0, -0.84, 0.4)
      .done(),
    ringArc(0, 0.4, 0.84, Math.PI, capeBack),
    path()
      .cubic(-0.3, 0.76, -0.2, 1.2, -0.1, shoulderY - 0.1)
      .done(),
    CLOSE,
  );
  return [
    shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder"),
    shape(
      "cape-fold",
      sliver(-0.3, shoulderY - 0.1, -0.64, 0.5, 0.08, -0.04),
      fold(0.22),
      1,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------- definition

/**
 * The body's anchors, `x` towards the figure's left. The sword hand is
 * its right, screen left when it faces the camera; the shield is on
 * the left forearm. The hands sit 0.16 forward, as the Dervish's.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: WARRIOR_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: WARRIOR_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "hip-r", at: { x: -WARRIOR_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "foot-l", at: { x: WARRIOR_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -WARRIOR_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.76 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: EYE_Z }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.3, z: 1.62 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.6, y: 0, z: 1.68 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.6, y: 0, z: 1.68 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.74, y: 0, z: 1.24 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.74, y: 0, z: 1.24 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: 0.72, y: 0.16, z: 1.05 }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -0.72, y: 0.16, z: 1.05 }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -0.72, y: 0.16, z: 1.05 }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: 0.72, y: 0.16, z: 1.05 }, parent: "hand-l" },
];

// shared with dervish.ts: the rig
const REST: ReadonlyMap<AnchorId, WorldPoint> = new Map(ATTACHMENTS.map((a) => [a.anchor, a.at]));
const PARENT: ReadonlyMap<AnchorId, AnchorId | undefined> = new Map(
  ATTACHMENTS.map((a) => [a.anchor, a.parent]),
);

/** The rest point of an anchor of the body. */
function rest(anchor: AnchorId): WorldPoint {
  const at = REST.get(anchor);
  if (at === undefined) throw new Error(`the Warrior has no anchor "${anchor}"`);
  return at;
}

/** Whether `anchor` hangs from `root`, or is it. */
function under(anchor: AnchorId, root: AnchorId): boolean {
  for (let a: AnchorId | undefined = anchor; a !== undefined; a = PARENT.get(a)) {
    if (a === root) return true;
  }
  return false;
}

/**
 * A component that is not round, drawn front, side and rear: each
 * heading shows the drawing nearest it, its anchor turning with the
 * body. The front's three headings, the side's three, the rear's three.
 */
function nearest(
  front: readonly GeometryShape[],
  side: readonly GeometryShape[],
  back: readonly GeometryShape[],
): VectorGeometry {
  return Object.fromEntries(
    WARRIOR_VIEWS.map((view) => {
      const heading = warriorHeading(view);
      return [view, heading < 56 ? front : heading < 124 ? side : back];
    }),
  );
}

/** `front`, `side` and `rear` values at 0, 90 and 180, straight between: what a heading takes. */
function across(heading: number, front: number, side: number, back: number): number {
  return heading <= 90
    ? front + ((side - front) * heading) / 90
    : side + ((back - side) * (heading - 90)) / 90;
}

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly WarriorViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly WarriorViewId[] = ["h135", "h157", "h180"];

/** The cuirass, tassets and belt are this deep for their width: turned, the block narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

/**
 * The shield faces the way the figure does: turned, it foreshortens to
 * the cosine of the heading. Edge-on from the side, it is its own
 * drawing. From behind, it hangs behind the arm and the body.
 */
const SHIELD_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(
    WARRIOR_VIEWS.map((view) => {
      const heading = warriorHeading(view);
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

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(cape(false), sideCape(), rear(cape(true))),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the body.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material({ material: "metal", tone: "steel" }),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material({ material: "metal", tone: "steel" }),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "tassets",
    slot: "tunic",
    geometry: { h000: tassets() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material({ material: "metal", tone: "team" }),
    anchor: "waist",
    depth: 1,
    // Over the legs' tops, under the cuirass.
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: cuirass() },
    revolve: TORSO_REVOLVE,
    material: material({ material: "metal", tone: "team" }),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "belt",
    slot: "belt",
    geometry: { h000: belt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material({ material: "leather", tone: "leather" }),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(cloth("cloth")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
  },
  {
    // The same arm across the body's axis: on the left shoulder.
    id: "arm-l",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(cloth("cloth")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "helm",
    slot: "helmet",
    geometry: { h000: helm() },
    revolve: HELM,
    material: material({ material: "metal", tone: "steel" }),
    anchor: "neck",
    depth: 0,
    layer: "front-head-covering",
  },
  {
    id: "sword",
    slot: "main-weapon",
    weapon: "sword",
    geometry: nearest(sword(ARM_AXIS, 0.22), sideSword(), rear(sword(ARM_AXIS, 0.22))),
    material: material({ material: "metal", tone: "steel" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  },
  {
    id: "shield",
    slot: "off-hand",
    offhand: "shield",
    geometry: nearest(shieldFront(), sideShield(), shieldBack()),
    material: material({ material: "metal", tone: "steel" }),
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: SHIELD_TURN },
  },
];

// -------------------------------------------------------------------- poses

// shared with dervish.ts: Swing, Motion and the pose machinery
/**
 * An arm's swing about its shoulder, degrees: forward, then out to its own
 * side; then its elbow's bend, the forearm raised forward and up.
 */
interface Swing {
  readonly forward: number;
  readonly out: number;
  readonly bend?: number;
}

/** How a pose moves the body (#4999), in the body's frame. */
interface Motion {
  /** The waist's rise: a stride's bob. */
  readonly bob: number;
  /** The shoulders' rise in a breath; the chest stretches with them. */
  readonly breath: number;
  /** The upper body's lean forward about the waist, degrees. */
  readonly lean: number;
  readonly armR: Swing;
  readonly armL: Swing;
  /** The left foot's step forward; the right foot's is the other way. */
  readonly step: number;
  /**
   * The sword's tilt on the hand, degrees: positive sweeps the blade
   * across the body in the front and rear views and forward in the side's,
   * negative draws it out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`: a strike sweeps less seen from the side. */
  readonly sideTilt?: number;
}

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = { bob: 0, breath: 0, lean: 0, armR: HANG, armL: HANG, step: 0, tilt: 0 };

/**
 * The standing poses. A contact reaches: the sword arm swings against
 * the leading foot, the shield arm less, holding its guard. A pass
 * stands nearly upright, the waist risen. A cast is a shout: the sword
 * thrust up and out, the shield forward. A swing (#4920) winds up with
 * the sword arm raised back and out and the shield brought across as a
 * guard, then strikes: the arm comes through, the body leans into it
 * and the blade sweeps across.
 */
const MOTIONS: Readonly<Record<Exclude<WarriorPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.017 },
  "breath-b": { ...STILL, breath: 0.035 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 16, out: 0 },
    armL: { forward: -12, out: 0 },
    step: 0.26,
    tilt: 5,
  },
  "pass-a": {
    ...STILL,
    bob: 0.05,
    armR: { forward: 4, out: 0 },
    armL: { forward: -3, out: 0 },
    step: 0.06,
    tilt: 2,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -16, out: 0 },
    armL: { forward: 12, out: 0 },
    step: -0.26,
    tilt: -5,
  },
  "pass-b": {
    ...STILL,
    bob: 0.05,
    armR: { forward: -4, out: 0 },
    armL: { forward: 3, out: 0 },
    step: -0.06,
    tilt: -2,
  },
  cast: {
    ...STILL,
    lean: -4,
    armR: { forward: -10, out: 28, bend: 70 },
    armL: { forward: 22, out: 4 },
    tilt: -14,
    sideTilt: -10,
  },
  "attack-a": {
    ...STILL,
    bob: 0.02,
    lean: -6,
    armR: { forward: -24, out: 28, bend: 50 },
    armL: { forward: 26, out: 6 },
    step: 0.1,
    tilt: 22,
    sideTilt: -24,
  },
  "attack-b": {
    ...STILL,
    bob: -0.03,
    lean: 14,
    armR: { forward: 28, out: -6, bend: 10 },
    armL: { forward: 8, out: 0 },
    step: -0.2,
    tilt: 46,
    sideTilt: 14,
  },
};

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.35;

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: WarriorViewId = "h000";

/** Where the cape's hem moves to in each of the stacker's cape states (#4312), in the body's frame. */
const CAPE_SWAYS: Readonly<Record<CapeState, WorldPoint>> = {
  hang: { x: 0, y: 0, z: 0 },
  lift: { x: 0, y: -0.2, z: 0.1 },
  trail: { x: 0, y: -0.4, z: 0.2 },
  "swing-left": { x: 0.3, y: -0.2, z: 0.1 },
  "swing-right": { x: -0.3, y: -0.2, z: 0.1 },
};

/** Where the cape's hem hangs on screen, near enough in every view. */
const CAPE_HEM_Y = 0.35;

/**
 * Knocked down in `view` (#5013): the body on its back, its head where
 * its back was, then turned about the ground under its waist so that it
 * lies across the screen with its head on the left.
 */
function fallen(p: WorldPoint, view: WarriorViewId): WorldPoint {
  const down = { x: p.x, y: -p.z, z: p.y + LYING_LIFT };
  const waist = rest("waist");
  const pivot = { x: waist.x, y: -waist.z, z: 0 };
  return plus(pivot, turned(minus(down, pivot), 90 - warriorHeading(view)));
}

/** Where every anchor of the body is in a pose: the joints turned, children with them. */
function posedBody(id: Exclude<WarriorPoseId, "lying">): ReadonlyMap<AnchorId, WorldPoint> {
  const at = new Map(REST);
  const move = (root: AnchorId, f: (p: WorldPoint) => WorldPoint): void => {
    for (const [anchor, p] of at) if (under(anchor, root)) at.set(anchor, f(p));
  };
  const m = MOTIONS[id];
  for (const [side, swing, sign] of [
    ["r", m.armR, -1],
    ["l", m.armL, 1],
  ] as const) {
    const shoulder = rest(`shoulder-${side}`);
    move(`elbow-${side}`, (p) =>
      roll(pitch(p, shoulder, swing.forward), shoulder, swing.out, sign),
    );
    if (swing.bend !== undefined) {
      const elbow = at.get(`elbow-${side}`) ?? rest(`elbow-${side}`);
      move(`hand-${side}`, (p) => pitch(p, elbow, swing.bend ?? 0));
    }
    move(`shoulder-${side}`, (p) => plus(p, { x: 0, y: 0, z: m.breath }));
  }
  move("neck", (p) => pitch(p, rest("waist"), -m.lean));
  move("waist", (p) => plus(p, { x: 0, y: 0, z: m.bob }));
  move("foot-l", (p) => plus(p, { x: 0, y: m.step, z: 0 }));
  move("foot-r", (p) => plus(p, { x: 0, y: -m.step, z: 0 }));
  return at;
}

/** Where every anchor of the knocked-down body is in `view`. */
function lyingBody(view: WarriorViewId): ReadonlyMap<AnchorId, WorldPoint> {
  return new Map([...REST].map(([anchor, p]) => [anchor, fallen(p, view)]));
}

/** The pose's own offset for each anchor: where it went, less what its parent carried it. */
function offsets(posed: ReadonlyMap<AnchorId, WorldPoint>): Partial<Record<AnchorId, WorldPoint>> {
  const by = (anchor: AnchorId): WorldPoint =>
    minus(posed.get(anchor) ?? rest(anchor), rest(anchor));
  const out: Partial<Record<AnchorId, WorldPoint>> = {};
  for (const { anchor, parent } of ATTACHMENTS) {
    const own = parent === undefined ? by(anchor) : minus(by(anchor), by(parent));
    if (Math.hypot(own.x, own.y, own.z) > 1e-12) out[anchor] = own;
  }
  return out;
}

/** A body point on screen in a view. */
function onScreen(p: WorldPoint, view: WarriorViewId): Point {
  return project(turned(p, warriorHeading(view)));
}

/**
 * The transform that carries the segment `from`–`to` at rest, as drawn
 * in `drawn`, onto where the pose put it, on screen in `view`: stretched
 * along its length, never across, then turned.
 */
function follow(
  drawn: WarriorViewId,
  view: WarriorViewId,
  [from, to]: readonly [WorldPoint, WorldPoint],
  [posedFrom, posedTo]: readonly [WorldPoint, WorldPoint],
): { readonly scale: Point; readonly rotate: number } {
  const a = onScreen(from, drawn);
  const b = onScreen(to, drawn);
  const v = { x: b.x - a.x, y: b.y - a.y };
  const pa = onScreen(posedFrom, view);
  const pb = onScreen(posedTo, view);
  const w = { x: pb.x - pa.x, y: pb.y - pa.y };
  const k = Math.sqrt(Math.max(w.x * w.x + w.y * w.y - v.x * v.x, 0)) / Math.abs(v.y);
  const turn = Math.atan2(w.y, w.x) - Math.atan2(v.y * k, v.x);
  const deg = (((turn * 180) / Math.PI + 540) % 360) - 180;
  return { scale: { x: 1, y: k }, rotate: deg };
}

/** The cape's hem moved by `by`, in the body's frame, on screen in `view`. */
function hemMoved(view: WarriorViewId, by: WorldPoint): { scale: Point; deform: Deformation } {
  const top = onScreen(rest("back"), view).y;
  const to = onScreen(by, view);
  const drop = top - CAPE_HEM_Y;
  return {
    scale: { x: 1, y: (drop - to.y) / drop },
    deform: { shear: to.x / (1 - CAPE_HEM_Y / top), top },
  };
}

/** A per-direction pose transform for every view. */
function perView(
  f: (view: WarriorViewId) => Omit<Transform, "mirror" | "directional">,
): PoseTransform {
  return { directional: Object.fromEntries(WARRIOR_VIEWS.map((view) => [view, f(view)])) };
}

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The cuirass, belt and
 * cape follow the waist to the neck, the tassets turn with them, the
 * helm the neck to the head, an arm its shoulder to its hand, a leg its
 * hip to its foot, the sword the hand that grips it and the shield the
 * forearm it is strapped to.
 */
function pose(id: WarriorPoseId): CharacterPoseDefinition {
  const bodies = new Map(
    WARRIOR_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(id)]),
  );
  const drawn = (view: WarriorViewId): WarriorViewId => (id === "lying" ? LYING_DRAWN : view);
  const at = (view: WarriorViewId, anchor: AnchorId): WorldPoint =>
    bodies.get(view)?.get(anchor) ?? rest(anchor);
  const along = (view: WarriorViewId, from: AnchorId, to: AnchorId) =>
    follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
  const m = id === "lying" ? STILL : MOTIONS[id];
  const chest = (view: WarriorViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  // Lying, the cape collapses along the body: no wider across it than the shoulders.
  const capeReach = CAPE_HEM.r + Math.max(...Object.values(CAPE_SWAYS).map((s) => Math.abs(s.x)));
  const capeCollapse = id === "lying" ? WARRIOR_MEASURE.shoulder / capeReach : 1;
  return {
    id,
    ...(id === "lying" ? { drawnAs: LYING_DRAWN } : {}),
    ...(id === "lying"
      ? {
          directionalAnchors: Object.fromEntries(
            [...bodies].map(([view, body]) => [view, offsets(body)]),
          ),
        }
      : { anchors: offsets(posedBody(id)) }),
    transforms: {
      "leg-r": perView((view) => along(view, "hip-r", "foot-r")),
      "leg-l": perView((view) => along(view, "hip-l", "foot-l")),
      // They hang from the belt: they turn with the body's lean, and lie down with it.
      tassets: perView((view) => ({ rotate: along(view, "waist", "neck").rotate })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return { scale: { x: scale.x * capeCollapse, y: scale.y }, rotate };
      }),
      helm: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      // The wrist holds the sword upright as the arm swings. Lying, it lies
      // alongside the body on its far side, wherever the hand fell.
      sword: perView((view) => {
        if (id !== "lying") {
          return { rotate: across(warriorHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt) };
        }
        const axis = onScreen(at(view, "waist"), view).y;
        const off = onScreen(at(view, "hand-r"), view).y - axis;
        return {
          rotate: along(view, "waist", "neck").rotate + 180,
          translate: { x: 0, y: Math.abs(off) - off },
        };
      }),
      // Strapped to the forearm, it lies down with the body (#5013), drawn
      // in over the chest, so the fallen figure is no taller than its body.
      ...(id === "lying"
        ? {
            shield: perView((view) => {
              const axis = onScreen(at(view, "waist"), view).y;
              const off = onScreen(at(view, "hand-l"), view).y - axis;
              return {
                rotate: along(view, "waist", "neck").rotate,
                translate: { x: 0, y: -off },
              };
            }),
          }
        : {}),
    },
  };
}

/** The cape states (#4312) as transforms of the cape, over the pose. */
const swung = (state: CapeState): Readonly<Record<string, PoseTransform>> => ({
  cape: perView((view) => hemMoved(view, CAPE_SWAYS[state])),
});
const CAPE_STATE_TRANSFORMS: Readonly<Record<CapeState, Readonly<Record<string, PoseTransform>>>> =
  {
    hang: swung("hang"),
    lift: swung("lift"),
    trail: swung("trail"),
    "swing-left": swung("swing-left"),
    "swing-right": swung("swing-right"),
  };

/** The Warrior as a character definition: `assemble` draws it in a view and pose. */
export const WARRIOR: CharacterDefinition = defineCharacter({
  id: "warrior",
  // The Dervish's frame (68×88, feet at 34/68): the shield's edge and
  // the swung blade stay inside it, see `4920-attack-poses.mjs
  // --character warrior` for the margins.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: WARRIOR_POSES.map(pose),
  capeStates: CAPE_STATE_TRANSFORMS,
  directions: WARRIOR_VIEWS.map((id) => ({ id, heading: warriorHeading(id) })),
  palette: WARRIOR_TONES,
});
