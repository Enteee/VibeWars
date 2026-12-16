// Study (#5291, slice 5 of #5273): the nine Air Magic chains and areas,
// one row per skill, four beats per row: for the chains, the landing and
// each hop in `hits` order, then the reduced-motion frame; for the areas,
// the start, the ring, the bonus beat, the aftermath or reduced motion. A
// tenth row puts the slice's dark ground marks on the two darkest shipped
// floors.
//
// Drawn at 1.4 px per unit, near the 1080p game zoom, so every hop is at
// its real length against real bodies of ACTOR_RADIUS 14: adjacent 40
// units, nearby 81. The caster is the friend ring, foes are foe rings.
//
// The Air vocabulary (the bolt, flashes, sparks, scorches with a lit rim,
// gusts, dust) is the strikes board's, from air-study-vocab.mjs, so the
// two slices read as one family. Chains must show the hop: the first bolt
// is already an afterimage when the arc leaps on. Wind is gust streaks
// and cold-white swirls, never lightning.
//
//   node scripts/assets/5273-air-areas-study.mjs
//
// Writes docs/art/5273-air-areas-study.png and prints its byte size.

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
import { airVocab } from "./air-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
// The Air vocabulary (air-study-vocab.mjs), at this board's scale.
const {
  u,
  BODY,
  TAU,
  AIR,
  TRAIN,
  HALL,
  dir,
  hand,
  feet,
  jagged,
  bolt,
  skyBolt,
  chestFlash,
  sparks,
  crackle,
  sparkRing,
  airScorch,
  gusts,
  dust,
  handFizz,
  staticCling,
  crackedGlass,
  chestGlow,
  flare,
  scene,
} = airVocab(S);

const ADJ = u(40);
const NEAR = u(81);

// The slice's own tones. `cold` is Teinai's Wind's cold white: a touch
// cooler than the gust grey, still far from the friend blue. The leaves
// are the two mid tones of Training Ground's brush.
const COLD = "#e4eef2";
const STEAM = "#e8e6e2";
const LEAF = "#7f8a4a";
const TAN = "#9a8a5c";

// ---- geometry -------------------------------------------------------------------

/** Chest height on a body: where hop arcs leave and land. @param {Pt} b */
const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - u(6)]);

/** A ground ellipse outline at the feet of `c`, perspective 0.55. */
const ring = (
  /** @type {Pt} */ c,
  /** @type {number} */ R,
  /** @type {string} */ stroke,
  /** @type {number} */ w,
  /** @type {number} */ a,
  /** @type {string} */ extra = "",
) => {
  const [x, y] = feet(c);
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R)}" ry="${f(R * 0.55)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${extra}/>`;
};

/** A dust puff with a lit rim, so it reads on a dark floor. */
const puff = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ a,
  /** @type {boolean} */ rimmed = true,
) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${AIR.dust}" fill-opacity="${f(0.6 * a)}" stroke="${rimmed ? AIR.rim : AIR.dust}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.4 * a)}"/>`;

/**
 * A tapered streak along an arc of the ellipse (R, 0.55 R) centred at `c`
 * (lifted `lift` px), from angle `a0` over `sweep` radians, `w` px wide
 * at its middle.
 */
const arcStreak = (
  /** @type {Pt} */ c,
  /** @type {number} */ R,
  /** @type {number} */ a0,
  /** @type {number} */ sweep,
  /** @type {number} */ w,
  /** @type {string} */ fill,
  /** @type {number} */ alpha,
  /** @type {number} */ lift = u(5),
) => {
  const [x, y0] = feet(c);
  const y = y0 - lift;
  const m = 7;
  /** @type {Pt[]} */
  const outer = [];
  /** @type {Pt[]} */
  const inner = [];
  for (let k = 0; k < m; k++) {
    const t = k / (m - 1);
    const ang = a0 + sweep * t;
    const dw = w * Math.sin(Math.PI * t) * 0.5;
    outer.push([x + Math.cos(ang) * (R + dw), y + Math.sin(ang) * (R + dw) * 0.55]);
    inner.push([x + Math.cos(ang) * (R - dw), y + Math.sin(ang) * (R - dw) * 0.55]);
  }
  return poly([...outer, ...inner.reverse()], fill, alpha);
};

// ---- the chains -----------------------------------------------------------------

/** A hop arc: chest to chest, 6 segments, two short forks. @param {Pt} a @param {Pt} b @param {NonNullable<Parameters<typeof bolt>[2]>} [o] */
const hopArc = (a, b, o = {}) =>
  bolt(chest(a), chest(b), { jag: u(5), segs: 6, forks: 2, forkLen: 6, ...o });

/** Invoke Lightning's hop: two strands 2.2 units apart with a shared glow. @param {Pt} a @param {Pt} b */
const twinArc = (
  a,
  b,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ alpha = 1,
  /** @type {boolean} */ after = false,
) => {
  const ca = chest(a),
    cb = chest(b);
  const d = dir(ca, cb);
  const nx = -d[1] * u(2.2),
    ny = d[0] * u(2.2);
  const o = { jag: u(4), segs: 6, forks: 2, forkLen: 6, w: u(1.1), rnd, a: alpha, after };
  return (
    line([ca, cb], AIR.glow, u(7), (after ? 0.1 : 0.18) * alpha) +
    bolt([ca[0] + nx, ca[1] + ny], [cb[0] + nx, cb[1] + ny], o) +
    bolt([ca[0] - nx, ca[1] - ny], [cb[0] - nx, cb[1] - ny], o)
  );
};

/** The last hop fizzling: seven tiny bolts and sparks off the chest. @param {Pt} b */
const fizzle = (b, /** @type {Rnd} */ rnd, /** @type {number} */ a = 1) => {
  const c = chest(b);
  let s = "";
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * TAU + rnd() * 0.6;
    const L = u(6 + rnd() * 7);
    /** @type {Pt} */
    const e = [c[0] + Math.cos(ang) * L, c[1] + Math.sin(ang) * L];
    s += bolt(c, e, { jag: u(1.5), segs: 3, forks: 0, w: u(0.7), rnd, a: 0.8 * a });
    s += disc(e[0], e[1], u(0.9), AIR.core, 0.9 * a);
  }
  return s;
};

/** Invoke Lightning's ground crack ring under a body: a dark ring with a lit rim and radial cracks. @param {Pt} b */
const crackRing = (
  b,
  /** @type {number} */ R,
  /** @type {number} */ glow,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
  /** @type {boolean} */ rimmed = true,
) => {
  const [x, y] = feet(b);
  const rim = rimmed ? AIR.rim : AIR.scorch;
  let s = ring(b, R, AIR.scorch, u(2.4), 0.7 * a);
  s += ring(b, R + u(1.4), rim, u(0.7), (0.3 + 0.4 * glow) * a);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.4 + rnd() * 0.5;
    /** @type {Pt} */
    const p = [x + Math.cos(ang) * R * 0.85, y + Math.sin(ang) * R * 0.85 * 0.55];
    /** @type {Pt} */
    const e = [x + Math.cos(ang) * R * 1.4, y + Math.sin(ang) * R * 1.4 * 0.55];
    const pts = jagged(p, e, u(2), rnd, 3);
    s += line(pts, AIR.scorch, u(1.2), 0.8 * a) + line(pts, rim, u(0.5), (0.35 + 0.5 * glow) * a);
  }
  return s;
};

/** The storm-cloud shadow over the first target: a soft dark blob on the ground with a faint lit edge. @param {Pt} b */
const cloudShadow = (b, /** @type {number} */ a, /** @type {Rnd} */ rnd, rimmed = true) => {
  const [x, y] = feet(b);
  const outer = blob(x, y - u(2), u(24), 16, 0.18, rnd).map(
    ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
  );
  let s = poly(outer, C.shadow, 0.32 * a);
  s += poly(
    blob(x, y - u(2), u(15), 12, 0.15, rnd).map(
      ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
    ),
    C.shadow,
    0.3 * a,
  );
  if (rimmed) s += line([...outer, outer[0] ?? [x, y]], AIR.rim, u(0.6), 0.22 * a);
  return s;
};

/** Arc Lightning's Overcast fan: thin arcs from the target's chest to every other hit at once. @param {Pt} t @param {Pt[]} others */
const fan = (t, others, /** @type {Rnd} */ rnd, /** @type {number} */ a = 1, after = false) =>
  others
    .map((o) =>
      bolt(chest(t), chest(o), {
        jag: u(4),
        segs: 6,
        forks: 1,
        forkLen: 5,
        w: u(0.9),
        rnd,
        a,
        after,
      }),
    )
    .join("");

/** Ride the Lightning: the streak from the old spot (a ghost friend ring) to the new one. @param {Pt} a @param {Pt} b */
const rideStreak = (
  a,
  b,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ alpha = 1,
  after = false,
) => {
  let s = `<circle cx="${f(a[0])}" cy="${f(a[1])}" r="${f(u(BODY))}" fill="none" stroke="${C.friend}" stroke-width="${f(u(1.5))}" stroke-opacity="${f(0.35 * alpha)}" stroke-dasharray="4 3"/>`;
  s += line([chest(a), chest(b)], AIR.pale, u(7), (after ? 0.08 : 0.16) * alpha);
  s += bolt(chest(a), chest(b), {
    jag: u(5),
    segs: 7,
    forks: 3,
    forkLen: 8,
    w: u(2.2),
    rnd,
    a: alpha,
    after,
  });
  return s;
};

/** The white discharge ring at the adjacent radius: glow, pale, white core, and the spark ring. @param {Pt} c */
const dischargeRing = (
  c,
  /** @type {number} */ R,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
) =>
  ring(c, R, AIR.glow, u(4.5), 0.3 * a) +
  ring(c, R, AIR.pale, u(2), 0.75 * a) +
  ring(c, R, AIR.core, u(0.9), 0.9 * a) +
  sparkRing(c, R, 0.8 * a, rnd);

/** Thunderclap's shockwave at radius R: the ring, the pale double-ring pressure band behind it, dust at the rim. @param {Pt} c */
const shockwave = (
  c,
  /** @type {number} */ R,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
  /** @type {{ dust?: boolean, rimmed?: boolean }} */ o = {},
) => {
  const [x, y] = feet(c);
  let s = ring(c, R - u(4.5), AIR.pale, u(9), 0.08 * a);
  s += ring(c, R - u(9), AIR.gust, u(0.7), 0.25 * a) + ring(c, R - u(5), AIR.pale, u(0.9), 0.4 * a);
  s +=
    ring(c, R, AIR.glow, u(5), 0.25 * a) +
    ring(c, R, AIR.pale, u(1.8), 0.75 * a) +
    ring(c, R, AIR.core, u(0.8), 0.85 * a);
  if (o.dust) {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + rnd() * 0.3;
      const r = R + u(2 + rnd() * 5);
      s += puff(
        x + Math.cos(ang) * r,
        y + Math.sin(ang) * r * 0.55 - u(2),
        u(2.2 + rnd() * 2.2),
        a,
        o.rimmed ?? true,
      );
    }
  }
  return s;
};

/** Thunderclap's crack of light at the centre: a chest flash and five short forks off it. @param {Pt} t */
const centreCrack = (t, /** @type {Rnd} */ rnd, /** @type {number} */ a = 1) => {
  const c = chest(t);
  let s = chestFlash(t, u(7), a, rnd);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU - 0.5 + rnd() * 0.5;
    const L = u(14 + rnd() * 8);
    s += bolt(c, [c[0] + Math.cos(ang) * L, c[1] + Math.sin(ang) * L], {
      jag: u(2.5),
      segs: 4,
      forks: 1,
      forkLen: 4,
      w: u(1.1),
      rnd,
      a,
    });
  }
  return s;
};

// ---- the wind -------------------------------------------------------------------

/** Teinai's Wind: cold-white streaks sweeping around `c` at radius R; `t` 0 … 1 is how much of the circle they cover. @param {Pt} c */
const windRing = (
  c,
  /** @type {number} */ R,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  const [fx, fy] = feet(c);
  let s = `<ellipse cx="${f(fx)}" cy="${f(fy)}" rx="${f(R * 1.1)}" ry="${f(R * 0.6)}" fill="${COLD}" fill-opacity="${f(0.1 * a * Math.min(1, t * 2))}"/>`;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const s0 = i / n;
    if (s0 > t) break;
    const a0 = -Math.PI / 2 + s0 * TAU + rnd() * 0.12;
    const r = R * (0.84 + rnd() * 0.3);
    s += arcStreak(
      c,
      r,
      a0,
      0.5 + rnd() * 0.3,
      u(2 + rnd() * 2.4),
      i % 2 ? COLD : AIR.pale,
      (0.6 + rnd() * 0.3) * a,
      u(3 + rnd() * 6),
    );
  }
  return s;
};

/** Steam bursting off a burning body hit by the wind: pale puffs rising, a last ember at the chest. @param {Pt} b */
const steam = (b, /** @type {Rnd} */ rnd, /** @type {number} */ a = 1) => {
  const c = chest(b);
  let s = disc(c[0], c[1] + u(3), u(1.6), C.dangerDeep, 0.85 * a);
  for (let i = 0; i < 8; i++) {
    const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.8;
    const r = u(8 + rnd() * 14);
    s += disc(
      c[0] + Math.cos(ang) * r,
      c[1] + Math.sin(ang) * r - u(4),
      u(2.5 + rnd() * 3),
      i % 2 ? STEAM : AIR.gust,
      (0.3 + rnd() * 0.3) * a,
    );
  }
  return s;
};

/** Whirlwind: gust streaks along a spiral out to R around the caster; `t` 0 … 1 is how far out it has got. @param {Pt} c */
const spiral = (
  c,
  /** @type {number} */ R,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  let s = "";
  const n = 18;
  for (let i = 0; i < n; i++) {
    const s0 = i / n;
    if (s0 > t) break;
    const ang = s0 * 1.6 * TAU + rnd() * 0.1;
    const r = R * (0.25 + 0.75 * s0);
    s += arcStreak(
      c,
      r,
      ang,
      0.55 + rnd() * 0.25,
      u(2.2 + rnd() * 2.6),
      i % 2 ? AIR.gust : AIR.pale,
      (0.65 + rnd() * 0.25) * a * (0.6 + 0.4 * s0),
      u(4 + rnd() * 8),
    );
  }
  if (t >= 0.9) {
    // The rim: six streaks running round the outer edge, where the wind is fastest.
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * TAU + rnd() * 0.3;
      s += arcStreak(
        c,
        R * (1 + rnd() * 0.08),
        a0,
        0.7 + rnd() * 0.2,
        u(2 + rnd() * 1.6),
        i % 2 ? AIR.pale : AIR.gust,
        (0.55 + rnd() * 0.25) * a,
        u(3 + rnd() * 5),
      );
    }
  }
  return s;
};

/** Leaves and grit flung outward from `c`: small two-tone flecks with a short tail, out to `R * t`. @param {Pt} c */
const leaves = (
  c,
  /** @type {number} */ R,
  /** @type {number} */ t,
  /** @type {Rnd} */ rnd,
  /** @type {number} */ a = 1,
) => {
  const [x, y] = feet(c);
  let s = "";
  for (let i = 0; i < 12; i++) {
    const ang = rnd() * TAU;
    const r = R * (0.5 + rnd() * 0.75) * t;
    const px = x + Math.cos(ang) * r,
      py = y + Math.sin(ang) * r * 0.55 - u(2 + rnd() * 6) * t;
    const L = u(2.2 + rnd() * 1.4);
    const tilt = ang + 0.5 + rnd() * 0.6;
    s += line(
      [
        [px - Math.cos(ang) * u(5) * t, py - Math.sin(ang) * u(5) * 0.55 * t],
        [px, py],
      ],
      AIR.gust,
      u(0.6),
      0.35 * a,
    );
    s += poly(
      [
        [px + Math.cos(tilt) * L, py + Math.sin(tilt) * L],
        [px + Math.cos(tilt + 2) * L * 0.45, py + Math.sin(tilt + 2) * L * 0.45],
        [px - Math.cos(tilt) * L, py - Math.sin(tilt) * L],
        [px + Math.cos(tilt - 2) * L * 0.45, py + Math.sin(tilt - 2) * L * 0.45],
      ],
      i % 2 ? LEAF : TAN,
      0.85 * a,
    );
  }
  return s;
};

/** A knocked-down attacker tumbling outward: three dust puffs along a short streak to where it lies. @param {Pt} from @param {Pt} to */
const tumble = (from, to, /** @type {Rnd} */ rnd, /** @type {number} */ a = 1) => {
  let s = line([feet(from), feet(to)], AIR.gust, u(3), 0.4 * a);
  for (let i = 0; i < 3; i++) {
    const k = (i + 0.5) / 3;
    const [fx, fy] = feet(from),
      [tx, ty] = feet(to);
    s += puff(
      fx + (tx - fx) * k + (rnd() - 0.5) * u(4),
      fy + (ty - fy) * k,
      u(2 + rnd() * 2),
      0.8 * a,
    );
  }
  return s;
};

/** A thin dashed ring marking an area radius on the ground (the study's own guide, not drawn in game). @param {Pt} c */
const guide = (c, /** @type {number} */ R) =>
  ring(c, R, C.inkDim, 1, 0.35, ' stroke-dasharray="3 4"');

// ---- the rows -------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const N1 = /** @type {Pt} */ ([214, 58]);
const N2 = /** @type {Pt} */ ([206, 162]);
const CHAIN = [TARGET, N1, N2];

/** @type {Row[]} */
const rows = [];

// 1 Chain Lightning ------------------------------------------------------------
{
  const [t, a, b] = /** @type {[Pt, Pt, Pt]} */ (CHAIN);
  rows.push({
    name: "Chain Lightning",
    beats: [
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 101,
        ground: sparks(t, 6, u(12), 0.4, prng(11)),
        air: skyBolt(t, { rnd: prng(12) }) + chestFlash(t, u(6), 1, prng(13)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 102,
        ground: sparks(t, 6, u(16), 0.7, prng(11), 0.7),
        air:
          skyBolt(t, { rnd: prng(12), after: true }) +
          chestGlow(t, 0.7) +
          hopArc(t, a, { rnd: prng(14) }) +
          chestFlash(a, u(5), 0.9, prng(15)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 103,
        ground: sparks(a, 5, u(12), 0.6, prng(16), 0.8) + sparks(b, 6, u(10), 0.4, prng(17)),
        air:
          skyBolt(t, { rnd: prng(12), after: true, a: 0.5 }) +
          hopArc(t, a, { rnd: prng(14), after: true }) +
          chestGlow(a, 0.7) +
          hopArc(a, b, { rnd: prng(18) }) +
          chestFlash(b, u(5), 0.9, prng(19)) +
          fizzle(b, prng(20)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 104,
        air:
          skyBolt(t, { rnd: prng(12), a: 0.8 }) +
          hopArc(t, a, { rnd: prng(14), a: 0.8 }) +
          hopArc(a, b, { rnd: prng(18), a: 0.8 }) +
          chestGlow(t, 0.6) +
          chestGlow(a, 0.6) +
          chestGlow(b, 0.6),
      }),
    ],
    captions: [
      "lands: a sky bolt onto the first hit, a chest flash, sparks at its feet · 0 ms",
      "hop 1: a chest-high arc leaps to the second body in hits order; the sky bolt is already an afterimage · 60 ms",
      "hop 2: the arc leaps on to the third and fizzles into seven tiny bolts and sparks off its chest · 120 ms",
      "reduced motion: every arc at once, still, no hop timing, no flash; a plain strike when there is one hit · one frame",
    ],
  });
}

// 2 Invoke Lightning ------------------------------------------------------------
{
  const [t, a, b] = /** @type {[Pt, Pt, Pt]} */ (CHAIN);
  const R = u(17);
  rows.push({
    name: "Invoke Lightning",
    elite: true,
    beats: [
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 201,
        ground:
          cloudShadow(t, 1, prng(21)) +
          crackRing(t, R, 1, 1, prng(22)) +
          sparks(t, 8, u(14), 0.4, prng(23)),
        air:
          skyBolt(t, { rnd: prng(24), w: u(1.8), forks: 4, forkLen: 11 }) +
          chestFlash(t, u(8), 1, prng(25)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 202,
        ground:
          cloudShadow(t, 0.8, prng(21)) +
          crackRing(t, R, 0.9, 1, prng(22)) +
          crackRing(a, R, 1, 1, prng(26)) +
          sparks(t, 8, u(18), 0.7, prng(23), 0.7),
        air:
          skyBolt(t, { rnd: prng(24), w: u(1.8), after: true }) +
          chestGlow(t, 0.8) +
          twinArc(t, a, prng(27)) +
          chestFlash(a, u(7), 1, prng(28)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 203,
        ground:
          cloudShadow(t, 0.6, prng(21)) +
          crackRing(t, R, 0.8, 1, prng(22)) +
          crackRing(a, R, 0.9, 1, prng(26)) +
          crackRing(b, R, 1, 1, prng(29)) +
          sparks(a, 7, u(14), 0.6, prng(30), 0.8),
        air:
          skyBolt(t, { rnd: prng(24), w: u(1.8), after: true, a: 0.5 }) +
          twinArc(t, a, prng(27), 1, true) +
          chestGlow(a, 0.7) +
          twinArc(a, b, prng(31)) +
          chestFlash(b, u(7), 1, prng(32)) +
          fizzle(b, prng(33)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 204,
        ground:
          cloudShadow(t, 0.3, prng(21)) +
          crackRing(t, R, 0.5, 0.7, prng(22)) +
          crackRing(a, R, 0.5, 0.7, prng(26)) +
          crackRing(b, R, 0.5, 0.7, prng(29)) +
          sparks(b, 7, u(20), 1, prng(34), 0.5),
        air:
          twinArc(t, a, prng(27), 0.5, true) +
          twinArc(a, b, prng(31), 0.6, true) +
          chestGlow(b, 0.5) +
          crackle(b, prng(35), 0.5, AIR.glow, 3),
      }),
    ],
    captions: [
      "lands: a storm-cloud shadow under the first target, a heavy sky bolt (1.8 u core, four forks), a 17 u crack ring under it · 0 ms",
      "hop 1: a twin-strand arc (two 1.1 u cores 2.2 u apart in one glow) leaps to the second body, a crack ring opens under it · 60 ms",
      "hop 2: twin strands on to the third, the fizzle; three rings, clearly bigger than Chain Lightning · 120 ms",
      "aftermath: afterimages, the rings fading with their lit rims, the cloud shadow lifting · 300 ms",
    ],
  });
}

// 3 Arc Lightning ------------------------------------------------------------------
{
  const [t, a, b] = /** @type {[Pt, Pt, Pt]} */ (CHAIN);
  rows.push({
    name: "Arc Lightning",
    beats: [
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 301,
        ground: sparks(t, 6, u(12), 0.4, prng(41)),
        air: skyBolt(t, { rnd: prng(42) }) + chestFlash(t, u(6), 1, prng(43)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 302,
        ground: sparks(t, 6, u(16), 0.7, prng(41), 0.7),
        air:
          skyBolt(t, { rnd: prng(42), after: true }) +
          chestGlow(t, 0.8) +
          fan(t, [a, b], prng(44)) +
          chestFlash(a, u(4.5), 0.9, prng(45)) +
          chestFlash(b, u(4.5), 0.9, prng(46)),
      }),
      scene({
        casterAt: CASTER,
        foes: CHAIN,
        seed: 303,
        ground:
          sparks(t, 6, u(20), 1, prng(41), 0.5) +
          sparks(a, 5, u(14), 0.7, prng(47), 0.7) +
          sparks(b, 5, u(14), 0.7, prng(48), 0.7) +
          airScorch(t, u(6), 0.6, 0.6, prng(49), 4),
        air:
          fan(t, [a, b], prng(44), 0.6, true) +
          chestGlow(t, 0.5) +
          chestGlow(a, 0.5) +
          chestGlow(b, 0.5),
      }),
      scene({
        casterAt: CASTER,
        foes: [t],
        seed: 304,
        ground: sparks(t, 6, u(16), 0.7, prng(41), 0.7),
        air:
          skyBolt(t, { rnd: prng(42), after: true, a: 0.8 }) +
          chestGlow(t, 0.8) +
          crackle(t, prng(50), 0.8),
      }),
    ],
    captions: [
      "lands: a sky bolt onto the target, the strike · 0 ms",
      "Overcast (more than one hit): thin arcs (0.9 u core) leap sideways from the target's chest to the others at once, a fan · 60 ms",
      "aftermath: the fan's afterimage, sparks at every hit's feet, a 6 u scorch with a lit rim under the target · 200 ms",
      "not Overcast (one hit): a plain strike; nothing leaps · the afterimage at 100 ms",
    ],
  });
}

// 4 Ride the Lightning ------------------------------------------------------------
{
  const OLD = CASTER;
  const NEW = /** @type {Pt} */ ([140, 118]);
  const t = TARGET;
  const adj = /** @type {Pt} */ ([162, 158]);
  rows.push({
    name: "Ride the Lightning",
    elite: true,
    beats: [
      scene({
        casterAt: OLD,
        foes: [t, adj],
        seed: 401,
        air:
          crackle(OLD, prng(51), 1, AIR.pale, 5) +
          disc(OLD[0], OLD[1] - u(10), u(1.6), AIR.core, 0.9) +
          handFizz(hand(OLD, t), prng(52), 0.8, 0.8),
      }),
      scene({
        casterAt: NEW,
        foes: [t, adj],
        seed: 402,
        ground: dust(OLD, 5, 0.5, prng(53), 0.7),
        air: rideStreak(OLD, NEW, prng(54)) + crackle(NEW, prng(55), 1, AIR.pale, 4),
      }),
      scene({
        casterAt: NEW,
        foes: [t, adj],
        seed: 403,
        ground: dischargeRing(NEW, ADJ, 1, prng(56)) + sparks(t, 6, u(12), 0.5, prng(57)),
        air:
          rideStreak(OLD, NEW, prng(54), 0.6, true) +
          bolt(hand(NEW, t), chest(t), { w: u(2), jag: u(4), segs: 5, forks: 2, rnd: prng(58) }) +
          chestFlash(t, u(6), 1, prng(59)) +
          flare(adj, 0.45, prng(60)),
      }),
      scene({
        casterAt: NEW,
        foes: [t, adj],
        seed: 404,
        ground: ring(NEW, ADJ, AIR.glow, u(3.5), 0.25) + ring(NEW, ADJ, AIR.pale, u(1.4), 0.6),
        air:
          rideStreak(OLD, NEW, prng(54), 0.7) + chestGlow(t, 0.6) + flare(adj, 0.5, prng(60), true),
      }),
    ],
    captions: [
      "cast: the caster crackles, five rim arcs and a glint at the brow, the hand fizzing toward the target · the cast",
      "the ride: a bolt streak (2.2 u core, three forks, a 7 u pale band) from the old spot, a dashed ghost ring, to the new · 0 ms",
      "arrival: a white discharge ring at adjacent (40 u), the blind, a flare on each adjacent foe; a 2 u strike on the target · 80 ms",
      "reduced motion: the streak and the ring drawn still, the blind a soft static glow, no flash · one frame",
    ],
  });
}

// 5 Lightning Touch -----------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([130, 130]);
  const t = TARGET;
  const adj = /** @type {Pt} */ ([200, 145]);
  const h = hand(c, t);
  rows.push({
    name: "Lightning Touch",
    beats: [
      scene({ casterAt: c, foes: [t, adj], seed: 501, air: handFizz(h, prng(61), 1, 1.3) }),
      scene({
        casterAt: c,
        foes: [t, adj],
        seed: 502,
        ground: sparks(t, 7, u(12), 0.4, prng(62)),
        air:
          bolt(h, chest(t), { w: u(2), jag: u(4), segs: 5, forks: 3, forkLen: 7, rnd: prng(63) }) +
          chestFlash(t, u(7), 1, prng(64)),
      }),
      scene({
        casterAt: c,
        foes: [t, adj],
        seed: 503,
        ground: sparks(t, 7, u(16), 0.7, prng(62), 0.7) + sparks(adj, 5, u(10), 0.4, prng(65)),
        air:
          bolt(h, chest(t), { w: u(2), jag: u(4), segs: 5, forks: 3, rnd: prng(63), after: true }) +
          hopArc(t, adj, { rnd: prng(66), w: u(0.9), forks: 1 }) +
          crackedGlass(t, prng(67), 1) +
          crackedGlass(adj, prng(68), 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t, adj],
        seed: 504,
        ground:
          airScorch(t, u(5), 0.6, 0.6, prng(69), 3) +
          airScorch(adj, u(4), 0.6, 0.5, prng(70), 3) +
          sparks(t, 7, u(20), 1, prng(62), 0.4),
        air:
          crackedGlass(t, prng(67), 0.5) +
          crackedGlass(adj, prng(68), 0.45) +
          flare(t, 0.35, prng(71), true) +
          flare(adj, 0.3, prng(72), true),
      }),
    ],
    captions: [
      "cast: the hand fizzes hard, point-blank (a touch, the caster adjacent) · the touch",
      "discharge: hand to chest, a 2 u core with three forks, a 7 u chest flash · 0 ms",
      "forks: a small bolt jumps from the touched foe to each adjacent hit; cracked glass flashes over every struck body · 80 ms",
      "aftermath: the glass fading, a soft blind glow at each head, 4 to 5 u scorches with lit rims · 300 ms",
    ],
  });
}

// 6 Thunderclap --------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([35, 192]);
  const t = /** @type {Pt} */ ([125, 108]);
  const n1 = /** @type {Pt} */ ([185, 68]);
  const n2 = /** @type {Pt} */ ([80, 160]);
  rows.push({
    name: "Thunderclap",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, n1, n2],
        seed: 601,
        ground: guide(t, NEAR) + shockwave(t, u(14), 1, prng(81)),
        air: centreCrack(t, prng(82)),
      }),
      scene({
        casterAt: c,
        foes: [t, n1, n2],
        seed: 602,
        ground:
          guide(t, NEAR) +
          shockwave(t, NEAR * 0.6, 1, prng(81)) +
          sparks(t, 6, u(14), 0.6, prng(83), 0.8),
        air: centreCrack(t, prng(82), 0.5) + chestGlow(t, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, n1, n2],
        seed: 603,
        ground:
          shockwave(t, NEAR, 0.9, prng(81), { dust: true }) +
          sparks(t, 6, u(18), 0.9, prng(83), 0.5),
        air:
          chestGlow(t, 0.5) +
          staticCling(n1, prng(84), 0.8) +
          staticCling(n2, prng(85), 0.8) +
          crackedGlass(n1, prng(86), 0.6) +
          crackedGlass(n2, prng(87), 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t, n1, n2],
        seed: 604,
        ground: guide(t, NEAR) + shockwave(t, NEAR, 0.7, prng(81), { dust: true }),
        air:
          chestFlash(t, u(6), 0.7, prng(82)) +
          staticCling(n1, prng(84), 0.6) +
          staticCling(n2, prng(85), 0.6),
      }),
    ],
    captions: [
      "the crack: a chest flash with five short forks at the centre; the ring starts at 14 u · 0 ms · dashed: the study's guide at nearby",
      "the shockwave: a white-violet ring expanding, a pale double-ring pressure band 5 and 9 u behind its edge · 120 ms",
      "at nearby (81 u): lit-rimmed dust at the rim; crossed bodies get weakness static and cracked glass · 250 ms · a light shake",
      "reduced motion: the ring drawn at full size, still, dust settled, no shake · one frame",
    ],
  });
}

// 7 Blinding Surge -------------------------------------------------------------------
{
  const t = TARGET;
  const adj = /** @type {Pt} */ ([205, 138]);
  rows.push({
    name: "Blinding Surge",
    elite: true,
    beats: [
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 701,
        ground: sparks(t, 6, u(12), 0.4, prng(91)),
        air: skyBolt(t, { rnd: prng(92) }) + chestFlash(t, u(6), 1, prng(93)),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 702,
        ground:
          ring(t, ADJ, AIR.glow, u(3.5), 0.3) +
          ring(t, ADJ, AIR.pale, u(1.2), 0.6) +
          sparks(t, 6, u(16), 0.7, prng(91), 0.6),
        air:
          skyBolt(t, { rnd: prng(92), after: true }) +
          flare(t, 0.8, prng(94)) +
          flare(adj, 0.4, prng(95)),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 703,
        ground:
          ring(t, ADJ, AIR.glow, u(4.5), 0.35) +
          ring(t, ADJ, AIR.pale, u(1.6), 0.7) +
          sparkRing(t, ADJ, 0.7, prng(96)) +
          sparks(t, 8, u(18), 0.7, prng(91), 0.7),
        air:
          skyBolt(t, { rnd: prng(92), after: true }) +
          flare(t, 1.1, prng(94)) +
          flare(adj, 0.55, prng(95)) +
          hopArc(t, adj, { rnd: prng(97), w: u(0.8), forks: 1, a: 0.8 }),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 704,
        ground: ring(t, ADJ, AIR.glow, u(3.5), 0.25) + ring(t, ADJ, AIR.pale, u(1.2), 0.5),
        air:
          skyBolt(t, { rnd: prng(92), a: 0.8 }) +
          flare(t, 0.8, prng(94), true) +
          flare(adj, 0.45, prng(95), true),
      }),
    ],
    captions: [
      "the bolt: a sky bolt onto the target, a chest flash · 0 ms",
      "the flare: a blinding flare at the head (k 0.8), a pale ring at adjacent (40 u), the blind, a smaller flare on each adjacent foe · 80 ms",
      "against an attacker (the bonus): the flare bigger (k 1.1), a spark ring at adjacent, sparks leap to the adjacent hit · 80 ms",
      "reduced motion: a soft static glow at each head and the still ring, never a flash · one frame",
    ],
  });
}

// 8 Teinai's Wind ---------------------------------------------------------------------
{
  const t = TARGET;
  const adj = /** @type {Pt} */ ([205, 138]);
  rows.push({
    name: "Teinai's Wind",
    beats: [
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 801,
        ground: guide(t, ADJ),
        air:
          windRing(t, ADJ, 0.35, prng(111)) +
          gusts([t[0] - u(10), t[1] - u(4)], dir(CASTER, t), 3, 0.5, prng(112), 0.6),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 802,
        ground: dust(t, 6, 0.6, prng(113), 0.6),
        air: windRing(t, ADJ, 1, prng(111)) + windRing(t, ADJ * 0.6, 0.7, prng(114), 0.7),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 803,
        ground: dust(t, 6, 0.8, prng(113), 0.5),
        air:
          windRing(t, ADJ, 1, prng(111), 0.8) +
          windRing(t, ADJ * 0.6, 0.7, prng(114), 0.6) +
          steam(adj, prng(115)),
      }),
      scene({
        casterAt: CASTER,
        foes: [t, adj],
        seed: 804,
        ground: dust(t, 6, 1, prng(113), 0.35),
        air: windRing(t, ADJ * 1.1, 1, prng(111), 0.35) + steam(adj, prng(115), 0.4),
      }),
    ],
    captions: [
      "the gust: cold-white streaks (#e4eef2, no lightning) start sweeping clockwise round the target · 0 ms · dashed: the guide at adjacent",
      "the ring: a full cold wind ring at adjacent, an inner swirl at 24 u, dust lifting at the feet; cold damage to all adjacent · 150 ms",
      "a burning hit: steam bursts off that body, pale puffs rising off a last ember; fire meets wind, and it is interrupted · 150 ms",
      "aftermath: the ring widening and thinning to 0.35 alpha, the steam and dust settling · 350 ms",
    ],
  });
}

// 9 Whirlwind -----------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([125, 118]);
  const f1 = /** @type {Pt} */ ([165, 92]);
  const f2 = /** @type {Pt} */ ([96, 160]);
  const f3 = /** @type {Pt} */ ([168, 148]);
  /** Where a knocked-down attacker ends up: 12 units further out. @param {Pt} b */
  const flung = (b) => {
    const d = dir(c, b);
    return /** @type {Pt} */ ([b[0] + d[0] * u(12), b[1] + d[1] * u(12)]);
  };
  rows.push({
    name: "Whirlwind",
    beats: [
      scene({
        casterAt: c,
        foes: [f1, f2, f3],
        seed: 901,
        ground: guide(c, ADJ),
        air: spiral(c, ADJ, 0.45, prng(121)) + crackle(c, prng(122), 0.5, AIR.pale, 3),
      }),
      scene({
        casterAt: c,
        foes: [f1, f2, f3],
        seed: 902,
        ground: leaves(c, ADJ, 0.8, prng(123)) + dust(c, 8, 0.7, prng(124), 0.7),
        air:
          spiral(c, ADJ, 1, prng(121)) +
          gusts([c[0], c[1] - u(8)], [0.9, -0.44], 3, 0.5, prng(125), 0.5),
      }),
      scene({
        casterAt: c,
        foes: [f2],
        down: [flung(f1), flung(f3)],
        seed: 903,
        ground:
          leaves(c, ADJ, 1.1, prng(123), 0.8) +
          dust(c, 8, 1, prng(124), 0.5) +
          tumble(f1, flung(f1), prng(126)) +
          tumble(f3, flung(f3), prng(127)),
        air: spiral(c, ADJ * 1.1, 1, prng(121), 0.7),
      }),
      scene({
        casterAt: c,
        foes: [f1, f2, f3],
        seed: 904,
        ground: guide(c, NEAR) + leaves(c, ADJ, 0.8, prng(123), 0.8),
        air: spiral(c, ADJ, 1, prng(121), 0.8),
      }),
    ],
    captions: [
      "the spin: gust streaks start spiralling out from the caster (1.6 turns to adjacent), rim crackle · 0 ms · dashed: the guide at adjacent",
      "the whirlwind: the spiral out to adjacent (40 u), leaves and grit (two Training Ground tones) and dust flung outward · 150 ms",
      "attackers knocked down: those hits tumble 12 u outward along a short dust streak and lie flat; the others stand · 250 ms",
      "reduced motion: a still spiral, no tumble, no flung leaves · one frame · Overcast: the same spiral to nearby (81 u, outer guide)",
    ],
  });
}

// ---- dark floors --------------------------------------------------------------------

/** The slice's ground marks alone, 0.3 s after each skill, side by side. */
const marks = (/** @type {Rnd} */ rnd, /** @type {boolean} */ rimmed) => {
  /** @type {Pt[]} */
  const at = [
    [50, 62],
    [128, 62],
    [202, 58],
    [50, 160],
    [128, 160],
    [202, 160],
  ];
  const a0 = at[0] ?? [0, 0],
    a1 = at[1] ?? a0,
    a2 = at[2] ?? a0,
    a3 = at[3] ?? a0,
    a4 = at[4] ?? a0,
    a5 = at[5] ?? a0;
  let s = crackRing(a0, u(17), 0.5, 0.7, rnd, rimmed);
  s += cloudShadow(a1, 0.6, rnd, rimmed) + crackRing(a1, u(17), 0.5, 0.7, rnd, rimmed);
  s += shockwave(a2, u(30), 0.45, rnd, { dust: true, rimmed });
  let scorch =
    airScorch(a3, u(5), 0.6, 0.6, rnd, 3) +
    airScorch([a3[0] + u(16), a3[1] + u(8)], u(4), 0.6, 0.5, rnd, 3);
  if (!rimmed) scorch = scorch.replaceAll(`stroke="${AIR.rim}"`, `stroke="${AIR.scorch}"`);
  s += scorch;
  for (let i = 0; i < 9; i++) {
    const ang = rnd() * TAU,
      r = u(8 + rnd() * 14);
    s += puff(
      a4[0] + Math.cos(ang) * r,
      a4[1] + Math.sin(ang) * r * 0.55,
      u(2 + rnd() * 2.2),
      0.8,
      rimmed,
    );
  }
  s += leaves(a5, ADJ, 0.9, rnd, 0.9);
  for (let i = 0; i < 6; i++) {
    const ang = rnd() * TAU,
      r = u(6 + rnd() * 10);
    s += puff(
      a5[0] + Math.cos(ang) * r,
      a5[1] + Math.sin(ang) * r * 0.55,
      u(2 + rnd() * 2),
      0.7,
      rimmed,
    );
  }
  for (const [x, y] of at)
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(u(BODY))}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>`;
  return s;
};

/** 4v4 at game zoom on a dark floor: a chain hopping through three foes while a Thunderclap ring crosses the fourth. */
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
  let s =
    cloudShadow(f0, 0.7, rnd) +
    crackRing(f0, u(17), 0.8, 1, rnd) +
    crackRing(f1, u(17), 1, 1, rnd) +
    sparks(f0, 7, u(16), 0.7, rnd, 0.7);
  s += shockwave(f3, u(36), 0.8, rnd, { dust: true });
  for (const b of friends) s += body(b[0], b[1], S, C.friend, BODY);
  for (const b of foes) s += body(b[0], b[1], S, C.foe, BODY);
  s +=
    skyBolt(f0, { rnd, w: u(1.8), after: true }) +
    chestGlow(f0, 0.8) +
    twinArc(f0, f1, rnd) +
    chestFlash(f1, u(7), 1, rnd);
  s += twinArc(f1, f2, rnd, 0.9) + chestFlash(f2, u(6), 0.9, rnd) + fizzle(f2, rnd, 0.9);
  s += chestGlow(f3, 0.5) + staticCling(f3, rnd, 0.8);
  return s;
};

// ---- the board ------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 46 + 12; // 46: three caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 1) * ROW_H + 24;
const HEADS = [
  "lands / cast / the start",
  "hop 1 / the ring",
  "hop 2 / the bonus",
  "aftermath / reduced motion",
];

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
    `${String(rows.length + 1)}. Dark floors: the slice's ground marks on Training Ground grass and the hall flagstone`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      marks(prng(1001), false),
      "Training Ground #353926, dark-only: Invoke crack rings, the cloud shadow, Thunderclap dust, Touch scorches, Whirlwind dust and leaves",
      TRAIN,
    ],
    [
      marks(prng(1001), true),
      "the same marks with the lit rim #a996dd at 0.3 to 0.7 alpha on every ring, puff and crack, a faint edge on the shadow: all read",
      TRAIN,
    ],
    [
      marks(prng(1001), true),
      "the same on the hall flagstone #3a3834: the rim stays thin, the dark stays darker than the floor, the leaves keep two tones",
      HALL,
    ],
    [
      crowd(prng(1002)),
      "4v4 at game zoom on Training Ground: Invoke Lightning hopping through three foes while a Thunderclap ring crosses the fourth",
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
    "#5291 Air Magic chains and areas: signature study, 1.4 px/unit, caster (friend) and foes at real distances; a chain shows the hop: 60 ms per body, the last bolt already an afterimage",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "core #ffffff · pale #e9e2ff · glow #a77bff · afterimage #6f55c4 · weakness static #6a5f8a · gust #dcd9e6 · cold white #e4eef2 · steam #e8e6e2 · leaves #7f8a4a #9a8a5c · scorch #17131f with rim #a996dd · bodies 14 u, adjacent 40 u, nearby 81 u · no red, no blue; Thunderclap's light shake is the family's one",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-air-areas-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
