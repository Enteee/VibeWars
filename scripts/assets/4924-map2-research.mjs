#!/usr/bin/env node
/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4924 (epic #4915 Map Rendering 2.0, Phase 1 visual research):
// Jungle Ruins' seven key elements in authored vector form (Bézier and
// irregular closed paths, layered fills, clip-path edge shading), at the
// default camera's scale and lit from 315° (docs/art/visual-style.md).
//
// Usage: node scripts/assets/4924-map2-research.mjs <out-dir> [--shots <dir>]
//   <out-dir>      where the pngs go (docs/art/map-2, beside research.md)
//   --shots <dir>  a `map-shot.mjs jungle-ruins <dir>` run: today's rendering
//                  of each element is cropped from its grid cells. Without it
//                  the compare image shows a placeholder in that column.
// Needs inkscape (svg -> png) and imagemagick (crops, colour squeeze).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { shots: { type: "string" } },
});
const out = positionals[0] ?? "docs/art/map-2";
mkdirSync(out, { recursive: true });

/** Px per world unit at the default camera: a 1280×720 view 640 units high (camera-rig.ts). */
const PX = 720 / 640;
/** One element's panel, world units. */
const PANEL = { w: 196, h: 140 };
/** Map-shot's cell, in world units, and its overlap (map-shot.mjs). */
const CELL = { w: 1280 / PX, h: 720 / PX, overlap: 0.1 };
const MAP = { w: 5400, h: 2800 };

// ---------------------------------------------------------------- colours
/** @type {(c: string) => [number, number, number]} */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** @type {(v: [number, number, number]) => string} */
const hex = (v) =>
  `#${v
    .map((n) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
/** @type {(a: string, b: string, t: number) => string} */
const mix = (a, b, t) => {
  const A = rgb(a),
    B = rgb(b);
  return hex([0, 1, 2].map((i) => A[i] * (1 - t) + B[i] * t));
};
const lit = (/** @type {string} */ c, t = 0.2) => mix(c, "#fff6e0", t);
const shade = (/** @type {string} */ c, t = 0.3) => mix(c, "#080b10", t);

/** The study's jungle palette: visual-style §1 tones, warmed and spread into shades. */
const P = {
  ground: "#232c26",
  groundLit: "#2c3529",
  groundDark: "#1b231f",
  earth: "#5a4a30",
  earthLit: "#6a5a3b",
  earthDark: "#4a3c27",
  plant: "#545a38",
  plantLit: "#6e7644",
  plantDark: "#3b4128",
  moss: "#5c6a36",
  // mossy limestone slabs: four shades, a bed, a chip
  slab: ["#6d7362", "#767c6a", "#636857", "#7c8270"],
  slabWarm: "#787562",
  bed: "#3a3f35",
  slabLit: "#a5a890",
  slabDark: "#4b5044",
  // fieldstone walls (rock 5a5c52 family)
  rock: "#5a5c52",
  rockTop: "#737666",
  rockLit: "#b7b9a4",
  rockFace: "#484a42",
  mortar: "#2c2e28",
  rockDark: "#33352f",
  // water, the same hue on every map
  deep: "#0e2228",
  mid: "#15323a",
  shallow: "#2b545e",
  wet: "#171f1b",
  foam: "#b9d3d6",
  ripple: "#78a4ab",
  shadow: "#080b10",
  friend: "#59c2ff",
  foe: "#ff7b72",
  danger: "#ff8a3d",
  ink: "#0b0f14",
};

// ------------------------------------------------------------------ maths
/** @type {(seed: number) => () => number} */
const rng = (seed) => {
  let r = seed >>> 0;
  return () => {
    r = (r * 1664525 + 1013904223) >>> 0;
    return r / 4294967296;
  };
};
const f = (/** @type {number} */ v) => (Math.round(v * 10) / 10).toString();
/** @typedef {[number, number]} Pt */

/**
 * A closed (or open) Catmull-Rom curve through `pts` as cubic Béziers.
 *
 * @param {Pt[]} pts
 * @param {boolean} [closed]
 */
function smooth(pts, closed = true) {
  const n = pts.length;
  /** @type {(i: number) => Pt} */
  const at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(at(0)[0])} ${f(at(0)[1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1),
      p1 = at(i),
      p2 = at(i + 1),
      p3 = at(i + 2);
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d} Z` : d;
}

/**
 * An irregular closed blob around (cx, cy): an ellipse whose radius wanders by `jit`.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {() => number} R
 * @param {number} [n]
 * @param {number} [jit]
 */
function blob(cx, cy, rx, ry, R, n = 9, jit = 0.3) {
  /** @type {Pt[]} */
  const pts = [];
  const rot = R() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2 + (R() - 0.5) * (Math.PI / n);
    const k = 1 + (R() - 0.5) * 2 * jit;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}

/**
 * A slab: a quad with chiselled corners and one or two nicks per edge, straight segments.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 * @param {number} [jit]
 */
function slabPath(x, y, w, h, R, jit = 1.6) {
  const c = /** @type {Pt[]} */ ([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]).map(
    ([px, py]) => /** @type {Pt} */ ([px + (R() - 0.5) * 2 * jit, py + (R() - 0.5) * 2 * jit]),
  );
  /** @type {Pt[]} */
  const pts = [];
  for (let i = 0; i < 4; i++) {
    const a = c[i],
      b = c[(i + 1) % 4];
    pts.push(a);
    const k = 1 + Math.floor(R() * 2);
    for (let j = 1; j <= k; j++) {
      const t = j / (k + 1);
      const nx = -(b[1] - a[1]),
        ny = b[0] - a[0];
      const L = Math.hypot(nx, ny) || 1;
      const off = (R() - 0.5) * 2 * jit * 0.7;
      pts.push([
        a[0] + (b[0] - a[0]) * t + (nx / L) * off,
        a[1] + (b[1] - a[1]) * t + (ny / L) * off,
      ]);
    }
  }
  return `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L")} Z`;
}

let ids = 0;
const uid = (/** @type {string} */ p) => `${p}${(ids++).toString(36)}`;

/**
 * A filled shape with its NW inner edge lit and its SE inner edge dark: the
 * shape clips two copies of its own outline, each pushed one way.
 *
 * @param {string} d
 * @param {string} fill
 * @param {string} litColor
 * @param {string} darkColor
 * @param {number} [w]  edge width, units
 * @param {string} [extra]  more content drawn inside the clip
 */
function shaded(d, fill, litColor, darkColor, w = 1.2, extra = "") {
  const id = uid("c");
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${extra}<path d="${d}" fill="none" stroke="${litColor}" stroke-width="${f(w * 2)}" transform="translate(${f(w)} ${f(w)})"/><path d="${d}" fill="none" stroke="${darkColor}" stroke-width="${f(w * 2)}" transform="translate(${f(-w)} ${f(-w)})"/></g>`;
}

/**
 * A crack: a wandering polyline, a dark hairline with a faint lit twin SE of it.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} len
 * @param {number} dir  radians
 * @param {() => number} R
 * @param {string} [dark]
 * @param {string} [light]
 */
function crack(x, y, len, dir, R, dark = P.bed, light = P.slabLit) {
  let d = `M${f(x)} ${f(y)}`;
  let px = x,
    py = y,
    a = dir;
  const n = 3 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    a += (R() - 0.5) * 1.1;
    const s = (len / n) * (0.6 + R() * 0.8);
    px += Math.cos(a) * s;
    py += Math.sin(a) * s;
    d += ` L${f(px)} ${f(py)}`;
  }
  return `<path d="${d}" fill="none" stroke="${light}" stroke-width="0.8" opacity="0.35" transform="translate(0.7 0.7)"/><path d="${d}" fill="none" stroke="${dark}" stroke-width="0.9" stroke-linecap="round"/>`;
}

/**
 * A pebble or small stone: an oval, lit on top-left, dark under, with a contact shadow.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 * @param {string} [tone]
 */
function pebble(x, y, r, R, tone = P.rockTop) {
  const ry = r * (0.6 + R() * 0.3);
  const rot = (R() - 0.5) * 60;
  const t = `rotate(${f(rot)} ${f(x)} ${f(y)})`;
  return `<ellipse cx="${f(x + r * 0.35)}" cy="${f(y + ry * 0.45)}" rx="${f(r)}" ry="${f(ry)}" fill="${P.shadow}" opacity="0.35" transform="${t}"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}" fill="${shade(tone, 0.35)}" transform="${t}"/><ellipse cx="${f(x - r * 0.18)}" cy="${f(y - ry * 0.22)}" rx="${f(r * 0.72)}" ry="${f(ry * 0.6)}" fill="${tone}" transform="${t}"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - ry * 0.4)}" rx="${f(r * 0.3)}" ry="${f(ry * 0.22)}" fill="${lit(tone, 0.45)}" transform="${t}"/>`;
}

/** Grain over a region: fractal noise as alpha on a dark and on a pale layer (visual-style §4, one feature per ~30 units). */
function grainDefs() {
  const m = (/** @type {number} */ a, /** @type {number} */ b) =>
    `0 0 0 0 ${a}  0 0 0 0 ${a}  0 0 0 0 ${a}  0.7 0 0 0 ${b}`;
  return `<filter id="grainD" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3"/><feColorMatrix type="matrix" values="${m(0.03, -0.12)}"/></filter><filter id="grainL" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="11"/><feColorMatrix type="matrix" values="${m(0.95, -0.2)}"/></filter>`;
}
/**
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} [dark]
 * @param {number} [light]
 */
function grain(x, y, w, h, dark = 0.45, light = 0.18) {
  const r = `x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"`;
  return `<rect ${r} filter="url(#grainD)" opacity="${dark}"/><rect ${r} filter="url(#grainL)" opacity="${light}"/>`;
}

/**
 * A hard sun shadow (315°, 55 % #080b10) of a footprint `d` standing `h` units: the footprint pushed
 * SE by 0.84 h at 45°, drawn outside the footprint itself (clipped away) and inside `within` if given.
 *
 * @param {string} d
 * @param {number} h
 * @param {string} [withinId]
 */
function sunShadow(d, h, withinId) {
  const o = f((h * 0.84) / Math.SQRT2);
  const id = uid("s");
  return `<mask id="${id}"><rect x="-9999" y="-9999" width="99999" height="99999" fill="#fff"/><path d="${d}" fill="#000"/></mask><g mask="url(#${id})"${withinId ? ` clip-path="url(#${withinId})"` : ""}><path d="${d}" fill="${P.shadow}" opacity="0.55" transform="translate(${o} ${o})"/><path d="${d}" fill="${P.shadow}" opacity="0.55" transform="translate(${f(Number(o) / 2)} ${f(Number(o) / 2)})"/></g>`;
}

// --------------------------------------------------------------- elements
/**
 * Jungle floor: dark ground with low-contrast patches and a few tufts, the bed every element sits on.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function groundBed(x, y, w, h, R) {
  let s = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${P.ground}"/>`;
  for (let i = 0; i < (w * h) / 1800; i++) {
    const c = R() < 0.5 ? P.groundLit : P.groundDark;
    s += `<path d="${blob(x + R() * w, y + R() * h, 18 + R() * 26, 10 + R() * 16, R, 8, 0.35)}" fill="${c}" opacity="0.7"/>`;
  }
  return s;
}

/**
 * 1. Stone floor: slabs in running bond, four shades, a bed in the seams, edge shading,
 * cracks, chips, moss in the shady seams, speck highlights, one slab gone.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 * @param {{ clip?: string, missing?: boolean }} [opt]
 */
function stoneFloor(x, y, w, h, R, opt = {}) {
  let s = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${P.bed}"/>`;
  let cy = y - 6;
  let row = 0;
  /** @type {{ x: number, y: number, w: number, h: number, d: string }[]} */
  const slabs = [];
  while (cy < y + h) {
    const rh = 26 + R() * 16;
    let cx = x - 8 - (row % 2) * (16 + R() * 14);
    while (cx < x + w) {
      const sw = R() < 0.15 ? 70 + R() * 20 : 34 + R() * 26;
      const d = slabPath(cx + 1.3, cy + 1.3, sw - 2.6, rh - 2.6, R);
      slabs.push({ x: cx, y: cy, w: sw, h: rh, d });
      cx += sw;
    }
    cy += rh;
    row++;
  }
  const gone = opt.missing === false ? -1 : Math.floor(slabs.length * 0.55);
  slabs.forEach((sl, i) => {
    if (i === gone) {
      // the bed shows: packed earth, pebbles, a tuft
      s += `<path d="${sl.d}" fill="${mix(P.bed, P.earth, 0.45)}"/>`;
      for (let k = 0; k < 5; k++) {
        s += pebble(
          sl.x + 6 + R() * (sl.w - 12),
          sl.y + 5 + R() * (sl.h - 10),
          1.6 + R() * 1.6,
          R,
          P.rock,
        );
      }
      s += tuft(sl.x + sl.w * 0.6, sl.y + sl.h * 0.5, 5, R);
      return;
    }
    const tone = R() < 0.12 ? P.slabWarm : P.slab[Math.floor(R() * P.slab.length)];
    let inner = "";
    // coarse mottle: two patches a shade apart
    for (let k = 0; k < 2; k++) {
      inner += `<path d="${blob(sl.x + R() * sl.w, sl.y + R() * sl.h, 8 + R() * 10, 5 + R() * 6, R, 7, 0.4)}" fill="${R() < 0.5 ? lit(tone, 0.07) : shade(tone, 0.08)}"/>`;
    }
    s += shaded(sl.d, tone, lit(tone, 0.38), shade(tone, 0.42), 1.1, inner);
    if (R() < 0.35) {
      s += crack(
        sl.x + 4 + R() * (sl.w - 8),
        sl.y + 3 + R() * (sl.h - 6),
        10 + R() * 14,
        R() * Math.PI * 2,
        R,
        shade(tone, 0.6),
        lit(tone, 0.4),
      );
    }
    if (R() < 0.3) {
      // a chip off a corner: bed shows, with a lit lower edge
      const cx = R() < 0.5 ? sl.x + 1.5 : sl.x + sl.w - 1.5,
        cyy = R() < 0.5 ? sl.y + 1.5 : sl.y + sl.h - 1.5;
      const r = 3 + R() * 3;
      s += `<path d="M${f(cx)} ${f(cyy)} l${f(r)} 0 l${f(-r * 0.3)} ${f(r * 0.8)} Z" fill="${P.bed}" transform="rotate(${f(R() * 360)} ${f(cx)} ${f(cyy)})"/>`;
    }
    for (let k = 0; k < 2; k++) {
      if (R() < 0.6) {
        s += `<ellipse cx="${f(sl.x + 3 + R() * (sl.w - 6))}" cy="${f(sl.y + 3 + R() * (sl.h - 6))}" rx="1.3" ry="0.8" fill="${lit(tone, 0.55)}" opacity="0.7"/>`;
      }
    }
    // moss in the shady seam: along the slab's north or west edge, in the lee of its neighbour
    if (R() < 0.3) {
      const along = R() < 0.5;
      const mx = along ? sl.x + 4 + R() * (sl.w - 14) : sl.x + 0.5;
      const my = along ? sl.y + 0.6 : sl.y + 4 + R() * (sl.h - 12);
      s += `<path d="${blob(mx, my, along ? 6 + R() * 6 : 1.6, along ? 1.7 : 4 + R() * 5, R, 7, 0.35)}" fill="${P.moss}" opacity="0.85"/>`;
    }
  });
  s += grain(x, y, w, h, 0.4, 0.14);
  return s;
}

/**
 * A grass tuft: five tapered blades from one root, olive, lit blade NW.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 */
function tuft(x, y, r, R) {
  let s = "";
  const n = 4 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.9 + (R() - 0.5) * 0.3;
    const L = r * (0.7 + R() * 0.6);
    const tx = x + Math.cos(a) * L,
      ty = y + Math.sin(a) * L;
    const c = a < -Math.PI / 2 ? P.plantLit : P.plant;
    s += `<path d="M${f(x)} ${f(y)} Q${f(x + Math.cos(a) * L * 0.5 + (R() - 0.5) * 2)} ${f(y + Math.sin(a) * L * 0.5)} ${f(tx)} ${f(ty)}" fill="none" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`;
  }
  return s;
}

/**
 * 2. Dirt and grass with a soft transition into stone: packed earth, low-contrast patches, small
 * stones, dark marks, grass thinning out toward the paving; the paving breaks up toward the dirt,
 * its outer slabs small and sunk, dirt lapping over their edges.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 * @param {{ stone?: boolean }} [opt]  false: dirt and grass only
 */
function dirtGrass(x, y, w, h, R, opt = {}) {
  let s = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${P.earth}"/>`;
  for (let i = 0; i < (w * h) / 900; i++) {
    const c = R() < 0.5 ? P.earthLit : P.earthDark;
    s += `<path d="${blob(x + R() * w, y + R() * h, 14 + R() * 22, 8 + R() * 12, R, 8, 0.4)}" fill="${c}" opacity="0.65"/>`;
  }
  // dark marks: trodden, damp
  for (let i = 0; i < (w * h) / 4000; i++) {
    s += `<path d="${blob(x + R() * w, y + R() * h, 6 + R() * 8, 2.5 + R() * 3, R, 7, 0.4)}" fill="${P.earthDark}" opacity="0.5"/>`;
  }
  const stoneX = opt.stone === false ? x + w + 50 : x + w * 0.58;
  // grass: a patch at the far side from the stone, thinning toward it
  const grassCx = x + w * 0.2,
    grassCy = y + h * 0.4;
  s += `<path d="${blob(grassCx, grassCy, w * 0.26, h * 0.42, R, 11, 0.3)}" fill="${P.plant}" opacity="0.3"/>`;
  s += `<path d="${blob(grassCx - 6, grassCy - 4, w * 0.16, h * 0.26, R, 9, 0.3)}" fill="${P.plant}" opacity="0.35"/>`;
  for (let i = 0; i < 26; i++) {
    const t = R();
    const gx = grassCx + (R() - 0.5) * w * 0.7 * (0.4 + t),
      gy = grassCy + (R() - 0.5) * h * 0.95;
    if (gx > stoneX - 10 || gx < x + 2 || gy < y + 3 || gy > y + h - 3) {
      continue;
    }
    s += tuft(gx, gy, 3.5 + R() * 3, R);
  }
  // small stones, more toward the paving
  for (let i = 0; i < 22; i++) {
    const px = x + R() * (stoneX - x + 10),
      py = y + 3 + R() * (h - 6);
    if (R() < (px - x) / (stoneX - x) + 0.25) {
      s += pebble(px, py, 1.4 + R() * 1.8, R, R() < 0.5 ? P.rock : P.slab[2]);
    }
  }
  if (opt.stone !== false) {
    // the paving, broken up along its dirt side
    const id = uid("p");
    /** @type {Pt[]} */
    const edge = [];
    for (let i = 0; i <= 6; i++) {
      edge.push([stoneX + (R() - 0.5) * 22 + (i % 2) * 8, y - 10 + (i / 6) * (h + 20)]);
    }
    s += `<clipPath id="${id}"><path d="${smooth([[x + w + 20, y - 10], ...edge, [x + w + 20, y + h + 10]])}"/></clipPath>`;
    s += `<g clip-path="url(#${id})">${stoneFloor(stoneX - 30, y, x + w - stoneX + 30, h, R, { missing: false })}</g>`;
    // the outer slabs sink: dirt laps over the edge, in tongues
    for (let i = 0; i < 9; i++) {
      const ex = stoneX + (R() - 0.5) * 16,
        ey = y + (i / 8) * h;
      s += `<path d="${blob(ex + 4, ey, 9 + R() * 9, 5 + R() * 5, R, 8, 0.45)}" fill="${P.earth}" opacity="0.55"/>`;
    }
    // loose flagstone bits in the dirt, half buried
    for (let i = 0; i < 6; i++) {
      const bx = stoneX - 8 - R() * 34,
        by = y + 6 + R() * (h - 12);
      const d2 = slabPath(bx, by, 7 + R() * 9, 5 + R() * 5, R, 1.2);
      s += shaded(
        d2,
        mix(P.slab[2], P.earth, 0.3),
        lit(P.slab[2], 0.3),
        shade(P.slab[2], 0.4),
        0.9,
      );
      s += `<path d="${blob(bx + 6, by + 5, 7, 3.5, R, 7, 0.4)}" fill="${P.earth}" opacity="0.4"/>`;
    }
  }
  s += grain(x, y, w, h, 0.5, 0.12);
  return s;
}

/**
 * A boulder: an irregular outline, three upright facets, a lit NW crown, a contact shadow and a
 * sun shadow for its height.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 * @param {number} [h]  standing height, units
 */
function boulder(x, y, r, R, h = r * 0.9) {
  const d = blob(x, y, r, r * 0.78, R, 8, 0.28);
  let s = sunShadow(d, h);
  s += `<ellipse cx="${f(x + 3)}" cy="${f(y + r * 0.5)}" rx="${f(r * 1.05)}" ry="${f(r * 0.5)}" fill="${P.shadow}" opacity="0.35"/>`;
  const faceA = `M${f(x - r * 0.9)} ${f(y + r * 0.1)} L${f(x - r * 0.2)} ${f(y - r * 0.1)} L${f(x + r * 0.3)} ${f(y + r * 0.75)} L${f(x - r * 0.6)} ${f(y + r * 0.6)} Z`;
  const faceB = `M${f(x - r * 0.2)} ${f(y - r * 0.1)} L${f(x + r * 0.85)} ${f(y - r * 0.05)} L${f(x + r * 0.9)} ${f(y + r * 0.45)} L${f(x + r * 0.3)} ${f(y + r * 0.75)} Z`;
  const inner = `<path d="${faceA}" fill="${P.rockFace}"/><path d="${faceB}" fill="${shade(P.rockFace, 0.25)}"/><path d="${blob(x - r * 0.2, y - r * 0.35, r * 0.55, r * 0.3, R, 7, 0.3)}" fill="${lit(P.rockTop, 0.35)}" opacity="0.8"/><path d="${blob(x + r * 0.35, y + r * 0.15, r * 0.25, r * 0.18, R, 6, 0.3)}" fill="${P.moss}" opacity="0.7"/>`;
  s += shaded(d, P.rockTop, P.rockLit, P.rockDark, 1.2, inner);
  s += `<path d="${d}" fill="none" stroke="${P.ink}" stroke-width="1.6" opacity="0.85"/>`;
  return s;
}

/**
 * 3. Water meeting a rocky shore: wet dark bank, no shore line but a tone step, shallow then mid
 * then deep bands, boulders half in the water, ripples around them, highlights on the ripple
 * crests toward the sun, foam flecks at the edge, reeds on the bank.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function waterShore(x, y, w, h, R) {
  let s = groundBed(x, y, w, h, R);
  // the shore: a wandering curve from the top-right to the bottom-left; water is below-right of it
  // the shore runs from the top edge, three quarters across, down to the left edge near the
  // bottom, bowing into the water; both ends reach well outside the panel so the depth bands,
  // each the curve pushed SE, keep their ends outside too
  /** @type {Pt[]} */
  const shore = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    shore.push([
      x + w * (0.78 - t * 0.9) + (R() - 0.5) * 12 + Math.sin(t * Math.PI) * 16,
      y - 12 + t * (h * 0.95 + 12) + (R() - 0.5) * 8,
    ]);
  }
  shore[0] = [x + w * 0.8, y - 70];
  shore[n] = [x - 70, y + h * 0.95];
  /** @type {(off: number) => string} */
  const band = (off) => {
    /** @type {Pt[]} */
    const pts = shore.map(([px, py], i) =>
      i === 0 || i === n
        ? [px + off * 0.7, py + off * 0.7]
        : [px + off * 0.7 + (R() - 0.5) * off * 0.3, py + off * 0.7 + (R() - 0.5) * off * 0.3],
    );
    return `${smooth(pts, false)} L${f(x - 70)} ${f(y + h + 70)} L${f(x + w + 70)} ${f(y + h + 70)} L${f(x + w + 70)} ${f(y - 70)} Z`;
  };
  s += `<path d="${band(-9)}" fill="${P.wet}"/>`; // wet bank
  s += `<path d="${band(-3)}" fill="${mix(P.wet, P.shallow, 0.35)}"/>`; // the lap
  s += `<path d="${band(0)}" fill="${P.shallow}"/>`;
  s += `<path d="${band(16)}" fill="${P.mid}"/>`;
  s += `<path d="${band(40)}" fill="${P.deep}"/>`;
  // the bed shows through the shallow: pebbles, dimmed
  const wid = uid("w");
  s += `<clipPath id="${wid}"><path d="${band(0)}"/></clipPath>`;
  s += `<g clip-path="url(#${wid})" opacity="0.4">`;
  for (let i = 1; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      s += pebble(
        shore[i][0] + 2 + R() * 12,
        shore[i][1] + 2 + R() * 10,
        1.2 + R() * 1.4,
        R,
        P.rock,
      );
    }
  }
  s += `</g>`;
  // ripples: long arcs along the shallow band, pale crests toward the NW
  for (let i = 1; i < n; i++) {
    const [px, py] = /** @type {Pt} */ (shore[i]);
    const r = 9 + R() * 8;
    s += `<path d="M${f(px + 3)} ${f(py + r)} A${f(r)} ${f(r)} 0 0 0 ${f(px + r)} ${f(py + 4)}" fill="none" stroke="${P.ripple}" stroke-width="0.9" opacity="0.5"/>`;
  }
  // boulders along the shore, the lower ones wading
  for (let i = 1; i < n; i += 2) {
    const [px, py] = /** @type {Pt} */ (shore[i]);
    const r = 7 + R() * 7;
    const bx = px - r * 0.3 + (R() - 0.5) * 6,
      by = py - r * 0.2;
    s += boulder(bx, by, r, R, r * 0.8);
    // the water over its lower part
    s += `<g clip-path="url(#${wid})" opacity="0.55"><path d="${blob(bx, by, r * 1.1, r * 0.9, R, 8, 0.2)}" fill="${P.shallow}"/></g>`;
    // foam flecks where the water meets it, and ripple rings leeward
    for (let k = 0; k < 4; k++) {
      const a = Math.PI * (0.1 + R() * 0.6);
      s += `<ellipse cx="${f(bx + Math.cos(a) * r * 1.1)}" cy="${f(by + Math.sin(a) * r * 0.9)}" rx="${f(1.5 + R() * 2)}" ry="0.9" fill="${P.foam}" opacity="${f(0.45 + R() * 0.3)}"/>`;
    }
    s += `<g clip-path="url(#${wid})"><ellipse cx="${f(bx + 2)}" cy="${f(by + 2)}" rx="${f(r * 1.5)}" ry="${f(r * 1.1)}" fill="none" stroke="${P.ripple}" stroke-width="0.9" opacity="0.45"/><ellipse cx="${f(bx + 3)}" cy="${f(by + 3)}" rx="${f(r * 2)}" ry="${f(r * 1.45)}" fill="none" stroke="${P.ripple}" stroke-width="0.8" opacity="0.28"/></g>`;
  }
  // highlights on the open water: short dashes, NW-lit
  s += `<g clip-path="url(#${wid})">`;
  for (let i = 0; i < 26; i++) {
    const hx = x + w * 0.3 + R() * w * 0.7,
      hy = y + h * 0.3 + R() * h * 0.7;
    s += `<path d="M${f(hx)} ${f(hy)} l${f(4 + R() * 7)} ${f(-(0.5 + R()))}" stroke="${mix(P.foam, P.shallow, 0.3)}" stroke-width="0.9" opacity="${f(0.25 + R() * 0.35)}" stroke-linecap="round"/>`;
  }
  s += `</g>`;
  // reeds on the bank
  for (let i = 0; i < 7; i++) {
    const idx = 1 + Math.floor(R() * (n - 1));
    const [px, py] = /** @type {Pt} */ (shore[idx]);
    const rx = px - 12 - R() * 10,
      ry = py - 6 - R() * 6;
    for (let k = 0; k < 4; k++) {
      const tipx = rx + (R() - 0.5) * 8,
        tipy = ry - 9 - R() * 9;
      s += `<path d="M${f(rx + k * 1.5)} ${f(ry)} Q${f((rx + tipx) / 2 + 2)} ${f((ry + tipy) / 2)} ${f(tipx)} ${f(tipy)}" fill="none" stroke="${k % 2 ? P.plantLit : P.plant}" stroke-width="1" stroke-linecap="round"/>`;
      if (k === 1) {
        s += `<ellipse cx="${f(tipx)}" cy="${f(tipy - 1)}" rx="1" ry="2.6" fill="${P.earthLit}"/>`;
      }
    }
  }
  s += grain(x, y, w, h, 0.35, 0.1);
  return s;
}

/**
 * Fieldstone courses filling a rect: irregular stones in rows, mortar between, each stone shaded
 * NW-lit; for a wall top or a face.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 * @param {string} tone
 * @param {number} [course]  course height, units
 */
function fieldstone(x, y, w, h, R, tone, course = 9) {
  let s = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${P.mortar}"/>`;
  let cy = y;
  let row = 0;
  while (cy < y + h - 1) {
    const ch = Math.min(course * (0.8 + R() * 0.5), y + h - cy);
    let cx = x - (row % 2) * (4 + R() * 6);
    while (cx < x + w) {
      const sw = 7 + R() * 12;
      const sx = Math.max(x, cx) + 0.8,
        ex = Math.min(x + w, cx + sw) - 0.8;
      if (ex - sx > 2) {
        const t = R() < 0.5 ? tone : R() < 0.5 ? lit(tone, 0.08) : shade(tone, 0.1);
        s += shaded(
          slabPath(sx, cy + 0.8, ex - sx, ch - 1.6, R, 0.9),
          t,
          lit(t, 0.35),
          shade(t, 0.4),
          0.8,
        );
      }
      cx += sw;
    }
    cy += ch;
    row++;
  }
  return s;
}

/**
 * 4. A wall with thickness: a run with an outside corner, its top in fieldstone with quoins at the
 * corner, a lit lip on the NW edges, a 28-unit face in courses darkening to its foot, a contact
 * shadow and the sun's hard shadow.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function thickWall(x, y, w, h, R) {
  let s = dirtGrass(x, y, w, h, R, { stone: false });
  const T = 26; // wall thickness
  const H = 28; // wall height (art-direction: 28)
  const x0 = x - 10,
    y0 = y + 22,
    x1 = x + w * 0.66; // the run's east end
  const armBottom = y + h * 0.78;
  // footprint: an L, the run along the top and an arm going south at the east end
  const fp = `M${f(x0)} ${f(y0)} L${f(x1)} ${f(y0)} L${f(x1)} ${f(armBottom)} L${f(x1 - T)} ${f(armBottom)} L${f(x1 - T)} ${f(y0 + T)} L${f(x0)} ${f(y0 + T)} Z`;
  s += sunShadow(fp, H);
  // faces: the run's south face (west of the arm) and the arm's south end; both 28 down, darker to the foot
  const gid = uid("g");
  s += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.shadow}" stop-opacity="0.05"/><stop offset="1" stop-color="${P.shadow}" stop-opacity="0.5"/></linearGradient>`;
  /** @type {(fx: number, fy: number, fw: number) => void} */
  const face = (fx, fy, fw) => {
    s += fieldstone(fx, fy, fw, H, R, P.rockFace, 8);
    s += `<rect x="${f(fx)}" y="${f(fy)}" width="${f(fw)}" height="${f(H)}" fill="url(#${gid})"/>`;
    // moss at the damp foot, a contact shadow on the ground
    for (let i = 0; i < fw / 14; i++) {
      s += `<path d="${blob(fx + R() * fw, fy + H - 2 - R() * 5, 4 + R() * 5, 2 + R() * 2, R, 7, 0.4)}" fill="${P.moss}" opacity="0.6"/>`;
    }
    s += `<rect x="${f(fx)}" y="${f(fy + H)}" width="${f(fw)}" height="3.5" fill="${P.shadow}" opacity="0.35"/>`;
  };
  face(x0, y0 + T, x1 - T - x0);
  face(x1 - T, armBottom, T);
  // the top: fieldstone, larger quoins at the corner, lip NW
  const tid = uid("t");
  s += `<clipPath id="${tid}"><path d="${fp}"/></clipPath><g clip-path="url(#${tid})">${fieldstone(x0, y0, x1 - x0, armBottom - y0, R, P.rockTop, 10)}</g>`;
  // quoins: alternating long and short stones down the arm's outer corner and at the run's end
  for (let i = 0; i < 4; i++) {
    const qw = i % 2 ? 11 : 16,
      qh = 9;
    const qx = x1 - qw - 0.8,
      qy = y0 + 0.8 + i * (qh + 1.2);
    s += shaded(
      slabPath(qx, qy, qw, qh, R, 0.7),
      lit(P.rockTop, 0.1),
      lit(P.rockTop, 0.4),
      shade(P.rockTop, 0.4),
      0.9,
    );
  }
  // the lip: 2 lines lit along the N and W edges of the top (sun NW), hairline dark along S and E
  s += `<path d="M${f(x0)} ${f(y0 + T)} L${f(x0)} ${f(y0)} L${f(x1)} ${f(y0)} L${f(x1)} ${f(armBottom)}" fill="none" stroke="${P.rockLit}" stroke-width="1.8" stroke-linejoin="round" opacity="0.9" transform="translate(0.8 0.8)"/>`;
  s += `<path d="M${f(x1 - T)} ${f(armBottom)} L${f(x1 - T)} ${f(y0 + T)} L${f(x0)} ${f(y0 + T)}" fill="none" stroke="${P.rockLit}" stroke-width="1" opacity="0.5" transform="translate(0.6 0.6)"/>`;
  s += `<path d="${fp}" fill="none" stroke="${P.ink}" stroke-width="1" opacity="0.9"/>`;
  // a vine over the corner, a fern at the foot (the wall is part of its surroundings)
  s += `<path d="M${f(x1 - 4)} ${f(y0 - 6)} C${f(x1 + 2)} ${f(y0 + 14)} ${f(x1 - 12)} ${f(y0 + 30)} ${f(x1 - 6)} ${f(y0 + 52)}" fill="none" stroke="${P.plantDark}" stroke-width="1.4"/>`;
  for (let i = 0; i < 6; i++) {
    s += `<ellipse cx="${f(x1 - 6 + (R() - 0.5) * 8)}" cy="${f(y0 + 2 + i * 9)}" rx="2.6" ry="1.6" fill="${i % 2 ? P.plant : P.plantLit}" transform="rotate(${f(R() * 90)} ${f(x1 - 6)} ${f(y0 + 2 + i * 9)})"/>`;
  }
  s += fern(x0 + 30, y0 + T + H + 14, 11, R);
  s += vine(x0 + 70, y0 - 4, Math.PI / 2, 64, R);
  s += fern(x1 - T - 14, y0 + T + H + 10, 9, R);
  s += fern(x1 + 12, armBottom + 6, 10, R);
  s += grain(x, y, w, h, 0.3, 0.1);
  return s;
}

/**
 * 5. A ruined wall: the full wall at the west, breaking down course by course to its foundation
 * at the east; a broken top edge with bites, cracks on the face, moss in the lee, rubble SE.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function ruinedWall(x, y, w, h, R) {
  let s = dirtGrass(x, y, w, h, R, { stone: false });
  const T = 24;
  const H = 28;
  const y0 = y + 30;
  const x0 = x - 10;
  // the standing part's height along x: full, then stepping down in broken chunks, then the foundation only
  /** @type {{ x: number, w: number, hgt: number }[]} */
  const parts = [
    { x: x0, w: 46, hgt: H },
    { x: x0 + 46, w: 20, hgt: 22 },
    { x: x0 + 66, w: 24, hgt: 13 },
    { x: x0 + 90, w: 14, hgt: 7 },
  ];
  const foundW = w + 20;
  // the foundation: a wider course, 6 high, mostly buried: earth laps it
  const fy = y0 - 4,
    fh = T + 8;
  s += sunShadow(`M${f(x0)} ${f(fy)} h${f(foundW)} v${f(fh)} h${f(-foundW)} Z`, 6);
  s += fieldstone(x0, fy, foundW, fh, R, shade(P.rockTop, 0.18), 12);
  s += `<rect x="${f(x0)}" y="${f(fy + fh)}" width="${f(foundW)}" height="6" fill="${shade(P.rockFace, 0.2)}"/>`;
  s += `<rect x="${f(x0)}" y="${f(fy + fh + 6)}" width="${f(foundW)}" height="3" fill="${P.shadow}" opacity="0.35"/>`;
  for (let i = 0; i < 9; i++) {
    s += `<path d="${blob(x0 + R() * foundW, fy + fh + 4 + (R() - 0.5) * 6, 8 + R() * 10, 3 + R() * 3, R, 7, 0.4)}" fill="${P.earth}" opacity="0.6"/>`;
    s += `<path d="${blob(x0 + R() * foundW, fy + (R() - 0.5) * 6, 8 + R() * 10, 3 + R() * 3, R, 7, 0.4)}" fill="${P.earth}" opacity="0.6"/>`;
  }
  // the standing parts, each a footprint of its own width, top irregular (bites off the broken side)
  const gid = uid("g");
  s += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.shadow}" stop-opacity="0.05"/><stop offset="1" stop-color="${P.shadow}" stop-opacity="0.5"/></linearGradient>`;
  for (const part of parts) {
    /** @type {Pt[]} */
    const top = [
      [part.x, y0],
      [part.x + part.w, y0],
      [part.x + part.w, y0 + T],
      [part.x, y0 + T],
    ];
    // bites: the east edge and the top edge lose stones
    const bite = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ r) =>
      `<path d="${blob(px, py, r, r * 0.8, R, 7, 0.35)}" fill="${P.earthDark}"/>`;
    const fp = `M${top.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L")} Z`;
    s += sunShadow(fp, part.hgt);
    // the face, this part's height
    s += fieldstone(part.x, y0 + T, part.w, part.hgt, R, P.rockFace, 8);
    s += `<rect x="${f(part.x)}" y="${f(y0 + T)}" width="${f(part.w)}" height="${f(part.hgt)}" fill="url(#${gid})"/>`;
    s += `<rect x="${f(part.x)}" y="${f(y0 + T + part.hgt)}" width="${f(part.w)}" height="3" fill="${P.shadow}" opacity="0.35"/>`;
    // the top
    const tid = uid("t");
    const topTone = mix(P.rockTop, P.rockFace, 1 - part.hgt / H);
    s += `<clipPath id="${tid}"><path d="${fp}"/></clipPath><g clip-path="url(#${tid})">${fieldstone(part.x, y0, part.w, T, R, topTone, 9)}`;
    for (let i = 0; i < 3 + (H - part.hgt) / 5; i++) {
      s += bite(part.x + part.w - 2 + (R() - 0.5) * 8, y0 + R() * T, 3.5 + R() * 4);
      s += bite(
        part.x + R() * part.w,
        y0 + (R() < 0.5 ? 1 : T - 1) + (R() - 0.5) * 3,
        2.5 + R() * 3,
      );
    }
    s += `</g>`;
    s += `<path d="M${f(part.x)} ${f(y0 + T)} L${f(part.x)} ${f(y0)} L${f(part.x + part.w)} ${f(y0)}" fill="none" stroke="${P.rockLit}" stroke-width="${f(1 + part.hgt / H)}" opacity="${f(0.5 + (0.4 * part.hgt) / H)}" transform="translate(0.8 0.8)"/>`;
    s += `<path d="${fp}" fill="none" stroke="${P.ink}" stroke-width="0.9" opacity="0.8"/>`;
  }
  // cracks on the tall face, moss in the lee of the top (north side) and at the foot
  s += crack(x0 + 20, y0 + T + 2, 20, Math.PI * 0.55, R, P.rockDark, lit(P.rockFace, 0.3));
  s += crack(x0 + 38, y0 + T + 6, 16, Math.PI * 0.4, R, P.rockDark, lit(P.rockFace, 0.3));
  for (let i = 0; i < 6; i++) {
    s += `<path d="${blob(x0 + 4 + R() * 70, y0 + T + H - 3 - R() * 6, 4 + R() * 6, 2.2 + R() * 2, R, 7, 0.4)}" fill="${P.moss}" opacity="0.65"/>`;
    s += `<path d="${blob(x0 + R() * 60, y0 + 2 + R() * 6, 5 + R() * 6, 2 + R() * 2, R, 7, 0.4)}" fill="${P.moss}" opacity="0.6"/>`;
  }
  // overgrowth: a vine over the break and down the face, a fern at the foot, rosettes and
  // tufts rooted in the bare foundation's joints
  s += vine(x0 + 40, y0 - 2, Math.PI / 2, 54, R);
  s += vine(x0 + 72, y0 + 4, Math.PI * 0.62, 30, R);
  s += fern(x0 + 14, y0 + T + H + 12, 9, R);
  for (let i = 0; i < 6; i++) {
    s += rosette(x0 + 120 + R() * (foundW - 150), fy + 6 + R() * (fh - 14), 3.5 + R() * 2.5, R);
    s += tuft(x0 + 110 + R() * (foundW - 130), fy + 4 + R() * (fh - 10), 3 + R() * 2, R);
  }
  // rubble: a fallen block and stones, denser near the break, SE of it (where they rolled)
  const bx = x0 + 104,
    by = y0 + T + 16;
  const block = slabPath(bx, by, 17, 11, R, 1);
  s += sunShadow(block, 8);
  s += `<rect x="${f(bx)}" y="${f(by + 10)}" width="17" height="7" fill="${shade(P.rockFace, 0.15)}"/>`;
  s += shaded(block, P.rockTop, P.rockLit, P.rockDark, 1.1);
  s += `<path d="${block}" fill="none" stroke="${P.ink}" stroke-width="1.2" opacity="0.85"/>`;
  for (let i = 0; i < 22; i++) {
    const t = R();
    const rx = x0 + 70 + t * t * 110 + R() * 30,
      ry = y0 + T - 6 + R() * (h * 0.6);
    if (rx > x + w - 4 || ry > y + h - 4) {
      continue;
    }
    s += pebble(rx, ry, 1.8 + R() * 3.2, R, R() < 0.6 ? P.rockTop : P.rockFace);
  }
  // loose stones lying on the foundation where the wall is gone
  for (let i = 0; i < 5; i++) {
    const d2 = slabPath(
      x0 + 110 + R() * (foundW - 130),
      fy + 3 + R() * (fh - 12),
      6 + R() * 8,
      4 + R() * 4,
      R,
      0.9,
    );
    s += shaded(d2, P.rockTop, P.rockLit, P.rockDark, 0.9);
  }
  s += grain(x, y, w, h, 0.3, 0.1);
  return s;
}

/**
 * 6. A deck edge and a stair: the deck top in larger pale slabs with a lit lip, a 28-unit stone
 * face, the sun shadow (+32,+32), a stair of six treads with cheek walls going down to a worn
 * patch of ground.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function deckStair(x, y, w, h, R) {
  let s = dirtGrass(x, y, w, h, R, { stone: false });
  const deckBottom = y + 44;
  const H = 28;
  const stairX = x + w * 0.5 - 36,
    stairW = 72,
    treads = 6,
    treadH = 11;
  const stairBottom = deckBottom + treads * treadH;
  // worn ground at the stair foot
  s += `<path d="${blob(stairX + stairW / 2, stairBottom + 16, 52, 16, R, 10, 0.3)}" fill="${P.earthLit}" opacity="0.55"/>`;
  s += `<path d="${blob(stairX + stairW / 2, stairBottom + 12, 34, 10, R, 9, 0.3)}" fill="${lit(P.earthLit, 0.1)}" opacity="0.5"/>`;
  // the deck's shadow: one layer, (+32,+32), outside the deck and not over the stair
  const fp = `M${f(x - 10)} ${f(y - 10)} H${f(x + w + 10)} V${f(deckBottom)} H${f(x - 10)} Z`;
  const stairId = uid("k");
  s += `<clipPath id="${stairId}"><path d="M${f(x - 20)} ${f(y - 20)} H${f(x + w + 20)} V${f(y + h + 20)} H${f(x - 20)} Z M${f(stairX - 9)} ${f(deckBottom)} h${f(stairW + 18)} v${f(treads * treadH)} h${f(-(stairW + 18))} Z" clip-rule="evenodd"/></clipPath>`;
  s += `<g clip-path="url(#${stairId})"><path d="${fp}" fill="${P.shadow}" opacity="0.55" transform="translate(0 32)"/></g>`;
  // the face: 28 down from the deck edge, stone courses darkening to the foot, in two parts round the stair
  const gid = uid("g");
  s += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.shadow}" stop-opacity="0.05"/><stop offset="1" stop-color="${P.shadow}" stop-opacity="0.5"/></linearGradient>`;
  for (const [fx, fw] of /** @type {[number, number][]} */ ([
    [x - 10, stairX - 9 - (x - 10)],
    [stairX + stairW + 9, x + w + 10 - (stairX + stairW + 9)],
  ])) {
    s += fieldstone(fx, deckBottom, fw, H, R, mix(P.rockFace, P.slab[2], 0.3), 9);
    s += `<rect x="${f(fx)}" y="${f(deckBottom)}" width="${f(fw)}" height="${f(H)}" fill="url(#${gid})"/>`;
    s += `<rect x="${f(fx)}" y="${f(deckBottom + H)}" width="${f(fw)}" height="3" fill="${P.shadow}" opacity="0.35"/>`;
  }
  // the top: larger pale slabs
  const tid = uid("t");
  s += `<clipPath id="${tid}"><path d="${fp}"/></clipPath><g clip-path="url(#${tid})">`;
  let cx = x - 14;
  while (cx < x + w + 10) {
    const sw = 40 + R() * 26;
    for (const [sy, sh] of /** @type {[number, number][]} */ ([
      [y - 8, 26],
      [y + 18, 26],
    ])) {
      const tone = lit(P.slab[Math.floor(R() * P.slab.length)], 0.12);
      s += shaded(
        slabPath(cx + 1.2 + (sy > y ? 14 : 0), sy + 1.2, sw - 2.4, sh - 2.4, R, 1.2),
        tone,
        lit(tone, 0.35),
        shade(tone, 0.4),
        1,
      );
    }
    cx += sw;
  }
  s += `</g><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(deckBottom - y)}" fill="${P.bed}" opacity="0" />`;
  // the lip along the deck's south edge: 2 lines lit, then the ink edge
  s += `<path d="M${f(x - 10)} ${f(deckBottom - 1.2)} H${f(x + w + 10)}" stroke="${P.slabLit}" stroke-width="2" opacity="0.9"/>`;
  s += `<path d="M${f(x - 10)} ${f(deckBottom)} H${f(x + w + 10)}" stroke="${P.ink}" stroke-width="1" opacity="0.9"/>`;
  // the stair: treads from the deck down, each lit on its north edge, a dark riser on its south
  for (let i = 0; i < treads; i++) {
    const ty = deckBottom + i * treadH;
    const tone = mix(lit(P.slab[1], 0.1), P.slab[2], i / (treads - 1));
    s += `<rect x="${f(stairX)}" y="${f(ty)}" width="${f(stairW)}" height="${f(treadH)}" fill="${tone}"/>`;
    // tread seams: two or three slabs per tread
    for (let k = 1; k < 3; k++) {
      const sx = stairX + (stairW / 3) * k + (R() - 0.5) * 8;
      s += `<path d="M${f(sx)} ${f(ty + 1)} V${f(ty + treadH - 2)}" stroke="${P.bed}" stroke-width="0.9" opacity="0.7"/>`;
    }
    s += `<rect x="${f(stairX)}" y="${f(ty)}" width="${f(stairW)}" height="1.4" fill="${P.slabLit}" opacity="0.85"/>`;
    s += `<rect x="${f(stairX)}" y="${f(ty + treadH - 2.4)}" width="${f(stairW)}" height="2.4" fill="${shade(tone, 0.55)}"/>`;
    if (R() < 0.5) {
      s += crack(
        stairX + 6 + R() * (stairW - 12),
        ty + 2 + R() * 5,
        6 + R() * 6,
        R() * Math.PI,
        R,
        shade(tone, 0.6),
        lit(tone, 0.3),
      );
    }
    if (i > 2 && R() < 0.7) {
      s += `<path d="${blob(stairX + 3 + R() * 8, ty + treadH - 3, 3 + R() * 3, 1.6, R, 6, 0.4)}" fill="${P.moss}" opacity="0.6"/>`;
    }
  }
  // overgrowth: a vine over the edge and down the face, a root that found its way down, ferns
  // at the foot in the face's shade
  s += vine(x + w * 0.15, deckBottom - 10, Math.PI / 2, 50, R);
  s += hangingRoot(x + w * 0.82, deckBottom - 6, H + 8, R);
  s += fern(x + w * 0.08, deckBottom + H + 14, 10, R);
  s += fern(x + w * 0.93, deckBottom + H + 12, 11, R);
  // cheek walls: low kerbs each side, with their own lip, face and shadow
  for (const kx of [stairX - 9, stairX + stairW]) {
    const kd = `M${f(kx)} ${f(deckBottom)} h9 v${f(treads * treadH)} h-9 Z`;
    s += sunShadow(kd, 10);
    s += `<rect x="${f(kx)}" y="${f(deckBottom + treads * treadH)}" width="9" height="8" fill="${shade(P.rockFace, 0.1)}"/>`;
    s += fieldstone(kx, deckBottom, 9, treads * treadH, R, P.rockTop, 11);
    s += `<path d="M${f(kx + 0.8)} ${f(deckBottom + treads * treadH)} V${f(deckBottom)}" stroke="${P.rockLit}" stroke-width="1.4" opacity="0.8"/>`;
    s += `<path d="${kd}" fill="none" stroke="${P.ink}" stroke-width="0.9" opacity="0.85"/>`;
  }
  s += grain(x, y, w, h, 0.3, 0.1);
  return s;
}

/**
 * A fern: seven fronds from one crown, each a midrib with leaflets shrinking to the tip, olive,
 * the sunward fronds lighter; a contact shadow.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 */
function fern(x, y, r, R) {
  let s = `<ellipse cx="${f(x + 3)}" cy="${f(y + 3)}" rx="${f(r * 0.9)}" ry="${f(r * 0.5)}" fill="${P.shadow}" opacity="0.3"/>`;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + R() * 0.3;
    const L = r * (0.8 + R() * 0.4);
    const tx = x + Math.cos(a) * L,
      ty = y + Math.sin(a) * L * 0.8;
    const bend = 0.25;
    const cxp = x + Math.cos(a) * L * 0.5 - Math.sin(a) * L * bend,
      cyp = y + Math.sin(a) * L * 0.4 + Math.cos(a) * L * bend;
    const sunward = Math.cos(a - Math.PI * 1.25) > 0;
    const tone = sunward ? P.plantLit : P.plant;
    s += `<path d="M${f(x)} ${f(y)} Q${f(cxp)} ${f(cyp)} ${f(tx)} ${f(ty)}" fill="none" stroke="${P.plantDark}" stroke-width="0.9"/>`;
    for (let k = 1; k <= 5; k++) {
      const t = k / 6;
      const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cxp + t * t * tx,
        py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cyp + t * t * ty;
      const lr = r * 0.22 * (1 - t * 0.7);
      const ang = (Math.atan2(ty - y, tx - x) * 180) / Math.PI;
      s += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(lr)}" ry="${f(lr * 2.2)}" fill="${tone}" transform="rotate(${f(ang)} ${f(px)} ${f(py)})"/>`;
    }
  }
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="1.5" fill="${P.plantDark}"/>`;
  return s;
}

/**
 * A root: a tapered snake from a trunk stub, a lit crest and a dark underside, ends in the ground.
 *
 * @param {number} x
 * @param {number} y
 * @param {() => number} R
 */
function root(x, y, R) {
  /** A spine wandering from (sx, sy) in direction `a0`, `steps` long. @type {(sx: number, sy: number, a0: number, steps: number, len: number) => Pt[]} */
  const wander = (sx, sy, a0, steps, len) => {
    /** @type {Pt[]} */
    const pts = [[sx, sy]];
    let a = a0;
    for (let i = 0; i < steps; i++) {
      a += (R() - 0.5) * 0.9;
      const last = pts[pts.length - 1];
      pts.push([last[0] + Math.cos(a) * len, last[1] + Math.sin(a) * len * 0.75]);
    }
    return pts;
  };
  const a0 = R() * Math.PI * 2;
  const spine = wander(x, y, a0, 7, 13);
  const branch = wander(spine[3][0], spine[3][1], a0 + (R() < 0.5 ? 1 : -1) * 0.9, 4, 10);
  /** The root as nested tapered strokes: shadow, dark underside, body, lit crest. @type {(pts: Pt[], w0: number) => string} */
  const rootStroke = (pts, w0) => {
    let s = "";
    /** @type {[number, number, number, string, number][]} */
    const layers = [
      [w0 * 1.1, 2.5, 3.5, P.shadow, 0.35],
      [w0, 0, 0, P.earthDark, 1],
      [w0 * 0.7, -0.4, -0.7, mix(P.earth, P.rock, 0.3), 1],
      [w0 * 0.28, -1, -1.6, lit(P.earthLit, 0.3), 0.9],
    ];
    for (const [width, dx, dy, c, o] of layers) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
          b = pts[i + 1];
        const taper = width * (1 - (i / pts.length) * 0.85);
        s += `<path d="M${f(a[0] + dx)} ${f(a[1] + dy)} L${f(b[0] + dx)} ${f(b[1] + dy)}" fill="none" stroke="${c}" stroke-width="${f(taper)}" stroke-linecap="round" opacity="${o}"/>`;
      }
    }
    return s;
  };
  let s = rootStroke(branch, 4.5);
  s += rootStroke(spine, 7);
  // it dips under the ground and comes up: a dirt tongue over one segment
  s += `<path d="${blob(spine[5][0], spine[5][1], 7, 4, R, 7, 0.3)}" fill="${P.earth}" opacity="0.8"/>`;
  // the trunk stub it comes from
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="${P.earthDark}"/><circle cx="${f(x - 1)}" cy="${f(y - 1.5)}" r="5" fill="${mix(P.earth, P.rock, 0.25)}"/><circle cx="${f(x - 2)}" cy="${f(y - 2.5)}" r="2.2" fill="${lit(P.earthLit, 0.3)}" opacity="0.8"/>`;
  return s;
}

/**
 * A bush: lobes clustered on a dark base, the NW lobes lit, one glint each, a contact shadow.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 */
function bush(x, y, r, R) {
  let s = `<ellipse cx="${f(x + 4)}" cy="${f(y + r * 0.6)}" rx="${f(r * 1.15)}" ry="${f(r * 0.55)}" fill="${P.shadow}" opacity="0.35"/>`;
  s += `<path d="${blob(x, y + 1, r * 1.1, r * 0.85, R, 9, 0.2)}" fill="${P.plantDark}"/>`;
  /** @type {Pt[]} */
  const lobes = [
    [x - r * 0.45, y - r * 0.3],
    [x + r * 0.4, y - r * 0.25],
    [x - r * 0.1, y + r * 0.3],
    [x + r * 0.55, y + r * 0.35],
    [x - r * 0.6, y + r * 0.35],
    [x + 0, y - r * 0.55],
  ];
  for (const [lx, ly] of lobes) {
    const sunward = lx - x + (ly - y) < 0;
    const tone = sunward ? P.plantLit : P.plant;
    s += `<path d="${blob(lx, ly, r * 0.48, r * 0.4, R, 7, 0.25)}" fill="${tone}"/>`;
    s += `<path d="${blob(lx - r * 0.12, ly - r * 0.12, r * 0.18, r * 0.12, R, 6, 0.3)}" fill="${lit(tone, 0.3)}" opacity="0.8"/>`;
  }
  s += `<path d="${blob(x, y + 1, r * 1.1, r * 0.85, R, 9, 0.2)}" fill="none" stroke="${P.ink}" stroke-width="1.5" opacity="0.8"/>`;
  return s;
}

/**
 * 7. Nature components on the jungle floor: a boulder, a root from a trunk, two ferns and a bush,
 * each with a designed silhouette, grouped as they would grow (the fern in the boulder's lee),
 * on ground cover (rosettes, tufts, darker patches).
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 */
function nature(x, y, w, h, R) {
  let s = groundBed(x, y, w, h, R);
  s += `<path d="${blob(x + w * 0.5, y + h * 0.5, w * 0.3, h * 0.3, R, 10, 0.3)}" fill="${P.earth}" opacity="0.35"/>`;
  s += undergrowth(x, y, w, h, R, () => 0.75);
  s += root(x + w * 0.17, y + h * 0.3, R);
  s += boulder(x + w * 0.5, y + h * 0.42, 18, R, 16);
  s += fern(x + w * 0.5 + 30, y + h * 0.42 + 14, 13, R);
  s += fern(x + w * 0.2, y + h * 0.78, 10, R);
  s += bush(x + w * 0.8, y + h * 0.6, 16, R);
  for (let i = 0; i < 7; i++) {
    s += tuft(x + 8 + R() * (w - 16), y + 8 + R() * (h - 16), 4 + R() * 2, R);
  }
  for (let i = 0; i < 5; i++) {
    s += pebble(x + 8 + R() * (w - 16), y + 8 + R() * (h - 16), 1.5 + R() * 1.5, R, P.rock);
  }
  s += grain(x, y, w, h, 0.3, 0.1);
  return s;
}

// ------------------------------------------------------------- vegetation
// The jungle pass: what grows on the dirt and into the ruins. Large forms first (patches, the
// canopy), clumps after, single blades last (§14.3). Everything stays olive and low chroma, so
// the nature green of a skill and the team hues stay the loudest things (visual-style.md §9).

/**
 * A leaf rosette: five to eight leaves radiating flat from a dark heart, the sunward ones lit.
 * The jungle's low undergrowth, cheap enough to scatter.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 */
function rosette(x, y, r, R) {
  let s = `<ellipse cx="${f(x + 1.5)}" cy="${f(y + 1.5)}" rx="${f(r)}" ry="${f(r * 0.6)}" fill="${P.shadow}" opacity="0.25"/>`;
  const n = 5 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + R() * 0.5;
    const L = r * (0.7 + R() * 0.5);
    const cx = x + Math.cos(a) * L * 0.55,
      cy = y + Math.sin(a) * L * 0.45;
    const sunward = Math.cos(a - Math.PI * 1.25) > 0;
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(L * 0.5)}" ry="${f(r * 0.28)}" fill="${sunward ? P.plantLit : P.plant}" transform="rotate(${f((a * 180) / Math.PI)} ${f(cx)} ${f(cy)})"/>`;
  }
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.22)}" fill="${P.plantDark}"/>`;
  return s;
}

/**
 * A vine: a dark stem from (x, y) heading in direction `a` for `len`, swaying and pulling back
 * to its heading, leaves alternating along it, the sunward ones lit. Draped over walls, deck
 * edges and broken tops: it is how the ruin reads as overgrown rather than merely old.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} a  heading in radians (down the screen is PI / 2)
 * @param {number} len
 * @param {() => number} R
 */
function vine(x, y, a, len, R) {
  /** @type {Pt[]} */
  const pts = [[x, y]];
  let dir = a;
  const step = 6;
  for (let i = 0; i < len / step; i++) {
    dir += (R() - 0.5) * 0.7 + (a - dir) * 0.3;
    const l = pts[pts.length - 1];
    pts.push([l[0] + Math.cos(dir) * step, l[1] + Math.sin(dir) * step]);
  }
  const d = smooth(pts, false);
  let s = `<path d="${d}" fill="none" stroke="${P.shadow}" stroke-width="2.4" opacity="0.3" transform="translate(1.5 2)"/>`;
  s += `<path d="${d}" fill="none" stroke="${P.plantDark}" stroke-width="1.9" stroke-linecap="round"/>`;
  for (let i = 1; i < pts.length; i++) {
    const lx = pts[i][0],
      ly = pts[i][1];
    const ang = Math.atan2(ly - pts[i - 1][1], lx - pts[i - 1][0]) + (i % 2 ? 1.1 : -1.1);
    const cx = lx + Math.cos(ang) * 3,
      cy = ly + Math.sin(ang) * 3;
    const sunward = Math.cos(ang - Math.PI * 1.25) > 0;
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="3.8" ry="2.1" fill="${sunward ? P.plantLit : P.plant}" stroke="${P.plantDark}" stroke-width="0.5" transform="rotate(${f((ang * 180) / Math.PI)} ${f(cx)} ${f(cy)})"/>`;
  }
  return s;
}

/**
 * A hanging root: down a wall face from the top (x, y), `drop` to the ground, then a short run
 * over it; four nested tapered strokes like the floor root, in earth tones, so a root over
 * masonry reads as wood, not as a vine.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} drop
 * @param {() => number} R
 */
function hangingRoot(x, y, drop, R) {
  /** @type {Pt[]} */
  const pts = [[x, y - 4]];
  const n = 5;
  for (let i = 1; i <= n; i++) {
    pts.push([x + Math.sin(i * 1.7) * 1.4 + (R() - 0.5) * 1.6, y + (drop * i) / n]);
  }
  let gx = x,
    gy = y + drop,
    a = Math.PI / 2 + (R() - 0.5) * 1.4;
  for (let i = 0; i < 3; i++) {
    a += (R() - 0.5) * 0.9;
    gx += Math.cos(a) * 9;
    gy += Math.abs(Math.sin(a)) * 5 + 1;
    pts.push([gx, gy]);
  }
  /** @type {[number, number, number, string, number][]} */
  const layers = [
    [5.5, 2.5, 3.5, P.shadow, 0.35],
    [5, 0, 0, P.earthDark, 1],
    [3.5, -0.4, -0.7, mix(P.earth, P.rock, 0.3), 1],
    [1.4, -1, -1.6, lit(P.earthLit, 0.3), 0.9],
  ];
  let s = "";
  for (const [width, dx, dy, c, o] of layers) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i],
        p1 = pts[i + 1];
      const taper = width * (1 - (i / pts.length) * 0.75);
      s += `<path d="M${f(p0[0] + dx)} ${f(p0[1] + dy)} L${f(p1[0] + dx)} ${f(p1[1] + dy)}" fill="none" stroke="${c}" stroke-width="${f(taper)}" stroke-linecap="round" opacity="${o}"/>`;
    }
  }
  return s;
}

/**
 * Ground cover: undergrowth on the dirt. Large forms first (broad low-contrast patches a shade
 * darker and greener than the earth), then clumps (rosettes and tall tufts), then single blades.
 * `weight(px, py)` in 0..1 is the density at a point: the sheet keeps the fight's floor at 0
 * and grows to 1 at its edges, so the cover frames the arena and never sits under a body.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {() => number} R
 * @param {(px: number, py: number) => number} [weight]
 */
function undergrowth(x, y, w, h, R, weight = () => 1) {
  let s = "";
  const area = (w * h) / 10000;
  for (let i = 0; i < 9 * area; i++) {
    const px = x + R() * w,
      py = y + R() * h;
    if (R() > weight(px, py)) {
      continue;
    }
    s += `<path d="${blob(px, py, 14 + R() * 22, 8 + R() * 12, R, 11, 0.35)}" fill="${P.plantDark}" opacity="${f(0.22 + R() * 0.16)}"/>`;
  }
  for (let i = 0; i < 34 * area; i++) {
    const px = x + R() * w,
      py = y + R() * h;
    if (R() > weight(px, py)) {
      continue;
    }
    const kind = R();
    s +=
      kind < 0.2
        ? fern(px, py, 6 + R() * 3, R)
        : kind < 0.65
          ? rosette(px, py, 4 + R() * 4, R)
          : tuft(px, py, 5 + R() * 4, R);
  }
  for (let i = 0; i < 40 * area; i++) {
    const px = x + R() * w,
      py = y + R() * h;
    if (R() > weight(px, py) * 0.8) {
      continue;
    }
    s += tuft(px, py, 2.5 + R() * 2, R);
  }
  return s;
}

/**
 * A canopy: a tree crown seen from above, hanging in from the sheet's edge at height `hgt`.
 * The sun's double shade on the ground first (visual-style.md, overhangs), then the crown's
 * darker underside peeking out along the south-east as a thin eave, the dark base, lobes
 * clustered on it with the north-west ones lit and a glint each, a few single leaves, and an
 * ink outline. The trunk is under it and not seen.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {() => number} R
 * @param {number} [hgt]
 */
function canopy(x, y, r, R, hgt = 40) {
  const base = blob(x, y, r, r * 0.88, R, 13, 0.18);
  let s = sunShadow(base, hgt);
  s += `<path d="${base}" fill="${shade(P.plantDark, 0.45)}" transform="translate(3 3)"/>`;
  s += `<path d="${base}" fill="${P.plantDark}"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + R() * 0.4,
      d = r * (i < 8 ? 0.6 : 0.2) * (0.8 + R() * 0.3);
    const lx = x + Math.cos(a) * d,
      ly = y + Math.sin(a) * d * 0.88;
    const sunward = lx - x + (ly - y) < -r * 0.1;
    const tone = sunward
      ? lit(P.plantLit, 0.12)
      : lx - x + (ly - y) > r * 0.5
        ? P.plantDark
        : P.plant;
    const lr = r * (0.26 + R() * 0.1);
    s += `<path d="${blob(lx, ly, lr, lr * 0.85, R, 8, 0.28)}" fill="${tone}"/>`;
    if (sunward) {
      s += `<path d="${blob(lx - lr * 0.3, ly - lr * 0.3, lr * 0.35, lr * 0.22, R, 6, 0.3)}" fill="${lit(tone, 0.3)}" opacity="0.8"/>`;
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = R() * Math.PI * 2,
      d = R() * r * 0.85;
    const lx = x + Math.cos(a) * d,
      ly = y + Math.sin(a) * d * 0.88;
    const sunward = lx - x + (ly - y) < 0;
    s += `<ellipse cx="${f(lx)}" cy="${f(ly)}" rx="3.4" ry="1.8" fill="${sunward ? P.plantLit : P.plantDark}" opacity="0.8" transform="rotate(${f(R() * 180)} ${f(lx)} ${f(ly)})"/>`;
  }
  s += `<path d="${base}" fill="none" stroke="${P.ink}" stroke-width="1.6" opacity="0.85"/>`;
  return s;
}

// --------------------------------------------------------- figure, telegraph
/**
 * A stacked figure as the camera sees it: contact shadow, cape, team-coloured robe shaded dark at
 * the feet, helmet, glyph badge on top, 1.5 px ink outline; the Dervish swings a scythe.
 *
 * @param {number} x
 * @param {number} y
 * @param {string} team
 * @param {{ swing?: boolean, face?: number }} [opt]
 */
function figure(x, y, team, opt = {}) {
  const face = opt.face ?? 0; // radians, where it looks
  const gid = uid("f");
  let s = `<linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${shade(team, 0.55)}"/><stop offset="0.55" stop-color="${team}"/><stop offset="1" stop-color="${lit(team, 0.15)}"/></linearGradient>`;
  s += `<ellipse cx="${f(x + 5)}" cy="${f(y + 6)}" rx="13" ry="8" fill="${P.shadow}" opacity="0.35"/>`;
  // cape: hangs behind, away from where it faces
  const cx = x - Math.cos(face) * 9,
    cy = y - Math.sin(face) * 6 + 6;
  s += `<path d="${smooth(
    [
      [cx - 8, cy - 6],
      [cx + 8, cy - 6],
      [cx + 9, cy + 7],
      [cx, cy + 10],
      [cx - 9, cy + 7],
    ],
    true,
  )}" fill="${shade(team, 0.45)}" stroke="${P.ink}" stroke-width="1.5"/>`;
  // body: shoulders wide, robe to the feet
  s += `<path d="${smooth(
    [
      [x - 11, y - 8],
      [x + 11, y - 8],
      [x + 9, y + 10],
      [x, y + 13],
      [x - 9, y + 10],
    ],
    true,
  )}" fill="url(#${gid})" stroke="${P.ink}" stroke-width="1.6"/>`;
  // helmet and badge
  s += `<circle cx="${f(x)}" cy="${f(y - 6)}" r="7" fill="#8e97a2" stroke="${P.ink}" stroke-width="1.4"/><circle cx="${f(x - 2)}" cy="${f(y - 8)}" r="3" fill="#c7ced6" opacity="0.8"/>`;
  s += `<circle cx="${f(x)}" cy="${f(y - 6)}" r="4.5" fill="#1c2128"/><path d="M${f(x - 2.4)} ${f(y - 4)} Q${f(x)} ${f(y - 11)} ${f(x + 2.6)} ${f(y - 7.5)}" fill="none" stroke="#e8e2d2" stroke-width="1.1"/>`;
  if (opt.swing) {
    // the scythe: a dark shaft and a pale blade, with its sweep as a translucent arc
    const sx = x + Math.cos(face) * 12,
      sy = y + Math.sin(face) * 8;
    s += `<path d="M${f(sx)} ${f(sy + 8)} A26 26 0 0 1 ${f(sx + 24)} ${f(sy - 16)}" fill="none" stroke="#cfe6ea" stroke-width="7" opacity="0.28" stroke-linecap="round"/>`;
    s += `<path d="M${f(x + 2)} ${f(y + 4)} L${f(sx + 14)} ${f(sy - 9)}" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/>`;
    s += `<path d="M${f(sx + 14)} ${f(sy - 9)} Q${f(sx + 26)} ${f(sy - 12)} ${f(sx + 22)} ${f(sy - 24)}" fill="none" stroke="#dfe6ea" stroke-width="2.6" stroke-linecap="round"/><path d="M${f(sx + 14)} ${f(sy - 9)} Q${f(sx + 26)} ${f(sy - 12)} ${f(sx + 22)} ${f(sy - 24)}" fill="none" stroke="${P.ink}" stroke-width="4" opacity="0.5" transform="translate(0.8 0.8)"/>`;
  }
  return s;
}

/**
 * A telegraph: the strike ring at 2.5 × 2 px while it telegraphs, danger orange, a faint fill.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} r
 */
function telegraph(x, y, r) {
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${P.danger}" opacity="0.14"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${P.danger}" stroke-width="${f(5 / PX)}" opacity="0.95"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r - 6)}" fill="none" stroke="${P.danger}" stroke-width="0.8" opacity="0.4" stroke-dasharray="3 4"/>`;
}

// ------------------------------------------------------------------ sheets
/** @type {{ key: string, name: string, at: [number, number], draw: typeof stoneFloor }[]} */
const ELEMENTS = [
  {
    key: "stone",
    name: "1 stone floor — north forecourt flagstones",
    at: [2700, 730],
    draw: stoneFloor,
  },
  {
    key: "dirt",
    name: "2 dirt and grass into stone — west camp's edge",
    at: [900, 1400],
    draw: dirtGrass,
  },
  {
    key: "water",
    name: "3 water on a rocky shore — the north ford",
    at: [2210, 1050],
    draw: waterShore,
  },
  {
    key: "wall",
    // the only walls with a top and a face on this map are the two camp walls, and both sit
    // under a vine canopy overhang, which today's render draws as a field of grey leaf clumps
    // at the overhang's layer height: that is what today's crop shows
    name: "4 a wall with thickness — camp wall under vines",
    at: [570, 1945],
    draw: thickWall,
  },
  { key: "ruin", name: "5 a ruined wall — the west colonnade", at: [1750, 1640], draw: ruinedWall },
  {
    key: "stair",
    name: "6 deck edge and stair — pyramid south stair",
    at: [2700, 1900],
    draw: deckStair,
  },
  {
    key: "nature",
    name: "7 rock, root, fern, bush, ground cover — east bank",
    at: [3620, 1950],
    draw: nature,
  },
];

const FONT = `font-family="DejaVu Sans, Liberation Sans, sans-serif"`;

/**
 * @param {number} w  units
 * @param {number} h
 * @param {string} body
 */
const svgDoc = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${f(w * PX)}" height="${f(h * PX)}" viewBox="0 0 ${f(w)} ${f(h)}"><defs>${grainDefs()}</defs><rect width="${f(w)}" height="${f(h)}" fill="#10151c"/>${body}</svg>`;

/**
 * @param {string} base  path without extension
 * @param {string} svg
 */
function render(base, svg) {
  writeFileSync(`${base}.svg`, svg);
  execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
  execFileSync("magick", [
    `${base}.png`,
    "-strip",
    "-colors",
    "255",
    "-define",
    "png:compression-level=9",
    `${base}.png`,
  ]);
  rmSync(`${base}.svg`);
  return statSync(`${base}.png`).size;
}

/**
 * A panel of element `i` at (x, y), clipped to PANEL, with its caption above.
 *
 * @param {number} i
 * @param {number} x
 * @param {number} y
 * @param {string} caption
 */
function panel(i, x, y, caption) {
  const e = ELEMENTS[i];
  const id = uid("v");
  return `<text x="${f(x)}" y="${f(y - 3.5)}" ${FONT} font-size="7.5" fill="#d9dde2">${caption}</text><clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${PANEL.w}" height="${PANEL.h}"/></clipPath><g clip-path="url(#${id})" filter="url(#gamelight)">${e.draw(x, y, PANEL.w, PANEL.h, rng(4924 + i * 97))}</g><rect x="${f(x)}" y="${f(y)}" width="${PANEL.w}" height="${PANEL.h}" fill="none" stroke="#2a313b" stroke-width="0.8"/>`;
}

/**
 * The light Jungle Ruins' renderer multiplies an outdoor, unlit-by-torch point by, from the
 * map's lighting block, per lightAt() in apps/web/src/render/lighting-model.ts: ambient colour
 * times its intensity, plus the sun's colour times its intensity times the sine of its
 * elevation; the brightest channel over 255 is the intensity, the rest the hue. Each channel
 * as a 0..1 multiplier, so the designs in the compare image sit under the same light as
 * today's crops do.
 *
 * @returns {[number, number, number]}
 */
function outdoorTint() {
  /** @type {unknown} */
  const raw = JSON.parse(readFileSync("packages/game-maps/maps/jungle-ruins/map.json", "utf8"));
  const { lighting } =
    /** @type {{ lighting: { ambient: { colour: number, intensity: number }, sun: { colour: number, intensity: number, elevationDeg: number } } }} */ (
      raw
    );
  /** @type {(c: number, k: number) => [number, number, number]} */
  const scaled = (c, k) => [((c >> 16) & 255) * k, ((c >> 8) & 255) * k, (c & 255) * k];
  const a = scaled(lighting.ambient.colour, lighting.ambient.intensity);
  const s = scaled(
    lighting.sun.colour,
    lighting.sun.intensity * Math.sin((lighting.sun.elevationDeg * Math.PI) / 180),
  );
  return [
    Math.min(1, (a[0] + s[0]) / 255),
    Math.min(1, (a[1] + s[1]) / 255),
    Math.min(1, (a[2] + s[2]) / 255),
  ];
}

/**
 * Today's rendering of element `i`, cropped from the map-shot grid, as a data URI; undefined
 * without shots. The grid is map-shot's: cells 1280×720 px at the default camera, overlapping
 * 10 %, the first and last flush with the map's edges.
 *
 * @param {number} i
 * @param {string} dir
 */
function todayCrop(i, dir) {
  const [wx, wy] = ELEMENTS[i].at;
  /** @type {(length: number, view: number) => number[]} */
  const centres = (length, view) => {
    if (length <= view) {
      return [length / 2];
    }
    const step = view * (1 - CELL.overlap);
    const count = Math.ceil((length - view) / step) + 1;
    return Array.from({ length: count }, (_, k) =>
      Math.min(view / 2 + k * step, length - view / 2),
    );
  };
  const xs = centres(MAP.w, CELL.w),
    ys = centres(MAP.h, CELL.h);
  const left = wx - PANEL.w / 2,
    top = wy - PANEL.h / 2;
  const c = xs.findIndex((cx) => left >= cx - CELL.w / 2 && left + PANEL.w <= cx + CELL.w / 2);
  const r = ys.findIndex((cy) => top >= cy - CELL.h / 2 && top + PANEL.h <= cy + CELL.h / 2);
  const file = join(dir, `jungle-ruins-grid-${r}-${c}.png`);
  if (c < 0 || r < 0 || !existsSync(file)) {
    console.error(`no cell for ${ELEMENTS[i].key} at ${wx},${wy} (${file})`);
    return undefined;
  }
  const px = Math.round((left - (xs[c] - CELL.w / 2)) * PX),
    py = Math.round((top - (ys[r] - CELL.h / 2)) * PX);
  const crop = execFileSync("magick", [
    file,
    "-crop",
    `${Math.round(PANEL.w * PX)}x${Math.round(PANEL.h * PX)}+${px}+${py}`,
    "+repage",
    "png:-",
  ]);
  return `data:image/png;base64,${crop.toString("base64")}`;
}

// 1. the compare image: seven rows, today | design
{
  const gap = 6,
    cap = 12;
  const W = gap * 3 + PANEL.w * 2;
  const H = gap + ELEMENTS.length * (cap + PANEL.h + gap);
  const tint = outdoorTint();
  let body = `<filter id="gamelight" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${f(tint[0])} 0 0 0 0  0 ${f(tint[1])} 0 0 0  0 0 ${f(tint[2])} 0 0  0 0 0 1 0"/></filter>`;
  console.log(
    `designs under Jungle Ruins' outdoor light: multiply by ${tint.map((v) => v.toFixed(3)).join(", ")}`,
  );
  ELEMENTS.forEach((e, i) => {
    const y = gap + cap + i * (cap + PANEL.h + gap);
    const uri = options.shots === undefined ? undefined : todayCrop(i, options.shots);
    body += `<text x="${gap}" y="${f(y - 3.5)}" ${FONT} font-size="7.5" fill="#d9dde2">${e.name}</text>`;
    body += `<text x="${f(gap * 2 + PANEL.w)}" y="${f(y - 3.5)}" ${FONT} font-size="7.5" fill="#d9dde2">authored vector design</text>`;
    body +=
      uri === undefined
        ? `<rect x="${gap}" y="${f(y)}" width="${PANEL.w}" height="${PANEL.h}" fill="#1a2028"/><text x="${f(gap + PANEL.w / 2)}" y="${f(y + PANEL.h / 2)}" ${FONT} font-size="7" fill="#6c747a" text-anchor="middle">today: run with --shots &lt;map-shot dir&gt;</text>`
        : `<image x="${gap}" y="${f(y)}" width="${PANEL.w}" height="${PANEL.h}" href="${uri}"/>`;
    body += `<rect x="${gap}" y="${f(y)}" width="${PANEL.w}" height="${PANEL.h}" fill="none" stroke="#2a313b" stroke-width="0.8"/>`;
    body += panel(i, gap * 2 + PANEL.w, y, "");
  });
  const bytes = render(join(out, "4924-map2-research-compare"), svgDoc(W, H, body));
  console.log(
    `4924-map2-research-compare.png ${Math.round(W * PX)}×${Math.round(H * PX)} ${Math.round(bytes / 1024)} KB`,
  );
}

// 2. the sheet: one scene, the seven together at 1× with a fight and a telegraph over them
{
  const W = 800 / PX, // ≤ 800 px wide
    H = 400;
  const R = rng(4924);
  let s = dirtGrass(0, 0, W, H, R, { stone: false });
  // the stone floor: an irregular paved court in the middle, dirt lapping its edge
  const court = { x: 300, y: 215, rx: 150, ry: 85 };
  // ground cover on the dirt: none on the court and its surround, full at the sheet's edges
  /** @type {(px: number, py: number) => number} */
  const cover = (px, py) =>
    Math.min(
      1,
      Math.max(0, (Math.hypot((px - court.x) / court.rx, (py - court.y) / court.ry) - 1.25) / 1.1),
    );
  s += undergrowth(0, 0, W, H, R, cover);
  const cid = uid("q");
  s += `<clipPath id="${cid}"><path d="${blob(court.x, court.y, court.rx, court.ry, R, 14, 0.12)}"/></clipPath><g clip-path="url(#${cid})">${stoneFloor(court.x - court.rx - 20, court.y - court.ry - 10, court.rx * 2 + 40, court.ry * 2 + 20, R)}</g>`;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const ex = court.x + Math.cos(a) * court.rx,
      ey = court.y + Math.sin(a) * court.ry;
    s += `<path d="${blob(ex, ey, 10 + R() * 10, 5 + R() * 6, R, 8, 0.45)}" fill="${P.earth}" opacity="${f(0.35 + R() * 0.3)}"/>`;
  }
  // grass in the floor's cracks: small tufts and moss in the seams at the court's rim, well
  // outside the ring and the figures
  for (let i = 0; i < 22; i++) {
    const a = R() * Math.PI * 2,
      t = 0.74 + R() * 0.2;
    const px = court.x + Math.cos(a) * court.rx * t,
      py = court.y + Math.sin(a) * court.ry * t;
    s += tuft(px, py, 2.5 + R() * 1.5, R);
    if (R() < 0.4) {
      s += `<path d="${blob(px + 3, py + 1, 3 + R() * 3, 1.4, R, 6, 0.4)}" fill="${P.moss}" opacity="0.7"/>`;
    }
  }
  // every element keeps its own orientation, so the sun stays at 315°: the wall with its corner
  // top-left, the deck and its stair along the top edge right, the water bottom-left, the ruin
  // bottom-right
  const wid = uid("q");
  s += `<clipPath id="${wid}"><path d="${blob(50, 385, 200, 120, R, 12, 0.15)}"/></clipPath><g clip-path="url(#${wid})">${waterShore(-130, 240, 400, 260, R)}</g>`;
  const wallId = uid("q");
  s += `<clipPath id="${wallId}"><rect x="0" y="0" width="256" height="130"/></clipPath><g clip-path="url(#${wallId})">${thickWall(10, -14, 276, 150, R)}</g>`;
  const deckId = uid("q");
  s += `<clipPath id="${deckId}"><rect x="299" y="0" width="${f(W - 299)}" height="125"/></clipPath><g clip-path="url(#${deckId})">${deckStair(299, -30, W - 299, 160, R)}</g>`;
  const ruinId = uid("q");
  s += `<clipPath id="${ruinId}"><path d="${blob(575, 335, 165, 64, R, 12, 0.15)}"/></clipPath><g clip-path="url(#${ruinId})">${ruinedWall(420, 250, 300, 160, R)}</g>`;
  // more growing into the ruin: undergrowth rooted along its bare foundation
  s += undergrowth(540, 280, 170, 24, R, () => 0.8);
  s += fern(500, 342, 9, R);
  // canopies hanging in from the west and east edges, their shade over the dirt and the shore,
  // so the arena reads as a clearing under trees
  s += canopy(14, 200, 60, R, 40);
  s += canopy(W + 6, 183, 44, R, 36);
  // nature in the dirt between them
  s += root(560, 190, R);
  s += boulder(90, 180, 15, R, 13);
  s += fern(118, 194, 12, R);
  s += bush(480, 155, 14, R);
  s += bush(115, 238, 14, R);
  s += fern(640, 215, 11, R);
  // the fight: a Dervish (friend) swinging at a foe, a telegraph on the floor between them
  s += telegraph(310, 215, 40);
  s += figure(255, 228, P.friend, { swing: true, face: 0 });
  s += figure(352, 192, P.foe, { face: Math.PI });
  s += `<text x="6" y="${f(H - 5)}" ${FONT} font-size="7.5" fill="#d9dde2" opacity="0.9">Jungle Ruins · the seven elements at 1× (default camera, 640) · sun 315° · #4924</text>`;
  const bytes = render(join(out, "4924-map2-research-sheet"), svgDoc(W, H, s));
  console.log(
    `4924-map2-research-sheet.png ${Math.round(W * PX)}×${Math.round(H * PX)} ${Math.round(bytes / 1024)} KB`,
  );
}
