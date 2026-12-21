// The Ranger's ground-ritual vocabulary: board J of the Ranger slice of #5273
// (Frozen Soil, Muddy Terrain, Quicksand, Brambles, Conflagration, Greater
// Conflagration, Winter, Tranquility, Nature's Renewal and Equinox). It
// stacks on board I's trap kit (`steel-trap-vocab.mjs`), and through it on
// boards A to H, down to `steel-study-vocab.mjs`. Boards K and L stack on
// this one.
//
// The one idea the ten share: THE RANGER PLANTS A STAG, AND THE GROUND ROUND
// IT TURNS. The stag is the renderer's (#4430: a gold animal with a halo ring
// behind its head); the ritual's own art is:
//   - the PLANTING, the cast: the Ranger's near hand goes to the ground, a
//     gold ring opens on the floor at the feet over progress, and the
//     ritual's token sinks from the hand into it;
//   - the ARRIVAL, the renderer's first sight of a new nature-spirit body:
//     the land patch opens from a point under the stag inside a gold ring
//     that widens and fades, four motes rising;
//   - the LAND PATCH at the stag's feet, one per ritual, 14 to 18 u across,
//     flat, lit from the north-west with a short south-east shadow, still:
//     the rime, the mud, the sand, the thorns, the embers, the greater
//     embers, the frost, the still water, the sprouts, the balance;
//   - the TOKEN in the halo, the same ten in small, keyed on the body's
//     `creatureSkillId`: the one thing that tells two stags apart at a glance;
//   - the ENDS: the patch closes to its centre on an expiry or a replacement
//     (nothing is sent), and cracks and scatters when the stag is killed
//     (`death` on the killer's message);
//   - the two PAYOFFS, at the hit only: Brambles' thorns rising round a
//     knocked body with board H's bleed drops; Quicksand's sink, a small sand
//     whorl at the bearer's feet with one Energy mote going down it.
// Everything is in game units through `u`, so one kit draws every zoom.

import { steelTrapVocab } from "./steel-trap-vocab.mjs";
import { f } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelRitualVocab = (S) => {
  const T = steelTrapVocab(S);
  const { u, BODY, TAU, STEEL, ARROW, VENOM, TRAP, add, rot, dir, on, ell, ring, shadow } = T;

  /** The ritual palette: the stag's gold (#4430), then one earth per patch. */
  const RITUAL = {
    gold: "#ffd96b",
    goldLight: "#fff8dc",
    goldDark: "#8a6a1e",
    // Frozen Soil: a frozen crust
    rime: "#b9dcea",
    rimeLit: "#eaf7fd",
    rimeDark: "#5d8296",
    crack: "#223c4a",
    // Muddy Terrain: wet earth
    mud: "#4a3420",
    mudLit: "#6f5438",
    mudDark: "#2a1c10",
    wet: "#8d8372",
    // Quicksand: dry sand
    sand: "#c9ae7a",
    sandLit: "#e8d6a6",
    sandDark: "#876f44",
    // Brambles: living canes
    cane: "#4b6a2c",
    caneDark: "#243616",
    thorn: "#d8d2b8",
    // Conflagration: ash under embers
    ash: "#2c2622",
    ashLit: "#4a423c",
    ember: ARROW.flame,
    emberTip: ARROW.flameTip,
    // Winter: drifted snow
    snow: "#edf5fd",
    snowShade: "#9dbfdc",
    // Tranquility: still water
    still: "#1b3645",
    stillLit: "#4e8099",
    mirror: "#d6ecf6",
    // Nature's Renewal: turf and sprouts
    turf: "#3a5428",
    turfLit: "#55743a",
    sprout: "#6fbf44",
    sproutLit: "#b5ec7e",
    // Equinox: the split disc
    day: "#e9e2c9",
    night: "#1f1b26",
    // the elite rim and the mark's ink
    elite: STEEL.eliteGold,
    ink: "#0e1116",
    // the payoffs' own
    drop: ARROW.drop,
    energy: "#59c2ff",
  };

  /** The reach of every ground ritual, RANGE_NATURE_RITUAL. */
  const REACH = 1190;
  /** The stag from hoof to halo top, game units, as the kit draws it. */
  const STAG_TALL = 44;
  /** Where the halo centre sits over the stag's feet, facing +x: across, up. */
  const HALO = /** @type {Pt} */ ([12.6, 34.2]);
  /** The halo ring's radius, game units. */
  const HALO_R = 8.1;
  /** The north-west light every patch is lit from, unit vector. */
  const LIGHT = /** @type {Pt} */ ([-0.6, -0.8]);

  // ---- primitives --------------------------------------------------------------

  /** A polyline. @param {Pt[]} pts @param {string} stroke @param {number} w */
  const poly = (pts, stroke, w, a = 1, closed = false, fill = "none") =>
    `<path d="M ${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L ")}${closed ? " Z" : ""}" fill="${fill}" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  /** A filled polygon with a stroke. @param {Pt[]} pts @param {string} fill @param {string} stroke */
  const polygon = (pts, fill, stroke, /** @type {number} */ w, a = 1) =>
    `<path d="M ${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L ")} Z" fill="${fill}" fill-opacity="${f(a)}" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linejoin="round"/>`;
  /** A disc. @param {Pt} p @param {number} r @param {string} fill */
  const dot = (p, r, fill, a = 1) =>
    `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${fill}" fill-opacity="${f(a)}"/>`;
  /**
   * The lit rim every flat patch wears: a thin arc of `lit` on its north-west
   * edge, over the shadow it casts south-east. `rx`/`ry` in u.
   * @param {Pt} p @param {number} rx @param {number} ry @param {string} lit
   */
  const litRim = (p, rx, ry, lit, a = 1, w = 1.1) => {
    const a0 = Math.PI * 1.05,
      a1 = Math.PI * 1.7;
    const q = (/** @type {number} */ t) =>
      /** @type {Pt} */ ([p[0] + Math.cos(t) * u(rx), p[1] + Math.sin(t) * u(ry)]);
    return `<path d="M ${f(q(a0)[0])} ${f(q(a0)[1])} A ${f(u(rx))} ${f(u(ry))} 0 0 1 ${f(q(a1)[0])} ${f(q(a1)[1])}" fill="none" stroke="${lit}" stroke-width="${f(u(w))}" stroke-opacity="${f(0.85 * a)}" stroke-linecap="round"/>`;
  };
  /** A flat plate: the shadow, the fill, its lit rim. @param {Pt} p @param {number} rx @param {number} ry @param {string} fill @param {string} lit @param {string} dark */
  const plate = (p, rx, ry, fill, lit, dark, a = 1) =>
    shadow(p, rx, ry, a) +
    ell(p, u(rx), u(ry), fill, a) +
    ell(
      p,
      u(rx),
      u(ry),
      "none",
      1,
      ` stroke="${dark}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.8 * a)}"`,
    ) +
    litRim(p, rx, ry, lit, a);

  // ---- the land patches --------------------------------------------------------

  /**
   * Frozen Soil: the rime. A hard pale-blue crust, a flat eight-sided slab
   * (nothing round: ice sets in facets) with three dark cracks running from an
   * off-centre point and six frost needles standing off the rim. 16 u.
   * @param {Pt} p
   */
  const rime = (p, a = 1, k = 1) => {
    const r = 8 * k;
    const pts = Array.from({ length: 8 }, (_, i) =>
      on(p, u(r) * (i % 2 ? 0.93 : 1), (i / 8) * TAU + 0.2),
    );
    let s = shadow(p, r, r * 0.7, a);
    s += polygon(pts, RITUAL.rime, RITUAL.rimeDark, u(0.7), a);
    // the lit north-west facets
    s += poly([pts[4], pts[5], pts[6]], RITUAL.rimeLit, u(1.1), 0.9 * a);
    // cracks from a point north-east of the centre
    const o = add(p, [0.3, -0.25], u(2.2 * k));
    for (const [ang0, len] of /** @type {[number, number][]} */ ([
      [0.45, 6.4],
      [2.3, 5.6],
      [4.1, 6.8],
    ])) {
      const mid = on(o, u(len * 0.55 * k), ang0 + 0.25);
      s += poly([o, mid, on(o, u(len * k), ang0)], RITUAL.crack, u(0.75), 0.85 * a);
    }
    // frost needles off the rim
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU + 0.6;
      s += poly([on(p, u(r), t), on(p, u(r + 2.2), t)], RITUAL.rimeLit, u(0.8), 0.9 * a);
    }
    return s;
  };

  /**
   * Muddy Terrain: the mud. A dark wet blob, wider than tall, with a wet
   * highlight on its north-west and three hoofprints sunk in it, each two
   * dark halves. 17 by 12 u.
   * @param {Pt} p
   */
  const mud = (p, a = 1, k = 1) => {
    const rx = 8.5 * k,
      ry = 6 * k;
    const pts = Array.from({ length: 12 }, (_, i) => {
      const t = (i / 12) * TAU;
      const wob = 1 + 0.1 * Math.sin(i * 2.7 + 0.4);
      return /** @type {Pt} */ ([
        p[0] + Math.cos(t) * u(rx) * wob,
        p[1] + Math.sin(t) * u(ry) * wob,
      ]);
    });
    let s = shadow(p, rx, ry, a);
    s += polygon(pts, RITUAL.mud, RITUAL.mudDark, u(0.7), a);
    s += `<path d="M ${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join(" L ")} Z" fill="none" stroke="${RITUAL.mudLit}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.75 * a)}" stroke-dasharray="${f(u(rx * 2.2))} ${f(u(rx * 5))}" stroke-dashoffset="${f(u(rx * 1.1))}" stroke-linecap="round"/>`;
    // the wet highlight
    s += ell(add(p, LIGHT, u(3 * k)), u(2.6 * k), u(1.1 * k), RITUAL.wet, 0.55 * a);
    // three hoofprints, each two sunk halves
    for (const [dx, dy] of [
      [2.6, 1.2],
      [-3.2, 2.2],
      [0.4, -2.4],
    ]) {
      const c = add(p, [dx, dy], u(k));
      s += ell(add(c, [-0.8, 0], u(k)), u(0.7 * k), u(1.1 * k), RITUAL.mudDark, 0.9 * a);
      s += ell(add(c, [0.8, 0], u(k)), u(0.7 * k), u(1.1 * k), RITUAL.mudDark, 0.9 * a);
    }
    return s;
  };

  /**
   * Quicksand, the elite: the sand. A pale disc of dry sand with one groove
   * spiralling to its centre, its rim gold. 16 u.
   * @param {Pt} p
   */
  const sand = (p, a = 1, k = 1) => {
    const r = 8 * k;
    let s = plate(p, r, r * 0.78, RITUAL.sand, RITUAL.sandLit, RITUAL.sandDark, a);
    s += ring(
      p,
      u(r),
      RITUAL.elite,
      u(0.9),
      0.9 * a,
      ` transform="translate(0 ${f(p[1])}) scale(1 0.78) translate(0 ${f(-p[1])})"`,
    );
    // the spiral groove, two and a half turns in
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * TAU * 2.5;
      const rr = u(r * 0.86) * (1 - i / 44);
      pts.push([p[0] + Math.cos(t) * rr, p[1] + Math.sin(t) * rr * 0.78]);
    }
    s += poly(pts, RITUAL.sandDark, u(0.8), 0.9 * a);
    s += dot(p, u(1.1 * k), RITUAL.sandDark, a);
    return s;
  };

  /**
   * Brambles: the thorns. A ring of six living canes, each an arc with four
   * thorns, no fill: the floor shows through, the patch is a hedge not a
   * plate. 17 u. The cane lit on the north-west.
   * @param {Pt} p
   */
  const thorns = (p, a = 1, k = 1) => {
    const r = 7.6 * k;
    let s = shadow(p, r + 0.8, (r + 0.8) * 0.7, 0.7 * a);
    for (let i = 0; i < 6; i++) {
      const t0 = (i / 6) * TAU + 0.15,
        t1 = t0 + TAU / 6 + 0.25;
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 6; j++) {
        const t = t0 + ((t1 - t0) * j) / 6;
        const rr = u(r) * (1 + 0.12 * Math.sin(j * 1.9 + i));
        pts.push([p[0] + Math.cos(t) * rr, p[1] + Math.sin(t) * rr * 0.72]);
      }
      const lit = Math.cos(t0 + 0.5) < -0.2 && Math.sin(t0 + 0.5) < 0.3;
      s += poly(pts, RITUAL.caneDark, u(1.9), a);
      s += poly(pts, lit ? RITUAL.turfLit : RITUAL.cane, u(1), a);
      // thorns, out from the cane
      for (let j = 1; j < 6; j += 1.5) {
        const q = pts[Math.round(j)];
        const t = t0 + ((t1 - t0) * Math.round(j)) / 6;
        const out = /** @type {Pt} */ ([Math.cos(t + 0.5), Math.sin(t + 0.5) * 0.72]);
        s += poly([q, add(q, out, u(1.7 * k))], RITUAL.thorn, u(0.7), 0.95 * a);
      }
    }
    return s;
  };

  /**
   * Conflagration: the embers. A dark ash disc with seven embers round its
   * rim, each a flame dot with a pale tip core. 14 u.
   * @param {Pt} p
   */
  const embers = (p, a = 1, k = 1, greater = false) => {
    const r = (greater ? 8.6 : 7) * k;
    let s = plate(p, r, r * 0.78, RITUAL.ash, RITUAL.ashLit, RITUAL.ink, a);
    if (greater)
      s += ring(
        p,
        u(r),
        RITUAL.elite,
        u(0.9),
        0.9 * a,
        ` transform="translate(0 ${f(p[1])}) scale(1 0.78) translate(0 ${f(-p[1])})"`,
      );
    const emberAt = (/** @type {Pt} */ q, /** @type {number} */ rr, hot = false) =>
      dot(q, u(rr), RITUAL.ember, a) +
      dot(add(q, [-0.3, -0.35], u(rr * 0.6)), u(rr * 0.45), hot ? "#ffffff" : RITUAL.emberTip, a);
    const n = greater ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + 0.3;
      s += emberAt(
        [p[0] + Math.cos(t) * u(r * 0.68), p[1] + Math.sin(t) * u(r * 0.68) * 0.78],
        1.15 * k,
      );
    }
    if (greater)
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * TAU + 1.1;
        s += emberAt(
          [p[0] + Math.cos(t) * u(r * 0.3), p[1] + Math.sin(t) * u(r * 0.3) * 0.78],
          1.05 * k,
          true,
        );
      }
    else s += dot(p, u(0.9 * k), RITUAL.ashLit, a);
    return s;
  };
  /** Greater Conflagration, the elite: the greater embers, a wider disc, nine embers round five white-hot ones, a gold rim. 17 u. @param {Pt} p */
  const greaterEmbers = (p, a = 1, k = 1) => embers(p, a, k, true);

  /**
   * Winter: the frost. A soft white drift, a blue shade on its south-east,
   * and one six-armed star of frost in the shade colour lying on it. 16 by
   * 11 u.
   * @param {Pt} p
   */
  const frost = (p, a = 1, k = 1) => {
    const rx = 8 * k,
      ry = 5.5 * k;
    let s = shadow(p, rx, ry, a);
    s += ell(p, u(rx), u(ry), RITUAL.snow, a);
    s += `<path d="M ${f(p[0] - u(rx) * 0.95)} ${f(p[1] + u(ry) * 0.3)} A ${f(u(rx))} ${f(u(ry))} 0 0 0 ${f(p[0] + u(rx) * 0.98)} ${f(p[1] - u(ry) * 0.15)}" fill="none" stroke="${RITUAL.snowShade}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(0.75 * a)}" stroke-linecap="round"/>`;
    s += litRim(p, rx, ry, "#ffffff", a, 0.9);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * Math.PI + 0.2;
      const e0 = /** @type {Pt} */ ([
        p[0] + Math.cos(t) * u(4.2 * k),
        p[1] + Math.sin(t) * u(4.2 * k) * 0.7,
      ]);
      const e1 = /** @type {Pt} */ ([
        p[0] - Math.cos(t) * u(4.2 * k),
        p[1] - Math.sin(t) * u(4.2 * k) * 0.7,
      ]);
      s += poly([e0, e1], RITUAL.snowShade, u(0.8), 0.9 * a);
      for (const e of [e0, e1]) {
        const back = dir(e, p);
        s += poly(
          [add(e, rot(back, 0.7), u(1.4 * k)), e, add(e, rot(back, -0.7), u(1.4 * k))],
          RITUAL.snowShade,
          u(0.7),
          0.9 * a,
        );
      }
    }
    return s;
  };

  /**
   * Tranquility: the still water. A dark pool, a mirror streak on its
   * north-west, and one thin ripple ring and no more: nothing moves it. 16
   * by 10 u.
   * @param {Pt} p
   */
  const stillWater = (p, a = 1, k = 1) => {
    const rx = 8 * k,
      ry = 5 * k;
    let s = shadow(p, rx, ry, 0.6 * a);
    s += ell(p, u(rx), u(ry), RITUAL.still, a);
    s += ell(
      p,
      u(rx),
      u(ry),
      "none",
      1,
      ` stroke="${RITUAL.stillLit}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.9 * a)}"`,
    );
    s += litRim(p, rx, ry, RITUAL.mirror, a, 0.8);
    s += ell(add(p, LIGHT, u(2.6 * k)), u(3 * k), u(0.9 * k), RITUAL.mirror, 0.5 * a);
    s += ell(
      p,
      u(rx * 0.45),
      u(ry * 0.45),
      "none",
      1,
      ` stroke="${RITUAL.stillLit}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.7 * a)}"`,
    );
    return s;
  };

  /**
   * Nature's Renewal: the sprouts. A turf disc and three seedlings standing
   * off it, each a stem with two leaves, lit on their west side. 14 u.
   * @param {Pt} p
   */
  const sprouts = (p, a = 1, k = 1) => {
    const r = 7 * k;
    let s = plate(p, r, r * 0.74, RITUAL.turf, RITUAL.turfLit, RITUAL.caneDark, a);
    for (const [dx, dy, h] of [
      [-3.2, 1.6, 5.2],
      [0.6, -1.2, 6.4],
      [3.6, 1.8, 4.6],
    ]) {
      const b = add(p, [dx, dy], u(k));
      const top = add(b, [0.1, -1], u(h * k));
      s += poly([b, top], RITUAL.caneDark, u(1.5), a);
      s += poly([b, top], RITUAL.sprout, u(0.8), a);
      const mid = add(b, [0.05, -1], u(h * 0.6 * k));
      for (const side of [-1, 1]) {
        const tip = add(mid, [side, -0.55], u(2.4 * k));
        s += poly([mid, tip], RITUAL.caneDark, u(2.2), a);
        s += poly([mid, tip], side < 0 ? RITUAL.sproutLit : RITUAL.sprout, u(1.4), a);
      }
    }
    return s;
  };

  /**
   * Equinox, the elite: the balance. A disc split down its middle, day on
   * the west, night on the east, a gold rim and a gold seam. 16 u.
   * @param {Pt} p
   */
  const balance = (p, a = 1, k = 1) => {
    const r = 8 * k,
      ry = r * 0.78;
    let s = shadow(p, r, ry, a);
    s += `<path d="M ${f(p[0])} ${f(p[1] - u(ry))} A ${f(u(r))} ${f(u(ry))} 0 0 0 ${f(p[0])} ${f(p[1] + u(ry))} Z" fill="${RITUAL.day}" fill-opacity="${f(a)}"/>`;
    s += `<path d="M ${f(p[0])} ${f(p[1] - u(ry))} A ${f(u(r))} ${f(u(ry))} 0 0 1 ${f(p[0])} ${f(p[1] + u(ry))} Z" fill="${RITUAL.night}" fill-opacity="${f(a)}"/>`;
    s += poly(
      [
        [p[0], p[1] - u(ry)],
        [p[0], p[1] + u(ry)],
      ],
      RITUAL.elite,
      u(0.9),
      0.95 * a,
    );
    s += ring(
      p,
      u(r),
      RITUAL.elite,
      u(0.9),
      0.9 * a,
      ` transform="translate(0 ${f(p[1])}) scale(1 0.78) translate(0 ${f(-p[1])})"`,
    );
    s += litRim(p, r, ry, RITUAL.goldLight, a, 0.8);
    s += dot(add(p, [-0.5, 0], u(r * 0.5)), u(1.4 * k), RITUAL.goldDark, 0.9 * a);
    s += dot(add(p, [0.5, 0], u(r * 0.5)), u(1.4 * k), RITUAL.goldLight, 0.9 * a);
    return s;
  };

  /** Each ritual's land patch. @type {Record<string, (p: Pt, a?: number, k?: number) => string>} */
  const PATCH = {
    "frozen-soil": rime,
    "muddy-terrain": mud,
    quicksand: sand,
    brambles: thorns,
    conflagration: embers,
    "greater-conflagration": greaterEmbers,
    winter: frost,
    tranquility: stillWater,
    "natures-renewal": sprouts,
    equinox: balance,
  };
  /** The land patch for `id` at `p`, `a` its alpha, `k` its growth (1 full). @param {string} id @param {Pt} p */
  const patch = (id, p, a = 1, k = 1) => PATCH[id]?.(p, a, k) ?? "";
  /** The patch's footprint radius in u, for the renderer note and the stack. @type {Record<string, number>} */
  const PATCH_R = {
    "frozen-soil": 10.2,
    "muddy-terrain": 9.4,
    quicksand: 8,
    brambles: 9.5,
    conflagration: 7,
    "greater-conflagration": 8.6,
    winter: 8,
    tranquility: 8,
    "natures-renewal": 7,
    equinox: 8,
  };

  // ---- the token in the halo --------------------------------------------------------

  /** The tokens a later board adds, keyed on `creatureSkillId`, as it adds to `PATCH`. @type {Record<string, (h: Pt, a: number) => string>} */
  const TOKEN = {};
  /** The colour of the bits a later board's killed patch throws, keyed as `PATCH`. @type {Record<string, string>} */
  const BITS = {};

  /**
   * The ritual's token, the patch in small, drawn inside the stag's halo
   * ring: a 7 u thing on the ink disc that the halo already holds. Keyed on
   * `creatureSkillId`; the same ten as the patches, so the eye learns one
   * set.
   * @param {string} id @param {Pt} h the halo centre
   */
  const token = (id, h, a = 1) => {
    const later = TOKEN[id];
    if (later !== undefined) return later(h, a);
    const r = u(2.9);
    let s = dot(h, u(3.6), RITUAL.ink, 0.8 * a);
    switch (id) {
      case "frozen-soil": {
        const pts = Array.from({ length: 6 }, (_, i) => on(h, r, (i / 6) * TAU + 0.5));
        s += polygon(pts, RITUAL.rime, RITUAL.rimeDark, u(0.5), a);
        s += poly([h, on(h, r * 0.8, 1.2)], RITUAL.crack, u(0.5), a);
        s += poly([h, on(h, r * 0.8, 3.4)], RITUAL.crack, u(0.5), a);
        break;
      }
      case "muddy-terrain":
        s += ell(h, r, r * 0.75, RITUAL.mud, a);
        s += ell(add(h, LIGHT, r * 0.35), r * 0.4, r * 0.18, RITUAL.wet, 0.8 * a);
        break;
      case "quicksand":
        s += dot(h, r, RITUAL.sand, a);
        s += ring(h, r, RITUAL.elite, u(0.5), a);
        s += dot(h, r * 0.3, RITUAL.sandDark, a);
        break;
      case "brambles":
        s += ring(h, r * 0.8, RITUAL.cane, u(0.9), a);
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * TAU + 0.3;
          s += poly([on(h, r * 0.8, t), on(h, r * 1.25, t)], RITUAL.thorn, u(0.5), a);
        }
        break;
      case "conflagration":
        s += dot(h, r * 0.9, RITUAL.ember, a);
        s += dot(add(h, LIGHT, r * 0.3), r * 0.4, RITUAL.emberTip, a);
        break;
      case "greater-conflagration":
        s += dot(h, r, RITUAL.ember, a);
        s += dot(h, r * 0.5, "#ffffff", a);
        s += ring(h, r, RITUAL.elite, u(0.5), a);
        break;
      case "winter":
        for (let i = 0; i < 3; i++) {
          const t = (i / 3) * Math.PI;
          s += poly([on(h, r, t), on(h, r, t + Math.PI)], RITUAL.snow, u(0.7), a);
        }
        break;
      case "tranquility":
        s += ell(h, r, r * 0.7, RITUAL.still, a);
        s += ell(
          h,
          r,
          r * 0.7,
          "none",
          1,
          ` stroke="${RITUAL.stillLit}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(a)}"`,
        );
        s += ell(add(h, LIGHT, r * 0.3), r * 0.45, r * 0.15, RITUAL.mirror, 0.8 * a);
        break;
      case "natures-renewal": {
        const b = add(h, [0, 1], r * 0.9);
        s += poly([b, add(b, [0, -1], r * 1.7)], RITUAL.sprout, u(0.6), a);
        s += poly([add(b, [0, -1], r), add(b, [-0.9, -1.5], r)], RITUAL.sproutLit, u(1), a);
        s += poly([add(b, [0, -1], r), add(b, [0.9, -1.5], r)], RITUAL.sprout, u(1), a);
        break;
      }
      case "equinox":
        s += `<path d="M ${f(h[0])} ${f(h[1] - r)} A ${f(r)} ${f(r)} 0 0 0 ${f(h[0])} ${f(h[1] + r)} Z" fill="${RITUAL.day}" fill-opacity="${f(a)}"/>`;
        s += `<path d="M ${f(h[0])} ${f(h[1] - r)} A ${f(r)} ${f(r)} 0 0 1 ${f(h[0])} ${f(h[1] + r)} Z" fill="${RITUAL.night}" fill-opacity="${f(a)}"/>`;
        s += ring(h, r, RITUAL.elite, u(0.5), a);
        break;
      default:
        break;
    }
    return s;
  };

  // ---- the stag, the renderer's, for context ----------------------------------------------

  /** The halo centre of a stag at `b` facing `fx` (+1 east, -1 west). @param {Pt} b */
  const haloOf = (b, fx = 1) => /** @type {Pt} */ ([b[0] + fx * u(HALO[0]), b[1] - u(HALO[1])]);

  /**
   * The renderer's nature spirit (#4430 D): a gold antlered stag in side
   * view, its team rim, a halo ring behind its head, two motes. Drawn from
   * the 4428 study's path, 0.9 u per path unit, hooves on `b`. Context only:
   * the ritual's art never repaints it.
   * @param {Pt} b @param {number} fx facing, +1 east or -1 west @param {string} team
   */
  const stag = (b, fx, team, a = 1) => {
    const k = u(0.9);
    const body =
      "M-13 -20C-13 -26 -4 -26 3 -25C6 -30 9 -34 12 -35L16 -37L21 -35L19 -32L14 -31C12 -28 10 -25 11 -21L10 -10L7 -10L7 -17L-4 -17L-5 -10L-8 -10L-8 -17L-11 -10L-14 -10Z";
    const antlers = "M14 -37L11 -44L8 -47M11 -44L14 -48M16 -37L18 -44L21 -47M18 -44L15 -48";
    const grad = `rg${f(b[0])}${f(b[1])}`.replace(/\./g, "");
    return (
      `<g transform="translate(${f(b[0])} ${f(b[1] + 10 * k)}) scale(${f(fx * k)} ${f(k)})" opacity="${f(a)}">` +
      `<defs><linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${RITUAL.goldLight}"/><stop offset="1" stop-color="${RITUAL.gold}"/></linearGradient></defs>` +
      `<ellipse cx="0" cy="-9" rx="16" ry="4.5" fill="#000" opacity=".3"/>` +
      `<circle cx="14" cy="-38" r="9" fill="none" stroke="${RITUAL.gold}" stroke-width="1.6" opacity=".8"/>` +
      `<path d="${antlers}" stroke="${team}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/><path d="${antlers}" stroke="${RITUAL.goldLight}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
      `<path d="${body}" fill="none" stroke="${team}" stroke-width="4.2" stroke-linejoin="round" opacity=".9"/><path d="${body}" fill="url(#${grad})" stroke="${RITUAL.ink}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<circle cx="18" cy="-35" r="1.2" fill="${RITUAL.ink}"/>` +
      `<circle cx="-10" cy="-34" r="1.3" fill="${RITUAL.goldLight}" opacity=".9"/><circle cx="-4" cy="-40" r="1" fill="${RITUAL.goldLight}" opacity=".9"/>` +
      `</g>`
    );
  };

  /**
   * The renderer's range ring (#3306) round a spirit: solid green, 1.5 px,
   * alpha 0.18 (0.45 focused). At 1190 u it leaves every panel; drawn to
   * situate.
   * @param {Pt} b
   */
  const reachRing = (b, hot = false, R = REACH) => ring(b, u(R), "#76c96f", 1.5, hot ? 0.45 : 0.18);

  // ---- the planting (the cast) ----------------------------------------------------------

  /** The spot on the floor the planting opens at: just past the Ranger's rim toward `t`, a little low, so it is read at the feet. @param {Pt} c @param {Pt} t */
  const plantSpot = (c, t) => add(add(c, dir(c, t), u(BODY + 5)), [0, 1], u(4));
  /** The Ranger's near hand lowered toward the ground, `k` of the way (0 at the hip, 1 at the spot). @param {Pt} c @param {Pt} t */
  const lowHand = (c, t, k) => {
    const hip = add(add(c, dir(c, t), u(BODY - 2)), [0, 1], u(2));
    const spot = plantSpot(c, t);
    return /** @type {Pt} */ ([hip[0] + (spot[0] - hip[0]) * k, hip[1] + (spot[1] - hip[1]) * k]);
  };
  /**
   * The planting: over the cast's `progress` a gold ring opens on the floor at
   * the spot (r 2 to 9 u), four short gold ticks round it come up as its
   * seed-lines, and the ritual's token sinks from the Ranger's hand into the
   * ring. Ground part: the ring. Air part: the hand and the token. Released
   * (`k` 1): the ring closes to a point in 0.15 s. Stopped: the ring fades,
   * the token is gone.
   * @param {string} id @param {Pt} c @param {Pt} t @param {number} k progress
   */
  const planting = (id, c, t, k, a = 1) => {
    const spot = plantSpot(c, t);
    const r = u(2 + 7 * k);
    let g = ell(spot, r, r * 0.7, RITUAL.gold, 0.12 * a);
    g += ell(
      spot,
      r,
      r * 0.7,
      "none",
      1,
      ` stroke="${RITUAL.gold}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(0.85 * a)}"`,
    );
    for (let i = 0; i < 4; i++) {
      const t0 = (i / 4) * TAU + 0.8;
      const q = /** @type {Pt} */ ([spot[0] + Math.cos(t0) * r, spot[1] + Math.sin(t0) * r * 0.7]);
      g += poly([q, add(q, [0, -1], u(1.2 + 2.2 * k))], RITUAL.goldLight, u(0.8), 0.9 * a);
    }
    return g;
  };
  /** The planting's air part: the token in the lowered hand. @param {string} id @param {Pt} c @param {Pt} t @param {number} k */
  const plantingHand = (id, c, t, k, a = 1) => {
    const h = lowHand(c, t, k);
    return dot(h, u(2.2), RITUAL.goldLight, 0.9 * a) + token(id, add(h, [0, -1], u(4.2)), a);
  };
  /** The release: the ring snapped to a point, 150 ms, `k` its fade. @param {Pt} c @param {Pt} t */
  const planted = (c, t, k = 0.5) => {
    const spot = plantSpot(c, t);
    return (
      dot(spot, u(2.4 * (1 - k)), RITUAL.goldLight, 0.9 * (1 - k)) +
      ring(spot, u(3 + 4 * k), RITUAL.gold, u(0.8), 0.6 * (1 - k))
    );
  };

  // ---- the arrival and the ends -----------------------------------------------------------

  /**
   * The arrival, 400 ms, at the renderer's first sight of a new nature
   * spirit: the patch opens from its centre (`k` its growth), inside a gold
   * ring that widens from 6 to 22 u and fades, with four motes rising. Ground
   * part: patch and ring. Reduced motion: the patch full, the ring at 0.5,
   * one frame.
   * @param {string} id @param {Pt} b @param {number} k
   */
  const arrival = (id, b, k) => {
    const r = u(6 + 16 * k);
    let s = patch(id, b, 1, Math.min(1, k * 1.3));
    s += ell(
      b,
      r,
      r * 0.7,
      "none",
      1,
      ` stroke="${RITUAL.gold}" stroke-width="${f(u(1.4 * (1 - k * 0.6)))}" stroke-opacity="${f(0.9 * (1 - k))}"`,
    );
    return s;
  };
  /** The arrival's air part: four motes rising off the patch, `k` their climb. @param {Pt} b @param {number} k */
  const arrivalMotes = (b, k) => {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * TAU + 0.9;
      const q = add(add(b, [Math.cos(t), Math.sin(t) * 0.7], u(5 + 3 * k)), [0, -1], u(4 + 18 * k));
      s += dot(q, u(1.3 * (1 - k * 0.5)), RITUAL.goldLight, 0.9 * (1 - k));
    }
    return s;
  };
  /**
   * The plain end, 400 ms: an expiry or a replacement (nothing is sent; the
   * body is gone next snapshot). The patch closes to its centre (`k` its
   * progress), and four motes rise off it, the arrival run backward.
   * @param {string} id @param {Pt} b @param {number} k
   */
  const ending = (id, b, k) => patch(id, b, 1 - k * 0.6, 1 - k);
  /**
   * The killed end, 500 ms, on `death` in the killer's message: the patch
   * cracks (three dark seams) and six bits of it are thrown flat to r+8,
   * fading. The stag's own death is the renderer's.
   * @param {string} id @param {Pt} b @param {number} k
   */
  const cracked = (id, b, k) => {
    let s = patch(id, b, 1 - k * 0.7, 1);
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
      const fill =
        BITS[id] ??
        (id === "brambles"
          ? RITUAL.cane
          : id === "winter"
            ? RITUAL.snow
            : id === "frozen-soil"
              ? RITUAL.rime
              : id === "tranquility"
                ? RITUAL.stillLit
                : id === "natures-renewal"
                  ? RITUAL.turfLit
                  : id.includes("conflagration")
                    ? RITUAL.ember
                    : id === "quicksand"
                      ? RITUAL.sand
                      : id === "equinox"
                        ? RITUAL.day
                        : RITUAL.mudLit);
      s += polygon(
        [q, add(q, [1, 0.3], u(1.6)), add(q, [0.4, 1], u(1.6))],
        fill,
        RITUAL.ink,
        u(0.4),
        0.9 * (1 - k),
      );
    }
    return s;
  };

  // ---- the two payoffs ----------------------------------------------------------------

  /**
   * Brambles' payoff, 500 ms, on the hit with `damage` and `applied`
   * bleeding on a knocked body: five canes rise round the lying body's far
   * rim (never over the body), each with two thorns, and board H's bleed,
   * two red drops, off the near rim. Air part, inside r+8 of the lying body.
   * @param {Pt} t the knocked body @param {number} k
   */
  const brambleThorns = (t, k = 0.5) => {
    const d = /** @type {Pt} */ ([t[0], t[1] + u(6)]); // the lying pose's centre
    const rx = u(BODY) * 1.25,
      ry = u(BODY) * 0.55;
    let s = "";
    for (let i = 0; i < 5; i++) {
      const th = Math.PI + 0.35 + (i / 4) * (Math.PI - 0.7);
      const foot = /** @type {Pt} */ ([
        d[0] + Math.cos(th) * (rx + u(1.5)),
        d[1] + Math.sin(th) * (ry + u(1.5)),
      ]);
      const h = u(3 + 5 * Math.min(1, k * 1.6)) * (i === 2 ? 1.2 : 1);
      const lean = (i - 2) * 0.35;
      const top = add(foot, [lean, -1], h);
      const mid = add(foot, [lean * 0.4, -1], h * 0.55);
      s += poly([foot, mid, top], RITUAL.caneDark, u(2), 0.95);
      s += poly([foot, mid, top], RITUAL.cane, u(1.1), 0.95);
      for (const side of [-1, 1])
        s += poly([mid, add(mid, [side, -0.3], u(1.6))], RITUAL.thorn, u(0.7), 0.95);
      s += poly([top, add(top, [lean * 0.3, -1], u(1.4))], RITUAL.thorn, u(0.7), 0.95);
    }
    s += T.bleed(t, 1);
    return s;
  };

  /**
   * Quicksand's payoff, 300 ms, on a hit with `energyLost` under
   * ranger.quicksand: a small sand whorl at the bearer's feet (ground part,
   * 8 u) with one Energy mote going down it (air part). Tiny and brief: it
   * fires on every skill and every swing in reach.
   * @param {Pt} t the bearer @param {number} k
   */
  const sink = (t, k = 0.5) => {
    const ft = add(t, [0, 1], u(BODY + 1));
    const r = 4 * (0.6 + 0.4 * Math.min(1, k * 2));
    let s = ell(ft, u(r), u(r * 0.6), RITUAL.sand, 0.9 * (1 - k * 0.5));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 18; i++) {
      const th = (i / 18) * TAU * 1.5;
      const rr = u(r * 0.85) * (1 - i / 20);
      pts.push([ft[0] + Math.cos(th) * rr, ft[1] + Math.sin(th) * rr * 0.6]);
    }
    s += poly(pts, RITUAL.sandDark, u(0.6), 0.9 * (1 - k * 0.5));
    return s;
  };
  /** The sink's air part: the Energy mote, down the whorl toward the centre. @param {Pt} t @param {number} k */
  const sinkMote = (t, k = 0.5) => {
    const ft = add(t, [0, 1], u(BODY + 1));
    const th = k * TAU * 1.5;
    const rr = u(3.4) * (1 - k);
    const q = /** @type {Pt} */ ([
      ft[0] + Math.cos(th) * rr,
      ft[1] + Math.sin(th) * rr * 0.6 - u(3 * (1 - k)),
    ]);
    return (
      dot(q, u(1.4 * (1 - k * 0.4)), RITUAL.energy, 0.95 * (1 - k * 0.5)) +
      dot(q, u(0.7), "#ffffff", 0.9 * (1 - k))
    );
  };

  return {
    ...T,
    RITUAL,
    REACH,
    STAG_TALL,
    HALO,
    HALO_R,
    poly,
    polygon,
    dot,
    litRim,
    plate,
    rime,
    mud,
    sand,
    thorns,
    embers,
    greaterEmbers,
    frost,
    stillWater,
    sprouts,
    balance,
    PATCH,
    PATCH_R,
    patch,
    token,
    haloOf,
    stag,
    reachRing,
    plantSpot,
    lowHand,
    planting,
    plantingHand,
    TOKEN,
    BITS,
    planted,
    arrival,
    arrivalMotes,
    ending,
    cracked,
    brambleThorns,
    sink,
    sinkMote,
    VENOM,
    TRAP,
  };
};
