// #4905, third round: three Dervishes drawn in the game's own view. The operator
// found round 2 (side-on chibi drawings) in the wrong perspective: VibeWars is
// 2.5D, a stacked figure seen from a camera 55 degrees over the ground. Every
// figure here is a stack of slices placed by the stacker's exact projection
// (STACK_STEP, STACK_SQUASH, bucketFacing from sprite-stack.ts): forward is +x,
// the figure's right is +y, a slice at lift L rises L * STACK_STEP radii, depth is
// squashed by STACK_SQUASH. What this adds over the atlas bake, as a proposal:
// each slice is lit across its width from the north-west sun (visual-style §3,
// directionDeg 315), the outline is the silhouette's only (1 px), and slices are
// any polygon, not only ellipses. Code only, no Pixellab, nothing under apps/.
//
//   node scripts/assets/4905-dervish-stack3.mjs [preview]
//
// Writes docs/art/4905-dervish-stack3-sheet.png (per option an ally and a foe
// row, the 9 baked headings), -big.png (headings 4, 6, 8, 12 at 3x), -match.png
// (bake size on two map floors, 2x, next to the current Warrior and Dervish) and
// -small.png (a 16 px body, 4x point). `preview` writes only /tmp/4905-s3.png.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import "./ts-resolve.mjs";

const {
  STACK_BAKED_HEADINGS,
  STACK_CONTRAST,
  STACK_OUTLINE,
  STACK_SQUASH,
  STACK_STEP,
  bucketFacing,
} = await import("../../apps/web/src/render/sprite-stack.ts");

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const dir = join(art, "4905-dervish-code");
mkdirSync(dir, { recursive: true });

/** @typedef {{ x: number, y: number }} Pt */
/** @typedef {"ally" | "foe"} Team */
/** @typedef {"sunspear" | "veiled" | "reaper"} Option */
/** @typedef {"team" | "teamDark" | "teamLight" | "cloth" | "clothDark" | "skin" | "gold" | "steel" | "wood" | "rope" | "visor" | "bone" | "boot"} Tone */
/** @typedef {{ parts: Pt[][], tone: Tone, lift: number, light: number, alpha: number }} Slice */

const W = 56;
const H = 88;
const FEET_Y = 80;
/** The bake's body radius, as in the first round (14 units at 1.5x). */
const R = 21;
/**
 * The figures are drawn in roomier units than the game's slices (hem 1.0, head
 * 36 lifts up); these bring them to the current figure's size, 34x56 at R: a
 * Dervish a little taller and slimmer than the Warrior.
 */
const XY = 0.68;
const UP = 0.74;
const hex = (/** @type {number} */ n) => `#${n.toString(16).padStart(6, "0")}`;
const INK = hex(STACK_OUTLINE);
const f2 = (/** @type {number} */ n) => n.toFixed(2);
const s = (/** @type {number} */ n) => String(n);

/** @type {Record<Team, Record<Tone, string>>} */
const TONES = {
  ally: {
    team: "#59c2ff",
    teamDark: "#2a6f9e",
    teamLight: "#bfe9ff",
    cloth: "#6b4528",
    clothDark: "#3a2416",
    skin: "#c9a88c",
    gold: "#d9b24e",
    steel: "#b4bcc6",
    wood: "#5a3a24",
    rope: "#8a6a3a",
    visor: "#0c0c10",
    bone: "#d8d0b8",
    boot: "#1c1a1a",
  },
  foe: {
    team: "#ff7b72",
    teamDark: "#9e3f3a",
    teamLight: "#ffc9c2",
    cloth: "#6b4528",
    clothDark: "#3a2416",
    skin: "#c9a88c",
    gold: "#d9b24e",
    steel: "#b4bcc6",
    wood: "#5a3a24",
    rope: "#8a6a3a",
    visor: "#0c0c10",
    bone: "#d8d0b8",
    boot: "#1c1a1a",
  },
};

// ---- shapes, in body radii -------------------------------------------------

/**
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} [n]
 * @returns {Pt[]}
 */
function ellipse(cx, cy, rx, ry, n = 20) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
}

/**
 * An ellipse whose rim goes in and out `lobes` times by `depth`: pleats, or a
 * ragged hem when `sharp`.
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} lobes
 * @param {number} depth
 * @param {boolean} [sharp]
 * @param {number} [phase]
 * @returns {Pt[]}
 */
function pleated(cx, cy, rx, ry, lobes, depth, sharp = false, phase = 0) {
  const n = lobes * (sharp ? 2 : 6);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const w = Math.cos(a * lobes + phase);
    const k = 1 + depth * (sharp ? (i % 2 === 0 ? 1 : -1) : w);
    return { x: cx + rx * k * Math.cos(a), y: cy + ry * k * Math.sin(a) };
  });
}

/**
 * A drop: an ellipse drawn out to a point `tail` behind it (-x), a hood seen from above.
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} tail
 * @returns {Pt[]}
 */
function drop(cx, cy, rx, ry, tail) {
  const n = 24;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const back = Math.max(0, -Math.cos(a));
    const k = 1 + (tail / rx) * back ** 3;
    return { x: cx + rx * k * Math.cos(a), y: cy + ry * Math.sin(a) * (1 - 0.35 * back ** 2) };
  });
}

/**
 * A crescent round `cx`,`cy`: outer radius `ro`, `thick` at its middle, from angle `a0` to `a1`.
 * @param {number} cx
 * @param {number} cy
 * @param {number} ro
 * @param {number} thick
 * @param {number} a0
 * @param {number} a1
 * @returns {Pt[]}
 */
function crescent(cx, cy, ro, thick, a0, a1) {
  const n = 16;
  /** @type {Pt[]} */
  const outer = [];
  /** @type {Pt[]} */
  const inner = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + (a1 - a0) * t;
    const th = thick * Math.sin(Math.PI * t) ** 0.7;
    outer.push({ x: cx + ro * Math.cos(a), y: cy + ro * Math.sin(a) });
    inner.push({ x: cx + (ro - th) * Math.cos(a), y: cy + (ro - th) * Math.sin(a) });
  }
  return [...outer, ...inner.reverse()];
}

/**
 * A bar from `a` to `b`, `w` wide, with round ends.
 * @param {Pt} a
 * @param {Pt} b
 * @param {number} w
 * @returns {Pt[]}
 */
function bar(a, b, w) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w * 0.5;
  const ny = (dx / l) * w * 0.5;
  const cap = (/** @type {Pt} */ c, /** @type {number} */ from) =>
    Array.from({ length: 6 }, (_, i) => {
      const t = from + (i / 5) * Math.PI;
      return { x: c.x + Math.cos(t) * w * 0.5, y: c.y + Math.sin(t) * w * 0.5 };
    });
  const ang = Math.atan2(ny, nx);
  return [...cap(b, ang - Math.PI), ...cap(a, ang)];
}

/** @param {number} a @param {number} b @param {number} t */
const mix = (a, b, t) => a + (b - a) * t;

// ---- the stack ---------------------------------------------------------------

class Fig {
  /** @type {Slice[]} */
  slices = [];
  top = 0;
  /**
   * @param {Pt[][] | Pt[]} parts
   * @param {Tone} tone
   * @param {number} lift
   * @param {{ light?: number, alpha?: number }} [o]
   */
  put(parts, tone, lift, o = {}) {
    const p = /** @type {Pt[][]} */ (Array.isArray(parts[0]) ? parts : [parts]);
    this.slices.push({ parts: p, tone, lift, light: o.light ?? 1, alpha: o.alpha ?? 1 });
    this.top = Math.max(this.top, lift);
  }
  /**
   * A column of slices from lift `a` to `b`: `shape(t, lift)` at t 0..1.
   * @param {number} a
   * @param {number} b
   * @param {Tone} tone
   * @param {(t: number, lift: number) => Pt[] | Pt[][]} shape
   * @param {(t: number) => number} [light]
   */
  col(a, b, tone, shape, light) {
    for (let l = a; l <= b; l++) {
      const t = b === a ? 1 : (l - a) / (b - a);
      this.put(shape(t, l), tone, l, { light: light ? light(t) : 1 });
    }
  }
}

/**
 * The game's placing (`placeSlices`): turned to `facing`, lifted, depth squashed.
 * @param {Slice[]} slices
 * @param {number} facing
 * @returns {{ points: Pt[], tone: Tone, light: number, alpha: number, lift: number }[]}
 */
function place(slices, facing) {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const top = Math.max(...slices.map((sl) => sl.lift));
  return [...slices]
    .sort((a, b) => a.lift - b.lift)
    .flatMap((sl) => {
      const lift = (sl.lift + 1) * STACK_STEP * R * UP;
      // Feet dark, cap full, as the bake does, then the slice's own light.
      const light = (0.55 + 0.5 * (sl.lift / top)) * sl.light;
      return sl.parts.map((part) => ({
        points: part.map((p) => ({
          x: (p.x * cos - p.y * sin) * R * XY,
          y: (p.x * sin + p.y * cos) * R * STACK_SQUASH * XY - lift,
        })),
        tone: sl.tone,
        light,
        alpha: sl.alpha,
        lift: sl.lift,
      }));
    });
}

/** `colour` lit to `light` the bake's way (`lit`), times `k`. */
function shade(/** @type {string} */ colour, /** @type {number} */ light, /** @type {number} */ k) {
  const m = (1 - STACK_CONTRAST * (1 - Math.min(light, 1)) + Math.max(0, light - 1)) * k;
  const c = parseInt(colour.slice(1), 16);
  const ch = (/** @type {number} */ v) =>
    Math.max(0, Math.min(255, Math.round(v * m)))
      .toString(16)
      .padStart(2, "0");
  return `#${ch(c >> 16)}${ch((c >> 8) & 255)}${ch(c & 255)}`;
}

/** Gradient ids used, so defs hold only those. @type {Map<string, string>} */
const grads = new Map();

/**
 * The fill of a slice: its tone at its light, bright on the sun's side (left) and
 * dark on the far side, across the slice's own width.
 * @param {Team} team
 * @param {Tone} tone
 * @param {number} light
 */
function fill(team, tone, light) {
  const q = Math.round(light * 20) / 20;
  const id = `g-${team}-${tone}-${s(Math.round(q * 100))}`;
  if (!grads.has(id)) {
    const c = TONES[team][tone];
    grads.set(
      id,
      `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="${shade(c, q, 1.18)}"/>` +
        `<stop offset="0.45" stop-color="${shade(c, q, 1)}"/>` +
        `<stop offset="1" stop-color="${shade(c, q, 0.68)}"/>` +
        `</linearGradient>`,
    );
  }
  return `url(#${id})`;
}

const pathOf = (/** @type {Pt[]} */ pts) =>
  `M${pts.map((p) => `${f2(p.x)} ${f2(p.y)}`).join("L")}Z`;

/**
 * One frame: the silhouette's 1 px outline, then every slice bottom to top.
 * @param {Fig} fig
 * @param {Team} team
 * @param {number} bucket
 * @param {number} ox
 * @param {number} oy
 */
function frame(fig, team, bucket, ox, oy) {
  const layers = place(fig.slices, bucketFacing(bucket));
  const all = layers.map((l) => pathOf(l.points)).join("");
  return (
    `<g transform="translate(${f2(ox + W / 2)} ${f2(oy + FEET_Y)})">` +
    `<path d="${all}" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    layers
      .map(
        (l) =>
          `<path d="${pathOf(l.points)}" fill="${fill(team, l.tone, l.light)}"${l.alpha < 1 ? ` fill-opacity="${f2(l.alpha)}"` : ""}/>`,
      )
      .join("") +
    `</g>`
  );
}

// ---- shared pieces -----------------------------------------------------------

/** Two boots, toes forward. @param {Fig} f */
function boots(f) {
  f.col(0, 1, "boot", () => [
    ellipse(0.12, -0.26, 0.3, 0.17, 10),
    ellipse(0.12, 0.26, 0.3, 0.17, 10),
  ]);
}

/**
 * A scythe: a shaft from `foot` (at lift `a`) to `head` (at lift `b`), a rope grip
 * round its middle, a gold ferrule, and a horizontal crescent blade on top: its heel
 * at the shaft, its arc centred `back` radians round from the shaft (in the ground
 * plane) and curling on by `turn` radians (sign gives the way round).
 * @param {Fig} f
 * @param {Pt} foot
 * @param {number} a
 * @param {Pt} head
 * @param {number} b
 * @param {number} back
 * @param {number} turn
 * @param {number} [size]
 */
function scythe(f, foot, a, head, b, back, turn, size = 0.62) {
  const at = (/** @type {number} */ t) => ({
    x: mix(foot.x, head.x, t),
    y: mix(foot.y, head.y, t),
  });
  f.col(
    a,
    b,
    "wood",
    (t) => ellipse(at(t).x, at(t).y, 0.075, 0.075, 8),
    (t) => 0.9 + 0.3 * t,
  );
  const g0 = a + Math.round((b - a) * 0.3);
  f.col(g0, g0 + 3, "rope", (t) => {
    const p = at((g0 + t * 3 - a) / (b - a));
    return ellipse(p.x, p.y, 0.1, 0.1, 8);
  });
  f.put(ellipse(head.x, head.y, 0.11, 0.11, 8), "gold", b + 1, { light: 1.1 });
  const ro = size;
  const cx = head.x + Math.cos(back) * ro * 0.97;
  const cy = head.y + Math.sin(back) * ro * 0.97;
  const a0 = back + Math.PI;
  const a1 = a0 + turn;
  f.put(crescent(cx, cy, ro, ro * 0.3, a0, a1), "steel", b + 2, { light: 1.05 });
  f.put(
    crescent(
      cx,
      cy,
      ro * 0.985,
      ro * 0.24,
      a0 + 0.05 * Math.sign(turn),
      a1 - 0.08 * Math.sign(turn),
    ),
    "steel",
    b + 3,
    { light: 1.3 },
  );
}

/** Two dark eyes on a face at `x` forward, lift `l`. @param {Fig} f */
function eyes(
  f,
  /** @type {number} */ x,
  /** @type {number} */ l,
  /** @type {Tone} */ tone = "visor",
) {
  f.put([ellipse(x, -0.14, 0.055, 0.045, 6), ellipse(x, 0.14, 0.055, 0.045, 6)], tone, l, {
    light: tone === "visor" ? 1 : 1.6,
  });
}

/**
 * A hood over `n` lifts from `l0`: a sphere of radius `r0` (round, not a cone), its
 * top drawn back into a small peak, open on a lit face (or a black hollow) between
 * `o0` and `o1` of its height. The face slices sit forward inside the horseshoe.
 * @param {Fig} f
 * @param {number} l0
 * @param {number} n
 * @param {number} r0
 * @param {Tone} tone
 * @param {Tone} face
 * @param {number} [o0]
 * @param {number} [o1]
 */
function hood(f, l0, n, r0, tone, face, o0 = 0.28, o1 = 0.68) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const l = l0 + i;
    const r = Math.max(0.1, r0 * Math.sqrt(Math.max(0, 1 - (2 * t - 1.05) ** 2)));
    const cx = -0.06 - 0.16 * t * t;
    const tail = 0.12 + 0.2 * t;
    const light = 0.98 + 0.25 * t * t;
    if (t >= o0 && t <= o1) {
      f.put(crescent(cx, 0, r, r * 0.5, 0.9, Math.PI * 2 - 0.9), tone, l, { light });
      f.put(drop(cx - 0.1, 0, r * 0.7, r * 0.74, tail), tone, l, { light });
      f.put(ellipse(cx + 0.08, 0, r * 0.68, r * 0.68), face, l, {
        light: face === "visor" ? 1 : 1.04,
      });
    } else {
      f.put(drop(cx, 0, r, r, tail), tone, l, { light });
    }
  }
}

// ---- A: Sunspear ---------------------------------------------------------------
// GW1's Elonian Dervish: bare arms, a hood open on a lit face, a robe with a gold
// hem that trails behind, a gold sash from the right hip to the left shoulder, and
// a tall scythe upright in the right hand, its blade curling back over the head.

function sunspear() {
  const f = new Fig();
  boots(f);
  f.col(
    2,
    3,
    "gold",
    (t, l) =>
      pleated(-0.26 + 0.03 * (l - 2), 0, 1.0 - 0.02 * (l - 2), 0.86 - 0.02 * (l - 2), 10, 0.05),
    () => 1.05,
  );
  f.col(
    4,
    12,
    "team",
    (t) =>
      pleated(
        mix(-0.2, 0.02, t),
        0,
        mix(0.95, 0.56, t),
        mix(0.82, 0.54, t),
        10,
        mix(0.05, 0.02, t),
      ),
    (t) => 0.78 + 0.25 * t,
  );
  f.put(ellipse(0.02, 0, 0.52, 0.5), "clothDark", 13);
  f.put(ellipse(0.49, 0, 0.08, 0.11, 8), "gold", 13, { light: 1.2 });
  const torso = (/** @type {number} */ t) => ({ rx: mix(0.48, 0.6, t), ry: mix(0.46, 0.68, t) });
  f.col(
    14,
    20,
    "team",
    (t) => ellipse(0.02 * (1 - t), 0, torso(t).rx, torso(t).ry),
    (t) => 0.95 + 0.08 * t,
  );
  for (let l = 14; l <= 20; l += 0.5) {
    const t = (l - 14) / 6;
    const y = mix(0.4, -0.4, t);
    const { rx, ry } = torso(t);
    const x = rx * Math.sqrt(Math.max(0.02, 1 - (y / ry) ** 2));
    f.put(ellipse(x * 0.84, y, 0.17, 0.15, 10), "gold", l, { light: 1 + 0.08 * t });
  }
  f.put(ellipse(0, 0, 0.6, 0.8), "team", 21, { light: 1.1 });
  f.put(ellipse(0, 0, 0.4, 0.4), "gold", 21.5, { light: 1.15 });
  f.put(ellipse(0, 0, 0.27, 0.27), "team", 21.5, { light: 1.1 });
  f.col(
    13,
    20,
    "skin",
    (t) =>
      ellipse(mix(0.38, 0.06, t), mix(0.86, 0.74, t), mix(0.15, 0.19, t), mix(0.15, 0.19, t), 10),
    (t) => 0.95 + 0.1 * t,
  );
  f.col(
    12,
    20,
    "skin",
    (t) =>
      ellipse(mix(0.28, 0.02, t), mix(-0.78, -0.74, t), mix(0.15, 0.19, t), mix(0.15, 0.19, t), 10),
    (t) => 0.95 + 0.1 * t,
  );
  f.put(ellipse(0.42, 0.88, 0.18, 0.17, 10), "skin", 12, { light: 1.05 });
  f.put(ellipse(0.3, -0.78, 0.18, 0.17, 10), "skin", 11, { light: 1.05 });
  f.put(ellipse(0, 0, 0.23, 0.23), "skin", 22);
  hood(f, 23, 13, 0.56, "cloth", "skin");
  eyes(f, 0.34, 29);
  f.put(ellipse(-0.14, 0, 0.17, 0.17, 8), "gold", 35, { light: 1.25 });
  scythe(f, { x: 0.45, y: 0.95 }, 3, { x: 0.45, y: 0.92 }, 40, Math.PI, -2.5, 0.6);
  return f;
}

// ---- B: Veiled ---------------------------------------------------------------
// A wind-wrapped Dervish: a tight dark team wrap under a wide team-coloured mantle
// whose points show the way it faces, a face veil under a round hood, steel
// bracers, and the scythe slung across the back, its blade over the left shoulder.

function veiled() {
  const f = new Fig();
  boots(f);
  f.col(
    2,
    2,
    "gold",
    () => pleated(-0.1, 0, 0.84, 0.78, 8, 0.04),
    () => 1.05,
  );
  f.col(
    3,
    12,
    "teamDark",
    (t) => pleated(mix(-0.08, 0.02, t), 0, mix(0.82, 0.5, t), mix(0.76, 0.48, t), 8, 0.04),
    (t) => 0.85 + 0.25 * t,
  );
  f.put(ellipse(0.02, 0, 0.52, 0.5), "rope", 13, { light: 1.05 });
  f.put(ellipse(0.49, 0, 0.08, 0.11, 8), "gold", 13, { light: 1.2 });
  f.col(
    14,
    19,
    "teamDark",
    (t) => ellipse(0, 0, mix(0.5, 0.58, t), mix(0.48, 0.62, t)),
    (t) => 0.95 + 0.1 * t,
  );
  f.col(12, 19, "clothDark", (t) => [
    ellipse(mix(0.22, 0.02, t), mix(0.74, 0.7, t), 0.17, 0.17, 10),
    ellipse(mix(0.22, 0.02, t), mix(-0.74, -0.7, t), 0.17, 0.17, 10),
  ]);
  f.col(
    13,
    15,
    "steel",
    (t) => [
      ellipse(mix(0.2, 0.16, t), 0.74, 0.2, 0.2, 10),
      ellipse(mix(0.2, 0.16, t), -0.74, 0.2, 0.2, 10),
    ],
    () => 1.05,
  );
  f.put([ellipse(0.26, 0.76, 0.17, 0.16, 10), ellipse(0.26, -0.76, 0.17, 0.16, 10)], "skin", 11, {
    light: 1.05,
  });
  const diamond = (/** @type {number} */ fx, /** @type {number} */ sy, /** @type {number} */ k) => [
    { x: fx * k, y: 0 },
    { x: 0.35 * k, y: -0.55 * sy * k },
    { x: -0.2 * k, y: -0.72 * sy * k },
    { x: -0.62 * k, y: -0.3 * sy * k },
    { x: -0.7 * k, y: 0 },
    { x: -0.62 * k, y: 0.3 * sy * k },
    { x: -0.2 * k, y: 0.72 * sy * k },
    { x: 0.35 * k, y: 0.55 * sy * k },
  ];
  f.put(diamond(1.15, 1.3, 1.04), "gold", 20, { light: 1.1 });
  f.col(
    20,
    22,
    "team",
    (t) => diamond(1.15, 1.3, mix(1, 0.8, t)),
    (t) => 1.05 + 0.1 * t,
  );
  f.put(ellipse(0, 0, 0.3, 0.3), "clothDark", 22.5);
  f.col(23, 24, "clothDark", () => ellipse(0.04, 0, 0.4, 0.4));
  f.put(ellipse(0.06, 0, 0.38, 0.38), "skin", 25, { light: 1.04 });
  eyes(f, 0.36, 25.5);
  f.put(ellipse(0.02, 0, 0.44, 0.44), "gold", 26.5, { light: 1.15 });
  hood(f, 26, 12, 0.5, "cloth", "skin", 2, 2);
  scythe(f, { x: -0.3, y: 0.9 }, 6, { x: -0.1, y: -0.85 }, 34, Math.PI + 0.9, -2.4, 0.58);
  return f;
}

// ---- C: Reaper ---------------------------------------------------------------
// The grim one (visual-style §1): a tattered team-coloured robe dark at its hem, a
// chain belt with a bone clasp, a spiked steel pauldron on the left shoulder, a
// deep hood with a black hollow and two team-lit eyes, and a great scythe held low
// in both hands across the front, its blade sweeping forward on the right.

function reaper() {
  const f = new Fig();
  boots(f);
  f.col(
    2,
    12,
    "team",
    (t, l) =>
      pleated(
        mix(-0.2, 0.02, t),
        0,
        mix(1.0, 0.54, t),
        mix(0.9, 0.52, t),
        9,
        mix(0.16, 0.05, t),
        true,
        l * 0.35,
      ),
    (t) => 0.5 + 0.55 * t,
  );
  f.put(ellipse(0.02, 0, 0.56, 0.54), "steel", 13, { light: 0.9 });
  f.put(ellipse(0.5, 0, 0.1, 0.12, 8), "bone", 13, { light: 1.2 });
  const torso = (/** @type {number} */ t) => ({ rx: mix(0.52, 0.62, t), ry: mix(0.5, 0.68, t) });
  f.col(
    14,
    20,
    "team",
    (t) => ellipse(0.02 * (1 - t), 0, torso(t).rx, torso(t).ry),
    (t) => 0.92 + 0.1 * t,
  );
  for (let l = 14; l <= 20; l += 0.5) {
    const t = (l - 14) / 6;
    const y = mix(0.36, -0.36, t);
    const { rx, ry } = torso(t);
    const x = rx * Math.sqrt(Math.max(0.02, 1 - (y / ry) ** 2));
    f.put(
      [ellipse(x * 0.86, y, 0.13, 0.12, 8), ellipse(x * 0.86, -y, 0.13, 0.12, 8)],
      "clothDark",
      l,
    );
  }
  f.col(15, 20, "clothDark", (t) => [
    ellipse(mix(0.5, 0.08, t), mix(0.4, 0.7, t), 0.19, 0.19, 10),
    ellipse(mix(0.5, 0.08, t), mix(-0.4, -0.7, t), 0.19, 0.19, 10),
  ]);
  f.put([ellipse(0.56, 0.4, 0.17, 0.16, 10), ellipse(0.56, -0.4, 0.17, 0.16, 10)], "skin", 15, {
    light: 1,
  });
  f.put(ellipse(0, 0, 0.56, 0.78), "team", 21, { light: 1.08 });
  f.col(
    21,
    23,
    "steel",
    (t) => [
      ellipse(0, -0.6, mix(0.34, 0.26, t), mix(0.3, 0.22, t), 10),
      ...(t < 0.5
        ? [
            [
              { x: 0.1, y: -0.78 },
              { x: -0.1, y: -0.78 },
              { x: 0, y: -1.15 },
            ],
          ]
        : []),
    ],
    (t) => 1.05 + 0.1 * t,
  );
  f.put(ellipse(0, 0, 0.3, 0.3), "clothDark", 21.5);
  f.put(drop(-0.04, 0, 0.6, 0.58, 0.22), "team", 22, { light: 1.1 });
  hood(f, 22, 14, 0.6, "clothDark", "visor", 0.3, 0.62);
  eyes(f, 0.36, 28, "teamLight");
  f.put(bar({ x: 0.56, y: -1.0 }, { x: 0.56, y: 1.05 }, 0.15), "wood", 14, { light: 1 });
  f.put(bar({ x: 0.56, y: -0.2 }, { x: 0.56, y: 0.2 }, 0.19), "rope", 14, { light: 1 });
  f.put(ellipse(0.56, 1.05, 0.11, 0.11, 8), "gold", 15, { light: 1.1 });
  f.put(crescent(1.1, 0.5, 0.72, 0.24, 1.0, 3.3), "steel", 15, { light: 1.05 });
  f.put(crescent(1.1, 0.5, 0.705, 0.2, 1.05, 3.25), "steel", 16, { light: 1.3 });
  return f;
}

/** @type {Record<Option, Fig>} */
const FIGS = { sunspear: sunspear(), veiled: veiled(), reaper: reaper() };
/** @type {readonly Option[]} */
const OPTIONS = ["sunspear", "veiled", "reaper"];
/** @type {readonly Team[]} */
const TEAMS = ["ally", "foe"];

// ---- output --------------------------------------------------------------------

/**
 * @param {string} body
 * @param {number} w
 * @param {number} h
 * @param {string} file
 * @param {number} [zoom]
 */
function png(body, w, h, file, zoom = 1) {
  const t = join(dir, "_t.svg");
  writeFileSync(
    t,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s(w)}" height="${s(h)}" viewBox="0 0 ${s(w)} ${s(h)}"><defs>${[...grads.values()].join("")}</defs>${body}</svg>`,
  );
  const r = spawnSync("inkscape", [
    t,
    "-o",
    file,
    "-w",
    s(Math.round(w * zoom)),
    "--export-background-opacity=0",
  ]);
  if (r.status !== 0) throw new Error(String(r.stderr));
}

/** @param {string[]} args */
function magick(...args) {
  const r = spawnSync("magick", args);
  if (r.status !== 0) throw new Error(String(r.stderr));
}

const BIG = [4, 6, 8, 12];

if (process.argv.includes("preview")) {
  let body = "";
  OPTIONS.forEach((o, row) => {
    BIG.forEach((b, i) => {
      body += frame(FIGS[o], "ally", b, i * W, row * H);
      body += frame(FIGS[o], "foe", b, (BIG.length + i) * W, row * H);
    });
  });
  png(body, W * BIG.length * 2, H * OPTIONS.length, "/tmp/4905-s3.png", 3);
  process.exit(0);
}

// Sheet: per option, an ally row and a foe row over the 9 baked headings.
const cols = STACK_BAKED_HEADINGS.length;
let sheet = "";
OPTIONS.forEach((o, i) => {
  TEAMS.forEach((team, j) => {
    STACK_BAKED_HEADINGS.forEach((b, k) => {
      sheet += frame(FIGS[o], team, b, k * W, (i * 2 + j) * H);
    });
  });
});
png(sheet, W * cols, H * OPTIONS.length * 2, join(art, "4905-dervish-stack3-sheet.png"));

// Big: headings 4, 6, 8, 12, ally then foe, at 3x.
let big = "";
OPTIONS.forEach((o, row) => {
  BIG.forEach((b, i) => {
    big += frame(FIGS[o], "ally", b, i * W, row * H);
    big += frame(FIGS[o], "foe", b, (BIG.length + i) * W, row * H);
  });
});
png(big, W * BIG.length * 2, H * OPTIONS.length, join(art, "4905-dervish-stack3-big.png"), 3);

// Single frames at heading 6, bake size, for the match.
for (const o of OPTIONS)
  for (const team of TEAMS)
    png(frame(FIGS[o], team, 6, 0, 0), W, H, join(dir, `${o}-${team}-6.png`));

// Match: two map floors (pale hall, dark undercroft), the current Warrior and
// Dervish first, then A, B, C ally and A, B, C foe, each with the ground shadow
// the game draws under a body, at 2x.
const SHADOW = (/** @type {number} */ x, /** @type {number} */ y) =>
  `<ellipse cx="${s(x)}" cy="${s(y)}" rx="${f2(R * 0.8)}" ry="${f2(R * 0.8 * STACK_SQUASH)}" fill="#000" fill-opacity="0.5"/>`;
const spots = [
  ["warrior-ally-6.png", 2],
  ["current-ally-6.png", 46],
  ["sunspear-ally-6.png", 100],
  ["veiled-ally-6.png", 158],
  ["reaper-ally-6.png", 216],
  ["sunspear-foe-6.png", 284],
  ["veiled-foe-6.png", 342],
  ["reaper-foe-6.png", 400],
];
const shadows = join(dir, "_shadows.png");
png(spots.map(([, x]) => SHADOW(Number(x) + W / 2, 14 + FEET_Y)).join(""), 460, 110, shadows);
const floors = [
  ["texture-pack-maps-z1.png", "460x110+620+280"],
  ["3444-hollow-deep-layer-1-chamber.png", "460x110+170+70"],
];
const rows = floors.map(([file, crop], i) => {
  const out = join(dir, `_floor${s(i)}.png`);
  magick(join(art, file), "-crop", crop, "+repage", out);
  const placed = spots.flatMap(([f, x]) => [
    join(dir, f),
    "-geometry",
    `+${s(x)}+14`,
    "-composite",
  ]);
  magick(out, shadows, "-geometry", "+0+0", "-composite", ...placed, out);
  return out;
});
magick(
  ...rows,
  "-append",
  "-filter",
  "point",
  "-resize",
  "200%",
  "PNG32:" + join(art, "4905-dervish-stack3-match.png"),
);

// Small: a 16 px body (visual-style §4), the current Dervish and the three, 4x point.
const smallSpots = [
  "current-ally-6.png",
  ...OPTIONS.map((o) => `${o}-ally-6.png`),
  "current-foe-6.png",
  ...OPTIONS.map((o) => `${o}-foe-6.png`),
];
const smallArgs = smallSpots.flatMap((f, i) => [
  "(",
  join(dir, f),
  "-filter",
  "Lanczos",
  "-resize",
  `${s(Math.round((16 / 42) * 100))}%`,
  ")",
  "-geometry",
  `+${s(4 + i * 26)}+4`,
  "-composite",
]);
magick(
  "-size",
  "216x44",
  "xc:#3b3a36",
  ...smallArgs,
  "-filter",
  "point",
  "-resize",
  "400%",
  "PNG32:" + join(art, "4905-dervish-stack3-small.png"),
);

for (const f of ["_t.svg", "_shadows.png", "_floor0.png", "_floor1.png"])
  spawnSync("rm", ["-f", join(dir, f)]);
for (const f of ["sheet", "big", "match", "small"]) {
  const file = join(art, `4905-dervish-stack3-${f}.png`);
  magick(file, "-strip", "-dither", "None", "-colors", "255", "PNG8:" + file);
}
console.log("done");
