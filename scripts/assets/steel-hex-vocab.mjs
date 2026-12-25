// The Assassin's Deadly Arts hexes for the #5273 study boards: board G
// (docs/art/5273-steel-hexes-study.md): the eleven hexes that do not shadow
// step when cast. It stacks on board E (`steelCritWardVocab`: the hone's
// place, the seep, and through it A's to D's daggers) and board F
// (`steelThrownVocab`: the blade, the smear, the stick's brow) and adds only
// what a steel hex needs:
//
// - THE STAIN: the worn mark on the foe, one shape for the twelve Assassin
//   hexes. E's seep, a charcoal stroke with an iron line in it on the lower
//   right rim, and one thing on the stroke that says what the hex does. An
//   elite carries A's gold hairline.
// - THE ROW: `hexesOf` orders the hexes a foe wears, three at most, 0.5 rad
//   apart up the right side. On a foe that wears E's hones the row moves to
//   the lower left, past Critical Eye.
// - THE BEATS: drawn out as it lands, the bright run as it is renewed, the
//   spring as its own trigger ends it.
// - THE PAYOFFS: the hush (Shroud of Silence's hand at the brow), the blade
//   down (Augury of Death), the hook (Scorpion Wire), the kept promise (on
//   her), and the arrival, F's smear laid on the floor where she stepped in.
// - THE HASTE: Siphon Speed's half on her, the foe's motion stroke on her
//   lower left rim.
//
// Nothing here is the halo, a cue, a float or a star: those stay the
// renderer's. Every length is in units (u); `S` scales to pixels.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { CRIT_WARDS, steelCritWardVocab } from "./steel-crit-ward-vocab.mjs";
import { steelThrownVocab } from "./steel-thrown-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {{ p: Pt, t: Pt, n: Pt }} Place */
/** @typedef {"seep" | "gag" | "vow" | "dashes" | "bent" | "hook" | "ring" | "asp" | "jag" | "half" | "gap" | "drag"} StainKind */

/**
 * The twelve Assassin hexes in place order, Seeping Wound of board E among
 * them: the elites, then those with a beat still to come, then the quiet.
 */
export const STEEL_HEXES = /** @type {const} */ ([
  "shroud-of-silence",
  "assassins-promise",
  "seeping-wound",
  "mark-of-insecurity",
  "siphon-strength",
  "scorpion-wire",
  "augury-of-death",
  "enduring-toxin",
  "shameful-fear",
  "mark-of-death",
  "expose-defenses",
  "siphon-speed",
]);

/** @typedef {(typeof STEEL_HEXES)[number]} HexId */

/** What each hex's stain carries, and whether it has the hairline. */
export const HEX_KIND = /** @type {Record<HexId, { kind: StainKind, elite: boolean }>} */ ({
  "shroud-of-silence": { kind: "gag", elite: true },
  "assassins-promise": { kind: "vow", elite: true },
  "seeping-wound": { kind: "seep", elite: true },
  "mark-of-insecurity": { kind: "dashes", elite: true },
  "siphon-strength": { kind: "bent", elite: true },
  "scorpion-wire": { kind: "hook", elite: false },
  "augury-of-death": { kind: "ring", elite: false },
  "enduring-toxin": { kind: "asp", elite: false },
  "shameful-fear": { kind: "jag", elite: false },
  "mark-of-death": { kind: "half", elite: false },
  "expose-defenses": { kind: "gap", elite: false },
  "siphon-speed": { kind: "drag", elite: false },
});

/** How many stains one body shows, as E's hones. */
export const STAINS_MOST = 3;

/** The hexes a body shows, in place order, the first three. @param {readonly string[]} worn */
export const hexesOf = (worn) =>
  STEEL_HEXES.filter((id) => worn.includes(id)).slice(0, STAINS_MOST);

/** @param {number} S px per unit */
export const steelHexVocab = (S) => {
  const E = steelCritWardVocab(S);
  const F = steelThrownVocab(S);
  const { u, BODY, STEEL, SHADOW, rot, add, on, dir, HONE_STEP, HONE_OUT, HONE_LEN } = E;

  // ---- the row ------------------------------------------------------------------------------

  /** The left row's first place, rad left of the bottom: past Critical Eye's 0.65. */
  const LEFT_AT = Math.PI / 2 + 1.25;
  /** The charcoal's and the iron line's widths, u: E's seep. */
  const STAIN_W = 2.9;
  const IRON_W = 0.6;

  /** Place `i` of the left row at `c`: her haste, or a warded foe's stains. @param {Pt} c @param {number} i @returns {Place} */
  const leftPlace = (c, i = 0) => {
    const a = LEFT_AT + i * HONE_STEP;
    const n = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return { p: on(c, u(BODY + HONE_OUT), a), t: rot(n, Math.PI / 2), n };
  };

  /**
   * Where hex `id` sits on a body at `c` wearing `worn`: E's places on the
   * right, or the left row on a body that wears a hone, after its haste;
   * `null` past the third.
   * @param {Pt} c @param {HexId} id @param {readonly string[]} worn @returns {Place | null}
   */
  const stainPlace = (c, id, worn) => {
    const i = hexesOf(worn).indexOf(id);
    if (i < 0) return null;
    if (!CRIT_WARDS.some((w) => worn.includes(w))) return E.honePlace(c, i);
    const j = i + (worn.includes("siphon-speed-haste") ? 1 : 0);
    return j < STAINS_MOST ? leftPlace(c, j) : null;
  };

  // ---- the stain ----------------------------------------------------------------------------

  /** A point on the stroke at `P`: `x` u along it, `y` u out. @param {Place} P @param {number} x @param {number} y */
  const at = (P, x, y) => add(add(P.p, P.t, u(x)), P.n, u(y));

  /**
   * One hex's stain at place `P`. `k` 0..1 draws it out from its trailing
   * end as it lands; `pulse` 0..1 is the bright run of a renewal; `spring`
   * 0..1 the end by its own trigger: the stroke lit and thrown in toward the
   * body, gone at 1.
   * @param {Place} P @param {StainKind} kind
   * @param {{ elite?: boolean, k?: number, pulse?: number, spring?: number, conditioned?: boolean }} [o]
   */
  const stain = (P, kind, o = {}) => {
    const k = o.k ?? 1;
    const spring = o.spring;
    const Q = spring === undefined ? P : { ...P, p: add(P.p, P.n, -u(5 * spring)) };
    const half = (HONE_LEN + 0.6) / 2;
    const iron = spring === undefined ? STEEL.ironDark : STEEL.spark;
    const ironW = spring === undefined ? IRON_W : 1.2;
    const whole = k >= 1;
    /** The charcoal and its iron line from `x0` to `x1` along the stroke. */
    const run = (/** @type {number} */ x0, /** @type {number} */ x1) => {
      const end = -half + 2 * half * Math.max(0.12, k);
      if (x0 >= end) return "";
      const b = Math.min(x1, end);
      return (
        line([at(Q, x0, 0.3), at(Q, b, 0.3)], SHADOW.cast, u(STAIN_W)) +
        line([at(Q, x0, 0.3), at(Q, b, 0.3)], iron, u(ironW), 0.9)
      );
    };
    const edge = (/** @type {Pt[]} */ pts, w = 1.1, col = STEEL.edge) => line(pts, col, u(w), 1);
    let s = "";
    if (kind === "gap") {
      // the guard with its middle out: two halves, the edge lit on both lips
      s += run(-half - 0.6, -1.7) + run(1.7, half + 0.6);
      if (whole) for (const x of [-1.4, 1.4]) s += edge([at(Q, x, -1.6), at(Q, x, 2.2)], 0.9);
    } else if (kind === "dashes") {
      // the same stroke running out: three pieces, each shorter than the last
      s += run(-half - 0.4, -0.6) + run(0.9, 2.6) + run(4, 4.7);
    } else if (kind === "jag") {
      // a shiver: the stroke itself broken into teeth
      const n = 6;
      const pts = Array.from({ length: n + 1 }, (_, i) =>
        at(Q, -half + (2 * half * i) / n, i % 2 === 0 ? -1.3 : 2),
      ).slice(0, Math.max(2, Math.ceil((n + 1) * k)));
      s += line(pts, SHADOW.cast, u(2.2)) + line(pts, iron, u(ironW), 0.9);
    } else {
      s += run(-half, half);
    }
    if (whole && kind === "gag")
      // three stitches across: the mouth sewn shut
      for (const x of [-2.4, 0, 2.4]) s += edge([at(Q, x - 0.5, -1.5), at(Q, x + 0.5, 2)], 0.9);
    if (whole && kind === "vow") {
      // her blade, point on the body, waiting
      const tip = at(Q, 0, -3.6);
      const hilt = at(Q, 0, 4.4);
      s += line([hilt, tip], STEEL.iron, u(2.2)) + edge([hilt, tip], 1.2);
      s += line([at(Q, -1.7, 2.6), at(Q, 1.7, 2.6)], STEEL.iron, u(1.1));
    }
    if (whole && kind === "bent")
      // an edge that turns: straight for half, then bent off the body
      s += edge([at(Q, -half + 0.4, 0), at(Q, 0.3, 0), at(Q, 3, 3.6)], 1.2);
    if (whole && kind === "hook") {
      // a taut wire along the stroke, its barb turned back at the end
      s += edge([at(Q, -half, 0.3), at(Q, half, 0.3)], 0.7);
      s += edge([at(Q, half, 0.3), at(Q, half + 1.1, 1.9), at(Q, half - 0.4, 3.4)], 1);
      s += edge([at(Q, half - 0.4, 3.4), at(Q, half - 1.8, 2.5)], 0.9);
    }
    if (whole && kind === "ring") {
      // the open ring, half the health; the spring closes it
      const c = at(Q, 0, 0.3);
      const r = u(2.1 * (1 - 0.6 * (spring ?? 0)));
      s += disc(c[0], c[1], r + u(0.5), SHADOW.cast, 1);
      s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${spring === undefined ? "none" : STEEL.wound}" stroke="${STEEL.wound}" stroke-width="${f(u(1))}"/>`;
    }
    if (whole && kind === "asp") {
      // F's asp: the steel head at the leading end, lifted off the rim
      s += F.blade(at(Q, half + 2.2, 1.6), dir(at(Q, half - 1, 0.3), at(Q, half + 2.2, 1.6)), {
        len: 3.2,
      });
    }
    if (whole && kind === "half")
      // half the stroke gone to wound red: half the healing
      s += line([at(Q, 0, 0.3), at(Q, half, 0.3)], STEEL.wound, u(1.5));
    if (whole && kind === "drag")
      // the motion stroke taken off it, under the charcoal toward the body
      s += line([at(Q, -half + 1, -2.2), at(Q, half - 1, -2.2)], STEEL.motion, u(1.1));
    if (whole && kind === "seep" && o.conditioned) {
      const e = at(Q, HONE_LEN / 2 + 1, 0.3);
      s += disc(e[0], e[1], u(1.3), STEEL.wound, 1) + disc(e[0], e[1], u(0.42), STEEL.stain, 1);
    }
    if (o.elite) {
      const end = -half + 2 * half * Math.max(0.12, k);
      s += line([at(Q, -half, 2.2), at(Q, end, 2.2)], STEEL.eliteGold, u(0.4));
    }
    if (o.pulse !== undefined) {
      const x = -half + 2 * half * o.pulse;
      s += line([at(Q, x - 2.2, 0.3), at(Q, x + 2.2, 0.3)], STEEL.spark, u(3.6), 0.35);
      s += line([at(Q, x - 1.3, 0.3), at(Q, x + 1.3, 0.3)], STEEL.spark, u(2.2));
    }
    return spring === undefined ? s : `<g opacity="${f(1 - spring * 0.7)}">${s}</g>`;
  };

  /**
   * The stains of every hex in `worn` on the body at `c`; `beats` gives one
   * hex its beat. @param {Pt} c @param {readonly string[]} worn
   * @param {Partial<Record<HexId, { k?: number, pulse?: number, spring?: number, conditioned?: boolean }>>} [beats]
   */
  const stains = (c, worn, beats = {}) =>
    hexesOf(worn)
      .map((id) => {
        const P = stainPlace(c, id, worn);
        return P === null
          ? ""
          : stain(P, HEX_KIND[id].kind, { elite: HEX_KIND[id].elite, ...beats[id] });
      })
      .join("");

  // ---- her half -----------------------------------------------------------------------------

  /** Siphon Speed's haste on her at `c`: the motion stroke, edged so it holds alone, on her lower left. @param {Pt} c */
  const haste = (c) => {
    const P = leftPlace(c, 0);
    return (
      line([at(P, -3.4, 0.4), at(P, 3.4, 0.4)], SHADOW.cast, u(2.2)) +
      line([at(P, -3.2, -0.2), at(P, 3.2, -0.2)], STEEL.motion, u(1.3))
    );
  };

  /**
   * Assassin's Promise kept, on her at `c`: the blade that waited on the foe
   * back in her hand, point up over the chest, lit; `k` 0..1 lifts it 3 u.
   * @param {Pt} c @param {number} [k]
   */
  const promiseKept = (c, k = 0.4) => {
    const base = add(c, [0, 1], u(5 - 3 * k));
    const tip = add(base, [0, -1], u(10));
    const a = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    return (
      line([add(base, [0, -1], u(1)), tip], STEEL.spark, u(6.5), 0.35 * a) +
      F.blade(tip, [0, -1], { a, len: 10, elite: true })
    );
  };

  // ---- the payoffs on the foe ---------------------------------------------------------------

  /**
   * Shroud of Silence's touch: D's open hand laid over the foe's brow, where
   * F's interrupt goes, with nothing under it: a hand over the mouth.
   * @param {Pt} c her @param {Pt} t the foe @param {Pt[]} [others]
   */
  const hush = (c, t, others = []) => {
    const h = E.palmPlace(add(F.stickPlace(t, c, "brow").tip, [0, 1], u(3)), [t, ...others]);
    return h === null ? "" : E.palm(h, { open: 1, thumb: c[0] <= t[0] ? 1 : -1 });
  };

  /** Augury of Death's blow: F's blade driven down into the landing, without the dual's ghost. @param {Pt} c @param {Pt} t @param {Pt[]} [others] */
  const bladeDown = (c, t, others = []) => {
    const L = E.landing(t, c, "main", others);
    if (!L.clear) return "";
    const tip = add(add(L.p, dir(t, c), u(1.5)), [0, 1], u(1.5));
    return F.blade(tip, [0, 1], { len: 10 });
  };

  /**
   * Scorpion Wire pulled: the barb at the foe's foot line on her side and 11 u
   * of wire drawn taut toward her. @param {Pt} c @param {Pt} t
   */
  const hooked = (c, t) => {
    const toward = dir(c, t);
    const foot = /** @type {Pt} */ ([t[0] - toward[0] * u(BODY - 4), t[1] + u(BODY - 2)]);
    const back = dir(foot, add(c, [0, 1], u(BODY - 2)));
    const side = rot(back, Math.PI / 2);
    const far = add(foot, back, u(11));
    const barb = [
      add(add(foot, back, u(3)), side, u(2.6)),
      foot,
      add(add(foot, back, u(3)), side, -u(2.6)),
    ];
    return (
      line([foot, far], SHADOW.cast, u(2.4)) +
      line(barb, SHADOW.cast, u(2.8)) +
      line([foot, far], STEEL.edge, u(0.9)) +
      line(barb, STEEL.edge, u(1.2))
    );
  };

  /**
   * The arrival: F's smear laid flat on the floor behind her feet at `c`,
   * along the way she came from `from`: 14 u, whatever the distance.
   * @param {Pt} from @param {Pt} c
   */
  const arrival = (from, c) => {
    const d = dir(from, c);
    const feet = add(c, [0, 1], u(BODY * 0.55));
    const heel = add(feet, d, -u(BODY + 1));
    return [-4, 0, 4]
      .map((off) => {
        const a = add(heel, rot(d, Math.PI / 2), u(off));
        const b = add(a, d, -u(off === 0 ? 14 : 9));
        return line([b, a], SHADOW.rim, u(3), 0.5) + line([b, a], SHADOW.cast, u(2.2));
      })
      .join("");
  };

  return {
    ...F,
    ...E,
    LEFT_AT,
    leftPlace,
    stainPlace,
    stain,
    stains,
    haste,
    promiseKept,
    hush,
    bladeDown,
    hooked,
    arrival,
  };
};
