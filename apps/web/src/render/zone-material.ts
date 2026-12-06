import type { Vec2 } from "@vibewars/game-core";
import type { Biome } from "@vibewars/game-maps/schema";

import { SLUSH } from "./arena-palette.js";
import { lattice, smoothstep } from "./texture-pack/bake-tile.js";

/**
 * A zone is its own material with no hard edge (Q224, #4311, study
 * #4291): its area is blurred, warped by noise and thresholded softly,
 * so it ends the way the stuff itself ends, in tendrils, never in a
 * drawn line. Damage still applies exactly inside the polygon.
 */
export type ZoneMaterial =
  | "scorched"
  | "molten"
  | "vent"
  | "rockfall"
  | "mire"
  | "foul-water"
  | "toxic-fog"
  | "spring"
  | "grove"
  | "spire"
  /** Not a zone: a shallow water's bank, foam over wet ground. */
  | "shore";

export type Rgb = readonly [number, number, number];

/** What the ground turns into just outside a material, and how strongly. */
const HALO: Record<ZoneMaterial, { readonly colour: Rgb; readonly strength: number }> = {
  scorched: { colour: [10, 8, 8], strength: 0.55 },
  molten: { colour: [14, 8, 6], strength: 0.6 },
  vent: { colour: [12, 9, 8], strength: 0.5 },
  rockfall: { colour: [14, 13, 12], strength: 0.3 },
  mire: { colour: [18, 20, 12], strength: 0.5 },
  "foul-water": { colour: [20, 24, 12], strength: 0.45 },
  "toxic-fog": { colour: [30, 34, 14], strength: 0 },
  spring: { colour: [14, 30, 34], strength: 0.35 },
  grove: { colour: [14, 24, 12], strength: 0.3 },
  spire: { colour: [16, 12, 22], strength: 0.4 },
  shore: { colour: [12, 16, 16], strength: 0.45 },
};

/** `colour`, 0xrrggbb, as channels. */
const rgbOf = (colour: number): Rgb => [(colour >> 16) & 0xff, (colour >> 8) & 0xff, colour & 0xff];

/** A mire on snow is slush (#4813): its halo is the snow trodden dark. */
const SLUSH_HALO = { colour: rgbOf(SLUSH.halo), strength: 0.45 };
const SLUSH_DARK = rgbOf(SLUSH.dark);
const SLUSH_LIGHT = rgbOf(SLUSH.light);
const SLUSH_SHEEN = rgbOf(SLUSH.sheen);
const SLUSH_GRIT = rgbOf(SLUSH.grit);

/** What the ground just outside `art` turns into. */
function haloOf(art: ZoneMaterialArt): { readonly colour: Rgb; readonly strength: number } {
  return art.material === "mire" && art.biome === "snow" ? SLUSH_HALO : HALO[art.material];
}

/** A vent's hot mouth. */
export const VENT_HOT: Rgb = [255, 120, 30];
export const VENT_CORE: Rgb = [255, 200, 110];

/** World units the area is blurred by, per pass of two: it reaches twice that past the polygon. */
const BLUR_UNITS = 5;
/** World units a material's texture reaches past its polygon: the blur's reach, and a margin. */
export const ZONE_MATERIAL_REACH = 12;
/** The light the material's relief catches: from the upper left, as the arena's sun. */
const LIGHT = { x: -0.6, y: -0.8 };

/** Value noise in [0,1) at world (wx, wy), `feat` world units a cell. */
function wn(seed: number, wx: number, wy: number, feat: number): number {
  const x = wx / feat;
  const y = wy / feat;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = lattice(seed, ix, iy);
  const b = lattice(seed, ix + 1, iy);
  const c = lattice(seed, ix, iy + 1);
  const d = lattice(seed, ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** `octaves` of `wn`, each half the last one's cell, normalised to [0,1). */
function wfbm(seed: number, wx: number, wy: number, feat: number, octaves: number): number {
  let s = 0;
  let t = 0;
  for (let i = 0; i < octaves; i += 1) {
    const a = 1 / 2 ** i;
    s += a * wn(seed + i * 17, wx, wy, feat / 2 ** i);
    t += a;
  }
  return s / t;
}

/** Everything a zone's material needs, worked out once per map. */
export interface ZoneMaterialArt {
  readonly material: ZoneMaterial;
  /** The map's biome: a mire on snow is slush, not mud (#4813). */
  readonly biome: Biome;
  readonly outline: readonly Vec2[];
  /** The outline's box grown by `ZONE_MATERIAL_REACH` on every side: what the texture covers. */
  readonly bounds: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  readonly centroid: Vec2;
  /** The outline's mean distance from its centroid: a vent's mouth is sized by it. */
  readonly radius: number;
  readonly hot: Rgb;
  readonly core: Rgb;
  readonly seed: number;
}

/** RGBA pixels, not premultiplied, row by row: what `putImageData` takes. */
export interface MaterialPixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray<ArrayBuffer>;
}

/** Fills `cover` with 1 at each pixel whose centre is inside `outline`, by scanline. */
function rasterize(
  outline: readonly Vec2[],
  left: number,
  top: number,
  scale: number,
  width: number,
  cover: Float32Array,
): void {
  const height = cover.length / width;
  const crossings: number[] = [];
  for (let y = 0; y < height; y += 1) {
    const wy = top + (y + 0.5) / scale;
    crossings.length = 0;
    for (let i = 0; i < outline.length; i += 1) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      if (a === undefined || b === undefined || a.y > wy === b.y > wy) {
        continue;
      }
      crossings.push(a.x + ((wy - a.y) / (b.y - a.y)) * (b.x - a.x));
    }
    crossings.sort((p, q) => p - q);
    for (let c = 0; c + 1 < crossings.length; c += 2) {
      const from = Math.max(0, Math.ceil(((crossings[c] ?? 0) - left) * scale - 0.5));
      const to = Math.min(width - 1, Math.floor(((crossings[c + 1] ?? 0) - left) * scale - 0.5));
      for (let x = from; x <= to; x += 1) {
        cover[y * width + x] = 1;
      }
    }
  }
}

/** Two passes of a box blur `r` pixels each way, in place, by running sums: a soft tent of reach 2r. */
function blur(m: Float32Array, width: number, r: number): void {
  const height = m.length / width;
  const tmp = new Float32Array(m.length);
  const span = 2 * r + 1;
  /** One pass along `count` lines of `length` samples, `step` apart, `next` lines apart. */
  const pass = (
    from: Float32Array,
    to: Float32Array,
    count: number,
    length: number,
    step: number,
    next: number,
  ): void => {
    for (let line = 0; line < count; line += 1) {
      const base = line * next;
      const at = (k: number): number =>
        from[base + Math.min(length - 1, Math.max(0, k)) * step] ?? 0;
      let s = 0;
      for (let k = -r; k <= r; k += 1) {
        s += at(k);
      }
      for (let i = 0; i < length; i += 1) {
        to[base + i * step] = s / span;
        s += at(i + r + 1) - at(i - r);
      }
    }
  };
  for (let round = 0; round < 2; round += 1) {
    pass(m, tmp, height, width, 1, width);
    pass(tmp, m, width, height, width, 1);
  }
}

/**
 * `art`'s area over its texture at `scale` pixels a world unit, as the
 * warped value its material is thresholded by: the blurred cover, pushed
 * by noise where it is neither in nor out, so the rim breaks into
 * tendrils while the middle stays whole. 0 past the blur's reach.
 */
export function zoneMaterialField(art: ZoneMaterialArt, scale: number): MaterialField {
  const { left, top, width: w, height: h } = art.bounds;
  const width = Math.max(1, Math.ceil(w * scale));
  const height = Math.max(1, Math.ceil(h * scale));
  const field = new Float32Array(width * height);
  rasterize(art.outline, left, top, scale, width, field);
  blur(field, width, Math.max(1, Math.round(BLUR_UNITS * scale)));
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const m = field[i] ?? 0;
      if (m < 0.04) {
        field[i] = 0;
        continue;
      }
      // Whole inside: no warp moves it.
      if (m > 0.999) {
        continue;
      }
      const wx = left + (x + 0.5) / scale;
      const wy = top + (y + 0.5) / scale;
      // A broad push bends the rim; a fine one frays it into tendrils.
      const warp =
        (wfbm(art.seed + 31, wx, wy, 40, 3) - 0.5) * 1.2 +
        (wn(art.seed + 33, wx, wy, 7) - 0.5) * 0.9;
      field[i] = m + warp * 4 * m * (1 - m);
    }
  }
  return { width, height, field };
}

/** The warped area value per pixel, row by row. */
export interface MaterialField {
  readonly width: number;
  readonly height: number;
  readonly field: Float32Array;
}

/** How much of the material shows where the warped area is `v`: its soft edge. */
export const materialAlpha = (v: number): number => smoothstep(0.38, 0.56, v);

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const mul = (c: Rgb, f: number): Rgb => [c[0] * f, c[1] * f, c[2] * f];

/** The material's own colour and alpha at world (wx, wy); `d` is how deep inside it is, 0 to 1. */
/** A noise over world units. */
type Noise = (wx: number, wy: number) => number;

/** World units between a material's noise samples: well under its finest feature, 11 u. */
const NOISE_STEP = 3;

/**
 * A noise sampled every `NOISE_STEP` over a material's bounds, the first
 * time it is read, then read between samples: a pixel costs four reads,
 * not a dozen noise lookups. The material's thresholds still apply per
 * pixel, so its seams stay sharp.
 */
interface Sampled {
  readonly noise: Noise;
  readonly left: number;
  readonly top: number;
  readonly cols: number;
  readonly rows: number;
  grid: Float32Array | undefined;
}

function sampled(art: ZoneMaterialArt, noise: Noise): Sampled {
  const { left, top, width, height } = art.bounds;
  const cols = Math.ceil(width / NOISE_STEP) + 2;
  const rows = Math.ceil(height / NOISE_STEP) + 2;
  return { noise, left, top, cols, rows, grid: undefined };
}

/** `s` at world `wx`, `wy`, between its samples. */
function read(s: Sampled, wx: number, wy: number): number {
  const { cols, rows, left, top } = s;
  let grid = s.grid;
  if (grid === undefined) {
    grid = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        grid[r * cols + c] = s.noise(left + c * NOISE_STEP, top + r * NOISE_STEP);
      }
    }
    s.grid = grid;
  }
  const gx = Math.min(cols - 1.001, Math.max(0, (wx - left) / NOISE_STEP));
  const gy = Math.min(rows - 1.001, Math.max(0, (wy - top) / NOISE_STEP));
  const c = Math.floor(gx);
  const r = Math.floor(gy);
  const fx = gx - c;
  const fy = gy - r;
  const i = r * cols + c;
  const p = grid[i] ?? 0;
  const q = grid[i + 1] ?? 0;
  const u = grid[i + cols] ?? 0;
  const v = grid[i + cols + 1] ?? 0;
  return p + (q - p) * fx + (u - p) * fy + (p - q - u + v) * fx * fy;
}

/** The noises a material is painted with, each sampled once over its bounds. */
interface MaterialNoise {
  readonly n1: Sampled;
  readonly n2: Sampled;
  /** 1 on a seam of the noise. */
  readonly ridge: Sampled;
  readonly chunk: Sampled;
  readonly sheen: Sampled;
  readonly bubble: Sampled;
  readonly cloud: Sampled;
  readonly vein: Sampled;
}

function materialNoise(art: ZoneMaterialArt): MaterialNoise {
  const { seed } = art;
  return {
    n1: sampled(art, (wx, wy) => wfbm(seed, wx, wy, 90, 3)),
    n2: sampled(art, (wx, wy) => wn(seed + 5, wx, wy, 22)),
    ridge: sampled(art, (wx, wy) => 1 - Math.abs(wfbm(seed + 7, wx, wy, 70, 3) - 0.5) * 2),
    chunk: sampled(art, (wx, wy) => wfbm(seed + 9, wx, wy, 26, 2)),
    sheen: sampled(art, (wx, wy) => wfbm(seed + 3, wx, wy, 40, 2)),
    bubble: sampled(art, (wx, wy) => wn(seed + 8, wx, wy, 14)),
    cloud: sampled(art, (wx, wy) => wfbm(seed + 4, wx, wy, 80, 4)),
    vein: sampled(art, (wx, wy) => 1 - Math.abs(wfbm(seed + 11, wx, wy, 44, 2) - 0.5) * 2),
  };
}

function materialPixel(
  art: ZoneMaterialArt,
  noise: MaterialNoise,
  wx: number,
  wy: number,
  d: number,
): readonly [Rgb, number] {
  const { seed } = art;
  const n1 = read(noise.n1, wx, wy);
  const n2 = read(noise.n2, wx, wy);
  const ridge = (): number => read(noise.ridge, wx, wy);
  /** How much the noise's slope faces the light. */
  const lit = (): number => {
    const sx = read(noise.n1, wx + 3, wy) - n1;
    const sy = read(noise.n1, wx, wy + 3) - n1;
    return 1 - (sx * LIGHT.x + sy * LIGHT.y) * 7;
  };
  switch (art.material) {
    case "scorched": {
      // Black char, ember seams that die out toward the rim.
      const r = ridge();
      let col = mix(mul([38, 32, 30], 0.7 + 0.6 * n1), [20, 17, 16], 0.5 * (1 - n2));
      const seam = smoothstep(0.93, 0.985, r) * smoothstep(0.35, 0.8, d);
      col = mix(col, VENT_HOT, seam * 0.9);
      col = mix(col, [255, 190, 90], smoothstep(0.985, 1, r) * seam);
      return [col, 0.9];
    }
    case "molten": {
      // Dark crust plates on a hot sheet; the rim is crust, cooled.
      const gap = smoothstep(0.7, 0.9, ridge());
      const crust = mul([46, 34, 30], 0.9 + 0.35 * n1 * lit());
      const glow = mix([200, 70, 16], [255, 170, 60], n2);
      const heat = Math.min(1, gap * 1.2 + 0.1) * smoothstep(0.1, 0.55, d);
      return [mix(crust, glow, heat), 1];
    }
    case "vent": {
      // Cracked cinder with a hot mouth at the centre.
      const rr = Math.hypot(wx - art.centroid.x, wy - art.centroid.y) / Math.max(1, art.radius);
      const mouth = 1 - smoothstep(0.08, 0.38, rr);
      let col = mix(
        mul([44, 38, 36], 0.7 + 0.6 * n1),
        [20, 16, 15],
        smoothstep(0.88, 0.97, ridge()),
      );
      col = mix(col, art.hot, mouth * (0.6 + 0.4 * n2));
      col = mix(col, art.core, mouth * mouth * 0.7);
      return [col, 0.92];
    }
    case "rockfall": {
      // Lit rubble and dark gaps, thinning to loose stones at the rim.
      const chunk = smoothstep(0.45, 0.6, read(noise.chunk, wx, wy));
      const col = mix([22, 20, 18], mul([100, 90, 78], 0.7 + 0.5 * n2), chunk);
      const stone = chunk > 0 ? Math.max(0.5, Math.min(1.5, lit())) : 1;
      return [mul(col, stone), Math.max(chunk * 0.95, 0.6 * smoothstep(0.4, 0.8, d))];
    }
    case "mire": {
      if (art.biome === "snow") {
        // Slush: grey-blue meltwater, a pale wet sheen, sparse grit, no bubbles.
        let col = mix(SLUSH_DARK, SLUSH_LIGHT, n1);
        const sheen = smoothstep(0.6, 0.76, read(noise.sheen, wx, wy));
        col = mix(col, SLUSH_SHEEN, Math.min(1, sheen * 0.4 * lit()));
        col = mix(col, SLUSH_GRIT, smoothstep(0.95, 0.985, read(noise.bubble, wx, wy)) * 0.7);
        return [col, 0.92];
      }
      // Wet mud: a sheen, slow bubbles, a creeping rim.
      let col = mix([34, 38, 22], [56, 58, 30], n1);
      const sheen = smoothstep(0.62, 0.75, read(noise.sheen, wx, wy));
      col = mix(col, [120, 130, 80], Math.min(1, sheen * 0.35 * lit()));
      col = mix(col, [90, 100, 50], smoothstep(0.92, 0.97, read(noise.bubble, wx, wy)) * 0.6);
      return [col, 0.92];
    }
    case "foul-water": {
      // Murky green, its slow ripples drawn over it each frame.
      const w = 0.5 + 0.5 * Math.sin(wx * 0.06 + Math.sin(wy * 0.04 + n1 * 4) * 2);
      const col = mix([40, 54, 30], [70, 84, 38], w * 0.5 + n1 * 0.5);
      return [mix(col, [140, 150, 60], smoothstep(0.9, 0.97, ridge()) * 0.4), 0.88];
    }
    case "toxic-fog": {
      // Wisps, not a shape: the alpha follows a cloud, never the polygon.
      const cloud = smoothstep(0.35, 0.75, read(noise.cloud, wx, wy));
      return [mix([88, 100, 40], [150, 160, 70], n2), 0.5 * cloud * smoothstep(0, 0.6, d)];
    }
    case "spring": {
      // Clear teal water with caustic lines, brighter in the shallows.
      const caustic =
        smoothstep(0.9, 0.98, ridge()) * 0.5 +
        smoothstep(0.9, 0.98, read(noise.vein, wx, wy)) * 0.4;
      const col = mix([20, 70, 80], [40, 120, 124], Math.min(1, n1 * 0.7 + (1 - d) * 0.4));
      return [mix(col, [170, 240, 230], caustic * 0.7), 0.85];
    }
    case "grove": {
      // Deep grass, leaf flecks and a few pale flowers.
      let col = mul(mix([30, 54, 28], [52, 90, 40], n1), 0.8 + 0.24 * lit());
      const fleck = lattice(seed + 6, Math.floor(wx / 4), Math.floor(wy / 4));
      if (fleck > 0.965) {
        col = mix(col, [100, 140, 60], 0.5);
      } else if (fleck < 0.012) {
        col = mix(col, [230, 220, 200], 0.9);
      }
      return [col, 0.92];
    }
    case "spire": {
      // The draining spire's violet wash, its ring drawn over it.
      return [mix([42, 34, 54], [74, 58, 106], n1 * 0.7 + n2 * 0.3), 0.6];
    }
    case "shore": {
      // Foam breaking up where the water meets the bank, a lace of it a
      // little further in, then clear: the water's own fill shows.
      const froth =
        smoothstep(0.45, 0.65, read(noise.bubble, wx, wy)) * (1 - smoothstep(0.05, 0.4, d));
      const lace = smoothstep(0.9, 0.97, read(noise.vein, wx, wy)) * (1 - smoothstep(0.2, 0.6, d));
      return [mix([168, 210, 218], [226, 244, 246], n2), Math.min(0.85, froth * 0.75 + lace * 0.5)];
    }
  }
}

/**
 * `art`'s material painted at `scale` pixels a world unit over its
 * bounds: a halo of its own kind just outside, then the material, its
 * edge decided by noise. The same art always paints the same pixels.
 */
export function paintZoneMaterial(art: ZoneMaterialArt, scale: number): MaterialPixels {
  const { width, height, field } = zoneMaterialField(art, scale);
  const data = new Uint8ClampedArray(width * height * 4);
  const halo = haloOf(art);
  const noise = materialNoise(art);
  const { left, top } = art.bounds;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const v = field[y * width + x] ?? 0;
      // A bank is clear water deep inside: a river's middle costs nothing.
      if (v <= 0 || (art.material === "shore" && v > 0.95)) {
        continue;
      }
      const a = materialAlpha(v);
      const h = smoothstep(0.12, 0.4, v) * (1 - a) * halo.strength;
      let rgb: Rgb = halo.colour;
      let alpha = h;
      if (a > 0) {
        const [colour, own] = materialPixel(
          art,
          noise,
          left + (x + 0.5) / scale,
          top + (y + 0.5) / scale,
          Math.min(1, Math.max(0, (v - 0.4) * 2)),
        );
        const over = a * own;
        alpha = over + h * (1 - over);
        rgb = alpha > 0 ? mix(halo.colour, colour, over / alpha) : colour;
      }
      const o = (y * width + x) * 4;
      data[o] = rgb[0];
      data[o + 1] = rgb[1];
      data[o + 2] = rgb[2];
      data[o + 3] = alpha * 255;
    }
  }
  return { width, height, data };
}

/**
 * Pixels per world unit a zone's material is baked at: the floor's
 * grain, smoothed when drawn. Its paint costs some microseconds a
 * pixel, so it is baked in the ground worker, once per map (#4309).
 */
export const ZONE_MATERIAL_SCALE = 1;
/** The longest side of a zone's material, in pixels, however large the zone. */
const ZONE_MATERIAL_MAX_SIDE = 2048;

/** A zone's material, baked, and the pixels a world unit it was baked at. */
export interface ZoneBake extends MaterialPixels {
  readonly scale: number;
}

/** `art` baked as the ground worker bakes it. */
export function bakeZoneMaterial(art: ZoneMaterialArt): ZoneBake {
  const { width, height } = art.bounds;
  const scale = Math.min(ZONE_MATERIAL_SCALE, ZONE_MATERIAL_MAX_SIDE / Math.max(1, width, height));
  return { ...paintZoneMaterial(art, scale), scale };
}

/** What tells `art`'s bake from any other zone's: the scene finds a zone's bake by it. */
export function zoneMaterialKey(art: ZoneMaterialArt): string {
  return `${art.material}:${art.biome}:${String(art.seed)}:${JSON.stringify(art.outline)}`;
}
