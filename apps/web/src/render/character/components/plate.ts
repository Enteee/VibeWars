/**
 * The plate a figure in the Warrior's armour wears (#5191, #4922's
 * component library): first the Warrior's (#5035), worn by the Guard
 * too (#5191) and by the Guild Lord next. Square shoulders under heavy
 * domed pauldrons, a plate cuirass in the `team` tone over short
 * tassets, two greaved legs in boots standing close, a closed helm with
 * a visor slit and a nasal, steel vambraces and gauntlets; the body's
 * anchors and its poses with them. A wearer brings its tones, its own
 * rig over `PLATE_ATTACHMENTS`, its weapon and its shield, and tints
 * the plate through its tones, never by copying it.
 */
import { ringArc, type WorldPoint } from "../../camera.js";
import { path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import type { CharacterComponent, CharacterPoseDefinition, GeometryShape } from "../definition.js";
import { discPath, type ToneId } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import { belt, CAPE_SWAY_REACH, sideWornCape, wornCape, type CapeCut } from "./garments.js";
import {
  across,
  RIG_VIEWS,
  rigHeading,
  type JointMotion,
  type Rig,
  type RigPoseId,
  type RigViewId,
  type Swing,
} from "./rig.js";
import {
  CLOSE,
  cloth,
  cuff,
  flat,
  fold,
  join,
  onFront,
  rear,
  ridge,
  sliver,
  type MaterialTable,
} from "./shapes.js";

/** The plate's measurements, in body radii: a wearer adds its weapon's. */
export const PLATE_MEASURE = {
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
} as const;

// ------------------------------------------------------------------ helpers

/** The cuirass's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = PLATE_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** The tassets' radius at height `z`: a short cone from the waist to the hem. */
function tassetRadius(z: number): number {
  const { hem, hemY, waist, waistY } = PLATE_MEASURE;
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
const LEG_AXIS = -PLATE_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: a steel greave from the hip to the ankle, a knee cop, a leather
 * boot with its toe towards the camera. Authored for the figure's right
 * leg, screen left; a mirroring transform gives the left.
 */
function leg({ shape }: MaterialTable): GeometryShape[] {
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
function tassets({ shape }: MaterialTable): GeometryShape[] {
  const { hem, hemY, waist, waistY } = PLATE_MEASURE;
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
function cuirass({ shape }: MaterialTable): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = PLATE_MEASURE;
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

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand; the pauldron rides on top. */
export const PLATE_ARM_AXIS = -0.72;
const ARM: Revolve = { axisX: PLATE_ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a domed steel pauldron over a second
 * lame at the shoulder, the padded upper arm in the `sleeve` tone, a steel vambrace and
 * a gauntlet. Authored for the figure's right arm, screen left; a
 * mirroring transform gives the other.
 */
function arm({ shape }: MaterialTable, sleeve: ToneId): GeometryShape[] {
  const { reach } = PLATE_MEASURE;
  const cx = PLATE_ARM_AXIS;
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
    shape("upper-arm", cuff(cx, 1.7, 1.24, 0.15), cloth(sleeve), 0, "cylinder"),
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
function helm({ shape }: MaterialTable): GeometryShape[] {
  const { topY } = PLATE_MEASURE;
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

// --------------------------------------------------------------- definition

/**
 * The body's anchors, `x` towards the figure's left. The weapon hand is
 * its right, screen left when it faces the camera; the shield is on
 * the left forearm. The hands sit 0.16 forward, as the Dervish's.
 */
export const PLATE_ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: PLATE_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: PLATE_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "hip-r", at: { x: -PLATE_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "foot-l", at: { x: PLATE_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -PLATE_MEASURE.stance, y: 0, z: 0 } },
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

/** The lying body's lift off the ground: on its back, not in it. */
export const PLATE_LYING_LIFT = 0.35;

/** A worn cape on the plate: from the shoulders to just outside the tassets' hem, above the knees. */
export const PLATE_CAPE_CUT: CapeCut = {
  shoulderY: PLATE_MEASURE.shoulderY,
  waist: PLATE_MEASURE.waist,
  waistY: PLATE_MEASURE.waistY,
  top: 0.64,
  flare: 0.72,
  hem: { r: 0.66, z: 0.4, sag: 0.05 },
};

/** The views whose drawing is the rear's. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/**
 * A cape worn over the plate (#5035), its cloth in `tone`: a player's
 * team colour, the Guild Lord's own red (#5192). It goes before the
 * plate's components, behind the body; from behind it hangs over it.
 */
export function plateCapeComponent(
  table: MaterialTable,
  { nearest }: Rig,
  tone: ToneId,
): CharacterComponent {
  const cut = PLATE_CAPE_CUT;
  return {
    id: "cape",
    slot: "cape",
    geometry: nearest(
      wornCape(table, cut, false, tone),
      sideWornCape(table, cut.shoulderY, 0.84, tone),
      rear(wornCape(table, cut, true, tone)),
    ),
    material: table.material(cloth(tone, 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the body.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  };
}

/** The cuirass, tassets and belt are this deep for their width: turned, the block narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

/**
 * The plate as components, from the legs up to the helm, the padded
 * upper arms in the wearer's `sleeve` tone. A cape goes before them, a
 * weapon and a shield after.
 */
export function plateComponents(table: MaterialTable, sleeve: ToneId): CharacterComponent[] {
  const { material } = table;
  return [
    {
      id: "leg-r",
      slot: "legs",
      geometry: { h000: leg(table) },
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
      geometry: { h000: leg(table) },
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
      geometry: { h000: tassets(table) },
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
      geometry: { h000: cuirass(table) },
      revolve: TORSO_REVOLVE,
      material: material({ material: "metal", tone: "team" }),
      anchor: "waist",
      depth: 0,
      layer: "torso",
    },
    {
      id: "belt",
      slot: "belt",
      geometry: { h000: belt(table, PLATE_MEASURE.waist, PLATE_MEASURE.waistY) },
      revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
      material: material({ material: "leather", tone: "leather" }),
      anchor: "waist",
      depth: 1,
      layer: "torso",
    },
    {
      id: "arm-r",
      slot: "arms",
      geometry: { h000: arm(table, sleeve) },
      revolve: ARM,
      material: material(cloth(sleeve)),
      anchor: "shoulder-r",
      depth: 0,
      layer: "arms",
    },
    {
      // The same arm across the body's axis: on the left shoulder.
      id: "arm-l",
      slot: "arms",
      geometry: { h000: arm(table, sleeve) },
      revolve: ARM,
      material: material(cloth(sleeve)),
      anchor: "shoulder-r",
      depth: 0,
      layer: "arms",
      transform: { mirror: true },
    },
    {
      id: "helm",
      slot: "helmet",
      geometry: { h000: helm(table) },
      revolve: HELM,
      material: material({ material: "metal", tone: "steel" }),
      anchor: "neck",
      depth: 0,
      layer: "front-head-covering",
    },
  ];
}

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the weapon with it. */
interface Motion extends JointMotion {
  /**
   * The weapon's tilt on the hand, degrees: positive sweeps it across
   * the body in the front and rear views and forward in the side's,
   * negative draws it out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`: a strike sweeps less seen from the side. */
  readonly sideTilt?: number;
}

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = { bob: 0, breath: 0, lean: 0, armR: HANG, armL: HANG, step: 0, tilt: 0 };

/**
 * The standing poses. A contact reaches: the weapon arm swings against
 * the leading foot, the shield arm less, holding its guard. A pass
 * stands nearly upright, the waist risen. A cast is a shout: the weapon
 * thrust up and out, the shield forward. A swing (#4920) winds up with
 * the weapon arm raised back and out and the shield brought across as a
 * guard, then strikes: the arm comes through, the body leans into it
 * and the weapon sweeps across.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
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

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * The plate's poses on `rig`, as anchors and transforms: the joints move
 * the anchors, and each part follows the segment it lies along. The
 * cuirass, belt and a worn `cape` follow the waist to the neck, the
 * tassets turn with them, the helm the neck to the head, an arm its
 * shoulder to its hand, a leg its hip to its foot, the component
 * `weapon` the hand that grips it and, when `shielded`, the shield the
 * forearm it is strapped to.
 */
export function platePose(
  { rest, onScreen, follow, perView, lyingBody, offsets, posedBody }: Rig,
  weapon: string,
  cape: CapeCut | undefined,
  shielded: boolean,
): (id: RigPoseId) => CharacterPoseDefinition {
  return (id) => {
    const bodies = new Map(
      RIG_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(MOTIONS[id])]),
    );
    const drawn = (view: RigViewId): RigViewId => (id === "lying" ? LYING_DRAWN : view);
    const at = (view: RigViewId, anchor: AnchorId): WorldPoint =>
      bodies.get(view)?.get(anchor) ?? rest(anchor);
    const along = (view: RigViewId, from: AnchorId, to: AnchorId) =>
      follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
    const m = id === "lying" ? STILL : MOTIONS[id];
    const chest = (view: RigViewId): { scale: Point; rotate: number } => {
      const { scale, rotate } = along(view, "waist", "neck");
      const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
      return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
    };
    // Lying, the cape collapses along the body: no wider across it than the shoulders.
    const capeCollapse = (cut: CapeCut): number =>
      id === "lying" ? PLATE_MEASURE.shoulder / (cut.hem.r + CAPE_SWAY_REACH) : 1;
    return {
      id,
      ...(id === "lying" ? { drawnAs: LYING_DRAWN } : {}),
      ...(id === "lying"
        ? {
            directionalAnchors: Object.fromEntries(
              [...bodies].map(([view, body]) => [view, offsets(body)]),
            ),
          }
        : { anchors: offsets(posedBody(MOTIONS[id])) }),
      transforms: {
        "leg-r": perView((view) => along(view, "hip-r", "foot-r")),
        "leg-l": perView((view) => along(view, "hip-l", "foot-l")),
        // They hang from the belt: they turn with the body's lean, and lie down with it.
        tassets: perView((view) => ({ rotate: along(view, "waist", "neck").rotate })),
        torso: perView(chest),
        belt: perView((view) => along(view, "waist", "neck")),
        ...(cape === undefined
          ? {}
          : {
              cape: perView((view) => {
                const { scale, rotate } = along(view, "waist", "neck");
                return { scale: { x: scale.x * capeCollapse(cape), y: scale.y }, rotate };
              }),
            }),
        helm: perView((view) => along(view, "neck", "head-centre")),
        "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
        "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
        // The wrist holds the weapon upright as the arm swings. Lying, it lies
        // alongside the body on its far side, wherever the hand fell.
        [weapon]: perView((view) => {
          if (id !== "lying") {
            return { rotate: across(rigHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt) };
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
        ...(id === "lying" && shielded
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
  };
}
