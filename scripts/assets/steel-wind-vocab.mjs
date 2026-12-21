// The Ranger's wind and body-ritual vocabulary: board K of the Ranger slice
// of #5273 (Winnowing, Quickening Zephyr, Roaring Winds, Favorable Winds,
// Infuriating Heat, Famine and Pestilence). It stacks on board J's ground
// ritual kit (`steel-ritual-vocab.mjs`), and through it on boards A to I,
// down to `steel-study-vocab.mjs`. Board L stacks on this one.
//
// The one idea the seven share: THE RANGER PLANTS A STAG, AND THE AIR ROUND
// IT TURNS. Everything of board J is kept whole: the renderer's stag, the
// planting, the arrival, the two ends, the token on the halo's ink disc. A
// board K patch is what the wind or the blight leaves on the ground, in J's
// grammar (14 to 18 u, flat, lit from the north-west with a south-east
// shadow, still, a gold rim on the two elites only), and each one is ONE
// BOLD SILHOUETTE that reads at 1 px/u, never fine marks:
//   - the CHAFF, a straw swath combed in one straight band: Winnowing;
//   - the CURL, one leaf-green comma curling in: Quickening Zephyr;
//   - the FAN, grass laid flat in a wedge opening east: Roaring Winds;
//   - the CHEVRON, dust driven into one point east: Favorable Winds;
//   - the BAKED CLAY, a jagged terracotta tile split by a red Y, gold rim:
//     Infuriating Heat, the elite;
//   - the BITTEN EARTH, a grey disc with a bite out of its east side, gold
//     rim: Famine, the elite;
//   - the BLIGHT, a lobed mustard blot with three violet blotches:
//     Pestilence.
// They join J's `PATCH`, `PATCH_R` and token tables, keyed on the body's
// `creatureSkillId`, so J's arrival, ends and planting draw them unchanged.
// The two payoffs, at the hit only:
//   - Famine's BITE: two grey jaws closing at the bearer's feet on the
//     `damage` hit under ranger.famine;
//   - Pestilence's CATCH: a mustard ring closing on the catcher's rim with
//     three violet blotches, on each hit with `applied` under
//     ranger.pestilence; never from the corpse, which is not in the message.
// Everything is in game units through `u`, so one kit draws every zoom.

import { steelRitualVocab } from "./steel-ritual-vocab.mjs";
import { f } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelWindVocab = (S) => {
  const R = steelRitualVocab(S);
  const { u, BODY, TAU, RITUAL, add, on, ell, ring, poly, polygon, dot, litRim } = R;

  /** Board K's palette: one earth or air per patch, the gold and ink are J's. */
  const WIND = {
    // Winnowing: chaff and husk
    chaff: "#d6c79e",
    chaffLit: "#f2e9cc",
    husk: "#6b5232",
    // Quickening Zephyr: a young leaf
    leaf: "#86cf9c",
    leafLit: "#c9f2d4",
    leafDark: "#2c6146",
    // Roaring Winds: grass laid flat
    grass: "#9aa64c",
    grassLit: "#cbd47e",
    grassDark: "#465020",
    // Favorable Winds: driven dust
    dust: "#bdb2a0",
    dustLit: "#e4dccd",
    dustDark: "#5e5649",
    // Infuriating Heat: baked clay, red heat in the cracks
    clay: "#b5603a",
    clayLit: "#de9268",
    clayDark: "#4e2214",
    heat: "#ff4a2a",
    // Famine: bare grey earth
    bare: "#8b8780",
    bareLit: "#b9b5ad",
    bareDark: "#36332e",
    // Pestilence: the blight
    blight: "#8f8a34",
    blightLit: "#bdb75c",
    blightDark: "#403d14",
    sick: "#5a2f56",
    elite: RITUAL.elite,
    ink: RITUAL.ink,
  };
  /** The ground squash every patch shares with J's: across 1, down 0.74. */
  const SQ = 0.74;

  /** A local point (x across, y down, in u, before the squash) about `p`. @param {Pt} p @param {number} x @param {number} y */
  const at = (p, x, y, k = 1) => /** @type {Pt} */ ([p[0] + u(x * k), p[1] + u(y * k * SQ)]);
  /** A closed smooth-ish outline through `pts`, filled and edged. @param {Pt[]} pts @param {string} fill @param {string} dark */
  const blot = (pts, fill, dark, a = 1, w = 0.8) => polygon(pts, fill, dark, u(w), a);
  /**
   * The short south-east shadow of an outline: the same shape, moved 1.4 u
   * down-right, in J's shadow alpha, so a hooked or pointed patch casts a
   * hooked or pointed shadow, not an oval. @param {Pt[]} pts
   */
  const castShadow = (pts, a = 1) =>
    polygon(
      pts.map((q) => add(q, [0.6, 0.8], u(1.4))),
      R.TRAP.shadow,
      "none",
      0,
      0.35 * a,
    );
  /** The elite's gold rim along an outline. @param {Pt[]} pts */
  const goldRim = (pts, a = 1) => poly(pts, WIND.elite, u(1), 0.95 * a, true);
  /** A lit north-west edge along the outline points whose outward normal faces the light. @param {Pt[]} pts @param {Pt} p @param {string} lit */
  const litEdge = (pts, p, lit, a = 1, w = 1.1) => {
    let s = "";
    for (let i = 0; i < pts.length; i++) {
      const q0 = pts[i],
        q1 = pts[(i + 1) % pts.length];
      const mx = (q0[0] + q1[0]) / 2 - p[0],
        my = (q0[1] + q1[1]) / 2 - p[1];
      const n = Math.hypot(mx, my) || 1;
      if ((mx / n) * -0.6 + (my / n) * -0.8 > 0.35) s += poly([q0, q1], lit, u(w), 0.85 * a);
    }
    return s;
  };

  // ---- the land patches ----------------------------------------------------------

  /**
   * Winnowing: the chaff. A straight swath of straw, 17 by 5 u, rounded at
   * both ends and lying a little off east-west, combed along its length by
   * two dark grooves. One bar: nothing else on the board is straight.
   * @param {Pt} p
   */
  const chaff = (p, a = 1, k = 1) => {
    const L = 8.5,
      Wd = 3.1,
      tilt = -0.12;
    const c = Math.cos(tilt),
      sn = Math.sin(tilt);
    const loc = (/** @type {number} */ x, /** @type {number} */ y) =>
      at(p, x * c - y * sn, x * sn + y * c, k);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 8; i++) {
      const t = -Math.PI / 2 + (i / 8) * Math.PI;
      pts.push(loc(L - Wd + Math.cos(t) * Wd, Math.sin(t) * Wd));
    }
    for (let i = 0; i <= 8; i++) {
      const t = Math.PI / 2 + (i / 8) * Math.PI;
      pts.push(loc(-L + Wd + Math.cos(t) * Wd, Math.sin(t) * Wd));
    }
    let s = castShadow(pts, a);
    s += blot(pts, WIND.chaff, WIND.husk, a, 0.9);
    s += litEdge(pts, p, WIND.chaffLit, a);
    for (const y of [-1.05, 1.05])
      s += poly([loc(-L + 2.2, y), loc(L - 2.2, y)], WIND.husk, u(0.9), 0.9 * a);
    return s;
  };

  /**
   * Quickening Zephyr: the curl. One leaf-green comma, fat at its outer end
   * and narrowing as it curls in one and a quarter turns. 15 u. The only
   * round-and-hooked thing on the board.
   * @param {Pt} p
   */
  const curl = (p, a = 1, k = 1) => {
    const n = 28;
    const outer = /** @type {Pt[]} */ ([]),
      inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const s0 = i / n;
      const t = 0.5 + s0 * TAU * 1.25;
      const r = 7.4 * (1 - s0 * 0.78);
      const w = 3.4 * (1 - s0 * 0.85) * (i === 0 ? 0.6 : 1);
      outer.push(at(p, Math.cos(t) * (r + w / 2), Math.sin(t) * (r + w / 2), k));
      inner.push(at(p, Math.cos(t) * (r - w / 2), Math.sin(t) * (r - w / 2), k));
    }
    const rib = outer
      .slice(0, 9)
      .map((q, i) => /** @type {Pt} */ ([(q[0] + inner[i][0]) / 2, (q[1] + inner[i][1]) / 2]));
    const pts = [...outer, ...[...inner].reverse()];
    let s = castShadow(pts, a);
    s += blot(pts, WIND.leaf, WIND.leafDark, a, 0.9);
    s += litEdge(outer, p, WIND.leafLit, a, 1.2);
    // the leaf's midrib down the fat end
    s += poly(rib, WIND.leafDark, u(0.7), 0.8 * a);
    return s;
  };

  /**
   * Roaring Winds: the fan. Grass laid flat in a wedge from a point on the
   * west, opening east through 100 degrees, its far edge five tufts, four
   * dark blades along it. 18 by 13 u. A wedge: the wind came from one side.
   * @param {Pt} p
   */
  const fan = (p, a = 1, k = 1) => {
    const apex = /** @type {[number, number]} */ ([-7, 0]);
    const Rr = 15.5,
      half = 0.9;
    const pts = /** @type {Pt[]} */ ([at(p, apex[0], apex[1], k)]);
    const tufts = 5;
    for (let i = 0; i <= tufts * 2; i++) {
      const t = -half + (i / (tufts * 2)) * half * 2;
      const rr = Rr * (i % 2 ? 0.88 : 1);
      pts.push(at(p, apex[0] + Math.cos(t) * rr, apex[1] + Math.sin(t) * rr, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, WIND.grass, WIND.grassDark, a, 0.9);
    s += litEdge(pts, at(p, 0, 0, k), WIND.grassLit, a, 1.2);
    for (let i = 0; i < 4; i++) {
      const t = -half + ((i + 0.5) / 4) * half * 2;
      s += poly(
        [
          at(p, apex[0] + Math.cos(t) * 3.5, apex[1] + Math.sin(t) * 3.5, k),
          at(p, apex[0] + Math.cos(t) * 12.6, apex[1] + Math.sin(t) * 12.6, k),
        ],
        WIND.grassDark,
        u(1),
        0.85 * a,
      );
    }
    return s;
  };

  /**
   * Favorable Winds: the chevron. Dust driven into one point, a broad ">"
   * pointing east, 16 by 13 u, a lit streak down its north arm. One way,
   * always east on the floor: nothing in the frame gives the wind a
   * heading, so the decal never turns.
   * @param {Pt} p
   */
  const chevron = (p, a = 1, k = 1) => {
    const pts = [
      at(p, 8, 0, k),
      at(p, -2.6, -8.4, k),
      at(p, -7.6, -8.4, k),
      at(p, 1.6, 0, k),
      at(p, -7.6, 8.4, k),
      at(p, -2.6, 8.4, k),
    ];
    let s = castShadow(pts, a);
    s += blot(pts, WIND.dust, WIND.dustDark, a, 0.9);
    s += poly([at(p, -4.6, -7.4, k), at(p, 4.4, -0.6, k)], WIND.dustLit, u(1.1), 0.85 * a);
    s += poly([at(p, -4.8, 7, k), at(p, 3, 1.4, k)], WIND.dustDark, u(0.8), 0.7 * a);
    return s;
  };

  /**
   * Infuriating Heat, the elite: the baked clay. A jagged seven-sided tile
   * of terracotta split into three by a broad dark Y, red heat glowing in
   * its seams, a gold rim along the jagged edge. 16 u. Light clay with dark
   * seams: the inverse of J's embers, bright dots on dark ash.
   * @param {Pt} p
   */
  const bakedClay = (p, a = 1, k = 1) => {
    const jag = [1, 0.84, 0.98, 0.86, 1.02, 0.82, 0.95];
    const pts = jag.map((m, i) => {
      const t = (i / 7) * TAU + 0.25;
      return at(p, Math.cos(t) * 8 * m, Math.sin(t) * 8 * m, k);
    });
    let s = castShadow(pts, a);
    s += blot(pts, WIND.clay, WIND.clayDark, a, 0.8);
    s += litEdge(pts, p, WIND.clayLit, a, 1.3);
    const o = at(p, 0.6, -0.4, k);
    for (const t of [-1.75, 0.45, 2.55]) {
      const mid = at(p, 0.6 + Math.cos(t + 0.2) * 3.8, -0.4 + Math.sin(t + 0.2) * 3.8, k);
      const end = at(p, 0.6 + Math.cos(t) * 8.2, -0.4 + Math.sin(t) * 8.2, k);
      s += poly([o, mid, end], WIND.clayDark, u(1.9), a);
      s += poly([o, mid, end], WIND.heat, u(0.7), 0.95 * a);
    }
    s += goldRim(pts, a);
    return s;
  };

  /**
   * Famine, the elite: the bitten earth. A disc of bare grey earth with a
   * bite taken out of its east side, its edge tooth-marked, and one withered
   * stalk lying flat across it; the gold rim follows the bitten edge. 16 u.
   * The bite is the silhouette, and the payoff's word.
   * @param {Pt} p
   */
  const bittenEarth = (p, a = 1, k = 1) => {
    const pts = /** @type {Pt[]} */ ([]);
    // the disc from the bite's south corner round the west to its north corner
    for (let i = 0; i <= 24; i++) {
      const t = 0.55 + (i / 24) * (TAU - 1.1);
      pts.push(at(p, Math.cos(t) * 8, Math.sin(t) * 8, k));
    }
    // the bite: one round mouthful out of the east side, its edge marked
    // by four tooth scallops
    for (let i = 0; i <= 24; i++) {
      const t = -2.16 - (i / 24) * (TAU - 4.32);
      const r = 5 - 0.45 * Math.abs(Math.sin(((i / 24) * 4 + 0.5) * Math.PI));
      pts.push(at(p, 9.6 + Math.cos(t) * r, Math.sin(t) * r, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, WIND.bare, WIND.bareDark, a, 0.8);
    s += litEdge(pts, p, WIND.bareLit, a, 1.2);
    // one withered stalk lying flat, its head bowed
    const b0 = at(p, -5.6, 2.8, k),
      b1 = at(p, -2.6, -2.6, k),
      b2 = at(p, 0.2, -1.4, k);
    s += poly([b0, b1, b2], WIND.bareDark, u(1.6), a);
    s += poly([b0, b1], WIND.bareLit, u(0.6), 0.8 * a);
    s += goldRim(pts, a);
    return s;
  };

  /**
   * Pestilence: the blight. A lobed mustard blot, five round lobes, three
   * dark violet blotches sunk in it. 16 u. Soft and lobed where the mud is
   * a plain oval and H's gas a puff in the air; violet nowhere else.
   * @param {Pt} p
   */
  const blight = (p, a = 1, k = 1) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * TAU;
      const r = 6.6 + 1.5 * Math.cos(t * 5 + 0.7);
      pts.push(at(p, Math.cos(t) * r, Math.sin(t) * r, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, WIND.blight, WIND.blightDark, a, 0.8);
    s += litEdge(pts, p, WIND.blightLit, a, 1.2);
    for (const [x, y, r] of /** @type {[number, number, number][]} */ ([
      [-2.6, -1.2, 2.1],
      [2.8, -0.4, 1.7],
      [0, 3, 1.5],
    ])) {
      const q = at(p, x, y, k);
      s += ell(q, u(r * k), u(r * k * SQ), WIND.sick, 0.95 * a);
    }
    return s;
  };

  /** Board K's seven, keyed on `creatureSkillId` (without the profession). @type {Record<string, (p: Pt, a?: number, k?: number) => string>} */
  const PATCH_K = {
    winnowing: chaff,
    "quickening-zephyr": curl,
    "roaring-winds": fan,
    "favorable-winds": chevron,
    "infuriating-heat": bakedClay,
    famine: bittenEarth,
    pestilence: blight,
  };
  // J's tables are this instance's own objects: adding to them lets J's
  // `patch`, `arrival` and `ending` draw a board K patch with no copy.
  Object.assign(R.PATCH, PATCH_K);
  Object.assign(R.PATCH_R, {
    winnowing: 8.5,
    "quickening-zephyr": 7.6,
    "roaring-winds": 8.5,
    "favorable-winds": 8,
    "infuriating-heat": 8,
    famine: 8,
    pestilence: 8.1,
  });

  // ---- the token in the halo ---------------------------------------------------

  /**
   * The ritual's token: J's for J's ten, board K's seven in small on the
   * same ink disc, the same silhouettes as the patches.
   * @param {string} id @param {Pt} h the halo centre
   */
  const token = (id, h, a = 1) => {
    if (!(id in PATCH_K)) return R.token(id, h, a);
    const r = u(2.9);
    const q = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([h[0] + r * x, h[1] + r * y]);
    let s = dot(h, u(3.6), RITUAL.ink, 0.8 * a);
    switch (id) {
      case "winnowing":
        s += poly([q(-0.85, 0.12), q(0.85, -0.12)], WIND.chaff, u(2), a);
        s += poly([q(-0.6, 0.09), q(0.6, -0.09)], WIND.husk, u(0.5), a);
        break;
      case "quickening-zephyr": {
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i <= 16; i++) {
          const t = 0.5 + (i / 16) * TAU * 1.1;
          const rr = 0.95 * (1 - (i / 16) * 0.75);
          pts.push(q(Math.cos(t) * rr, Math.sin(t) * rr));
        }
        s += poly(pts, WIND.leaf, u(1.1), a);
        break;
      }
      case "roaring-winds":
        s += polygon(
          [q(-0.9, 0), q(0.75, -0.72), q(0.95, 0), q(0.75, 0.72)],
          WIND.grass,
          WIND.grassDark,
          u(0.4),
          a,
        );
        break;
      case "favorable-winds":
        s += polygon(
          [q(0.95, 0), q(-0.3, -0.9), q(-0.8, -0.9), q(0.25, 0), q(-0.8, 0.9), q(-0.3, 0.9)],
          WIND.dust,
          WIND.dustDark,
          u(0.4),
          a,
        );
        break;
      case "infuriating-heat":
        s += dot(h, r, WIND.clay, a);
        for (const t of [-1.75, 0.45, 2.55]) s += poly([h, on(h, r, t)], WIND.heat, u(0.6), a);
        s += ring(h, r, WIND.elite, u(0.5), a);
        break;
      case "famine":
        s += `<path d="M ${f(q(0.62, -0.78)[0])} ${f(q(0.62, -0.78)[1])} A ${f(r)} ${f(r)} 0 1 0 ${f(q(0.62, 0.78)[0])} ${f(q(0.62, 0.78)[1])} A ${f(r * 0.5)} ${f(r * 0.5)} 0 0 1 ${f(q(0.62, -0.78)[0])} ${f(q(0.62, -0.78)[1])} Z" fill="${WIND.bare}" fill-opacity="${f(a)}" stroke="${WIND.elite}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(a)}"/>`;
        break;
      case "pestilence": {
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i < 20; i++) {
          const t = (i / 20) * TAU;
          const rr = 0.78 + 0.2 * Math.cos(t * 5 + 0.7);
          pts.push(q(Math.cos(t) * rr, Math.sin(t) * rr));
        }
        s += polygon(pts, WIND.blight, WIND.blightDark, u(0.3), a);
        s += dot(q(-0.25, -0.1), r * 0.3, WIND.sick, a);
        s += dot(q(0.35, 0.25), r * 0.22, WIND.sick, a);
        break;
      }
      default:
        break;
    }
    return s;
  };

  /** The planting's air part, J's, with board K's tokens. @param {string} id @param {Pt} c @param {Pt} t @param {number} k */
  const plantingHand = (id, c, t, k, a = 1) => {
    const h = R.lowHand(c, t, k);
    return dot(h, u(2.2), RITUAL.goldLight, 0.9 * a) + token(id, add(h, [0, -1], u(4.2)), a);
  };

  /** The colour of the bits a killed board K patch throws. @type {Record<string, string>} */
  const BITS = {
    winnowing: WIND.chaff,
    "quickening-zephyr": WIND.leaf,
    "roaring-winds": WIND.grass,
    "favorable-winds": WIND.dust,
    "infuriating-heat": WIND.clay,
    famine: WIND.bare,
    pestilence: WIND.blight,
  };
  /**
   * J's killed end, 500 ms, with board K's bits in each patch's own colour.
   * @param {string} id @param {Pt} b @param {number} k
   */
  const cracked = (id, b, k) => {
    if (!(id in PATCH_K)) return R.cracked(id, b, k);
    let s = R.patch(id, b, 1 - k * 0.7, 1);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * TAU + 0.4;
      s += poly(
        [b, on(b, u(8 * k), t), on(b, u(11 * k), t + 0.3)],
        RITUAL.ink,
        u(0.9),
        0.85 * (1 - k * 0.5),
      );
    }
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU + 0.2;
      const q = /** @type {Pt} */ ([
        b[0] + Math.cos(t) * u(6 + 14 * k),
        b[1] + Math.sin(t) * u(6 + 14 * k) * 0.7,
      ]);
      s += polygon(
        [q, add(q, [1, 0.3], u(1.6)), add(q, [0.4, 1], u(1.6))],
        BITS[id],
        RITUAL.ink,
        u(0.4),
        0.9 * (1 - k),
      );
    }
    return s;
  };

  // ---- the two payoffs ---------------------------------------------------------

  /**
   * Famine's payoff, 400 ms, on the hit with `damage` under ranger.famine
   * (source the stag): two grey jaws of bare earth close on the bearer's
   * lower rim from west and east, three teeth each pointing in, and snap
   * shut on the rim at `k` 0.6, then fade. Ground part, drawn under the
   * body and inside r+8, so only the jaws past the rim show. No gold (the
   * rim is the patch's), no Energy mote (that is Quicksand's sink), never
   * the amount.
   * @param {Pt} t the bearer @param {number} k
   */
  const bite = (t, k = 0.5) => {
    const shut = Math.min(1, k / 0.6);
    const fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    const inner = BODY + 0.6 + 3 * (1 - shut);
    const outer = inner + 4.2;
    let s = "";
    for (const [t0, t1] of /** @type {[number, number][]} */ ([
      [-0.35, 1.25],
      [Math.PI - 1.25, Math.PI + 0.35],
    ])) {
      const n = 12;
      const out = /** @type {Pt[]} */ ([]),
        inn = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= n; i++) {
        const th = t0 + ((t1 - t0) * i) / n;
        out.push(on(t, u(outer), th));
        // three teeth: every fourth step reaches in past the rim
        inn.push(on(t, u(inner - (i % 4 === 2 ? 2.4 : 0)), th));
      }
      s += polygon([...out, ...inn.reverse()], WIND.bare, WIND.bareDark, u(0.8), 0.95 * fade);
      s += poly(out.slice(0, 6), WIND.bareLit, u(0.8), 0.7 * fade);
    }
    return s;
  };

  /**
   * Pestilence's payoff, 500 ms, on each hit with `applied` under
   * ranger.pestilence (source the stag, no area): a mustard ring closes
   * from r+5 to the catcher's rim (`k` its progress) carrying three violet
   * blotches at fixed angles, west, east and south-west, and fades on
   * landing. Never from the corpse, never one per condition. Air part,
   * inside r+8 and under the bar; the blotches keep off the top (the
   * flames' place) and the bottom (the drops').
   * @param {Pt} t the catcher @param {number} k
   */
  const caught = (t, k = 0.5) => {
    const r = u(BODY + 5 - 4 * Math.min(1, k * 1.25));
    const a = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
    let s = ring(t, r, WIND.blightDark, u(2.6), 0.7 * a);
    s += ring(t, r, WIND.blight, u(1.6), a);
    for (const th of [Math.PI * 0.98, Math.PI * 0.02, Math.PI * 0.7]) {
      const q = on(t, r, th);
      s += dot(q, u(2.6), WIND.blightDark, 0.9 * a);
      s += dot(q, u(1.8), WIND.sick, a);
    }
    return s;
  };

  return {
    ...R,
    WIND,
    chaff,
    curl,
    fan,
    chevron,
    bakedClay,
    bittenEarth,
    blight,
    PATCH_K,
    token,
    plantingHand,
    cracked,
    bite,
    caught,
    litRim,
  };
};
