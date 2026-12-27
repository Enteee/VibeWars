// Ether, the glyphs board (#6106): the Elementalist skills whose effect is
// Energy or the next spell, stacked on the Energy Storage kit
// (`ether-study-vocab.mjs`). The one idea: Ether laid down, worn, and picked
// up. A glyph is the ribbon laid on the feet ellipse; it is told apart by the
// STRUCTURE of its rings, never by a 2-3 px mark, because five mark kinds on
// top of storage's three would not read at game zoom:
//
//   Concentration  SEALED   a thick closed outer band, no marks: nothing gets in
//   Sacrifice      NOTCHED  the outer ring opened at the front, bead caps: the
//                           spell slips out at once
//   Renewal        TRIPLE   three rings, 1.08, 0.74, 0.5 (elite)
//   Essence        POURED   the floor inside the rings a silver puddle: the reserve
//                           poured out on the ground
//   Elemental Pwr  TICKED   ten ticks from the outer ring in, never counting
//
// An attunement is the ribbon worn (the one sash) with a travelling light in
// its element's colour: the element goes in ONE place on the worn marks, the
// attunement's light and the conjure's hem, keyed off `skillId`. A conjure is
// the ribbon tied at the weapon hand, its hem in the element's colour, that
// flares when its own message fires and bursts at the victim. Second Wind is
// the ribbon pulled off: the sash rises off the chest under a gold hem while
// beads fall into the head and the bloom opens; every worn Ether mark ends
// under `releasedBy`.
//
// Stand-ins for the two element glyphs already drawn, so the five can be
// proved apart from them: Glyph of Immolation (fire-statuses.ts, a fire glyph
// turning slowly) and Glyph of Swiftness (air-statuses.ts, a pale wind glyph
// spinning fast).

import { C, disc, f, line } from "./skill-signature-study-lib.mjs";
import { etherVocab } from "./ether-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./ether-study-vocab.mjs").Mark} Mark */
/** @typedef {"sealed" | "notched" | "triple" | "poured" | "ticked"} GlyphKind */
/** @typedef {"fire" | "water" | "air" | "earth"} Element */
/** @typedef {{ el: Element, t: number, flare?: number }} Light */

export const etherGlyphVocab = (/** @type {number} */ S) => {
  const K = etherVocab(S);
  const {
    u,
    TAU,
    ETHER,
    R,
    chest,
    hand,
    feet,
    feetEllipse,
    ribbon,
    bead,
    sashPts,
    inMotes,
    bloom,
  } = K;

  // The element tints, the four element studies' own: fire's ember, water's
  // teal, air's glow, earth's ochre. Used in one place per worn mark.
  const TINT = /** @type {Record<Element, string>} */ ({
    fire: "#ff8a3d",
    water: "#3f8a94",
    air: "#a77bff",
    earth: "#c98d3c",
  });
  // Water's teal is darker than the ribbon, so its light carries a pale core.
  const TINT_CORE = /** @type {Record<Element, string>} */ ({
    fire: "#ffe2c4",
    water: "#c4e3e6",
    air: "#ece2ff",
    earth: "#f2dcb4",
  });

  /** @typedef {{ cx: number, cy: number, rx: number, ry: number }} Ell */

  /** A point on an ellipse at `ang`, scaled by `k`. @param {Ell} e @param {number} ang @param {number} [k] */
  const onE = (e, ang, k = 1) =>
    /** @type {Pt} */ ([e.cx + Math.cos(ang) * e.rx * k, e.cy + Math.sin(ang) * e.ry * k]);

  /** Points along an ellipse from `a0` to `a1`, `n` of them. @param {Ell} e @param {number} a0 @param {number} a1 @param {number} [k] @param {number} [n] */
  const arcPts = (e, a0, a1, k = 1, n = 28) => {
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(onE(e, a0 + ((a1 - a0) * i) / n, k));
    return pts;
  };

  /**
   * One ribbon ring on the feet ellipse: hem wide and faint, the dark step,
   * the silver; `w` is the silver's width in units, `gap` an opening at `at`
   * (rad, width rad). @param {Ell} e @param {number} sc @param {number} w @param {number} a @param {{ at: number, width: number } | undefined} [gap]
   */
  const ring = (e, sc, w, a, gap) => {
    if (!gap) {
      const el = (/** @type {string} */ col, /** @type {number} */ sw, /** @type {number} */ al) =>
        `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * sc)}" ry="${f(e.ry * sc)}" fill="none" stroke="${col}" stroke-width="${f(sw)}" stroke-opacity="${f(al)}"/>`;
      return (
        el(ETHER.hem, u(w) * 2, 0.35 * a) +
        el(ETHER.deep, u(w) * 1.3, 0.5 * a) +
        el(ETHER.silver, u(w), 0.95 * a)
      );
    }
    const a0 = gap.at + gap.width / 2;
    const a1 = gap.at - gap.width / 2 + TAU;
    const pts = arcPts(e, a0, a1, sc, 40);
    return (
      line(pts, ETHER.hem, u(w) * 2, 0.35 * a, "", "butt") +
      line(pts, ETHER.deep, u(w) * 1.3, 0.5 * a, "", "butt") +
      line(pts, ETHER.silver, u(w), 0.95 * a, "", "butt")
    );
  };

  /** The front of the feet ellipse: toward the viewer, +y. */
  const FRONT = TAU / 4;
  /** Sacrifice's notch, rad: 50 degrees. */
  const NOTCH = (50 / 360) * TAU;
  /** Elemental Power's ticks. */
  const TICKS = 10;

  /**
   * The five glyphs, told apart by ring structure. `spin` turns what turns
   * (the notch, the ticks; the sealed band has nothing to turn), `k` grows
   * the rings in from the centre (the cast), `a` fades the whole (the end).
   * @param {Pt} b @param {GlyphKind} kind @param {number} [spin] @param {number} [k] @param {number} [a]
   */
  const glyph5 = (b, kind, spin = 0, k = 1, a = 1) => {
    const e0 = feetEllipse(b);
    const kk = Math.min(1, k);
    const e = { cx: e0.cx, cy: e0.cy, rx: e0.rx * kk, ry: e0.ry * kk };
    let s = "";
    if (kind === "sealed") {
      // The band: one ring 2.4 u wide where the others are 1.3, closed, and the thin inner.
      s += ring(e, 1.08, 2.4, a) + ring(e, 0.74, 0.5, a * 0.85);
      return s;
    }
    if (kind === "notched") {
      s += ring(e, 1.08, 1.3, a, { at: FRONT + spin, width: NOTCH });
      s += ring(e, 0.74, 0.5, a * 0.85);
      if (kk > 0.3) {
        // Bead caps on the two ends of the opening.
        s += bead(onE(e, FRONT + spin + NOTCH / 2, 1.08), 1.9, a);
        s += bead(onE(e, FRONT + spin - NOTCH / 2, 1.08), 1.9, a);
      }
      return s;
    }
    if (kind === "triple") {
      // Three rings two units apart at 1x: the only glyph with more than two.
      s += ring(e, 1.08, 1.3, a) + ring(e, 0.82, 1.0, a) + ring(e, 0.56, 0.8, a * 0.9);
      return s;
    }
    if (kind === "poured") {
      // The reserve poured out: the floor inside the rings is a silver puddle,
      // the one filled Ether glyph, the fill a hue no element glyph uses.
      s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * 1.08)}" ry="${f(e.ry * 1.08)}" fill="${ETHER.puddle}" fill-opacity="${f(0.5 * a * kk)}"/>`;
      s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * 0.74)}" ry="${f(e.ry * 0.74)}" fill="${ETHER.silver}" fill-opacity="${f(0.3 * a * kk)}"/>`;
      s += ring(e, 1.08, 1.3, a) + ring(e, 0.74, 0.5, a * 0.85);
      return s;
    }
    // ticked
    s += ring(e, 1.08, 1.3, a) + ring(e, 0.74, 0.5, a * 0.85);
    if (kk > 0.3) {
      for (let i = 0; i < TICKS; i++) {
        const ang = spin + (i / TICKS) * TAU;
        const p = onE(e, ang, 1.08);
        const q = onE(e, ang, 0.62);
        s +=
          line([p, q], ETHER.deep, u(1.8), 0.5 * a) + line([p, q], ETHER.silver, u(1.0), 0.95 * a);
      }
    }
    return s;
  };

  /**
   * The front half of a ring out, silver on a hem, `r` units, screen angles
   * 0 to π (the half toward the viewer): a mark that is drawn over the body
   * and must not cross it. @param {Pt} b @param {number} r @param {number} [a]
   */
  const frontArc = (b, r, a = 1) => {
    const half = (
      /** @type {number} */ rr,
      /** @type {string} */ stroke,
      /** @type {number} */ w,
      /** @type {number} */ o,
    ) =>
      `<path d="M${f(b[0] + rr)} ${f(b[1])}A${f(rr)} ${f(rr)} 0 0 1 ${f(b[0] - rr)} ${f(b[1])}" fill="none" stroke="${stroke}" stroke-width="${f(u(w))}" stroke-opacity="${f(o)}" stroke-linecap="round"/>`;
    return (
      half(u(r), ETHER.hem, 2.4, 0.45 * a) +
      half(u(r), ETHER.silver, 1.3, 0.9 * a) +
      half(u(r) - u(1), ETHER.core, 0.5, 0.85 * a)
    );
  };

  /**
   * The pick-up: the glyph flashing out as it is spent (`spentBy` non-null).
   * An OnBodyEnd paints over the body, so only the FRONT arc of the ring is
   * drawn: it leaves the feet at `k` 0..1, 8 to 22 u, 250 ms, the lower half
   * of RESTORATION_BEAT's ring, and never crosses the legs.
   * @param {Pt} b @param {number} k
   */
  const pickUp = (b, k) => frontArc(feet(b), 8 + 14 * k, 1 - k * 0.6);

  // ---- the attunements: the tinted light on the one sash -------------------------------

  /**
   * The travelling light in an element's colour: a tinted run a fifth of the
   * sash long at `t` (0 shoulder .. 1 hip), a pale core on top. `flare`
   * widens and brightens it on the beat. @param {Pt} b @param {Light} l @param {number} [w]
   */
  const tintLight = (b, l, w = 2.2) => {
    const pts = sashPts(b);
    const i0 = Math.max(0, Math.min(8, Math.floor(l.t * 9) - 1));
    const seg = pts.slice(i0, i0 + 3);
    if (seg.length < 2) return "";
    const fl = 1 + (l.flare ?? 0) * 0.5;
    return (
      line(seg, TINT[l.el], u(w) * 1.7 * fl, 0.55 + (l.flare ?? 0) * 0.35) +
      line(seg, TINT[l.el], u(w) * 1.15 * fl, 0.95) +
      line(seg, TINT_CORE[l.el], u(w) * 0.45 * fl, 0.95)
    );
  };

  /**
   * The sash worn with one or more attunements: the storage sash (its width,
   * beads and cross are the other Ether enchantments') and a tinted light
   * per attunement. @param {Pt} b @param {Light[]} lights @param {Parameters<typeof K.sash>[1]} [o]
   */
  const attuneSash = (b, lights, o = {}) =>
    K.sash(b, { ...o, lit: undefined }) + lights.map((l) => tintLight(b, l, o.w ?? 2.2)).join("");

  /**
   * The attunement's beat: a spell of its line cast (`energy: true` under its
   * id). The chest pulses, the light flares, silver beads fall into the head.
   * The tint stays on the light alone. @param {Pt} b @param {Element} el @param {number} t @param {number} k @param {Rnd} rnd @param {Parameters<typeof K.sash>[1]} [o]
   */
  const attuneBeat = (b, el, t, k, rnd, o = {}) =>
    K.pulse(b, k) +
    attuneSash(b, [{ el, t, flare: 1 - k * 0.5 }], { ...o, flare: 0.8 }) +
    inMotes(b, 4, rnd, k);

  // ---- the conjures: the ribbon tied at the weapon hand -------------------------------

  /**
   * The tied ribbon: a knot bead on the weapon hand (toward `t`) and two
   * tails 10 u long hanging from it, the hem in the element's colour. `k`
   * grows it (the cast ties it), `a` fades it (the end), `flare` is the blow
   * (`firedAt`): the knot bright, the hem wide. @param {Pt} b @param {Pt} t @param {Element} el @param {{ k?: number, a?: number, flare?: number }} [o]
   */
  const tied = (b, t, el, o = {}) => {
    const k = Math.min(1, o.k ?? 1);
    const a = o.a ?? 1;
    const fl = o.flare ?? 0;
    const h = hand(b, t);
    const side = t[0] >= b[0] ? 1 : -1;
    const L = u(10) * k;
    /** @type {Pt[]} */
    const tail1 = [h, [h[0] + side * u(1.8), h[1] + L * 0.55], [h[0] + side * u(3.6), h[1] + L]];
    /** @type {Pt[]} */
    const tail2 = [
      h,
      [h[0] - side * u(1.2), h[1] + L * 0.5],
      [h[0] - side * u(1.4), h[1] + L * 0.9],
    ];
    let s = "";
    if (fl > 0) {
      s += disc(h[0], h[1], u(5) * fl, TINT[el], 0.35 * fl);
      s += K.ringOut(h, 4 + 5 * fl, 0.8 * (1 - fl * 0.4), TINT[el]);
    }
    // The element's hem, laid on strong under both tails: the one place the conjure carries its colour.
    s +=
      line(tail1, TINT[el], u(2.2) * 2.1, 0.7 * a) + line(tail2, TINT[el], u(1.8) * 2.1, 0.7 * a);
    s += ribbon(tail1, 2.2 + fl * 0.4, a, TINT[el]) + ribbon(tail2, 1.8 + fl * 0.3, a, TINT[el]);
    s += disc(h[0], h[1], u(2.8) * 1.7, TINT[el], 0.6 * a);
    s += bead(h, 2.8 + fl * 0.5, a, TINT[el]);
    if (fl > 0) s += disc(h[0], h[1], u(1.2), ETHER.core, 0.95);
    return s;
  };

  /**
   * The conjure's blow at the victim: its own message, `damage` 1 under its
   * id. A tinted-hem ring leaving the body at `k`, a white pin, two silver
   * slivers thrown off. Needs only the hit's `at`. @param {Pt} v @param {Element} el @param {number} k
   */
  const conjureHit = (v, el, k) => {
    const c = /** @type {Pt} */ ([v[0], v[1] - R * 0.2]);
    const r = u(5 + 9 * k);
    const al = 1 - k * 0.5;
    let s = `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${TINT[el]}" stroke-width="${f(u(2.4))}" stroke-opacity="${f(0.9 * al)}"/>`;
    s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r - u(1.6))}" fill="none" stroke="${ETHER.silver}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(0.9 * al)}"/>`;
    s += disc(c[0], c[1], u(4) * (1 - k * 0.5), TINT[el], 0.35 * (1 - k));
    s += disc(c[0], c[1], u(2.6), ETHER.core, 0.9);
    for (let i = 0; i < 2; i++) {
      const ang = -TAU / 4 + (i === 0 ? -0.6 : 0.6);
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * u(5 + 6 * k),
        c[1] + Math.sin(ang) * u(5 + 6 * k),
      ]);
      s += bead(p, 1.2, 1 - k * 0.5, TINT[el]);
    }
    return s;
  };

  // ---- Second Wind: the ribbon pulled off ------------------------------------------------

  /**
   * The release: the worn sash lifted off the chest and fading under a gold
   * hem, `k` 0..1, while beads fall into the head and the bloom opens; every
   * shed mark ends under `releasedBy`. Nothing red: this is help. @param {Pt} b @param {number} k @param {Rnd} rnd @param {number} [beads]
   */
  const release = (b, k, rnd, beads = 3) => {
    const lift = u(6) * k;
    const pts = sashPts(b).map((p) => /** @type {Pt} */ ([p[0], p[1] - lift]));
    const a = Math.max(0, 1 - k * 0.9);
    let s = ribbon(pts, 2.2, a);
    for (let i = 0; i < beads; i++) {
      const p = pts[Math.round(((i + 1) / (beads + 1)) * 9)] ?? pts[4] ?? b;
      s += bead(p, 1.7, a);
    }
    s += bloom(b, 40, Math.min(1.6, 0.3 + k * 1.3));
    s += inMotes(b, 4, rnd, Math.min(1, 0.2 + k));
    const c = chest(b);
    s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R * (0.5 + k * 0.6))}" fill="none" stroke="${ETHER.hem}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.7 * (1 - k))}"/>`;
    return s;
  };

  // ---- stand-ins: the two element glyphs already in the renderer --------------------------

  const FIRE = "#ff8a3d";
  const FIRE_PALE = "#ffe2c4";
  const FIRE_GOLD = "#ffd76a";
  const WIND = "#dcd2ff";
  const AIR_GLOW = "#a77bff";

  /** Glyph of Immolation as fire-statuses.ts draws it: a fire fill, two rings, six spokes with dots. @param {Pt} b @param {number} [spin] */
  const immolation = (b, spin = 0) => {
    const e = feetEllipse(b);
    let s = `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx)}" ry="${f(e.ry)}" fill="${FIRE}" fill-opacity="0.22"/>`;
    s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx)}" ry="${f(e.ry)}" fill="none" stroke="${FIRE}" stroke-width="${f(u(1.7))}" stroke-opacity="0.95"/>`;
    s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * 0.8)}" ry="${f(e.ry * 0.8)}" fill="none" stroke="${FIRE}" stroke-width="${f(u(0.8))}" stroke-opacity="0.7"/>`;
    for (let i = 0; i < 6; i++) {
      const ang = spin + (i / 6) * TAU;
      const o = onE(e, ang);
      const q = onE(e, ang, 0.8);
      s += line([q, o], FIRE, u(0.9), 0.9);
      s += disc(o[0], o[1], u(1.3), i % 2 === 0 ? FIRE_PALE : FIRE_GOLD, 1);
    }
    return s;
  };

  /** Glyph of Swiftness as air-statuses.ts draws it: a pale fill, two rings, six commas. @param {Pt} b @param {number} [spin] */
  const swiftness = (b, spin = 0) => {
    const e = feetEllipse(b);
    let s = `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx)}" ry="${f(e.ry)}" fill="${AIR_GLOW}" fill-opacity="0.14"/>`;
    s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx)}" ry="${f(e.ry)}" fill="none" stroke="${WIND}" stroke-width="${f(u(1.8))}" stroke-opacity="0.9"/>`;
    s += `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * 0.78)}" ry="${f(e.ry * 0.78)}" fill="none" stroke="${AIR_GLOW}" stroke-width="${f(u(1.1))}" stroke-opacity="0.74"/>`;
    for (let i = 0; i < 6; i++) {
      const head = spin + (i / 6) * TAU;
      s += line(arcPts(e, head - 0.7, head, 0.89, 6), FIRE_PALE, u(1.4), 0.85);
      const p = onE(e, head, 0.89);
      s += disc(p[0], p[1], u(1), "#ffffff", 1);
    }
    return s;
  };

  return {
    ...K,
    TINT,
    TINT_CORE,
    onE,
    arcPts,
    glyph5,
    pickUp,
    tintLight,
    attuneSash,
    attuneBeat,
    tied,
    conjureHit,
    release,
    immolation,
    swiftness,
    ink: C.inkDim,
  };
};
