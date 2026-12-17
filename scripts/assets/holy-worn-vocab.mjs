// The Holy marks a heal leaves worn: the Healing Prayers enchantments of
// Monk slice 3, board B of #5273, built on the direct heals' vocabulary
// (`holy-mend-vocab.mjs`: the pour, the bloom, the settle, the pool) and
// under it the statuses board's places and beats (`holy-status-vocab.mjs`).
//
// A Smiting enchantment is an edged gold mark on one of five places, and
// it answers a hit with the judgement beat: a white flare and a thin ray
// on the offender. A Healing enchantment is a LAMP: a soft light with a
// white heart and no edge, in the heart-side place (upper left of the
// body, where no Smiting mark sits), and it answers with the ANSWER beat:
// the lamp flares and a bloom opens on the wearer's own chest, sized by
// the heal like a pour's width. Soft is help, edged is harm, as on board
// A; the white heart is what carries on the pale floors, not an edge.
//
// Regeneration is the BREATH: the settle's motes rising along the skin
// for as long as the enchantment lasts, as many at once as half the pips.
// Mending's one or two against Healing Breeze's four is the ladder again.
// Restful Breeze's hang still, and scatter when the wearer acts.
//
// The kept ones (Mending, Live Vicariously, Healer's Covenant) ride the
// renderer's upkeep mote on the brass ring as the statuses board set.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyWornVocab = (/** @type {number} */ S) => {
  const K = holyMendVocab(S);
  const {
    u,
    BODY,
    TAU,
    HOLY,
    TONE,
    R,
    hand,
    chest,
    feet,
    ellipse,
    holyMotes,
    moteThread,
    bloom,
    pool,
    settle,
    shawl,
    widthFor,
  } = K;

  /** The heart-side place: upper left of the body, inside the rim. @param {Pt} b */
  const heartSide = (b) => /** @type {Pt} */ ([b[0] - R * 0.5, b[1] - R * 0.5]);
  /** The brow: the top of the body, inside the rim. @param {Pt} b */
  const brow = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.7]);
  /** The two shoulders, inside the rim. @param {Pt} b */
  const shoulders = (b) =>
    /** @type {Pt[]} */ ([
      [b[0] - R * 0.62, b[1] - R * 0.42],
      [b[0] + R * 0.62, b[1] - R * 0.42],
    ]);

  /**
   * A soft lamp at `c`: a light halo and a white heart, no edge. `g` its
   * radius in px, `k` 0..1 how lit, `flare` 0..1 the answer's brightening.
   * @param {Pt} c @param {number} g @param {number} [k] @param {number} [flare]
   */
  const lampAt = (c, g, k = 1, flare = 0) =>
    (flare > 0 ? disc(c[0], c[1], g * (1.6 + flare * 1.2), HOLY.light, 0.3 * flare) : "") +
    disc(c[0], c[1], g * 1.25, HOLY.light, 0.35 * k) +
    disc(c[0], c[1], g, HOLY.light, 0.75 * k) +
    disc(c[0], c[1], g * 0.5, HOLY.core, 0.95 * k + 0.05 * flare);

  /**
   * The heart-side lamp with a shape that names the skill:
   * `spark` a four-point star (Vigorous Spirit), `fill` a ring filling
   * from the bottom (Patient Spirit, `k` is the fill), `tear` a drop
   * (Dwayna's Sorrow), `seed` a lamp with three grains (Healing Seed).
   * @param {Pt} b @param {"spark"|"fill"|"tear"|"seed"} kind @param {number} [k] @param {number} [flare]
   */
  const lamp = (b, kind, k = 1, flare = 0) => {
    const c = heartSide(b);
    const g = R * 0.22;
    let s = "";
    if (kind === "spark") {
      const L = g * 1.7 * (1 + flare * 0.5);
      s += lampAt(c, g * 0.7, k, flare);
      for (const [dx, dy] of /** @type {Pt[]} */ ([
        [1, 0],
        [0, 1],
      ])) {
        s += line(
          [
            [c[0] - dx * L, c[1] - dy * L],
            [c[0] + dx * L, c[1] + dy * L],
          ],
          flare > 0 ? HOLY.core : HOLY.light,
          u(1.2),
          0.9 * k,
        );
      }
    } else if (kind === "fill") {
      const fill = Math.max(0, Math.min(1, k));
      s += disc(c[0], c[1], g * 1.3, HOLY.light, 0.25);
      s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(g)}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(1.2))}" stroke-opacity="0.9"/>`;
      if (fill > 0) {
        const top = c[1] + g - 2 * g * fill;
        s += `<clipPath id="fill-${f(c[0])}-${f(c[1])}"><rect x="${f(c[0] - g)}" y="${f(top)}" width="${f(2 * g)}" height="${f(c[1] + g - top)}"/></clipPath>`;
        s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(g * 0.85)}" fill="${HOLY.core}" fill-opacity="0.95" clip-path="url(#fill-${f(c[0])}-${f(c[1])})"/>`;
      }
      if (flare > 0) s += disc(c[0], c[1], g * (1.4 + flare), HOLY.light, 0.4 * flare);
    } else if (kind === "tear") {
      const h = g * 1.6;
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 12; j++) {
        const a = (j / 12) * TAU;
        const rr = g * 0.75 * (1 - 0.35 * Math.sin(a));
        pts.push([c[0] + Math.cos(a) * rr * 0.85, c[1] + h * 0.15 + Math.sin(a) * rr]);
      }
      s += disc(c[0], c[1], g * 1.3, HOLY.light, 0.3 * k + 0.3 * flare);
      s += `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${HOLY.light}" fill-opacity="${f(0.85 * k)}"/>`;
      s += `<polygon points="${f(c[0])},${f(c[1] - h * 0.7)} ${f(c[0] - g * 0.45)},${f(c[1] - h * 0.05)} ${f(c[0] + g * 0.45)},${f(c[1] - h * 0.05)}" fill="${HOLY.light}" fill-opacity="${f(0.85 * k)}"/>`;
      s += disc(c[0], c[1] + h * 0.2, g * 0.3, HOLY.core, 0.95 * k);
    } else {
      s += lampAt(c, g * 0.8, k, flare);
      for (let i = 0; i < 3; i++) {
        const a = -TAU / 4 + (i - 1) * (TAU / 5) + TAU / 20;
        const p = /** @type {Pt} */ ([c[0] + Math.cos(a) * g * 1.5, c[1] + Math.sin(a) * g * 1.5]);
        s += disc(p[0], p[1], u(1.1), flare > 0 ? HOLY.core : HOLY.mote, 0.95 * k);
      }
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The breath: regeneration as the settle's motes rising along the skin
   * for the whole duration. `pips` sets how many are in the air at once
   * (half the pips, at least one); `still` parks them, evenly spaced, for
   * Restful Breeze and the reduced-motion frame; `k` 0..1 rises them.
   * @param {Pt} b @param {number} pips @param {Rnd} rnd @param {number} [k] @param {boolean} [still]
   */
  const breath = (b, pips, rnd, k = 1, still = false) => {
    const n = Math.max(1, Math.round(pips / 2));
    let s = "";
    if (still) {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = b[0] + (t - 0.5) * R * 1.3;
        const y = b[1] + R * 0.5 - R * 1.1 * (0.3 + 0.5 * Math.sin(t * Math.PI));
        s += disc(x, y, u(1.1), HOLY.mote, 0.9) + disc(x, y, u(2.2), HOLY.light, 0.25);
      }
    } else {
      s += holyMotes([b[0], b[1] + R * 0.5], n, BODY * 0.6, rnd, k, 0.95);
      s += holyMotes([b[0], b[1] + R * 0.2], Math.ceil(n / 2), BODY * 0.5, rnd, k * 0.7, 0.6);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The answer: the worn mark's heal landing on the wearer's own chest, a
   * bloom sized by the heal (4 u and a unit per 18 health) and the settle,
   * with no pour and no pool, because nothing came from the sky. `k`
   * 0..2 its life.
   * @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd
   */
  const answer = (b, hp, k, rnd) => {
    const r = 4 + hp / 18;
    return /** @type {Mark} */ ({
      under: "",
      over:
        bloom(b, Math.min(2, k), 1, r) +
        (k > 0.4
          ? settle(
              b,
              3 + Math.round(r / 2),
              rnd,
              Math.min(1, (k - 0.4) * 1.2),
              k > 1 ? Math.max(0, 2 - k) : 1,
            )
          : ""),
    });
  };

  /**
   * The end heal: Patient Spirit's whole heal at once when the
   * enchantment runs out: the bloom at full, the pool under the feet and
   * the settle, still no pour. `k` 0..2.
   * @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd
   */
  const endHeal = (b, hp, k, rnd) =>
    /** @type {Mark} */ ({
      under: pool(b, widthFor(hp), k < 1 ? k : Math.max(0, 1 - (k - 1) * 1.2)),
      over: answer(b, hp, k, rnd).over,
    });

  /**
   * Healing Hands: two soft lamps on both shoulders, the hands laid on.
   * @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const hands = (b, k = 1, flare = 0) =>
    /** @type {Mark} */ ({
      under: "",
      over: shoulders(b)
        .map((c) => lampAt(c, R * 0.2, k, flare))
        .join(""),
    });

  /**
   * Supportive Spirit: the cradle, a soft pale arc under the front of the
   * feet ellipse, holding the body up. Under the body.
   * @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const cradle = (b, k = 1, flare = 0) => {
    const p = feet(b);
    const pts = /** @type {Pt[]} */ ([]);
    const rx = R * 1.15,
      ry = R * 0.5;
    for (let j = 0; j <= 12; j++) {
      const a = TAU * 0.08 + (j / 12) * TAU * 0.34;
      pts.push([p[0] + Math.cos(a) * rx, p[1] + Math.sin(a) * ry]);
    }
    let s = "";
    if (flare > 0) s += ellipse(p, rx * 1.1, ry * 1.1, HOLY.light, 0.35 * flare);
    s += line(pts, HOLY.light, u(2.6), 0.75 * k);
    s += line(pts.slice(3, 10), HOLY.core, u(1.1), 0.95 * k);
    return /** @type {Mark} */ ({ under: s, over: "" });
  };

  /**
   * Live Vicariously: a soft lamp on the wearer's weapon hand, no edge,
   * against Strength of Honor's edged disc in the same place. `t` is
   * who the hand faces.
   * @param {Pt} b @param {Pt} t @param {number} [k] @param {number} [flare]
   */
  const handLamp = (b, t, k = 1, flare = 0) =>
    /** @type {Mark} */ ({ under: "", over: lampAt(hand(b, t), R * 0.2, k, flare) });

  /**
   * Healer's Covenant: a thin soft ring round the Monk's own weapon hand,
   * open in the middle, where the cast glow forms. Worn by the caster.
   * @param {Pt} b @param {Pt} t @param {number} [k]
   */
  const covenantRing = (b, t, k = 1) => {
    const h = hand(b, t);
    const g = R * 0.3;
    return /** @type {Mark} */ ({
      under: "",
      over:
        disc(h[0], h[1], g * 1.35, HOLY.light, 0.2 * k) +
        `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(g)}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(0.85 * k)}"/>` +
        `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(g * 0.72)}" fill="none" stroke="${HOLY.core}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.95 * k)}"/>`,
    });
  };

  /**
   * Spotless Mind and Spotless Soul: Words of Comfort's shawl, worn for
   * the duration, with a white point at the brow (mind) or the heart
   * (soul). `k` 0..1 how lit, `lift` 0..1 the periodic removal's flare.
   * @param {Pt} b @param {"mind"|"soul"} kind @param {number} [k] @param {number} [lift]
   */
  const spotless = (b, kind, k = 1, lift = 0) => {
    const c = kind === "mind" ? brow(b) : chest(b);
    return /** @type {Mark} */ ({
      under: "",
      over:
        shawl(b, 1, false).replace(
          /stroke-opacity="[^"]+"/g,
          `stroke-opacity="${f(0.55 * k + 0.35 * lift)}"`,
        ) + lampAt(c, R * 0.14, k, lift),
    });
  };

  /**
   * The seed spreading: Healing Seed's motes from the wearer's lamp to
   * each adjacent ally, and a bloom on each. `k` 0..1 the travel.
   * @param {Pt} b @param {Pt[]} allies @param {Rnd} rnd @param {number} [k]
   */
  const spread = (b, allies, rnd, k = 1) =>
    allies.map((a) => moteThread(heartSide(b), chest(a), 4, rnd, k)).join("");

  /**
   * The tear falling: Dwayna's Sorrow's drop leaving the fallen wearer
   * for the ground, `k` 0..1 the fall, then the party's blooms.
   * @param {Pt} b @param {number} k
   */
  const tearFall = (b, k) => {
    const c = heartSide(b);
    const p = feet(b);
    const y = c[1] + (p[1] - c[1]) * k;
    return (
      disc(c[0], y, u(2.2), HOLY.light, 0.8 * (1 - k * 0.5)) + disc(c[0], y, u(1.1), HOLY.core, 1)
    );
  };

  /**
   * The break: Restful Breeze's parked motes scattering sideways and
   * down when the wearer acts, `k` 0..1.
   * @param {Pt} b @param {number} pips @param {Rnd} rnd @param {number} k
   */
  const scatter = (b, pips, rnd, k) => {
    const n = Math.max(1, Math.round(pips / 2));
    let s = "";
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x0 = b[0] + (t - 0.5) * R * 1.3;
      const y0 = b[1] + R * 0.5 - R * 1.1 * (0.3 + 0.5 * Math.sin(t * Math.PI));
      const x = x0 + (t - 0.5) * R * 2.2 * k + (rnd() - 0.5) * u(3) * k;
      const y = y0 + R * 0.9 * k * k + rnd() * u(2) * k;
      s += disc(x, y, u(1.1) * (1 - 0.4 * k), HOLY.mote, 0.9 * (1 - k * 0.7));
    }
    return s;
  };

  /**
   * A knocked-down body: the renderer lays the figure flat; here the
   * body as a flattened ellipse at the feet in the team colour, with
   * the brass ring flattened round it when enchanted.
   * @param {Pt} b @param {string} team @param {boolean} [enchanted]
   */
  const knockedDown = (b, team, enchanted = false) => {
    const p = feet(b);
    const rx = R * 1.2,
      ry = R * 0.5;
    return (
      ellipse(p, rx * 0.95, ry * 0.95, "#1e232a", 0.9) +
      `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${team}" stroke-width="${f(u(1.8))}"/>` +
      (enchanted
        ? `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rx + u(3.25))}" ry="${f(ry + u(2))}" fill="none" stroke="${TONE.brass}" stroke-width="${f(u(1.5))}"/>`
        : "")
    );
  };

  return {
    ...K,
    heartSide,
    brow,
    shoulders,
    lampAt,
    lamp,
    breath,
    answer,
    endHeal,
    hands,
    cradle,
    handLamp,
    covenantRing,
    spotless,
    spread,
    tearFall,
    scatter,
    knockedDown,
  };
};
