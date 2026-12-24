// The Assassin's Dagger Mastery kit for the #5273 study boards: board C, the
// off-hands out of order (docs/art/5273-steel-offhands-study.md). It stacks
// on board B (`steelDualVocab`, and through it A's whole dagger kit and the
// Warrior's) and adds only what an off-hand that arrives without a lead
// needs:
//
// - THE BOLT: the out-of-order land. A's latch, 8.4 u, laid level across the
//   landing on an UNCUT rim: no notch under it, because no lead cut one. At
//   game zoom it is A's answer (the latch is the off-hand's first read, the
//   notch its second), so B's dual follows it as it follows an answer; up
//   close the whole rim says step one never happened.
// - THE EYE: the one accent for what let the off-hand in instead of a lead,
//   a 2.8 u iron eye on the bolt: at its up-screen end for the foe's hex (the
//   renderer's halo is up there), at its down-screen end for her own
//   enchantment (the renderer's brass ring is at her feet). Iron and A's
//   edge, nothing new.
// - THE STOOP: the land on a foe already down. The landing moves to the lying
//   pose's near side, F's `downAt` (5 u under the centre, 9 u toward her),
//   the thrust comes down to it, and the bolt lies flat on the body, level on
//   screen. The lying pose is the accent; no eye. The landing slides on
//   toward her, 0.2 u at a time and 4 u at most, until the flat bolt lies in
//   no bar band (hers, with the foe due north of her at reach, or a
//   neighbour's); past 4 u, nothing of ours.
// - THE BROKEN LATCH, drawn once and rejected: a latch with the half toward
//   the missing lead gone.
//
// Borrowed, not copied: A's thrust, shadow, landing, spokes and splash
// star; the venoms' smear (Falling Spider, Black Spider Strike); the
// payoffs' return (Falling Lotus Strike); F's `fallenAt` (the stoop's
// landing); the pounces' knock ring and the renderer's Dazed cue and hex
// halo, for the reads apart. Palette: nothing new is mixed.

import { f, line } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { steelDualVocab } from "./steel-dual-vocab.mjs";
import { steelPayoffVocab } from "./steel-payoff-vocab.mjs";
import { steelPounceVocab } from "./steel-pounce-vocab.mjs";
import { steelSmashVocab } from "./steel-smash-vocab.mjs";
import { steelVenomVocab } from "./steel-venom-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-dagger-vocab.mjs").Landing} Landing */
/** @typedef {"hex" | "enchantment"} Eye */

/** @param {number} S px per game unit */
export const steelOffhandVocab = (S) => {
  const B = steelDualVocab(S);
  const N = steelVenomVocab(S);
  const P = steelPayoffVocab(S);
  const F = steelSmashVocab(S);
  const G = steelPounceVocab(S);
  const A = arcaneVocab(S);
  const { u, STEEL, rot, add, dir, star } = B;

  /** The latch's half length, A's: 4.2 u either side of the landing's mouth. */
  const LATCH = 4.2;
  /** The eye's radius, u. */
  const EYE = 1.4;

  /**
   * Where the latch lies for a landing: its mouth 3 u out of the landing
   * (A's notch mouth), `out` the landing's normal and `side` its tangent;
   * on a fallen foe (`flat`) the tangent is the screen's x, so the bolt
   * lies level on the lying body. @param {Landing} L
   */
  const mouthOf = (L, flat = false) => {
    const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
    const side = flat ? /** @type {Pt} */ ([1, 0]) : rot(out, Math.PI / 2);
    return { mouth: add(L.p, out, u(3)), out, side };
  };

  /**
   * The latch alone, A's: iron 2.6 u, steel 1.3 u, the lit line along it,
   * the elite's gold hairline 1.1 u out. Internal to the bolt and the
   * broken latch. @param {Pt} a @param {Pt} b @param {Pt} out @param {Pt} side
   */
  const latch = (a, b, out, side, elite = false) =>
    line([a, b], STEEL.iron, u(2.6), 1) +
    line([a, b], STEEL.steel, u(1.3), 1) +
    line([add(a, side, -u(0.8)), add(b, side, u(0.8))], STEEL.edge, u(0.5), 0.95) +
    (elite ? line([add(a, out, u(1.1)), add(b, out, u(1.1))], STEEL.eliteGold, u(0.6), 1) : "");

  /**
   * Which end of the bolt carries the eye: the up-screen end for the
   * foe's hex, the down-screen end for her enchantment; when the bolt is
   * level the hex takes the end away from her and the enchantment the end
   * toward her. @param {Pt} a @param {Pt} b the bolt's ends @param {Eye} which
   * @param {Pt} c the Assassin @returns {Pt} `a` or `b`
   */
  const eyeEnd = (a, b, which, c) => {
    const up = a[1] < b[1] - 0.01 ? a : b[1] < a[1] - 0.01 ? b : null;
    const near =
      Math.hypot(a[0] - c[0], a[1] - c[1]) < Math.hypot(b[0] - c[0], b[1] - c[1]) ? a : b;
    return which === "hex" ? (up ?? (near === a ? b : a)) : up ? (up === a ? b : a) : near;
  };

  /** The eye's reach from its centre: the ring's radius and half its iron stroke, u. */
  const EYE_REACH = EYE + 0.55;

  /**
   * The eye: an iron ring with the lit line, 2.8 u across, centred on a
   * bolt's end. @param {Pt} at
   */
  const eye = (at) =>
    `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(u(EYE))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(1.1))}"/>` +
    `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(u(EYE))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.35))}" stroke-opacity="0.95"/>`;

  /**
   * A's third floor rule for the latch: an end that would lie in a body's
   * bar band is drawn back toward the mouth in 0.2 u steps until it is
   * clear, so the bolt is cut at the band's edge and never crosses it.
   * `hw` is the end's own reach: the latch's half width, or the eye's
   * when the end carries one. @param {Pt} end @param {Pt} mouth @param {Pt[]} bodies
   */
  const cutAtBand = (end, mouth, bodies, hw = u(1.3)) => {
    let p = end;
    for (let i = 0; i < 40 && bodies.some((b) => B.inBand(p, b, hw)); i++)
      p = add(p, dir(p, mouth), u(0.2));
    return p;
  };

  /**
   * The bolt: the out-of-order off-hand's land. The renderer's gold star at
   * the rim and A's latch laid level across the landing, on an uncut rim:
   * no notch, because no lead cut one. `eye` adds the condition's eye;
   * `flat` lays it level on a fallen foe; `elite` the gold hairline. Its
   * ends are cut at any band of `c`, `t` or `others`, the end that carries
   * the eye by the eye's reach. Nothing when the landing clears no band.
   * @param {Pt} t @param {Pt} c
   * @param {{ elite?: boolean, others?: Pt[], land?: Landing, eye?: Eye, flat?: boolean }} [o]
   */
  const bolt = (t, c, o = {}) => {
    const L = o.land ?? B.landing(t, c, "off", o.others ?? []);
    if (!L.clear) return "";
    const { mouth, out, side } = mouthOf(L, o.flat);
    const bodies = [c, t, ...(o.others ?? [])];
    let a = cutAtBand(add(mouth, side, u(LATCH)), mouth, bodies);
    let b = cutAtBand(add(mouth, side, -u(LATCH)), mouth, bodies);
    let ring = "";
    if (o.eye) {
      const at = eyeEnd(a, b, o.eye, c);
      const pulled = cutAtBand(at, mouth, bodies, u(EYE_REACH));
      if (at === a) a = pulled;
      else b = pulled;
      ring = eye(pulled);
    }
    return (
      star(add(mouth, out, u(1.2)), u(2.6), STEEL.gold) + latch(a, b, out, side, o.elite) + ring
    );
  };

  /**
   * The broken latch, the alternative drawn once and rejected: the latch
   * with the half toward the missing lead gone, its cut end square. A half
   * latch is a 4 u stroke that reads as the blur at game zoom, and a
   * broken thing reads as a failed one. @param {Pt} t @param {Pt} c
   * @param {{ others?: Pt[], land?: Landing }} [o]
   */
  const brokenLatch = (t, c, o = {}) => {
    const L = o.land ?? B.landing(t, c, "off", o.others ?? []);
    if (!L.clear) return "";
    const { mouth, out, side } = mouthOf(L);
    const a = add(mouth, side, u(LATCH));
    return star(add(mouth, out, u(1.2)), u(2.6), STEEL.gold) + latch(a, mouth, out, side);
  };

  /** The stoop's landing: A's, with the slide toward her in u. @typedef {Landing & { slid: number }} FallenLanding */

  /** The stoop's slide: its step and its most, u. */
  const SLIDE_STEP = 0.2;
  const SLIDE_MAX = 4;

  /**
   * The stoop's landing: F's `downAt` on the lying pose, 5 u under the
   * foe's centre and 9 u toward the Assassin. It lies below the foe's own
   * band always, but with the foe due north of her at reach it sits on
   * her r+8 line, in her band: so it slides on toward her, 0.2 u at a
   * time, until the flat bolt's mouth and both ends (the latch's half
   * width grown) lie in no band of hers, the foe's or `others`'. Past
   * 4 u of slide `clear` is false and the stoop draws nothing, as A's
   * landing when no turn clears. @param {Pt} t @param {Pt} c
   * @param {Pt[]} [others] @returns {FallenLanding}
   */
  const fallenLanding = (t, c, others = []) => {
    const bodies = [c, t, ...others];
    const toHer = dir(t, c);
    const inBands = (/** @type {Pt} */ q) => bodies.some((b) => B.inBand(q, b, u(1.3)));
    const at = (/** @type {number} */ slid) => add(F.fallenAt(t, c), toHer, u(slid));
    for (let i = 0; SLIDE_STEP * i <= SLIDE_MAX + 1e-9; i++) {
      const p = at(SLIDE_STEP * i);
      const a = Math.atan2(p[1] - t[1], p[0] - t[0]);
      const mouth = add(p, [Math.cos(a), Math.sin(a)], u(3));
      const pts = [mouth, add(mouth, [1, 0], u(LATCH)), add(mouth, [1, 0], -u(LATCH))];
      if (!pts.some(inBands)) return { p, a, turned: 0, clear: true, slid: SLIDE_STEP * i };
    }
    const p = at(0);
    return { p, a: Math.atan2(p[1] - t[1], p[0] - t[0]), turned: 0, clear: false, slid: 0 };
  };

  /**
   * The stoop: the off-hand thrust come down onto a foe already lying, A's
   * thrust and shadow to the fallen landing, and the bolt flat on the body.
   * `k` is the strike's life; `elite` never, no stoop is elite. Nothing
   * when the landing clears no band.
   * @param {Pt} c @param {Pt} t @param {{ k?: number, others?: Pt[] }} [o]
   */
  const stoop = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = fallenLanding(t, c, others);
    if (!L.clear) return "";
    return (
      B.thrust(c, t, "off", { k: o.k, others, land: L }) +
      bolt(t, c, { land: L, flat: true, others })
    );
  };

  /**
   * The whole out-of-order land, standing foe: the off-hand thrust and its
   * shadow, then the bolt with its eye. @param {Pt} c @param {Pt} t
   * @param {{ k?: number, elite?: boolean, others?: Pt[], eye?: Eye }} [o]
   */
  const outOfOrder = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = B.landing(t, c, "off", others);
    if (!L.clear) return "";
    return (
      B.thrust(c, t, "off", { k: o.k, elite: o.elite, others, land: L }) +
      bolt(t, c, { land: L, elite: o.elite, eye: o.eye, others })
    );
  };

  return {
    ...B,
    LATCH,
    EYE,
    EYE_REACH,
    SLIDE_MAX,
    bolt,
    cutAtBand,
    eye,
    eyeEnd,
    brokenLatch,
    fallenLanding,
    stoop,
    outOfOrder,
    /** The venoms' smear: Poison's rider at the entry, `k` of its 500 ms. */
    poisonSmear: N.smear,
    /** The payoffs' return: the blue star at the grip and two motes, on `energy`. */
    energyReturn: P.returned,
    /** F's smash on a foe already down, for the reads apart. */
    smashFallen: F.smashFallen,
    /** The pounces' knock ring, the knockdown's own moment, for the reads apart. */
    knockRing: G.knockRing,
    /** The renderer's hex halo over a hexed body (the Arcane kit's stand-in). */
    hexHalo: A.hexHalo,
    dir,
  };
};
