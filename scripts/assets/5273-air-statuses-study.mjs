// Study (#5293, slice 6 of #5273): the seven Air Magic enchantments, hexes
// and the glyph, on the `onBody` hook from #5283. One row per skill, four
// beats: it is applied (the impact or the cast), on the body early (the
// reduced-motion still), on the body late or moving, and the end (an end
// impact where the skill has one, otherwise the mark going out).
//
// Rows 1-7 are at 1.4 px per unit, near the 1080p game zoom, so every mark
// is at its real size on a body of ACTOR_RADIUS 14 that also wears what the
// renderer already draws: the brass enchantment ring, the violet hex halo,
// the health bar and the cast bar. Row 8 is the engineering row: the bands
// a mark may use at 3x, a hexed foe and an enchanted caster each carrying
// three signature statuses, and a 4v4 crowd at game zoom on the hall's dark
// flagstone. Row 9 puts the slice's dark marks (Gust's dust, Lightning
// Surge's crack ring, the storm wisp) on the two darkest shipped floors,
// dark-only and then rimmed (#5289's rule).
//
// The Air vocabulary is the strikes and areas boards' (air-study-vocab.mjs).
//
//   node scripts/assets/5273-air-statuses-study.mjs
//
// Writes docs/art/5273-air-statuses-study.png and prints its byte size.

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
import { airVocab } from "./air-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const PW = 250;
const PH = 220;
const BODY = 14;
const TAU = Math.PI * 2;
const WHITE = "#ffffff";
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
/** Chilling Winds' cold white, the areas board's Teinai's Wind tone. */
const COLD = "#e4eef2";

// ---- rows 1-7 at game zoom -------------------------------------------------------

const S = 1.4;
const V = airVocab(S);
const { u, AIR, TRAIN, HALL } = V;
const ADJ = u(40);

// ---- the body as the renderer draws it ---------------------------------------
//
// Bands above the centre, past the radius r (body-rings.ts, cast-badge.ts):
// stance band r+0.5..r+2, enchantment ring r+2.5..r+4, the bodies' outer
// limit r+6, health bar r+8..r+12, hex halo floor r+13, cast bar r+15..r+19.

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, down?: boolean, bar?: boolean, cast?: number,
 *   health?: number, rnd: Rnd }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under it,
 * the body (or the fallen figure), over-body marks, then rings, halo, bar and
 * cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y, S } = o;
  const r = BODY * S;
  let s = o.under ?? "";
  if (o.down) {
    // The knocked-down foe: the renderer lays the figure flat; here a flattened ring where it fell.
    s += `<ellipse cx="${f(x)}" cy="${f(y + 6 * S)}" rx="${f(r * 1.25)}" ry="${f(r * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${o.team}" stroke-width="${f(2 * S)}"/>`;
  } else s += body(x, y, S, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted && !o.down) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * S)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * S)}"/>`;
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

/**
 * A jagged polyline from a to b: `segs` steps, each pushed up to `amp` px off
 * the straight line. The marks' own, so they draw at any scale.
 * @param {Pt} a @param {Pt} b
 */
const jag = (a, b, /** @type {number} */ amp, /** @type {Rnd} */ rnd, segs = 4) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L,
    ny = dx / L;
  /** @type {Pt[]} */
  const pts = [a];
  for (let i = 1; i < segs; i++) {
    const t = i / segs,
      k = (rnd() - 0.5) * 2 * amp;
    pts.push([a[0] + dx * t + nx * k, a[1] + dy * t + ny * k]);
  }
  pts.push(b);
  return pts;
};

/**
 * A tapered sliver along the ellipse (rx, ry) at c from angle a0 over
 * `sweep` radians, `w` px wide at its head (a0) and pointed at its tail.
 * @param {Pt} c
 */
const arcSliver = (
  c,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {number} */ a0,
  /** @type {number} */ sweep,
  /** @type {number} */ w,
  /** @type {string} */ fill,
  /** @type {number} */ alpha,
  extra = "",
) => {
  const m = 7;
  /** @type {Pt[]} */
  const outer = [];
  /** @type {Pt[]} */
  const inner = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m,
      ang = a0 + sweep * t,
      k = w * (1 - t) * 0.5;
    outer.push([c[0] + Math.cos(ang) * (rx + k), c[1] + Math.sin(ang) * (ry + k)]);
    inner.push([c[0] + Math.cos(ang) * (rx - k), c[1] + Math.sin(ang) * (ry - k)]);
  }
  return poly([...outer, ...inner.reverse()], fill, alpha, extra);
};

/** A dust puff with a lit rim, so it reads on a dark floor. */
const puff = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ a,
  rimmed = true,
) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${AIR.dust}" fill-opacity="${f(0.6 * a)}" stroke="${rimmed ? AIR.rim : AIR.dust}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.4 * a)}"/>`;

// ---- the seven marks ---------------------------------------------------------------
//
// Every mark takes `S` so row 8 can draw them at 3x. Each returns what goes
// under the body and what goes over it. Feet marks sit on the feet ellipse
// (1.38 r × 0.8, centre +0.35 r), the Fire board's: it is the one ground
// band, shared by every family's glyph, ring and trail.

/** Feet of a body of radius r at (x, y). */
const feet = (/** @type {number} */ y, /** @type {number} */ r) => y + 0.35 * r;

/** The feet ellipse every ground mark is held to. */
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
 * One wind ribbon: a tapered polygon from p0 in direction (dx, dy) for L px,
 * `w0` wide at its root, wobbling `amp` px sideways along its length.
 * @param {Pt} p0
 */
const ribbon = (
  p0,
  /** @type {number} */ dx,
  /** @type {number} */ dy,
  /** @type {number} */ L,
  /** @type {number} */ w0,
  /** @type {number} */ amp,
  /** @type {number} */ phase,
  /** @type {string} */ fill,
  /** @type {number} */ a,
  /** @type {string | undefined} */ edge,
  edgeW = 1,
) => {
  const n = 8;
  const px = -dy,
    py = dx;
  /** @type {Pt[]} */
  const left = [];
  /** @type {Pt[]} */
  const right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const wob = Math.sin(t * Math.PI * 1.6 + phase) * amp * t;
    const cx = p0[0] + dx * L * t + px * wob,
      cy = p0[1] + dy * L * t + py * wob;
    const w = w0 * (1 - t * 0.8);
    left.push([cx + px * w, cy + py * w]);
    right.push([cx - px * w, cy - py * w]);
  }
  const extra = edge
    ? ` stroke="${edge}" stroke-width="${f(edgeW)}" stroke-opacity="${f(0.85 * a)}" stroke-linejoin="round"`
    : "";
  return poly([...left, ...right.reverse()], fill, a, extra);
};

/**
 * 1 Windborne Speed and 2 Gust: pale wind ribbons streaming back from the
 * ankles while the body moves (`dir` is the way it moves, `speed` 0..1 how
 * long they stream), settling to a faint swirl on the feet ellipse while it
 * stands. Gust's ribbons carry a violet edge, so the two are told apart.
 * @param {{ dir?: number, speed?: number, violet?: boolean, a?: number }} o
 */
const ribbons = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  o = {},
) => {
  const r = BODY * S;
  const fe = feetEllipse(x, y, r);
  const a = o.a ?? 1;
  const speed = o.speed ?? 0;
  const edge = o.violet ? AIR.glow : undefined;
  if (speed <= 0) {
    // Still: a faint swirl, the back arc under the body, a short front arc over the feet.
    let under = line(
      arc(fe.cx, fe.cy, fe.rx * 0.95, fe.ry * 0.95, Math.PI * 1.08, Math.PI * 1.7, 10),
      AIR.gust,
      1.8 * S,
      0.85 * a,
    );
    under += ribbon(
      [fe.cx - fe.rx * 0.95, fe.cy - fe.ry * 0.1],
      -0.7,
      -0.7,
      5 * S,
      1.6 * S,
      1.5 * S,
      1,
      AIR.pale,
      0.85 * a,
      edge,
      0.45 * S,
    );
    let over = line(
      arc(fe.cx, fe.cy, fe.rx * 0.95, fe.ry * 0.95, Math.PI * 0.2, Math.PI * 0.55, 8),
      AIR.gust,
      1.8 * S,
      0.9 * a,
    );
    over += ribbon(
      [fe.cx + fe.rx * 0.8, fe.cy + fe.ry * 0.55],
      0.8,
      0.4,
      5 * S,
      1.6 * S,
      1.5 * S,
      2.5,
      AIR.pale,
      0.85 * a,
      edge,
      0.45 * S,
    );
    if (edge) {
      under += line(
        arc(fe.cx, fe.cy, fe.rx * 0.95, fe.ry * 0.95, Math.PI * 1.08, Math.PI * 1.7, 10),
        edge,
        0.5 * S,
        0.6 * a,
      );
      over += line(
        arc(fe.cx, fe.cy, fe.rx * 0.95, fe.ry * 0.95, Math.PI * 0.2, Math.PI * 0.55, 8),
        edge,
        0.5 * S,
        0.6 * a,
      );
    }
    return { under, over };
  }
  // Moving: the trail runs opposite to the movement, flattened to the ground plane.
  const dir = o.dir ?? 0;
  const dx0 = -Math.cos(dir),
    dy0 = -Math.sin(dir) * 0.55;
  const L0 = Math.hypot(dx0, dy0) || 1;
  const tx = dx0 / L0,
    ty = dy0 / L0;
  const px = -ty,
    py = tx;
  let s = "";
  for (let i = 0; i < 5; i++) {
    const k = (i / 4 - 0.5) * 1.3;
    const sx = fe.cx + px * k * fe.rx * 0.8 + tx * fe.rx * 0.15,
      sy = fe.cy + py * k * fe.ry * 0.8 + ty * fe.ry * 0.15;
    const L = (14 + rnd() * 12) * S * (0.55 + 0.45 * speed);
    s += ribbon(
      [sx, sy],
      tx,
      ty,
      L,
      (2.0 + rnd() * 0.6) * S,
      2.2 * S,
      rnd() * TAU,
      i % 2 ? AIR.gust : AIR.pale,
      (0.7 + 0.25 * speed) * a,
      edge,
      0.5 * S,
    );
  }
  // Two loose wisps further back, already breaking up.
  for (let i = 0; i < 2; i++) {
    const d = (18 + rnd() * 8) * S * speed;
    const k = (rnd() - 0.5) * fe.rx;
    s += ribbon(
      [fe.cx + tx * d + px * k, fe.cy + ty * d + py * k * 0.8],
      tx,
      ty,
      (5 + rnd() * 4) * S,
      1.2 * S,
      1.5 * S,
      rnd() * TAU,
      AIR.gust,
      0.6 * a,
      edge,
      0.4 * S,
    );
  }
  // A trail toward the viewer passes in front of the feet; any other, behind.
  return ty > 0.35 ? { under: "", over: s } : { under: s, over: "" };
};

/**
 * 3 Storm Djinn's Haste: a small storm wisp, a dim violet cloud with a lit
 * top, circling the legs at `ang` on the feet ellipse. While the body moves
 * (`moving` 0..1), tiny sparks crackle off it: the energy going out.
 * @param {{ ang?: number, moving?: number, a?: number }} o
 */
const stormWisp = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  o = {},
) => {
  const r = BODY * S;
  const fe = feetEllipse(x, y, r);
  const ang = o.ang ?? 0.3,
    moving = o.moving ?? 0,
    a = o.a ?? 1;
  const pts = arc(fe.cx, fe.cy, fe.rx, fe.ry, ang, ang - 1.25 - 0.4 * moving, 8);
  const front = Math.sin(ang) > 0;
  let s = "";
  pts.forEach((p, i) => {
    const t = i / (pts.length - 1);
    s += disc(
      p[0],
      p[1] - 1.5 * S * (1 - t),
      (3.4 - 2.4 * t) * S,
      t < 0.4 ? AIR.deep : AIR.dim,
      (0.95 - 0.5 * t) * a,
    );
  });
  const h = pts[0] ?? [fe.cx, fe.cy];
  s += disc(h[0], h[1] - 1.6 * S, 2.8 * S, AIR.deep, 0.9 * a);
  s += `<circle cx="${f(h[0])}" cy="${f(h[1] - 1.6 * S)}" r="${f(2.8 * S)}" fill="none" stroke="${AIR.pale}" stroke-width="${f(0.5 * S)}" stroke-opacity="${f(0.7 * a)}"/>`;
  s += disc(h[0] - 0.6 * S, h[1] - 2.8 * S, 1.6 * S, AIR.pale, 0.9 * a);
  s += disc(h[0] - 0.8 * S, h[1] - 3 * S, 0.7 * S, WHITE, 0.95 * a);
  if (moving > 0) {
    const n = 3 + Math.round(3 * moving);
    for (let k = 0; k < n; k++) {
      /** @type {Pt} */
      const p = [h[0] + (rnd() - 0.5) * 4 * S, h[1] - 2 * S - rnd() * 2 * S];
      /** @type {Pt} */
      const q = [p[0] + (rnd() - 0.5) * 7 * S, p[1] - (2.5 + rnd() * 4) * S];
      s += line(jag(p, q, 1.2 * S, rnd, 3), AIR.pale, 0.7 * S, 0.9 * a);
      s += disc(q[0], q[1], 0.8 * S, WHITE, 0.9 * a);
    }
  }
  return front ? { under: "", over: s } : { under: s, over: "" };
};

/**
 * 4 Glimmering Mark: a violet-white sigil in the right shoulder slot, a
 * four-point glimmer in a thin violet ring. `flicker` 0..1 is the damage
 * second: bigger, whiter, with four short rays.
 */
const glimmerSigil = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  flicker = 0,
  a = 1,
) => {
  const r = BODY * S;
  const cx = x + 1.05 * r,
    cy = y - 0.95 * r,
    h = (4.2 + 1.2 * flicker) * S;
  let s = disc(cx, cy, h * 1.5, AIR.glow, (0.25 + 0.35 * flicker) * a);
  s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(h * 0.95)}" fill="none" stroke="${AIR.glow}" stroke-width="${f(0.6 * S)}" stroke-opacity="${f(0.85 * a)}"/>`;
  const col = flicker > 0.5 ? WHITE : AIR.pale;
  s += poly(
    [
      [cx, cy - h],
      [cx + h * 0.28, cy],
      [cx, cy + h],
      [cx - h * 0.28, cy],
    ],
    col,
    a,
  );
  s += poly(
    [
      [cx - h * 0.8, cy],
      [cx, cy - h * 0.28],
      [cx + h * 0.8, cy],
      [cx, cy + h * 0.28],
    ],
    col,
    a,
  );
  if (flicker > 0.5) {
    for (let i = 0; i < 4; i++) {
      const t = Math.PI / 4 + (i * Math.PI) / 2;
      s += line(
        [
          [cx + Math.cos(t) * h * 0.7, cy + Math.sin(t) * h * 0.7],
          [cx + Math.cos(t) * h * 1.4, cy + Math.sin(t) * h * 1.4],
        ],
        AIR.pale,
        0.6 * S,
        0.9 * a,
      );
    }
  }
  s += disc(cx, cy, 0.9 * S, WHITE, a);
  return { under: "", over: s };
};

/**
 * 5 Lightning Surge: static building on the body's skin over the hex's 3 s.
 * `build` 0..1 is the countdown: a dim violet glow inside the body ramping
 * up, and small arcs crawling over it, two at first, nine at the end, dim
 * to pale, white sparkles at their tips in the last third.
 */
const surgeStatic = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  /** @type {Rnd} */ rnd,
  build = 0,
  a = 1,
) => {
  const r = BODY * S;
  let over = disc(x, y, r * 1.05, AIR.dim, (0.12 + 0.3 * build) * a);
  if (build > 0.5) over += disc(x, y, r * 0.75, AIR.glow, (build - 0.5) * 0.6 * a);
  const n = 2 + Math.round(7 * build);
  for (let i = 0; i < n; i++) {
    const ang = rnd() * TAU;
    const rr = r * (0.5 + rnd() * 0.55);
    /** @type {Pt} */
    const p = [x + Math.cos(ang) * rr, y + Math.sin(ang) * rr];
    const L = (4 + rnd() * 4 + 4 * build) * S;
    const a2 = ang + Math.PI / 2 + (rnd() - 0.5) * 1.4;
    /** @type {Pt} */
    const q = [p[0] + Math.cos(a2) * L, p[1] + Math.sin(a2) * L];
    const col = i % 2 && build > 0.4 ? AIR.pale : build > 0.75 ? AIR.glow : AIR.dim;
    over += line(jag(p, q, 1.3 * S, rnd, 4), col, (0.8 + 0.5 * build) * S, (0.7 + 0.3 * build) * a);
    if (build > 0.66 && i % 3 === 0) over += disc(q[0], q[1], 0.9 * S, WHITE, 0.9 * a);
  }
  return { under: "", over };
};

/**
 * 6 Chilling Winds: faint frost breath curling from the body, in the left
 * shoulder slot (the mirror of the sigil's): four cold-white puffs growing
 * and thinning as they rise. `phase` 0..1 moves them along.
 */
const frostBreath = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  phase = 0,
  a = 1,
) => {
  const r = BODY * S;
  const sx = x - 0.8 * r,
    sy = y - 0.72 * r;
  let s = "";
  for (let i = 0; i < 4; i++) {
    const t = ((i + phase) % 4) / 4;
    const px = sx - 0.55 * r * t - Math.sin(t * 5) * 0.08 * r,
      py = sy - 0.58 * r * t;
    s += disc(px, py, (1.8 + 2 * t) * S, COLD, (0.9 - 0.45 * t) * a);
    s += disc(px - 0.5 * S, py - 0.5 * S, (0.7 + 0.7 * t) * S, WHITE, (0.65 - 0.45 * t) * a);
  }
  // A thin cold streak the puffs ride on.
  s += line(
    [
      [sx, sy],
      [sx - 0.3 * r, sy - 0.32 * r],
      [sx - 0.52 * r, sy - 0.56 * r],
    ],
    COLD,
    0.5 * S,
    0.45 * a,
  );
  return { under: "", over: s };
};

/**
 * 7 Glyph of Swiftness: a pale wind glyph ring under the feet, the Fire
 * glyph's counterpart: the same two rings on the feet ellipse and six marks,
 * but pale instead of ember and the marks are tangential commas (swept
 * slivers with a white bead at the leading end) instead of radial spokes.
 * `rot` turns it; `speed` 0..1 stretches the commas: the fast spin.
 */
const swiftGlyph = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ S,
  rot = 0,
  a = 1,
  speed = 1,
) => {
  const r = BODY * S;
  const fe = feetEllipse(x, y, r);
  let under = ellFill(fe.cx, fe.cy, fe.rx, fe.ry, AIR.pale, 0.14 * a);
  under += ell(fe.cx, fe.cy, fe.rx, fe.ry, AIR.pale, 1.8 * S, 0.95 * a);
  under += ell(fe.cx, fe.cy, fe.rx * 0.74, fe.ry * 0.74, AIR.glow, 1.1 * S, 0.9 * a);
  const kx = fe.rx * 0.88,
    ky = fe.ry * 0.88;
  for (let i = 0; i < 6; i++) {
    const t0 = rot + (i / 6) * TAU;
    under += arcSliver(
      [fe.cx, fe.cy],
      kx,
      ky,
      t0,
      -(0.3 + 0.4 * speed),
      2.8 * S,
      AIR.pale,
      0.95 * a,
    );
    under += disc(fe.cx + Math.cos(t0) * kx, fe.cy + Math.sin(t0) * ky, 2 * S, WHITE, a);
  }
  return { under, over: "" };
};

// ---- the impacts ------------------------------------------------------------------
//
// Apply and end moments play through `impact` and use the shared vocabulary
// at S: the areas board's gusts and dust, the strikes board's sky bolt and
// cracked glass.

/**
 * A gust ring bursting out from a body to radius R: a pale ring, radial
 * slivers of air and rimmed dust at its edge. `t` 0..1 is how far it has got.
 * @param {Pt} b
 */
const gustBurst = (
  b,
  /** @type {number} */ R,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  a = 1,
  rimmed = true,
) => {
  const [x, y] = V.feet(b);
  const rx = R * t,
    ry = R * t * 0.55;
  let s = ellFill(x, y, rx, ry, AIR.pale, 0.12 * (1 - t) * a);
  s += ell(x, y, rx, ry, AIR.gust, u(1.6), (0.9 - 0.4 * t) * a);
  s += ell(x, y, rx * 0.86, ry * 0.86, AIR.pale, u(0.7), 0.5 * a);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * TAU + rnd() * 0.3;
    const r0 = 0.45 + rnd() * 0.15,
      r1 = 0.95 + rnd() * 0.25;
    const w = u(1.1);
    /** @type {Pt} */
    const p = [x + Math.cos(ang) * rx * r0, y + Math.sin(ang) * ry * r0];
    /** @type {Pt} */
    const q = [x + Math.cos(ang) * rx * r1, y + Math.sin(ang) * ry * r1];
    const nx = -Math.sin(ang) * w,
      ny = Math.cos(ang) * w * 0.55;
    s += poly(
      [[p[0] + nx, p[1] + ny], q, [p[0] - nx, p[1] - ny]],
      i % 3 ? AIR.gust : AIR.pale,
      0.55 * a,
    );
  }
  for (let i = 0; i < 10; i++) {
    const ang = rnd() * TAU,
      k = 0.9 + rnd() * 0.25;
    s += puff(
      x + Math.cos(ang) * rx * k,
      y + Math.sin(ang) * ry * k + u(1),
      u(1.8 + rnd() * 2) * (0.6 + 0.4 * t),
      (0.9 - 0.3 * t) * a,
      rimmed,
    );
  }
  return s;
};

/**
 * A knocked-down foe's tumble: a short dust streak from where it stood
 * (`from`) to where it lies (`b`), with a gust sliver riding it.
 * @param {Pt} from @param {Pt} b
 */
const tumble = (from, b, /** @type {Rnd} */ rnd, a = 1, rimmed = true) => {
  const [fx, fy] = V.feet(from);
  const [bx, by] = V.feet(b);
  let s = "";
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    s += puff(
      fx + (bx - fx) * t + (rnd() - 0.5) * u(3),
      fy + (by - fy) * t + (rnd() - 0.5) * u(2),
      u(1.6 + 1.6 * t),
      (0.9 - 0.4 * t) * a,
      rimmed,
    );
  }
  const dx = bx - fx,
    dy = by - fy;
  const L = Math.hypot(dx, dy) || 1;
  s += ribbon(
    [fx, fy - u(2)],
    dx / L,
    dy / L,
    L * 0.9,
    u(1.4),
    u(1.5),
    0.5,
    AIR.gust,
    0.6 * a,
    undefined,
  );
  return s;
};

/**
 * Lightning Surge's crack ring under the fallen body: a dark ring with a lit
 * rim and radial cracks, the areas board's (Invoke Lightning's) at 17 u.
 * @param {Pt} b
 */
const crackRing = (
  b,
  /** @type {number} */ R,
  /** @type {number} */ glow,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
  rimmed = true,
) => {
  const [x, y] = V.feet(b);
  const rim = rimmed ? AIR.rim : AIR.scorch;
  let s = ell(x, y, R, R * 0.55, AIR.scorch, u(2.4), 0.7 * a);
  s += ell(x, y, R + u(1.4), (R + u(1.4)) * 0.55, rim, u(0.7), (0.3 + 0.4 * glow) * a);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.4 + rnd() * 0.5;
    /** @type {Pt} */
    const p = [x + Math.cos(ang) * R * 0.85, y + Math.sin(ang) * R * 0.85 * 0.55];
    /** @type {Pt} */
    const e = [x + Math.cos(ang) * R * 1.4, y + Math.sin(ang) * R * 1.4 * 0.55];
    const pts = V.jagged(p, e, u(2), rnd, 3);
    s += line(pts, AIR.scorch, u(1.2), 0.8 * a) + line(pts, rim, u(0.5), (0.35 + 0.5 * glow) * a);
  }
  return s;
};

/**
 * Chilling Winds' impact: a cold-white wind swirl round the target at
 * adjacent, slivers sweeping clockwise, an inner swirl, rimmed dust at the
 * feet and a faint cold tint on the ground. `t` 0..1 is how far it has got.
 * @param {Pt} b
 */
const coldSwirl = (b, /** @type {number} */ t, /** @type {Rnd} */ rnd, a = 1, rimmed = true) => {
  const [x, y0] = V.feet(b);
  const y = y0 - u(5);
  const R = ADJ * (0.55 + 0.45 * t);
  let s = ellFill(x, y0, R, R * 0.55, COLD, 0.1 * a);
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * TAU + t * 2 + rnd() * 0.3;
    s += arcSliver(
      [x, y],
      R,
      R * 0.55,
      a0,
      0.9 + rnd() * 0.4,
      u(2.2),
      i % 2 ? COLD : AIR.pale,
      (0.55 + rnd() * 0.25) * a,
    );
  }
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * TAU - t * 3 + 0.6;
    s += arcSliver([x, y - u(2)], R * 0.55, R * 0.3, a0, 0.8, u(1.4), COLD, 0.5 * a);
  }
  for (let i = 0; i < 7; i++) {
    const ang = rnd() * TAU,
      k = 0.75 + rnd() * 0.3;
    s += puff(
      x + Math.cos(ang) * R * k,
      y0 + Math.sin(ang) * R * k * 0.55,
      u(1.6 + rnd() * 1.6),
      0.7 * a,
      rimmed,
    );
  }
  return s;
};

/** A pale snap at the feet for the moment an enchantment or the glyph lands: the feet ellipse ×1.2, lit. */
const feetSnap = (/** @type {number} */ x, /** @type {number} */ y, a = 1) => {
  const fe = feetEllipse(x, y, u(BODY));
  return (
    ellFill(fe.cx, fe.cy, fe.rx * 1.2, fe.ry * 1.2, AIR.pale, 0.3 * a) +
    ell(fe.cx, fe.cy, fe.rx * 1.25, fe.ry * 1.25, WHITE, u(0.8), 0.75 * a)
  );
};

// ---- the panels -------------------------------------------------------------------

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, down?: boolean, cast?: number, health?: number }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (
  /** @type {{ seed: number, ground?: string, actors: Actor[], air?: string }} */ o,
) => {
  const rnd = prng(o.seed);
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S, rnd });
  s += o.air ?? "";
  return s;
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

/** A mark placed on an actor: its under and over strings merged in. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

const CASTER = /** @type {Pt} */ ([52, 150]);
const ALLY = /** @type {Pt} */ ([130, 112]);
const FOE = /** @type {Pt} */ ([150, 112]);
const NEAR_A = /** @type {Pt} */ ([196, 94]);
const NEAR_B = /** @type {Pt} */ ([182, 152]);
const SELF = /** @type {Pt} */ ([125, 122]);

/** The study's dashed guide at a radius (not drawn in game). @param {Pt} b */
const guide = (b, /** @type {number} */ R) => {
  const [x, y] = V.feet(b);
  return ell(x, y, R, R * 0.55, C.inkDim, 1, 0.5, ' stroke-dasharray="3 3"');
};

/** @type {Row[]} */
const rows = [];

// 1 Windborne Speed ----------------------------------------------------------------
{
  const r1 = prng(11),
    r2 = prng(12),
    r3 = prng(13),
    r4 = prng(14);
  rows.push({
    name: "Windborne Speed",
    beats: [
      scene({
        seed: 101,
        ground: feetSnap(ALLY[0], ALLY[1]),
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          wear(
            { x: ALLY[0], y: ALLY[1], team: C.friend, enchanted: true },
            ribbons(ALLY[0], ALLY[1], S, r1, { speed: 0, a: 0.8 }),
          ),
        ],
        air: V.gusts(ALLY, [0.9, -0.4], 5, 0.6, r1, 0.7),
      }),
      scene({
        seed: 102,
        actors: [
          wear(
            { x: ALLY[0], y: ALLY[1], team: C.friend, enchanted: true },
            ribbons(ALLY[0], ALLY[1], S, r2, { speed: 0 }),
          ),
        ],
      }),
      scene({
        seed: 103,
        actors: [
          wear(
            { x: ALLY[0] + 20, y: ALLY[1], team: C.friend, enchanted: true },
            ribbons(ALLY[0] + 20, ALLY[1], S, r3, { dir: 0, speed: 1 }),
          ),
        ],
      }),
      scene({
        seed: 104,
        actors: [
          wear(
            { x: ALLY[0] + 20, y: ALLY[1], team: C.friend },
            ribbons(ALLY[0] + 20, ALLY[1], S, r4, { dir: 0, speed: 0.5, a: 0.45 }),
          ),
        ],
      }),
    ],
    captions: [
      "applied: the brass ring lands, a pale snap at the feet and one gust across the ally · 200 ms",
      "on body, still (the reduced-motion look): a faint swirl on the feet ellipse, back arc under, front over",
      "moving east: four ribbons stream west from the ankles, 12 to 22 u, wobbling, two wisps breaking off behind",
      "the end: the ring goes, the ribbons thin to 0.45 alpha and the last wisps break up over 250 ms",
    ],
  });
}

// 2 Gust -------------------------------------------------------------------------
{
  const r1 = prng(21),
    r2 = prng(22),
    r3 = prng(23),
    r4 = prng(24);
  const GC = /** @type {Pt} */ ([70, 150]);
  const GA = /** @type {Pt} */ ([160, 104]);
  const F1 = /** @type {Pt} */ ([108, 170]);
  const F1_FROM = /** @type {Pt} */ ([98, 166]);
  const F2 = /** @type {Pt} */ ([206, 128]);
  const F2_FROM = /** @type {Pt} */ ([196, 124]);
  const F3 = /** @type {Pt} */ ([206, 56]);
  rows.push({
    name: "Gust",
    elite: true,
    beats: [
      scene({
        seed: 201,
        ground:
          guide(GC, ADJ) +
          guide(GA, ADJ) +
          gustBurst(GC, ADJ, 0.8, r1) +
          gustBurst(GA, ADJ, 0.8, r1) +
          tumble(F1_FROM, F1, r1) +
          tumble(F2_FROM, F2, r1),
        actors: [
          wear(
            { x: GC[0], y: GC[1], team: C.friend, enchanted: true, cast: 1 },
            ribbons(GC[0], GC[1], S, r1, { speed: 0, violet: true, a: 0.8 }),
          ),
          wear(
            { x: GA[0], y: GA[1], team: C.friend, enchanted: true },
            ribbons(GA[0], GA[1], S, r1, { speed: 0, violet: true, a: 0.8 }),
          ),
          { x: F1[0], y: F1[1], team: C.foe, down: true },
          { x: F2[0], y: F2[1], team: C.foe, down: true },
          { x: F3[0], y: F3[1], team: C.foe },
        ],
      }),
      scene({
        seed: 202,
        actors: [
          wear(
            { x: GC[0] + 30, y: GC[1] - 20, team: C.friend, enchanted: true },
            ribbons(GC[0] + 30, GC[1] - 20, S, r2, { speed: 0, violet: true }),
          ),
          wear(
            { x: GA[0], y: GA[1], team: C.friend, enchanted: true },
            ribbons(GA[0], GA[1], S, r2, { speed: 0, violet: true }),
          ),
        ],
      }),
      scene({
        seed: 203,
        actors: [
          wear(
            { x: 80, y: 122, team: C.friend, enchanted: true },
            ribbons(80, 122, S, r3, { dir: 0, speed: 1 }),
          ),
          wear(
            { x: 180, y: 122, team: C.friend, enchanted: true },
            ribbons(180, 122, S, r3, { dir: 0, speed: 1, violet: true }),
          ),
        ],
      }),
      scene({
        seed: 204,
        actors: [
          wear(
            { x: 80, y: 122, team: C.friend },
            ribbons(80, 122, S, r4, { dir: 0, speed: 0.5, violet: true, a: 0.45 }),
          ),
          wear(
            { x: 180, y: 122, team: C.friend },
            ribbons(180, 122, S, r4, { dir: 0, speed: 0.5, violet: true, a: 0.45 }),
          ),
        ],
      }),
    ],
    captions: [
      "impact: a gust ring bursts from caster and ally to adjacent (40 u): slivers, rimmed dust; the two adjacent foes tumble and fall · 250 ms",
      "on body, still: the Windborne swirl with a violet #a77bff edge on every ribbon and arc, on both bodies, no shared state",
      "moving, side by side: Windborne Speed left, Gust right: same ribbons, the violet edge is the only difference, and it is enough",
      "the end: both rings go and the violet-edged ribbons thin out as Windborne's do",
    ],
  });
}

// 3 Storm Djinn's Haste -------------------------------------------------------------
{
  const r1 = prng(31),
    r2 = prng(32),
    r3 = prng(33),
    r4 = prng(34);
  rows.push({
    name: "Storm Djinn's Haste",
    beats: [
      scene({
        seed: 301,
        ground: feetSnap(SELF[0], SELF[1], 0.8),
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true, cast: 1 },
            stormWisp(SELF[0], SELF[1], S, r1, { ang: 2.6, moving: 0, a: 0.7 }),
          ),
        ],
        air: V.dust(SELF, 6, 0.6, r1, 0.7),
      }),
      scene({
        seed: 302,
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            stormWisp(SELF[0], SELF[1], S, r2, { ang: 0.4 }),
          ),
        ],
      }),
      scene({
        seed: 303,
        actors: [
          wear(
            { x: SELF[0] + 16, y: SELF[1], team: C.friend, enchanted: true },
            stormWisp(SELF[0] + 16, SELF[1], S, r3, { ang: 2.4, moving: 1 }),
          ),
        ],
      }),
      scene({
        seed: 304,
        actors: [
          wear(
            { x: SELF[0] + 16, y: SELF[1], team: C.friend },
            stormWisp(SELF[0] + 16, SELF[1], S, r4, { ang: 1.0, a: 0.4 }),
          ),
        ],
        air:
          disc(SELF[0] + 16 + u(12), SELF[1] + u(2), u(3), AIR.dim, 0.3) +
          disc(SELF[0] + 16 + u(18), SELF[1] - u(2), u(2), AIR.dim, 0.2),
      }),
    ],
    captions: [
      "cast: the wisp gathers behind the legs from a little dust and a pale snap at the feet · 200 ms",
      "on body, still: a calm storm wisp, dim violet #6a5f8a with a lit pale top, circling the legs on the feet ellipse",
      "moving: the wisp trails behind, longer, and tiny white sparks crackle off its head: the energy going out",
      "the end: the wisp thins to 0.4 alpha and drifts off as two dim puffs · 250 ms",
    ],
  });
}

// 4 Glimmering Mark -----------------------------------------------------------------
{
  const r1 = prng(41),
    r3 = prng(43);
  rows.push({
    name: "Glimmering Mark",
    elite: true,
    beats: [
      scene({
        seed: 401,
        ground: guide(FOE, ADJ),
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            glimmerSigil(FOE[0], FOE[1], S, 1),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe },
        ],
        air: V.sparks(FOE, 6, u(12), 0.7, r1, 0.8),
      }),
      scene({
        seed: 402,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            glimmerSigil(FOE[0], FOE[1], S, 0),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe },
        ],
      }),
      scene({
        seed: 403,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            glimmerSigil(FOE[0], FOE[1], S, 1),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.7 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.7 },
        ],
        air:
          V.bolt([FOE[0] + u(15), FOE[1] - u(13)], [NEAR_A[0] - u(4), NEAR_A[1] - u(4)], {
            w: u(0.8),
            jag: u(3),
            segs: 5,
            forks: 1,
            rnd: r3,
            a: 0.9,
          }) +
          V.bolt([FOE[0] + u(15), FOE[1] - u(13)], [NEAR_B[0] - u(4), NEAR_B[1] - u(6)], {
            w: u(0.8),
            jag: u(3),
            segs: 5,
            forks: 1,
            rnd: r3,
            a: 0.9,
          }) +
          V.crackle(NEAR_A, r3, 0.8, AIR.pale, 3) +
          V.crackle(NEAR_B, r3, 0.8, AIR.pale, 3),
      }),
      scene({
        seed: 404,
        actors: [
          wear({ x: FOE[0], y: FOE[1], team: C.foe }, glimmerSigil(FOE[0], FOE[1], S, 0, 0.4)),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.5 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.5 },
        ],
      }),
    ],
    captions: [
      "applied: the sigil snaps on bright in the right shoulder slot, the hex halo lands, sparks at the feet · 200 ms",
      "on body, still: a four-point glimmer, pale #e9e2ff in a thin violet ring, 8.5 u tall, dim between seconds",
      "a damage second: the sigil flickers white with four rays, and thin forks jump from it to the adjacent foes, who crackle",
      "the end: the halo goes, the sigil fades over 300 ms; no end impact, the last second's sparks are the last thing seen",
    ],
  });
}

// 5 Lightning Surge -----------------------------------------------------------------
{
  const r1 = prng(51),
    r2 = prng(52),
    r3 = prng(53),
    r4 = prng(54);
  rows.push({
    name: "Lightning Surge",
    elite: true,
    beats: [
      scene({
        seed: 501,
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            surgeStatic(FOE[0], FOE[1], S, r1, 0),
          ),
        ],
      }),
      scene({
        seed: 502,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            surgeStatic(FOE[0], FOE[1], S, r2, 0.4),
          ),
        ],
      }),
      scene({
        seed: 503,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            surgeStatic(FOE[0], FOE[1], S, r3, 1),
          ),
        ],
      }),
      scene({
        seed: 504,
        ground: crackRing(FOE, u(17), 0.8, 0.9, r4),
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, down: true, health: 0.3 },
            {
              under: "",
              over: V.crackedGlass([FOE[0], FOE[1] + u(6)], r4, 0.9),
            },
          ),
        ],
        air:
          V.skyBolt(FOE, { w: u(1.8), forks: 4, rnd: r4 }) +
          V.chestFlash(FOE, u(9), 1, r4) +
          V.sparks(FOE, 10, u(22), 0.8, r4),
      }),
    ],
    captions: [
      "applied (0 s): the hex halo lands and two dim #6a5f8a arcs crawl on the body, a faint violet glow inside it",
      "1.2 s: four arcs, pale ones among them, the glow a little up: the still at any moment shows how far along it is",
      "2.9 s: nine arcs, pale and glow, white sparkles at their tips, the glow at its peak: the countdown is the read",
      "the end: a heavy sky bolt, chest flash, the body down under cracked glass on a 17 u crack ring, sparks · 300 ms",
    ],
  });
}

// 6 Chilling Winds ------------------------------------------------------------------
{
  const r1 = prng(61);
  rows.push({
    name: "Chilling Winds",
    beats: [
      scene({
        seed: 601,
        ground: guide(FOE, ADJ) + coldSwirl(FOE, 0.8, r1),
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend, cast: 1 },
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            frostBreath(FOE[0], FOE[1], S, 0, 0.8),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.7 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.7 },
        ],
        air:
          disc(NEAR_A[0] - u(6), NEAR_A[1] - u(10), u(2.2), COLD, 0.6) +
          disc(NEAR_B[0] - u(6), NEAR_B[1] - u(10), u(2.2), COLD, 0.6),
      }),
      scene({
        seed: 602,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            frostBreath(FOE[0], FOE[1], S, 0),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.7 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.7 },
        ],
      }),
      scene({
        seed: 603,
        actors: [
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            frostBreath(FOE[0], FOE[1], S, 0.5),
          ),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.7 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.7 },
        ],
      }),
      scene({
        seed: 604,
        actors: [
          wear({ x: FOE[0], y: FOE[1], team: C.foe }, frostBreath(FOE[0], FOE[1], S, 0.75, 0.4)),
          { x: NEAR_A[0], y: NEAR_A[1], team: C.foe, health: 0.7 },
          { x: NEAR_B[0], y: NEAR_B[1], team: C.foe, health: 0.7 },
        ],
      }),
    ],
    captions: [
      "impact: cold-white #e4eef2 slivers sweep clockwise round the target at adjacent, an inner swirl, rimmed dust, a cold puff on each adjacent foe · 300 ms",
      "on body, still: frost breath, four cold puffs curling up and out from the left shoulder slot, the sigil's mirror",
      "later: the puffs ride a 1 s loop up the curl, growing and thinning; cool white, never a blue area",
      "the end: the halo goes and the breath thins to 0.4 and drifts off; no end impact",
    ],
  });
}

// 7 Glyph of Swiftness --------------------------------------------------------------
{
  const r1 = prng(71),
    r4 = prng(74);
  rows.push({
    name: "Glyph of Swiftness",
    beats: [
      scene({
        seed: 701,
        ground: feetSnap(SELF[0], SELF[1]),
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 1 },
            swiftGlyph(SELF[0], SELF[1], S, 0.2, 1, 0.3),
          ),
        ],
        air: V.gusts(SELF, [0.8, -0.5], 4, 0.5, r1, 0.6),
      }),
      scene({
        seed: 702,
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend },
            swiftGlyph(SELF[0], SELF[1], S, 0.2, 1, 0.3),
          ),
        ],
      }),
      scene({
        seed: 703,
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend },
            swiftGlyph(SELF[0], SELF[1], S, 1.4, 1, 1),
          ),
        ],
      }),
      scene({
        seed: 704,
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend },
            swiftGlyph(SELF[0], SELF[1], S, 2.2, 0.4, 1),
          ),
        ],
        air: V.gusts(SELF, [0.9, -0.3], 5, 0.7, r4, 0.5),
      }),
    ],
    captions: [
      "cast: the ring snaps on under the feet, a pale flash and a gust across · 200 ms",
      "on body, still (reduced motion): two pale rings on the feet ellipse, six white beads with short commas; the Fire glyph's pale twin",
      "spinning fast: the commas stretch to 0.7 rad behind each bead, one turn per 0.6 s; charges are not shown",
      "the end: the ring thins to 0.4 and breaks into gust slivers as the last spell goes out · 250 ms",
    ],
  });
}

// ---- row 8: bands, stacks, the crowd ----------------------------------------------

/** The band diagram at 3x: what the renderer already draws and where the Air marks go. */
const bandsPanel = () => {
  const Z = 3,
    x = 92,
    y = 142,
    r = BODY * Z;
  const rnd = prng(9);
  let s = "";
  const fe = feetEllipse(x, y, r);
  s += ellFill(fe.cx, fe.cy, fe.rx, fe.ry, AIR.pale, 0.16);
  s += ell(fe.cx, fe.cy, fe.rx, fe.ry, AIR.pale, 1, 0.8, ' stroke-dasharray="4 3"');
  // The two shoulder slots: sigil right, breath left.
  s += `<rect x="${f(x + 0.7 * r)}" y="${f(y - 1.35 * r)}" width="${f(0.75 * r)}" height="${f(0.8 * r)}" fill="${AIR.glow}" fill-opacity="0.2" stroke="${AIR.pale}" stroke-opacity="0.8" stroke-dasharray="4 3"/>`;
  s += `<rect x="${f(x - 1.45 * r)}" y="${f(y - 1.35 * r)}" width="${f(0.75 * r)}" height="${f(0.8 * r)}" fill="${COLD}" fill-opacity="0.15" stroke="${COLD}" stroke-opacity="0.8" stroke-dasharray="4 3"/>`;
  s += figure({ x, y, S: Z, team: C.foe, enchanted: true, hexed: true, cast: 0.6, rnd });
  // The body skin, Lightning Surge's band: r × 0.5 .. r + 1.
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1 * Z)}" fill="none" stroke="${AIR.dim}" stroke-width="1" stroke-opacity="0.9" stroke-dasharray="2 2"/>`;
  // The bodies' outer limit r+6 as a thin guide.
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 6 * Z)}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-opacity="0.6" stroke-dasharray="3 3"/>`;
  const bands = /** @type {[number, string, string][]} */ ([
    [y - r - 17 * Z, "cast bar r+15..19", C.ink],
    [y - r - 13 * Z, "hex halo floor r+13", VIOLET],
    [y - r - 10 * Z, "health bar r+8..12", C.ink],
    [y - r - 6 * Z, "outer limit r+6", C.ink],
    [y - r - 3.25 * Z, "brass ring r+3.25", BRASS],
    [y - 0.95 * r, "sigil slot, right, over", AIR.pale],
    [y - 0.3 * r, "body skin: static, over", AIR.dim],
    [fe.cy + fe.ry * 0.7, "feet ellipse: ribbons, wisp, glyph", AIR.pale],
  ]);
  const lx = x + r + 6 * Z + 14;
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
    x - r - 20,
    PH - 6,
    "breath slot, left, over: the sigil slot mirrored; ellipse 1.38 r × 0.8",
    8,
    C.inkDim,
  );
  return s;
};

/** A hexed foe carrying Glimmering Mark, Lightning Surge and Chilling Winds, at 3x. */
const foeStack = () => {
  const Z = 3,
    x = 125,
    y = 140;
  const rnd = prng(91);
  return figure(
    /** @type {Figure} */ ({
      ...wear(
        { x, y, team: C.foe, hexed: true, health: 0.45 },
        glimmerSigil(x, y, Z, 0.3),
        surgeStatic(x, y, Z, rnd, 0.7),
        frostBreath(x, y, Z, 0.3),
      ),
      S: Z,
      rnd,
    }),
  );
};

/** The caster with Gust, Storm Djinn's Haste and Glyph of Swiftness, moving east, at 2.4x so the ribbons fit. */
const casterStack = () => {
  const Z = 2.4,
    x = 140,
    y = 116;
  const rnd = prng(92);
  return figure(
    /** @type {Figure} */ ({
      ...wear(
        { x, y, team: C.friend, enchanted: true },
        swiftGlyph(x, y, Z, 0.6, 1, 1),
        ribbons(x, y, Z, rnd, { dir: 0, speed: 1, violet: true }),
        stormWisp(x, y, Z, rnd, { ang: 2.5, moving: 1 }),
      ),
      S: Z,
      rnd,
    }),
  );
};

/**
 * 4v4 at game zoom, every body marked, the bars at their real spacing. The
 * blues move east; one foe is at Lightning Surge's end if `surgeEnd`.
 */
const crowdPanel = (/** @type {number} */ seed, surgeEnd = false, rimmed = true) => {
  const rnd = prng(seed);
  /** @type {Actor[]} */
  const actors = [];
  const blue = /** @type {Pt[]} */ ([
    [44, 104],
    [102, 78],
    [70, 166],
    [128, 146],
  ]);
  const red = /** @type {Pt[]} */ ([
    [176, 96],
    [226, 72],
    [206, 166],
    [160, 200],
  ]);
  let ground = "",
    air = "";
  blue.forEach(([x, y], i) => {
    /** @type {Actor} */
    let a = { x, y, team: C.friend, enchanted: true };
    if (i === 0) a = wear(a, ribbons(x, y, S, rnd, { dir: 0, speed: 1 }));
    if (i === 1)
      a = wear(
        a,
        ribbons(x, y, S, rnd, { dir: 0, speed: 0.8, violet: true }),
        stormWisp(x, y, S, rnd, { ang: 2.6, moving: 1 }),
      );
    if (i === 2) {
      a = wear(a, swiftGlyph(x, y, S, 0.9, 1, 1), stormWisp(x, y, S, rnd, { ang: 0.5 }));
      a.cast = 0.4;
    }
    if (i === 3) {
      a = wear(a, swiftGlyph(x, y, S, 0.3, 1, 1));
      a.enchanted = false;
    }
    actors.push(a);
  });
  red.forEach(([x, y], i) => {
    /** @type {Actor} */
    let a = { x, y, team: C.foe, hexed: true };
    if (i === 0) a = wear(a, glimmerSigil(x, y, S, 1), frostBreath(x, y, S, 0.5));
    if (i === 1) a = wear(a, surgeStatic(x, y, S, rnd, 0.9));
    if (i === 2) {
      if (surgeEnd) {
        a.down = true;
        a.health = 0.3;
        a = wear(a, { under: "", over: V.crackedGlass([x, y + u(6)], rnd, 0.9) });
        ground += crackRing([x, y], u(17), 0.8, 0.9, rnd, rimmed);
        air +=
          V.skyBolt([x, y], { w: u(1.8), forks: 4, rnd }) + V.sparks([x, y], 8, u(20), 0.8, rnd);
      } else a = wear(a, glimmerSigil(x, y, S, 0), surgeStatic(x, y, S, rnd, 0.5));
    }
    if (i === 3) a = wear(a, frostBreath(x, y, S, 0.1));
    actors.push(a);
  });
  if (surgeEnd) {
    const b1 = blue[1] ?? [0, 0];
    ground += gustBurst(b1, ADJ, 0.7, rnd, 0.9, rimmed);
  }
  let s = ground;
  for (const a of actors.sort((p, q) => p.y - q.y)) s += figure({ ...a, S, rnd });
  return s + air;
};

// ---- row 9: dark floors -------------------------------------------------------------

/** The slice's dark marks alone, side by side: Gust's burst, two tumbles, the crack ring, the wisp, the cold swirl. */
const marks = (/** @type {Rnd} */ rnd, /** @type {boolean} */ rimmed) => {
  /** @type {Pt[]} */
  const at = [
    [58, 62],
    [150, 62],
    [216, 58],
    [50, 160],
    [128, 160],
    [204, 160],
  ];
  const a0 = at[0] ?? [0, 0],
    a1 = at[1] ?? a0,
    a2 = at[2] ?? a0,
    a3 = at[3] ?? a0,
    a4 = at[4] ?? a0,
    a5 = at[5] ?? a0;
  let s = gustBurst(a0, ADJ * 0.8, 0.8, rnd, 1, rimmed);
  s += tumble([a1[0] - u(10), a1[1] - u(4)], a1, rnd, 1, rimmed);
  s += tumble([a1[0] + u(26), a1[1] - u(10)], [a1[0] + u(38), a1[1] - u(4)], rnd, 1, rimmed);
  s += crackRing(a2, u(17), 0.8, 0.9, rnd, rimmed);
  let wisp = stormWisp(a3[0], a3[1], S, rnd, { ang: 0.5, moving: 1 });
  if (!rimmed) {
    const strip = (/** @type {string} */ t) =>
      t
        .replaceAll(`fill="${AIR.pale}"`, `fill="${AIR.dim}"`)
        .replaceAll(`fill="${WHITE}"`, `fill="${AIR.dim}"`);
    wisp = { under: strip(wisp.under), over: strip(wisp.over) };
  }
  s += wisp.under + wisp.over;
  s += ribbons(a4[0], a4[1], S, rnd, { dir: 0, speed: 1, violet: true }).under;
  s += coldSwirl(a5, 0.8, rnd, 1, rimmed);
  for (const [x, y] of at)
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(u(BODY))}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>`;
  return s;
};

// ---- the board -------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 48 + 12; // 48: three caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 2) * ROW_H + 24;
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
    "8. The bands, two stacks, and a crowd on the hall floor",
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string } | undefined]>} */
  const extras = [
    [
      bandsPanel(),
      "bands at 3x: feet ellipse under; sigil slot right and breath slot left, over; static on the body skin; nothing on the bars",
      undefined,
    ],
    [
      foeStack(),
      "hexed foe at 3x: Glimmering sigil right, Lightning Surge static on the skin at 2 s, Chilling Winds breath left",
      undefined,
    ],
    [
      casterStack(),
      "caster at 2.4x moving east: Glyph of Swiftness ring, Gust's violet-edged ribbons, Storm Djinn's wisp sparking",
      undefined,
    ],
    [
      crowdPanel(93),
      "4v4 at game zoom on the hall flagstone #3a3834, all seven marks, the blues moving east",
      HALL,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 901 + bi, floor)}</g>`;
  });
}
{
  const y = TOP + (rows.length + 1) * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    "9. Dark floors: the slice's dark marks on Training Ground grass and the hall flagstone",
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      marks(prng(1001), false),
      "Training Ground #353926, dark-only: Gust's dust, two tumbles, the Surge crack ring, a wisp without its lit top, the cold swirl's dust",
      TRAIN,
    ],
    [
      marks(prng(1001), true),
      "the same with the lit rim #a996dd on every puff and ring and the pale top on the wisp: all read; the ribbons and cold white need nothing",
      TRAIN,
    ],
    [
      marks(prng(1001), true),
      "the same on the hall flagstone #3a3834: the rim stays thin, the scorch ring stays darker than the floor",
      HALL,
    ],
    [
      crowdPanel(1002, true),
      "4v4 at game zoom on Training Ground: Lightning Surge ending on one foe while a Gust ring crosses the blues, three statuses on a body",
      TRAIN,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1001 + bi, floor)}</g>`;
  });
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5293 Air Magic enchantments, hexes and the glyph: onBody looks and their apply / end impacts, at 1.4 px per unit (bodies r 14, adjacent 40 u)",
    13,
    "#d8dde3",
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "core #ffffff, pale #e9e2ff, glow #a77bff, afterimage #6f55c4, static #6a5f8a, gust #dcd9e6, cold white #e4eef2, dust #6b6450 under a rim #a996dd; the brass ring and violet halo are the renderer's",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-air-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
