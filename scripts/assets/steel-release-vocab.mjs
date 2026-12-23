// The Dervish's Scythe Mastery kit for the #5273 study boards: board B, the
// release (docs/art/5273-steel-releases-study.md). It stacks on board A's
// scythe kit (`steelScytheVocab`: the scythe, the reap, the bite per body,
// the round, the draw-in, the sand and the band rules, and through it the
// whole Steel kit) and changes nothing it borrows. It adds only what the
// release needs:
//
// - THE RELEASE: the enchantment spent. One short ring of matte sand grains
//   shed outward off the Dervish, about `casterFeet`, at the body scale: each
//   grain with a short shade tail pointing back at the body it left, the ring
//   r+2 to r+6 out. The reverse of A's draw-in (three streams in to the chest
//   from the front): all round, outward, no streams. Not Earth's dust: no
//   puff, no disc, no wash, no rim, nothing on the ground. Not C's shroud: it
//   is one beat, it leaves, it is never worn.
// - THE RELEASED REAP: no change. A's crescent, bite and sand as drawn; the
//   release and the payoff carry the difference.
// - THE STRIP: Irresistible Sweep's stance and Rending Sweep's enchantment
//   taken off a struck foe (`removedIds`, `removedEnchantments`). One shared
//   small mark: a short steel sliver peeled off the foe's far rim and lifted
//   clear, A's lit edge outside, a dark iron notch on the rim where it came
//   from. Steel, not the stance ring's pale or the enchantment ring's brass.
// - THE ELITE HAIRLINE on the crescent (Wounding Strike, Reaper's Sweep):
//   Warrior A's gold hairline, `STEEL.eliteGold` 0.7 u, just inside the
//   crescent's lit edge, in its clear runs only.
//
// The bar band is #5652's `overBand`, from the dagger kit through A. Every
// grain, every point of the strip and of the hairline is tested against
// every body passed in, the Dervish's own included: a grain that would lie
// over a body's r+8 line in its column is left out; the strip slides down
// the foe's rim in 0.15 rad steps (at most 2.25 rad) until clear, or is left
// out. The release's risk is the Dervish's own band and, with a foe due
// south, the foe's band over her.
//
// Palette: nothing new is mixed. A's sand pair (`SAND`), STEEL from Warrior A.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelScytheVocab } from "./steel-scythe-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {{ p: Pt, r: number, tail: Pt, a: number }} Grain */

/** @param {number} S px per game unit */
export const steelReleaseVocab = (S) => {
  const A = steelScytheVocab(S);
  const { u, BODY, STEEL, SAND, dir, on, ang, banded } = A;

  /** The release's grains: how many round the ring. */
  const GRAINS = 14;
  /** Where the ring starts and ends, u past the rim. */
  const RING_FROM = 2;
  const RING_TO = 6;
  /** A grain's tail, u, back toward the body. */
  const TAIL = 3.2;

  /**
   * The release's grains at `k` 0..1 of its travel (1, the still, at full
   * spread): GRAINS grains about `c`, every other one 1.2 u in, a quarter of
   * a step turned so none sits on the vertical. Each is tested against every
   * body's band, grown by its own radius; one that would enter is left out.
   * `c` undefined (the caster gone): none. @param {Pt | undefined} c
   * @param {Pt[]} [others] @returns {Grain[]}
   */
  const releaseGrains = (c, others = [], k = 1) => {
    if (c === undefined) return [];
    const bodies = [c, ...others];
    const out = /** @type {Grain[]} */ ([]);
    for (let i = 0; i < GRAINS; i++) {
      const a = ((i + 0.25) * 2 * Math.PI) / GRAINS;
      const reach = u(BODY + RING_FROM + (RING_TO - RING_FROM) * k - (i % 2 ? 1.2 : 0));
      const p = on(c, reach, a);
      const r = u(1.45 - 0.35 * k);
      const tail = on(c, reach - u(TAIL), a);
      if (banded(p, bodies, r + u(0.2)) || banded(tail, bodies, u(0.6))) continue;
      out.push({ p, r, tail, a });
    }
    return out;
  };

  /**
   * The release: the grains, each over its shade dot with a shade tail back
   * toward the body. Matte: no glow, no wash. `k` the travel (the still is
   * 1); the grains fade over the last third. @param {Pt | undefined} c
   * @param {{ others?: Pt[], k?: number }} [o]
   */
  const release = (c, o = {}) => {
    const k = o.k ?? 1;
    const fade = o.k !== undefined && k > 0.66 ? 1 - (k - 0.66) * 1.2 : 1;
    let s = "";
    for (const g of releaseGrains(c, o.others ?? [], k)) {
      s += line([g.tail, g.p], SAND.shade, u(0.8), 0.8 * fade);
      s += disc(g.p[0] + u(0.25), g.p[1] + u(0.35), g.r, SAND.shade, 0.75 * fade);
      s += disc(g.p[0], g.p[1], g.r, SAND.grain, 0.95 * fade);
    }
    return s;
  };

  /**
   * Where the strip sits on foe `t`: the far rim from the Dervish `c`, its
   * upward lean clamped to 0.15 (as E's unstance), slid down the rim in
   * 0.15 rad steps, both ways, only ever downward on screen, until the
   * sliver and its notch are clear of every band. @param {Pt} t @param {Pt} c
   * @param {Pt[]} [others]
   */
  const stripAt = (t, c, others = []) => {
    const bodies = [t, c, ...others];
    const raw = dir(c, t);
    const d =
      raw[1] < -0.15
        ? /** @type {Pt} */ ([(Math.sign(raw[0]) || 1) * Math.sqrt(1 - 0.15 * 0.15), -0.15])
        : raw;
    const a1 = ang(d);
    for (let i = 0; i <= 15; i++) {
      for (const sg of [1, -1]) {
        const a = a1 + sg * 0.15 * i;
        if (i > 0 && Math.sin(a) < Math.sin(a1) - 0.01) continue;
        const P = stripShape(t, a);
        if ([...P.outer, ...P.inner, ...P.notch].every((p) => !banded(p, bodies, u(0.6))))
          return { ...P, a, slid: i * 0.15, clear: true };
      }
    }
    return { ...stripShape(t, a1), a: a1, slid: 0, clear: false };
  };

  /**
   * The strip's geometry at rim angle `a` on body `t`: a lune 9 u long along
   * the rim, 2.6 u thick at its middle, lifted 3.5 u off it, its ends turned
   * out; the notch a short arc just inside the rim. @param {Pt} t @param {number} a
   */
  const stripShape = (t, a) => {
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    const notch = /** @type {Pt[]} */ ([]);
    const half = 0.3;
    for (let i = 0; i <= 8; i++) {
      const kk = i / 8;
      const b = a - half + 2 * half * kk;
      const w = u(1.3) * Math.sin(Math.PI * kk) + u(0.2);
      const curl = u(1.6) * Math.pow(Math.abs(kk - 0.5) * 2, 2);
      const mid = u(BODY + 3.5) + curl;
      outer.push(on(t, mid + w, b));
      inner.push(on(t, mid - w, b));
      notch.push(on(t, u(BODY - 0.6), a - half * 0.8 + 1.6 * half * kk));
    }
    return { outer, inner, notch };
  };

  /**
   * The strip: Irresistible Sweep's stance or Rending Sweep's enchantment
   * taken off a struck foe. One mark per hit that lost one, never per count.
   * @param {Pt} t @param {Pt} c @param {{ others?: Pt[] }} [o]
   */
  const strip = (t, c, o = {}) => {
    const P = stripAt(t, c, o.others ?? []);
    if (!P.clear) return "";
    return (
      line(P.notch, STEEL.ironDark, u(1.4), 0.95) +
      poly(
        [...P.outer, ...P.inner.slice().reverse()],
        STEEL.steel,
        0.95,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-linejoin="round"`,
      ) +
      line(P.outer.slice(1, -1), STEEL.edge, u(0.7), 0.95)
    );
  };

  /**
   * The elite hairline's points on the crescent: just inside the lit edge,
   * where the lune is thick enough to hold it, in the clear runs only.
   * @param {Pt} c @param {Pt[]} hits @param {Pt[]} [others] @returns {Pt[][]}
   */
  const hairlinePts = (c, hits, others = []) => {
    if (hits.length === 0) return [];
    const bodies = [c, ...hits, ...others];
    const P = A.bestPath(c, hits, bodies);
    const hw = (/** @type {number} */ k) =>
      u(A.WIDE) * Math.pow(Math.sin(Math.PI * k), 0.7) + u(0.3);
    return A.runs(P, bodies)
      .map((run) =>
        run
          .filter((j) => hw(P.ks[j] ?? 0) > u(2.2))
          .map((j) => on(P.c, (P.rs[j] ?? 0) + hw(P.ks[j] ?? 0) - u(1.3), P.as[j] ?? 0))
          .filter((p) => !banded(p, bodies, u(0.5))),
      )
      .filter((pts) => pts.length >= 3);
  };

  /** The elite hairline on the crescent. @param {Pt} c @param {Pt[]} hits @param {Pt[]} [others] */
  const reapHairline = (c, hits, others = []) =>
    hairlinePts(c, hits, others)
      .map((pts) => line(pts, STEEL.eliteGold, u(0.7), 1))
      .join("");

  /** For the study's floors: the spread of the ring at `k`, u from the centre. */
  const ringReach = (k = 1) => BODY + RING_FROM + (RING_TO - RING_FROM) * k;

  return {
    ...A,
    GRAINS,
    RING_FROM,
    RING_TO,
    TAIL,
    releaseGrains,
    release,
    stripAt,
    strip,
    hairlinePts,
    reapHairline,
    ringReach,
  };
};
