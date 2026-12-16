// The Dark vocabulary for the signature studies (#5273): the shapes the
// first Necromancer slice (Blood Magic life-steal and strikes, #5332) draws,
// at a given scale, so the later Dark boards (Blood enchantments and wells,
// Death Magic, Curses, Soul Reaping) draw the same smoke.
//
// Dark is taking: things are drawn out of the victim and pulled toward the
// caster, against Holy's light from above and Fire's burst outward. Smoke
// curls down and pools; nothing rises. Every shape is a flat fill, a
// polyline or a stepped-alpha disc, which is all the renderer's
// SignaturePainter has.
//
// Colour: desaturated violet smoke (#4a3660) over a violet-black core
// (#1e1626), with a lit violet rim (#8d74a8) on floors darker than the
// smoke, the #5289 rule. Blood is a dark wine maroon (#6e1a2c), only in
// droplets, thin threads and short drips, always wrapped in the smoke: never
// a pool, a flash or an area, because red marks foes (FOE_COLOUR #ff7b72)
// and is never large. The sickly green (#8fae4f) is Lifebane's and Wallow's
// tint, strokes and a few discs. Nothing is blue.

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const darkVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;

  // The Dark palette. `smoke` is the body of every tendril and curl,
  // `deep` its violet-black core and the colour of a claw, a fang, a stake
  // and a slash, `rim` the lit edge a tendril or pool gets on a dark floor.
  // `maroon` is the droplet, `maroonDeep` its shadow half, `maroonLit` the
  // one-pixel light on it. `green` and `greenDeep` are Lifebane's and
  // Wallow's tint. `pulse` is the pale violet beat at the caster's hand
  // when a thread arrives. `foe` is FOE_COLOUR, drawn beside the maroon to
  // prove they read apart.
  const DARK = {
    smoke: "#4a3660",
    deep: "#1e1626",
    rim: "#8d74a8",
    maroon: "#6e1a2c",
    maroonDeep: "#3d0e18",
    maroonLit: "#a04458",
    green: "#8fae4f",
    greenDeep: "#4d6b2a",
    pulse: "#b9a0d8",
    foe: C.foe,
  };

  // The two darkest shipped floors (#5287 board), where violet-black is the
  // risk, and two pale ones: the coast's wet sand (library WET_SAND) and the
  // heavenly act tone (ACT_TONES.heavenly.ground).
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };
  const HEAVENLY = { fill: "#e8dfc8", dark: "#d8ceb4", light: "#f2ead6" };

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

  /** @param {Pt} p @param {Pt} d @param {number} k */
  const step = (p, d, k) => /** @type {Pt} */ ([p[0] + d[0] * k, p[1] + d[1] * k]);

  /** The normal of a direction (left-hand). @param {Pt} d */
  const perp = (d) => /** @type {Pt} */ ([-d[1], d[0]]);

  /** The caster's hand: on the body rim toward the target, a touch high. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => {
    const d = dir(c, t);
    return /** @type {Pt} */ ([c[0] + d[0] * u(13), c[1] + d[1] * u(13) - u(3)]);
  };

  /** The head point of a body. @param {Pt} b */
  const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

  /** The eyes: a touch below the head point, toward `t`. @param {Pt} b @param {Pt} t */
  const eyes = (b, t) => {
    const d = dir(b, t);
    return /** @type {Pt} */ ([b[0] + d[0] * u(4), b[1] - HEAD + u(5)]);
  };

  /** The chest: a touch above the body centre. @param {Pt} b */
  const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - u(4)]);

  /** The neck and the shoulder on the side facing `from`. @param {Pt} b @param {Pt} from */
  const neck = (b, from) => {
    const d = dir(b, from);
    return /** @type {Pt} */ ([b[0] + d[0] * u(4), b[1] - u(11)]);
  };
  /** @param {Pt} b @param {Pt} from */
  const shoulder = (b, from) => {
    const d = dir(b, from);
    return /** @type {Pt} */ ([b[0] + d[0] * u(11), b[1] - u(5)]);
  };

  /** The feet: the south rim of the body, where smoke pools. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.85]);

  /** @param {Pt} c @param {number} rx @param {number} ry @param {string} fill @param {number} a */
  const ellipse = (c, rx, ry, fill, a) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" fill-opacity="${f(a)}"/>`;

  // ---- smoke ---------------------------------------------------------------------

  /**
   * The points of a wavering path from `a` to `b`: `n` segments, a sine
   * wave of `amp` units across it plus jitter, sagging `sag` units down in
   * the middle (smoke hangs). `upTo` cuts it at that fraction.
   * @param {Pt} a @param {Pt} b @param {number} amp @param {number} sag @param {Rnd} rnd @param {number} [upTo] @param {number} [n]
   */
  const wavePath = (a, b, amp, sag, rnd, upTo = 1, n = 14) => {
    const d = dir(a, b),
      nn = perp(d);
    const pts = /** @type {Pt[]} */ ([]);
    const phase = rnd() * TAU;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * upTo;
      const w =
        Math.sin(t * TAU * 1.5 + phase) * u(amp) * Math.sin(t * Math.PI) +
        (rnd() - 0.5) * u(amp) * 0.4;
      const p = along(a, b, t, -Math.sin(t * Math.PI) * u(sag));
      pts.push(step(p, nn, w));
    }
    return pts;
  };

  /**
   * A smoke tendril along `pts`: the deep core wide and soft, the violet
   * smoke over it, and the lit rim when `rimmed`. `w` is the body width.
   * @param {Pt[]} pts @param {number} w @param {number} [a] @param {boolean} [rimmed]
   */
  const tendril = (pts, w, a = 1, rimmed = false) => {
    let s =
      line(pts, DARK.deep, u(w) * 1.8, 0.45 * a) +
      line(pts, DARK.smoke, u(w), 0.9 * a) +
      line(pts, DARK.deep, u(w) * 0.35, 0.8 * a);
    if (rimmed) s += line(pts, DARK.rim, u(w) * 0.9 + u(1.2), 0.28 * a);
    return s;
  };

  /**
   * A maroon droplet: a 1.4 u disc with its shadow half and a one-pixel
   * light, stretched along `d` by `v` (its speed) into a short streak.
   * @param {Pt} p @param {number} r @param {Pt} [d] @param {number} [v] @param {number} [a]
   */
  const droplet = (p, r, d = [0, 1], v = 0, a = 1) => {
    let s = "";
    if (v > 0) {
      const tail = step(p, d, -u(r) * (1 + v * 3));
      s +=
        line([tail, p], DARK.maroonDeep, u(r) * 1.1, 0.7 * a) +
        line([tail, p], DARK.maroon, u(r) * 0.7, 0.9 * a);
    }
    s +=
      disc(p[0], p[1], u(r) * 1.15, DARK.maroonDeep, 0.85 * a) +
      disc(p[0], p[1], u(r) * 0.85, DARK.maroon, a) +
      disc(p[0] - u(r) * 0.3, p[1] - u(r) * 0.3, u(r) * 0.3, DARK.maroonLit, 0.9 * a);
    return s;
  };

  /**
   * The life thread: smoke from `from` (the body) to `to` (the caster's
   * hand) with maroon droplets inside it, bunched near the body and
   * streaked near the hand (it accelerates as it arrives), and the dark
   * pulse at the hand once it does. `k` is how far it has got (0..1),
   * `thick` the touch version (shorter, wider, more drops).
   * @param {Pt} from @param {Pt} to @param {Rnd} rnd @param {{ k?: number, thick?: boolean, rimmed?: boolean, a?: number }} [o]
   */
  const lifeThread = (from, to, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    const w = o.thick ? 4 : 2.4;
    const pts = wavePath(from, to, o.thick ? 2 : 3.5, o.thick ? 1 : 3, rnd, k);
    let s = tendril(pts, w, a, o.rimmed);
    const n = o.thick ? 9 : 8;
    const d = dir(from, to);
    for (let i = 0; i < n; i++) {
      const t = Math.pow((i + 0.5) / n, 0.65) * k;
      if (t > k) continue;
      const idx = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
      const p = /** @type {Pt} */ (pts[idx]);
      const q = step(p, perp(d), (rnd() - 0.5) * u(w) * 0.6);
      s += droplet(q, 1.1 + rnd() * 0.5, d, t > 0.55 ? (t - 0.55) * 2 : 0, a);
    }
    if (k >= 1) s += darkPulse(to, o.thick ? 7 : 5, a);
    return s;
  };

  /**
   * The dark pulse at the caster's hand when a thread arrives: a violet-black
   * disc with a pale violet ring.
   * @param {Pt} p @param {number} r @param {number} [a]
   */
  const darkPulse = (p, r, a = 1) =>
    disc(p[0], p[1], u(r) * 1.3, DARK.deep, 0.5 * a) +
    disc(p[0], p[1], u(r), DARK.smoke, 0.9 * a) +
    `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(r) * 0.8)}" fill="none" stroke="${DARK.pulse}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.85 * a)}"/>` +
    disc(p[0], p[1], u(r) * 0.3, DARK.pulse, 0.9 * a);

  /**
   * Smoke that curls down and pools: `n` curls from `p`, each a chain of
   * discs wandering downward and thinning, and a pool ellipse under them
   * at `floorY` that grows with `k`, then fades with `a`. On a dark floor
   * (`rimmed`) the pool and the curls get the lit rim.
   * @param {Pt} p @param {number} n @param {number} floorY @param {Rnd} rnd @param {number} [k] @param {boolean} [rimmed] @param {number} [a]
   */
  const darkSmoke = (p, n, floorY, rnd, k = 1, rimmed = false, a = 1) => {
    let s = smokePool([p[0], floorY], 9 * k + 3, 0.8 * a, rimmed);
    for (let i = 0; i < n; i++) {
      let x = p[0] + (rnd() - 0.5) * u(8),
        y = p[1];
      const drift = (rnd() - 0.5) * u(3);
      const steps = 5;
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        const r = u(3.2) * (1 - t * 0.6) * (0.6 + 0.4 * k);
        s +=
          disc(x, y, r * 1.3, DARK.deep, 0.35 * a) +
          disc(x, y, r, DARK.smoke, 0.8 * a * (1 - t * 0.4));
        if (rimmed) s += disc(x - r * 0.3, y - r * 0.3, r * 0.45, DARK.rim, 0.35 * a);
        x += drift + Math.sin(t * TAU + i) * u(1.5);
        y += (floorY - p[1]) * (0.22 + rnd() * 0.08) * k;
      }
    }
    return s;
  };

  /** A smoke pool on the ground, `r` units, with the lit rim when `rimmed`. @param {Pt} c @param {number} r @param {number} [a] @param {boolean} [rimmed] */
  const smokePool = (c, r, a = 1, rimmed = false) => {
    let s =
      ellipse(c, u(r) * 1.2, u(r) * 0.5, DARK.deep, 0.4 * a) +
      ellipse(c, u(r), u(r) * 0.42, DARK.smoke, 0.75 * a) +
      ellipse(c, u(r) * 0.5, u(r) * 0.2, DARK.deep, 0.6 * a);
    if (rimmed)
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(u(r))}" ry="${f(u(r) * 0.42)}" fill="none" stroke="${DARK.rim}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.45 * a)}"/>`;
    return s;
  };

  /** `n` droplets scattered to `R` units round `p`, falling (streaked down). @param {Pt} p @param {number} n @param {number} R @param {Rnd} rnd @param {number} [a] */
  const dropSpray = (p, n, R, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const an = rnd() * TAU,
        d = rnd() * u(R);
      const q = /** @type {Pt} */ ([p[0] + Math.cos(an) * d, p[1] + Math.sin(an) * d * 0.7]);
      s += droplet(q, 1 + rnd() * 0.5, [0, 1], rnd() * 0.5, a);
    }
    return s;
  };

  /** Drips running down from `p`: `n` short vertical streaks with a droplet at the end. @param {Pt} p @param {number} n @param {Rnd} rnd @param {number} [len] @param {number} [a] */
  const drips = (p, n, rnd, len = 6, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = p[0] + (i - (n - 1) / 2) * u(2.6) + (rnd() - 0.5) * u(1);
      const L = u(len) * (0.5 + rnd() * 0.5);
      const top = /** @type {Pt} */ ([x, p[1]]),
        end = /** @type {Pt} */ ([x, p[1] + L]);
      s +=
        line([top, end], DARK.maroonDeep, u(1.2), 0.8 * a) +
        line([top, end], DARK.maroon, u(0.7), 0.9 * a) +
        droplet(end, 1, [0, 1], 0, a);
    }
    return s;
  };

  // ---- the strikes ---------------------------------------------------------------

  /**
   * The gaze: a narrow violet-black beam from the caster's eyes to the
   * target's chest, a pale violet line in its heart.
   * @param {Pt} from @param {Pt} to @param {number} [w] @param {number} [a]
   */
  const gazeBeam = (from, to, w = 2.2, a = 1) =>
    line([from, to], DARK.deep, u(w) * 1.8, 0.5 * a) +
    line([from, to], DARK.smoke, u(w), 0.9 * a) +
    line([from, to], DARK.pulse, u(w) * 0.25, 0.7 * a) +
    disc(from[0], from[1], u(2), DARK.pulse, 0.9 * a);

  /**
   * A clawed shadow hand closing on the chest: a palm disc and five claws
   * curling in, `k` how closed (0 open, 1 closed).
   * @param {Pt} b @param {Pt} from the caster, so the hand comes from that side @param {number} [k]
   */
  const clawHand = (b, from, k = 1) => {
    const c = chest(b);
    const d = dir(from, b);
    const nn = perp(d);
    let s =
      disc(c[0], c[1], u(7.5), DARK.deep, 0.55) +
      disc(c[0], c[1], u(5.5), DARK.smoke, 0.95) +
      disc(c[0] - u(1.5), c[1] - u(1.5), u(2.2), DARK.rim, 0.35) +
      disc(c[0], c[1], u(2.4), DARK.deep, 0.95);
    for (let i = 0; i < 5; i++) {
      const spread = (i - 2) * 0.5;
      const base = step(step(c, nn, spread * u(6)), d, u(-1.5));
      const reach = u(12) * (1 - 0.3 * k);
      const dd = /** @type {Pt} */ ([
        d[0] * Math.cos(spread) - d[1] * Math.sin(spread),
        d[0] * Math.sin(spread) + d[1] * Math.cos(spread),
      ]);
      const mid = step(base, dd, reach * 0.6),
        tip = step(step(base, dd, reach), nn, -spread * u(3) * k);
      // each claw is lit along its back so it reads on the dark body
      const back = step(mid, nn, -Math.sign(spread || 1) * u(0.9));
      s +=
        line([base, mid, tip], DARK.deep, u(3.2), 0.7) +
        line([base, mid, tip], DARK.smoke, u(1.8), 0.95) +
        line([base, back, tip], DARK.rim, u(0.7), 0.7) +
        disc(tip[0], tip[1], u(1), DARK.deep, 1);
    }
    return s;
  };

  /**
   * Two fang marks, at the neck and the shoulder facing the caster, each a
   * dark wedge pair with drips running down.
   * @param {Pt} b @param {Pt} from @param {Rnd} rnd @param {number} [k] 0 the bite, 1 with the drips run
   */
  const fangMarks = (b, from, rnd, k = 1) => {
    let s = "";
    for (const p of [neck(b, from), shoulder(b, from)]) {
      for (const dx of [-1, 1]) {
        const x = p[0] + dx * u(3);
        // a dark wedge with a lit rim, so it reads on the dark body
        s += poly(
          [
            [x - u(2.2), p[1] - u(4.5)],
            [x + u(2.2), p[1] - u(4.5)],
            [x, p[1] + u(2.5)],
          ],
          DARK.rim,
          0.8,
        );
        s += poly(
          [
            [x - u(1.6), p[1] - u(4)],
            [x + u(1.6), p[1] - u(4)],
            [x, p[1] + u(1.8)],
          ],
          DARK.deep,
          1,
        );
        s += poly(
          [
            [x - u(0.7), p[1] - u(3.2)],
            [x + u(0.7), p[1] - u(3.2)],
            [x, p[1] + u(0.2)],
          ],
          DARK.smoke,
          0.9,
        );
      }
      s += drips([p[0], p[1] + u(2)], 2, rnd, 4 + 4 * k);
    }
    return s;
  };

  /**
   * A bat-like shape heading along `d`: a dark body and two scalloped
   * wings, `flap` 0..1 (down..up), `r` the half-span in units.
   * @param {Pt} p @param {Pt} d @param {number} r @param {number} [flap] @param {number} [a]
   */
  const bat = (p, d, r, flap = 0.5, a = 1) => {
    const nn = perp(d);
    const R = u(r);
    const lift = (flap - 0.5) * R * 0.9;
    const wing = (/** @type {number} */ side) => {
      const w1 = step(step(p, nn, side * R * 0.45), d, -R * 0.25 + lift * 0.3);
      const w2 = step(step(p, nn, side * R), d, -R * 0.1 + lift);
      const w3 = step(step(p, nn, side * R * 0.75), d, -R * 0.55 + lift * 0.4);
      const w4 = step(step(p, nn, side * R * 0.35), d, -R * 0.45);
      return [p, w1, w2, w3, w4];
    };
    let s = poly(wing(1), DARK.deep, 0.9 * a) + poly(wing(-1), DARK.deep, 0.9 * a);
    s +=
      poly(
        wing(1).map((q) => along(p, q, 0.7)),
        DARK.smoke,
        0.7 * a,
      ) +
      poly(
        wing(-1).map((q) => along(p, q, 0.7)),
        DARK.smoke,
        0.7 * a,
      );
    // the leading edge of each wing is lit, so the swarm reads on a dark floor
    const [, l1, l2] = wing(1),
      [, r1, r2] = wing(-1);
    s += line([l2, l1, p, r1, r2], DARK.rim, u(0.5), 0.55 * a);
    s += disc(p[0], p[1], R * 0.22, DARK.deep, a);
    return s;
  };

  /**
   * A small swarm flitting from `from` toward `to`, its centre at fraction
   * `t` of the way: `n` bats scattered round it with different flaps.
   * @param {Pt} from @param {Pt} to @param {number} n @param {number} t @param {Rnd} rnd @param {number} [a]
   */
  const swarm = (from, to, n, t, rnd, a = 1) => {
    const d = dir(from, to);
    let s = "";
    for (let i = 0; i < n; i++) {
      const tt = Math.max(0.05, Math.min(0.95, t + (rnd() - 0.5) * 0.2));
      const p = step(along(from, to, tt, u(8) + rnd() * u(10)), perp(d), (rnd() - 0.5) * u(10));
      s += bat(p, d, 4 + rnd() * 2, rnd(), a);
    }
    return s;
  };

  /**
   * A tendril lashing out from the caster's feet to a foe: more sag, a
   * hooked tip at the body.
   * @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {boolean} [rimmed]
   */
  const lash = (c, t, rnd, k = 1, rimmed = false) => {
    const from = feet(c);
    const pts = wavePath(from, t, 5, -4, rnd, k, 16);
    let s = tendril(pts, 3, 1, rimmed);
    if (k >= 1) {
      const end = /** @type {Pt} */ (pts[pts.length - 1]);
      const d = dir(from, t);
      const hook = [end, step(step(end, d, u(3)), perp(d), u(3)), step(end, perp(d), u(5))];
      s += line(hook, DARK.deep, u(2.6), 0.8) + line(hook, DARK.smoke, u(1.4), 0.95);
    }
    return s;
  };

  /**
   * Ravenous Gaze's maw: the gaze beam widening from the caster's eyes into
   * a jagged dark cone round the target, `R` units across at its mouth,
   * with teeth along the rim.
   * @param {Pt} from @param {Pt} to @param {number} R @param {Rnd} rnd @param {number} [a]
   */
  const maw = (from, to, R, rnd, a = 1) => {
    const d = dir(from, to),
      nn = perp(d);
    const mouth = step(to, d, u(R) * 0.35);
    const outer = /** @type {Pt[]} */ ([step(from, d, u(10))]);
    const teeth = /** @type {Pt[]} */ ([]);
    const nTeeth = 9;
    for (let i = 0; i <= nTeeth; i++) {
      const an = -Math.PI / 2 + (i / nTeeth) * Math.PI;
      const rr = u(R) * (i % 2 === 0 ? 1 : 0.78) * (0.95 + rnd() * 0.1);
      const q = step(step(mouth, nn, Math.sin(an) * rr), d, Math.cos(an) * rr * 0.6);
      teeth.push(q);
    }
    outer.push(...teeth);
    let s = poly(outer, DARK.deep, 0.55 * a);
    const inner = outer.map((q, i) => (i === 0 ? q : along(mouth, q, 0.72)));
    s += poly(inner, DARK.smoke, 0.75 * a);
    s += gazeBeam(from, to, 3, a);
    for (const q of teeth) s += disc(q[0], q[1], u(1.4), DARK.deep, 0.9 * a);
    return s;
  };

  /**
   * Shadow Strike's slash: a blade-shaped smoke crescent across the body
   * from the upper far side to the lower near side, smoke curling down from
   * its lower end.
   * @param {Pt} b @param {Pt} from @param {Rnd} rnd @param {number} [k] @param {boolean} [rimmed]
   */
  const slash = (b, from, rnd, k = 1, rimmed = false) => {
    const d = dir(from, b);
    const nn = perp(d);
    const r = u(BODY);
    const a0 = step(step(b, nn, -r * 1.1), d, -r * 0.6),
      a1 = step(step(b, nn, r * 1.1), d, r * 0.5);
    const c = step(along(a0, a1, 0.5), d, -r * 0.5);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * k;
      pts.push(along(along(a0, c, t), along(c, a1, t), t));
    }
    let s =
      line(pts, DARK.deep, u(6), 0.7) +
      line(pts, DARK.smoke, u(3.2), 0.95) +
      line(pts.slice(0, Math.max(2, Math.round(pts.length * 0.7))), DARK.deep, u(1.2), 0.9);
    // the blade's upper edge is lit: a touch on any floor, more on a dark one
    const edge = pts.map((q) => step(q, nn, -u(1.3)));
    s += line(edge, DARK.rim, u(0.7), rimmed ? 0.55 : 0.3);
    if (k >= 1)
      s += darkSmoke(
        /** @type {Pt} */ (pts[pts.length - 1]),
        2,
        feet(b)[1] + u(4),
        rnd,
        0.7,
        rimmed,
        0.8,
      );
    return s;
  };

  /**
   * Lifebane Strike's stake: a downward spike of smoke driven into the body
   * from above the head, green-tinged smoke at its base.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] 0 raised, 1 driven
   */
  const stake = (b, rnd, k = 1) => {
    const top = /** @type {Pt} */ ([b[0] + u(2), b[1] - HEAD - u(16) + u(12) * k]);
    const tip = /** @type {Pt} */ ([b[0], b[1] - u(2) + u(6) * k]);
    const w = u(3.5);
    let s = poly([[top[0] - w * 1.4, top[1]], [top[0] + w * 1.4, top[1]], tip], DARK.deep, 0.75);
    s += poly([[top[0] - w, top[1] + u(1)], [top[0] + w, top[1] + u(1)], tip], DARK.smoke, 0.95);
    s += poly(
      [[top[0] - w * 0.3, top[1] + u(2)], [top[0] + w * 0.3, top[1] + u(2)], along(top, tip, 0.85)],
      DARK.deep,
      0.9,
    );
    if (k >= 1) {
      const base = chest(b);
      for (let i = 0; i < 5; i++) {
        const an = rnd() * TAU,
          dd = u(3) + rnd() * u(5);
        const q = /** @type {Pt} */ ([
          base[0] + Math.cos(an) * dd,
          base[1] + Math.sin(an) * dd * 0.6 + u(2),
        ]);
        const r = u(1.8 + rnd());
        s += disc(q[0], q[1], r * 1.3, DARK.greenDeep, 0.6) + disc(q[0], q[1], r, DARK.green, 0.75);
      }
      s += darkSmoke(base, 2, feet(b)[1] + u(3), rnd, 0.6, false, 0.7);
    }
    return s;
  };

  /**
   * A violet-black burst on a body: a jagged blob and a few dark shards.
   * @param {Pt} p @param {number} R @param {Rnd} rnd @param {number} [a]
   */
  const burst = (p, R, rnd, a = 1) => {
    const pts = /** @type {Pt[]} */ ([]);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU;
      const rr = u(R) * (i % 2 === 0 ? 1 : 0.6) * (0.85 + rnd() * 0.3);
      pts.push([p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr * 0.8]);
    }
    let s =
      poly(pts, DARK.deep, 0.6 * a) +
      poly(
        pts.map((q) => along(p, q, 0.7)),
        DARK.smoke,
        0.85 * a,
      ) +
      disc(p[0], p[1], u(R) * 0.25, DARK.pulse, 0.6 * a);
    for (let i = 0; i < 5; i++) {
      const an = rnd() * TAU;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an) * 0.8]);
      const base = step(p, d, u(R) * 0.8),
        tip = step(p, d, u(R) * (1.2 + rnd() * 0.4));
      s += line([base, tip], DARK.deep, u(1.6), 0.8 * a);
    }
    return s;
  };

  /**
   * Cracks spreading over a body from the chest: `n` branching lines in
   * `col` with a deep shadow pass, `k` how far they have spread.
   * @param {Pt} b @param {string} col @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const cracks = (b, col, n, rnd, k = 1, a = 1) => {
    const c = chest(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU + rnd() * 0.5;
      const L = u(BODY) * (0.7 + rnd() * 0.5) * k;
      const p1 = /** @type {Pt} */ ([
        c[0] + Math.cos(an) * L * 0.5 + (rnd() - 0.5) * u(2),
        c[1] + Math.sin(an) * L * 0.5,
      ]);
      const p2 = /** @type {Pt} */ ([c[0] + Math.cos(an + 0.4) * L, c[1] + Math.sin(an + 0.4) * L]);
      const p3 = /** @type {Pt} */ ([
        p1[0] + Math.cos(an - 0.7) * L * 0.4,
        p1[1] + Math.sin(an - 0.7) * L * 0.4,
      ]);
      s +=
        line([c, p1, p2], DARK.deep, u(2), 0.7 * a) +
        line([c, p1, p2], col, u(0.9), 0.95 * a) +
        line([p1, p3], DARK.deep, u(1.6), 0.6 * a) +
        line([p1, p3], col, u(0.7), 0.9 * a);
    }
    return s;
  };

  /** A dark palm flash at the chest: a violet-black disc with a pale violet heart. @param {Pt} b @param {number} [k] */
  const darkPalm = (b, k = 1) => {
    const c = chest(b);
    return (
      disc(c[0], c[1], u(7) * k, DARK.deep, 0.6) +
      disc(c[0], c[1], u(5) * k, DARK.smoke, 0.9) +
      disc(c[0], c[1], u(2.2) * k, DARK.pulse, 0.8)
    );
  };

  /** The sacrifice: `n` droplets falling from the caster's hand. @param {Pt} h @param {number} n @param {Rnd} rnd @param {number} [k] */
  const sacrifice = (h, n, rnd, k = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const q = /** @type {Pt} */ ([h[0] + (rnd() - 0.5) * u(5), h[1] + u(3) + rnd() * u(12) * k]);
      s += droplet(q, 1 + rnd() * 0.4, [0, 1], 0.4 * k);
    }
    return s;
  };

  // ---- shared --------------------------------------------------------------------

  /** A knocked-down body: the fallen ellipse in its team ring. @param {Pt} d @param {string} team */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>`;

  /** The cast: smoke gathering at the caster's hand and curling down off it. @param {Pt} c @param {Pt} t @param {Rnd} rnd */
  const castSmoke = (c, t, rnd) => {
    const h = hand(c, t);
    return (
      darkSmoke(h, 2, feet(c)[1] + u(2), rnd, 0.5) +
      disc(h[0], h[1], u(3), DARK.deep, 0.8) +
      disc(h[0], h[1], u(1.4), DARK.pulse, 0.8)
    );
  };

  /**
   * One panel's scene: ground art, the caster (friend) at `casterAt`, allies,
   * foes, fallen bodies, then air art. `casterAt` may be `null` for the
   * no-caster case.
   * @param {{ ground?: string, air?: string, casterAt: Pt | null, foes: Pt[], allies?: Pt[], seed: number, down?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    if (o.casterAt) s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const al of o.allies ?? []) s += body(al[0], al[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    return s;
  };

  return {
    u,
    BODY,
    HEAD,
    TAU,
    DARK,
    TRAIN,
    HALL,
    WET_SAND,
    HEAVENLY,
    along,
    dir,
    step,
    perp,
    hand,
    head,
    eyes,
    chest,
    neck,
    shoulder,
    feet,
    ellipse,
    wavePath,
    tendril,
    droplet,
    lifeThread,
    darkPulse,
    darkSmoke,
    smokePool,
    dropSpray,
    drips,
    gazeBeam,
    clawHand,
    fangMarks,
    bat,
    swarm,
    lash,
    maw,
    slash,
    stake,
    burst,
    cracks,
    darkPalm,
    sacrifice,
    fallen,
    castSmoke,
    scene,
  };
};
