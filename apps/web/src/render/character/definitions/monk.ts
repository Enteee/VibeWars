/**
 * The Monk as authored vector geometry (#5066, tracker #4922, epic
 * #4910): the fourth profession drawn by the new pipeline in a match,
 * after the Dervish (#4919), the Warrior (#5035) and the Ranger (#5050),
 * and the first caster.
 *
 * Shape language (docs/art/character-2/poc/design.md): calm, upright,
 * soft-edged. An ascetic healer, not a fighter: a long loose robe of
 * pale undyed linen falling straight to the ankles, a little flared; a
 * wide sash in the team's colour tied at the waist, its ends hanging
 * long at the front; wide sleeves to the elbow over bare forearms with
 * cloth wraps at the wrists; a shaved head with nothing on it; prayer
 * beads at the neck; sandals showing under the hem. The robe is the
 * silhouette: no plate, no pauldrons, no cape of its own; a worn cape
 * hangs over the robe's back. The signature loadout bakes in: a wand in
 * the right hand and a focus in the left; the attack pair is a cast,
 * the wand raised and then flicked forward, not a swing.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913):
 * components on the body's anchors, each authored as the camera sees it
 * at the drawn headings at rest, and poses that move anchors and
 * transform components. The rig that poses it is the Dervish's,
 * `../components/rig.ts`; its robe and sleeves are the Dervish's cut,
 * `../components/garments.ts`.
 */
import { ringArc, type WorldPoint } from "../../camera.js";
import { ellipsePath, path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import {
  CAPE_SWAY_REACH,
  capeStates,
  robeBand,
  robeBell,
  robeRim,
  sideWornCape,
  SLEEVE,
  sleeveLining,
  wideSleeveArm,
  wornCape,
  type CapeCut,
  type RobeCut,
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
} from "../definition.js";
import { type ToneId, discPath } from "../geometry.js";
import { widthAt, type Revolve } from "../revolve.js";

/**
 * The Monk's own colours. `cloth` is the robe's pale undyed linen, a
 * little lighter than the legacy Monk's (`profession-outfits.ts`), the
 * lightest body on the roster but not white, so it does not wash out on
 * snow or under a light; `accent` is the beads' tassel and the gold
 * collars on the wand and focus, which a secondary profession's accent
 * replaces (#4919). `team` is the sash, the hem's band, the bodice's
 * front facing and the sleeves' linings: the team reads from the front,
 * and from behind, where the sash does not show.
 */
export const MONK_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#e4ddc9",
  lining: "#8f877a",
  accent: "#b8893a",
  skin: "#b89a84",
  steel: "#c4ccd6",
  wood: "#7a5a36",
  leather: "#5a4230",
  bone: "#e8dcc0",
  magic: "#c8ecff",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const MONK_MEASURE = {
  waist: 0.38,
  waistY: 1.04,
  /** Sloping, narrow shoulders: the robe hangs from them. */
  shoulder: 0.56,
  shoulderY: 1.7,
  /** The robe's hem: a little flared, narrower than the Dervish's bell. */
  hem: 0.62,
  /** Each foot's distance from the axis, under the hem. */
  stance: 0.2,
  /** The head's radius and its centre: a bare round head. */
  headR: 0.27,
  headZ: 2.0,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The height of the hem's ring: just above the ankles, the feet show under it. */
const HEM_Z = 0.14;

/** The robe's cut: straight from the waist, its hem in four soft scallops over a narrow band. */
const ROBE_CUT: RobeCut = {
  waist: MONK_MEASURE.waist,
  waistY: MONK_MEASURE.waistY,
  hem: MONK_MEASURE.hem,
  hemZ: HEM_Z,
  sag: 0.03,
  band: 0.07,
};

/** The robe's radius at height `z`: a cone from the waist to the hem. */
function robeRadius(z: number): number {
  const { hem, waist, waistY } = MONK_MEASURE;
  return hem + ((waist - hem) * (z - HEM_Z)) / (waistY - HEM_Z);
}

/** The bodice's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = MONK_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold or ridge on the robe, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function robeSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, robeRadius(z0));
  const b = onFront(x1, z1, robeRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/** A fold or ridge on the bodice, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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
 * A strip `width` wide on the bodice, from (`x0`, `z0`) to (`x1`, `z1`),
 * lying on its surface, its centre moved `offset` across.
 */
function chestStrip(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  offset = 0,
): PathCommand[] {
  const a = onFront(x0, z0, chestRadius(z0));
  const b = onFront(x1, z1, chestRadius(z1));
  return path()
    .move(a.x + offset - width / 2, a.y)
    .line(b.x + offset - width / 2, b.y)
    .line(b.x + offset + width / 2, b.y)
    .line(a.x + offset + width / 2, a.y)
    .close()
    .done();
}

/** The front facing: where it ends above the sash, its width, and the ridge down each side. */
const WRAP_LOW = MONK_MEASURE.waistY + 0.04;
const WRAP_WIDTH = 0.11;
const WRAP_EDGE = 0.025;

// -------------------------------------------------------------------- feet

/** A foot stands round its own axis under the hem. */
const FOOT_AXIS = -MONK_MEASURE.stance;
const FOOT: Revolve = { axisX: FOOT_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A foot under the hem: a bare ankle, a leather sandal sole, the toes
 * towards the camera. Only the foot is drawn: the robe hides the leg,
 * and the foot stepping out from under it is how the walk reads.
 * Authored for the figure's right foot, screen left; a mirroring
 * transform gives the left.
 */
function foot(): GeometryShape[] {
  const cx = FOOT_AXIS;
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("ankle", cuff(cx, 0.34, 0.08, 0.08), { material: "skin", tone: "skin" }, 0, "cylinder"),
    shape("sole", ellipsePath(cx, 0.03, 0.15, 0.06), leather, 1, "dome"),
    shape("toes", discPath(cx, 0.06, 0.11), { material: "skin", tone: "skin" }, 2, "dome"),
    shape("strap", cuff(cx, 0.12, 0.09, 0.1), leather, 3, "cylinder"),
  ];
}

// --------------------------------------------------------------------- robe

/**
 * The robe's skirt: the Dervish's bell cut straight and long, from the
 * waist to a hem just above the ankles, an ochre band at the hem, long
 * folds falling straight down. The same in every view.
 */
function skirt(): GeometryShape[] {
  const { waistY } = MONK_MEASURE;
  const low = HEM_Z + 0.1;
  return [
    shape("bell", robeBell(ROBE_CUT), cloth("cloth"), 0, "cylinder"),
    shape("hem-band", robeBand(ROBE_CUT), cloth("team"), 1, "cylinder"),
    shape(
      "fold-l",
      robeSliver(-0.16, waistY - 0.04, -0.28, low, 0.07, -0.02),
      fold(0.18),
      2,
      "flat",
    ),
    shape("fold-r", robeSliver(0.2, waistY - 0.04, 0.32, low, 0.07, 0.02), fold(0.18), 2, "flat"),
    shape(
      "fold-ll",
      robeSliver(-0.32, waistY - 0.06, -0.52, low, 0.06, -0.03),
      fold(0.24),
      2,
      "flat",
    ),
    shape("fold-rr", robeSliver(0.32, waistY - 0.06, 0.54, low, 0.06, 0.03), fold(0.24), 2, "flat"),
    shape("ridge-c", robeSliver(0.02, waistY - 0.06, 0.06, low, 0.05, 0), ridge(0.12), 3, "flat"),
    shape("rim", robeRim(ROBE_CUT), ridge(0.24), 4, "flat"),
  ];
}

/**
 * The robe's bodice: the same linen from the waist to sloping shoulders,
 * crossed over at the front to a V that shows the throat.
 */
function bodice(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = MONK_MEASURE;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.44, 1.3, -shoulder + 0.06, 1.52, -shoulder, shoulderY)
      .done(),
    ringArc(0, shoulderY, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder - 0.06, 1.52, 0.44, 1.3, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const top = onFront(0, shoulderY, shoulder);
  const throat = path()
    .move(-0.16, top.y + 0.04)
    .line(0.16, top.y + 0.04)
    .line(0.02, 1.42)
    .close()
    .done();
  return [
    shape("body", body, cloth("cloth"), 0, "cylinder"),
    shape("throat", throat, { material: "skin", tone: "skin" }, 1, "flat"),
    // The crossed-over front: the right panel's edge over the left, its lining turned out as a
    // facing, a ridge down each side so a pale team colour still parts from the linen.
    shape("wrap", chestStrip(-0.14, 1.68, 0.16, WRAP_LOW, WRAP_WIDTH), cloth("team"), 2, "flat"),
    shape(
      "wrap-ridge",
      chestStrip(-0.14, 1.68, 0.16, WRAP_LOW, WRAP_EDGE, -WRAP_WIDTH / 2),
      ridge(0.24),
      3,
      "flat",
    ),
    shape(
      "wrap-ridge-in",
      chestStrip(-0.14, 1.68, 0.16, WRAP_LOW, WRAP_EDGE, WRAP_WIDTH / 2),
      ridge(0.24),
      3,
      "flat",
    ),
    shape(
      "side-shade",
      chestSliver(0.4, 1.6, 0.32, waistY + 0.04, 0.07, 0.03),
      fold(0.18),
      2,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- sash

/** The sash's band round the waist: wide, its rings dipping at the front. */
function sashBand(): GeometryShape[] {
  const { waist, waistY } = MONK_MEASURE;
  const band = join(
    path()
      .move(-waist - 0.04, waistY + 0.1)
      .done(),
    ringArc(0, waistY + 0.1, waist + 0.04, Math.PI, 0),
    path()
      .line(waist + 0.05, waistY - 0.08)
      .done(),
    ringArc(0, waistY - 0.08, waist + 0.05, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("band", band, cloth("team"), 0, "cylinder"),
    shape("band-fold", cuff(0, waistY + 0.02, waistY - 0.0, waist + 0.052), fold(0.22), 1, "flat"),
  ];
}

/**
 * The sash's knot and its two long ends, hanging from the knot on the
 * figure's left hip almost to the knee. Front only: from the side the
 * band shows, from behind nothing of it.
 */
function sashEnds(): GeometryShape[] {
  const { waist, waistY } = MONK_MEASURE;
  const knot = onFront(0.16, waistY, waist + 0.06);
  const end = (dx: number, len: number, sway: number): PathCommand[] =>
    path()
      .move(knot.x + dx - 0.05, knot.y - 0.02)
      .cubic(
        knot.x + dx - 0.06,
        knot.y - len * 0.4,
        knot.x + dx + sway - 0.06,
        knot.y - len * 0.7,
        knot.x + dx + sway - 0.06,
        knot.y - len,
      )
      .line(knot.x + dx + sway + 0.06, knot.y - len - 0.03)
      .cubic(
        knot.x + dx + sway + 0.06,
        knot.y - len * 0.7,
        knot.x + dx + 0.06,
        knot.y - len * 0.4,
        knot.x + dx + 0.05,
        knot.y - 0.02,
      )
      .close()
      .done();
  return [
    shape("end-a", end(-0.02, 0.46, -0.03), cloth("team", 0.88), 0, "cylinder"),
    shape("end-b", end(0.08, 0.38, 0.04), cloth("team"), 1, "cylinder"),
    shape("knot", ellipsePath(knot.x + 0.02, knot.y, 0.08, 0.06), cloth("team"), 2, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The bare head: shaved, round, on a short neck, the ears at its sides,
 * a shadowed brow over the eyes low on the face, no hat, no hood. Front
 * only: the revolve turns it.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = MONK_MEASURE;
  const skin = { material: "skin", tone: "skin" } as const;
  const face = onFront(0, headZ - 0.06, headR);
  return [
    shape("neck", cuff(0, headZ - 0.12, shoulderY - 0.02, 0.12), skin, 0, "cylinder"),
    shape("ear-r", ellipsePath(-headR + 0.01, headZ - 0.04, 0.05, 0.08), skin, 1, "dome"),
    shape("ear-l", ellipsePath(headR - 0.01, headZ - 0.04, 0.05, 0.08), skin, 1, "dome"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.02), skin, 2, "dome"),
    shape(
      "brow",
      sliver(face.x - 0.15, face.y + 0.02, face.x + 0.15, face.y + 0.02, 0.035, 0.02),
      fold(0.35),
      3,
      "flat",
    ),
    shape(
      "crown-light",
      sliver(-0.14, headZ + 0.18, 0.06, headZ + 0.24, 0.04, 0.02),
      ridge(0.3),
      3,
      "flat",
    ),
  ];
}

/**
 * The prayer beads: a loop of wooden beads round the neck lying on the
 * chest, an ochre tassel at its lowest bead. Front only, like the sash.
 */
function beads(): GeometryShape[] {
  const wood = { material: "wood", tone: "wood" } as const;
  const count = 9;
  const beadsOn = Array.from({ length: count }, (_, i) => {
    const x = -0.22 + (0.44 * i) / (count - 1);
    const at = onFront(x, 1.62 - 0.22 * (1 - (x / 0.22) ** 2), chestRadius(1.5) + 0.02);
    return shape(`bead-${String(i)}`, discPath(at.x, at.y, 0.035), wood, 0, "dome");
  });
  const low = onFront(0, 1.4, chestRadius(1.4) + 0.02);
  return [
    ...beadsOn,
    shape(
      "tassel",
      sliver(low.x, low.y - 0.02, low.x, low.y - 0.16, 0.05, 0),
      cloth("accent"),
      1,
      "flat",
    ),
  ];
}

// ---------------------------------------------------------------- the rig

/** An arm hangs round the sleeve's axis; the hands sit 0.16 forward, as the Dervish's. */
const HAND_X = 0.72;
const HAND_Z = 1.05;

/** The hands hold the wand and the focus at the drawn hand's height. */
const HANDS: CasterHands = { handX: HAND_X, gripZ: 0.92 };

/**
 * The body's anchors, `x` towards the figure's left. The wand hand is
 * its right, screen left when it faces the camera; the focus hand is
 * its left.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: MONK_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: MONK_MEASURE.stance, y: 0, z: 0.94 } },
  { anchor: "hip-r", at: { x: -MONK_MEASURE.stance, y: 0, z: 0.94 } },
  { anchor: "foot-l", at: { x: MONK_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -MONK_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.76 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: MONK_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.3, z: 1.6 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.56, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.56, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.76, y: 0, z: 1.24 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.76, y: 0, z: 1.24 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: HAND_X, y: 0.16, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -HAND_X, y: 0.16, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -HAND_X, y: 0.16, z: HAND_Z }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: HAND_X, y: 0.16, z: HAND_Z }, parent: "hand-l" },
];

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.35;

const MONK_RIG = rig("Monk", ATTACHMENTS, LYING_LIFT);
const { rest, nearest, onScreen, follow, perView, fallen, lyingBody, offsets, posedBody } =
  MONK_RIG;

/** The views whose drawing is the rear's. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

// --------------------------------------------------------------------- cape

/** The worn cape: from the shoulders over the robe's back to a hem below the knees. */
const CAPE_CUT: CapeCut = {
  shoulderY: MONK_MEASURE.shoulderY,
  waist: MONK_MEASURE.waist,
  waistY: MONK_MEASURE.waistY,
  top: 0.52,
  flare: 0.62,
  hem: { r: 0.64, z: 0.34, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/** The bodice and sash are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.72;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

/** Front-only parts narrow as the bodice does, and are gone once the chest is. */
const ON_CHEST = {
  directional: {
    h022: { scale: { x: widthAt(TORSO_REVOLVE, 22.5), y: 1 } },
    h045: { scale: { x: widthAt(TORSO_REVOLVE, 45), y: 1 } },
  },
} as const;

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.7),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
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
    id: "foot-r",
    slot: "feet",
    geometry: { h000: foot() },
    revolve: FOOT,
    material: material({ material: "leather", tone: "leather" }),
    anchor: "hip-r",
    // Under the robe: only what steps out below the hem shows.
    depth: -1,
    layer: "legs",
  },
  {
    // The same foot across the body's axis.
    id: "foot-l",
    slot: "feet",
    geometry: { h000: foot() },
    revolve: FOOT,
    material: material({ material: "leather", tone: "leather" }),
    anchor: "hip-r",
    depth: -1,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "robe",
    slot: "robe",
    geometry: { h000: skirt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
    material: material(cloth("cloth")),
    depth: 0,
    // The robe is the Monk's legs: under the bodice, which hides its top.
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: bodice() },
    revolve: TORSO_REVOLVE,
    material: material(cloth("cloth")),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "sash",
    slot: "sash",
    geometry: { h000: sashBand() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "sash-ends",
    slot: "sash",
    geometry: { h000: sashEnds(), h022: sashEnds(), h045: sashEnds() },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 0,
    layer: "front-clothing",
    transform: ON_CHEST,
  },
  {
    id: "beads",
    slot: "accessories",
    geometry: { h000: beads(), h022: beads(), h045: beads() },
    material: material({ material: "wood", tone: "wood" }),
    anchor: "neck",
    depth: 1,
    layer: "front-clothing",
    transform: ON_CHEST,
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: [...wideSleeveArm(TABLE), ...sleeveLining(TABLE)] },
    revolve: SLEEVE,
    material: material(cloth("cloth")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
  },
  {
    // The same arm across the body's axis: on the left shoulder.
    id: "arm-l",
    slot: "arms",
    geometry: { h000: [...wideSleeveArm(TABLE), ...sleeveLining(TABLE)] },
    revolve: SLEEVE,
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
    material: material({ material: "skin", tone: "skin" }),
    anchor: "neck",
    depth: 0,
    layer: "head",
  },
  wandComponent(TABLE, MONK_RIG, HANDS),
  focusComponent(TABLE, MONK_RIG, HANDS),
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the wand with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the legs' sway inside the robe (the waist stays). */
  readonly sway: number;
  /**
   * The wand's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
  /** Hem flare, the robe catching the turn. */
  readonly flare: number;
}

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = {
  bob: 0,
  breath: 0,
  lean: 0,
  armR: HANG,
  armL: HANG,
  step: 0,
  sway: 0,
  tilt: 0,
  flare: 1,
};

/**
 * The standing poses. A walk is unhurried: the arms swing little, the
 * hem sways over the stepping feet. A cast raises both hands, the focus
 * held up and the wand forward. The attack pair (#4920) is a cast, not
 * a swing: `attack-a` raises the wand high, the body drawn up and back;
 * `attack-b` flicks it forward and down at the target, the body leaning
 * after it and the robe flaring.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.017 },
  "breath-b": { ...STILL, breath: 0.035 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 12, out: 0 },
    armL: { forward: -12, out: 0 },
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
    armR: { forward: -12, out: 0 },
    armL: { forward: 12, out: 0 },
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
    lean: -3,
    armR: { forward: 40, out: 10, bend: 30 },
    armL: { forward: 36, out: 18, bend: 50 },
    tilt: -8,
    sideTilt: 10,
    flare: 1.03,
  },
  "attack-a": {
    ...STILL,
    bob: 0.02,
    lean: -5,
    armR: { forward: 70, out: 14, bend: 40 },
    armL: { forward: 14, out: 6 },
    step: 0.08,
    sway: -0.04,
    tilt: -6,
    sideTilt: -12,
  },
  "attack-b": {
    ...STILL,
    bob: -0.02,
    lean: 8,
    armR: { forward: 58, out: 0, bend: 6 },
    armL: { forward: 6, out: 0 },
    step: -0.12,
    sway: 0.06,
    tilt: 30,
    sideTilt: 50,
    flare: 1.05,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The bodice, sash and cape
 * follow the waist to the neck, the head the neck to the head's centre,
 * a sleeve its shoulder to its hand, a foot its hip to the ground, and
 * the wand and focus the hand that holds them. The robe is the legs: it
 * sways and flares, and lies down with the body.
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
  const { waistY } = MONK_MEASURE;
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the robe and the cape over it collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? MONK_MEASURE.shoulder / MONK_MEASURE.hem : 1;
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? MONK_MEASURE.shoulder / capeReach : 1;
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
      "foot-r": perView((view) => along(view, "hip-r", "foot-r")),
      "foot-l": perView((view) => along(view, "hip-l", "foot-l")),
      robe:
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
      sash: perView((view) => along(view, "waist", "neck")),
      "sash-ends": perView(chest),
      beads: perView(chest),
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

/** The Monk as a character definition: `assemble` draws it in a view and pose. */
export const MONK: CharacterDefinition = defineCharacter({
  id: "monk",
  // The Dervish's frame (68×88, feet at 34/68): the raised wand and the
  // robe's hem stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(MONK_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: MONK_TONES,
});
