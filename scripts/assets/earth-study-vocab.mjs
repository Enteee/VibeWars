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
    // areas (#5318): soil for hands and clods, quartz for Crystal Wave, sand for Sandstorm, the generic harm pool
    soil: "#6b5338",
    soilDark: "#3f2f20",
    soilLit: "#8a6d4a",
    quartz: "#e6cf9c",
    quartzFacet: "#a8864c",
    quartzGlint: "#fff1cc",
    sand: "#d4b784",
    sandPale: "#ead8ad",
    poolHarm: "#a77bff",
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

  // ---- areas (#5318) -------------------------------------------------------------
  /**
   * A circle outline. `dash` is an SVG dasharray or "".
   * @param {Pt} c @param {number} r @param {string} col @param {number} w @param {number} a @param {string} [dash]
   */
  const ring = (c, r, col, w, a, dash = "") =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  /**
   * An arc of a circle from angle `a0` to `a1` (radians, clockwise on screen).
   * @param {Pt} c @param {number} r @param {number} a0 @param {number} a1 @param {string} col @param {number} w @param {number} a
   */
  const arc = (c, r, a0, a1, col, w, a) => {
    const pts = /** @type {Pt[]} */ ([]);
    const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * 8));
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n;
      pts.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]);
    }
    return line(pts, col, w, a);
  };
  /**
   * A filled ellipse, turned by `rot` radians.
   * @param {Pt} c @param {number} rx @param {number} ry @param {string} fill @param {number} a @param {number} [rot]
   */
  const ellipse = (c, rx, ry, fill, a, rot = 0) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" fill-opacity="${f(a)}" transform="rotate(${f((rot * 180) / Math.PI)} ${f(c[0])} ${f(c[1])})"/>`;
  /**
   * The generic harm pool the renderer draws under every hostile area
   * (ground-effect-look.ts): hex violet at 0.1 under a 2 u dashed edge.
   * `share` is the art's poolShare.
   * @param {Pt} c @param {number} R @param {number} [share]
   */
  const harmPool = (c, R, share = 1) =>
    disc(c[0], c[1], R, EARTH.poolHarm, 0.1 * share) +
    ring(c, R, EARTH.poolHarm, u(2), 0.9 * share, `${f(u(9))} ${f(u(6))}`);

  /**
   * Earthquake's crack web: `n` radial cracks from `c` to 0.6..1 R, each
   * with a branch, and two broken ring cracks at 0.45 and 0.8 R, thick at
   * the centre and thin at the tips. Ochre dust lies along the inner third.
   * `rimmed` adds the pale line along the lit side (dark floors).
   * @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const crackWeb = (c, R, n, rnd, a = 1, rimmed = false) => {
    let s = "";
    /** @param {Pt[]} pts @param {number} w */
    const crack = (pts, w) => {
      let t = "";
      if (rimmed)
        t += line(
          pts.map((p) => /** @type {Pt} */ ([p[0] - u(0.7), p[1] - u(0.7)])),
          EARTH.rim,
          w * 0.7,
          a * 0.4,
        );
      t += line(pts, EARTH.crack, w, a * 0.95);
      return t;
    };
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const len = R * (0.6 + rnd() * 0.4);
      const pts = /** @type {Pt[]} */ ([c]);
      let p = c;
      for (let k = 1; k <= 4; k++) {
        const t = ang + (rnd() - 0.5) * 0.5;
        p = [p[0] + Math.cos(t) * (len / 4), p[1] + Math.sin(t) * (len / 4) * 0.9];
        pts.push(p);
      }
      s += crack(pts.slice(0, 3), u(1.8));
      s += crack(pts.slice(2), u(1));
      const b0 = pts[2] ?? c;
      const bt = ang + (rnd() > 0.5 ? 0.9 : -0.9);
      s += crack(
        [b0, [b0[0] + Math.cos(bt) * len * 0.3, b0[1] + Math.sin(bt) * len * 0.27]],
        u(0.9),
      );
      const d = pts[1] ?? c;
      s += disc(d[0], d[1] + u(0.5), u(2.4), EARTH.ochre, a * 0.5);
    }
    for (const rr of [0.45, 0.8]) {
      const start = rnd() * TAU;
      for (let k = 0; k < 4; k++) {
        const a0 = start + (k / 4) * TAU + rnd() * 0.3;
        const a1 = a0 + TAU / 4 - 0.5 - rnd() * 0.3;
        const pts = /** @type {Pt[]} */ ([]);
        for (let j = 0; j <= 5; j++) {
          const t = a0 + ((a1 - a0) * j) / 5;
          const r = R * rr * (0.95 + rnd() * 0.1);
          pts.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * 0.9]);
        }
        s += crack(pts, u(1.1));
      }
    }
    return s;
  };

  /**
   * Earthquake's floor plates: seven slabs of the floor between 0.15 and
   * 0.75 R, lifted by `jolt` (0 flat, 1 up) with the dark face that shows
   * under a lifted plate and its shadow. A plate is the floor's own value a
   * shade lighter, so the heave reads by its edges, not by a fill.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} jolt @param {number} [a]
   */
  const plates = (c, R, rnd, jolt, a = 1) => {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + rnd() * 0.6;
      const d = R * (0.15 + rnd() * 0.5);
      const pc = /** @type {Pt} */ ([c[0] + Math.cos(ang) * d, c[1] + Math.sin(ang) * d * 0.9]);
      const pr = R * (0.17 + rnd() * 0.08);
      const lift = jolt * u(3 + rnd() * 4) * (i % 3 === 0 ? 1 : 0.6);
      const pts = /** @type {Pt[]} */ ([]);
      const rot = rnd() * TAU;
      for (let k = 0; k < 5; k++) {
        const t = rot + (k / 5) * TAU;
        pts.push([pc[0] + Math.cos(t) * pr * (0.85 + rnd() * 0.3), pc[1] + Math.sin(t) * pr * 0.8]);
      }
      const up = pts.map((p) => /** @type {Pt} */ ([p[0], p[1] - lift]));
      if (lift > 0) {
        s += ellipse([pc[0] + u(1), pc[1] + u(1.5)], pr * 1.05, pr * 0.8, C.shadow, a * 0.3);
        for (let k = 0; k < 5; k++) {
          const p0 = pts[k] ?? pc,
            p1 = pts[(k + 1) % 5] ?? pc;
          if ((p0[1] + p1[1]) / 2 > pc[1]) {
            s += poly([up[k] ?? pc, up[(k + 1) % 5] ?? pc, p1, p0], EARTH.facet, a * 0.95);
          }
        }
      }
      s += poly(up, EARTH.granite, a * 0.3);
      s += line([...up, up[0] ?? pc], EARTH.crack, u(1.2), a * 0.9);
      s += line([up[0] ?? pc, up[1] ?? pc], EARTH.rim, u(0.8), a * 0.35 * (0.5 + jolt));
    }
    return s;
  };

  /**
   * Dragon's Stomp: the three-toed footprint. `k` 0 is the shadow of the
   * foot still in the air (the telegraph), 1 the imprint slammed in: a
   * sunken pad and three toes with claw tips, dark, with a lit lip on the
   * south-east inner edge, and the ground cracked round the pad.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} k @param {number} [a]
   */
  const footprint = (c, R, rnd, k, a = 1) => {
    const pad = /** @type {Pt} */ ([c[0], c[1] + R * 0.08]);
    const toes = /** @type {Array<[Pt, number]>} */ ([]);
    for (const t of [-2.35, -1.57, -0.8]) {
      toes.push([[c[0] + Math.cos(t) * R * 0.5, c[1] + Math.sin(t) * R * 0.42], t]);
    }
    /** @param {string} fill @param {number} al @param {number} dx @param {number} dy @param {number} grow */
    const shape = (fill, al, dx, dy, grow) => {
      let t = ellipse([pad[0] + dx, pad[1] + dy], R * 0.36 * grow, R * 0.27 * grow, fill, al);
      for (const [p, ang] of toes) {
        t += ellipse(
          [p[0] + dx, p[1] + dy],
          R * 0.1 * grow,
          R * 0.19 * grow,
          fill,
          al,
          ang + Math.PI / 2,
        );
        const tip = /** @type {Pt} */ ([
          p[0] + Math.cos(ang) * R * 0.19 + dx,
          p[1] + Math.sin(ang) * R * 0.17 + dy,
        ]);
        const claw = /** @type {Pt} */ ([
          tip[0] + Math.cos(ang) * R * 0.13,
          tip[1] + Math.sin(ang) * R * 0.11,
        ]);
        const side = perp([Math.cos(ang), Math.sin(ang)]);
        t += poly(
          [
            claw,
            [tip[0] + side[0] * R * 0.05, tip[1] + side[1] * R * 0.05],
            [tip[0] - side[0] * R * 0.05, tip[1] - side[1] * R * 0.05],
          ],
          fill,
          al,
        );
      }
      return t;
    };
    if (k < 1) return shape(C.shadow, a * (0.15 + 0.3 * k), 0, 0, 0.7 + 0.3 * k);
    let s = "";
    s += shape(EARTH.rim, a * 0.5, u(1.6), u(1.6), 1);
    s += shape(EARTH.crack, a * 0.85, 0, 0, 1);
    s += shape(EARTH.facet, a * 0.5, -u(1), -u(1.2), 0.86);
    for (let i = 0; i < 5; i++) {
      const ang = rnd() * TAU;
      const p0 = /** @type {Pt} */ ([
        pad[0] + Math.cos(ang) * R * 0.38,
        pad[1] + Math.sin(ang) * R * 0.28,
      ]);
      const p1 = /** @type {Pt} */ ([
        p0[0] + Math.cos(ang) * R * 0.3,
        p0[1] + Math.sin(ang) * R * 0.25,
      ]);
      s += line([p0, p1], EARTH.crack, u(1.1), a * 0.8);
    }
    return s;
  };

  /**
   * Aftershock's soil wave: a ring at `t` of R with a dark trough and a lit
   * ochre crest just inside it, and grit hopping above the crest over its
   * own shadow dots. `t` 0..1 is how far the wave has run.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} t @param {number} [a]
   */
  const soilRipple = (c, R, rnd, t, a = 1) => {
    const r = R * t;
    let s = ring(c, r, EARTH.soilDark, u(8), a * 0.6);
    s += ring(c, r - u(3.4), EARTH.ochrePale, u(2.2), a * 0.8);
    s += ring(c, r + u(3.6), EARTH.crack, u(1), a * 0.55);
    const n = 18;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.4;
      const g = /** @type {Pt} */ ([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]);
      const h = u(2 + rnd() * 5) * (1 - t * 0.5);
      s += disc(g[0], g[1], u(0.9), C.shadow, a * 0.35);
      s += disc(g[0], g[1] - h, u(1.5), i % 2 ? EARTH.ochrePale : EARTH.granite, a * 0.95);
    }
    return s;
  };

  /**
   * Shockwave's stone ring: a ring of flat granite segments seen edge on,
   * grit flung just outside it and dust along it. `bright` 0..1 lifts the
   * granite and adds the lit inner line: the adjacent ring is brightest.
   * @param {Pt} c @param {number} r @param {Rnd} rnd @param {number} bright @param {number} [a] @param {boolean} [rimmed]
   */
  const shockRing = (c, r, rnd, bright, a = 1, rimmed = false) => {
    let s = dustRing(c, r * 1.04, rnd, a * 0.3, rimmed);
    s += ring(c, r, EARTH.crack, u(1.8), a * 0.85);
    s += ring(c, r - u(2.6), EARTH.rim, u(0.9), a * 0.55 * bright);
    const n = Math.max(12, Math.round(r / u(5)));
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.15;
      const p = /** @type {Pt} */ ([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]);
      const tg = perp([Math.cos(ang), Math.sin(ang)]);
      const half = u(3.2 + rnd() * 1.6);
      const th = u(2 + bright);
      const q = /** @type {Pt[]} */ ([
        [p[0] + tg[0] * half, p[1] + tg[1] * half - th],
        [p[0] - tg[0] * half, p[1] - tg[1] * half - th],
        [p[0] - tg[0] * half, p[1] - tg[1] * half + th],
        [p[0] + tg[0] * half, p[1] + tg[1] * half + th],
      ]);
      s += poly(q, EARTH.granite, a * (0.6 + 0.4 * bright));
      s += line([q[0], q[1]], EARTH.rim, u(0.8), a * bright * 0.8);
      s += line([q[2], q[3]], EARTH.edge, u(0.9), a * 0.9);
      if (i % 2 === 0) {
        const d = u(3 + rnd() * 6);
        s += disc(
          p[0] + Math.cos(ang) * d,
          p[1] + Math.sin(ang) * d,
          u(1.1),
          EARTH.ochrePale,
          a * 0.9,
        );
      }
    }
    return s;
  };

  /**
   * Crystal Wave's quartz: `n` pale amber-quartz crystals on a tight ring
   * at `R`, each a tall wedge with a lit face, a shaded face and the dark
   * base line. `k` 0 erupting (half height), 1 full with the glint flash,
   * 2 shattered: stubs on the ring and shards flying outward.
   * @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {number} k @param {number} [a]
   */
  const quartz = (c, R, n, rnd, k, a = 1) => {
    let s = "";
    if (k === 1) s += ring(c, R, EARTH.quartzGlint, u(1.2), a * 0.3);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.2;
      const b = /** @type {Pt} */ ([c[0] + Math.cos(ang) * R, c[1] + Math.sin(ang) * R * 0.8]);
      const hgt = u(12 + rnd() * 8) * (k === 0 ? 0.5 : k === 2 ? 0.25 : 1);
      const w = u(3.2 + rnd() * 1.6);
      const lean = (rnd() - 0.5) * u(3);
      const tip = /** @type {Pt} */ ([b[0] + lean, b[1] - hgt]);
      s += poly([[b[0] - w, b[1]], tip, [b[0], b[1] + u(0.8)]], EARTH.quartz, a);
      s += poly([[b[0] + w, b[1]], tip, [b[0], b[1] + u(0.8)]], EARTH.quartzFacet, a);
      s += line(
        [
          [b[0] - w, b[1]],
          [b[0] + w, b[1]],
        ],
        EARTH.edge,
        u(1),
        a * 0.9,
      );
      if (k === 1)
        s += line([[b[0] - w * 0.6, b[1] - hgt * 0.15], tip], EARTH.quartzGlint, u(0.8), a * 0.9);
      if (k === 2) {
        for (let j = 0; j < 3; j++) {
          const d = R * (0.3 + rnd() * 0.6);
          const p = /** @type {Pt} */ ([
            b[0] + Math.cos(ang) * d,
            b[1] + Math.sin(ang) * d * 0.8 - u(2 + rnd() * 6),
          ]);
          const sl = u(2 + rnd() * 2.5);
          const t = rnd() * TAU;
          s += poly(
            [
              [p[0] + Math.cos(t) * sl, p[1] + Math.sin(t) * sl],
              [p[0] - Math.sin(t) * sl * 0.5, p[1] + Math.cos(t) * sl * 0.5],
              [p[0] - Math.cos(t) * sl * 0.8, p[1] - Math.sin(t) * sl * 0.8],
            ],
            j % 2 ? EARTH.quartz : EARTH.quartzFacet,
            a * 0.95,
          );
        }
      }
    }
    return s;
  };

  /**
   * Shards flying off a body that Crystal Wave hit: the "cleansing" read.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [a]
   */
  const crystalShards = (b, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * 0.9 + (i / (n - 1)) * Math.PI * 0.8 + (rnd() - 0.5) * 0.3;
      const d = u(9 + rnd() * 8);
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * d, b[1] - u(6) + Math.sin(ang) * d]);
      const sl = u(1.6 + rnd() * 1.6);
      s += poly(
        [
          [p[0] + Math.cos(ang) * sl, p[1] + Math.sin(ang) * sl],
          [p[0] - Math.sin(ang) * sl * 0.5, p[1] + Math.cos(ang) * sl * 0.5],
          [p[0] - Math.cos(ang) * sl, p[1] - Math.sin(ang) * sl],
        ],
        i % 2 ? EARTH.quartz : EARTH.quartzGlint,
        a,
      );
    }
    return s;
  };

  /**
   * Grasping Earth's hands: one hand of soil per target, rising out of a
   * dark hole at 0.55 R toward it, three fingers curling toward the target
   * by `reach` (0 just up, 1 closed on the feet), root hairs trailing.
   * @param {Pt} c @param {number} R @param {Pt[]} targets @param {Rnd} rnd @param {number} reach @param {number} [a]
   */
  const earthHands = (c, R, targets, rnd, reach, a = 1) => {
    let s = "";
    for (const t of targets) {
      const d = dir(c, t);
      const dist = Math.hypot(t[0] - c[0], t[1] - c[1]);
      const base = step(c, d, Math.min(R * 0.55, dist - u(18) * (1 - reach) - u(8)));
      const side = perp(d);
      s += ellipse(base, u(12), u(6), EARTH.crack, a * 0.9);
      s += arc(base, u(12), 0.1, Math.PI - 0.1, EARTH.rim, u(1), a * 0.4);
      const wrist = /** @type {Pt} */ ([base[0], base[1] - u(16)]);
      const arm = /** @type {Pt[]} */ ([
        [base[0] - u(8), base[1]],
        [wrist[0] - u(6), wrist[1]],
        [wrist[0] + u(6), wrist[1]],
        [base[0] + u(8), base[1]],
      ]);
      s += poly(arm, EARTH.soil, a);
      s += poly(
        [
          [base[0] - u(8), base[1]],
          [wrist[0] - u(6), wrist[1]],
          [wrist[0] - u(2), wrist[1]],
          [base[0] - u(3), base[1]],
        ],
        EARTH.soilLit,
        a * 0.9,
      );
      s += poly(
        [
          [base[0] + u(2), base[1]],
          [wrist[0] + u(2), wrist[1]],
          [wrist[0] + u(6), wrist[1]],
          [base[0] + u(8), base[1]],
        ],
        EARTH.soilDark,
        a,
      );
      s += line(arm, EARTH.edge, u(1), a * 0.9);
      for (let i = -1; i <= 1; i++) {
        const f0 = /** @type {Pt} */ ([
          wrist[0] + side[0] * u(4.5) * i,
          wrist[1] + side[1] * u(4.5) * i,
        ]);
        const len = u(17 + reach * 9);
        const f1 = /** @type {Pt} */ ([
          f0[0] + d[0] * len * reach,
          f0[1] - len * (1 - reach * 0.6) + d[1] * len * reach * 0.5,
        ]);
        const f2 = /** @type {Pt} */ ([f1[0] + d[0] * u(8) * reach, f1[1] + u(5) * reach]);
        s += line([f0, f1, f2], EARTH.edge, u(5), a * 0.9);
        s += line([f0, f1, f2], EARTH.soil, u(3.4), a);
        s += line([f0, f1], EARTH.soilLit, u(1.2), a * 0.8);
        s += line(
          [f2, [f2[0] + d[0] * u(3) + side[0] * u(1.5) * i, f2[1] + u(2)]],
          EARTH.ochre,
          u(0.6),
          a * 0.8,
        );
      }
      for (let i = 0; i < 3; i++) {
        const r0 = /** @type {Pt} */ ([base[0] + (rnd() - 0.5) * u(8), base[1] + u(1)]);
        s += line(
          [r0, [r0[0] + (rnd() - 0.5) * u(6), r0[1] + u(3 + rnd() * 3)]],
          EARTH.ochre,
          u(0.6),
          a * 0.7,
        );
      }
    }
    return s;
  };

  /**
   * Grasping Earth on a body: clods of soil clinging to the feet, one
   * dropping off while `moving`. `t` 0..1 is the end beat: the clods crumble
   * to grit.
   * @param {Pt} b @param {Rnd} rnd @param {{ moving?: boolean, t?: number, a?: number }} [o]
   */
  const clods = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const t = o.t ?? 0;
    const ft = feet(b);
    let s = "";
    for (let i = 0; i < 5; i++) {
      const ang = Math.PI * 0.15 + (i / 4) * Math.PI * 0.7;
      const p = /** @type {Pt} */ ([
        ft[0] + Math.cos(ang) * u(6) * (1 + t * 1.5),
        ft[1] - Math.sin(ang) * u(2.5) + t * u(2),
      ]);
      const r = u(2.6 + rnd() * 1.4) * (1 - t * 0.6);
      if (t > 0.6) {
        s += disc(p[0], p[1], u(0.9), EARTH.soilDark, a);
        s += disc(p[0] + u(2), p[1] + u(1), u(0.7), EARTH.ochre, a);
        continue;
      }
      s += poly(
        [
          [p[0] - r, p[1]],
          [p[0] - r * 0.4, p[1] - r],
          [p[0] + r * 0.7, p[1] - r * 0.8],
          [p[0] + r, p[1] + r * 0.3],
          [p[0], p[1] + r * 0.5],
        ],
        EARTH.soil,
        a,
      );
      s += poly(
        [
          [p[0] + r * 0.7, p[1] - r * 0.8],
          [p[0] + r, p[1] + r * 0.3],
          [p[0], p[1] + r * 0.5],
        ],
        EARTH.soilDark,
        a,
      );
      s += disc(p[0] - r * 0.3, p[1] - r * 0.4, r * 0.3, EARTH.ochre, a * 0.8);
    }
    if (o.moving) {
      const p = /** @type {Pt} */ ([ft[0] - u(9), ft[1] + u(1)]);
      s += disc(p[0], p[1] + u(2.5), u(1.6), C.shadow, a * 0.3);
      s += poly(
        [
          [p[0] - u(1.6), p[1]],
          [p[0], p[1] - u(1.8)],
          [p[0] + u(1.6), p[1] - u(0.4)],
          [p[0] + u(0.6), p[1] + u(1)],
        ],
        EARTH.soil,
        a,
      );
    }
    return s;
  };

  /**
   * Unsteady Ground: the area cracked into thirteen slabs that tilt. Each
   * slab has a lit edge on its high side and the dark face that shows on
   * its low side, `tilt` deep (0 flat, 1 rocking), with cracks between.
   * Grit jumps on a rocking slab.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} tilt @param {number} [a] @param {boolean} [rimmed]
   */
  const slabs = (c, R, rnd, tilt, a = 1, rimmed = false) => {
    let s = "";
    const centres = /** @type {Pt[]} */ ([c]);
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU;
      centres.push([c[0] + Math.cos(t) * R * 0.5, c[1] + Math.sin(t) * R * 0.45]);
    }
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.5) / 6) * TAU;
      centres.push([c[0] + Math.cos(t) * R * 0.88, c[1] + Math.sin(t) * R * 0.8]);
    }
    centres.forEach((pc, i) => {
      const pr = R * (i === 0 ? 0.3 : i < 7 ? 0.27 : 0.22);
      const rot = rnd() * TAU;
      const pts = /** @type {Pt[]} */ ([]);
      for (let k = 0; k < 6; k++) {
        const t = rot + (k / 6) * TAU;
        pts.push([
          pc[0] + Math.cos(t) * pr * (0.85 + rnd() * 0.3),
          pc[1] + Math.sin(t) * pr * 0.85,
        ]);
      }
      const high = rnd() * TAU;
      const hx = Math.cos(high),
        hy = Math.sin(high);
      const amt = tilt * (0.5 + rnd() * 0.5);
      const lifted = pts.map((p) => {
        const along = ((p[0] - pc[0]) * hx + (p[1] - pc[1]) * hy) / pr;
        return /** @type {Pt} */ ([p[0], p[1] - along * amt * u(3)]);
      });
      for (let k = 0; k < 6; k++) {
        const p0 = pts[k] ?? pc,
          p1 = pts[(k + 1) % 6] ?? pc,
          q0 = lifted[k] ?? pc,
          q1 = lifted[(k + 1) % 6] ?? pc;
        if (q0[1] < p0[1] - 0.2 || q1[1] < p1[1] - 0.2) {
          s += poly([q0, q1, p1, p0], EARTH.facet, a * 0.9);
        }
      }
      s += poly(lifted, EARTH.granite, a * 0.22);
      s += line([...lifted, lifted[0] ?? pc], EARTH.crack, u(1.3), a * 0.9);
      if (rimmed)
        s += line(
          [...lifted, lifted[0] ?? pc].map(
            (p) => /** @type {Pt} */ ([p[0] - u(0.6), p[1] - u(0.6)]),
          ),
          EARTH.rim,
          u(0.6),
          a * 0.3,
        );
      const hiPt = /** @type {Pt} */ ([
        pc[0] + hx * pr * 0.7,
        pc[1] + hy * pr * 0.6 - amt * u(2.2),
      ]);
      s += line(
        [
          [hiPt[0] - hy * pr * 0.4, hiPt[1] + hx * pr * 0.35],
          [hiPt[0] + hy * pr * 0.4, hiPt[1] - hx * pr * 0.35],
        ],
        EARTH.rim,
        u(0.9),
        a * (0.25 + 0.5 * amt),
      );
      if (amt > 0.5) {
        for (let g = 0; g < 3; g++) {
          const gp = /** @type {Pt} */ ([
            pc[0] + (rnd() - 0.5) * pr,
            pc[1] + (rnd() - 0.5) * pr * 0.7,
          ]);
          s += disc(gp[0], gp[1], u(0.8), C.shadow, a * 0.35);
          s += disc(gp[0], gp[1] - u(2 + rnd() * 4), u(1.1), EARTH.ochrePale, a * 0.95);
        }
      }
    });
    return s;
  };

  /**
   * Eruption's vents: `n` dark holes with an ochre crust and a lit lip, and
   * when `spit` is on, a column of grey-ochre ash rising and drifting off
   * each. `haze` 0..1 lays the hanging ash over the area.
   * @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {{ spit?: number, haze?: number, a?: number, rimmed?: boolean }} [o]
   */
  const vents = (c, R, n, rnd, o = {}) => {
    const a = o.a ?? 1;
    const spit = o.spit ?? 0;
    const haze = o.haze ?? 0;
    let s = "";
    if (haze > 0) {
      s += disc(c[0], c[1], R * 0.95, EARTH.ash, a * 0.14 * haze);
      s += disc(c[0] - R * 0.2, c[1] - R * 0.15, R * 0.55, EARTH.ash, a * 0.12 * haze);
      if (o.rimmed) s += ring(c, R * 0.95, EARTH.rim, u(0.8), a * 0.18 * haze);
    }
    const holes = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.8;
      const d = R * (0.2 + rnd() * 0.55);
      holes.push([c[0] + Math.cos(ang) * d, c[1] + Math.sin(ang) * d * 0.85]);
    }
    for (const h of holes) {
      s += ring(h, u(5.2), EARTH.ochre, u(1.4), a * 0.6);
      s += ellipse(h, u(4.5), u(2.4), EARTH.crack, a * 0.9);
      s += arc(h, u(4.2), 0.2, Math.PI - 0.2, EARTH.rim, u(0.8), a * 0.45);
      s += ellipse([h[0] - u(1), h[1] - u(0.6)], u(2.4), u(1.2), EARTH.ashDark, a * 0.9);
    }
    if (spit > 0) {
      holes.forEach((h, i) => {
        const on = spit >= 1 || i % 2 === 0;
        if (!on) return;
        const drift = (rnd() - 0.5) * u(10);
        for (let k = 0; k < 6; k++) {
          const t = k / 5;
          const p = /** @type {Pt} */ ([
            h[0] + drift * t * t + (rnd() - 0.5) * u(2),
            h[1] - u(3) - t * u(22) * spit,
          ]);
          const r = u(2.6 + t * 4.5);
          s += disc(p[0], p[1], r, k === 0 ? EARTH.ashDark : EARTH.ash, a * (0.85 - t * 0.5));
          if (o.rimmed) s += ring(p, r, EARTH.rim, u(0.6), a * 0.4 * (1 - t * 0.6));
          if (k % 2 === 1) s += disc(p[0] + r * 0.4, p[1] + r * 0.2, r * 0.3, EARTH.ochre, a * 0.6);
          if (k > 2 && k % 2 === 0)
            s += disc(p[0] - r * 0.5, p[1] - r * 0.2, u(0.9), EARTH.granite, a * 0.9);
        }
      });
    }
    if (haze > 0.4) {
      for (let i = 0; i < 4; i++) {
        s += ashFlake(
          [c[0] + (rnd() - 0.5) * R * 1.4, c[1] - u(8) - rnd() * u(18)],
          u(1.6 + rnd()),
          a * 0.8,
        );
      }
    }
    return s;
  };

  /**
   * Churning Earth: four furrows turning round `c`, alternating dark soil
   * and lit ochre, turned by `phase`, with clods rolling on them and three
   * half sunk under the soil. `thud` adds the pulse's dust at the centre.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ phase?: number, thud?: number, a?: number, rimmed?: boolean }} [o]
   */
  const churn = (c, R, rnd, o = {}) => {
    const a = o.a ?? 1;
    const phase = o.phase ?? 0;
    let s = disc(c[0], c[1], R * 0.97, EARTH.soil, a * 0.35);
    for (let i = 0; i < 4; i++) {
      const r = R * (0.22 + i * 0.22);
      const segs = 5 + i * 2;
      for (let k = 0; k < segs; k++) {
        const a0 = phase * (i % 2 ? 1 : -1) + (k / segs) * TAU;
        const a1 = a0 + (TAU / segs) * 0.55;
        s += arc(c, r, a0, a1, EARTH.soilDark, u(3.2), a * 0.8);
        s += arc(c, r - u(1.6), a0 + 0.08, a1 - 0.08, EARTH.ochrePale, u(1.1), a * 0.6);
        if (o.rimmed) s += arc(c, r + u(2), a0, a1, EARTH.rim, u(0.6), a * 0.3);
      }
    }
    for (let i = 0; i < 8; i++) {
      const r = R * (0.25 + rnd() * 0.65);
      const t = rnd() * TAU;
      const p = /** @type {Pt} */ ([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]);
      const sr = u(2.2 + rnd() * 2);
      s += stone(p, sr, rnd() * TAU, rnd, a, i % 3 === 0);
      if (i < 3) s += ellipse([p[0], p[1] + sr * 0.5], sr * 1.3, sr * 0.7, EARTH.soil, a * 0.95);
      else {
        const tg = perp([Math.cos(t), Math.sin(t)]);
        s += line(
          [
            [p[0] - tg[0] * sr * 2.2, p[1] - tg[1] * sr * 2.2],
            [p[0] - tg[0] * sr * 1.2, p[1] - tg[1] * sr * 1.2],
          ],
          EARTH.ochre,
          u(0.8),
          a * 0.6,
        );
      }
    }
    if ((o.thud ?? 0) > 0)
      s += dustPuff(
        [c[0], c[1] + R * 0.1],
        R * 0.35,
        a * 0.9,
        rnd,
        o.rimmed,
        0.3 + 0.5 * (o.thud ?? 0),
      );
    return s;
  };

  /**
   * Sandstorm: a wall of sand round the area between 0.78 and 1.02 R, three
   * courses of heavy sand discs with tangential streaks across them, and a
   * sandy haze inside. `gust` 0..1 brightens the streaks (the pulse); `thin`
   * 0..1 is the last two seconds. Returns ground and air separately: the
   * streaks in the air cross bodies.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ gust?: number, thin?: number, a?: number, rimmed?: boolean }} [o]
   */
  const sandWall = (c, R, rnd, o = {}) => {
    const a = (o.a ?? 1) * (1 - (o.thin ?? 0) * 0.6);
    const gust = o.gust ?? 0;
    const thin = o.thin ?? 0;
    let ground = disc(c[0], c[1], R * 0.8, EARTH.sand, a * 0.16);
    ground += disc(c[0] + R * 0.1, c[1] + R * 0.05, R * 0.5, EARTH.sand, a * 0.1);
    for (let course = 0; course < 3; course++) {
      const r = R * (0.8 + course * 0.1);
      const n = Math.round((TAU * r) / u(7));
      for (let i = 0; i < n; i++) {
        if (thin > 0 && rnd() < thin * 0.7) continue;
        const t = (i / n) * TAU + rnd() * 0.3;
        const p = /** @type {Pt} */ ([
          c[0] + Math.cos(t) * r,
          c[1] + Math.sin(t) * r * 0.92 - course * u(1.5),
        ]);
        const rr = u(3.5 + rnd() * 2.5);
        ground += ellipse(
          p,
          rr,
          rr * 0.7,
          course === 1 ? EARTH.sandPale : EARTH.sand,
          a * (0.45 + 0.2 * gust),
        );
        if (o.rimmed && i % 2 === 0)
          ground += arc(p, rr * 0.9, Math.PI * 1.1, Math.PI * 1.9, EARTH.rim, u(0.6), a * 0.5);
      }
    }
    let air = "";
    const streaks = Math.round(14 * (1 - thin * 0.6));
    for (let i = 0; i < streaks; i++) {
      const r = R * (0.5 + rnd() * 0.55);
      const a0 = rnd() * TAU;
      const sweep = 0.35 + rnd() * 0.4;
      air += arc(
        c,
        r,
        a0,
        a0 + sweep,
        i % 3 === 0 ? EARTH.rim : EARTH.sandPale,
        u(1 + gust * 0.6),
        a * (0.35 + 0.5 * gust),
      );
      air += arc(c, r + u(2), a0 + sweep * 0.3, a0 + sweep * 0.9, EARTH.sand, u(0.7), a * 0.4);
    }
    for (let i = 0; i < 10; i++) {
      const r = R * (0.3 + rnd() * 0.7);
      const t = rnd() * TAU;
      air += disc(
        c[0] + Math.cos(t) * r,
        c[1] + Math.sin(t) * r - u(4 + rnd() * 10),
        u(0.9),
        EARTH.sandPale,
        a * (0.5 + 0.4 * gust),
      );
    }
    return { ground, air };
  };

  // ---- wards (#5320) -------------------------------------------------------------
  // Five Earth wards on the groundAura hook. They share a base, the kerb: a
  // low granite ring at the edge with the dark shadow line that keeps it on
  // sand. What stands on the kerb tells them apart by shape, never by
  // colour: a shield wall, four standing stones, churned mud, broad paving,
  // crumbling teeth. Inside, each ward is calm: a carved floor glyph at 0.2
  // alpha or less, so the bodies carry the panel. The pool under every one
  // is the renderer's pale ward pool (ground-effect-look.ts).

  /** The renderer's ward pool: pale blue 0.15 under a 2 u solid edge 0.6. Blue only here, and only the renderer's. @param {Pt} c @param {number} R @param {number} [share] */
  const wardPool = (c, R, share = 1) =>
    disc(c[0], c[1], R, "#78c8ff", 0.15 * share) + ring(c, R, "#aae1ff", u(2), 0.6 * share);

  /** A muted tint for a rune: fire, water, air, earth; small strokes only. */
  const RUNE = ["#b5603a", "#4e8a96", "#9aa6b0", EARTH.ochre];

  /** A point on the ring at angle `t`. @param {Pt} c @param {number} R @param {number} t */
  const onRing = (c, R, t) => /** @type {Pt} */ ([c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R]);

  /**
   * The shared base of every Earth ward: a low granite kerb, `w` u wide,
   * sitting on the edge at `R`. The dark shadow line runs round its outside
   * (one unit south, so the kerb stands up off a sandstone floor), the
   * joints are dark every 12 u, and on a dark floor `rimmed` puts the lit
   * line along the inner top edge. `k` 0..1 is how far it has risen.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ w?: number, k?: number, a?: number, rimmed?: boolean }} [o]
   */
  const kerb = (c, R, rnd, o = {}) => {
    const a = (o.a ?? 1) * (0.4 + 0.6 * (o.k ?? 1));
    const w = u(o.w ?? 6) * (0.5 + 0.5 * (o.k ?? 1));
    let s = ring([c[0], c[1] + u(1.2)], R + w * 0.2, C.shadow, w * 0.9, a * 0.45);
    s += ring(c, R, EARTH.granite, w, a * 0.95);
    s += ring(c, R + w * 0.5, EARTH.edge, u(1.1), a * 0.95);
    s += ring(c, R - w * 0.5, EARTH.facet, u(1), a * 0.8);
    const n = Math.round((TAU * R) / u(12));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + rnd() * 0.08;
      const p0 = onRing(c, R - w * 0.5, t),
        p1 = onRing(c, R + w * 0.5, t);
      s += line([p0, p1], EARTH.edge, u(0.8), a * 0.7);
      if (i % 3 === 0) {
        const q = onRing(c, R + (rnd() - 0.5) * w * 0.5, t + TAU / n / 2);
        s += disc(q[0], q[1], u(0.9), EARTH.ochrePale, a * 0.55);
      }
    }
    if (o.rimmed) s += ring(c, R - w * 0.3, EARTH.rim, u(0.7), a * 0.45);
    return s;
  };

  /**
   * The dust that comes up as a ward's stones rise or sink: `n` puffs on
   * the ring, mid age. The aftermath of every Earth ward.
   * @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const ringDust = (c, R, n, rnd, a = 0.8, rimmed = false) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const p = onRing(c, R, (i / n) * TAU + rnd() * 0.4);
      s += dustPuff([p[0], p[1] + u(1)], u(9 + rnd() * 4), a, rnd, rimmed, 0.4);
    }
    return s;
  };

  /**
   * A carved line on the floor: the dark groove with the pale lit lip
   * beside it (north-west), at `a`. Every ward glyph is drawn with it.
   * @param {Pt[]} pts @param {number} w @param {number} a @param {boolean} [rimmed]
   */
  const carved = (pts, w, a, rimmed = false) =>
    line(
      pts.map((p) => /** @type {Pt} */ ([p[0] - u(0.7), p[1] - u(0.7)])),
      EARTH.rim,
      w * 0.8,
      a * (rimmed ? 0.9 : 0.55),
    ) + line(pts, EARTH.crack, w, a);

  /**
   * One upright stone standing on the ring at angle `t`: a slab `wu` u
   * wide and `hu` u tall, tangent to the ring, leaning a little outward,
   * its top edge lit, the right third in `facet`, the dark edge all round,
   * on a ground shadow. `k` is its height (rising in, sinking out).
   * @param {Pt} c @param {number} R @param {number} t @param {number} wu @param {number} hu @param {number} k @param {number} a @param {Rnd} rnd @param {{ taper?: number, boss?: boolean, crack?: boolean, broken?: boolean, rimmed?: boolean, wobble?: number }} [o]
   */
  const upright = (c, R, t, wu, hu, k, a, rnd, o = {}) => {
    // A billboard: the face always toward the camera, the base on the ring,
    // leaning a little outward (east stones lean right, west stones left).
    const base = onRing(c, R, t);
    const w = u(wu) * (0.9 + rnd() * 0.2);
    const h = u(hu) * k * (0.85 + rnd() * 0.3);
    const lean = Math.cos(t) * u(1.8) + (rnd() - 0.5) * u(o.wobble ?? 0);
    const taper = o.taper ?? 0.85;
    const bl = /** @type {Pt} */ ([base[0] - w * 0.5, base[1]]);
    const br = /** @type {Pt} */ ([base[0] + w * 0.5, base[1]]);
    const tl = /** @type {Pt} */ ([bl[0] + lean + w * 0.5 * (1 - taper), bl[1] - h]);
    const tr = /** @type {Pt} */ ([br[0] + lean - w * 0.5 * (1 - taper), br[1] - h]);
    if (o.broken) {
      tl[1] += h * 0.3;
      tr[1] += h * 0.15;
    }
    let s = `<ellipse cx="${f(base[0])}" cy="${f(base[1] + u(0.8))}" rx="${f(w * 0.7)}" ry="${f(w * 0.3)}" fill="${C.shadow}" fill-opacity="${f(a * 0.4)}"/>`;
    if (h < u(0.5)) return s;
    s += poly([bl, br, tr, tl], EARTH.granite, a);
    const sx = /** @type {Pt} */ ([bl[0] + (br[0] - bl[0]) * 0.66, bl[1] + (br[1] - bl[1]) * 0.66]);
    const sy = /** @type {Pt} */ ([tl[0] + (tr[0] - tl[0]) * 0.66, tl[1] + (tr[1] - tl[1]) * 0.66]);
    s += poly([sx, br, tr, sy], EARTH.facet, a * 0.9);
    s += line([tl, tr], o.rimmed ? EARTH.rim : EARTH.ochrePale, u(0.9), a * 0.7);
    s += line([bl, br, tr, tl, bl], EARTH.edge, u(0.9), a * 0.95);
    if (o.boss) {
      const m = /** @type {Pt} */ ([(bl[0] + tr[0]) / 2, (bl[1] + tr[1]) / 2]);
      s += disc(m[0], m[1], w * 0.18, EARTH.facet, a * 0.9);
      s += disc(m[0] - w * 0.04, m[1] - w * 0.04, w * 0.1, EARTH.ochrePale, a * 0.8);
    }
    if (o.crack) {
      const c0 = /** @type {Pt} */ ([tl[0] + (tr[0] - tl[0]) * (0.2 + rnd() * 0.6), tl[1]]);
      const c1 = /** @type {Pt} */ ([
        c0[0] + (rnd() - 0.5) * w * 0.6,
        c0[1] + h * (0.35 + rnd() * 0.35),
      ]);
      const c2 = /** @type {Pt} */ ([c1[0] + (rnd() - 0.5) * w * 0.5, c1[1] + h * 0.25]);
      s += line([c0, c1, c2], EARTH.crack, u(0.8), a * 0.9);
    }
    return s;
  };

  /** Uprights round the whole ring, far side first, so a near one covers a far one. @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {(t: number, i: number, r: Rnd) => string} draw */
  const roundRing = (c, R, n, rnd, draw) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + (rnd() - 0.5) * 0.06;
      list.push({ t, i, y: Math.sin(t) });
    }
    list.sort((p, q) => p.y - q.y);
    return list.map((x) => draw(x.t, x.i, rnd)).join("");
  };

  /**
   * Ward Against Melee: a shield wall. Upright slabs 7 u wide and 11 u
   * tall every 14 u on the kerb, each with a boss, and the crossed-blades
   * glyph carved faint across the floor. Static once up: a block inside
   * draws nothing extra.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, rimmed?: boolean, share?: number }} [o]
   */
  const shieldWall = (c, R, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    let s = wardPool(c, R, o.share ?? 1);
    const g = R * 0.55;
    for (const d of [TAU / 8, (3 * TAU) / 8]) {
      const p0 = onRing(c, g, d),
        p1 = onRing(c, g, d + TAU / 2);
      s += carved([p0, p1], u(2.8), 0.4 * a, o.rimmed);
      const q = onRing(c, g * 0.75, d);
      const tx = -Math.sin(d) * u(7),
        ty = Math.cos(d) * u(7);
      s += carved(
        [
          [q[0] - tx, q[1] - ty],
          [q[0] + tx, q[1] + ty],
        ],
        u(2.2),
        0.36 * a,
        o.rimmed,
      );
    }
    s += kerb(c, R, rnd, { k, a, rimmed: o.rimmed });
    const n = Math.round((TAU * R) / u(12));
    s += roundRing(c, R, n, rnd, (t, i, r) =>
      upright(c, R, t, 10, 13, k, a, r, { boss: i % 2 === 0, rimmed: o.rimmed }),
    );
    return s;
  };

  /**
   * Ward Against Elements: four standing stones at the quarter points, 8 u
   * wide and 18 u tall, joined by a carved groove on the kerb, each with a
   * tiny rune in a muted element tint; `lit` (0..3) is the one glinting
   * this step of the slow cycle, -1 none (reduced motion). A faint
   * four-way sigil is carved across the floor.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, lit?: number, rimmed?: boolean, share?: number }} [o]
   */
  const standingStones = (c, R, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      lit = o.lit ?? -1;
    let s = wardPool(c, R, o.share ?? 1);
    const quarters = [-TAU / 4, 0, TAU / 4, TAU / 2];
    const dia = quarters.map((t) => onRing(c, R * 0.42, t));
    s += carved([...dia, dia[0] ?? c], u(2.2), 0.28 * a, o.rimmed);
    for (const t of quarters)
      s += carved([onRing(c, R * 0.42, t), onRing(c, R * 0.9, t)], u(1.8), 0.22 * a, o.rimmed);
    s += kerb(c, R, rnd, { k, a, w: 5, rimmed: o.rimmed });
    s += ring(c, R, EARTH.crack, u(1.3), a * 0.7 * k);
    s += roundRing(c, R, 4, rnd, (t, i, r) => {
      const ti = quarters[i] ?? t;
      let m = upright(c, R, ti, 12, 26, k, a, r, { taper: 0.7, rimmed: o.rimmed });
      if (k < 0.6) return m;
      const base = onRing(c, R, ti);
      const h = u(26) * k;
      const rp = /** @type {Pt} */ ([base[0] + Math.cos(ti) * u(1) - u(1.2), base[1] - h * 0.5]);
      const col = RUNE[i] ?? EARTH.ochre;
      const glint = i === lit;
      if (glint) m += disc(rp[0], rp[1], u(6), col, a * 0.35);
      const w = u(2.2),
        hh = u(3);
      const strokes = /** @type {Pt[][]} */ ([
        [
          [rp[0] - w, rp[1] - hh],
          [rp[0] + w, rp[1] + hh],
        ],
        [
          [rp[0] + w, rp[1] - hh],
          [rp[0] - w * 0.2, rp[1]],
        ],
        [
          [rp[0] - w, rp[1] + hh * 0.3],
          [rp[0] + w, rp[1] + hh * 0.3],
        ],
      ]);
      for (const st of strokes)
        m += line(st, glint ? EARTH.rim : col, u(glint ? 1.1 : 0.9), a * (glint ? 0.95 : 0.75));
      return m;
    });
    return s;
  };

  /**
   * Ward Against Foes: no stone stands here. A thick ring of churned mud
   * and clods at the edge, a darker damp floor inside, and `phase` 0..1
   * moves the three ripples slowly inward, sinking. `dry` 0..1 is the end:
   * the mud dries pale and fades. The dark line outside the mud is what
   * keeps the edge on sand.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, phase?: number, dry?: number, still?: boolean, rimmed?: boolean, share?: number }} [o]
   */
  const mudRing = (c, R, rnd, o = {}) => {
    const k = o.k ?? 1,
      dry = o.dry ?? 0,
      a = (o.a ?? 1) * (1 - dry * 0.5);
    const mud = dry > 0.5 ? EARTH.dust : EARTH.soilDark;
    const clod = dry > 0.5 ? EARTH.ochrePale : EARTH.soil;
    let s = wardPool(c, R, o.share ?? 1);
    s += disc(c[0], c[1], R * 0.92, EARTH.soilDark, a * 0.3 * k * (1 - dry));
    for (let i = 0; i < 3; i++) {
      const t = ((o.phase ?? 0) + i / 3) % 1;
      const r = R * (0.78 - t * 0.52);
      const fade = a * 0.5 * (1 - dry) * (0.5 + 0.5 * Math.sin(t * Math.PI));
      s += ring(c, r, EARTH.soilDark, u(2.6), fade);
      s += ring(c, r - u(1.8), EARTH.soilLit, u(0.9), fade * 0.8);
    }
    const w = u(13) * (0.5 + 0.5 * k);
    s += ring([c[0], c[1] + u(1.5)], R + w * 0.3, C.shadow, w * 0.8, a * 0.4);
    s += ring(c, R, mud, w, a * 0.9);
    s += ring(c, R + w * 0.5, EARTH.edge, u(1.3), a * 0.95);
    const n = Math.round((TAU * R) / u(7));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + rnd() * 0.3;
      const p = onRing(c, R + (rnd() - 0.5) * w * 0.7, t);
      const rr = u(2.4 + rnd() * 2.6);
      if (i % 4 === 0) s += stone(p, rr * 0.9, rnd() * TAU, rnd, a, false);
      else {
        s += ellipse([p[0], p[1] - rr * 0.2 * k], rr, rr * 0.65, clod, a * 0.95, rnd() * 0.6);
        s += ellipse(
          [p[0] - rr * 0.25, p[1] - rr * 0.45 * k],
          rr * 0.45,
          rr * 0.25,
          dry > 0.5 ? EARTH.rim : EARTH.soilLit,
          a * 0.7,
        );
        s += `<ellipse cx="${f(p[0])}" cy="${f(p[1] - rr * 0.2 * k)}" rx="${f(rr)}" ry="${f(rr * 0.65)}" fill="none" stroke="${EARTH.edge}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a * 0.8)}"/>`;
      }
      if (o.rimmed && i % 2 === 0)
        s += disc(p[0] - rr * 0.3, p[1] - rr * 0.5 * k, u(0.8), EARTH.rim, a * 0.5);
    }
    if (dry > 0) s += ring(c, R, EARTH.crack, u(0.6), a * 0.6 * dry, `${f(u(3))} ${f(u(4))}`);
    return s;
  };

  /**
   * Ward of Stability: a broad flat ring of fitted paving stones from 0.8 R
   * to the edge, two courses of trapezoid segments with dark joints, and a
   * pillar glyph carved in the centre. `sheen` is the angle of the slow lit
   * sweep across the stones, or null for none. The most still of the five.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, sheen?: number | null, rimmed?: boolean, share?: number }} [o]
   */
  const paving = (c, R, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = (o.a ?? 1) * (0.35 + 0.65 * k);
    let s = wardPool(c, R, o.share ?? 1);
    const ph = R * 0.26;
    const px = c[0],
      py = c[1] + ph * 0.2;
    s += carved(
      [
        [px - ph * 0.45, py - ph],
        [px + ph * 0.45, py - ph],
      ],
      u(3),
      0.32 * a,
      o.rimmed,
    );
    s += carved(
      [
        [px - ph * 0.25, py - ph],
        [px - ph * 0.22, py + ph * 0.8],
      ],
      u(2.2),
      0.28 * a,
      o.rimmed,
    );
    s += carved(
      [
        [px + ph * 0.25, py - ph],
        [px + ph * 0.22, py + ph * 0.8],
      ],
      u(2.2),
      0.28 * a,
      o.rimmed,
    );
    s += carved(
      [
        [px - ph * 0.55, py + ph * 0.8],
        [px + ph * 0.55, py + ph * 0.8],
      ],
      u(3),
      0.32 * a,
      o.rimmed,
    );
    const r0 = R * 0.8,
      r1 = R * 0.905,
      r2 = R * 1.0;
    s += ring([c[0], c[1] + u(1.5)], r2 + u(0.5), C.shadow, u(3), a * 0.45);
    /** @param {number} ra @param {number} rb @param {number} n @param {number} off */
    const course = (ra, rb, n, off) => {
      let t = "";
      for (let i = 0; i < n; i++) {
        const a0 = ((i + off) / n) * TAU,
          a1 = ((i + 1 + off) / n) * TAU;
        const pts = /** @type {Pt[]} */ ([
          onRing(c, ra, a0),
          onRing(c, rb, a0),
          onRing(c, rb, (a0 + a1) / 2),
          onRing(c, rb, a1),
          onRing(c, ra, a1),
          onRing(c, ra, (a0 + a1) / 2),
        ]);
        const shade = rnd();
        t += poly(pts, shade < 0.3 ? "#837c6f" : shade < 0.6 ? EARTH.granite : "#978f82", a * 0.95);
        t += line([pts[0] ?? c, pts[1] ?? c], EARTH.edge, u(0.9), a * 0.85);
      }
      return t;
    };
    s += course(r0, r1, 18, 0);
    s += course(r1, r2, 22, 0.5);
    s += ring(c, r0, EARTH.edge, u(1), a * 0.8);
    s += ring(c, r1, EARTH.edge, u(0.9), a * 0.8);
    s += ring(c, r2, EARTH.edge, u(1.3), a * 0.95);
    if (o.rimmed) s += ring(c, r0 + u(0.8), EARTH.rim, u(0.7), a * 0.45);
    if (o.sheen !== null && o.sheen !== undefined) {
      s += arc(c, (r0 + r2) / 2, o.sheen - 0.5, o.sheen + 0.5, EARTH.rim, r2 - r0 - u(2), a * 0.3);
      s += arc(
        c,
        (r0 + r2) / 2,
        o.sheen - 0.22,
        o.sheen + 0.22,
        EARTH.rim,
        r2 - r0 - u(3),
        a * 0.25,
      );
    }
    for (let i = 0; i < 10; i++) {
      const p = onRing(c, R * (0.82 + rnd() * 0.16), rnd() * TAU);
      s += disc(p[0], p[1], u(0.8), EARTH.ochrePale, a * 0.5);
    }
    return s;
  };

  /**
   * Ward of Weakness: a ring of cracked, crumbling stone teeth, 4 u wide
   * and 7 to 13 u tall every 9 u on the kerb, some broken, each cracked;
   * `grit` 0..1 is the grit sifting off them, and fine cracks run inward
   * across the floor from the edge. It reads as wearing down.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, grit?: number, rimmed?: boolean, share?: number }} [o]
   */
  const stoneTeeth = (c, R, rnd, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      grit = o.grit ?? 0;
    let s = wardPool(c, R, o.share ?? 1);
    const nc = 11;
    for (let i = 0; i < nc; i++) {
      const t = (i / nc) * TAU + rnd() * 0.4;
      const pts = /** @type {Pt[]} */ ([onRing(c, R * 0.97, t)]);
      let p = pts[0] ?? c;
      const len = R * (0.25 + rnd() * 0.3);
      for (let j = 1; j <= 3; j++) {
        const tt = t + Math.PI + (rnd() - 0.5) * 0.7;
        p = [p[0] + Math.cos(tt) * (len / 3), p[1] + Math.sin(tt) * (len / 3)];
        pts.push(p);
      }
      s += carved(pts, u(1.1), 0.5 * a, o.rimmed);
    }
    s += kerb(c, R, rnd, { k, a, w: 5, rimmed: o.rimmed });
    const n = Math.round((TAU * R) / u(11));
    s += roundRing(c, R, n, rnd, (t, i, r) => {
      let m = upright(c, R, t, 4.5, 6 + (i % 3) * 4.5, k, a, r, {
        taper: 0.4,
        crack: true,
        broken: i % 4 === 1,
        rimmed: o.rimmed,
        wobble: 5,
      });
      if (grit > 0 && i % 2 === 0) {
        const base = onRing(c, R, t);
        for (let g = 0; g < 2; g++) {
          const gx = base[0] + Math.cos(t) * u(2 + r() * 3) + (r() - 0.5) * u(3);
          const lift = u(2 + r() * 8) * (1 - grit * 0.5);
          m += disc(gx, base[1] + u(1), u(0.7), C.shadow, a * 0.3);
          m += disc(gx, base[1] + u(1) - lift, u(1), EARTH.ochrePale, a * 0.9);
        }
      }
      return m;
    });
    return s;
  };

  /** One of the five by name, so the rows and the overlap panels share one call. @param {"melee" | "elements" | "foes" | "stability" | "weakness"} kind @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, rimmed?: boolean, share?: number, lit?: number, phase?: number, dry?: number, sheen?: number | null, grit?: number }} [o] */
  const earthWard = (kind, c, R, rnd, o = {}) => {
    switch (kind) {
      case "melee":
        return shieldWall(c, R, rnd, o);
      case "elements":
        return standingStones(c, R, rnd, o);
      case "foes":
        return mudRing(c, R, rnd, o);
      case "stability":
        return paving(c, R, rnd, o);
      default:
        return stoneTeeth(c, R, rnd, o);
    }
  };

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
    ring,
    arc,
    ellipse,
    harmPool,
    crackWeb,
    plates,
    footprint,
    soilRipple,
    shockRing,
    quartz,
    crystalShards,
    earthHands,
    clods,
    slabs,
    vents,
    churn,
    sandWall,
    wardPool,
    kerb,
    ringDust,
    carved,
    onRing,
    shieldWall,
    standingStones,
    mudRing,
    paving,
    stoneTeeth,
    earthWard,
  };
};
