/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/restrict-plus-operands, @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unused-vars, @typescript-eslint/no-unsafe-unary-minus, @typescript-eslint/no-unnecessary-condition -- an untyped SVG generator: points and slices are plain arrays and numbers go into strings. */
// Weapon stack study (#4302, epic #3974): every weapon and both offhands as
// sprite-stacked 2.5D solids (ADR-0057: dark base up to a lit top, 1 px outline),
// gripped in posed hands on the real stacked figure (figure-body-study.mjs, arms
// replaced), at four headings, in key-frame poses, and in a 4-v-4 skirmish.
//
// A weapon is a handful of convex prisms in its own frame (u along the shaft,
// v across, w up), turned by (yaw, pitch, roll) and placed at a hand anchor. A
// slice is the horizontal cross-section of the prisms at a lift step, so the
// same description gives the stack at any heading and any pose. Bow curves are
// the WEAPON_MARK_GEOMETRY ones, so the silhouettes agree with today's marks.
//
// Units: body radii; x forward, y right, z up; one lift = 1/12 (sprite-stack.ts).
// Usage: node scripts/assets/weapon-stack-study.mjs
//   writes docs/art/weapon-stack-study-*.{svg,png} and weapon-stack-study.md
import { execFileSync } from "node:child_process";
import { writeFileSync, statSync, unlinkSync } from "node:fs";
import { performance } from "node:perf_hooks";
import {
  figure,
  OUTFITS,
  C,
  TEAMS,
  HEIGHT_SCALE,
  BUILD_SHAPES,
  STEP,
  OUTLINE,
  shade,
} from "./figure-body-study.mjs";
import { WEAPON_MARK_GEOMETRY } from "../../apps/web/src/render/weapon-mark-geometry.ts";

const R14 = 14; // world units per body radius (WEAPON_MARK_RADIUS)
const D = Math.PI / 180;
const f2 = (n) => +n.toFixed(2);

// ---- convex prisms ---------------------------------------------------------------
// {V: [[x,y,z]], E: [[i,j]], tone}. Slicing a convex solid by a plane = hull of
// the edge crossings.
function prism(poly, t0, t1, plane, tone) {
  const V = [];
  const n = poly.length;
  for (const t of [t0, t1])
    for (const [a, b] of poly) V.push(plane === "uv" ? [a, b, t] : [t, a, b]);
  const E = [];
  for (let k = 0; k < n; k++) {
    E.push([k, (k + 1) % n], [n + k, n + ((k + 1) % n)], [k, n + k]);
  }
  return { V, E, tone };
}
const rect = (a0, a1, b0, b1) => [
  [a0, b0],
  [a1, b0],
  [a1, b1],
  [a0, b1],
];
// Every "box" is a rounded rod: an elliptic cylinder along u (radii hv across, hw up),
// so a shaft, a guard or a head is as soft as the figure's limbs, never a block.
const box = (u0, u1, hv, hw, tone) =>
  prism(
    Array.from({ length: 10 }, (_, i) => [
      hv * Math.cos((i / 10) * 2 * Math.PI),
      hw * Math.sin((i / 10) * 2 * Math.PI),
    ]),
    u0,
    u1,
    "vw",
    tone,
  );
const disc = (cu, cv, r, n = 8) =>
  Array.from({ length: n }, (_, i) => [
    cu + r * Math.cos((i / n) * 2 * Math.PI),
    cv + r * Math.sin((i / n) * 2 * Math.PI),
  ]);
/** A curve [(u, v)] as a chain of convex quads, `wd` half-width, `hw` half-thickness. */
function ribbon(curve, wd, hw, tone) {
  const out = [];
  const nrm = (i) => {
    const a = curve[Math.max(0, i - 1)];
    const b = curve[Math.min(curve.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  const w = typeof wd === "function" ? wd : () => wd;
  for (let i = 0; i + 1 < curve.length; i++) {
    const [n0, n1] = [nrm(i), nrm(i + 1)];
    const [w0, w1] = [w(i / (curve.length - 1)), w((i + 1) / (curve.length - 1))];
    const [a, b] = [curve[i], curve[i + 1]];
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
const quad = (a, c, b, n) =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const u = 1 - t;
    return [
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
    ];
  });

// ---- the items: local frame, grip at the origin ----------------------------------
// tone: metal | wood | leather | gem | accent (team grip wrap, at most one small piece)
const bowCurve = (id) => {
  const g = WEAPON_MARK_GEOMETRY[id];
  const pts = g.strokes[0];
  const apex = Math.max(...pts.map((q) => q.x));
  // mark frame (x forward, y right) -> bow frame: u forward, v along the limbs
  return {
    curve: pts.map((q) => [(q.x - apex) / R14, q.y / R14]),
    string: g.strings[0].map((q) => [(q.x - apex) / R14, q.y / R14]),
  };
};
const ITEMS = {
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
  focus: () => ({
    prims: [
      box(-0.06, 0.08, 0.05, 0.05, "leather"),
      prism(disc(0.2, 0, 0.17, 8), 0.2, 0.26, "uv", "metal"),
      prism(disc(0.2, 0, 0.1, 6), 0.0, 0.0, "uv", "metal"),
      prism(disc(0.2, 0, 0.1, 4), -0.02, 0.22, "uv", "gem"),
      prism(disc(0.2, 0, 0.2, 8), -0.04, -0.02, "uv", "metal"),
    ],
  }),
};
for (const id of ["shortbow", "longbow", "flatbow", "recurve-bow", "hornbow"]) {
  ITEMS[id] = () => {
    const { curve, string } = bowCurve(id);
    return {
      // limbs along v; the belly points forward (+u). Grip at the apex.
      prims: [
        ...ribbon(curve, 0.07, 0.065, "wood"),
        box(-0.07, 0.04, 0.06, 0.05, "leather"),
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

// ---- transforms ------------------------------------------------------------------
function turn([u, v, w], { yaw = 0, pitch = 0, roll = 0 }) {
  let [a, b, c] = [u, v, w];
  const r = roll * D;
  [b, c] = [b * Math.cos(r) - c * Math.sin(r), b * Math.sin(r) + c * Math.cos(r)];
  const p = pitch * D; // tip up
  [a, c] = [a * Math.cos(p) - c * Math.sin(p), a * Math.sin(p) + c * Math.cos(p)];
  const y = yaw * D; // toward +y (right)
  [a, b] = [a * Math.cos(y) - b * Math.sin(y), a * Math.sin(y) + b * Math.cos(y)];
  return [a, b, c];
}
const place = (prims, at, ori) =>
  prims.map((p) => ({
    ...p,
    V: p.V.map((q) => {
      const t = turn(q, ori);
      return [t[0] + at[0], t[1] + at[1], t[2] + at[2]];
    }),
  }));
/** A box between two world points (an arm bone). */
function bone(A, B, r, tone) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const l = Math.hypot(...d) || 1;
  const n = d.map((x) => x / l);
  let s = [n[1], -n[0], 0];
  if (Math.hypot(...s) < 1e-3) s = [0, 1, 0];
  const sl = Math.hypot(...s);
  s = s.map((x) => (x / sl) * r);
  const t = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]];
  const V = [];
  for (const P of [A, B])
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ])
      V.push([P[0] + s[0] * a + t[0] * b, P[1] + s[1] * a + t[1] * b, P[2] + s[2] * a + t[2] * b]);
  const E = [];
  for (let k = 0; k < 4; k++) E.push([k, (k + 1) % 4], [4 + k, 4 + ((k + 1) % 4)], [k, 4 + k]);
  return { V, E, tone };
}

// ---- slicing ---------------------------------------------------------------------
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop();
    lo.push(q);
  }
  const up = [];
  for (const q of [...p].reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
function cut(prim, z) {
  const pts = [];
  for (const [i, j] of prim.E) {
    const a = prim.V[i];
    const b = prim.V[j];
    if ((a[2] - z) * (b[2] - z) > 0) continue;
    const dz = b[2] - a[2];
    const t = Math.abs(dz) < 1e-9 ? 0 : (z - a[2]) / dz;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const h = hull(pts);
  return h.length >= 3 ? h : null;
}
/** Slices of a placed prim list: [{z, poly, tone}], one plane per STEP, at least one per prim. */
function slices(prims) {
  const out = [];
  for (const pr of prims) {
    const zs = pr.V.map((q) => q[2]);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    let planes = [];
    for (let j = Math.ceil(z0 / STEP); j * STEP <= z1; j++) planes.push(j * STEP);
    if (!planes.length) planes = [(z0 + z1) / 2];
    for (const z of planes) {
      const poly = cut(pr, z);
      if (poly) out.push({ z, poly, tone: pr.tone });
    }
  }
  return out;
}

// ---- hands, arms, poses ----------------------------------------------------------
const SHOULDER_Z = 17.2; // lifts; the figure's arm slices are lifts 12..18
const SHOULDER_Y = 0.66;
const physique = (body) => {
  const b = BUILD_SHAPES[body.build];
  return { sh: b.shoulder, lean: b.lean, hs: HEIGHT_SCALE[body.height] };
};
/** Body-frame hand anchor (average figure numbers) -> this physique, radii. */
const anchor = (p, ph) => [p[0] + ph.lean * 0.8, p[1] * ph.sh, p[2] * STEP * ph.hs];

// Key frames. r/l: [x, y, z lifts] at the hand; o: {yaw, pitch, roll} of the item.
// `g` is the grip offset along the item for the second hand (two-handed items).
// P = pose id. Every item has carry; the rest follow its class.
const DEG = (yaw, pitch, roll = 0) => ({ yaw, pitch, roll });
const POSES = {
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
    follow: { r: [0.45, -0.3, 14], o: DEG(-50, 8, 90), l: [0.3, -0.65, 14], lo: DEG(-30, 10, 90) },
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
    carry: { r: [0.45, 0.62, 13.8], o: DEG(10, 0, 0), l: [0.45, -0.62, 13.8], lo: DEG(-10, 0, 0) },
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
const BOW_POSES = {
  carry: { l: [0.6, -0.62, 13.8], o: DEG(-12, 58, 90), draw: 0, rest: true },
  draw: { l: [0.9, -0.4, 17], o: DEG(-6, 0, 90), draw: 0.22 },
  full: { l: [0.95, -0.35, 17], o: DEG(-4, 0, 90), draw: 0.5 },
  release: { l: [0.95, -0.35, 17], o: DEG(-4, 0, 90), draw: -0.05, fling: true },
};
for (const id of ["shortbow", "longbow", "flatbow", "recurve-bow", "hornbow"])
  POSES[id] = BOW_POSES;
const WEAPON_POSE_SETS = {
  melee: ["carry", "windup", "strike", "follow"],
  bow: ["carry", "draw", "full", "release"],
  cast: ["carry", "raise", "release"],
};
const classOf = (id) =>
  id.endsWith("bow") ? "bow" : id === "wand" || id === "staff" ? "cast" : "melee";

/** Everything held for one item and pose: arms (bones + hands) and the item prims, placed. */
function held(id, poseId, ph, stats = {}) {
  const def = ITEMS[id]();
  const P = POSES[id][poseId];
  const prims = [];
  const arm = [];
  const sleeve = "sleeve";
  const bones = (side, hand) => {
    const S = [0.05 + ph.lean * 0.8, SHOULDER_Y * ph.sh * side, SHOULDER_Z * STEP * ph.hs];
    const mid = [(S[0] + hand[0]) / 2, (S[1] + hand[1]) / 2, (S[2] + hand[2]) / 2];
    const E = [mid[0] - 0.22, mid[1] + side * 0.14, mid[2] - 0.12];
    arm.push(bone(S, E, 0.13, sleeve), bone(E, hand, 0.11, sleeve), {
      ...bone([hand[0] - 0.05, hand[1], hand[2]], [hand[0] + 0.1, hand[1], hand[2]], 0.09, "skin"),
    });
  };
  const at = (p) => anchor(p, ph);
  if (def.bow) {
    const hand = at(P.l);
    bones(-1, hand);
    const pl = place(def.prims, hand, P.o);
    prims.push(...pl);
    const s = def.string;
    const mid = s[1] ?? s[0];
    const pull = P.draw;
    const sp = [s[0], [mid[0] - pull, mid[1]], s[s.length - 1]];
    const strMid = turn([mid[0] - pull, mid[1], 0], P.o);
    const pmid = [strMid[0] + hand[0], strMid[1] + hand[1], strMid[2] + hand[2]];
    // string: two thin bars from the limb tips to the drawn point
    for (let k = 0; k < 2; k++) {
      const a = turn([sp[k * 2][0], sp[k * 2][1], 0], P.o);
      const A = [a[0] + hand[0], a[1] + hand[1], a[2] + hand[2]];
      prims.push(bone(A, pmid, 0.012, "string"));
    }
    const rh = P.fling ? [pmid[0] - 0.1, pmid[1] + 0.35, pmid[2] - 0.05] : pmid;
    bones(1, rh);
    if (pull > 0.1) {
      const tail = pmid;
      const tipL = turn([0.55, 0, 0], P.o);
      const tip = [tipL[0] + hand[0], tipL[1] + hand[1], tipL[2] + hand[2]];
      prims.push(
        bone(tail, tip, 0.018, "wood"),
        bone(
          tip,
          [
            tip[0] + (tip[0] - tail[0]) * 0.07,
            tip[1] + (tip[1] - tail[1]) * 0.07,
            tip[2] + (tip[2] - tail[2]) * 0.07,
          ],
          0.03,
          "metal",
        ),
      );
    }
  } else if (id === "shield" || id === "focus") {
    const hand = at(P.l);
    bones(-1, hand);
    const off = id === "shield" ? [0.18, -0.02, 0.05] : [0, 0, 0];
    const o = turn(off, P.o);
    prims.push(...place(def.prims, [hand[0] + o[0], hand[1] + o[1], hand[2] + o[2]], P.o));
  } else {
    const hand = at(P.r);
    bones(1, hand);
    prims.push(...place(def.prims, hand, P.o));
    if (def.pair) {
      const lh = at(P.l);
      bones(-1, lh);
      // the left dagger is the same item with its blade flipped across the grip
      prims.push(...place(def.prims, lh, P.lo));
    } else if (P.g !== undefined) {
      const lh = [0, 0, 0];
      const q = turn([P.g, 0, 0], P.o);
      bones(-1, [hand[0] + q[0], hand[1] + q[1], hand[2] + q[2]]);
    } else if (id === "unarmed") {
      const lh = at(P.l);
      bones(-1, lh);
      prims.push(...place(def.prims, lh, P.lo));
    }
  }
  return { prims, arm };
}

// ---- rendering -------------------------------------------------------------------
const TONES = {
  metal: "#8d949c",
  wood: "#6a4c34",
  leather: "#4a3626",
  gem: "#9fd3ff",
  accent: "#c9a227",
  string: "#d8d0bc",
  skin: C.skin,
};
const defs = [];
const seen = new Set();
const SYM = new Map(); // key -> {stats}
const num = (n) => n.toFixed(2);

/**
 * A figure with `id` held in `poseId`, as a <g> in unit space (R = 1).
 * `itemIds` is [primary, offhand?]; `lower` is the leg pose.
 */
function heldDef({
  items,
  pose,
  offPose,
  body,
  team,
  heading,
  lower = "stand",
  outfit = "warrior",
  only = false,
  view = null,
}) {
  const key = [
    view ? "v" + JSON.stringify(view).replace(/[^a-z0-9.-]/gi, "_") : "",
    items.join("+"),
    pose,
    offPose,
    body.height,
    body.build,
    team,
    heading,
    lower,
    outfit,
    only,
  ].join("-");
  if (seen.has(key)) return key;
  const ph = physique(body);
  const facing = (heading * Math.PI) / 4;
  const ca = Math.cos(facing);
  const sa = Math.sin(facing);
  // arms and items, placed
  let armBones = [];
  let prims = [];
  if (view) {
    prims = place(ITEMS[items[0]]().prims, [0, 0, STEP * (view.z ?? 3)], view.o);
    const st = ITEMS[items[0]]();
    if (st.string) {
      const z0 = STEP * (view.z ?? 3);
      const w = (q) => {
        const t = turn([q[0], q[1], 0], view.o);
        return [t[0], t[1], t[2] + z0];
      };
      for (const k of [0, 2]) prims.push(bone(w(st.string[k]), w(st.string[1]), 0.012, "string"));
    }
  } else
    for (const [n, id] of items.entries()) {
      const ps = n === 0 ? pose : (offPose ?? pose);
      const pid = POSES[id][ps] ? ps : "carry";
      const h = held(id, pid, ph);
      armBones = armBones.concat(h.arm);
      prims = prims.concat(h.prims);
    }
  const all = [...armBones, ...prims];
  const sl = slices(all);
  const proj = (x, y, z) => [x * ca - y * sa, (x * sa + y * ca) * 0.9 - z];
  const depthOf = (poly) => poly.reduce((s, q) => s + (q[0] * sa + q[1] * ca), 0) / poly.length;
  // figure body without its arms
  let body3 = [];
  let outline = "";
  if (!only) {
    const slicesB = figure(lower, OUTFITS[outfit], undefined, body).filter((s) => s.reg !== "arm");
    let lift = 0;
    for (const s of slicesB) {
      if (s.abs !== undefined) lift = s.abs;
      else if (!s.same) lift++;
      const z = lift * STEP * ph.hs;
      const tone =
        s.tone === "team"
          ? TEAMS[team]
          : s.tone === "cape"
            ? "#8a2a2a"
            : s.tone === "skin"
              ? C.skin
              : s.tone === "steel"
                ? C.steel
                : s.tone;
      for (const part of s.parts) {
        const pts = part.map(([x, y]) =>
          proj(x, y, z)
            .map((v) => v.toFixed(2))
            .join(","),
        );
        outline += `<polygon points="${pts.join(" ")}"/>`;
        body3.push({
          z,
          d: -1,
          svg: `<polygon points="${pts.join(" ")}" fill="${shade(tone, s.light)}"${s.alpha < 1 ? ` opacity="${s.alpha}"` : ""}/>`,
        });
      }
    }
  }
  // weapon and arm slices: dark base to lit top over the whole held set
  const zs = sl.map((q) => q.z);
  const zlo = Math.min(...zs);
  const zhi = Math.max(...zs);
  const sleeveTone = OUTFITS[outfit].sleeve ?? "steel";
  const toneOf = (t) =>
    t === "sleeve"
      ? sleeveTone === "steel"
        ? C.steel
        : sleeveTone === "skin"
          ? C.skin
          : sleeveTone[0] === "#"
            ? sleeveTone
            : TEAMS[team]
      : t === "accent"
        ? TEAMS[team]
        : TONES[t];
  const accentTone = (t) => (t === "accent" ? C.gold : null);
  const itemSvg = sl.map((q) => {
    const light = 0.62 + 0.55 * ((q.z - zlo) / Math.max(STEP, zhi - zlo));
    const col = q.tone === "accent" ? C.gold : toneOf(q.tone);
    const glow = q.tone === "gem";
    const pts = q.poly
      .map(([x, y]) =>
        proj(x, y, q.z)
          .map((v) => v.toFixed(2))
          .join(","),
      )
      .join(" ");
    return {
      z: q.z,
      d: depthOf(q.poly),
      svg: `<polygon points="${pts}" fill="${shade(col, glow ? 1.15 : light)}"/>`,
      pts,
    };
  });
  const bins = new Map();
  const bin = (z) => Math.round(z / (STEP * 0.5));
  const add = (k, field, it) => {
    if (!bins.has(k)) bins.set(k, { pre: [], body: [], post: [] });
    bins.get(k)[field].push(it);
  };
  for (const b of body3) add(bin(b.z), "body", b);
  for (const it of itemSvg) add(bin(it.z), it.d < 0 ? "pre" : "post", it);
  let content = "";
  for (const k of [...bins.keys()].sort((a, b) => a - b)) {
    const g = bins.get(k);
    content += g.pre
      .sort((a, b) => a.d - b.d)
      .map((q) => q.svg)
      .join("");
    content += g.body.map((q) => q.svg).join("");
    content += g.post
      .sort((a, b) => a.d - b.d)
      .map((q) => q.svg)
      .join("");
  }
  defs.push(
    `<g id="${key}">${only ? "" : `<ellipse cx="0" cy="0.08" rx="0.95" ry="0.8" fill="#000" opacity="0.5"/><g fill="${OUTLINE}" stroke="${OUTLINE}" stroke-width="0.19" stroke-linejoin="round">${outline}</g>`}<g fill="${OUTLINE}" stroke="${OUTLINE}" stroke-width="0.11" stroke-linejoin="round">${itemSvg.map((q) => `<polygon points="${q.pts}"/>`).join("")}</g>${content}</g>`,
  );
  seen.add(key);
  SYM.set(key, { slices: new Set(sl.map((q) => Math.round(q.z / STEP))).size, polys: sl.length });
  return key;
}
const use = (o, x, y, px) =>
  `<use href="#${heldDef(o)}" transform="translate(${x} ${y}) scale(${px})"/>`;
const plate = (x, y, px, c) =>
  `<polygon points="${[0, 1, 2, 3, 4, 5].map((i) => `${(x + px * 0.95 * Math.cos((i * Math.PI) / 3)).toFixed(1)},${(y + px * 0.86 * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join(" ")}" fill="${c}" opacity="0.55" stroke="${c}" stroke-width="1"/>`;
const txt = (x, y, t, s = 12, c = "#d7dee8", anchor = "start") =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${anchor}">${t}</text>`;
const AVG = { height: "average", build: "average" };
const ITEM_IDS = [
  "unarmed",
  "sword",
  "axe",
  "spear",
  "wand",
  "hammer",
  "scythe",
  "daggers",
  "staff",
  "shortbow",
  "longbow",
  "flatbow",
  "recurve-bow",
  "hornbow",
  "shield",
  "focus",
];
// Item-only views: upright enough to count the slices; bows and shields turned to face the camera.
const VIEW = Object.fromEntries(ITEM_IDS.map((id) => [id, { o: DEG(0, 58, 0) }]));
for (const id of ITEM_IDS.filter((i) => i.endsWith("bow"))) VIEW[id] = { o: DEG(30, 0, 90), z: 2 };
VIEW.shield = { o: DEG(90, 0, 0), z: 6 };
VIEW.focus = { o: DEG(0, 62, 0), z: 2 };
VIEW.unarmed = { o: DEG(0, 20, 0), z: 2 };
VIEW.daggers = { o: DEG(0, 50, 90), z: 2 };
const DROP = Object.fromEntries(ITEM_IDS.map((id) => [id, DEG(25, 0, 90)]));
for (const id of ITEM_IDS.filter((i) => i.endsWith("bow"))) DROP[id] = DEG(25, 0, 0);
DROP.shield = DEG(0, 90, 0);
const base = (id) => ({ items: [id], pose: "carry", body: AVG, team: "ally", heading: 1 });

/** Item alone: pitched so its stack reads, at three scales. Returns svg + measured stats. */
function itemOnly(id, x, y, px) {
  const key = heldDef({
    items: [id],
    pose: "carry",
    body: AVG,
    team: "ally",
    heading: 1,
    only: true,
    outfit: "warrior",
  });
  return `<use href="#${key}" transform="translate(${x} ${y}) scale(${px})"/>`;
}

// ---- sheets ----------------------------------------------------------------------
const sheets = {};
const write = (name, W, H, body) => {
  const used = defs.filter((d) => body.includes(`href="#${d.slice(7, d.indexOf('"', 7))}"`));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#1b1d22"/><defs>${used.join("")}</defs>${body}</svg>`;
  sheets[name] = { svg, W, H };
};
const stats = {}; // per item: length (world units), slices
function measure() {
  for (const id of ITEM_IDS) {
    const def = ITEMS[id]();
    const pr = place(def.prims, [0, 0, 0], { yaw: 0, pitch: 0, roll: 0 });
    let umin = 1e9,
      umax = -1e9,
      vmin = 1e9,
      vmax = -1e9,
      wmin = 1e9,
      wmax = -1e9;
    for (const p of pr)
      for (const [u, v, w] of p.V) {
        umin = Math.min(umin, u);
        umax = Math.max(umax, u);
        vmin = Math.min(vmin, v);
        vmax = Math.max(vmax, v);
        wmin = Math.min(wmin, w);
        wmax = Math.max(wmax, w);
      }
    // slices held vertically (a pole upright) is the worst case; across, the stack height
    const vert = place(def.prims, [0, 0, 0], { yaw: 0, pitch: 90, roll: 0 });
    const n = slices(vert).length;
    const levels = new Set(slices(vert).map((q) => Math.round(q.z / STEP))).size;
    const flat = new Set(slices(pr).map((q) => Math.round(q.z / STEP))).size;
    stats[id] = {
      len: Math.max(umax, -umin, vmax - vmin) * R14,
      lenU: (umax - umin) * R14,
      span: (vmax - vmin) * R14,
      levelsUp: levels,
      levelsFlat: flat,
      polys: n,
    };
  }
}
measure();

// Sheet 1: the items.
(function itemsSheet() {
  const COLS = 4;
  const CW = 330;
  const CH = 265;
  const W = COLS * CW + 20;
  const H = 60 + Math.ceil(ITEM_IDS.length / COLS) * CH;
  let b = txt(
    20,
    26,
    "Weapon stack study (#4302): every item as stacked slices, dark base to lit top, 1 px outline #08080a",
    14,
  );
  b += txt(
    20,
    46,
    "Per cell: big view (heading SE), zoom 1 and zoom 2 (20.6 and 15.3 px per body radius), and dropped on the ground. Numbers: slice levels held upright / flat, length in world units.",
    11,
    "#9aa4b2",
  );
  ITEM_IDS.forEach((id, i) => {
    const x0 = 10 + (i % COLS) * CW;
    const y0 = 60 + Math.floor(i / COLS) * CH;
    b += `<rect x="${x0}" y="${y0}" width="${CW - 10}" height="${CH - 10}" fill="#22252b" rx="4"/>`;
    b += txt(x0 + 8, y0 + 16, id, 13, "#e8eef6");
    const s = stats[id];
    b += txt(
      x0 + 8,
      y0 + CH - 16,
      `${s.levelsUp} up / ${s.levelsFlat} flat slices  ${s.lenU.toFixed(0)} u long`,
      10,
      "#9aa4b2",
    );
    // big, pitched up 35° so the stack is visible; offhands face forward
    const key = heldDef({
      items: [id],
      pose: "carry",
      body: AVG,
      team: "ally",
      heading: 0,
      only: true,
      view: VIEW[id],
    });
    const drop = heldDef({
      items: [id],
      pose: "carry",
      body: AVG,
      team: "ally",
      heading: 1,
      only: true,
      view: { z: 0.6, o: DROP[id] },
    });
    b += `<g transform="translate(${x0 + 110} ${y0 + 150}) scale(80)"><use href="#${key}"/></g>`;
    b += `<use href="#${key}" transform="translate(${x0 + 255} ${y0 + 110}) scale(20.6)"/>`;
    b += `<use href="#${key}" transform="translate(${x0 + 255} ${y0 + 175}) scale(15.3)"/>`;
    b += `<use href="#${drop}" transform="translate(${x0 + 285} ${y0 + 225}) scale(26)"/>`;
    b += txt(x0 + 248, y0 + 232, "dropped", 9, "#9aa4b2");
    b += txt(x0 + 248, y0 + 92, "zoom 1", 9, "#9aa4b2");
    b += txt(x0 + 248, y0 + 150, "zoom 2", 9, "#9aa4b2");
  });
  write("items", W, H, b);
})();

// Sheet 2: held, four headings plus walk.
(function heldSheet() {
  const HEADS = [
    [2, "toward camera"],
    [6, "away"],
    [4, "left"],
    [1, "diagonal"],
  ];
  const CELL = 130;
  const W = 120 + 6 * CELL + 10;
  const ROW = 150;
  const H = 70 + ITEM_IDS.length * ROW;
  let b = txt(
    20,
    26,
    "Held: carry pose at four headings (toward camera, away, left, diagonal) and two walk frames (heading E). Warrior outfit, average build; the arm is posed to the grip.",
    13,
  );
  b += txt(
    20,
    46,
    "Right-handed everywhere: the figure is NOT mirrored, the item is placed at the right-hand anchor of each of 16 headings (see the md).",
    11,
    "#9aa4b2",
  );
  ITEM_IDS.forEach((id, r) => {
    const y = 70 + r * ROW;
    b += txt(10, y + 80, id, 12, "#e8eef6");
    const off = id === "shield" || id === "focus";
    const dup = (heading, lower) =>
      off
        ? {
            items: id === "shield" ? ["sword", "shield"] : ["wand", "focus"],
            pose: "carry",
            offPose: "carry",
            body: AVG,
            team: "ally",
            heading,
            lower,
          }
        : { items: [id], pose: "carry", body: AVG, team: "ally", heading, lower };
    HEADS.forEach(([h, lab], c) => {
      const x = 120 + c * CELL + CELL / 2;
      b += plate(x, y + 78, 42, TEAMS.ally) + use(dup(h, "stand"), x, y + 100, 42);
      if (r === 0) b += txt(x, 64, lab, 10, "#9aa4b2", "middle");
    });
    ["stride-a", "stride-b"].forEach((lw, k) => {
      const x = 120 + (4 + k) * CELL + CELL / 2;
      b += plate(x, y + 78, 42, TEAMS.ally) + use(dup(0, lw), x, y + 100, 42);
      if (r === 0) b += txt(x, 64, `walk ${k ? "b" : "a"}`, 10, "#9aa4b2", "middle");
    });
  });
  write("held", W, H, b);
})();

// Sheet 3: key frames.
(function posesSheet() {
  const ROWS = [
    ["sword", "melee"],
    ["axe", "melee"],
    ["spear", "melee"],
    ["hammer", "melee"],
    ["scythe", "melee"],
    ["daggers", "melee"],
    ["unarmed", "unarmed"],
    ["shortbow", "bow"],
    ["longbow", "bow"],
    ["flatbow", "bow"],
    ["recurve-bow", "bow"],
    ["hornbow", "bow"],
    ["wand", "cast"],
    ["staff", "cast"],
    ["shield", "off"],
    ["focus", "off"],
  ];
  const CELL = 128;
  const W = 120 + 4 * CELL + 10;
  const ROW = 140;
  const H = 70 + ROWS.length * ROW;
  let b = txt(
    20,
    26,
    "Key frames: melee wind-up / strike / follow-through, bows draw / full draw / release, wand and staff raise / release, shield raised, focus held up",
    13,
  );
  b += txt(
    20,
    46,
    "Diagonal heading (SE), warrior outfit, average build. First cell is the carry pose. Reduced motion shows carry, and the strike frame only when an attack lands.",
    11,
    "#9aa4b2",
  );
  ROWS.forEach(([id, cls], r) => {
    const y = 70 + r * ROW;
    b += txt(10, y + 80, id, 12, "#e8eef6");
    const set = cls === "bow" ? BOW_POSES : POSES[id];
    const names = Object.keys(set);
    names.forEach((pn, c) => {
      const x = 120 + c * CELL + CELL / 2;
      const o =
        id === "shield"
          ? { items: ["sword", "shield"], pose: "carry", offPose: pn }
          : id === "focus"
            ? { items: ["wand", "focus"], pose: "carry", offPose: pn }
            : { items: [id], pose: pn };
      b +=
        plate(x, y + 78, 40, TEAMS.ally) +
        use({ ...o, body: AVG, team: "ally", heading: 1 }, x, y + 100, 40);
      b += txt(x, y + 132, pn, 10, "#9aa4b2", "middle");
    });
  });
  write("poses", W, H, b);
})();

// Sheet 4: skirmish.
(function skirmish() {
  const W = 900;
  const H = 560;
  let b = txt(
    20,
    26,
    "4 v 4 at the closest match zoom (20.6 px per body radius): ally (blue, left) vs foe (red, right), mixed weapons mid-action",
    13,
  );
  b += `<rect x="10" y="40" width="${W - 20}" height="${H - 50}" fill="#232a22"/>`;
  const side = (team, xs, rows) =>
    rows
      .map(([id, pose, ox, oy, heading, lower, off, b2], i) => {
        const x = xs + ox;
        const y = 150 + oy;
        const body = b2 ?? AVG;
        const o = off ? { items: [id, off], pose, offPose: "raised" } : { items: [id], pose };
        return (
          plate(x, y, 20.6, TEAMS[team]) +
          use({ ...o, body, team, heading, lower: lower ?? "stand" }, x, y + 22, 20.6)
        );
      })
      .join("");
  b += side("ally", 200, [
    ["sword", "strike", 0, 40, 0, "stride-a", "shield"],
    ["axe", "windup", 110, 120, 1, "stride-b", null, { height: "tall", build: "heavy" }],
    ["longbow", "full", -90, 250, 0, "stand", null, { height: "average", build: "lean" }],
    ["staff", "release", 40, 330, 0, "stand"],
  ]);
  b += side("foe", 640, [
    ["spear", "strike", 0, 40, 4, "stride-a"],
    ["hammer", "windup", -110, 135, 5, "stride-b", null, { height: "short", build: "heavy" }],
    ["daggers", "strike", 60, 240, 4, "stride-a", null, { height: "average", build: "lean" }],
    ["wand", "release", -20, 330, 4, "stand", "focus"],
  ]);
  write("skirmish", W, H, b);
})();

// ---- write -----------------------------------------------------------------------
const files = [];
const t0 = performance.now();
for (const [name, s] of Object.entries(sheets)) {
  const svg = `docs/art/weapon-stack-study-${name}.svg`;
  const png = `docs/art/weapon-stack-study-${name}.png`;
  writeFileSync(svg, s.svg);
  try {
    execFileSync("inkscape", [svg, "-o", png], { stdio: "ignore" });
    execFileSync("magick", [png, "-colors", "160", `PNG8:${png}`], { stdio: "ignore" });
  } catch {
    console.error("inkscape/magick failed for " + name);
  }
  // The two big sheets are 1 to 2 MB of polygons as SVG; the script is the vector, so only the PNG is kept.
  const keepSvg = name === "items" || name === "skirmish";
  const svgSize = statSync(svg).size;
  if (!keepSvg) unlinkSync(svg);
  files.push({ name, svg: keepSvg ? svgSize : 0, png: statSync(png).size });
}
console.log(
  files,
  "frames",
  SYM.size,
  Object.fromEntries(
    Object.entries(stats).map(([k, v]) => [
      k,
      `${v.levelsUp}/${v.levelsFlat} ${v.lenU.toFixed(0)}u`,
    ]),
  ),
);

// ---- the record ------------------------------------------------------------------
const f1 = (n) => n.toFixed(1);
const KEYS = Object.fromEntries(ITEM_IDS.map((id) => [id, Object.keys(POSES[id])]));
const keyframes = ITEM_IDS.reduce((s, id) => s + KEYS[id].length, 0);
// Geometry time per key frame (slicing every prism), measured here; the raster step is estimated.
const tg0 = performance.now();
let polyTotal = 0;
for (const id of ITEM_IDS)
  for (const pn of KEYS[id]) {
    const h = held(id, pn, physique(AVG));
    polyTotal += slices([...h.prims]).length;
  }
const geoMs = performance.now() - tg0;
const polyPerFrame = polyTotal / keyframes;
const physiques = [
  ["average", AVG],
  ["tall", { height: "tall", build: "average" }],
  ["heavy", { height: "average", build: "heavy" }],
];
const L = [];
L.push("# Weapon stack study (#4302)");
L.push("");
L.push(
  "Design only: nothing in `apps/` or `packages/` changes until the operator approves the sheets. Generated by `scripts/assets/weapon-stack-study.mjs` (deterministic). The figure is the real stacked warrior of [the body study](figure-body-study.png) with its flat arms replaced by posed arms; every item is a few convex prisms sliced at each lift (ADR-0057: dark base to lit top, 1 px outline `#08080a`). Bow curves come from `WEAPON_MARK_GEOMETRY`, so a player sees the same bow silhouette as today.",
);
L.push("");
for (const { name, svg, png } of files) {
  L.push(
    `- [\`weapon-stack-study-${name}.png\`](weapon-stack-study-${name}.png) (${(png / 1024).toFixed(0)} KB${svg ? `; the \`.svg\` beside it is the same drawing, ${(svg / 1024).toFixed(0)} KB` : "; PNG only, the SVG would be 1 to 2 MB of polygons"})`,
  );
}
L.push("");
L.push("![items](weapon-stack-study-items.png)");
L.push("![held](weapon-stack-study-held.png)");
L.push("![poses](weapon-stack-study-poses.png)");
L.push("![skirmish](weapon-stack-study-skirmish.png)");
L.push("");
L.push("## The items");
L.push("");
L.push(
  'A weapon is a few prisms in its own frame (u along the shaft, v across, w up), turned by yaw, pitch and roll and placed at the hand. Slice count depends on how the item is held: a pole held upright crosses many lifts, a blade held flat crosses one or two. "Upright" is the worst case for the baked stack, "flat" the best. Length is in world units (1 body radius = 14).',
);
L.push("");
L.push(
  "| item | length (u) | across (u) | slices upright | slices flat | silhouette cue at zoom 1 |",
);
L.push("| --- | --- | --- | --- | --- | --- |");
const CUE = {
  unarmed: "two skin-and-wrap fists, no shaft",
  sword: "one long bright blade, a cross-guard",
  axe: "short haft, a wedge head to one side",
  spear: "longest shaft, a small diamond tip",
  wand: "short shaft, a light gem at the tip",
  hammer: "a fat square head on a medium haft",
  scythe: "tall pole with a curved blade hooked off the tip",
  daggers: "two short blades, one per hand",
  staff: "tall pole, a gem orb at the tip",
  shortbow: "a small vertical arc, a string",
  longbow: "a tall vertical arc",
  flatbow: "a vertical arc with straight, angled limbs",
  "recurve-bow": "an arc with tips flicking forward",
  hornbow: "an arc with a dip at the grip and two humps",
  shield: "a broad pointed plate facing outward, a team stripe",
  focus: "a ringed gem held up at the hand",
};
for (const id of ITEM_IDS) {
  const s = stats[id];
  L.push(
    `| ${id} | ${f1(s.lenU)} | ${f1(s.span)} | ${s.levelsUp} | ${s.levelsFlat} | ${CUE[id]} |`,
  );
}
L.push("");
L.push(
  "Slice counts are low because shafts are one prism and only heads, guards and curves add detail. If the implementation card needs fewer, the wood shafts can drop to every second lift (a 1.2 world-unit step is still a stack at zoom 1).",
);
L.push("");
L.push("## Readability at zoom 1");
L.push("");
L.push(
  "The class is readable at zoom 1 by silhouette and length: **long pole** (spear, staff, scythe) vs **blade** (sword, daggers) vs **head on a haft** (axe, hammer) vs **arc** (bows) vs **a broad plate** (shield). Spear vs staff differ by tip (diamond vs gem), scythe by the hooked blade. **Limits, stated plainly:** at zoom 1 the five bows are one silhouette family: the shortbow and longbow differ by size, the flatbow by its angled limbs, but **recurve and hornbow cannot be told apart** by outline; they would keep one shared silhouette with a distinct accent on the limb tips (recurve a pale tip, hornbow a bone-coloured grip). Sword vs axe at zoom 2 and wider is by length and the head only. Metals are dark and low-chroma (`#8d949c` base, never brighter than the body's team colour); the only glow is the gem, which stays unlit until the cast release, when it takes the skill-type colour (`skill-colours.ts`) as today. Team colour: one small accent per item (a grip wrap, the shield stripe), the body carries the team colour.",
);
L.push("");
L.push("## Poses");
L.push("");
L.push(
  "Key frames per class, each a hand anchor plus the item's yaw, pitch and roll (body frame: x forward, y right, z in lifts; degrees):",
);
L.push("");
L.push("| item | key frames |");
L.push("| --- | --- |");
for (const id of ITEM_IDS) L.push(`| ${id} | ${KEYS[id].join(", ")} |`);
L.push("");
L.push(
  "Every item has `carry` (idle) and the walk frames reuse it: the legs take `stride-a` and `stride-b` and the held layer keeps the carry pose, so a walking figure does not swim its weapon. Melee has wind-up, strike and follow-through (sword and axe a slash, hammer an overhead, spear a thrust, scythe a wide sweep, daggers alternate hands). Bows have draw, full draw and release, the string and a nocked arrow drawn to the right hand. Wand and staff have a cast raise and release, shield a raised frame and focus a held-up frame.",
);
L.push("");
L.push("## Hand anchors");
L.push("");
L.push(
  "Body frame, in body radii; z is lifts of the average figure. The hand anchor of a pose on a physique is",
);
L.push("");
L.push("```text");
L.push(
  "anchor = [x + lean * 0.8,  y * shoulder,  z * heightScale]     (BUILD_SHAPES, HEIGHT_SCALE of figure-body-study)",
);
L.push(
  "screen = [x cosH - y sinH,  (x sinH + y cosH) * 0.9 - z / 12]  (H = heading * 45 deg, the stack's own projection)",
);
L.push("```");
L.push("");
L.push(
  "Shoulders sit at lift 17.2 and y = ±0.66 × shoulder. The carry anchors per physique (normal = average height and build, tall = height 1.08, heavy = build shoulder 1.24 and lean 0.12):",
);
L.push("");
L.push("| item | hand | normal | tall | heavy |");
L.push("| --- | --- | --- | --- | --- |");
const fmt = (a) =>
  `(${a.map((v, i) => (i === 2 ? (v / STEP).toFixed(1) : v.toFixed(2))).join(", ")})`;
for (const id of ITEM_IDS) {
  const P = POSES[id].carry;
  for (const hand of ["r", "l"]) {
    if (!P[hand]) continue;
    L.push(
      `| ${id} | ${hand === "r" ? "right" : "left"} | ${physiques.map(([, b]) => fmt(anchor(P[hand], physique(b)))).join(" | ")} |`,
    );
  }
}
L.push("");
L.push("The full key-frame table (average physique, x, y, z lifts, yaw / pitch / roll):");
L.push("");
L.push("| item | pose | right hand | left hand | item turn |");
L.push("| --- | --- | --- | --- | --- |");
for (const id of ITEM_IDS)
  for (const pn of KEYS[id]) {
    const P = POSES[id][pn];
    const o = P.o;
    L.push(
      `| ${id} | ${pn} | ${P.r ? `(${P.r.join(", ")})` : bowRight(id, P)} | ${P.l ? `(${P.l.join(", ")})` : P.g !== undefined ? `on shaft at u = ${P.g}` : "free"} | ${o.yaw} / ${o.pitch} / ${o.roll} |`,
    );
  }
function bowRight(id, P) {
  return P.draw === undefined ? "free" : `at the string, ${P.draw} radii back`;
}
L.push("");
L.push(
  "Two-handed items (spear, hammer, scythe, staff, bows) take both hands, so there is no offhand with them; daggers hold one in each hand. Wand and sword accept shield or focus. Tall and heavy move the anchors, the item is not rescaled (a heavy figure holds the same sword).",
);
L.push("");
L.push("## Edge cases");
L.push("");
L.push(
  "- **Mirrored headings.** `bakedFrame` mirrors 7 of 16 headings. A mirrored figure would put the sword in the other hand, so the held layer is **not mirrored**: it is baked for all 16 headings with the item in the right hand, and the figure's arm slices (which carry the grip) are baked unmirrored as well. Only the arm-less body keeps its 9 baked + 7 mirrored frames.",
);
L.push(
  "- **Cape and body.** The item is drawn with the same depth rule as any slice: items and arms nearer the camera than the body's centre go after the body slices of that lift, the others before. The sheets show the sword on the cape side (heading away) and on the front (toward camera).",
);
L.push(
  "- **Knocked down (#4286).** The item drops: lying flat at the hand's ground point (`dropped` cell of the items sheet), no arm and no pose. It keeps its team accent so a dropped weapon is still attributable.",
);
L.push(
  "- **Reduced motion.** The carry pose, plus the strike frame when an attack lands (the strike is gameplay information); wind-up and follow-through are skipped.",
);
L.push(
  "- **Two-handed with an offhand slot.** A staff, hammer or bow ignores the offhand; the Options screen needs no change.",
);
L.push("");
L.push("## Renderer proposal");
L.push("");
const frames = keyframes * 16;
const px = 32;
const kb = (frames * px * px * 4) / 1024;
L.push(
  "**Option A: bake the weapon into the figure atlas.** Every figure frame (outfit × height × build × heading × leg pose) multiplies by the weapon combos: 14 weapons × (none, shield, focus where legal) and 3–6 key frames each: roughly ×70 on a figure atlas that is already the #4289 bake cost. Not viable.",
);
L.push("");
L.push(
  "**Option B (recommended): a separate small held atlas, drawn at the hand anchor each frame.** The figure atlas gains only **arm variants** (4 arm-pose classes: carry, raised, forward, overhead/sweep, each 16 headings unmirrored: the arm slice set is the small part of a figure), and the weapon is its own sprite:",
);
L.push("");
L.push(
  `- key frames in the study: ${keyframes} item poses, ${keyframes} × 16 headings = **${frames} weapon frames** for the whole catalogue, each a small ${px} × ${px} px sprite (the longest item, a spear at zoom 1, spans about 30 px): ${((frames * px * px) / 1e6).toFixed(2)} MP, **${kb.toFixed(0)} KB RGBA raw**, a single 1024 × 1024 atlas;`,
);
L.push(
  "- baked **lazily per match roster**: an 8 v 8 match with up to 16 distinct items (the worst case) bakes at most the items in play, ~4 key frames × 16 headings each, so at most **" +
    16 * 4 * 16 +
    " frames**; the common case (a handful of items) is a few hundred;",
);
L.push(
  `- cost per frame: slicing the prisms measured **${(geoMs / keyframes).toFixed(2)} ms per key frame** for all headings' geometry (headings only rotate the same slices), ~${polyPerFrame.toFixed(0)} polygons per frame; the raster step is a 2D canvas fill of those polygons, estimated at about 0.02 ms per polygon, so **about ${(geoMs / keyframes + polyPerFrame * 0.02).toFixed(2)} ms per key frame, ${((geoMs / keyframes + polyPerFrame * 0.02) * 16 * 4 * 16).toFixed(0)} ms for the full worst-case roster**, spread across frames (the #4289 fix: bake off the main thread or chunked, never in the splash). This is an estimate: the raster number must be measured in the implementation card;`,
);
L.push(
  "- the item's yaw, pitch and roll come from `weapon-pose.ts` timing as today: it picks the nearest of the key frames and blends the hand anchor between them (the anchor is a number, so the blend is free); the item itself is only ever one of the baked frames, never rotated with a 2D transform, because a rotated stack reads flat.",
);
L.push("");
L.push(
  "The study's own draw cost (this script) is a different thing: 2D SVG, not the game's canvas.",
);
L.push("");
L.push("## Rules the set keeps");
L.push("");
L.push(
  "- A weapon never outshines the body, its team colour or a zone edge: its metals sit below the body in brightness and carry no outline brighter than `#08080a`.",
);
L.push(
  "- No GW1 names, no copy of GW1's look: every shape is a plain geometric original (wedge axe head, slab hammer, hooked blade).",
);
L.push(
  "- Fully 2.5D and lit: no flat stickers; the dark-to-lit ramp over the item's own height is the lighting (the ambient and torch grade still applies on top at draw time, as for the figure).",
);
L.push("");
writeFileSync("docs/art/weapon-stack-study.md", L.join("\n") + "\n");
console.log(
  "keyframes",
  keyframes,
  "frames",
  frames,
  "geo ms/frame",
  (geoMs / keyframes).toFixed(3),
);
