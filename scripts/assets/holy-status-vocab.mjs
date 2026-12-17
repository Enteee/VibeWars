// The Holy marks worn on a body: the Smiting Prayers hexes and
// enchantments of Monk slice 2 (#5273), built on the Holy vocabulary of
// `holy-study-vocab.mjs` (#5331's ray, flash ring, motes, symbol). Each
// mark returns what lies under the body (`paintUnder`: the feet) and what
// sits on and round it (`paintOver`: skin, chest, shoulders, hand), as the
// Earth and Water statuses boards did, so a body can wear several at once
// and the stack can be judged.
//
// Places (the Air board's, #5293): the feet ellipse under the body, the
// right shoulder slot for a hex, the body skin, the chest, the weapon hand.
// Nothing reaches past r+6, the bodies' outer limit, so the health bar at
// r+8 and the name are never touched.
//
// Every reactive mark answers the same way: it flares white and a thin
// 3.5 u ray lands on the offender. That is the family's "judgement" beat,
// and the mark's shape says which skill judged.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { holyVocab } from "./holy-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const holyStatusVocab = (/** @type {number} */ S) => {
  const V = holyVocab(S);
  const { u, BODY, TAU, HOLY, feet, holyRay, flashRing, holyMotes, moteThread, splinters } = V;
  const R = u(BODY);

  // The statuses' own tones, next to HOLY's. `violet` is the renderer's hex
  // colour (body-rings.ts HEX_COLOUR), drawn only for the hex that Smite Hex
  // shatters: it is what is removed, never a Holy shape. `smudge` is a
  // condition's grey-brown, what Smite Condition burns off. `ember` is
  // Zealot's Fire's tint, the base step of its flames only: its damage is
  // fire, as Stonesoul's jade said its was earth. `brass` is the renderer's
  // enchantment ring, drawn here so the marks are judged against it.
  const TONE = {
    violet: "#a77bff",
    violetDeep: "#5d3fa8",
    smudge: "#6e6a5c",
    smudgeLit: "#9a948a",
    ember: "#e0883a",
    brass: "#e8c27a",
  };

  const lim = R + u(6); // r+6: nothing a mark draws goes past this

  /** @param {Pt} b @param {number} ang @param {number} k radii from the centre */
  const at = (b, ang, k) =>
    /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * k, b[1] + Math.sin(ang) * R * k]);

  /** An edged gold stroke: the edge wide under, gold over, a white heart on top at `core` of the width. */
  const edgedLine = (/** @type {Pt[]} */ pts, /** @type {number} */ w, a = 1, core = 0.3) =>
    line(pts, HOLY.edge, w, a) +
    line(pts, HOLY.gold, w * 0.6, a) +
    (core > 0 ? line(pts, HOLY.core, w * core, a) : "");

  /** An edged gold shape. @param {Pt[]} pts */
  const edgedPoly = (pts, a = 1, fill = HOLY.gold) =>
    poly(pts, HOLY.edge, a) + poly(shrink(pts, 0.78), fill, a);

  /** `pts` pulled toward their centroid by `k`. @param {Pt[]} pts */
  const shrink = (pts, k) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return pts.map((p) => /** @type {Pt} */ ([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]));
  };

  /** A flat ground ellipse ring at the feet of `b`, `r` units, gold, edged. */
  const reachRing = (/** @type {Pt} */ b, /** @type {number} */ r, a = 0.35, w = 1.6) => {
    const c = feet(b);
    const rx = u(r),
      ry = u(r) * 0.5;
    return (
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${HOLY.edge}" stroke-width="${f(u(w))}" stroke-opacity="${f(a)}"/>` +
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(w) * 0.45)}" stroke-opacity="${f(a)}"/>`
    );
  };

  /** The thin judgement ray every reactive mark answers with: 3.5 u onto the offender's feet, with its flash. @param {Pt} t */
  const judge = (t, k = 1, w = 3.5) =>
    holyRay(feet(t), w, 60, k) + flashRing(feet(t), 10, Math.min(1, k));

  // ---- the hex brand (the Scourges) -------------------------------------------------

  /** The right shoulder slot's centre: x 1.05 r, y -0.95 r (Air board, #5293). @param {Pt} b */
  const slot = (b) => /** @type {Pt} */ ([b[0] + R * 1.05, b[1] - R * 0.95]);

  /**
   * The judged stain under a Scourged foe: a small edged gold ellipse on the
   * feet, 0.9 r wide, shared by the three Scourges so "Holy hex" reads as one
   * family before the glyph says which. `k` is the forming beat.
   * @param {Pt} b
   */
  const stain = (b, k = 1, a = 1) => {
    const c = feet(b);
    const rx = R * 0.9 * Math.min(1, k),
      ry = rx * 0.42;
    return (
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${HOLY.edge}" fill-opacity="${f(0.8 * a)}"/>` +
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx * 0.72)}" ry="${f(ry * 0.72)}" fill="${HOLY.gold}" fill-opacity="${f(0.75 * a)}"/>` +
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx * 0.35)}" ry="${f(ry * 0.35)}" fill="${HOLY.light}" fill-opacity="${f(0.9 * a)}"/>`
    );
  };

  /**
   * A Scourge's glyph in the hex slot, 0.6 r across, gold with the edge,
   * `flare` lighting it white (0 worn, 1 the instant it bites). `kind`:
   * "healing" is a cross barred by a diagonal (the heal denied), "enchantment"
   * a ring pierced from above by a spike, "sacrifice" a drop-point with two
   * bars (twice). `k` is the forming beat: the glyph grows from the slot's
   * centre.
   * @param {Pt} b @param {"healing" | "enchantment" | "sacrifice"} kind
   */
  const glyph = (b, kind, k = 1, flare = 0) => {
    const c = slot(b);
    const g = R * 0.3 * Math.min(1, k);
    const w = u(1.8);
    const hot = flare > 0 ? HOLY.core : HOLY.gold;
    let s = "";
    if (flare > 0) s += disc(c[0], c[1], g * (1.3 + flare), HOLY.light, 0.35 * flare);
    if (kind === "healing") {
      s +=
        edgedLine(
          [
            [c[0] - g, c[1]],
            [c[0] + g, c[1]],
          ],
          w,
          1,
          0,
        ) +
        edgedLine(
          [
            [c[0], c[1] - g],
            [c[0], c[1] + g],
          ],
          w,
          1,
          0,
        );
      s += edgedLine(
        [
          [c[0] - g * 0.85, c[1] + g * 0.85],
          [c[0] + g * 0.85, c[1] - g * 0.85],
        ],
        w * 1.25,
        1,
        flare > 0 ? 0.5 : 0.35,
      );
    } else if (kind === "enchantment") {
      s += `<circle cx="${f(c[0])}" cy="${f(c[1] + g * 0.15)}" r="${f(g * 0.75)}" fill="none" stroke="${HOLY.edge}" stroke-width="${f(w)}"/>`;
      s += `<circle cx="${f(c[0])}" cy="${f(c[1] + g * 0.15)}" r="${f(g * 0.75)}" fill="none" stroke="${TONE.brass}" stroke-width="${f(w * 0.55)}"/>`;
      s += edgedLine(
        [
          [c[0], c[1] - g * 1.1],
          [c[0], c[1] + g * 0.95],
        ],
        w * 1.1,
        1,
        flare > 0 ? 0.5 : 0.3,
      );
      s += edgedPoly(
        [
          [c[0], c[1] + g * 1.15],
          [c[0] - g * 0.28, c[1] + g * 0.55],
          [c[0] + g * 0.28, c[1] + g * 0.55],
        ],
        1,
        hot,
      );
    } else {
      s += edgedPoly(
        [
          [c[0] - g * 0.75, c[1] - g * 0.55],
          [c[0] + g * 0.75, c[1] - g * 0.55],
          [c[0], c[1] + g],
        ],
        1,
        hot,
      );
      s += edgedLine(
        [
          [c[0] - g * 0.55, c[1] - g * 1.05],
          [c[0] + g * 0.55, c[1] - g * 1.05],
        ],
        w * 0.9,
        1,
        0,
      );
      s += edgedLine(
        [
          [c[0] - g * 0.4, c[1] - g * 1.45],
          [c[0] + g * 0.4, c[1] - g * 1.45],
        ],
        w * 0.9,
        1,
        0,
      );
    }
    if (flare > 0) s += disc(c[0], c[1], g * 0.3 * flare, HOLY.core, 0.9);
    return s;
  };

  /** A Scourge worn: the stain under, the glyph over. @param {Pt} b @param {"healing" | "enchantment" | "sacrifice"} kind */
  const scourge = (b, kind, k = 1, flare = 0) =>
    /** @type {Mark} */ ({ under: stain(b, k), over: glyph(b, kind, k, flare) });

  // ---- Shield of Judgment ---------------------------------------------------------

  /**
   * An arc of five panes across the shoulders (the upper half of the body,
   * 0.72 r to 1.0 r, from 200° to 340°), each a trapezoid of gold with the
   * edge and a white heart; the middle one tallest. `flare` lights them
   * white and adds the elite's r+5 gold edge. `k` forms them from the centre
   * pane outward.
   * @param {Pt} b
   */
  const shieldArc = (b, k = 1, flare = 0) => {
    let s = "";
    const n = 5;
    const lit = Math.ceil(n * Math.min(1, k));
    const order = [2, 1, 3, 0, 4];
    for (let j = 0; j < lit; j++) {
      const i = order[j];
      const a0 = (200 + i * 28) * (TAU / 360),
        a1 = a0 + 24 * (TAU / 360);
      const h = i === 2 ? 1.0 : i === 1 || i === 3 ? 0.94 : 0.86;
      const pts = /** @type {Pt[]} */ ([
        at(b, a0, 0.72),
        at(b, a1, 0.72),
        at(b, a1, h),
        at(b, a0, h),
      ]);
      s += poly(pts, HOLY.edge, 1) + poly(shrink(pts, 0.72), flare > 0 ? HOLY.core : HOLY.light, 1);
      s += line([at(b, (a0 + a1) / 2, 0.76), at(b, (a0 + a1) / 2, h - 0.06)], HOLY.core, u(1), 0.9);
    }
    if (flare > 0) {
      s += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R + u(5))}" fill="none" stroke="${HOLY.core}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.8 * flare)}"/>`;
      s += disc(b[0], b[1] - R * 0.55, R * 0.7, HOLY.light, 0.3 * flare);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- Reversal of Damage ---------------------------------------------------------

  /**
   * One mirror pane held before the chest: a thin rhombus of gold with the
   * edge, 0.9 r wide and 0.5 r tall, a white glint line across it. `flare`
   * whites it out the instant it takes the hit; `shatter` (0..1) is the end
   * beat, the pane gone to five splinters.
   * @param {Pt} b
   */
  const pane = (b, k = 1, flare = 0, shatter = 0, rnd = () => 0.5) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.3]);
    if (shatter > 0) {
      return /** @type {Mark} */ ({
        under: "",
        over: splinters(c, 5, 6 + shatter * 8, rnd, 1 - shatter * 0.8),
      });
    }
    const w = R * 0.45 * Math.min(1, k),
      h = R * 0.25 * Math.min(1, k);
    const pts = /** @type {Pt[]} */ ([
      [c[0] - w, c[1]],
      [c[0], c[1] - h],
      [c[0] + w, c[1]],
      [c[0], c[1] + h],
    ]);
    let s =
      poly(pts, HOLY.edge, 1) + poly(shrink(pts, 0.78), flare > 0 ? HOLY.core : HOLY.light, 0.95);
    s += line(
      [
        [c[0] - w * 0.6, c[1] + h * 0.1],
        [c[0] + w * 0.3, c[1] - h * 0.45],
      ],
      HOLY.core,
      u(0.9),
      0.95,
    );
    if (flare > 0) s += disc(c[0], c[1], w * 1.6, HOLY.light, 0.35 * flare);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- Retribution ------------------------------------------------------------------

  /**
   * Eight thorns standing out from the body's rim, from 1.04 r to r+5 (just
   * inside the limit), gold with the edge and a white tip. `litAt` is the
   * angle (rad) of the thorn that answers a hit: it goes white and grows a
   * ray. `k` raises them from the rim.
   * @param {Pt} b
   */
  const thorns = (b, k = 1, /** @type {number | undefined} */ litAt) => {
    let s = "";
    const n = 8;
    const tip = (R + u(5)) / R;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + TAU / 16;
      const lit =
        litAt !== undefined &&
        Math.abs(Math.atan2(Math.sin(ang - litAt), Math.cos(ang - litAt))) < TAU / 16 + 0.01;
      const reach = 1.04 + (tip - 1.04) * Math.min(1, k) * (lit ? 1.12 : 1);
      const base0 = at(b, ang - 0.14, 1.04),
        base1 = at(b, ang + 0.14, 1.04),
        pt = at(b, ang, reach);
      s +=
        poly([base0, base1, pt], HOLY.edge, 1) +
        poly(shrink([base0, base1, pt], 0.62), lit ? HOLY.core : HOLY.gold, 1);
      if (lit)
        s +=
          disc(pt[0], pt[1], u(2.2), HOLY.core, 0.9) + disc(pt[0], pt[1], u(4), HOLY.light, 0.35);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- Strength of Honor ------------------------------------------------------------

  /**
   * The weapon hand lit: an edged gold disc at the right hand (0.85 r out,
   * 0.1 r down), 0.3 r, with three 1 u motes rising off it no higher than the
   * shoulder. `flare` is the melee hit: the hand whites out and throws its
   * motes.
   * @param {Pt} b
   */
  const honorHand = (b, k = 1, flare = 0, rnd = () => 0.5) => {
    const h = /** @type {Pt} */ ([b[0] + R * 0.85, b[1] + R * 0.1]);
    const r = R * 0.3 * Math.min(1, k);
    let s =
      disc(h[0], h[1], r, HOLY.edge, 1) +
      disc(h[0], h[1], r * 0.72, HOLY.gold, 1) +
      disc(h[0], h[1], r * 0.38, flare > 0 ? HOLY.core : HOLY.light, 1);
    for (let i = 0; i < 3; i++) {
      const p = /** @type {Pt} */ ([
        h[0] + (rnd() - 0.5) * r * 1.6,
        h[1] - r * (0.8 + i * 0.6 + flare * 1.2),
      ]);
      s += disc(p[0], p[1], u(1), HOLY.mote, 0.9 - i * 0.2);
    }
    if (flare > 0) s += disc(h[0], h[1], r * 2.4, HOLY.light, 0.35 * flare);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- Balthazar's Spirit -----------------------------------------------------------

  /**
   * Three small flames at the heart (chest, 0.3 r up), 0.2 r tall, gold with
   * a white core and the edge, in a tight triangle. `flare` is the ally
   * taking a hit: the flames stand taller and three motes leap up the body
   * (never past r+6).
   * @param {Pt} b
   */
  const spiritFlames = (b, k = 1, flare = 0) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.3]);
    let s = "";
    const spots = /** @type {Pt[]} */ ([
      [c[0] - R * 0.22, c[1] + R * 0.08],
      [c[0] + R * 0.22, c[1] + R * 0.08],
      [c[0], c[1] - R * 0.14],
    ]);
    spots.forEach((p, i) => {
      const h = R * 0.2 * Math.min(1, k) * (1 + flare * 0.5) * (i === 2 ? 1.15 : 1);
      const w = h * 0.55;
      const pts = /** @type {Pt[]} */ ([
        [p[0] - w, p[1] + h * 0.4],
        [p[0] + w, p[1] + h * 0.4],
        [p[0] + w * 0.2, p[1] - h * 0.3],
        [p[0], p[1] - h],
        [p[0] - w * 0.3, p[1] - h * 0.35],
      ]);
      s +=
        poly(pts, HOLY.edge, 1) +
        poly(shrink(pts, 0.7), HOLY.gold, 1) +
        poly(shrink(pts, 0.35), HOLY.core, 1);
    });
    if (flare > 0) {
      for (let i = 0; i < 3; i++) {
        const y = c[1] - R * (0.35 + flare * (0.6 + i * 0.25));
        if (b[1] - y <= lim) s += disc(c[0] + (i - 1) * R * 0.25, y, u(1.2), HOLY.mote, 0.9);
      }
      s += disc(c[0], c[1], R * 0.55, HOLY.light, 0.3 * flare);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- Balthazar's Aura -------------------------------------------------------------

  /**
   * A wheel of twelve gold tongues lying flat on the feet ellipse, pointing
   * out from 0.95 r to 1.4 r (under the body: the rear ones hide behind it),
   * and the reach ring at 40 u, the adjacent radius where the pulse bites.
   * `pulse` (0..1) is the second's beat: the ring brightens and the tongues
   * stretch.
   * @param {Pt} b
   */
  const auraWheel = (b, k = 1, pulse = 0) => {
    const c = feet(b);
    let s = reachRing(b, 40, 0.3 + 0.5 * pulse, 1.6 + pulse);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU;
      const reach = (0.95 + 0.45 * Math.min(1, k) * (1 + pulse * 0.35)) * R;
      const sq = (/** @type {number} */ kk, /** @type {number} */ da) =>
        /** @type {Pt} */ ([c[0] + Math.cos(ang + da) * kk, c[1] + Math.sin(ang + da) * kk * 0.5]);
      const pts = [sq(R * 0.9, -0.13), sq(R * 0.9, 0.13), sq(reach, 0)];
      s += poly(pts, HOLY.edge, 1) + poly(shrink(pts, 0.6), pulse > 0 ? HOLY.light : HOLY.gold, 1);
    }
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(R * 1.0)}" ry="${f(R * 0.5)}" fill="${HOLY.glow}" fill-opacity="${f(0.25 + 0.3 * pulse)}"/>`;
    return /** @type {Mark} */ ({ under: s, over: "" });
  };

  // ---- Zealot's Fire ----------------------------------------------------------------

  /**
   * The brazier the caster stands in: five upright flames on the front of
   * the feet ellipse (0.5 r to 1.0 r either side, 0.35 r tall), ember at the
   * base, gold, white tip, edged, under the body so the body stands among
   * them. `flare` is the trigger (a skill on an ally): they leap.
   * @param {Pt} b
   */
  const brazier = (b, k = 1, flare = 0, rnd = () => 0.5) => {
    const c = feet(b);
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(R * 1.05)}" ry="${f(R * 0.5)}" fill="${TONE.ember}" fill-opacity="${f(0.3 + 0.25 * flare)}"/>`;
    for (let i = 0; i < 5; i++) {
      const ang = TAU * 0.25 + (i - 2) * 0.42;
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * R * 0.95,
        c[1] + Math.sin(ang) * R * 0.48,
      ]);
      const h = R * (0.3 + rnd() * 0.12) * Math.min(1, k) * (1 + flare * 0.6);
      const w = h * 0.4;
      const pts = /** @type {Pt[]} */ ([
        [p[0] - w, p[1]],
        [p[0] + w, p[1]],
        [p[0] + w * 0.3, p[1] - h * 0.45],
        [p[0], p[1] - h],
        [p[0] - w * 0.35, p[1] - h * 0.4],
      ]);
      s +=
        poly(pts, HOLY.edge, 1) +
        poly(shrink(pts, 0.72), TONE.ember, 1) +
        poly(shrink(pts, 0.5), HOLY.gold, 1) +
        poly(shrink(pts, 0.22), HOLY.core, 1);
    }
    return /** @type {Mark} */ ({ under: s, over: "" });
  };

  /** Zealot's Fire's bite at the target ally's spot: an ember-tinted flash ring at 40 u and a 3 u ray on each adjacent foe. @param {Pt} ally @param {Pt[]} adjacent */
  const zealotBite = (ally, adjacent, k = 1) => {
    let s = reachRing(ally, 40, 0.6 * k, 2.2).replaceAll(HOLY.light, TONE.ember);
    for (const foe of adjacent) s += judge(foe, k, 3).replaceAll(HOLY.gold, TONE.ember);
    return s;
  };

  // ---- Smite Hex, Smite Condition -------------------------------------------------

  /**
   * The hex Smite Hex removes, in the ally's right shoulder slot: a violet
   * pane (the renderer's HEX_COLOUR) lifting off the ally by `lift` radii
   * while a thin ray comes down on it. At `shatter` > 0 it is gone to violet
   * shards flying out and a white flash where it was.
   * @param {Pt} b
   */
  const hexLift = (b, lift = 0, shatter = 0, rnd = () => 0.5) => {
    const c = /** @type {Pt} */ ([slot(b)[0], slot(b)[1] - R * lift]);
    if (shatter > 0) {
      let s = disc(c[0], c[1], R * 0.45 * (1 + shatter), HOLY.core, 0.9 * (1 - shatter * 0.6));
      for (let i = 0; i < 7; i++) {
        const ang = rnd() * TAU,
          d = R * (0.3 + shatter * 0.9) * (0.6 + rnd() * 0.6);
        const p = /** @type {Pt} */ ([c[0] + Math.cos(ang) * d, c[1] + Math.sin(ang) * d * 0.7]);
        const q = /** @type {Pt} */ ([p[0] + Math.cos(ang) * u(3), p[1] + Math.sin(ang) * u(3)]);
        s += line([p, q], TONE.violet, u(1.6), 0.95 - shatter * 0.5);
      }
      return s;
    }
    const w = R * 0.3,
      h = R * 0.36;
    const pts = /** @type {Pt[]} */ ([
      [c[0] - w, c[1] + h * 0.3],
      [c[0] + w * 0.2, c[1] - h],
      [c[0] + w, c[1] - h * 0.2],
      [c[0] - w * 0.2, c[1] + h],
    ]);
    let s = poly(pts, TONE.violetDeep, 1) + poly(shrink(pts, 0.7), TONE.violet, 1);
    if (lift > 0) s += holyRay(/** @type {Pt} */ ([c[0], c[1] - h]), 3.5, 50, 0.6 + lift);
    return s;
  };

  /**
   * The condition Smite Condition removes: a grey-brown smudge curling up off
   * the ally's shoulder by `lift` radii, burnt white at `burn` > 0 (a flash
   * eating it from below, motes where it was).
   * @param {Pt} b
   */
  const smudgeLift = (b, lift = 0, burn = 0, rnd = () => 0.5) => {
    const c = /** @type {Pt} */ ([b[0] - R * 0.55, b[1] - R * (0.75 + lift)]);
    let s = "";
    for (let i = 0; i < 4; i++) {
      const p = /** @type {Pt} */ ([
        c[0] + (i - 1.5) * R * 0.17 + (rnd() - 0.5) * u(2),
        c[1] - i * R * 0.12 * (1 + lift),
      ]);
      s += disc(
        p[0],
        p[1],
        R * (0.2 - i * 0.03),
        i % 2 ? TONE.smudge : TONE.smudgeLit,
        (0.85 - burn * 0.7) * (1 - i * 0.12),
      );
    }
    if (burn > 0) {
      s += disc(
        c[0],
        c[1] + R * 0.1,
        R * 0.35 * (1 + burn * 0.8),
        HOLY.core,
        0.9 * (1 - burn * 0.5),
      );
      s += holyMotes(c, 6, 6 * burn, rnd, burn, 1);
    }
    return s;
  };

  /**
   * The area burst from the ally's feet: a flash ring sweeping out (caught at
   * `r` units, on its way to 109 u, "in the area") and, for Smite Hex, a thin
   * ray on every foe inside; for Smite Condition the ring runs low, trailing
   * motes, and the foes are stung with 3 u rays.
   * @param {Pt} ally @param {Pt[]} foes @param {number} r
   */
  const burst = (ally, foes, r, rays = 3.5, rnd = () => 0.5, low = false) => {
    let s = reachRing(ally, r, 0.85, low ? 2.4 : 1.8);
    if (low) s += holyMotes(feet(ally), 10, r * 0.8, rnd, 1, 0.8);
    for (const foe of foes) s += judge(foe, 1, rays);
    return s;
  };

  /** The miss: nothing to remove. A dim palm flash on the ally, no burst. @param {Pt} ally */
  const miss = (ally, rnd = () => 0.5) =>
    disc(ally[0], ally[1] - R * 0.6, R * 0.5, HOLY.light, 0.3) +
    holyMotes(/** @type {Pt} */ ([ally[0], ally[1] - R * 0.6]), 4, 4, rnd, 1, 0.6);

  // ---- maintained ------------------------------------------------------------------

  /**
   * The upkeep mote: one 1.5 u gold mote riding the brass ring (r+3.25),
   * one circuit every 4 s, with a short tail. The read of "maintained": the
   * three kept enchantments wear it, no timed one does. `ang` is where it is
   * now.
   * @param {Pt} b
   */
  const upkeep = (b, ang = -TAU / 8) => {
    const k = (R + u(3.25)) / R;
    let s = "";
    for (let i = 3; i >= 1; i--) {
      const p = at(b, ang - i * 0.18, k);
      s += disc(p[0], p[1], u(1.5) * (1 - i * 0.22), HOLY.mote, 0.8 - i * 0.2);
    }
    const p = at(b, ang, k);
    s += disc(p[0], p[1], u(1.8), HOLY.edge, 1) + disc(p[0], p[1], u(1.3), HOLY.core, 1);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /** The tie between a maintainer and the ally, drawn only at the cast: a mote thread. @param {Pt} c @param {Pt} b @param {Rnd} rnd */
  const tie = (c, b, rnd) =>
    moteThread(b, /** @type {Pt} */ ([c[0] + R * 0.9, c[1] - R * 0.5]), 8, rnd, 1);

  /** An end beat for a worn mark: its shape, fading, and 1 u motes leaving upward off it, no higher than r+6. @param {Pt} b @param {number} t @param {Rnd} rnd */
  const leaving = (b, t, rnd, n = 6) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU;
      const p = at(b, ang, 0.6 + rnd() * 0.4);
      const y = Math.max(b[1] - lim, p[1] - R * t * 0.9);
      s += disc(p[0], y, u(1), HOLY.mote, 0.9 * (1 - t));
    }
    return s;
  };

  /** Merge marks. @param {Mark[]} marks */
  const merge = (...marks) =>
    /** @type {Mark} */ ({
      under: marks.map((m) => m.under).join(""),
      over: marks.map((m) => m.over).join(""),
    });

  return {
    ...V,
    TONE,
    R,
    lim,
    at,
    edgedLine,
    edgedPoly,
    reachRing,
    judge,
    slot,
    stain,
    glyph,
    scourge,
    shieldArc,
    pane,
    thorns,
    honorHand,
    spiritFlames,
    auraWheel,
    brazier,
    zealotBite,
    hexLift,
    smudgeLift,
    burst,
    miss,
    upkeep,
    tie,
    leaving,
    merge,
  };
};
