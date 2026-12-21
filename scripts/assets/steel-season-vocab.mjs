// The Ranger's season and predator vocabulary: board L of the Ranger slice
// of #5273 (Fertile Season, Symbiosis, Energizing Wind, Primal Echoes,
// Toxicity, Predatory Season, Edge of Extinction and Lacerate, the eight
// Beast Mastery nature rituals). It stacks on board K's wind kit
// (`steel-wind-vocab.mjs`), through it on board J's ground ritual kit
// (`steel-ritual-vocab.mjs`), and on boards A to I, down to
// `steel-study-vocab.mjs`.
//
// The one idea the eight share: THE RANGER PLANTS A STAG, AND A BEAST HAS
// BEEN HERE. Everything of board J is kept whole: the renderer's stag, the
// planting, the arrival, the two ends, the token on the halo's ink disc. A
// board L patch is a beast's sign left on the ground, in J's grammar (14 to
// 18 u, flat, lit from the north-west with a south-east shadow, still, a
// gold rim on the one elite only), and each one is ONE BOLD SILHOUETTE that
// reads at 1 px/u, never fine marks:
//   - the FERTILE TURF, a broad green leaf with a cloven hoofprint pressed
//     in it: Fertile Season;
//   - the KNOT, two runners, one green and one tan, twined in a figure
//     eight: Symbiosis;
//   - the HORSESHOE, seven pale blue stones set in a U open to the east:
//     Energizing Wind;
//   - the SEAL-STONE, a squared slate pressed with one ring: Primal Echoes;
//   - the TOADSTOOLS, three flat teal caps with cream spots: Toxicity;
//   - the PAW, one big print pressed into tawny earth: Predatory Season;
//   - the LONG BONE, one bleached bone lying across the grass: Edge of
//     Extinction;
//   - the CLAW RAKES, three gashes torn through turf, red in the furrows,
//     gold-rimmed: Lacerate, the elite.
// They join J's `PATCH`, `PATCH_R`, `TOKEN` and `BITS` tables, keyed on the
// body's `creatureSkillId`, so J's arrival, ends and planting draw them
// unchanged. The three payoffs share one family read, A BEAST'S MARK AT A
// BODY'S FEET, a ground part under the body inside r+8, and differ by one
// bold thing each:
//   - Predatory Season's FEED: one small paw print pressed at the attacker's
//     lower rim, 300 ms, on the hit with `healed` under
//     ranger.predatory-season;
//   - Edge of Extinction's CULL: two pale bones crossed under the body, their
//     knobbed ends out past the rim, 400 ms, on each hit with `damage` under
//     ranger.edge-of-extinction;
//   - Lacerate's RAKE: three red gashes torn across the ground under the
//     body, 400 ms, on each hit with `applied` bleeding under
//     ranger.lacerate.
// Everything is in game units through `u`, so one kit draws every zoom.

import { f } from "./skill-signature-study-lib.mjs";
import { steelWindVocab } from "./steel-wind-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelSeasonVocab = (S) => {
  const K = steelWindVocab(S);
  const {
    u,
    BODY,
    TAU,
    RITUAL,
    TRAP,
    add,
    ell,
    ring,
    poly,
    polygon,
    dot,
    litRim,
    at,
    blot,
    castShadow,
    goldRim,
    litEdge,
    SQ,
  } = K;

  /** Board L's palette: one beast's sign per patch; the gold and ink are J's. */
  const SEASON = {
    // Fertile Season: a broad leaf, a hoofprint in it
    turf: "#5c9b3d",
    turfLit: "#a3d975",
    turfDark: "#223f18",
    hoof: "#2b1d10",
    // Symbiosis: two runners twined
    vine: "#6f9f3a",
    vineDark: "#2c4316",
    runner: "#c0a060",
    runnerDark: "#5a4420",
    // Energizing Wind: pale blue stones
    stone: "#7f9bbd",
    stoneLit: "#c6d7ea",
    stoneDark: "#324259",
    // Primal Echoes: a slate seal
    slate: "#6c6774",
    slateLit: "#a29ca8",
    slateDark: "#2a2730",
    press: "#16141a",
    // Toxicity: teal caps, cream spots
    cap: "#2e8a76",
    capLit: "#7fcbb6",
    capDark: "#123a32",
    spot: "#efe6c8",
    // Predatory Season: tawny earth, the print pressed in it
    tawny: "#c08a4a",
    tawnyLit: "#e6bb82",
    tawnyDark: "#4a2c14",
    pad: "#3a2310",
    // Edge of Extinction: bleached bone
    bone: "#e3d9bd",
    boneLit: "#fbf7ea",
    boneDark: "#6a6150",
    // Lacerate: the gash and the blood in it
    gash: "#7c1b17",
    gashLit: "#d8382e",
    gashDark: "#2e0806",
    elite: RITUAL.elite,
    ink: RITUAL.ink,
  };

  /**
   * The outline of an oval about local `c` (x across, y down, u), radii
   * `rx` by `ry`, turned by `rot`, through the ground squash.
   * @param {Pt} p @param {Pt} c @param {number} rx @param {number} ry
   */
  const oval = (p, c, rx, ry, rot = 0, k = 1, n = 18) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      const lx = rx * Math.cos(t),
        ly = ry * Math.sin(t);
      pts.push(
        at(
          p,
          c[0] + lx * Math.cos(rot) - ly * Math.sin(rot),
          c[1] + lx * Math.sin(rot) + ly * Math.cos(rot),
          k,
        ),
      );
    }
    return pts;
  };
  /** A local point turned by `rot` about `p`. @param {Pt} p @param {number} x @param {number} y @param {number} rot */
  const turned = (p, x, y, rot, k = 1) =>
    at(p, x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot), k);

  // ---- the land patches ----------------------------------------------------------

  /**
   * Fertile Season: the fertile turf. A broad leaf of bright turf, 17 by
   * 11 u, pointed at both ends, lying north-east, with a dark midrib, and a
   * cloven hoofprint pressed in its middle: two dark kidneys pointing north.
   * One leaf with two dark marks: J's Nature's Renewal is a dark round turf
   * with sprouts standing up, and nothing else here is pointed at both ends
   * but Lacerate's three thin rakes.
   * @param {Pt} p
   */
  const fertileTurf = (p, a = 1, k = 1) => {
    const rot = -0.5;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 36; i++) {
      const t = (i / 36) * TAU;
      const c = Math.cos(t);
      pts.push(turned(p, 8.6 * c, 5.6 * Math.sin(t) * (1 - 0.55 * c * c), rot, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, SEASON.turf, SEASON.turfDark, a, 0.8);
    s += litEdge(pts, p, SEASON.turfLit, a, 1.2);
    s += poly(
      [turned(p, -7.4, 0, rot, k), turned(p, 7.4, 0, rot, k)],
      SEASON.turfDark,
      u(0.7 * k),
      0.8 * a,
    );
    for (const dx of [-1.9, 1.9]) {
      const kid = oval(p, [dx, 0.2], 1.5, 2.9, dx < 0 ? -0.3 : 0.3, k, 14);
      s += polygon(kid, SEASON.hoof, SEASON.turfDark, u(0.5), a);
    }
    return s;
  };

  /**
   * Symbiosis: the knot. Two runners, one green and one tan, each bent into
   * a loop 11 by 7 u and linked through the other, the pair lying a little
   * north-east, 17 u across. Two linked loops in two colours: nothing else
   * on any ritual board loops, and the two colours are the second read of
   * two things living on one another.
   * @param {Pt} p
   */
  const knot = (p, a = 1, k = 1) => {
    const rot = -0.25;
    const rx = 5.4,
      ry = 3.5,
      cx = 3.4;
    /** Points of the loop centred at `sx` for `t` in [t0, t1]. @param {number} sx @param {number} t0 @param {number} t1 */
    const arc = (sx, t0, t1, n = 28) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = t0 + ((t1 - t0) * i) / n;
        return turned(p, sx + rx * Math.cos(t), ry * Math.sin(t), rot, k);
      });
    const w = u(2.3 * k);
    const west = arc(-cx, 0, TAU),
      east = arc(cx, 0, TAU);
    let s = "";
    for (const pts of [west, east])
      s += poly(
        pts.map((q) => add(q, [0.6, 0.8], u(1.4))),
        TRAP.shadow,
        w,
        0.35 * a,
        true,
      );
    s += poly(west, SEASON.vineDark, w + u(1.4), a, true);
    s += poly(east, SEASON.runnerDark, w + u(1.4), a, true);
    s += poly(west, SEASON.vine, w, a, true);
    s += poly(east, SEASON.runner, w, a, true);
    // linked: the green runner passes back over the tan at the upper crossing
    const tc = Math.acos(-cx / rx); // where the west loop meets x = 0
    s += poly(arc(-cx, -tc - 0.42, -tc + 0.42, 8), SEASON.vineDark, w + u(1.4), a);
    s += poly(arc(-cx, -tc - 0.4, -tc + 0.4, 8), SEASON.vine, w, a);
    // the north-west light along each loop's upper edge
    s += poly(
      arc(-cx, Math.PI * 1.08, Math.PI * 1.7, 10).map((q) => add(q, [-0.5, -0.7], u(0.6 * k))),
      SEASON.turfLit,
      u(0.8 * k),
      0.7 * a,
    );
    s += poly(
      arc(cx, Math.PI * 1.08, Math.PI * 1.7, 10).map((q) => add(q, [-0.5, -0.7], u(0.6 * k))),
      "#eedcb0",
      u(0.8 * k),
      0.7 * a,
    );
    return s;
  };

  /**
   * Energizing Wind: the horseshoe. Seven pale blue stones set in a U of
   * radius 6 u, open to the east, each a small lit plate. Stones in a U: no
   * band, comma, wedge or point (K's four winds), no crust (J's rime), and
   * no blue mote (Quicksand's).
   * @param {Pt} p
   */
  const horseshoe = (p, a = 1, k = 1) => {
    let s = "";
    const n = 7;
    const sizes = [2.2, 2.5, 2.7, 2.6, 2.7, 2.5, 2.2];
    const stones = /** @type {Array<[Pt, number]>} */ ([]);
    for (let i = 0; i < n; i++) {
      const t = Math.PI / 3 + ((i / (n - 1)) * 4 * Math.PI) / 3;
      stones.push([at(p, Math.cos(t) * 6, Math.sin(t) * 6, k), sizes[i] * k]);
    }
    for (const [q, r] of stones)
      s += ell(add(q, [0.6, 0.8], u(1.4)), u(r), u(r * SQ), TRAP.shadow, 0.35 * a);
    for (const [q, r] of stones) {
      s += ell(q, u(r + 0.7), u((r + 0.7) * SQ), SEASON.stoneDark, a);
      s += ell(q, u(r), u(r * SQ), SEASON.stone, a);
      s += litRim(q, r, r * SQ, SEASON.stoneLit, a, 1);
    }
    return s;
  };

  /**
   * Primal Echoes: the seal-stone. A squared slate 13 u a side, turned a
   * little, its corners chamfered, pressed with one ring. The only square
   * on any ritual board: K's baked clay is jagged, J's rime a crust.
   * @param {Pt} p
   */
  const sealStone = (p, a = 1, k = 1) => {
    const rot = 0.17,
      h = 6.4,
      c = 1.3;
    const pts = /** @type {Pt[]} */ ([]);
    for (const [sx, sy] of /** @type {Pt[]} */ ([
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])) {
      // two points per corner, the chamfer between them
      const a0 = sx * (h - c),
        b0 = sy * h,
        a1 = sx * h,
        b1 = sy * (h - c);
      if (sx * sy < 0) {
        pts.push(turned(p, a1, b1, rot, k), turned(p, a0, b0, rot, k));
      } else pts.push(turned(p, a0, b0, rot, k), turned(p, a1, b1, rot, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, SEASON.slate, SEASON.slateDark, a, 0.8);
    s += litEdge(pts, p, SEASON.slateLit, a, 1.2);
    const rr = 3.3 * k;
    s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(u(rr))}" ry="${f(u(rr * SQ))}" fill="none" stroke="${SEASON.press}" stroke-width="${f(u(1.5 * k))}" stroke-opacity="${f(0.95 * a)}"/>`;
    s += ell(p, u(1.1 * k), u(1.1 * k * SQ), SEASON.press, 0.95 * a);
    return s;
  };

  /**
   * Toxicity: the toadstools. Three flat teal caps, 9, 8 and 7 u across, in
   * a trefoil, each with cream spots. Three round caps where K's blight is
   * one lobed blot and H's gas a puff in the air; teal is nobody else's.
   * @param {Pt} p
   */
  const toadstools = (p, a = 1, k = 1) => {
    const caps = /** @type {Array<[number, number, number, Pt[]]>} */ ([
      [
        -3.8,
        2,
        4.6,
        [
          [-1.4, -0.8],
          [1.2, 0.9],
          [0.6, -1.9],
        ],
      ],
      [
        4,
        1,
        4,
        [
          [-1, 0.9],
          [1.3, -0.6],
          [-0.4, -1.6],
        ],
      ],
      [
        0.2,
        -4.4,
        3.5,
        [
          [-1.1, 0.4],
          [1, -0.7],
        ],
      ],
    ]);
    let s = "";
    for (const [x, y, r] of caps)
      s += ell(
        add(at(p, x, y, k), [0.6, 0.8], u(1.4)),
        u(r * k),
        u(r * k * SQ),
        TRAP.shadow,
        0.35 * a,
      );
    for (const [x, y, r, spots] of caps) {
      const q = at(p, x, y, k);
      s += ell(q, u((r + 0.8) * k), u((r + 0.8) * k * SQ), SEASON.capDark, a);
      s += ell(q, u(r * k), u(r * k * SQ), SEASON.cap, a);
      s += litRim(q, r * k, r * k * SQ, SEASON.capLit, a, 1.1);
      for (const [sx, sy] of spots)
        s += ell(at(q, sx, sy, k), u(0.85 * k), u(0.85 * k * SQ), SEASON.spot, 0.95 * a);
    }
    return s;
  };

  /**
   * Predatory Season: the paw. A round patch of tawny earth 16 u across with
   * one big print pressed into it: a broad pad and four toes, dark, filling
   * most of it. One print the size of the patch: J's mud is a dark oval
   * with small prints in it, K's famine a grey disc bitten.
   * @param {Pt} p
   */
  const pawPrint = (p, a = 1, k = 1) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * TAU;
      const r = 8 + 0.5 * Math.cos(t * 3 + 0.4);
      pts.push(at(p, Math.cos(t) * r, Math.sin(t) * r, k));
    }
    let s = castShadow(pts, a);
    s += blot(pts, SEASON.tawny, SEASON.tawnyDark, a, 0.8);
    s += litEdge(pts, p, SEASON.tawnyLit, a, 1.2);
    const pad = oval(p, [0, 2.3], 4.2, 3.3, 0, k, 20);
    s += polygon(pad, SEASON.pad, SEASON.tawnyDark, u(0.5), a);
    for (const [x, y, rot] of /** @type {Array<[number, number, number]>} */ ([
      [-4.6, -1.4, -0.5],
      [-1.7, -3.6, -0.2],
      [1.7, -3.7, 0.2],
      [4.6, -1.6, 0.5],
    ])) {
      s += polygon(
        oval(p, [x, y], 1.45, 2.05, rot, k, 14),
        SEASON.pad,
        SEASON.tawnyDark,
        u(0.5),
        a,
      );
    }
    return s;
  };

  /**
   * Edge of Extinction: the long bone. One bleached bone 17 u long lying
   * north-east to south-west, a narrow shaft with two knobbed ends. A
   * dumbbell: K's chaff is a plain bar lying near east-west and twice as
   * wide; J's Equinox a split disc.
   * @param {Pt} p
   */
  const longBone = (p, a = 1, k = 1) => {
    const rot = -0.62;
    const L = 6.2,
      hw = 1.55,
      kr = 2.25;
    const shaft = [
      turned(p, -L, -hw, rot, k),
      turned(p, L, -hw, rot, k),
      turned(p, L, hw, rot, k),
      turned(p, -L, hw, rot, k),
    ];
    const knobs = /** @type {Pt[]} */ ([]);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) knobs.push(turned(p, sx * (L + 0.4), sy * 1.7, rot, k));
    const kr_ = u(kr * k);
    let s = polygon(
      shaft.map((q) => add(q, [0.6, 0.8], u(1.4))),
      TRAP.shadow,
      "none",
      0,
      0.35 * a,
    );
    for (const q of knobs)
      s += ell(add(q, [0.6, 0.8], u(1.4)), kr_, kr_ * SQ, TRAP.shadow, 0.35 * a);
    for (const q of knobs) s += ell(q, kr_ + u(0.8), (kr_ + u(0.8)) * SQ, SEASON.boneDark, a);
    s += polygon(shaft, SEASON.bone, SEASON.boneDark, u(0.8), a);
    for (const q of knobs) s += ell(q, kr_, kr_ * SQ, SEASON.bone, a);
    s += polygon(shaft, SEASON.bone, "none", 0, a);
    // the north-west light: the shaft's upper edge and the two upper knobs
    s += poly(
      [turned(p, -L + 1.2, -hw + 0.5, rot, k), turned(p, L - 1.2, -hw + 0.5, rot, k)],
      SEASON.boneLit,
      u(0.9 * k),
      0.85 * a,
    );
    for (const q of [knobs[0], knobs[2]]) s += litRim(q, kr * k, kr * k * SQ, SEASON.boneLit, a, 1);
    return s;
  };

  /**
   * Lacerate: the claw rakes. Three gashes torn through turf from the
   * north-west to the south-east, 15 u long, each pointed at both ends,
   * red in the furrow, a lit green lip of torn turf on the north-west side,
   * gold-rimmed. Three parallel slashes: J's Brambles are canes with
   * thorns, I's bleed two drops in the air.
   * @param {Pt} p
   */
  const clawRakes = (p, a = 1, k = 1) => {
    const rot = 0.7;
    let s = "";
    const gashes = /** @type {Pt[][]} */ ([]);
    for (const o of [-4.3, 0, 4.3]) {
      const L = o === 0 ? 7.6 : 6.6;
      const top = /** @type {Pt[]} */ ([]),
        bot = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 14; i++) {
        const sx = -L + (2 * L * i) / 14;
        const w = 1.55 * Math.pow(Math.max(0, 1 - (sx / L) * (sx / L)), 0.6);
        top.push(turned(p, sx, o - w, rot, k));
        bot.push(turned(p, sx, o + w, rot, k));
      }
      gashes.push([...top, ...bot.reverse()]);
    }
    for (const g of gashes) s += castShadow(g, a);
    for (const g of gashes) {
      s += blot(g, SEASON.gash, SEASON.gashDark, a, 0.8);
      const n = g.length / 2;
      s += poly(g.slice(2, n - 2), SEASON.turfLit, u(0.9 * k), 0.85 * a);
    }
    for (const o of [-4.3, 0, 4.3]) {
      const L = (o === 0 ? 7.6 : 6.6) - 1.6;
      s += poly(
        [turned(p, -L, o, rot, k), turned(p, L, o, rot, k)],
        SEASON.gashLit,
        u(0.8 * k),
        0.95 * a,
      );
    }
    for (const g of gashes) s += goldRim(g, a);
    return s;
  };

  /** Board L's eight, keyed on `creatureSkillId` (without the profession). @type {Record<string, (p: Pt, a?: number, k?: number) => string>} */
  const PATCH_L = {
    "fertile-season": fertileTurf,
    symbiosis: knot,
    "energizing-wind": horseshoe,
    "primal-echoes": sealStone,
    toxicity: toadstools,
    "predatory-season": pawPrint,
    "edge-of-extinction": longBone,
    lacerate: clawRakes,
  };
  // J's tables are this instance's own objects: adding to them lets J's
  // `patch`, `arrival` and `ending` draw a board L patch with no copy.
  Object.assign(K.PATCH, PATCH_L);
  Object.assign(K.PATCH_R, {
    "fertile-season": 8.6,
    symbiosis: 8.6,
    "energizing-wind": 8.7,
    "primal-echoes": 7.7,
    toxicity: 8.4,
    "predatory-season": 8.5,
    "edge-of-extinction": 8.7,
    lacerate: 8.5,
  });

  // ---- the token in the halo ---------------------------------------------------

  /**
   * The ritual's token: board L's eight in small on J's ink disc, the same
   * silhouettes as the patches.
   * @param {string} id @param {Pt} h the halo centre
   */
  const seasonToken = (id, h, a = 1) => {
    const r = u(2.9);
    const q = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([h[0] + r * x, h[1] + r * y]);
    /** A small turned oval about the halo. @param {number} cx @param {number} cy */
    const ov = (cx, cy, rx, ry, rot = 0, n = 12) =>
      Array.from({ length: n }, (_, i) => {
        const t = (i / n) * TAU;
        const lx = rx * Math.cos(t),
          ly = ry * Math.sin(t);
        return q(
          cx + lx * Math.cos(rot) - ly * Math.sin(rot),
          cy + lx * Math.sin(rot) + ly * Math.cos(rot),
        );
      });
    let s = dot(h, u(3.6), RITUAL.ink, 0.8 * a);
    switch (id) {
      case "fertile-season":
        s += polygon(ov(0, 0, 1, 0.55, -0.5, 16), SEASON.turf, SEASON.turfDark, u(0.4), a);
        s += polygon(ov(-0.22, 0, 0.18, 0.36, -0.3, 8), SEASON.hoof, "none", 0, a);
        s += polygon(ov(0.22, 0, 0.18, 0.36, 0.3, 8), SEASON.hoof, "none", 0, a);
        break;
      case "symbiosis": {
        const lobe = (/** @type {number} */ t0, /** @type {number} */ t1) =>
          Array.from({ length: 13 }, (_, i) => {
            const t = t0 + ((t1 - t0) * i) / 12;
            const d = 1 + Math.sin(t) * Math.sin(t);
            return q((0.98 * Math.cos(t)) / d, (0.98 * Math.sin(t) * Math.cos(t)) / d - 0.02);
          });
        s += poly(lobe(-1.5, 1.5), SEASON.vine, u(1.1), a);
        s += poly(lobe(1.65, 4.65), SEASON.runner, u(1.1), a);
        break;
      }
      case "energizing-wind":
        for (let i = 0; i < 5; i++) {
          const t = Math.PI / 3 + ((i / 4) * 4 * Math.PI) / 3;
          s += dot(q(Math.cos(t) * 0.68, Math.sin(t) * 0.68), u(0.9), SEASON.stone, a);
        }
        break;
      case "primal-echoes":
        s += polygon(
          [q(-0.8, -0.8), q(0.8, -0.8), q(0.8, 0.8), q(-0.8, 0.8)],
          SEASON.slate,
          SEASON.slateDark,
          u(0.4),
          a,
        );
        s += ring(h, r * 0.42, SEASON.press, u(0.6), a);
        break;
      case "toxicity":
        for (const [x, y] of /** @type {Pt[]} */ ([
          [-0.45, 0.3],
          [0.5, 0.2],
          [0, -0.5],
        ])) {
          s += dot(q(x, y), u(1.3), SEASON.cap, a);
          s += dot(q(x, y), u(0.45), SEASON.spot, a);
        }
        break;
      case "predatory-season":
        s += dot(h, r, SEASON.tawny, a);
        s += polygon(ov(0, 0.3, 0.5, 0.38, 0, 12), SEASON.pad, "none", 0, a);
        for (const [x, y] of /** @type {Pt[]} */ ([
          [-0.55, -0.25],
          [-0.2, -0.55],
          [0.2, -0.55],
          [0.55, -0.25],
        ]))
          s += dot(q(x, y), u(0.5), SEASON.pad, a);
        break;
      case "edge-of-extinction": {
        const rot = -0.62;
        const e = (/** @type {number} */ sx, /** @type {number} */ sy) =>
          q(sx * Math.cos(rot) - sy * Math.sin(rot), sx * Math.sin(rot) + sy * Math.cos(rot));
        s += poly([e(-0.7, 0), e(0.7, 0)], SEASON.bone, u(0.9), a);
        for (const sx of [-0.72, 0.72])
          for (const sy of [-0.2, 0.2]) s += dot(e(sx, sy), u(0.62), SEASON.bone, a);
        break;
      }
      case "lacerate":
        for (const o of [-0.45, 0, 0.45]) {
          const rot = 0.7;
          const e = (/** @type {number} */ sx) =>
            q(sx * Math.cos(rot) - o * Math.sin(rot), sx * Math.sin(rot) + o * Math.cos(rot));
          s += poly([e(-0.62), e(0.62)], SEASON.gashLit, u(0.7), a);
        }
        s += ring(h, r, SEASON.elite, u(0.5), a);
        break;
      default:
        break;
    }
    return s;
  };

  /** The colour of the bits a killed board L patch throws. @type {Record<string, string>} */
  const BITS = {
    "fertile-season": SEASON.turfLit,
    symbiosis: SEASON.vine,
    "energizing-wind": SEASON.stoneLit,
    "primal-echoes": SEASON.slateLit,
    toxicity: SEASON.cap,
    "predatory-season": SEASON.tawny,
    "edge-of-extinction": SEASON.bone,
    lacerate: SEASON.gash,
  };
  // J's `token`, `plantingHand` and `cracked` read these tables, so they draw board L's eight with no copy.
  for (const id of Object.keys(PATCH_L)) {
    K.TOKEN[id] = (h, a) => seasonToken(id, h, a);
  }
  Object.assign(K.BITS, BITS);

  // ---- the three payoffs: a beast's mark at a body's feet ---------------------------

  /**
   * Predatory Season's payoff, 300 ms, on the hit with `healed` under
   * ranger.predatory-season (source the attacker, who is also the hit):
   * one small paw print pressed at the attacker's lower rim, the pad at
   * r+1.5 to r+5.3, four toes to r+7.6, pointing away from the body. It
   * presses in over `k` 0 to 0.35 and fades from 0.6. Ground part, under
   * the body; the print is tawny with a dark rim so it holds on a dark floor. Not jaws (K's Famine), not a Monk's or Ritualist's heal mark;
   * the renderer's heal float sits over it.
   * @param {Pt} t the attacker @param {number} k
   */
  const feed = (t, k = 0.5) => {
    const press = Math.min(1, k / 0.35);
    const a = (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * 0.95;
    const c = /** @type {Pt} */ ([t[0], t[1] + u(BODY + 3.4)]);
    let s = "";
    const pad = Array.from({ length: 14 }, (_, i) => {
      const th = (i / 14) * TAU;
      return /** @type {Pt} */ ([
        c[0] + Math.cos(th) * u(2.7 * press),
        c[1] + Math.sin(th) * u(1.9 * press),
      ]);
    });
    s += polygon(pad, SEASON.tawny, SEASON.pad, u(0.7), a);
    for (const [dx, dy] of /** @type {Pt[]} */ ([
      [-3.6, 2.4],
      [-1.3, 3.2],
      [1.3, 3.2],
      [3.6, 2.4],
    ])) {
      const q = /** @type {Pt} */ ([c[0] + u(dx * press), c[1] + u(dy * press)]);
      s += ell(q, u(1.15 * press), u(1 * press), SEASON.pad, a);
      s += ell(q, u(0.75 * press), u(0.65 * press), SEASON.tawny, a);
    }
    return s;
  };

  /**
   * Edge of Extinction's payoff, 400 ms, on each hit with `damage` under
   * ranger.edge-of-extinction (source the stag, no area): two pale bones
   * crossed under the body on its diagonals, their knobbed ends sliding in
   * from r+8 to r+5.6 over `k` 0 to 0.4, fading from 0.6. Only the four ends
   * show past the rim: an X of bone at the feet. Ground part, under the
   * body, so the death pose and the floats stay on top. Never at the
   * corpse, never from the stag.
   * @param {Pt} t the body hit @param {number} k
   */
  const cull = (t, k = 0.5) => {
    const slide = Math.min(1, k / 0.4);
    const a = (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * 0.95;
    const reach = BODY + 8 - 2.4 * slide;
    let s = "";
    for (const th of [Math.PI / 4, (3 * Math.PI) / 4]) {
      const d = /** @type {Pt} */ ([Math.cos(th), Math.sin(th)]);
      const n = /** @type {Pt} */ ([-d[1], d[0]]);
      const e0 = add(t, d, -u(reach)),
        e1 = add(t, d, u(reach));
      const shaft = [
        add(e0, n, u(1.3)),
        add(e1, n, u(1.3)),
        add(e1, n, -u(1.3)),
        add(e0, n, -u(1.3)),
      ];
      const knobs = [
        add(e0, n, u(1.3)),
        add(e0, n, -u(1.3)),
        add(e1, n, u(1.3)),
        add(e1, n, -u(1.3)),
      ];
      for (const q of knobs) s += dot(q, u(2.1), SEASON.boneDark, a);
      s += polygon(shaft, SEASON.bone, SEASON.boneDark, u(0.8), a);
      for (const q of knobs) s += dot(q, u(1.35), SEASON.bone, a);
      s += polygon(shaft, SEASON.bone, "none", 0, a);
    }
    return s;
  };

  /**
   * Lacerate's payoff, 400 ms, on each hit with `applied` bleeding under
   * ranger.lacerate (source the Ranger, no area): three red gashes torn
   * across the ground under the body from the north-west to the south-east,
   * growing over `k` 0 to 0.5 and fading from 0.65; their ends show past the
   * rim on both sides, inside r+8. Ground part, under the body: the
   * renderer's bleeding drops (in the air, off the bottom) and board I's
   * bleed stay apart from it. Never from the stag's spot.
   * @param {Pt} t the body bled @param {number} k
   */
  const rake = (t, k = 0.5) => {
    const grow = Math.min(1, k / 0.5);
    const a = (k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1) * 0.95;
    const th = 0.7;
    const d = /** @type {Pt} */ ([Math.cos(th), Math.sin(th)]);
    const n = /** @type {Pt} */ ([-d[1], d[0]]);
    let s = "";
    for (const o of [-5, 0, 5]) {
      const L = o === 0 ? BODY + 6.4 : BODY + 5;
      const c = add(t, n, u(o));
      const top = /** @type {Pt[]} */ ([]),
        bot = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 12; i++) {
        const sx = -L + (2 * L * grow * i) / 12;
        const w = 1.4 * Math.pow(Math.max(0, 1 - (sx / L) * (sx / L)), 0.6);
        top.push(add(add(c, d, u(sx)), n, -u(w)));
        bot.push(add(add(c, d, u(sx)), n, u(w)));
      }
      s += polygon([...top, ...bot.reverse()], SEASON.gash, SEASON.gashLit, u(0.6), a);
      s += poly(
        [add(c, d, -u(L - 1.5)), add(c, d, u((L - 1.5) * (2 * grow - 1)))],
        SEASON.gashLit,
        u(0.7),
        a,
      );
    }
    return s;
  };

  return {
    ...K,
    SEASON,
    oval,
    turned,
    fertileTurf,
    knot,
    horseshoe,
    sealStone,
    toadstools,
    pawPrint,
    longBone,
    clawRakes,
    PATCH_L,
    feed,
    cull,
    rake,
  };
};
