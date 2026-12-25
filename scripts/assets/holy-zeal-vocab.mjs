// The Holy marks a Dervish wears: the Mysticism enchantments of board E of
// #5273 (#5986), built on the Monk's worn vocabulary (`holy-worn-vocab.mjs`:
// the lamp, the answer, the breath, under it the statuses board's places
// and beats) and, for the spend, the scythe's grains
// (`steel-release-vocab.mjs` over `steel-scythe-vocab.mjs`).
//
// A Monk's Holy is held: a brand in the hex slot, a lamp at the heart side,
// a seal at the brow, an arc on the top rim. A Dervish's Holy is WORN ROUND
// THE BODY WITH NO OUTLINE (the Paragon study's line, Q352): the WASH, the
// body's own rim lit from inside, r-3.5 to r, Holy's light fading inward to
// nothing. No heart (a heart is a lamp), no edge (an edge is harm), nothing
// past the rim: under the brass ring, under Earth's crust, under a Monk's
// lamp on a D/Mo. Every zeal lays one; three lay a brighter one, never a
// line.
//
// On the wash, in the lower half of the rim, where no Monk mark and no Earth
// plate sits, nine SLOTS at 22.5 degrees from the right (0) over the bottom
// (4) to the left (8), 4.6 u apart, one per skill, fixed in view
// coordinates like the Assassin's hex slots and the Monk's places. In its
// slot a skill's TELL, soft gold, no edge, 2.6 u at most along the rim:
// the TONGUE (a flame licking out to the rim: harm goes out, now or at the
// end), the BEAD (energy comes back), the BAR (health comes back), the
// HOLLOW (a light with a hole: something removed). A two-piece tell never
// sits beside another two-piece tell. The two elites, Pious Renewal and
// Arcane Zeal, are the only tells in elite gold; they never stack.
//
// The beats are Holy's. The cast of a flash light is the judgement ray on
// HER feet and the burst ring running out to its reach (adjacent 40 u,
// nearby 81 u), no ray on the foes: what it does to them is their own look.
// The END is the light going out upward: the wash fading, the tell rising
// and gone, no motes. An end that strikes is the burst ring again with no
// ray. Energy back is three 1 u motes off the tell (`energyGained` is a
// flag; the Mesmer's rule), and only energy back: motes always mean
// energy. Health back is the Monk's answer bloom on her chest, sized by
// `healedFor`. An engine's answer is the tell's flare.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { holyWornVocab } from "./holy-worn-vocab.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

/** The nine, in slot order: a two-piece tell never beside another. */
export const ZEALS = /** @type {const} */ ([
  "balthazars-rage",
  "heart-of-holy-flame",
  "zealous-renewal",
  "mystic-corruption",
  "pious-renewal",
  "mystic-vigor",
  "eremites-zeal",
  "arcane-zeal",
  "meditation",
]);
/** @typedef {typeof ZEALS[number]} ZealId */

/** The reach of each flash light's burst, u (`distances.ts`: adjacent 40, nearby 81). */
export const REACH = { adjacent: 40, nearby: 81 };

export const holyZealVocab = (/** @type {number} */ S) => {
  const K = holyWornVocab(S);
  const Y = steelReleaseVocab(S);
  const { u, BODY, TAU, HOLY, R, feet, holyRay, holyMotes, reachRing, smudgeLift, answer } = K;

  /** The wash's depth inside the rim, u, and its alpha at the rim. */
  const WASH_IN = 3.5;
  const WASH_A = 0.36;
  /** The slot ring, u inside the rim. */
  const SLOT_IN = 2.2;
  /** The tell's longest side along the rim, u. */
  const TELL = 2.6;
  /** Two pieces of one tell, centre to centre along the rim, u. */
  const PIECE = 1.8;

  /** @param {Pt} a @param {Pt} d @param {number} k */
  const add = (a, d, k) => /** @type {Pt} */ ([a[0] + d[0] * k, a[1] + d[1] * k]);
  /** A unit vector at `ang` (0 right, TAU/4 down). */
  const ray = (/** @type {number} */ ang) => /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);

  // ---- the wash ------------------------------------------------------------------------
  /**
   * The wash: the rim lit from inside, `WASH_IN` u deep, Holy's light in
   * six soft steps fading inward, nothing at or past the rim. `a` scales
   * it; `k` below 1 is the cast's arrival (it grows in from the rim).
   * @param {Pt} b @param {number} [a] @param {number} [k]
   */
  const wash = (b, a = 1, k = 1) => {
    const on = Math.min(1, k);
    const depth = u(WASH_IN) * on;
    const al = WASH_A * a * on;
    if (al <= 0.001) return "";
    const id = `zw${f(R)}-${f(depth)}-${f(al)}`.replace(/[^a-z0-9]/g, "_");
    return (
      `<defs><radialGradient id="${id}">` +
      `<stop offset="${f(1 - depth / R)}" stop-color="${HOLY.light}" stop-opacity="0"/>` +
      `<stop offset="${f(1 - depth / R / 2.5)}" stop-color="${HOLY.light}" stop-opacity="${f(al * 0.35)}"/>` +
      `<stop offset="1" stop-color="${HOLY.light}" stop-opacity="${f(al)}"/>` +
      `</radialGradient></defs>` +
      `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R)}" fill="url(#${id})"/>`
    );
  };

  // ---- the slots -----------------------------------------------------------------------
  /** Slot `i`'s angle: 0 at the right, 4 at the bottom, 8 at the left. */
  const slotAngle = (/** @type {number} */ i) => (i * TAU) / 16;
  /** Slot `i`'s centre on `b`, `SLOT_IN` u inside the rim. @param {Pt} b */
  const slotAt = (b, /** @type {number} */ i) => add(b, ray(slotAngle(i)), R - u(SLOT_IN));
  /** A skill's slot index. @param {ZealId} id */
  const slotOf = (id) => ZEALS.indexOf(id);

  // ---- the tell's four pieces ----------------------------------------------------------
  /** The seat's peak alpha, and its feather past the piece, u. */
  const SEAT_A = 0.8;
  const SEAT_OUT = 0.9;
  /**
   * The seat under a piece: the body's own dark carried under the tell,
   * black at `SEAT_A` out to `inner`, feathered to nothing `SEAT_OUT` u
   * further. A tell is never on a bare floor (QA on #5986: a figure in play
   * has no disc, only its shadow); on the study's dark disc it vanishes.
   * @param {Pt} c @param {number} inner @param {number} [a]
   */
  const seat = (c, inner, a = 1) => {
    const r = inner + u(SEAT_OUT);
    const id = `zs${f(r)}-${f(inner)}`.replace(/[^a-z0-9]/g, "_");
    return (
      `<defs><radialGradient id="${id}">` +
      `<stop offset="${f(inner / r)}" stop-color="#000000" stop-opacity="${f(SEAT_A)}"/>` +
      `<stop offset="1" stop-color="#000000" stop-opacity="0"/>` +
      `</radialGradient></defs>` +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="url(#${id})" opacity="${f(a)}"/>`
    );
  };
  /** A soft halo under a piece: Holy's light, no edge. @param {Pt} c */
  const halo = (c, r, a = 1, flare = 0) =>
    disc(c[0], c[1], r * (1.5 + flare), HOLY.light, (0.3 + 0.4 * flare) * a);
  /** The bead: energy comes back. @param {Pt} c */
  const bead = (c, tone = HOLY.gold, a = 1, flare = 0) =>
    seat(c, u(0.9), a) +
    halo(c, u(0.9), a, flare) +
    disc(c[0], c[1], u(0.9), flare > 0.5 ? HOLY.core : tone, 0.95 * a);
  /** The bar: health comes back; `t` the rim's tangent at the slot. @param {Pt} c @param {Pt} t */
  const bar = (c, t, tone = HOLY.gold, a = 1, flare = 0) => {
    const p = /** @type {Pt[]} */ ([add(c, t, -u(1.3)), add(c, t, u(1.3))]);
    return (
      seat(c, u(1.5), a) +
      line(p, HOLY.light, u(1.0) * (1.8 + flare), (0.3 + 0.4 * flare) * a) +
      line(p, flare > 0.5 ? HOLY.core : tone, u(1.0), 0.95 * a)
    );
  };
  /**
   * The tongue: a flame licking from `SLOT_IN + 1` u inside out to 0.2 u
   * short of the rim, 1.5 u at its base. Harm goes out. @param {Pt} c @param {Pt} out
   */
  const tongue = (c, out, tone = HOLY.gold, a = 1, flare = 0) => {
    const side = /** @type {Pt} */ ([-out[1], out[0]]);
    const base = add(c, out, -u(1.1));
    const tip = add(c, out, u(2.1));
    const path = (/** @type {number} */ wd) =>
      `M${f(base[0] + side[0] * wd)} ${f(base[1] + side[1] * wd)} ` +
      `Q${f(c[0] + side[0] * wd * 0.9)} ${f(c[1] + side[1] * wd * 0.9)} ${f(tip[0])} ${f(tip[1])} ` +
      `Q${f(c[0] - side[0] * wd * 0.9)} ${f(c[1] - side[1] * wd * 0.9)} ${f(base[0] - side[0] * wd)} ${f(base[1] - side[1] * wd)} Z`;
    return (
      seat(add(c, out, u(0.5)), u(1.7), a) +
      `<path d="${path(u(0.85) * (1.5 + flare))}" fill="${HOLY.light}" fill-opacity="${f((0.3 + 0.4 * flare) * a)}"/>` +
      `<path d="${path(u(0.85))}" fill="${flare > 0.5 ? HOLY.core : tone}" fill-opacity="${f(0.95 * a)}"/>`
    );
  };
  /** The hollow: a light with a hole, something removed. @param {Pt} c */
  const hollow = (c, tone = HOLY.gold, a = 1, flare = 0) =>
    seat(c, u(1.4), a) +
    halo(c, u(1.1), a, flare) +
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(1.1))}" fill="none" stroke="${flare > 0.5 ? HOLY.core : tone}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.95 * a)}"/>`;

  /**
   * What each tell is: its pieces in order along the rim, and its tone.
   * @type {Record<ZealId, { pieces: Array<"tongue" | "bead" | "bar" | "hollow">, elite?: true }>}
   */
  const TELLS = {
    "balthazars-rage": { pieces: ["tongue", "tongue"] },
    "heart-of-holy-flame": { pieces: ["tongue"] },
    "zealous-renewal": { pieces: ["tongue", "bead"] },
    "mystic-corruption": { pieces: ["hollow"] },
    "pious-renewal": { pieces: ["bead", "bar"], elite: true },
    "mystic-vigor": { pieces: ["bar"] },
    "eremites-zeal": { pieces: ["bead", "bead"] },
    "arcane-zeal": { pieces: ["bead"], elite: true },
    meditation: { pieces: ["hollow", "bead"] },
  };

  /**
   * A skill's tell in its slot on `b`: `a` its alpha, `flare` 0..1 the
   * engine's answer (the halo swells, the core goes white), `lift` the end
   * beat's rise in radii. @param {Pt} b @param {ZealId} id
   */
  const tell = (b, id, a = 1, flare = 0, lift = 0) => {
    const i = slotOf(id);
    const ang = slotAngle(i);
    const out = ray(ang);
    const tan = /** @type {Pt} */ ([-out[1], out[0]]);
    const c0 = /** @type {Pt} */ ([slotAt(b, i)[0], slotAt(b, i)[1] - R * lift]);
    const { pieces, elite } = TELLS[id];
    const tone = elite ? HOLY.eliteGold : HOLY.gold;
    let s = "";
    pieces.forEach((piece, j) => {
      const off = (j - (pieces.length - 1) / 2) * u(PIECE);
      const c = add(c0, tan, off);
      if (piece === "tongue") s += tongue(c, out, tone, a, flare);
      else if (piece === "bead") s += bead(c, tone, a, flare);
      else if (piece === "bar") s += bar(c, tan, tone, a, flare);
      else s += hollow(c, tone, a, flare);
    });
    return s;
  };

  /**
   * The zeal worn: the wash and the tell. `k` below 1 is the cast's
   * arrival: the wash grows in from the rim, the tell lights at 0.6.
   * @param {Pt} b @param {ZealId} id
   */
  const zeal = (b, id, k = 1, flare = 0) =>
    wash(b, 1, k) + (k >= 0.6 ? tell(b, id, Math.min(1, (k - 0.6) / 0.4), flare) : "");

  // ---- the beats -----------------------------------------------------------------------
  /**
   * The cast of a flash light: Holy's ray on HER feet (3.5 u, as every
   * judgement) and the burst ring running from her feet out to `reach` u,
   * `k` of the way (above 1 it fades). No ray on the foes. @param {Pt} b
   */
  const flash = (b, reach, k = 1) => {
    const on = Math.min(1, k);
    const fade = k > 1 ? Math.max(0, 1 - (k - 1) * 2) : 1;
    return (
      holyRay(feet(b), 3.5, 60, k) +
      reachRing(b, Math.max(6, reach * on), 0.85 * fade, 1.8) +
      reachRing(b, Math.max(4, reach * on * 0.92), 0.5 * fade, 0.8)
    );
  };
  /**
   * An end that strikes: the burst ring again, from the rim out to `reach`
   * u, with no ray: the light leaves her. @param {Pt} b
   */
  const endRing = (b, reach, k = 1) => {
    const on = Math.min(1, k);
    const fade = k > 1 ? Math.max(0, 1 - (k - 1) * 2) : Math.min(1, 0.4 + on);
    return reachRing(b, BODY + (reach - BODY) * on, 0.85 * fade, 1.8);
  };
  /**
   * The end: the light going out upward. The wash fades, the tell rises
   * 0.25 r and fades. No motes: motes mean energy back (`payMotes`), and a
   * plain end pays none. `t` 0..1. @param {Pt} b @param {ZealId} id @param {number} t
   */
  const zealEnd = (b, id, t) => wash(b, 1 - t) + tell(b, id, 1 - t, 0, 0.25 * t);
  /**
   * Energy back: three 1 u motes rising off the tell, whatever the amount
   * (`energyGained` is a flag). `k` the beat. @param {Pt} b @param {ZealId} id @param {Rnd} rnd
   */
  const payMotes = (b, id, rnd, k = 0.6) => holyMotes(slotAt(b, slotOf(id)), 3, 8, rnd, k, 1);
  /**
   * Health back: the Monk's answer bloom on her own chest, sized by the
   * heal (4 u and a unit per 18). @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd
   */
  const payBloom = (b, hp, k, rnd) => answer(b, hp, k, rnd).over;
  /**
   * The party cure (Mystic Corruption's end): Holy's smudge burning off
   * each cured body, the statuses board's `smudgeLift` with `burn`.
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const cure = (b, k, rnd) => smudgeLift(b, 0.3 * k, k, rnd);
  /**
   * The spend: a B scythe's grains leaving her, `steel-release-vocab`'s
   * release, and no end beat of the zeal's own. @param {Pt} c
   */
  const spend = (c, k = 1, others = /** @type {Pt[]} */ ([])) => Y.release(c, { k, others });

  return {
    ...K,
    scythe: Y.scythe,
    enchantRing: Y.enchantRing,
    swingFlash: Y.swingFlash,
    SAND: Y.SAND,
    DERVISH: Y.DERVISH,
    ZEALS,
    REACH,
    TELLS,
    WASH_IN,
    WASH_A,
    SLOT_IN,
    TELL,
    PIECE,
    add,
    ray,
    wash,
    slotAngle,
    slotAt,
    slotOf,
    seat,
    bead,
    bar,
    tongue,
    hollow,
    tell,
    zeal,
    flash,
    endRing,
    zealEnd,
    payMotes,
    payBloom,
    cure,
    spend,
  };
};
