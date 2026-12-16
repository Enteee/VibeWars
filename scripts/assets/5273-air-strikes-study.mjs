// Study (#5287, slice 4 of #5273): the twelve Air Magic strikes and
// projectiles, one row per skill, four beats per row: cast (the hand
// beat), travel or the instant it happens, impact, aftermath (or the
// bonus / reduced-motion beat where the card asks for one). A thirteenth
// row puts the dark ground marks on the two darkest shipped floors.
//
// Drawn at 1.4 px per unit, near the 1080p game zoom, with the caster
// (friend ring, left) and the target (foe ring, right) at 79 units, so
// every bolt is at its real size against real bodies. Bodies are
// ACTOR_RADIUS 14. Adjacent is 40 units.
//
// Air family language (#5273): pale violet-white. A bolt is a jagged
// polyline, white core under a pale band under a violet glow, with two
// or three short side forks; it is instant (≤ 0.1 s), then an afterimage
// (0.2 s). Wind is gust streaks, never lightning. Red and blue are never
// large, and the violet stays a hand's width from the friend blue.
//
//   node scripts/assets/5273-air-strikes-study.mjs
//
// Writes docs/art/5273-air-strikes-study.png and prints its byte size.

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
  text,
} from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const u = (/** @type {number} */ n) => n * S;
const BODY = 14;
const HEAD = u(18);
const TAU = Math.PI * 2;
/** Lightning Hammer's crack ring: wide enough to show past the body it breaks under. */
const HAMMER_R = 20 * S;

// The Air palette. `glow` is the style guide's magic violet; `pale` is the
// family's own tone, a violet-white; `deep` is what a bolt fades to.
const AIR = {
  core: "#ffffff",
  pale: "#e9e2ff",
  glow: "#a77bff",
  deep: "#6f55c4",
  dim: "#6a5f8a",
  gust: "#dcd9e6",
  dust: "#6b6450",
  scorch: "#17131f",
  rim: "#a996dd",
};

// The two darkest shipped floors: Training Ground's grass (sampled from the
// #5289 stills) and the hall flagstone (GOTHIC_GRADE mock, #5283 study).
const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };

// ---- geometry ------------------------------------------------------------------

/** @param {Pt} a @param {Pt} b @param {number} t @param {number} [lift] */
const along = (a, b, t, lift = 0) =>
  /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - lift]);

/** Unit direction a → b. @param {Pt} a @param {Pt} b */
const dir = (a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  return /** @type {Pt} */ ([dx / l, dy / l]);
};

/** The caster's hand: on the body rim toward the target, a touch high. @param {Pt} c @param {Pt} t */
const hand = (c, t) => {
  const d = dir(c, t);
  return /** @type {Pt} */ ([c[0] + d[0] * u(13), c[1] + d[1] * u(13) - u(3)]);
};

/** The head point of a body: where sky bolts and head bursts land. @param {Pt} b */
const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

/** Where a sky bolt enters the panel over `b`: above the top edge, a little east. @param {Pt} b @param {number} [lean] */
const sky = (b, lean = 12) => /** @type {Pt} */ ([b[0] + u(lean), -u(6)]);

/** The feet: the south rim of the body. @param {Pt} b */
const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.7]);

// ---- the bolt --------------------------------------------------------------------

/**
 * A jagged polyline a → b, `segs` segments, each interior vertex pushed
 * sideways by up to `jag` px (less near the ends). This is what the
 * renderer's `lightningPath(seed, from, to, jag)` returns; endpoints are
 * exactly `a` and `b`.
 * @param {Pt} a @param {Pt} b @param {number} jag @param {Rnd} rnd @param {number} [segs]
 */
const jagged = (a, b, jag, rnd, segs = 7) => {
  /** @type {Pt[]} */
  const pts = [a];
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len,
    ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rnd() - 0.5) * 2 * jag * Math.sqrt(Math.sin(Math.PI * t));
    pts.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
  }
  pts.push(b);
  return pts;
};

/**
 * The bolt: violet glow under a pale band under a white core, with short
 * side forks off interior vertices. `w` is the core width in px. With
 * `after` it is the afterimage: no core, violet only, dimmer.
 * @param {Pt} a @param {Pt} b
 * @param {{ jag?: number, w?: number, a?: number, forks?: number, rnd?: Rnd, segs?: number, after?: boolean, forkLen?: number }} [o]
 */
const bolt = (a, b, o = {}) => {
  const jag = o.jag ?? u(6);
  const w = o.w ?? u(1.2);
  const alpha = o.a ?? 1;
  const rnd = o.rnd ?? prng(1);
  const pts = jagged(a, b, jag, rnd, o.segs ?? 7);
  const forks = o.forks ?? 3;
  const forkLen = o.forkLen ?? 9;
  let forkArt = "";
  for (let i = 0; i < forks; i++) {
    const k = 1 + Math.floor(rnd() * (pts.length - 2));
    const p = pts[k] ?? a,
      q = pts[k + 1] ?? b;
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + (rnd() < 0.5 ? 1 : -1) * (0.7 + rnd() * 0.5);
    const L = u(forkLen * (0.6 + rnd() * 0.8));
    /** @type {Pt} */
    const e = [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L];
    const fp = jagged(p, e, jag * 0.35, rnd, 3);
    forkArt += o.after
      ? line(fp, AIR.deep, w * 0.8, 0.4 * alpha)
      : line(fp, AIR.glow, w * 1.8, 0.45 * alpha) + line(fp, AIR.pale, w * 0.7, 0.85 * alpha);
  }
  if (o.after) {
    return (
      line(pts, AIR.glow, w * 2.4, 0.22 * alpha) +
      line(pts, AIR.deep, w * 1.0, 0.55 * alpha) +
      forkArt
    );
  }
  return (
    line(pts, AIR.glow, w * 3.4, 0.3 * alpha) +
    line(pts, AIR.pale, w * 1.8, 0.75 * alpha) +
    line(pts, AIR.core, w, 0.95 * alpha) +
    forkArt
  );
};

/**
 * A bolt from the sky onto a body's head; `lean` is how far east of the head it enters, units.
 * @param {Pt} b @param {NonNullable<Parameters<typeof bolt>[2]> & { lean?: number }} [o]
 */
const skyBolt = (b, o = {}) => {
  const { lean, ...rest } = o;
  return bolt(sky(b, lean), head(b), { jag: u(7), segs: 8, ...rest });
};

// ---- the small language ------------------------------------------------------

/** The chest flash: a small white heart in a pale disc in a violet halo, six thin rays. Body-sized at most. */
const chestFlash = (
  /** @type {Pt} */ b,
  /** @type {number} */ R,
  /** @type {number} */ a = 1,
  /** @type {Rnd} */ rnd = prng(3),
) => {
  const [x, y] = [b[0], b[1] - u(4)];
  let s = disc(x, y, R * 1.7, AIR.glow, 0.28 * a) + disc(x, y, R, AIR.pale, 0.7 * a);
  s += disc(x, y, R * 0.5, AIR.core, 0.95 * a);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + rnd() * 0.4;
    const L = R * (1.5 + rnd() * 0.9);
    s += line(
      [
        [x + Math.cos(ang) * R * 0.6, y + Math.sin(ang) * R * 0.6],
        [x + Math.cos(ang) * L, y + Math.sin(ang) * L],
      ],
      AIR.pale,
      u(0.8),
      0.8 * a,
    );
  }
  return s;
};

/** Sparks scattering at the feet: white-violet dots with a short outward tail, `t` 0 … 1 is how far they have got. */
const sparks = (
  /** @type {Pt} */ b,
  /** @type {number} */ n,
  /** @type {number} */ reach,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  const [fx, fy] = feet(b);
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = Math.PI * 0.15 + (i / n) * Math.PI * 0.7 + rnd() * 0.3;
    const r = reach * (0.5 + rnd() * 0.5) * t;
    const px = fx + Math.cos(ang) * r,
      py = fy + Math.sin(ang) * r * 0.55;
    s += line(
      [
        [px - Math.cos(ang) * u(3), py - Math.sin(ang) * u(3) * 0.55],
        [px, py],
      ],
      AIR.glow,
      u(0.9),
      0.6 * a,
    );
    s += disc(px, py, u(0.9), i % 3 ? AIR.pale : AIR.core, 0.95 * a);
  }
  return s;
};

/** Crackle on a body: three or four tiny jagged arcs on its rim. */
const crackle = (
  /** @type {Pt} */ b,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
  /** @type {string} */ colour = AIR.pale,
  /** @type {number} */ n = 4,
) => {
  const r = u(BODY) * 1.08;
  let s = "";
  for (let i = 0; i < n; i++) {
    const a0 = rnd() * TAU,
      a1 = a0 + 0.5 + rnd() * 0.4;
    /** @type {Pt} */
    const p = [b[0] + Math.cos(a0) * r, b[1] + Math.sin(a0) * r];
    /** @type {Pt} */
    const q = [b[0] + Math.cos(a1) * r, b[1] + Math.sin(a1) * r];
    const pts = jagged(p, q, u(2.2), rnd, 4);
    s += line(pts, AIR.glow, u(1.8), 0.35 * a) + line(pts, colour, u(0.8), 0.9 * a);
  }
  return s;
};

/** A ring of sparks flattening outward at radius R: a thin pale ring and twelve sparks with outward tails. */
const sparkRing = (
  /** @type {Pt} */ b,
  /** @type {number} */ R,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
) => {
  const [x, y] = feet(b);
  let s = `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R)}" ry="${f(R * 0.55)}" fill="none" stroke="${AIR.pale}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.75 * a)}"/>`;
  s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R * 0.8)}" ry="${f(R * 0.44)}" fill="${AIR.glow}" fill-opacity="${f(0.12 * a)}"/>`;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU + rnd() * 0.3;
    const px = x + Math.cos(ang) * R,
      py = y + Math.sin(ang) * R * 0.55;
    s += line(
      [
        [px, py],
        [px + Math.cos(ang) * u(4), py + Math.sin(ang) * u(4) * 0.55],
      ],
      AIR.pale,
      u(0.9),
      0.85 * a,
    );
    s += disc(px, py, u(0.9), AIR.core, 0.9 * a);
  }
  return s;
};

/**
 * A dark ground mark that still reads on a dark floor: a scorch blob with a
 * lit violet rim (the #5289 rule), and `cracks` radial cracks, each dark
 * with a pale seam. `glow` 0 … 1 is how fresh it is.
 */
const airScorch = (
  /** @type {Pt} */ b,
  /** @type {number} */ R,
  /** @type {number} */ glow,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ cracks = 5,
) => {
  const [x, y] = feet(b);
  const outer = blob(x, y, R, 18, 0.12, rnd).map(
    ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
  );
  let s = poly(outer, AIR.scorch, 0.55 * a);
  s += poly(
    blob(x, y, R * 0.55, 14, 0.14, rnd).map(
      ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
    ),
    AIR.scorch,
    0.45 * a,
  );
  s += line([...outer, outer[0] ?? [x, y]], AIR.rim, u(0.8), (0.3 + 0.4 * glow) * a);
  for (let i = 0; i < cracks; i++) {
    const ang = (i / cracks) * TAU + rnd() * 0.5;
    /** @type {Pt} */
    const e = [x + Math.cos(ang) * R * 1.35, y + Math.sin(ang) * R * 0.8];
    const pts = jagged([x, y], e, u(2), rnd, 3);
    s +=
      line(pts, AIR.scorch, u(1.1), 0.8 * a) + line(pts, AIR.rim, u(0.5), (0.35 + 0.5 * glow) * a);
  }
  return s;
};

/** Gust streaks: long thin tapered slivers of pale air sweeping in direction `d` across `at`. */
const gusts = (
  /** @type {Pt} */ at,
  /** @type {Pt} */ d,
  /** @type {number} */ n,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  const nx = -d[1],
    ny = d[0];
  let s = "";
  for (let i = 0; i < n; i++) {
    const lat = (i / (n - 1) - 0.5) * u(40) + (rnd() - 0.5) * u(6);
    const len = u(26 + rnd() * 26);
    const w = u(1 + rnd() * 1.6);
    const shift = (t - 0.5) * u(50) + (rnd() - 0.5) * u(16);
    const cx = at[0] + nx * lat + d[0] * shift,
      cy = at[1] + ny * lat * 0.7 + d[1] * shift;
    /** @type {Pt} */
    const tail = [cx - d[0] * len, cy - d[1] * len];
    /** @type {Pt} */
    const tip = [cx + d[0] * len * 0.35, cy + d[1] * len * 0.35];
    s += poly(
      [tail, [cx + nx * w, cy + ny * w], tip, [cx - nx * w, cy - ny * w]],
      i % 3 ? AIR.gust : AIR.pale,
      (0.28 + rnd() * 0.22) * a,
    );
  }
  return s;
};

/** Dust kicked up at the feet: floor-coloured puffs. */
const dust = (
  /** @type {Pt} */ b,
  /** @type {number} */ n,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  const [x, y] = feet(b);
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = Math.PI * (0.1 + rnd() * 0.8);
    const r = u(6 + rnd() * 16) * t;
    const px = x + Math.cos(ang) * r,
      py = y + Math.sin(ang) * r * 0.5 - u(3) * t;
    s += disc(
      px,
      py,
      u(2 + rnd() * 2.5) * (0.6 + 0.4 * t),
      i % 2 ? AIR.dust : C.floorLight,
      0.5 * a * (1 - 0.5 * t),
    );
  }
  return s;
};

/** The crackling sphere: violet halo, pale body, white heart, arcs on its skin and two lashes out. */
const orb = (/** @type {Pt} */ p, /** @type {number} */ r, /** @type {Rnd} */ rnd) => {
  let s = disc(p[0], p[1], r * 2.1, AIR.glow, 0.22) + disc(p[0], p[1], r * 1.35, AIR.glow, 0.4);
  s += disc(p[0], p[1], r, AIR.pale, 0.85) + disc(p[0], p[1], r * 0.5, AIR.core, 0.95);
  for (let i = 0; i < 4; i++) {
    const a0 = rnd() * TAU,
      a1 = a0 + 0.7 + rnd() * 0.5;
    /** @type {Pt} */
    const q0 = [p[0] + Math.cos(a0) * r * 0.95, p[1] + Math.sin(a0) * r * 0.95];
    /** @type {Pt} */
    const q1 = [p[0] + Math.cos(a1) * r * 0.95, p[1] + Math.sin(a1) * r * 0.95];
    s += line(jagged(q0, q1, u(1.6), rnd, 4), AIR.core, u(0.7), 0.9);
  }
  for (let i = 0; i < 2; i++) {
    const ang = rnd() * TAU;
    /** @type {Pt} */
    const q0 = [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r];
    /** @type {Pt} */
    const q1 = [
      p[0] + Math.cos(ang) * (r + u(10 + rnd() * 8)),
      p[1] + Math.sin(ang) * (r + u(10 + rnd() * 8)),
    ];
    s += bolt(q0, q1, { jag: u(3), w: u(0.8), forks: 1, forkLen: 4, rnd, segs: 4 });
  }
  return s;
};

/** The hand fizzing with current: a pale glint and three tiny bolts off it. */
const handFizz = (
  /** @type {Pt} */ h,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
  /** @type {number} */ size = 1,
) => {
  let s =
    disc(h[0], h[1], u(5) * size, AIR.glow, 0.3 * a) +
    disc(h[0], h[1], u(2.2) * size, AIR.pale, 0.9 * a);
  s += disc(h[0], h[1], u(1) * size, AIR.core, 0.95 * a);
  for (let i = 0; i < 3; i++) {
    const ang = rnd() * TAU;
    const L = u(4 + rnd() * 4) * size;
    /** @type {Pt} */
    const e = [h[0] + Math.cos(ang) * L, h[1] + Math.sin(ang) * L];
    s += bolt(h, e, { jag: u(1.5), w: u(0.7), forks: 0, rnd, segs: 3, a });
  }
  return s;
};

/** Sickly-dim static clinging to a body: short dim zigzags over its lower half, drooping. */
const staticCling = (
  /** @type {Pt} */ b,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a,
  /** @type {number} */ sag = 0,
) => {
  const r = u(BODY);
  let s = disc(b[0], b[1] + r * 0.3 * sag, r * 1.15, AIR.dim, 0.18 * a);
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * (0.05 + rnd() * 0.9) * (sag ? 1 : 2) + (sag ? 0 : -Math.PI);
    const rr = r * (0.5 + rnd() * 0.6);
    /** @type {Pt} */
    const p = [b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr * 0.8];
    /** @type {Pt} */
    const q = [p[0] + (rnd() - 0.5) * u(5), p[1] + u(3 + 5 * sag + rnd() * 3)];
    s += line(jagged(p, q, u(1.4), rnd, 3), AIR.dim, u(0.9), 0.85 * a);
  }
  return s;
};

/** Cracked glass over a body: light cracks from a chest point, with two partial rings linking them. */
const crackedGlass = (/** @type {Pt} */ b, /** @type {Rnd} */ rnd, /** @type {number} */ a) => {
  const r = u(BODY);
  /** @type {Pt} */
  const o = [b[0] + u(2), b[1] - u(3)];
  let s = disc(o[0], o[1], u(2), AIR.core, 0.9 * a);
  /** @type {Pt[]} */
  const ends = [];
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * TAU + rnd() * 0.5;
    const L = r * (0.75 + rnd() * 0.5);
    /** @type {Pt} */
    const mid = [
      o[0] + Math.cos(ang) * L * 0.5 + (rnd() - 0.5) * u(3),
      o[1] + Math.sin(ang) * L * 0.5 + (rnd() - 0.5) * u(3),
    ];
    /** @type {Pt} */
    const e = [o[0] + Math.cos(ang) * L, o[1] + Math.sin(ang) * L];
    ends.push(mid);
    s += line([o, mid, e], AIR.pale, u(0.9), 0.9 * a) + line([o, mid, e], AIR.glow, u(2), 0.25 * a);
  }
  for (let i = 0; i < 5; i++) {
    const p = ends[i] ?? o,
      q = ends[i + 1] ?? o;
    s += line(
      [p, [(p[0] + q[0]) / 2 + (rnd() - 0.5) * u(2), (p[1] + q[1]) / 2 + (rnd() - 0.5) * u(2)], q],
      AIR.pale,
      u(0.6),
      0.6 * a,
    );
  }
  return s;
};

/** The javelin of light: a straight shaft, `len` px long, ending at `tip`, with current rippling along it. */
const javelin = (
  /** @type {Pt} */ tip,
  /** @type {Pt} */ d,
  /** @type {number} */ len,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  /** @type {Pt} */
  const tail = [tip[0] - d[0] * len, tip[1] - d[1] * len];
  const nx = -d[1],
    ny = d[0];
  let s =
    line([tail, tip], AIR.glow, u(4.5), 0.3 * a) + line([tail, tip], AIR.pale, u(2.2), 0.8 * a);
  s += line([tail, tip], AIR.core, u(0.9), 0.95 * a);
  s += poly(
    [
      [tip[0] + d[0] * u(5), tip[1] + d[1] * u(5)],
      [tip[0] + nx * u(2), tip[1] + ny * u(2)],
      [tip[0] - nx * u(2), tip[1] - ny * u(2)],
    ],
    AIR.core,
    0.95 * a,
  );
  const ripple = jagged(
    [tail[0] + nx * u(2), tail[1] + ny * u(2)],
    [tip[0] + nx * u(2), tip[1] + ny * u(2)],
    u(2.2),
    rnd,
    10,
  );
  s += line(ripple, AIR.pale, u(0.6), 0.85 * a);
  return s;
};

/** A spent bolt's mark on a body: a brief pale afterglow on the chest. */
const chestGlow = (/** @type {Pt} */ b, /** @type {number} */ a) =>
  disc(b[0], b[1] - u(4), u(7), AIR.glow, 0.3 * a) +
  disc(b[0], b[1] - u(4), u(3.5), AIR.pale, 0.6 * a);

/** The blinding flare: the family's brightest and smallest frame, a white disc at the head with radiating rays. */
const flare = (
  /** @type {Pt} */ b,
  /** @type {number} */ k,
  /** @type {Rnd} */ rnd,
  /** @type {boolean} */ still = false,
) => {
  const [x, y] = head(b);
  const R = u(BODY) * (still ? 0.8 : 1);
  let s =
    disc(x, y, R * 1.9 * k, AIR.glow, 0.25) +
    disc(x, y, R * 1.25 * k, AIR.pale, still ? 0.55 : 0.8 * k);
  s += disc(x, y, R * 0.7 * k, AIR.core, still ? 0.7 : 0.97);
  if (still) return s + disc(x, y, R * 2.6, AIR.glow, 0.12);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU + rnd() * 0.2;
    const L = R * (2 + rnd() * 1.6) * k;
    s += line(
      [
        [x + Math.cos(ang) * R * 0.9 * k, y + Math.sin(ang) * R * 0.9 * k],
        [x + Math.cos(ang) * L, y + Math.sin(ang) * L],
      ],
      i % 2 ? AIR.pale : AIR.core,
      u(i % 2 ? 0.8 : 1.3),
      0.9 * k,
    );
  }
  return s;
};

/** Sparks trailing a shot: dots thinning back from `p` against direction `d`. */
const sparkTail = (
  /** @type {Pt} */ p,
  /** @type {Pt} */ d,
  /** @type {number} */ len,
  /** @type {Rnd} */ rnd,
) => {
  let s = "";
  for (let i = 0; i < 9; i++) {
    const t = rnd();
    const lat = (rnd() - 0.5) * u(5) * t;
    s += disc(
      p[0] - d[0] * len * t - d[1] * lat,
      p[1] - d[1] * len * t + d[0] * lat,
      u(0.7 + (1 - t) * 0.8),
      t < 0.4 ? AIR.core : AIR.pale,
      0.9 - 0.7 * t,
    );
  }
  return s;
};

// ---- the scene -----------------------------------------------------------------

/**
 * One panel's scene: ground art, then bodies, then air art, so nothing in
 * the ground pass covers a body and only particle-sized things cross one.
 * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], seed: number, down?: Pt[] }} o
 */
const scene = (o) => {
  let s = o.ground ?? "";
  s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
  for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
  for (const d of o.down ?? []) {
    // The knocked-down foe: the renderer lays the figure flat; here a flattened ring where it fell.
    s += `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${C.foe}" stroke-width="${f(u(2))}"/>`;
  }
  s += o.air ?? "";
  return s;
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const SHOT = dir(CASTER, TARGET);

/** @type {Row[]} */
const rows = [];

// 1 Lightning Orb --------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.55, u(8));
  rows.push({
    name: "Lightning Orb",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 101,
        air: handFizz(h, prng(11)) + orb([h[0] + u(4), h[1] - u(2)], u(3), prng(12)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 102,
        air: sparkTail(mid, SHOT, u(18), prng(13)) + orb(mid, u(5), prng(14)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 103,
        ground: sparks(t, 7, u(16), 0.6, prng(15)),
        air:
          chestFlash(t, u(6), 1, prng(16)) +
          [0, 1, 2, 3, 4, 5, 6]
            .map((i) => {
              const ang = (i / 7) * TAU + 0.3;
              return bolt(
                [t[0], t[1] - u(4)],
                [
                  t[0] + Math.cos(ang) * u(14 + (i % 2) * 6),
                  t[1] - u(4) + Math.sin(ang) * u(14 + (i % 2) * 6),
                ],
                { jag: u(2.5), w: u(0.9), forks: 1, forkLen: 4, rnd: prng(20 + i), segs: 4 },
              );
            })
            .join(""),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        ground: sparks(t, 7, u(22), 1, prng(15), 0.5) + airScorch(t, u(7), 0.6, 0.6, prng(17), 4),
        air: chestGlow(t, 0.6) + crackle(t, prng(18), 0.6, AIR.glow, 3),
      }),
    ],
    captions: [
      "cast: the hand fizzes and a 3 u sphere gathers at it · 350 ms",
      "travel: a 5 u crackling sphere, arcs on its skin, two lashes, a spark tail · the flight",
      "impact: starburst of seven short forks off the chest flash, sparks at the feet · 120 ms",
      "aftermath: chest glow and rim crackle fading, a 7 u scorch with a lit rim · 300 ms",
    ],
  });
}

// 2 Shock Arrow ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const p = along(c, t, 0.7, u(6));
  const back = along(t, c, 0.45, u(14));
  rows.push({
    name: "Shock Arrow",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 201,
        air:
          handFizz(h, prng(21), 1, 0.8) +
          line([h, [h[0] + SHOT[0] * u(9), h[1] + SHOT[1] * u(9)]], AIR.core, u(0.9), 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 202,
        air:
          sparkTail(p, SHOT, u(26), prng(22)) +
          line([[p[0] - SHOT[0] * u(34), p[1] - SHOT[1] * u(34)], p], AIR.glow, u(2.6), 0.35) +
          line([[p[0] - SHOT[0] * u(30), p[1] - SHOT[1] * u(30)], p], AIR.pale, u(1.3), 0.8) +
          line([[p[0] - SHOT[0] * u(22), p[1] - SHOT[1] * u(22)], p], AIR.core, u(0.7), 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 203,
        ground: sparks(t, 4, u(10), 0.6, prng(23)),
        air:
          chestFlash(t, u(3.5), 1, prng(24)) +
          [0, 1, 2, 3]
            .map((i) => {
              const ang = (i / 4) * TAU + 0.6;
              return line(
                [
                  [t[0], t[1] - u(4)],
                  [t[0] + Math.cos(ang) * u(11), t[1] - u(4) + Math.sin(ang) * u(11)],
                ],
                AIR.core,
                u(1.1),
                0.95,
              );
            })
            .join(""),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 204,
        air:
          chestGlow(t, 0.4) +
          sparkTail(back, dir(t, c), u(14), prng(25)) +
          disc(back[0], back[1], u(3), AIR.glow, 0.5) +
          disc(back[0], back[1], u(1.6), AIR.pale, 0.95) +
          disc(back[0], back[1], u(0.8), AIR.core, 1),
      }),
    ],
    captions: [
      "cast: a smaller fizz and a 9 u white needle lined up on the target · 250 ms",
      "travel: a thin white streak 22 u long in a 30 u pale tail, sparks behind · the flight, swift",
      "impact: a sharp four-point spark, 11 u, a few sparks at the feet · 80 ms",
      "energy returned: a 1.6 u violet-white mote flies back to the caster, trailing sparks · 400 ms",
    ],
  });
}

// 3 Lightning Javelin --------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const p = along(c, t, 0.6, u(8));
  rows.push({
    name: "Lightning Javelin",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 301,
        air:
          javelin([h[0] + SHOT[0] * u(14), h[1] + SHOT[1] * u(14)], SHOT, u(22), prng(31), 0.85) +
          handFizz(h, prng(32), 0.8, 0.8),
      }),
      scene({ casterAt: c, foes: [t], seed: 302, air: javelin(p, SHOT, u(44), prng(33)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 303,
        ground: sparkRing(t, u(16), 0.9, prng(34)),
        air:
          javelin([t[0] + u(1), t[1] - u(2)], SHOT, u(30), prng(35), 0.9) +
          chestFlash(t, u(5), 1, prng(36)) +
          crackle(t, prng(37), 1, AIR.core, 3),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 304,
        ground: sparkRing(t, u(24), 0.35, prng(38)) + airScorch(t, u(5), 0.4, 0.5, prng(39), 3),
        air:
          line(
            [
              [t[0] - SHOT[0] * u(20), t[1] - u(2) - SHOT[1] * u(20)],
              [t[0] + u(1), t[1] - u(2)],
            ],
            AIR.deep,
            u(1.6),
            0.5,
          ) + chestGlow(t, 0.5),
      }),
    ],
    captions: [
      "cast: the javelin forms off the hand, 22 u, already rippling · 300 ms",
      "travel: a 44 u straight shaft of light, white core, current rippling down its side · the flight",
      "impact: it pins the body: a crack of flash on the chest, a bright 16 u ring at the feet · 120 ms",
      "aftermath: the ring runs out to 24 u and fades, the shaft is a violet afterimage · 250 ms",
    ],
  });
}

// 4 Lightning Bolt -----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const p = along(c, t, 0.62, u(6));
  const ft = feet(t);
  rows.push({
    name: "Lightning Bolt",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 401,
        air: handFizz(h, prng(41), 1, 1.1) + crackle(c, prng(42), 0.5, AIR.pale, 2),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 402,
        air:
          bolt([h[0] + SHOT[0] * u(4), h[1] + SHOT[1] * u(4)], p, {
            jag: u(7),
            w: u(1.4),
            forks: 4,
            forkLen: 10,
            rnd: prng(43),
            segs: 8,
          }) + disc(p[0], p[1], u(2.5), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 403,
        ground:
          [0, 1, 2, 3, 4]
            .map((i) => {
              const ang = Math.PI * (0.05 + i * 0.22) + 0.1;
              /** @type {Pt} */
              const e = [
                ft[0] + Math.cos(ang) * u(16 + (i % 2) * 8),
                ft[1] + Math.sin(ang) * u(16 + (i % 2) * 8) * 0.6,
              ];
              return bolt(ft, e, {
                jag: u(3),
                w: u(0.9),
                forks: 1,
                forkLen: 5,
                rnd: prng(50 + i),
                segs: 4,
              });
            })
            .join("") + sparks(t, 5, u(12), 0.7, prng(44)),
        air:
          bolt([t[0] - SHOT[0] * u(40), t[1] - u(4) - SHOT[1] * u(40)], [t[0], t[1] - u(4)], {
            jag: u(6),
            w: u(1.4),
            forks: 3,
            rnd: prng(45),
          }) + chestFlash(t, u(5), 1, prng(46)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 404,
        ground:
          [0, 1, 2, 3, 4]
            .map((i) => {
              const ang = Math.PI * (0.05 + i * 0.22) + 0.1;
              /** @type {Pt} */
              const e = [
                ft[0] + Math.cos(ang) * u(16 + (i % 2) * 8),
                ft[1] + Math.sin(ang) * u(16 + (i % 2) * 8) * 0.6,
              ];
              const pts = jagged(ft, e, u(3), prng(50 + i), 4);
              return line(pts, AIR.scorch, u(1.4), 0.6) + line(pts, AIR.rim, u(0.6), 0.5);
            })
            .join("") + airScorch(t, u(4), 0.5, 0.6, prng(47), 0),
        air: chestGlow(t, 0.5),
      }),
    ],
    captions: [
      "cast: a bigger fizz, the caster's own rim crackles once · 350 ms",
      "travel: a forked bolt writhes along the flight path, re-jittered each frame, a white head · the flight",
      "impact: the bolt lands on the chest and branches into the ground, five ground forks 16 to 24 u · 100 ms",
      "aftermath: the ground forks stay as dark cracks with pale seams, a 4 u scorch · 300 ms",
    ],
  });
}

// 5 Lightning Strike ---------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Lightning Strike",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 501, air: handFizz([h[0], h[1] - u(6)], prng(51)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 502,
        air: skyBolt(t, { rnd: prng(52) }) + disc(t[0], t[1] - HEAD, u(3), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 503,
        ground: sparks(t, 6, u(14), 0.6, prng(53)),
        air:
          skyBolt(t, { rnd: prng(52), after: true, a: 0.9 }) +
          chestFlash(t, u(5), 1, prng(54)) +
          crackle(t, prng(55), 1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 504,
        ground: sparks(t, 6, u(20), 1, prng(53), 0.4) + airScorch(t, u(6), 0.5, 0.6, prng(56), 4),
        air: skyBolt(t, { rnd: prng(52), after: true, a: 0.35 }) + chestGlow(t, 0.4),
      }),
    ],
    captions: [
      "cast: the hand lifts and fizzes, nothing over the target yet · 300 ms",
      "the instant: a bolt from the top of the view onto the head, 7 u jag, three forks · ≤ 100 ms",
      "impact: the bolt is already an afterimage; white chest flash 5 u, rim crackle, sparks at the feet · 150 ms",
      "aftermath: afterimage gone by 200 ms, a 6 u scorch with a lit violet rim · reduced motion: one still bolt frame",
    ],
  });
}

// 6 Lightning Hammer ---------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Lightning Hammer",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 601,
        air:
          handFizz([h[0], h[1] - u(6)], prng(61), 1, 1.3) +
          handFizz([h[0] - u(6), h[1] - u(2)], prng(62), 0.7, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 602,
        air:
          skyBolt(t, { rnd: prng(63), w: u(2.4), jag: u(5), forks: 4, forkLen: 12, lean: 6 }) +
          disc(t[0], t[1] - HEAD, u(5), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 603,
        ground: airScorch(t, HAMMER_R, 1, 0.7, prng(64), 6) + sparks(t, 9, u(20), 0.6, prng(65)),
        air:
          skyBolt(t, { rnd: prng(63), w: u(2.4), jag: u(5), after: true, a: 0.9 }) +
          chestFlash(t, u(8), 1, prng(66)) +
          crackle(t, prng(67), 1, AIR.core, 5),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 604,
        ground:
          airScorch(t, HAMMER_R, 0.4, 0.8, prng(64), 6) + sparks(t, 9, u(26), 1, prng(65), 0.35),
        air: chestGlow(t, 0.5),
      }),
    ],
    captions: [
      "cast: two fizzes, the hand held longer · 500 ms",
      "the instant: a thick bolt, 2.4 u core, falling slower, four forks · 150 ms",
      "impact: a deeper flash, 8 u, five rim arcs, a 20 u crack ring breaking at the feet · 200 ms",
      "aftermath: the crack ring stays, dark with lit seams; sparks die · 400 ms",
    ],
  });
}

// 7 Enervating Charge --------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Enervating Charge",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 701,
        air:
          handFizz([h[0], h[1] - u(5)], prng(71), 1, 1) +
          disc(h[0], h[1] - u(5), u(7), AIR.dim, 0.35),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 702,
        air:
          skyBolt(t, { rnd: prng(72), lean: 10 }) + disc(t[0], t[1] - HEAD, u(3), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 703,
        ground: sparks(t, 5, u(12), 0.6, prng(73)),
        air:
          skyBolt(t, { rnd: prng(72), lean: 10, after: true, a: 0.8 }) +
          chestFlash(t, u(4.5), 1, prng(74)) +
          staticCling(t, prng(75), 1, 0),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 704,
        ground: airScorch(t, u(5), 0.3, 0.5, prng(76), 3),
        air: staticCling(t, prng(77), 0.8, 1),
      }),
    ],
    captions: [
      "cast: the fizz with a dim violet haze round it, the Weakness tell · 350 ms",
      "the instant: the shared bolt · ≤ 100 ms",
      "impact: flash, and sickly-dim violet static breaks out over the body · 150 ms",
      "aftermath: the static clings 600 ms and droops down the body as it sags, then fades · dim #6a5f8a, never bright",
    ],
  });
}

// 8 Mind Shock (elite) -------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Mind Shock",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 801,
        air:
          handFizz([h[0], h[1] - u(6)], prng(81), 1, 1.2) +
          disc(c[0] - u(4), c[1] - u(10), u(2), AIR.core, 0.95) +
          disc(c[0] - u(4), c[1] - u(10), u(4), AIR.pale, 0.4),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 802,
        air:
          skyBolt(t, { rnd: prng(82), lean: 14 }) + disc(t[0], t[1] - HEAD, u(3.5), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 803,
        ground: sparks(t, 6, u(14), 0.6, prng(83)),
        air:
          skyBolt(t, { rnd: prng(82), lean: 14, after: true, a: 0.9 }) +
          chestFlash(t, u(5), 1, prng(84)) +
          crackle(t, prng(85), 1),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 804,
        ground: sparkRing(t, u(26), 0.9, prng(86)) + airScorch(t, u(7), 0.8, 0.6, prng(87), 5),
        air:
          skyBolt(t, { rnd: prng(88), lean: 18, after: true, a: 0.8 }) +
          skyBolt(t, { rnd: prng(89), lean: -4, after: true, a: 0.8 }) +
          chestFlash([t[0], t[1] + u(4)], u(7), 1, prng(90)),
      }),
    ],
    captions: [
      "cast: the fizz plus a 2 u energy glint at the caster's brow · 450 ms",
      "the instant: a bolt to the head · ≤ 100 ms",
      "impact (base, one damage event): the shared chest flash and crackle · 150 ms",
      "bonus (two events): a twin bolt and a 7 u blast; a 26 u spark ring flattens outward as the foe goes down · 250 ms",
    ],
  });
}

// 9 Blinding Flash -----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Blinding Flash",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 901,
        air:
          disc(h[0], h[1] - u(4), u(6), AIR.pale, 0.5) +
          disc(h[0], h[1] - u(4), u(3), AIR.core, 0.95),
      }),
      scene({ casterAt: c, foes: [t], seed: 902, air: flare(t, 1, prng(92)) }),
      scene({ casterAt: c, foes: [t], seed: 903, air: flare(t, 0.55, prng(92)) }),
      scene({ casterAt: c, foes: [t], seed: 904, air: flare(t, 1, prng(92), true) }),
    ],
    captions: [
      "cast: no fizz; the hand simply brightens to white, 3 u · 300 ms",
      "the instant: no bolt. A white flare at the head, 14 u disc, twelve rays to 50 u: the family's brightest frame, and body-sized · 80 ms",
      "fading: rays shorten, the disc dims to pale · gone by 200 ms, nothing on the ground",
      "reduced motion: a soft static glow at the head, 11 u, no rays, no change between frames · the Blind cue itself is out of scope",
    ],
  });
}

// 10 Gale ------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const wind = SHOT;
  rows.push({
    name: "Gale",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1001,
        air: gusts([h[0] + u(8), h[1] - u(4)], wind, 4, 0.2, prng(1001), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1002,
        air: gusts(along(c, t, 0.55, u(6)), wind, 8, 0.5, prng(1002)),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1003,
        ground: dust(t, 9, 0.5, prng(1003)),
        air: gusts([t[0] + u(10), t[1]], wind, 8, 0.75, prng(1004)),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1004,
        ground: dust(t, 9, 1, prng(1003), 0.7),
        air: gusts([t[0] + u(30), t[1] - u(6)], wind, 4, 1, prng(1005), 0.4),
      }),
    ],
    captions: [
      "cast: four pale gust streaks start off the hand, no lightning anywhere in this row · 300 ms",
      "the instant: eight streaks 26 to 52 u long sweep from the caster's side across the view · 250 ms",
      "impact: the streaks pass over the body and it goes down; dust kicks up at the feet · 200 ms",
      "aftermath: the last streaks leave east, dust settles over 500 ms · streaks #dcd9e6 at 0.3 to 0.5 alpha",
    ],
  });
}

// 11 Shock (touch) -------------------------------------------------------------------
{
  const t = TARGET;
  const c = /** @type {Pt} */ ([t[0] - u(30), t[1] + u(9)]);
  const h = hand(c, t);
  rows.push({
    name: "Shock",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1101,
        air:
          handFizz(h, prng(1101), 1, 1.2) +
          handFizz([h[0] + u(3), h[1] + u(3)], prng(1102), 0.6, 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1102,
        air:
          bolt(h, [t[0] - u(6), t[1] - u(2)], {
            jag: u(3),
            w: u(2),
            forks: 3,
            forkLen: 7,
            rnd: prng(1103),
            segs: 5,
          }) + handFizz(h, prng(1104), 1, 1.4),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1103,
        ground: sparkRing(t, u(18), 0.9, prng(1105)) + sparks(t, 5, u(10), 0.5, prng(1106)),
        air:
          bolt(h, [t[0] - u(6), t[1] - u(2)], {
            jag: u(3),
            w: u(2),
            forks: 3,
            forkLen: 7,
            rnd: prng(1103),
            segs: 5,
            after: true,
            a: 0.9,
          }) + chestFlash([t[0], t[1] + u(4)], u(5), 1, prng(1107)),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1104,
        ground: sparkRing(t, u(26), 0.3, prng(1108)) + airScorch(t, u(5), 0.4, 0.5, prng(1109), 3),
        air: staticCling([t[0], t[1] + u(4)], prng(1110), 0.4, 0),
      }),
    ],
    captions: [
      "cast: the hand fizzes hard, the caster is adjacent (touch) · the cast, 750 ms",
      "the instant: a point-blank discharge hand to body, 2 u core, 3 u jag, three forks · ≤ 100 ms",
      "impact: the foe drops; a 18 u spark ring flattens out on the ground, the bolt is an afterimage · 150 ms",
      "aftermath: the ring runs to 26 u and fades, a little static on the fallen body · 300 ms",
    ],
  });
}

// 12 Shell Shock ----------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const adj = [
    /** @type {Pt} */ ([t[0] + u(30), t[1] + u(20)]),
    /** @type {Pt} */ ([t[0] - u(6), t[1] + u(36)]),
  ];
  rows.push({
    name: "Shell Shock",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ...adj],
        seed: 1201,
        air: handFizz([h[0], h[1] - u(5)], prng(1201)),
      }),
      scene({
        casterAt: c,
        foes: [t, ...adj],
        seed: 1202,
        air:
          skyBolt(t, { rnd: prng(1202), lean: 8 }) + disc(t[0], t[1] - HEAD, u(3), AIR.core, 0.95),
      }),
      scene({
        casterAt: c,
        foes: [t, ...adj],
        seed: 1203,
        ground: sparks(t, 5, u(12), 0.6, prng(1203)),
        air:
          skyBolt(t, { rnd: prng(1202), lean: 8, after: true, a: 0.7 }) +
          crackedGlass(t, prng(1204), 1),
      }),
      scene({
        casterAt: c,
        foes: [t, ...adj],
        seed: 1204,
        ground: sparks(t, 5, u(16), 0.9, prng(1203), 0.5),
        air:
          crackedGlass(t, prng(1204), 0.7) +
          adj
            .map(
              (a, i) =>
                bolt([t[0] + u(6), t[1]], [a[0] - u(4), a[1] - u(5)], {
                  jag: u(3.5),
                  w: u(0.9),
                  forks: 1,
                  forkLen: 5,
                  rnd: prng(1210 + i),
                  segs: 5,
                }) + chestFlash(a, u(3), 0.9, prng(1220 + i)),
            )
            .join(""),
      }),
    ],
    captions: [
      "cast: the shared fizz; two foes stand adjacent · 350 ms",
      "the instant: the shared bolt · ≤ 100 ms",
      "impact: a cracked-glass pattern of light over the body, seven cracks from the chest and linking rings, the Cracked Armor read · 200 ms",
      "Overcast (more than one hit): small bolts jump from the body to each adjacent hit, each with a 3 u spark · 150 ms",
    ],
  });
}

// ---- dark floors ------------------------------------------------------------------

/** 4v4 at game zoom on a dark floor: a strike mid-way, a hammer ring, bolt forks and gale dust, all at once. */
const crowd = (/** @type {Rnd} */ rnd) => {
  /** @type {Pt[]} */
  const friends = [
    [40, 60],
    [48, 120],
    [70, 175],
    [96, 92],
  ];
  /** @type {Pt[]} */
  const foes = [
    [160, 50],
    [200, 110],
    [172, 165],
    [222, 180],
  ];
  const f0 = foes[0] ?? friends[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  const ft = feet(f2);
  let ground = airScorch(f1, HAMMER_R, 0.4, 0.8, rnd, 6) + sparks(f1, 9, u(26), 1, rnd, 0.35);
  ground += [0, 1, 2, 3, 4]
    .map((i) => {
      const ang = Math.PI * (0.05 + i * 0.22) + 0.1;
      /** @type {Pt} */
      const e = [
        ft[0] + Math.cos(ang) * u(16 + (i % 2) * 8),
        ft[1] + Math.sin(ang) * u(16 + (i % 2) * 8) * 0.6,
      ];
      const pts = jagged(ft, e, u(3), rnd, 4);
      return line(pts, AIR.scorch, u(1.4), 0.6) + line(pts, AIR.rim, u(0.6), 0.5);
    })
    .join("");
  ground +=
    airScorch(f2, u(4), 0.5, 0.6, rnd, 0) +
    dust(f3, 9, 0.8, rnd, 0.7) +
    sparks(f0, 6, u(14), 0.6, rnd);
  let s = ground;
  for (const b of friends) s += body(b[0], b[1], S, C.friend, BODY);
  for (const b of [f0, f1, f2]) s += body(b[0], b[1], S, C.foe, BODY);
  s += `<ellipse cx="${f(f3[0])}" cy="${f(f3[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${C.foe}" stroke-width="${f(u(2))}"/>`;
  s +=
    skyBolt(f0, { rnd, after: true, a: 0.9 }) + chestFlash(f0, u(5), 1, rnd) + crackle(f0, rnd, 1);
  s += chestGlow(f1, 0.4) + gusts([f3[0] + u(20), f3[1] - u(6)], SHOT, 4, 1, rnd, 0.4);
  return s;
};

/** The ground marks alone, 0.3 s after each strike, side by side. */
const marks = (/** @type {Rnd} */ rnd, /** @type {boolean} */ rimmed) => {
  /** @type {Pt[]} */
  const at = [
    [52, 70],
    [125, 70],
    [198, 70],
    [52, 160],
    [125, 160],
    [198, 160],
  ];
  const a0 = at[0] ?? [0, 0],
    a1 = at[1] ?? a0,
    a2 = at[2] ?? a0,
    a3 = at[3] ?? a0,
    a4 = at[4] ?? a0,
    a5 = at[5] ?? a0;
  const rim = rimmed ? 1 : 0;
  let s = airScorch(a0, u(6), 0.5 * rim, 0.6, rnd, 4);
  s += airScorch(a1, HAMMER_R, 0.4 * rim, 0.8, rnd, 6);
  const ft = feet(a2);
  s += [0, 1, 2, 3, 4]
    .map((i) => {
      const ang = Math.PI * (0.05 + i * 0.22) + 0.1;
      /** @type {Pt} */
      const e = [
        ft[0] + Math.cos(ang) * u(16 + (i % 2) * 8),
        ft[1] + Math.sin(ang) * u(16 + (i % 2) * 8) * 0.6,
      ];
      const pts = jagged(ft, e, u(3), rnd, 4);
      return line(pts, AIR.scorch, u(1.4), 0.6) + (rimmed ? line(pts, AIR.rim, u(0.6), 0.5) : "");
    })
    .join("");
  s += sparkRing(a3, u(24), 0.35, rnd) + airScorch(a3, u(5), 0.4 * rim, 0.5, rnd, 3);
  s += dust(a4, 9, 1, rnd, 0.7);
  s += airScorch(a5, u(7), 0.6 * rim, 0.6, rnd, 4) + sparks(a5, 7, u(22), 1, rnd, 0.5);
  if (!rimmed) {
    // Without the rim: the same marks drawn scorch-only, as a dark-only decal would be.
    s = s.replaceAll(`stroke="${AIR.rim}"`, `stroke="${AIR.scorch}"`);
  }
  for (const [x, y] of at)
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(u(BODY))}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>`;
  return s;
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 46 + 12; // 46: three caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 1) * ROW_H + 24;
const HEADS = ["cast", "travel / the instant", "impact", "aftermath / bonus / reduced motion"];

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
    `${String(rows.length + 1)}. Dark floors: the ground marks on Training Ground grass and the hall flagstone`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      marks(prng(1301), false),
      "Training Ground #353926, dark-only: Strike, Hammer ring, Bolt forks, Javelin, Gale dust, Orb. The small marks and every crack merge with the grass",
      TRAIN,
    ],
    [
      marks(prng(1301), true),
      "the same marks with the lit rim #a996dd at 0.3 to 0.7 alpha and pale crack seams: every mark reads",
      TRAIN,
    ],
    [
      marks(prng(1301), true),
      "the same on the hall flagstone #3a3834: the rim stays thin, the middle stays darker than the floor",
      HALL,
    ],
    [
      crowd(prng(1302)),
      "4v4 at game zoom on Training Ground: a Strike landing, a Hammer ring, Bolt forks, Gale dust, all at once",
      TRAIN,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1301 + bi, floor)}</g>`;
  });
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5287 Air Magic strikes and projectiles: signature study, 1.4 px/unit, caster left (friend), target right (foe); a bolt is instant, then an afterimage",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "core #ffffff · pale #e9e2ff · glow #a77bff · afterimage #6f55c4 · weakness static #6a5f8a · gust #dcd9e6 · scorch #17131f with rim #a996dd · bodies 14 u, adjacent 40 u · no red, no blue, no shake",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-air-strikes-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
