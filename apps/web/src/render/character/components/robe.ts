/**
 * The robe a figure in the Monk's linen wears (#5193, #4922's component
 * library): first the Monk's (#5066), worn by the Priest too (#5193). A
 * long loose robe of linen from the waist to its hem, a little flared;
 * a bodice to sloping shoulders, crossed over at the front to a V at
 * the throat; wide sleeves to the elbow over bare forearms; a bare head
 * on a short neck; sandalled feet under the hem; the body's anchors and
 * its poses with them. A wearer brings its tones, its own rig over
 * `ROBE_ATTACHMENTS`, where its hem falls, what tone its trim takes,
 * what it ties at the waist, what it wears on its head, and what it
 * holds, and tints the robe through its tones, never by copying it.
 */
import { ringArc, type WorldPoint } from "../../camera.js";
import { ellipsePath, path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import type { CharacterComponent, CharacterPoseDefinition, GeometryShape } from "../definition.js";
import { discPath, type ToneId } from "../geometry.js";
import { widthAt, type Revolve } from "../revolve.js";
import {
  CAPE_SWAY_REACH,
  robeBand,
  robeBell,
  robeRim,
  SLEEVE,
  sleeveLining,
  wideSleeveArm,
  type CapeCut,
  type RobeCut,
} from "./garments.js";
import type { HeldHands } from "./held.js";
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
  fold,
  join,
  onFront,
  ridge,
  sliver,
  type MaterialTable,
} from "./shapes.js";

/** The figure's measurements, in body radii. */
export const ROBE_MEASURE = {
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

/** Where a wearer's robe ends and what its trim is: the hem's band and the bodice's front facing. */
export interface RobeWear {
  /** The height of the hem's ring: the Monk's just above the ankles, the Priest's at the ground. */
  readonly hemZ: number;
  /** The trim's tone: the Monk's team, the Priest's undyed lining. */
  readonly trim: ToneId;
}

/** The robe's cut for `wear`: straight from the waist, its hem in four soft scallops over a narrow band. */
function robeCut({ hemZ }: RobeWear): RobeCut {
  return {
    waist: ROBE_MEASURE.waist,
    waistY: ROBE_MEASURE.waistY,
    hem: ROBE_MEASURE.hem,
    hemZ,
    sag: 0.03,
    band: 0.07,
  };
}

/** The bodice's radius at height `z`: from the waist to the shoulders. */
export function robeChestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = ROBE_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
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
  const a = onFront(x0, z0, robeChestRadius(z0));
  const b = onFront(x1, z1, robeChestRadius(z1));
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
  const a = onFront(x0, z0, robeChestRadius(z0));
  const b = onFront(x1, z1, robeChestRadius(z1));
  return path()
    .move(a.x + offset - width / 2, a.y)
    .line(b.x + offset - width / 2, b.y)
    .line(b.x + offset + width / 2, b.y)
    .line(a.x + offset + width / 2, a.y)
    .close()
    .done();
}

/** The front facing: where it ends above the waist, its width, and the ridge down each side. */
const WRAP_LOW = ROBE_MEASURE.waistY + 0.04;
const WRAP_WIDTH = 0.11;
const WRAP_EDGE = 0.025;

// -------------------------------------------------------------------- feet

/** A foot stands round its own axis under the hem. */
const FOOT_AXIS = -ROBE_MEASURE.stance;
const FOOT: Revolve = { axisX: FOOT_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A foot under the hem: a bare ankle, a leather sandal sole, the toes
 * towards the camera. Only the foot is drawn: the robe hides the leg,
 * and the foot stepping out from under it is how the walk reads.
 * Authored for the figure's right foot, screen left; a mirroring
 * transform gives the left.
 */
function foot({ shape }: MaterialTable): GeometryShape[] {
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
 * waist to its hem, a band of the trim at the hem, long folds falling
 * straight down. The same in every view.
 */
function skirt({ shape }: MaterialTable, wear: RobeWear): GeometryShape[] {
  const { hem, waist, waistY } = ROBE_MEASURE;
  const { hemZ } = wear;
  const cut = robeCut(wear);
  const low = hemZ + 0.1;
  // The robe's radius at height `z`: a cone from the waist to the hem.
  const radius = (z: number): number => hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
  // A fold or ridge on the robe, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface.
  const onRobe = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    width: number,
    bow: number,
  ): PathCommand[] => {
    const a = onFront(x0, z0, radius(z0));
    const b = onFront(x1, z1, radius(z1));
    return sliver(a.x, a.y, b.x, b.y, width, bow);
  };
  return [
    shape("bell", robeBell(cut), cloth("cloth"), 0, "cylinder"),
    shape("hem-band", robeBand(cut), cloth(wear.trim), 1, "cylinder"),
    shape("fold-l", onRobe(-0.16, waistY - 0.04, -0.28, low, 0.07, -0.02), fold(0.18), 2, "flat"),
    shape("fold-r", onRobe(0.2, waistY - 0.04, 0.32, low, 0.07, 0.02), fold(0.18), 2, "flat"),
    shape("fold-ll", onRobe(-0.32, waistY - 0.06, -0.52, low, 0.06, -0.03), fold(0.24), 2, "flat"),
    shape("fold-rr", onRobe(0.32, waistY - 0.06, 0.54, low, 0.06, 0.03), fold(0.24), 2, "flat"),
    shape("ridge-c", onRobe(0.02, waistY - 0.06, 0.06, low, 0.05, 0), ridge(0.12), 3, "flat"),
    shape("rim", robeRim(cut), ridge(0.24), 4, "flat"),
  ];
}

/**
 * The robe's bodice: the same linen from the waist to sloping shoulders,
 * crossed over at the front to a V that shows the throat.
 */
function bodice({ shape }: MaterialTable, { trim }: RobeWear): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = ROBE_MEASURE;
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
    // facing, a ridge down each side so a pale trim still parts from the linen.
    shape("wrap", chestStrip(-0.14, 1.68, 0.16, WRAP_LOW, WRAP_WIDTH), cloth(trim), 2, "flat"),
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

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The bare head: shaved, round, on a short neck, the ears at its sides,
 * a shadowed brow over the eyes low on the face. Front only: the
 * revolve turns it.
 */
function head({ shape }: MaterialTable): GeometryShape[] {
  const { headR, headZ, shoulderY } = ROBE_MEASURE;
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

// ---------------------------------------------------------------- the rig

/** An arm hangs round the sleeve's axis; the hands sit 0.16 forward, as the Dervish's. */
const HAND_X = 0.72;
const HAND_Z = 1.05;

/** The hands hold what the wearer carries at the drawn hand's height. */
export const ROBE_HANDS: HeldHands = { handX: HAND_X, gripZ: 0.92 };

/**
 * The body's anchors, `x` towards the figure's left. The main hand is
 * its right, screen left when it faces the camera; the off hand is its
 * left.
 */
export const ROBE_ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: ROBE_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: ROBE_MEASURE.stance, y: 0, z: 0.94 } },
  { anchor: "hip-r", at: { x: -ROBE_MEASURE.stance, y: 0, z: 0.94 } },
  { anchor: "foot-l", at: { x: ROBE_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -ROBE_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.76 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: ROBE_MEASURE.headZ }, parent: "neck" },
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
export const ROBE_LYING_LIFT = 0.35;

// --------------------------------------------------------------- components

/** The bodice and what is tied round it are this deep for their width: turned, the body narrows. */
export const ROBE_TORSO_DEPTH = 0.72;
const TORSO_REVOLVE: Revolve = {
  axisX: 0,
  top: "closed",
  bottom: "open",
  depth: ROBE_TORSO_DEPTH,
};

/** Front-only parts narrow as the bodice does, and are gone once the chest is. */
export const ON_ROBE_CHEST = {
  directional: {
    h022: { scale: { x: widthAt(TORSO_REVOLVE, 22.5), y: 1 } },
    h045: { scale: { x: widthAt(TORSO_REVOLVE, 45), y: 1 } },
  },
} as const;

/** The robe's parts, for a wearer to lay in its own order round what it adds. */
export interface RobeParts {
  readonly feet: readonly CharacterComponent[];
  readonly robe: CharacterComponent;
  readonly torso: CharacterComponent;
  readonly arms: readonly CharacterComponent[];
  readonly head: CharacterComponent;
}

/** The robe as `wear` cuts it, its materials registered with `table`. */
export function robeParts(table: MaterialTable, wear: RobeWear): RobeParts {
  const { material } = table;
  const leather = material({ material: "leather", tone: "leather" });
  const sleeve = [...wideSleeveArm(table), ...sleeveLining(table)];
  return {
    feet: [
      {
        id: "foot-r",
        slot: "feet",
        geometry: { h000: foot(table) },
        revolve: FOOT,
        material: leather,
        anchor: "hip-r",
        // Under the robe: only what steps out below the hem shows.
        depth: -1,
        layer: "legs",
      },
      {
        // The same foot across the body's axis.
        id: "foot-l",
        slot: "feet",
        geometry: { h000: foot(table) },
        revolve: FOOT,
        material: leather,
        anchor: "hip-r",
        depth: -1,
        layer: "legs",
        transform: { mirror: true },
      },
    ],
    robe: {
      id: "robe",
      slot: "robe",
      geometry: { h000: skirt(table, wear) },
      revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
      material: material(cloth("cloth")),
      depth: 0,
      // The robe is the figure's legs: under the bodice, which hides its top.
      layer: "legs",
    },
    torso: {
      id: "torso",
      slot: "torso",
      geometry: { h000: bodice(table, wear) },
      revolve: TORSO_REVOLVE,
      material: material(cloth("cloth")),
      anchor: "waist",
      depth: 0,
      layer: "torso",
    },
    arms: [
      {
        id: "arm-r",
        slot: "arms",
        geometry: { h000: sleeve },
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
        geometry: { h000: sleeve },
        revolve: SLEEVE,
        material: material(cloth("cloth")),
        anchor: "shoulder-r",
        depth: 0,
        layer: "arms",
        transform: { mirror: true },
      },
    ],
    head: {
      id: "head",
      slot: "head-shape",
      geometry: { h000: head(table) },
      revolve: HEAD,
      material: material({ material: "skin", tone: "skin" }),
      anchor: "neck",
      depth: 0,
      layer: "head",
    },
  };
}

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and what the hands hold with it. */
interface Motion extends JointMotion {
  /** Hem shift at the bottom, screen units: the legs' sway inside the robe (the waist stays). */
  readonly sway: number;
  /**
   * The held item's tilt on the hand, degrees: positive leans its tip
   * across the body in the front and rear views and forward in the
   * side's, negative out and back.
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
 * hem sways over the stepping feet. A cast raises both hands, the off
 * hand held up and the main hand forward. The attack pair (#4920) is a
 * cast, not a swing: `attack-a` raises the main hand high, the body
 * drawn up and back; `attack-b` flicks it forward and down at the
 * target, the body leaning after it and the robe flaring.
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

/** The walk's poses, which a wearer's `stride` carries further. */
const WALK_POSES: ReadonlySet<RigPoseId> = new Set(["contact-a", "pass-a", "contact-b", "pass-b"]);

/** `motion` with its hem sway, its arms' swing and its held tilt `stride` times as far. */
function strode(motion: Motion, stride: number): Motion {
  return {
    ...motion,
    armR: { ...motion.armR, forward: motion.armR.forward * stride },
    armL: { ...motion.armL, forward: motion.armL.forward * stride },
    sway: motion.sway * stride,
    tilt: motion.tilt * stride,
  };
}

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/** What a wearer adds to the robe, by component id, for its poses to move. */
export interface RobeWearing {
  /** What lies on the chest, stretched by a breath as the bodice is. */
  readonly chest: readonly string[];
  /** What is tied round the waist: it follows the waist to the neck. */
  readonly waist: readonly string[];
  /** What is worn on the head: it follows the neck to the head's centre, as the head does. */
  readonly head: readonly string[];
  /**
   * How far its walk carries: the Monk's 1. Above it, the hem sways and
   * the arms and what they hold swing further, to read at a creature's size.
   */
  readonly stride: number;
  /** What the hands hold: each component's hand, and how much of the tilt it takes. */
  readonly held: readonly { readonly id: string; readonly hand: AnchorId; readonly tilt: number }[];
  /** A worn cape's cut, when it wears one. */
  readonly cape?: CapeCut;
}

/**
 * The robe's poses on `rig`, as anchors and transforms: the joints move
 * the anchors, and each part follows the segment it lies along. The
 * bodice, what is tied at the waist and a worn cape follow the waist to
 * the neck, the head and what is on it the neck to the head's centre, a
 * sleeve its shoulder to its hand, a foot its hip to the ground, and
 * what is held the hand that holds it. The robe is the legs: it sways
 * and flares, and lies down with the body.
 */
export function robePose(
  { rest, onScreen, follow, perView, fallen, lyingBody, offsets, posedBody }: Rig,
  wearing: RobeWearing,
): (id: RigPoseId) => CharacterPoseDefinition {
  const motion = (id: Exclude<RigPoseId, "lying">): Motion =>
    WALK_POSES.has(id) ? strode(MOTIONS[id], wearing.stride) : MOTIONS[id];
  return (id) => {
    // Lying, the body lies across the screen, so where it lies is each view's own.
    const bodies = new Map(
      RIG_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(motion(id))]),
    );
    // Lying on its back, it shows the camera its front whichever way it lies (#5013).
    const drawn = (view: RigViewId): RigViewId => (id === "lying" ? LYING_DRAWN : view);
    const at = (view: RigViewId, anchor: AnchorId): WorldPoint =>
      bodies.get(view)?.get(anchor) ?? rest(anchor);
    const along = (view: RigViewId, from: AnchorId, to: AnchorId) =>
      follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
    const m = id === "lying" ? STILL : motion(id);
    const { waistY } = ROBE_MEASURE;
    const chest = (view: RigViewId): { scale: Point; rotate: number } => {
      const { scale, rotate } = along(view, "waist", "neck");
      // A breath stretches the chest up to the risen shoulders.
      const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
      return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
    };
    const ground = { x: 0, y: 0, z: 0 };
    // Lying, the robe and the cape over it collapse along the body: no wider across it than the shoulders.
    const collapse = id === "lying" ? ROBE_MEASURE.shoulder / ROBE_MEASURE.hem : 1;
    // The hands hold what they carry as the arms swing. Lying, each lies
    // alongside the body on its far side, wherever the hand fell.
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
    const { cape } = wearing;
    const capeCollapse =
      cape !== undefined && id === "lying"
        ? ROBE_MEASURE.shoulder / (cape.hem.r + CAPE_SWAY_REACH)
        : 1;
    const each = (ids: readonly string[], transform: ReturnType<typeof perView>) =>
      Object.fromEntries(ids.map((part) => [part, transform]));
    return {
      id,
      ...(id === "lying" ? { drawnAs: LYING_DRAWN } : {}),
      ...(id === "lying"
        ? {
            directionalAnchors: Object.fromEntries(
              [...bodies].map(([view, body]) => [view, offsets(body)]),
            ),
          }
        : { anchors: offsets(posedBody(motion(id))) }),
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
        ...each(
          wearing.waist,
          perView((view) => along(view, "waist", "neck")),
        ),
        ...each(wearing.chest, perView(chest)),
        // It hangs from the back: it leans with the body, but a breath does not stretch it,
        // and its hem sways with the legs. How it trails is its cape state's.
        ...(cape === undefined
          ? {}
          : {
              cape: perView((view) => {
                const { scale, rotate } = along(view, "waist", "neck");
                return {
                  scale: { x: scale.x * capeCollapse, y: scale.y },
                  rotate,
                  deform: { shear: m.sway * across(rigHeading(view), 0.6, -0.8, -0.6), top: 1.6 },
                };
              }),
            }),
        ...each(
          ["head", ...wearing.head],
          perView((view) => along(view, "neck", "head-centre")),
        ),
        "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
        "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
        ...Object.fromEntries(wearing.held.map((h) => [h.id, held(h.hand, h.tilt)])),
      },
    };
  };
}
