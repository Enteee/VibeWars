// Study (#5272): Meteor Shower's signature look, the pieces and the sequence.
//
//   Row 1  the parts, large: the burning rock and its trail, the growing
//          telegraph shadow (30 %, 65 %, 100 % of the area radius), the
//          impact flash (1.3× radius), the debris chunks with their ground
//          shadows, and the scorch decal fresh (ember cracks) and settled.
//   Row 2  the sequence at 2 px per unit around one strike at t = 0 on a
//          plain floor, with the things that stay: dashed harm edge, pool,
//          nine flame tongues. Frames t−1.0, t−0.4, 0, +0.3, +1.5 s and the
//          reduced-motion telegraph (full shadow, no rock).
//   Row 3  the same three beats at the 1080p game zoom (1.69 px per unit)
//          with a friend and a foe standing in the area: a readability check
//          (docs/art/3191-skill-visuals.md, visual-style.md §1).
//
// Everything is drawn as the renderer can draw it: flat fills, stepped alpha
// rings for soft edges, polygons, no SVG filters or gradients. Sun from the
// north-west (visual-style.md §2), so the rock comes from the upper left and
// every shadow falls south-east. Colours are the §1 danger pair and the fire
// pool / flame tones of ground-effect-look.ts; no large red or blue.
//
//   node scripts/assets/5272-meteor-study.mjs
//
// Writes docs/art/5272-meteor-study.png and prints its byte size. Changes
// nothing under apps/ or packages/.

import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = join(root, "docs", "art", "5272-meteor-study.png");
const tmp = mkdtempSync(join(tmpdir(), "5272-"));

// ---- numbers the developer codes from --------------------------------------

/** Area radius in world units (AREA_ADJACENT). */
const R_UNITS = 40;
/** Telegraph length before a strike, seconds. */
const TELEGRAPH_S = 1.0;
/** Flash life, seconds. */
const FLASH_S = 0.15;
/** Debris life, seconds. */
const DEBRIS_S = 0.6;

const C = {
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
const prng = (/** @type {number} */ seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const f = (/** @type {number} */ v) => String(Math.round(v * 100) / 100);

/** @param {number} cx @param {number} cy @param {number} r @param {string} fill @param {number} a */
const disc = (cx, cy, r, fill, a) =>
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" fill-opacity="${f(a)}"/>`;

/** @param {Array<[number, number]>} pts @param {string} fill @param {number} a @param {string} [extra] */
const poly = (pts, fill, a, extra = "") =>
  `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${fill}" fill-opacity="${f(a)}" ${extra}/>`;

/** @param {Array<[number, number]>} pts @param {string} stroke @param {number} w @param {number} a */
const line = (pts, stroke, w, a) =>
  `<polyline points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** @param {number} x @param {number} y @param {string} s @param {number} [size] @param {string} [fill] */
const text = (x, y, s, size = 11, fill = C.ink) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" fill="${fill}">${s}</text>`;

/** A jittered circle, n points, radius r ± jitter (fraction). */
const blob = (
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
const telegraph = (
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
const rock = (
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
const streak = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ S) => {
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
const flash = (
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
const debris = (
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
const scorch = (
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
const firePool = (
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
const body = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {string} */ team,
) => {
  const r = 12 * S;
  return (
    disc(x + 3 * S, y + 3 * S, r * 0.9, C.shadow, 0.4) +
    disc(x, y, r, C.body, 1) +
    disc(x - r * 0.3, y - r * 0.3, r * 0.45, "#3b3f47", 1) +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * S)}" fill="none" stroke="${team}" stroke-width="${f(2 * S)}"/>`
  );
};

// ---- panels ----------------------------------------------------------------

/** A floor panel with faint speckle, clipped. */
const panel = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {string} */ body,
  /** @type {string} */ caption,
  /** @type {number} */ seed,
) => {
  const rnd = prng(seed);
  let speck = "";
  for (let i = 0; i < 70; i++) {
    speck += disc(rnd() * w, rnd() * h, 1.5 + rnd() * 3, i % 2 ? C.floorDark : C.floorLight, 0.8);
  }
  const id = `p${String(seed)}`;
  return (
    `<g transform="translate(${f(x)} ${f(y)})"><clipPath id="${id}"><rect width="${f(w)}" height="${f(h)}"/></clipPath>` +
    `<g clip-path="url(#${id})"><rect width="${f(w)}" height="${f(h)}" fill="${C.floor}"/>${speck}${body}</g>` +
    `<rect width="${f(w)}" height="${f(h)}" fill="none" stroke="#000" stroke-opacity="0.6"/></g>` +
    text(x, y + h + 15, caption, 11)
  );
};

/** Scale bar: the area radius in px at this scale. */
const scaleBar = (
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

const P = 250; // panel size
const GAP = 14;
const LEFT = 20;
const TOP = 44;

/** @type {string[]} */
const parts = [];
{
  const S = 2.6,
    R = R_UNITS * S,
    c = P / 2;
  const rnd = prng(11);
  parts.push(
    panel(
      0,
      0,
      P,
      P,
      rock(c + 30, c + 40, 3.4, 0.6, rnd),
      "rock 7 u + trail, from the upper left",
      1,
    ),
  );
  parts.push(
    panel(
      0,
      0,
      P,
      P,
      telegraph(c - 70, c + 40, R * 0.55, 0.3) +
        telegraph(c + 10, c - 30, R * 0.55, 0.65) +
        telegraph(c + 70, c + 60, R * 0.55, 1.0) +
        text(c - 80, c + 100, "30 %", 10) +
        text(c + 2, c - 85, "65 %", 10) +
        text(c + 60, c + 120, "100 %", 10),
      "telegraph: 6 rings, grows over 1.0 s",
      2,
    ),
  );
  parts.push(panel(0, 0, P, P, flash(c, c, R * 0.72, S), "flash: 1.3× R, white heart, 0.15 s", 3));
  parts.push(
    panel(
      0,
      0,
      P,
      P,
      debris(c, c, R * 0.8, S, 0.55, prng(5), 10),
      "debris: 8–12 chunks, SE shadows, 0.6 s",
      4,
    ),
  );
  parts.push(
    panel(
      0,
      0,
      P,
      P,
      scorch(c - 62, c, R * 0.46, S, 1) +
        scorch(c + 62, c, R * 0.46, S, 0) +
        text(c - 90, c + 80, "fresh", 10) +
        text(c + 40, c + 80, "settled", 10),
      "scorch: 1.05× R, 7 cracks, ember fades 1 s",
      5,
    ),
  );
}

/** One sequence frame at scale S around a strike at t = 0 (seconds). */
const frame = (
  /** @type {number} */ S,
  /** @type {number} */ t,
  /** @type {{ reduced?: boolean, first?: boolean, bodies?: boolean }} */ o = {},
) => {
  const R = R_UNITS * S;
  const c = P / 2;
  const rnd = prng(31);
  let s = "";
  const struck = t >= 0;
  // ground: pool (dimmed once scorched), scorch, telegraph.
  s += firePool(c, c, R, S, struck ? 0.65 : 1);
  if (struck) s += scorch(c, c, R, S, Math.max(0, 1 - t));
  if (!struck && !o.first) {
    const grow = o.reduced ? 1 : 0.3 + 0.7 * (1 + t / TELEGRAPH_S);
    s += telegraph(c, c, R, grow);
  }
  if (o.bodies)
    s += body(c - R * 0.45, c + R * 0.2, S, C.friend) + body(c + R * 0.55, c - R * 0.35, S, C.foe);
  // air: rock, flash, debris.
  if (!struck && !o.reduced && !o.first) {
    const k = -t / TELEGRAPH_S; // 1 at the start of the fall, 0 at impact
    s += rock(c - 95 * k * (S / 2), c - 105 * k * (S / 2), S, 1 - k, rnd);
  }
  if (o.first && !struck) s += streak(c, c, S);
  if (struck && t < FLASH_S)
    s += flash(c, c, R, S, 1 - t / FLASH_S) + debris(c, c, R, S, t / DEBRIS_S, prng(5));
  else if (struck && t < DEBRIS_S) s += debris(c, c, R, S, t / DEBRIS_S, prng(5));
  if (o.reduced && struck && t < 0.05) s += flash(c, c, R, S, 0.8);
  return s;
};

/** @type {string[]} */
const seq = [];
{
  const S = 2;
  seq.push(panel(0, 0, P, P, frame(S, -1.0), "t −1.0 s: shadow 30 %, rock enters", 21));
  seq.push(panel(0, 0, P, P, frame(S, -0.4), "t −0.4 s: shadow 72 %, trail grows", 22));
  seq.push(panel(0, 0, P, P, frame(S, 0.04), "t +0.04 s: flash, debris leaves", 23));
  seq.push(panel(0, 0, P, P, frame(S, 0.3), "t +0.3 s: debris falls, cracks glow", 24));
  seq.push(panel(0, 0, P, P, frame(S, 1.5), "t +1.5 s: scorch settled, pool dimmed", 25));
  seq.push(
    panel(
      0,
      0,
      P,
      P,
      frame(S, -0.5, { reduced: true }),
      "reduced motion: full shadow, no rock",
      26,
    ),
  );
}

/** @type {string[]} */
const game = [];
{
  const S = 1.69;
  game.push(
    panel(0, 0, P, P, frame(S, -0.4, { bodies: true }), "1080p zoom: telegraph under bodies", 41),
  );
  game.push(
    panel(0, 0, P, P, frame(S, 0.3, { bodies: true }), "1080p zoom: impact, chunks pass over", 42),
  );
  game.push(
    panel(0, 0, P, P, frame(S, 1.5, { bodies: true }), "1080p zoom: scorch under bodies", 43),
  );
  game.push(
    panel(
      0,
      0,
      P,
      P,
      frame(S, -0.05, { first: true }),
      "pulse 1 (no telegraph): streak ≤ 0.15 s",
      44,
    ),
  );
}

// ---- the board -------------------------------------------------------------

/** @param {string[]} panels @param {number} y */
const row = (panels, y) =>
  panels
    .map((p, i) => `<g transform="translate(${f(LEFT + i * (P + GAP))} ${f(y)})">${p}</g>`)
    .join("");

const cols = Math.max(parts.length, seq.length, game.length);
const W = LEFT * 2 + cols * (P + GAP) - GAP;
const rowH = P + 46;
const H = TOP + rowH * 3 + 30;

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    26,
    "#5272 Meteor Shower signature study — parts (row 1), one strike at 2 px/unit (row 2), game zoom with bodies (row 3)",
    13,
  ) +
  row(parts, TOP) +
  row(seq, TOP + rowH) +
  row(game, TOP + rowH * 2) +
  scaleBar(W - 200, TOP + rowH * 3 + 14, R_UNITS * 2, "R = 40 u at 2 px/u") +
  text(
    LEFT,
    TOP + rowH * 3 + 18,
    "sun from the north-west: shadows fall south-east · colours: #ff8a3d #ffd23d #ff9640 #d8401a #ffe890 · scorch #140e0a · rock #3a2b22 / #6e5a4b",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const src = join(tmp, "board.svg");
const png = join(tmp, "board.png");
writeFileSync(src, svg);
execFileSync("inkscape", [src, "-w", String(W), "-o", png], { stdio: "ignore" });
execFileSync("magick", [png, "-strip", "-define", "png:compression-level=9", out], {
  stdio: "ignore",
});
console.log(`${out}: ${String(statSync(out).size)} bytes, ${String(W)}×${String(H)}`);
