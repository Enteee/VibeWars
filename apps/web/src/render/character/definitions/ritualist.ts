/**
 * The Ritualist as a Character 2.0 definition (#5176): the fifth
 * wand-and-focus caster, and the one that stands still. Where the Monk
 * is soft and closed, the Necromancer leans in, the Mesmer is narrow
 * and flared and the Elementalist stands open with its panels flying,
 * the Ritualist is upright, grounded and ceremonial, and its cloth lies
 * in layers: a wound cloth headwrap with a knot at the crown, a
 * wrap-front raiment in the team's colour crossing left over right over
 * a bone under-robe, its short wide sleeves ending above the elbow so
 * the forearms are bare under stacked metal bangles, a broad bone sash,
 * a straight deep-teal skirt to the shin with a bone apron panel down
 * its front over ash leggings, and low soft wrapped shoes. The read is
 * "wrapped head, layered raiment, bangled arms" (#4910 §8) before the
 * wand is found.
 *
 * GW1's Ritualist sets (Shing Jea, Canthan, Seitung, Elite Canthan) are
 * a headwrap, raiment, bangles, leggings and shoes; this is that list in
 * the figure's own shapes, not any set's pieces. The headwrap is the
 * headgear and replaces legacy's feathered headdress.
 *
 * Deep teal-green and bone are its colours; the team's colour is the
 * raiment and a band through the headwrap, so it is the dominant read
 * from every side, and the metal of the bangles and the skin of the
 * forearms are the only bright pixels. It parts from the other four
 * casters by shape: a wrapped, knotted head wider than a bare one, a
 * horizontal tier where the raiment's hem lies over the skirt, bare
 * forearms with rings, and a straight skirt that neither bells, flares
 * nor parts into panels.
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * wand and the focus are the library's, shared with the Monk, the
 * Necromancer, the Mesmer and the Elementalist.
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
import { focusComponent, wandComponent, type HeldHands } from "../components/held.js";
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
 * The Ritualist's own colours. `cloth` is the deep teal-green of the
 * skirt, the sash's cord and the shoe wraps, legacy's `0x2a5a52` a step
 * deeper so it reads as the figure's own dark and never as a team;
 * `lining` is the bone of the under-robe, the apron, the sash, the
 * headwrap and the sleeve edges, the ash of the leggings a shade of it;
 * `skin` is a warm Canthan tan, on the forearms, the hands, the throat
 * and the face, the most bare arm on the caster roster; `leather` is
 * the near-black of the shoes; `wood` is the wand's dark lacquered
 * shaft, so it shows against the bare hand that holds it; `bone` is the
 * ivory of the teeth and the eyes; `magic` is the one pale spirit-green
 * of the wand's and focus's light, a pixel colour and not a light
 * source; `steel` is the focus's metal. `accent` is the pale brass of
 * the bangles, the sash clasp and the wand's collar, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side: the
 * raiment and the band through the headwrap.
 */
export const RITUALIST_TONES: CharacterPalette = {
  cloth: "#1c4f48",
  lining: "#e6ddc6",
  accent: "#f0d484",
  skin: "#c99470",
  steel: "#a9b0ad",
  wood: "#4a2a1e",
  leather: "#2a211c",
  bone: "#f2ebdc",
  magic: "#9df2dc",
  ink: "#0a0806",
  light: "#fff4e0",
};

/**
 * The body's measures in the stacker's units (one unit is the body's
 * half-width at the waist of the one-piece Dervish): `x` across the
 * figure, `z` up from the ground.
 */
export const RITUALIST_MEASURE = {
  waist: 0.3,
  waistY: 1.08,
  /** The shoulders: a hand narrower than the Elementalist's open frame. */
  shoulder: 0.43,
  shoulderY: 1.72,
  /** The skirt's hem: straight, at the shin, no wider than a stride. */
  hem: 0.46,
  hemZ: 0.2,
  /** The legs' half-spacing: a calm, grounded stance. */
  stance: 0.18,
  /** The head: round under the wrap. */
  headR: 0.25,
  headZ: 2.08,
  /** The wrap's top over the crown, and the knot above it. */
  wrapTop: 0.36,
  knotZ: 0.4,
} as const;

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The skirt's radius at height `z`: a straight cone from the waist to the hem. */
function skirtRadius(z: number): number {
  const { waist, waistY, hem, hemZ } = RITUALIST_MEASURE;
  return hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
}

/** The chest's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = RITUALIST_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold, edge or sash end on the skirt, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function skirtSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, skirtRadius(z0));
  const b = onFront(x1, z1, skirtRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/** A fold, edge or lapel on the chest, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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

/** A cone of cloth round the axis from radius `r0` at `z0` down to `r1` at `z1`, closed top and bottom. */
function cone(r0: number, z0: number, r1: number, z1: number): PathCommand[] {
  return join(
    path().move(-r0, z0).line(-r1, z1).done(),
    ringArc(0, z1, r1, Math.PI, Math.PI * 2),
    path().line(r0, z0).done(),
    ringArc(0, z0, r0, 0, Math.PI),
    CLOSE,
  );
}

const SKIN = { material: "skin", tone: "skin" } as const;
const LEATHER = { material: "leather", tone: "leather" } as const;
const BRASS = { material: "metal", tone: "accent" } as const;
/** The leggings' ash: the bone a shade down, so they are a layer of their own under the skirt. */
const ASH = cloth("lining", 0.72);

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -RITUALIST_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg under the skirt: ash leggings from the hip to the ankle, and a
 * low soft shoe, near-black, wrapped once at the instep with a teal
 * band, its rounded toe towards the camera. The leggings show under
 * the hem at every stride. Authored for the figure's right leg, screen
 * left; a mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("legging", cuff(cx, 1.0, 0.12, 0.1), ASH, 0, "cylinder"),
    shape("legging-shade", sliver(cx - 0.05, 0.9, cx - 0.05, 0.2, 0.03, 0), fold(0.2), 1, "flat"),
    shape("ankle-wrap", cuff(cx, 0.24, 0.18, 0.104), cloth("lining"), 2, "cylinder"),
    shape("shoe", cuff(cx, 0.15, 0.0, 0.105), LEATHER, 3, "cylinder"),
    shape("toe", discPath(cx, 0.02, 0.1), LEATHER, 4, "dome"),
    shape("shoe-wrap", cuff(cx, 0.11, 0.07, 0.108), cloth("cloth"), 5, "flat"),
    shape("shoe-shine", sliver(cx - 0.05, 0.07, cx - 0.02, -0.04, 0.02, 0), ridge(0.18), 6, "flat"),
  ];
}

// ------------------------------------------------------------------- skirt

/**
 * The skirt and the raiment's hem over it: a straight deep-teal cone
 * from the waist to the shin, a bone apron panel hanging down its
 * front from under the sash to a hand above the hem, and above both
 * the raiment's own hem, a short team-coloured tier edged in bone that
 * lies over the skirt's top. The tier is the layer that parts the
 * Ritualist from a robe. The same in every view: the revolve turns it.
 */
function skirt(): GeometryShape[] {
  const { waist, waistY, hem, hemZ } = RITUALIST_MEASURE;
  const top = waistY - 0.02;
  const tierZ = 0.86;
  const apronTop = tierZ + 0.02;
  const apronZ = hemZ + 0.1;
  const apronW = 0.13;
  const a0 = onFront(-apronW + 0.02, apronTop, skirtRadius(apronTop));
  const a1 = onFront(apronW - 0.02, apronTop, skirtRadius(apronTop));
  const b0 = onFront(-apronW, apronZ, skirtRadius(apronZ));
  const b1 = onFront(apronW, apronZ, skirtRadius(apronZ));
  const apron = path()
    .move(a0.x, a0.y)
    .line(a1.x, a1.y)
    .line(b1.x, b1.y)
    .cubic(b1.x - 0.05, b1.y - 0.03, b0.x + 0.05, b0.y - 0.03, b0.x, b0.y)
    .close()
    .done();
  return [
    shape("skirt", cone(waist + 0.02, top, hem, hemZ), cloth("cloth"), 0, "cylinder"),
    // The skirt's own folds, falling straight.
    shape(
      "fold-l",
      skirtSliver(0.3, top - 0.1, 0.38, hemZ + 0.1, 0.045, -0.02),
      fold(0.2),
      1,
      "flat",
    ),
    shape(
      "fold-r",
      skirtSliver(-0.3, top - 0.1, -0.38, hemZ + 0.1, 0.045, 0.02),
      fold(0.2),
      1,
      "flat",
    ),
    shape(
      "ridge-l",
      skirtSliver(0.24, top - 0.14, 0.3, hemZ + 0.12, 0.03, 0),
      ridge(0.14),
      1,
      "flat",
    ),
    shape(
      "ridge-r",
      skirtSliver(-0.24, top - 0.14, -0.3, hemZ + 0.12, 0.03, 0),
      ridge(0.14),
      1,
      "flat",
    ),
    // The hem's bone binding, a thin line all round the bottom.
    shape("hem-line", cuff(0, hemZ + 0.05, hemZ + 0.02, hem - 0.003), cloth("lining"), 2, "flat"),
    // The apron: a bone panel down the front, its edges turned under, its bottom lifted at the corners.
    shape("apron", apron, cloth("lining", 0.9), 3, "flat"),
    shape(
      "apron-edge-l",
      skirtSliver(apronW - 0.02, apronTop - 0.02, apronW - 0.01, apronZ + 0.06, 0.02, 0.01),
      fold(0.22),
      4,
      "flat",
    ),
    shape(
      "apron-edge-r",
      skirtSliver(-apronW + 0.02, apronTop - 0.02, -apronW + 0.01, apronZ + 0.06, 0.02, -0.01),
      fold(0.22),
      4,
      "flat",
    ),
    shape(
      "apron-fold",
      skirtSliver(0.03, apronTop - 0.1, 0.03, apronZ + 0.14, 0.02, 0),
      fold(0.12),
      4,
      "flat",
    ),
    // The spirit mark on the apron: a teal ring, the Ritualist's sigil, at the knee.
    shape("sigil", ellipsePath(0, 0.56, 0.06, 0.07), cloth("cloth"), 5, "flat"),
    shape("sigil-eye", ellipsePath(0, 0.56, 0.03, 0.035), cloth("lining"), 6, "flat"),
    // The raiment's hem tier: team cloth from under the sash to the hip, a bone edge along its bottom.
    shape("tier", cone(waist + 0.05, top, waist + 0.1, tierZ), cloth("team"), 7, "cylinder"),
    shape("tier-edge", cuff(0, tierZ + 0.035, tierZ, waist + 0.1), cloth("lining"), 8, "flat"),
    shape(
      "tier-fold-l",
      skirtSliver(0.2, top - 0.02, 0.24, tierZ + 0.03, 0.03, 0.01),
      fold(0.18),
      9,
      "flat",
    ),
    shape(
      "tier-fold-r",
      skirtSliver(-0.2, top - 0.02, -0.24, tierZ + 0.03, 0.03, -0.01),
      fold(0.18),
      9,
      "flat",
    ),
    // The sash's two ends hang from its knot at the figure's left hip down over the tier.
    shape(
      "sash-end-a",
      skirtSliver(0.2, top + 0.02, 0.24, 0.7, 0.06, -0.01),
      cloth("lining"),
      10,
      "flat",
    ),
    shape(
      "sash-end-b",
      skirtSliver(0.26, top + 0.02, 0.32, 0.76, 0.05, -0.02),
      cloth("lining"),
      10,
      "flat",
    ),
    shape("sash-end-tip", skirtSliver(0.21, 0.76, 0.24, 0.7, 0.05, 0), cloth("cloth"), 11, "flat"),
    shape(
      "sash-end-fold",
      skirtSliver(0.22, top - 0.04, 0.25, 0.74, 0.015, -0.01),
      fold(0.2),
      11,
      "flat",
    ),
  ];
}

// -------------------------------------------------------------------- torso

/**
 * The raiment's upper half: the team's colour from the waist to the
 * shoulders, crossed left over right down the front so a bone lapel
 * runs from the figure's left shoulder to its right hip, with the bone
 * under-robe showing in a second, narrower crossing inside it and the
 * throat bare above both. Two edges, two layers.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = RITUALIST_MEASURE;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.3, 1.3, -shoulder + 0.02, 1.6, -shoulder, shoulderY)
      .done(),
    ringArc(0, shoulderY, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder - 0.02, 1.6, 0.3, 1.3, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  // The under-robe's crossing: a V of bone from the collarbones to the breastbone.
  const l = onFront(0.17, shoulderY - 0.02, chestRadius(shoulderY - 0.02));
  const r = onFront(-0.17, shoulderY - 0.02, chestRadius(shoulderY - 0.02));
  const v = onFront(0, 1.42, chestRadius(1.42));
  const under = path()
    .move(r.x, r.y + 0.04)
    .line(v.x, v.y)
    .line(l.x, l.y + 0.04)
    .close()
    .done();
  // The throat, bare inside the under-robe's own V.
  const t = onFront(0, 1.6, chestRadius(1.6));
  const throat = path()
    .move(r.x + 0.07, r.y + 0.05)
    .line(t.x, t.y)
    .line(l.x - 0.07, l.y + 0.05)
    .close()
    .done();
  return [
    shape("body", body, cloth("team"), 0, "cylinder"),
    shape("under", under, cloth("lining"), 1, "flat"),
    shape("throat", throat, SKIN, 2, "dome"),
    shape(
      "throat-shade",
      sliver(t.x - 0.01, t.y + 0.01, t.x - 0.01, t.y + 0.1, 0.02, 0),
      fold(0.14),
      3,
      "flat",
    ),
    // The under-robe's own edges, the inner crossing.
    shape(
      "under-edge-l",
      chestSliver(0.17, shoulderY - 0.06, 0.0, 1.42, 0.02, 0.01),
      fold(0.2),
      3,
      "flat",
    ),
    shape(
      "under-edge-r",
      chestSliver(-0.17, shoulderY - 0.06, -0.0, 1.42, 0.02, -0.01),
      fold(0.2),
      3,
      "flat",
    ),
    // The lapel: the raiment's left panel crossing over the right, bone-edged, to the right hip.
    shape(
      "lapel",
      chestSliver(0.24, shoulderY - 0.02, -0.2, waistY + 0.02, 0.05, 0.02),
      cloth("lining"),
      4,
      "flat",
    ),
    shape(
      "lapel-shade",
      chestSliver(0.2, shoulderY - 0.08, -0.22, waistY + 0.04, 0.02, 0.02),
      fold(0.26),
      5,
      "flat",
    ),
    shape(
      "side-shade",
      chestSliver(0.34, 1.6, 0.26, waistY + 0.04, 0.05, 0.03),
      fold(0.16),
      5,
      "flat",
    ),
    shape(
      "side-ridge",
      chestSliver(-0.3, 1.62, -0.24, waistY + 0.08, 0.02, -0.02),
      ridge(0.14),
      5,
      "flat",
    ),
  ];
}

/** The sash: a broad bone band at the waist, a teal cord through it, a brass clasp at the figure's left front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = RITUALIST_MEASURE;
  const clasp = onFront(0.16, waistY + 0.02, waist + 0.05);
  return [
    shape(
      "sash",
      cuff(0, waistY + 0.12, waistY - 0.04, waist + 0.04),
      cloth("lining"),
      0,
      "cylinder",
    ),
    shape("sash-fold", cuff(0, waistY + 0.05, waistY + 0.03, waist + 0.042), fold(0.2), 1, "flat"),
    shape("cord", cuff(0, waistY + 0.01, waistY - 0.01, waist + 0.043), cloth("cloth"), 1, "flat"),
    shape("clasp", ellipsePath(clasp.x, clasp.y, 0.045, 0.05), BRASS, 2, "dome"),
    shape(
      "clasp-shine",
      ellipsePath(clasp.x - 0.012, clasp.y + 0.012, 0.015, 0.015),
      ridge(0.5),
      3,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand. */
const ARM_AXIS = -0.55;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/** The bangles' heights on the forearm, from the wrist up: three stacked rings. */
const BANGLES = [1.04, 1.11, 1.18] as const;

/**
 * An arm at the figure's side: the raiment's short wide sleeve in the
 * team's colour from the shoulder to above the elbow, edged in bone, a
 * bare forearm with three brass bangles stacked above the wrist, and a
 * bare hand. Authored for the figure's right arm, screen left; a
 * mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  return [
    shape("forearm", cuff(cx, 1.44, 0.96, 0.078), SKIN, 0, "cylinder"),
    shape(
      "forearm-shade",
      sliver(cx + 0.035, 1.38, cx + 0.04, 1.0, 0.025, 0.01),
      fold(0.14),
      1,
      "flat",
    ),
    // An arm marking: a thin ink line down the outer forearm, the spirit-binder's tattoo.
    shape(
      "marking",
      sliver(cx - 0.045, 1.36, cx - 0.04, 1.24, 0.012, -0.01),
      fold(0.35),
      1,
      "flat",
    ),
    ...BANGLES.map((z, i) =>
      shape(`bangle-${String(i)}`, cuff(cx, z + 0.025, z - 0.025, 0.088), BRASS, 2, "cylinder"),
    ),
    shape("sleeve", cuff(cx, 1.74, 1.46, 0.115), cloth("team"), 3, "cylinder"),
    shape("sleeve-edge", cuff(cx, 1.48, 1.44, 0.118), cloth("lining"), 4, "flat"),
    shape("sleeve-fold", sliver(cx + 0.05, 1.7, cx + 0.06, 1.5, 0.03, 0.01), fold(0.2), 5, "flat"),
    shape(
      "sleeve-ridge",
      sliver(cx - 0.04, 1.68, cx - 0.04, 1.52, 0.02, 0),
      ridge(0.14),
      5,
      "flat",
    ),
    shape("hand", discPath(cx, 0.9, 0.09), SKIN, 6, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The head: a bare tan face on a bare neck, calm, the eyes half-lidded;
 * no hair shows, the wrap covers it to the brow. Front only: the
 * revolve turns the head.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = RITUALIST_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  return [
    shape("neck", cuff(0, headZ - 0.1, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("ear-r", ellipsePath(-headR + 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("ear-l", ellipsePath(headR - 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.03), SKIN, 2, "dome"),
    shape(
      "jaw-shade",
      sliver(face.x - 0.1, face.y - 0.16, face.x + 0.1, face.y - 0.16, 0.03, -0.02),
      fold(0.2),
      3,
      "flat",
    ),
    shape("eye-r", ellipsePath(face.x - 0.09, face.y + 0.03, 0.03, 0.015), fold(0.7), 3, "flat"),
    shape("eye-l", ellipsePath(face.x + 0.09, face.y + 0.03, 0.03, 0.015), fold(0.7), 3, "flat"),
    shape(
      "brow-r",
      sliver(face.x - 0.13, face.y + 0.08, face.x - 0.05, face.y + 0.085, 0.015, 0.005),
      fold(0.4),
      3,
      "flat",
    ),
    shape(
      "brow-l",
      sliver(face.x + 0.05, face.y + 0.085, face.x + 0.13, face.y + 0.08, 0.015, 0.005),
      fold(0.4),
      3,
      "flat",
    ),
    shape(
      "mouth",
      sliver(face.x - 0.04, face.y - 0.1, face.x + 0.04, face.y - 0.1, 0.02, 0),
      fold(0.4),
      3,
      "flat",
    ),
  ];
}

/**
 * The headwrap: bone cloth wound round the head from the brow to the
 * crown in three turns, a band of the team's colour through the lowest
 * turn, and a knot at the crown with a short tail hanging at the
 * figure's left. The wrap spans the head, so it is the head's outline
 * from every heading; the knot sits on the head's axis, so it shows
 * from behind too. It never reaches the shoulders: it is no cape.
 */
function headwrap(): GeometryShape[] {
  const { headR, headZ, wrapTop, knotZ } = RITUALIST_MEASURE;
  const brow = headZ - 0.1;
  const crown = headZ + wrapTop;
  const mid = (brow + crown) / 2;
  const knot = headZ + knotZ;
  // A ring round the head shows its front lower by the projection (`onFront`): the band sits
  // at the crown's height in the body so its front lies along the brow on screen.
  const dip = 0.82 * (headR + 0.04);
  return [
    shape(
      "wrap",
      ellipsePath(0, mid, headR + 0.045, (crown - brow) / 2),
      cloth("lining"),
      0,
      "dome",
    ),
    // The band of the team's colour through the lowest turn, at the brow.
    shape(
      "band",
      cuff(0, brow + dip + 0.1, brow + dip + 0.01, headR + 0.04),
      cloth("team"),
      1,
      "cylinder",
    ),
    shape(
      "band-edge",
      cuff(0, brow + dip + 0.11, brow + dip + 0.1, headR + 0.042),
      ridge(0.2),
      2,
      "flat",
    ),
    // The turns of the cloth above it: two folds bowed across the front of the wrap.
    shape(
      "turn-a",
      sliver(-0.24, brow + 0.22, 0.24, brow + 0.22, 0.014, 0.05),
      fold(0.22),
      2,
      "flat",
    ),
    shape(
      "turn-b",
      sliver(-0.18, brow + 0.33, 0.18, brow + 0.33, 0.012, 0.04),
      fold(0.2),
      2,
      "flat",
    ),
    shape(
      "wrap-sheen",
      sliver(-0.1, crown - 0.08, 0.08, crown - 0.05, 0.03, 0.02),
      ridge(0.22),
      3,
      "flat",
    ),
    // The knot at the crown, and the tail falling from it down the figure's left.
    shape("knot", ellipsePath(0, knot, 0.075, 0.055), cloth("lining"), 4, "dome"),
    shape(
      "knot-fold",
      sliver(-0.04, knot - 0.02, 0.04, knot + 0.01, 0.015, 0.01),
      fold(0.3),
      5,
      "flat",
    ),
    shape(
      "tail",
      sliver(0.05, knot - 0.02, headR + 0.04, headZ + 0.02, 0.07, -0.05),
      cloth("team"),
      3,
      "flat",
    ),
    shape(
      "tail-tip",
      sliver(headR + 0.03, headZ + 0.04, headR + 0.05, headZ - 0.08, 0.05, -0.01),
      cloth("lining"),
      3,
      "flat",
    ),
  ];
}

// ---------------------------------------------------------------- the rig

/** The hands hang a little out from the hips; the bare hands hold the wand and the focus. */
const HAND_X = 0.57;
const HAND_Z = 1.0;

/** The hands hold the library's wand and focus at the drawn hand's height. */
const HANDS: HeldHands = { handX: HAND_X, gripZ: 0.88 };

/**
 * The body's anchors, `x` towards the figure's left. The wand hand is
 * its right, screen left when it faces the camera; the focus hand is
 * its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: RITUALIST_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: RITUALIST_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "hip-r", at: { x: -RITUALIST_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "foot-l", at: { x: RITUALIST_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -RITUALIST_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.8 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: RITUALIST_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.26, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.49, y: 0, z: 1.7 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.49, y: 0, z: 1.7 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.55, y: 0, z: 1.42 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.55, y: 0, z: 1.42 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.3;

const RITUALIST_RIG = rig("Ritualist", ATTACHMENTS, LYING_LIFT);
const { rest, offsets, onScreen, follow, perView, fallen, lyingBody, posedBody } = RITUALIST_RIG;

/** The views whose drawing is the rear's: the cape hangs over the body there. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

// --------------------------------------------------------------------- cape

/**
 * The worn cape: from the shoulders over the raiment's back to a hem
 * above the knee, so the skirt and the apron show below it. The bangles
 * and the focus are at the sides, outside it.
 */
const CAPE_CUT: CapeCut = {
  shoulderY: RITUALIST_MEASURE.shoulderY,
  waist: RITUALIST_MEASURE.waist,
  waistY: RITUALIST_MEASURE.waistY,
  top: 0.42,
  flare: 0.46,
  hem: { r: 0.5, z: 0.64, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/** The chest and the sash are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: RITUALIST_RIG.nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.6),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the raiment; the arms and the head draw over it.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(ASH),
    anchor: "hip-r",
    // Under the skirt: the leggings show under the hem and the shoes below.
    depth: -1,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(ASH),
    anchor: "hip-r",
    depth: -1,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "skirt",
    slot: "tunic",
    geometry: { h000: skirt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
    material: material(cloth("cloth")),
    depth: 0,
    // The skirt is over the legs and under the chest, which hides its top.
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: torso() },
    revolve: TORSO_REVOLVE,
    material: material(cloth("team")),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "belt",
    slot: "belt",
    geometry: { h000: belt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material(cloth("lining")),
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
    // The headgear: the wrap sits on the head and follows it through every pose.
    id: "headwrap",
    slot: "hood",
    geometry: { h000: headwrap() },
    revolve: HEAD,
    material: material(cloth("lining")),
    anchor: "neck",
    depth: 2,
    layer: "head",
  },
  wandComponent(TABLE, RITUALIST_RIG, HANDS),
  focusComponent(TABLE, RITUALIST_RIG, HANDS),
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the wand with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the skirt swinging with the legs (the waist stays). */
  readonly sway: number;
  /**
   * The wand's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
  /** Hem flare: the skirt is straight, so this stays near one. */
  readonly flare: number;
}

/**
 * `across` for an angle: the rig's lerp runs numerically from the side
 * value to the rear's, and a wand laid near tip-down (a `tilt` past 90°
 * either way) has a rear value opposite in sign to its side value, so
 * the lerp swung it the long way round through horizontal at the rear
 * quarters and the tip left the frame at h157. This turns each step the
 * short way round instead, so a wand that points down at the side and
 * down at the rear points down in between.
 */
function acrossTurn(heading: number, front: number, side: number, back: number): number {
  const turn = (from: number, to: number, t: number) => {
    const d = ((((to - from) % 360) + 540) % 360) - 180;
    return from + d * t;
  };
  return heading <= 90 ? turn(front, side, heading / 90) : turn(side, back, (heading - 90) / 90);
}

const HANG: Swing = { forward: 0, out: 5 };
const STILL: Motion = {
  bob: 0,
  breath: 0,
  // Upright: no lean in any standing pose.
  lean: 0,
  armR: HANG,
  armL: HANG,
  step: 0,
  sway: 0,
  tilt: 0,
  flare: 1,
};
/** The laying sweep: the wand arm swung out and low to the side, the tip towards the ground. */
const SWEEP: Swing = { forward: 6, out: 30, bend: 4 };
/** The focus arm in the sweep: held at the waist, the rite's still hand. */
const KEEP: Swing = { forward: 14, out: 8, bend: 36 };
/** The raise: both hands brought together before the chest, the focus lifted between them. */
const RAISE: Swing = { forward: 50, out: -8, bend: 40 };
/**
 * The standing poses. A walk is a short, even stride: the arms swing a
 * little, the skirt barely. A cast is the rite's calm channel, the focus
 * raised at the waist and the wand turned up before it. The attack pair
 * (#4920) is the rite performed: `attack-a` sweeps the wand low and
 * outward, laying a spirit down; `attack-b` raises the focus in both
 * hands before the chest, from where it is drawn down to the rest.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.012 },
  "breath-b": { ...STILL, breath: 0.025 },
  "contact-a": {
    ...STILL,
    bob: -0.02,
    armR: { forward: 14, out: 5 },
    armL: { forward: -14, out: 5 },
    step: 0.24,
    sway: 0.08,
    tilt: 4,
  },
  "pass-a": {
    ...STILL,
    bob: 0.03,
    armR: { forward: 5, out: 5 },
    armL: { forward: -5, out: 5 },
    step: 0.05,
    sway: 0.03,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.02,
    armR: { forward: -14, out: 5 },
    armL: { forward: 14, out: 5 },
    step: -0.24,
    sway: -0.08,
    tilt: -4,
  },
  "pass-b": {
    ...STILL,
    bob: 0.03,
    armR: { forward: -5, out: 5 },
    armL: { forward: 5, out: 5 },
    step: -0.05,
    sway: -0.03,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: -1,
    armR: { forward: 36, out: 14, bend: 46 },
    armL: KEEP,
    tilt: 10,
    sideTilt: 28,
    flare: 1.01,
  },
  "attack-a": {
    ...STILL,
    bob: -0.02,
    lean: 3,
    armR: SWEEP,
    armL: KEEP,
    step: 0.06,
    sway: 0.02,
    tilt: -150,
    sideTilt: -135,
    flare: 1.02,
  },
  "attack-b": {
    ...STILL,
    bob: 0.02,
    lean: -3,
    armR: RAISE,
    armL: RAISE,
    step: -0.04,
    sway: -0.02,
    tilt: 16,
    sideTilt: 34,
    flare: 1.02,
  },
};
/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";
/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The chest, the sash and
 * the cape follow the waist to the neck, the head and the wrap above it
 * the neck to the head's centre, an arm its shoulder to its hand, a leg
 * its hip to the ground, and the wand and focus the hand that holds
 * them. The skirt sways a little with the legs, and lies down with the
 * body.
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
  const { waistY } = RITUALIST_MEASURE;
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the skirt and the cape over it collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? RITUALIST_MEASURE.shoulder / RITUALIST_MEASURE.hem : 1;
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? RITUALIST_MEASURE.shoulder / capeReach : 1;
  // The hands hold the wand and the focus as the arms move. Lying, each
  // lies alongside the body on its far side, wherever the hand fell.
  const held = (hand: AnchorId, sign: number) =>
    perView((view) => {
      if (id !== "lying") {
        return {
          rotate: sign * acrossTurn(rigHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt),
        };
      }
      const axis = onScreen(at(view, "waist"), view).y;
      const off = onScreen(at(view, hand), view).y - axis;
      return {
        rotate: along(view, "waist", "neck").rotate + 180,
        translate: { x: 0, y: Math.abs(off) - off },
      };
    });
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
      skirt:
        id === "lying"
          ? perView((view) => {
              const lie = follow(
                LYING_DRAWN,
                view,
                [ground, rest("waist")],
                [fallen(ground, view), at(view, "waist")],
              );
              const to = onScreen(fallen(ground, view), view);
              return { ...lie, scale: { x: collapse, y: lie.scale.y }, translate: to };
            })
          : perView((view) => ({
              scale: { x: m.flare, y: 1 },
              deform: { shear: across(rigHeading(view), m.sway, m.sway, -m.sway), top: waistY },
            })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      // It hangs from the back: it leans with the body, but a breath does not stretch it,
      // and its hem sways with the legs. How it trails is its cape state's.
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return {
          scale: { x: scale.x * capeCollapse, y: scale.y },
          rotate,
          deform: { shear: m.sway * across(rigHeading(view), 0.6, -0.8, -0.6), top: 1.64 },
        };
      }),
      head: perView((view) => along(view, "neck", "head-centre")),
      // The wrap follows the head exactly: it bobs with it and stays on the crown.
      headwrap: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      wand: held("hand-r", 1),
      focus: held("hand-l", 0),
    },
  };
}

/** The Ritualist as a character definition: `assemble` draws it in a view and pose. */
export const RITUALIST: CharacterDefinition = defineCharacter({
  id: "ritualist",
  // The Dervish's frame (68×88, feet at 34/68): the swept wand, the
  // raised focus and the knotted wrap stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(RITUALIST_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: RITUALIST_TONES,
});
