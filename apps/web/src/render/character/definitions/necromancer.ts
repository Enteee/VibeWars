/**
 * The Necromancer as a Character 2.0 definition (#5083): the second
 * caster, and the Monk's opposite. Where the Monk is soft, pale and
 * vertical, the Necromancer is dark, thin, spiky and leans in: a gaunt,
 * hunched figure in a ragged knee-length tunic torn into points at the
 * hem, bone spikes on leather shoulder caps, crossed straps and bone
 * trinkets on the chest, wrapped shins over heavy boots, long gloves,
 * and a bare, pale grey head with a ritual scar across the brow. No
 * cowl: against the darkest body on the roster, the pale head is the
 * read, so nothing covers it. The read is "dark, thin, spiky, bone"
 * (#4910 §8) before the wand is found.
 *
 * GW1's Necromancer sets (Cabal, Necrotic, Profane, Cultist) are a face
 * scar pattern, tunic, gloves, leggings and boots, with no helm; this is
 * that list in the figure's own shapes, not any set's pieces.
 *
 * Dark without vanishing: the team's colour is on the straps and the
 * belt, which show from every side, and the bone and the cool rim light
 * carry the silhouette against basalt, its own shadow and night.
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * wand and the focus are the library's, shared with the Monk.
 */
import { project, ringArc, type WorldPoint } from "../../camera.js";
import { ellipsePath, path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import { focus, wand } from "../components/casting-tmp.js";
import {
  CAPE_SWAY_REACH,
  capeStates,
  sideWornCape,
  wornCape,
  type CapeCut,
} from "../components/garments.js";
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
  moved,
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
} from "../definition.js";
import { type ToneId, discPath } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import type { Transform } from "../transform.js";

/**
 * The Necromancer's own colours. `cloth` is the tunic's plum-black, a
 * shade cooler than the legacy outfit's (`profession-outfits.ts`
 * `0x2e2a38`), so it parts from basalt and warm shadow by hue, not by
 * value; `lining` is the dusk violet of the shin wraps and glove cuffs,
 * the lightest of its darks; `leather` is the near-black of boots,
 * gloves and shoulder caps; `skin` is pale grey; `magic` is the sickly
 * green of its light; `light` is a cool rim. `accent` is tarnished
 * brass on the wand's collar, the focus's cradle and the belt's buckle,
 * which a secondary profession's accent replaces (#4919). `team` comes
 * from the side: the crossed straps and the belt.
 */
export const NECROMANCER_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#2b2536",
  lining: "#56506a",
  accent: "#8c7f5a",
  skin: "#b8b2b6",
  steel: "#7d848e",
  // The wand's shaft: bleached, like old bone, so it shows against the tunic.
  wood: "#8a7a66",
  leather: "#2a1e1e",
  bone: "#e6dcc4",
  magic: "#8ee884",
  ink: "#08080a",
  light: "#eee8ff",
};

/**
 * The figure's sizes, in body radii (the units of `anchors.ts`). Gaunt:
 * the narrowest waist and shoulders on the roster; the spikes, not the
 * shoulders, make the width.
 */
export const NECROMANCER_MEASURE = {
  waist: 0.3,
  waistY: 1.06,
  /** Narrow, bony shoulders under the caps. */
  shoulder: 0.46,
  shoulderY: 1.7,
  /** The tunic's hem at the knee, a little flared: the wrapped shins show under it. */
  hem: 0.5,
  hemZ: 0.5,
  /** Each leg's distance from the axis. */
  stance: 0.19,
  /** The head's radius and its centre: a bare, slightly tall head. */
  headR: 0.26,
  headZ: 2.0,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The tunic's radius at height `z`: a cone from the waist to the hem. */
function tunicRadius(z: number): number {
  const { hem, hemZ, waist, waistY } = NECROMANCER_MEASURE;
  return hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
}

/** The chest's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = NECROMANCER_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold or ridge on the tunic, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function tunicSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, tunicRadius(z0));
  const b = onFront(x1, z1, tunicRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/** A fold, strap or ridge on the chest, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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

/** A bone spike: a narrow triangle from a base at (`bx`, `bz`) to its tip. */
function spike(bx: number, bz: number, tx: number, tz: number, halfWidth: number): PathCommand[] {
  return path()
    .move(bx - halfWidth, bz)
    .line(tx, tz)
    .line(bx + halfWidth, bz)
    .close()
    .done();
}

const SKIN = { material: "skin", tone: "skin" } as const;
const LEATHER = { material: "leather", tone: "leather" } as const;
const BONE = { material: "bone", tone: "bone" } as const;

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -NECROMANCER_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg under the tunic: the shin wrapped in dusk-violet cloth, its
 * bands crossing, over a heavy black boot with a turned cuff and its toe
 * towards the camera. Authored for the figure's right leg, screen left;
 * a mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("wrap", cuff(cx, 0.7, 0.3, 0.12), cloth("lining"), 0, "cylinder"),
    shape("wrap-a", sliver(cx - 0.1, 0.58, cx + 0.1, 0.5, 0.03, 0), fold(0.3), 1, "flat"),
    shape("wrap-b", sliver(cx - 0.1, 0.46, cx + 0.1, 0.38, 0.03, 0), fold(0.3), 1, "flat"),
    shape("boot", cuff(cx, 0.32, 0.06, 0.14), LEATHER, 2, "cylinder"),
    shape("boot-cuff", cuff(cx, 0.36, 0.27, 0.16), LEATHER, 3, "cylinder"),
    shape("boot-cuff-rim", cuff(cx, 0.37, 0.35, 0.162), ridge(0.22), 4, "flat"),
    shape("boot-shade", sliver(cx + 0.09, 0.26, cx + 0.08, 0.12, 0.04, 0.01), fold(0.25), 5, "flat"),
    shape("toe", discPath(cx, 0.06, 0.16), LEATHER, 6, "dome"),
  ];
}

// -------------------------------------------------------------------- tunic

/** How far the hem's points hang below its notches. */
const TEAR = 0.11;
/** The hem's teeth across the front: notches at even steps, points at odd. */
const TEETH = 12;

/**
 * The tunic's skirt: a dark cone from the waist to the knee, its hem
 * torn into points, long folds falling to them. The same in every view:
 * the revolve turns it, and the points sway with the legs.
 */
function tunic(): GeometryShape[] {
  const { hem, hemZ, waist, waistY } = NECROMANCER_MEASURE;
  const top = waistY - 0.02;
  // Up the figure's right side, over the back of the waist, down the left
  // side, then the ragged hem back across the front from left to right.
  const body = join(
    path()
      .move(-waist, top)
      .done(),
    ringArc(0, top, waist, Math.PI, Math.PI * 2),
    path()
      .line(hem, hemZ + 0.02)
      .done(),
    Array.from({ length: TEETH + 1 }, (_, i) => {
      const x = hem - (2 * hem * i) / TEETH;
      const z = i % 2 === 1 ? hemZ - TEAR : hemZ + 0.02;
      const at = onFront(x, z, hem);
      return { op: "line" as const, x: at.x, y: at.y };
    }),
    CLOSE,
  );
  const low = hemZ + 0.12;
  return [
    shape("skirt", body, cloth("cloth"), 0, "cylinder"),
    shape("fold-l", tunicSliver(-0.12, top - 0.06, -0.2, low, 0.06, -0.02), fold(0.22), 1, "flat"),
    shape("fold-r", tunicSliver(0.14, top - 0.06, 0.26, low, 0.06, 0.02), fold(0.22), 1, "flat"),
    shape("fold-rr", tunicSliver(0.26, top - 0.1, 0.42, low, 0.05, 0.03), fold(0.28), 1, "flat"),
    shape("ridge-c", tunicSliver(-0.02, top - 0.08, 0.02, low, 0.04, 0), ridge(0.14), 2, "flat"),
  ];
}

// -------------------------------------------------------------------- torso

/**
 * The tunic's body: dark cloth from the waist to narrow, sloping
 * shoulders, open at the throat to grey skin; two leather straps in the
 * team's colour cross it, bone trinkets strung on the one over the
 * heart.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = NECROMANCER_MEASURE;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.36, 1.3, -shoulder + 0.04, 1.54, -shoulder, shoulderY)
      .done(),
    ringArc(0, shoulderY, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder - 0.04, 1.54, 0.36, 1.3, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const top = onFront(0, shoulderY, shoulder);
  const throat = path()
    .move(-0.12, top.y + 0.03)
    .line(0.12, top.y + 0.03)
    .line(0, 1.46)
    .close()
    .done();
  const trinkets = [0.3, 0.5, 0.7].map((t, i) => {
    const x = -0.28 + 0.5 * t;
    const z = 1.62 - 0.5 * t;
    const at = onFront(x, z, chestRadius(z) + 0.02);
    return shape(`trinket-${String(i)}`, ellipsePath(at.x, at.y, 0.028, 0.04), BONE, 5, "dome");
  });
  return [
    shape("body", body, cloth("cloth"), 0, "cylinder"),
    shape("throat", throat, SKIN, 1, "flat"),
    shape("side-shade", chestSliver(0.34, 1.6, 0.26, waistY + 0.04, 0.06, 0.03), fold(0.2), 2, "flat"),
    // The straps cross over the breastbone, each from a shoulder to the far hip.
    shape("strap-l", chestSliver(0.3, 1.64, -0.22, waistY + 0.04, 0.07, 0.01), cloth("team"), 3, "flat"),
    shape("strap-r", chestSliver(-0.3, 1.64, 0.22, waistY + 0.04, 0.07, -0.01), cloth("team"), 4, "flat"),
    shape("strap-edge", chestSliver(-0.3, 1.66, 0.22, waistY + 0.06, 0.02, -0.01), ridge(0.18), 5, "flat"),
    ...trinkets,
  ];
}

/** The belt: a band in the team's colour at the waist, a bone buckle at the front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = NECROMANCER_MEASURE;
  const buckle = onFront(0, waistY, waist + 0.05);
  return [
    shape("band", cuff(0, waistY + 0.07, waistY - 0.05, waist + 0.04), cloth("team"), 0, "cylinder"),
    shape("band-fold", cuff(0, waistY - 0.03, waistY - 0.05, waist + 0.042), fold(0.3), 1, "flat"),
    shape("buckle", ellipsePath(buckle.x, buckle.y, 0.06, 0.05), BONE, 2, "dome"),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand; the shoulder cap rides on top. */
const ARM_AXIS = -0.58;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a close dark sleeve to the elbow, a long
 * black glove with a flared cuff over the forearm, the hand gloved; on
 * the shoulder a leather cap with three bone spikes rising from it, the
 * outer one longest and leaning out. Authored for the figure's right
 * arm, screen left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  // The cap sits a little inboard of the arm, over the shoulder.
  const px = cx + 0.08;
  return [
    shape("sleeve", cuff(cx, 1.7, 1.34, 0.11), cloth("cloth"), 0, "cylinder"),
    shape("sleeve-fold", sliver(cx + 0.05, 1.64, cx + 0.06, 1.4, 0.035, 0.01), fold(0.22), 1, "flat"),
    shape("glove-cuff", cuff(cx, 1.37, 1.26, 0.135), cloth("lining"), 2, "cylinder"),
    shape("glove", cuff(cx, 1.27, 0.96, 0.105), LEATHER, 3, "cylinder"),
    shape("glove-ridge", sliver(cx - 0.04, 1.24, cx - 0.04, 1.0, 0.03, 0), ridge(0.2), 4, "flat"),
    shape("cap", ellipsePath(px, 1.74, 0.21, 0.12), LEATHER, 5, "dome"),
    shape("cap-rim", sliver(px - 0.16, 1.7, px + 0.14, 1.7, 0.03, 0), ridge(0.18), 6, "flat"),
    shape("spike-out", spike(px - 0.1, 1.76, px - 0.26, 2.06, 0.05), BONE, 7, "cylinder"),
    shape("spike-mid", spike(px + 0.01, 1.82, px - 0.04, 2.12, 0.05), BONE, 7, "cylinder"),
    shape("spike-in", spike(px + 0.12, 1.78, px + 0.12, 2.02, 0.04), BONE, 7, "cylinder"),
    shape("hand", discPath(cx, 0.9, 0.1), LEATHER, 8, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The bare head: shaved, slightly tall, grey, on a thin neck, the
 * cheeks hollow under a heavy brow, and the ritual scar: a dark cut
 * from the right brow down across the cheekbone, two short bars over
 * the left eye. Front only: the revolve turns it.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = NECROMANCER_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  return [
    shape("neck", cuff(0, headZ - 0.12, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("ear-r", ellipsePath(-headR + 0.01, headZ - 0.04, 0.045, 0.075), SKIN, 1, "dome"),
    shape("ear-l", ellipsePath(headR - 0.01, headZ - 0.04, 0.045, 0.075), SKIN, 1, "dome"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.04), SKIN, 2, "dome"),
    shape("brow", sliver(face.x - 0.15, face.y + 0.03, face.x + 0.15, face.y + 0.03, 0.04, 0.02), fold(0.4), 3, "flat"),
    shape("cheek-r", sliver(face.x - 0.14, face.y - 0.02, face.x - 0.1, face.y - 0.14, 0.04, -0.01), fold(0.22), 3, "flat"),
    shape("cheek-l", sliver(face.x + 0.14, face.y - 0.02, face.x + 0.1, face.y - 0.14, 0.04, 0.01), fold(0.22), 3, "flat"),
    shape("scar", sliver(face.x - 0.12, face.y + 0.12, face.x - 0.03, face.y - 0.1, 0.028, 0.02), fold(0.7), 4, "flat"),
    shape("scar-bar-a", sliver(face.x + 0.04, face.y + 0.1, face.x + 0.12, face.y + 0.11, 0.022, 0), fold(0.7), 4, "flat"),
    shape("scar-bar-b", sliver(face.x + 0.05, face.y + 0.06, face.x + 0.13, face.y + 0.07, 0.022, 0), fold(0.7), 4, "flat"),
    shape("crown-light", sliver(-0.14, headZ + 0.18, 0.06, headZ + 0.25, 0.04, 0.02), ridge(0.3), 5, "flat"),
  ];
}

// ---------------------------------------------------------------- the rig

/** The hands hang close in, a little forward; the gloves hold the wand and the focus. */
const HAND_X = 0.6;
const HAND_Z = 1.0;

/**
 * The body's anchors, `x` towards the figure's left. The wand hand is
 * its right, screen left when it faces the camera; the focus hand is
 * its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: NECROMANCER_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: NECROMANCER_MEASURE.stance, y: 0, z: 0.96 } },
  { anchor: "hip-r", at: { x: -NECROMANCER_MEASURE.stance, y: 0, z: 0.96 } },
  { anchor: "foot-l", at: { x: NECROMANCER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -NECROMANCER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.76 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: NECROMANCER_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.26, z: 1.62 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.5, y: 0, z: 1.68 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.5, y: 0, z: 1.68 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.6, y: 0, z: 1.3 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.6, y: 0, z: 1.3 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.14, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.33;

const NECROMANCER_RIG = rig("Necromancer", ATTACHMENTS, LYING_LIFT);
const { rest, nearest, turning, onScreen, follow, perView, fallen, lyingBody, offsets, posedBody } =
  NECROMANCER_RIG;

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly RigViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

// ------------------------------------------------------------ wand and focus

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/** The drawn hand's height: the wand's and the focus's grip. */
const GRIP_Z = 0.88;

/** The wand in the near hand of the side view: forward of the hip, lower. */
function sideWand(): GeometryShape[] {
  return moved(wand(TABLE, 0.16, GRIP_Z), 0, -NEAR_ARM);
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

// --------------------------------------------------------------------- cape

/** The worn cape: from the shoulders over the tunic's back to a hem at the knee. */
const CAPE_CUT: CapeCut = {
  shoulderY: NECROMANCER_MEASURE.shoulderY,
  waist: NECROMANCER_MEASURE.waist,
  waistY: NECROMANCER_MEASURE.waistY,
  top: 0.44,
  flare: 0.54,
  hem: { r: 0.56, z: 0.44, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/** The chest and the belt are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.68;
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
    // From behind, the cape hangs over the body; the arms and their spikes draw over it.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(LEATHER),
    anchor: "hip-r",
    // Under the tunic: the wraps and boots show below its hem.
    depth: -1,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(LEATHER),
    anchor: "hip-r",
    depth: -1,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "tunic",
    slot: "tunic",
    geometry: { h000: tunic() },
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
    id: "wand",
    slot: "main-weapon",
    weapon: "wand",
    geometry: turning(wand(TABLE, -HAND_X, GRIP_Z), sideWand()),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  },
  {
    id: "focus",
    slot: "off-hand",
    offhand: "focus",
    geometry: nearest(
      focus(TABLE, HAND_X, 1, GRIP_Z),
      moved(focus(TABLE, -0.16, 0.6, GRIP_Z), 0, NEAR_ARM),
      focus(TABLE, HAND_X, 1, GRIP_Z),
    ),
    material: material({ material: "metal", tone: "magic" }),
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: FOCUS_TURN },
  },
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the wand with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the legs' sway inside the tunic (the waist stays). */
  readonly sway: number;
  /**
   * The wand's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
  /** Hem flare, the tunic catching the turn. */
  readonly flare: number;
}

/** The hunch: the upper body leans in from the waist in every standing pose. */
const HUNCH = 6;

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = {
  bob: 0,
  breath: 0,
  lean: HUNCH,
  armR: HANG,
  armL: HANG,
  step: 0,
  sway: 0,
  tilt: 0,
  flare: 1,
};

/**
 * The standing poses. A walk is a stalk: the arms swing little, the
 * torn hem sways over the stepping boots. A cast brings both hands
 * forward and low, the focus turned up. The attack pair (#4920) is a
 * cast held unlike the Monk's: `attack-a` draws the wand back and low
 * behind the hip, the body straightening; `attack-b` thrusts it forward
 * and flat, palm down, the body leaning hard after it.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.015 },
  "breath-b": { ...STILL, breath: 0.03 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    lean: HUNCH + 1,
    armR: { forward: 10, out: 0 },
    armL: { forward: -10, out: 0 },
    step: 0.24,
    sway: 0.1,
    tilt: 4,
  },
  "pass-a": {
    ...STILL,
    bob: 0.04,
    armR: { forward: 3, out: 0 },
    armL: { forward: -3, out: 0 },
    step: 0.06,
    sway: 0.03,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    lean: HUNCH + 1,
    armR: { forward: -10, out: 0 },
    armL: { forward: 10, out: 0 },
    step: -0.24,
    sway: -0.1,
    tilt: -4,
  },
  "pass-b": {
    ...STILL,
    bob: 0.04,
    armR: { forward: -3, out: 0 },
    armL: { forward: 3, out: 0 },
    step: -0.06,
    sway: -0.03,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: HUNCH - 2,
    armR: { forward: 34, out: 8, bend: 20 },
    armL: { forward: 30, out: 16, bend: 44 },
    tilt: -6,
    sideTilt: 14,
    flare: 1.02,
  },
  "attack-a": {
    ...STILL,
    bob: 0.02,
    lean: 0,
    armR: { forward: -30, out: 10, bend: 14 },
    armL: { forward: 18, out: 10, bend: 30 },
    step: 0.08,
    sway: -0.04,
    tilt: -14,
    sideTilt: -40,
  },
  "attack-b": {
    ...STILL,
    bob: -0.03,
    lean: HUNCH + 8,
    armR: { forward: 56, out: 0, bend: 4 },
    armL: { forward: 4, out: 6 },
    step: -0.12,
    sway: 0.06,
    tilt: 24,
    sideTilt: 60,
    flare: 1.04,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The chest, belt and cape
 * follow the waist to the neck, the head the neck to the head's centre,
 * an arm its shoulder to its hand, a leg its hip to the ground, and the
 * wand and focus the hand that holds them. The tunic's skirt sways and
 * flares with the legs, and lies down with the body.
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
  const { waistY } = NECROMANCER_MEASURE;
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the skirt and the cape over it collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? NECROMANCER_MEASURE.shoulder / NECROMANCER_MEASURE.hem : 1;
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? NECROMANCER_MEASURE.shoulder / capeReach : 1;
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
      tunic:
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
          deform: { shear: m.sway * across(rigHeading(view), 0.6, -0.8, -0.6), top: 1.6 },
        };
      }),
      head: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      wand: held("hand-r", 1),
      focus: held("hand-l", 0),
    },
  };
}

/** The Necromancer as a character definition: `assemble` draws it in a view and pose. */
export const NECROMANCER: CharacterDefinition = defineCharacter({
  id: "necromancer",
  // The Dervish's frame (68×88, feet at 34/68): the spikes, the thrust
  // wand and the torn hem stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(NECROMANCER_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: NECROMANCER_TONES,
});
