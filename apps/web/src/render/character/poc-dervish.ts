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
import { STACK_POSES, type CapeState } from "../sprite-stack.js";
import { turned, type AnchorId, type AttachmentDefinition } from "./anchors.js";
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
import type { Deformation, PoseTransform, Transform } from "./transform.js";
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

/**
 * Every pose the figure has (#4999): the stacker's eight by name, so a
 * stacker pose is the pose it shows, then the knockdown's `lying` and
 * the swing's `attack-a` (wind-up) and `attack-b` (strike) #4920 plays.
 */
export const POC_POSES = [...STACK_POSES, "lying", "attack-a", "attack-b"] as const;
export type PocPoseId = (typeof POC_POSES)[number];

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
    shape("hand", discPath(-0.72, 0.92, 0.1), { material: "skin", tone: "skin" }, 4, "dome"),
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

const REST: ReadonlyMap<AnchorId, WorldPoint> = new Map(ATTACHMENTS.map((a) => [a.anchor, a.at]));
const PARENT: ReadonlyMap<AnchorId, AnchorId | undefined> = new Map(
  ATTACHMENTS.map((a) => [a.anchor, a.parent]),
);

/** The rest point of an anchor of the body. */
function rest(anchor: AnchorId): WorldPoint {
  const at = REST.get(anchor);
  if (at === undefined) throw new Error(`the Dervish has no anchor "${anchor}"`);
  return at;
}

/** Whether `anchor` hangs from `root`, or is it. */
function under(anchor: AnchorId, root: AnchorId): boolean {
  for (let a: AnchorId | undefined = anchor; a !== undefined; a = PARENT.get(a)) {
    if (a === root) return true;
  }
  return false;
}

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

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly PocViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly PocViewId[] = ["h135", "h157", "h180"];

/** The torso and belt are this deep for their width: turned, the shoulders narrow. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };
/** A sleeve hangs round its own axis, through the hand, open at the hand. */
const ARM_AXIS = -0.72;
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
    // Over the palm of the hand at rest, which the cast lifts out and up.
    geometry: Object.fromEntries(
      POC_VIEWS.map((view) => {
        const { x, y } = onScreen(plus(rest("hand-l"), { x: 0, y: 0, z: 0.16 }), view);
        return [view, castLight(x, y)];
      }),
    ),
    material: material(magic(0.8)),
    anchor: "hand-l",
    depth: 0,
    layer: "foreground",
    visibility: { poses: ["cast"] },
  },
];

// -------------------------------------------------------------------- poses

/**
 * An arm's swing about its shoulder, degrees: forward, then out to its own
 * side; then its elbow's bend, the forearm raised forward and up, which
 * lifts the hand without carrying it outward.
 */
interface Swing {
  readonly forward: number;
  readonly out: number;
  readonly bend?: number;
}

/**
 * How a pose moves the body (#4999), in the body's frame: the joints
 * turn and the parts follow them. `pose()` turns it into anchors and
 * the transforms that carry each part with its anchors.
 */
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
  /** Hem shift at the bottom, screen units: the legs' sway inside the bell (the waist stays). */
  readonly sway: number;
  /**
   * The scythe's tilt on the hand, degrees: positive sweeps the blade
   * across the body in the front and rear views and forward in the side's,
   * negative draws it out and back.
   */
  readonly tilt: number;
  /**
   * The side view's tilt when it is not `tilt`: the frame holds less of a
   * swing ahead of the figure than across it, so a strike sweeps less seen
   * from the side.
   */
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
 * The standing poses. A contact reaches: the free arm swings against
 * the leading foot, the scythe arm less. A pass stands nearly upright,
 * the waist risen. A cast leans in with the free arm out and up, the
 * light over its palm, and draws the scythe back out of its way. A swing
 * (#4920) winds up with the scythe arm raised back and out, the body
 * turned away and the blade tipped back, then strikes: the arm comes
 * through forward, the body leans into it and the robe flares.
 */
const MOTIONS: Readonly<Record<Exclude<PocPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.017 },
  "breath-b": { ...STILL, breath: 0.035 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 18, out: 0 },
    armL: { forward: -28, out: 0 },
    step: 0.26,
    sway: 0.13,
    tilt: 6,
  },
  "pass-a": {
    ...STILL,
    bob: 0.05,
    armR: { forward: 4, out: 0 },
    armL: { forward: -6, out: 0 },
    step: 0.06,
    sway: 0.03,
    tilt: 3,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -18, out: 0 },
    armL: { forward: 28, out: 0 },
    step: -0.26,
    sway: -0.13,
    tilt: -6,
  },
  "pass-b": {
    ...STILL,
    bob: 0.05,
    armR: { forward: -4, out: 0 },
    armL: { forward: 6, out: 0 },
    step: -0.06,
    sway: -0.03,
    tilt: -3,
  },
  cast: {
    ...STILL,
    lean: 10,
    armR: { forward: -6, out: 15 },
    armL: { forward: 35, out: 45 },
    tilt: 14,
    flare: 1.06,
  },
  "attack-a": {
    ...STILL,
    bob: 0.02,
    lean: -5,
    armR: { forward: -15, out: 20, bend: 55 },
    armL: { forward: 18, out: 5 },
    step: 0.1,
    sway: -0.05,
    tilt: 25,
    sideTilt: -20,
  },
  "attack-b": {
    ...STILL,
    bob: -0.03,
    lean: 14,
    armR: { forward: -10, out: -12 },
    armL: { forward: -28, out: 0 },
    step: -0.2,
    sway: 0.08,
    tilt: 38,
    sideTilt: 8,
    flare: 1.08,
  },
};

/** How high the lying body's middle is off the ground: it lies on its back, not in it. */
const LYING_LIFT = 0.35;

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: PocViewId = "h000";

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

/** `p` turned about `pivot` so that what hung below it swings `deg` forward. */
function pitch(p: WorldPoint, pivot: WorldPoint, deg: number): WorldPoint {
  const a = (deg * Math.PI) / 180;
  const d = minus(p, pivot);
  return plus(pivot, {
    x: d.x,
    y: d.y * Math.cos(a) - d.z * Math.sin(a),
    z: d.y * Math.sin(a) + d.z * Math.cos(a),
  });
}

/** `p` turned about `pivot` so that what hung below it swings `deg` out to `side` (1 the left, -1 the right). */
function roll(p: WorldPoint, pivot: WorldPoint, deg: number, side: number): WorldPoint {
  const a = (deg * Math.PI) / 180;
  const d = minus(p, pivot);
  return plus(pivot, {
    x: d.x * Math.cos(a) - side * d.z * Math.sin(a),
    y: d.y,
    z: side * d.x * Math.sin(a) + d.z * Math.cos(a),
  });
}

/**
 * Knocked down in `view` (#5013): the body on its back, its head where
 * its back was, then turned about the ground under its waist so that it
 * lies across the screen with its head on the left. Lying along its own
 * back, it would point into the screen in the front view and, squashed,
 * still stand head over feet there.
 */
function fallen(p: WorldPoint, view: PocViewId): WorldPoint {
  const down = { x: p.x, y: -p.z, z: p.y + LYING_LIFT };
  const waist = rest("waist");
  const pivot = { x: waist.x, y: -waist.z, z: 0 };
  // The head lies along the body's back, -y: turning the body by the
  // view's heading less a quarter turn carries the back to screen-left.
  return plus(pivot, turned(minus(down, pivot), 90 - pocHeading(view)));
}

/** Where every anchor of the body is in a pose: the joints turned, children with them. */
function posedBody(id: Exclude<PocPoseId, "lying">): ReadonlyMap<AnchorId, WorldPoint> {
  const at = new Map(REST);
  const move = (root: AnchorId, f: (p: WorldPoint) => WorldPoint): void => {
    for (const [anchor, p] of at) if (under(anchor, root)) at.set(anchor, f(p));
  };
  const m = MOTIONS[id];
  // Children first, each about its joint at rest: the arm swings, then the body leans it.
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
function lyingBody(view: PocViewId): ReadonlyMap<AnchorId, WorldPoint> {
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
function onScreen(p: WorldPoint, view: PocViewId): Point {
  return project(turned(p, pocHeading(view)));
}

/**
 * The transform that carries the segment `from`–`to` at rest, as drawn
 * in `drawn`, onto where the pose put it, on screen in `view`: stretched
 * along its length, never across, then turned. A part laid along it
 * follows it, so a sleeve ends where the hand went.
 */
function follow(
  drawn: PocViewId,
  view: PocViewId,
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

/**
 * The cape's hem moved by `by`, in the body's frame, on screen in
 * `view`: the hem's height by a stretch down from the shoulders, its
 * swing across by a shear that leaves the shoulders where they are.
 */
function hemMoved(view: PocViewId, by: WorldPoint): { scale: Point; deform: Deformation } {
  const top = onScreen(rest("back"), view).y;
  const moved = onScreen(by, view);
  const drop = top - CAPE_HEM_Y;
  return {
    scale: { x: 1, y: (drop - moved.y) / drop },
    deform: { shear: moved.x / (1 - CAPE_HEM_Y / top), top },
  };
}

/** A per-direction pose transform for every view. */
function perView(f: (view: PocViewId) => Omit<Transform, "mirror" | "directional">): PoseTransform {
  return { directional: Object.fromEntries(POC_VIEWS.map((view) => [view, f(view)])) };
}

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The torso, belt, sash
 * and cape follow the waist to the neck, the hood the neck to the head,
 * a sleeve its shoulder to its hand and the scythe the hand that grips
 * it. The bell is the legs: it sways and flares, and lies down with the
 * body.
 */
function pose(id: PocPoseId): CharacterPoseDefinition {
  // Lying, the body lies across the screen, so where it lies is each view's own.
  const bodies = new Map(
    POC_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(id)]),
  );
  // Lying on its back, it shows the camera its front whichever way it lies (#5013).
  const drawn = (view: PocViewId): PocViewId => (id === "lying" ? LYING_DRAWN : view);
  const at = (view: PocViewId, anchor: AnchorId): WorldPoint =>
    bodies.get(view)?.get(anchor) ?? rest(anchor);
  const along = (view: PocViewId, from: AnchorId, to: AnchorId) =>
    follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
  const m = id === "lying" ? STILL : MOTIONS[id];
  const { waistY } = DERVISH_MEASURE;
  const chest = (view: PocViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    // A breath stretches the chest up to the risen shoulders.
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  const ground = { x: 0, y: 0, z: 0 };
  // Lying, the bell and the cape over it collapse along the body: no wider across it than the shoulders.
  const collapse = id === "lying" ? DERVISH_MEASURE.shoulder / DERVISH_MEASURE.hem : 1;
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
              deform: { shear: across(pocHeading(view), m.sway, m.sway, -m.sway), top: waistY },
            })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      sash: perView(chest),
      // It hangs from the back: it leans with the body, but a breath does not stretch it,
      // and its hem sways with the legs. How it trails is its cape state's.
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return {
          scale: { x: scale.x * collapse, y: scale.y },
          rotate,
          deform: { shear: m.sway * across(pocHeading(view), 0.6, -0.8, -0.6), top: 1.6 },
        };
      }),
      hood: perView((view) => along(view, "neck", "head-centre")),
      "hood-tail": perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      // The wrist holds the scythe upright as the arm swings. Lying, it lies
      // alongside the body on its far side, wherever the hand fell.
      scythe: perView((view) => {
        if (id !== "lying") {
          return { rotate: across(pocHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt) };
        }
        const axis = onScreen(at(view, "waist"), view).y;
        const off = onScreen(at(view, "hand-r"), view).y - axis;
        return {
          rotate: along(view, "waist", "neck").rotate + 180,
          translate: { x: 0, y: Math.abs(off) - off },
        };
      }),
    },
  };
}

/**
 * The cape states (#4312) as transforms of the cape, over the pose: its
 * hem lifted, trailed out behind or swung to a side. The hood's tail
 * hangs from the head and stays.
 */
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

/** The PoC Dervish as a character definition: `assemble` draws it in a view and pose. */
export const DERVISH_POC: CharacterDefinition = defineCharacter({
  id: "dervish-poc",
  // The design asks for 54×80 (design.md, Findings), but the side view's
  // cast sweeps its crescent 29.4 px ahead of the feet, and a frame
  // mirrors about its feet. A swing (#4920) reaches further: the strike's
  // blade sweeps 30.6 px across at h022, and 68 wide holds it with the
  // outline's pixel and 3 to spare. 68 above the feet holds the lifted
  // blade; 20 below holds the hem's near half and the contact shadow, seen
  // from the map's camera (#4971).
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: [...MATERIALS.values()],
  attachments: ATTACHMENTS,
  poses: POC_POSES.map(pose),
  capeStates: CAPE_STATE_TRANSFORMS,
  directions: POC_VIEWS.map((id) => ({ id, heading: pocHeading(id) })),
  palette: DERVISH_TONES,
});
