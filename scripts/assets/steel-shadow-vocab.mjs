// Steel shadow vocabulary for the Shadow Arts board I study (#5978, epic
// #5273): the six spells that shadow step, the four shadow hexes and the
// two powders. Stacks on the step vocabulary (H: the step, the scars, the
// links and the tooth) and through it on G, F, E, D and A. Nothing is
// copied.
//
// - the step is H's `step(from, to, k)` whole. What I adds sits at its ends:
//     the stitches  where she lands, her cut shadow sewn shut: she was healed
//     the parting   where she left, a broken ring out to the adjacent foes;
//                   beads on it (Viper's Defense) or spikes (Return)
//     the haze      the foe's outline doubled (Beguiling Haze)
// - the four scars, on G's cut in G's slots:
//     mirrored-stance  a second, thinner cut beside the first; steel while
//                      the foe holds a stance
//     hidden-caltrops  a caltrop hung off the cut, dark; at the hex's end it
//                      drops to the foe's feet, its spikes steel
//     shadow-shroud    a brass ring, the enchantments' own, barred
//     shadowy-burden   a weight; steel along its foot while it is the only hex
// - the powders: caltrops lying on the ground of the area; a burst of hard
//   grains and a smear across the eyes. Neither is seen to fly.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { SCARS_MOST } from "./steel-hex-vocab.mjs";
import { SCAR_ORDER, steelStepVocab } from "./steel-step-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** Shadow Arts' four hexes, in catalog order. */
export const SHADOW_HEXES = /** @type {const} */ ([
  "mirrored-stance",
  "hidden-caltrops",
  "shadow-shroud",
  "shadowy-burden",
]);

/** The eighteen in slot order: G's and H's fourteen as they are, then I's four, so no slot moves. */
export const SHADOW_ORDER = /** @type {readonly string[]} */ ([...SCAR_ORDER, ...SHADOW_HEXES]);

/** The two of the four that are elite: their cut carries the hairline. */
const SHADOW_ELITES = new Set(["hidden-caltrops", "shadow-shroud"]);

/** Which scars a body shows, in slot order: G's `scarsOf` over the eighteen. @param {readonly string[]} worn */
export const shadowScarsOf = (worn) =>
  SHADOW_ORDER.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);

/** The adjacent radius, u: `AREA_ADJACENT` (`distances.ts:18`). */
export const ADJACENT = 40;

/**
 * @param {number} S px per unit
 */
export function steelShadowVocab(S) {
  const H = steelStepVocab(S);
  const { u, BODY, STEEL, SHADOW, dir, rot, add, on, scarPlace } = H;
  const RIM_W = 0.5;
  /** The grey rim round a charcoal shape. */
  const rimmed = (a = 1, w = RIM_W) =>
    `stroke="${STEEL.motion}" stroke-width="${f(u(2 * w))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round" paint-order="stroke"`;
  /** A charcoal stroke with its rim, `w` u wide. @param {Pt[]} pts @param {number} w */
  const char = (pts, w, a = 1) =>
    line(pts, STEEL.motion, u(w + 2 * RIM_W), 0.9 * a) + line(pts, SHADOW.cast, u(w), a);

  // ---- the caltrop --------------------------------------------------------------------------

  /**
   * One caltrop at `p`, `r` u from its middle to a point: three spikes on
   * the ground and the fourth standing. `lit` is steel, else charcoal.
   * @param {Pt} p @param {number} r @param {{ turn?: number, lit?: boolean, a?: number }} [o]
   */
  const caltrop = (p, r, o = {}) => {
    const a = o.a ?? 1;
    const turn = o.turn ?? 0;
    const lit = o.lit ?? true;
    const legs = [0.5, 2.6, 4.2].map((w) => {
      const d = /** @type {Pt} */ ([Math.cos(w + turn), 0.62 * Math.sin(w + turn)]);
      return add(p, d, u(r));
    });
    legs.push(add(p, [0.12, -1], u(r * 1.1)));
    let s = legs.map((e) => line([p, e], STEEL.motion, u(r * 0.42 + 1), 0.9 * a)).join("");
    s += legs.map((e) => line([p, e], SHADOW.cast, u(r * 0.42), a)).join("");
    if (lit)
      s += legs
        .map((e) => line([add(p, dir(p, e), u(r * 0.4)), e], STEEL.edge, u(r * 0.24), a))
        .join("");
    return s;
  };

  // ---- the four scars -----------------------------------------------------------------------

  /**
   * The scar of any of the eighteen: G's and H's are theirs; I's four are
   * G's cut with their tip hung under it. `k` 0..1 is the landing, G's.
   * @param {Pt} t @param {string} id
   * @param {{ slot?: number, k?: number, moving?: Pt, a?: number, lit?: boolean }} [o]
   */
  const shadowScar = (t, id, o = {}) => {
    const cut = H.stepScar(t, id, o);
    if (!SHADOW_ORDER.slice(SCAR_ORDER.length).includes(id)) return cut;
    const k = o.k ?? 1;
    const a = (o.a ?? 1) * Math.max(0, Math.min(1, (k - 0.8) / 0.2));
    if (a === 0) return cut;
    const P = scarPlace(t, o.slot ?? 1);
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      add(add(P.p, P.t, u(x)), P.n, u(y));
    const hairline = SHADOW_ELITES.has(id)
      ? line([at(-1.6, 2.2), at(1.6, 2.2)], STEEL.eliteGold, u(0.35), a)
      : "";
    if (id === "mirrored-stance") {
      // the same cut again, thinner, out past the target ring (r + 8 to r + 10): hers beside theirs
      const pts = [at(-3, 7.7), at(3, 7.7)];
      return char(pts, 1.8, a) + (o.lit ? line(pts, STEEL.edge, u(1.2), a) : "") + cut;
    }
    if (id === "hidden-caltrops")
      return caltrop(at(0, 5.4), 3.1, { turn: P.a - Math.PI / 2, lit: false, a }) + cut + hairline;
    if (id === "shadow-shroud") {
      const c = at(0, 5.1);
      const r = 2.7;
      return (
        disc(c[0], c[1], u(r + 1.2), SHADOW.cast, a) +
        `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(r))}" fill="none" stroke="${STEEL.enchantBrass}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(a)}"/>` +
        char([add(c, rot(P.t, -0.8), u(r + 1.3)), add(c, rot(P.t, -0.8), -u(r + 1.3))], 1.3, a) +
        cut +
        hairline
      );
    }
    // the weight: narrow where it hangs, wide and flat at the foot
    return (
      poly([at(-1.1, 1.4), at(1.1, 1.4), at(3.5, 7), at(-3.5, 7)], SHADOW.cast, a, rimmed(a)) +
      (o.lit ? line([at(-3.1, 6.7), at(3.1, 6.7)], STEEL.edge, u(1.3), a, "", "butt") : "") +
      cut
    );
  };

  /**
   * Every scar a foe wears, `ids` in slot order (`shadowScarsOf`). The
   * burden is lit when it is alone; `stance` lights the mirror.
   * @param {Pt} t @param {readonly string[]} ids @param {{ stance?: boolean, moving?: Pt, a?: number }} [o]
   */
  const shadowScars = (t, ids, o = {}) =>
    ids
      .map((id, i) =>
        shadowScar(t, id, {
          ...o,
          slot: i + 1,
          lit: id === "shadowy-burden" ? ids.length === 1 : o.stance,
        }),
      )
      .join("");

  /**
   * Hidden Caltrops' end, any end: the caltrop lets go of the cut, falls to
   * the foe's feet and splits in three, spikes steel; the cut fades. `k` 0..1.
   * @param {Pt} t @param {number} slot @param {number} k
   */
  const caltropsDrop = (t, slot, k = 0.5) => {
    const P = scarPlace(t, slot);
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const fall = Math.min(1, k * 2.5);
    const from = add(P.p, P.n, u(5.4));
    const feet = [-9, 0, 9].map(
      (x) => /** @type {Pt} */ ([t[0] + u(x), t[1] + u(BODY + 3 - Math.abs(x) * 0.3)]),
    );
    return (
      H.stepScar(t, "hidden-caltrops", { slot, a: Math.max(0.15, 1 - k) }) +
      feet
        .map((p, i) => {
          const q = /** @type {Pt} */ ([
            from[0] + (p[0] - from[0]) * fall,
            from[1] + (p[1] - from[1]) * fall,
          ]);
          return caltrop(q, 4, { turn: i * 0.9, a });
        })
        .join("")
    );
  };

  // ---- at the step's ends -------------------------------------------------------------------

  /**
   * She was healed as she landed: the two halves of her shadow sewn at the
   * seams, three steel stitches before her and three behind, along the way
   * she came. `k` 0..1 over 400 ms: sewn one by one, held, gone. @param {Pt} to @param {Pt} from
   */
  const stitches = (to, from, k = 0.5) => {
    const d = dir(from, to);
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (const end of [1, -1]) {
      const seam = (/** @type {number} */ r) => add(to, d, end * u(r));
      s += char([seam(BODY - 6), seam(BODY + 4)], 1.4, a);
      for (const [i, r] of [BODY - 4.4, BODY - 1, BODY + 2.4].entries()) {
        if (k < 0.12 * i) continue;
        const m = seam(r);
        const p = [add(add(m, side, u(3.4)), d, u(0.9)), add(add(m, side, -u(3.4)), d, -u(0.9))];
        s += line(p, SHADOW.cast, u(2.4), a) + line(p, STEEL.edge, u(1.3), a);
      }
    }
    return s;
  };

  /**
   * The parting blow: what she did where she stood before she stepped. A
   * hard ring, broken in eight, opening from her to the adjacent radius,
   * carrying `what` in its gaps: "beads", the poison, or "spikes", the
   * cripple. The adjacent area is a true circle, so
   * the ring is one. `k` 0..1 over 300 ms.
   * @param {Pt} from @param {"beads" | "spikes"} what @param {number} k @param {string} [green]
   */
  const parting = (from, what, k = 0.6, green = "#7bd88f") => {
    const r = u(BODY + (ADJACENT - BODY) * Math.min(1, k / 0.6));
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    let s = "";
    for (let i = 0; i < 8; i += 1) {
      const w = (i * Math.PI) / 4;
      /** @type {Pt[]} */
      const arc = [];
      for (let j = 0; j <= 6; j += 1) arc.push(on(from, r, w + 0.2 + (0.385 * j) / 6));
      s += char(arc, 1.5, 0.85 * a);
      const p = on(from, r, w);
      const d = /** @type {Pt} */ ([Math.cos(w), Math.sin(w)]);
      if (what === "beads") {
        s +=
          line([add(p, d, -u(6)), p], SHADOW.cast, u(1.4), 0.8 * a) +
          disc(p[0], p[1], u(2.5), SHADOW.cast, a) +
          disc(p[0], p[1], u(1.7), green, a);
      } else s += caltrop(p, 3.4, { turn: w, a });
    }
    return s;
  };

  /**
   * Beguiling Haze on the foe: the outline seen double, a charcoal arc off
   * each side of the body, steel inside, the hairline outside. They swing
   * in from 5.2 u and hold at 4. `k` 0..1 over 300 ms. @param {Pt} t
   */
  const haze = (t, k = 0.5) => {
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const out = u(5.2 - 1.2 * Math.min(1, k * 2));
    let s = "";
    for (const sx of [1, -1]) {
      const arc = (/** @type {number} */ r, /** @type {number} */ from, /** @type {number} */ to) =>
        Array.from({ length: 11 }, (_, i) => {
          const w = from + ((to - from) * i) / 10;
          return /** @type {Pt} */ ([
            t[0] + sx * (out + Math.cos(w) * u(r)),
            t[1] + Math.sin(w) * u(r),
          ]);
        });
      s +=
        char(arc(BODY, -0.95, 0.75), 2.4, a) +
        line(arc(BODY, -0.8, 0.6), STEEL.edge, u(0.7), a) +
        line(arc(BODY + 2.1, -0.5, 0.3), STEEL.eliteGold, u(0.5), a);
    }
    return s;
  };

  // ---- the powders --------------------------------------------------------------------------

  /** Where the nine caltrops lie, as a share of the radius and an angle: three near the middle, six out. */
  const SCATTER = /** @type {const} */ ([
    [0.42, 0.5],
    [0.5, 2.7],
    [0.46, 4.5],
    [0.84, 0.1],
    [0.88, 1.25],
    [0.82, 2.2],
    [0.9, 3.35],
    [0.84, 4.15],
    [0.88, 5.4],
  ]);
  /**
   * Caltrops on the ground of the area round `c`: nine, dropped outward from
   * the middle, over the thin edge of the radius. `k` 0..1 over 900 ms: down
   * by 0.15, held, off in the last fifth. Turned by `seed`.
   * @param {Pt} c @param {number} k @param {number} [seed] @param {number} [radius]
   */
  const caltrops = (c, k = 0.5, seed = 0, radius = ADJACENT) => {
    const a = k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
    const out = Math.min(1, k / 0.15);
    let s = `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(radius))}" fill="${SHADOW.cast}" fill-opacity="${f(0.22 * a)}" stroke="${STEEL.motion}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.55 * a)}"/>`;
    for (const [i, [r, w]] of SCATTER.entries())
      s += caltrop(on(c, u(radius * r * out), w + seed), 4.2, { turn: i * 1.3, a });
    return s;
  };

  /** One caltrop at a struck body's heel, the near lower side, on the ground layer: this one stepped on it. @param {Pt} t @param {number} [a] */
  const heel = (t, a = 1) => caltrop([t[0] + u(7), t[1] + u(BODY + 3)], 4.2, { turn: 0.4, a });

  /**
   * Blinding Powder thrown up in the foe's face: hard grains out of the
   * middle to the adjacent radius, thinning. `k` 0..1 over 300 ms.
   * @param {Pt} t @param {() => number} rnd @param {number} k
   */
  const burst = (t, rnd, k = 0.5) => {
    const a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
    let s = "";
    for (let i = 0; i < 30; i += 1) {
      const w = (i * Math.PI * 2) / 30 + rnd() * 0.2;
      const far = 0.35 + 0.65 * rnd();
      const r = BODY * 0.6 + (ADJACENT - BODY * 0.6) * far * Math.min(1, 0.45 + k);
      const p = on(t, u(r), w);
      const size = 2.3 - 1.1 * far;
      const d = /** @type {Pt} */ ([Math.cos(w), Math.sin(w)]);
      const n = rot(d, Math.PI / 2);
      s += poly(
        [
          add(p, d, u(size)),
          add(p, n, u(size * 0.7)),
          add(p, d, -u(size * 1.7)),
          add(p, n, -u(size * 0.7)),
        ],
        i % 3 === 0 ? STEEL.motion : SHADOW.cast,
        a,
        i % 3 === 0 ? "" : rimmed(a, 0.35),
      );
    }
    return s;
  };

  /**
   * The powder across a blinded body's eyes: one ragged grey band, charcoal-edged, at the
   * brow, inside the rim. `k` 0..1 over 500 ms, held, then gone. @param {Pt} t
   */
  const eyes = (t, k = 0.3) => {
    const a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([t[0] + u(x), t[1] + u(y)]);
    return (
      poly(
        [
          at(-13, -6.2),
          at(-7, -8.4),
          at(-2, -7.4),
          at(4, -8.8),
          at(9, -7.4),
          at(13.4, -5),
          at(10, -2.6),
          at(5, -3.4),
          at(0, -1.8),
          at(-6, -3),
          at(-11, -2),
        ],
        STEEL.motion,
        0.85 * a,
        `stroke="${SHADOW.cast}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(a)}" stroke-linejoin="round" paint-order="stroke"`,
      ) +
      [
        [-9, -10.8],
        [6.5, -11.4],
        [11.6, 0.4],
        [-3, 0.8],
      ]
        .map(([x, y]) => disc(...at(x, y), u(0.95), STEEL.motion, a))
        .join("")
    );
  };

  return {
    ...H,
    caltrop,
    shadowScar,
    shadowScars,
    caltropsDrop,
    stitches,
    parting,
    haze,
    caltrops,
    heel,
    burst,
    eyes,
  };
}
