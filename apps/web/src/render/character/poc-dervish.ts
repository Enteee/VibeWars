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
 * The three views are authored one by one; a direction system that
 * derives all 16 headings is #4916. Nothing here is wired into a match.
 */
import { project, ringArc } from "../camera.js";
import { type ShapeGroup, type ToneId, type VectorShape, discPath, mapGroup } from "./geometry.js";
import {
  ellipsePath,
  mirrorX,
  path,
  rotatePath,
  scalePath,
  translatePath,
  type PathCommand,
} from "../vector/path.js";

export type PocViewId = "front" | "side" | "rear";
export type PocPoseId = "stand" | "walk-a" | "walk-b" | "cast";

export const POC_VIEWS: readonly PocViewId[] = ["front", "side", "rear"];
export const POC_POSES: readonly PocPoseId[] = ["stand", "walk-a", "walk-b", "cast"];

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

interface Pose {
  /** Whole-figure rise, the walk's bob. */
  readonly bob: number;
  /** Hem shift at the bottom, the walk's sway (waist stays). */
  readonly sway: number;
  /** Swing of the free arm about its shoulder, degrees, forward positive. */
  readonly swing: number;
  /** The scythe's tilt about the hand, degrees, blade outward positive. */
  readonly tilt: number;
  /** The scythe hand's rise, the cast. */
  readonly raise: number;
  /** The free hand is held out, palm up, with a cast light. */
  readonly casting: boolean;
  /** Hem flare, the cast's robe catching the turn. */
  readonly flare: number;
}

const POSES: Readonly<Record<PocPoseId, Pose>> = {
  stand: { bob: 0, sway: 0, swing: 0, tilt: 0, raise: 0, casting: false, flare: 1 },
  "walk-a": { bob: 0.04, sway: 0.08, swing: 8, tilt: 6, raise: 0, casting: false, flare: 1 },
  "walk-b": { bob: 0.04, sway: -0.08, swing: -8, tilt: -6, raise: 0, casting: false, flare: 1 },
  cast: { bob: 0, sway: 0, swing: 0, tilt: 14, raise: 0.28, casting: true, flare: 1.06 },
};

// ------------------------------------------------------------------ helpers

type Fill = NonNullable<VectorShape["fill"]>;

const cloth = (tone: ToneId, shade?: number): Fill =>
  shade === undefined ? { material: "cloth", tone } : { material: "cloth", tone, shade };
const fold = (alpha: number): Fill => ({ material: "flat", tone: "ink", alpha });
const ridge = (alpha: number): Fill => ({ material: "flat", tone: "light", alpha });
const flat = (tone: ToneId, alpha?: number): Fill =>
  alpha === undefined ? { material: "flat", tone } : { material: "flat", tone, alpha };

function shape(
  id: string,
  p: readonly PathCommand[],
  fill: NonNullable<Fill>,
  depth: number,
): VectorShape {
  return { id, path: p, fill, depth };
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

/**
 * The sway of the hem: the bottom moves by `sway`, the waist stays.
 * Everything below the ground is the hem's near half, and moves whole.
 */
function swayed(p: readonly PathCommand[], sway: number, waistY: number): PathCommand[] {
  if (sway === 0) return p.slice();
  return p.map((c) => {
    const k = (y: number): number => sway * Math.min(1, Math.max(0, 1 - y / waistY));
    switch (c.op) {
      case "move":
      case "line":
        return { op: c.op, x: c.x + k(c.y), y: c.y };
      case "quad":
        return { op: "quad", cx: c.cx + k(c.cy), cy: c.cy, x: c.x + k(c.y), y: c.y };
      case "cubic":
        return {
          op: "cubic",
          c1x: c.c1x + k(c.c1y),
          c1y: c.c1y,
          c2x: c.c2x + k(c.c2y),
          c2y: c.c2y,
          x: c.x + k(c.y),
          y: c.y,
        };
      case "close":
        return c;
    }
  });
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

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/** The cowl's peak: leaning back, so above the axis on screen. */
const PEAK = project({ x: 0.02, y: -0.2, z: DERVISH_MEASURE.peakY - 0.06 });

// ------------------------------------------------------------- front, rear

/**
 * The robe's skirt: a bell from the waist to a hem that hangs lowest at
 * the front, with a scalloped edge, an accent hem band, four folds and
 * two ridges. Shared by the front and rear views.
 */
function skirt(pose: Pose, back: boolean): ShapeGroup {
  const { waistY } = DERVISH_MEASURE;
  const low = HEM_Z + 0.12;
  const shapes: VectorShape[] = [
    shape("bell", bellPath(), cloth("team"), 0),
    shape("hem-band", bandPath(), cloth("accent"), 1),
    // Folds hang from the waist and splay to the hem.
    shape("fold-l", skirtSliver(-0.18, waistY - 0.02, -0.5, low, 0.09, -0.04), fold(0.2), 2),
    shape("fold-r", skirtSliver(0.22, waistY - 0.02, 0.56, low, 0.09, 0.04), fold(0.2), 2),
    shape("fold-ll", skirtSliver(-0.36, waistY - 0.04, -0.82, low, 0.08, -0.05), fold(0.26), 2),
    shape("fold-rr", skirtSliver(0.34, waistY - 0.04, 0.84, low, 0.07, 0.05), fold(0.26), 2),
    shape("ridge-l", skirtSliver(-0.3, waistY - 0.06, -0.7, low, 0.05, -0.03), ridge(0.18), 3),
    shape("ridge-c", skirtSliver(0.04, waistY - 0.06, 0.2, low, 0.05, 0.0), ridge(0.14), 3),
    shape("rim", bellRimPath(), ridge(0.28), 4),
  ];
  const flared = shapes.map((s) => ({
    ...s,
    path: swayed(scalePath(s.path, pose.flare, 1), pose.sway, waistY),
  }));
  return { id: back ? "skirt-back" : "skirt", shapes: flared, depth: 1 };
}

/** The torso: team cloth from the waist to sloping shoulders, with the belt. */
function torso(pose: Pose): ShapeGroup {
  const { waistY, shoulder, shoulderY } = DERVISH_MEASURE;
  const shapes = [
    shape("body", torsoPath(shoulder, shoulder), cloth("team"), 0),
    shape(
      "chest-ridge",
      chestSliver(-0.22, shoulderY - 0.1, -0.3, waistY + 0.12, 0.1, -0.05),
      ridge(0.16),
      1,
    ),
    shape(
      "side-fold",
      chestSliver(0.3, shoulderY - 0.2, 0.36, waistY + 0.1, 0.1, 0.04),
      fold(0.18),
      1,
    ),
    shape("belt", beltPath(), { material: "leather", tone: "leather" }, 2),
  ];
  return {
    id: "torso",
    shapes: shapes.map((s) => ({ ...s, path: translatePath(s.path, 0, pose.bob) })),
    depth: 2,
  };
}

/**
 * The sash: an accent band from the left shoulder to the right hip,
 * lying on the chest, so it bends down with the torso's front. Front only.
 */
function sash(pose: Pose): ShapeGroup {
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
  const shapes = [
    shape("band", band, cloth("accent"), 0),
    shape("band-shade", chestSliver(0.36, 1.68, -0.26, waistY + 0.04, 0.05, 0.02), fold(0.22), 1),
  ];
  return {
    id: "sash",
    shapes: shapes.map((s) => ({ ...s, path: translatePath(s.path, 0, pose.bob) })),
    depth: 3,
  };
}

/**
 * An arm at the figure's side: a wide sleeve to the elbow, a bare
 * forearm, a leather bracer at the wrist, the hand. Authored for the
 * screen-left side; `mirrorX` gives the other.
 */
function armDown(swing: number): VectorShape[] {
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
  const parts = [
    shape("sleeve", sleeve, cloth("cloth"), 0),
    shape("sleeve-fold", sliver(-0.62, 1.6, -0.84, 1.3, 0.05, -0.03), fold(0.22), 1),
    shape("forearm", forearm, { material: "skin", tone: "skin" }, 2),
    shape("bracer", bracer, { material: "leather", tone: "leather" }, 3),
    shape("hand", discPath(-0.72, 0.92, 0.1), { material: "skin", tone: "skin" }, 4),
  ];
  return parts.map((s) => ({ ...s, path: rotatePath(s.path, swing, -0.56, 1.66) }));
}

/** The free arm held out, palm up, with the cast's light. Screen-right side. */
function armCasting(): VectorShape[] {
  const sleeve = path()
    .move(0.5, 1.68)
    .cubic(0.66, 1.62, 0.8, 1.5, 0.86, 1.34)
    .cubic(0.8, 1.26, 0.68, 1.26, 0.6, 1.3)
    .cubic(0.56, 1.44, 0.5, 1.56, 0.42, 1.66)
    .close()
    .done();
  const forearm = path()
    .move(0.82, 1.4)
    .cubic(0.7, 1.46, 0.56, 1.5, 0.42, 1.52)
    .line(0.42, 1.4)
    .cubic(0.56, 1.36, 0.68, 1.3, 0.76, 1.28)
    .close()
    .done();
  const bracer = path()
    .move(0.62, 1.5)
    .line(0.5, 1.53)
    .line(0.5, 1.38)
    .line(0.62, 1.35)
    .close()
    .done();
  return [
    shape("sleeve", sleeve, cloth("cloth"), 0),
    shape("forearm", forearm, { material: "skin", tone: "skin" }, 2),
    shape("bracer", bracer, { material: "leather", tone: "leather" }, 3),
    shape("hand", discPath(0.36, 1.48, 0.1), { material: "skin", tone: "skin" }, 4),
  ];
}

/** The cast's light over the open palm: no outline, it is not cloth. */
function castLight(x: number, y: number): ShapeGroup {
  return {
    id: "cast-light",
    depth: 9,
    outlined: false,
    shapes: [
      shape("glow", discPath(x, y, 0.22), flat("light", 0.35), 0),
      shape("core", discPath(x, y, 0.11), flat("light", 0.8), 1),
    ],
  };
}

/**
 * The cowl: a hood whose back rises to a peak leaning back, cheeks
 * covered, a shadowed opening with the face low in it, lower cloth
 * draping to the shoulders as a pointed mantle. `back` is the rear view:
 * no opening, a seam down the back.
 */
function hood(pose: Pose, back: boolean): ShapeGroup {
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
  const shapes: VectorShape[] = [
    shape("mantle", mantlePath(), cloth("cloth"), 0),
    shape(
      "mantle-fold",
      sliver(-0.3, shoulderY + 0.1, -0.08, mantleEdge(-0.08) + 0.06, 0.05, -0.02),
      fold(0.24),
      1,
    ),
    shape("dome", dome, cloth("cloth"), 2),
    shape("crown", crown, ridge(0.22), 3),
    // Folds down the back of the cowl, from the peak.
    shape("peak-fold", sliver(PEAK.x + 0.02, PEAK.y - 0.04, 0.4, 1.86, 0.06, 0.08), fold(0.22), 3),
    shape(
      "peak-ridge",
      sliver(PEAK.x - 0.06, PEAK.y - 0.06, -0.36, 2.0, 0.07, -0.08),
      ridge(0.2),
      3,
    ),
  ];
  if (back) {
    const nape = onFront(0, z, r).y + 0.06;
    shapes.push(shape("seam", sliver(PEAK.x, PEAK.y - 0.1, -0.02, nape, 0.03, 0.0), fold(0.3), 4));
  } else {
    // The face is at the front of the cowl, nearer the camera: it drops.
    const front = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, -FACE_DROP);
    shapes.push(
      shape("opening", front(opening), flat("lining"), 4),
      shape("face", front(ellipsePath(0, 1.92, 0.2, 0.17)), { material: "skin", tone: "skin" }, 5),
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
      ),
    );
  }
  return {
    id: "hood",
    shapes: shapes.map((s) => ({ ...s, path: translatePath(s.path, 0, pose.bob) })),
    depth: 6,
  };
}

/** The cape's hem ring, and how far its two scallops hang. */
const CAPE_HEM = { r: 0.72, z: 0.4, sag: 0.05 } as const;

/** The short cape: behind the body in the front view, over it in the rear. */
function cape(pose: Pose, back: boolean): ShapeGroup {
  const { shoulderY } = DERVISH_MEASURE;
  const { r, z, sag } = CAPE_HEM;
  // The hem is the near half of a ring: from behind, nearest the camera.
  const cloak = join(
    path()
      .move(-0.64, shoulderY - 0.02)
      .cubic(-0.74, 1.3, -0.78, 0.8, -r, z)
      .done(),
    ringArc(0, z, r, Math.PI, 0, sag, 2),
    path()
      .cubic(0.78, 0.8, 0.74, 1.3, 0.64, shoulderY - 0.02)
      .cubic(0.3, shoulderY + 0.1, -0.3, shoulderY + 0.1, -0.64, shoulderY - 0.02)
      .done(),
    CLOSE,
  );
  const shapes: VectorShape[] = [shape("cloak", cloak, cloth("team", 0.88), 0)];
  if (back) {
    // Folds run down the cape to its hem, bending with the back.
    const hemAt = (x: number): number => onFront(x, z + 0.06, r).y;
    shapes.push(
      shape(
        "cape-fold-l",
        sliver(-0.3, shoulderY - 0.1, -0.46, hemAt(-0.46), 0.08, -0.03),
        fold(0.22),
        1,
      ),
      shape(
        "cape-fold-r",
        sliver(0.26, shoulderY - 0.1, 0.4, hemAt(0.4), 0.08, 0.03),
        fold(0.22),
        1,
      ),
      shape(
        "cape-ridge",
        sliver(-0.06, shoulderY - 0.14, 0.0, hemAt(0), 0.08, -0.02),
        ridge(0.14),
        1,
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
      ),
    );
  }
  return {
    id: "cape",
    shapes: shapes.map((s) => ({
      ...s,
      path: swayed(translatePath(s.path, 0, pose.bob), pose.sway * 0.6, 1.6),
    })),
    depth: back ? 4 : 0,
  };
}

/**
 * The scythe, upright in the right hand (screen left in the front view):
 * a leaning shaft with a leather grip and a steel ferrule, the crescent
 * sweeping across above the hood. Authored about the hand at
 * (-0.72, 0.92); the pose lifts and tilts it there.
 */
function scythe(pose: Pose): ShapeGroup {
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
  const shapes = [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0),
    shape("grip", grip, { material: "leather", tone: "leather" }, 1),
    shape("ferrule", ferrule, { material: "metal", tone: "steel" }, 2),
    shape("blade", blade, { material: "metal", tone: "steel" }, 3),
    shape("edge", edge, ridge(0.55), 4),
  ];
  const held = shapes.map((s) => ({
    ...s,
    path: translatePath(rotatePath(s.path, -pose.tilt, -0.72, 0.92), 0, pose.bob + pose.raise),
  }));
  return { id: "scythe", shapes: held, depth: 8 };
}

/** The scythe arm raised for the cast: the sleeve follows the hand up. */
function armRaised(raise: number): VectorShape[] {
  const sleeve = path()
    .move(-0.56, 1.66)
    .cubic(-0.76, 1.66, -0.94, 1.56, -1.0, 1.4)
    .cubic(-0.94, 1.32, -0.8, 1.32, -0.72, 1.38)
    .cubic(-0.66, 1.5, -0.56, 1.56, -0.46, 1.64)
    .close()
    .done();
  const forearm = path()
    .move(-0.96, 1.42)
    .cubic(-0.9, 1.3, -0.84, 1.2, -0.8, 1.1 + raise)
    .line(-0.68, 1.1 + raise)
    .cubic(-0.72, 1.22, -0.76, 1.3, -0.8, 1.4)
    .close()
    .done();
  const bracer = cuff(-0.74, 1.26 + raise * 0.4, 1.16 + raise * 0.4, 0.09);
  return [
    shape("sleeve", sleeve, cloth("cloth"), 0),
    shape("forearm", forearm, { material: "skin", tone: "skin" }, 2),
    shape("bracer", bracer, { material: "leather", tone: "leather" }, 3),
    shape("hand", discPath(-0.74, 0.92 + raise, 0.1), { material: "skin", tone: "skin" }, 4),
  ];
}

function frontOrRear(pose: Pose, back: boolean): ShapeGroup[] {
  const groups: ShapeGroup[] = [cape(pose, back), skirt(pose, back), torso(pose)];
  if (!back) groups.push(sash(pose));
  // The scythe hand: screen left when facing us, screen right from behind.
  const weaponArm = pose.casting ? armRaised(pose.raise) : armDown(-pose.swing);
  const free: VectorShape[] = pose.casting
    ? armCasting()
    : armDown(pose.swing).map((s) => ({ ...s, path: mirrorX(s.path) }));
  const arms: ShapeGroup = {
    id: "arms",
    depth: 5,
    shapes: [...weaponArm, ...free.map((s) => ({ ...s, id: `${s.id}-free` }))].map((s) => ({
      ...s,
      path: translatePath(s.path, 0, pose.bob),
    })),
  };
  groups.push(arms, hood(pose, back), scythe(pose));
  if (pose.casting) groups.push(castLight(0.36, 1.6 + pose.bob));
  const oriented = back ? groups.map((g) => mapGroup(g, mirrorX)) : groups;
  return oriented;
}

// --------------------------------------------------------------------- side

/**
 * The side view, facing screen right: the cape hangs at the back, the
 * cowl's peak leans back and the face shows in profile at the front of
 * the opening, the scythe is in the near hand in front of the hip with
 * its crescent sweeping forward, the way the figure faces.
 */
function side(pose: Pose): ShapeGroup[] {
  const { waistY, shoulderY } = DERVISH_MEASURE;
  const low = HEM_Z + 0.12;
  const bob = pose.bob;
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
  // The cowl in profile: the peak leans back (left), the opening faces right.
  const { z: baseZ } = HOOD_BASE;
  const dome = join(
    path().move(-0.46, baseZ).done(),
    ringArc(0, baseZ, 0.46, Math.PI, 0),
    path()
      .cubic(0.5, 1.84, 0.5, 1.96, 0.46, 2.08)
      .cubic(0.42, 2.3, 0.2, 2.56, -0.1, PEAK.y + 0.02)
      .cubic(-0.3, PEAK.y + 0.06, -0.44, 2.6, -0.52, 2.5)
      .cubic(-0.74, 2.34, -0.7, 1.96, -0.46, baseZ)
      .done(),
    CLOSE,
  );
  const opening = path()
    .move(0.12, 1.76)
    .cubic(0.16, 1.98, 0.3, 2.18, 0.48, 2.08)
    .cubic(0.52, 1.94, 0.48, 1.8, 0.44, 1.74)
    .close()
    .done();
  const face = path()
    .move(0.2, 1.78)
    .cubic(0.22, 1.9, 0.3, 2.02, 0.44, 2.02)
    .cubic(0.48, 1.92, 0.46, 1.82, 0.42, 1.76)
    .close()
    .done();
  const sleeve = join(
    path().move(0.2, 1.68).cubic(0.36, 1.6, 0.46, 1.42, 0.5, 1.24).done(),
    ringArc(0.32, 1.24, 0.18, 0, Math.PI),
    path().cubic(0.1, 1.42, 0.08, 1.56, 0.04, 1.66).done(),
    CLOSE,
  );
  const forearm = path()
    .move(0.42, 1.26)
    .cubic(0.4, 1.16, 0.38, 1.06, 0.36, 0.98)
    .line(0.22, 0.98)
    .cubic(0.22, 1.06, 0.22, 1.16, 0.2, 1.24)
    .close()
    .done();
  const bracer = cuff(0.315, 1.16, 1.02, 0.11);
  const handX = 0.32;
  const handY = 0.92;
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
  const lift = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, bob);
  // The near arm, and the scythe in it, hang on the camera's side of the body.
  const near = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, bob - NEAR_ARM);
  const swingArm = (p: readonly PathCommand[]): PathCommand[] =>
    rotatePath(near(p), -pose.swing * 0.6, 0.2, 1.68 + bob - NEAR_ARM);
  const weapon = (p: readonly PathCommand[]): PathCommand[] =>
    translatePath(rotatePath(p, -pose.tilt, handX, handY), 0, bob - NEAR_ARM + pose.raise);
  const castRaise = pose.casting ? pose.raise : 0;
  const groups: ShapeGroup[] = [
    {
      id: "cape",
      depth: 0,
      shapes: [
        shape("cloak", swayed(lift(cloak), -pose.sway * 0.8, 1.6), cloth("team", 0.88), 0),
        shape(
          "cape-fold",
          swayed(
            lift(sliver(-0.3, shoulderY - 0.1, -0.7, 0.4, 0.08, -0.04)),
            -pose.sway * 0.8,
            1.6,
          ),
          fold(0.22),
          1,
        ),
      ],
    },
    {
      id: "skirt",
      depth: 1,
      shapes: [
        shape(
          "bell",
          swayed(scalePath(bellPath(), pose.flare, 1), pose.sway, waistY),
          cloth("team"),
          0,
        ),
        shape(
          "hem-band",
          swayed(scalePath(bandPath(), pose.flare, 1), pose.sway, waistY),
          cloth("accent"),
          1,
        ),
        shape(
          "fold-a",
          swayed(skirtSliver(-0.14, waistY - 0.02, -0.46, low, 0.09, -0.04), pose.sway, waistY),
          fold(0.2),
          2,
        ),
        shape(
          "fold-b",
          swayed(skirtSliver(-0.3, waistY - 0.04, -0.74, low, 0.08, -0.05), pose.sway, waistY),
          fold(0.26),
          2,
        ),
        shape(
          "fold-c",
          swayed(skirtSliver(0.26, waistY - 0.04, 0.68, low, 0.08, 0.04), pose.sway, waistY),
          fold(0.2),
          2,
        ),
        shape(
          "ridge",
          swayed(skirtSliver(-0.22, waistY - 0.06, -0.6, low, 0.05, -0.03), pose.sway, waistY),
          ridge(0.18),
          3,
        ),
        shape("rim", swayed(bellRimPath(), pose.sway, waistY), ridge(0.28), 4),
      ],
    },
    {
      id: "torso",
      depth: 2,
      shapes: [
        shape("body", lift(torsoPath(0.6, 0.56)), cloth("team"), 0),
        shape(
          "chest-ridge",
          lift(chestSliver(-0.2, shoulderY - 0.12, -0.28, waistY + 0.12, 0.1, -0.04)),
          ridge(0.16),
          1,
        ),
        shape("belt", lift(beltPath()), { material: "leather", tone: "leather" }, 2),
      ],
    },
    {
      id: "hood",
      depth: 6,
      shapes: [
        shape("mantle", lift(mantlePath()), cloth("cloth"), 0),
        shape("dome", lift(dome), cloth("cloth"), 1),
        shape(
          "peak-fold",
          lift(sliver(-0.36, PEAK.y - 0.04, -0.5, 1.9, 0.06, -0.06)),
          fold(0.22),
          2,
        ),
        shape(
          "peak-ridge",
          lift(sliver(-0.12, PEAK.y - 0.02, 0.1, 2.1, 0.07, 0.02)),
          ridge(0.2),
          2,
        ),
        shape("opening", lift(opening), flat("lining"), 3),
        shape("face", lift(face), { material: "skin", tone: "skin" }, 4),
        shape(
          "brow",
          lift(
            path()
              .move(0.16, 1.9)
              .cubic(0.26, 2.14, 0.4, 2.12, 0.46, 2.0)
              .cubic(0.36, 2.0, 0.26, 1.96, 0.16, 1.9)
              .close()
              .done(),
          ),
          fold(0.5),
          5,
        ),
      ],
    },
    {
      id: "arms",
      depth: 7,
      shapes: [
        shape("sleeve", swingArm(sleeve), cloth("cloth"), 0),
        shape("sleeve-fold", swingArm(sliver(0.16, 1.62, 0.4, 1.32, 0.05, 0.03)), fold(0.22), 1),
        shape(
          "forearm",
          swingArm(translatePath(forearm, 0, castRaise)),
          { material: "skin", tone: "skin" },
          2,
        ),
        shape(
          "bracer",
          swingArm(translatePath(bracer, 0, castRaise)),
          { material: "leather", tone: "leather" },
          3,
        ),
        shape(
          "hand",
          swingArm(discPath(handX, handY + castRaise, 0.1)),
          { material: "skin", tone: "skin" },
          4,
        ),
      ],
    },
    {
      id: "scythe",
      depth: 8,
      shapes: [
        shape("shaft", weapon(shaft), { material: "wood", tone: "wood" }, 0),
        shape("grip", weapon(grip), { material: "leather", tone: "leather" }, 1),
        shape("ferrule", weapon(ferrule), { material: "metal", tone: "steel" }, 2),
        shape("blade", weapon(blade), { material: "metal", tone: "steel" }, 3),
        shape("edge", weapon(edge), ridge(0.55), 4),
      ],
    },
  ];
  if (pose.casting) groups.push(castLight(0.72, 1.28 + bob - NEAR_ARM));
  return groups;
}

// ------------------------------------------------------------------- export

/** The PoC Dervish in one view and pose, as groups in draw order. */
export function dervishPoc(view: PocViewId, poseId: PocPoseId): ShapeGroup[] {
  const pose = POSES[poseId];
  const groups = view === "side" ? side(pose) : frontOrRear(pose, view === "rear");
  return groups.slice().sort((a, b) => a.depth - b.depth);
}
