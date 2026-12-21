// The Ranger's strike vocabulary: board N of the Ranger slice of #5273
// (Brutal Strike, Maiming Strike, Poisonous Bite, Bestial Mauling,
// Scavenger Strike, Ferocious Strike and Melandru's Assault, the seven
// Beast Mastery pet attacks that are not a Pounce or a Lunge). It stacks on
// board M's pounce kit (`steel-pounce-vocab.mjs`), through it on board L's
// season kit and boards A to K, down to `steel-study-vocab.mjs`.
//
// The one idea the seven share: THE BEAST TEARS. The delivery is board M's
// (armed by the Ranger, landed by the pet, only the landing reaches the
// client), but where M's spring arrives, N's strike is already there. The
// mark is ONE TEAR, NO WAY IN: a short ragged tawny rent, upright and
// leaning a little toward the pet, opening on the foe's near rim at chest
// height and closing, about 300 ms, no arc, no travel, no dust. One bold
// silhouette at 1 px/u, in board M's tawny, inside r+8 and under the foe's
// bar line. Ferocious Strike's is a sixth longer, a third broader and
// gold-rimmed, the one elite. The near side is board M's, read once from
// `hits[0].at` against `casterFeet`, x only. Each rider is one bold thing
// at the tear, each on its own field, and each borrowed whole:
//   - the HOBBLE, board A's barb's three dust puffs behind the feet with no
//     shaft, on `applied` crippled (Maiming Strike);
//   - the VENOM, board H's burst without its elite gold ring, three green
//     drops thrown out of the rent, on `applied` poison (Poisonous Bite);
//   - the DAZE, board B's three daze stars thrown up from the rent to the
//     head, on `applied` dazed (Bestial Mauling, on a lying foe only);
//   - the SPREAD, a smaller tear on each later hit with `damage`, on its own
//     body's rim facing hits[0] (Melandru's Assault's splash).
// On a lying foe the tear lies lower and shorter, from the hit's `tall`
// read once on the first frame (a lying body's figure is shorter), and is
// never re-timed to the pose.
// Everything is in game units through `u`, so one kit draws every zoom.

import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";
import { steelPounceVocab } from "./steel-pounce-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelStrikeVocab = (S) => {
  const K = steelPounceVocab(S);
  // board B's daze stars, which the pounce kit does not pass on
  const { daze } = steelInterruptVocab(S);
  const { u, BODY, POUNCE, VENOM, ARROW, add, poly, polygon, dot, drop } = K;

  /** The reach limit over a body, r+8, in u, a hair inside. */
  const REACH = BODY + 7.6;

  /**
   * A local point about the foe `t`, mirrored to side `s` (+1 the pet is
   * east), clamped inside r+8 of the foe's centre. @param {Pt} t @param {number} s @param {number} x @param {number} y
   */
  const loc = (t, s, x, y) => {
    const d = Math.hypot(x, y);
    const k = d > REACH ? REACH / d : 1;
    return /** @type {Pt} */ ([t[0] + u(s * x * k), t[1] + u(y * k)]);
  };

  /**
   * The tear's centre, local u, side +1: on the near rim at chest height
   * (the shared kit's chest is r-3 in, 3 up), or, on a lying foe, lower and
   * a little further in, where the lying figure's chest is.
   */
  const centreOf = (low = false) => /** @type {Pt} */ (low ? [BODY - 5, 3] : [BODY - 4, -3]);
  /** The tear's centre in px about the foe `t`. @param {Pt} t @param {number} s */
  const tearAt = (t, s, low = false) => {
    const c = centreOf(low);
    return loc(t, s, c[0], c[1]);
  };

  /** How open the tear is at `k` 0..1: opens over 0 to 0.3, held, closes from 0.6. @param {number} k */
  const openAt = (k) => Math.min(1, k / 0.3) * (k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1);

  /**
   * The tear, the beast's blow struck where the foe stands: one ragged
   * rent, tawny lips round a dark split, leaning a little toward the pet,
   * its edges jagged (the half-width alternates full and a little over
   * half along its length) and two torn flaps flaring out on each side. It
   * opens over `k` 0 to 0.3 (90 ms), holds, and closes from 0.6, gone at 1:
   * 300 ms. Nothing travels: the rent is already on the rim on the first
   * frame. Every point is clamped inside r+8; its top is about 13 u above
   * the foe's centre, under the bar band.
   * `heavy` is Ferocious Strike's: a sixth longer, a third broader, gold
   * rim. `low` is a lying foe's. `scale` shrinks it (the spread's).
   * @param {Pt} t the foe @param {number} s the pet's side
   * @param {{ heavy?: boolean, low?: boolean, scale?: number }} o
   */
  const tear = (t, s, k = 0.4, o = {}) => {
    const w = openAt(k);
    if (w <= 0) return "";
    const L = (o.scale ?? 1) * (o.low ? 0.72 : 1) * (o.heavy ? 1.16 : 1);
    const W = (o.heavy ? 4.3 : 3.3) * (o.scale ?? 1) * w;
    const a = 0.97;
    const c = centreOf(o.low);
    // the axis, top end leaning toward the pet: 22 u long at full size
    const ax = /** @type {Pt} */ ([3.6 * L, -10.5 * L]);
    const len = Math.hypot(ax[0], ax[1]);
    const n = /** @type {Pt} */ ([-ax[1] / len, ax[0] / len]); // +n is away from the pet, roughly
    const at = (/** @type {number} */ q, /** @type {number} */ off) =>
      loc(t, s, c[0] + ax[0] * q + n[0] * off, c[1] + ax[1] * q + n[1] * off);
    const N = 8;
    const sideA = /** @type {Pt[]} */ ([]),
      sideB = /** @type {Pt[]} */ ([]),
      slitA = /** @type {Pt[]} */ ([]),
      slitB = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= N; i++) {
      const q = -1 + (2 * i) / N;
      const env = Math.sqrt(Math.max(0, 1 - q * q));
      // the jag: the two lips zig out of step, so the rent is ragged, not a leaf
      const ja = i % 2 === 0 ? 1 : 0.55;
      const jb = i % 2 === 1 ? 1 : 0.55;
      sideA.push(at(q, W * env * ja));
      sideB.push(at(q, -W * env * jb));
      slitA.push(at(q * 0.86, W * 0.38 * env));
      slitB.push(at(q * 0.86, -W * 0.38 * env));
    }
    const outline = [...sideA, ...[...sideB].reverse()];
    // a soft shadow under the lips, down-right, as the kit's marks cast
    let out = polygon(
      outline.map((p) => add(p, [0.6, 0.8], u(1.4))),
      K.TRAP.shadow,
      "none",
      0,
      0.35 * a,
    );
    // the torn flaps, two each side, flaring out of the lips
    for (const [q, sgn] of /** @type {Array<[number, number]>} */ ([
      [-0.45, 1],
      [0.35, 1],
      [-0.2, -1],
      [0.55, -1],
    ])) {
      const env = Math.sqrt(1 - q * q);
      const base = W * env * 0.8 * sgn;
      const tip = (W * env + 3.4 * w * (o.scale ?? 1) * (o.heavy ? 1.25 : 1)) * sgn;
      out += polygon(
        [at(q - 0.13, base), at(q + 0.05, tip), at(q + 0.13, base)],
        POUNCE.tawnyLit,
        POUNCE.tawnyDark,
        u(0.9),
        a,
      );
    }
    out += polygon(outline, POUNCE.tawny, POUNCE.tawnyDark, u(o.heavy ? 1.6 : 1.3), a);
    out += polygon([...slitA, ...[...slitB].reverse()], POUNCE.tawnyDark, "none", 0, a);
    // the lit lip, the north-west light along the west edge (sideA is the pet's side)
    out += poly((s > 0 ? sideB : sideA).slice(1, N), POUNCE.tawnyLit, u(0.9), 0.9 * a);
    if (o.heavy) out += poly(outline, POUNCE.elite, u(1), a, true);
    return out;
  };

  /**
   * The hobble, Maiming Strike's rider, on `applied` including crippled:
   * board A's barb's dust (`dustPuff`: three puffs in the renderer's dust
   * colour behind the feet, away from the pet) with no shaft and no barbs,
   * the 400 ms before the renderer's Crippled dust takes over. Placed, not
   * scattered: the same three puffs every time, trailing off the far lower
   * rim so they clear the figure, each with a dark under-edge for pale
   * floors. Ground part, inside r+8. @param {Pt} t @param {number} s
   */
  const hobble = (t, s, k = 0.5) => {
    const a = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
    let out = "";
    // A's three puffs, larger nearest the feet, trailing off the far lower rim
    for (const [x, y, r] of /** @type {Array<[number, number, number]>} */ ([
      [-9, 12, 3.3],
      [-14.5, 10, 2.8],
      [-19, 7, 2.3],
    ])) {
      const p = loc(t, s, x, y);
      out += dot(p, u(r + 0.6), K.POUNCE.dustDark, 0.55 * a);
      out += dot(p, u(r), ARROW.dust, 0.85 * a);
    }
    return out;
  };

  /**
   * The venom, Poisonous Bite's rider, on `applied` including poison:
   * board H's burst without its elite gold ring (that ring was Poison
   * Arrow's), three green drops thrown out of the rent toward the pet's
   * side, the middle one farthest, over `k`, and a green bead in the split,
   * 500 ms, then the renderer's bubbles. No fangs, no jaw. Air part, inside
   * r+8. @param {Pt} t @param {number} s
   */
  const venom = (t, s, k = 0.6, low = false) => {
    const c = centreOf(low);
    const e = loc(t, s, c[0], c[1]);
    const a = k > 0.8 ? Math.max(0, 1 - (k - 0.8) / 0.2) : 1;
    let out = dot(e, u(2.1), VENOM.venomDark, a) + dot(e, u(1.6), VENOM.venom, a);
    for (const [th, reach] of /** @type {Array<[number, number]>} */ ([
      [-1.1, 4],
      [-0.15, 5.5],
      [0.85, 4],
    ])) {
      const d = /** @type {Pt} */ ([s * Math.cos(th), Math.sin(th)]);
      const lx = c[0] + Math.cos(th) * (4.5 + reach * k),
        ly = c[1] + Math.sin(th) * (4.5 + reach * k);
      out += drop(loc(t, s, lx, ly), d, 3.6, 1.7, a * (1 - 0.25 * k));
    }
    return out;
  };

  /**
   * The daze, Bestial Mauling's rider, on `applied` including dazed:
   * board B's three daze stars, thrown from the rent up to the head (from
   * the chest, as B's are on a hit with no interrupt), 400 ms, then the
   * renderer's two Dazed sparks. Under the bar band. @param {Pt} t @param {number} s
   */
  const mauled = (t, s, k = 0.5, low = true) => {
    const a = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
    const from = tearAt(t, s, low);
    const c = /** @type {Pt} */ ([t[0] + u(s * 40), t[1]]);
    return `<g opacity="${a.toFixed(2)}">${daze(t, c, from)}</g>`;
  };

  /**
   * The spread, Melandru's Assault's splash, on each later hit with
   * `damage` (the hits after hits[0]): a tear at three fifths, on that
   * body's rim facing hits[0], its side read once from its own `at`
   * against `hits[0].at`, x only. No thread, no ring, nothing between the
   * bodies: each mark inside its own body's r+8. @param {Pt} t the splashed foe @param {Pt} first hits[0].at
   */
  const spread = (t, first, k = 0.4) => tear(t, K.sideOf(t, first), k, { scale: 0.62 });

  return {
    ...K,
    REACH,
    daze,
    tearAt,
    openAt,
    tear,
    hobble,
    venom,
    mauled,
    spread,
  };
};
