/**
 * The Assassin as a Character 2.0 definition (#5171): the first
 * dual-wield figure, and the one that stands low. Where the Warrior is
 * broad and planted, the Ranger lean and outdoorsy and the Dervish
 * wrapped and swirling, the Assassin is compact, close-fitted and
 * forward-leaning, and nothing on it flaps: a wrapped charcoal guise
 * crossed by two straps in the team's colour under a high collar, bare upper
 * arms over wrapped forearms and fingerless hand wraps, fitted leggings
 * bound at the knee and the shin into soft wrapped shoes, a tight cowl
 * over bound hair and a cloth half-mask over the lower face, so only
 * the eyes show between them, and a dagger reversed in each hand, point
 * down along the forearm at the hip. The read is "low, tight, masked, a
 * blade in each hand" (#4910 §8) before the daggers are found.
 *
 * GW1's Assassin sets (Seitung, Canthan, Exotic, Kurzick, Luxon) are a
 * mask, a guise, gloves, leggings and shoes; this is that list in the
 * figure's own shapes, not any set's pieces. The mask is the headgear:
 * a cloth half-mask over the nose and mouth, framed by the cowl.
 *
 * Dark, but not the Necromancer's dark: the guise is a cool charcoal,
 * the bindings a deep red-black, and the only bright pixels are the
 * daggers' steel and the warm skin, where the Necromancer is pale and
 * gaunt in violet-black. The team's colour is on the two chest straps,
 * the waist sash and both forearm wraps, which show from every side: a
 * dark body needs a wide team mark to part ally from foe at game zoom
 * (the Elementalist's lesson, PR 5167).
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * daggers are the library's, one drawing in two hands.
 */
import { ringArc, type WorldPoint } from "../../camera.js";
import { ellipsePath, path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import {
  CAPE_SWAY_REACH,
  capeStates,
  sideWornCape,
  wornCape,
  type CapeCut,
} from "../components/garments.js";
import { daggerComponent, type HeldHands } from "../components/held.js";
import {
  across,
  rig,
  RIG_POSES,
  RIG_VIEWS,
  rigHeading,
  type JointMotion,
  type RigPoseId,
  type RigViewId,
  type Swing,
} from "../components/rig.js";
import {
  CLOSE,
  cloth,
  cuff,
  fold,
  join,
  materialTable,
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
  type CharacterPalette,
} from "../definition.js";
import { discPath } from "../geometry.js";
import type { Revolve } from "../revolve.js";

/**
 * The Assassin's own colours. `cloth` is the guise's charcoal, cool and
 * a step darker than the legacy outfit's (`profession-outfits.ts`
 * `0x22242c`) so the straps and the sash stand off it, and apart from
 * the Necromancer's violet-black (`#2b2536`) by hue; `lining` is the
 * deep red-black of the knee binding and the shoe wraps; `skin` is a warm tan, the warmest on the roster, at the upper
 * arms, the fingers and the brow, so it parts from the Necromancer's
 * grey; `steel` is the daggers' bright blade, the brightest tone on the
 * figure; `leather` is the near-black of the shoes, the grips and the
 * cowl's tie; `accent` is dull brass on the strap clasp, the pommels
 * and the shoe toggles, which a secondary profession's accent replaces
 * (#4919). `team` comes from the side: the chest straps, the waist sash
 * and the forearm wraps.
 */
export const ASSASSIN_TONES: CharacterPalette = {
  cloth: "#24262e",
  lining: "#521c24",
  accent: "#b08a3a",
  skin: "#d8a77e",
  steel: "#dfe3ea",
  wood: "#5a3a26",
  leather: "#1c1614",
  bone: "#eae3d4",
  magic: "#8fd3ff",
  ink: "#07070a",
  light: "#f4f2ff",
};

/**
 * The figure's sizes, in body radii (the units of `anchors.ts`). Low
 * and tight: a short torso on a low waist, shoulders only a little
 * wider than it, no hem at all, and a head carried forward over a high
 * collar. The feet stand a little apart for the coiled stance.
 */
export const ASSASSIN_MEASURE = {
  waist: 0.3,
  waistY: 1.02,
  /** Tight shoulders: no mantle, no puff, the guise close over them. */
  shoulder: 0.42,
  shoulderY: 1.6,
  /** Each leg's distance from the axis: a planted, slightly open stance. */
  stance: 0.2,
  /** The head's radius and its centre: carried a touch low. */
  headR: 0.24,
  headZ: 1.96,
  /** The cowl's top: a tight cap, no point. */
  cowlTop: 2.3,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The chest's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = ASSASSIN_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A strap, fold or edge on the chest, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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

const SKIN = { material: "skin", tone: "skin" } as const;
const LEATHER = { material: "leather", tone: "leather" } as const;
const BRASS = { material: "metal", tone: "accent" } as const;

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -ASSASSIN_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: fitted charcoal leggings from the hip to the ankle, a red-black
 * binding at the knee, two wraps up the shin, and a soft wrapped shoe,
 * its rounded toe towards the camera, a brass toggle at the ankle.
 * Authored for the figure's right leg, screen left; a mirroring
 * transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("legging", cuff(cx, ASSASSIN_MEASURE.waistY, 0.14, 0.105), cloth("cloth"), 0, "cylinder"),
    shape(
      "legging-shade",
      sliver(cx - 0.055, 0.92, cx - 0.05, 0.2, 0.03, 0),
      fold(0.24),
      1,
      "flat",
    ),
    shape("thigh-ridge", sliver(cx + 0.03, 0.9, cx + 0.03, 0.66, 0.02, 0), ridge(0.14), 1, "flat"),
    shape("knee-wrap", cuff(cx, 0.62, 0.54, 0.108), cloth("lining"), 2, "cylinder"),
    shape("knee-fold", cuff(cx, 0.585, 0.57, 0.11), fold(0.3), 3, "flat"),
    shape("shin-wrap-a", cuff(cx, 0.4, 0.37, 0.107), ridge(0.14), 3, "flat"),
    shape("shin-wrap-b", cuff(cx, 0.3, 0.27, 0.107), ridge(0.14), 3, "flat"),
    shape("shoe", cuff(cx, 0.16, 0.0, 0.105), LEATHER, 4, "cylinder"),
    shape("toe", discPath(cx, 0.02, 0.1), LEATHER, 5, "dome"),
    shape("shoe-wrap", cuff(cx, 0.12, 0.08, 0.108), cloth("lining"), 6, "flat"),
    shape("toggle", ellipsePath(cx + 0.04, 0.15, 0.025, 0.02), BRASS, 7, "dome"),
    shape("shoe-shine", sliver(cx - 0.05, 0.06, cx - 0.02, -0.04, 0.02, 0), ridge(0.18), 7, "flat"),
  ];
}

// -------------------------------------------------------------------- torso

/**
 * The guise: wrapped charcoal cloth from the low waist to tight
 * shoulders, two straps in the team's colour crossing the chest from
 * each shoulder to the other hip with a brass clasp where they meet,
 * and a high collar closed to the jaw. Nothing hangs off it.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = ASSASSIN_MEASURE;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.31, 1.22, -shoulder + 0.02, 1.48, -shoulder, shoulderY)
      .done(),
    ringArc(0, shoulderY, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder - 0.02, 1.48, 0.31, 1.22, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const clasp = onFront(0, 1.36, chestRadius(1.36));
  return [
    shape("body", body, cloth("cloth"), 0, "cylinder"),
    shape(
      "side-shade",
      chestSliver(0.33, 1.5, 0.25, waistY + 0.04, 0.06, 0.03),
      fold(0.2),
      1,
      "flat",
    ),
    shape(
      "wrap-fold",
      chestSliver(-0.3, 1.52, 0.22, waistY + 0.06, 0.03, 0.02),
      fold(0.18),
      1,
      "flat",
    ),
    // The straps: from each shoulder down across to the other hip.
    shape(
      "strap-r",
      chestSliver(-0.3, shoulderY - 0.04, 0.22, waistY + 0.04, 0.1, 0.02),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "strap-l",
      chestSliver(0.3, shoulderY - 0.04, -0.22, waistY + 0.04, 0.1, -0.02),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "strap-edge-r",
      chestSliver(-0.27, shoulderY - 0.08, 0.17, waistY + 0.1, 0.02, 0.02),
      ridge(0.16),
      3,
      "flat",
    ),
    shape(
      "strap-edge-l",
      chestSliver(0.27, shoulderY - 0.08, -0.17, waistY + 0.1, 0.02, -0.02),
      ridge(0.16),
      3,
      "flat",
    ),
    shape("clasp", ellipsePath(clasp.x, clasp.y, 0.05, 0.045), BRASS, 4, "dome"),
    shape(
      "clasp-shine",
      ellipsePath(clasp.x - 0.012, clasp.y + 0.012, 0.016, 0.012),
      ridge(0.5),
      5,
      "flat",
    ),
    // The high collar, closed to the jaw.
    shape(
      "collar",
      cuff(0, shoulderY + 0.14, shoulderY - 0.04, 0.15),
      cloth("cloth"),
      6,
      "cylinder",
    ),
    shape("collar-edge", cuff(0, shoulderY + 0.14, shoulderY + 0.12, 0.152), ridge(0.2), 7, "flat"),
    shape(
      "collar-fold",
      sliver(-0.08, shoulderY + 0.12, -0.06, shoulderY - 0.02, 0.02, -0.01),
      fold(0.25),
      7,
      "flat",
    ),
  ];
}

/** The waist sash: a band in the team's colour, bound tight, its knot at the figure's left hip. */
function sash(): GeometryShape[] {
  const { waist, waistY } = ASSASSIN_MEASURE;
  const knot = onFront(0.2, waistY - 0.02, waist + 0.05);
  return [
    shape(
      "sash",
      cuff(0, waistY + 0.08, waistY - 0.07, waist + 0.035),
      cloth("team"),
      0,
      "cylinder",
    ),
    shape(
      "sash-fold",
      cuff(0, waistY + 0.015, waistY - 0.005, waist + 0.037),
      fold(0.28),
      1,
      "flat",
    ),
    shape("knot", ellipsePath(knot.x, knot.y, 0.05, 0.045), cloth("team"), 2, "dome"),
    shape(
      "knot-shade",
      ellipsePath(knot.x + 0.012, knot.y - 0.01, 0.028, 0.02),
      fold(0.3),
      3,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand. */
const ARM_AXIS = -0.52;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a bare upper arm under the guise's
 * narrow shoulder, a forearm wrapped in the team's colour from below
 * the elbow to the wrist, and a fingerless charcoal hand wrap, the
 * fingers bare below it. Authored for the figure's right arm, screen
 * left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  return [
    shape("upper-arm", cuff(cx, 1.58, 1.26, 0.08), SKIN, 0, "cylinder"),
    shape("arm-shade", sliver(cx + 0.04, 1.5, cx + 0.045, 1.3, 0.03, 0.01), fold(0.16), 1, "flat"),
    shape("shoulder", ellipsePath(cx + 0.04, 1.6, 0.12, 0.07), cloth("cloth"), 2, "dome"),
    shape(
      "shoulder-edge",
      sliver(cx - 0.08, 1.55, cx + 0.14, 1.55, 0.02, -0.02),
      cloth("lining"),
      3,
      "flat",
    ),
    shape("forearm-wrap", cuff(cx, 1.26, 0.98, 0.085), cloth("team"), 4, "cylinder"),
    shape("wrap-fold-a", cuff(cx, 1.19, 1.17, 0.087), fold(0.22), 5, "flat"),
    shape("wrap-fold-b", cuff(cx, 1.09, 1.07, 0.087), fold(0.22), 5, "flat"),
    shape("wrap-ridge", sliver(cx - 0.03, 1.22, cx - 0.03, 1.02, 0.02, 0), ridge(0.14), 5, "flat"),
    shape("hand-wrap", discPath(cx, 0.92, 0.09), cloth("cloth"), 6, "dome"),
    shape("fingers", ellipsePath(cx, 0.845, 0.065, 0.04), SKIN, 7, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The head: a short neck of warm skin inside the collar, and the skull
 * the cowl closes over. Nothing of the face is drawn here: the eyes and
 * the brow are the cowl's window, the rest is the mask's. Front only:
 * the revolve turns the head.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = ASSASSIN_MEASURE;
  return [
    shape("neck", cuff(0, headZ - 0.1, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.03), SKIN, 1, "dome"),
  ];
}

/** Where the face's middle is seen on the cowl's front, which stands `COWL_R` off the head's axis. */
const COWL_R = ASSASSIN_MEASURE.headR + 0.035;
function faceOnCowl(): { readonly x: number; readonly y: number } {
  return onFront(0, ASSASSIN_MEASURE.headZ - 0.06, COWL_R);
}

/**
 * The half-mask: deep red-black cloth over the nose, the mouth and the jaw,
 * from under the eyes to the chin and from cheek to cheek, a shade off
 * the cowl so it reads as its own piece at Wide. Its tie is a thin band
 * right round the head, the component's body for the revolve, so the
 * mask itself is a surface shape: it turns with the face and drops
 * round the back, where only the tie shows under the knot. It never
 * takes the team's colour.
 */
function mask(): GeometryShape[] {
  const { headZ } = ASSASSIN_MEASURE;
  const face = faceOnCowl();
  const top = face.y;
  const chin = face.y - 0.24;
  const band = path()
    .move(face.x - 0.19, top + 0.03)
    .cubic(face.x - 0.1, top - 0.02, face.x + 0.1, top - 0.02, face.x + 0.19, top + 0.03)
    .line(face.x + 0.18, chin + 0.1)
    .cubic(face.x + 0.11, chin - 0.02, face.x - 0.11, chin - 0.02, face.x - 0.18, chin + 0.1)
    .close()
    .done();
  return [
    shape("tie", cuff(0, headZ - 0.09, headZ - 0.12, COWL_R + 0.004), LEATHER, 0, "cylinder"),
    shape("mask", band, cloth("lining"), 0, "dome"),
    shape(
      "mask-edge",
      sliver(face.x - 0.2, top + 0.02, face.x + 0.2, top + 0.02, 0.02, 0),
      ridge(0.32),
      1,
      "flat",
    ),
    shape(
      "mask-fold",
      sliver(face.x - 0.14, top - 0.08, face.x + 0.14, top - 0.08, 0.018, 0),
      fold(0.3),
      1,
      "flat",
    ),
    shape(
      "nose",
      sliver(face.x - 0.03, top - 0.01, face.x + 0.03, top - 0.01, 0.025, 0),
      ridge(0.18),
      2,
      "flat",
    ),
  ];
}

/**
 * The cowl: a tight charcoal hood closed over the whole head, from the
 * collar to a rounded top, with one window cut in its front for the
 * eyes: a strip of warm skin under a red-black brow band, two narrow
 * eyes and straight brows in it. The mask covers everything below the
 * window. Bound hair under it, nothing loose. Front only: the revolve
 * turns it, and the window slides to the edge and drops round the back,
 * where the tie's knot shows instead.
 */
function cowl(): GeometryShape[] {
  const { headZ, cowlTop } = ASSASSIN_MEASURE;
  const bottom = headZ - 0.22;
  const cap = ellipsePath(0, (cowlTop + bottom) / 2, COWL_R, (cowlTop - bottom) / 2);
  const face = faceOnCowl();
  const window = path()
    .move(face.x - 0.19, face.y + 0.13)
    .cubic(face.x - 0.08, face.y + 0.16, face.x + 0.08, face.y + 0.16, face.x + 0.19, face.y + 0.13)
    .line(face.x + 0.19, face.y - 0.02)
    .cubic(face.x + 0.08, face.y - 0.04, face.x - 0.08, face.y - 0.04, face.x - 0.19, face.y - 0.02)
    .close()
    .done();
  return [
    shape("cap", cap, cloth("cloth"), 0, "dome"),
    shape("window", window, SKIN, 1, "dome"),
    shape("eye-r", ellipsePath(face.x - 0.09, face.y + 0.04, 0.036, 0.016), fold(0.78), 2, "flat"),
    shape("eye-l", ellipsePath(face.x + 0.09, face.y + 0.04, 0.036, 0.016), fold(0.78), 2, "flat"),
    shape(
      "brow-r",
      sliver(face.x - 0.14, face.y + 0.085, face.x - 0.04, face.y + 0.09, 0.015, 0),
      fold(0.45),
      2,
      "flat",
    ),
    shape(
      "brow-l",
      sliver(face.x + 0.04, face.y + 0.09, face.x + 0.14, face.y + 0.085, 0.015, 0),
      fold(0.45),
      2,
      "flat",
    ),
    shape(
      "brow-band",
      sliver(face.x - 0.19, face.y + 0.145, face.x + 0.19, face.y + 0.145, 0.035, 0),
      cloth("lining"),
      3,
      "flat",
    ),
    shape(
      "cap-sheen",
      sliver(-0.1, headZ + 0.24, 0.08, headZ + 0.26, 0.03, 0.02),
      ridge(0.2),
      4,
      "flat",
    ),
    shape(
      "cap-fold",
      sliver(COWL_R - 0.05, headZ + 0.04, COWL_R - 0.07, headZ - 0.14, 0.025, 0.01),
      fold(0.22),
      4,
      "flat",
    ),
  ];
}

// ---------------------------------------------------------------- the rig

/** The hands hang close in at the hips, the daggers reversed in them. */
const HAND_X = 0.54;
const HAND_Z = 0.98;

/** The hand wraps hold the library's daggers at the drawn fist's height. */
const HANDS: HeldHands = { handX: HAND_X, gripZ: 0.9 };

/**
 * The body's anchors, `x` towards the figure's left. The main-hand
 * dagger is in its right hand, screen left when it faces the camera;
 * the off-hand dagger in its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: ASSASSIN_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: ASSASSIN_MEASURE.stance, y: 0, z: 0.96 } },
  { anchor: "hip-r", at: { x: -ASSASSIN_MEASURE.stance, y: 0, z: 0.96 } },
  { anchor: "foot-l", at: { x: ASSASSIN_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -ASSASSIN_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.7 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: ASSASSIN_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.25, z: 1.56 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.46, y: 0, z: 1.58 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.46, y: 0, z: 1.58 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.52, y: 0, z: 1.26 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.52, y: 0, z: 1.26 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.12, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.12, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.12, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.12, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.28;

const ASSASSIN_RIG = rig("Assassin", ATTACHMENTS, LYING_LIFT);
const { rest, offsets, onScreen, follow, perView, lyingBody, posedBody } = ASSASSIN_RIG;

/** The views whose drawing is the rear's: the cape hangs over the body there. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/**
 * The cowl's tie, seen only from behind: a knot at the back of the head
 * with two short tails bound tight under it. Authored in the rear
 * view's own screen coordinates about the head's rest.
 */
function cowlTie(): GeometryShape[] {
  const at = onScreen(rest("head-centre"), "h180");
  const y = at.y - 0.04;
  return [
    shape(
      "tie",
      sliver(at.x - 0.2, y + 0.02, at.x + 0.2, y + 0.02, 0.035, -0.01),
      LEATHER,
      0,
      "flat",
    ),
    shape("knot", ellipsePath(at.x, y, 0.045, 0.04), LEATHER, 1, "dome"),
    shape(
      "tail-a",
      sliver(at.x - 0.01, y - 0.02, at.x - 0.05, y - 0.2, 0.03, -0.01),
      LEATHER,
      1,
      "flat",
    ),
    shape(
      "tail-b",
      sliver(at.x + 0.02, y - 0.02, at.x + 0.06, y - 0.18, 0.028, 0.01),
      LEATHER,
      1,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- cape

/**
 * The worn cape: from the shoulders over the guise's back to a hem
 * above the knee, so the daggers at the hips show at its sides and
 * below it.
 */
const CAPE_CUT: CapeCut = {
  shoulderY: ASSASSIN_MEASURE.shoulderY,
  waist: ASSASSIN_MEASURE.waist,
  waistY: ASSASSIN_MEASURE.waistY,
  top: 0.4,
  flare: 0.42,
  hem: { r: 0.46, z: 0.66, sag: 0.04 },
};

// --------------------------------------------------------------- definition

/** The chest and the sash are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: ASSASSIN_RIG.nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.52),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the guise; the arms and the head draw over it.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("cloth")),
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
    material: material(cloth("cloth")),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: torso() },
    revolve: TORSO_REVOLVE,
    material: material(cloth("cloth")),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "sash",
    slot: "belt",
    geometry: { h000: sash() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(SKIN),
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
    material: material(SKIN),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "head",
    slot: "head-shape",
    geometry: { h000: head() },
    revolve: HEAD,
    material: material(SKIN),
    anchor: "neck",
    depth: 0,
    layer: "head",
  },
  {
    // The headgear: the half-mask over the lower face, turning with the head.
    id: "mask",
    slot: "mask",
    geometry: { h000: mask() },
    revolve: HEAD,
    material: material(cloth("lining")),
    anchor: "neck",
    depth: 2,
    layer: "head",
  },
  {
    id: "cowl",
    slot: "hood",
    geometry: { h000: cowl() },
    revolve: HEAD,
    material: material(cloth("cloth")),
    anchor: "neck",
    depth: 1,
    layer: "head",
  },
  {
    // The cowl's tie: a rear drawing, where the mask has dropped out of sight.
    id: "cowl-tie",
    slot: "hood",
    geometry: Object.fromEntries(REAR_VIEWS.map((v) => [v, cowlTie()])),
    material: material(LEATHER),
    anchor: "neck",
    depth: 3,
    layer: "head",
  },
  daggerComponent(TABLE, ASSASSIN_RIG, HANDS, "main"),
  daggerComponent(TABLE, ASSASSIN_RIG, HANDS, "off"),
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the daggers with it. */
interface Motion extends JointMotion {
  /**
   * The main-hand dagger's tilt on the fist, degrees: positive turns its
   * point across the body in the front and rear views and forward in the
   * side's, negative out and back. Zero hangs it along the forearm.
   */
  readonly tiltMain: number;
  /** The off-hand dagger's tilt, the same sense for its own hand. */
  readonly tiltOff: number;
  /** The side view's tilts when they are not `tiltMain` and `tiltOff`. */
  readonly sideTiltMain?: number;
  readonly sideTiltOff?: number;
}

/** Hanging reversed at the hip, the elbow a little out: coiled, not slack. */
const HANG: Swing = { forward: 4, out: 8 };
const STILL: Motion = {
  bob: 0,
  breath: 0,
  // Weight forward: a lean in every standing pose.
  lean: 5,
  armR: HANG,
  armL: HANG,
  step: 0,
  tiltMain: 0,
  tiltOff: 0,
};

/**
 * The standing poses. A walk is a short, quick stride: the arms swing
 * little, the daggers stay reversed. A cast is one hand raised, palm
 * up, the other dagger still at the hip. The attack pair (#4920) is a
 * fast alternating strike, not a swing: `attack-a` stabs the main hand
 * forward and low, blade along the forearm, while the off hand stays
 * reversed at the hip; `attack-b` slashes the off hand across the body,
 * blade turned flat, while the main hand draws back.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.012 },
  "breath-b": { ...STILL, breath: 0.025 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 14, out: 8 },
    armL: { forward: -14, out: 8 },
    step: 0.26,
    tiltMain: 3,
    tiltOff: -3,
  },
  "pass-a": {
    ...STILL,
    bob: 0.03,
    armR: { forward: 5, out: 8 },
    armL: { forward: -5, out: 8 },
    step: 0.06,
    tiltMain: 1,
    tiltOff: -1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -14, out: 8 },
    armL: { forward: 14, out: 8 },
    step: -0.26,
    tiltMain: -3,
    tiltOff: 3,
  },
  "pass-b": {
    ...STILL,
    bob: 0.03,
    armR: { forward: -5, out: 8 },
    armL: { forward: 5, out: 8 },
    step: -0.06,
    tiltMain: -1,
    tiltOff: 1,
  },
  cast: {
    ...STILL,
    lean: 2,
    armR: { forward: 36, out: 18, bend: 62 },
    armL: { forward: 8, out: 10 },
    tiltMain: 24,
    sideTiltMain: 64,
    tiltOff: 0,
  },
  "attack-a": {
    ...STILL,
    bob: -0.05,
    lean: 12,
    armR: { forward: 58, out: 2 },
    armL: { forward: -12, out: 12 },
    step: -0.22,
    tiltMain: 72,
    sideTiltMain: 96,
    tiltOff: -6,
    sideTiltOff: -8,
  },
  "attack-b": {
    ...STILL,
    bob: -0.03,
    lean: 8,
    armR: { forward: -26, out: 14 },
    armL: { forward: 44, out: -24, bend: 28 },
    step: 0.2,
    tiltMain: -10,
    sideTiltMain: -12,
    tiltOff: 84,
    sideTiltOff: 70,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The guise, the sash and
 * the cape follow the waist to the neck, the head, the mask and the cowl
 * the neck to the head's centre, an arm its shoulder to its hand, a leg
 * its hip to the ground, and each dagger the fist that holds it.
 */
function pose(id: RigPoseId): CharacterPoseDefinition {
  // Lying, the body lies across the screen, so where it lies is each view's own.
  const bodies = new Map(
    RIG_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(MOTIONS[id])]),
  );
  // Lying on its back, it shows the camera its front whichever way it lies (#5013).
  const drawn = (view: RigViewId): RigViewId => (id === "lying" ? LYING_DRAWN : view);
  const at = (view: RigViewId, anchor: AnchorId): WorldPoint =>
    bodies.get(view)?.get(anchor) ?? rest(anchor);
  const along = (view: RigViewId, from: AnchorId, to: AnchorId) =>
    follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
  const m = id === "lying" ? STILL : MOTIONS[id];
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  // Lying, the cape over the body collapses along it: no wider across it than the shoulders.
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? ASSASSIN_MEASURE.shoulder / capeReach : 1;
  // Each fist holds its dagger as the arm moves. Lying, each still lies
  // in its own fist, along the fallen forearm, wherever that hand fell:
  // one by the near arm, one past the far shoulder.
  const held = (sign: number, tilt: number, sideTilt: number) =>
    perView((view) =>
      id === "lying"
        ? { rotate: along(view, "waist", "neck").rotate + 180 }
        : { rotate: across(rigHeading(view), sign * tilt, -sideTilt, -sign * tilt) },
    );
  const headFollow = perView((view) => along(view, "neck", "head-centre"));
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
      torso: perView(chest),
      sash: perView((view) => along(view, "waist", "neck")),
      // It hangs from the back: it leans with the body, but a breath does not stretch it.
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return { scale: { x: scale.x * capeCollapse, y: scale.y }, rotate };
      }),
      head: headFollow,
      mask: headFollow,
      cowl: headFollow,
      "cowl-tie": headFollow,
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      dagger: held(1, m.tiltMain, m.sideTiltMain ?? m.tiltMain),
      "dagger-off": held(-1, m.tiltOff, m.sideTiltOff ?? m.tiltOff),
    },
  };
}

/** The Assassin as a character definition: `assemble` draws it in a view and pose. */
export const ASSASSIN: CharacterDefinition = defineCharacter({
  id: "assassin",
  // The Dervish's frame (68×88, feet at 34/68): the stabbing arm and the
  // slashing dagger stay inside it; the low figure leaves headroom.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(ASSASSIN_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: ASSASSIN_TONES,
});
