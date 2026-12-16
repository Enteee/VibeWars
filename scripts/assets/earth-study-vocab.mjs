// The Earth Magic vocabulary for the signature studies (#5273): the shapes
// slice 10 (strikes and projectiles, #5310) draws, at a given scale, so the
// later Earth boards (areas, wards, enchantments) draw the same stone.
//
// Earth is blunt and weighty: chunks that drop and bounce, dust that rises
// and settles, cracks left in the ground. Water shatters, Fire licks, Air
// flickers; Earth thuds. Every shape is a flat fill, a polyline or a
// stepped-alpha disc, which is all the renderer's SignaturePainter has.
//
// Colour: granite (#6f6a60 lit, #3d3a34 shadow facet) over an ochre dust
// (#c0863a, pale #d9b27a). Every stone keeps a dark granite edge (#1f1c18),
// which is what carries it on sandstone and sand. Dust and ash get a lit rim
// (#e8d8b8) on floors darker than they are, the #5289 rule. Nothing is red or
// blue; amber (Glowstone) is strokes and one mote, never a fill.

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const earthVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;

  // The Earth palette. `granite` is the lit face of every stone, `facet` the
  // side away from the light, `edge` the dark line every stone keeps so it
  // reads on sand. `ochre` is the family's own tone: dust, veins and the
  // sand a chunk kicks up. `dust` is the puff disc, `rim` its lit edge on a
  // dark floor. `crack` is the ground decal. `obsidian` and `glass` are the
  // black-glass pair (Ebon Hawk, Obsidian Flame) with `violetGlint` as their
  // edge light. `amber` is Glowstone's vein glow, strokes only. `ash` and
  // `cinder` are Ash Blast's; `iron` and `ironLit` are Magnetic Surge's
  // filings. `crystal` and `crystalFacet` are Teinai's granite-white.
  const EARTH = {
    granite: "#8e877a",
    facet: "#4a453c",
    edge: "#1f1c18",
    ochre: "#c98d3c",
    ochrePale: "#d9b27a",
    dust: "#cbb897",
    rim: "#e8d8b8",
    crack: "#1a1410",
    obsidian: "#15121a",
    glass: "#3a2f48",
    violetGlint: "#d8c8f0",
    amber: "#ffb545",
    amberCore: "#ffe3a0",
    ash: "#8e8a84",
    ashDark: "#5c5955",
    cinder: "#d8552a",
    iron: "#2e3034",
    ironLit: "#aab2bc",
    crystal: "#e4e0d6",
    crystalFacet: "#8a857a",
  };

  // The two darkest shipped floors (#5287 board) and the two that are the
  // closest to the dust: the desert's sandstone (arena-palette desert.ground)
  // and the coast's wet sand (library WET_SAND). Ochre dust on sandstone is
  // this family's risk.
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const SANDSTONE = { fill: "#5e5441", dark: "#53493a", light: "#6a5f4b" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };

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

  /** The feet: the south rim of the body, where manacles and crystals sit. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.85]);

  /**
   * A point on the feet ellipse at angle `a`, screen sense: rx 1.15 r, ry
   * 0.9 r, centred 0.4 r south of the body, so its south half lies just
   * outside the body disc.
   * @param {Pt} b @param {number} a @param {number} [k]
   */
  const feetAt = (b, a, k = 1) => {
    const r = u(BODY);
    return /** @type {Pt} */ ([
      b[0] + Math.cos(a) * r * 1.15 * k,
      b[1] + r * 0.4 + Math.sin(a) * r * 0.9 * k,
    ]);
  };

  /** A rotated point. @param {Pt} c @param {number} dx @param {number} dy @param {number} ang */
  const rot = (c, dx, dy, ang) =>
    /** @type {Pt} */ ([
      c[0] + dx * Math.cos(ang) - dy * Math.sin(ang),
      c[1] + dx * Math.sin(ang) + dy * Math.cos(ang),
    ]);

  // ---- the stone -------------------------------------------------------------------

  /**
   * One granite chunk: an irregular six-sided lump of `r` across, the lit
   * north-west face in `granite`, the south-east facet in `facet`, and the
   * dark `edge` line all round, which is what keeps it visible on sand.
   * `fleck` adds an ochre dust fleck on the lit face.
   * @param {Pt} p @param {number} r @param {number} ang @param {Rnd} rnd @param {number} [a] @param {boolean} [fleck]
   */
  const stone = (p, r, ang, rnd, a = 1, fleck = true) => {
    const pts = /** @type {Pt[]} */ ([]);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + ang;
      const rr = r * (0.75 + rnd() * 0.45);
      pts.push([p[0] + Math.cos(t) * rr, p[1] + Math.sin(t) * rr * 0.85]);
    }
    const lit = /** @type {Pt[]} */ ([pts[0] ?? p, pts[1] ?? p, pts[2] ?? p, pts[5] ?? p]);
    const shade = /** @type {Pt[]} */ ([pts[2] ?? p, pts[3] ?? p, pts[4] ?? p, pts[5] ?? p]);
    let s = poly(pts, EARTH.facet, a);
    s += poly(lit, EARTH.granite, a);
    s += poly(shade, EARTH.facet, a * 0.9);
    s += line([...pts, pts[0] ?? p], EARTH.edge, u(0.9), a * 0.95);
    if (fleck) s += disc(p[0] - r * 0.25, p[1] - r * 0.25, r * 0.22, EARTH.ochrePale, a * 0.7);
    return s;
  };

  /**
   * The ground shadow under something that is in the air or has just
   * landed: a flat dark ellipse. `h` is how high it is (0 on the ground).
   * @param {Pt} p @param {number} r @param {number} [h]
   */
  const groundShadow = (p, r, h = 0) =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1] + h)}" rx="${f(r * 1.05)}" ry="${f(r * 0.45)}" fill="${C.shadow}" fill-opacity="${f(h > 0 ? 0.3 : 0.4)}"/>`;

  /**
   * Stone chunks breaking off an impact at `p` and dropping with a short
   * bounce: `n` chunks within `R`, each over its own small ground shadow.
   * `k` is how far they have fallen (0 flung up, 1 settled): in the air a
   * chunk sits above its shadow, settled it sits on it. This is the shared
   * Earth impact the card asks for; the renderer's `stoneChunks(...)`.
   * @param {Pt} p @param {number} n @param {number} R @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const stoneChunks = (p, n, R, rnd, k = 1, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.8;
      const d = R * (0.4 + rnd() * 0.6) * (0.5 + 0.5 * k);
      const g = /** @type {Pt} */ ([
        p[0] + Math.cos(ang) * d,
        p[1] + Math.sin(ang) * d * 0.7 + R * 0.25,
      ]);
      const r = u(2.6 + rnd() * 3);
      const lift = (1 - k) * u(6 + rnd() * 6);
      s += groundShadow(g, r * 0.9, 0);
      s += stone([g[0], g[1] - lift], r, rnd() * TAU, rnd, a, i % 2 === 0);
    }
    return s;
  };

  /**
   * A dust puff: heavy, low discs of `dust` that sit wider than they are
   * tall, an ochre core, and on a dark floor a lit `rim` stroke on each
   * disc (the #5289 rule). `k` is its age (0 fresh and tight, 1 spread and
   * thinning). Dust is not mist: it settles, so the discs lean south.
   * @param {Pt} p @param {number} r @param {number} a @param {Rnd} rnd @param {boolean} [rimmed] @param {number} [k]
   */
  const dustPuff = (p, r, a, rnd, rimmed = false, k = 0.5) => {
    let s = "";
    const n = 7;
    const spread = 0.35 + k * 0.5;
    const fade = a * (1 - k * 0.45);
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        d = rnd() * r * spread;
      const cx = p[0] + Math.cos(ang) * d,
        cy = p[1] + Math.sin(ang) * d * 0.5 + k * r * 0.15;
      const rr = r * (0.4 + rnd() * 0.3);
      s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr * 0.7)}" fill="${EARTH.dust}" fill-opacity="${f(fade * 0.6)}"/>`;
      if (rimmed) {
        s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr * 0.7)}" fill="none" stroke="${EARTH.rim}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(fade * 0.5)}"/>`;
      }
    }
    s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(r * 0.45)}" ry="${f(r * 0.3)}" fill="${EARTH.ochre}" fill-opacity="${f(fade * 0.35)}"/>`;
    s += disc(p[0] - r * 0.1, p[1] - r * 0.1, r * 0.2, EARTH.ochrePale, fade * 0.45);
    return s;
  };

  /**
   * A ring of dust running outward from a heavy landing (Stoning's
   * knockdown): dust discs on an ellipse of radius `R`, each with a lit rim
   * when `rimmed`.
   * @param {Pt} p @param {number} R @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const dustRing = (p, R, rnd, a = 0.8, rimmed = false) => {
    let s = "";
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.3;
      const rr = u(3 + rnd() * 2.5);
      const cx = p[0] + Math.cos(ang) * R,
        cy = p[1] + Math.sin(ang) * R * 0.5;
      s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr * 0.65)}" fill="${EARTH.dust}" fill-opacity="${f(a * 0.6)}"/>`;
      if (rimmed) {
        s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr * 0.65)}" fill="none" stroke="${EARTH.rim}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a * 0.5)}"/>`;
      }
    }
    return s;
  };

  /**
   * The crack decal an impact leaves: `n` radial cracks in `crack` from a
   * centre within `R`, with ochre dust lying in the first third of each.
   * `a` is its remaining alpha as it fades. On a dark floor the ochre is
   * what reads; on sand the dark crack is. `rimmed` adds a pale line along
   * the lit side of each crack for dark floors.
   * @param {Pt} p @param {number} R @param {number} n @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const crackDecal = (p, R, n, rnd, a = 1, rimmed = false) => {
    let s = "";
    s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(R * 0.5)}" ry="${f(R * 0.3)}" fill="${EARTH.crack}" fill-opacity="${f(a * 0.45)}"/>`;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const pts = /** @type {Pt[]} */ ([]);
      const steps = 4;
      for (let k = 0; k <= steps; k++) {
        const rr = R * (0.1 + (0.9 * k) / steps) * (0.85 + rnd() * 0.3);
        const wob = (rnd() - 0.5) * 0.3;
        pts.push([p[0] + Math.cos(ang + wob) * rr, p[1] + Math.sin(ang + wob) * rr * 0.55]);
      }
      if (rimmed) {
        s += line(
          pts.map(([x, y]) => /** @type {Pt} */ ([x - u(0.5), y - u(0.5)])),
          EARTH.rim,
          u(1.5),
          a * 0.7,
        );
      }
      s += line(pts, EARTH.crack, u(1.7), a * 0.9);
      s += line(pts.slice(0, 2), EARTH.ochre, u(1.3), a * 0.8);
    }
    return s;
  };

  /**
   * A boulder in flight: a 9-unit stone with a wide lit face, an ochre vein
   * and the dark edge, tumbling (`ang`), over its ground shadow `h` below.
   * @param {Pt} p @param {number} r @param {number} ang @param {Rnd} rnd @param {number} h how high above the ground
   */
  const boulder = (p, r, ang, rnd, h) => {
    let s = groundShadow([p[0], p[1] + h], r, 0);
    s += stone(p, r, ang, rnd, 1, false);
    const v0 = rot(p, -r * 0.5, -r * 0.2, ang);
    const v1 = rot(p, r * 0.1, 0.05 * r, ang);
    const v2 = rot(p, r * 0.5, -0.25 * r, ang);
    s += line([v0, v1, v2], EARTH.ochre, u(1), 0.8);
    return s;
  };

  /**
   * A dust trail behind something flying along `d` from `p`: ochre dust
   * discs that thin and sink toward the back. `len` is the trail length.
   * @param {Pt} p @param {Pt} d @param {number} len @param {Rnd} rnd @param {number} [a]
   */
  const dustTrail = (p, d, len, rnd, a = 0.8) => {
    let s = "";
    const n = 6;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const q = step(p, d, -len * t);
      const side = perp(d);
      const off = (rnd() - 0.5) * u(5) * t;
      const sink = u(3) * t;
      const c = /** @type {Pt} */ ([q[0] + side[0] * off, q[1] + side[1] * off + sink]);
      s += disc(
        c[0],
        c[1],
        u(2 + (1 - t) * 3.5),
        i % 2 ? EARTH.dust : EARTH.ochrePale,
        a * (0.75 - t * 0.5),
      );
    }
    return s;
  };

  // ---- Ebon Hawk ------------------------------------------------------------------

  /**
   * The obsidian hawk: a black glass wedge body heading along `d`, two
   * swept wings with a granite edge stroke, a violet glint on the lit edge.
   * `beat` is the wing beat (0 wings up, 1 wings down).
   * @param {Pt} p @param {Pt} d @param {number} beat @param {Rnd} rnd
   */
  const hawk = (p, d, beat, rnd) => {
    const side = perp(d);
    const L = u(16);
    const nose = step(p, d, L * 0.55);
    const tail = step(p, d, -L * 0.45);
    /** @param {Pt} q @param {number} k */
    const sd = (q, k) => /** @type {Pt} */ ([q[0] + side[0] * k, q[1] + side[1] * k]);
    let s = dustTrail(tail, d, u(22), rnd);
    // the wings: swept back, up or down with the beat
    const wingY = u(13) * (0.4 + beat * 0.6);
    for (const sgn of [-1, 1]) {
      const root = step(p, d, L * 0.1);
      const tip = sd(step(p, d, -L * 0.35), sgn * wingY);
      const back = sd(step(p, d, -L * 0.3), sgn * u(1.5));
      const pts = /** @type {Pt[]} */ ([root, sd(step(p, d, L * 0.2), sgn * u(3)), tip, back]);
      s += poly(pts, EARTH.obsidian, 0.95);
      s += line([sd(step(p, d, L * 0.2), sgn * u(3)), tip], EARTH.granite, u(2), 0.95);
      s += line([tip, back], EARTH.granite, u(1), 0.7);
    }
    // the body
    s += poly(
      [nose, sd(step(p, d, L * 0.1), u(3)), tail, sd(step(p, d, L * 0.1), -u(3))],
      EARTH.obsidian,
      1,
    );
    s += line(
      [nose, sd(step(p, d, L * 0.1), u(3)), tail, sd(step(p, d, L * 0.1), -u(3)), nose],
      EARTH.granite,
      u(0.9),
      0.85,
    );
    s += line([sd(step(p, d, L * 0.1), -u(3)), nose], EARTH.violetGlint, u(0.7), 0.9);
    s += disc(step(p, d, L * 0.3)[0], step(p, d, L * 0.3)[1], u(1.6), EARTH.ochre, 1);
    return s;
  };

  /**
   * An obsidian shard: a black glass kite along `ang`, `glass` facet, a
   * violet glint along the lit edge.
   * @param {Pt} p @param {number} len @param {number} w @param {number} ang @param {number} [a]
   */
  const obsidianShard = (p, len, w, ang, a = 1) => {
    const tip = rot(p, len, 0, ang);
    const l = rot(p, len * 0.35, -w, ang);
    const r = rot(p, len * 0.35, w, ang);
    return (
      poly([p, l, tip, r], EARTH.obsidian, a) +
      poly([p, r, tip], EARTH.glass, a * 0.9) +
      line([p, l, tip], EARTH.violetGlint, u(0.9), a * 0.85)
    );
  };

  /**
   * The burst Ebon Hawk makes: `n` obsidian shards flung outward from `p`
   * between `r0` and `r1`, with ochre flecks among them.
   * @param {Pt} p @param {number} n @param {number} r0 @param {number} r1 @param {Rnd} rnd @param {number} [a]
   */
  const obsidianBurst = (p, n, r0, r1, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.6;
      const d = r0 + rnd() * (r1 - r0);
      const q = /** @type {Pt} */ ([p[0] + Math.cos(ang) * d, p[1] + Math.sin(ang) * d * 0.8]);
      s += obsidianShard(q, u(5 + rnd() * 5), u(1.8 + rnd() * 0.9), ang, a);
      if (i % 2 === 0) {
        const q2 = /** @type {Pt} */ ([
          p[0] + Math.cos(ang + 0.3) * d * 0.7,
          p[1] + Math.sin(ang + 0.3) * d * 0.6,
        ]);
        s += disc(q2[0], q2[1], u(1.8), EARTH.ochre, a * 0.9);
      }
    }
    return s;
  };

  // ---- Glowstone ------------------------------------------------------------------

  /**
   * Glowstone: a 6-unit stone with amber veins, their glow pulsing with
   * `pulse` (0 dim, 1 bright). The amber is strokes under 1.5 units and a
   * faint disc behind; the danger yellow is never a fill here.
   * @param {Pt} p @param {number} r @param {number} ang @param {Rnd} rnd @param {number} pulse
   */
  const glowstone = (p, r, ang, rnd, pulse) => {
    let s = disc(p[0], p[1], r * (1.3 + pulse * 0.5), EARTH.amber, 0.12 + pulse * 0.18);
    s += stone(p, r, ang, rnd, 1, false);
    const veins = [
      [
        rot(p, -r * 0.55, -r * 0.1, ang),
        rot(p, -r * 0.1, r * 0.1, ang),
        rot(p, r * 0.5, -r * 0.2, ang),
      ],
      [rot(p, -r * 0.1, r * 0.1, ang), rot(p, r * 0.05, r * 0.5, ang)],
      [rot(p, 0, -r * 0.5, ang), rot(p, -r * 0.1, r * 0.1, ang)],
    ];
    for (const v of veins) {
      s += line(v, EARTH.amber, u(1.3), 0.65 + pulse * 0.35);
      s += line(v, EARTH.amberCore, u(0.5), 0.3 + pulse * 0.6);
    }
    return s;
  };

  /**
   * Glowstone's energy return: one amber mote with a short trail heading
   * along `d` (back to the caster).
   * @param {Pt} p @param {Pt} d @param {number} [a]
   */
  const amberMote = (p, d, a = 1) => {
    let s = "";
    for (let i = 1; i <= 4; i++) {
      const q = step(p, d, -u(3) * i);
      s += disc(q[0], q[1], u(1.6 - i * 0.3), EARTH.amber, a * (0.6 - i * 0.12));
    }
    s += disc(p[0], p[1], u(2.6), EARTH.amber, a * 0.9);
    s += disc(p[0] - u(0.5), p[1] - u(0.5), u(1.3), EARTH.amberCore, a);
    return s;
  };

  // ---- Stone Daggers ---------------------------------------------------------------

  /**
   * A flint dagger: a slim blade of `len` along `ang`, grey flint with a
   * lighter knapped edge and the dark edge line, spinning (`ang` is its
   * current turn, not the flight).
   * @param {Pt} p @param {number} len @param {number} ang @param {number} [a]
   */
  const flintDagger = (p, len, ang, a = 1) => {
    const tip = rot(p, len * 0.5, 0, ang);
    const butt = rot(p, -len * 0.5, 0, ang);
    const l = rot(p, -len * 0.1, -len * 0.14, ang);
    const r = rot(p, -len * 0.1, len * 0.14, ang);
    return (
      poly([butt, l, tip, r], EARTH.facet, a) +
      poly([butt, l, tip], EARTH.granite, a) +
      line([butt, l, tip, r, butt], EARTH.edge, u(0.7), a * 0.9) +
      line([l, tip], EARTH.crystal, u(0.5), a * 0.8)
    );
  };

  /**
   * The small chip spray a dagger makes: `n` flint chips flung from `p` to
   * `R`, each a tiny grey triangle with the dark edge.
   * @param {Pt} p @param {number} n @param {number} R @param {Rnd} rnd @param {number} [a]
   */
  const chipSpray = (p, n, R, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.7;
      const d = R * (0.35 + rnd() * 0.65);
      const q = /** @type {Pt} */ ([p[0] + Math.cos(ang) * d, p[1] + Math.sin(ang) * d * 0.8]);
      const l = u(3 + rnd() * 2.2);
      const pts = /** @type {Pt[]} */ ([
        rot(q, l, 0, ang),
        rot(q, -l * 0.4, -l * 0.5, ang),
        rot(q, -l * 0.4, l * 0.5, ang),
      ]);
      s += poly(pts, i % 3 === 0 ? EARTH.granite : EARTH.facet, a);
      s += line([...pts, pts[0] ?? q], EARTH.edge, u(0.5), a * 0.8);
    }
    return s;
  };

  // ---- Obsidian Flame ---------------------------------------------------------------

  /**
   * Black glass flame on a body: `n` licks of obsidian leaning up from `p`
   * to height `h`, each with a violet-white glint along its lit edge, and a
   * few glass shards flung among them. It is obsidian, not fire: nothing
   * orange, and the glint is the only light.
   * @param {Pt} p @param {number} n @param {number} h @param {Rnd} rnd @param {number} [a] @param {number} [k] 0 bursting tight, 1 spent and thin
   */
  const blackFlame = (p, n, h, rnd, a = 1, k = 0) => {
    let s = "";
    const w = u(5) * (1 - k * 0.5);
    for (let i = 0; i < n; i++) {
      const x0 = p[0] + (i - (n - 1) / 2) * u(5.5) + (rnd() - 0.5) * u(2);
      const hh = h * (0.6 + rnd() * 0.5) * (1 - k * 0.3);
      const lean = (rnd() - 0.5) * u(5);
      const base = /** @type {Pt} */ ([x0, p[1]]);
      const tip = /** @type {Pt} */ ([x0 + lean, p[1] - hh]);
      const l = /** @type {Pt} */ ([x0 - w, p[1] - hh * 0.35]);
      const r = /** @type {Pt} */ ([x0 + w, p[1] - hh * 0.3]);
      s += poly([base, l, tip, r], EARTH.obsidian, a * 0.95);
      s += poly([base, r, tip], EARTH.glass, a * 0.8);
      s += line([l, tip], EARTH.violetGlint, u(1), a * 0.85);
    }
    for (let i = 0; i < 5; i++) {
      const ang = -TAU / 4 + (rnd() - 0.5) * 2.4;
      const d = h * (0.5 + rnd() * 0.7) * (1 + k * 0.4);
      const q = /** @type {Pt} */ ([
        p[0] + Math.cos(ang) * d,
        p[1] + Math.sin(ang) * d * 0.8 + k * u(8),
      ]);
      s += obsidianShard(q, u(2.5 + rnd() * 2), u(1), ang + k * 1.2, a * 0.9);
    }
    return s;
  };

  // ---- Teinai's Crystals ---------------------------------------------------------------

  /**
   * Granite-white crystals jutting up around a body's feet: `n` tall kites
   * on the feet ellipse, `crystal` face, `crystalFacet` shadow side, the
   * dark edge at the base so they read on sand. `k` is how far they have
   * risen (0..1); `broken` draws them snapped, tops gone, with chunks.
   * @param {Pt} b @param {number} n @param {number} h @param {Rnd} rnd @param {number} [k] @param {boolean} [broken]
   */
  const crystals = (b, n, h, rnd, k = 1, broken = false) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.3 + rnd() * 0.3;
      const base = feetAt(b, a, 1.08);
      const hh = h * (0.7 + rnd() * 0.5) * k * (broken ? 0.35 : 1);
      const w = u(2.6 + rnd() * 1.2);
      const lean = Math.cos(a) * u(3);
      const tip = /** @type {Pt} */ ([base[0] + lean, base[1] - hh]);
      const l = /** @type {Pt} */ ([base[0] - w, base[1] - hh * 0.25]);
      const r = /** @type {Pt} */ ([base[0] + w, base[1] - hh * 0.2]);
      if (broken) {
        const tl = /** @type {Pt} */ ([base[0] + lean * 0.4 - w * 0.5, base[1] - hh]);
        const tr = /** @type {Pt} */ ([base[0] + lean * 0.4 + w * 0.6, base[1] - hh * 0.8]);
        s += poly([l, tl, tr, r, [base[0], base[1] + u(1.5)]], EARTH.crystal, 1);
        s += poly([[base[0], base[1] + u(1.5)], r, tr], EARTH.crystalFacet, 0.9);
        s += line([l, tl, tr, r], EARTH.edge, u(0.7), 0.9);
      } else {
        s += poly([l, tip, r, [base[0], base[1] + u(1.5)]], EARTH.crystal, 1);
        s += poly([[base[0], base[1] + u(1.5)], r, tip], EARTH.crystalFacet, 0.9);
        s += line([l, tip], EARTH.ochrePale, u(0.5), 0.6);
      }
      s += line([l, [base[0], base[1] + u(1.5)], r], EARTH.edge, u(1.1), 0.95);
    }
    return s;
  };

  // ---- Magnetic Surge ---------------------------------------------------------------

  /**
   * Iron filings snapping in toward `p`: `n` curved lines from radius `R`
   * to `r` with filings (short dark dashes) along them, `phase` 0 drawing
   * in, 1 scattering back out (the curves reverse and the filings fly).
   * @param {Pt} p @param {number} n @param {number} R @param {number} r @param {Rnd} rnd @param {number} phase
   */
  const filingsPulse = (p, n, R, r, rnd, phase) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + rnd() * 0.3;
      const pts = /** @type {Pt[]} */ ([]);
      const steps = 5;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const rr = R - (R - r) * t;
        const curve = (phase < 0.5 ? 1 : -1) * 0.9 * t;
        pts.push([p[0] + Math.cos(a0 + curve) * rr, p[1] + Math.sin(a0 + curve) * rr * 0.8]);
      }
      s += line(pts, EARTH.ironLit, u(1), 0.7 * (1 - phase * 0.4));
      for (let k = 0; k < 3; k++) {
        const t = phase < 0.5 ? 0.3 + k * 0.25 : k * 0.3;
        const q = /** @type {Pt} */ ([
          (pts[0]?.[0] ?? p[0]) + ((pts[steps]?.[0] ?? p[0]) - (pts[0]?.[0] ?? p[0])) * t,
          (pts[0]?.[1] ?? p[1]) + ((pts[steps]?.[1] ?? p[1]) - (pts[0]?.[1] ?? p[1])) * t,
        ]);
        const ang = a0 + (phase < 0.5 ? 0.9 : -0.9) * t + Math.PI / 2;
        s += line([rot(q, -u(2), 0, ang), rot(q, u(2), 0, ang)], EARTH.iron, u(1.7), 0.95);
        s += line([rot(q, -u(2), 0, ang), rot(q, u(0.3), 0, ang)], EARTH.ironLit, u(0.7), 0.9);
      }
    }
    if (phase < 0.5) s += disc(p[0], p[1], u(5), EARTH.ironLit, 0.25);
    return s;
  };

  /**
   * The Magnetic Surge enchantment on a body: a few iron filings orbiting
   * the chest in a tight loop, 10 units across, with the loop as a faint
   * line. `k` turns the loop.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k]
   */
  const filingsOrbit = (b, rnd, k = 0) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - u(5)]);
    const rx = u(10),
      ry = u(4);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU;
      pts.push([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
    }
    let s = line(pts, EARTH.ironLit, u(0.9), 0.6);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + k * TAU + rnd() * 0.2;
      const q = /** @type {Pt} */ ([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
      const ang = a + Math.PI / 2;
      s += line([rot(q, -u(2.2), 0, ang), rot(q, u(2.2), 0, ang)], EARTH.iron, u(1.8), 0.95);
      s += line([rot(q, -u(2.2), 0, ang), rot(q, 0, 0, ang)], EARTH.ironLit, u(0.7), 0.9);
    }
    return s;
  };

  // ---- Ash Blast ---------------------------------------------------------------

  /**
   * One ash flake: a tiny grey tilted square with a lighter top edge.
   * @param {Pt} p @param {number} r @param {number} [a]
   */
  const ashFlake = (p, r, a = 1) =>
    poly(
      [rot(p, -r, 0, 0.6), rot(p, 0, -r, 0.6), rot(p, r, 0, 0.6), rot(p, 0, r, 0.6)],
      EARTH.ash,
      a * 0.9,
    ) + line([rot(p, -r, 0, 0.6), rot(p, 0, -r, 0.6)], EARTH.rim, u(0.4), a * 0.6);

  /**
   * A burst of grey ash across a body: ash discs from `p` to `R`, a few
   * cinders (1-unit orange dots, the only warm thing) among them, and ash
   * flakes drifting down. `k` is its age (0 burst, 1 drifting down). On a
   * dark floor the ash gets the lit rim.
   * @param {Pt} p @param {number} R @param {Rnd} rnd @param {number} [k] @param {boolean} [rimmed] @param {number} [a]
   */
  const ashBurst = (p, R, rnd, k = 0, rimmed = false, a = 1) => {
    let s = "";
    const n = 9;
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        d = R * (0.2 + rnd() * 0.8) * (0.6 + k * 0.4);
      const cx = p[0] + Math.cos(ang) * d,
        cy = p[1] + Math.sin(ang) * d * 0.8 + k * u(6);
      const rr = u(2.5 + rnd() * 3) * (1 - k * 0.3);
      s += disc(cx, cy, rr, i % 3 === 0 ? EARTH.ashDark : EARTH.ash, a * 0.6);
      if (rimmed) {
        s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="none" stroke="${EARTH.rim}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(a * 0.45)}"/>`;
      }
    }
    for (let i = 0; i < 4; i++) {
      const ang = rnd() * TAU,
        d = R * (0.3 + rnd() * 0.6);
      s += disc(
        p[0] + Math.cos(ang) * d,
        p[1] + Math.sin(ang) * d * 0.8,
        u(0.9),
        EARTH.cinder,
        a * (1 - k * 0.6),
      );
    }
    for (let i = 0; i < 6; i++) {
      const x = p[0] + (rnd() - 0.5) * R * 1.6,
        y = p[1] + (rnd() - 0.3) * R * 1.2 + k * u(8);
      s += ashFlake([x, y], u(1.2), a * 0.9);
    }
    return s;
  };

  /**
   * The Ash Blast hex on a body: a thin grey film over the eyes (a band on
   * the head line, half the body across) and the shoulders (two short arcs
   * on the body's upper rim), with ash flakes falling slowly beside it. It
   * is smaller than Blurred Vision's mist (#5305) and grey, not white.
   * @param {Pt} b @param {Rnd} rnd @param {number} [a]
   */
  const ashFilm = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = "";
    const eye = /** @type {Pt} */ ([b[0], b[1] - r * 0.45]);
    s += `<ellipse cx="${f(eye[0])}" cy="${f(eye[1])}" rx="${f(r * 0.62)}" ry="${f(u(2.4))}" fill="${EARTH.ash}" fill-opacity="${f(a * 0.7)}"/>`;
    s += `<ellipse cx="${f(eye[0])}" cy="${f(eye[1] - u(1))}" rx="${f(r * 0.5)}" ry="${f(u(1))}" fill="${EARTH.rim}" fill-opacity="${f(a * 0.35)}"/>`;
    for (const sgn of [-1, 1]) {
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 5; i++) {
        const ang = -TAU / 4 + sgn * (0.35 + (i / 5) * 0.75);
        pts.push([b[0] + Math.cos(ang) * r * 1.02, b[1] + Math.sin(ang) * r * 1.02]);
      }
      s += line(pts, EARTH.ash, u(2.4), a * 0.75);
      s += line(pts, EARTH.ashDark, u(0.8), a * 0.5);
    }
    for (let i = 0; i < 5; i++) {
      const x = b[0] + (rnd() - 0.5) * r * 2.6,
        y = b[1] - r * 0.6 + rnd() * r * 1.9;
      s += ashFlake([x, y], u(1.1), a * 0.8);
    }
    return s;
  };

  // ---- Earthen Shackles ---------------------------------------------------------------

  /**
   * Stone manacles at a body's ankles: two thick granite bands on the feet
   * ellipse, one each side, with the dark edge, an ochre dust line under
   * them. `k` is how far they have ground up out of the ground (0..1):
   * the impact grows them. `cracked` draws the cracks that open near
   * `endsAt`. `scuff` adds the dust scuff dragged behind along `-d`
   * when the body is moving.
   * @param {Pt} b @param {Rnd} rnd @param {{ k?: number, cracked?: boolean, scuff?: Pt, a?: number }} [o]
   */
  const manacles = (b, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    let s = "";
    if (o.scuff) {
      const back = /** @type {Pt} */ ([-o.scuff[0], -o.scuff[1]]);
      for (let i = 0; i < 2; i++) {
        const base = feetAt(b, i === 0 ? Math.PI * 0.8 : Math.PI * 0.2, 1.05);
        for (let j = 1; j <= 4; j++) {
          const q = step(base, back, u(4) * j);
          s += `<ellipse cx="${f(q[0])}" cy="${f(q[1] + u(1))}" rx="${f(u(3 - j * 0.4))}" ry="${f(u(1.4 - j * 0.2))}" fill="${EARTH.dust}" fill-opacity="${f(a * (0.5 - j * 0.1))}"/>`;
        }
        s += line([base, step(base, back, u(14))], EARTH.ochre, u(0.9), a * 0.55);
      }
    }
    /** @type {Array<[number, number]>} */
    const spans = [
      [Math.PI * 0.55, Math.PI * 0.95],
      [Math.PI * 0.05, Math.PI * 0.45],
    ];
    for (const [a0, a1] of spans) {
      const outer = /** @type {Pt[]} */ ([]),
        inner = /** @type {Pt[]} */ ([]);
      const h = u(7.5) * k;
      for (let i = 0; i <= 8; i++) {
        const ang = a0 + ((a1 - a0) * i) / 8;
        const q = feetAt(b, ang, 1.08);
        outer.push([q[0], q[1] + u(1.5)]);
        inner.push([q[0], q[1] - h]);
      }
      const ring = /** @type {Pt[]} */ ([...outer, ...inner.slice().reverse()]);
      s += poly(ring, EARTH.granite, a);
      s += poly([...outer.slice(4), ...inner.slice(4).reverse()], EARTH.facet, a * 0.9);
      s += line([...ring, ring[0] ?? b], EARTH.edge, u(1.3), a * 0.95);
      s += line(outer, EARTH.ochre, u(1.2), a * 0.6);
      if (o.cracked) {
        for (let i = 0; i < 3; i++) {
          const ang = a0 + (a1 - a0) * (0.2 + i * 0.3) + (rnd() - 0.5) * 0.1;
          const q = feetAt(b, ang, 1.08);
          const pts = /** @type {Pt[]} */ ([
            [q[0], q[1] + u(1)],
            [q[0] + (rnd() - 0.5) * u(2), q[1] - h * 0.5],
            [q[0] + (rnd() - 0.5) * u(2.5), q[1] - h - u(0.5)],
          ]);
          s += line(pts, EARTH.crack, u(0.9), a * 0.95);
          s += line(pts.slice(0, 2), EARTH.ochre, u(0.5), a * 0.7);
        }
      }
    }
    if (k < 1) s += dustPuff(feet(b), u(10), 0.9, rnd, false, 0.2);
    return s;
  };

  /**
   * The Earthen Shackles end beat (#5313): the manacles crumble, their
   * chunks dropping around the feet and a low dust puff settling. `t` is
   * 0..1 over the beat.
   * @param {Pt} b @param {Rnd} rnd @param {number} t
   */
  const crumble = (b, rnd, t) => {
    let s = manacles(b, rnd, { k: 1, cracked: true, a: 1 - t });
    s += stoneChunks(feet(b), 7, u(13), rnd, Math.min(1, t * 1.4), Math.min(1, 1.6 - t));
    s += dustPuff(feet(b), u(14), 0.9 * (1 - t * 0.4), rnd, false, 0.3 + t * 0.6);
    return s;
  };

  // ---- shared -------------------------------------------------------------------

  /** A fallen body (the engine's), for a knockdown. @param {Pt} d @param {string} team */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>`;

  /**
   * The hex halo as the renderer draws it: a broken hexagon seen at a slant,
   * two sides missing, its lowest point at r+13.
   * @param {Pt} b
   */
  const hexHalo = (b) => {
    const r = u(BODY);
    const cy = b[1] - r - u(13) - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([b[0] + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    return line(pts.slice(0, 5), "#a77bff", u(2), 0.9);
  };

  /** The enchantment ring an ally wears (brass, as the renderer draws it). @param {Pt} b */
  const enchantRing = (b) =>
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(BODY) + u(3.25))}" fill="none" stroke="#e8c27a" stroke-width="${f(u(1.5))}"/>`;

  /**
   * One panel's scene: ground art, then bodies, then air art, so nothing in
   * the ground pass covers a body. `allies` stand in the friend ring next
   * to the caster; `hexed` foes get the halo; `enchanted` bodies the brass
   * ring; `down` foes lie flat.
   * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], allies?: Pt[], seed: number, down?: Pt[], hexed?: Pt[], enchanted?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const al of o.allies ?? []) s += body(al[0], al[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    for (const h of o.hexed ?? []) s += hexHalo(h);
    for (const e of o.enchanted ?? []) s += enchantRing(e);
    return s;
  };

  return {
    u,
    BODY,
    HEAD,
    TAU,
    EARTH,
    TRAIN,
    HALL,
    SANDSTONE,
    WET_SAND,
    along,
    dir,
    step,
    perp,
    hand,
    head,
    feet,
    feetAt,
    rot,
    stone,
    groundShadow,
    stoneChunks,
    dustPuff,
    dustRing,
    crackDecal,
    boulder,
    dustTrail,
    hawk,
    obsidianShard,
    obsidianBurst,
    glowstone,
    amberMote,
    flintDagger,
    chipSpray,
    blackFlame,
    crystals,
    filingsPulse,
    filingsOrbit,
    ashBurst,
    ashFlake,
    ashFilm,
    manacles,
    crumble,
    fallen,
    hexHalo,
    enchantRing,
    scene,
  };
};
