/* eslint-disable -- a raster study generator: untyped helpers, numbers everywhere. */
// Draws the gothic texture-pack study (#4291): a floor, a wall top and a wall
// face per biome, each GENERATED from a plain material description (palette,
// pattern, scale, noise octaves, wear, seed), then lit, fogged and put under
// the gameplay marks, and finally composed on a cut of every real map. A
// design reference, not a game asset. Deterministic: no Math.random, the same
// output every run.
//
//   node scripts/assets/texture-pack-study.mjs
//
// Writes docs/art/texture-pack-study-*.png and docs/art/texture-pack-study.md.
// Maps are read from packages/game-maps/maps/<id>/map.json. The material
// descriptions below are the proposal; the .md prints them as data.
//
// A PNG is only ever an output. `bakeTile(material)` is the whole algorithm:
// periodic value noise, periodic Voronoi and brick courses, shaded by the
// same few terms (mortar, bevel, tone, grime, cracks, moss). It takes plain
// numbers, so the implementation cards port it.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const outBase = join(root, "docs", "art", "texture-pack-study");
const tmp = join(tmpdir(), "texture-pack-study");
mkdirSync(tmp, { recursive: true });
const OUTLINE = [8, 8, 10];
const TILE = 128;

// ---------------------------------------------------------------------------
// Colour: the arena's gothic grade (arena-palette.ts, GOTHIC_GRADE), ported.

const GRADE = { value: 0.94, saturation: 0.6, contrast: 1.08, from: 0.45, to: 0.75 };
const hex = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
function grade(n) {
  const [R, G, B] = hex(n).map((v) => v / 255);
  const hi = Math.max(R, G, B);
  const lo = Math.min(R, G, B);
  const light = (hi + lo) / 2;
  const chroma = hi - lo;
  const hue =
    chroma === 0
      ? 0
      : hi === R
        ? ((G - B) / chroma + 6) % 6
        : hi === G
          ? (B - R) / chroma + 2
          : (R - G) / chroma + 4;
  const l = Math.max(0, Math.min(1, GRADE.value * (0.5 + GRADE.contrast * (light - 0.5))));
  const rise = Math.max(0, Math.min(1, (light - GRADE.from) / (GRADE.to - GRADE.from)));
  const kept = GRADE.saturation + (1 - GRADE.saturation) * rise * rise * (3 - 2 * rise);
  const reach = Math.min(chroma * kept, 2 * Math.min(l, 1 - l)) / 2;
  const ch = (k0) => {
    const k = (k0 + hue * 2) % 12;
    return Math.round((l - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
  };
  return [ch(0), ch(8), ch(4)];
}
const mul = (c, f) => c.map((v) => Math.max(0, Math.min(255, v * f)));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => {
  const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// ---------------------------------------------------------------------------
// Deterministic periodic noise: every field wraps at the tile, so a tile
// is seamless by construction, not by luck.

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function lattice(seed, ix, iy) {
  let h = Math.imul(seed ^ Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
/** Value noise in [0,1) over a unit tile with `freq` cells per side (an integer). */
function noiseP(seed, u, v, freq) {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const w = (n) => ((n % freq) + freq) % freq;
  const a = lattice(seed, w(ix), w(iy));
  const b = lattice(seed, w(ix + 1), w(iy));
  const c = lattice(seed, w(ix), w(iy + 1));
  const d = lattice(seed, w(ix + 1), w(iy + 1));
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/** Octaves [{freq, amp}] summed and normalised to [0,1). */
function fbm(seed, u, v, octaves) {
  let s = 0;
  let t = 0;
  octaves.forEach((o, i) => {
    s += o.amp * noiseP(seed + i * 101, u, v, o.freq);
    t += o.amp;
  });
  return s / t;
}

// ---------------------------------------------------------------------------
// Patterns. Each returns, per pixel: id (cell hash), edge (px to the nearest
// joint) and gx, gy (unit vector from the cell's centre: which way the cell's
// face tilts, so the bevel can catch the light).

/** Periodic Voronoi on an n x n grid; `hexRows` offsets every other row (columns of basalt). */
function voronoiPattern(seed, n, jitter, hexRows) {
  const pts = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const ox = hexRows && j % 2 ? 0.5 : 0;
      pts.push({
        x: (i + 0.5 + ox + (lattice(seed, i, j) - 0.5) * jitter) / n,
        y: (j + 0.5 + (lattice(seed + 7, i, j) - 0.5) * jitter) / n,
        id: lattice(seed + 13, i, j),
      });
    }
  }
  return (px, py) => {
    const u = (px + 0.5) / TILE;
    const v = (py + 0.5) / TILE;
    let f1 = 1e9;
    let f2 = 1e9;
    let best = pts[0];
    let bdx = 0;
    let bdy = 0;
    const ci = Math.floor(u * n);
    const cj = Math.floor(v * n);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const ii = (((ci + di) % n) + n) % n;
        const jj = (((cj + dj) % n) + n) % n;
        const p = pts[jj * n + ii];
        const wx = Math.floor((ci + di) / n);
        const wy = Math.floor((cj + dj) / n);
        const dx = (u - (p.x + wx)) * TILE;
        const dy = (v - (p.y + wy)) * TILE;
        const d = Math.hypot(dx, dy);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          best = p;
          bdx = dx;
          bdy = dy;
        } else if (d < f2) f2 = d;
      }
    }
    const len = Math.hypot(bdx, bdy) || 1;
    return { id: best.id, edge: (f2 - f1) / 2, gx: bdx / len, gy: bdy / len, d: f1 };
  };
}
/** Brick or block courses: `rows` courses, `cols` blocks, every other row shifted by half. */
function coursePattern(seed, rows, cols, stagger) {
  return (px, py) => {
    const rh = TILE / rows;
    const row = Math.floor(py / rh);
    const bw = TILE / cols;
    const shift = stagger && row % 2 ? bw / 2 : 0;
    const col = Math.floor((px + shift) / bw);
    const x = px + shift - col * bw;
    const y = py - row * rh;
    const edge = Math.min(x, bw - x, y, rh - y);
    const gx = (x - bw / 2) / (bw / 2);
    const gy = (y - rh / 2) / (rh / 2);
    const colw = ((col % cols) + cols) % cols;
    return { id: lattice(seed, colw, row), edge, gx, gy, d: 0 };
  };
}
/** No joints: ground without cells (earth, sand, snow). */
const noJoints = () => ({ id: 0.5, edge: 99, gx: 0, gy: 0, d: 0 });

const LIGHT = { x: -0.6, y: -0.8 }; // from the upper left, as the arena's sun

/**
 * Bakes one seamless TILE x TILE tile from a material description:
 * { pattern: {kind, ...}, palette: {base, alt, dark, wear, moss}, mortar,
 *   bevel, tone, grime: {octaves}, cracks, moss, ripple, seed }
 * Returns a Float32 RGB array (0..255).
 */
function bakeTile(m) {
  const P = m.pattern;
  const pat =
    P.kind === "voronoi"
      ? voronoiPattern(m.seed, P.n, P.jitter, P.hex)
      : P.kind === "course"
        ? coursePattern(m.seed, P.rows, P.cols, P.stagger)
        : noJoints;
  const pal = m.palette;
  const out = new Float32Array(TILE * TILE * 3);
  const octaves = m.grime.octaves;
  for (let py = 0; py < TILE; py++) {
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      const p = pat(px, py);
      // The cell's own tone, then slow grime over every cell.
      let col = mix(pal.base, pal.alt, Math.min(1, p.id * m.tone));
      const g = fbm(m.seed + 31, u, v, octaves);
      col = mul(col, 1 - m.grime.amount * (g - 0.35));
      // Ripples (sand, snow drift): a warped sine, lit from the light side.
      if (m.ripple) {
        const w = fbm(m.seed + 57, u, v, [{ freq: 4, amp: 1 }]);
        const s = Math.sin((v * m.ripple.waves + w * 1.7) * Math.PI * 2);
        col = mul(col, 1 + m.ripple.amp * s);
      }
      // Joints: a dark mortar line and a bevel that catches the light.
      const w0 = m.mortar;
      if (p.edge < w0) col = mix(col, pal.dark, 0.92);
      else if (p.edge < w0 + m.bevelWidth) {
        const k = 1 - (p.edge - w0) / m.bevelWidth;
        const face = -(p.gx * LIGHT.x + p.gy * LIGHT.y); // >0: faces the light
        col = mul(col, 1 + m.bevel * k * Math.max(-1, Math.min(1, face)) + 0.0);
        col = mix(col, pal.dark, 0.25 * k);
      }
      // Cracks: an iso-line of a warped noise, only where a coarse field allows it.
      if (m.cracks) {
        const a = noiseP(m.seed + 91, u, v, 6);
        const gate = noiseP(m.seed + 93, u, v, 3);
        if (Math.abs(a - 0.5) < 0.012 && gate > 1 - m.cracks) col = mix(col, pal.dark, 0.85);
      }
      // Moss: grows from the joints and low places, and never glows.
      if (m.moss) {
        const mm = fbm(m.seed + 71, u, v, [
          { freq: 4, amp: 1 },
          { freq: 8, amp: 0.5 },
          { freq: 16, amp: 0.25 },
        ]);
        const jointBias = 1 - Math.min(1, p.edge / 7);
        const t = Math.max(0, Math.min(1, (mm + 0.3 * jointBias - (1 - m.moss * 0.55)) * 4));
        col = mix(col, mul(pal.moss, 0.85 + 0.3 * g), t * 0.7);
      }
      // Wear: a lighter dusting on the cell's lit rim.
      const o = (py * TILE + px) * 3;
      out[o] = col[0];
      out[o + 1] = col[1];
      out[o + 2] = col[2];
    }
  }
  return out;
}
/** Bilinear sample of a tile at world (x, y); `scale` is world units per tile. */
function sample(tile, x, y, scale, out) {
  const fx = ((((x / scale) % 1) + 1) % 1) * TILE - 0.5;
  const fy = ((((y / scale) % 1) + 1) % 1) * TILE - 0.5;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const at = (xx, yy, c) =>
    tile[((((yy % TILE) + TILE) % TILE) * TILE + (((xx % TILE) + TILE) % TILE)) * 3 + c];
  for (let c = 0; c < 3; c++) {
    const a = at(x0, y0, c) + (at(x0 + 1, y0, c) - at(x0, y0, c)) * tx;
    const b = at(x0, y0 + 1, c) + (at(x0 + 1, y0 + 1, c) - at(x0, y0 + 1, c)) * tx;
    out[c] = a + (b - a) * ty;
  }
}

// ---------------------------------------------------------------------------
// The material descriptions. Plain data: this is what `game-maps` would hold.
// Colours are the arena's biome tones (arena-palette.ts), graded.

const TONES = {
  hall: { ground: 0x26303f, rock: 0x4b5a70, stone: 0xa0b2c7, plant: 0x4f5e3c },
  heights: { ground: 0x26303f, rock: 0x4b5a70, stone: 0xa0b2c7, plant: 0x4f5e3c },
  wilds: { ground: 0x2a3328, rock: 0x5b5f58, stone: 0x6a6a74, plant: 0x4f5e3c },
  desert: { ground: 0x3b3226, rock: 0x6e6252, stone: 0xc2b296, plant: 0x6a6448 },
  volcanic: { ground: 0x2b2421, rock: 0x4a4340, stone: 0x8c827a, plant: 0x5a5444 },
  snow: { ground: 0x7d8a8e, rock: 0x4d4a4a, stone: 0x9ea4ab, plant: 0x6a6a58 },
  marsh: { ground: 0x2a3430, rock: 0x54594f, stone: 0x6a6a74, plant: 0x5c5a3a },
  jungle: { ground: 0x232c26, rock: 0x5a5c52, stone: 0x6a6a74, plant: 0x545a38 },
  coast: { ground: 0x7d7358, rock: 0x5b6770, stone: 0xa49c88, plant: 0x6d6a3e },
  cavern: { ground: 0x232a33, rock: 0x4a5260, stone: 0x8a909c, plant: 0x4f4a5c },
};
const GR = { hall: grade(0x3a3834) };

/** A palette from a tone: base, a lighter alt, a dark joint colour. */
function palette(tone, plant, lift = 1) {
  const base = grade(tone);
  return {
    base: mul(base, lift),
    alt: mul(base, 1.28 * lift),
    dark: mul(base, 0.34),
    moss: mul(grade(plant), 0.95),
  };
}
const J = (kind, o) => ({ kind, ...o });
const OCT = (amount, f = [3, 6, 12, 24]) => ({
  amount,
  octaves: f.map((freq, i) => ({ freq, amp: 1 / 2 ** i })),
});

/**
 * Per biome: floor, top (wall top), face (wall face). `scale` is the world
 * units one 128 px tile covers; the floor's is the biggest, a wall's smallest.
 */
const MATERIALS = {
  hall: {
    label: "flagstone hall",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.38 }),
      tone: 0.55,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.8),
      cracks: 0.35,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.6),
      cracks: 0.2,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.2,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(0.9),
      cracks: 0.25,
      scale: 256,
    },
  },
  heights: {
    label: "cut slab, weathered",
    floor: {
      pattern: J("voronoi", { n: 3, jitter: 0.22 }),
      tone: 0.6,
      mortar: 1.8,
      bevelWidth: 4,
      bevel: 0.4,
      grime: OCT(1.0),
      cracks: 0.5,
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.9),
      cracks: 0.4,
      scale: 320,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.55,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.1),
      cracks: 0.4,
      scale: 320,
    },
  },
  wilds: {
    label: "mossy earth and stone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(1.5, [2, 4, 8, 16, 32]),
      moss: 0.45,
      cracks: 0,
      scale: 384,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 5, jitter: 0.6 }),
      tone: 0.7,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.0),
      moss: 0.55,
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.6,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.1),
      moss: 0.4,
      scale: 256,
    },
  },
  desert: {
    label: "sand and sandstone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(0.9, [2, 4, 8, 16]),
      ripple: { waves: 5, amp: 0.05 },
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.45,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.8),
      cracks: 0.3,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.2,
      bevelWidth: 2,
      bevel: 0.25,
      grime: OCT(1.0),
      cracks: 0.35,
      scale: 256,
    },
  },
  volcanic: {
    label: "basalt crust",
    floor: {
      pattern: J("voronoi", { n: 6, jitter: 0.2, hex: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.4,
      grime: OCT(0.9),
      cracks: 0.5,
      scale: 384,
    },
    top: {
      pattern: J("voronoi", { n: 4, jitter: 0.2, hex: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.45,
      grime: OCT(0.8),
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.25, hex: true }),
      tone: 0.55,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.45,
      grime: OCT(1.0),
      cracks: 0.3,
      scale: 256,
    },
  },
  snow: {
    label: "river ice and packed snow",
    floor: {
      lift: 0.42,
      pattern: J("voronoi", { n: 3, jitter: 0.7 }),
      tone: 0.35,
      mortar: 0.9,
      bevelWidth: 2,
      bevel: 0.15,
      grime: OCT(0.7, [2, 4, 8, 16]),
      cracks: 0.6,
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.3,
      mortar: 1.4,
      bevelWidth: 4,
      bevel: 0.3,
      grime: OCT(0.6),
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.3,
      mortar: 1.2,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.8),
      cracks: 0.3,
      scale: 256,
    },
  },
  marsh: {
    label: "wet silt and old stone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(1.4, [2, 4, 8, 16, 32]),
      moss: 0.25,
      scale: 384,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 4, jitter: 0.45 }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      moss: 0.35,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.55,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.2),
      moss: 0.3,
      scale: 256,
    },
  },
  jungle: {
    label: "moss-flag temple floor",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.4 }),
      tone: 0.5,
      mortar: 1.8,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      moss: 0.6,
      cracks: 0.4,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.9),
      moss: 0.5,
      cracks: 0.3,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.1),
      moss: 0.5,
      scale: 256,
    },
  },
  coast: {
    label: "wet sand and sea rock",
    floor: {
      lift: 0.62,
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(0.9, [2, 4, 8, 16]),
      ripple: { waves: 7, amp: 0.045 },
      scale: 448,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 5, jitter: 0.6 }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.8),
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.6,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.0),
      cracks: 0.3,
      scale: 256,
    },
  },
  cavern: {
    label: "cold slate",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.1),
      cracks: 0.45,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      cracks: 0.35,
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 3, jitter: 0.4 }),
      tone: 0.6,
      mortar: 1.3,
      bevelWidth: 3,
      bevel: 0.4,
      grime: OCT(1.2),
      cracks: 0.4,
      scale: 256,
    },
  },
};
const BIOMES = Object.keys(MATERIALS);

/** The full material of one slot of one biome, with a seed and a palette. */
function material(biome, slot, variant) {
  const d = MATERIALS[biome][slot];
  const t = TONES[biome];
  const tone = slot === "floor" ? t.ground : t.rock;
  const lift = (slot === "face" ? 0.52 : 1) * (d.lift ?? 1);
  const v = variant ?? { seed: hashString(biome + slot), scaleK: 1, wearK: 1 };
  const m = {
    ...d,
    palette: palette(tone, t.plant, lift * (v.liftK ?? 1)),
    seed: v.seed + hashString(slot),
    scale: Math.round(d.scale * v.scaleK),
  };
  if (d.cracks) m.cracks = Math.min(0.8, d.cracks * v.wearK);
  if (d.moss) m.moss = Math.min(0.85, d.moss * v.wearK);
  m.grime = { ...d.grime, amount: d.grime.amount };
  m.pattern = d.pattern;
  return m;
}
const tileCache = new Map();
let bakeMs = 0;
let bakeCount = 0;
function tileOf(m) {
  const key = JSON.stringify([
    m.pattern,
    m.seed,
    m.scale,
    m.palette,
    m.cracks,
    m.moss,
    m.ripple,
    m.grime,
    m.tone,
    m.mortar,
    m.bevel,
  ]);
  let t = tileCache.get(key);
  if (!t) {
    const t0 = performance.now();
    t = bakeTile(m);
    if (m.pebbles) pebbles(t, m);
    bakeMs += performance.now() - t0;
    bakeCount++;
    tileCache.set(key, t);
  }
  return t;
}
/** Small stones on plain ground: periodic dots, a dark rim and a lit side. */
function pebbles(t, m) {
  const n = 18;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (lattice(m.seed + 5, i, j) > 0.34) continue;
      const cx = ((i + lattice(m.seed + 6, i, j)) / n) * TILE;
      const cy = ((j + lattice(m.seed + 8, i, j)) / n) * TILE;
      const r = 1.2 + lattice(m.seed + 9, i, j) * 1.8;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > r + 0.8) continue;
          const x = (((Math.round(cx) + dx) % TILE) + TILE) % TILE;
          const y = (((Math.round(cy) + dy) % TILE) + TILE) % TILE;
          const o = (y * TILE + x) * 3;
          const lit = d > r ? 0.5 : 1 + (0.35 * -(dx * LIGHT.x + dy * LIGHT.y)) / (r + 1);
          for (let c = 0; c < 3; c++)
            t[o + c] = Math.min(255, t[o + c] * (d > r ? 0.5 : 1.15 * lit));
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Raster helpers.

class Img {
  constructor(w, h, fill = [10, 11, 13]) {
    this.w = w;
    this.h = h;
    this.d = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) this.d.set(fill, i * 3);
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d.set(c, (y * this.w + x) * 3);
  }
  get(x, y) {
    const o = (y * this.w + x) * 3;
    return [this.d[o], this.d[o + 1], this.d[o + 2]];
  }
  blend(x, y, c, a) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 3;
    for (let k = 0; k < 3; k++) this.d[o + k] += (c[k] - this.d[o + k]) * a;
  }
  /** Copies `src` into this at (x, y). */
  paste(src, x, y) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) this.set(x + i, y + j, src.get(i, j));
  }
  disc(cx, cy, r, c, a = 1) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++)
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) this.blend(x, y, c, a);
  }
  ring(cx, cy, r, wd, c, a = 1) {
    for (let y = Math.floor(cy - r - wd); y <= cy + r + wd; y++)
      for (let x = Math.floor(cx - r - wd); x <= cx + r + wd; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r && d >= r - wd) this.blend(x, y, c, a);
      }
  }
  rect(x, y, w, h, c, a = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.blend(x + i, y + j, c, a);
  }
}
/** Grid-fills a w x h Img with the texture, each pixel is `1/ppu` world units. */
function fillTexture(img, tile, scale, ox, oy, ppu) {
  const c = [0, 0, 0];
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      sample(tile, ox + x / ppu, oy + y / ppu, scale, c);
      img.set(x, y, c);
    }
}
/** The game's light on a pixel: a cold ambient and warm torches. */
const AMBIENT = [0.8, 0.86, 1.0];
const TORCH = [1, 0.74, 0.43];
function litPixel(c, torchK, ambK = 1) {
  return [
    Math.min(255, c[0] * (AMBIENT[0] * ambK + TORCH[0] * torchK)),
    Math.min(255, c[1] * (AMBIENT[1] * ambK + TORCH[1] * torchK)),
    Math.min(255, c[2] * (AMBIENT[2] * ambK + TORCH[2] * torchK)),
  ];
}
function applyLight(img, lights) {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      let k = 0;
      for (const l of lights) {
        const d = Math.hypot(x - l.x, y - l.y) / l.r;
        if (d < 1) k += l.k * (1 - d) * (1 - d);
      }
      img.set(x, y, litPixel(img.get(x, y), k));
    }
}
function applyFog(img, strength) {
  const fog = [10, 11, 13];
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const d = Math.hypot((x - img.w / 2) / (img.w / 2), (y - img.h / 2) / (img.h / 2));
      const t = Math.max(0, Math.min(1, (d - 0.45) / 0.9)) * strength;
      img.set(x, y, mix(img.get(x, y), fog, t));
    }
}

// ---------------------------------------------------------------------------
// Sheet output: a Float image, labels, then magick (quantised PNG).

let FONT = "";
try {
  FONT = execFileSync("fc-match", ["-f", "%{file}", "Inconsolata:regular"]).toString();
} catch {
  FONT = "";
}
function writeSheet(name, img, labels) {
  const ppm = join(tmp, `${name}.ppm`);
  const head = Buffer.from(`P6\n${img.w} ${img.h}\n255\n`);
  const body = Buffer.alloc(img.w * img.h * 3);
  for (let i = 0; i < body.length; i++) body[i] = Math.max(0, Math.min(255, Math.round(img.d[i])));
  writeFileSync(ppm, Buffer.concat([head, body]));
  const args = [ppm];
  if (FONT) args.push("-font", FONT);
  args.push("-pointsize", "13");
  for (const l of labels)
    args.push("-fill", l.fill ?? "#c8c4b8", "-annotate", `+${l.x}+${l.y}`, l.text);
  args.push("-dither", "None", "-colors", "128", `PNG8:${outBase}-${name}.png`);
  execFileSync("magick", args);
}

// ---------------------------------------------------------------------------
// Sheets 1 and 2: every material tiled 2 x 2 (seamless), five biomes each.

const sheets = [];
function tilingSheets() {
  const halves = [BIOMES.slice(0, 5), BIOMES.slice(5)];
  const names = [];
  halves.forEach((group, gi) => {
    const W = 120 + 3 * (256 + 12);
    const H = 24 + group.length * (256 + 22);
    const img = new Img(W, H);
    const labels = [
      {
        x: 8,
        y: 16,
        text: "Texture pack study: floor | wall top | wall face, each tile 128 px drawn 2 x 2 (seamless by construction)",
      },
    ];
    group.forEach((b, r) => {
      const y0 = 24 + r * (256 + 22);
      labels.push({ x: 8, y: y0 + 100, text: b });
      labels.push({ x: 8, y: y0 + 118, text: MATERIALS[b].label.slice(0, 14), fill: "#7a766c" });
      ["floor", "top", "face"].forEach((slot, c) => {
        const m = material(b, slot);
        const t = tileOf(m);
        const tile = new Img(TILE, TILE);
        tile.d.set(t);
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) img.paste(tile, 120 + c * 268 + i * TILE, y0 + j * TILE);
        labels.push({
          x: 120 + c * 268,
          y: y0 + 256 + 13,
          text: `${slot}  ${m.pattern.kind}  ${m.scale}u`,
          fill: "#7a766c",
        });
      });
    });
    const name = `tiles-${gi + 1}`;
    writeSheet(name, img, labels);
    names.push(name);
  });
  return names;
}

// ---------------------------------------------------------------------------
// Sheets 3 and 4: lit at zoom 1 and zoom 2, under fog, with the gameplay marks.

const ZONE = [255, 122, 26]; // a hazard zone's edge: ember orange (visual-style §6)
const BODY = [74, 140, 255]; // a friend body
const metrics = [];
function lightSheets() {
  const halves = [BIOMES.slice(0, 5), BIOMES.slice(5)];
  const names = [];
  const CELL = 160;
  halves.forEach((group, gi) => {
    const W = 120 + 4 * (CELL + 8);
    const H = 24 + group.length * (CELL + 24);
    const img = new Img(W, H);
    const labels = [
      {
        x: 8,
        y: 16,
        text: "Lit by one warm torch + cold ambient: zoom 1 | zoom 2 | fog + marks | wall top over face",
      },
    ];
    group.forEach((b, r) => {
      const y0 = 24 + r * (CELL + 24);
      labels.push({ x: 8, y: y0 + 70, text: b });
      const fm = material(b, "floor");
      const ft = tileOf(fm);
      const tm = tileOf(material(b, "top"));
      const fcm = tileOf(material(b, "face"));
      const torch = { x: CELL / 2, y: CELL / 2, r: CELL * 0.62, k: 1.15 };
      // zoom 1, zoom 2 (a pixel is 1/2 the world units: texels twice as big)
      for (const [ci, ppu] of [
        [0, 0.5],
        [1, 1],
      ]) {
        const cell = new Img(CELL, CELL);
        fillTexture(cell, ft, fm.scale, 0, 0, ppu);
        applyLight(cell, [torch]);
        img.paste(cell, 120 + ci * (CELL + 8), y0);
        labels.push({
          x: 120 + ci * (CELL + 8),
          y: y0 + CELL + 13,
          text: ci ? "zoom 2" : "zoom 1",
          fill: "#7a766c",
        });
      }
      // fog + marks
      const cell = new Img(CELL, CELL);
      fillTexture(cell, ft, fm.scale, 40, 40, 0.5);
      // walkable / blocked boundary: a wall top over its face, top rows of the cell
      const wallTopH = 34;
      const faceH = 14;
      const c3 = [0, 0, 0];
      for (let y = 0; y < wallTopH + faceH; y++)
        for (let x = 0; x < CELL; x++) {
          if (y < wallTopH) sample(tm, x * 2, y * 2, material(b, "top").scale, c3);
          else {
            sample(fcm, x * 2, y * 2, material(b, "face").scale, c3);
            const dk = 1 - 0.45 * ((y - wallTopH) / faceH);
            for (let k = 0; k < 3; k++) c3[k] *= dk;
          }
          cell.set(x, y, c3.slice());
        }
      cell.rect(0, wallTopH - 1, CELL, 1, OUTLINE);
      cell.rect(0, wallTopH + faceH, CELL, 1, OUTLINE);
      cell.rect(0, 0, CELL, 1, OUTLINE, 0);
      // lit, then marks (hazards and bodies are never graded or lit: §6)
      applyLight(cell, [{ x: 100, y: 100, r: 120, k: 1.15 }]);
      applyFog(cell, 0.55);
      const marks = new Img(CELL, CELL);
      marks.d.set(cell.d);
      marks.disc(50, 118, 26, ZONE, 0.22);
      marks.ring(50, 118, 26, 2, ZONE, 1);
      marks.disc(112, 104, 12, OUTLINE, 1);
      marks.disc(112, 104, 10.5, BODY, 1);
      img.paste(marks, 120 + 2 * (CELL + 8), y0);
      labels.push({
        x: 120 + 2 * (CELL + 8),
        y: y0 + CELL + 13,
        text: "fog + zone, body, wall",
        fill: "#7a766c",
      });
      // Readability numbers: the lit floor's brightest 5 %, against the marks.
      const lits = [];
      const lc = new Img(CELL, CELL);
      fillTexture(lc, ft, fm.scale, 40, 40, 0.5);
      applyLight(lc, [{ x: 100, y: 100, r: 120, k: 1.15 }]);
      for (let y = 60; y < CELL; y++) for (let x = 0; x < CELL; x++) lits.push(lum(lc.get(x, y)));
      lits.sort((a, c) => a - c);
      const mean = lits.reduce((s, v) => s + v, 0) / lits.length;
      const p95 = lits[Math.floor(lits.length * 0.95)];
      const wallL = lum(mul(material(b, "top").palette.base, 1));
      metrics.push({
        biome: b,
        mean,
        p95,
        zone: contrast(lum(ZONE), p95),
        body: contrast(lum(BODY), p95),
        wall: contrast(wallL, mean),
      });
      // wall top over face lit by the torch, bigger
      const wf = new Img(CELL, CELL);
      for (let y = 0; y < CELL; y++)
        for (let x = 0; x < CELL; x++) {
          const top = y < 90;
          const m = top ? material(b, "top") : material(b, "face");
          const t = top ? tm : fcm;
          sample(t, x * 1.5, y * 1.5, m.scale, c3);
          if (!top) {
            const dk = 1 - 0.5 * ((y - 90) / 70);
            for (let k = 0; k < 3; k++) c3[k] *= dk;
          }
          wf.set(x, y, c3.slice());
        }
      wf.rect(0, 89, CELL, 1, OUTLINE);
      applyLight(wf, [{ x: 40, y: 60, r: 140, k: 1.2 }]);
      img.paste(wf, 120 + 3 * (CELL + 8), y0);
      labels.push({
        x: 120 + 3 * (CELL + 8),
        y: y0 + CELL + 13,
        text: "wall top / face, torch left",
        fill: "#7a766c",
      });
    });
    const name = `light-${gi + 1}`;
    writeSheet(name, img, labels);
    names.push(name);
  });
  return names;
}

// ---------------------------------------------------------------------------
// Sheets 5..: a cut of every real map, retextured.

const MAPS_DIR = join(root, "packages", "game-maps", "maps");
const VW = 400;
const VH = 300;
const PPU = 0.5; // pixels per world unit
const FACE = 12; // px a wall face shows
const inPoly = (pts, x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};
const inArea = (a, x, y) =>
  a.kind === "rect"
    ? x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height
    : inPoly(a.points, x, y);
const areaOf = (o) => o.area ?? o.footprint ?? o;
const centreOf = (a) =>
  a.kind === "rect"
    ? { x: a.x + a.width / 2, y: a.y + a.height / 2 }
    : {
        x: a.points.reduce((s, p) => s + p.x, 0) / a.points.length,
        y: a.points.reduce((s, p) => s + p.y, 0) / a.points.length,
      };
const ZONE_COL = {
  scorched: [255, 122, 26],
  molten: [255, 122, 26],
  vent: [255, 150, 40],
  rockfall: [200, 130, 60],
  mire: [150, 160, 60],
  "foul-water": [150, 160, 60],
  "toxic-fog": [170, 180, 70],
  spring: [74, 200, 190],
  grove: [90, 190, 100],
};
const WINDOW_W = VW / PPU;
const WINDOW_H = VH / PPU;

// ---------------------------------------------------------------------------
// Natural ground and zone textures (operator feedback on #4291): no ruler
// outlines, no tiling joints. Both are plain descriptions, like the stone.

const smoothstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Non-tiling-looking noise in world space: one 8192-unit period, `feat` units a cell. */
const WORLD = 8192;
function wn(seed, wx, wy, feat) {
  const f = Math.max(1, Math.round(WORLD / feat));
  return noiseP(seed, (((wx / WORLD) % 1) + 1) % 1, (((wy / WORLD) % 1) + 1) % 1, f);
}
const wfbm = (seed, wx, wy, feat, n = 3) => {
  let s = 0;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const a = 1 / 2 ** i;
    s += a * wn(seed + i * 17, wx, wy, feat / 2 ** i);
    t += a;
  }
  return s / t;
};

/**
 * A natural ground: colours plus how its detail is scattered. `blades` draw
 * short strokes, `grains` single bright or dark texels, `stones` small lit
 * pebbles, `drift` large soft light/dark swells, `sheen` wet blotches.
 */
const NATURAL = {
  grass: {
    label: "grass",
    base: 0x2f3d24,
    alt: 0x4a5a2c,
    dark: 0x1c2616,
    hi: 0x7a8a40,
    drift: 0.5,
    blades: { n: 900, len: 5, hi: 0.55, dark: 0.35 },
    grains: 0.01,
    scale: 256,
  },
  dirt: {
    label: "dirt",
    base: 0x4a3c2e,
    alt: 0x66523c,
    dark: 0x2a2018,
    hi: 0x8a7458,
    drift: 0.7,
    stones: { n: 70, size: 2.4 },
    grains: 0.05,
    scale: 256,
  },
  sand: {
    label: "sand",
    base: 0x8a7a58,
    alt: 0xa89870,
    dark: 0x5e5238,
    hi: 0xc8b88c,
    drift: 0.35,
    ripple: { waves: 5, amp: 0.05 },
    grains: 0.12,
    scale: 256,
  },
  snow: {
    label: "snow",
    base: 0x9aa6b0,
    alt: 0xc4ccd4,
    dark: 0x6c7a8a,
    hi: 0xeef2f6,
    drift: 0.6,
    ripple: { waves: 3, amp: 0.06 },
    grains: 0.05,
    scale: 256,
  },
  gravel: {
    label: "gravel",
    base: 0x585650,
    alt: 0x7a766c,
    dark: 0x2c2a26,
    hi: 0xa09a8c,
    drift: 0.3,
    stones: { n: 260, size: 2.2 },
    grains: 0.08,
    scale: 256,
  },
  mud: {
    label: "mud",
    base: 0x33291f,
    alt: 0x4a3c2c,
    dark: 0x1a1410,
    hi: 0x6a5a48,
    drift: 0.8,
    sheen: 0.5,
    stones: { n: 20, size: 2 },
    grains: 0.02,
    scale: 256,
  },
  leaves: {
    label: "leaf litter",
    base: 0x33301c,
    alt: 0x5a4a24,
    dark: 0x1c1a10,
    hi: 0x8a6a30,
    drift: 0.55,
    blades: { n: 520, len: 3, hi: 0.5, dark: 0.45, wide: true },
    grains: 0.03,
    scale: 256,
  },
  ash: {
    label: "ash and cinder",
    base: 0x2a2724,
    alt: 0x45403a,
    dark: 0x141210,
    hi: 0x6a645a,
    drift: 0.7,
    stones: { n: 90, size: 1.8 },
    grains: 0.1,
    scale: 256,
  },
  moss: {
    label: "moss and stone",
    base: 0x2c3626,
    alt: 0x45553a,
    dark: 0x161e14,
    hi: 0x6a7a50,
    drift: 0.8,
    stones: { n: 40, size: 2.6 },
    blades: { n: 300, len: 3, hi: 0.5, dark: 0.3 },
    grains: 0.02,
    scale: 256,
  },
};

/** Bakes one seamless 128 px natural tile; a plain loop over the description. */
function bakeNatural(d, seed) {
  const base = grade(d.base);
  const alt = grade(d.alt);
  const dark = grade(d.dark);
  const hi = grade(d.hi);
  const out = new Float32Array(TILE * TILE * 3);
  const at = (x, y) => (((y % TILE) + TILE) % TILE) * TILE + (((x % TILE) + TILE) % TILE);
  for (let py = 0; py < TILE; py++)
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      const s = fbm(seed, u, v, [
        { freq: 2, amp: 1 },
        { freq: 4, amp: 0.7 },
        { freq: 8, amp: 0.4 },
        { freq: 16, amp: 0.2 },
      ]);
      let col = mix(base, alt, Math.max(0, Math.min(1, (s - 0.5) * 2 * d.drift + 0.4)));
      if (d.ripple) {
        const w = fbm(seed + 57, u, v, [{ freq: 3, amp: 1 }]);
        col = mul(col, 1 + d.ripple.amp * Math.sin((v * d.ripple.waves + w * 1.7) * Math.PI * 2));
      }
      if (d.sheen) {
        const sh = fbm(seed + 12, u, v, [
          { freq: 5, amp: 1 },
          { freq: 10, amp: 0.5 },
        ]);
        if (sh > 0.62) col = mix(col, hi, (sh - 0.62) * d.sheen * 2.2);
        else if (sh < 0.36) col = mix(col, dark, (0.36 - sh) * 2);
      }
      const o = (py * TILE + px) * 3;
      out[o] = col[0];
      out[o + 1] = col[1];
      out[o + 2] = col[2];
    }
  const put = (x, y, c, a) => {
    const o = at(x, y) * 3;
    for (let k = 0; k < 3; k++) out[o + k] += (c[k] - out[o + k]) * a;
  };
  // Grains: single texels, bright on the lit side of a clump, dark between.
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const r = lattice(seed + 3, x, y);
      if (r < d.grains) put(x, y, hi, 0.45);
      else if (r > 1 - d.grains) put(x, y, dark, 0.5);
    }
  // Blades / leaves: short strokes leaning one way, a dark root and a bright tip.
  if (d.blades) {
    for (let i = 0; i < d.blades.n; i++) {
      const bx = Math.floor(lattice(seed + 20, i, 1) * TILE);
      const by = Math.floor(lattice(seed + 21, i, 2) * TILE);
      const lean = (lattice(seed + 22, i, 3) - 0.5) * 1.4;
      const len = Math.max(2, Math.round(d.blades.len * (0.6 + lattice(seed + 23, i, 4))));
      const tint = lattice(seed + 24, i, 5);
      for (let k = 0; k < len; k++) {
        const x = Math.round(bx + lean * k * (d.blades.wide ? 1.4 : 0.8));
        const y = by - k;
        const t = k / len;
        if (d.blades.wide) put(x, y, tint < 0.5 ? hi : alt, 0.5);
        else put(x, y, t > 0.6 ? hi : dark, t > 0.6 ? d.blades.hi : d.blades.dark);
        if (k === 0) put(x, y + 1, dark, 0.5);
      }
    }
  }
  // Stones: tiny lit pebbles with a dark underside (wrapped, so seamless).
  if (d.stones) {
    for (let i = 0; i < d.stones.n; i++) {
      const cx = Math.floor(lattice(seed + 40, i, 1) * TILE);
      const cy = Math.floor(lattice(seed + 41, i, 2) * TILE);
      const r = 0.8 + lattice(seed + 42, i, 3) * d.stones.size * 0.5;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const q = Math.hypot(dx, dy);
          if (q > r + 0.7) continue;
          const lit = -(dx * LIGHT.x + dy * LIGHT.y) / (r + 1);
          if (q > r) put(cx + dx, cy + dy, dark, 0.55);
          else put(cx + dx, cy + dy, lit > 0 ? hi : alt, 0.55 + 0.3 * Math.abs(lit));
        }
    }
  }
  return out;
}
const naturalCache = new Map();
function naturalTile(kind, seed) {
  const key = kind + seed;
  let t = naturalCache.get(key);
  if (!t) naturalCache.set(key, (t = bakeNatural(NATURAL[kind], seed)));
  return t;
}
/** Which two natural covers a biome's floor wears, and how much of the ground each takes. */
const COVER = {
  hall: { a: "moss", b: "dirt", amount: 0.22 },
  heights: { a: "grass", b: "gravel", amount: 0.5 },
  wilds: { a: "grass", b: "dirt", amount: 0.7 },
  desert: { a: "sand", b: "gravel", amount: 0.8 },
  volcanic: { a: "ash", b: "gravel", amount: 0.75 },
  snow: { a: "snow", b: "dirt", amount: 0.85 },
  marsh: { a: "mud", b: "grass", amount: 0.85 },
  jungle: { a: "leaves", b: "grass", amount: 0.85 },
  coast: { a: "sand", b: "grass", amount: 0.8 },
  cavern: { a: "gravel", b: "dirt", amount: 0.6 },
};
/** Blend a natural ground into colour `c` at world (wx, wy); soft, no edge line. */
function naturalCover(biome, seed, wx, wy, c, tiles) {
  const cv = COVER[biome];
  // Two slow fields: where natural ground replaces stone, and which of the two.
  const take = wfbm(seed + 1, wx, wy, 520);
  const k = smoothstep(0.52 - cv.amount * 0.3, 0.62 - cv.amount * 0.3, take);
  if (k <= 0) return;
  const pick = wfbm(seed + 2, wx, wy, 380);
  const tn = [0, 0, 0];
  const kb = smoothstep(0.46, 0.58, pick);
  sample(tiles.a, wx, wy, NATURAL[cv.a].scale, tn);
  if (kb > 0) {
    const tb = [0, 0, 0];
    sample(tiles.b, wx + 91, wy + 37, NATURAL[cv.b].scale, tb);
    for (let q = 0; q < 3; q++) tn[q] += (tb[q] - tn[q]) * kb;
  }
  for (let q = 0; q < 3; q++) c[q] += (tn[q] - c[q]) * k;
}

/**
 * Zones are drawn in the zone's own material, with an organic edge: the area
 * is blurred, warped by noise, and thresholded softly, so the rim is the way
 * the stuff itself ends (char fading out, crust cooling, mud creeping), never
 * a drawn line. Each kind returns its colour and how far it reads over the floor.
 */
const ZONE_KIND = {
  scorched: { halo: [10, 8, 8], haloK: 0.55 },
  molten: { halo: [14, 8, 6], haloK: 0.6 },
  vent: { halo: [12, 9, 8], haloK: 0.5 },
  rockfall: { halo: [14, 13, 12], haloK: 0.3 },
  mire: { halo: [18, 20, 12], haloK: 0.5 },
  "foul-water": { halo: [20, 24, 12], haloK: 0.45 },
  "toxic-fog": { halo: [30, 34, 14], haloK: 0.0 },
  spring: { halo: [14, 30, 34], haloK: 0.35 },
  grove: { halo: [14, 24, 12], haloK: 0.3 },
};
const ORGANIC_ZONES = Object.keys(ZONE_KIND);

/** The zone's own pixel: [r, g, b, alpha 0..1] at world (wx, wy). `d` is how deep inside (0..1). */
function zonePixel(kind, seed, wx, wy, d, cx, cy, r) {
  const n1 = wfbm(seed, wx, wy, 90, 3);
  const n2 = wn(seed + 5, wx, wy, 22);
  const ridge = 1 - Math.abs(wfbm(seed + 7, wx, wy, 70, 3) - 0.5) * 2; // 1 on a seam
  const sx = wfbm(seed, wx + 3, wy, 90, 3) - n1;
  const sy = wfbm(seed, wx, wy + 3, 90, 3) - n1;
  const lit = 1 - (sx * LIGHT.x + sy * LIGHT.y) * 7;
  const hot = [255, 120, 30];
  switch (kind) {
    case "scorched": {
      // Black char over the floor, ember seams that die out toward the rim.
      let col = mul([38, 32, 30], 0.7 + 0.6 * n1);
      col = mix(col, [20, 17, 16], 0.5 * (1 - n2));
      const seam = smoothstep(0.93, 0.985, ridge) * smoothstep(0.35, 0.8, d);
      col = mix(col, hot, seam * 0.9);
      col = mix(col, [255, 190, 90], smoothstep(0.985, 1, ridge) * seam);
      return [...col, 0.9];
    }
    case "molten": {
      // Dark crust plates drifting on a hot sheet; the rim is crust, cooled.
      const gap = smoothstep(0.7, 0.9, ridge);
      const crust = mul([46, 34, 30], 0.7 + 0.7 * n1 * lit * 0.5 + 0.2);
      const glow = mix([200, 70, 16], [255, 170, 60], n2);
      const heat = Math.min(1, gap * 1.2 + 0.1) * smoothstep(0.1, 0.55, d);
      return [...mix(crust, glow, heat), 1];
    }
    case "vent": {
      // Cracked cinder with a hot breathing mouth at the centre.
      const rr = Math.hypot(wx - cx, wy - cy) / Math.max(1, r);
      const mouth = 1 - smoothstep(0.08, 0.38, rr);
      let col = mul([44, 38, 36], 0.7 + 0.6 * n1);
      col = mix(col, [20, 16, 15], smoothstep(0.88, 0.97, ridge));
      col = mix(col, hot, mouth * (0.6 + 0.4 * n2));
      col = mix(col, [255, 200, 110], mouth * mouth * 0.7);
      return [...col, 0.92];
    }
    case "rockfall": {
      // Rubble: lit chunks, dark gaps, thinning to scattered stones at the rim.
      const chunk = smoothstep(0.45, 0.6, wfbm(seed + 9, wx, wy, 26, 2));
      const stoneLit = Math.max(0.5, Math.min(1.5, lit));
      let col = mix([22, 20, 18], mul([100, 90, 78], 0.7 + 0.5 * n2), chunk);
      col = mul(col, chunk ? stoneLit : 1);
      return [...col, Math.max(chunk * 0.95, 0.6 * smoothstep(0.4, 0.8, d))];
    }
    case "mire": {
      // Black-green mud: wet sheen, slow bubbles, a creeping rim.
      let col = mix([34, 38, 22], [56, 58, 30], n1);
      const sheen = smoothstep(0.62, 0.75, wfbm(seed + 3, wx, wy, 40, 2));
      col = mix(col, [120, 130, 80], sheen * 0.35 * lit);
      const bub = smoothstep(0.92, 0.97, wn(seed + 8, wx, wy, 14));
      col = mix(col, [90, 100, 50], bub * 0.6);
      return [...col, 0.92];
    }
    case "foul-water": {
      const w = 0.5 + 0.5 * Math.sin(wx * 0.06 + Math.sin(wy * 0.04 + n1 * 4) * 2);
      let col = mix([40, 54, 30], [70, 84, 38], w * 0.5 + n1 * 0.5);
      col = mix(col, [140, 150, 60], smoothstep(0.9, 0.97, ridge) * 0.4);
      return [...col, 0.88];
    }
    case "toxic-fog": {
      // Wisps, not a shape: alpha follows the cloud, never the polygon.
      const cloud = smoothstep(0.35, 0.75, wfbm(seed + 4, wx, wy, 80, 4));
      const col = mix([88, 100, 40], [150, 160, 70], n2);
      return [...col, 0.5 * cloud * smoothstep(0, 0.6, d)];
    }
    case "spring": {
      // Clear teal water over pale stone, with caustic lines and a bright shallow rim.
      const caust =
        smoothstep(0.9, 0.98, ridge) * 0.5 +
        smoothstep(0.9, 0.98, 1 - Math.abs(wfbm(seed + 11, wx, wy, 44, 2) - 0.5) * 2) * 0.4;
      let col = mix([20, 70, 80], [40, 120, 124], n1 * 0.7 + (1 - d) * 0.4);
      col = mix(col, [170, 240, 230], caust * 0.7);
      return [...col, 0.85];
    }
    case "grove": {
      // Deep grass, leaf flecks and a few pale flowers.
      let col = mix([30, 54, 28], [52, 90, 40], n1);
      col = mul(col, 0.8 + 0.4 * lit * 0.6);
      const fleck = lattice(seed + 6, Math.floor(wx / 4), Math.floor(wy / 4));
      if (fleck > 0.965) col = mix(col, [100, 140, 60], 0.5);
      if (fleck < 0.012) col = mix(col, [230, 220, 200], 0.9);
      return [...col, 0.92];
    }
    default:
      return [255, 122, 26, 0.5];
  }
}

/** Blurred 0..1 coverage of `area` over the vignette's pixels. */
function areaMask(area, ox, oy) {
  const m = new Float32Array(VW * VH);
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++)
      if (inArea(area, ox + (x + 0.5) / PPU, oy + (y + 0.5) / PPU)) m[y * VW + x] = 1;
  return blur(m, 5);
}
function blur(m, R) {
  const tmp = new Float32Array(VW * VH);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < VH; y++)
      for (let x = 0; x < VW; x++) {
        let s = 0;
        for (let k = -R; k <= R; k++) s += m[y * VW + Math.min(VW - 1, Math.max(0, x + k))];
        tmp[y * VW + x] = s / (2 * R + 1);
      }
    for (let y = 0; y < VH; y++)
      for (let x = 0; x < VW; x++) {
        let s = 0;
        for (let k = -R; k <= R; k++) s += tmp[Math.min(VH - 1, Math.max(0, y + k)) * VW + x];
        m[y * VW + x] = s / (2 * R + 1);
      }
  }
  return m;
}

/** Paints one zone over `img`: a halo of its own kind, then its texture, edge decided by noise. */
function paintZone(img, z, ox, oy, seed) {
  const spec = ZONE_KIND[z.kind];
  const mask = areaMask(z.area, ox, oy);
  const ctr = centreOf(z.area);
  const rad =
    z.area.kind === "rect"
      ? Math.min(z.area.width, z.area.height) / 2
      : Math.sqrt(
          z.area.points.reduce((s, p) => s + (p.x - ctr.x) ** 2 + (p.y - ctr.y) ** 2, 0) /
            z.area.points.length,
        );
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const m = mask[y * VW + x];
      if (m < 0.04) continue;
      const wx = ox + (x + 0.5) / PPU;
      const wy = oy + (y + 0.5) / PPU;
      const warp =
        (wfbm(seed + 31, wx, wy, 60, 3) - 0.5) * 0.7 + (wn(seed + 33, wx, wy, 14) - 0.5) * 0.3;
      const v = m + warp;
      const a = smoothstep(0.38, 0.56, v);
      // The halo: the ground changes before the zone proper begins.
      const halo = smoothstep(0.12, 0.4, v) * (1 - a) * spec.haloK;
      if (halo > 0) img.blend(x, y, spec.halo, halo);
      if (a <= 0) continue;
      const [r, g, b, al] = zonePixel(
        z.kind,
        seed,
        wx,
        wy,
        Math.min(1, Math.max(0, (v - 0.4) * 2)),
        ctr.x,
        ctr.y,
        rad,
      );
      img.blend(x, y, [r, g, b], a * al);
    }
}

function mapVignette(id) {
  const m = JSON.parse(readFileSync(join(MAPS_DIR, id, "map.json"), "utf8"));
  const seedBase = hashString(id);
  // Two maps of one biome differ by seed and two parameters, never by hand.
  const variant = {
    seed: seedBase,
    scaleK: 0.9 + (seedBase % 100) / 400, // 0.90 .. 1.15
    wearK: 0.75 + ((seedBase >>> 8) % 100) / 200, // 0.75 .. 1.25
  };
  const floorM = material(m.biome, "floor", variant);
  const topM = material(m.biome, "top", variant);
  const faceM = material(m.biome, "face", variant);
  const deckM = {
    ...topM,
    seed: topM.seed + 3,
    palette: palette(TONES[m.biome].stone, TONES[m.biome].plant, 0.5),
  };
  const tiles = {
    floor: tileOf(floorM),
    top: tileOf(topM),
    face: tileOf(faceM),
    deck: tileOf(deckM),
    nat: {
      a: naturalTile(COVER[m.biome].a, seedBase),
      b: naturalTile(COVER[m.biome].b, seedBase + 1),
    },
  };
  const outline = m.bounds.outline;
  const walls = (m.walls ?? []).map((w) =>
    w.kind === "rect"
      ? { kind: "rect", x: w.x, y: w.y, width: w.width, height: w.height }
      : { kind: "polygon", points: w.points },
  );
  const decks = (m.decks ?? []).map((d) => d.footprint);
  const water = (m.water ?? []).map((w) => ({ area: w.area, depth: w.depth }));
  const zones = (m.zones ?? []).map((z) => ({ area: z.area, kind: z.kind }));
  const paving = (m.paving ?? []).map((p) => p.area);
  // The window: the 800 x 600 world cut with the most features and the least outside.
  let best = { s: -1, x: 0, y: 0 };
  for (let wx = 0; wx + WINDOW_W <= m.width + 1; wx += 160)
    for (let wy = 0; wy + WINDOW_H <= m.height + 1; wy += 160) {
      let s = 0;
      for (const f of [
        ...walls,
        ...decks,
        ...water.map((w) => w.area),
        ...zones.map((z) => z.area),
      ]) {
        const c = centreOf(f);
        if (c.x >= wx && c.x <= wx + WINDOW_W && c.y >= wy && c.y <= wy + WINDOW_H) s++;
      }
      let inside = 0;
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 5; b++)
          if (inPoly(outline, wx + ((a + 0.5) * WINDOW_W) / 5, wy + ((b + 0.5) * WINDOW_H) / 5))
            inside++;
      let wallN = 0;
      let floorN = 0;
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 6; b++) {
          const sx = wx + ((a + 0.5) * WINDOW_W) / 6;
          const sy = wy + ((b + 0.5) * WINDOW_H) / 6;
          if (!inPoly(outline, sx, sy)) continue;
          if (walls.some((w) => inArea(w, sx, sy))) wallN++;
          else if (!decks.some((d) => inArea(d, sx, sy))) floorN++;
        }
      s *= (inside / 25) ** 2 * Math.min(1, floorN / 12) * (wallN / 36 > 0.4 ? 0.3 : 1);
      if (s > best.s) best = { s, x: wx, y: wy };
    }
  const ox = best.x;
  const oy = best.y;
  // Per-pixel class: 0 floor, 1 wall top, 2 deck top, 3 outside, 4 water
  const cls = new Uint8Array(VW * VH);
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const wx = ox + (x + 0.5) / PPU;
      const wy = oy + (y + 0.5) / PPU;
      let c = 0;
      if (!inPoly(outline, wx, wy)) c = 3;
      else if (walls.some((w) => inArea(w, wx, wy))) c = 1;
      else if (decks.some((d) => inArea(d, wx, wy))) c = 2;
      else if (water.some((w) => inArea(w.area, wx, wy))) c = 4;
      cls[y * VW + x] = c;
    }
  const raisedAt = (x, y) =>
    x < 0 || y < 0 || x >= VW || y >= VH
      ? 0
      : cls[y * VW + x] === 1 || cls[y * VW + x] === 2 || cls[y * VW + x] === 3
        ? 1
        : 0;
  const img = new Img(VW, VH);
  const lights = (m.lighting?.lights ?? [])
    .filter((l) => /^(torch|fire|brazier)-/.test(l.id))
    .map((l) => ({
      x: (l.position.x - ox) * PPU,
      y: (l.position.y - oy) * PPU,
      r: Math.max(l.radius, 160) * PPU * 1.5,
      k: 1.15 * (l.intensity ?? 1),
    }));
  const c = [0, 0, 0];
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const wx = ox + (x + 0.5) / PPU;
      const wy = oy + (y + 0.5) / PPU;
      const k = cls[y * VW + x];
      let shade = 1;
      if (k === 1) sample(tiles.top, wx, wy, topM.scale, c);
      else if (k === 2) sample(tiles.deck, wx, wy, deckM.scale, c);
      else if (k === 3) {
        sample(tiles.top, wx, wy, topM.scale, c);
        shade = 0.3;
      } else if (k === 4) {
        const rip = 0.5 + 0.5 * Math.sin(wx * 0.05 + Math.sin(wy * 0.03) * 2);
        const d = water.find((w) => inArea(w.area, wx, wy))?.depth;
        const base = d === "deep" ? [22, 44, 56] : [30, 62, 74];
        for (let q = 0; q < 3; q++) c[q] = base[q] * (0.9 + 0.2 * rip);
      } else {
        sample(tiles.floor, wx, wy, floorM.scale, c);
        naturalCover(m.biome, seedBase, wx, wy, c, tiles.nat);
        if (paving.some((a) => inArea(a, wx, wy))) {
          sample(tiles.top, wx, wy, topM.scale, c);
          shade = 0.62;
        }
        // The wall's face and its cast shadow, south of every raised edge.
        for (let q = 1; q <= FACE + 8; q++) {
          if (raisedAt(x, y - q)) {
            if (q <= FACE) {
              sample(tiles.face, wx, wy - q / PPU, faceM.scale, c);
              shade = 1 - 0.5 * (q / FACE);
            } else shade = 1 - 0.45 * (1 - (q - FACE) / 8);
            break;
          }
        }
      }
      img.set(x, y, [c[0] * shade, c[1] * shade, c[2] * shade]);
    }
  applyLight(img, lights);
  // Outlines on every raised or water edge (WALL_STROKE).
  const edge = [];
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const k = cls[y * VW + x];
      if (k !== 1 && k !== 2) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n =
          x + dx < 0 || y + dy < 0 || x + dx >= VW || y + dy >= VH
            ? k
            : cls[(y + dy) * VW + x + dx];
        if (n !== k && !(k === 1 && n === 3) && !(k === 2 && n === 1) && !(k === 1 && n === 2))
          edge.push([x, y]);
      }
    }
  for (const [x, y] of edge) img.set(x, y, OUTLINE);
  // Water: no outline; the shore is wet dark ground, then foam breaking up with noise.
  const wm = new Float32Array(VW * VH);
  for (let i = 0; i < wm.length; i++) wm[i] = cls[i] === 4 ? 1 : 0;
  const wb = blur(wm, 4);
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const wx = ox + (x + 0.5) / PPU;
      const wy = oy + (y + 0.5) / PPU;
      const v = wb[y * VW + x] + (wfbm(seedBase + 61, wx, wy, 40, 3) - 0.5) * 0.45;
      if (cls[y * VW + x] === 4) {
        img.blend(x, y, [150, 176, 182], smoothstep(0.62, 0.45, v) * 0.55);
      } else if (v > 0.18) img.blend(x, y, [8, 12, 14], smoothstep(0.18, 0.4, v) * 0.5);
    }
  // Zones: each in its own material with an organic edge, no outline.
  for (const z of zones) paintZone(img, z, ox, oy, seedBase + hashString(z.kind));
  // Decor stays what it is: dark discs, a warm dot for a fire.
  for (const d of m.decor ?? []) {
    const x = (d.at.x - ox) * PPU;
    const y = (d.at.y - oy) * PPU;
    if (x < 0 || y < 0 || x >= VW || y >= VH) continue;
    img.disc(x, y, 3.5, OUTLINE, 1);
    img.disc(x, y, 2.4, /^(torch|fire|brazier)/.test(d.id) ? [255, 190, 110] : [96, 92, 84], 1);
  }
  applyFog(img, 0.35);
  return {
    img,
    id,
    name: m.name,
    biome: m.biome,
    variant,
    floorM,
    topM,
    faceM,
    window: { x: ox, y: oy },
  };
}

/** One sheet: the natural grounds, each 128 px drawn 2 x 2, then the zone kinds on a flat floor. */
function naturalSheet() {
  const kinds = Object.keys(NATURAL);
  const CW = 2 * TILE + 10;
  const W = 8 + 5 * CW;
  const H = 24 + 2 * (2 * TILE + 24) + 2 * (TILE + 24) + 12;
  const img = new Img(W, H);
  const labels = [
    {
      x: 8,
      y: 16,
      text: "Natural grounds (seamless, soft detail, no joints) and the nine zone materials (no outline)",
    },
  ];
  kinds.forEach((k, i) => {
    const x0 = 8 + (i % 5) * CW;
    const y0 = 24 + Math.floor(i / 5) * (2 * TILE + 24);
    const tile = new Img(TILE, TILE);
    tile.d.set(naturalTile(k, hashString(k)));
    for (let j = 0; j < 2; j++)
      for (let a = 0; a < 2; a++) img.paste(tile, x0 + a * TILE, y0 + j * TILE);
    labels.push({ x: x0, y: y0 + 2 * TILE + 13, text: NATURAL[k].label, fill: "#7a766c" });
  });
  const yz = 24 + 2 * (2 * TILE + 24) + 8;
  const floor = tileOf(material("wilds", "floor"));
  ORGANIC_ZONES.forEach((k, i) => {
    const cw = (W - 8) / 5;
    const x0 = 8 + (i % 5) * cw;
    const y0 = yz + Math.floor(i / 5) * (TILE + 24);
    const w = Math.floor(cw - 8);
    const c = [0, 0, 0];
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < w; x++) {
        sample(floor, x * 2, y * 2, 384, c);
        img.set(x0 + x, y0 + y, c);
      }
    labels.push({ x: x0, y: y0 + TILE + 13, text: k, fill: "#7a766c" });
    zoneSwatch(img, k, x0, y0, w, TILE, hashString("sw" + k));
  });
  writeSheet("natural", img, labels);
  return "natural";
}
/** A zone drawn into a w x h block at (x0, y0): an oval blob, the edge decided by noise. */
function zoneSwatch(img, kind, x0, y0, w, h, seed) {
  const spec = ZONE_KIND[kind];
  const cx = w / 2;
  const cy = h / 2;
  const rad = Math.min(w, h) / 2 - 4;
  const mask = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) mask[y * w + x] = Math.hypot((x - cx) / 1.25, y - cy) < rad ? 1 : 0;
  // Same two blur passes the map uses, on this small block.
  const R = 5;
  for (let pass = 0; pass < 2; pass++) {
    const t = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -R; k <= R; k++) sum += mask[y * w + Math.min(w - 1, Math.max(0, x + k))];
        t[y * w + x] = sum / (2 * R + 1);
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -R; k <= R; k++) sum += t[Math.min(h - 1, Math.max(0, y + k)) * w + x];
        mask[y * w + x] = sum / (2 * R + 1);
      }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = mask[y * w + x];
      if (m < 0.04) continue;
      const wx = x / PPU;
      const wy = y / PPU;
      const warp =
        (wfbm(seed + 31, wx, wy, 60, 3) - 0.5) * 0.7 + (wn(seed + 33, wx, wy, 14) - 0.5) * 0.3;
      const v = m + warp;
      const a = smoothstep(0.38, 0.56, v);
      const halo = smoothstep(0.12, 0.4, v) * (1 - a) * spec.haloK;
      if (halo > 0) img.blend(x0 + x, y0 + y, spec.halo, halo);
      if (a <= 0) continue;
      const [r, g, b, al] = zonePixel(
        kind,
        seed,
        wx,
        wy,
        Math.min(1, Math.max(0, (v - 0.4) * 2)),
        cx / PPU,
        cy / PPU,
        rad / PPU,
      );
      img.blend(x0 + x, y0 + y, [r, g, b], a * al);
    }
}

function mapSheets() {
  const ids = readdirSync(MAPS_DIR)
    .filter((d) => !d.startsWith("."))
    .sort();
  const per = 8;
  const names = [];
  const info = [];
  for (let s = 0; s * per < ids.length; s++) {
    const group = ids.slice(s * per, s * per + per);
    const W = 2 * VW + 12;
    const rows = Math.ceil(group.length / 2);
    const H = 20 + rows * (VH + 22);
    const img = new Img(W, H);
    const labels = [
      {
        x: 8,
        y: 14,
        text: "Every map, a cut of its real layout: floor, wall tops and faces, decks, water, zones, decor retextured",
      },
    ];
    group.forEach((id, i) => {
      const v = mapVignette(id);
      info.push(v);
      const x0 = (i % 2) * (VW + 12);
      const y0 = 20 + Math.floor(i / 2) * (VH + 22);
      img.paste(v.img, x0, y0);
      labels.push({
        x: x0 + 4,
        y: y0 + VH + 14,
        text: `${id}  [${v.biome}]  seed ${v.variant.seed % 10000}  scale x${v.variant.scaleK.toFixed(2)}  wear x${v.variant.wearK.toFixed(2)}`,
        fill: "#9a968a",
      });
    });
    const name = `maps-${s + 1}`;
    writeSheet(name, img, labels);
    names.push(name);
  }
  return { names, info };
}

// ---------------------------------------------------------------------------
// The record.

const t0 = performance.now();
const tiling = tilingSheets();
console.log("tiling", Math.round(performance.now() - t0));
const naturalName = naturalSheet();
const lighting = lightSheets();
console.log("light", Math.round(performance.now() - t0));
const { names: mapNames, info } = mapSheets();
const total = performance.now() - t0;

const fmtC = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const pct = (x) => x.toFixed(3);
const sheetsAll = [...tiling, naturalName, ...lighting, ...mapNames];
const bytes = sheetsAll.map((n) => {
  const s = readFileSync(`${outBase}-${n}.png`).length;
  return { n, s };
});

const lines = [];
lines.push("# Gothic texture pack study (#4291)");
lines.push("");
lines.push(
  "Design only. Nothing in `apps/` or `packages/` changes until the operator approves the sheets. Everything below is generated by `scripts/assets/texture-pack-study.mjs` (deterministic: the same script gives the same pixels). **A PNG is only ever an output**; the source of truth is the material description, printed per biome below.",
);
lines.push("");
lines.push(
  "Sheets (PNG8, 128 colours, dark low-chroma so they quantise well; docs only, never loaded by the game):",
);
lines.push("");
for (const { n, s } of bytes)
  lines.push(`- \`texture-pack-study-${n}.png\`, ${(s / 1024).toFixed(0)} KB`);
lines.push("");
lines.push(
  "No `.svg` is written: a noise texture as vector is a million paths. The script is the vector.",
);
lines.push("");
lines.push("![tiles 1](texture-pack-study-tiles-1.png)");
lines.push("![light 1](texture-pack-study-light-1.png)");
lines.push("![maps 1](texture-pack-study-maps-1.png)");
lines.push("");
lines.push("## Natural grounds and zone materials (operator feedback)");
lines.push("");
lines.push("![natural grounds and zones](texture-pack-study-natural.png)");
lines.push("");
lines.push(
  "**Natural grounds.** Stone tiles with joints are only one half of a floor. Nine natural grounds (grass, dirt, sand, snow, gravel, mud, leaf litter, ash, moss) have no joints at all: soft drifts of two tones, then single-texel grain, short blade or leaf strokes, small lit pebbles, wet sheen (mud) or ripples (sand, snow). Each is one seamless 128 px tile (`bakeNatural`, a plain loop over a description: base/alt/dark/hi colours, drift, blades, stones, grains, ripple, sheen). Every biome's floor wears two of them (`COVER`: e.g. wilds grass + dirt, desert sand + gravel, volcanic ash + gravel, snow snow + dirt, marsh mud + grass, jungle leaves + grass, hall a little moss + dirt), laid over the stone floor by two slow world-space noise fields (where natural ground replaces stone, and which of the two): soft transitions, no edge, no repeat the eye can lock onto.",
);
lines.push("");
lines.push(
  "**Zones.** The nine zone kinds (scorched, molten, vent, rockfall, mire, foul-water, toxic-fog, spring, grove) are no longer a tint and a ruler line. Each is its own material (`zonePixel`): scorched is black char with ember seams that die out toward the rim; molten is cooled crust plates over a hot sheet; a vent is cracked cinder with a glowing mouth at its centre; rockfall is lit rubble thinning to loose stones; mire is wet mud with sheen and bubbles; foul-water is murky green with slow ripples; toxic-fog is wisps whose alpha follows a cloud noise, not the polygon; a spring is clear teal water with caustic lines; a grove is deep grass with leaf flecks. The edge is decided by the stuff, not by a line: the area is blurred, warped by two noise octaves and thresholded softly, so it ends in tendrils, and a halo of its own kind (soot, wet dark, scorch) starts before the zone does. Water has no outline any more either: wet dark ground, then foam breaking up with noise.",
);
lines.push("");
lines.push(
  "Readability: a zone is recognised by its material and its colour family (ember orange = fire damage, sickly green = poison and mire, teal = benefit), the same families as visual-style §6, and it stays brighter and more saturated than the floor under it. The gameplay shape is still the polygon (damage applies inside it); only its drawn edge is organic, within about 10 world units. If playtests show the soft edge hides where damage starts, the fallback is to tighten the threshold (`smoothstep(0.38, 0.56)`) toward a crisper but still noisy rim, not to bring the outline back.",
);
lines.push("");
lines.push("## What a material is");
lines.push("");
lines.push(
  "Plain data, per biome and slot (`floor`, `top` = wall top, `face` = wall face). `bakeTile` turns it into one 128 x 128 tile that wraps at its edges (periodic noise, periodic Voronoi, brick courses), so seams cannot appear. A map picks its biome's three materials and changes the seed and two numbers.",
);
lines.push("");
lines.push("```ts");
lines.push("type Material = {");
lines.push(
  '  pattern: { kind: "voronoi" | "course" | "none"; n?: number; jitter?: number; hex?: boolean; rows?: number; cols?: number; stagger?: boolean };',
);
lines.push(
  "  palette: { base: RGB; alt: RGB; dark: RGB; moss: RGB }; // the arena's biome tones, graded (arena-palette.ts)",
);
lines.push("  tone: number;          // 0..1  how far a cell's own tone runs from base to alt");
lines.push("  mortar: number;        // px of joint");
lines.push("  bevelWidth: number; bevel: number;  // the lit rim of a cell");
lines.push(
  "  grime: { amount: number; octaves: { freq: number; amp: number }[] }; // slow dirt, 3..4 octaves; the big one breaks repeats",
);
lines.push("  cracks?: number; moss?: number;      // 0..1 coverage");
lines.push("  ripple?: { waves: number; amp: number }; // sand, drifts");
lines.push("  scale: number;         // world units one tile covers");
lines.push("  seed: number;");
lines.push("};");
lines.push("```");
lines.push("");
lines.push("Per biome (slot, pattern, scale in world units, cracks, moss):");
lines.push("");
lines.push("| biome | floor | wall top | wall face |");
lines.push("|---|---|---|---|");
for (const b of BIOMES) {
  const cell = (slot) => {
    const d = MATERIALS[b][slot];
    const p = d.pattern;
    const kind =
      p.kind === "voronoi"
        ? `${p.hex ? "basalt" : "cell"} n${p.n} j${p.jitter}`
        : p.kind === "course"
          ? `courses ${p.rows}x${p.cols}`
          : d.ripple
            ? "ripple"
            : "ground";
    return `${kind}, ${d.scale}u${d.cracks ? `, cracks ${d.cracks}` : ""}${d.moss ? `, moss ${d.moss}` : ""}`;
  };
  lines.push(
    `| ${b} (${MATERIALS[b].label}) | ${cell("floor")} | ${cell("top")} | ${cell("face")} |`,
  );
}
lines.push("");
lines.push("Palettes (graded, base / alt / joint):");
lines.push("");
lines.push("| biome | floor | wall top | wall face |");
lines.push("|---|---|---|---|");
for (const b of BIOMES) {
  const p = (slot) => {
    const pl = material(b, slot).palette;
    return `${fmtC(pl.base)} / ${fmtC(pl.alt)} / ${fmtC(pl.dark)}`;
  };
  lines.push(`| ${b} | ${p("floor")} | ${p("top")} | ${p("face")} |`);
}
lines.push("");
lines.push("## Readability (visual-style §6)");
lines.push("");
lines.push(
  "Measured on the lit floor at the torch's brightest (the worst case for a mark). WCAG relative luminance; contrast = (L1 + 0.05) / (L2 + 0.05).",
);
lines.push("");
lines.push(
  "| biome | floor mean L | floor p95 L | ember zone edge vs p95 | friend body vs p95 | wall top vs floor mean |",
);
lines.push("|---|---|---|---|---|---|");
for (const q of metrics)
  lines.push(
    `| ${q.biome} | ${pct(q.mean)} | ${pct(q.p95)} | ${q.zone.toFixed(1)} | ${q.body.toFixed(1)} | ${q.wall.toFixed(2)} |`,
  );
lines.push("");
lines.push(
  "Rules the set keeps: floor stays darker and lower in contrast than any zone edge, body or pickup; no texture glows (volcanic cracks are dark joints, never ember); marks, hazards, water and bodies are drawn after the grade and the light, as today. Snow and coast have bright biome ground tones (0x7d8a8e, 0x7d7358), which would put the marks near 1.2 to 1.6 contrast on a lit floor; their floor materials carry `lift` 0.42 and 0.62 so the textured floor sits near the other biomes. That is a proposed change to those two biomes, flagged for the operator.",
);
lines.push("");
lines.push("## Cost");
lines.push("");
lines.push(
  `One baked tile is ${TILE} x ${TILE} RGBA = 64 KiB (+33 % with mipmaps = 85 KiB). A map bakes its floor, wall top, wall face and a deck variant: 4 tiles, **256 KiB, 340 KiB with mipmaps**, once at load, never per frame. All 28 maps together bake ${tileCache.size} distinct tiles in this script, ${((tileCache.size * 64) / 1024).toFixed(1)} MiB; a match needs only its own map's four.`,
);
lines.push("");
lines.push(
  `Bake time, as this Node script does it (single thread, unoptimised JS, no WebGL): ${bakeCount} tiles in ${bakeMs.toFixed(0)} ms, **${(bakeMs / bakeCount).toFixed(1)} ms per tile**, so about ${((4 * bakeMs) / bakeCount).toFixed(0)} ms per map. That is **more than one 50 ms tick** (\`docs/development/benchmarks.md\`), so the bake must not run in a tick: do it at map load before the countdown, one tile per idle slice or in a worker, cached by the material hash. Smaller tiles (96 px) or fewer octaves trade look for time; the implementation card measures it in a browser first.`,
);
lines.push("");
lines.push(
  `The whole script (${bakeCount} tiles, ${sheetsAll.length} sheets, 28 map cuts, quantising) ran in ${(total / 1000).toFixed(1)} s.`,
);
lines.push("");
lines.push("## Relation to today's painters");
lines.push("");
lines.push(
  "- `paving-painter.ts` (flagstones, cobbles): **layer over** the new floor. The vignettes show paving as the wall-top material at 62 % brightness. The paving look keeps its shape; its texture becomes the biome's.",
);
lines.push(
  "- `wall-tops.ts`, `structure-art.ts` (wall top, wall face): **replace** the flat band with the `top` and `face` textures. The face is darkened by depth (50 % at its foot) and the 1 px `WALL_STROKE` outline stays.",
);
lines.push(
  "- Decks (`layer-surfaces.ts`): a `deck` variant of the top material at 50 % brightness with its own seed, so a deck top and the floor under it tell apart (shown on every map that has one).",
);
lines.push(
  "- `outside-land.ts`: **leave**. The vignettes show the outside as the top texture at 40 %, a stand-in; the organic-edges study (#4251) owns that edge.",
);
lines.push(
  "- `arena-palette.ts` biome colours: **stay the source of the palette**. The textures are tinted from them, so a retinted biome retints its textures. They no longer fill a flat floor.",
);
lines.push(
  "- Water and zones: **redrawn** (see Natural grounds and zone materials above): no outline, organic edge. Decor: unchanged.",
);
lines.push("");
lines.push("## Per map");
lines.push("");
lines.push(
  "Two maps of one biome differ by `seed` (from the map id), `scale` (x0.90 to x1.15) and `wear` (cracks and moss, x0.75 to x1.25). These are the numbers a `material` field on a map would hold.",
);
lines.push("");
lines.push("| map | biome | seed | scale | wear | cut (world x, y) |");
lines.push("|---|---|---|---|---|---|");
for (const v of info)
  lines.push(
    `| ${v.id} | ${v.biome} | ${v.variant.seed} | ${v.variant.scaleK.toFixed(2)} | ${v.variant.wearK.toFixed(2)} | ${v.window.x}, ${v.window.y} |`,
  );
lines.push("");
lines.push("Copy-pasteable, one map:");
lines.push("");
lines.push("```json");
const ex = info.find((v) => v.id === "ashen-courtyard") ?? info[0];
lines.push(
  JSON.stringify(
    {
      map: ex.id,
      biome: ex.biome,
      seed: ex.variant.seed,
      scaleK: +ex.variant.scaleK.toFixed(2),
      wearK: +ex.variant.wearK.toFixed(2),
      floor: { ...MATERIALS[ex.biome].floor, palette: undefined },
    },
    null,
    1,
  ),
);
lines.push("```");
lines.push("");
lines.push("## Known limits of the study");
lines.push("");
lines.push(
  "- Drawn by a Node script, not by the game's renderer: the light is the arena's two-term model (cold ambient, warm torch), not `lighting-model.ts` itself, and the camera is flat, not the 2.5D projection. The look under the real renderer is the first thing the implementation card checks.",
);
lines.push(
  "- Layers (`layer-surfaces.ts`) are flattened: every deck draws as a deck top, every wall as a wall top.",
);
lines.push(
  "- Decor pieces are shown as marks, not pieces. They come from #4252 and must sit on these floors; the palette is shared.",
);
lines.push("");
writeFileSync(`${outBase}.md`, lines.join("\n"));
console.log(`wrote ${sheetsAll.length} sheets + md; ${bakeCount} tiles in ${bakeMs.toFixed(0)} ms`);
for (const { n, s } of bytes) console.log(n, s);
