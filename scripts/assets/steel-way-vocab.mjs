// Steel way vocabulary for the Shadow Arts board J study (#6011, epic
// #5273): the five stances and the seven enchantments an Assassin wears.
// Stacks on the shadow vocabulary (I: the stitches, the burst, the smear)
// and through it on H, G, E, D and A; the band's marks are the Warrior's
// (`steelStanceVocab`). Nothing is copied.
//
// - the stances wear the Warrior's marks with their own shadow behind them,
//   and behind a stride A's shadow drawn out in lines while she runs. What
//   Shadow Arts adds to the band is charcoal:
//     the flanks    two charcoal plates, half damage; with grains, the powder
//     the tie       H's cut, small, behind the stride: she will go back
//     the smear     I's grey smear under the teeth: the Blind cannot block
// - the shade, the worn mark of the six plain enchantments: a charcoal lens,
//   grey-rimmed, up her left side where E's hones go up her right. The sign
//   on it is steel and says what it does.
// - the form, Shadow Form's: an eight-bladed star of shadow on the ground.
// - the parted mark: a mark her own act ended is cut in two.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelShadowVocab } from "./steel-shadow-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"dash" | "dark-escape" | "shadow-of-haste" | "unseen-fury" | "smoke-powder-defense"} ShadowStance */

/** The six plain enchantments in place order: those with a beat to show, then the silent ones. */
export const SHADOW_WAYS = /** @type {const} */ ([
  "shadow-refuge",
  "shroud-of-distress",
  "way-of-the-lotus",
  "feigned-neutrality",
  "way-of-the-fox",
  "way-of-perfection",
]);

/** How many shades one body shows; two while G's haste has the third place. */
export const SHADES_MOST = 3;

/** Which shades a body shows, in place order. @param {readonly string[]} worn */
export const shadesOf = (worn) =>
  SHADOW_WAYS.filter((id) => worn.includes(id)).slice(
    0,
    SHADES_MOST - (worn.includes("siphon-speed") ? 1 : 0),
  );

let clips = 0;

/** @param {number} S px per unit */
export function steelWayVocab(S) {
  const I = steelShadowVocab(S);
  const W = steelStanceVocab(S);
  const { u, BODY, STEEL, SHADOW, rot, add, on, star } = I;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const rimmed = (a = 1, w = 0.5) =>
    `stroke="${STEEL.motion}" stroke-width="${f(u(2 * w))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round" paint-order="stroke"`;
  /** @param {Pt} c @param {number} r @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 12) =>
    Array.from({ length: n + 1 }, (_, i) => on(c, u(r), a0 + ((a1 - a0) * i) / n));

  // ---- the stances --------------------------------------------------------------------------

  /** A mark's own shape in one colour. @param {string} mark @param {string} fill */
  const flat = (mark, fill) => mark.replace(/#[0-9a-f]{6}/gi, fill);
  /** A mark's shadow, `back` u behind it: charcoal, the grey rim past it. @param {string} mark @param {Pt} v */
  const behind = (mark, v, back = 1.2) =>
    [
      [back + 0.8, STEEL.motion],
      [back, SHADOW.cast],
    ]
      .map(([d, fill]) => {
        const m = add([0, 0], v, -u(Number(d)));
        return `<g transform="translate(${f(m[0])} ${f(m[1])})">${flat(mark, String(fill))}</g>`;
      })
      .join("");

  /** Her shadow drawn out behind a stride: `n` charcoal lines, `len` u, between the renderer's streaks. @param {Pt} c @param {Pt} v */
  const trail = (c, v, /** @type {number} */ n, /** @type {number} */ len) => {
    const p = rot(v, Math.PI / 2);
    let s = "";
    for (let i = 0; i < n; i += 1) {
      const side = i - (n - 1) / 2;
      const from = add(add(c, p, u(side * 6.4)), v, -u(BODY + 1 - Math.abs(side) * 2));
      const to = add(from, v, -u(len - Math.abs(side) * 3));
      s += line([from, to], STEEL.motion, u(3), 0.8) + line([from, to], SHADOW.cast, u(2), 1);
    }
    return s;
  };

  /** Two charcoal plates on the band at her flanks: half damage. `grains` is the powder waiting on them. @param {Pt} c @param {Pt} v */
  const flanks = (c, v, grains = false) => {
    let s = "";
    for (const side of [-1, 1]) {
      const m = ang(v) + (side * Math.PI) / 2;
      const outer = grains ? BODY + 5 : BODY + 4.4;
      s += poly(
        [...arc(c, BODY - 0.2, m - 0.52, m + 0.52), ...arc(c, outer, m + 0.44, m - 0.44)],
        SHADOW.cast,
        1,
        rimmed(1, 0.6),
      );
      if (grains)
        for (const [w, r] of /** @type {Pt[]} */ ([
          [-0.3, 1.4],
          [-0.08, 3.4],
          [0.14, 1.5],
          [0.34, 3.2],
        ])) {
          const p = on(c, u(BODY + r), m + w);
          s += disc(p[0], p[1], u(1.1), STEEL.motion, 1);
        }
      else s += line(arc(c, BODY + 3.4, m - 0.36, m + 0.36), STEEL.steel, u(0.8), 1);
    }
    return s;
  };

  /** H's cut in small, behind the stride: the shadow she will go back to. @param {Pt} c @param {Pt} v */
  const tie = (c, v, moving = true) => {
    const m = add(c, v, -u(BODY + (moving ? 18 : 9.5)));
    const p = rot(v, Math.PI / 2);
    let s = "";
    for (const side of [1, -1]) {
      const h = add(m, p, u(side * 0.9));
      const half = Array.from({ length: 9 }, (_, i) => {
        const w = (Math.PI * i) / 8;
        return add(add(h, v, u(4.4 * Math.cos(w))), p, u(side * 4.4 * Math.sin(w)));
      });
      s += poly(half, SHADOW.cast, 1, rimmed()) + line([half[0], half[8]], STEEL.edge, u(0.9), 1);
    }
    return s;
  };

  /** The powder's grey across the band's front, under the teeth: the eyes that cannot see them. @param {Pt} c @param {Pt} v */
  const smear = (c, v) => {
    const m = ang(v) - 0.3;
    const out = [2.2, 3.6, 2.6, 4.2, 3, 4, 2.4].map((r, i) =>
      on(c, u(BODY + r), m + 0.78 - i * 0.26),
    );
    return poly(
      [...arc(c, BODY - 0.4, m - 0.86, m + 0.86), ...out],
      STEEL.motion,
      0.95,
      `stroke="${SHADOW.cast}" stroke-width="${f(u(1.6))}" stroke-linejoin="round" paint-order="stroke"`,
    );
  };

  /**
   * The mark of one of the five on the renderer's band, which is not in it.
   * `v` is the way she runs, or faces while she stands.
   * @param {Pt} c @param {Pt} v @param {ShadowStance} id @param {boolean} [moving]
   */
  const stanceMark = (c, v, id, moving = true) => {
    if (id === "smoke-powder-defense") return flanks(c, v, true);
    if (id === "unseen-fury") {
      const teeth = W.teeth(c, v);
      return smear(c, v) + behind(teeth, v) + teeth;
    }
    const spurs = W.stride(c, v, { moving });
    const [n, len] = /** @type {Record<typeof id, Pt>} */ ({
      dash: [4, 27],
      "dark-escape": [2, 18],
      "shadow-of-haste": [2, 14],
    })[id];
    return (
      (moving ? trail(c, v, n, len) : "") +
      (id === "shadow-of-haste" ? tie(c, v, moving) : "") +
      behind(spurs, v) +
      spurs +
      (id === "dark-escape" ? flanks(c, v) : "")
    );
  };

  // ---- the parted mark ----------------------------------------------------------------------

  /**
   * A mark her own act ended: cut through `m` along `d`, the halves slipping
   * apart, steel on the cut for `r` u either way. `k` 0..1 over 250 ms.
   * @param {string} mark @param {Pt} m @param {Pt} d @param {number} r @param {number} k
   */
  const parted = (mark, m, d, r, k) => {
    const a = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
    const side = rot(d, Math.PI / 2);
    const far = 60;
    let s = "";
    for (const w of [1, -1]) {
      clips += 1;
      const id = `part${String(clips)}`;
      const e1 = add(m, d, u(far));
      const e2 = add(m, d, -u(far));
      const box = [e1, e2, add(e2, side, w * u(far)), add(e1, side, w * u(far))];
      const slip = add(add([0, 0], side, w * u(0.8 + 2.6 * k)), d, w * u(2.4 * k));
      s +=
        `<clipPath id="${id}"><polygon points="${box.map((p) => p.map(f).join(",")).join(" ")}"/></clipPath>` +
        `<g transform="translate(${f(slip[0])} ${f(slip[1])})" opacity="${f(a)}"><g clip-path="url(#${id})">${mark}</g></g>`;
    }
    return s + line([add(m, d, u(r)), add(m, d, -u(r))], STEEL.edge, u(1.1), a);
  };

  /** Where a stance's mark is cut: across the band, on the side the mark sits. @param {Pt} c @param {Pt} v @param {ShadowStance} id @param {number} k */
  const stanceParted = (c, v, id, k) => {
    const mark = stanceMark(c, v, id, false);
    if (id === "dark-escape" || id === "smoke-powder-defense") {
      // each plate is cut along the way out, and the spur with them
      const p = rot(v, Math.PI / 2);
      return [1, -1]
        .map((w) => {
          clips += 1;
          const cid = `flank${String(clips)}`;
          const far = u(60);
          const q = [
            add(c, v, far),
            add(c, v, -far),
            add(add(c, v, -far), p, w * far),
            add(add(c, v, far), p, w * far),
          ];
          const half = `<clipPath id="${cid}"><polygon points="${q.map((e) => e.map(f).join(",")).join(" ")}"/></clipPath><g clip-path="url(#${cid})">${mark}</g>`;
          return parted(half, add(c, p, w * u(BODY + 2.4)), p, 4, k);
        })
        .join("");
    }
    const at = add(c, v, u(id === "unseen-fury" ? BODY + 3 : -(BODY + 4)));
    return parted(mark, at, v, 6, k);
  };

  // ---- the shade ----------------------------------------------------------------------------

  /** The first shade's place left of the bottom, past D's eye; each next 0.5 rad further up. */
  const SHADE_AT = Math.PI / 2 + 1.15;
  const SHADE_STEP = 0.5;
  /** How far off the rim its middle sits, u, as the hone; its half length and half width. */
  const SHADE_OUT = 4.6;
  const SHADE_HALF = 4.4;
  const SHADE_W = 2.5;

  /** Place `i` of a body at `c`: the middle, the tangent up her side, the outward normal. @param {Pt} c */
  const shadePlace = (c, i = 0) => {
    const a = SHADE_AT + i * SHADE_STEP;
    const n = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return { p: on(c, u(BODY + SHADE_OUT), a), t: rot(n, Math.PI / 2), n, a };
  };

  /**
   * The shade of one of the six at place `i`: the lens and its sign. `live`
   * lights Shroud of Distress' edge; `flare` 0..1 is its block, 300 ms;
   * `k` 0..1 draws the lens out at the cast's end.
   * @param {Pt} c @param {string} id
   * @param {{ i?: number, live?: boolean, flare?: number, k?: number, a?: number }} [o]
   */
  const shade = (c, id, o = {}) => {
    const { p, t, n } = shadePlace(c, o.i ?? 0);
    const k = o.k ?? 1;
    const a = o.a ?? 1;
    const at = (/** @type {number} */ x, /** @type {number} */ y) => add(add(p, t, u(x)), n, u(y));
    /** @type {Pt[]} */
    const lens = [];
    for (let i = 0; i <= 20; i += 1) {
      const w = (Math.PI * 2 * i) / 20;
      const s1 = Math.sin(w);
      lens.push(at(Math.cos(w) * SHADE_HALF * k, Math.sign(s1) * Math.abs(s1) ** 1.3 * SHADE_W));
    }
    let s = "";
    if (o.flare !== undefined)
      s += line(
        [at(-SHADE_HALF, 1), at(SHADE_HALF, 1)],
        STEEL.edge,
        u(8),
        0.5 * (1 - o.flare * 0.6),
      );
    s += poly(lens, SHADOW.cast, 1, rimmed(1, 0.6));
    if (k < 1) return `<g opacity="${f(a)}">${s}</g>`;
    const steel = (/** @type {Pt[]} */ pts, w = 1.1) => line(pts, STEEL.edge, u(w), 1);
    if (id === "shadow-refuge")
      for (const x of [-1.7, 1.7]) s += steel([at(x - 0.5, -2.7), at(x + 0.5, 2.7)]);
    if (id === "feigned-neutrality") {
      for (const x of [-1.7, 1.7]) s += steel([at(x - 0.4, -2.9), at(x + 0.2, 1)]);
      // the lid: iron over the shade's outer side
      const lid = [at(-4.6, 1.6), at(-2, 3.6), at(2, 3.6), at(4.6, 1.6)];
      s += line(lid, STEEL.iron, u(2.8), 1) + line(lid, STEEL.steel, u(1.3), 1);
    }
    if (id === "way-of-perfection") s += star(at(0, 0), u(4), STEEL.edge, 1);
    if (id === "way-of-the-fox") {
      const pts = [at(-1.7, -2.4), at(0, 6.4), at(1.7, -2.4)];
      s += poly(
        pts,
        STEEL.edge,
        1,
        `stroke="${SHADOW.cast}" stroke-width="${f(u(1.4))}" stroke-linejoin="round" paint-order="stroke"`,
      );
    }
    if (id === "way-of-the-lotus") {
      for (const x of [-1, 1]) s += steel([at(x * 2.4, -1.9), at(x * 3.6, 2.4)], 1.2);
      const b = at(0, 0.3);
      s += disc(b[0], b[1], u(1.5), STEEL.energy, 1);
    }
    if (id === "shroud-of-distress" && (o.live || o.flare !== undefined)) {
      const edge = [at(-3.9, 1.2), at(-2, 2.6), at(2, 2.6), at(3.9, 1.2)];
      s += line(edge, o.flare === undefined ? STEEL.edge : STEEL.spark, u(1.6), 1);
    }
    return a === 1 ? s : `<g opacity="${f(a)}">${s}</g>`;
  };

  /** Every shade a body wears, in place order. @param {Pt} c @param {readonly string[]} worn @param {{ live?: boolean, flare?: number }} [o] */
  const shades = (c, worn, o = {}) =>
    shadesOf(worn)
      .map((id, i) =>
        shade(c, id, { i, live: o.live, flare: id === "shroud-of-distress" ? o.flare : undefined }),
      )
      .join("");

  /** A shade her own act ended, cut across. @param {Pt} c @param {string} id @param {number} k */
  const shadeParted = (c, id, k, i = 0) => {
    const P = shadePlace(c, i);
    return parted(shade(c, id, { i }), P.p, P.n, 4.4, k);
  };

  // ---- the form -----------------------------------------------------------------------------

  const BLADES = 8;
  /** The star's tips and valleys off the rim, u. */
  const FORM_TIP = 12;
  const FORM_VALLEY = 4.5;

  /**
   * Shadow Form on the ground under her. `lit` is how many blades have their
   * edge lit: eight for a refused spell, four for a miss. `k` 0..1 how far it
   * is out. `hollow` leaves the body's own disc free: the end is painted over
   * the body, not under it.
   * @param {Pt} c @param {{ lit?: number, k?: number, a?: number, hollow?: boolean }} [o]
   */
  const form = (c, o = {}) => {
    const k = o.k ?? 1;
    const a = o.a ?? 1;
    const lit = o.lit ?? 0;
    const R = (/** @type {number} */ out) => u(BODY + out * k);
    const at = (/** @type {number} */ i, /** @type {number} */ out) =>
      on(c, R(out), Math.PI / 8 + (i * Math.PI) / BLADES);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i < 2 * BLADES; i += 1) pts.push(at(i, i % 2 === 0 ? FORM_TIP : FORM_VALLEY));
    const path = `M${pts.map((p) => p.map(f).join(" ")).join("L")}Z`;
    const r = u(BODY + 0.5);
    const hole = o.hollow
      ? `M${f(c[0] - r)} ${f(c[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`
      : "";
    let s =
      `<path d="${path}" fill="none" stroke="${STEEL.motion}" stroke-width="${f(u(1.6))}" stroke-opacity="0.9" stroke-linejoin="round"/>` +
      `<path d="${path}${hole}" fill="${SHADOW.cast}" fill-rule="evenodd"/>`;
    // the elite hairline, just inside the outline
    const inner = pts.map((_, i) => at(i, i % 2 === 0 ? FORM_TIP - 3 : FORM_VALLEY - 1.4));
    s += line([...inner, inner[0]], STEEL.eliteGold, u(0.6), 1);
    for (let i = 0; i < 2 * BLADES; i += 2) {
      if (lit === 0 || (lit === 4 && i % 4 !== 0)) continue;
      const edge = [at(i - 1, FORM_VALLEY), at(i, FORM_TIP), at(i + 1, FORM_VALLEY)];
      s += line(edge, STEEL.edge, u(3.4), 0.35) + line(edge, STEEL.spark, u(1.5), 1);
    }
    return a === 1 ? s : `<g opacity="${f(a)}">${s}</g>`;
  };

  /**
   * Shadow Form gone: the star draws in to her rim and H's cut crosses her,
   * red in it when it cost her Health. `k` 0..1 over 400 ms.
   * @param {Pt} c @param {number} k @param {boolean} lost
   */
  const formEnd = (c, k, lost) => {
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const d = rot([1, 0], -0.7);
    const seam = [add(c, d, u(BODY + 3)), add(c, d, -u(BODY + 3))];
    return (
      (k < 0.5 ? form(c, { k: 1 - k / 0.5, hollow: true }) : "") +
      line(seam, STEEL.motion, u(lost ? 5 : 4), 0.9 * a) +
      line(seam, SHADOW.cast, u(lost ? 4 : 3), a) +
      line(seam, lost ? STEEL.wound : STEEL.edge, u(lost ? 2.2 : 1), a)
    );
  };

  return {
    ...I,
    stanceBand: W.band,
    streaks: W.streaks,
    stride: W.stride,
    teeth: W.teeth,
    plate: W.plate,
    stanceSpend: W.spend,
    stanceMark,
    stanceParted,
    tie,
    shadePlace,
    shade,
    shades,
    shadeParted,
    form,
    formEnd,
  };
}
