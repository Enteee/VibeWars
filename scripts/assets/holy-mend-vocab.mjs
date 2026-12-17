// The Holy marks of a heal: the Healing Prayers vocabulary for Monk slice
// 3 of #5273, built on the Holy statuses vocabulary (`holy-status-vocab.mjs`,
// the brand, the places, the judgement beat) and under it #5331's ray,
// flash ring and motes.
//
// Smiting light strikes: a hard-edged shaft that lands on the feet and
// flashes a crisp ring on the ground. Healing light pours: the same gold
// from the same sky, but soft, wider than it is bright, and it lands on
// the chest, not the feet, because it goes into the body. What it leaves
// is a bloom at the heart, motes that rise along the skin, and a pool of
// ground glow under the feet that has no edge and no ring. The warm edge
// (#a87a2a) that steps every Smiting shape is kept off the pour on purpose:
// at game zoom, "edged" reads as damage and "soft" reads as help.
//
// The pour's width is the heal's size: 7 u for a small heal (Orison's 70),
// up to 14 u for the big ones (Heal Other's 151). Only width changes; the
// height and the bloom are the same, so a bigger heal is a wider light,
// which a player reads at any zoom.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { holyStatusVocab } from "./holy-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyMendVocab = (/** @type {number} */ S) => {
  const K = holyStatusVocab(S);
  const {
    u,
    BODY,
    TAU,
    HOLY,
    R,
    dir,
    perp,
    step,
    hand,
    head,
    chest,
    feet,
    ellipse,
    holyMotes,
    moteThread,
  } = K;

  /** The pour's width for a heal of `hp` health: 7 u at 70 or less, 14 u at 150 or more. */
  const widthFor = (/** @type {number} */ hp) => 7 + 7 * Math.min(1, Math.max(0, (hp - 70) / 80));

  /**
   * The pour: a soft column of light from the sky onto the chest of the
   * body at `b`, `w` units wide, `k` its life (0 = the first touch, 1 =
   * full, 2 = gone). No edge, no ring. The shaft fades upward and spreads
   * a little, like the ray does, but each step is a wide soft band and
   * the brightest step is a third of the width, not a fifth.
   * @param {Pt} b @param {number} w @param {number} [k] @param {number} [a] @param {number} [h] height in units
   */
  const pour = (b, w, k = 1, a = 1, h = 44) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = chest(b);
    const W = u(w) * (0.4 + 0.6 * on);
    const H = u(h) * (0.6 + 0.4 * on);
    const steps = /** @type {Array<[number, string, number]>} */ ([
      [1.0, HOLY.light, 0.22],
      [0.72, HOLY.light, 0.3],
      [0.45, HOLY.core, 0.42],
      [0.2, HOLY.core, 0.7],
    ]);
    let s = "";
    for (const [sw, col, al] of steps) {
      const hw = (W * sw) / 2;
      const seg = /** @type {Array<[number, number, number]>} */ ([
        [0, 0.4, 1],
        [0.4, 0.72, 0.55],
        [0.72, 1, 0.22],
      ]);
      for (const [y0, y1, sa] of seg) {
        const top = c[1] - H * y1,
          bot = c[1] - H * y0;
        s += poly(
          [
            [c[0] - hw * (1 + 0.2 * y0), bot],
            [c[0] + hw * (1 + 0.2 * y0), bot],
            [c[0] + hw * (1 + 0.2 * y1), top],
            [c[0] - hw * (1 + 0.2 * y1), top],
          ],
          col,
          al * sa * a * dim,
        );
      }
    }
    return s;
  };

  /**
   * The bloom: where the pour meets the body, a soft gold heart at the
   * chest. `k` 0..1 grows it, past 1 fades it.
   * @param {Pt} b @param {number} [k] @param {number} [a] @param {number} [r] radius in units
   */
  const bloom = (b, k = 1, a = 1, r = 7) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = chest(b);
    const rr = u(r) * (0.5 + 0.5 * on);
    return (
      disc(c[0], c[1], rr * 1.4, HOLY.light, 0.25 * a * dim) +
      disc(c[0], c[1], rr, HOLY.light, 0.55 * a * dim) +
      disc(c[0], c[1], rr * 0.55, HOLY.core, 0.9 * a * dim)
    );
  };

  /**
   * The pool: ground glow under the feet while light is pouring. A soft
   * ellipse in the glow tone, no edge and no ring: a ring would be a
   * landing, and nothing landed, it was poured.
   * @param {Pt} b @param {number} w the pour's width in units @param {number} [a]
   */
  const pool = (b, w, a = 1) => {
    const p = feet(b);
    const rx = u(w) * 1.3 + R * 0.4;
    return (
      ellipse(p, rx * 1.25, rx * 0.5, HOLY.glow, 0.18 * a) +
      ellipse(p, rx, rx * 0.4, HOLY.glow, 0.3 * a) +
      ellipse(p, rx * 0.55, rx * 0.22, HOLY.light, 0.35 * a)
    );
  };

  /**
   * The settle: motes rising along the body's skin from the feet toward
   * the head, what the generic heal-rise does in green and this family
   * does in gold. `k` 0..1 is how far they have risen.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const settle = (b, n, rnd, k = 1, a = 1) =>
    holyMotes([b[0], b[1] + R * 0.6], n, BODY * 0.55, rnd, k, a);

  /**
   * One heal, all beats at once, `k` its life: the pour at k<=1, the
   * bloom from 0.5, the settle from 0.8, the pool under all of it.
   * Returns a Mark so the ally can wear it in a scene.
   * @param {Pt} b @param {number} hp heal size @param {number} k @param {Rnd} rnd
   */
  const heal = (b, hp, k, rnd) => {
    const w = widthFor(hp);
    const pourK = Math.min(2, k);
    const pourA = k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 1.6);
    return /** @type {Mark} */ ({
      under: pool(b, w, k < 1 ? k : Math.max(0, 1 - (k - 1) * 1.2)),
      over:
        (pourA > 0 ? pour(b, w, pourK, pourA) : "") +
        (k > 0.5 ? bloom(b, (k - 0.5) * 2, 1) : "") +
        (k > 0.8 ? settle(b, 6 + Math.round(w / 2), rnd, Math.min(1, (k - 0.8) * 1.4)) : ""),
    });
  };

  /**
   * The word: Word of Healing's spoken sign, three soft arcs rippling
   * from the mouth, the way a shout is drawn. `big` is the under-half
   * case: the arcs reach r+6 and go white.
   * @param {Pt} b @param {number} [k] @param {boolean} [big]
   */
  const word = (b, k = 1, big = false) => {
    const m = /** @type {Pt} */ ([b[0] + R * 0.25, head(b)[1] + u(2)]);
    let s = "";
    const n = big ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const rr = u(4 + i * 3.2) * (0.6 + 0.4 * k);
      const col = big && i === n - 1 ? HOLY.core : HOLY.light;
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 8; j++) {
        const a = -TAU / 7 + (j / 8) * (TAU / 3.5);
        pts.push([m[0] + Math.cos(a) * rr, m[1] + Math.sin(a) * rr * 0.9]);
      }
      s += line(pts, col, u(big ? 1.4 : 1.1), (0.9 - i * 0.2) * k);
    }
    s += disc(m[0], m[1], u(1.3), HOLY.core, 0.9 * k);
    return s;
  };

  /**
   * The gaze: Jamei's light comes down at a slant from a bright point over
   * the caster's head to the ally's chest, a soft slanted pour. `k` its
   * life as `pour`.
   * @param {Pt} caster @param {Pt} ally @param {number} w @param {number} [k] @param {number} [a]
   */
  const gaze = (caster, ally, w, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const eye = /** @type {Pt} */ ([caster[0], head(caster)[1] - u(10)]);
    const c = chest(ally);
    const d = dir(eye, c);
    const n = perp(d);
    const W = u(w) * (0.4 + 0.6 * on);
    const len = Math.hypot(c[0] - eye[0], c[1] - eye[1]);
    let s = "";
    const steps = /** @type {Array<[number, string, number]>} */ ([
      [1.0, HOLY.light, 0.22],
      [0.6, HOLY.light, 0.32],
      [0.28, HOLY.core, 0.6],
    ]);
    for (const [sw, col, al] of steps) {
      const hw = (W * sw) / 2;
      const seg = /** @type {Array<[number, number, number]>} */ ([
        [0, 0.3, 0.3],
        [0.3, 0.65, 0.6],
        [0.65, 1, 1],
      ]);
      for (const [t0, t1, sa] of seg) {
        const p0 = step(eye, d, len * t0),
          p1 = step(eye, d, len * t1);
        s += poly(
          [step(p0, n, -hw), step(p0, n, hw), step(p1, n, hw), step(p1, n, -hw)],
          col,
          al * sa * a * dim,
        );
      }
    }
    // the eye: a bright point over the caster, the only thing the caster adds
    s +=
      disc(eye[0], eye[1], u(3), HOLY.light, 0.5 * a * dim) +
      disc(eye[0], eye[1], u(1.4), HOLY.core, 1 * a * dim);
    return s;
  };

  /**
   * The whisper: no sky at all. A thin thread of motes from the caster's
   * hand to the ally's head, and the smallest bloom. Quiet is the point.
   * @param {Pt} caster @param {Pt} ally @param {Rnd} rnd @param {number} [k]
   */
  const whisper = (caster, ally, rnd, k = 1) => {
    const h = hand(caster, ally);
    const ear = /** @type {Pt} */ ([ally[0] - R * 0.5, head(ally)[1] + u(3)]);
    return (
      moteThread(h, ear, 7, rnd, k) + disc(ear[0], ear[1], u(2.2), HOLY.core, 0.8 * Math.min(1, k))
    );
  };

  /**
   * The glint: Glimmer of Light's whole signature, a four-point star at
   * the chest that is there one frame and gone the next. No pour.
   * @param {Pt} b @param {number} [k] 0..1 grows, past 1 fades @param {number} [r] arm length in units
   */
  const glint = (b, k = 1, r = 9) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = chest(b);
    const L = u(r) * on;
    let s = "";
    for (const [dx, dy, l] of /** @type {Array<[number, number, number]>} */ ([
      [1, 0, 1],
      [0, 1, 1.2],
      [0.7, 0.7, 0.45],
      [0.7, -0.7, 0.45],
    ])) {
      s += line(
        [
          [c[0] - dx * L * l, c[1] - dy * L * l],
          [c[0] + dx * L * l, c[1] + dy * L * l],
        ],
        HOLY.light,
        u(1.6),
        0.8 * dim,
      );
      s += line(
        [
          [c[0] - dx * L * l * 0.7, c[1] - dy * L * l * 0.7],
          [c[0] + dx * L * l * 0.7, c[1] + dy * L * l * 0.7],
        ],
        HOLY.core,
        u(0.8),
        1 * dim,
      );
    }
    s += disc(c[0], c[1], u(3) * on, HOLY.core, 1 * dim);
    return s;
  };

  /**
   * The return: Healing Light's three energy motes flying back from the
   * ally's chest to the caster's hand, after the pour.
   * @param {Pt} ally @param {Pt} caster @param {Rnd} rnd @param {number} [k]
   */
  const returnMotes = (ally, caster, rnd, k = 1) =>
    moteThread(chest(ally), hand(caster, ally), 3, rnd, k);

  /**
   * The ethereal pour: Ethereal Light's column has no body, only a
   * wavering outline and drifting motes inside it. `rnd` wavers it.
   * @param {Pt} b @param {number} w @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const etherealPour = (b, w, rnd, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = chest(b);
    const W = u(w) * (0.4 + 0.6 * on);
    const H = u(44) * (0.6 + 0.4 * on);
    let s = pour(b, w, k, a * 0.35);
    for (const side of [-1, 1]) {
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 10; j++) {
        const t = j / 10;
        const x = c[0] + side * (W / 2) * (1 + 0.2 * t) + (rnd() - 0.5) * u(2.4);
        pts.push([x, c[1] - H * t]);
      }
      s += line(
        pts,
        HOLY.light,
        u(0.9),
        0.6 * a * dim * (1 - 0.3),
        ` stroke-dasharray="${f(u(2.5))} ${f(u(2))}"`,
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = c[0] + (rnd() - 0.5) * W * 0.9,
        y = c[1] - rnd() * H * 0.9;
      s += disc(x, y, u(1), HOLY.mote, 0.7 * a * dim);
    }
    return s;
  };

  /**
   * The dissolve: an interrupted Ethereal Light, the column gone to motes
   * drifting sideways and down, nothing reaching the chest.
   * @param {Pt} b @param {number} w @param {Rnd} rnd @param {number} [k]
   */
  const dissolve = (b, w, rnd, k = 1) => {
    const c = chest(b);
    let s = "";
    for (let i = 0; i < 14; i++) {
      const t = rnd();
      const x = c[0] + (rnd() - 0.5) * u(w) * (1 + 2.2 * k) * 1.2;
      const y = c[1] - u(44) * t + k * u(6) * rnd();
      s += disc(x, y, u(0.9 + rnd() * 0.6), HOLY.mote, 0.55 * (1 - k * 0.5));
    }
    return s;
  };

  /**
   * The banked hand: the family's mark for a Monk whose own skills are
   * disabled by a heal (Gift of Health, Light of Deliverance, Healing
   * Burst). The cast glow's place on the weapon hand, but cooled: a dark
   * disc with a thin gold rim that thins as the time runs out. Nothing
   * on the ground, nothing on the skills bar from the body's side.
   * @param {Pt} b @param {number} [left] 0..1 of the duration left
   */
  const bankedHand = (b, left = 1) => {
    const h = /** @type {Pt} */ ([b[0] + R * 0.82, b[1] + R * 0.1]);
    const rr = u(4);
    return /** @type {Mark} */ ({
      under: "",
      over:
        disc(h[0], h[1], rr, "#2b2924", 0.85) +
        `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(rr)}" fill="none" stroke="${HOLY.gold}" stroke-width="${f(u(0.6 + 1.0 * left))}" stroke-opacity="${f(0.5 + 0.4 * left)}"/>` +
        disc(h[0], h[1], u(1.1), HOLY.edge, 0.9),
    });
  };

  /**
   * The touch: Healing Touch has no sky either. The caster's palm meets
   * the ally's shoulder and the light is born there, a palm flash between
   * the two bodies with the bloom on the ally. Both are adjacent.
   * @param {Pt} caster @param {Pt} ally @param {Rnd} rnd @param {number} [k] @param {boolean} [doubled]
   */
  const touch = (caster, ally, rnd, k = 1, doubled = true) => {
    const h = hand(caster, ally);
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const rr = u(doubled ? 7 : 5) * (0.5 + 0.5 * on);
    let s =
      disc(h[0], h[1], rr * 1.5, HOLY.light, 0.3 * dim) +
      disc(h[0], h[1], rr, HOLY.light, 0.6 * dim);
    s += disc(h[0], h[1], rr * 0.5, HOLY.core, 1 * dim);
    for (let i = 0; i < (doubled ? 8 : 5); i++) {
      const a = rnd() * TAU,
        d = rr * (1 + rnd() * 0.9);
      s += disc(h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d * 0.8, u(1.1), HOLY.mote, 0.8 * dim);
    }
    return s;
  };

  /**
   * The shawl: Words of Comfort wraps the light round the shoulders, a
   * soft arc over them instead of a column from above; `doubled` is the
   * conditioned case, a second brighter arc inside it.
   * @param {Pt} b @param {number} [k] @param {boolean} [doubled]
   */
  const shawl = (b, k = 1, doubled = false) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.35]);
    let s = "";
    const arcs = doubled
      ? /** @type {Array<[number, string, number]>} */ ([
          [1.25, HOLY.light, 0.5],
          [1.05, HOLY.core, 0.9],
        ])
      : /** @type {Array<[number, string, number]>} */ ([[1.15, HOLY.light, 0.7]]);
    for (const [rk, col, al] of arcs) {
      const rr = R * rk * (0.7 + 0.3 * on);
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 14; j++) {
        const a = Math.PI + (j / 14) * Math.PI;
        pts.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.75]);
      }
      s += line(pts, col, u(doubled ? 2.4 : 2.8), al * dim);
    }
    return s;
  };

  /**
   * The kiss: Dwayna's Kiss lifts the ally's own light. The body's ring (the
   * brass ring's place, r + 3.25 u) lights white as one and six motes rise
   * off it to the chest; the pour that follows is sized by the ladder, so
   * the width says what the marks were worth. Nothing is lit per mark: the
   * renderer sees no statuses at an impact, only the heal's amount.
   * `k` is how far the motes have travelled.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k]
   */
  const kiss = (b, rnd, k = 1) => {
    const c = chest(b);
    const rr = R + u(3.25);
    const a = 0.9 * (1 - 0.45 * k);
    let s = `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(rr)}" fill="none" stroke="${HOLY.core}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(a)}"/>`;
    for (let i = 0; i < 6; i += 1) {
      const t = (i / 6) * TAU + 0.35;
      const p = /** @type {Pt} */ ([b[0] + rr * Math.cos(t), b[1] + rr * Math.sin(t)]);
      s += disc(p[0], p[1], u(1.4), HOLY.core, 0.95 * (1 - 0.5 * k));
      s += moteThread(p, c, 1, rnd, k);
    }
    return s;
  };

  /**
   * A gift in the hands: Gift of Health's light is gathered at the
   * caster's hand before it is given, a bright bundle on the palm.
   * @param {Pt} caster @param {Pt} ally @param {Rnd} rnd @param {number} [k]
   */
  const bundle = (caster, ally, rnd, k = 1) => {
    const h = hand(caster, ally);
    const rr = u(5) * (0.5 + 0.5 * k);
    return (
      disc(h[0], h[1], rr * 1.3, HOLY.light, 0.45) +
      disc(h[0], h[1], rr, HOLY.core, 0.9) +
      holyMotes([h[0], h[1] - u(2)], 6, 4, rnd, 0.5)
    );
  };

  /**
   * The miss: a heal that had nothing to do (Cure Hex on a clean ally):
   * the sky brightens a touch over the body and nothing comes down.
   * @param {Pt} b
   */
  const nothing = (b) => {
    const c = chest(b);
    return (
      disc(c[0], c[1] - u(40), u(5), HOLY.light, 0.3) +
      disc(c[0], c[1] - u(40), u(2), HOLY.core, 0.55)
    );
  };

  return {
    ...K,
    widthFor,
    pour,
    bloom,
    pool,
    settle,
    heal,
    word,
    gaze,
    whisper,
    glint,
    returnMotes,
    etherealPour,
    dissolve,
    bankedHand,
    touch,
    shawl,
    kiss,
    bundle,
    nothing,
  };
};
