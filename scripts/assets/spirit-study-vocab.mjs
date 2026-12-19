// The Spirit vocabulary for the signature studies (#5273): the shapes the
// first Ritualist board (Communing board A, the binding rituals, #5478)
// draws, at a given scale, so the later Ritualist boards (Communing B,
// Restoration Magic, Channeling Magic, Spawning Power) bind the same ash.
//
// Spirit is binding: a dead thing is called out of the air and PINNED TO
// THE GROUND where it stands. Fire bursts outward, Dark pulls toward the
// caster, Holy falls from above, Steel is the arrow; Spirit CONDENSES
// INWARD and SETTLES. Ash is the family's smoke: it falls and drifts, it
// never curls down into a pool (Dark) and never flares (Fire). The chain is
// the family's line: short iron links, always from a stake in the ground to
// the figure's hem, or from the caster's hand to the ground during the
// bind. Every shape is a flat fill, a polyline or a stepped-alpha disc, which
// is all the renderer's SignaturePainter has.
//
// Colour: the renderer's ritual green (#76c96f, SPIRIT_GREEN) to its core
// (#eaffe4, SPIRIT_CORE) stays the figure's and the range ring's, and this
// kit never repaints them. The kit's own tones are ash: grey-green ash
// (#8a9088) over an ash-dark (#4c524d), with a pale ash rim (#c9cfc4) on
// floors darker than the ash, the #5289 rule. The chain, the stake and the
// urn are a dark iron-green (#3a4a3c) with a lit edge (#9fb89a). The core
// white-green is the one accent, spent only on the instant a payoff really
// happened: the chest mark lit, the flash on a taut link, the hand of the
// shot. Nothing here is gold (the Ranger's nature spirit), violet or bone
// (the Necromancer's risen), blue or red (the teams).

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"pain" | "anguish" | "shadowsong" | "dissonance" | "disenchantment" | "wanderlust" | "shelter" | "union" | "displacement" | "earthbind" | "soothing" | "restoration"} Kind */
/** @typedef {"shot" | "aura" | "urn"} Stance */

/** The twelve, their stance and the mark each wears at the chest. */
export const KINDS = /** @type {Record<Kind, { stance: Stance, mark: string }>} */ ({
  pain: { stance: "shot", mark: "one shard" },
  anguish: { stance: "shot", mark: "two shards" },
  shadowsong: { stance: "shot", mark: "the shut eye" },
  dissonance: { stance: "shot", mark: "the broken chord" },
  disenchantment: { stance: "shot", mark: "the torn ring" },
  wanderlust: { stance: "shot", mark: "the pin" },
  shelter: { stance: "aura", mark: "the roof" },
  union: { stance: "aura", mark: "the two links" },
  displacement: { stance: "aura", mark: "the shifted bars" },
  earthbind: { stance: "aura", mark: "the anchor" },
  soothing: { stance: "aura", mark: "the lull" },
  restoration: { stance: "urn", mark: "the urn" },
});

export const spiritVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const SPIRIT_R = 12.5;
  const TAU = Math.PI * 2;

  // The Spirit palette. `green` and `core` are the renderer's figure and
  // ring tones, drawn here only to situate the kit; `hair` and `outline`
  // the renderer's ghost. `ash`, `ashDark` and `ashPale` are the kit's
  // smoke, `iron` and `ironLit` its chain, stake and urn.
  const SPIRIT = {
    green: "#76c96f",
    core: "#eaffe4",
    hair: "#bfe8b8",
    outline: "#101418",
    ash: "#8a9088",
    ashDark: "#4c524d",
    ashPale: "#c9cfc4",
    iron: "#222a24",
    ironLit: "#b4cfae",
    gold: "#ffd96b",
    bone: "#d8d0bc",
    smoke: "#4a3660",
    foe: C.foe,
  };

  // The two darkest shipped floors (#5287 board) and two pale ones, the
  // same four every family's floors row uses.
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };
  const HEAVENLY = { fill: "#e8dfc8", dark: "#d8ceb4", light: "#f2ead6" };

  // ---- geometry ------------------------------------------------------------------

  /** @param {Pt} a @param {Pt} b @param {number} t @param {number} [lift] */
  const along = (a, b, t, lift = 0) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - lift]);
  /** @param {Pt} a @param {Pt} b */
  const dir = (a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1;
    return /** @type {Pt} */ ([dx / l, dy / l]);
  };
  /** @param {Pt} p @param {Pt} d @param {number} k */
  const step = (p, d, k) => /** @type {Pt} */ ([p[0] + d[0] * k, p[1] + d[1] * k]);
  /** @param {Pt} d */
  const perp = (d) => /** @type {Pt} */ ([-d[1], d[0]]);
  /** @param {Pt} p @param {number} dx @param {number} dy */
  const at = (p, dx, dy) => /** @type {Pt} */ ([p[0] + u(dx), p[1] + u(dy)]);

  /** @param {Pt} c @param {number} rx @param {number} ry @param {string} fill @param {number} a */
  const ellipse = (c, rx, ry, fill, a) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" opacity="${f(a)}"/>`;
  /** @param {Pt} c @param {number} r @param {string} col @param {number} w @param {number} a */
  const ringAt = (c, r, col, w, a) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(w)}" opacity="${f(a)}"/>`;

  // ---- the ghost as the renderer draws it ----------------------------------------
  // #4428's half-figure (stack-spirits.ts): mist tatters, a torso, a head
  // with hollow eyes, a right arm reaching to a pale hand, a fading left
  // arm, floating over a ground shadow. Drawn here flat so the kit's marks
  // have a body to sit on; the renderer's stacked sprite is the real one.

  /** The hem, the chest and the head of a ghost standing at `b`. @param {Pt} b */
  const hem = (b) => at(b, 0, -6);
  const chest = (/** @type {Pt} */ b) => at(b, 0, -15);
  const headOf = (/** @type {Pt} */ b) => at(b, 0, -24);
  /** The reaching hand, toward `d`. @param {Pt} b @param {Pt} d */
  const handOf = (b, d) => step(at(b, 0, -17), d, u(12));

  /**
   * The figure at `b` facing `d`, `k` its height (1 standing, less while it
   * condenses or thins), `a` its alpha.
   * @param {Pt} b @param {Pt} d @param {number} [k] @param {number} [a]
   */
  const ghost = (b, d, k = 1, a = 1) => {
    const g = (/** @type {number} */ dy) => b[1] - u(dy) * k;
    const side = perp(d);
    let s = ellipse(b, u(8), u(3.2), C.shadow, 0.35 * a);
    // mist tatters: three translucent drops below the hem
    for (const [dx, h] of [
      [-4, 8],
      [0.5, 10],
      [4.5, 7],
    ]) {
      s += poly(
        [
          [b[0] + u(dx) - u(2.2), g(h)],
          [b[0] + u(dx) + u(2.2), g(h)],
          [b[0] + u(dx) + u(0.6), g(2)],
          [b[0] + u(dx) - u(0.6), g(2)],
        ],
        SPIRIT.green,
        0.3 * a,
      );
    }
    // torso: hem to shoulders, lit toward the top
    s += poly(
      [
        [b[0] - u(5.5), g(7)],
        [b[0] + u(5.5), g(7)],
        [b[0] + u(4.8), g(19)],
        [b[0] - u(4.8), g(19)],
      ],
      SPIRIT.green,
      0.75 * a,
      `stroke="${SPIRIT.outline}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(a)}"`,
    );
    s += poly(
      [
        [b[0] - u(4.2), g(13)],
        [b[0] + u(4.2), g(13)],
        [b[0] + u(4.8), g(19)],
        [b[0] - u(4.8), g(19)],
      ],
      SPIRIT.hair,
      0.35 * a,
    );
    // the fading left arm, away from the facing
    s += line(
      [
        [b[0] - side[0] * u(4.5), g(17.5)],
        [b[0] - side[0] * u(8) - d[0] * u(3), g(12)],
      ],
      SPIRIT.green,
      u(2.2),
      0.35 * a,
    );
    // the reaching right arm to a pale hand
    const sh = /** @type {Pt} */ ([b[0] + side[0] * u(4.2), g(17.5)]);
    const hd = /** @type {Pt} */ ([b[0] + d[0] * u(12), g(14) + u(3)]);
    s += line([sh, along(sh, hd, 0.5, u(1.5)), hd], SPIRIT.green, u(2.4), 0.85 * a);
    s += disc(hd[0], hd[1], u(1.7), SPIRIT.core, 0.95 * a);
    // head: hair tone, hollow eyes and mouth
    const hc = /** @type {Pt} */ ([b[0], g(24)]);
    s += disc(hc[0], hc[1], u(4.6), SPIRIT.hair, a);
    s += ringAt(hc, u(4.6), SPIRIT.outline, u(0.8), a);
    for (const e of [-1, 1])
      s += ellipse([hc[0] + e * u(1.7), hc[1] - u(0.4)], u(0.9), u(1.4), SPIRIT.outline, a);
    s += ellipse([hc[0], hc[1] + u(2.2)], u(1.1), u(0.7), SPIRIT.outline, 0.9 * a);
    return s;
  };

  /** The renderer's team wisp under a spirit: a thin team-coloured ground ellipse. @param {Pt} b @param {string} team @param {number} [a] */
  const plate = (b, team, a = 1) =>
    `<ellipse cx="${f(b[0])}" cy="${f(b[1] + u(1))}" rx="${f(u(SPIRIT_R))}" ry="${f(u(SPIRIT_R) * 0.42)}" fill="none" stroke="${team}" stroke-width="${f(u(1.6))}" opacity="${f(0.85 * a)}"/>`;

  /**
   * The range ring (#3306): the renderer's, solid green, width 1.5 px,
   * alpha 0.18 (0.45 hovered). At 850 units it leaves every panel; this
   * draws the arc that crosses one, to situate.
   * @param {Pt} b @param {number} R @param {boolean} [hot]
   */
  const ring = (b, R, hot = false) => ringAt(b, R, SPIRIT.green, 1.5, hot ? 0.45 : 0.18);

  // ---- ash ---------------------------------------------------------------------

  /**
   * A flake of ash: a small irregular quad, ash over ash-dark, with the pale
   * rim when `rimmed` (dark floors).
   * @param {Pt} p @param {number} r @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const flake = (p, r, rnd, a = 1, rimmed = false) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * TAU + rnd() * 0.6;
      const rr = r * (0.7 + rnd() * 0.5);
      pts.push([p[0] + Math.cos(ang) * rr, p[1] + Math.sin(ang) * rr * 0.8]);
    }
    let s = "";
    if (rimmed)
      s += poly(
        pts,
        SPIRIT.ashPale,
        0.8 * a,
        `stroke="${SPIRIT.ashPale}" stroke-width="${f(u(0.9))}"`,
      );
    s += poly(pts, SPIRIT.ash, a);
    s += disc(p[0] + r * 0.25, p[1] + r * 0.25, r * 0.35, SPIRIT.ashDark, 0.8 * a);
    return s;
  };

  /**
   * Ash drifting off a point: `n` flakes spread along `d` (up and away), `k`
   * how far they have gone (0 at the source, 1 spent), fading as they go.
   * @param {Pt} p @param {number} n @param {Pt} d @param {number} k @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const ashDrift = (p, n, d, k, rnd, a = 1, rimmed = false) => {
    let s = "";
    const side = perp(d);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const far = u(4 + 22 * k) * (0.5 + t * 0.8);
      const q = step(step(p, d, far), side, (rnd() - 0.5) * u(8 + 10 * k));
      s += flake(
        q,
        u(2.0 + rnd() * 1.6) * (1 - k * 0.4),
        rnd,
        a * (1 - k * 0.6) * (1 - t * 0.3),
        rimmed,
      );
    }
    return s;
  };

  /**
   * Ash condensing toward `c`: `n` flakes on a ring that shrinks as `t`
   * grows, the family's arrival. Rimmed on dark floors.
   * @param {Pt} c @param {number} n @param {number} t @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const ashGather = (c, n, t, rnd, a = 1, rimmed = false) => {
    let s = "";
    const R = u(26) * (1 - t) + u(4);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const rr = R * (0.8 + rnd() * 0.5);
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * rr,
        c[1] - u(12) + Math.sin(ang) * rr * 0.7,
      ]);
      s += flake(p, u(1.8 + rnd() * 1.4), rnd, a * (0.5 + t * 0.5), rimmed);
      // the motion line, inward
      const q = along(p, [c[0], c[1] - u(12)], 0.18);
      s += line([p, q], SPIRIT.ashPale, u(0.6), 0.5 * a * (1 - t));
    }
    return s;
  };

  /** Ash settled at the feet: a thin grey sprinkle, the renderer never cleans it. @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [a] */
  const ashPile = (b, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        rr = u(2 + rnd() * 7);
      s += disc(
        b[0] + Math.cos(ang) * rr,
        b[1] + u(1) + Math.sin(ang) * rr * 0.4,
        u(1.0 + rnd() * 0.8),
        SPIRIT.ash,
        0.8 * a,
      );
    }
    return s;
  };

  // ---- iron: the chain, the stake, the urn ----------------------------------------

  /**
   * A chain from `a` to `b`: `n` links, alternating a flat oval and an
   * edge-on bar, sagging `sag` px in the middle (0 taut). Iron with a lit edge.
   * @param {Pt} a @param {Pt} b @param {number} n @param {number} [sag] @param {number} [al]
   */
  const chain = (a, b, n, sag = 0, al = 1) => {
    let s = "";
    const d = dir(a, b);
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.5) / n;
      const p = along(a, b, t0, -Math.sin(t0 * Math.PI) * sag);
      const rot = `rotate(${f((Math.atan2(d[1], d[0]) * 180) / Math.PI)} ${f(p[0])} ${f(p[1])})`;
      if (i % 2 === 0) {
        s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(u(2.6))}" ry="${f(u(1.6))}" transform="${rot}" fill="none" stroke="${SPIRIT.iron}" stroke-width="${f(u(1.7))}" opacity="${f(al)}"/>`;
        s += `<ellipse cx="${f(p[0] - u(0.4))}" cy="${f(p[1] - u(0.4))}" rx="${f(u(2.6))}" ry="${f(u(1.6))}" transform="${rot}" fill="none" stroke="${SPIRIT.ironLit}" stroke-width="${f(u(0.6))}" opacity="${f(0.9 * al)}"/>`;
      } else {
        s += line([step(p, d, -u(2.0)), step(p, d, u(2.0))], SPIRIT.iron, u(2.4), al);
        s += line([step(p, d, -u(1.7)), step(p, d, u(1.5))], SPIRIT.ironLit, u(0.7), 0.9 * al);
      }
    }
    return s;
  };

  /** A stake driven into the ground at `p`: a dark iron wedge with its lit north-west face and its ring. @param {Pt} p @param {number} [k] @param {number} [a] */
  const stake = (p, k = 1, a = 1) => {
    const h = u(7) * k;
    let s = ellipse(p, u(3.2), u(1.4), C.shadow, 0.35 * a);
    s += poly(
      [
        [p[0] - u(2.2), p[1]],
        [p[0] + u(2.2), p[1]],
        [p[0] + u(1.4), p[1] - h],
        [p[0] - u(1.4), p[1] - h],
      ],
      SPIRIT.iron,
      a,
    );
    s += poly(
      [
        [p[0] - u(2.2), p[1]],
        [p[0] - u(0.4), p[1]],
        [p[0] - u(0.2), p[1] - h],
        [p[0] - u(1.4), p[1] - h],
      ],
      SPIRIT.ironLit,
      0.85 * a,
    );
    s += ringAt([p[0], p[1] - h - u(1.2)], u(1.6), SPIRIT.iron, u(1.1), a);
    s += ringAt([p[0], p[1] - h - u(1.2)], u(1.6), SPIRIT.ironLit, u(0.5), 0.8 * a);
    return s;
  };

  /** One stake and its chain to the hem, toward `d`: the shot spirit's stance. @param {Pt} b @param {Pt} d @param {number} [taut] @param {number} [a] */
  const stanceShot = (b, d, taut = 1, a = 1) => {
    // ahead and toward the viewer, so the chain runs down from the hem
    // clear of the reaching arm
    const p = /** @type {Pt} */ ([b[0] + d[0] * u(20), b[1] + u(11)]);
    return stake(p, 1, a) + chain([p[0], p[1] - u(7)], at(b, 0, -3), 3, u(3) * (1 - taut), a);
  };

  /** Three stakes around, chains to the hem: the aura spirit's stance, bound to its ground. @param {Pt} b @param {number} [taut] @param {number} [a] */
  const stanceAura = (b, taut = 1, a = 1) => {
    let s = "";
    for (const ang of [TAU * 0.25, TAU * 0.25 + TAU / 3, TAU * 0.25 - TAU / 3]) {
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * u(23),
        b[1] + u(4) + Math.sin(ang) * u(10),
      ]);
      s += stake(p, 1, a) + chain([p[0], p[1] - u(7)], at(b, 0, -3), 3, u(2.5) * (1 - taut), a);
    }
    return s;
  };

  /**
   * The urn under the hem: a small iron vase, lit rim, a faint green in its
   * mouth. `tip` 0 upright, 1 fallen on its side with the mouth toward `d`.
   * @param {Pt} b @param {number} [tip] @param {Pt} [d] @param {number} [a] @param {number} [k]
   */
  const urn = (b, tip = 0, d = [1, 0], a = 1, k = 1) => {
    // the urn draws a third larger than its sketch: it is the stance, and
    // it must read under the figure at game zoom as the stakes do; `k`
    // scales it again for the burst, where it is the whole beat
    const u = (/** @type {number} */ n) => n * S * 1.3 * k;
    const ang = (tip * 80 * Math.sign(d[0] || 1) * Math.PI) / 180;
    const c = /** @type {Pt} */ ([b[0] + d[0] * u(5) * tip, b[1] + u(1.5) + u(1.5) * tip]);
    const rot = (/** @type {Pt} */ p) => {
      const dx = p[0] - c[0],
        dy = p[1] - c[1];
      return /** @type {Pt} */ ([
        c[0] + dx * Math.cos(ang) - dy * Math.sin(ang),
        c[1] + dx * Math.sin(ang) + dy * Math.cos(ang),
      ]);
    };
    const bodyPts = /** @type {Pt[]} */ ([
      [c[0] - u(2.2), c[1] + u(3)],
      [c[0] + u(2.2), c[1] + u(3)],
      [c[0] + u(3.6), c[1] - u(0.5)],
      [c[0] + u(2.4), c[1] - u(3.2)],
      [c[0] + u(3.0), c[1] - u(4.2)],
      [c[0] - u(3.0), c[1] - u(4.2)],
      [c[0] - u(2.4), c[1] - u(3.2)],
      [c[0] - u(3.6), c[1] - u(0.5)],
    ]).map(rot);
    let s = ellipse(b, u(4.5), u(1.8), C.shadow, 0.35 * a);
    s += poly(bodyPts, SPIRIT.iron, a);
    s += line([bodyPts[7], bodyPts[6], bodyPts[5]], SPIRIT.ironLit, u(0.8), 0.8 * a);
    const mouth = rot([c[0], c[1] - u(4.2)]);
    s += ellipse(mouth, u(3.4), u(1.3) + u(1.6) * tip, SPIRIT.green, 0.5 * a);
    s += ellipse(mouth, u(2.6), u(0.9) + u(1.4) * tip, SPIRIT.green, 0.8 * a);
    s += ellipse(mouth, u(1.4), u(0.5) + u(0.8) * tip, SPIRIT.core, 0.9 * a);
    return s;
  };

  /** The stance of a kind at `b` facing `d`. @param {Kind} kind @param {Pt} b @param {Pt} d @param {number} [taut] @param {number} [a] */
  const stance = (kind, b, d, taut = 1, a = 1) => {
    const st = KINDS[kind].stance;
    if (st === "shot") return stanceShot(b, d, taut, a);
    if (st === "aura") return stanceAura(b, taut, a);
    return urn(b, 0, d, a);
  };

  // ---- the chest marks -----------------------------------------------------------
  // Twelve small iron glyphs on a disc of ash at the figure's chest, in a
  // 6 by 6 unit box; `lit` swaps the glyph to the core tone for the beat
  // the payoff really happened. Iron on ash is a value step of about 40%,
  // the same the family's chain uses, so the marks hold on every floor.

  /** @param {Kind} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a] */
  const mark = (kind, p, k = 1, lit = false, a = 1) => {
    const m = (/** @type {number} */ n) => u(n) * k;
    const col = lit ? SPIRIT.core : SPIRIT.iron;
    const w = m(1.0);
    let s = disc(p[0], p[1], m(4.2), lit ? SPIRIT.green : SPIRIT.ash, 0.9 * a);
    if (lit) s += disc(p[0], p[1], m(5.6), SPIRIT.core, 0.25 * a);
    const L = (/** @type {Pt[]} */ pts, ww = w) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([p[0] + m(q[0]), p[1] + m(q[1])])),
        col,
        ww,
        a,
      );
    const R = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ r) =>
      ringAt([p[0] + m(dx), p[1] + m(dy)], m(r), col, w, a);
    switch (kind) {
      case "pain":
        s +=
          L(
            [
              [0, -2.6],
              [0, 2.6],
            ],
            m(1.3),
          ) +
          L([
            [-0.9, -1.6],
            [0, -2.8],
            [0.9, -1.6],
          ]);
        break;
      case "anguish":
        s +=
          L(
            [
              [-1.3, -2.4],
              [-1.3, 2.6],
            ],
            m(1.1),
          ) +
          L(
            [
              [1.3, -2.6],
              [1.3, 2.4],
            ],
            m(1.1),
          );
        break;
      case "shadowsong":
        s +=
          L([
            [-2.8, 0.4],
            [-1.4, -0.9],
            [1.4, -0.9],
            [2.8, 0.4],
          ]) +
          L(
            [
              [-2.6, 0.6],
              [2.6, 0.6],
            ],
            m(0.7),
          );
        break;
      case "dissonance":
        s +=
          L([
            [-2.8, 0],
            [-1.4, -1.6],
            [-0.6, 0.6],
          ]) +
          L([
            [0.6, -0.6],
            [1.4, 1.6],
            [2.8, 0],
          ]);
        break;
      case "disenchantment":
        s += `<path d="M ${f(p[0] + m(2.3))} ${f(p[1] - m(1.2))} A ${f(m(2.6))} ${f(m(2.6))} 0 1 0 ${f(p[0] + m(2.3))} ${f(p[1] + m(1.2))}" fill="none" stroke="${col}" stroke-width="${f(w)}" opacity="${f(a)}"/>`;
        s += L(
          [
            [2.0, -2.4],
            [1.0, -1.1],
          ],
          m(0.8),
        );
        break;
      case "wanderlust":
        s +=
          L(
            [
              [0, -2.8],
              [0, 2.2],
            ],
            m(1.2),
          ) +
          L(
            [
              [-2.4, 2.4],
              [2.4, 2.4],
            ],
            m(1.1),
          );
        break;
      case "shelter":
        s += L(
          [
            [-2.8, 1.4],
            [0, -2.4],
            [2.8, 1.4],
          ],
          m(1.2),
        );
        break;
      case "union":
        s += R(-1.2, 0, 1.6) + R(1.2, 0, 1.6);
        break;
      case "displacement":
        s +=
          L(
            [
              [-2.8, -1.2],
              [0.6, -1.2],
            ],
            m(1.2),
          ) +
          L(
            [
              [-0.6, 1.2],
              [2.8, 1.2],
            ],
            m(1.2),
          );
        break;
      case "earthbind":
        s +=
          R(0, -1.8, 0.9) +
          L(
            [
              [0, -0.9],
              [0, 2.4],
            ],
            m(1.0),
          ) +
          L(
            [
              [-2.2, 1.0],
              [0, 2.6],
              [2.2, 1.0],
            ],
            m(0.9),
          );
        break;
      case "soothing":
        s += L(
          [
            [-2.8, -1.4],
            [-1.6, -2.2],
            [-0.6, -0.6],
            [0.8, 0.2],
            [2.8, 0.2],
          ],
          m(0.9),
        );
        break;
      case "restoration":
        s += L(
          [
            [-1.6, 2.4],
            [1.6, 2.4],
            [2.2, 0],
            [1.2, -1.6],
            [1.8, -2.6],
            [-1.8, -2.6],
            [-1.2, -1.6],
            [-2.2, 0],
            [-1.6, 2.4],
          ],
          m(0.9),
        );
        break;
    }
    return s;
  };

  // ---- the beats -----------------------------------------------------------------

  /**
   * A bound spirit standing: the stance, the plate, the ghost and the mark.
   * @param {Kind} kind @param {Pt} b @param {Pt} d @param {string} team
   * @param {{ k?: number, a?: number, lit?: boolean, taut?: number }} [o]
   */
  const spirit = (kind, b, d, team, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    const isUrn = KINDS[kind].stance === "urn";
    let s = isUrn ? "" : stance(kind, b, d, o.taut ?? 1, a);
    s += plate(b, team, a);
    s += ghost(b, d, k, a);
    if (isUrn) s += stance(kind, b, d, 1, a);
    const c = chest(b);
    s += mark(kind, [c[0], b[1] - (b[1] - c[1]) * k], 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The bind: the caster lays a chain from the hand to the ground in front
   * of the feet while the cast runs, link by link, with ash rising off the
   * hand. `beat` growing lays it, released snaps it taut with a core flash
   * on the last link, stopped drops the links loose.
   * @param {Pt} hand @param {Pt} feet @param {Pt} d @param {number} t @param {"growing" | "released" | "stopped"} beat @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const bind = (hand, feet, d, t, beat, rnd, rimmed = false) => {
    // the chain lands on the ground 38 units ahead of the feet, toward the
    // spot the spirit will take: well outside the body and its ring
    const end = /** @type {Pt} */ ([feet[0] + d[0] * u(50), feet[1] + u(6) + d[1] * u(8)]);
    const n = Math.max(1, Math.ceil(6 * Math.min(1, t)));
    let s = "";
    if (beat === "stopped") {
      for (let i = 0; i < n; i++) {
        const p = along(hand, end, (i + 0.5) / 6, -u(2));
        const q = /** @type {Pt} */ ([p[0] + (rnd() - 0.5) * u(6), end[1] + (rnd() - 0.5) * u(4)]);
        s += chain(q, step(q, [1, 0], u(2.6)), 1, 0, 0.8);
      }
      s += ashDrift(hand, 4, [0, -1], 0.7, rnd, 0.6, rimmed);
      return s;
    }
    const taut = beat === "released";
    s += chain(hand, along(hand, end, n / 6), n, taut ? 0 : u(5) * t, 1);
    s += ashDrift(hand, 3 + Math.round(t * 3), [0, -1], 0.25 + t * 0.3, rnd, 0.8, rimmed);
    if (taut) {
      s += stake(end, 1, 1);
      s += disc(end[0], end[1] - u(5), u(3.2), SPIRIT.core, 0.5);
      s += disc(end[0], end[1] - u(5), u(1.6), SPIRIT.core, 0.95);
    }
    return s;
  };

  /**
   * The arrival: ash gathers inward and the figure condenses from above,
   * settling onto its stance; the chains draw taut over the last third.
   * `t` 0 nothing yet, 1 standing.
   * @param {Kind} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const arrive = (kind, b, d, team, t, rnd, rimmed = false) => {
    const kFig = Math.max(0.3, Math.min(1, 0.5 + t * 0.5));
    const lift = u(10) * (1 - t);
    const taut = Math.max(0, Math.min(1, (t - 0.65) / 0.35));
    const isUrn = KINDS[kind].stance === "urn";
    let s = isUrn ? "" : stance(kind, b, d, taut, Math.min(1, 0.3 + t));
    s += plate(b, team, Math.min(1, t * 1.5));
    s += `<g opacity="${f(Math.min(1, t * 1.2))}">${ghost([b[0], b[1] - lift], d, kFig, 1)}</g>`;
    if (isUrn) s += stance(kind, b, d, 1, Math.min(1, 0.3 + t));
    if (t < 0.95) s += ashGather(b, 10, t, rnd, 0.9, rimmed);
    if (t > 0.5) {
      const c = chest(b);
      s += mark(kind, [c[0], c[1] + lift * 0.5], 1, t > 0.9, Math.min(1, (t - 0.5) * 2));
    }
    return s;
  };

  /**
   * The departure: the figure thins and its ash drifts up and away on the
   * wind; the chains go slack and fade. `snapped` adds the broken links of
   * a killed spirit. `t` 0 standing, 1 gone, the stakes and a pile of ash
   * are what is left for the last frames.
   * @param {Kind} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {{ snapped?: boolean, rimmed?: boolean }} [o]
   */
  const depart = (kind, b, d, team, t, rnd, o = {}) => {
    const a = Math.max(0, 1 - t * 1.1);
    const isUrn = KINDS[kind].stance === "urn";
    let s = isUrn ? "" : stance(kind, b, d, 1 - t, Math.max(0.25, 1 - t * 0.8));
    s += plate(b, team, a);
    s += `<g opacity="${f(a)}">${ghost(b, d, 1 - t * 0.35, 1)}</g>`;
    if (isUrn) s += stance(kind, b, d, 1, Math.max(0.25, 1 - t * 0.8));
    const c = chest(b);
    s += mark(kind, c, 1, false, a);
    s += ashDrift(at(b, 0, -14), 7, [0.35, -1], t, rnd, 0.9, o.rimmed ?? false);
    s += ashPile(b, Math.round(t * 10), rnd, 1);
    if (o.snapped) {
      for (let i = 0; i < 3; i++) {
        const q = /** @type {Pt} */ ([
          b[0] + (rnd() - 0.5) * u(18),
          b[1] + u(2) + (rnd() - 0.5) * u(5),
        ]);
        s += chain(q, step(q, [1, 0.2], u(3)), 1, 0, 0.9);
      }
    }
    return s;
  };

  /**
   * The payment: the spirit pays health for its aura, and ash falls off its
   * torso to the ground. `n` flakes for the beat, `t` their fall.
   * @param {Pt} b @param {number} n @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const crumble = (b, n, t, rnd, rimmed = false) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = b[0] + (rnd() - 0.5) * u(14) + (rnd() - 0.5) * u(6) * t;
      const y0 = b[1] - u(17) + rnd() * u(9);
      const y = y0 + (b[1] + u(2) - y0) * Math.min(1, t * (0.35 + rnd() * 0.7));
      s += flake([x, y], u(1.8 + rnd() * 1.3), rnd, 1, rimmed);
    }
    s += ashPile(b, Math.round(t * 5), rnd, 1);
    return s;
  };

  /**
   * The spirit's shot: the renderer's projectile, a short ash dart with a
   * core head, from the reaching hand to the target.
   * @param {Pt} from @param {Pt} to @param {number} t
   */
  const shot = (from, to, t) => {
    const p = along(from, to, t);
    const d = dir(from, to);
    let s = line([step(p, d, -u(7)), p], SPIRIT.ash, u(1.6), 0.7);
    s += line([step(p, d, -u(4)), p], SPIRIT.ashPale, u(0.9), 0.8);
    s += disc(p[0], p[1], u(1.8), SPIRIT.core, 0.95);
    return s;
  };

  /** The land of a plain shot: an ash puff at the target, nothing more. @param {Pt} t @param {Pt} from @param {Rnd} rnd @param {boolean} [rimmed] */
  const land = (t, from, rnd, rimmed = false) => {
    const d = dir(from, t);
    return ashDrift(step(t, d, -u(BODY) * 0.6), 5, [-d[0] * 0.3, -1], 0.45, rnd, 0.9, rimmed);
  };

  /** A second shard at the hexed target: Anguish's extra hit, a splinter of ash with a core edge beside the first. @param {Pt} t @param {Pt} from */
  const secondShard = (t, from) => {
    const d = dir(from, t);
    const side = perp(d);
    let s = "";
    for (const k of [-1, 1]) {
      const p = step(step(t, side, k * u(5)), d, -u(BODY) * 0.5);
      s += line([step(p, d, -u(9)), p], SPIRIT.ash, u(1.8), 0.9);
      s += line([step(p, d, -u(5)), p], SPIRIT.core, u(0.9), 0.95);
    }
    return s;
  };

  /** Shadowsong's blind: a band of ash across the eyes, the renderer's cue beside it. @param {Pt} t @param {Rnd} rnd @param {boolean} [rimmed] */
  const ashBlind = (t, rnd, rimmed = false) => {
    const y = t[1] - u(BODY) * 0.35;
    let s = line(
      [
        [t[0] - u(11), y],
        [t[0] + u(11), y],
      ],
      SPIRIT.ash,
      u(3.2),
      0.9,
    );
    s += line(
      [
        [t[0] - u(9), y - u(0.6)],
        [t[0] + u(9), y - u(0.6)],
      ],
      rimmed ? SPIRIT.ashPale : SPIRIT.ashDark,
      u(0.7),
      0.8,
    );
    s += ashDrift([t[0], y], 4, [0, -1], 0.3, rnd, 0.7, rimmed);
    return s;
  };

  /** Dissonance's interrupt: the broken chord, a chain across the target's hands snapped at the middle. @param {Pt} t */
  const brokenChord = (t) => {
    const y = t[1] + u(2);
    let s = chain([t[0] - u(13), y], [t[0] - u(2), y], 3, 0, 1);
    s += chain([t[0] + u(2), y], [t[0] + u(13), y], 3, 0, 1);
    s += disc(t[0], y, u(2.6), SPIRIT.core, 0.5) + disc(t[0], y, u(1.2), SPIRIT.core, 0.95);
    return s;
  };

  /** Disenchantment's strip: the torn ring, an enchant ring with a bite out, sliding off the body. @param {Pt} t @param {number} k */
  const tornRing = (t, k) => {
    const r = u(BODY) + u(3) + u(6) * k;
    const c = /** @type {Pt} */ ([t[0], t[1] + u(4) * k]);
    const a0 = -0.9,
      a1 = TAU - 0.9 - 1.2;
    const p0 = /** @type {Pt} */ ([c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r * 0.45]);
    const p1 = /** @type {Pt} */ ([c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r * 0.45]);
    let s = `<path d="M ${f(p0[0])} ${f(p0[1])} A ${f(r)} ${f(r * 0.45)} 0 1 1 ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="${SPIRIT.ironLit}" stroke-width="${f(u(1.4))}" opacity="${f(0.9 * (1 - k * 0.6))}"/>`;
    s +=
      disc(p0[0], p0[1], u(1.4), SPIRIT.core, 0.9) + disc(p1[0], p1[1], u(1.4), SPIRIT.core, 0.9);
    return s;
  };

  /** The pin: a stake driven at a knocked foe's feet, Wanderlust's and Earthbind's knockdown mark. @param {Pt} t @param {number} [k] */
  const pin = (t, k = 1) =>
    stake(at(t, 8, BODY * 0.6 + 7), k, 1) +
    chain(at(t, 8, BODY * 0.6 + 7 - 7 * k), at(t, 1, 1), 2, 0, 0.95);

  /**
   * Restoration's burst: the urn tips, ash pours and runs along the ground
   * to each raised body, and a column of ash settles into it. `t` 0 the
   * tip, 1 the settle.
   * @param {Pt} b @param {Pt[]} raised @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const burst = (b, raised, t, rnd, rimmed = false) => {
    let s =
      raised.length > 0
        ? urn(b, Math.min(1, t * 2), dir(b, raised[0]), 1, 1.6)
        : urn(b, 0, [1, 0], 1);
    for (const r of raised) {
      const d = dir(b, r);
      const reach = Math.min(1, t * 1.4);
      const n = 6;
      for (let i = 0; i < n; i++) {
        const tt = ((i + 0.5) / n) * reach;
        const p = along(step(b, d, u(5)), step(r, d, -u(BODY)), tt);
        s += flake(
          [p[0] + (rnd() - 0.5) * u(5), p[1] + (rnd() - 0.5) * u(3)],
          u(1.9 + rnd() * 1.2),
          rnd,
          0.9,
          rimmed,
        );
      }
      if (t > 0.6) {
        const k = (t - 0.6) / 0.4;
        s += ashGather(r, 8, k, rnd, 0.9, rimmed);
        s += disc(r[0], r[1] - u(12) * (1 - k), u(3) * k, SPIRIT.core, 0.6 * k);
      }
    }
    return s;
  };

  // ---- the others, to read apart -------------------------------------------------

  /** The Ranger's nature spirit as #4428 ships it: a gold stag, its halo, its ring. @param {Pt} b @param {string} team */
  const stag = (b, team) => {
    let s = ellipse(b, u(8), u(3.2), C.shadow, 0.35);
    s += plate(b, team, 1);
    s += poly(
      [
        [b[0] - u(6), b[1] - u(8)],
        [b[0] + u(6), b[1] - u(8)],
        [b[0] + u(5), b[1] - u(15)],
        [b[0] - u(5), b[1] - u(15)],
      ],
      SPIRIT.gold,
      0.85,
      `stroke="${SPIRIT.outline}" stroke-width="${f(u(0.8))}"`,
    );
    for (const k of [-1, 1]) {
      s += line(
        [
          [b[0] + k * u(3.5), b[1] - u(8)],
          [b[0] + k * u(4), b[1] - u(2)],
        ],
        SPIRIT.gold,
        u(1.4),
        0.6,
      );
      s += line(
        [
          [b[0] + k * u(2), b[1] - u(19)],
          [b[0] + k * u(5), b[1] - u(25)],
          [b[0] + k * u(3), b[1] - u(27)],
        ],
        SPIRIT.gold,
        u(1.0),
        0.95,
      );
      s += line(
        [
          [b[0] + k * u(4), b[1] - u(23)],
          [b[0] + k * u(7), b[1] - u(24)],
        ],
        SPIRIT.gold,
        u(0.9),
        0.95,
      );
    }
    s +=
      disc(b[0], b[1] - u(18), u(3.6), "#fff8dc", 1) +
      ringAt([b[0], b[1] - u(18)], u(3.6), SPIRIT.outline, u(0.8), 1);
    s += ringAt([b[0], b[1] - u(22)], u(6.5), SPIRIT.gold, u(0.8), 0.5);
    return s;
  };

  /** The Necromancer's bone minion as #5273's risen study draws it: bone, a dark rib gap, violet smoke at its feet. @param {Pt} b @param {string} team */
  const minion = (b, team) => {
    let s = ellipse(b, u(8), u(3.2), C.shadow, 0.35);
    s += ellipse(at(b, 0, 0), u(9), u(3.5), SPIRIT.smoke, 0.6);
    s += `<ellipse cx="${f(b[0])}" cy="${f(b[1] + u(1))}" rx="${f(u(BODY))}" ry="${f(u(BODY) * 0.42)}" fill="none" stroke="${team}" stroke-width="${f(u(1.6))}" opacity="0.85"/>`;
    s += poly(
      [
        [b[0] - u(4), b[1] - u(2)],
        [b[0] + u(4), b[1] - u(2)],
        [b[0] + u(3.5), b[1] - u(17)],
        [b[0] - u(3.5), b[1] - u(17)],
      ],
      SPIRIT.bone,
      1,
      `stroke="${SPIRIT.outline}" stroke-width="${f(u(0.8))}"`,
    );
    s += poly(
      [
        [b[0] - u(2.2), b[1] - u(8)],
        [b[0] + u(2.2), b[1] - u(8)],
        [b[0] + u(2.2), b[1] - u(14)],
        [b[0] - u(2.2), b[1] - u(14)],
      ],
      "#2a2230",
      1,
    );
    for (let i = 0; i < 3; i++)
      s += line(
        [
          [b[0] - u(3), b[1] - u(9) - u(2) * i],
          [b[0] + u(3), b[1] - u(9) - u(2) * i],
        ],
        SPIRIT.bone,
        u(0.8),
        1,
      );
    s +=
      disc(b[0], b[1] - u(21), u(4), SPIRIT.bone, 1) +
      ringAt([b[0], b[1] - u(21)], u(4), SPIRIT.outline, u(0.8), 1);
    for (const e of [-1, 1])
      s += disc(b[0] + e * u(1.5), b[1] - u(21.5), u(0.9), SPIRIT.outline, 1);
    return s;
  };

  /** A standing player body at `b`, the lib's, with the team ring. @param {Pt} b @param {string} team */
  const player = (b, team) => body(b[0], b[1], S, team, BODY);

  return {
    u,
    BODY,
    SPIRIT_R,
    TAU,
    SPIRIT,
    TRAIN,
    HALL,
    WET_SAND,
    HEAVENLY,
    along,
    dir,
    step,
    perp,
    at,
    ellipse,
    ringAt,
    hem,
    chest,
    headOf,
    handOf,
    ghost,
    plate,
    ring,
    flake,
    ashDrift,
    ashGather,
    ashPile,
    chain,
    stake,
    stanceShot,
    stanceAura,
    urn,
    stance,
    mark,
    spirit,
    bind,
    arrive,
    depart,
    crumble,
    shot,
    land,
    secondShard,
    ashBlind,
    brokenChord,
    tornRing,
    pin,
    burst,
    stag,
    minion,
    player,
  };
};
