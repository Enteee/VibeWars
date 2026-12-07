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

/** The sway of the hem: the bottom moves by `sway`, the waist stays. */
function swayed(p: readonly PathCommand[], sway: number, waistY: number): PathCommand[] {
  if (sway === 0) return p.slice();
  return p.map((c) => {
    const k = (y: number): number => sway * Math.max(0, 1 - y / waistY);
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

// ------------------------------------------------------------- front, rear

/**
 * The robe's skirt: a bell from the waist to a hem that hangs lowest at
 * the front, with a scalloped edge, an accent hem band, four folds and
 * two ridges. Shared by the front and rear views.
 */
function skirt(pose: Pose, back: boolean): ShapeGroup {
  const { hem, waist, waistY } = DERVISH_MEASURE;
  const bell = path()
    .move(-waist, waistY)
    .cubic(-waist - 0.1, 0.7, -hem + 0.06, 0.4, -hem, 0.14)
    // The hem: four scallops, lowest at the centre front.
    .cubic(-0.9, 0.02, -0.72, 0.0, -0.55, 0.05)
    .cubic(-0.4, 0.09, -0.2, -0.01, 0.0, 0.0)
    .cubic(0.2, -0.01, 0.4, 0.09, 0.55, 0.05)
    .cubic(0.72, 0.0, 0.9, 0.02, hem, 0.14)
    .cubic(hem - 0.06, 0.4, waist + 0.1, 0.7, waist, waistY)
    .close()
    .done();
  // The band above the hem: the bell's lowest 0.1, cut by a raised copy of the hem.
  const band = path()
    .move(-hem, 0.14)
    .cubic(-0.9, 0.02, -0.72, 0.0, -0.55, 0.05)
    .cubic(-0.4, 0.09, -0.2, -0.01, 0.0, 0.0)
    .cubic(0.2, -0.01, 0.4, 0.09, 0.55, 0.05)
    .cubic(0.72, 0.0, 0.9, 0.02, hem, 0.14)
    .line(hem - 0.02, 0.25)
    .cubic(0.88, 0.13, 0.72, 0.11, 0.55, 0.16)
    .cubic(0.4, 0.2, 0.2, 0.1, 0.0, 0.11)
    .cubic(-0.2, 0.1, -0.4, 0.2, -0.55, 0.16)
    .cubic(-0.72, 0.11, -0.88, 0.13, -hem + 0.02, 0.25)
    .close()
    .done();
  const shapes: VectorShape[] = [
    shape("bell", bell, cloth("team"), 0),
    shape("hem-band", band, cloth("accent"), 1),
    // Folds hang from the waist and splay to the hem.
    shape("fold-l", sliver(-0.18, waistY - 0.02, -0.5, 0.12, 0.09, -0.04), fold(0.2), 2),
    shape("fold-r", sliver(0.22, waistY - 0.02, 0.56, 0.12, 0.09, 0.04), fold(0.2), 2),
    shape("fold-ll", sliver(-0.36, waistY - 0.04, -0.82, 0.2, 0.08, -0.05), fold(0.26), 2),
    shape("fold-rr", sliver(0.34, waistY - 0.04, 0.84, 0.2, 0.07, 0.05), fold(0.26), 2),
    shape("ridge-l", sliver(-0.3, waistY - 0.06, -0.7, 0.18, 0.05, -0.03), ridge(0.18), 3),
    shape("ridge-c", sliver(0.04, waistY - 0.06, 0.2, 0.16, 0.05, 0.0), ridge(0.14), 3),
    // The lit contour: a thin crescent down the upper-left edge of the bell.
    shape(
      "rim",
      path()
        .move(-waist, waistY)
        .cubic(-waist - 0.1, 0.7, -hem + 0.06, 0.4, -hem, 0.14)
        .cubic(-hem + 0.1, 0.4, -waist - 0.04, 0.72, -waist + 0.05, waistY)
        .close()
        .done(),
      ridge(0.28),
      4,
    ),
  ];
  const flared = shapes.map((s) => ({
    ...s,
    path: swayed(scalePath(s.path, pose.flare, 1), pose.sway, waistY),
  }));
  return { id: back ? "skirt-back" : "skirt", shapes: flared, depth: 1 };
}

/** The torso: team cloth from the waist to sloping shoulders, with the belt. */
function torso(pose: Pose): ShapeGroup {
  const { waist, waistY, shoulder, shoulderY } = DERVISH_MEASURE;
  const body = path()
    .move(-waist, waistY - 0.02)
    .cubic(-0.5, 1.3, -0.62, 1.5, -shoulder, shoulderY)
    .cubic(-0.4, shoulderY + 0.14, 0.4, shoulderY + 0.14, shoulder, shoulderY)
    .cubic(0.62, 1.5, 0.5, 1.3, waist, waistY - 0.02)
    .close()
    .done();
  const belt = path()
    .move(-waist - 0.03, waistY + 0.08)
    .quad(0, waistY + 0.02, waist + 0.03, waistY + 0.08)
    .line(waist + 0.02, waistY - 0.06)
    .quad(0, waistY - 0.12, -waist - 0.02, waistY - 0.06)
    .close()
    .done();
  const shapes = [
    shape("body", body, cloth("team"), 0),
    shape(
      "chest-ridge",
      sliver(-0.22, shoulderY - 0.1, -0.3, waistY + 0.12, 0.1, -0.05),
      ridge(0.16),
      1,
    ),
    shape("side-fold", sliver(0.3, shoulderY - 0.2, 0.36, waistY + 0.1, 0.1, 0.04), fold(0.18), 1),
    shape("belt", belt, { material: "leather", tone: "leather" }, 2),
  ];
  return {
    id: "torso",
    shapes: shapes.map((s) => ({ ...s, path: translatePath(s.path, 0, pose.bob) })),
    depth: 2,
  };
}

/** The sash: an accent band from the left shoulder to the right hip. Front only. */
function sash(pose: Pose): ShapeGroup {
  const band = path()
    .move(0.3, 1.74)
    .cubic(0.1, 1.5, -0.2, 1.3, -0.36, 1.1)
    .line(-0.16, 1.06)
    .cubic(-0.04, 1.3, 0.24, 1.5, 0.46, 1.66)
    .close()
    .done();
  const shapes = [
    shape("band", band, cloth("accent"), 0),
    shape("band-shade", sliver(0.36, 1.68, -0.26, 1.1, 0.05, 0.02), fold(0.22), 1),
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
  const sleeve = path()
    .move(-0.56, 1.66)
    .cubic(-0.72, 1.6, -0.86, 1.42, -0.92, 1.24)
    .cubic(-0.86, 1.18, -0.7, 1.16, -0.6, 1.22)
    .cubic(-0.6, 1.4, -0.52, 1.56, -0.46, 1.64)
    .close()
    .done();
  const forearm = path()
    .move(-0.84, 1.26)
    .cubic(-0.82, 1.16, -0.8, 1.06, -0.78, 0.98)
    .line(-0.66, 0.98)
    .cubic(-0.66, 1.06, -0.66, 1.16, -0.68, 1.24)
    .close()
    .done();
  const bracer = path()
    .move(-0.85, 1.16)
    .line(-0.65, 1.16)
    .line(-0.64, 1.02)
    .line(-0.82, 1.02)
    .close()
    .done();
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
  const { shoulderY, peakY } = DERVISH_MEASURE;
  const mantle = path()
    .move(-0.78, shoulderY - 0.06)
    .cubic(-0.6, shoulderY + 0.16, -0.3, shoulderY + 0.2, 0, shoulderY + 0.14)
    .cubic(0.3, shoulderY + 0.2, 0.6, shoulderY + 0.16, 0.78, shoulderY - 0.06)
    .cubic(0.5, shoulderY - 0.16, 0.2, shoulderY - 0.3, 0, shoulderY - 0.34)
    .cubic(-0.2, shoulderY - 0.3, -0.5, shoulderY - 0.16, -0.78, shoulderY - 0.06)
    .close()
    .done();
  const dome = path()
    .move(-0.5, 1.76)
    .cubic(-0.62, 1.95, -0.6, 2.22, -0.4, 2.38)
    .cubic(-0.2, 2.5, -0.06, peakY + 0.02, 0.02, peakY)
    .cubic(0.1, 2.5, 0.56, 2.3, 0.54, 2.04)
    .cubic(0.52, 1.9, 0.5, 1.8, 0.46, 1.74)
    .cubic(0.2, 1.68, -0.2, 1.68, -0.5, 1.76)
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
    shape("mantle", mantle, cloth("cloth"), 0),
    shape(
      "mantle-fold",
      sliver(-0.3, shoulderY + 0.1, -0.08, shoulderY - 0.26, 0.05, -0.02),
      fold(0.24),
      1,
    ),
    shape("dome", dome, cloth("cloth"), 2),
    // Folds down the back of the cowl, from the peak.
    shape("peak-fold", sliver(0.04, peakY - 0.04, 0.4, 1.86, 0.06, 0.08), fold(0.22), 3),
    shape("peak-ridge", sliver(-0.04, peakY - 0.06, -0.36, 2.0, 0.07, -0.08), ridge(0.2), 3),
  ];
  if (back) {
    shapes.push(shape("seam", sliver(0.02, peakY - 0.1, -0.02, 1.76, 0.03, 0.0), fold(0.3), 4));
  } else {
    shapes.push(
      shape("opening", opening, flat("lining"), 4),
      shape("face", ellipsePath(0, 1.92, 0.2, 0.17), { material: "skin", tone: "skin" }, 5),
      // The brow's shadow: the eyes are dark under the cowl.
      shape(
        "brow",
        path()
          .move(-0.26, 1.96)
          .cubic(-0.2, 2.18, 0.2, 2.18, 0.26, 1.96)
          .cubic(0.1, 2.0, -0.1, 2.0, -0.26, 1.96)
          .close()
          .done(),
        fold(0.5),
        6,
      ),
      // The lit edge of the opening, upper left.
      shape(
        "opening-rim",
        path()
          .move(-0.3, 1.78)
          .cubic(-0.34, 2.02, -0.2, 2.22, 0.02, 2.24)
          .cubic(-0.14, 2.18, -0.26, 2.02, -0.24, 1.8)
          .close()
          .done(),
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

/** The short cape: behind the body in the front view, over it in the rear. */
function cape(pose: Pose, back: boolean): ShapeGroup {
  const { shoulderY } = DERVISH_MEASURE;
  const cloak = path()
    .move(-0.64, shoulderY - 0.02)
    .cubic(-0.74, 1.3, -0.78, 0.8, -0.72, 0.34)
    .cubic(-0.5, 0.26, -0.3, 0.4, -0.1, 0.3)
    .cubic(0.1, 0.4, 0.4, 0.26, 0.72, 0.36)
    .cubic(0.78, 0.8, 0.74, 1.3, 0.64, shoulderY - 0.02)
    .cubic(0.3, shoulderY + 0.1, -0.3, shoulderY + 0.1, -0.64, shoulderY - 0.02)
    .close()
    .done();
  const shapes: VectorShape[] = [shape("cloak", cloak, cloth("team", 0.88), 0)];
  if (back) {
    shapes.push(
      shape("cape-fold-l", sliver(-0.3, shoulderY - 0.1, -0.46, 0.4, 0.08, -0.03), fold(0.22), 1),
      shape("cape-fold-r", sliver(0.26, shoulderY - 0.1, 0.4, 0.4, 0.08, 0.03), fold(0.22), 1),
      shape("cape-ridge", sliver(-0.06, shoulderY - 0.14, 0.0, 0.42, 0.08, -0.02), ridge(0.14), 1),
      // The lining shows along the bottom edge.
      shape(
        "cape-lining",
        path()
          .move(-0.72, 0.34)
          .cubic(-0.5, 0.26, -0.3, 0.4, -0.1, 0.3)
          .cubic(0.1, 0.4, 0.4, 0.26, 0.72, 0.36)
          .line(0.7, 0.44)
          .cubic(0.4, 0.34, 0.1, 0.48, -0.1, 0.38)
          .cubic(-0.3, 0.48, -0.5, 0.34, -0.7, 0.42)
          .close()
          .done(),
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
  const blade = path()
    .move(-0.66, 2.7)
    .cubic(-0.5, 2.98, 0.24, 3.0, 0.66, 2.58)
    .cubic(0.34, 2.8, -0.14, 2.86, -0.54, 2.62)
    .close()
    .done();
  const edge = path()
    .move(-0.6, 2.76)
    .cubic(-0.44, 2.95, 0.2, 2.96, 0.66, 2.58)
    .cubic(0.24, 2.9, -0.4, 2.9, -0.56, 2.7)
    .close()
    .done();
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
  const bracer = path()
    .move(-0.84, 1.28 + raise * 0.4)
    .line(-0.66, 1.28 + raise * 0.4)
    .line(-0.64, 1.14 + raise * 0.4)
    .line(-0.82, 1.14 + raise * 0.4)
    .close()
    .done();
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
  const { waistY, shoulderY, peakY } = DERVISH_MEASURE;
  const bob = pose.bob;
  const cloak = path()
    .move(-0.3, shoulderY + 0.04)
    .cubic(-0.6, 1.5, -0.86, 1.0, -0.92, 0.3)
    .cubic(-0.74, 0.22, -0.56, 0.36, -0.4, 0.28)
    .cubic(-0.3, 0.7, -0.2, 1.2, -0.1, shoulderY - 0.1)
    .close()
    .done();
  const bell = path()
    .move(-0.4, waistY)
    .cubic(-0.56, 0.74, -0.84, 0.42, -0.9, 0.16)
    .cubic(-0.7, 0.02, -0.5, 0.06, -0.3, 0.04)
    .cubic(-0.1, 0.0, 0.2, 0.08, 0.5, 0.02)
    .cubic(0.7, 0.0, 0.84, 0.06, 0.92, 0.18)
    .cubic(0.8, 0.46, 0.56, 0.78, 0.4, waistY)
    .close()
    .done();
  const band = path()
    .move(-0.9, 0.16)
    .cubic(-0.7, 0.02, -0.5, 0.06, -0.3, 0.04)
    .cubic(-0.1, 0.0, 0.2, 0.08, 0.5, 0.02)
    .cubic(0.7, 0.0, 0.84, 0.06, 0.92, 0.18)
    .line(0.88, 0.28)
    .cubic(0.8, 0.16, 0.66, 0.1, 0.5, 0.13)
    .cubic(0.2, 0.19, -0.1, 0.11, -0.3, 0.15)
    .cubic(-0.5, 0.17, -0.7, 0.13, -0.86, 0.26)
    .close()
    .done();
  const body = path()
    .move(-0.4, waistY - 0.02)
    .cubic(-0.5, 1.3, -0.58, 1.5, -0.6, shoulderY)
    .cubic(-0.3, shoulderY + 0.16, 0.3, shoulderY + 0.14, 0.56, shoulderY - 0.04)
    .cubic(0.52, 1.5, 0.48, 1.3, 0.4, waistY - 0.02)
    .close()
    .done();
  const belt = path()
    .move(-0.42, waistY + 0.08)
    .quad(0.02, waistY + 0.02, 0.42, waistY + 0.08)
    .line(0.4, waistY - 0.06)
    .quad(0.02, waistY - 0.12, -0.4, waistY - 0.06)
    .close()
    .done();
  const mantle = path()
    .move(-0.66, shoulderY - 0.04)
    .cubic(-0.4, shoulderY + 0.18, 0.3, shoulderY + 0.2, 0.62, shoulderY - 0.02)
    .cubic(0.4, shoulderY - 0.2, 0.0, shoulderY - 0.34, -0.3, shoulderY - 0.26)
    .cubic(-0.5, shoulderY - 0.2, -0.6, shoulderY - 0.12, -0.66, shoulderY - 0.04)
    .close()
    .done();
  // The cowl in profile: the peak leans back (left), the opening faces right.
  const dome = path()
    .move(-0.46, 1.78)
    .cubic(-0.7, 1.96, -0.74, 2.3, -0.5, 2.44)
    .cubic(-0.36, 2.52, -0.2, peakY, -0.08, peakY - 0.04)
    .cubic(0.16, 2.4, 0.4, 2.26, 0.46, 2.08)
    .cubic(0.5, 1.94, 0.46, 1.8, 0.42, 1.74)
    .cubic(0.1, 1.68, -0.2, 1.7, -0.46, 1.78)
    .close()
    .done();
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
  const sleeve = path()
    .move(0.2, 1.68)
    .cubic(0.36, 1.6, 0.46, 1.42, 0.5, 1.24)
    .cubic(0.4, 1.18, 0.24, 1.18, 0.14, 1.24)
    .cubic(0.1, 1.42, 0.08, 1.56, 0.04, 1.66)
    .close()
    .done();
  const forearm = path()
    .move(0.42, 1.26)
    .cubic(0.4, 1.16, 0.38, 1.06, 0.36, 0.98)
    .line(0.22, 0.98)
    .cubic(0.22, 1.06, 0.22, 1.16, 0.2, 1.24)
    .close()
    .done();
  const bracer = path()
    .move(0.43, 1.16)
    .line(0.21, 1.16)
    .line(0.2, 1.02)
    .line(0.4, 1.02)
    .close()
    .done();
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
  const blade = path()
    .move(0.32, 2.7)
    .cubic(0.5, 2.98, 1.0, 2.9, 1.04, 2.48)
    .cubic(0.9, 2.74, 0.6, 2.84, 0.42, 2.62)
    .close()
    .done();
  const edge = path()
    .move(0.38, 2.76)
    .cubic(0.54, 2.94, 0.96, 2.86, 1.04, 2.48)
    .cubic(0.94, 2.8, 0.6, 2.9, 0.4, 2.72)
    .close()
    .done();
  const lift = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, bob);
  const swingArm = (p: readonly PathCommand[]): PathCommand[] =>
    rotatePath(lift(p), -pose.swing * 0.6, 0.2, 1.68);
  const weapon = (p: readonly PathCommand[]): PathCommand[] =>
    translatePath(rotatePath(p, -pose.tilt, handX, handY), 0, bob + pose.raise);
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
        shape("bell", swayed(scalePath(bell, pose.flare, 1), pose.sway, waistY), cloth("team"), 0),
        shape(
          "hem-band",
          swayed(scalePath(band, pose.flare, 1), pose.sway, waistY),
          cloth("accent"),
          1,
        ),
        shape(
          "fold-a",
          swayed(sliver(-0.14, waistY - 0.02, -0.46, 0.12, 0.09, -0.04), pose.sway, waistY),
          fold(0.2),
          2,
        ),
        shape(
          "fold-b",
          swayed(sliver(-0.3, waistY - 0.04, -0.74, 0.2, 0.08, -0.05), pose.sway, waistY),
          fold(0.26),
          2,
        ),
        shape(
          "fold-c",
          swayed(sliver(0.26, waistY - 0.04, 0.68, 0.14, 0.08, 0.04), pose.sway, waistY),
          fold(0.2),
          2,
        ),
        shape(
          "ridge",
          swayed(sliver(-0.22, waistY - 0.06, -0.6, 0.18, 0.05, -0.03), pose.sway, waistY),
          ridge(0.18),
          3,
        ),
        shape(
          "rim",
          swayed(
            path()
              .move(-0.4, waistY)
              .cubic(-0.56, 0.74, -0.84, 0.42, -0.9, 0.16)
              .cubic(-0.8, 0.44, -0.54, 0.76, -0.36, waistY)
              .close()
              .done(),
            pose.sway,
            waistY,
          ),
          ridge(0.28),
          4,
        ),
      ],
    },
    {
      id: "torso",
      depth: 2,
      shapes: [
        shape("body", lift(body), cloth("team"), 0),
        shape(
          "chest-ridge",
          lift(sliver(-0.2, shoulderY - 0.12, -0.28, waistY + 0.12, 0.1, -0.04)),
          ridge(0.16),
          1,
        ),
        shape("belt", lift(belt), { material: "leather", tone: "leather" }, 2),
      ],
    },
    {
      id: "hood",
      depth: 6,
      shapes: [
        shape("mantle", lift(mantle), cloth("cloth"), 0),
        shape("dome", lift(dome), cloth("cloth"), 1),
        shape("peak-fold", lift(sliver(-0.36, peakY - 0.1, -0.5, 1.9, 0.06, -0.06)), fold(0.22), 2),
        shape("peak-ridge", lift(sliver(-0.12, peakY - 0.08, 0.1, 2.1, 0.07, 0.02)), ridge(0.2), 2),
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
  if (pose.casting) groups.push(castLight(0.72, 1.28 + bob));
  return groups;
}

// ------------------------------------------------------------------- export

/** The PoC Dervish in one view and pose, as groups in draw order. */
export function dervishPoc(view: PocViewId, poseId: PocPoseId): ShapeGroup[] {
  const pose = POSES[poseId];
  const groups = view === "side" ? side(pose) : frontOrRear(pose, view === "rear");
  return groups.slice().sort((a, b) => a.depth - b.depth);
}
