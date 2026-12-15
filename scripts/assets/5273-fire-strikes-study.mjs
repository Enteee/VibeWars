// Study (#5279, slice 1 of #5273): the twelve Fire Magic strikes and
// projectiles, one row per skill, four beats per row: cast (the hand or
// staff-tip beat), travel or the instant it happens, impact, aftermath.
//
// Drawn at 1.4 px per unit, near the 1080p game zoom, with the caster
// (friend ring, left) and the target (foe ring, right) at 79 units, so
// every burst is at its real size against real bodies. Bodies are
// ACTOR_RADIUS 14. Area radii are the catalog's: adjacent 40, nearby 81,
// in the area 109; a burst that leaves the panel does so in the game too.
//
// Fire family language (#5273): ember orange `#ff8a3d`, hot `#ffd23d`,
// white-hot core, soot and scorch `#140e0a`, flame licks, embers rising.
// Red and blue never large: Mind Burn's violet heart and Mind Blast's
// energy motes are a few pixels each. Everything is flat fills, polygons
// and stepped alpha rings, as SignaturePainter paints them.
//
//   node scripts/assets/5273-fire-strikes-study.mjs
//
// Writes docs/art/5273-fire-strikes-study.png and prints its byte size.

import {
  C,
  blob,
  body,
  debris,
  disc,
  f,
  flash,
  line,
  panel,
  poly,
  prng,
  render,
  rock,
  scorch,
  telegraph,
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
const VIOLET = "#a77bff";
const ENERGY = "#9fdcff";
const SMOKE = "#3a332e";
const WHITE = "#ffffff";

// ---- fire vocabulary ---------------------------------------------------------

/** One flame lick: a base-colour tongue with a hot tip. */
const lick = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ h,
  /** @type {number} */ w,
  a = 1,
) =>
  poly(
    [
      [x - w, y],
      [x, y - h],
      [x + w, y],
    ],
    C.flameBase,
    0.85 * a,
  ) +
  poly(
    [
      [x - w * 0.45, y - h * 0.1],
      [x, y - h * 0.7],
      [x + w * 0.45, y - h * 0.1],
    ],
    C.flameTip,
    0.9 * a,
  );

/** Licks standing on a ring of radius r (an ellipse, 0.55 tall, so it reads as ground). */
const licksAround = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ n,
  /** @type {number} */ h,
  /** @type {Rnd} */ rnd,
  a = 1,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rnd() * 0.3;
    const hh = h * (0.7 + rnd() * 0.6);
    s += lick(x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.55, hh, hh * 0.35, a);
  }
  return s;
};

/** Embers: small hot dots scattered in `spread`, lifted by up to `rise`. */
const embers = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ n,
  /** @type {number} */ spread,
  /** @type {number} */ rise,
  /** @type {Rnd} */ rnd,
  col = C.dangerHot,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * spread;
    const lift = rnd() * rise;
    s += disc(
      x + Math.cos(ang) * d,
      y + Math.sin(ang) * d * 0.6 - lift,
      u(1.2 + rnd() * 1.3),
      col,
      0.55 + rnd() * 0.45,
    );
  }
  return s;
};

/** A soot patch: the scorch blobs without cracks. */
const soot = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ a,
  /** @type {Rnd} */ rnd,
) =>
  poly(blob(x, y, r, 18, 0.12, rnd), C.scorch, 0.28 * a) +
  poly(blob(x, y, r * 0.65, 14, 0.15, rnd), C.scorch, 0.3 * a);

/** A fire glow with a white heart: the cast beat's unit. */
const glow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, a = 1) =>
  disc(x, y, r * 1.6, C.fireLight, 0.18 * a) +
  disc(x, y, r, C.dangerDeep, 0.6 * a) +
  disc(x, y, r * 0.58, C.dangerHot, 0.85 * a) +
  disc(x, y, r * 0.28, WHITE, 0.95 * a);

/** A lit sphere of fire: the highlight sits north-west, a shock ring at the rim. */
const sphereBurst = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  a = 1,
  ring = true,
) =>
  disc(x, y, r * 1.12, C.dangerDeep, 0.3 * a) +
  disc(x, y, r, C.dangerDeep, 0.65 * a) +
  disc(x - r * 0.12, y - r * 0.12, r * 0.74, C.dangerHot, 0.85 * a) +
  disc(x - r * 0.22, y - r * 0.22, r * 0.42, C.flameTip, 0.95 * a) +
  disc(x - r * 0.28, y - r * 0.28, r * 0.18, WHITE, a) +
  (ring
    ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.12)}" fill="none" stroke="${C.dangerHot}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.8 * a)}"/>`
    : "");

/** A thin ring. */
const ringAt = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {string} */ col,
  /** @type {number} */ w,
  /** @type {number} */ a,
  dash = "",
) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

/** Motes travelling from (x0,y0) to (x1,y1), denser near the end. */
const motes = (
  /** @type {number} */ x0,
  /** @type {number} */ y0,
  /** @type {number} */ x1,
  /** @type {number} */ y1,
  /** @type {number} */ n,
  /** @type {string} */ col,
  /** @type {Rnd} */ rnd,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt(rnd());
    const sag = Math.sin(t * Math.PI) * u(10);
    s += disc(
      x0 + (x1 - x0) * t + (rnd() - 0.5) * u(5),
      y0 + (y1 - y0) * t - sag + (rnd() - 0.5) * u(5),
      u(1 + rnd() * 1.2),
      col,
      0.5 + 0.5 * t,
    );
  }
  return s;
};

/** Smoke puffs behind a moving thing, fading with distance. */
const smokeTrail = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ bx,
  /** @type {number} */ by,
  /** @type {number} */ n,
  /** @type {number} */ r,
  /** @type {Rnd} */ rnd,
) => {
  let s = "";
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    s += disc(
      x + bx * t + (rnd() - 0.5) * u(3),
      y + by * t + (rnd() - 0.5) * u(3),
      r * (0.6 + 0.6 * t),
      SMOKE,
      0.55 * (1 - t * 0.7),
    );
  }
  return s;
};

/** A heat beam: deep outer, hot inner, short shimmer ticks across it. */
const beam = (
  /** @type {number} */ x0,
  /** @type {number} */ y0,
  /** @type {number} */ x1,
  /** @type {number} */ y1,
  /** @type {number} */ w,
  a = 1,
  hot = false,
) => {
  const dx = x1 - x0,
    dy = y1 - y0,
    len = Math.hypot(dx, dy),
    nx = -dy / len,
    ny = dx / len;
  let s =
    line(
      [
        [x0, y0],
        [x1, y1],
      ],
      C.dangerDeep,
      w * 2.2,
      0.45 * a,
    ) +
    line(
      [
        [x0, y0],
        [x1, y1],
      ],
      hot ? WHITE : C.flameTip,
      w,
      0.9 * a,
    );
  for (let i = 1; i < 7; i++) {
    const t = i / 7,
      k = (i % 2 ? 1 : -1) * w * 1.6;
    s += line(
      [
        [x0 + dx * t, y0 + dy * t],
        [x0 + dx * t + nx * k, y0 + dy * t + ny * k],
      ],
      C.dangerHot,
      u(0.8),
      0.6 * a,
    );
  }
  return s;
};

/** n tapered flame rays out to r, each with a hot core line. */
const rays = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ n,
  /** @type {number} */ w,
  a = 1,
  col = C.dangerDeep,
  core = C.flameTip,
) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const cx = Math.cos(ang),
      cy = Math.sin(ang);
    const px = -cy * w,
      py = cx * w;
    s += poly(
      [
        [x + px, y + py],
        [x + cx * r, y + cy * r],
        [x - px, y - py],
      ],
      col,
      0.8 * a,
    );
    s += line(
      [
        [x, y],
        [x + cx * r * 0.8, y + cy * r * 0.8],
      ],
      core,
      w * 0.5,
      0.9 * a,
    );
  }
  return s;
};

/** A projectile at fraction t of the way from a to b, lifted on an arc of height `arc`. */
const along = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ t, arc = 0) =>
  /** @type {Pt} */ ([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * arc,
  ]);

/** The caster's staff and its tip point. */
const staff = (/** @type {number} */ cx, /** @type {number} */ cy) => {
  const tip = /** @type {Pt} */ ([cx + u(14), cy - u(20)]);
  return { tip, art: line([[cx + u(4), cy - u(3)], tip], "#2a2219", u(1.6), 1) };
};

// ---- the scene -----------------------------------------------------------------

/**
 * One panel's scene: ground art, then bodies, then air art, so nothing in
 * the ground pass covers a body and only particles cross one.
 * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], allies?: Pt[], burning?: Pt[], seed: number }} o
 */
const scene = (o) => {
  const rnd = prng(o.seed);
  let s = o.ground ?? "";
  for (const b of o.burning ?? [])
    s += licksAround(b[0], b[1] + u(BODY) * 0.5, u(BODY) * 0.9, 6, u(7), rnd);
  s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
  for (const a of o.allies ?? []) s += body(a[0], a[1], S, C.friend, BODY);
  for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
  s += o.air ?? "";
  return s;
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const TARGET_NEAR = /** @type {Pt} */ ([150, 108]); // rows with an 81-unit burst sit a little left

/** @type {Row[]} */
const rows = [];

// 1 Fireball ---------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET_NEAR,
    st = staff(c[0], c[1]);
  const mid = along(c, t, 0.5, u(10));
  const back = [c[0] - t[0], c[1] - t[1]];
  rows.push({
    name: "Fireball",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 101,
        air:
          st.art +
          motes(c[0] + u(26), c[1] - u(30), st.tip[0], st.tip[1], 7, C.dangerHot, prng(1)) +
          glow(st.tip[0], st.tip[1], u(9)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 102,
        air:
          st.art +
          smokeTrail(mid[0], mid[1], back[0] * 0.35, back[1] * 0.35, 5, u(4), prng(2)) +
          embers(mid[0] + back[0] * 0.12, mid[1] + back[1] * 0.12, 5, u(8), u(2), prng(3)) +
          sphereBurst(mid[0], mid[1], u(5.5), 1, false) +
          disc(mid[0] + u(2), mid[1] - u(2.5), u(2.2), C.flameTip, 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 103,
        ground: soot(t[0], t[1], u(30), 0.5, prng(4)) + sphereBurst(t[0], t[1], u(81), 0.9),
        air: embers(t[0], t[1], 14, u(85), u(10), prng(5)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        burning: [],
        ground: soot(t[0], t[1], u(34), 1, prng(6)),
        air:
          smokeTrail(t[0], t[1] - u(6), u(8), -u(30), 4, u(7), prng(7)) +
          embers(t[0], t[1], 12, u(40), u(35), prng(8)),
      }),
    ],
    captions: [
      "cast: orb swells at the tip, motes gather",
      "travel: fist-sized ball, soot trail",
      "impact: lit sphere, 81 u, under bodies",
      "aftermath: embers rise, smoke, soot",
    ],
  });
}

// 2 Flare ------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    st = staff(c[0], c[1]);
  const p = along(st.tip, t, 0.55);
  const d = [t[0] - st.tip[0], t[1] - st.tip[1]],
    len = Math.hypot(d[0], d[1]),
    ux = d[0] / len,
    uy = d[1] / len,
    nx = -uy,
    ny = ux;
  const dart =
    poly(
      [
        [p[0] + ux * u(9), p[1] + uy * u(9)],
        [p[0] - ux * u(9) + nx * u(2.2), p[1] - uy * u(9) + ny * u(2.2)],
        [p[0] - ux * u(9) - nx * u(2.2), p[1] - uy * u(9) - ny * u(2.2)],
      ],
      C.dangerHot,
      1,
    ) +
    poly(
      [
        [p[0] + ux * u(8), p[1] + uy * u(8)],
        [p[0] - ux * u(5) + nx * u(1), p[1] - uy * u(5) + ny * u(1)],
        [p[0] - ux * u(5) - nx * u(1), p[1] - uy * u(5) - ny * u(1)],
      ],
      WHITE,
      0.95,
    ) +
    poly(
      [
        [p[0] - ux * u(6) + nx * u(2), p[1] - uy * u(6) + ny * u(2)],
        [p[0] - ux * u(48), p[1] - uy * u(48)],
        [p[0] - ux * u(6) - nx * u(2), p[1] - uy * u(6) - ny * u(2)],
      ],
      C.dangerDeep,
      0.5,
    );
  const pop = (/** @type {number} */ r, a = 1) =>
    rays(t[0], t[1] - u(4), r, 6, u(1.6), a, C.dangerHot, WHITE) +
    disc(t[0], t[1] - u(4), r * 0.35, WHITE, 0.95 * a);
  rows.push({
    name: "Flare",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 111,
        air:
          st.art +
          line(
            [
              [st.tip[0] - u(10), st.tip[1] + u(8)],
              [st.tip[0] - u(3), st.tip[1] + u(1)],
            ],
            C.dangerHot,
            u(1.2),
            0.6,
          ) +
          glow(st.tip[0], st.tip[1], u(4)),
      }),
      scene({ casterAt: c, foes: [t], seed: 112, air: st.art + dart }),
      scene({ casterAt: c, foes: [t], seed: 113, air: pop(u(10)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 114,
        ground:
          disc(t[0], t[1], u(40), C.dangerDeep, 0.12) +
          ringAt(t[0], t[1], u(40), C.dangerHot, u(1.4), 0.8) +
          embers(t[0], t[1], 8, u(40), u(3), prng(9)),
        air: pop(u(12), 0.8),
      }),
    ],
    captions: [
      "cast: a flick and a spark, no build-up",
      "travel: thin white dart, 48 u streak",
      "impact: a sharp six-point pop, 10 u",
      "Overcast: pop widens to a 40 u ring",
    ],
  });
}

// 3 Lava Arrows ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    st = staff(c[0], c[1]);
  const f2 = /** @type {Pt} */ ([t[0] - u(24), t[1] + u(46)]),
    f3 = /** @type {Pt} */ ([t[0] + u(12), t[1] - u(44)]);
  const foes = [t, f2, f3];
  const arrow = (/** @type {Pt} */ to, /** @type {number} */ k, /** @type {Rnd} */ rnd) => {
    const p = along(st.tip, to, 0.55, u(22));
    const q = along(st.tip, to, 0.5, u(22));
    const dx = p[0] - q[0],
      dy = p[1] - q[1],
      len = Math.hypot(dx, dy),
      ux = dx / len,
      uy = dy / len,
      nx = -uy,
      ny = ux;
    let s = "";
    for (let i = 1; i <= 3; i++)
      s += disc(
        p[0] - ux * u(5 * i) + (rnd() - 0.5) * u(2),
        p[1] - uy * u(5 * i) + u(2.5 * i),
        u(1.6 - i * 0.3),
        C.dangerDeep,
        0.9 - i * 0.2,
      );
    s += poly(
      [
        [p[0] + ux * u(6), p[1] + uy * u(6)],
        [p[0] - ux * u(4) + nx * u(3.5), p[1] - uy * u(4) + ny * u(3.5)],
        [p[0] - ux * u(4) - nx * u(3.5), p[1] - uy * u(4) - ny * u(3.5)],
      ],
      C.dangerDeep,
      1,
      `stroke="${C.rockEdge}" stroke-width="${f(u(0.5))}"`,
    );
    s += poly(
      [
        [p[0] + ux * u(4), p[1] + uy * u(4)],
        [p[0] - ux * u(2) + nx * u(1.5), p[1] - uy * u(2) + ny * u(1.5)],
        [p[0] - ux * u(2) - nx * u(1.5), p[1] - uy * u(2) - ny * u(1.5)],
      ],
      C.flameTip,
      0.95,
    );
    return s + String(k).slice(0, 0);
  };
  const splat = (/** @type {Pt} */ at, /** @type {number} */ seed, hot = true) => {
    const rnd = prng(seed);
    let s = poly(
      blob(at[0], at[1] + u(9), u(19), 12, 0.3, rnd),
      hot ? C.dangerDeep : C.scorch,
      hot ? 0.9 : 0.75,
      hot ? "" : `stroke="${C.crackEmber}" stroke-width="${f(u(0.6))}" stroke-opacity="0.7"`,
    );
    if (hot) s += poly(blob(at[0], at[1] + u(9), u(10), 10, 0.3, rnd), C.flameTip, 0.9);
    for (let i = 0; i < 5; i++) {
      const ang = rnd() * Math.PI * 2,
        d = u(20 + rnd() * 8);
      s += disc(
        at[0] + Math.cos(ang) * d,
        at[1] + u(4) + Math.sin(ang) * d * 0.6,
        u(1.5 + rnd() * 1.5),
        hot ? C.dangerDeep : C.scorch,
        0.85,
      );
    }
    return s;
  };
  rows.push({
    name: "Lava Arrows",
    beats: [
      scene({
        casterAt: c,
        foes,
        seed: 121,
        air:
          st.art +
          glow(st.tip[0], st.tip[1], u(5)) +
          disc(st.tip[0] - u(5), st.tip[1] - u(3), u(2.2), C.dangerDeep, 1) +
          disc(st.tip[0] + u(5), st.tip[1] - u(4), u(2.2), C.dangerDeep, 1) +
          disc(st.tip[0] + u(1), st.tip[1] - u(7), u(2.2), C.dangerDeep, 1),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 122,
        air: st.art + arrow(t, 0, prng(10)) + arrow(f2, 1, prng(11)) + arrow(f3, 2, prng(12)),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 123,
        ground: splat(t, 13) + splat(f2, 14) + splat(f3, 15),
        air:
          embers(t[0], t[1], 4, u(12), u(6), prng(16)) +
          embers(f2[0], f2[1], 3, u(12), u(6), prng(17)) +
          embers(f3[0], f3[1], 3, u(12), u(6), prng(18)),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 124,
        ground: splat(t, 13, false) + splat(f2, 14, false) + splat(f3, 15, false),
      }),
    ],
    captions: [
      "cast: three molten beads at the tip",
      "travel: 3 arrowheads on arcs, dripping",
      "impact: lava splats under each foe",
      "aftermath: splats cool to black, 0.8 s",
    ],
  });
}

// 4 Meteor -----------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    st = staff(c[0], c[1]),
    R = u(40);
  rows.push({
    name: "Meteor",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 131,
        ground: telegraph(t[0], t[1], R, 0.55),
        air: st.art + glow(st.tip[0], st.tip[1], u(8)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 132,
        ground: telegraph(t[0], t[1], R, 1),
        air: st.art + rock(t[0] - u(30), t[1] - u(46), S, 0.8, prng(19)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 133,
        ground: scorch(t[0], t[1], R, S, 1),
        air: flash(t[0], t[1], R, S, 0.7) + debris(t[0], t[1], R, S, 0.3, prng(20)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 134,
        ground: scorch(t[0], t[1], R, S, 0.2, 0.8),
        air: embers(t[0], t[1], 6, u(30), u(20), prng(21)),
      }),
    ],
    captions: [
      "cast: shadow grows over the last 0.5 s",
      "the #5272 rock falls on the shadow",
      "impact: flash, debris, 140 ms shake",
      "aftermath: scorch for 3 s, then fades",
    ],
  });
}

// 5 Immolate ---------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    st = staff(c[0], c[1]);
  const pillar = (/** @type {number} */ h, /** @type {Rnd} */ rnd, a = 1) =>
    licksAround(t[0], t[1] + u(8), u(18), 8, u(16), rnd, a) +
    lick(t[0] - u(13), t[1] + u(4), h * 0.7, u(7), a) +
    lick(t[0] + u(13), t[1] + u(4), h * 0.75, u(7), a) +
    lick(t[0], t[1] + u(6), h, u(12), a) +
    poly(
      [
        [t[0] - u(3), t[1]],
        [t[0], t[1] - h * 0.6],
        [t[0] + u(3), t[1]],
      ],
      WHITE,
      0.8 * a,
    );
  rows.push({
    name: "Immolate",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 141,
        ground:
          ringAt(t[0], t[1] + u(6), u(15), C.dangerDeep, u(1.2), 0.45) +
          disc(t[0], t[1] + u(6), u(15), C.fireLight, 0.1),
        air: st.art + glow(st.tip[0], st.tip[1], u(7)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 142,
        ground: pillar(u(34), prng(22)),
        air: st.art + embers(t[0], t[1] - u(20), 5, u(8), u(16), prng(23)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 143,
        ground: pillar(u(55), prng(24)) + soot(t[0], t[1] + u(6), u(16), 0.5, prng(25)),
        air: embers(t[0], t[1] - u(30), 9, u(12), u(26), prng(26)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 144,
        burning: [t],
        ground: soot(t[0], t[1] + u(6), u(17), 0.8, prng(27)),
        air: embers(t[0], t[1] - u(8), 5, u(10), u(14), prng(28)),
      }),
    ],
    captions: [
      "cast: heat ring under the target's feet",
      "0.4 s: a pillar bursts up under the feet",
      "peak: 55 u tall, white core, under body",
      "aftermath: Burning licks at the feet",
    ],
  });
}

// 6 Searing Flames (elite) -------------------------------------------------------
{
  const c = CASTER,
    t = TARGET_NEAR,
    st = staff(c[0], c[1]);
  const f2 = /** @type {Pt} */ ([t[0] - u(34), t[1] + u(40)]);
  rows.push({
    name: "Searing Flames",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, f2],
        burning: [f2],
        seed: 151,
        ground:
          ringAt(t[0], t[1], u(81), C.dangerDeep, u(1.2), 0.3) +
          disc(t[0], t[1], u(81), C.fireLight, 0.06),
        air: st.art + glow(st.tip[0], st.tip[1], u(11)),
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        seed: 152,
        ground:
          licksAround(t[0], t[1] + u(8), u(19), 9, u(16), prng(29)) +
          licksAround(f2[0], f2[1] + u(8), u(19), 9, u(16), prng(30)),
        air: st.art,
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        seed: 153,
        ground:
          licksAround(t[0], t[1] + u(8), u(20), 9, u(20), prng(31)) +
          disc(f2[0], f2[1] + u(2), u(30), C.dangerHot, 0.5) +
          disc(f2[0], f2[1] + u(2), u(22), C.flameTip, 0.8) +
          disc(f2[0], f2[1] + u(2), u(14), WHITE, 0.95) +
          ringAt(f2[0], f2[1] + u(2), u(32), WHITE, u(1.2), 0.8),
        air:
          embers(f2[0], f2[1], 12, u(30), u(28), prng(32), C.flameTip) +
          embers(t[0], t[1], 5, u(16), u(14), prng(33)),
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        burning: [t, f2],
        seed: 154,
        ground:
          soot(f2[0], f2[1] + u(4), u(26), 0.9, prng(34)) +
          soot(t[0], t[1] + u(4), u(14), 0.5, prng(35)),
        air:
          embers(t[0], t[1], 4, u(14), u(16), prng(36)) +
          embers(f2[0], f2[1], 6, u(18), u(20), prng(37)),
      }),
    ],
    captions: [
      "cast: elite glow, heat ring at 81 u",
      "flames rise around every foe hit",
      "impact: burning foe flares white-hot",
      "aftermath: all burn, big soot under flare",
    ],
  });
}

// 7 Rodgort's Invocation ---------------------------------------------------------
{
  const c = CASTER,
    t = TARGET_NEAR,
    st = staff(c[0], c[1]);
  const glyph = (/** @type {number} */ a) => {
    let s =
      disc(c[0], c[1] + u(4), u(22), C.fireLight, 0.12 * a) +
      ringAt(c[0], c[1] + u(4), u(22), C.dangerDeep, u(1.6), 0.85 * a) +
      ringAt(c[0], c[1] + u(4), u(16), C.dangerHot, u(1), 0.7 * a, `${f(u(4))} ${f(u(3))}`);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2,
        r = u(19);
      s += poly(
        [
          [c[0] + Math.cos(ang) * r, c[1] + u(4) + Math.sin(ang) * r - u(2.5)],
          [c[0] + Math.cos(ang) * r - u(2), c[1] + u(4) + Math.sin(ang) * r + u(2)],
          [c[0] + Math.cos(ang) * r + u(2), c[1] + u(4) + Math.sin(ang) * r + u(2)],
        ],
        C.dangerHot,
        0.9 * a,
      );
    }
    return s;
  };
  const vortex = (/** @type {Rnd} */ rnd, a = 1) => {
    let s = "";
    for (let k = 0; k < 3; k++) {
      const r = u(30 - k * 9),
        lift = u(k * 16),
        n = 6 - k;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + k * 0.6;
        const x = t[0] + Math.cos(ang) * r,
          y = t[1] + u(6) + Math.sin(ang) * r * 0.5 - lift;
        const h = u(16 - k * 2);
        s += poly(
          [
            [x - u(3), y],
            [x + u(6) * Math.cos(ang + 1.2), y - h],
            [x + u(3), y],
          ],
          k === 2 ? C.flameTip : C.flameBase,
          0.85 * a,
        );
        s += poly(
          [
            [x - u(1.4), y - h * 0.1],
            [x + u(4) * Math.cos(ang + 1.2), y - h * 0.7],
            [x + u(1.4), y - h * 0.1],
          ],
          k === 2 ? WHITE : C.flameTip,
          0.9 * a,
        );
      }
    }
    return s + String(rnd()).slice(0, 0);
  };
  rows.push({
    name: "Rodgort's Invocation",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 161,
        ground: glyph(1),
        air: st.art + glow(st.tip[0], st.tip[1], u(9)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 162,
        ground: glyph(0.5) + vortex(prng(38)),
        air: embers(t[0], t[1] - u(40), 8, u(14), u(16), prng(39)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 163,
        ground:
          disc(t[0], t[1], u(81), C.dangerDeep, 0.14) +
          licksAround(t[0], t[1], u(81), 16, u(14), prng(40)) +
          soot(t[0], t[1], u(24), 0.5, prng(41)),
        air:
          sphereBurst(t[0], t[1] - u(6), u(14), 0.9, false) +
          embers(t[0], t[1], 10, u(50), u(24), prng(42)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        burning: [t],
        seed: 164,
        ground:
          ringAt(t[0], t[1], u(81), C.scorch, u(8), 0.35) +
          licksAround(t[0], t[1], u(81), 16, u(9), prng(43), 0.55) +
          soot(t[0], t[1], u(26), 0.8, prng(44)),
        air: embers(t[0], t[1], 6, u(40), u(26), prng(45)),
      }),
    ],
    captions: [
      "cast: fire glyph ring under the caster",
      "a vortex twists up over the target, 0.6 s",
      "impact: collapses to a ring of fire, 81 u",
      "aftermath: ring dies, soot ring, Burning",
    ],
  });
}

// 8 Mind Burn (elite) ------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    st = staff(c[0], c[1]);
  const head = /** @type {Pt} */ ([t[0], t[1] - HEAD]);
  const headBurst = (/** @type {number} */ r, violet = false, a = 1) =>
    sphereBurst(head[0], head[1], r, a, false) +
    rays(head[0], head[1], r * 1.9, 6, r * 0.22, 0.8 * a) +
    (violet ? disc(head[0] - r * 0.1, head[1] - r * 0.1, r * 0.11, VIOLET, 0.95) : "");
  rows.push({
    name: "Mind Burn",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 171,
        air: st.art + glow(c[0], c[1] - HEAD, u(7)) + disc(c[0], c[1] - HEAD, u(1.8), VIOLET, 0.9),
      }),
      scene({ casterAt: c, foes: [t], seed: 172, air: glow(head[0], head[1], u(8)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 173,
        ground: ringAt(t[0], t[1], u(40), C.dangerDeep, u(1), 0.4),
        air: headBurst(u(14)) + embers(head[0], head[1], 8, u(24), u(10), prng(46)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        burning: [t],
        seed: 174,
        ground: ringAt(t[0], t[1], u(40), C.dangerDeep, u(1), 0.4),
        air: headBurst(u(22), true) + embers(head[0], head[1], 12, u(34), u(14), prng(47)),
      }),
    ],
    captions: [
      "cast: head glows, a violet point",
      "instant: a glow at the target's head",
      "impact: burst at head height, 40 u ring",
      "energy bonus: doubled, violet point",
    ],
  });
}

// 9 Mind Blast (elite) -----------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const head = /** @type {Pt} */ ([t[0], t[1] - HEAD]),
    chead = /** @type {Pt} */ ([c[0], c[1] - HEAD]);
  const concussion = (/** @type {number} */ r, a = 1) =>
    disc(head[0], head[1], r, C.dangerHot, 0.7 * a) +
    disc(head[0], head[1], r * 0.6, WHITE, 0.95 * a) +
    ringAt(head[0], head[1], r * 1.4, WHITE, u(1.4), 0.8 * a) +
    ringAt(head[0], head[1], r * 1.9, C.dangerHot, u(1.2), 0.55 * a) +
    ringAt(head[0], head[1], r * 2.4, C.dangerDeep, u(1), 0.35 * a);
  rows.push({
    name: "Mind Blast",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 181,
        air: glow(chead[0], chead[1], u(7)) + disc(chead[0], chead[1], u(3), WHITE, 1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 182,
        air:
          disc(head[0], head[1], u(6), WHITE, 0.9) + disc(head[0], head[1], u(9), C.dangerHot, 0.5),
      }),
      scene({ casterAt: c, foes: [t], seed: 183, air: concussion(u(12)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 184,
        air:
          concussion(u(9), 0.45) +
          motes(head[0], head[1], chead[0], chead[1], 9, ENERGY, prng(48)) +
          disc(chead[0], chead[1], u(4), ENERGY, 0.6),
      }),
    ],
    captions: [
      "cast: white-hot glow at the head",
      "instant: a white point at the target's head",
      "impact: concussive flash, 3 shock rings",
      "energy gain: 9 small motes stream back",
    ],
  });
}

// 10 Glowing Gaze ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const eyes = /** @type {Pt} */ ([c[0] + u(4), c[1] - HEAD]),
    head = /** @type {Pt} */ ([t[0] - u(4), t[1] - HEAD]);
  const eyeGlow = (/** @type {number} */ a) =>
    disc(eyes[0], eyes[1], u(5), C.fireLight, 0.3 * a) +
    disc(eyes[0] - u(2.2), eyes[1], u(1.5), C.dangerHot, a) +
    disc(eyes[0] + u(2.2), eyes[1], u(1.5), C.dangerHot, a);
  rows.push({
    name: "Glowing Gaze",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 191, air: eyeGlow(1) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 192,
        air: eyeGlow(1) + beam(eyes[0], eyes[1], head[0], head[1], u(1.5)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        burning: [t],
        seed: 193,
        air:
          eyeGlow(1) +
          beam(eyes[0], eyes[1], head[0], head[1], u(2.6), 1, true) +
          glow(head[0], head[1], u(8)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        burning: [t],
        seed: 194,
        air:
          eyeGlow(0.7) +
          beam(eyes[0], eyes[1], head[0], head[1], u(1.2), 0.35) +
          motes(head[0], head[1], eyes[0], eyes[1], 10, C.dangerHot, prng(49)),
      }),
    ],
    captions: [
      "cast: the caster's eyes glow",
      "a thin heat beam, 0.25 s, shimmer ticks",
      "Burning target: the beam goes white-hot",
      "energy: motes return along the beam",
    ],
  });
}

// 11 Phoenix ---------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET_NEAR,
    st = staff(c[0], c[1]);
  const ally = /** @type {Pt} */ ([t[0] - u(36), t[1] + u(44)]);
  const bird = (
    /** @type {Pt} */ p,
    /** @type {number} */ wing,
    /** @type {number} */ ux,
    /** @type {number} */ uy,
    a = 1,
  ) => {
    const nx = -uy,
      ny = ux;
    const w = (/** @type {number} */ sgn) =>
      poly(
        [
          [p[0] + ux * u(2), p[1] + uy * u(2)],
          [p[0] + nx * sgn * wing - ux * wing * 0.45, p[1] + ny * sgn * wing - uy * wing * 0.45],
          [p[0] - ux * u(5), p[1] - uy * u(5)],
        ],
        C.dangerDeep,
        0.9 * a,
      ) +
      poly(
        [
          [p[0] + ux * u(1), p[1] + uy * u(1)],
          [
            p[0] + nx * sgn * wing * 0.75 - ux * wing * 0.3,
            p[1] + ny * sgn * wing * 0.75 - uy * wing * 0.3,
          ],
          [p[0] - ux * u(3), p[1] - uy * u(3)],
        ],
        C.dangerHot,
        0.9 * a,
      );
    let s = w(1) + w(-1);
    s +=
      disc(p[0], p[1], u(4.5), C.dangerDeep, a) +
      disc(p[0] + ux * u(1), p[1] + uy * u(1), u(2.8), C.flameTip, a) +
      disc(p[0] + ux * u(1.5), p[1] + uy * u(1.5), u(1.3), WHITE, a);
    s += poly(
      [
        [p[0] + ux * u(4), p[1] + uy * u(4) + nx * u(2)],
        [p[0] + ux * u(9), p[1] + uy * u(9)],
        [p[0] + ux * u(4) - nx * u(2), p[1] + uy * u(4) - ny * u(2)],
      ],
      C.dangerHot,
      a,
    );
    for (let i = 1; i <= 3; i++)
      s += poly(
        [
          [p[0] - ux * u(4), p[1] - uy * u(4)],
          [
            p[0] - ux * u(4 + 7 * i) + nx * u(3 * (i - 2)),
            p[1] - uy * u(4 + 7 * i) + ny * u(3 * (i - 2)),
          ],
          [p[0] - ux * u(6), p[1] - uy * u(6)],
        ],
        C.dangerHot,
        0.6 * a,
      );
    return s;
  };
  const d = [t[0] - st.tip[0], t[1] - st.tip[1]],
    len = Math.hypot(d[0], d[1]),
    ux = d[0] / len,
    uy = d[1] / len;
  const mid = along(st.tip, t, 0.5, u(6));
  rows.push({
    name: "Phoenix",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        allies: [ally],
        seed: 201,
        air:
          st.art +
          glow(st.tip[0], st.tip[1], u(8)) +
          poly(
            [
              [st.tip[0] - u(2), st.tip[1]],
              [st.tip[0] - u(14), st.tip[1] - u(8)],
              [st.tip[0] - u(3), st.tip[1] - u(4)],
            ],
            C.dangerHot,
            0.7,
          ) +
          poly(
            [
              [st.tip[0] + u(2), st.tip[1]],
              [st.tip[0] + u(14), st.tip[1] - u(8)],
              [st.tip[0] + u(3), st.tip[1] - u(4)],
            ],
            C.dangerHot,
            0.7,
          ),
      }),
      scene({
        casterAt: c,
        foes: [t],
        allies: [ally],
        seed: 202,
        air:
          st.art +
          embers(mid[0] - ux * u(22), mid[1] - uy * u(22), 7, u(14), u(4), prng(50)) +
          bird(mid, u(26), ux, uy),
      }),
      scene({
        casterAt: c,
        foes: [t],
        allies: [ally],
        seed: 203,
        ground: soot(t[0], t[1], u(20), 0.4, prng(51)),
        air:
          bird(/** @type {Pt} */ ([t[0], t[1] - u(10)]), u(60), 0, -1, 0.95) +
          sphereBurst(t[0], t[1] - u(10), u(16), 1) +
          embers(t[0], t[1], 12, u(60), u(20), prng(52)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        allies: [ally],
        seed: 204,
        ground: soot(t[0], t[1], u(22), 0.7, prng(53)),
        air:
          embers(ally[0], ally[1] - u(10), 10, u(14), u(26), prng(54)) +
          embers(c[0], c[1] - u(10), 6, u(12), u(22), prng(55)) +
          embers(t[0], t[1], 6, u(40), u(26), prng(56)),
      }),
    ],
    captions: [
      "cast: an orb with two wing hints",
      "travel: flaming bird, feather-ember trail",
      "impact: bursts with 60 u wings",
      "Overcast heals: gold embers onto allies",
    ],
  });
}

// 12 Star Burst (elite, touch) ---------------------------------------------------
{
  const c = /** @type {Pt} */ ([96, 128]);
  const t = /** @type {Pt} */ ([c[0] + u(30), c[1] - u(12)]);
  const f2 = /** @type {Pt} */ ([c[0] + u(56), c[1] + u(34)]);
  const touch = /** @type {Pt} */ ([(c[0] + t[0]) / 2 + u(1), (c[1] + t[1]) / 2 - u(4)]);
  const hand = /** @type {Pt} */ ([c[0] + u(12), c[1] - u(6)]);
  rows.push({
    name: "Star Burst",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, f2],
        seed: 211,
        air:
          glow(hand[0], hand[1], u(8)) +
          rays(hand[0], hand[1], u(12), 4, u(1), 0.7, C.dangerHot, WHITE),
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        seed: 212,
        air: glow(touch[0], touch[1], u(10)) + rays(touch[0], touch[1], u(18), 8, u(1.6), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        seed: 213,
        ground:
          disc(touch[0], touch[1], u(109), C.dangerDeep, 0.08) +
          rays(touch[0], touch[1], u(109), 8, u(4), 0.95),
        air:
          sphereBurst(touch[0], touch[1], u(12), 1, false) +
          embers(touch[0], touch[1], 16, u(90), u(10), prng(57)),
      }),
      scene({
        casterAt: c,
        foes: [t, f2],
        burning: [t, f2],
        seed: 214,
        ground:
          rays(touch[0], touch[1], u(100), 8, u(3), 0.6, C.scorch, C.scorch) +
          soot(touch[0], touch[1], u(14), 0.8, prng(58)),
        air: embers(touch[0], touch[1], 10, u(60), u(24), prng(59)),
      }),
    ],
    captions: [
      "cast: the hand blazes (touch range)",
      "the touch: heart ignites, rays begin",
      "impact: 8 flame rays to 109 u, on the ground",
      "aftermath: 8 soot rays fade, foes burn",
    ],
  });
}

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 22 + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + rows.length * ROW_H + 24;
const HEADS = ["cast", "travel / the instant", "impact", "aftermath"];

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
    "#5279 Fire Magic strikes and projectiles: signature study, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 8,
    "sun from the north-west · fire #ff8a3d #ffd23d #ffe890 · base #d8401a · soot #140e0a · violet and energy motes ≤ 3 px · bodies 14 u, areas 40 / 81 / 109 u",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-fire-strikes-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
