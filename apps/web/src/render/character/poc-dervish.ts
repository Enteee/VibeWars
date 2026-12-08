/**
 * The Dervish as authored vector geometry (#4912, epic #4910 Phase 1):
 * the proof-of-concept character, hand-drawn as closed paths in
 * character units (see `geometry.ts`). Every part has a designed
 * outline, not a stack of ellipses; the shading is authored too, as
 * fold, ridge and highlight paths over a material fill that the
 * renderer lights from the upper left.
 *
 * Shape language (docs/art/character-2/poc/design.md): a bell with a
 * hook. A tall cowl whose peak leans back, a shadowed face deep in its
 * opening, a bell-shaped layered robe with an accent hem, bare forearms
 * in leather bracers, a short cape, and the scythe held upright in the
 * right hand with its crescent floating over the hood, pointing the way
 * the figure faces.
 *
 * Since #4913 the figure is a `CharacterDefinition` (`definition.ts`):
 * components on the body's anchors, each authored as the camera sees it
 * in the three drawn views at rest, and poses that move anchors and
 * transform components. `assemble` draws it in a view and pose. The
 * views are authored one by one; a direction system that derives all
 * 16 headings is #4916. Nothing here is wired into a match.
 */
import { project, ringArc, type WorldPoint } from "../camera.js";
import { STACK_POSES, type CapeState, type StackPose } from "../sprite-stack.js";
import {
  STILL,
  offsetsTo,
  pitch,
  roll,
  screenTurn,
  then,
  turned,
  type AnchorId,
  type AttachmentDefinition,
  type Turn,
} from "./anchors.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPoseDefinition,
  type GeometryShape,
  type MaterialDefinition,
  type VectorGeometry,
} from "./definition.js";
import { type MaterialRef, type NormalHint, type ToneId, discPath } from "./geometry.js";
import { widthAt, type Revolve } from "./revolve.js";
import type { PoseTransform, Transform } from "./transform.js";
import {
  ellipsePath,
  mirrorX,
  path,
  translatePath,
  type PathCommand,
  type Point,
} from "../vector/path.js";

/** A heading every 22.5° from the front (0) round to the rear (180); the other half is mirrored. */
export type PocViewId =
  "h000" | "h022" | "h045" | "h067" | "h090" | "h112" | "h135" | "h157" | "h180";
/** The stacker's poses by name (#4999), the knockdown's `lying`, and `attack` (played from #4920). */
export type PocPoseId = StackPose | "attack" | "lying";

export const POC_VIEWS: readonly PocViewId[] = [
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
export function pocHeading(view: PocViewId): number {
  return POC_VIEWS.indexOf(view) * 22.5;
}
export const POC_POSES: readonly PocPoseId[] = [...STACK_POSES, "attack", "lying"];

/**
 * The Dervish's own colours, the stacker's tones where one exists
 * (`sprite-stack.ts`, `profession-outfits.ts`), so the two figures stand
 * side by side in one palette. `team` comes from the side.
 */
export const DERVISH_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#7a4a2a",
  lining: "#2e1a12",
  accent: "#e0a040",
  skin: "#b89a84",
  steel: "#9aa0a8",
  wood: "#4a3220",
  leather: "#3a2a20",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const DERVISH_MEASURE = {
  /** Hem half-width: the bell. */
  hem: 1.0,
  waist: 0.42,
  waistY: 1.05,
  shoulder: 0.72,
  shoulderY: 1.7,
  /** Top of the cowl's peak. */
  peakY: 2.5,
  /** Highest point of the blade's sweep, stand pose. */
  bladeY: 2.93,
} as const;

/** An arm's turn about its shoulder, degrees: its hand forward, and out to its side. */
interface ArmTurn {
  readonly forward: number;
  readonly out: number;
}

/**
 * How a pose moves the figure's parts; `pose()` turns it into anchors
 * and transforms. A walk swings the arms and the hem, a breath lifts the
 * chest, a cast leans the torso and raises the arms; the head rides on
 * the torso, so it moves least.
 */
interface Pose {
  /** The rise from the waist up, the walk's bob. */
  readonly bob: number;
  /** The torso's shift to the body's left, the walk's weight. */
  readonly shift: number;
  /** The chest and shoulders' rise, a breath. */
  readonly breathe: number;
  /** The torso's lean forward about the waist, degrees. */
  readonly lean: number;
  /** Hem shift at the bottom, the stride (waist stays). */
  readonly sway: number;
  readonly armR: ArmTurn;
  readonly armL: ArmTurn;
  /** The scythe's tilt about the hand, degrees, blade outward positive. */
  readonly tilt: number;
  /** Hem flare, the robe catching the turn. */
  readonly flare: number;
}

const HANG: ArmTurn = { forward: 0, out: 0 };
const REST: Pose = {
  bob: 0,
  shift: 0,
  breathe: 0,
  lean: 0,
  sway: 0,
  armR: HANG,
  armL: HANG,
  tilt: 0,
  flare: 1,
};

/** Draft values (#4999); the asset designer tunes them against the sheet. */
const POSES: Readonly<Record<Exclude<PocPoseId, "lying">, Pose>> = {
  stand: REST,
  "breath-a": { ...REST, breathe: 0.01 },
  "breath-b": { ...REST, breathe: 0.02 },
  "contact-a": {
    ...REST,
    shift: 0.02,
    sway: 0.08,
    armR: { forward: 14, out: 0 },
    armL: { forward: -14, out: 0 },
    tilt: 6,
  },
  "pass-a": {
    ...REST,
    bob: 0.04,
    shift: 0.01,
    sway: 0.02,
    armR: { forward: 4, out: 0 },
    armL: { forward: -4, out: 0 },
    tilt: 2,
  },
  "contact-b": {
    ...REST,
    shift: -0.02,
    sway: -0.08,
    armR: { forward: -14, out: 0 },
    armL: { forward: 14, out: 0 },
    tilt: -6,
  },
  "pass-b": {
    ...REST,
    bob: 0.04,
    shift: -0.01,
    sway: -0.02,
    armR: { forward: -4, out: 0 },
    armL: { forward: 4, out: 0 },
    tilt: -2,
  },
  cast: {
    ...REST,
    lean: 8,
    armR: { forward: 40, out: 10 },
    armL: { forward: 30, out: 60 },
    tilt: 14,
    flare: 1.06,
  },
  attack: {
    ...REST,
    lean: 10,
    sway: 0.06,
    armR: { forward: 30, out: 0 },
    armL: { forward: 20, out: 10 },
    tilt: 18,
    flare: 1.04,
  },
};

/**
 * The knockdown: the body laid on its back about its feet, its waist
 * over where the feet stood, so the frame holds it from every heading.
 */
const LYING: Turn = (v) => ({ x: v.x, y: -v.z, z: v.y });
const LYING_AT: WorldPoint = { x: 0, y: 1.25, z: 0.3 };

// ------------------------------------------------------------------ helpers

const MATERIALS = new Map<string, MaterialDefinition>();

/** The material's id, registering it the first time it is used. */
function material(ref: MaterialRef): string {
  const id = [
    ref.material,
    ref.tone,
    ...(ref.shade === undefined ? [] : [`shade-${String(ref.shade)}`]),
    ...(ref.alpha === undefined ? [] : [`alpha-${String(ref.alpha)}`]),
  ].join("-");
  MATERIALS.set(id, { id, ...ref });
  return id;
}

const cloth = (tone: ToneId, shade?: number): MaterialRef =>
  shade === undefined ? { material: "cloth", tone } : { material: "cloth", tone, shade };
const fold = (alpha: number): MaterialRef => ({ material: "flat", tone: "ink", alpha });
const ridge = (alpha: number): MaterialRef => ({ material: "flat", tone: "light", alpha });
const flat = (tone: ToneId, alpha?: number): MaterialRef =>
  alpha === undefined ? { material: "flat", tone } : { material: "flat", tone, alpha };
/** The cast's light: it glows, so shadow and occlusion leave it alone. */
const magic = (alpha: number): MaterialRef => ({ material: "magic", tone: "magic", alpha });

function shape(
  id: string,
  p: readonly PathCommand[],
  fill: MaterialRef,
  depth: number,
  normal: NormalHint,
): GeometryShape {
  return { id, path: p, material: material(fill), depth, normal };
}

/** The shapes moved by (`dx`, `dy`). */
function moved(shapes: readonly GeometryShape[], dx: number, dy: number): GeometryShape[] {
  return shapes.map((s) => ({ ...s, path: translatePath(s.path, dx, dy) }));
}

/** The rear view of front-authored shapes: the same camera, the figure turned round. */
function rear(shapes: readonly GeometryShape[]): GeometryShape[] {
  return shapes.map((s) => ({ ...s, path: mirrorX(s.path) }));
}

/**
 * A closed shape lying in the world, from world points `[x, y, z]`: a
 * start, then two cubics out and back as control, control, end. The
 * camera draws it: a blade lying flat is squashed like a ring.
 */
type World = readonly [number, number, number];
function flatPath(
  points: readonly [World, World, World, World, World, World, World],
): PathCommand[] {
  const at = ([x, y, z]: World): { readonly x: number; readonly y: number } => project({ x, y, z });
  const [p0, p1, p2, p3, p4, p5, p6] = points;
  const [a, b, c, d, e, f, g] = [at(p0), at(p1), at(p2), at(p3), at(p4), at(p5), at(p6)];
  return path()
    .move(a.x, a.y)
    .cubic(b.x, b.y, c.x, c.y, d.x, d.y)
    .cubic(e.x, e.y, f.x, f.y, g.x, g.y)
    .close()
    .done();
}

/** A tapered fold: a sliver from a point to a short base, bowed by `bow`. */
function sliver(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const mx = (x0 + x1) / 2 + bow;
  const my = (y0 + y1) / 2;
  return path()
    .move(x0, y0)
    .quad(mx - width / 4, my, x1 - width / 2, y1)
    .line(x1 + width / 2, y1)
    .quad(mx + width / 4, my, x0, y0)
    .close()
    .done();
}

/** Paths, and the cubics of a `ringArc`, as one path. */
function join(...parts: (readonly PathCommand[])[]): PathCommand[] {
  return parts.flat();
}

const CLOSE: readonly PathCommand[] = [{ op: "close" }];

/**
 * The angle (see `ringPoint`) of the near half of a ring of radius `r`
 * at screen `x` from its centre.
 */
const nearAngle = (x: number, r: number): number => Math.acos(Math.max(-1, Math.min(1, x / r)));

/**
 * Where the camera sees the front of a round body of radius `r` at
 * height `z`, at screen `x`: the point nearest the camera at that `x`.
 * Folds, ridges and the sash lie on the surface, so they bend with it.
 */
function onFront(x: number, z: number, r: number): { readonly x: number; readonly y: number } {
  return project({ x, y: Math.sqrt(Math.max(0, r * r - x * x)), z });
}

/** The skirt's radius at height `z`: a cone from the waist to the hem. */
function bellRadius(z: number): number {
  const { hem, waist, waistY } = DERVISH_MEASURE;
  return hem + ((waist - hem) * (z - HEM_Z)) / (waistY - HEM_Z);
}

/** The torso's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = DERVISH_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A fold or ridge on the skirt, from the waist (`x0`, `z0`) to the hem (`x1`, `z1`). */
function skirtSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, bellRadius(z0));
  const b = onFront(x1, z1, bellRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/** A fold or ridge on the torso, from (`x0`, `z0`) to (`x1`, `z1`). */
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

/** A band round a limb hanging straight down: a cuff or a bracer, `top` to `bottom`. */
function cuff(cx: number, top: number, bottom: number, r: number): PathCommand[] {
  return join(
    path()
      .move(cx - r, top)
      .done(),
    ringArc(cx, top, r, Math.PI, 0),
    path()
      .line(cx + r, bottom)
      .done(),
    ringArc(cx, bottom, r, 0, Math.PI),
    CLOSE,
  );
}

// ------------------------------------------------------- shared body rings

/** The height of the hem's ring: its side points, where the bell meets it. */
const HEM_Z = 0.16;
/** How far each of the hem's four scallops hangs between its points. */
const HEM_SAG = 0.04;
/** The accent band's height above the hem. */
const BAND = 0.11;

/**
 * The bell from the waist to the hem: the hem is the near half of a ring
 * seen from above, lowest at the front, in four scallops; the top is the
 * waist's far half, hidden under the torso. The same in every view: the
 * camera does not turn with the figure.
 */
function bellPath(): PathCommand[] {
  const { hem, waist, waistY } = DERVISH_MEASURE;
  return join(
    path()
      .move(-waist, waistY)
      .cubic(-waist - 0.1, 0.7, -hem + 0.06, 0.4, -hem, HEM_Z)
      .done(),
    ringArc(0, HEM_Z, hem, Math.PI, 0, HEM_SAG, 4),
    path()
      .cubic(hem - 0.06, 0.4, waist + 0.1, 0.7, waist, waistY)
      .done(),
    ringArc(0, waistY, waist, 0, -Math.PI),
    CLOSE,
  );
}

/** The accent band above the hem: between the hem's ring and a raised copy. */
function bandPath(): PathCommand[] {
  const { hem } = DERVISH_MEASURE;
  return join(
    path().move(-hem, HEM_Z).done(),
    ringArc(0, HEM_Z, hem, Math.PI, 0, HEM_SAG, 4),
    path()
      .line(hem - 0.02, HEM_Z + BAND)
      .done(),
    ringArc(0, HEM_Z + BAND, hem - 0.02, 0, Math.PI, HEM_SAG, 4),
    CLOSE,
  );
}

/** The lit contour: a thin crescent down the upper-left edge of the bell. */
function bellRimPath(): PathCommand[] {
  const { hem, waist, waistY } = DERVISH_MEASURE;
  return path()
    .move(-waist, waistY)
    .cubic(-waist - 0.1, 0.7, -hem + 0.06, 0.4, -hem, HEM_Z)
    .cubic(-hem + 0.1, 0.4, -waist - 0.04, 0.72, -waist + 0.05, waistY)
    .close()
    .done();
}

/**
 * The torso from the waist's near half up to the shoulders' far half,
 * the top of the shoulders seen from above. `left` and `right` are the
 * shoulder's reach either side; the side view's shoulders are narrower.
 */
function torsoPath(left: number, right: number): PathCommand[] {
  const { waist, waistY, shoulderY } = DERVISH_MEASURE;
  const cx = (right - left) / 2;
  const r = (right + left) / 2;
  return join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.5, 1.3, -left + 0.1, 1.5, -left, shoulderY)
      .done(),
    ringArc(cx, shoulderY, r, Math.PI, Math.PI * 2),
    path()
      .cubic(right - 0.1, 1.5, 0.5, 1.3, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
}

/** The belt: a leather band round the waist, its rings dipping at the front. */
function beltPath(): PathCommand[] {
  const { waist, waistY } = DERVISH_MEASURE;
  return join(
    path()
      .move(-waist - 0.03, waistY + 0.08)
      .done(),
    ringArc(0, waistY + 0.08, waist + 0.03, Math.PI, 0),
    path()
      .line(waist + 0.02, waistY - 0.06)
      .done(),
    ringArc(0, waistY - 0.06, waist + 0.02, 0, Math.PI),
    CLOSE,
  );
}

/** The mantle's ring, and how far its pointed front hangs below it. */
const MANTLE = { r: 0.78, top: 0.02, edge: -0.06, point: 0.08 } as const;

/**
 * The mantle round the shoulders: its top is the shoulders' far half,
 * lit, seen from above; its edge is the near half, drawn to a point at
 * the front by two scallops that rise instead of hang.
 */
function mantlePath(): PathCommand[] {
  const { shoulderY } = DERVISH_MEASURE;
  const { r, top, edge, point } = MANTLE;
  return join(
    path()
      .move(-r, shoulderY + edge)
      .line(-r, shoulderY + top)
      .done(),
    ringArc(0, shoulderY + top, r, Math.PI, Math.PI * 2),
    path()
      .line(r, shoulderY + edge)
      .done(),
    ringArc(0, shoulderY + edge, r, 0, Math.PI, -point, 2),
    CLOSE,
  );
}

/** The mantle's near edge, at screen `x`. */
function mantleEdge(x: number): number {
  const { shoulderY } = DERVISH_MEASURE;
  return onFront(x, shoulderY + MANTLE.edge, MANTLE.r).y;
}

/** The hood's base, where it sits in the mantle. */
const HOOD_BASE = { z: 1.74, r: 0.5 } as const;

/**
 * How far the face drops below where an eye-level view drew it: it is
 * at the front of the cowl, `0.36` towards the camera.
 */
const FACE_DROP = -project({ x: 0, y: 0.36, z: 0 }).y;

/** The cowl's peak: leaning back, so above the axis on screen. */
const PEAK = project({ x: 0.02, y: -0.2, z: DERVISH_MEASURE.peakY - 0.06 });

// ------------------------------------------------------------- front, rear

/**
 * The robe's skirt: a bell from the waist to a hem that hangs lowest at
 * the front, with a scalloped edge, an accent hem band, four folds and
 * two ridges. Shared by the front and rear views.
 */
function skirt(): GeometryShape[] {
  const { waistY } = DERVISH_MEASURE;
  const low = HEM_Z + 0.12;
  return [
    shape("bell", bellPath(), cloth("team"), 0, "cylinder"),
    shape("hem-band", bandPath(), cloth("accent"), 1, "cylinder"),
    // Folds hang from the waist and splay to the hem.
    shape(
      "fold-l",
      skirtSliver(-0.18, waistY - 0.02, -0.5, low, 0.09, -0.04),
      fold(0.2),
      2,
      "flat",
    ),
    shape("fold-r", skirtSliver(0.22, waistY - 0.02, 0.56, low, 0.09, 0.04), fold(0.2), 2, "flat"),
    shape(
      "fold-ll",
      skirtSliver(-0.36, waistY - 0.04, -0.82, low, 0.08, -0.05),
      fold(0.26),
      2,
      "flat",
    ),
    shape(
      "fold-rr",
      skirtSliver(0.34, waistY - 0.04, 0.84, low, 0.07, 0.05),
      fold(0.26),
      2,
      "flat",
    ),
    shape(
      "ridge-l",
      skirtSliver(-0.3, waistY - 0.06, -0.7, low, 0.05, -0.03),
      ridge(0.18),
      3,
      "flat",
    ),
    shape("ridge-c", skirtSliver(0.04, waistY - 0.06, 0.2, low, 0.05, 0.0), ridge(0.14), 3, "flat"),
    shape("rim", bellRimPath(), ridge(0.28), 4, "flat"),
  ];
}

/** The torso: team cloth from the waist to sloping shoulders. */
function torso(): GeometryShape[] {
  const { waistY, shoulder, shoulderY } = DERVISH_MEASURE;
  return [
    shape("body", torsoPath(shoulder, shoulder), cloth("team"), 0, "cylinder"),
    shape(
      "chest-ridge",
      chestSliver(-0.22, shoulderY - 0.1, -0.3, waistY + 0.12, 0.1, -0.05),
      ridge(0.16),
      1,
      "flat",
    ),
    shape(
      "side-fold",
      chestSliver(0.3, shoulderY - 0.2, 0.36, waistY + 0.1, 0.1, 0.04),
      fold(0.18),
      1,
      "flat",
    ),
  ];
}

/**
 * The sash: an accent band from the left shoulder to the right hip,
 * lying on the chest, so it bends down with the torso's front. Front only.
 */
function sash(): GeometryShape[] {
  const { waistY } = DERVISH_MEASURE;
  const at = (x: number, z: number): { readonly x: number; readonly y: number } =>
    onFront(x, z, chestRadius(z));
  const [a, b, c, d] = [at(0.3, 1.74), at(-0.36, waistY + 0.04), at(-0.16, waistY), at(0.46, 1.66)];
  const [ab1, ab2] = [at(0.1, 1.5), at(-0.2, 1.3)];
  const [cd1, cd2] = [at(-0.04, 1.3), at(0.24, 1.5)];
  const band = path()
    .move(a.x, a.y)
    .cubic(ab1.x, ab1.y, ab2.x, ab2.y, b.x, b.y)
    .line(c.x, c.y)
    .cubic(cd1.x, cd1.y, cd2.x, cd2.y, d.x, d.y)
    .close()
    .done();
  return [
    shape("band", band, cloth("accent"), 0, "cylinder"),
    shape(
      "band-shade",
      chestSliver(0.36, 1.68, -0.26, waistY + 0.04, 0.05, 0.02),
      fold(0.22),
      1,
      "flat",
    ),
  ];
}

/**
 * An arm at the figure's side: a wide sleeve to the elbow, a bare
 * forearm, a leather bracer at the wrist, the hand. Authored for the
 * screen-left side; a mirroring transform gives the other.
 */
function armDown(): GeometryShape[] {
  // The sleeve's open end is a ring round the arm, its near half dipping.
  const sleeve = join(
    path().move(-0.56, 1.66).cubic(-0.72, 1.6, -0.86, 1.42, -0.92, 1.24).done(),
    ringArc(-0.76, 1.24, 0.16, Math.PI, 0),
    path().cubic(-0.6, 1.4, -0.52, 1.56, -0.46, 1.64).done(),
    CLOSE,
  );
  const forearm = path()
    .move(-0.84, 1.26)
    .cubic(-0.82, 1.16, -0.8, 1.06, -0.78, 0.98)
    .line(-0.66, 0.98)
    .cubic(-0.66, 1.06, -0.66, 1.16, -0.68, 1.24)
    .close()
    .done();
  const bracer = cuff(-0.74, 1.12, 1.02, 0.1);
  return [
    shape("sleeve", sleeve, cloth("cloth"), 0, "cylinder"),
    shape("sleeve-fold", sliver(-0.62, 1.6, -0.84, 1.3, 0.05, -0.03), fold(0.22), 1, "flat"),
    shape("forearm", forearm, { material: "skin", tone: "skin" }, 2, "cylinder"),
    shape("bracer", bracer, { material: "leather", tone: "leather" }, 3, "cylinder"),
    shape(
      "hand",
      discPath(ARM_AXIS, ARM_HAND_Y, 0.1),
      { material: "skin", tone: "skin" },
      4,
      "dome",
    ),
  ];
}

/** The cast's light over the open palm: no outline, it is not cloth. */
function castLight(x: number, y: number): GeometryShape[] {
  return [
    shape("glow", discPath(x, y, 0.22), magic(0.35), 0, "dome"),
    shape("core", discPath(x, y, 0.11), magic(0.8), 1, "dome"),
  ];
}

/**
 * The cowl: a hood whose back rises to a peak leaning back, cheeks
 * covered, a shadowed opening with the face low in it, lower cloth
 * draping to the shoulders as a pointed mantle. Front only: the other
 * headings are turned from it, and `hoodTail` hangs down the back.
 */
function hood(): GeometryShape[] {
  const { shoulderY } = DERVISH_MEASURE;
  const { z, r } = HOOD_BASE;
  // The base is the near half of the ring it sits in; the crown, seen
  // from above, rises behind to the peak.
  const dome = join(
    path().move(-r, z).done(),
    ringArc(0, z, r, Math.PI, 0),
    path()
      .cubic(0.54, 1.86, 0.6, 2.06, 0.54, 2.22)
      .cubic(0.46, 2.44, 0.14, PEAK.y, PEAK.x, PEAK.y)
      .cubic(-0.14, PEAK.y + 0.02, -0.34, 2.56, -0.46, 2.42)
      .cubic(-0.62, 2.26, -0.62, 1.94, -r, z)
      .done(),
    CLOSE,
  );
  // The crown's lit top, upper left.
  const crown = path()
    .move(-0.5, 2.24)
    .cubic(-0.42, 2.46, -0.16, PEAK.y, PEAK.x, PEAK.y)
    .cubic(-0.14, 2.5, -0.32, 2.42, -0.44, 2.2)
    .close()
    .done();
  const opening = path()
    .move(-0.3, 1.78)
    .cubic(-0.34, 2.02, -0.2, 2.22, 0.02, 2.24)
    .cubic(0.24, 2.22, 0.36, 2.02, 0.3, 1.78)
    .cubic(0.1, 1.72, -0.1, 1.72, -0.3, 1.78)
    .close()
    .done();
  const shapes: GeometryShape[] = [
    shape("mantle", mantlePath(), cloth("cloth"), 0, "cylinder"),
    shape(
      "mantle-fold",
      sliver(-0.3, shoulderY + 0.1, -0.08, mantleEdge(-0.08) + 0.06, 0.05, -0.02),
      fold(0.24),
      1,
      "flat",
    ),
    shape("dome", dome, cloth("cloth"), 2, "dome"),
    shape("crown", crown, ridge(0.22), 3, "flat"),
    // Folds down the back of the cowl, from the peak.
    shape(
      "peak-fold",
      sliver(PEAK.x + 0.02, PEAK.y - 0.04, 0.4, 1.86, 0.06, 0.08),
      fold(0.22),
      3,
      "flat",
    ),
    shape(
      "peak-ridge",
      sliver(PEAK.x - 0.06, PEAK.y - 0.06, -0.36, 2.0, 0.07, -0.08),
      ridge(0.2),
      3,
      "flat",
    ),
  ];
  // The face is at the front of the cowl, nearer the camera: it drops.
  const front = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, -FACE_DROP);
  shapes.push(
    shape("opening", front(opening), flat("lining"), 4, "flat"),
    shape(
      "face",
      front(ellipsePath(0, 1.92, 0.2, 0.17)),
      { material: "skin", tone: "skin" },
      5,
      "dome",
    ),
    // The brow's shadow: the eyes are dark under the cowl.
    shape(
      "brow",
      front(
        path()
          .move(-0.26, 1.96)
          .cubic(-0.2, 2.18, 0.2, 2.18, 0.26, 1.96)
          .cubic(0.1, 2.0, -0.1, 2.0, -0.26, 1.96)
          .close()
          .done(),
      ),
      fold(0.5),
      6,
      "flat",
    ),
    // The lit edge of the opening, upper left.
    shape(
      "opening-rim",
      front(
        path()
          .move(-0.3, 1.78)
          .cubic(-0.34, 2.02, -0.2, 2.22, 0.02, 2.24)
          .cubic(-0.14, 2.18, -0.26, 2.02, -0.24, 1.8)
          .close()
          .done(),
      ),
      ridge(0.35),
      7,
      "flat",
    ),
  );
  return shapes;
}

/** Where the hood's tail ends, on screen: between the shoulder blades, below the badge. */
const HOOD_TAIL_TIP = 1.35;

/**
 * The cowl's point falling down the back as a tapering tail of hood
 * cloth, from the peak to between the shoulder blades (#5010). `back`
 * is the rear view, down the centre seam, where the turned hood puts its
 * peak mirrored; otherwise the side view facing screen right, hanging
 * off the back of the cowl and inside its outline.
 */
function hoodTail(back: boolean): GeometryShape[] {
  const tip = HOOD_TAIL_TIP;
  if (back) {
    const x = -PEAK.x;
    const y = PEAK.y - 0.06;
    const tail = path()
      .move(x, y)
      .cubic(x - 0.14, y - 0.2, -0.16, 1.9, 0, tip)
      .cubic(0.16, 1.9, x + 0.14, y - 0.2, x, y)
      .close()
      .done();
    return [
      shape("tail", tail, cloth("cloth"), 0, "flat"),
      shape("tail-fold", sliver(x, y - 0.08, 0.01, tip + 0.12, 0.03, 0.02), fold(0.3), 1, "flat"),
    ];
  }
  const y = PEAK.y - 0.08;
  const tail = path()
    .move(-0.06, y)
    .cubic(-0.34, y - 0.12, -0.5, 2.0, -0.42, tip)
    .cubic(-0.34, 1.8, -0.2, 2.3, -0.06, y)
    .close()
    .done();
  return [
    shape("tail", tail, cloth("cloth"), 0, "flat"),
    shape(
      "tail-fold",
      sliver(-0.14, y - 0.06, -0.41, tip + 0.14, 0.03, -0.06),
      fold(0.3),
      1,
      "flat",
    ),
  ];
}

/** The cape's hem ring, and how far its two scallops hang, behind the body in the front view. */
const CAPE_HEM_FRONT = { r: 0.72, z: 0.4, sag: 0.05 } as const;
/** How far inside the robe's bell the rear cape hangs. */
const CAPE_INSET = 0.04;
/** The rear cape's hem: lower than the front's, just inside the bell, so the robe's hem shows below it. */
const CAPE_HEM_REAR = { r: bellRadius(0.3) - CAPE_INSET, z: 0.3, sag: 0.05 } as const;

/**
 * The short cape: behind the body in the front view, over it in the
 * rear. From behind it pinches in at the waist and flares with the
 * robe's bell, so the back keeps the front's waist (#5010).
 */
function cape(back: boolean): GeometryShape[] {
  const { shoulderY, waist, waistY } = DERVISH_MEASURE;
  const { r, z, sag } = back ? CAPE_HEM_REAR : CAPE_HEM_FRONT;
  // Down the left edge to the hem: straight in the front view; from
  // behind, in to the waist, then out along the bell from `bendZ` down.
  const bendZ = 0.7;
  const bend = bellRadius(bendZ) - CAPE_INSET;
  // The bell's slope, so the edge meets it without a corner.
  const slope = (bellRadius(bendZ - 0.1) - bellRadius(bendZ)) / 0.1;
  const left = back
    ? path()
        .move(-0.64, shoulderY - 0.02)
        .cubic(-0.68, 1.5, -(waist + 0.12), 1.24, -(waist + 0.12), waistY)
        .cubic(-(waist + 0.12), 0.92, -(bend - slope * 0.1), bendZ + 0.1, -bend, bendZ)
        .line(-r, z)
        .done()
    : path()
        .move(-0.64, shoulderY - 0.02)
        .cubic(-0.74, 1.3, -0.78, 0.8, -r, z)
        .done();
  const right = back
    ? path()
        .line(bend, bendZ)
        .cubic(bend - slope * 0.1, bendZ + 0.1, waist + 0.12, 0.92, waist + 0.12, waistY)
        .cubic(waist + 0.12, 1.24, 0.68, 1.5, 0.64, shoulderY - 0.02)
        .done()
    : path()
        .cubic(0.78, 0.8, 0.74, 1.3, 0.64, shoulderY - 0.02)
        .done();
  // The hem is the near half of a ring: from behind, nearest the camera.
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
    // Folds run down the cape to its hem, bending with the back.
    const hemAt = (x: number): number => onFront(x, z + 0.06, r).y;
    shapes.push(
      shape(
        "cape-fold-l",
        sliver(-0.3, shoulderY - 0.1, -0.46, hemAt(-0.46), 0.08, -0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-fold-r",
        sliver(0.26, shoulderY - 0.1, 0.4, hemAt(0.4), 0.08, 0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-ridge",
        sliver(-0.06, shoulderY - 0.14, 0.0, hemAt(0), 0.08, -0.02),
        ridge(0.14),
        1,
        "flat",
      ),
      // The lining shows along the bottom edge.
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

/**
 * The scythe, upright in the right hand (screen left in the front view):
 * a leaning shaft with a leather grip and a steel ferrule, the crescent
 * sweeping across above the hood. Authored about the hand at
 * (-0.72, 0.92), the weapon grip; the pose lifts and tilts it there.
 */
function scythe(): GeometryShape[] {
  const shaft = path()
    .move(-0.9, 0.46)
    .line(-0.82, 0.46)
    .line(-0.58, 2.74)
    .line(-0.66, 2.74)
    .close()
    .done();
  const grip = path()
    .move(-0.9, 0.76)
    .line(-0.8, 0.76)
    .line(-0.77, 1.1)
    .line(-0.87, 1.1)
    .close()
    .done();
  const ferrule = path()
    .move(-0.68, 2.6)
    .line(-0.58, 2.6)
    .line(-0.57, 2.78)
    .line(-0.69, 2.78)
    .close()
    .done();
  // The crescent lies flat over the hood, its tip towards the camera.
  const blade = flatPath([
    [-0.66, 0, 2.7],
    [-0.5, -0.34, 2.7],
    [0.24, -0.36, 2.7],
    [0.66, 0.3, 2.62],
    [0.34, 0.02, 2.66],
    [-0.14, -0.14, 2.7],
    [-0.54, 0, 2.62],
  ]);
  const edge = flatPath([
    [-0.6, 0, 2.76],
    [-0.44, -0.24, 2.76],
    [0.2, -0.26, 2.76],
    [0.66, 0.3, 2.62],
    [0.24, -0.08, 2.82],
    [-0.4, -0.1, 2.82],
    [-0.56, 0, 2.7],
  ]);
  return [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape("grip", grip, { material: "leather", tone: "leather" }, 1, "cylinder"),
    shape("ferrule", ferrule, { material: "metal", tone: "steel" }, 2, "cylinder"),
    shape("blade", blade, { material: "metal", tone: "steel" }, 3, "flat"),
    shape("edge", edge, ridge(0.55), 4, "flat"),
  ];
}

// --------------------------------------------------------------------- side

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/**
 * The side view, facing screen right: the cape hangs at the back, the
 * cowl's peak leans back and the face shows in profile at the front of
 * the opening, the scythe is in the near hand in front of the hip with
 * its crescent sweeping forward, the way the figure faces. Rest shapes
 * per component.
 */
function sideCape(): GeometryShape[] {
  const { shoulderY } = DERVISH_MEASURE;
  // The cape's hem is a ring round the back: only its near half shows.
  const capeBack = nearAngle(-0.4, 0.92);
  const cloak = join(
    path()
      .move(-0.3, shoulderY + 0.04)
      .cubic(-0.6, 1.5, -0.86, 1.0, -0.92, 0.3)
      .done(),
    ringArc(0, 0.3, 0.92, Math.PI, capeBack),
    path()
      .cubic(-0.3, 0.7, -0.2, 1.2, -0.1, shoulderY - 0.1)
      .done(),
    CLOSE,
  );
  return [
    shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder"),
    shape(
      "cape-fold",
      sliver(-0.3, shoulderY - 0.1, -0.7, 0.4, 0.08, -0.04),
      fold(0.22),
      1,
      "flat",
    ),
  ];
}

/** The scythe in the near hand, its crescent sweeping forward. */
function sideScythe(): GeometryShape[] {
  const shaft = path()
    .move(0.24, 0.46)
    .line(0.32, 0.46)
    .line(0.4, 2.74)
    .line(0.32, 2.74)
    .close()
    .done();
  const grip = path()
    .move(0.24, 0.76)
    .line(0.34, 0.76)
    .line(0.36, 1.1)
    .line(0.26, 1.1)
    .close()
    .done();
  const ferrule = path()
    .move(0.3, 2.6)
    .line(0.4, 2.6)
    .line(0.41, 2.78)
    .line(0.29, 2.78)
    .close()
    .done();
  // The crescent lies flat, sweeping forward: the camera squashes it like a ring.
  const blade = flatPath([
    [0.32, 0, 2.7],
    [0.5, -0.34, 2.7],
    [1.0, -0.24, 2.7],
    [1.04, 0.25, 2.66],
    [0.9, 0.0, 2.74],
    [0.6, -0.1, 2.76],
    [0.42, 0, 2.62],
  ]);
  const edge = flatPath([
    [0.38, 0, 2.76],
    [0.54, -0.22, 2.76],
    [0.96, -0.12, 2.76],
    [1.04, 0.25, 2.66],
    [0.94, -0.1, 2.72],
    [0.6, -0.18, 2.75],
    [0.4, 0, 2.72],
  ]);
  const shapes = [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape("grip", grip, { material: "leather", tone: "leather" }, 1, "cylinder"),
    shape("ferrule", ferrule, { material: "metal", tone: "steel" }, 2, "cylinder"),
    shape("blade", blade, { material: "metal", tone: "steel" }, 3, "flat"),
    shape("edge", edge, ridge(0.55), 4, "flat"),
  ];
  return moved(shapes, 0, -NEAR_ARM);
}

// --------------------------------------------------------------- definition

/**
 * The body's anchors, `x` towards the figure's left. The scythe hand is
 * its right, screen left when it faces the camera.
 *
 * The three views were drawn one by one, and they disagree about the
 * hands by 0.4 units: the side holds the scythe forward of the hip, the
 * rear is the front mirrored. The hands sit between them, 0.16 forward,
 * exact from the front and within 1.3 px of the drawn hand in the other
 * views' casts. #4916's direction geometry ends the disagreement.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: DERVISH_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: 0.3, y: 0, z: 0.9 } },
  { anchor: "hip-r", at: { x: -0.3, y: 0, z: 0.9 } },
  { anchor: "foot-l", at: { x: 0.24, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -0.24, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: HOOD_BASE.z }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: 1.95 }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.3, z: 1.6 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.56, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.56, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.76, y: 0, z: 1.24 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.76, y: 0, z: 1.24 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: 0.72, y: 0.16, z: 1.05 }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -0.72, y: 0.16, z: 1.05 }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -0.72, y: 0.16, z: 1.05 }, parent: "hand-r" },
];

/**
 * Where a sleeve's hand is drawn at rest, the body facing `heading`: the
 * sleeve turns about its own axis, through the hand (`SLEEVE`), and
 * hangs from its shoulder as the shoulder turns. Not quite the hand
 * anchor, which turns with the body: a pose moves this one as far as it
 * moves the anchor (`aimed`).
 */
function drawnHand(side: "l" | "r", heading: number): Point {
  const shoulder = restAt(`shoulder-${side}`);
  const from = project(shoulder);
  const to = project(turned(shoulder, heading));
  return {
    x: (side === "l" ? -ARM_AXIS : ARM_AXIS) + to.x - from.x,
    y: ARM_HAND_Y + to.y - from.y,
  };
}

/** Every anchor's rest point. */
const ANCHOR_AT: ReadonlyMap<AnchorId, WorldPoint> = new Map(
  ATTACHMENTS.map(({ anchor, at }) => [anchor, at]),
);

function restAt(anchor: AnchorId): WorldPoint {
  const at = ANCHOR_AT.get(anchor);
  if (at === undefined) throw new Error(`the PoC Dervish has no anchor "${anchor}"`);
  return at;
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
    POC_VIEWS.map((view) => {
      const heading = pocHeading(view);
      return [view, heading < 56 ? front : heading < 124 ? side : back];
    }),
  );
}

/** Front, side and rear geometry of a component authored for the front. */
function turning(front: readonly GeometryShape[], side: readonly GeometryShape[]): VectorGeometry {
  return nearest(front, side, rear(front));
}

/** `front`, `side` and `rear` values at 0, 90 and 180, straight between: what a heading takes. */
function across(heading: number, front: number, side: number, back: number): number {
  return heading <= 90
    ? front + ((side - front) * heading) / 90
    : side + ((back - side) * (heading - 90)) / 90;
}

/** A per-direction transform for every view, from its heading. */
function everyView<T>(f: (heading: number) => T): Readonly<Record<string, T>> {
  return Object.fromEntries(POC_VIEWS.map((view) => [view, f(pocHeading(view))]));
}

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly PocViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly PocViewId[] = ["h135", "h157", "h180"];

/** The torso and belt are this deep for their width: turned, the shoulders narrow. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };
/** A sleeve hangs round its own axis, through the hand, open at the hand. */
const ARM_AXIS = -0.72;
/** The hand's height at the sleeve's foot, at rest. */
const ARM_HAND_Y = 0.92;
const SLEEVE: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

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
    id: "robe",
    slot: "robe",
    geometry: { h000: skirt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
    material: material(cloth("team")),
    depth: 0,
    // The bell is the Dervish's legs: under the torso, which hides its top.
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: torso() },
    // Wider at the shoulders than deep: turned, it narrows.
    revolve: { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "belt",
    slot: "belt",
    geometry: {
      h000: [shape("belt", beltPath(), { material: "leather", tone: "leather" }, 0, "cylinder")],
    },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material({ material: "leather", tone: "leather" }),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "sash",
    slot: "sash",
    // Across the chest: it narrows with the torso, and is gone once the chest is.
    geometry: { h000: sash(), h022: sash(), h045: sash() },
    material: material(cloth("accent")),
    anchor: "neck",
    depth: 0,
    layer: "front-clothing",
    transform: {
      directional: {
        h022: { scale: { x: widthAt(TORSO_REVOLVE, 22.5), y: 1 } },
        h045: { scale: { x: widthAt(TORSO_REVOLVE, 45), y: 1 } },
      },
    },
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: armDown() },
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
    geometry: { h000: armDown() },
    revolve: SLEEVE,
    material: material(cloth("cloth")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "hood",
    slot: "hood",
    geometry: { h000: hood() },
    revolve: { axisX: 0, top: "closed", bottom: "open", depth: 0.85 },
    material: material(cloth("cloth")),
    anchor: "neck",
    depth: 0,
    layer: "front-head-covering",
    // In profile the near arm hangs over the mantle.
    transform: {
      directional: Object.fromEntries(SIDE_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    // The cowl's point down the back: over the mantle and the rear cape.
    id: "hood-tail",
    slot: "hood",
    geometry: nearest([], hoodTail(false), hoodTail(true)),
    material: material(cloth("cloth")),
    anchor: "neck",
    depth: 1,
    layer: "front-head-covering",
    visibility: { directions: ["h090", "h112", "h135", "h157", "h180"] },
  },
  {
    id: "scythe",
    slot: "main-weapon",
    geometry: turning(scythe(), sideScythe()),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  },
  {
    // The cast's light over the open palm: magic, so it draws no outline.
    id: "cast-light",
    slot: "decoration",
    // Over the open palm wherever the hand is: drawn at the hand at rest.
    geometry: everyView((h) => {
      const palm = drawnHand("l", h);
      return castLight(palm.x, palm.y + 0.2);
    }),
    material: material(magic(0.8)),
    anchor: "hand-l",
    depth: 0,
    layer: "foreground",
    visibility: { poses: ["cast"] },
  },
];

const plus = (a: WorldPoint, b: WorldPoint): WorldPoint => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
const minus = (a: WorldPoint, b: WorldPoint): WorldPoint => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});

/** The anchors the torso carries: it turns them about the waist. */
const TORSO_ANCHORS: readonly AnchorId[] = [
  "neck",
  "head-centre",
  "back",
  "shoulder-l",
  "shoulder-r",
];

/** A screen transform per view: `turn` seen from it, then `more` of the view's own. */
function turnedEveryView(
  turn: Turn,
  more: (heading: number) => PoseTransform = () => ({}),
): PoseTransform {
  return {
    directional: everyView((h) => {
      const { rotate, scale } = screenTurn(turn, h);
      const own = more(h);
      return {
        ...own,
        rotate: rotate + (own.rotate ?? 0),
        scale: { x: scale.x * (own.scale?.x ?? 1), y: scale.y * (own.scale?.y ?? 1) },
      };
    }),
  };
}

/**
 * A pose as anchors and transforms: the parts turned in 3D about their
 * joints, every anchor below a joint carried with it, and each component
 * given the turn as the camera sees it from each view (`screenTurn`).
 * `body` lays the whole figure down about `at`, for the knockdown.
 */
function pose(id: PocPoseId): CharacterPoseDefinition {
  const lying = id === "lying";
  const { bob, shift, breathe, lean, sway, armR, armL, tilt, flare } = lying ? REST : POSES[id];
  const body = lying ? LYING : STILL;
  const at = lying ? LYING_AT : { x: 0, y: 0, z: 0 };
  const placed = (p: WorldPoint): WorldPoint => plus(at, body(p));
  const { waistY } = DERVISH_MEASURE;

  const waist = restAt("waist");
  const torso = pitch(-lean);
  const posedWaist = plus(waist, { x: shift, y: 0, z: bob });
  const targets = new Map<AnchorId, WorldPoint>([["waist", posedWaist]]);
  for (const anchor of TORSO_ANCHORS) {
    const lifted = plus(torso(minus(restAt(anchor), waist)), { x: 0, y: 0, z: breathe });
    targets.set(anchor, plus(posedWaist, lifted));
  }
  const arm = (side: "l" | "r", turn: ArmTurn): Turn => {
    const joint = then(then(roll(turn.out, side === "l" ? 1 : -1), pitch(turn.forward)), torso);
    const shoulder = restAt(`shoulder-${side}`);
    const posedShoulder = targets.get(`shoulder-${side}`) ?? shoulder;
    for (const anchor of [`elbow-${side}`, `hand-${side}`] as const) {
      targets.set(anchor, plus(posedShoulder, joint(minus(restAt(anchor), shoulder))));
    }
    return joint;
  };
  const right = arm("r", armR);
  const left = arm("l", armL);
  for (const { anchor } of ATTACHMENTS) {
    const target = targets.get(anchor) ?? restAt(anchor);
    targets.set(anchor, placed(target));
  }
  // The grip stays in the hand: the hand carries it.
  targets.delete("weapon-grip");

  /**
   * An arm's transform from each view: as `joint` turns it, but rotated
   * and stretched so its drawn hand moves exactly as far as its hand
   * anchor, and the scythe in that hand stays in it.
   */
  const aimed =
    (side: "l" | "r", joint: Turn) =>
    (h: number): Transform => {
      const seen = (p: WorldPoint): Point => project(turned(p, h));
      const moved = (anchor: AnchorId): Point => {
        const to = seen(targets.get(anchor) ?? restAt(anchor));
        const from = seen(restAt(anchor));
        return { x: to.x - from.x, y: to.y - from.y };
      };
      const { scale } = screenTurn(then(joint, body), h);
      const pivot = seen(restAt(`shoulder-${side}`));
      const hand = drawnHand(side, h);
      const reach = { x: hand.x - pivot.x, y: hand.y - pivot.y };
      const handMoved = moved(`hand-${side}`);
      const shoulderMoved = moved(`shoulder-${side}`);
      const goal = {
        x: reach.x + handMoved.x - shoulderMoved.x,
        y: reach.y + handMoved.y - shoulderMoved.y,
      };
      const wide = reach.x * scale.x;
      const tall =
        (Math.sign(scale.y) * Math.sqrt(Math.max(0, goal.x ** 2 + goal.y ** 2 - wide ** 2))) /
        Math.abs(reach.y);
      const rotate = Math.atan2(goal.y, goal.x) - Math.atan2(tall * reach.y, wide);
      return { rotate: (rotate * 180) / Math.PI, scale: { x: scale.x, y: tall } };
    };
  const aimR = aimed("r", right);
  const aimL = aimed("l", left);

  const chest = 1 + breathe / (restAt("neck").z - waist.z);
  const upper = then(torso, body);
  return {
    id,
    anchors: offsetsTo(ATTACHMENTS, targets),
    transforms: {
      robe: turnedEveryView(body, (h) => {
        // The bell has no anchor: it goes where the body takes its feet.
        const feet = project(turned(at, h));
        return {
          translate: { x: feet.x, y: feet.y },
          scale: { x: flare, y: 1 },
          deform: { shear: across(h, sway, sway, -sway), top: waistY },
        };
      }),
      torso: turnedEveryView(upper, () => ({ scale: { x: 1, y: chest } })),
      belt: turnedEveryView(upper),
      sash: turnedEveryView(upper),
      hood: turnedEveryView(upper),
      "hood-tail": turnedEveryView(upper),
      cape: turnedEveryView(upper, (h) => ({
        deform: { shear: sway * across(h, 0.6, -0.8, -0.6), top: 1.6 },
      })),
      "arm-r": { directional: everyView(aimR) },
      "arm-l": { directional: everyView(aimL) },
      // The scythe turns with the hand that grips it, and tilts in it.
      scythe: {
        directional: everyView((h) => ({
          rotate: (aimR(h).rotate ?? 0) + across(h, -tilt, -tilt, tilt),
        })),
      },
      "cast-light": turnedEveryView(body),
    },
  };
}

/** How far each cape state swings the hem, body units: out behind, to the body's left, and up. */
const CAPE_SWING: Readonly<Record<CapeState, WorldPoint>> = {
  hang: { x: 0, y: 0, z: 0 },
  lift: { x: 0, y: -0.25, z: 0.15 },
  trail: { x: 0, y: -0.5, z: 0.3 },
  "swing-left": { x: 0.35, y: -0.2, z: 0.1 },
  "swing-right": { x: -0.35, y: -0.2, z: 0.1 },
};

/** The cape's top, where it hangs from the back, and its hem, screen height at rest. */
const CAPE_TOP = 1.6;
const CAPE_HEM = 0.35;

/**
 * A cape state as one transform of the one cape: from each view, the
 * hem goes where the swing takes it, the top stays.
 */
function capeState(state: CapeState): PoseTransform {
  const swing = CAPE_SWING[state];
  return {
    directional: everyView((h) => {
      const hem = project(turned(swing, h));
      return {
        scale: { x: 1, y: 1 - hem.y / (CAPE_TOP - CAPE_HEM) },
        deform: { shear: hem.x / (1 - CAPE_HEM / CAPE_TOP), top: CAPE_TOP },
      };
    }),
  };
}

/** The PoC Dervish as a character definition: `assemble` draws it in a view and pose. */
export const DERVISH_POC: CharacterDefinition = defineCharacter({
  id: "dervish-poc",
  components: COMPONENTS,
  materials: [...MATERIALS.values()],
  attachments: ATTACHMENTS,
  poses: POC_POSES.map(pose),
  capes: {
    hang: capeState("hang"),
    lift: capeState("lift"),
    trail: capeState("trail"),
    "swing-left": capeState("swing-left"),
    "swing-right": capeState("swing-right"),
  },
  directions: POC_VIEWS.map((id) => ({ id, heading: pocHeading(id) })),
  palette: DERVISH_TONES,
});
