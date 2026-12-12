/**
 * The Elementalist as a Character 2.0 definition (#5156): the fourth
 * wand-and-focus caster, and the one that stands open. Where the Monk
 * is soft and closed, the Necromancer leans in and the Mesmer is narrow
 * and flared, the Elementalist is upright and open at the chest and the
 * arms, and its cloth flows up and out: a long crimson robe split up the
 * front to the hip into two panels that part over the stride and flare
 * back in the cast, bare pale shoulders and upper arms over long gloves
 * from the elbow down, a deep open neck under a thin gold torc, and a
 * bright gem floating a clear gap above the brow, GW1's Elementalist
 * "eye". The read is "open, upright, flowing, a floating light at the
 * brow" (#4910 §8) before the wand is found.
 *
 * GW1's Elementalist sets (Flameforged, Stormforged, Shing Jea, Istani)
 * are an eye or aura, robes, gloves, leggings and shoes; this is that
 * list in the figure's own shapes, not any set's pieces. The eye is the
 * headgear and floats: it is never attached to the head.
 *
 * Warm, not dark and not jewel-toned: the robe is a deep crimson with
 * gold-cream lining and gold trim, apart from the Monk's pale cloth,
 * the Necromancer's near-black and the Mesmer's amethyst, and apart
 * from both team colours by value. The team's colour is on the chest
 * sash, the waist wrap and the hem band, which show from every side.
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * wand and the focus are the library's, shared with the Monk, the
 * Necromancer and the Mesmer.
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
import { focusComponent, wandComponent, type CasterHands } from "../components/held.js";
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
  flat,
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
 * The Elementalist's own colours. `cloth` is the robe's crimson, deep
 * in value so it parts from the foe's salmon (`FOE_COLOUR`) and from the
 * legacy outfit's brown-red (`profession-outfits.ts` `0x5a2a22`) by
 * saturation; `lining` is the gold-cream turned out along the split and
 * inside the panels; `skin` is pale, the most skin on the roster, at
 * the chest, the shoulders and the upper arms; `leather` is the dark
 * brown of the leggings, the shoes and the hair; `wood` is the wand's
 * pale ash shaft, so it shows against the crimson glove; `bone` is the
 * ivory of the teeth and the eye's whites; `magic` is the one bright
 * gold of the floating eye and of the wand's and focus's light, a pixel
 * colour and not a light source. `accent` is gold on the torc, the
 * armlets, the glove cuffs, the shoe buckles, the wand's collar and the
 * focus's cradle, which a secondary profession's accent replaces
 * (#4919). `team` comes from the side: the sash, the waist wrap and the
 * hem band.
 */
export const ELEMENTALIST_TONES: CharacterPalette = {
  cloth: "#8e2630",
  lining: "#e8c583",
  accent: "#d9a73c",
  skin: "#ecc9a8",
  steel: "#b8b0a8",
  wood: "#d9c59a",
  leather: "#3b2316",
  bone: "#f4ead8",
  magic: "#ffd24d",
  ink: "#0a0806",
  light: "#fff4e0",
};

/**
 * The figure's sizes, in body radii (the units of `anchors.ts`).
 * Upright and open: light shoulders a little wider than the waist, a
 * long robe to the shin whose hem is the widest thing on it, and a
 * head carried level over a bare neck, the eye floating above.
 */
export const ELEMENTALIST_MEASURE = {
  waist: 0.32,
  waistY: 1.08,
  /** Light, bare shoulders: no mantle, no puff. */
  shoulder: 0.46,
  shoulderY: 1.72,
  /** The robe's hem at the shin, the widest line of the figure. */
  hem: 0.58,
  hemZ: 0.2,
  /** Each leg's distance from the axis: an open stance. */
  stance: 0.2,
  /** The head's radius and its centre: carried level. */
  headR: 0.25,
  headZ: 2.08,
  /** The floating eye's centre and radius: a clear gap above the hair. */
  eyeZ: 2.56,
  eyeR: 0.06,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The robe's radius at height `z`: a cone from the waist to the hem. */
function skirtRadius(z: number): number {
  const { hem, hemZ, waist, waistY } = ELEMENTALIST_MEASURE;
  return hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
}

/** The chest's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = ELEMENTALIST_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold, edge or sash end on the robe, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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

/** A fold, sash or edge on the chest, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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
const GOLD = { material: "metal", tone: "accent" } as const;

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -ELEMENTALIST_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg under the robe: dark fitted leggings, and a low leather shoe
 * with a gold buckle, its rounded toe towards the camera. The leggings
 * show in the slit at every stride. Authored for the figure's right
 * leg, screen left; a mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("legging", cuff(cx, 1.0, 0.12, 0.1), cloth("leather"), 0, "cylinder"),
    shape("legging-shade", sliver(cx - 0.05, 0.9, cx - 0.05, 0.2, 0.03, 0), fold(0.22), 1, "flat"),
    shape("knee", sliver(cx - 0.04, 0.58, cx + 0.04, 0.58, 0.025, -0.01), ridge(0.12), 1, "flat"),
    shape("shoe", cuff(cx, 0.15, 0.0, 0.105), LEATHER, 2, "cylinder"),
    shape("toe", discPath(cx, 0.02, 0.1), LEATHER, 3, "dome"),
    shape("buckle", ellipsePath(cx, 0.12, 0.035, 0.025), GOLD, 4, "dome"),
    shape("shoe-shine", sliver(cx - 0.05, 0.08, cx - 0.02, -0.04, 0.02, 0), ridge(0.2), 5, "flat"),
  ];
}

// -------------------------------------------------------------------- robe

/** How far the panels' outer corners hang below the hem's line, flaring. */
const PANEL_DROP = 0.08;
/** Where the split between the panels closes, at the hip. */
const SPLIT_Z = 0.92;
/** The split's half-width at the hem: how far the panels stand open at rest. */
const SPLIT_OPEN = 0.22;

/**
 * The robe's skirt: a cone from the waist to the shin, split up the
 * front to the hip into two panels that stand open at the hem, so the
 * leggings show between them and the gold-cream lining turns out along
 * each edge; the hem band and two sash ends in the team's colour. The
 * same in every view: the revolve turns it, and the panels sway with
 * the legs and flare in the cast.
 */
function skirt(): GeometryShape[] {
  const { hem, hemZ, waist, waistY } = ELEMENTALIST_MEASURE;
  const top = waistY - 0.02;
  const corner = hemZ - PANEL_DROP;
  // The split's two edges, each from the hem's inner point up to the hip.
  const edge = (side: number): { op: "line"; x: number; y: number }[] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const x = side * (SPLIT_OPEN - SPLIT_OPEN * t);
      const z = hemZ + 0.03 + (SPLIT_Z - hemZ - 0.03) * t;
      const at = onFront(x, z, skirtRadius(z));
      return { op: "line" as const, x: at.x, y: at.y };
    });
  const leftCorner = onFront(hem - 0.02, corner, hem);
  const leftInner = onFront(SPLIT_OPEN + 0.02, hemZ + 0.01, hem);
  const rightInner = onFront(-SPLIT_OPEN - 0.02, hemZ + 0.01, hem);
  const rightCorner = onFront(-hem + 0.02, corner, hem);
  // Up the figure's right side, over the back of the waist, down the left
  // side, then the hem back across the front: out to the left corner, in
  // to the split, up it and down again, out to the right corner.
  const body = join(
    path().move(-waist, top).done(),
    ringArc(0, top, waist, Math.PI, Math.PI * 2),
    path()
      .line(hem, hemZ + 0.01)
      .line(leftCorner.x, leftCorner.y)
      .line(leftInner.x, leftInner.y)
      .done(),
    edge(1),
    edge(-1).reverse(),
    path()
      .line(rightInner.x, rightInner.y)
      .line(rightCorner.x, rightCorner.y)
      .line(-hem, hemZ + 0.01)
      .done(),
    CLOSE,
  );
  const low = hemZ + 0.08;
  return [
    shape("skirt", body, cloth("cloth"), 0, "cylinder"),
    // The lining turned out along the split, gold-cream.
    shape(
      "lining-l",
      skirtSliver(0.04, SPLIT_Z - 0.04, SPLIT_OPEN - 0.02, low, 0.06, 0.03),
      cloth("lining"),
      1,
      "flat",
    ),
    shape(
      "lining-r",
      skirtSliver(-0.04, SPLIT_Z - 0.04, -SPLIT_OPEN + 0.02, low, 0.06, -0.03),
      cloth("lining"),
      1,
      "flat",
    ),
    // The hem band, in the team's colour, from each corner in to the split.
    shape(
      "hem-l",
      skirtSliver(hem - 0.08, hemZ + 0.04, SPLIT_OPEN + 0.04, hemZ + 0.05, 0.07, 0.03),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "hem-r",
      skirtSliver(-hem + 0.08, hemZ + 0.04, -SPLIT_OPEN - 0.04, hemZ + 0.05, 0.07, -0.03),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "fold-l",
      skirtSliver(0.22, top - 0.06, 0.42, low + 0.08, 0.05, -0.02),
      fold(0.2),
      3,
      "flat",
    ),
    shape(
      "fold-r",
      skirtSliver(-0.22, top - 0.06, -0.42, low + 0.08, 0.05, 0.02),
      fold(0.2),
      3,
      "flat",
    ),
    shape(
      "ridge-l",
      skirtSliver(0.12, top - 0.08, 0.3, low + 0.06, 0.035, 0),
      ridge(0.16),
      4,
      "flat",
    ),
    shape(
      "ridge-r",
      skirtSliver(-0.12, top - 0.08, -0.3, low + 0.06, 0.035, 0),
      ridge(0.16),
      4,
      "flat",
    ),
    // The waist wrap's two ends hang down the figure's left panel and sway with it.
    shape(
      "sash-end-a",
      skirtSliver(0.1, top - 0.02, 0.16, 0.62, 0.07, -0.02),
      cloth("team"),
      5,
      "flat",
    ),
    shape(
      "sash-end-b",
      skirtSliver(0.17, top - 0.02, 0.26, 0.7, 0.06, -0.03),
      cloth("team"),
      5,
      "flat",
    ),
    shape(
      "sash-end-fold",
      skirtSliver(0.12, top - 0.1, 0.17, 0.66, 0.02, -0.02),
      fold(0.2),
      6,
      "flat",
    ),
  ];
}

// -------------------------------------------------------------------- torso

/**
 * The robe's bodice: crimson from the waist to light bare shoulders,
 * open down the breastbone to show the pale chest, with a sash in the
 * team's colour from the figure's right shoulder to its left hip over
 * the open front.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = ELEMENTALIST_MEASURE;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.32, 1.3, -shoulder + 0.02, 1.58, -shoulder, shoulderY)
      .done(),
    ringArc(0, shoulderY, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder - 0.02, 1.58, 0.32, 1.3, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  // The open neck: a deep V of skin from the collarbones to below the breastbone.
  const l = onFront(0.2, shoulderY - 0.02, chestRadius(shoulderY - 0.02));
  const r = onFront(-0.2, shoulderY - 0.02, chestRadius(shoulderY - 0.02));
  const v = onFront(0, 1.3, chestRadius(1.3));
  const chest = path()
    .move(r.x, r.y + 0.04)
    .cubic(r.x + 0.04, r.y - 0.1, v.x - 0.04, v.y + 0.08, v.x, v.y)
    .cubic(v.x + 0.04, v.y + 0.08, l.x - 0.04, l.y - 0.1, l.x, l.y + 0.04)
    .close()
    .done();
  return [
    shape("body", body, cloth("cloth"), 0, "cylinder"),
    shape("chest", chest, SKIN, 1, "dome"),
    shape(
      "chest-shade",
      sliver(v.x - 0.01, v.y + 0.02, v.x - 0.01, v.y + 0.2, 0.02, 0),
      fold(0.16),
      2,
      "flat",
    ),
    shape(
      "side-shade",
      chestSliver(0.36, 1.6, 0.26, waistY + 0.04, 0.06, 0.03),
      fold(0.18),
      2,
      "flat",
    ),
    // The lapel edges where the robe opens, gold-cream lining turned out.
    shape(
      "edge-l",
      chestSliver(0.22, shoulderY - 0.04, 0.03, 1.3, 0.035, 0.02),
      cloth("lining"),
      3,
      "flat",
    ),
    shape(
      "edge-r",
      chestSliver(-0.22, shoulderY - 0.04, -0.03, 1.3, 0.035, -0.02),
      cloth("lining"),
      3,
      "flat",
    ),
    // The sash: from the right shoulder across the chest to the left hip.
    shape(
      "sash",
      chestSliver(-0.34, 1.68, 0.2, waistY + 0.06, 0.13, 0.03),
      cloth("team"),
      4,
      "flat",
    ),
    shape(
      "sash-edge",
      chestSliver(-0.3, 1.62, 0.16, waistY + 0.1, 0.02, 0.03),
      ridge(0.22),
      5,
      "flat",
    ),
    shape(
      "sash-fold",
      chestSliver(-0.26, 1.5, 0.1, waistY + 0.14, 0.02, 0.02),
      fold(0.22),
      5,
      "flat",
    ),
  ];
}

/** The waist wrap: a broad band in the team's colour, a knot at the figure's left front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = ELEMENTALIST_MEASURE;
  const knot = onFront(0.14, waistY, waist + 0.05);
  return [
    shape("wrap", cuff(0, waistY + 0.1, waistY - 0.06, waist + 0.04), cloth("team"), 0, "cylinder"),
    shape("wrap-fold", cuff(0, waistY + 0.01, waistY - 0.02, waist + 0.042), fold(0.25), 1, "flat"),
    shape("knot", ellipsePath(knot.x, knot.y, 0.055, 0.045), cloth("team"), 2, "dome"),
    shape(
      "knot-shade",
      ellipsePath(knot.x + 0.01, knot.y - 0.01, 0.03, 0.02),
      fold(0.3),
      3,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand. */
const ARM_AXIS = -0.56;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a bare pale upper arm under a small
 * crimson shoulder cap, a gold armlet, a long crimson glove from a gold
 * cuff at the elbow down over the hand. Authored for the figure's right
 * arm, screen left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  return [
    shape("upper-arm", cuff(cx, 1.7, 1.36, 0.085), SKIN, 0, "cylinder"),
    shape("arm-shade", sliver(cx + 0.04, 1.62, cx + 0.05, 1.4, 0.03, 0.01), fold(0.16), 1, "flat"),
    shape("shoulder-cap", ellipsePath(cx + 0.03, 1.72, 0.14, 0.08), cloth("cloth"), 2, "dome"),
    shape(
      "cap-edge",
      sliver(cx - 0.1, 1.66, cx + 0.14, 1.66, 0.02, -0.02),
      cloth("lining"),
      3,
      "flat",
    ),
    shape("armlet", cuff(cx, 1.56, 1.52, 0.09), GOLD, 3, "cylinder"),
    shape("glove-cuff", cuff(cx, 1.38, 1.3, 0.1), GOLD, 4, "cylinder"),
    shape("glove", cuff(cx, 1.31, 0.96, 0.088), cloth("cloth"), 5, "cylinder"),
    shape("glove-fold", sliver(cx + 0.04, 1.26, cx + 0.05, 1.0, 0.03, 0.01), fold(0.22), 6, "flat"),
    shape("glove-ridge", sliver(cx - 0.03, 1.24, cx - 0.03, 1.02, 0.02, 0), ridge(0.14), 6, "flat"),
    shape("hand", discPath(cx, 0.9, 0.095), cloth("cloth"), 7, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The head: pale, on a bare neck with a thin gold torc at its base,
 * dark hair swept back from a parted fringe and gathered behind, a lock
 * at the figure's right temple. The face is bare: there is no hat and
 * no mask, the eye floats above. Front only: the revolve turns the head.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = ELEMENTALIST_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  return [
    shape("neck", cuff(0, headZ - 0.1, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("torc", cuff(0, 1.86, 1.82, 0.115), GOLD, 1, "cylinder"),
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
    shape("eye-r", ellipsePath(face.x - 0.09, face.y + 0.03, 0.03, 0.02), fold(0.7), 3, "flat"),
    shape("eye-l", ellipsePath(face.x + 0.09, face.y + 0.03, 0.03, 0.02), fold(0.7), 3, "flat"),
    shape(
      "brow-r",
      sliver(face.x - 0.13, face.y + 0.08, face.x - 0.05, face.y + 0.09, 0.015, 0.01),
      fold(0.45),
      3,
      "flat",
    ),
    shape(
      "brow-l",
      sliver(face.x + 0.05, face.y + 0.09, face.x + 0.13, face.y + 0.08, 0.015, 0.01),
      fold(0.45),
      3,
      "flat",
    ),
    shape(
      "mouth",
      sliver(face.x - 0.05, face.y - 0.1, face.x + 0.05, face.y - 0.1, 0.02, 0),
      fold(0.4),
      3,
      "flat",
    ),
    // The hair: a cap from the brow back, parted, swept to a gather, and a lock at the right temple.
    shape("hair", ellipsePath(0, headZ + 0.1, headR + 0.015, headR - 0.06), LEATHER, 4, "dome"),
    shape(
      "fringe",
      sliver(-headR + 0.04, headZ + 0.14, 0.06, headZ + 0.06, 0.05, -0.03),
      LEATHER,
      5,
      "flat",
    ),
    shape(
      "hair-lock",
      sliver(-headR + 0.02, headZ + 0.06, -headR + 0.05, headZ - 0.12, 0.045, -0.03),
      LEATHER,
      5,
      "flat",
    ),
    shape(
      "hair-sheen",
      sliver(-0.12, headZ + 0.2, 0.08, headZ + 0.24, 0.03, 0.02),
      ridge(0.26),
      6,
      "flat",
    ),
  ];
}

/**
 * The floating eye: a small gem in a gold setting, hanging a clear gap
 * above the hair, on the head's axis so it turns with the head and
 * shows from every heading; from behind it is the glint above the
 * crown. Its light is the one bright gold of the palette, drawn as a
 * pixel colour and not as a light. It is not attached: nothing joins it
 * to the head, and the gap below it stays at every heading.
 */
function eye(): GeometryShape[] {
  const { eyeZ, eyeR } = ELEMENTALIST_MEASURE;
  return [
    shape("setting", discPath(0, eyeZ, eyeR + 0.015), GOLD, 0, "dome"),
    shape("gem", discPath(0, eyeZ, eyeR), flat("magic"), 1, "flat"),
    shape("gem-core", discPath(-0.012, eyeZ + 0.012, eyeR * 0.45), ridge(0.7), 2, "flat"),
  ];
}

// ---------------------------------------------------------------- the rig

/** The hands hang a little out from the hips; the gloves hold the wand and the focus. */
const HAND_X = 0.58;
const HAND_Z = 1.0;

/** The gloves hold the library's wand and focus at the drawn hand's height. */
const HANDS: CasterHands = { handX: HAND_X, gripZ: 0.88 };

/**
 * The body's anchors, `x` towards the figure's left. The wand hand is
 * its right, screen left when it faces the camera; the focus hand is
 * its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: ELEMENTALIST_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: ELEMENTALIST_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "hip-r", at: { x: -ELEMENTALIST_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "foot-l", at: { x: ELEMENTALIST_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -ELEMENTALIST_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.8 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: ELEMENTALIST_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.26, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.5, y: 0, z: 1.7 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.5, y: 0, z: 1.7 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.56, y: 0, z: 1.34 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.56, y: 0, z: 1.34 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.3;

const ELEMENTALIST_RIG = rig("Elementalist", ATTACHMENTS, LYING_LIFT);
const { rest, offsets, onScreen, follow, perView, fallen, lyingBody, posedBody } = ELEMENTALIST_RIG;

/** The views whose drawing is the rear's: the cape hangs over the body there. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

// --------------------------------------------------------------------- cape

/**
 * The worn cape: from the shoulders over the robe's back to a hem above
 * the knee, so the panels and the hem band show below it.
 */
const CAPE_CUT: CapeCut = {
  shoulderY: ELEMENTALIST_MEASURE.shoulderY,
  waist: ELEMENTALIST_MEASURE.waist,
  waistY: ELEMENTALIST_MEASURE.waistY,
  top: 0.44,
  flare: 0.5,
  hem: { r: 0.54, z: 0.62, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/** The chest and the wrap are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: ELEMENTALIST_RIG.nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.6),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the robe; the arms and the head draw over it.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("leather")),
    anchor: "hip-r",
    // Under the panels: the leggings show between them and the shoes below.
    depth: -1,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("leather")),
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
    // The panels are over the legs and under the chest, which hides their top.
    layer: "legs",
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
    id: "belt",
    slot: "belt",
    geometry: { h000: belt() },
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
    // The headgear: the eye floats above the hair, on the head's axis, and
    // follows the head through every pose; a clear gap stays below it.
    id: "eye",
    slot: "hood",
    geometry: { h000: eye() },
    revolve: HEAD,
    material: material(GOLD),
    anchor: "neck",
    depth: 2,
    layer: "head",
  },
  wandComponent(TABLE, ELEMENTALIST_RIG, HANDS),
  focusComponent(TABLE, ELEMENTALIST_RIG, HANDS),
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the wand with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the panels swinging with the legs (the waist stays). */
  readonly sway: number;
  /**
   * The wand's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
  /** Hem flare, the panels catching the turn or the channel's wind. */
  readonly flare: number;
}

const HANG: Swing = { forward: 0, out: 6 };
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

/** The two-handed channel's lift: both arms the same, raised overhead. */
const LIFT: Swing = { forward: 126, out: 20, bend: 30 };
/** The two-handed channel's push: both arms the same, forward and palms out. */
const PUSH: Swing = { forward: 54, out: 10, bend: 10 };

/**
 * The standing poses. A walk is an open stride: the arms swing, the
 * panels part and swing after the legs. A cast is a two-handed channel,
 * the wand and the focus raised together before the chest. The attack
 * pair (#4920) is the channel held: `attack-a` lifts the wand and the
 * focus together overhead; `attack-b` pushes both hands forward, palms
 * out, and the panels flare back.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.015 },
  "breath-b": { ...STILL, breath: 0.03 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 18, out: 6 },
    armL: { forward: -18, out: 6 },
    step: 0.28,
    sway: 0.14,
    tilt: 5,
  },
  "pass-a": {
    ...STILL,
    bob: 0.04,
    armR: { forward: 6, out: 6 },
    armL: { forward: -6, out: 6 },
    step: 0.06,
    sway: 0.05,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -18, out: 6 },
    armL: { forward: 18, out: 6 },
    step: -0.28,
    sway: -0.14,
    tilt: -5,
  },
  "pass-b": {
    ...STILL,
    bob: 0.04,
    armR: { forward: -6, out: 6 },
    armL: { forward: 6, out: 6 },
    step: -0.06,
    sway: -0.05,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: -2,
    armR: { forward: 40, out: 16, bend: 50 },
    armL: { forward: 40, out: 16, bend: 50 },
    tilt: 8,
    sideTilt: 30,
    flare: 1.04,
  },
  "attack-a": {
    ...STILL,
    bob: 0.03,
    lean: -5,
    armR: LIFT,
    armL: LIFT,
    step: 0.04,
    sway: -0.03,
    tilt: 22,
    sideTilt: -8,
    flare: 1.05,
  },
  "attack-b": {
    ...STILL,
    bob: -0.02,
    lean: 7,
    armR: PUSH,
    armL: PUSH,
    step: -0.12,
    sway: 0.1,
    tilt: -14,
    sideTilt: 42,
    flare: 1.12,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The chest, the wrap and
 * the cape follow the waist to the neck, the head and the eye above it
 * the neck to the head's centre, an arm its shoulder to its hand, a leg
 * its hip to the ground, and the wand and focus the hand that holds
 * them. The panels sway and flare with the legs, and lie down with the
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
  const { waistY } = ELEMENTALIST_MEASURE;
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the panels and the cape over them collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? ELEMENTALIST_MEASURE.shoulder / ELEMENTALIST_MEASURE.hem : 1;
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? ELEMENTALIST_MEASURE.shoulder / capeReach : 1;
  // The hands hold the wand and the focus as the arms move. Lying, each
  // lies alongside the body on its far side, wherever the hand fell.
  const held = (hand: AnchorId, sign: number) =>
    perView((view) => {
      if (id !== "lying") {
        return {
          rotate: sign * across(rigHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt),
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
      // The eye follows the head exactly: it bobs with it and lies off its crown.
      eye: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      wand: held("hand-r", 1),
      focus: held("hand-l", 0),
    },
  };
}

/** The Elementalist as a character definition: `assemble` draws it in a view and pose. */
export const ELEMENTALIST: CharacterDefinition = defineCharacter({
  id: "elementalist",
  // The Dervish's frame (68×88, feet at 34/68): the lifted wand and
  // focus, the flared panels and the floating eye stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(ELEMENTALIST_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: ELEMENTALIST_TONES,
});
