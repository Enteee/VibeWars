/**
 * The Mesmer as a Character 2.0 definition (#5088): the third caster,
 * and the courtier among them. Where the Monk is soft and the
 * Necromancer leans in, the Mesmer is tall, slim, straight-backed and
 * flared at the edges: a fitted long coat cinched at the waist whose
 * split tails flare below the hip, a high stiff collar framing the head,
 * puffed and slashed upper sleeves over tight forearms and ivory gloves,
 * fitted hose and slim pointed shoes, and a pale half-mask across the
 * eyes under swept-back hair. The read is "elegant, tall, flared,
 * masked" (#4910 §8) before the wand is found.
 *
 * GW1's Mesmer sets (Rogue, Courtly, Performer, Enchanter, the Elegant
 * Long Coat) are a mask, attire, gloves, hose and footwear; this is that
 * list in the figure's own shapes, not any set's pieces. The mask is
 * GW1's Mesmer headgear and stays; the legacy hat does not come back.
 *
 * Jewel-toned, not dark: the coat is a mid amethyst, apart from the
 * Necromancer's plum-black by value and chroma, and from the team
 * colours by hue. The team's colour is on the cummerbund, the lapels
 * and the tails' lining, which show from every side.
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * wand and the focus are the library's, shared with the Monk and the
 * Necromancer.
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
 * The Mesmer's own colours. `cloth` is the coat's amethyst, a mid
 * value with chroma, so it parts from the Necromancer's plum-black
 * (`#2b2536`) and the legacy outfit's dusk (`profession-outfits.ts`
 * `0x3a2a4a`) at a glance; `lining` is the pale lilac in the sleeves'
 * slashes and the collar's inner face; `leather` is the near-black of
 * the shoes and the hair; `bone` is the ivory of the gloves and the
 * mask; `skin` is a light tan, so the ivory mask reads at game zoom; `magic` is the rose-violet of its light;
 * `light` is a warm rim. `accent` is gold on the buttons, the glove
 * cuffs, the wand's collar and the focus's cradle, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side: the
 * cummerbund, the lapels and the tails' lining.
 */
export const MESMER_TONES: CharacterPalette = {
  cloth: "#5a3a8e",
  lining: "#cdb9dc",
  accent: "#c9a24a",
  skin: "#c89a74",
  steel: "#b8bcc8",
  // The wand's shaft: pale lacquered wood, so it shows against the coat.
  wood: "#c8b08a",
  leather: "#241a2c",
  bone: "#f3ece0",
  magic: "#e08cff",
  ink: "#08080a",
  light: "#fff0f6",
};

/**
 * The figure's sizes, in body radii (the units of `anchors.ts`). Tall
 * and slim: a cinched waist under square, padded shoulders, the hem of
 * the tails as wide as the shoulders, and a head carried high on a
 * long neck.
 */
export const MESMER_MEASURE = {
  waist: 0.28,
  waistY: 1.1,
  /** Square shoulders, padded by the sleeves' puffs. */
  shoulder: 0.5,
  shoulderY: 1.74,
  /** The tails' hem at the knee, flared. */
  hem: 0.54,
  hemZ: 0.5,
  /** Each leg's distance from the axis: a narrow stance. */
  stance: 0.17,
  /** The head's radius and its centre: carried high. */
  headR: 0.25,
  headZ: 2.1,
  /** The collar's top: it frames the head from behind, up to the jaw. */
  collarTop: 1.97,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The tails' radius at height `z`: a cone from the waist to the hem. */
function tailRadius(z: number): number {
  const { hem, hemZ, waist, waistY } = MESMER_MEASURE;
  return hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
}

/** The chest's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = MESMER_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold or an edge on the tails, from (`x0`, `z0`) to (`x1`, `z1`), lying on their surface. */
function tailSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, tailRadius(z0));
  const b = onFront(x1, z1, tailRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/** A fold, lapel or ridge on the chest, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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
const IVORY = { material: "bone", tone: "bone" } as const;
const GOLD = { material: "metal", tone: "accent" } as const;

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -MESMER_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg under the tails: fitted hose in the coat's amethyst, a garter
 * ridge under the knee, and a slim near-black shoe whose point is
 * towards the camera. Authored for the figure's right leg, screen
 * left; a mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("hose", cuff(cx, 1.0, 0.1, 0.1), cloth("lining"), 0, "cylinder"),
    shape("hose-shade", sliver(cx - 0.05, 0.9, cx - 0.05, 0.2, 0.03, 0), fold(0.22), 1, "flat"),
    shape("garter", cuff(cx, 0.6, 0.56, 0.102), fold(0.25), 1, "flat"),
    shape("shoe", cuff(cx, 0.16, 0.0, 0.1), LEATHER, 2, "cylinder"),
    shape(
      "shoe-point",
      path()
        .move(cx - 0.09, 0.08)
        .line(cx + 0.09, 0.08)
        .line(cx + 0.05, -0.06)
        .line(cx, -0.16)
        .line(cx - 0.05, -0.06)
        .close()
        .done(),
      LEATHER,
      3,
      "dome",
    ),
    shape(
      "shoe-shine",
      sliver(cx - 0.03, 0.06, cx - 0.01, -0.08, 0.025, 0),
      ridge(0.25),
      4,
      "flat",
    ),
  ];
}

// -------------------------------------------------------------------- tails

/** How far the tails' outer corners hang below the hem's line, flaring. */
const TAIL_DROP = 0.1;
/** Where the split between the tails closes, at the hip. */
const SPLIT_Z = 0.98;

/**
 * The coat's tails: a cone from the waist to the knee, split up the
 * front to the hip so the hose show between two flared tails whose
 * outer corners hang lowest. The same in every view: the revolve turns
 * it, and the tails sway with the legs.
 */
function tails(): GeometryShape[] {
  const { hem, hemZ, waist, waistY } = MESMER_MEASURE;
  const top = waistY - 0.02;
  const corner = hemZ - TAIL_DROP;
  // The split's two edges, each from the hem's inner point up to the hip.
  const edge = (side: number): { op: "line"; x: number; y: number }[] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const x = side * (0.28 - 0.28 * t);
      const z = hemZ + 0.04 + (SPLIT_Z - hemZ - 0.04) * t;
      const at = onFront(x, z, tailRadius(z));
      return { op: "line" as const, x: at.x, y: at.y };
    });
  const leftCorner = onFront(hem - 0.02, corner, hem);
  const leftInner = onFront(0.3, hemZ + 0.02, hem);
  const rightInner = onFront(-0.3, hemZ + 0.02, hem);
  const rightCorner = onFront(-hem + 0.02, corner, hem);
  // Up the figure's right side, over the back of the waist, down the left
  // side, then the hem back across the front: out to the left corner, in
  // to the split, up it and down again, out to the right corner.
  const body = join(
    path().move(-waist, top).done(),
    ringArc(0, top, waist, Math.PI, Math.PI * 2),
    path()
      .line(hem, hemZ + 0.02)
      .line(leftCorner.x, leftCorner.y)
      .line(leftInner.x, leftInner.y)
      .done(),
    edge(1),
    edge(-1).reverse(),
    path()
      .line(rightInner.x, rightInner.y)
      .line(rightCorner.x, rightCorner.y)
      .line(-hem, hemZ + 0.02)
      .done(),
    CLOSE,
  );
  const low = hemZ + 0.1;
  return [
    shape("skirt", body, cloth("cloth"), 0, "cylinder"),
    // The lining turned out along the split, in the team's colour.
    shape(
      "lining-l",
      tailSliver(0.04, SPLIT_Z - 0.04, 0.26, low, 0.05, 0.02),
      cloth("team"),
      1,
      "flat",
    ),
    shape(
      "lining-r",
      tailSliver(-0.04, SPLIT_Z - 0.04, -0.26, low, 0.05, -0.02),
      cloth("team"),
      1,
      "flat",
    ),
    shape("fold-l", tailSliver(0.2, top - 0.06, 0.4, low, 0.05, -0.02), fold(0.2), 2, "flat"),
    shape("fold-r", tailSliver(-0.2, top - 0.06, -0.4, low, 0.05, 0.02), fold(0.2), 2, "flat"),
    shape(
      "ridge-l",
      tailSliver(0.12, top - 0.08, 0.2, low + 0.04, 0.035, 0),
      ridge(0.16),
      3,
      "flat",
    ),
    shape(
      "ridge-r",
      tailSliver(-0.12, top - 0.08, -0.2, low + 0.04, 0.035, 0),
      ridge(0.16),
      3,
      "flat",
    ),
  ];
}

// -------------------------------------------------------------------- torso

/**
 * The coat's body: fitted amethyst from the cinched waist to square
 * shoulders, a placket of gold buttons down the front, and two lapels
 * in the team's colour that open from the shoulders to the waist.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = MESMER_MEASURE;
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
  const buttons = [1.56, 1.42, 1.28].map((z, i) => {
    const at = onFront(0, z, chestRadius(z) + 0.02);
    return shape(`button-${String(i)}`, discPath(at.x, at.y, 0.028), GOLD, 5, "dome");
  });
  return [
    shape("body", body, cloth("cloth"), 0, "cylinder"),
    shape(
      "side-shade",
      chestSliver(0.36, 1.62, 0.24, waistY + 0.04, 0.06, 0.03),
      fold(0.18),
      1,
      "flat",
    ),
    // The lapels: from each shoulder in to the breastbone and down to the waist.
    shape(
      "lapel-l",
      chestSliver(0.3, 1.7, 0.06, waistY + 0.06, 0.09, 0.03),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "lapel-r",
      chestSliver(-0.3, 1.7, -0.06, waistY + 0.06, 0.09, -0.03),
      cloth("team"),
      2,
      "flat",
    ),
    shape(
      "lapel-edge-l",
      chestSliver(0.28, 1.66, 0.1, waistY + 0.08, 0.02, 0.02),
      ridge(0.2),
      3,
      "flat",
    ),
    shape("placket", chestSliver(0, 1.64, 0, waistY + 0.02, 0.03, 0), fold(0.3), 4, "flat"),
    ...buttons,
  ];
}

/** The cummerbund: a broad band in the team's colour at the waist, a gold clasp at the front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = MESMER_MEASURE;
  const clasp = onFront(0, waistY + 0.02, waist + 0.05);
  return [
    shape("band", cuff(0, waistY + 0.1, waistY - 0.06, waist + 0.04), cloth("team"), 0, "cylinder"),
    shape("band-fold", cuff(0, waistY, waistY - 0.03, waist + 0.042), fold(0.25), 1, "flat"),
    shape("clasp", ellipsePath(clasp.x, clasp.y, 0.05, 0.04), GOLD, 2, "dome"),
  ];
}

// ------------------------------------------------------------------- collar

/** The collar turns with the chest: a little deeper than it is wide. */
const COLLAR: Revolve = { axisX: 0, top: "open", bottom: "open", depth: 0.9 };
/** The collar's half-width where it leaves the shoulders, and at its top: it flares past the head. */
const COLLAR_BASE = 0.24;
const COLLAR_TOP = 0.38;

/**
 * The high stiff collar: a pale lilac fan standing from the shoulders to
 * the jaw and flaring past the head, a line of shadow inside its top
 * and a lit rim along it. From behind it hides the nape and no more.
 */
function collar(): GeometryShape[] {
  const { collarTop, shoulderY } = MESMER_MEASURE;
  const bottom = shoulderY - 0.02;
  const stand = path()
    .move(-COLLAR_BASE, bottom)
    .line(-COLLAR_TOP, collarTop)
    .line(COLLAR_TOP, collarTop)
    .line(COLLAR_BASE, bottom)
    .close()
    .done();
  return [
    shape("stand", stand, cloth("lining"), 0, "cylinder"),
    shape(
      "inner",
      sliver(
        -COLLAR_TOP + 0.04,
        collarTop - 0.03,
        COLLAR_TOP - 0.04,
        collarTop - 0.03,
        0.05,
        -0.03,
      ),
      fold(0.3),
      1,
      "flat",
    ),
    shape(
      "rim",
      sliver(-COLLAR_TOP + 0.02, collarTop - 0.01, COLLAR_TOP - 0.02, collarTop - 0.01, 0.025, 0),
      ridge(0.35),
      2,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand; the puff rides on the shoulder. */
const ARM_AXIS = -0.6;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a puffed upper sleeve slashed to show
 * its pale lining, a tight amethyst forearm, an ivory glove with a gold
 * cuff, the hand gloved. Authored for the figure's right arm, screen
 * left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  // The puff sits a little inboard, over the shoulder.
  const px = cx + 0.05;
  return [
    shape("forearm", cuff(cx, 1.5, 1.14, 0.085), cloth("cloth"), 0, "cylinder"),
    shape(
      "forearm-fold",
      sliver(cx + 0.04, 1.46, cx + 0.05, 1.18, 0.03, 0.01),
      fold(0.22),
      1,
      "flat",
    ),
    shape("puff", ellipsePath(px, 1.6, 0.2, 0.19), cloth("cloth"), 2, "dome"),
    shape(
      "slash-a",
      sliver(px - 0.1, 1.72, px - 0.12, 1.48, 0.035, -0.01),
      cloth("lining"),
      3,
      "flat",
    ),
    shape("slash-b", sliver(px, 1.76, px, 1.46, 0.04, 0), cloth("lining"), 3, "flat"),
    shape(
      "slash-c",
      sliver(px + 0.1, 1.72, px + 0.12, 1.48, 0.035, 0.01),
      cloth("lining"),
      3,
      "flat",
    ),
    shape(
      "puff-shade",
      sliver(px - 0.16, 1.62, px - 0.08, 1.44, 0.04, -0.02),
      fold(0.2),
      4,
      "flat",
    ),
    shape("glove-cuff", cuff(cx, 1.16, 1.1, 0.1), GOLD, 5, "cylinder"),
    shape("glove", cuff(cx, 1.11, 0.96, 0.09), IVORY, 6, "cylinder"),
    shape("glove-ridge", sliver(cx - 0.03, 1.08, cx - 0.03, 0.98, 0.025, 0), fold(0.14), 7, "flat"),
    shape("hand", discPath(cx, 0.9, 0.095), IVORY, 8, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The head: fair, on a long neck, under dark hair swept back from the
 * brow and gathered behind, a lock falling at the figure's right
 * temple. The mask is its own component, so it can turn away from the
 * camera and leave only its tie behind. Front only: the revolve turns
 * the head.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = MESMER_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  return [
    shape("neck", cuff(0, headZ - 0.1, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("ear-r", ellipsePath(-headR + 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("ear-l", ellipsePath(headR - 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.03), SKIN, 2, "dome"),
    shape(
      "jaw-shade",
      sliver(face.x - 0.1, face.y - 0.16, face.x + 0.1, face.y - 0.16, 0.03, -0.02),
      fold(0.22),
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
    // The hair: a cap from the brow back, swept to a gather, and a lock at the right temple.
    shape("hair", ellipsePath(0, headZ + 0.1, headR + 0.015, headR - 0.06), LEATHER, 4, "dome"),
    shape(
      "hair-lock",
      sliver(-headR + 0.03, headZ + 0.08, -headR + 0.06, headZ - 0.1, 0.05, -0.03),
      LEATHER,
      5,
      "flat",
    ),
    shape(
      "hair-sheen",
      sliver(-0.1, headZ + 0.22, 0.1, headZ + 0.24, 0.03, 0.02),
      ridge(0.28),
      6,
      "flat",
    ),
  ];
}

/**
 * The half-mask, front: a pale band across the eyes, from temple to
 * temple, with two dark eye slits and a point over the nose.
 */
function maskFront(): GeometryShape[] {
  const { headR, headZ } = MESMER_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  const y = face.y + 0.04;
  const band = path()
    .move(face.x - 0.23, y + 0.03)
    .cubic(face.x - 0.1, y + 0.1, face.x + 0.1, y + 0.1, face.x + 0.23, y + 0.03)
    .line(face.x + 0.2, y - 0.06)
    .cubic(face.x + 0.08, y - 0.09, face.x + 0.03, y - 0.12, face.x, y - 0.14)
    .cubic(face.x - 0.03, y - 0.12, face.x - 0.08, y - 0.09, face.x - 0.2, y - 0.06)
    .close()
    .done();
  return [
    shape("mask", band, IVORY, 0, "dome"),
    shape("eye-r", ellipsePath(face.x - 0.09, y, 0.035, 0.02), fold(0.8), 1, "flat"),
    shape("eye-l", ellipsePath(face.x + 0.09, y, 0.035, 0.02), fold(0.8), 1, "flat"),
    shape(
      "mask-rim",
      sliver(face.x - 0.2, y + 0.04, face.x + 0.2, y + 0.04, 0.02, 0.02),
      ridge(0.3),
      2,
      "flat",
    ),
    // The mask's lower edge throws a line of shadow on the cheeks, so the band reads on fair skin.
    shape(
      "mask-shade",
      sliver(face.x - 0.2, y - 0.07, face.x + 0.2, y - 0.07, 0.025, -0.03),
      fold(0.5),
      2,
      "flat",
    ),
  ];
}

/**
 * The half-mask from the side, the figure facing screen right: the band
 * along the face's front edge, its tie running back round the head.
 */
function maskSide(at: Point): GeometryShape[] {
  const { headR } = MESMER_MEASURE;
  const y = at.y - 0.2;
  return [
    shape(
      "tie",
      sliver(at.x - headR + 0.02, y + 0.01, at.x + 0.02, y + 0.02, 0.03, 0.02),
      LEATHER,
      0,
      "flat",
    ),
    shape(
      "mask",
      path()
        .move(at.x, y + 0.07)
        .line(at.x + headR + 0.02, y + 0.05)
        .line(at.x + headR + 0.04, y - 0.04)
        .line(at.x + 0.02, y - 0.06)
        .close()
        .done(),
      IVORY,
      1,
      "dome",
    ),
  ];
}

/** The half-mask from behind: only its tie, a dark ribbon knotted at the back of the head. */
function maskBack(at: Point): GeometryShape[] {
  const { headR } = MESMER_MEASURE;
  const y = at.y - 0.18;
  return [
    shape(
      "tie",
      sliver(at.x - headR + 0.01, y, at.x + headR - 0.01, y, 0.03, -0.01),
      LEATHER,
      0,
      "flat",
    ),
    shape("knot", ellipsePath(at.x, y, 0.035, 0.03), LEATHER, 1, "dome"),
    shape(
      "tie-end",
      sliver(at.x + 0.02, y - 0.02, at.x + 0.08, y - 0.14, 0.025, 0.02),
      LEATHER,
      1,
      "flat",
    ),
  ];
}

// ---------------------------------------------------------------- the rig

/** The hands hang a little out from the hips; the gloves hold the wand and the focus. */
const HAND_X = 0.62;
const HAND_Z = 1.0;

/** The gloves hold the library's wand and focus at the drawn hand's height. */
const HANDS: CasterHands = { handX: HAND_X, gripZ: 0.88 };

/**
 * The body's anchors, `x` towards the figure's left. The wand hand is
 * its right, screen left when it faces the camera; the focus hand is
 * its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: MESMER_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: MESMER_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "hip-r", at: { x: -MESMER_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "foot-l", at: { x: MESMER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -MESMER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.82 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: MESMER_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.26, z: 1.68 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.52, y: 0, z: 1.72 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.52, y: 0, z: 1.72 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.6, y: 0, z: 1.34 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.6, y: 0, z: 1.34 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.3;

const MESMER_RIG = rig("Mesmer", ATTACHMENTS, LYING_LIFT);
const { rest, nearest, onScreen, follow, perView, fallen, lyingBody, offsets, posedBody } =
  MESMER_RIG;

/** The views whose drawing is the rear's: the cape hangs over the body there. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/** The head's centre in the side and rear drawings, which are authored in the body's frame like the cape's. */
const HEAD_TURNED: Point = { x: 0, y: MESMER_MEASURE.headZ };

// --------------------------------------------------------------------- cape

/**
 * The worn cape: from the shoulders over the coat's back to a hem above
 * the knee, so the tails show below it.
 */
const CAPE_CUT: CapeCut = {
  shoulderY: MESMER_MEASURE.shoulderY,
  waist: MESMER_MEASURE.waist,
  waistY: MESMER_MEASURE.waistY,
  top: 0.46,
  flare: 0.54,
  hem: { r: 0.56, z: 0.66, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/** The chest and the cummerbund are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.66;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.64),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the coat; the arms and the collar draw over it.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("lining")),
    anchor: "hip-r",
    // Under the tails: the hose show between them and the shoes below.
    depth: -1,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("lining")),
    anchor: "hip-r",
    depth: -1,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "tails",
    slot: "tunic",
    geometry: { h000: tails() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
    material: material(cloth("cloth")),
    depth: 0,
    // The tails are over the legs and under the chest, which hides their top.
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
    // Behind the head from the front, so it frames it; from behind, over
    // the nape and the cape's top, where the head layer would put it under the head.
    id: "collar",
    slot: "accessories",
    geometry: { h000: collar() },
    revolve: COLLAR,
    material: material(cloth("lining")),
    anchor: "neck",
    depth: -1,
    layer: "head",
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-head-covering" }])),
    },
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
    // Over the face from the front and the side; from behind, only its tie.
    id: "mask",
    slot: "hood",
    geometry: nearest(maskFront(), maskSide(HEAD_TURNED), maskBack(HEAD_TURNED)),
    material: material(IVORY),
    anchor: "neck",
    depth: 1,
    layer: "head",
  },
  wandComponent(TABLE, MESMER_RIG, HANDS),
  focusComponent(TABLE, MESMER_RIG, HANDS),
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the wand with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the tails swinging with the legs (the waist stays). */
  readonly sway: number;
  /**
   * The wand's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
  /** Hem flare, the tails catching the turn. */
  readonly flare: number;
}

const HANG: Swing = { forward: 0, out: 4 };
const STILL: Motion = {
  bob: 0,
  breath: 0,
  // Straight-backed: no lean in any standing pose.
  lean: 0,
  armR: HANG,
  armL: HANG,
  step: 0,
  sway: 0,
  tilt: 0,
  flare: 1,
};

/**
 * The standing poses. A walk is a stride with the chin up: the arms
 * swing, the tails swing after the legs. A cast is a flourish, the wand
 * raised in a bent arm and the off-hand open to the side. The attack
 * pair (#4920) is the flourish held: `attack-a` sweeps the wand up in a
 * high arc, the off-hand open; `attack-b` snaps it out to the side,
 * the body turning after it and the tails flaring.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.015 },
  "breath-b": { ...STILL, breath: 0.03 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 16, out: 4 },
    armL: { forward: -16, out: 4 },
    step: 0.26,
    sway: 0.12,
    tilt: 5,
  },
  "pass-a": {
    ...STILL,
    bob: 0.04,
    armR: { forward: 5, out: 4 },
    armL: { forward: -5, out: 4 },
    step: 0.06,
    sway: 0.04,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -16, out: 4 },
    armL: { forward: 16, out: 4 },
    step: -0.26,
    sway: -0.12,
    tilt: -5,
  },
  "pass-b": {
    ...STILL,
    bob: 0.04,
    armR: { forward: -5, out: 4 },
    armL: { forward: 5, out: 4 },
    step: -0.06,
    sway: -0.04,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: -2,
    armR: { forward: 30, out: 20, bend: 70 },
    armL: { forward: 12, out: 34, bend: 20 },
    tilt: -16,
    sideTilt: 20,
    flare: 1.02,
  },
  "attack-a": {
    ...STILL,
    bob: 0.03,
    lean: -3,
    armR: { forward: 10, out: 35, bend: 90 },
    armL: { forward: 14, out: 36, bend: 14 },
    step: 0.06,
    sway: -0.04,
    tilt: -34,
    sideTilt: -24,
    flare: 1.03,
  },
  "attack-b": {
    ...STILL,
    bob: -0.02,
    lean: -4,
    armR: { forward: 8, out: 23, bend: 0 },
    armL: { forward: -6, out: 10 },
    step: -0.12,
    sway: 0.12,
    tilt: -38,
    sideTilt: 44,
    flare: 1.08,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The chest, the
 * cummerbund, the collar and the cape follow the waist to the neck, the
 * head and the mask the neck to the head's centre, an arm its shoulder
 * to its hand, a leg its hip to the ground, and the wand and focus the
 * hand that holds them. The tails sway and flare with the legs, and lie
 * down with the body.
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
  const { waistY } = MESMER_MEASURE;
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the tails and the cape over them collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? MESMER_MEASURE.shoulder / MESMER_MEASURE.hem : 1;
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? MESMER_MEASURE.shoulder / capeReach : 1;
  // The hands hold the wand and the focus as the arms swing. Lying, each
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
      tails:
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
      collar: perView((view) => along(view, "waist", "neck")),
      // It hangs from the back: it leans with the body, but a breath does not stretch it,
      // and its hem sways with the legs. How it trails is its cape state's.
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return {
          scale: { x: scale.x * capeCollapse, y: scale.y },
          rotate,
          deform: { shear: m.sway * across(rigHeading(view), 0.6, -0.8, -0.6), top: 1.66 },
        };
      }),
      head: perView((view) => along(view, "neck", "head-centre")),
      mask: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      wand: held("hand-r", 1),
      focus: held("hand-l", 0),
    },
  };
}

/** The Mesmer as a character definition: `assemble` draws it in a view and pose. */
export const MESMER: CharacterDefinition = defineCharacter({
  id: "mesmer",
  // The Dervish's frame (68×88, feet at 34/68): the raised wand, the
  // flared tails and the high collar stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(MESMER_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: MESMER_TONES,
});
