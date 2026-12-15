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

import {
  C,
  body,
  debris,
  f,
  firePool,
  flash,
  panel,
  prng,
  render,
  rock,
  scaleBar,
  scorch,
  streak,
  telegraph,
  text,
} from "./skill-signature-study-lib.mjs";

// ---- numbers the developer codes from --------------------------------------

/** Area radius in world units (AREA_ADJACENT). */
const R_UNITS = 40;
/** Telegraph length before a strike, seconds. */
const TELEGRAPH_S = 1.0;
/** Flash life, seconds. */
const FLASH_S = 0.15;
/** Debris life, seconds. */
const DEBRIS_S = 0.6;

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

const { out, bytes } = render("5272-meteor-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
