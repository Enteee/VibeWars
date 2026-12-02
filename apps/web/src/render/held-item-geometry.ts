/**
 * The held items of docs/art/weapon-stack-study.md (#4302, #4348) as plain
 * geometry: every weapon, the shield and the focus are a handful of convex
 * prisms in their own frame (`u` along the shaft, `v` across, `w` up, a
 * body radius a unit, the grip at the origin), turned into a key frame's
 * pose and sliced at every `STEP` of height. The slices are what the held
 * atlas draws; `scripts/assets/weapon-stack-study.mjs` draws the same
 * ones into its sheets.
 *
 * Only erasable TypeScript and no imports, so the study script can import
 * this file as it is. The bows' curves are `WEAPON_MARK_GEOMETRY`'s: the
 * caller passes them in.
 */

const D = Math.PI / 180;
/** One lift, body radii (`STACK_STEP` of sprite-stack.ts). */
export const HELD_STEP = 1 / 12;
const STEP = HELD_STEP;

type Vec = [number, number, number];
type Pt = [number, number];

/** The tones an item is made of; the atlas gives each its colour. */
export type HeldTone =
  "metal" | "wood" | "leather" | "gem" | "accent" | "string" | "bone" | "sleeve" | "hand";

/** A convex solid: vertices, the edges between them and its tone. */
interface Prim {
  V: Vec[];
  E: [number, number][];
  tone: HeldTone;
}

// ---- convex prisms ---------------------------------------------------------------
/** `a[i]`, which is there: every index here is one of a list's own. */
function at<T>(a: readonly T[], i: number): T {
  const v = a[i];
  if (v === undefined) {
    throw new Error(`[held] no item ${String(i)}`);
  }
  return v;
}

/** A prism: `poly` in the (a, b) plane, from `t0` to `t1` along the third axis. */
function prism(
  poly: readonly Pt[],
  t0: number,
  t1: number,
  plane: "uv" | "vw",
  tone: HeldTone,
): Prim {
  const V: Vec[] = [];
  const n = poly.length;
  for (const t of [t0, t1]) {
    for (const [a, b] of poly) {
      V.push(plane === "uv" ? [a, b, t] : [t, a, b]);
    }
  }
  const E: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    E.push([k, (k + 1) % n], [n + k, n + ((k + 1) % n)], [k, n + k]);
  }
  return { V, E, tone };
}
const rect = (a0: number, a1: number, b0: number, b1: number): Pt[] => [
  [a0, b0],
  [a1, b0],
  [a1, b1],
  [a0, b1],
];
// Every "box" is a rounded rod: an elliptic cylinder along u (radii hv across, hw up),
// so a shaft, a guard or a head is as soft as the figure's limbs, never a block.
const box = (u0: number, u1: number, hv: number, hw: number, tone: HeldTone): Prim =>
  prism(
    Array.from({ length: 10 }, (_, i): Pt => [
      hv * Math.cos((i / 10) * 2 * Math.PI),
      hw * Math.sin((i / 10) * 2 * Math.PI),
    ]),
    u0,
    u1,
    "vw",
    tone,
  );
const disc = (cu: number, cv: number, r: number, n = 8): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [
    cu + r * Math.cos((i / n) * 2 * Math.PI),
    cv + r * Math.sin((i / n) * 2 * Math.PI),
  ]);
/** A curve [(u, v)] as a chain of convex quads, `wd` half-width, `hw` half-thickness. */
function ribbon(
  curve: readonly Pt[],
  wd: number | ((t: number) => number),
  hw: number,
  tone: HeldTone,
): Prim[] {
  const out: Prim[] = [];
  const nrm = (i: number): Pt => {
    const a = at(curve, Math.max(0, i - 1));
    const b = at(curve, Math.min(curve.length - 1, i + 1));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  const w = typeof wd === "function" ? wd : () => wd;
  for (let i = 0; i + 1 < curve.length; i++) {
    const [n0, n1] = [nrm(i), nrm(i + 1)];
    const [w0, w1] = [w(i / (curve.length - 1)), w((i + 1) / (curve.length - 1))];
    const [a, b] = [at(curve, i), at(curve, i + 1)];
    out.push(
      prism(
        [
          [a[0] + n0[0] * w0, a[1] + n0[1] * w0],
          [b[0] + n1[0] * w1, b[1] + n1[1] * w1],
          [b[0] - n1[0] * w1, b[1] - n1[1] * w1],
          [a[0] - n0[0] * w0, a[1] - n0[1] * w0],
        ],
        -hw,
        hw,
        "uv",
        tone,
      ),
    );
  }
  return out;
}
const quad = (a: Pt, c: Pt, b: Pt, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, k): Pt => {
    const t = k / n;
    const u = 1 - t;
    return [
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
    ];
  });

// ---- transforms ------------------------------------------------------------------
export function turn([u, v, w]: Vec, { yaw, pitch, roll }: Ori): Vec {
  let [a, b, c] = [u, v, w];
  const r = roll * D;
  [b, c] = [b * Math.cos(r) - c * Math.sin(r), b * Math.sin(r) + c * Math.cos(r)];
  const p = pitch * D; // tip up
  [a, c] = [a * Math.cos(p) - c * Math.sin(p), a * Math.sin(p) + c * Math.cos(p)];
  const y = yaw * D; // toward +y (right)
  [a, b] = [a * Math.cos(y) - b * Math.sin(y), a * Math.sin(y) + b * Math.cos(y)];
  return [a, b, c];
}
export const place = (prims: readonly Prim[], origin: Vec, ori: Ori): Prim[] =>
  prims.map((p) => ({
    ...p,
    V: p.V.map((q): Vec => {
      const t = turn(q, ori);
      return [t[0] + origin[0], t[1] + origin[1], t[2] + origin[2]];
    }),
  }));
/** A thin rod between two points (a bow string, an arrow). */
export function bone(A: Vec, B: Vec, r: number, tone: HeldTone): Prim {
  const d: Vec = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const l = Math.hypot(...d) || 1;
  const n: Vec = [d[0] / l, d[1] / l, d[2] / l];
  let s: Vec = [n[1], -n[0], 0];
  if (Math.hypot(...s) < 1e-3) {
    s = [0, 1, 0];
  }
  const sl = Math.hypot(...s);
  s = [(s[0] / sl) * r, (s[1] / sl) * r, (s[2] / sl) * r];
  const t: Vec = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]];
  const V: Vec[] = [];
  for (const P of [A, B]) {
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ] as const) {
      V.push([P[0] + s[0] * a + t[0] * b, P[1] + s[1] * a + t[1] * b, P[2] + s[2] * a + t[2] * b]);
    }
  }
  const E: [number, number][] = [];
  for (let k = 0; k < 4; k++) {
    E.push([k, (k + 1) % 4], [4 + k, 4 + ((k + 1) % 4)], [k, 4 + k]);
  }
  return { V, E, tone };
}

// ---- slicing ---------------------------------------------------------------------
function hull(pts: readonly Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) {
    return p;
  }
  const cr = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (order: readonly Pt[]): Pt[] => {
    const out: Pt[] = [];
    for (const q of order) {
      while (out.length >= 2 && cr(at(out, out.length - 2), at(out, out.length - 1), q) <= 1e-9) {
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...chain(p), ...chain([...p].reverse())];
}
function cut(prim: Prim, z: number): Pt[] | undefined {
  const pts: Pt[] = [];
  for (const [i, j] of prim.E) {
    const a = at(prim.V, i);
    const b = at(prim.V, j);
    if ((a[2] - z) * (b[2] - z) > 0) {
      continue;
    }
    const dz = b[2] - a[2];
    const t = Math.abs(dz) < 1e-9 ? 0 : (z - a[2]) / dz;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const h = hull(pts);
  return h.length >= 3 ? h : undefined;
}
/** Slices of a placed prim list: one plane per `STEP`, at least one per prim. */
export function slices(prims: readonly Prim[]): HeldSlice[] {
  const out: HeldSlice[] = [];
  for (const pr of prims) {
    const zs = pr.V.map((q) => q[2]);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    let planes: number[] = [];
    for (let j = Math.ceil(z0 / STEP); j * STEP <= z1; j++) {
      planes.push(j * STEP);
    }
    if (planes.length === 0) {
      planes = [(z0 + z1) / 2];
    }
    for (const z of planes) {
      const poly = cut(pr, z);
      if (poly !== undefined) {
        out.push({ z, poly, tone: pr.tone });
      }
    }
  }
  return out;
}

// ---- the items and their key frames ---------------------------------------------
/** One point of a mark's shape: x forward, y right, in mark units. */
export interface MarkPoint {
  readonly x: number;
  readonly y: number;
}
/** The shapes the bows' curves come from. */
export type Marks = Readonly<
  Record<
    string,
    {
      readonly strokes: readonly (readonly MarkPoint[])[];
      readonly strings: readonly (readonly MarkPoint[])[];
    }
  >
>;
const MARK_RADIUS = 14;
const BOWS = ["shortbow", "longbow", "flatbow", "recurve-bow", "hornbow"];
interface Ori {
  yaw: number;
  pitch: number;
  roll: number;
}
interface KeyFrame {
  r?: Vec;
  l?: Vec;
  o: Ori;
  lo?: Ori;
  g?: number;
  draw?: number;
  fling?: boolean;
  rest?: boolean;
}
interface ItemDef {
  prims: Prim[];
  string?: Pt[];
  bow?: boolean;
  pair?: boolean;
  grip2?: number | null;
}
/** One cross-section of an item at height `z` over the grip: a polygon, body radii. */
export interface HeldSlice {
  readonly z: number;
  readonly poly: readonly Pt[];
  readonly tone: HeldTone;
}

/** One sprite of an item at a key frame: which hand, where it is held, what it slices to. */
export interface HeldPart {
  readonly hand: "r" | "l";
  /** The hand's anchor in the average body's numbers: x forward, y right, lifts up. */
  readonly anchor: readonly [number, number, number];
  readonly slices: readonly HeldSlice[];
}

function buildItems(marks: Marks) {
  /** A bow's limb curve and string in the item's frame, from `marks`' strokes. */
  const bowCurve = (id: string): { curve: Pt[]; string: Pt[] } => {
    const g = marks[id];
    const pts = g?.strokes[0] ?? [];
    const apex = Math.max(...pts.map((q) => q.x));
    // mark frame (x forward, y right) -> bow frame: u forward, v along the limbs
    const frame = (line: readonly MarkPoint[]): Pt[] =>
      line.map((q) => [(q.x - apex) / MARK_RADIUS, q.y / MARK_RADIUS]);
    return { curve: frame(pts), string: frame(g?.strings[0] ?? []) };
  };
  const ITEMS: Record<string, () => ItemDef> = {
    unarmed: () => ({
      prims: [box(-0.02, 0.2, 0.1, 0.09, "leather"), box(0.16, 0.22, 0.1, 0.09, "metal")],
      grip2: null,
    }),
    sword: () => ({
      prims: [
        box(-0.18, 0.1, 0.035, 0.035, "leather"),
        box(-0.24, -0.18, 0.05, 0.05, "metal"),
        box(0.1, 0.15, 0.22, 0.055, "metal"),
        prism(
          [
            [0.15, -0.13],
            [1.0, -0.1],
            [1.42, 0],
            [1.0, 0.1],
            [0.15, 0.13],
          ],
          -0.04,
          0.04,
          "uv",
          "metal",
        ),
        box(-0.14, -0.04, 0.045, 0.045, "accent"),
      ],
    }),
    axe: () => ({
      prims: [
        box(-0.25, 0.95, 0.055, 0.055, "wood"),
        prism(
          [
            [0.62, 0],
            [0.62, 0.1],
            [0.92, 0.46],
            [1.08, 0.3],
            [1.0, 0.04],
          ],
          -0.04,
          0.04,
          "uv",
          "metal",
        ),
        prism(
          [
            [0.7, 0],
            [0.62, -0.02],
            [0.66, -0.2],
            [0.8, -0.04],
          ],
          -0.035,
          0.035,
          "uv",
          "metal",
        ),
        box(-0.12, -0.02, 0.05, 0.05, "accent"),
      ],
      grip2: 0.1,
    }),
    spear: () => ({
      prims: [
        box(-1.1, 0.95, 0.05, 0.05, "wood"),
        prism(
          [
            [0.92, 0],
            [1.0, -0.09],
            [1.42, 0],
            [1.0, 0.09],
          ],
          -0.03,
          0.03,
          "uv",
          "metal",
        ),
        box(0.85, 0.95, 0.07, 0.05, "leather"),
        box(-0.12, 0, 0.045, 0.045, "accent"),
      ],
      grip2: -0.5,
    }),
    wand: () => ({
      prims: [
        box(-0.12, 0.7, 0.04, 0.04, "wood"),
        prism(disc(0.84, 0, 0.1, 4), -0.1, 0.1, "uv", "gem"),
        prism(rect(0.76, 0.92, -0.04, 0.04), -0.1, 0.1, "uv", "gem"),
        box(0.66, 0.74, 0.06, 0.05, "metal"),
      ],
    }),
    hammer: () => ({
      prims: [
        box(-0.3, 1.0, 0.055, 0.055, "wood"),
        box(0.88, 1.22, 0.3, 0.2, "metal"),
        box(0.8, 0.88, 0.06, 0.06, "leather"),
        box(-0.18, -0.08, 0.05, 0.05, "accent"),
      ],
      grip2: -0.1,
    }),
    scythe: () => ({
      prims: [
        box(-1.05, 1.0, 0.05, 0.05, "wood"),
        ...ribbon(
          quad([0.98, 0], [1.5, 0.1], [0.95, -0.85], 7),
          (t) => 0.11 * (1 - 0.8 * t) + 0.02,
          0.03,
          "metal",
        ),
        box(0.92, 1.02, 0.06, 0.06, "leather"),
        box(-0.12, 0, 0.045, 0.045, "accent"),
      ],
      grip2: -0.55,
    }),
    daggers: () => ({
      prims: [
        box(-0.1, 0.06, 0.03, 0.03, "leather"),
        box(0.06, 0.1, 0.11, 0.03, "metal"),
        prism(
          [
            [0.1, -0.08],
            [0.5, -0.06],
            [0.74, 0],
            [0.5, 0.06],
            [0.1, 0.08],
          ],
          -0.03,
          0.03,
          "uv",
          "metal",
        ),
        box(-0.08, -0.02, 0.035, 0.035, "accent"),
      ],
      pair: true,
    }),
    staff: () => ({
      prims: [
        box(-0.95, 1.0, 0.055, 0.055, "wood"),
        prism(disc(1.12, 0, 0.13, 8), -0.13, 0.13, "uv", "gem"),
        box(0.98, 1.0, 0.1, 0.07, "metal"),
        box(-0.15, -0.05, 0.05, 0.05, "accent"),
      ],
      grip2: -0.55,
    }),
    shield: () => ({
      // plate in the (v, w) plane, thickness along u: a heater, pointed down.
      prims: [
        prism(
          [
            [-0.34, 0.34],
            [0.34, 0.34],
            [0.38, 0.1],
            [0.26, -0.18],
            [0, -0.42],
            [-0.26, -0.18],
            [-0.38, 0.1],
          ],
          -0.05,
          0.05,
          "vw",
          "wood",
        ),
        prism(
          [
            [-0.3, 0.3],
            [0.3, 0.3],
            [0.34, 0.1],
            [0.23, -0.15],
            [0, -0.37],
            [-0.23, -0.15],
            [-0.34, 0.1],
          ],
          0.05,
          0.085,
          "vw",
          "metal",
        ),
        prism(
          disc(0, 0.1, 0.09, 8).map(([a, b]) => [a, b]),
          0.085,
          0.14,
          "vw",
          "metal",
        ),
        prism(rect(-0.05, 0.05, -0.3, 0.3), 0.085, 0.1, "vw", "accent"),
      ],
    }),
  };
  for (const id of BOWS) {
    ITEMS[id] = () => {
      const { curve, string } = bowCurve(id);
      // The recurve's limb tips are pale, the hornbow's grip is bone.
      const tipped = id === "recurve-bow";
      const limbs = ribbon(curve, 0.07, 0.065, "wood");
      const tips = tipped ? 2 : 0;
      return {
        // limbs along v; the belly points forward (+u). Grip at the apex.
        prims: [
          ...limbs.map((p, i) =>
            i < tips || i >= limbs.length - tips ? { ...p, tone: "bone" as const } : p,
          ),
          box(-0.07, 0.04, 0.06, 0.05, id === "hornbow" ? "bone" : "leather"),
          box(-0.05, 0.02, 0.05, 0.05, "accent"),
        ],
        string,
        bow: true,
      };
    };
  }
  ITEMS.focus = () => ({
    prims: [
      box(-0.08, 0.1, 0.05, 0.05, "leather"),
      prism(disc(0.24, 0, 0.2, 8), -0.045, -0.015, "uv", "metal"),
      prism(disc(0.24, 0, 0.12, 4), -0.05, 0.2, "uv", "gem"),
      prism(disc(0.24, 0, 0.06, 4), 0.2, 0.28, "uv", "gem"),
    ],
  });

  // Key frames. r/l: [x, y, z lifts] at the hand; o: {yaw, pitch, roll} of the item.
  // `g` is the grip offset along the item for the second hand (two-handed items).
  // P = pose id. Every item has carry; the rest follow its class.
  const DEG = (yaw: number, pitch: number, roll = 0): Ori => ({ yaw, pitch, roll });
  const POSES: Record<string, Record<string, KeyFrame>> = {
    sword: {
      carry: { r: [0.45, 0.72, 13.4], o: DEG(8, 62, 90) },
      windup: { r: [-0.05, 0.9, 19.5], o: DEG(35, 80, 90) },
      strike: { r: [0.75, 0.15, 15.5], o: DEG(-8, 6, 90) },
      follow: { r: [0.35, -0.45, 14.5], o: DEG(-75, 4, 90) },
    },
    axe: {
      carry: { r: [0.45, 0.72, 13.4], o: DEG(6, 58, 90) },
      windup: { r: [-0.1, 0.85, 20], o: DEG(30, 85, 90) },
      strike: { r: [0.7, 0.2, 15], o: DEG(-8, 8, 90) },
      follow: { r: [0.3, -0.4, 14], o: DEG(-70, 4, 90) },
    },
    spear: {
      carry: { r: [0.3, 0.72, 12.6], o: DEG(4, 72, 0), g: -0.5 },
      windup: { r: [-0.15, 0.55, 14.5], o: DEG(2, 4, 0), g: -0.5 },
      strike: { r: [0.85, 0.35, 14.5], o: DEG(-2, 2, 0), g: -0.5 },
      follow: { r: [0.65, 0.35, 14], o: DEG(-2, 2, 0), g: -0.5 },
    },
    hammer: {
      carry: { r: [0.1, 0.68, 16.5], o: DEG(2, 112, 0), g: -0.1 },
      windup: { r: [-0.15, 0.55, 21.5], o: DEG(2, 128, 0), g: -0.1 },
      strike: { r: [0.85, 0.3, 11], o: DEG(-4, -18, 0), g: -0.1 },
      follow: { r: [0.8, 0.3, 8.5], o: DEG(-4, -44, 0), g: -0.1 },
    },
    scythe: {
      carry: { r: [0.3, 0.72, 12.8], o: DEG(4, 76, 0), g: -0.55 },
      windup: { r: [0.1, 0.9, 14.5], o: DEG(70, 14, 0), g: -0.55 },
      strike: { r: [0.7, 0.25, 12.5], o: DEG(-15, 6, 0), g: -0.55 },
      follow: { r: [0.35, -0.5, 13], o: DEG(-95, 6, 0), g: -0.55 },
    },
    daggers: {
      carry: { r: [0.5, 0.72, 13], o: DEG(14, 24, 90), l: [0.5, -0.72, 13], lo: DEG(-14, 24, 90) },
      windup: {
        r: [-0.05, 0.85, 15.5],
        o: DEG(60, 20, 90),
        l: [0.7, -0.45, 14.5],
        lo: DEG(-10, 10, 90),
      },
      strike: { r: [0.8, 0.3, 14.5], o: DEG(-6, 8, 90), l: [0.0, -0.8, 14], lo: DEG(-60, 16, 90) },
      follow: {
        r: [0.45, -0.3, 14],
        o: DEG(-50, 8, 90),
        l: [0.3, -0.65, 14],
        lo: DEG(-30, 10, 90),
      },
    },
    wand: {
      carry: { r: [0.45, 0.7, 13.6], o: DEG(8, 55, 0) },
      raise: { r: [0.5, 0.55, 19], o: DEG(2, 78, 0) },
      release: { r: [0.9, 0.25, 17], o: DEG(-3, 14, 0) },
    },
    staff: {
      carry: { r: [0.35, 0.72, 12.8], o: DEG(4, 80, 0), g: -0.55 },
      raise: { r: [0.5, 0.5, 20], o: DEG(2, 62, 0), g: -0.55 },
      release: { r: [0.95, 0.2, 17.5], o: DEG(-2, 28, 0), g: -0.55 },
    },
    unarmed: {
      carry: {
        r: [0.45, 0.62, 13.8],
        o: DEG(10, 0, 0),
        l: [0.45, -0.62, 13.8],
        lo: DEG(-10, 0, 0),
      },
      windup: { r: [0.0, 0.7, 15.5], o: DEG(20, 0, 0), l: [0.6, -0.4, 15], lo: DEG(0, 0, 0) },
      strike: { r: [0.9, 0.25, 15.5], o: DEG(-6, 0, 0), l: [0.2, -0.7, 14.5], lo: DEG(-20, 0, 0) },
    },
    shield: {
      carry: { l: [0.4, -0.6, 13.5], o: DEG(-30, 0, 0) },
      raised: { l: [0.62, -0.42, 16], o: DEG(-12, 0, 0) },
    },
    focus: {
      carry: { l: [0.45, -0.55, 14], o: DEG(-20, 52, 0) },
      held: { l: [0.62, -0.38, 19.5], o: DEG(-10, 70, 0) },
    },
  };
  // bows: the left hand holds the bow (belly forward, limbs vertical), the right draws the string.
  const BOW_POSES: Record<string, KeyFrame> = {
    carry: { l: [0.6, -0.62, 13.8], o: DEG(-12, 58, 90), draw: 0, rest: true },
    draw: { l: [0.9, -0.4, 17], o: DEG(-6, 0, 90), draw: 0.22 },
    full: { l: [0.95, -0.35, 17], o: DEG(-4, 0, 90), draw: 0.5 },
    release: { l: [0.95, -0.35, 17], o: DEG(-4, 0, 90), draw: -0.05, fling: true },
  };
  for (const id of BOWS) POSES[id] = BOW_POSES;
  // An item lying on the ground (a dropped weapon): flat, turned a little.
  for (const [id, frames] of Object.entries(POSES)) {
    if (id !== "shield" && id !== "focus")
      frames.drop = { r: [0, 0, 0], l: [0, 0, 0], o: DEG(25, 0, 90) };
  }

  const at0: Vec = [0, 0, 0];
  const sum = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  function partsOf(id: string, key: string): HeldPart[] {
    const def = ITEMS[id]?.();
    const P = POSES[id]?.[key];
    if (def === undefined || P === undefined) return [];
    const make = (hand: "r" | "l", anchor: Vec, prims: Prim[]): HeldPart => ({
      hand,
      anchor,
      slices: slices(prims),
    });
    if (def.bow === true) {
      const prims = place(def.prims, at0, P.o);
      const s = def.string ?? [];
      const mid = s[1] ?? s[0] ?? [0, 0];
      const pull = P.draw ?? 0;
      const sp: Pt[] = [s[0] ?? mid, [mid[0] - pull, mid[1]], s[s.length - 1] ?? mid];
      const pmid = turn([mid[0] - pull, mid[1], 0], P.o);
      // The string: two thin bars from the limb tips to the drawn point.
      for (const k of [0, 2]) {
        const tip = sp[k] ?? mid;
        prims.push(bone(turn([tip[0], tip[1], 0], P.o), pmid, 0.012, "string"));
      }
      if (pull > 0.1) {
        const tip = turn([0.55, 0, 0], P.o);
        const ahead: Vec = [
          tip[0] + (tip[0] - pmid[0]) * 0.07,
          tip[1] + (tip[1] - pmid[1]) * 0.07,
          tip[2] + (tip[2] - pmid[2]) * 0.07,
        ];
        prims.push(bone(pmid, tip, 0.018, "wood"), bone(tip, ahead, 0.03, "metal"));
      }
      return [make("l", P.l ?? at0, prims)];
    }
    if (id === "shield" || id === "focus") {
      const off = turn(id === "shield" ? [0.18, -0.02, 0.05] : at0, P.o);
      return [make("l", P.l ?? at0, place(def.prims, sum(at0, off), P.o))];
    }
    const parts = [make("r", P.r ?? at0, place(def.prims, at0, P.o))];
    if ((def.pair === true || id === "unarmed") && P.l !== undefined && P.lo !== undefined) {
      // The left one is the same item in its own pose, never a mirror.
      parts.push(make("l", P.l, place(def.prims, at0, P.lo)));
    }
    return parts;
  }

  return {
    items: ITEMS,
    poses: POSES,
    bowPoses: BOW_POSES,
    keysOf: (id: string): string[] => Object.keys(POSES[id] ?? {}),
    partsOf: keptParts(partsOf),
  };
}

/**
 * `partsOf`, each item and key built once: the parts are pure, and every
 * frame asks for them again, several times a body (#4432).
 */
export function keptParts(
  partsOf: (id: string, key: string) => readonly HeldPart[],
): (id: string, key: string) => readonly HeldPart[] {
  const kept = new Map<string, readonly HeldPart[]>();
  return (id, key) => {
    const name = `${id}\n${key}`;
    let parts = kept.get(name);
    if (parts === undefined) {
      parts = partsOf(id, key);
      kept.set(name, parts);
    }
    return parts;
  };
}

/** What `heldItems` gives: key frames and the sliced parts of every item. */
export type HeldItems = ReturnType<typeof buildItems>;

/**
 * The held items, the bows' curves from `marks` (`WEAPON_MARK_GEOMETRY`'s
 * shape): its key frames and, for each, the parts to draw.
 */
export const heldItems = buildItems;

/** The numbers a hand anchor depends on: shoulder width, lean and height scale of a physique. */
export interface HeldPhysique {
  readonly sh: number;
  readonly lean: number;
  readonly hs: number;
}

/** A body-frame hand anchor, average figure numbers, on `ph`'s body: radii. */
export function anchorOn(p: readonly [number, number, number], ph: HeldPhysique): Vec {
  return [p[0] + ph.lean * 0.8, p[1] * ph.sh, p[2] * STEP * ph.hs];
}
