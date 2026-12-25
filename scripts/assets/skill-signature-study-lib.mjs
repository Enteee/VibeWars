// Shared pieces of the signature skill studies (#5272 Meteor Shower, #5279
// Fire Magic strikes): colours, the SVG primitives, the fire parts (rock,
// trail, flash, debris, scorch, pool), a body with its team ring, the floor
// panel and the inkscape + magick raster step. Everything is flat fills,
// polygons and stepped alpha rings, no filters or gradients, so Phaser's
// graphics paint the same pixels (apps/web/src/render/skill-signatures.ts).

import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const artDir = join(root, "docs", "art");

export const C = {
  bg: "#0e1116",
  ink: "#9aa3ad",
  inkDim: "#6b7682",
  floor: "#3e3b31",
  floorDark: "#35332a",
  floorLight: "#484437",
  shadow: "#000000",
  // §1 danger pair, the fire pool and flame tones (ground-effect-look.ts).
  dangerDeep: "#ff8a3d",
  dangerHot: "#ffd23d",
  pool: "#ff9640",
  edge: "#ff963c",
  flameBase: "#d8401a",
  flameTip: "#ffe890",
  fireLight: "#ff9040",
  // the rock: cold basalt with a lit north-west facet.
  rock: "#3a2b22",
  rockLit: "#6e5a4b",
  rockEdge: "#1c1410",
  // the scorch decal and its cracks.
  scorch: "#140e0a",
  crack: "#090604",
  crackEmber: "#8a3c18",
  // bodies for the readability row (§1 reserved).
  friend: "#59c2ff",
  foe: "#ff7b72",
  body: "#2a2d33",
};

// ---- small helpers ---------------------------------------------------------

/** Deterministic PRNG so the board is the same on every run. */
export const prng = (/** @type {number} */ seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const f = (/** @type {number} */ v) => String(Math.round(v * 100) / 100);

/** @param {number} cx @param {number} cy @param {number} r @param {string} fill @param {number} a */
export const disc = (cx, cy, r, fill, a) =>
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" fill-opacity="${f(a)}"/>`;

/** @param {Array<[number, number]>} pts @param {string} fill @param {number} a @param {string} [extra] */
export const poly = (pts, fill, a, extra = "") =>
  `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${fill}" fill-opacity="${f(a)}" ${extra}/>`;

/** @param {Array<[number, number]>} pts @param {string} stroke @param {number} w @param {number} a @param {string} [extra] more attributes, e.g. a dash */
export const line = (pts, stroke, w, a, extra = "", cap = "round") =>
  `<polyline points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="${cap}" stroke-linejoin="round"${extra}/>`;

/** Every string text() has emitted, by element id, so render() can name the ones that overflow. */
/** @type {Map<string, string>} */
const TEXTS = new Map();

export const text = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 11,
  fill = C.ink,
) => {
  const id = `txt-${String(TEXTS.size + 1)}`;
  TEXTS.set(id, s);
  return `<text id="${id}" x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" fill="${fill}">${s}</text>`;
};

/**
 * Every text() in `src` whose right edge lies past `w`, as "string (right edge px)".
 * Inkscape measures the glyphs it will rasterise, transforms applied, so this is the
 * truth of the PNG, not an estimate from character counts.
 */
const textsWiderThan = (/** @type {string} */ src, /** @type {number} */ w) => {
  const boxes = execFileSync("inkscape", [src, "--query-all"], { encoding: "utf8" });
  /** @type {string[]} */
  const over = [];
  for (const row of boxes.split("\n")) {
    const [id, x, , bw] = row.split(",");
    if (!id?.startsWith("txt-")) continue;
    const right = Number(x) + Number(bw);
    if (right > w) over.push(`${TEXTS.get(id) ?? id} (${String(Math.round(right))} px)`);
  }
  return over;
};

/** A jittered circle, n points, radius r ± jitter (fraction). */
export const blob = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ r,
  /** @type {number} */ n,
  /** @type {number} */ jitter,
  /** @type {() => number} */ rnd,
) => {
  /** @type {Array<[number, number]>} */
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rnd() * 2 - 1) * jitter);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
};

// ---- the pieces ------------------------------------------------------------

/**
 * Soft-edged shadow: six stacked discs, outer first, each adding alpha so the
 * centre reaches ~0.5 and the edge fades to nothing. `grow` is 0.3 … 1.
 */
export const telegraph = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ grow,
) => {
  let s = "";
  const r = R * grow;
  for (let i = 0; i < 6; i++) s += disc(cx, cy, r * (1 - i * 0.14), C.shadow, 0.1);
  return s;
};

/**
 * The burning rock at (x, y) on screen, lifted (drawn where it is in the air),
 * heading towards +dx,+dy (south-east). `speed` 0 … 1 stretches the trail.
 */
export const rock = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {number} */ speed,
  /** @type {() => number} */ rnd,
) => {
  const d = 7 * S; // rock radius: 7 units
  const ux = -0.67,
    uy = -0.74; // back along the fall, towards the upper left
  const len = d * (3 + 4 * speed);
  let s = "";
  // Trail: outer deep orange wedge, inner hot wedge, then embers along it.
  s += poly(
    [
      [x + uy * d * 0.9, y - ux * d * 0.9],
      [x + ux * len, y + uy * len],
      [x - uy * d * 0.9, y + ux * d * 0.9],
    ],
    C.dangerDeep,
    0.5,
  );
  s += poly(
    [
      [x + uy * d * 0.5, y - ux * d * 0.5],
      [x + ux * len * 0.7, y + uy * len * 0.7],
      [x - uy * d * 0.5, y + ux * d * 0.5],
    ],
    C.dangerHot,
    0.75,
  );
  for (let i = 0; i < 4; i++) {
    const t = 0.35 + i * 0.17;
    const jx = (rnd() - 0.5) * d,
      jy = (rnd() - 0.5) * d;
    s += disc(
      x + ux * len * t + jx,
      y + uy * len * t + jy,
      S * (1.6 - i * 0.3),
      C.dangerHot,
      0.9 - i * 0.18,
    );
  }
  // Fire glow around the rock, then the rock itself.
  s += disc(x, y, d * 1.6, C.fireLight, 0.22);
  const body = blob(x, y, d, 8, 0.18, rnd);
  s += poly(body, C.rock, 1, `stroke="${C.rockEdge}" stroke-width="${f(S * 0.7)}"`);
  // Lit north-west facet.
  s += poly([body[4], body[5], body[6], [x - d * 0.1, y - d * 0.1]], C.rockLit, 0.9);
  // Hot cracks on the trailing (upper-left) side, where the fire bites.
  s += line(
    [
      [x - d * 0.7, y - d * 0.2],
      [x - d * 0.2, y - d * 0.5],
      [x + d * 0.2, y - d * 0.9],
    ],
    C.dangerDeep,
    S * 0.9,
    1,
  );
  s += line(
    [
      [x - d * 0.6, y + d * 0.3],
      [x - d * 0.1, y + d * 0.05],
    ],
    C.dangerHot,
    S * 0.6,
    1,
  );
  return s;
};

/** A short streak ending at the strike point: pulse 1, which has no telegraph. */
export const streak = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ S,
) => {
  const len = 55 * S;
  return (
    poly(
      [
        [cx - 3 * S, cy + 3 * S],
        [cx - 0.67 * len, cy - 0.74 * len],
        [cx + 3 * S, cy - 3 * S],
      ],
      C.dangerDeep,
      0.6,
    ) +
    poly(
      [
        [cx - 1.5 * S, cy + 1.5 * S],
        [cx - 0.67 * len * 0.75, cy - 0.74 * len * 0.75],
        [cx + 1.5 * S, cy - 1.5 * S],
      ],
      C.dangerHot,
      0.85,
    )
  );
};

/** Impact flash: white heart to deep orange rim, 1.3× the area radius, with a thin shock ring. */
export const flash = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ S,
  /** @type {number} */ a = 1,
) =>
  disc(cx, cy, R * 1.3, C.dangerDeep, 0.4 * a) +
  disc(cx, cy, R * 1.0, C.dangerHot, 0.65 * a) +
  disc(cx, cy, R * 0.62, C.flameTip, 0.85 * a) +
  disc(cx, cy, R * 0.32, "#ffffff", 0.95 * a) +
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 1.3)}" fill="none" stroke="${C.dangerHot}" stroke-width="${f(S)}" stroke-opacity="${f(0.8 * a)}"/>`;

/**
 * Debris at life fraction `t` (0 … 1): chunks fly out to ~1.1 R, rise and fall
 * back. Each chunk has a ground shadow at its ground point, offset south-east
 * by its height (sun at 50°), so height reads without blur.
 */
export const debris = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ S,
  /** @type {number} */ t,
  /** @type {() => number} */ rnd,
  /** @type {number} */ count = 10,
) => {
  let shadows = "",
    chunks = "";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.5;
    const reach = R * (0.6 + rnd() * 0.5);
    const size = S * (2 + rnd() * 3);
    const gx = cx + Math.cos(a) * (R * 0.22 + reach * t);
    const gy = cy + Math.sin(a) * (R * 0.22 + reach * t) * 0.85;
    const h = R * 0.3 * (1 + rnd() * 0.4) * 4 * t * (1 - t); // parabola, peak ~0.3 R
    shadows += disc(gx + h * 0.35, gy + h * 0.35, size * 0.9, C.shadow, 0.35);
    const body = blob(gx, gy - h, size, 6, 0.3, rnd);
    const ember = i % 3 === 0;
    chunks += poly(
      body,
      C.rock,
      1,
      `stroke="${ember ? C.dangerDeep : C.rockEdge}" stroke-width="${f(S * 0.6)}"`,
    );
    chunks += poly([body[3], body[4], [gx - size * 0.15, gy - h - size * 0.15]], C.rockLit, 0.9);
    if (ember) chunks += disc(gx + size * 0.2, gy - h + size * 0.2, size * 0.3, C.dangerHot, 1);
  }
  return shadows + chunks;
};

/**
 * The scorch decal: three nested jittered blobs darkening to the centre, seven
 * radial cracks. `ember` 0 … 1 is how much the cracks still glow (fresh impact).
 */
export const scorch = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ S,
  /** @type {number} */ ember,
  /** @type {number} */ a = 1,
) => {
  const rnd = prng(7);
  let s = "";
  s += poly(blob(cx, cy, R * 1.05, 26, 0.08, rnd), C.scorch, 0.3 * a);
  s += poly(blob(cx, cy, R * 0.8, 22, 0.1, rnd), C.scorch, 0.3 * a);
  s += poly(blob(cx, cy, R * 0.5, 18, 0.12, rnd), C.scorch, 0.3 * a);
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + rnd() * 0.4;
    /** @type {Array<[number, number]>} */
    const pts = [];
    const steps = 4;
    for (let k = 0; k <= steps; k++) {
      const rr = R * (0.08 + (0.85 * k) / steps) * (0.9 + rnd() * 0.2);
      const wob = (rnd() - 0.5) * 0.25;
      pts.push([cx + Math.cos(ang + wob) * rr, cy + Math.sin(ang + wob) * rr]);
    }
    s += line(pts, C.crack, S * 0.9, 0.9 * a);
    if (ember > 0) s += line(pts.slice(0, 3), C.crackEmber, S * 0.6, ember * a);
  }
  return s;
};

/** What stays from the generic fire area: the pool, nine flame tongues, the dashed harm edge. */
export const firePool = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ S,
  /** @type {number} */ dim = 1,
) => {
  let s = disc(cx, cy, R, C.pool, 0.28 * dim);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    const bx = cx + Math.cos(a) * R * 0.58,
      by = cy + Math.sin(a) * R * 0.58;
    const w = 4 * S,
      h = 10 * S;
    s += poly(
      [
        [bx - w, by],
        [bx, by - h],
        [bx + w, by],
      ],
      C.flameBase,
      0.8 * dim,
    );
    s += poly(
      [
        [bx - w * 0.45, by - h * 0.1],
        [bx, by - h * 0.75],
        [bx + w * 0.45, by - h * 0.1],
      ],
      C.flameTip,
      0.9 * dim,
    );
  }
  s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="none" stroke="${C.edge}" stroke-width="${f(S * 1.2)}" stroke-opacity="0.7" stroke-dasharray="${f(9 * S)} ${f(6 * S)}"/>`;
  return s;
};

/** A body with its team ring, for the readability check. */
export const body = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {string} */ team,
  /** body radius in units; 14 is ACTOR_RADIUS, #5272 drew 12 */
  ru = 12,
) => {
  const r = ru * S;
  return (
    disc(x + 3 * S, y + 3 * S, r * 0.9, C.shadow, 0.4) +
    disc(x, y, r, C.body, 1) +
    disc(x - r * 0.3, y - r * 0.3, r * 0.45, "#3b3f47", 1) +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * S)}" fill="none" stroke="${team}" stroke-width="${f(2 * S)}"/>`
  );
};

// ---- panels ----------------------------------------------------------------

/**
 * Break a caption into lines that fit a panel width. DejaVu Sans averages
 * 0.56 em per glyph, so a 250 px panel holds 40 chars at 11 px; a
 * longer caption used to run into the next column.
 * @param {string} s @param {number} w @param {number} size
 */
export const wrapCaption = (s, w, size) => {
  const max = Math.max(8, Math.floor(w / (size * 0.56)));
  /** @type {string[]} */
  const lines = [];
  let cur = "";
  for (const word of s.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length > max && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  // No orphan: a last line under 4 chars ("s", "1 s") takes the word before it.
  const last = lines.length - 1;
  const tail = lines[last] ?? "";
  if (last > 0 && tail.length < 4) {
    const prev = (lines[last - 1] ?? "").split(" ");
    const moved = prev.pop() ?? "";
    lines[last - 1] = prev.join(" ");
    lines[last] = `${moved} ${tail}`;
  }
  return lines;
};

/** A caption under a panel, wrapped to the panel width, 1.2 em per line. */
export const captionText = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  /** @type {number} */ w,
  size = 11,
) => {
  const lines = wrapCaption(s, w, size);
  if (lines.length === 1) return text(x, y, s, size);
  const spans = lines
    .map((l, i) => `<tspan x="${f(x)}" dy="${i ? f(size * 1.2) : "0"}">${l}</tspan>`)
    .join("");
  return `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" fill="${C.ink}">${spans}</text>`;
};

/** A floor panel with faint speckle, clipped. */
export const panel = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {string} */ body,
  /** @type {string} */ caption,
  /** @type {number} */ seed,
  /** another floor than the study's, e.g. a shipped map's darkest */
  floor = { fill: C.floor, dark: C.floorDark, light: C.floorLight },
) => {
  const rnd = prng(seed);
  let speck = "";
  for (let i = 0; i < 70; i++) {
    speck += disc(rnd() * w, rnd() * h, 1.5 + rnd() * 3, i % 2 ? floor.dark : floor.light, 0.8);
  }
  const id = `p${String(seed)}`;
  return (
    `<g transform="translate(${f(x)} ${f(y)})"><clipPath id="${id}"><rect width="${f(w)}" height="${f(h)}"/></clipPath>` +
    `<g clip-path="url(#${id})"><rect width="${f(w)}" height="${f(h)}" fill="${floor.fill}"/>${speck}${body}</g>` +
    `<rect width="${f(w)}" height="${f(h)}" fill="none" stroke="#000" stroke-opacity="0.6"/></g>` +
    captionText(x, y + h + 15, caption, w, 11)
  );
};

/** Scale bar: the area radius in px at this scale. */
export const scaleBar = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ R,
  /** @type {string} */ label,
) =>
  line(
    [
      [x, y],
      [x + R, y],
    ],
    C.ink,
    1,
    0.9,
  ) +
  line(
    [
      [x, y - 3],
      [x, y + 3],
    ],
    C.ink,
    1,
    0.9,
  ) +
  line(
    [
      [x + R, y - 3],
      [x + R, y + 3],
    ],
    C.ink,
    1,
    0.9,
  ) +
  text(x, y - 5, label, 9, C.inkDim);

/** Rasterise an SVG string to docs/art/<name>.png at its own width; returns the byte size. Throws if any text() runs past the right edge. */
export const render = (
  /** @type {string} */ name,
  /** @type {string} */ svg,
  /** @type {number} */ w,
) => {
  const tmp = mkdtempSync(join(tmpdir(), "study-"));
  const src = join(tmp, `${name}.svg`);
  const png = join(tmp, `${name}.png`);
  const out = join(artDir, `${name}.png`);
  writeFileSync(src, svg);
  const over = textsWiderThan(src, w);
  if (over.length > 0) {
    throw new Error(
      `${name}: text runs past the board's right edge (${String(w)} px):\n  ${over.join("\n  ")}`,
    );
  }
  execFileSync("inkscape", [src, "-w", String(w), "-o", png], { stdio: "ignore" });
  execFileSync("magick", [png, "-strip", "-define", "png:compression-level=9", out], {
    stdio: "ignore",
  });
  return { out, bytes: statSync(out).size };
};
