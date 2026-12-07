// A software rasteriser for the study (#4921): triangles in character
// units, seen by the game's camera (camera.ts: floor in plan, heights 1:1,
// round sections squashed by VIEW_SQUASH), lit by the one sun of
// visual-style.md §2 (from the north-west, 315°, 50° up), flat-shaded in
// three bands like the vector backend's materials, with the vector
// backend's ink outline round the silhouette. Supersampled, then boxed
// down to the atlas frame.

/** @typedef {import("./mesh.mjs").Vec3} Vec3 */
/** @typedef {import("./mesh.mjs").Tri} Tri */
/** @typedef {{ kind: string, tone: string, shade?: number, alpha?: number }} MaterialInfo */
/** @typedef {{ readonly lit: number, readonly dark: number }} ShadingRule */
/** @typedef {{ readonly width: number, readonly height: number, readonly feetX: number, readonly feetY: number }} Frame */
/** @typedef {{ rgba: Uint8ClampedArray, width: number, height: number }} Raster */
/**
 * @typedef {object} RenderOptions
 * @property {number} heading degrees, the definition's: 0 faces the camera
 * @property {Frame} frame
 * @property {number} scale px per character unit
 * @property {number} [supersample]
 * @property {ReadonlyMap<string, MaterialInfo>} materials by material id
 * @property {Readonly<Record<string, string>>} tones hex colour by tone id
 * @property {Readonly<Record<string, ShadingRule>>} rules by material kind
 * @property {string} [ink]
 */

const VIEW_SQUASH = 0.82;
// The camera that squashes a circle to 0.82 looks down at asin(0.82) ≈ 55°;
// a point's distance along that view is what decides what is in front.
const DEPTH_Y = VIEW_SQUASH;
const DEPTH_Z = Math.sqrt(1 - VIEW_SQUASH * VIEW_SQUASH);

/** The sun: screen azimuth 315° (upper left), elevation 50° (day). */
const SUN = (() => {
  const az = ((315 - 90) * Math.PI) / 180;
  const el = (50 * Math.PI) / 180;
  // Screen "up" is away from the camera, so screen up = world −y.
  return normalize({
    x: Math.cos(az) * Math.cos(el),
    y: Math.sin(az) * Math.cos(el),
    z: Math.sin(el),
  });
})();
const AMBIENT = 0.45;
const SUN_INTENSITY = 0.55;

/**
 * The vector backend's `tint`: below 1 scales towards black, above 1 mixes towards white.
 *
 * @param {string} hex `#rrggbb`
 * @param {number} k
 * @returns {[number, number, number]}
 */
export function tintHex(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  /** @param {number} c */
  const one = (c) => {
    const v = k <= 1 ? c * k : c + (255 - c) * Math.min(1, k - 1);
    return Math.max(0, Math.min(255, Math.round(v)));
  };
  return [one(n >> 16), one((n >> 8) & 255), one(n & 255)];
}

/** @param {Vec3} v @returns {Vec3} */
function normalize(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/** `anchors.ts`'s `turned`. @param {Vec3} p @param {number} heading @returns {Vec3} */
function turned(p, heading) {
  const a = (heading * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return { x: p.x * cos + p.y * sin, y: -p.x * sin + p.y * cos, z: p.z };
}

/**
 * Draw `tris` turned to `heading` into a frame with the feet at
 * `(frame.feetX, frame.feetY)`, `scale` px per unit.
 *
 * @param {readonly Tri[]} tris
 * @param {RenderOptions} options
 * @returns {Raster}
 */
export function render(
  tris,
  { heading, frame, scale, supersample = 4, materials, tones, rules, ink = "#08080a" },
) {
  const S = supersample;
  const W = frame.width * S;
  const H = frame.height * S;
  const colour = new Float32Array(W * H * 3);
  const depth = new Float32Array(W * H).fill(-Infinity);
  const part = new Int32Array(W * H).fill(-1);
  /** @type {Map<string, number>} */
  const parts = new Map();
  /** @param {string} name */
  const partId = (name) => {
    let id = parts.get(name);
    if (id === undefined) {
      id = parts.size;
      parts.set(name, id);
    }
    return id;
  };
  /** @type {Map<string, [number, number, number]>} */
  const shaded = new Map();
  /** @param {string} materialId @param {number} band */
  const colourOf = (materialId, band) => {
    const key = `${materialId}/${String(band)}`;
    let c = shaded.get(key);
    if (c === undefined) {
      const m = materials.get(materialId);
      if (m === undefined) throw new Error(`no material ${materialId}`);
      const tone = tones[m.tone];
      if (tone === undefined) throw new Error(`no tone ${m.tone}`);
      const rule = rules[m.kind] ?? { lit: 1, dark: 1 };
      const base = tintHex(tone, m.shade ?? 1);
      const k = band === 2 ? rule.lit : band === 0 ? rule.dark : 1;
      c = tintHex(`#${base.map((v) => v.toString(16).padStart(2, "0")).join("")}`, k);
      shaded.set(key, c);
    }
    return c;
  };
  /** @param {Vec3} p */
  const toScreen = (p) => ({
    x: (frame.feetX + p.x * scale) * S,
    y: (frame.feetY - (p.z - p.y * VIEW_SQUASH) * scale) * S,
    d: p.y * DEPTH_Y + p.z * DEPTH_Z,
  });

  for (const t of tris) {
    const a = turned(t.a, heading);
    const b = turned(t.b, heading);
    const c = turned(t.c, heading);
    const n = normalize({
      x: (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y),
      y: (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z),
      z: (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x),
    });
    const light = AMBIENT + SUN_INTENSITY * Math.max(0, n.x * SUN.x + n.y * SUN.y + n.z * SUN.z);
    const band = light >= 0.78 ? 2 : light >= 0.56 ? 1 : 0;
    const rgb = colourOf(t.material, band);
    const id = partId(t.part);
    const A = toScreen(a);
    const B = toScreen(b);
    const C = toScreen(c);
    const area = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    if (Math.abs(area) < 1e-9) continue;
    const minX = Math.max(0, Math.floor(Math.min(A.x, B.x, C.x)));
    const maxX = Math.min(W - 1, Math.ceil(Math.max(A.x, B.x, C.x)));
    const minY = Math.max(0, Math.floor(Math.min(A.y, B.y, C.y)));
    const maxY = Math.min(H - 1, Math.ceil(Math.max(A.y, B.y, C.y)));
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        const w0 = ((B.x - px) * (C.y - py) - (B.y - py) * (C.x - px)) / area;
        const w1 = ((C.x - px) * (A.y - py) - (C.y - py) * (A.x - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const d = w0 * A.d + w1 * B.d + w2 * C.d;
        const i = y * W + x;
        if (d <= (depth[i] ?? -Infinity)) continue;
        depth[i] = d;
        part[i] = id;
        colour[i * 3] = rgb[0];
        colour[i * 3 + 1] = rgb[1];
        colour[i * 3 + 2] = rgb[2];
      }
    }
  }

  // Box down to the frame: coverage becomes alpha.
  const w = frame.width;
  const h = frame.height;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const cover = new Float32Array(w * h);
  const near = new Float32Array(w * h).fill(-Infinity);
  const who = new Int32Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      /** @type {Map<number, number>} */
      const counts = new Map();
      const o = y * w + x;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const i = (y * S + sy) * W + x * S + sx;
          const p = part[i] ?? -1;
          if (p < 0) continue;
          n++;
          r += colour[i * 3] ?? 0;
          g += colour[i * 3 + 1] ?? 0;
          b += colour[i * 3 + 2] ?? 0;
          near[o] = Math.max(near[o] ?? -Infinity, depth[i] ?? -Infinity);
          counts.set(p, (counts.get(p) ?? 0) + 1);
        }
      }
      cover[o] = n / (S * S);
      if (n > 0) {
        rgba[o * 4] = r / n;
        rgba[o * 4 + 1] = g / n;
        rgba[o * 4 + 2] = b / n;
        rgba[o * 4 + 3] = (255 * n) / (S * S);
        let best = -1;
        let bestN = 0;
        for (const [k, v] of counts) {
          if (v > bestN) {
            best = k;
            bestN = v;
          }
        }
        who[o] = best;
      }
    }
  }

  // Ink: a ring outside the silhouette, and creases where a part ends in
  // front of another or the depth steps, like the vector backend's folds.
  const inkRgb = tintHex(ink, 1);
  /** @param {number} o */
  const solid = (o) => (cover[o] ?? 0) >= 0.5;
  const out = new Uint8ClampedArray(rgba);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = y * w + x;
      /** @type {number[]} */
      const nb = [];
      if (x > 0) nb.push(o - 1);
      if (x < w - 1) nb.push(o + 1);
      if (y > 0) nb.push(o - w);
      if (y < h - 1) nb.push(o + w);
      if (!solid(o)) {
        if (nb.some(solid)) {
          out[o * 4] = inkRgb[0];
          out[o * 4 + 1] = inkRgb[1];
          out[o * 4 + 2] = inkRgb[2];
          out[o * 4 + 3] = 255;
        }
        continue;
      }
      let crease = 0;
      const nearO = near[o] ?? -Infinity;
      for (const q of nb) {
        if (!solid(q)) continue;
        const nearQ = near[q] ?? -Infinity;
        if (who[q] !== who[o] && nearQ < nearO) crease = Math.max(crease, 0.55);
        else if (nearO - nearQ > 0.22) crease = Math.max(crease, 0.4);
      }
      if (crease > 0) {
        for (let k = 0; k < 3; k++)
          out[o * 4 + k] = (rgba[o * 4 + k] ?? 0) * (1 - crease) + (inkRgb[k] ?? 0) * crease;
      }
    }
  }
  return { rgba: out, width: w, height: h };
}
