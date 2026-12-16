// Fire vocabulary shared by the Fire Magic signature studies (#5273):
// licks, embers, soot, glows, lit spheres, rings, motes, smoke, beams and
// rays, all flat fills, polygons and stepped alpha rings, as
// SignaturePainter paints them. It came out of 5273-fire-strikes-study.mjs
// (#5279) so the areas board (#5280) draws the same flame as the strikes.

import { C, blob, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const WHITE = "#ffffff";
const SMOKE = "#3a332e";

/** The vocabulary at `S` px per unit: `u` converts units to px. */
export const fireVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;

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

  return {
    u,
    lick,
    licksAround,
    embers,
    soot,
    glow,
    sphereBurst,
    ringAt,
    motes,
    smokeTrail,
    beam,
    rays,
    along,
    staff,
  };
};
