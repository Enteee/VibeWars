// Study (#5280, slice 2 of #5273): the nine Fire Magic ground areas and
// caster bursts, one row per skill, four beats per row. For the six pulse
// areas: it lands, a pulse, later (the peak or the end), aftermath. For the
// three instants: cast, the instant, impact, aftermath.
//
// Drawn at 1.4 px per unit, near the 1080p game zoom, so every area is at
// its real size against real bodies of ACTOR_RADIUS 14: adjacent 40 units,
// nearby 81. Every harmful area keeps the generic pool's dashed edge
// (ADR-0070); the pool itself is dimmed to what `poolShare` leaves.
//
// The fire vocabulary (licks, embers, soot, glows, spheres) is the strikes
// board's, from fire-study-vocab.mjs, so the two slices read as one family.
//
//   node scripts/assets/5273-fire-areas-study.mjs
//
// Writes docs/art/5273-fire-areas-study.png and prints its byte size.

import {
  C,
  blob,
  body,
  disc,
  f,
  line,
  panel,
  poly,
  prng,
  render,
  telegraph,
  text,
} from "./skill-signature-study-lib.mjs";
import { fireVocab } from "./fire-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const BODY = 14;
const WHITE = "#ffffff";
const SMOKE = "#3a332e";
const PALE = "#ffe890";
const { u, lick, licksAround, embers, soot, glow, sphereBurst, ringAt, rays, staff } = fireVocab(S);

const R_ADJ = u(40);
const R_NEAR = u(81);

// ---- area vocabulary -----------------------------------------------------------

/** The generic harmful pool at `share` of its alpha, and its dashed edge at full. */
const pool = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  share = 1,
) =>
  disc(cx, cy, R, C.pool, 0.28 * share) +
  ringAt(cx, cy, R, C.edge, S * 1.2, 0.7, ` stroke-dasharray="${f(9 * S)} ${f(6 * S)}"`);

/** A falling fleck of fire: a short streak with its hot head at the bottom. */
const fleck = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ len,
  a = 1,
) =>
  line(
    [
      [x + len * 0.12, y - len],
      [x, y],
    ],
    C.dangerDeep,
    u(1.3),
    0.7 * a,
  ) +
  disc(x, y, u(1.4), C.flameTip, a) +
  disc(x, y, u(0.7), WHITE, a);

/** A splash where a drop hits: a small six-point pop with a hot heart. */
const splash = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, a = 1) =>
  rays(x, y, r, 6, r * 0.22, a, C.dangerHot, C.flameTip) + disc(x, y, r * 0.3, WHITE, a);

/** A crack in the ground: three jagged segments out from (x, y) at `ang`, a hot seam at `heat`. */
const crack = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ ang,
  /** @type {number} */ len,
  /** @type {number} */ heat,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  /** @type {Pt[]} */
  const pts = [[x, y]];
  let px = x,
    py = y,
    an = ang;
  for (let i = 0; i < 3; i++) {
    an += (rnd() - 0.5) * 0.9;
    const seg = (len / 3) * (0.7 + rnd() * 0.6);
    px += Math.cos(an) * seg;
    py += Math.sin(an) * seg * 0.6;
    pts.push([px, py]);
  }
  return (
    line(pts, C.crack, u(3), 0.85 * a) +
    (heat > 0 ? line(pts, C.dangerDeep, u(1.8), 0.9 * heat * a) : "") +
    (heat > 0.5 ? line(pts, C.flameTip, u(0.8), (heat - 0.5) * 2 * a) : "")
  );
};

/** A coal: a dark nugget with a hot heart at `heat`, white-hot past 0.7. */
const coal = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ heat,
  /** @type {Rnd} */ rnd,
  a = 1,
) =>
  poly(blob(x, y, r, 5, 0.3, rnd), C.rockEdge, 0.95 * a) +
  disc(x, y, r * 0.6, C.dangerDeep, 0.9 * heat * a) +
  disc(x - r * 0.1, y - r * 0.1, r * 0.3, C.flameTip, heat * a) +
  (heat > 0.7 ? disc(x - r * 0.15, y - r * 0.15, r * 0.14, WHITE, (heat - 0.7) * 3 * a) : "");

/** Heat shimmer: short pale zigzag ticks standing in the air over (x, y) ± spread. */
const shimmer = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ spread,
  /** @type {number} */ n,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * spread;
    const px = x + Math.cos(ang) * d,
      py = y + Math.sin(ang) * d * 0.6 - u(4 + rnd() * 10);
    const h = u(5 + rnd() * 4);
    s += line(
      [
        [px, py],
        [px + u(1.2), py - h * 0.33],
        [px - u(1.2), py - h * 0.66],
        [px, py - h],
      ],
      PALE,
      u(0.7),
      (0.18 + rnd() * 0.18) * a,
    );
  }
  return s;
};

/**
 * A dragon-breath gout: a cone from the rim point at `from` (angle on the
 * circle) sweeping across the area, `len` long, nested base / hot / white,
 * licks curling at its front and smoke behind.
 */
const gout = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ from,
  /** @type {number} */ len,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  const ax = cx + Math.cos(from) * R,
    ay = cy + Math.sin(from) * R * 0.75;
  const dir = from + Math.PI;
  const dx = Math.cos(dir),
    dy = Math.sin(dir) * 0.75;
  const nx = -dy,
    ny = dx;
  /** @param {number} l @param {number} w */
  const wedge = (l, w) =>
    /** @type {Pt[]} */ ([
      [ax, ay],
      [ax + dx * l * 0.55 + nx * w * 0.7, ay + dy * l * 0.55 + ny * w * 0.7],
      [ax + dx * l + nx * w * 0.5, ay + dy * l + ny * w * 0.5],
      [ax + dx * l * 1.04, ay + dy * l * 1.04],
      [ax + dx * l - nx * w * 0.5, ay + dy * l - ny * w * 0.5],
      [ax + dx * l * 0.55 - nx * w * 0.7, ay + dy * l * 0.55 - ny * w * 0.7],
    ]);
  let s = "";
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    s += disc(
      ax + dx * len * (0.3 + 0.5 * t) + (rnd() - 0.5) * u(6),
      ay + dy * len * (0.3 + 0.5 * t) - u(6 + 8 * t),
      u(5 + 4 * t),
      SMOKE,
      0.35 * (1 - t * 0.5) * a,
    );
  }
  s += poly(wedge(len, u(34)), C.flameBase, 0.8 * a);
  s += poly(wedge(len * 0.88, u(22)), C.dangerDeep, 0.85 * a);
  s += poly(wedge(len * 0.7, u(11)), C.flameTip, 0.9 * a);
  s += poly(wedge(len * 0.45, u(4)), WHITE, 0.9 * a);
  for (let i = 0; i < 4; i++) {
    const k = (i - 1.5) * u(12);
    const fx = ax + dx * len * (0.82 + rnd() * 0.16) + nx * k,
      fy = ay + dy * len * (0.82 + rnd() * 0.16) + ny * k;
    s += lick(fx, fy, u(9 + rnd() * 6), u(3), 0.9 * a);
  }
  return s;
};

/** Smoke lingering where a gout went: puffs along its line, fading. */
const smokeAlong = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ from,
  /** @type {number} */ n,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  const dir = from + Math.PI;
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = -0.6 + (i / n) * 1.4;
    s += disc(
      cx + Math.cos(dir) * R * t + (rnd() - 0.5) * u(8),
      cy + Math.sin(dir) * R * t * 0.75 - u(4 + rnd() * 12),
      u(5 + rnd() * 5),
      SMOKE,
      (0.2 + rnd() * 0.2) * a,
    );
  }
  return s;
};

/** Soot streaked in the gout's direction: three thin blobs along it. */
const sootStreak = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ from,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  const dir = from + Math.PI;
  let s = "";
  for (let i = 0; i < 3; i++) {
    const t = -0.5 + i * 0.5;
    s += soot(cx + Math.cos(dir) * R * t, cy + Math.sin(dir) * R * t * 0.75, R * 0.3, a, rnd);
  }
  return s;
};

/** The heat dome: a faint pale fill that brightens to its rim, and the rim itself. */
const dome = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ R, a = 1) =>
  disc(cx, cy, R, PALE, 0.06 * a) +
  ringAt(cx, cy, R * 0.9, C.dangerDeep, R * 0.2, 0.12 * a) +
  ringAt(cx, cy, R * 0.97, C.dangerDeep, u(4), 0.35 * a) +
  ringAt(cx, cy, R * 0.985, C.dangerHot, u(1.8), 0.7 * a) +
  ringAt(cx, cy, R * 0.985, PALE, u(0.6), 0.6 * a);

/** A splat of liquid fire: a molten blob with a hot heart and drips running down. */
const splat = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ drip,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  let s = poly(blob(x, y, r, 9, 0.3, rnd), C.flameBase, 0.9 * a);
  s += poly(blob(x, y, r * 0.62, 7, 0.3, rnd), C.dangerHot, 0.95 * a);
  s += disc(x - r * 0.15, y - r * 0.15, r * 0.25, WHITE, a);
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * r * 0.55 + (rnd() - 0.5) * r * 0.2;
    const len = drip * (0.5 + rnd() * 0.5);
    s += line(
      [
        [x + dx, y + r * 0.4],
        [x + dx, y + r * 0.4 + len],
      ],
      C.flameBase,
      u(1.6),
      0.85 * a,
    );
    s += disc(x + dx, y + r * 0.4 + len, u(1.6), C.dangerHot, a);
  }
  return s;
};

/** A cooling puddle: soot with molten seams and a hot heart that is going out. */
const puddle = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ heat,
  /** @type {Rnd} */ rnd,
) =>
  poly(blob(x, y, r, 10, 0.25, rnd), C.scorch, 0.5) +
  poly(blob(x, y, r * 0.55, 7, 0.3, rnd), C.flameBase, 0.7 * heat) +
  disc(x, y, r * 0.22, C.dangerHot, heat);

/** Lava drops in the air on arcs out from (cx, cy): the geyser. */
const geyserDrops = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ reach,
  /** @type {number} */ height,
  /** @type {number} */ n,
  /** @type {Rnd} */ rnd,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rnd() * 0.5;
    const t = 0.25 + rnd() * 0.7;
    const d = reach * t;
    const lift = Math.sin(t * Math.PI) * height;
    const px = cx + Math.cos(ang) * d,
      py = cy + Math.sin(ang) * d * 0.55 - lift;
    const r = u(1.6 + rnd() * 1.4);
    s += disc(px - Math.cos(ang) * u(3), py + u(1), r * 0.7, C.flameBase, 0.5);
    s += disc(px, py, r, C.dangerHot, 0.95) + disc(px, py, r * 0.4, WHITE, 0.9);
  }
  return s;
};

/** Lava beads welling at (x, y): a molten blob with a white point. */
const bead = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, a = 1) =>
  disc(x, y, r * 1.25, C.flameBase, 0.8 * a) +
  disc(x, y, r, C.dangerHot, 0.95 * a) +
  disc(x - r * 0.2, y - r * 0.2, r * 0.35, WHITE, a);

/** A ring of coals filling a disc of radius R: `n` nuggets, hearts at `heat`. */
const coalBed = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ R,
  /** @type {number} */ heat,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  let s = "";
  for (let i = 0; i < 30; i++) {
    const ang = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R * 0.86;
    const h = heat * (0.55 + rnd() * 0.45) * (i % 3 === 0 ? 1.15 : 1);
    s += coal(
      cx + Math.cos(ang) * d,
      cy + Math.sin(ang) * d,
      u(2.6 + rnd() * 1.8),
      Math.min(1, h),
      rnd,
      a,
    );
  }
  return s;
};

// ---- the scene -----------------------------------------------------------------

/**
 * One panel's scene: ground art, then bodies, then air art, so nothing in
 * the ground pass covers a body and only particles cross one.
 * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], burning?: Pt[], seed: number }} o
 */
const scene = (o) => {
  const rnd = prng(o.seed);
  let s = o.ground ?? "";
  for (const b of o.burning ?? [])
    s += licksAround(b[0], b[1] + u(BODY) * 0.5, u(BODY) * 0.9, 6, u(7), rnd);
  s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
  for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
  s += o.air ?? "";
  return s;
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

// Target-anchored areas: the caster at the left, the area centre-right.
const CASTER = /** @type {Pt} */ ([46, 152]);
const ADJ = /** @type {Pt} */ ([162, 112]);
const ADJ_FOES = /** @type {Pt[]} */ ([
  [148, 124],
  [184, 96],
]);
const NEAR = /** @type {Pt} */ ([152, 112]);
const NEAR_FOES = /** @type {Pt[]} */ ([
  [128, 120],
  [178, 92],
  [168, 146],
]);
// Caster-anchored: the caster at the centre.
const MID = /** @type {Pt} */ ([125, 118]);

/** @type {Row[]} */
const rows = [];

// 1 Fire Storm --------------------------------------------------------------------
{
  const [cx, cy] = ADJ,
    R = R_ADJ;
  const flecks = (/** @type {number} */ n, /** @type {number} */ seed, a = 1, high = false) => {
    const rnd = prng(seed);
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * R * 0.85;
      const lift = high ? u(40 + rnd() * 30) : u(rnd() * 60);
      s += fleck(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.7 - lift, u(8 + rnd() * 6), a);
    }
    return s;
  };
  const splashes = (/** @type {number} */ n, /** @type {number} */ seed) => {
    const rnd = prng(seed);
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * R * 0.8;
      s += splash(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, u(3 + rnd() * 2.5), 0.9);
    }
    return s;
  };
  const r1 = prng(11),
    r3 = prng(13),
    r4 = prng(14);
  rows.push({
    name: "Fire Storm",
    beats: [
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 101,
        ground:
          telegraph(cx, cy, R, 1) + pool(cx, cy, R, 0.8) + disc(cx, cy, R * 0.7, C.fireLight, 0.15),
        air:
          flecks(6, 1, 0.8, true) +
          staff(CASTER[0], CASTER[1]).art +
          glow(CASTER[0] + u(14), CASTER[1] - u(20), u(7)),
      }),
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 102,
        ground:
          pool(cx, cy, R, 0.5) +
          disc(cx, cy, R * 0.9, C.dangerHot, 0.22) +
          splashes(9, 2) +
          soot(cx, cy, R * 0.3, 0.5, r1),
        air: flecks(22, 3) + embers(cx, cy, 6, R * 0.6, u(14), r1),
      }),
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 103,
        ground:
          pool(cx, cy, R, 0.4) +
          disc(cx, cy, R * 0.75, C.fireLight, 0.18) +
          soot(cx, cy, R * 0.75, 0.9, r3) +
          splashes(3, 5),
        air: flecks(14, 6),
      }),
      scene({
        casterAt: CASTER,
        foes: [ADJ_FOES[1]],
        seed: 104,
        ground:
          soot(cx, cy, R * 0.85, 1, r4) +
          embers(cx, cy, 7, R * 0.8, u(2), r4) +
          disc(cx - R * 0.3, cy - u(12), u(8), SMOKE, 0.25) +
          disc(cx + R * 0.2, cy - u(20), u(10), SMOKE, 0.2),
        air: "",
      }),
    ],
    captions: [
      "lands: telegraph, first flecks fall from high",
      "pulse: a rain-burst, splashes where drops hit",
      "7 s in: steady column, scorch built to 0.75 R",
      "aftermath: soot 0.85 R, ember spots, smoke, 2 s",
    ],
  });
}

// 2 Lava Font --------------------------------------------------------------------
{
  const [cx, cy] = MID,
    R = R_ADJ;
  const foes = /** @type {Pt[]} */ ([
    [172, 94],
    [82, 146],
  ]);
  const cracks = (/** @type {number} */ heat, /** @type {number} */ seed, len = R * 0.9, a = 1) => {
    const rnd = prng(seed);
    let s = "";
    for (let i = 0; i < 6; i++) {
      s += crack(cx, cy + u(6), (i / 6) * Math.PI * 2 + 0.4, len, heat, rnd, a);
    }
    return s;
  };
  const beads = (/** @type {number} */ seed, /** @type {number} */ k) => {
    const rnd = prng(seed);
    let s = "";
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.4;
      const d = R * (0.55 + rnd() * 0.3);
      s += bead(
        cx + Math.cos(ang) * d,
        cy + u(6) + Math.sin(ang) * d * 0.6,
        u(4 + rnd() * 2.5) * k,
      );
    }
    return s;
  };
  const r2 = prng(22),
    r4 = prng(24);
  rows.push({
    name: "Lava Font",
    beats: [
      scene({
        casterAt: MID,
        foes,
        seed: 201,
        ground:
          pool(cx, cy, R, 0.7) +
          disc(cx, cy + u(6), R * 0.38, C.dangerDeep, 0.35) +
          cracks(0.7, 1, R * 0.6) +
          glow(cx, cy + u(6), u(9), 0.7),
        air: "",
      }),
      scene({
        casterAt: MID,
        foes,
        seed: 202,
        ground:
          pool(cx, cy, R, 0.4) +
          cracks(1, 1) +
          disc(cx, cy + u(6), R * 0.5, C.dangerHot, 0.3) +
          glow(cx, cy + u(6), u(14)),
        air:
          geyserDrops(cx, cy + u(6), R * 0.95, u(34), 12, r2) +
          lick(cx, cy - u(2), u(26), u(6), 0.9),
      }),
      scene({
        casterAt: MID,
        foes,
        seed: 203,
        ground:
          pool(cx, cy, R, 0.6) +
          disc(cx, cy + u(6), R * 0.38, C.dangerDeep, 0.4) +
          cracks(0.9, 1) +
          beads(3, 1) +
          glow(cx, cy + u(6), u(8), 0.6),
        air: embers(cx, cy, 5, R * 0.6, u(10), prng(33)),
      }),
      scene({
        casterAt: MID,
        foes: [foes[0]],
        seed: 204,
        ground: soot(cx, cy, R * 0.95, 1.2, r4) + cracks(0.45, 1, R * 0.8, 0.9) + beads(3, 0.6),
        air: "",
      }),
    ],
    captions: [
      "lands: cracks open round the caster, a glow",
      "pulse: geyser, 12 drops arc out, light shake",
      "between pulses: lava wells at the crack ends",
      "aftermath: black crust, orange seams cool, 2 s",
    ],
  });
}

// 3 Bed of Coals -------------------------------------------------------------------
{
  const [cx, cy] = ADJ,
    R = R_ADJ;
  const r2 = prng(32),
    r3 = prng(33);
  rows.push({
    name: "Bed of Coals",
    beats: [
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 301,
        ground:
          pool(cx, cy, R, 0.3) +
          disc(cx, cy, R * 0.9, C.fireLight, 0.1) +
          coalBed(cx, cy, R, 0.45, prng(1)),
        air: shimmer(cx, cy, R * 0.6, 4, prng(2), 0.6),
      }),
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 302,
        ground:
          pool(cx, cy, R, 0.3) +
          disc(cx, cy, R * 0.9, C.dangerDeep, 0.22) +
          coalBed(cx, cy, R, 1, prng(1)),
        air: shimmer(cx, cy, R * 0.7, 9, prng(3)) + embers(cx, cy, 6, R * 0.6, u(16), r2),
      }),
      scene({
        casterAt: CASTER,
        foes: [ADJ_FOES[0]],
        burning: [ADJ_FOES[0]],
        seed: 303,
        ground:
          pool(cx, cy, R, 0.3) +
          disc(cx, cy, R * 0.9, C.fireLight, 0.14) +
          coalBed(cx, cy, R, 0.7, prng(1)),
        air: shimmer(cx, cy, R * 0.6, 6, prng(4), 0.8) + embers(cx, cy, 4, R * 0.5, u(12), r3),
      }),
      scene({
        casterAt: CASTER,
        foes: [ADJ_FOES[1]],
        seed: 304,
        ground: soot(cx, cy, R * 0.8, 0.8, prng(5)) + coalBed(cx, cy, R, 0.12, prng(1), 0.8),
        air: "",
      }),
    ],
    captions: [
      "lands: a flat bed of coals, dull, shimmer above",
      "pulse: the coals breathe white-hot, embers rise",
      "a foe knocked down on it burns; coals warm",
      "aftermath: coals go dark, 4 ember spots, 2 s",
    ],
  });
}

// 4 Breath of Fire -----------------------------------------------------------------
{
  const [cx, cy] = ADJ,
    R = R_ADJ;
  const W = Math.PI * 1.05; // from the west-south-west
  const SOUTH = Math.PI * 0.5;
  rows.push({
    name: "Breath of Fire",
    beats: [
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 401,
        ground:
          telegraph(cx, cy, R, 1) + pool(cx, cy, R, 0.8) + disc(cx, cy, R * 0.5, C.fireLight, 0.12),
        air: staff(CASTER[0], CASTER[1]).art + glow(CASTER[0] + u(14), CASTER[1] - u(20), u(8)),
      }),
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 402,
        ground:
          pool(cx, cy, R, 0.4) +
          disc(cx, cy, R * 0.8, C.dangerHot, 0.18) +
          gout(cx, cy, R, W, R * 1.9, prng(1)),
        air: embers(cx + R * 0.3, cy, 5, R * 0.5, u(12), prng(2)),
      }),
      scene({
        casterAt: CASTER,
        foes: ADJ_FOES,
        seed: 403,
        ground:
          pool(cx, cy, R, 0.4) +
          sootStreak(cx, cy, R, W, prng(3), 0.7) +
          smokeAlong(cx, cy, R, W, 5, prng(4), 0.6) +
          disc(cx, cy, R * 0.8, C.dangerHot, 0.18) +
          gout(cx, cy, R, SOUTH, R * 1.9, prng(5)),
        air: embers(cx, cy, 5, R * 0.5, u(12), prng(6)),
      }),
      scene({
        casterAt: CASTER,
        foes: [ADJ_FOES[1]],
        seed: 404,
        ground: sootStreak(cx, cy, R, W, prng(7)) + sootStreak(cx, cy, R, SOUTH, prng(8)),
        air:
          smokeAlong(cx, cy, R, W, 4, prng(9), 0.8) +
          smokeAlong(cx, cy, R, SOUTH, 4, prng(10), 0.8),
      }),
    ],
    captions: [
      "lands: telegraph and pool, the staff tip breathes",
      "pulse: a gout sweeps in from a seeded side, 0.5 s",
      "next pulse: another side; the last one's smoke",
      "aftermath: smoke drifts up, soot streaks, 2 s",
    ],
  });
}

// 5 Searing Heat -------------------------------------------------------------------
{
  const [cx, cy] = NEAR,
    R = R_NEAR;
  const r3 = prng(53),
    r4 = prng(54);
  rows.push({
    name: "Searing Heat",
    beats: [
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        seed: 501,
        ground: pool(cx, cy, R, 0.4) + dome(cx, cy, R),
        air: shimmer(cx, cy, R * 0.85, 14, prng(1)),
      }),
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        seed: 502,
        ground:
          pool(cx, cy, R, 0.4) +
          dome(cx, cy, R) +
          disc(cx, cy, R, PALE, 0.3) +
          ringAt(cx, cy, R * 0.985, WHITE, u(2.4), 0.9),
        air: shimmer(cx, cy, R * 0.85, 14, prng(1), 1.6),
      }),
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        burning: NEAR_FOES,
        seed: 503,
        ground:
          pool(cx, cy, R, 0.4) +
          ringAt(cx, cy, R * 0.6, C.dangerDeep, u(5), 0.35) +
          ringAt(cx, cy, R * 0.42, C.dangerHot, u(3), 0.7) +
          ringAt(cx, cy, R * 0.42, PALE, u(1), 0.7) +
          disc(cx, cy, R * 0.4, C.dangerDeep, 0.35) +
          licksAround(cx, cy, R * 0.3, 10, u(18), r3) +
          sphereBurst(cx, cy, u(14), 1, false) +
          soot(cx, cy, R * 0.35, 0.6, r3),
        air: embers(cx, cy, 14, R * 0.5, u(24), r3),
      }),
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        burning: NEAR_FOES,
        seed: 504,
        ground: soot(cx, cy, R * 0.5, 1, r4) + embers(cx, cy, 5, R * 0.4, u(2), r4),
        air: "",
      }),
    ],
    captions: [
      "lands: a heat dome, bright rim, shimmer across it",
      "pulse: a white-hot flash across the dome, 150 ms",
      "5 s: the dome collapses into a burst; foes burn",
      "aftermath: soot 0.5 R; every foe burns, 2 s",
    ],
  });
}

// 6 Savannah Heat (elite) -------------------------------------------------------------
{
  const [cx, cy] = NEAR,
    R = R_NEAR;
  const blaze = (/** @type {number} */ pulse, /** @type {Rnd} */ rnd) => {
    let s = pool(cx, cy, R, 0.5 - pulse * 0.06);
    s += disc(cx, cy, R * 0.95, C.fireLight, 0.05 + pulse * 0.07);
    if (pulse >= 4) s += soot(cx, cy, R * 0.55, 0.6, rnd);
    s += licksAround(cx, cy, R * 0.97, 22, u(5 + pulse * 2.2), rnd);
    if (pulse >= 2) s += licksAround(cx, cy, R * 0.64, 14, u(4 + pulse * 3), rnd);
    if (pulse >= 4) s += licksAround(cx, cy, R * 0.32, 8, u(10 + pulse * 2.5), rnd);
    if (pulse >= 5) {
      s += lick(cx, cy + u(4), u(28), u(7), 0.95);
      s += lick(cx, cy + u(4), u(17), u(3), 0.9);
      s += disc(cx, cy - u(3), u(3), WHITE, 0.9);
    }
    return s;
  };
  rows.push({
    name: "Savannah Heat",
    elite: true,
    beats: [
      scene({ casterAt: CASTER, foes: NEAR_FOES, seed: 601, ground: blaze(1, prng(1)), air: "" }),
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        seed: 602,
        ground: blaze(3, prng(3)),
        air: embers(cx, cy, 6, R * 0.8, u(14), prng(13)),
      }),
      scene({
        casterAt: CASTER,
        foes: NEAR_FOES,
        seed: 603,
        ground: blaze(5, prng(5)),
        air: embers(cx, cy, 18, R * 0.9, u(26), prng(15)),
      }),
      scene({
        casterAt: CASTER,
        foes: [NEAR_FOES[1]],
        seed: 604,
        ground:
          soot(cx, cy, R * 0.95, 1.1, prng(6)) +
          licksAround(cx, cy, R * 0.97, 12, u(3), prng(7), 0.6) +
          embers(cx, cy, 10, R * 0.9, u(2), prng(8)),
        air: embers(cx, cy, 5, R * 0.7, u(20), prng(9)),
      }),
    ],
    captions: [
      "pulse 1: a ring of small flames at the edge",
      "pulse 3: taller, a second ring further in",
      "pulse 5: the whole area ablaze, white-cored",
      "aftermath: soot across it, dying edge, 2 s",
    ],
  });
}

// 7 Inferno ------------------------------------------------------------------------
{
  const [cx, cy] = MID,
    R = R_ADJ;
  const foes = /** @type {Pt[]} */ ([
    [170, 98],
    [90, 144],
  ]);
  const feet = cy + u(8);
  rows.push({
    name: "Inferno",
    beats: [
      scene({
        casterAt: MID,
        foes,
        seed: 701,
        ground: glow(cx, feet, u(11), 0.8) + ringAt(cx, feet, R * 0.45, C.dangerDeep, u(2), 0.3),
        air: shimmer(cx, feet, R * 0.3, 4, prng(1), 0.7),
      }),
      scene({
        casterAt: MID,
        foes,
        seed: 702,
        ground:
          disc(cx, feet, R * 0.55, C.dangerHot, 0.25) +
          ringAt(cx, feet, R * 0.55, C.flameBase, u(6), 0.8) +
          ringAt(cx, feet, R * 0.55, C.dangerHot, u(3), 0.9) +
          licksAround(cx, feet, R * 0.55, 10, u(8), prng(2)),
        air: "",
      }),
      scene({
        casterAt: MID,
        foes,
        seed: 703,
        ground:
          disc(cx, feet, R, C.fireLight, 0.1) +
          ringAt(cx, feet, R, C.flameBase, u(7), 0.85) +
          ringAt(cx, feet, R, C.dangerHot, u(3), 0.95) +
          ringAt(cx, feet, R, PALE, u(1), 0.8) +
          licksAround(cx, feet, R, 18, u(14), prng(3)),
        air: embers(cx, feet, 10, R * 1.2, u(10), prng(4)),
      }),
      scene({
        casterAt: MID,
        foes: [foes[0]],
        seed: 704,
        ground:
          ringAt(cx, feet, R, C.scorch, u(8), 0.35) +
          ringAt(cx, feet, R * 0.95, C.scorch, u(4), 0.25),
        air: embers(cx, feet, 8, R, u(22), prng(5)),
      }),
    ],
    captions: [
      "cast: heat at the feet, a faint ring, shimmer",
      "0.15 s: a ring of fire bursts out from the feet",
      "0.35 s: a wall of licks at the adjacent edge",
      "aftermath: soot ring 8 u wide, embers, 1.5 s",
    ],
  });
}

// 8 Flame Burst --------------------------------------------------------------------
{
  const [cx, cy] = /** @type {Pt} */ ([125, 116]),
    R = R_NEAR;
  const foes = /** @type {Pt[]} */ ([
    [192, 94],
    [74, 152],
    [164, 152],
  ]);
  rows.push({
    name: "Flame Burst",
    beats: [
      scene({
        casterAt: [cx, cy],
        foes,
        seed: 801,
        ground: glow(cx, cy + u(8), u(14), 0.7),
        air: disc(cx, cy - u(4), u(7), C.dangerHot, 0.55) + disc(cx, cy - u(4), u(3), WHITE, 0.9),
      }),
      scene({
        casterAt: [cx, cy],
        foes,
        seed: 802,
        ground: sphereBurst(cx, cy, R * 0.45, 1, false),
        air: "",
      }),
      scene({
        casterAt: [cx, cy],
        foes,
        seed: 803,
        ground: sphereBurst(cx, cy, R, 1, true),
        air: embers(cx, cy, 18, R * 1.25, u(10), prng(3)),
      }),
      scene({
        casterAt: [cx, cy],
        foes: [foes[0]],
        seed: 804,
        ground:
          soot(cx, cy + u(6), R * 0.5, 1, prng(4)) +
          disc(cx - u(10), cy - u(14), u(9), SMOKE, 0.25) +
          disc(cx + u(14), cy - u(24), u(11), SMOKE, 0.2),
        air: embers(cx, cy, 10, R * 0.6, u(30), prng(5)),
      }),
    ],
    captions: [
      "cast: a glow at the chest and at the feet",
      "0.15 s: a lit sphere blooms from the body, 0.45 R",
      "0.4 s: the sphere at R 81, shock ring, embers",
      "aftermath: soot 0.5 R, embers rise, smoke, 1.5 s",
    ],
  });
}

// 9 Liquid Flame -------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([62, 138]),
    t = /** @type {Pt} */ ([168, 104]),
    o = /** @type {Pt} */ ([212, 146]);
  const { tip, art: staffArt } = staff(c[0], c[1]);
  const chest = /** @type {Pt} */ ([t[0], t[1] - u(6)]);
  const droplets = (/** @type {Rnd} */ rnd) => {
    let s = "";
    for (let i = 0; i < 5; i++) {
      const k = 0.25 + i * 0.15 + rnd() * 0.05;
      const px = chest[0] + (o[0] - chest[0]) * k,
        py = chest[1] + (o[1] - chest[1]) * k - Math.sin(k * Math.PI) * u(16);
      s += disc(px - u(2), py + u(1), u(1.4), C.flameBase, 0.6);
      s += disc(px, py, u(2), C.dangerHot, 0.95) + disc(px, py, u(0.8), WHITE, 0.9);
    }
    return s;
  };
  rows.push({
    name: "Liquid Flame",
    beats: [
      scene({
        casterAt: c,
        foes: [t, o],
        seed: 901,
        air:
          staffArt +
          glow(tip[0], tip[1], u(8)) +
          disc(tip[0] + u(2), tip[1] + u(9), u(1.6), C.dangerHot, 0.9) +
          disc(tip[0] - u(1), tip[1] + u(15), u(1.3), C.dangerHot, 0.8) +
          disc(tip[0] + u(3), tip[1] + u(20), u(1), C.flameBase, 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t, o],
        seed: 902,
        air: splat(chest[0], chest[1], u(8), u(16), prng(2)),
      }),
      scene({
        casterAt: c,
        foes: [t, o],
        seed: 903,
        air:
          splat(chest[0], chest[1], u(7), u(18), prng(2), 0.8) +
          droplets(prng(3)) +
          splat(o[0], o[1] - u(5), u(4.5), u(8), prng(4)),
      }),
      scene({
        casterAt: c,
        foes: [t, o],
        seed: 904,
        ground:
          puddle(t[0], t[1] + u(12), u(11), 0.6, prng(5)) +
          puddle(o[0], o[1] + u(12), u(7), 0.5, prng(6)),
        air: "",
      }),
    ],
    captions: [
      "cast: the tip glows, three drips fall from it",
      "the instant: a splat at the chest, drips run down",
      "splash hit: droplets fly to each splashed foe",
      "aftermath: puddles at their feet cool, 1 s",
    ],
  });
}

// ---- board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 34 + 12; // 34: two caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + rows.length * ROW_H + 24;
const HEADS = ["cast / it lands", "a pulse / the instant", "later / the peak", "aftermath"];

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

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5280 Fire Magic ground areas and caster bursts: signature study, 1.4 px/unit, caster (friend) and foes at real size",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "sun from the north-west · fire #ff8a3d #ffd23d #ffe890 · base #d8401a · soot #140e0a · smoke #3a332e · adjacent 40 u, nearby 81 u · bodies 14 u · the dashed edge is the generic pool's and stays",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-fire-areas-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
