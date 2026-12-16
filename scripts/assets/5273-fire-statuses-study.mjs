// Study (#5283, slice 3 of #5273): the eight Fire Magic hexes, enchantments
// and the glyph, the first `onBody` looks. One row per skill, four beats:
// it is applied (the impact), on the body early (the reduced-motion still),
// on the body late or moving, and the end (an end impact where the skill
// has one, otherwise the mark going out).
//
// Rows 1-8 are at 1.4 px per unit, near the 1080p game zoom, so every mark
// is at its real size on a body of ACTOR_RADIUS 14 that also wears what the
// renderer already draws: the brass enchantment ring, the violet hex halo,
// the health bar, the Burning cue. Row 9 is the engineering row: the bands a
// mark may use at 3x, a hexed foe and an enchanted caster each carrying
// three signature statuses, and an 8v8 crowd at game zoom on the hall's
// dark flagstone (the floor QA found soot vanishing on, #5280).
//
// The fire vocabulary is the strikes and areas boards' (fire-study-vocab.mjs).
//
//   node scripts/assets/5273-fire-statuses-study.mjs
//
// Writes docs/art/5273-fire-statuses-study.png and prints its byte size.

import {
  C,
  body,
  disc,
  f,
  line,
  panel,
  poly,
  prng,
  render,
  text,
} from "./skill-signature-study-lib.mjs";
import { fireVocab } from "./fire-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const PW = 250;
const PH = 220;
const BODY = 14;
const WHITE = "#ffffff";
const SMOKE = "#3a332e";
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
// The hall's flagstone, the darkest shipped floor (arena-palette.ts GOTHIC_GRADE mock).
const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };

const TAU = Math.PI * 2;

// ---- the body as the renderer draws it ---------------------------------------
//
// Bands above the centre, past the radius r (body-rings.ts, cast-badge.ts):
// stance band r+0.5..r+2, enchantment ring r+2.5..r+4, the bodies' outer
// limit r+6, health bar r+8..r+12, hex halo floor r+13, cast bar r+15..r+19.
// The Burning cue is three licks on the rim at -90 deg and +-0.5 rad.

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under it,
 * the body, over-body marks, then rings, halo, bar and cue on top.
 * @param {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, burning?: boolean, bar?: boolean, cast?: number,
 *   health?: number, rnd: Rnd }} o
 */
const figure = (o) => {
  const { x, y, S } = o;
  const r = BODY * S;
  let s = o.under ?? "";
  s += body(x, y, S, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * S)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * S)}"/>`;
  }
  if (o.burning) {
    for (const [a, h] of [
      [-Math.PI / 2 - 0.5, 4.5],
      [-Math.PI / 2, 6],
      [-Math.PI / 2 + 0.5, 4.5],
    ]) {
      const bx = x + Math.cos(a) * (r - S),
        by = y + Math.sin(a) * (r - S);
      s += lick(bx, by + 1.5 * S, h * S + 1.5 * S, 2 * S);
    }
  }
  if (o.bar ?? true) {
    const top = y - r - 12 * S,
      w = 34 * S,
      h = 4 * S;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    // A broken hexagon seen at a slant, two sides missing, its lowest point at r+13.
    const cy = y - r - 13 * S - 0.3 * r,
      pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push(/** @type {Pt} */ ([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]));
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * S, 0.9);
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * S,
      w = 34 * S,
      h = 4 * S;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

// ---- shared shapes ----------------------------------------------------------------

/** Points of an ellipse arc from angle a0 to a1 (radians, screen sense). */
const arc = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {number} */ a0,
  /** @type {number} */ a1,
  n = 24,
) => {
  /** @type {Pt[]} */
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
};

/** A stroked ellipse, optionally dashed. */
const ell = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {string} */ col,
  /** @type {number} */ w,
  a = 1,
  dash = "",
) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${dash}/>`;

/** A filled ellipse. */
const ellFill = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {string} */ col,
  a = 1,
) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${col}" fill-opacity="${f(a)}"/>`;

// The vocabulary is scale-bound; the marks take `S` so row 9 can draw them at 3x.
/** @param {number} S */
const vocabAt = (S) => fireVocab(S);
const { lick } = fireVocab(1); // lick is linear in its arguments, so one copy serves every scale.

// ---- the eight marks ---------------------------------------------------------------
//
// Each one draws from the body's centre (x, y) at S px per unit and returns
// { under, over }: what goes at the feet, under the body, and what goes over it.
// The feet are at y + 0.5 r, and a ground ellipse is 0.55 as tall as wide.

/** Feet of a body of radius r at (x, y). */
const feet = (/** @type {number} */ y, /** @type {number} */ r) => y + 0.35 * r;

/**
 * The feet ellipse every ground mark is held to: centred 0.35 r below the
 * centre, 1.38 r wide (r + 5.3 u, inside the bodies' outer limit r + 6 and
 * just past the brass ring at r + 3.25), 0.8 as tall as wide, so its sides
 * and its lower rim (6 u below the body) show round a body that covers most
 * of its own feet. Rounder than the 0.55 of a free ground ellipse because it
 * hugs a disc.
 */
const feetEllipse = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
) => ({
  cx: x,
  cy: feet(y, r),
  rx: 1.38 * r,
  ry: 1.38 * r * 0.8,
});

/**
 * 1 Mark of Rodgort: a smouldering rune over the right shoulder, clear of the
 * Burning cue (x within +-8 u at the top) and under the health bar (r+8).
 * `pulse` 0..1 is the frame the body takes fire damage.
 */
const rodgortRune = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  pulse = 0,
  a = 1,
) => {
  const r = BODY * S;
  const cx = x + 1.05 * r,
    cy = y - 0.95 * r,
    h = (4.5 + pulse) * S;
  const glowA = (0.3 + 0.4 * pulse) * a;
  let s = disc(cx, cy, h * 1.5, C.fireLight, glowA * 0.5);
  // The rune: a diamond with a bar through it, the Rodgort brand.
  s += poly(
    [
      [cx, cy - h],
      [cx + h * 0.7, cy],
      [cx, cy + h],
      [cx - h * 0.7, cy],
    ],
    pulse > 0.5 ? C.dangerHot : C.dangerDeep,
    a,
  );
  s += line(
    [
      [cx - h * 0.45, cy],
      [cx + h * 0.45, cy],
    ],
    pulse > 0.5 ? WHITE : C.flameTip,
    0.8 * S,
    a,
  );
  s += disc(cx, cy, 0.6 * S, WHITE, (0.4 + 0.6 * pulse) * a);
  return { under: "", over: s };
};

/**
 * 2 Incendiary Bonds: three ember chains around the body, loose at apply,
 * tight at the blast; `tight` 0..1 is the countdown. The back half of each
 * chain goes under the body, the front half over it.
 */
const bondsChains = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  tight = 0,
  a = 1,
) => {
  const r = BODY * S;
  const rx = r * (1.35 - 0.3 * tight),
    ry = r * (0.42 - 0.1 * tight);
  const col = tight > 0.66 ? C.dangerHot : C.dangerDeep;
  const dash = ` stroke-dasharray="${f(1.6 * S)} ${f(1.4 * S)}" stroke-linecap="round"`;
  let under = disc(x, y, r * 1.25, C.fireLight, (0.1 + 0.3 * tight) * a);
  let over = "";
  for (const k of [-0.45, 0, 0.45]) {
    const cy = y + k * r;
    under += line(arc(x, cy, rx, ry, Math.PI, TAU), col, 1.6 * S, 0.55 * a, dash);
    over += line(arc(x, cy, rx, ry, 0, Math.PI), col, 1.8 * S, a, dash);
    if (tight > 0.66) over += line(arc(x, cy, rx, ry, 0.3, Math.PI - 0.3), WHITE, 0.6 * S, 0.7 * a);
  }
  return { under, over };
};

/** 3 Smoldering Embers: an ember ring at the feet, two soot wisps rising at the sides. */
const embersRing = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  a = 1,
  drift = 0,
) => {
  const r = BODY * S;
  const { cx, cy: fy, rx, ry } = feetEllipse(x, y, r);
  let under = ellFill(cx, fy, rx + 2 * S, ry + 1.5 * S, C.scorch, 0.55 * a);
  under += ell(cx, fy, rx, ry, C.flameBase, 1.4 * S, 0.7 * a);
  for (let i = 0; i < 11; i++) {
    const t = (i / 11) * TAU + rnd() * 0.3;
    under += disc(
      cx + Math.cos(t) * rx,
      fy + Math.sin(t) * ry,
      (1.4 + rnd() * 0.9) * S,
      i % 3 ? C.dangerDeep : C.dangerHot,
      a,
    );
  }
  let over = "";
  for (const side of [-1, 1]) {
    const bx = x + side * r * 0.75,
      by = y + r * 0.55;
    const sway = side * (2 + drift * 3) * S;
    over += poly(
      [
        [bx - 1.2 * S, by],
        [bx + 1.2 * S, by],
        [bx + sway + 0.6 * S, by - (9 + drift * 3) * S],
        [bx + sway - 0.6 * S, by - (9 + drift * 3) * S],
      ],
      SMOKE,
      0.6 * a,
    );
  }
  return { under, over };
};

/** 4 Elemental Flame: a calm lick on each hand, at the body's sides, over the ring. */
const handFlames = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  flare = 0,
  a = 1,
) => {
  const r = BODY * S;
  let over = "";
  for (const side of [-1, 1]) {
    const hx = x + side * r * 0.98,
      hy = y + r * 0.15;
    over += disc(hx, hy - 1.5 * S, (3 + 2 * flare) * S, C.fireLight, 0.35 * a);
    over += lick(hx, hy + S, (4.5 + 3 * flare) * S, 1.7 * S, a);
  }
  return { under: "", over };
};

/** 5 Burning Speed: a flame trail streaming behind the feet, `dir` the way the body moves. */
const speedTrail = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  dir = 0,
  strength = 1,
) => {
  const r = BODY * S;
  const fy = feet(y, r);
  const dx = -Math.cos(dir),
    dy = -Math.sin(dir) * 0.55;
  let under = "";
  for (let i = 0; i < 5; i++) {
    const d = (0.3 + i * 0.5) * r * (0.6 + 0.4 * strength);
    const px = x + dx * d + (rnd() - 0.5) * 3 * S,
      py = fy + dy * d + (rnd() - 0.5) * 2 * S;
    const h = (10 - i * 1.5) * S * strength;
    under += disc(px, py, 2.6 * S, C.scorch, 0.4 * strength);
    under += disc(px, py - 2 * S, 3 * S, C.fireLight, 0.25 * strength);
    under += lick(px, py, h, 2.6 * S - i * 0.3 * S, (1 - i * 0.1) * strength);
  }
  // Embers off the trail's end.
  for (let i = 0; i < 6; i++) {
    const d = (1.5 + rnd() * 1.8) * r;
    under += disc(
      x + dx * d + (rnd() - 0.5) * 8 * S,
      fy + dy * d - rnd() * 8 * S,
      (0.8 + rnd()) * S,
      C.dangerHot,
      0.9 * strength,
    );
  }
  return { under, over: "" };
};

/** 6 Flame Djinn's Haste: a low flame wisp circling the legs at `ang` on the feet ellipse. */
const djinnWisp = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  ang = 0.3,
  a = 1,
) => {
  const r = BODY * S;
  const { cx, cy: fy, rx, ry } = feetEllipse(x, y, r);
  // The wisp: a tapered streak along the ellipse, head hot, tail smoke.
  const head = arc(cx, fy, rx, ry, ang, ang - 1.4, 9);
  const front = Math.sin(ang) > 0;
  let s = line(head.slice(0, 6), C.dangerDeep, 2.6 * S, 0.9 * a);
  head.forEach((p, i) => {
    const t = i / (head.length - 1);
    if (t > 0.6) s += disc(p[0], p[1] - 2.5 * S, (2 - t) * S * 1.3, SMOKE, 0.55 * a);
    else
      s += disc(
        p[0],
        p[1] - 1.5 * S * (1 - t),
        (3.2 - t * 2.6) * S,
        t < 0.3 ? C.dangerHot : C.dangerDeep,
        a,
      );
  });
  const h0 = head[0];
  s += lick(h0[0], h0[1] + S, 8 * S, 2.2 * S, a);
  s += disc(h0[0], h0[1] - S, 1.1 * S, WHITE, 0.9 * a);
  return front ? { under: "", over: s } : { under: s, over: "" };
};

/** 7 Glyph of Immolation: a fire glyph ring under the feet, turning slowly (`rot`). */
const glyphRing = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  rot = 0,
  a = 1,
) => {
  const r = BODY * S;
  const { cx: x0, cy: fy, rx, ry } = feetEllipse(x, y, r);
  let under = ellFill(x0, fy, rx, ry, C.fireLight, 0.22 * a);
  under += ell(x0, fy, rx, ry, C.dangerDeep, 1.7 * S, 0.95 * a);
  under += ell(x0, fy, rx * 0.8, ry * 0.8, C.dangerDeep, 0.8 * S, 0.7 * a);
  for (let i = 0; i < 6; i++) {
    const t = rot + (i / 6) * TAU;
    const ox = x0 + Math.cos(t) * rx,
      oy = fy + Math.sin(t) * ry;
    const ix = x0 + Math.cos(t) * rx * 0.8,
      iy = fy + Math.sin(t) * ry * 0.8;
    // A rune tick: a spoke with a hot bead on the outer ring.
    under += line(
      [
        [ix, iy],
        [ox, oy],
      ],
      C.dangerDeep,
      0.9 * S,
      0.9 * a,
    );
    under += disc(ox, oy, 1.8 * S, i % 2 ? C.dangerHot : C.flameTip, a);
  }
  return { under, over: "" };
};

/**
 * 8 Double Dragon: two flame dragons head to tail on the adjacent circuit
 * (40 u) round the feet, at `ang` and `ang + pi`. The circuit's top sits
 * 15 u over the centre, under the health bar. The far half goes under the body.
 */
const dragons = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  ang = 0.4,
  a = 1,
) => {
  const r = BODY * S;
  const fy = feet(y, r),
    rx = 40 * S,
    ry = rx * 0.55;
  let under = ell(
    x,
    fy,
    rx,
    ry,
    C.dangerDeep,
    0.5 * S,
    0.25 * a,
    ` stroke-dasharray="${f(2 * S)} ${f(4 * S)}"`,
  );
  let over = "";
  for (const a0 of [ang, ang + Math.PI]) {
    const pts = arc(x, fy, rx, ry, a0, a0 - 1.1, 9);
    let s = "";
    pts.forEach((p, i) => {
      const t = i / (pts.length - 1);
      const lift = (3 - t * 2) * S;
      if (t < 0.75) {
        s += disc(p[0], p[1] - lift, (3 - t * 2.2) * S, t < 0.2 ? C.dangerHot : C.dangerDeep, a);
      } else {
        s += disc(
          p[0] + (rnd() - 0.5) * 3 * S,
          p[1] - lift - rnd() * 4 * S,
          0.9 * S,
          C.dangerHot,
          0.8 * a,
        );
      }
    });
    // Head: a hot wedge with a white eye, a small horn lick.
    const h = pts[0],
      n = pts[1];
    const vx = h[0] - n[0],
      vy = h[1] - n[1],
      L = Math.hypot(vx, vy) || 1,
      ux = vx / L,
      uy = vy / L;
    s += poly(
      [
        [h[0] + ux * 4.5 * S, h[1] - 3 * S + uy * 4.5 * S],
        [h[0] - uy * 2.6 * S, h[1] - 3 * S + ux * 2.6 * S],
        [h[0] + uy * 2.6 * S, h[1] - 3 * S - ux * 2.6 * S],
      ],
      C.dangerHot,
      a,
    );
    s += lick(h[0], h[1] - 4.5 * S, 4 * S, 1.3 * S, a);
    s += disc(h[0] + ux * 1.2 * S, h[1] - 3 * S, 0.7 * S, WHITE, a);
    const front = Math.sin(a0) > 0;
    if (front) over += s;
    else under += s;
  }
  return { under, over };
};

// ---- rows 1-8 at game zoom -------------------------------------------------------

const S = 1.4;
const { u, licksAround, embers, soot, glow, sphereBurst, ringAt, rays, smokeTrail, staff } =
  vocabAt(S);
const R_ADJ = u(40);
const R_NEAR = u(81);

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, burning?: boolean, cast?: number, health?: number }} Actor */

/** A panel scene: ground art, bodies (each with its marks), then air art. */
const scene = (
  /** @type {{ seed: number, ground?: string, actors: Actor[], air?: string }} */ o,
) => {
  const rnd = prng(o.seed);
  let s = o.ground ?? "";
  for (const a of o.actors) s += figure({ ...a, S, rnd });
  s += o.air ?? "";
  return s;
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([52, 150]);
const MID = /** @type {Pt} */ ([125, 122]);
const FOE = /** @type {Pt} */ ([158, 108]);
const FOES = /** @type {Pt[]} */ ([
  [136, 130],
  [196, 92],
  [190, 164],
]);
const ALLY = /** @type {Pt} */ ([78, 98]);

/** A brand: the glyph ring flashing at a foe's feet for the apply beat. */
const brand = (/** @type {number} */ x, /** @type {number} */ y, a = 1) => {
  const { cx, cy, rx, ry } = feetEllipse(x, y, u(BODY));
  return (
    ellFill(cx, cy, rx * 1.15, ry * 1.15, C.dangerHot, 0.35 * a) +
    glyphRing(x, y, S, 0.2, a).under +
    ell(cx, cy, rx * 1.2, ry * 1.2, WHITE, 0.8 * S, 0.7 * a)
  );
};

/** @type {Row[]} */
const rows = [];

// 1 Mark of Rodgort ----------------------------------------------------------------
{
  const r1 = prng(11);
  rows.push({
    name: "Mark of Rodgort",
    beats: [
      scene({
        seed: 101,
        ground:
          brand(FOES[0][0], FOES[0][1]) +
          brand(FOES[1][0], FOES[1][1]) +
          brand(FOES[2][0], FOES[2][1]),
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          ...FOES.map(([x, y]) => ({
            x,
            y,
            team: C.foe,
            hexed: true,
            over: rodgortRune(x, y, S, 1).over,
          })),
        ],
        air:
          staff(CASTER[0], CASTER[1]).art + glow(CASTER[0] + u(14), CASTER[1] - u(20), u(6), 0.8),
      }),
      scene({
        seed: 102,
        actors: FOES.map(([x, y]) => ({
          x,
          y,
          team: C.foe,
          hexed: true,
          over: rodgortRune(x, y, S, 0).over,
        })),
      }),
      scene({
        seed: 103,
        actors: [
          {
            x: FOES[0][0],
            y: FOES[0][1],
            team: C.foe,
            hexed: true,
            over: rodgortRune(FOES[0][0], FOES[0][1], S, 0).over,
          },
          {
            x: FOES[1][0],
            y: FOES[1][1],
            team: C.foe,
            hexed: true,
            burning: true,
            over: rodgortRune(FOES[1][0], FOES[1][1], S, 1).over,
          },
          {
            x: FOES[2][0],
            y: FOES[2][1],
            team: C.foe,
            hexed: true,
            over: rodgortRune(FOES[2][0], FOES[2][1], S, 0.2).over,
          },
        ],
        air:
          sphereBurst(FOES[1][0], FOES[1][1] - u(4), u(11), 0.55, false) +
          embers(FOES[1][0], FOES[1][1], 7, u(12), u(12), r1),
      }),
      scene({
        seed: 104,
        actors: FOES.map(([x, y]) => ({
          x,
          y,
          team: C.foe,
          over: rodgortRune(x, y, S, 0, 0.35).over,
        })),
        air: FOES.map(([x, y]) => embers(x + u(13), y - u(10), 4, u(4), -u(6), r1)).join(""),
      }),
    ],
    captions: [
      "applied: a glyph brands each nearby foe's feet, 0.3 s",
      "on body: a smouldering rune over the right shoulder",
      "a fire hit: the rune flashes white, the foe catches",
      "end: the rune gutters, 4 embers fall, 0.3 s",
    ],
  });
}

// 2 Incendiary Bonds ----------------------------------------------------------------
{
  const r2 = prng(22);
  const [fx, fy] = FOE;
  const near = /** @type {Pt[]} */ ([
    [118, 128],
    [196, 90],
  ]);
  rows.push({
    name: "Incendiary Bonds",
    beats: [
      scene({
        seed: 201,
        ground: bondsChains(fx, fy, S, 0).under,
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          { x: fx, y: fy, team: C.foe, hexed: true, over: bondsChains(fx, fy, S, 0).over },
          ...near.map(([x, y]) => ({ x, y, team: C.foe })),
        ],
        air:
          staff(CASTER[0], CASTER[1]).art + glow(CASTER[0] + u(14), CASTER[1] - u(20), u(6), 0.8),
      }),
      scene({
        seed: 202,
        ground: bondsChains(fx, fy, S, 0.33).under,
        actors: [
          { x: fx, y: fy, team: C.foe, hexed: true, over: bondsChains(fx, fy, S, 0.33).over },
          ...near.map(([x, y]) => ({ x, y, team: C.foe })),
        ],
      }),
      scene({
        seed: 203,
        ground: bondsChains(fx, fy, S, 1).under,
        actors: [
          { x: fx, y: fy, team: C.foe, hexed: true, over: bondsChains(fx, fy, S, 1).over },
          ...near.map(([x, y]) => ({ x, y, team: C.foe })),
        ],
        air: embers(fx, fy, 5, u(10), u(8), r2),
      }),
      scene({
        seed: 204,
        ground:
          disc(fx, fy + u(7), R_NEAR * 0.55, C.fireLight, 0.16) +
          soot(fx, fy + u(7), u(16), 0.9, r2) +
          ringAt(
            fx,
            fy + u(5),
            R_NEAR,
            C.edge,
            S,
            0.5,
            ` stroke-dasharray="${f(9 * S)} ${f(6 * S)}"`,
          ),
        actors: [
          { x: fx, y: fy, team: C.foe, burning: true },
          ...near.map(([x, y]) => ({ x, y, team: C.foe, burning: true })),
        ],
        air:
          rays(fx, fy, R_NEAR * 0.7, 10, u(4), 0.9) +
          sphereBurst(fx, fy, u(14), 0.9, true) +
          embers(fx, fy, 16, R_NEAR * 0.6, u(14), r2),
      }),
    ],
    captions: [
      "applied: three ember chains clamp on, loose and dim",
      "1 s: the chains draw in, the glow under the body lifts",
      "2.8 s: tight, white-hot links, the countdown is the read",
      "the blast: chains snap, 10 rays to 0.7 nearby, all burn",
    ],
  });
}

// 3 Smoldering Embers ----------------------------------------------------------------
{
  const r3 = prng(33);
  const [fx, fy] = FOE;
  rows.push({
    name: "Smoldering Embers",
    beats: [
      scene({
        seed: 301,
        ground: soot(fx, fy + u(7), u(10), 0.7, r3),
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          { x: fx, y: fy, team: C.foe },
        ],
        air:
          staff(CASTER[0], CASTER[1]).art +
          sphereBurst(fx, fy - u(2), u(13), 0.9, true) +
          embers(fx, fy, 12, u(18), u(14), r3) +
          disc(fx - u(8), fy - u(22), u(7), SMOKE, 0.45) +
          disc(fx + u(9), fy - u(26), u(9), SMOKE, 0.4),
      }),
      scene({
        seed: 302,
        ground: embersRing(fx, fy, S, r3).under,
        actors: [{ x: fx, y: fy, team: C.foe, hexed: true, over: embersRing(fx, fy, S, r3).over }],
      }),
      scene({
        seed: 303,
        ground: embersRing(fx, fy, S, r3, 1, 1).under + embersRing(104, 150, S, r3, 1, 0.5).under,
        actors: [
          { x: fx, y: fy, team: C.foe, hexed: true, over: embersRing(fx, fy, S, r3, 1, 1).over },
          {
            x: 104,
            y: 150,
            team: C.foe,
            hexed: true,
            over: embersRing(104, 150, S, r3, 1, 0.5).over,
          },
        ],
      }),
      scene({
        seed: 304,
        ground: embersRing(fx, fy, S, r3, 0.35).under + soot(fx, fy + u(7), u(14), 0.5, r3),
        actors: [{ x: fx, y: fy, team: C.foe }],
      }),
    ],
    captions: [
      "impact: a smoky ember burst at the foe, 0.35 s",
      "hexed (caster Overcast): an ember ring at the feet, soot wisps",
      "2 s: the wisps lean and drift; two hexed foes side by side",
      "end: the ring dims to ember spots in a soot patch, 0.5 s",
    ],
  });
}

// 4 Elemental Flame ----------------------------------------------------------------
{
  const r4 = prng(44);
  const [mx, my] = MID;
  rows.push({
    name: "Elemental Flame",
    beats: [
      scene({
        seed: 401,
        actors: [{ x: mx, y: my, team: C.friend, cast: 0.9 }],
        air:
          glow(mx - u(14), my + u(2), u(5), 0.9) +
          glow(mx + u(14), my + u(2), u(5), 0.9) +
          embers(mx, my, 8, u(16), u(10), r4),
      }),
      scene({
        seed: 402,
        actors: [
          { x: mx, y: my, team: C.friend, enchanted: true, over: handFlames(mx, my, S).over },
        ],
      }),
      scene({
        seed: 403,
        ground: bondsChains(FOE[0], FOE[1], S, 0.2).under,
        actors: [
          {
            x: ALLY[0],
            y: my + 20,
            team: C.friend,
            enchanted: true,
            cast: 1,
            over: handFlames(ALLY[0], my + 20, S, 1).over,
          },
          {
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            hexed: true,
            burning: true,
            over: bondsChains(FOE[0], FOE[1], S, 0.2).over,
          },
        ],
        air: embers(ALLY[0], my + 20, 6, u(12), u(10), r4),
      }),
      scene({
        seed: 404,
        actors: [{ x: mx, y: my, team: C.friend, over: handFlames(mx, my, S, 0, 0.3).over }],
        air:
          smokeTrail(mx - u(14), my - u(4), mx - u(16), my - u(14), 4, u(2.5), r4) +
          smokeTrail(mx + u(14), my - u(4), mx + u(16), my - u(14), 4, u(2.5), r4),
      }),
    ],
    captions: [
      "cast: a glow gathers on each hand, embers rise",
      "armed: a calm lick on each hand, over the brass ring",
      "a hex lands: the hands flare as the hexed foe catches",
      "end: the licks gutter to two wisps of smoke, 0.5 s",
    ],
  });
}

// 5 Burning Speed ----------------------------------------------------------------
{
  const r5 = prng(55);
  const [mx, my] = MID;
  const adj = /** @type {Pt[]} */ ([
    [mx + 44, my - 16],
    [mx - 30, my + 30],
  ]);
  rows.push({
    name: "Burning Speed",
    beats: [
      scene({
        seed: 501,
        ground: (() => {
          const { cx, cy, rx, ry } = feetEllipse(mx, my, u(BODY));
          let s = ellFill(cx, cy, rx, ry, C.dangerHot, 0.35);
          for (let i = 0; i < 10; i++) {
            const t = (i / 10) * TAU + 0.3;
            s += lick(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, u(8 + (i % 2) * 3), u(2.4));
          }
          return s;
        })(),
        actors: [{ x: mx, y: my, team: C.friend, enchanted: true, burning: true }],
        air: embers(mx, my, 8, u(14), u(12), r5),
      }),
      scene({
        seed: 502,
        ground: speedTrail(mx + 30, my - 10, S, r5, -0.35, 1).under,
        actors: [{ x: mx + 30, y: my - 10, team: C.friend, enchanted: true, burning: true }],
      }),
      scene({
        seed: 503,
        ground:
          speedTrail(mx, my, S, r5, 0, 0.35).under + embers(mx, my + u(8), 5, u(12), u(2), r5),
        actors: [{ x: mx, y: my, team: C.friend, enchanted: true, burning: true }],
      }),
      scene({
        seed: 504,
        ground:
          disc(mx, my + u(7), R_ADJ, C.fireLight, 0.12) +
          licksAround(mx, my + u(7), R_ADJ, 14, u(9), r5) +
          soot(mx, my + u(7), u(10), 0.6, r5),
        actors: [
          { x: mx, y: my, team: C.friend },
          ...adj.map(([x, y]) => ({ x, y, team: C.foe, burning: true })),
        ],
        air: embers(mx, my, 14, R_ADJ, u(12), r5),
      }),
    ],
    captions: [
      "cast: the feet ignite, a ring of licks, the caster burns too",
      "moving: a trail of 5 licks streams 2 r behind the feet",
      "still: the trail fades, embers at the feet; the Burning cue stays",
      "end: a ring of fire at adjacent (40 u), the two foes catch",
    ],
  });
}

// 6 Flame Djinn's Haste ----------------------------------------------------------------
{
  const r6 = prng(66);
  const [mx, my] = MID;
  const adj = /** @type {Pt[]} */ ([
    [mx + 40, my - 20],
    [mx - 36, my + 24],
  ]);
  // The djinn flare: a spiral of licks whipping once round at adjacent, head leading.
  // A streak that widens from the legs out to adjacent over a turn and a
  // quarter, licks along it growing, a hot head with a white eye at the end.
  const spiral = /** @type {Pt[]} */ ([]);
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const a = Math.PI * 0.6 + t * TAU * 1.25;
    const R = R_ADJ * (0.35 + 0.65 * t);
    spiral.push([mx + Math.cos(a) * R, my + u(4) + Math.sin(a) * R * 0.55]);
  }
  let flare =
    line(spiral.slice(0, 22), C.flameBase, u(3), 0.5) +
    line(spiral.slice(8), C.dangerDeep, u(3.5), 0.9);
  spiral.forEach((p, i) => {
    if (i % 3 === 1 && i > 3)
      flare += lick(p[0], p[1] + u(1), u(5 + (i / 30) * 9), u(2.4), 0.6 + (i / 30) * 0.4);
  });
  const hd = spiral[30];
  flare += disc(hd[0], hd[1], u(4), C.dangerHot, 1) + disc(hd[0], hd[1], u(1.4), WHITE, 1);
  rows.push({
    name: "Flame Djinn's Haste",
    beats: [
      scene({
        seed: 601,
        ground: disc(mx, my + u(7), R_ADJ, C.fireLight, 0.1) + flare,
        actors: [
          { x: mx, y: my, team: C.friend, enchanted: true },
          ...adj.map(([x, y]) => ({ x, y, team: C.foe })),
        ],
        air: embers(mx, my, 12, R_ADJ, u(12), r6),
      }),
      scene({
        seed: 602,
        ground: djinnWisp(mx, my, S, 0.4).under,
        actors: [
          { x: mx, y: my, team: C.friend, enchanted: true, over: djinnWisp(mx, my, S, 0.4).over },
        ],
      }),
      scene({
        seed: 603,
        ground: djinnWisp(mx, my, S, Math.PI + 0.6).under,
        actors: [
          {
            x: mx,
            y: my,
            team: C.friend,
            enchanted: true,
            over: djinnWisp(mx, my, S, Math.PI + 0.6).over,
          },
        ],
      }),
      scene({
        seed: 604,
        ground: djinnWisp(mx, my, S, 0.4, 0.3).under,
        actors: [{ x: mx, y: my, team: C.friend, over: djinnWisp(mx, my, S, 0.4, 0.3).over }],
        air: smokeTrail(mx + u(10), my + u(8), mx + u(16), my - u(6), 4, u(2.5), r6),
      }),
    ],
    captions: [
      "impact: a djinn flare whips once round the caster at adjacent",
      "on body: a low flame wisp circles the legs, here in front",
      "half a turn later: behind the legs, under the body",
      "end: the wisp thins to smoke, 0.5 s",
    ],
  });
}

// 7 Glyph of Immolation ----------------------------------------------------------------
{
  const r7 = prng(77);
  const [mx, my] = MID;
  rows.push({
    name: "Glyph of Immolation",
    beats: [
      scene({
        seed: 701,
        ground: (() => {
          const { cx, cy, rx, ry } = feetEllipse(mx, my, u(BODY));
          const end = Math.PI * 0.5 + TAU * 0.7;
          return (
            ellFill(cx, cy, rx, ry, C.fireLight, 0.1) +
            line(arc(cx, cy, rx, ry, Math.PI * 0.5, end, 30), C.dangerHot, 1.5 * S, 1) +
            disc(cx + Math.cos(end) * rx, cy + Math.sin(end) * ry, u(2), WHITE, 1)
          );
        })(),
        actors: [{ x: mx, y: my, team: C.friend, cast: 0.8 }],
        air: embers(mx, my + u(7), 6, u(18), u(6), r7),
      }),
      scene({
        seed: 702,
        ground: glyphRing(mx, my, S, 0).under,
        actors: [{ x: mx, y: my, team: C.friend, enchanted: true }],
      }),
      scene({
        seed: 703,
        ground: glyphRing(mx, my, S, 0.9).under,
        actors: [{ x: mx, y: my, team: C.friend, enchanted: true, cast: 0.5 }],
        air: staff(mx, my).art + glow(mx + u(14), my - u(20), u(6), 0.8),
      }),
      scene({
        seed: 704,
        ground: glyphRing(mx, my, S, 1.3, 0.3).under,
        actors: [{ x: mx, y: my, team: C.friend }],
      }),
    ],
    captions: [
      "cast: the ring draws itself under the feet, 0.4 s",
      "on body: a glyph ring at the feet, 6 rune ticks, 1.38 r wide",
      "8 s in: a sixth of a turn later; a spell cast does not use it up",
      "end: the ring fades with the status, 0.5 s",
    ],
  });
}

// 8 Double Dragon ----------------------------------------------------------------
{
  const r8 = prng(88);
  const [mx, my] = [112, 118];
  const ally = /** @type {Pt} */ ([192, 150]);
  const foe = /** @type {Pt} */ ([150, 92]);
  rows.push({
    name: "Double Dragon",
    elite: true,
    beats: [
      scene({
        seed: 801,
        actors: [
          { x: mx, y: my, team: C.friend, cast: 1 },
          { x: ally[0], y: ally[1], team: C.friend },
        ],
        air:
          glow(mx - u(14), my + u(2), u(6), 1) +
          glow(mx + u(14), my + u(2), u(6), 1) +
          (() => {
            // Two hatchlings leaving the hands, half size, climbing.
            let s = "";
            for (const side of [-1, 1]) {
              for (let i = 0; i < 4; i++) {
                s += disc(
                  mx + side * u(14 + i * 5),
                  my - u(2 + i * 3),
                  u(2.4 - i * 0.4),
                  i ? C.dangerDeep : C.dangerHot,
                  1,
                );
              }
              s += disc(mx + side * u(14), my - u(2), u(0.7), WHITE, 1);
            }
            return s;
          })(),
      }),
      scene({
        seed: 802,
        ground: dragons(mx, my, S, r8, 0.5).under + dragons(ally[0], ally[1], S, r8, 2.3).under,
        actors: [
          { x: mx, y: my, team: C.friend, enchanted: true, over: dragons(mx, my, S, r8, 0.5).over },
          {
            x: ally[0],
            y: ally[1],
            team: C.friend,
            enchanted: true,
            over: dragons(ally[0], ally[1], S, r8, 2.3).over,
          },
        ],
      }),
      scene({
        seed: 803,
        ground: dragons(mx, my, S, r8, 0.5 + Math.PI / 2).under,
        actors: [
          {
            x: mx,
            y: my,
            team: C.friend,
            enchanted: true,
            over: dragons(mx, my, S, r8, 0.5 + Math.PI / 2).over,
          },
          { x: foe[0], y: foe[1], team: C.foe, burning: true },
        ],
        air: embers(foe[0], foe[1], 5, u(10), u(10), r8),
      }),
      scene({
        seed: 804,
        ground:
          soot(mx - u(30), my + u(16), u(6), 0.8, r8) +
          soot(mx + u(30), my - u(2), u(6), 0.8, r8) +
          disc(mx - u(30), my + u(16), u(7), C.fireLight, 0.3) +
          disc(mx + u(30), my - u(2), u(7), C.fireLight, 0.3),
        actors: [{ x: mx, y: my, team: C.friend }],
        air:
          embers(mx - u(30), my + u(14), 7, u(8), u(10), r8) +
          embers(mx + u(30), my - u(4), 7, u(8), u(10), r8),
      }),
    ],
    captions: [
      "cast: two hatchlings leave the hands and climb, 0.4 s",
      "on body: two dragons head to tail on the adjacent circuit, you and the ally",
      "a quarter turn later: the far one passes under the body; an adjacent foe burns",
      "end: both dive into the floor, two ember splashes, 0.4 s",
    ],
  });
}

// ---- row 9: bands, stacks, the crowd ----------------------------------------------

/** The band diagram at 3x: what the renderer already draws and where a mark may go. */
const bandsPanel = () => {
  const Z = 3,
    x = 92,
    y = 142,
    r = BODY * Z;
  const rnd = prng(9);
  let s = "";
  // Zones first: the feet ellipse (under) and the shoulder slot (over).
  const fe = feetEllipse(x, y, r);
  s += ellFill(fe.cx, fe.cy, fe.rx, fe.ry, C.fireLight, 0.2);
  s += ell(fe.cx, fe.cy, fe.rx, fe.ry, C.dangerHot, 1, 0.8, ' stroke-dasharray="4 3"');
  s += `<rect x="${f(x + 0.7 * r)}" y="${f(y - 1.35 * r)}" width="${f(0.75 * r)}" height="${f(0.8 * r)}" fill="${C.fireLight}" fill-opacity="0.2" stroke="${C.dangerHot}" stroke-opacity="0.8" stroke-dasharray="4 3"/>`;
  s += figure({
    x,
    y,
    S: Z,
    team: C.foe,
    enchanted: true,
    hexed: true,
    burning: true,
    cast: 0.6,
    rnd,
  });
  // The bodies' outer limit r+6 as a thin guide.
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 6 * Z)}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-opacity="0.6" stroke-dasharray="3 3"/>`;
  // A legend down the right, one line per band, a leader to its height.
  const Z0 = Z;
  const bands = /** @type {[number, string, string][]} */ ([
    [y - r - 17 * Z0, "cast bar r+15..19", C.ink],
    [y - r - 13 * Z0, "hex halo floor r+13", VIOLET],
    [y - r - 10 * Z0, "health bar r+8..12", C.ink],
    [y - r - 6 * Z0, "outer limit r+6", C.ink],
    [y - r - 3.25 * Z0, "brass ring r+3.25", BRASS],
    [y - r + 1.5 * Z0, "Burning cue, x ±8 u", C.dangerDeep],
    [y - 0.95 * r, "shoulder slot, over", C.dangerHot],
    [fe.cy + fe.ry * 0.7, "feet ellipse, under", C.dangerHot],
  ]);
  const lx = x + r + 6 * Z0 + 14;
  bands.forEach(([by, label, col], i) => {
    const ly = 16 + i * 13;
    s += line(
      [
        [lx - 10, by],
        [lx - 4, ly - 3],
      ],
      col,
      0.8,
      0.7,
    );
    s += text(lx, ly, label, 8, col);
  });
  s += text(
    x - r - 8,
    PH - 6,
    "ellipse 1.38 r × 0.8, centre +0.35 r; slot x 0.7..1.45 r, y -0.55..-1.35 r",
    8,
    C.inkDim,
  );
  return s;
};

/** A hexed foe carrying Mark of Rodgort, Incendiary Bonds and Smoldering Embers, Burning too, at 3x. */
const foeStack = () => {
  const Z = 3,
    x = 125,
    y = 140;
  const rnd = prng(91);
  const a = rodgortRune(x, y, Z, 0.3),
    b = bondsChains(x, y, Z, 0.6),
    c = embersRing(x, y, Z, rnd);
  return figure({
    x,
    y,
    S: Z,
    team: C.foe,
    hexed: true,
    burning: true,
    health: 0.45,
    under: c.under + b.under,
    over: b.over + c.over + a.over,
    rnd,
  });
};

/** The caster with Elemental Flame, Glyph of Immolation and Double Dragon, casting, at 2x so the circuit fits. */
const casterStack = () => {
  const Z = 2.4,
    x = 125,
    y = 112;
  const rnd = prng(92);
  const a = handFlames(x, y, Z),
    b = glyphRing(x, y, Z, 0.4),
    c = dragons(x, y, Z, rnd, 0.7);
  return figure({
    x,
    y,
    S: Z,
    team: C.friend,
    enchanted: true,
    cast: 0.7,
    under: b.under + c.under,
    over: a.over + c.over,
    rnd,
  });
};

/** 4v4 at game zoom on the hall's flagstone, every body marked, the bars at their real spacing. */
const crowdPanel = () => {
  const rnd = prng(93);
  /** @type {Actor[]} */
  const actors = [];
  const blue = /** @type {Pt[]} */ ([
    [38, 100],
    [96, 78],
    [64, 162],
    [124, 142],
  ]);
  const red = /** @type {Pt[]} */ ([
    [170, 94],
    [228, 72],
    [198, 160],
    [152, 200],
  ]);
  let ground = "",
    over = "";
  blue.forEach(([x, y], i) => {
    /** @type {Actor} */
    const a = { x, y, team: C.friend, enchanted: true };
    if (i === 0) ground += glyphRing(x, y, S, 0.3).under;
    if (i === 1) {
      const m = dragons(x, y, S, rnd, 1.1);
      ground += m.under;
      over += m.over;
    }
    if (i === 2) {
      ground += speedTrail(x, y, S, rnd, 0.3, 1).under;
      a.burning = true;
    }
    if (i === 3) {
      const m = djinnWisp(x, y, S, 0.5);
      ground += m.under;
      a.over = m.over + handFlames(x, y, S).over;
      a.cast = 0.4;
    }
    actors.push(a);
  });
  red.forEach(([x, y], i) => {
    /** @type {Actor} */
    const a = { x, y, team: C.foe, hexed: true };
    if (i === 0) {
      const m = bondsChains(x, y, S, 0.8);
      ground += m.under;
      a.over = m.over;
    }
    if (i === 1) a.over = rodgortRune(x, y, S, 0).over;
    if (i === 2) {
      const m = embersRing(x, y, S, rnd);
      ground += m.under;
      a.over = rodgortRune(x, y, S, 0).over + m.over;
      a.burning = true;
    }
    if (i === 3) {
      a.over = rodgortRune(x, y, S, 1).over;
      a.burning = true;
    }
    actors.push(a);
  });
  // Draw order: ground marks, then bodies back to front by y, then the over-dragons.
  actors.sort((p, q) => p.y - q.y);
  let s = ground + soot(120, 150, u(12), 0.9, rnd);
  for (const a of actors) s += figure({ ...a, S, rnd });
  return s + over;
};

// ---- the board -------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 34 + 12; // 34: two caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 1) * ROW_H + 24;
const HEADS = ["applied / cast", "on body (the still)", "later / moving", "the end"];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri + 1)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});
{
  const y = TOP + rows.length * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    "9. The bands, two stacks, and a crowd on the hall floor",
    13,
    "#d8dde3",
  );
  const extras = [
    [
      bandsPanel(),
      "bands at 3x: feet ellipse under, shoulder slot over; nothing on the bars",
      undefined,
    ],
    [
      foeStack(),
      "hexed foe at 3x: Rodgort rune, Bonds chains, Embers ring, plus Burning",
      undefined,
    ],
    [
      casterStack(),
      "caster at 2x: hand flames, glyph ring, dragons on the adjacent circuit",
      undefined,
    ],
    [crowdPanel(), "4v4 at game zoom on the hall flagstone #3a3834, all eight marks", HALL],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, /** @type {string} */ (art), /** @type {string} */ (cap), 901 + bi, floor)}</g>`;
  });
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5283 Fire Magic hexes, enchantments and the glyph: onBody looks and their apply / end impacts, at 1.4 px per unit (bodies r 14, adjacent 40 u, nearby 81 u)",
    13,
    "#d8dde3",
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "ember #ff8a3d, hot #ffd23d, white-hot #ffe890, flame base #d8401a, soot #140e0a, smoke #3a332e; brass ring #e8c27a and violet halo #a77bff are the renderer's",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-fire-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
