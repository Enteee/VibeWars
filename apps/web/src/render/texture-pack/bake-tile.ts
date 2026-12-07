import type { Biome } from "@vibewars/game-maps/schema";

import { grade } from "../arena-palette.js";
import {
  BOARDS,
  COVER,
  TILE,
  mix,
  mul,
  rgb,
  type BoardMaterial,
  type BoardShape,
  type Material,
  type NaturalShape,
  type Octave,
  type Rgb,
} from "./materials.js";

/**
 * The texture pack's bake (#4309, study #4291): periodic value noise,
 * periodic Voronoi and brick courses, shaded by a few terms (mortar,
 * bevel, tone, grime, cracks, moss). Pure: no DOM, no Phaser, so the
 * worker runs it and a test reads its bytes. Every field wraps at the
 * tile, so a tile is seamless by construction.
 */

/** A baked tile: TILE x TILE RGBA, opaque. */
export type TilePixels = Uint8ClampedArray<ArrayBuffer>;

/** The light the bevels and stones catch: from the upper left, as the arena's sun. */
const LIGHT = { x: -0.6, y: -0.8 };

/** A hash of a lattice point to [0,1). */
export function lattice(seed: number, ix: number, iy: number): number {
  let h = Math.imul(seed ^ Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Value noise in [0,1) over a unit tile with `freq` cells per side (an integer). */
export function noiseP(seed: number, u: number, v: number, freq: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const w = (n: number): number => ((n % freq) + freq) % freq;
  const a = lattice(seed, w(ix), w(iy));
  const b = lattice(seed, w(ix + 1), w(iy));
  const c = lattice(seed, w(ix), w(iy + 1));
  const d = lattice(seed, w(ix + 1), w(iy + 1));
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Octaves summed and normalised to [0,1). */
function fbm(seed: number, u: number, v: number, octaves: readonly Octave[]): number {
  let s = 0;
  let t = 0;
  octaves.forEach((o, i) => {
    s += o.amp * noiseP(seed + i * 101, u, v, o.freq);
    t += o.amp;
  });
  return s / t;
}

/**
 * A pattern's answer for one pixel: `id` the cell's hash, `edge` px to the
 * nearest joint, and `gx`, `gy` which way the cell's face tilts from its
 * centre, so the bevel can catch the light.
 */
interface Cell {
  readonly id: number;
  readonly edge: number;
  readonly gx: number;
  readonly gy: number;
}

type CellAt = (px: number, py: number) => Cell;

/** Periodic Voronoi on an n x n grid; `hexRows` offsets every other row (columns of basalt). */
export function voronoiPattern(seed: number, n: number, jitter: number, hexRows: boolean): CellAt {
  const pts: { x: number; y: number; id: number }[] = [];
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
    let best = 0;
    let bdx = 0;
    let bdy = 0;
    const ci = Math.floor(u * n);
    const cj = Math.floor(v * n);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const ii = (((ci + di) % n) + n) % n;
        const jj = (((cj + dj) % n) + n) % n;
        const p = pts[jj * n + ii];
        if (p === undefined) {
          continue;
        }
        const wx = Math.floor((ci + di) / n);
        const wy = Math.floor((cj + dj) / n);
        const dx = (u - (p.x + wx)) * TILE;
        const dy = (v - (p.y + wy)) * TILE;
        const d = Math.hypot(dx, dy);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          best = p.id;
          bdx = dx;
          bdy = dy;
        } else if (d < f2) {
          f2 = d;
        }
      }
    }
    const len = Math.hypot(bdx, bdy) || 1;
    return { id: best, edge: (f2 - f1) / 2, gx: bdx / len, gy: bdy / len };
  };
}

/** Brick or block courses: `rows` courses, `cols` blocks, every other row shifted by half. */
function coursePattern(seed: number, rows: number, cols: number, stagger: boolean): CellAt {
  return (px, py) => {
    const rh = TILE / rows;
    const row = Math.floor(py / rh);
    const bw = TILE / cols;
    const shift = stagger && row % 2 ? bw / 2 : 0;
    const col = Math.floor((px + shift) / bw);
    const x = px + shift - col * bw;
    const y = py - row * rh;
    const edge = Math.min(x, bw - x, y, rh - y);
    const colw = ((col % cols) + cols) % cols;
    return {
      id: lattice(seed, colw, row),
      edge,
      gx: (x - bw / 2) / (bw / 2),
      gy: (y - rh / 2) / (rh / 2),
    };
  };
}

/** No joints: ground without cells (earth, sand). */
const NO_JOINTS: Cell = { id: 0.5, edge: 99, gx: 0, gy: 0 };

function patternOf(m: Material): CellAt {
  const p = m.pattern;
  switch (p.kind) {
    case "voronoi":
      return voronoiPattern(m.seed, p.n, p.jitter, p.hex === true);
    case "course":
      return coursePattern(m.seed, p.rows, p.cols, p.stagger);
    case "none":
      return () => NO_JOINTS;
  }
}

const MOSS_OCTAVES: readonly Octave[] = [
  { freq: 4, amp: 1 },
  { freq: 8, amp: 0.5 },
  { freq: 16, amp: 0.25 },
];

/** A crack's width, in texels: a hairline (#4903). */
const CRACK_WIDTH = 1;
/** How far either side of its threshold the coarse field fades a crack in. */
const CRACK_TAPER = 0.05;
/** The crack noise's cells per tile side. */
const CRACK_FREQ = 6;
/**
 * The steepest the crack noise can be, per texel: the smooth fade's slope
 * peaks at 1.5 along each axis, over cells `1 / CRACK_FREQ` wide, so √2
 * times that across a diagonal. Farther from the iso-line than this times
 * the width, no texel can be on the crack.
 */
const CRACK_REACH = (CRACK_WIDTH * 1.5 * Math.SQRT2 * CRACK_FREQ) / TILE;

/**
 * How much of the texel at `(u, v)` a crack covers, 0..1 (#4903): the
 * iso-line `a = 0.5` of a noise, where a coarse field allows it. The
 * distance to the line is the noise's offset over its slope, so the line
 * is one width in texels however steep the noise; drawn by coverage, not
 * a cut, and faded in and out by the field, so it never breaks into
 * dashes and tapers at its ends. Periodic, as `noiseP` is.
 */
export function crackCover(seed: number, cracks: number, u: number, v: number): number {
  const edge = 1 - cracks;
  const gate = smoothstep(edge - CRACK_TAPER, edge + CRACK_TAPER, noiseP(seed + 93, u, v, 3));
  if (gate <= 0) {
    return 0;
  }
  const at = (du: number, dv: number): number => noiseP(seed + 91, u + du, v + dv, CRACK_FREQ);
  const a = at(0, 0) - 0.5;
  if (Math.abs(a) >= CRACK_REACH) {
    return 0;
  }
  const h = 1 / TILE;
  const slope = Math.hypot((at(h, 0) - at(-h, 0)) / 2, (at(0, h) - at(0, -h)) / 2);
  if (slope === 0) {
    return 0;
  }
  return gate * Math.max(0, 1 - Math.abs(a) / slope / CRACK_WIDTH);
}

/** One seamless tile of material `m`, as 0..255 RGB floats. */
function bakeRgb(m: Material): Float32Array {
  const pat = patternOf(m);
  const pal = m.palette;
  const out = new Float32Array(TILE * TILE * 3);
  for (let py = 0; py < TILE; py++) {
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      const p = pat(px, py);
      // The cell's own tone, then slow grime over every cell.
      let col = mix(pal.base, pal.alt, Math.min(1, p.id * m.tone));
      const g = fbm(m.seed + 31, u, v, m.grime.octaves);
      col = mul(col, 1 - m.grime.amount * (g - 0.35));
      // Ripples (sand, snow drift): a warped sine.
      if (m.ripple !== undefined) {
        const w = fbm(m.seed + 57, u, v, [{ freq: 4, amp: 1 }]);
        const s = Math.sin((v * m.ripple.waves + w * 1.7) * Math.PI * 2);
        col = mul(col, 1 + m.ripple.amp * s);
      }
      // Joints: a dark mortar line and a bevel that catches the light.
      if (p.edge < m.mortar) {
        col = mix(col, pal.dark, 0.92);
      } else if (p.edge < m.mortar + m.bevelWidth) {
        const k = 1 - (p.edge - m.mortar) / m.bevelWidth;
        const face = -(p.gx * LIGHT.x + p.gy * LIGHT.y);
        col = mul(col, 1 + m.bevel * k * Math.max(-1, Math.min(1, face)));
        col = mix(col, pal.dark, 0.25 * k);
      }
      if (m.cracks) {
        col = mix(col, pal.dark, 0.85 * crackCover(m.seed, m.cracks, u, v));
      }
      // Moss: grows from the joints and low places, and never glows.
      if (m.moss) {
        const mm = fbm(m.seed + 71, u, v, MOSS_OCTAVES);
        const jointBias = 1 - Math.min(1, p.edge / 7);
        const t = Math.max(0, Math.min(1, (mm + 0.3 * jointBias - (1 - m.moss * 0.55)) * 4));
        col = mix(col, mul(pal.moss, 0.85 + 0.3 * g), t * 0.7);
      }
      out.set(col, (py * TILE + px) * 3);
    }
  }
  if (m.pebbles) {
    pebbles(out, m.seed);
  }
  return out;
}

/** Small stones on plain ground: periodic dots, a dark rim and a lit side. */
function pebbles(t: Float32Array, seed: number): void {
  const n = 18;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (lattice(seed + 5, i, j) > 0.34) {
        continue;
      }
      const cx = ((i + lattice(seed + 6, i, j)) / n) * TILE;
      const cy = ((j + lattice(seed + 8, i, j)) / n) * TILE;
      const r = 1.2 + lattice(seed + 9, i, j) * 1.8;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > r + 0.8) {
            continue;
          }
          const x = (((Math.round(cx) + dx) % TILE) + TILE) % TILE;
          const y = (((Math.round(cy) + dy) % TILE) + TILE) % TILE;
          const o = (y * TILE + x) * 3;
          const lit = d > r ? 0.5 : 1 + (0.35 * -(dx * LIGHT.x + dy * LIGHT.y)) / (r + 1);
          for (let c = 0; c < 3; c++) {
            t[o + c] = Math.min(255, (t[o + c] ?? 0) * (d > r ? 0.5 : 1.15 * lit));
          }
        }
      }
    }
  }
}

const NATURAL_OCTAVES: readonly Octave[] = [
  { freq: 2, amp: 1 },
  { freq: 4, amp: 0.7 },
  { freq: 8, amp: 0.4 },
  { freq: 16, amp: 0.2 },
];

const SHEEN_OCTAVES: readonly Octave[] = [
  { freq: 5, amp: 1 },
  { freq: 10, amp: 0.5 },
];

/** One seamless natural tile, as 0..255 RGB floats: a plain loop over the description. */
function bakeNaturalRgb(d: NaturalShape, seed: number): Float32Array {
  const base = rgb(grade(d.base));
  const alt = rgb(grade(d.alt));
  const dark = rgb(grade(d.dark));
  const hi = rgb(grade(d.hi));
  const out = new Float32Array(TILE * TILE * 3);
  for (let py = 0; py < TILE; py++) {
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      const s = fbm(seed, u, v, NATURAL_OCTAVES);
      let col = mix(base, alt, Math.max(0, Math.min(1, (s - 0.5) * 2 * d.drift + 0.4)));
      if (d.ripple !== undefined) {
        const w = fbm(seed + 57, u, v, [{ freq: 3, amp: 1 }]);
        col = mul(col, 1 + d.ripple.amp * Math.sin((v * d.ripple.waves + w * 1.7) * Math.PI * 2));
      }
      if (d.sheen !== undefined) {
        const sh = fbm(seed + 12, u, v, SHEEN_OCTAVES);
        if (sh > 0.62) {
          col = mix(col, hi, (sh - 0.62) * d.sheen * 2.2);
        } else if (sh < 0.36) {
          col = mix(col, dark, (0.36 - sh) * 2);
        }
      }
      out.set(col, (py * TILE + px) * 3);
    }
  }
  const put = (x: number, y: number, c: Rgb, a: number): void => {
    const o = ((((y % TILE) + TILE) % TILE) * TILE + (((x % TILE) + TILE) % TILE)) * 3;
    const [r, g, b] = [out[o] ?? 0, out[o + 1] ?? 0, out[o + 2] ?? 0];
    out[o] = r + (c[0] - r) * a;
    out[o + 1] = g + (c[1] - g) * a;
    out[o + 2] = b + (c[2] - b) * a;
  };
  // Grains: single texels, bright on the lit side of a clump, dark between.
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = lattice(seed + 3, x, y);
      if (r < d.grains) {
        put(x, y, hi, 0.45);
      } else if (r > 1 - d.grains) {
        put(x, y, dark, 0.5);
      }
    }
  }
  // Blades / leaves: short strokes leaning one way, a dark root and a bright tip.
  if (d.blades !== undefined) {
    const b = d.blades;
    for (let i = 0; i < b.n; i++) {
      const bx = Math.floor(lattice(seed + 20, i, 1) * TILE);
      const by = Math.floor(lattice(seed + 21, i, 2) * TILE);
      const lean = (lattice(seed + 22, i, 3) - 0.5) * 1.4;
      const len = Math.max(2, Math.round(b.len * (0.6 + lattice(seed + 23, i, 4))));
      const tint = lattice(seed + 24, i, 5);
      for (let k = 0; k < len; k++) {
        const x = Math.round(bx + lean * k * (b.wide ? 1.4 : 0.8));
        const y = by - k;
        const t = k / len;
        if (b.wide) {
          put(x, y, tint < 0.5 ? hi : alt, 0.5);
        } else {
          put(x, y, t > 0.6 ? hi : dark, t > 0.6 ? b.hi : b.dark);
        }
        if (k === 0) {
          put(x, y + 1, dark, 0.5);
        }
      }
    }
  }
  // Stones: tiny lit pebbles with a dark underside (wrapped, so seamless).
  if (d.stones !== undefined) {
    for (let i = 0; i < d.stones.n; i++) {
      const cx = Math.floor(lattice(seed + 40, i, 1) * TILE);
      const cy = Math.floor(lattice(seed + 41, i, 2) * TILE);
      const r = 0.8 + lattice(seed + 42, i, 3) * d.stones.size * 0.5;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const q = Math.hypot(dx, dy);
          if (q > r + 0.7) {
            continue;
          }
          const lit = -(dx * LIGHT.x + dy * LIGHT.y) / (r + 1);
          if (q > r) {
            put(cx + dx, cy + dy, dark, 0.55);
          } else {
            put(cx + dx, cy + dy, lit > 0 ? hi : alt, 0.55 + 0.3 * Math.abs(lit));
          }
        }
      }
    }
  }
  return out;
}

/** 0..255 RGB floats as opaque RGBA bytes. */
function toRgba(src: Float32Array): TilePixels {
  const out = new Uint8ClampedArray(TILE * TILE * 4);
  for (let i = 0; i < TILE * TILE; i++) {
    out[i * 4] = src[i * 3] ?? 0;
    out[i * 4 + 1] = src[i * 3 + 1] ?? 0;
    out[i * 4 + 2] = src[i * 3 + 2] ?? 0;
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** One seamless TILE x TILE tile of material `m`. */
export function bakeTile(m: Material): TilePixels {
  return toRgba(bakeRgb(m));
}

/** One seamless TILE x TILE tile of natural ground `d`, varied by `seed`. */
export function bakeNatural(d: NaturalShape, seed: number): TilePixels {
  return toRgba(bakeNaturalRgb(d, seed));
}

/** White and black as channels, what a board is lightened and shaded toward. */
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
const lighter = (c: Rgb, t: number): Rgb => mix(c, WHITE, t);
const darker = (c: Rgb, t: number): Rgb => mul(c, 1 - t);
/** Of `a` and `b` on a ring `TILE` round, how far apart. */
const ringGap = (a: number, b: number): number => {
  const d = Math.abs(a - b) % TILE;
  return Math.min(d, TILE - d);
};

/**
 * A streak along a row: noise slow across the tile and quick down it, so a
 * board or a log shows grain. Wraps, as all of a tile does.
 */
function streak(seed: number, u: number, v: number): number {
  return noiseP(seed, u, (v * 8) % 1, 4);
}

/**
 * Planks (#4713, study 4713-deck-stairs): boards across, alternate boards
 * a shade apart, a dark seam with a lit under-edge, and one butt joint
 * with two nails each.
 */
function plankRgb(shape: BoardShape, body: Rgb, seed: number): Float32Array {
  const out = new Float32Array(TILE * TILE * 3);
  const board = TILE / shape.rows;
  const k = TILE / shape.scale;
  for (let py = 0; py < TILE; py++) {
    const row = Math.floor(py / board);
    const y = py + 0.5 - row * board;
    const tone = mix(body, row % 2 ? WHITE : BLACK, 0.06 + lattice(seed, row, 0) * 0.05);
    const joint = lattice(seed + 3, row, 0) * TILE;
    const mid = row * board + board / 2;
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      let col = mul(tone, 1 + 0.1 * (streak(seed + 50 + row, u, v) - 0.5));
      col = mul(col, 1 - 0.12 * (fbm(seed + 31, u, v, NATURAL_OCTAVES) - 0.4));
      const across = ringGap(px + 0.5, joint);
      if (y < k) {
        col = darker(tone, 0.45);
      } else if (y < 1.8 * k) {
        col = mix(col, lighter(tone, 0.3), 0.7);
      } else if (across < 0.8 * k) {
        col = darker(tone, 0.4);
      } else if (
        Math.min(
          Math.hypot(ringGap(px + 0.5, joint - 3 * k), py + 0.5 - mid),
          Math.hypot(ringGap(px + 0.5, joint + 3 * k), py + 0.5 - mid),
        ) <
        0.85 * k
      ) {
        col = darker(tone, 0.55);
      }
      out.set(col, (py * TILE + px) * 3);
    }
  }
  return out;
}

/** Logs side by side (#4713): each round, a lit stripe along its top, a dark groove between. */
function logRgb(shape: BoardShape, body: Rgb, seed: number): Float32Array {
  const out = new Float32Array(TILE * TILE * 3);
  const log = TILE / shape.rows;
  for (let py = 0; py < TILE; py++) {
    const row = Math.floor(py / log);
    const tone = lighter(body, (row % 3) * 0.04 + lattice(seed, row, 1) * 0.03);
    // Across the log, -1 at its top to 1 at its foot; the groove beyond.
    const s = (py + 0.5 - row * log - log * 0.45) / (log * 0.4);
    for (let px = 0; px < TILE; px++) {
      const u = (px + 0.5) / TILE;
      const v = (py + 0.5) / TILE;
      let col: Rgb;
      if (Math.abs(s) < 1) {
        const round = Math.sqrt(1 - s * s);
        col = mul(tone, 0.72 + 0.28 * round - 0.18 * s);
        col = mul(col, 1 + 0.16 * (streak(seed + 60 + row, u, v) - 0.5));
        const stripe = 1 - Math.min(1, Math.abs(s + 0.48) / 0.2);
        if (stripe > 0) {
          col = mix(col, lighter(tone, 0.35), 0.75 * stripe);
        }
      } else {
        col = darker(tone, s > 0 ? 0.45 : 0.3);
      }
      out.set(col, (py * TILE + px) * 3);
    }
  }
  return out;
}

/**
 * Roof tiles (#4713): rows of scalloped tiles, every other row half a tile
 * on, each row's tongues lying over the top of the row below; a lit lip
 * along each tongue, a dark edge under it and its shadow on the next row.
 */
function roofTileRgb(shape: BoardShape, body: Rgb, seed: number): Float32Array {
  const out = new Float32Array(TILE * TILE * 3);
  const rh = TILE / shape.rows;
  const tw = TILE / shape.cols;
  const k = TILE / shape.scale;
  const bulge = (fx: number): number => rh * 0.38 * 4 * fx * (1 - fx);
  const across = (row: number, px: number): { readonly col: number; readonly fx: number } => {
    const x = px + 0.5 + (((row % 2) + 2) % 2 ? tw / 2 : 0);
    const col = Math.floor(x / tw);
    return { col: ((col % shape.cols) + shape.cols) % shape.cols, fx: x / tw - col };
  };
  for (let py = 0; py < TILE; py++) {
    const row = Math.floor(py / rh);
    const ly = py + 0.5 - row * rh;
    const above = (row - 1 + shape.rows) % shape.rows;
    for (let px = 0; px < TILE; px++) {
      const up = across(above, px);
      const own = across(row, px);
      const over = ly < bulge(up.fx);
      const tile = over ? { row: above, ...up } : { row, ...own };
      // How far above its tongue's edge, and from its sides.
      const edge = over ? bulge(up.fx) - ly : rh + bulge(own.fx) - ly;
      const side = Math.min(tile.fx, 1 - tile.fx) * tw;
      const id = lattice(seed, tile.col, tile.row);
      const tone = mix(
        body,
        id > 0.5 ? WHITE : BLACK,
        0.06 + lattice(seed + 1, tile.col, tile.row) * 0.06,
      );
      let col = mul(
        tone,
        1 - 0.1 * (fbm(seed + 31, (px + 0.5) / TILE, (py + 0.5) / TILE, NATURAL_OCTAVES) - 0.4),
      );
      // Darker up where it slides under the row above.
      col = mul(col, 0.88 + 0.12 * Math.min(1, (rh - edge + rh * 0.5) / rh));
      if (edge < 0.9 * k || side < 0.7 * k) {
        col = darker(body, 0.45);
      } else if (edge < 2.4 * k) {
        col = mix(col, lighter(tone, 0.3), 0.6);
      } else if (!over) {
        const under = ly - bulge(up.fx);
        if (under < 2.5 * k) {
          col = darker(col, 0.25 * (1 - under / (2.5 * k)));
        }
      }
      out.set(col, (py * TILE + px) * 3);
    }
  }
  return out;
}

/** One seamless tile of `material`'s rows in `body`, an ungraded colour, varied by `seed`. */
export function bakeBoards(material: BoardMaterial, body: number, seed: number): TilePixels {
  const tone = rgb(grade(body));
  const shape = BOARDS[material];
  switch (material) {
    case "plank":
      return toRgba(plankRgb(shape, tone, seed));
    case "log":
      return toRgba(logRgb(shape, tone, seed));
    case "roof-tile":
      return toRgba(roofTileRgb(shape, tone, seed));
  }
}

/** `pixels` turned a quarter: its rows its columns, as a deck's long side turns its boards. */
export function turned(pixels: TilePixels): TilePixels {
  const out = new Uint8ClampedArray(TILE * TILE * 4);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      out.set(pixels.subarray((x * TILE + y) * 4, (x * TILE + y) * 4 + 4), (y * TILE + x) * 4);
    }
  }
  return out;
}

export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Non-tiling-looking noise in world space: one 8192-unit period, `feat` units a cell. */
const WORLD = 8192;

function wn(seed: number, wx: number, wy: number, feat: number): number {
  const f = Math.max(1, Math.round(WORLD / feat));
  return noiseP(seed, (((wx / WORLD) % 1) + 1) % 1, (((wy / WORLD) % 1) + 1) % 1, f);
}

function wfbm(seed: number, wx: number, wy: number, feat: number): number {
  let s = 0;
  let t = 0;
  for (let i = 0; i < 3; i++) {
    const a = 1 / 2 ** i;
    s += a * wn(seed + i * 17, wx, wy, feat / 2 ** i);
    t += a;
  }
  return s / t;
}

/** World units one cover-mask texel spans. */
export const COVER_CELL = 8;

/** Cover-mask texels between two samples of its fields. */
const FIELD_STEP = 2;

/** The feature size of `take`'s fine field, in world units, where a biome has one (`COVER.fine`). */
const TAKE_FINE_FEATURE = 96;

/** A map's cover mask: `w` x `h` RGBA texels, one per COVER_CELL world units. */
export interface CoverMask {
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  readonly w: number;
  readonly h: number;
}

/**
 * Where a map's natural grounds lie over its stone (#4309), from the
 * study's two slow world-space fields: red is `take`, how far natural
 * ground replaces stone, green is `pick`, how far the biome's second
 * cover replaces its first. One texel per COVER_CELL world units over
 * `width` x `height`; linear filtered, so no edge is a line.
 */
export function bakeCoverMask(
  biome: Biome,
  seed: number,
  width: number,
  height: number,
): CoverMask {
  const { amount, fine, fade } = COVER[biome];
  // Spreads the mixed field back to one field's spread, so the cover share stays.
  const spread = 1 / Math.hypot(1 - fine, fine);
  const w = Math.ceil(width / COVER_CELL);
  const h = Math.ceil(height / COVER_CELL);
  // The fields are smooth (only the finest octave of `take`'s fine field,
  // 24 units, is finer than two samples, and that one only softens), so they
  // are sampled every FIELD_STEP texels and interpolated between: a quarter
  // of the noise for the same edge, which the smoothstep after draws.
  const gw = Math.ceil(w / FIELD_STEP) + 1;
  const gh = Math.ceil(h / FIELD_STEP) + 1;
  const take = new Float32Array(gw * gh);
  const pick = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const wx = (i * FIELD_STEP + 0.5) * COVER_CELL;
      const wy = (j * FIELD_STEP + 0.5) * COVER_CELL;
      const slow = wfbm(seed + 1, wx, wy, 520);
      take[j * gw + i] =
        fine === 0
          ? slow
          : 0.5 +
            (slow * (1 - fine) + wfbm(seed + 3, wx, wy, TAKE_FINE_FEATURE) * fine - 0.5) * spread;
      pick[j * gw + i] = wfbm(seed + 2, wx, wy, 380);
    }
  }
  const at = (field: Float32Array, x: number, y: number): number => {
    const i = Math.floor(x / FIELD_STEP);
    const j = Math.floor(y / FIELD_STEP);
    const fx = x / FIELD_STEP - i;
    const fy = y / FIELD_STEP - j;
    const o = j * gw + i;
    const top = (field[o] ?? 0) + ((field[o + 1] ?? 0) - (field[o] ?? 0)) * fx;
    const bottom = (field[o + gw] ?? 0) + ((field[o + gw + 1] ?? 0) - (field[o + gw] ?? 0)) * fx;
    return top + (bottom - top) * fy;
  };
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = smoothstep(
        0.57 - fade / 2 - amount * 0.3,
        0.57 + fade / 2 - amount * 0.3,
        at(take, x, y),
      );
      const kb = k <= 0 ? 0 : smoothstep(0.46, 0.58, at(pick, x, y));
      const o = (y * w + x) * 4;
      data[o] = Math.round(255 * k);
      data[o + 1] = Math.round(255 * kb);
      data[o + 3] = 255;
    }
  }
  return { data, w, h };
}
