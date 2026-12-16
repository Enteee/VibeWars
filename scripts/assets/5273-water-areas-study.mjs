// #5299 Water Magic areas and wards: the signature study board for the
// groundAura hook. Seven skills (Maelstrom, Ward Against Harm, Teinai's
// Heat, Deep Freeze, Frozen Burst, Mirror of Ice, Rust), four beats each,
// then a row of wards with bodies on their edges and two wards overlapping,
// a light-floor row and a dark-floor row. The ice is the #5296 vocabulary
// (water-study-vocab.mjs): white with a teal shadow, shards, mist with a
// rim, frost creep at the feet. Teinai's Heat is the #5279 Fire language.
//
// A ward sits on the ground for ten seconds in the middle of a fight, so
// its edge is the read (who is inside) and its inside is calm. The edge is
// a ring of standing crystals over a deep / teal / ice line; the generic
// pool and its edge (ground-effect-look.ts) stay under it at their own
// alpha, so the ward reads as a ward from across the arena and as this
// ward up close.
//
// Two scales: the areas at 0.9 px per unit (a 109 u ward is 98 px to its
// edge and fits a panel whole), Rust, Maelstrom and every onBody read at
// 1.4 px per unit, as the strikes board drew them.
//
// Run: node scripts/assets/5273-water-areas-study.mjs
import { fireVocab } from "./fire-study-vocab.mjs";
import {
  C,
  blob,
  body,
  disc,
  f,
  line,
  panel,
  poly,
  prng,
  render,
  text,
} from "./skill-signature-study-lib.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {ReturnType<typeof waterVocab>} Vocab */
/** @typedef {ReturnType<typeof fireVocab>} FireKit */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */

const S = 1.4;
const SA = 0.9;
const PW = 250;
const PH = 220;
const V = waterVocab(S);
const A = waterVocab(SA);
const FA = fireVocab(SA);
const { WATER, TRAIN, HALL, RIVER_ICE, WET_SAND, BODY, TAU } = V;

/** The generic pools under every area (ground-effect-look.ts): the pale ward pool under a solid edge, the hex violet under a dashed one. */
const POOL = { help: "#78c8ff", helpEdge: "#aae1ff", harm: "#a77bff" };
/** Teinai's Heat: the Fire slice's ember orange, hot yellow and pale, and the brown-orange the rim cools to. No red. */
const WARM = { rim: C.dangerDeep, hot: C.dangerHot, pale: "#ffe890", cool: "#8a4a22" };
/** Rust: a corrosive teal-green splash and flaky teal-brown patches. Not frost, so it reads as its own hex. */
const RUST = {
  splash: "#3f9a7a",
  drop: "#7fcfae",
  patch: "#4e5a44",
  flake: "#8c6a3c",
  pit: "#2f4436",
};

const R_ADJ = 40;
const R_NEAR = 81;
const R_AREA = 109;

/**
 * The area vocabulary at one scale: pools, the vortex, the ward's crystal
 * edge and glyph, the heat dome, the frost nova, the rime floor, the ice
 * panes, the three new slow reads and Rust's corrosion.
 * @param {Vocab} W
 */
const kit = (W) => {
  const {
    u,
    shard,
    shatter,
    glitter,
    mist,
    curl,
    feetShadow,
    feetAt,
    flake,
    splash,
    wetMark,
    mote,
    hand,
    feet,
    hexHalo,
    fallen,
  } = W;
  const px = u(1);
  const WC = W.WATER;

  /** @param {Pt} c @param {number} r @param {string} col @param {number} w @param {number} a @param {string} [dash] */
  const ring = (c, r, col, w, a, dash = "") =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

  /** A closed hexagon at `r` round `c`, turned by `rot`. @param {Pt} c @param {number} r @param {number} rot */
  const hexagon = (c, r, rot) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * TAU + rot;
      pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
    }
    return pts;
  };

  /**
   * The generic pool as the renderer draws it under every area: help is the
   * pale ward pool (0.15) under a 2 u solid edge (0.6); harm the hex violet
   * (0.1) under a dashed edge. `share` is the art's poolShare.
   * @param {Pt} c @param {number} R @param {"help" | "harm"} kind @param {number} [share]
   */
  const genericPool = (c, R, kind, share = 1) =>
    kind === "help"
      ? disc(c[0], c[1], R, POOL.help, 0.15 * share) + ring(c, R, POOL.helpEdge, u(2), 0.6 * share)
      : disc(c[0], c[1], R, POOL.harm, 0.1 * share) +
        ring(c, R, POOL.harm, u(2), 0.9 * share, `${f(u(9))} ${f(u(6))}`);

  /** A faint cold glow at the caster's hand: what every Water cast starts with. @param {Pt} h @param {Rnd} rnd */
  const coldHand = (h, rnd) => mist(h, u(6.5), 0.9, rnd) + glitter(h, 7, u(5.5), rnd, 0.95);

  // ---- Maelstrom --------------------------------------------------------------

  /**
   * The vortex: teal water darkening to a deep eye with a lit rim, three
   * foam arms spiralling inward, ripples at the rim. `surge` 0..1 is the
   * pulse: the arms whiten and spray flies off them.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} [surge] @param {number} [a]
   */
  const vortex = (c, R, rnd, surge = 0, a = 1) => {
    let s =
      disc(c[0], c[1], R * 0.97, WC.teal, 0.22 * a) + disc(c[0], c[1], R * 0.6, WC.deep, 0.3 * a);
    const phase = rnd() * TAU;
    for (let i = 0; i < 3; i++) {
      const pts = /** @type {Pt[]} */ ([]);
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        const r = R * (0.96 - 0.72 * t);
        const ang = phase + (i / 3) * TAU + t * TAU * 0.75;
        pts.push([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]);
      }
      s += line(pts, WC.deep, u(3.2), 0.6 * a);
      s += line(pts, WC.pale, u(2.4), 0.9 * a);
      s += line(pts.slice(0, 9), WC.core, u(1), (0.6 + 0.4 * surge) * a);
      for (let k = 0; k < 5; k++) {
        const p = /** @type {Pt} */ (pts[k * 2] ?? [0, 0]);
        s += disc(
          p[0] + (rnd() - 0.5) * u(4),
          p[1] + (rnd() - 0.5) * u(4),
          u(0.9 + rnd()),
          WC.ice,
          0.8 * a,
        );
      }
    }
    s += disc(c[0], c[1], R * 0.22, WC.deep, 0.95 * a);
    s += ring(c, R * 0.22, WC.rim, u(1.1), 0.85 * a);
    s += ring(c, R * 0.15, WC.wet, u(1.4), 0.9 * a);
    s += ring(c, R * 0.86, WC.pale, u(0.8), 0.35 * a);
    s += ring(c, R, WC.ice, u(1), 0.6 * a);
    if (surge > 0) {
      // spray off the arms: short white streaks flung along the tangent and up.
      for (let j = 0; j < 14; j++) {
        const ang = rnd() * TAU;
        const r0 = R * (0.72 + rnd() * 0.24);
        const p0 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * r0, c[1] + Math.sin(ang) * r0]);
        const t = ang + TAU / 4;
        const len = u(5 + rnd() * 7) * surge;
        const p1 = /** @type {Pt} */ ([
          p0[0] + Math.cos(t) * len,
          p0[1] + Math.sin(t) * len - u(3) * surge,
        ]);
        s += line([p0, p1], WC.core, u(1), 0.9 * a) + disc(p1[0], p1[1], u(1.1), WC.ice, 0.95 * a);
      }
    }
    return s;
  };

  /** The wet sheen a Maelstrom leaves, drying: a dark disc with a lit rim and two faint ripples. @param {Pt} c @param {number} R @param {number} a */
  const wetSheen = (c, R, a) =>
    disc(c[0], c[1], R * 0.95, WC.wet, 0.4 * a) +
    ring(c, R * 0.95, WC.rim, u(0.9), 0.45 * a) +
    ring(c, R * 0.6, WC.pale, u(0.8), 0.25 * a) +
    ring(c, R * 0.3, WC.pale, u(0.7), 0.2 * a);

  // ---- the ward ---------------------------------------------------------------

  /** The ward's edge line under its crystals: deep 3.2 u, teal 1.6, ice 0.8. The read that says who is inside. @param {Pt} c @param {number} R @param {number} [a] */
  const wardEdge = (c, R, a = 1) =>
    ring(c, R, WC.deep, u(3.2), 0.75 * a) +
    ring(c, R, WC.teal, u(1.6), 0.9 * a) +
    ring(c, R, WC.ice, u(0.8), 0.9 * a);

  /**
   * Standing ice crystals round the edge, one every 11 u, 8 to 14 u tall,
   * leaning a little outward, drawn far side first. `k` is their height
   * (growing in, sinking out); `melt` puts a wet mark under each and fades them.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {boolean} [melt]
   */
  const crystals = (c, R, rnd, k = 1, a = 1, melt = false) => {
    const n = Math.round((TAU * R) / u(11));
    /** @type {Array<{ base: Pt, len: number, dir: number, glint: boolean }>} */
    const list = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + (rnd() - 0.5) * 0.08;
      const base = /** @type {Pt} */ ([c[0] + Math.cos(ang) * R, c[1] + Math.sin(ang) * R]);
      const len = u(8 + rnd() * 6) * k;
      list.push({
        base,
        len,
        dir: Math.atan2(-1 + Math.sin(ang) * 0.1, Math.cos(ang) * 0.3),
        glint: i % 2 === 0,
      });
    }
    list.sort((p, q) => p.base[1] - q.base[1]);
    let s = "";
    for (const x of list) {
      if (melt) s += wetMark([x.base[0], x.base[1] + u(1)], u(3.5), 0.55 * a, rnd);
      s += shard(x.base, x.len, x.len * 0.42, x.dir, a * (melt ? 0.6 : 1), x.glint);
    }
    return s;
  };

  /** The frost glyph across the floor: two hexagons, six spokes and a hub, pale at 0.16 or less. Faint on purpose: the inside stays calm. @param {Pt} c @param {number} R @param {number} [a] */
  const glyph = (c, R, a = 1) => {
    let s =
      line(hexagon(c, R * 0.58, 0), WC.pale, u(1.3), 0.16 * a) +
      line(hexagon(c, R * 0.36, TAU / 12), WC.pale, u(1), 0.12 * a) +
      ring(c, R * 0.14, WC.pale, u(1), 0.16 * a);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU;
      s += line(
        [
          [c[0] + Math.cos(ang) * R * 0.14, c[1] + Math.sin(ang) * R * 0.14],
          [c[0] + Math.cos(ang) * R * 0.58, c[1] + Math.sin(ang) * R * 0.58],
        ],
        WC.pale,
        u(1),
        0.12 * a,
      );
    }
    return s;
  };

  /** Slow white motes rising inside the ward, 4 to 26 u up. @param {Pt} c @param {number} R @param {number} n @param {Rnd} rnd @param {number} [a] */
  const wardMotes = (c, R, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        d = Math.sqrt(rnd()) * R * 0.8;
      const gx = c[0] + Math.cos(ang) * d,
        gy = c[1] + Math.sin(ang) * d;
      const lift = u(4 + rnd() * 22);
      s += mote([gx, gy - lift], [gx, gy - lift + u(5)], a * (0.5 + rnd() * 0.5));
    }
    return s;
  };

  /** The whole ward at `k` of its height, with its motes unless `still`. @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ k?: number, a?: number, still?: boolean, share?: number }} [o] */
  const ward = (c, R, rnd, o = {}) =>
    genericPool(c, R, "help", o.share ?? 1) +
    glyph(c, R, o.a ?? 1) +
    wardEdge(c, R, o.a ?? 1) +
    crystals(c, R, rnd, o.k ?? 1, o.a ?? 1) +
    (o.still ? "" : wardMotes(c, R, 8, rnd, o.a ?? 1));

  // ---- Teinai's Heat ----------------------------------------------------------

  /**
   * The heat dome, as Searing Heat drew it: a pale fill, an inner haze band,
   * an orange rim 4 u at 0.35, hot 1.8 at 0.7, a pale hairline. `cool` 0..1
   * is the ward's end: the hot line goes, the rim turns brown-orange.
   * @param {Pt} c @param {number} R @param {number} [a] @param {number} [cool]
   */
  const heatDome = (c, R, a = 1, cool = 0) =>
    disc(c[0], c[1], R, WARM.pale, 0.06 * a) +
    ring(c, R * 0.9, WARM.rim, R * 0.2, 0.12 * a * (1 - cool)) +
    ring(c, R * 0.97, cool > 0 ? WARM.cool : WARM.rim, u(4), 0.35 * a) +
    ring(c, R * 0.985, WARM.hot, u(1.8), 0.7 * a * (1 - cool)) +
    ring(c, R * 0.985, WARM.pale, u(0.6), 0.6 * a);

  /** Heat shimmer: `n` thin pale zigzag ticks over `spread` round `c`, 5 to 9 u tall, at 0.18 to 0.36. @param {Pt} c @param {number} spread @param {number} n @param {Rnd} rnd @param {number} [a] */
  const shimmer = (c, spread, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU;
      const d = Math.sqrt(rnd()) * spread;
      const x = c[0] + Math.cos(ang) * d,
        y = c[1] + Math.sin(ang) * d * 0.6 - u(4 + rnd() * 10);
      const h = u(5 + rnd() * 4);
      s += line(
        [
          [x, y],
          [x + u(1.2), y - h * 0.33],
          [x - u(1.2), y - h * 0.66],
          [x, y - h],
        ],
        WARM.pale,
        u(0.7),
        (0.18 + rnd() * 0.18) * a,
      );
    }
    return s;
  };

  /** Teinai's Heat whole: the dashed harmful pool, the dome, shimmer and drifting embers. @param {Pt} c @param {number} R @param {Rnd} rnd @param {{ a?: number, still?: boolean, cool?: number }} [o] */
  const heatWard = (c, R, rnd, o = {}) =>
    genericPool(c, R, "harm", 0.5) +
    heatDome(c, R, o.a ?? 1, o.cool ?? 0) +
    (o.still
      ? ""
      : shimmer(c, R * 0.85, 14, rnd, (o.a ?? 1) * (1 - (o.cool ?? 0))) +
        FA.embers(c[0], c[1], 10, R * 0.8, u(24), rnd));

  // ---- Deep Freeze, Frozen Burst, Mirror of Ice ------------------------------------

  /**
   * The rime Deep Freeze leaves across its area: an ice disc, a pale heart,
   * a teal ring, flat shards lying round the fringe, flakes and glitter.
   * @param {Pt} c @param {number} R @param {Rnd} rnd @param {number} [a]
   */
  const rimeFloor = (c, R, rnd, a = 1) => {
    let s =
      disc(c[0], c[1], R, WC.ice, 0.22 * a) +
      disc(c[0], c[1], R * 0.6, WC.pale, 0.12 * a) +
      ring(c, R, WC.teal, u(1.4), 0.6 * a) +
      ring(c, R * 0.985, WC.ice, u(0.6), 0.7 * a);
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU + (rnd() - 0.5) * 0.2;
      const r0 = R * (0.82 + rnd() * 0.12);
      const base = /** @type {Pt} */ ([c[0] + Math.cos(ang) * r0, c[1] + Math.sin(ang) * r0]);
      const len = u(4 + rnd() * 3);
      s += shard(base, len, len * 0.5, ang + (rnd() - 0.5) * 0.4, a * 0.9, i % 3 === 0);
    }
    for (let i = 0; i < 8; i++) {
      const ang = rnd() * TAU,
        d = Math.sqrt(rnd()) * R * 0.7;
      s += flake([c[0] + Math.cos(ang) * d, c[1] + Math.sin(ang) * d], u(1.6 + rnd()), a * 0.8);
    }
    return s + glitter(c, 10, R * 0.6, rnd, 0.6 * a);
  };

  /**
   * Frozen Burst's nova at `k` of its radius: a ring of shards pointing
   * outward, a pale ring at their backs fading as it widens, mist at the centre.
   * @param {Pt} c @param {number} R @param {number} k @param {Rnd} rnd @param {number} [a]
   */
  const nova = (c, R, k, rnd, a = 1) => {
    const r = R * k;
    let s =
      ring(c, r * 0.92, WC.teal, u(2.6), 0.55 * (1 - k * 0.4) * a) +
      ring(c, r, WC.ice, u(2.2), 0.85 * (1 - k * 0.4) * a);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + (rnd() - 0.5) * 0.15;
      const base = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * r * 0.9,
        c[1] + Math.sin(ang) * r * 0.9,
      ]);
      const len = u(11 + rnd() * 4);
      s += shard(base, len, len * 0.42, ang, a, i % 2 === 0);
    }
    s += mist([c[0], c[1] + u(6)], u(10), 0.7 * (1 - k * 0.5), rnd);
    return s + glitter(c, 12, r, rnd, 0.7 * a);
  };

  /**
   * A flat pane of ice standing on the ground at `p`, `h` tall, `w` wide,
   * skewed a little: an ice face, a teal facet strip, a glint along the top.
   * @param {Pt} p @param {number} h @param {number} w @param {number} [a]
   */
  const pane = (p, h, w, a = 1) => {
    const sk = w * 0.18;
    const bl = /** @type {Pt} */ ([p[0] - w / 2, p[1]]);
    const br = /** @type {Pt} */ ([p[0] + w / 2, p[1]]);
    const tr = /** @type {Pt} */ ([p[0] + w / 2 + sk, p[1] - h]);
    const tl = /** @type {Pt} */ ([p[0] - w / 2 + sk, p[1] - h]);
    const fl = /** @type {Pt} */ ([p[0] + w * 0.18, p[1]]);
    const ft = /** @type {Pt} */ ([p[0] + w * 0.18 + sk, p[1] - h]);
    return (
      poly([bl, br, tr, tl], WC.ice, 0.92 * a) +
      poly([fl, br, tr, ft], WC.teal, 0.85 * a) +
      line([tl, tr], WC.hi, u(0.5), 0.75 * a) +
      line([bl, tl, tr, br], WC.core, u(0.4), 0.9 * a)
    );
  };

  /** A pane shattering: a white flash, twelve shards flung to `R`, glitter. @param {Pt} p @param {number} R @param {Rnd} rnd @param {number} [a] */
  const paneShatter = (p, R, rnd, a = 1) =>
    disc(p[0], p[1] - u(6), R * 0.35, WC.core, 0.35 * a) +
    disc(p[0], p[1] - u(6), R * 0.14, WC.core, 0.8 * a) +
    shatter([p[0], p[1] - u(4)], 12, u(3), R, u(9), rnd, a) +
    glitter(p, 10, R * 0.7, rnd, 0.9 * a);

  // ---- the slow reads (feet marks, after the body, as the #5296 bands) -----------

  const BAND_A0 = TAU * 0.08;
  const BAND_A1 = TAU * 0.42;

  /** The band's underline: the feet shadow and the ice line on the rim, as frostBand draws them. @param {Pt} b @param {number} [a] @param {number} [w] */
  const bandLine = (b, a = 1, w = 2.2) => {
    const rim = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 14; i++)
      rim.push(feetAt(b, BAND_A0 + ((BAND_A1 - BAND_A0) * i) / 14, 0.98));
    return feetShadow(b, BAND_A0, BAND_A1, a) + line(rim, WC.ice, u(w), a * 0.95);
  };

  /** Deep Freeze: thick rounded rime, lumps of ice along the shins over a wide band and a second arc. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const roundedRime = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a, 4);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const p = feetAt(b, ang, 0.97);
      const rr = u(3 + rnd() * 1.6);
      s += disc(p[0] + rr * 0.3, p[1] + rr * 0.25, rr, WC.teal, 0.9 * a);
      s += disc(p[0], p[1] - rr * 0.2, rr, WC.ice, 0.95 * a);
      s += disc(p[0] - rr * 0.35, p[1] - rr * 0.5, rr * 0.4, WC.core, 0.9 * a);
    }
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++)
      inner.push(feetAt(b, BAND_A0 + 0.04 + ((BAND_A1 - BAND_A0 - 0.08) * i) / 10, 0.8));
    s += line(inner, WC.ice, u(1.2), 0.6 * a);
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(8), a * 0.9, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(6), a * 0.7, rnd, -1);
    return s;
  };

  /** Frozen Burst: needle crystals, twelve thin shards 6 to 10 u straight up off the shins. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const needles = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const base = feetAt(b, ang, 0.96);
      const len = u(6 + rnd() * 4);
      s += shard(base, len, u(1.3), -TAU / 4 + (rnd() - 0.5) * 0.16, a, i % 3 === 0);
    }
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(7), a * 0.8, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(5), a * 0.6, rnd, -1);
    return s;
  };

  /** Mirror of Ice: flat glassy panes, five, 7 to 9 u tall, leaning on the shins, each with its glint. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const glassPanes = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const p = feetAt(b, ang, 0.95);
      s += pane(p, u(7 + rnd() * 2), u(5 + rnd()), a);
    }
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(7), a * 0.8, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(5), a * 0.6, rnd, -1);
    return s;
  };

  // ---- Rust -------------------------------------------------------------------

  /** The Water splash in corrosion colours: teal-green water, pale green drops, with brown flecks. @param {Pt} b @param {number} r @param {Rnd} rnd @param {number} [a] */
  const corrosionSplash = (b, r, rnd, a = 1) => {
    let s = splash(b, r, rnd, a)
      .replaceAll(WC.teal, RUST.splash)
      .replaceAll(WC.ice, RUST.drop)
      .replaceAll(WC.pale, RUST.drop)
      .replaceAll(WC.rim, RUST.drop)
      .replaceAll(WC.wet, RUST.pit);
    for (let i = 0; i < 7; i++) {
      const ang = rnd() * TAU,
        d = r * (0.4 + rnd() * 0.8);
      s += disc(
        b[0] + Math.cos(ang) * d,
        b[1] + Math.sin(ang) * d * 0.7 - u(2 + rnd() * 8),
        u(0.9 + rnd() * 0.8),
        RUST.flake,
        0.9 * a,
      );
    }
    return s;
  };

  /** The mark a corrosive splash leaves: the wet mark in pit green with a pale green rim. @param {Pt} p @param {number} r @param {number} a @param {Rnd} rnd */
  const corrosionMark = (p, r, a, rnd) =>
    wetMark(p, r, a, rnd).replaceAll(WC.wet, RUST.pit).replaceAll(WC.rim, RUST.drop) +
    ring(p, r * 0.9, RUST.drop, u(0.9), 0.55 * a) +
    ring(p, r * 0.55, RUST.splash, u(1.4), 0.5 * a);

  /**
   * Rust's onBody: flaky corrosion patches at both hands (the signets are
   * slower). Four jagged blobs a hand, teal-brown with a pale green rim and
   * brown flakes lifting off them.
   * @param {Pt} b @param {Rnd} rnd @param {number} [a]
   */
  const corrosionHands = (b, rnd, a = 1) => {
    let s = "";
    for (const side of [-1, 1]) {
      const h = hand(b, [b[0] + side * u(30), b[1] + u(4)]);
      for (let i = 0; i < 4; i++) {
        const cx = h[0] + (rnd() - 0.5) * u(5),
          cy = h[1] + (rnd() - 0.5) * u(5);
        const pts = blob(cx, cy, u(2.6 + rnd() * 1.6), 7, 0.4, rnd);
        s += poly(pts, RUST.patch, 0.95 * a);
        const first = /** @type {Pt} */ (pts[0] ?? [cx, cy]);
        s += line([...pts, first], RUST.drop, u(0.6), 0.6 * a);
      }
      for (let i = 0; i < 5; i++) {
        s += disc(
          h[0] + (rnd() - 0.5) * u(9),
          h[1] - u(2 + rnd() * 9),
          u(0.8 + rnd() * 0.7),
          RUST.flake,
          0.9 * a,
        );
      }
    }
    return s;
  };

  // ---- the scene --------------------------------------------------------------

  /**
   * One panel's scene: ground art, bodies far to near (friends and the
   * caster blue, foes red), fallen foes, air art, hex halos.
   * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], friends?: Pt[], seed: number, down?: Pt[], hexed?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    /** @type {Array<{ p: Pt, team: string }>} */
    const actors = [
      ...(o.friends ?? []).map((p) => ({ p, team: C.friend })),
      { p: o.casterAt, team: C.friend },
      ...o.foes.map((p) => ({ p, team: C.foe })),
    ];
    actors.sort((p, q) => p.p[1] - q.p[1]);
    for (const x of actors) s += body(x.p[0], x.p[1], px, x.team, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    for (const h of o.hexed ?? []) s += hexHalo(h);
    return s;
  };

  return {
    u,
    WC,
    ring,
    genericPool,
    coldHand,
    vortex,
    wetSheen,
    wardEdge,
    crystals,
    glyph,
    wardMotes,
    ward,
    heatDome,
    shimmer,
    heatWard,
    rimeFloor,
    nova,
    pane,
    paneShatter,
    roundedRime,
    needles,
    glassPanes,
    corrosionSplash,
    corrosionMark,
    corrosionHands,
    scene,
    mist,
    glitter,
    shatter,
    shard,
    splash,
    wetMark,
    flake,
    hand,
    feet,
    curl,
  };
};

const KA = kit(A);
const KV = kit(V);

/** @typedef {{ name: string, elite?: boolean, scale: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

/** @type {Row[]} */
const rows = [];

// 1 Maelstrom (groundPulse, at the foe, adjacent 40 u) ---------------------------------
{
  const K = KV;
  const u = K.u;
  const R = u(R_ADJ);
  const c = /** @type {Pt} */ ([56, 142]);
  const m = /** @type {Pt} */ ([170, 110]);
  const inside = /** @type {Pt} */ ([146, 134]);
  const edge = /** @type {Pt} */ ([218, 88]);
  const h = K.hand(c, m);
  rows.push({
    name: "Maelstrom",
    scale: "1.4 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 101,
        ground:
          K.ring(m, R * 0.5, WATER.pale, u(1), 0.35) + K.ring(m, R * 0.3, WATER.pale, u(0.8), 0.25),
        air: K.coldHand(h, prng(11)) + K.ring(h, u(4), WATER.pale, u(0.8), 0.6),
      }),
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 102,
        ground: K.genericPool(m, R, "harm", 0.5) + K.vortex(m, R, prng(12)),
      }),
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 103,
        ground: K.genericPool(m, R, "harm", 0.5) + K.vortex(m, R, prng(12), 1),
        air: K.splash(inside, u(9), prng(13), 0.9) + K.splash(edge, u(6), prng(14), 0.7),
      }),
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 104,
        ground: K.wetSheen(m, R, 0.7),
      }),
    ],
    captions: [
      "cast: cold mist at the hand and two faint ripples widening where the vortex will stand · 2 s",
      "it lands: three foam arms spiral into a deep eye with a lit rim, ripples at the dashed edge; pool share 0.5 · between pulses",
      "pulse: the arms whiten and spray flies off them along the tangent, a splash on each foe adjacent to the area · 200 ms",
      "aftermath: a wet sheen with a lit rim and two faint ripples, drying · 1.5 s. Reduced motion: the still spiral, no spray",
    ],
  });
}

// 2 Ward Against Harm (elite, groundAura, at the caster, in the area 109 u) ------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c = /** @type {Pt} */ ([125, 118]);
  const friends = /** @type {Pt[]} */ ([
    [82, 92],
    [156, 150],
  ]);
  const foe = /** @type {Pt} */ ([226, 60]);
  const h = K.hand(c, [c[0] + u(20), c[1] - u(10)]);
  rows.push({
    name: "Ward Against Harm",
    elite: true,
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        friends,
        foes: [foe],
        seed: 201,
        ground:
          K.glyph(c, R * 0.55, 1) +
          K.wardEdge(c, R * 0.35, 0.5) +
          K.crystals(c, R * 0.35, prng(21), 0.4, 0.8),
        air: K.coldHand(h, prng(22)),
      }),
      K.scene({
        casterAt: c,
        friends,
        foes: [foe],
        seed: 202,
        ground: K.ward(c, R, prng(23)),
      }),
      K.scene({
        casterAt: c,
        friends,
        foes: [foe],
        seed: 203,
        ground: K.ward(c, R, prng(23), { still: true }),
        air:
          K.wardMotes(c, R, 8, prng(24)) + KA.mist([c[0] - u(2), c[1] + u(8)], u(5), 0.3, prng(25)),
      }),
      K.scene({
        casterAt: c,
        friends,
        foes: [foe],
        seed: 204,
        ground:
          K.genericPool(c, R, "help", 0.4) +
          K.wardEdge(c, R, 0.5) +
          K.crystals(c, R, prng(23), 0.4, 1, true) +
          KA.mist([c[0] + R * 0.7, c[1] + R * 0.5], u(10), 0.5, prng(26)) +
          KA.mist([c[0] - R * 0.6, c[1] - R * 0.4], u(9), 0.4, prng(27)),
      }),
    ],
    captions: [
      "cast: the glyph sketches itself across the floor and the crystal ring grows out from the feet · 1 s",
      "it lands: standing crystals every 11 u on a deep / teal / ice line over the pale ward pool, the faint glyph, eight slow motes · 10+ s",
      "mid-life: the same, calm. The edge is the read: who is inside. Nothing inside outshines a body; the motes are the only motion",
      "it ends: the crystals sink to 0.4 and melt into wet marks, mist drifts off the ring, the pool fades · 1 s. Reduced motion: no motes",
    ],
  });
}

// 3 Teinai's Heat (groundAura, Fire, at the caster, in the area 109 u) ----------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c = /** @type {Pt} */ ([125, 118]);
  const foes = /** @type {Pt[]} */ ([
    [84, 96],
    [166, 146],
    [224, 62],
  ]);
  const h = K.hand(c, [c[0] + u(20), c[1] - u(10)]);
  rows.push({
    name: "Teinai's Heat",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 301,
        ground: K.ring(c, R * 0.45, WARM.rim, u(2), 0.3) + K.shimmer(c, R * 0.3, 5, prng(31)),
        air: FA.glow(h[0], h[1], u(7), 0.9) + FA.embers(h[0], h[1], 5, u(6), u(10), prng(32)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 302,
        ground: K.heatWard(c, R, prng(33)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 303,
        ground: K.heatWard(c, R, prng(33), { still: true }),
        air:
          K.shimmer(c, R * 0.85, 10, prng(34)) +
          K.shimmer([84, 96 - u(6)], u(12), 5, prng(35)) +
          K.shimmer([166, 146 - u(6)], u(12), 5, prng(36)) +
          FA.embers(c[0], c[1], 10, R * 0.8, u(24), prng(37)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 304,
        ground: K.genericPool(c, R, "harm", 0.25) + K.heatDome(c, R, 0.7, 0.8),
        air: FA.embers(c[0], c[1], 4, R * 0.7, u(10), prng(38)),
      }),
    ],
    captions: [
      "cast: a warm glow at the hand with embers, a faint orange ring at 0.45 R and heat ticks at the feet · 1 s",
      "it lands: the heat dome: a pale fill, an orange rim 4 u at 0.35, hot 1.8, over the dashed harmful edge; 14 shimmer ticks, 10 embers drifting · 10+ s",
      "mid-life: shimmer rises off the foes inside; the rim is warm orange, never red. The friend inside is unmarked",
      "it ends: the hot line goes, the rim cools to brown-orange, the last four embers · 1 s. Reduced motion: dome and rim only",
    ],
  });
}

// 4 Deep Freeze (impact + onBody, hex at the foe, in the area 109 u) ------------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c = /** @type {Pt} */ ([30, 160]);
  const m = /** @type {Pt} */ ([148, 114]);
  const foes = /** @type {Pt[]} */ ([
    [128, 96],
    [196, 150],
    [112, 70],
  ]);
  const h = K.hand(c, m);
  const T = /** @type {Pt} */ ([172, 112]);
  rows.push({
    name: "Deep Freeze",
    scale: "0.9 px/u, onBody at 1.4",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 401,
        ground: K.ring(m, R * 0.5, WATER.pale, u(1), 0.3) + K.glitter(m, 8, R * 0.4, prng(41), 0.5),
        air: K.coldHand(h, prng(42)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 402,
        ground:
          K.ring(m, R, WATER.ice, u(2.4), 0.8) +
          K.ring(m, R * 0.94, WATER.teal, u(2.6), 0.5) +
          disc(m[0], m[1], R * 0.5, WATER.ice, 0.1) +
          KA.mist([m[0], m[1] + u(4)], u(12), 0.6, prng(44)),
        air:
          K.shatter(m, 22, R * 0.2, R * 0.92, u(12), prng(43)) +
          K.glitter(m, 18, R * 0.85, prng(45)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 403,
        hexed: foes,
        ground: K.rimeFloor(m, R, prng(46), 0.8),
      }),
      KV.scene({
        casterAt: [62, 138],
        foes: [T],
        seed: 404,
        hexed: [T],
        air: KV.roundedRime(T, prng(47)) + KV.glitter(T, 6, KV.u(18), prng(48), 0.4),
      }),
    ],
    captions: [
      "cast: cold mist at the hand, a faint pale ring and glitter gathering at the target's feet · 2 s",
      "impact: frost explodes across the area, 22 crystals flung from the centre to the edge, a white ring at R, mist at the heart · 200 ms",
      "aftermath: rime across the floor, an ice disc at 0.22 under a teal ring, flat shards round the fringe, flakes; fading · 2 s",
      "onBody (slow): thick rounded rime, eight ice lumps on a 4 u band over the deep edge, a second arc, mist · the hex",
    ],
  });
}

// 5 Frozen Burst (impact + onBody, at the caster, nearby 81 u) -----------------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = /** @type {Pt} */ ([125, 118]);
  const foes = /** @type {Pt[]} */ ([
    [92, 96],
    [160, 152],
    [214, 66],
  ]);
  const T = /** @type {Pt} */ ([172, 112]);
  rows.push({
    name: "Frozen Burst",
    scale: "0.9 px/u, onBody at 1.4",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 501,
        ground:
          K.ring(c, u(22), WATER.pale, u(1.2), 0.45) + K.ring(c, u(16), WATER.teal, u(1.6), 0.5),
        air:
          K.coldHand(K.hand(c, [c[0] - u(30), c[1]]), prng(51)) +
          K.coldHand(K.hand(c, [c[0] + u(30), c[1]]), prng(52)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 502,
        ground: K.nova(c, R, 0.5, prng(53)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 503,
        hexed: [foes[0] ?? c, foes[1] ?? c],
        ground: K.nova(c, R, 1, prng(53)),
        air:
          K.shatter([92, 90], 6, u(3), u(12), u(7), prng(54), 0.9) +
          K.shatter([160, 146], 6, u(3), u(12), u(7), prng(55), 0.9),
      }),
      KV.scene({
        casterAt: [62, 138],
        foes: [T],
        seed: 504,
        hexed: [T],
        air: KV.needles(T, prng(56)) + KV.glitter(T, 6, KV.u(18), prng(57), 0.4),
      }),
    ],
    captions: [
      "cast: cold mist at both hands, frost gathering in a tight ring at the feet · 0.75 s",
      "impact: the ice nova at half its radius: 16 shards pointing outward on a pale ring over a teal one, mist at the feet · 150 ms",
      "the hit: the shards reach R (81 u), the rings fade, a small shatter on each foe inside; the one outside is untouched · 150 ms",
      "onBody (slow): needle crystals, twelve thin shards 6 to 10 u straight up off the shins over the deep edge · the hex",
    ],
  });
}

// 6 Mirror of Ice (elite, impact + onBody, at the caster and the ally, nearby 81 u) ----
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = /** @type {Pt} */ ([82, 124]);
  const ally = /** @type {Pt} */ ([170, 106]);
  const foes = /** @type {Pt[]} */ ([
    [126, 156],
    [222, 78],
    [52, 62],
  ]);
  const pc = /** @type {Pt} */ ([c[0] + u(14), c[1] + u(8)]);
  const pa = /** @type {Pt} */ ([ally[0] - u(14), ally[1] + u(8)]);
  const T = /** @type {Pt} */ ([172, 112]);
  rows.push({
    name: "Mirror of Ice",
    elite: true,
    scale: "0.9 px/u, onBody at 1.4",
    beats: [
      K.scene({
        casterAt: c,
        friends: [ally],
        foes,
        seed: 601,
        air:
          K.coldHand(K.hand(c, ally), prng(61)) +
          K.pane(pc, u(16), u(11)) +
          K.pane(pa, u(16), u(11)),
      }),
      K.scene({
        casterAt: c,
        friends: [ally],
        foes,
        seed: 602,
        ground:
          K.ring(c, R * 0.5, WATER.ice, u(2), 0.6) + K.ring(ally, R * 0.5, WATER.ice, u(2), 0.6),
        air: K.paneShatter(pc, R * 0.5, prng(62)) + K.paneShatter(pa, R * 0.5, prng(63)),
      }),
      K.scene({
        casterAt: c,
        friends: [ally],
        foes,
        seed: 603,
        hexed: foes,
        ground:
          K.ring(c, R, WATER.ice, u(1.6), 0.45) +
          K.ring(c, R * 0.95, WATER.teal, u(2), 0.35) +
          K.ring(ally, R, WATER.ice, u(1.6), 0.45) +
          K.ring(ally, R * 0.95, WATER.teal, u(2), 0.35),
        air:
          K.shatter(pc, 10, R * 0.6, R * 0.95, u(8), prng(64), 0.6) +
          K.shatter(pa, 10, R * 0.6, R * 0.95, u(8), prng(65), 0.6) +
          K.shatter([126, 150], 5, u(3), u(10), u(6), prng(66), 0.9) +
          K.shatter([222, 72], 5, u(3), u(10), u(6), prng(67), 0.9) +
          K.shatter([52, 56], 5, u(3), u(10), u(6), prng(68), 0.9),
      }),
      KV.scene({
        casterAt: [62, 138],
        foes: [T],
        seed: 604,
        hexed: [T],
        air: KV.glassPanes(T, prng(69)) + KV.glitter(T, 6, KV.u(18), prng(70), 0.4),
      }),
    ],
    captions: [
      "cast: cold mist at the hand; a pane of ice 16 u tall stands up before the caster and before the ally at once · 1 s",
      "impact: both panes shatter outward together, a white flash and twelve shards each, a ring at half R · 150 ms",
      "the hit: the shards reach R round both; every foe inside is struck once, the one between them too (one shatter each) · 150 ms",
      "onBody (slow): flat glassy panes, five, 7 to 9 u tall, leaning on the shins, a glint on each · the hex",
    ],
  });
}

// 7 Rust (impact + onBody, at the foe, adjacent 40 u) ----------------------------------
{
  const K = KV;
  const u = K.u;
  const c = /** @type {Pt} */ ([62, 138]);
  const t = /** @type {Pt} */ ([172, 105]);
  const adj = /** @type {Pt} */ ([214, 150]);
  const adj2 = /** @type {Pt} */ ([150, 170]);
  const h = K.hand(c, t);
  rows.push({
    name: "Rust",
    scale: "1.4 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [t, adj, adj2],
        seed: 701,
        air:
          K.coldHand(h, prng(71))
            .replaceAll(WATER.teal, RUST.splash)
            .replaceAll(WATER.pale, RUST.drop) +
          disc(h[0], h[1], u(2.4), RUST.splash, 0.9) +
          disc(h[0] + u(2), h[1] - u(3), u(1), RUST.flake, 0.9),
      }),
      K.scene({
        casterAt: c,
        foes: [t, adj, adj2],
        seed: 702,
        air:
          K.corrosionSplash(t, u(12), prng(72)) +
          K.corrosionSplash(adj, u(7), prng(73), 0.8) +
          K.corrosionSplash(adj2, u(7), prng(74), 0.8),
      }),
      K.scene({
        casterAt: c,
        foes: [t, adj, adj2],
        seed: 703,
        hexed: [t, adj, adj2],
        ground:
          K.corrosionMark(K.feet(t), u(11), 0.7, prng(75)) +
          K.corrosionMark(K.feet(adj), u(8), 0.6, prng(76)) +
          K.corrosionMark(K.feet(adj2), u(8), 0.6, prng(77)),
      }),
      K.scene({
        casterAt: c,
        foes: [t],
        seed: 704,
        hexed: [t],
        air: K.corrosionHands(t, prng(78)),
      }),
    ],
    captions: [
      "cast: the hand mist is teal-green, not white, with a brown fleck: this is not frost · 1 s",
      "impact: a corrosive teal-green splash on the target, a crown of pale green drops and brown flecks, smaller on each adjacent foe · 300 ms",
      "aftermath: a pit-green mark with a pale green rim under each hit foe · 1 s; the hex halos",
      "onBody: four flaky teal-brown patches at each hand with brown flakes lifting off: the signets are slower · the hex",
    ],
  });
}

// ---- extra rows ---------------------------------------------------------------

/** Ward Against Harm with four bodies in, on and round its edge. @param {Rnd} rnd @param {Floor} [floor] */
const wardWithBodies = (rnd) => {
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c = /** @type {Pt} */ ([120, 116]);
  return K.scene({
    casterAt: c,
    friends: [
      [c[0] - R * 0.5, c[1] - R * 0.3],
      [c[0] + R * 0.62, c[1] + R * 0.78],
    ],
    foes: [
      [c[0] + R * 0.98, c[1] - R * 0.2],
      [c[0] - R * 0.86, c[1] + R * 0.62],
    ],
    seed: 801,
    ground: K.ward(c, R, rnd),
  });
};

/** Teinai's Heat with two foes inside, one on the edge, a friend inside. @param {Rnd} rnd */
const heatWithBodies = (rnd) => {
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c = /** @type {Pt} */ ([120, 116]);
  return K.scene({
    casterAt: c,
    friends: [[c[0] - R * 0.5, c[1] + R * 0.5]],
    foes: [
      [c[0] + R * 0.4, c[1] - R * 0.35],
      [c[0] - R * 0.3, c[1] - R * 0.6],
      [c[0] + R * 0.95, c[1] + R * 0.3],
    ],
    seed: 802,
    ground: K.heatWard(c, R, rnd, { still: true }),
    air:
      K.shimmer([c[0] + R * 0.4, c[1] - R * 0.35 - u(6)], u(12), 5, rnd) +
      K.shimmer([c[0] - R * 0.3, c[1] - R * 0.6 - u(6)], u(12), 5, rnd),
  });
};

/** Two wards overlapping, each its own look, the lens between them showing both edges. @param {Rnd} rnd */
const overlap = (rnd) => {
  const K = KA;
  const u = K.u;
  const R = u(R_AREA);
  const c1 = /** @type {Pt} */ ([78, 112]);
  const c2 = /** @type {Pt} */ ([176, 124]);
  return K.scene({
    casterAt: c1,
    friends: [[128, 150]],
    foes: [
      [176, 124],
      [120, 84],
    ],
    seed: 803,
    ground: K.ward(c1, R, rnd, { still: true }) + K.heatWard(c2, R, rnd, { still: true }),
    air: K.wardMotes(c1, R, 6, rnd) + K.shimmer(c2, R * 0.8, 10, rnd),
  });
};

/** A Maelstrom with a foe on its edge and one just outside: who is adjacent to the area. @param {Rnd} rnd */
const vortexWithBodies = (rnd) => {
  const K = KV;
  const u = K.u;
  const R = u(R_ADJ);
  const m = /** @type {Pt} */ ([150, 112]);
  return K.scene({
    casterAt: [40, 170],
    foes: [
      [150, 112],
      [205, 92],
      [222, 178],
    ],
    seed: 804,
    ground: K.genericPool(m, R, "harm", 0.5) + K.vortex(m, R, rnd, 1),
    air: K.splash([150, 112], u(9), rnd, 0.9) + K.splash([205, 92], u(6), rnd, 0.7),
  });
};

/** The ward on a pale floor: the deep / teal line and the facets carry the white crystals. @param {Rnd} rnd */
const wardOnPale = (rnd) => wardWithBodies(rnd);

/** Deep Freeze's rime floor and a Maelstrom's wet sheen on a pale floor. @param {Rnd} rnd */
const rimeOnPale = (rnd) => {
  const K = KA;
  const u = K.u;
  const m = /** @type {Pt} */ ([150, 118]);
  return K.scene({
    casterAt: [30, 160],
    foes: [
      [150, 118],
      [196, 154],
    ],
    seed: 901,
    hexed: [
      [150, 118],
      [196, 154],
    ],
    ground: K.rimeFloor(m, u(R_AREA), rnd, 0.8) + K.wetSheen([60, 70], u(R_ADJ), 0.7),
  });
};

/** Frozen Burst's nova on a pale floor. @param {Rnd} rnd */
const novaOnPale = (rnd) => {
  const K = KA;
  const u = K.u;
  const c = /** @type {Pt} */ ([125, 118]);
  return K.scene({
    casterAt: c,
    foes: [
      [92, 96],
      [160, 152],
    ],
    seed: 902,
    ground: K.nova(c, u(R_NEAR), 0.8, rnd),
  });
};

/** Rust's splash and patches and Mirror's panes on a pale floor, at 1.4. @param {Rnd} rnd */
const rustOnPale = (rnd) => {
  const K = KV;
  const u = K.u;
  const t = /** @type {Pt} */ ([120, 100]);
  const t2 = /** @type {Pt} */ ([200, 160]);
  return K.scene({
    casterAt: [40, 170],
    foes: [t, t2],
    seed: 903,
    hexed: [t, t2],
    ground: K.corrosionMark(K.feet(t), u(11), 0.7, rnd),
    air: K.corrosionSplash(t, u(12), rnd) + K.corrosionHands(t, rnd) + K.glassPanes(t2, rnd),
  });
};

/** The crowd: 4v4 at game zoom (0.9 px/u) with a ward, a Teinai's Heat and a Maelstrom up at once. @param {Rnd} rnd */
const crowd = (rnd) => {
  const K = KA;
  const u = K.u;
  const w1 = /** @type {Pt} */ ([70, 120]);
  const w2 = /** @type {Pt} */ ([196, 96]);
  const m = /** @type {Pt} */ ([150, 170]);
  return K.scene({
    casterAt: w1,
    friends: [
      [40, 70],
      [96, 160],
      [110, 90],
    ],
    foes: [
      [196, 96],
      [160, 50],
      [150, 170],
      [230, 160],
    ],
    seed: 904,
    hexed: [[150, 170]],
    ground:
      K.ward(w1, u(R_AREA), rnd, { still: true }) +
      K.heatWard(w2, u(R_AREA), rnd, { still: true }) +
      K.genericPool(m, u(R_ADJ), "harm", 0.5) +
      K.vortex(m, u(R_ADJ), rnd, 1),
    air:
      K.wardMotes(w1, u(R_AREA), 6, rnd) +
      K.shimmer(w2, u(R_AREA) * 0.8, 10, rnd) +
      K.splash([150, 170], u(8), rnd, 0.9),
  });
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast",
  "it lands / impact",
  "pulse / mid-life / the hit",
  "aftermath / onBody / reduced motion",
];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri + 1)}. ${row.name}${row.elite ? "  (elite)" : ""}  · ${row.scale}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});

/** @type {Array<{ title: string, panels: Array<[string, string, Floor?]> }>} */
const extraRows = [
  {
    title: `${String(rows.length + 1)}. Edges: wards with bodies in, on and round them, two wards overlapping, a Maelstrom's adjacent foes`,
    panels: [
      [
        wardWithBodies(prng(1301)),
        "Ward Against Harm, four bodies: a friend inside, a friend and a foe standing on the edge, a foe outside. The ring passes behind a body and goes on",
      ],
      [
        heatWithBodies(prng(1302)),
        "Teinai's Heat: two foes inside under shimmer, one on the edge, a friend inside unmarked. The orange rim is the read",
      ],
      [
        overlap(prng(1303)),
        "the two overlapping: each draws its own edge and floor, no shared state; the lens between them shows both rings and both pools",
      ],
      [
        vortexWithBodies(prng(1304)),
        "Maelstrom at 1.4: the foe in the eye and the foe on the dashed edge are splashed, the one outside is not",
      ],
    ],
  },
  {
    title: `${String(rows.length + 2)}. Light floors: white ice on the snow biome's river ice and the coast's wet sand`,
    panels: [
      [
        wardOnPale(prng(1401)),
        "river ice #7d8a8e: the crystals read by their teal facet and the deep line under them; the pale pool is the weakest thing here",
        RIVER_ICE,
      ],
      [
        rimeOnPale(prng(1402)),
        "river ice: Deep Freeze's rime is a few values lighter than the floor; its teal ring and flat shards carry it. The wet sheen is the darkest thing",
        RIVER_ICE,
      ],
      [
        novaOnPale(prng(1403)),
        "wet sand #878472: the nova's shards and teal ring; warm sand makes the ice cooler",
        WET_SAND,
      ],
      [
        rustOnPale(prng(1404)),
        "wet sand at 1.4: Rust's teal-green is its own on sand; the glassy panes read by their teal facet",
        WET_SAND,
      ],
    ],
  },
  {
    title: `${String(rows.length + 3)}. Dark floors: wards and marks on Training Ground grass and the hall flagstone`,
    panels: [
      [
        wardWithBodies(prng(1501)),
        "Training Ground #353926: the white crystals need no rim; the glyph at 0.16 and the motes still read; the pale pool lifts the inside a little",
        TRAIN,
      ],
      [
        rimeOnPale(prng(1502)),
        "Training Ground: the rime floor and the wet sheen with its lit rim #9fd6d8, the #5289 rule; without the rim the sheen is lost",
        TRAIN,
      ],
      [
        heatWithBodies(prng(1503)),
        "the hall flagstone #3a3834: the heat dome's pale fill at 0.06 is enough to warm the inside; the hot line stays the brightest thing",
        HALL,
      ],
      [
        crowd(prng(1504)),
        "4v4 at 0.9 px/u on Training Ground: a ward, a Teinai's Heat and a Maelstrom up at once; every edge is still a line you can stand on",
        TRAIN,
      ],
    ],
  },
];
extraRows.forEach((row, ei) => {
  const y = TOP + (rows.length + ei) * ROW_H;
  boardBody += text(LEFT, y + 12, row.title, 13, "#d8dde3");
  row.panels.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1301 + ei * 100 + bi, floor)}</g>`;
  });
});

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5299 Water Magic areas and wards: signature study, areas at 0.9 px/unit, bodies and onBody reads at 1.4; caster left or centre (friend), foes red; a ward's edge is the read",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #ffffff · ice #eef7f8 · pale #c4e3e6 · teal shadow #3f8a94 · deep #1e4a53 · glint #5a8dff (strokes under 1 u only) · mist #dbe6e8 with rim #9fd6d8 · wet #17282c",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "ward pool #78c8ff 0.15 under edge #aae1ff 0.6 · harm pool #a77bff 0.1 dashed · Teinai rim #ff8a3d, hot #ffd23d, cooled #8a4a22",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "Rust #3f9a7a / #4e5a44 / #8c6a3c · bodies 14 u · no red, no blue fill, no shake",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-water-areas-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
