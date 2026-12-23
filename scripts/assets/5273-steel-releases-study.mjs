// Study board for #5273, Dervish slice, Scythe Mastery board B: the release.
// Eight attacks that spend one of the Dervish's own enchantments, on a hit
// or a miss: Wounding Strike, Eremite's Attack, Reaper's Sweep, Pious
// Assault, Wearying Strike, Irresistible Sweep, Rending Sweep and Twin Moon
// Sweep. Nothing here is in the game yet (`signatures/dervish.ts` is an
// empty table); the board stacks on board A (5273-steel-scythes-study.mjs)
// and takes its reap, bite, round and sand unchanged.
//
// The one idea: THE RELEASE. A Dervish spends a blessing to make the reap
// bigger. A released reap reads as a reap that cost the Dervish something,
// apart from A's plain reap, at game zoom and from real events; a board-B
// attack that released nothing reads as A's reap alone.
//
// What B adds, on top of A's reap and the renderer's pose, arc, star, floats
// and condition cues:
//   the release (one short ring of matte sand grains shed outward off the
//     Dervish, about `casterFeet`, at the body scale: A's draw-in reversed),
//   the strip (one small steel sliver peeled off a struck foe's far rim, for
//     Irresistible Sweep's stance and Rending Sweep's enchantment),
//   the elite hairline on the crescent (Warrior A's, the two elites).
// The payoffs are borrowed: the renderer's Bleeding, Deep Wound, Crippled
// and Weakness cues; K's clamped fall on `knocked`; A's round (Pious);
// Assassin B's second star on `damage` 2 (Twin Moon); E's crit.
//
// Rows: 0 the family; 1-8 the eight; 9-10 reads apart; 11 the stack;
// 12 floors; 13 reduced motion.
//
// The band check: every point of the crescent, the bites, the release, the
// strip, the hairline and the second star drawn in any panel is tested
// against every body in that panel, the Dervish's own included (#5652's
// `overBand`, measured here independently of the kit), and the run throws
// if one lies over a body's r+8 line in its column. The same check runs
// over 360 facings of the pair at 39 u.
//
// `node scripts/assets/5273-steel-releases-study.mjs` writes
// docs/art/5273-steel-releases-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { earthVocab } from "./earth-study-vocab.mjs";
import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelDualVocab } from "./steel-dual-vocab.mjs";
import { steelFootingVocab } from "./steel-footing-vocab.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelReleaseVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelReleaseVocab(S);
const D26 = steelReleaseVocab(2.6); // the close-ups
const D1 = steelReleaseVocab(1); // game zoom
const K2 = steelFootingVocab(S);
const K1 = steelFootingVocab(1);
const DL2 = steelDualVocab(S);
const DL1 = steelDualVocab(1);
const DL26 = steelDualVocab(2.6);
const E1 = earthVocab(1);
const E2 = earthVocab(S);
const { BODY, STEEL, SAND, TRAIN, HALL, HEAVENLY } = D;
const { SANDSTONE } = E2;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The vocab for a zoom. @param {number} Z */
const vOf = (Z) => (Z === 1 ? D1 : Z === 2.6 ? D26 : D);
const dlOf = (/** @type {number} */ Z) => (Z === 1 ? DL1 : Z === 2.6 ? DL26 : DL2);

// ---- the band check ------------------------------------------------------------------
// #5652's `overBand`, written out here rather than taken from the kit: the
// line at r+8 over the body's centre, the column r+8 either side, open upward.
/** @param {Pt} p @param {Pt} b @param {number} hw px @param {number} Z */
const overBand = (p, b, hw, Z) =>
  Math.abs(p[0] - b[0]) <= (BODY + 8) * Z + hw && p[1] - hw <= b[1] - (BODY + 8) * Z;
/** @type {Array<{ what: string, pts: Array<[number, number, number]>, Z: number }>} */
let pending = [];
/** @type {string[]} */
const bandFails = [];
let checkedPoints = 0;
let panelName = "";
/** Register drawn points (x, y, grown by hw px) for the panel's band check. */
const mark = (
  /** @type {string} */ what,
  /** @type {Pt[]} */ pts,
  /** @type {number} */ hw,
  /** @type {number} */ Z,
) => {
  pending.push({ what, pts: pts.map((p) => [p[0], p[1], hw]), Z });
};
/** Test every registered point against every body in the panel. @param {Pt[]} bodies */
const checkBands = (bodies) => {
  for (const m of pending) {
    for (const [x, y, hw] of m.pts) {
      checkedPoints += 1;
      for (const b of bodies) {
        if (overBand([x, y], b, Math.max(0, hw - 0.01), m.Z))
          bandFails.push(
            `${panelName}: ${m.what} at (${f(x)}, ${f(y)}) over the band of (${f(b[0])}, ${f(b[1])})`,
          );
      }
    }
  }
  pending = [];
};

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string,
 *   bar?: boolean, health?: number, fade?: number, down?: boolean, gone?: boolean }} Actor
 */
/** Everything a body wears at `Z` px/unit. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const r = BODY * Z;
  if (o.gone)
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
  let s = o.under ?? "";
  s += o.down ? vOf(Z).fallen([x, y], o.team) : body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};
/** A panel scene: ground art, bodies back to front, then air art; then the band check. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  const Z = o.Z ?? S;
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, Z);
  s += o.air ?? "";
  checkBands(o.actors.filter((a) => !a.gone).map((a) => /** @type {Pt} */ ([a.x, a.y])));
  return s;
};

// ---- positions ---------------------------------------------------------------------
// A's: a melee pair 39 u apart, the foe a little higher; three in a row
// across the Dervish's front; three in a cluster.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
/**
 * Three foes for B: the Dervish left, the target and two cleaved foes to the
 * right, all three adjacent to one another. Not A's row: there the Dervish
 * stands north of the target, inside its column over its r+8 line, where no
 * ring can be drawn (row 11). Here she stands in no foe's band and none in
 * hers; the upper cleaved foe stands 4 u over the lower one's line, the least
 * a search of the panel finds (three foes round a target always stack).
 */
const ROW_ME = /** @type {Pt} */ ([42, 128]);
const ROW = /** @type {Pt[]} */ ([
  [120, 128],
  [162, 84],
  [194, 136],
]);
/** Eremite's four: the target and every foe adjacent to it, the least stacked the search finds. */
const FOUR = /** @type {Pt[]} */ ([
  [120, 128],
  [166, 76],
  [198, 128],
  [166, 180],
]);
const EAST = /** @type {Pt} */ ([1, 0]);

/**
 * The Dervish at `c` facing `t`: the scythe at rest unless reaping.
 * @param {Pt} c @param {Pt} t @param {boolean} reaping @param {Partial<Actor>} [more]
 */
const dervish = (c, t, reaping, more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: (reaping ? "" : V.scythe(c, t)) + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A word float over a body, as combat-feedback draws it (never an amount here). @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** A small note on a panel. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(Math.max(6, Math.min(x, PW - 6 - s.length * 4.6)), y, s, 8, C.ink);
/** The dashed r+8 of a body and its bar band, #5652's `overBand`. @param {Pt} c */
const bands = (c, Z = S) => {
  const u = (/** @type {number} */ n) => n * Z;
  const y = c[1] - u(BODY + 8);
  const x0 = c[0] - u(BODY + 8);
  const x1 = c[0] + u(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<path d="M${f(x0)} ${f(y - u(90))} V${f(y)} H${f(x1)} V${f(y - u(90))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
/**
 * The study's tag for a hit's `damage` count, beside the body's flank: what
 * the frame holds, never an amount. @param {Pt} t @param {string} n
 */
const countTag = (t, n, Z = S) =>
  `<rect x="${f(t[0] + 9 * Z)}" y="${f(t[1] + 4 * Z)}" width="${f(9 * Z)}" height="${f(8 * Z)}" rx="${f(1.5 * Z)}" fill="#0d1117" fill-opacity="0.85" stroke="#ff7b72" stroke-width="${f(0.5 * Z)}"/>` +
  `<text x="${f(t[0] + 13.5 * Z)}" y="${f(t[1] + 10.5 * Z)}" font-family="DejaVu Sans" font-size="${f(6.5 * Z)}" font-weight="bold" fill="#ff7b72" text-anchor="middle">${n}</text>`;
/** Centred text clamped inside the panel. */
const ctext = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 9,
  fill = C.inkDim,
) => {
  const hw = (s.length * size * 0.55) / 2;
  const cx = Math.max(6 + hw, Math.min(PW - 6 - hw, x));
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${f(size)}" fill="${fill}" text-anchor="middle">${s}</text>`;
};
/** A pip on the Dervish's flank: the study's stand-in for "she holds a Dervish enchantment" (the client never reads it). @param {Pt} c */
const enchPip = (c, Z = S) =>
  `<circle cx="${f(c[0] - 10 * Z)}" cy="${f(c[1] - 8 * Z)}" r="${f(2.4 * Z)}" fill="${STEEL.enchantBrass}" stroke="#0d1117" stroke-width="${f(0.6 * Z)}"/>`;

// ---- B's looks, each registering what it draws for the band check -------------------

/**
 * The full reap look, A's: the crescent through every hit and a bite on each
 * struck body; `elite` adds the hairline; `crit` E's mark. Every crescent
 * sample (grown by its half-width) and every bite is registered.
 * @param {Pt} c @param {Pt[]} hits
 * @param {{ struck?: Pt[], others?: Pt[], k?: number, crit?: Pt[], elite?: boolean, twice?: Pt[] }} [o]
 */
const reapOn = (c, hits, o = {}, V = D) => {
  if (hits.length === 0) return "";
  const Z = V.u(1);
  const others = o.others ?? [];
  const bodies = [c, ...hits, ...others];
  const P = V.bestPath(c, hits, bodies);
  const hw = (/** @type {number} */ k) =>
    V.u(V.WIDE) * Math.pow(Math.sin(Math.PI * k), 0.7) + V.u(0.3);
  for (const run of V.runs(P, bodies)) {
    for (const j of run) mark("crescent", [P.pts[j] ?? [0, 0]], hw(P.ks[j] ?? 0), Z);
  }
  let s = V.reap(c, hits, o);
  if (o.elite) {
    for (const pts of V.hairlinePts(c, hits, others)) mark("hairline", pts, V.u(0.35), Z);
    s += V.reapHairline(c, hits, others);
  }
  for (const t of o.struck ?? hits) {
    const M = V.meet(c, hits, t, others);
    if (!M.clear) continue;
    mark("bite", [M.p, V.add(M.p, V.dir(M.p, t), V.u(6))], V.u(1.2), Z);
    s += V.reapBite(c, hits, t, { others });
    if ((o.crit ?? []).includes(t)) s += V.biteCrit(c, hits, t, others);
    if ((o.twice ?? []).includes(t)) {
      // Twin Moon's `damage` 2: Assassin B's second star, unchanged, out along the bite's normal.
      const L = { p: M.p, a: M.a };
      const at = V.add(M.p, [Math.cos(M.a), Math.sin(M.a)], V.u(4.2 + 5));
      if (!bodies.some((b) => V.inBand(at, b, V.u(2.8)))) {
        mark("second star", [at], V.u(2.6), Z);
        s += dlOf(Z).secondStar(/** @type {any} */ (L));
      }
    }
  }
  return s;
};
/** The release at the Dervish, registered. @param {Pt | undefined} c @param {{ others?: Pt[], k?: number }} [o] */
const rel = (c, o = {}, V = D) => {
  const Z = V.u(1);
  for (const g of V.releaseGrains(c, o.others ?? [], o.k ?? 1)) {
    mark("release grain", [g.p], g.r + V.u(0.2), Z);
    mark("release tail", [g.tail], V.u(0.35), Z);
  }
  return V.release(c, o);
};
/** The strip on a struck foe, registered. @param {Pt} t @param {Pt} c @param {Pt[]} [others] */
const stripOn = (t, c, others = [], V = D) => {
  const Z = V.u(1);
  const P = V.stripAt(t, c, others);
  if (P.clear) mark("strip", [...P.outer, ...P.inner, ...P.notch], V.u(0.35), Z);
  return V.strip(t, c, { others });
};

/** The pair with the reap landed. */
const reapScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, elite?: boolean, released?: boolean, twice?: boolean, struck?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [dervish(ME, FOE, true, o.me), foe(FOE, o.foe)],
    air:
      (o.struck === false
        ? ""
        : reapOn(ME, [FOE], { elite: o.elite, twice: o.twice ? [FOE] : [] })) +
      (o.released ? rel(ME, { others: [FOE] }) : "") +
      (o.air ?? ""),
  });
/** Three foes in a row, the reap through all three. */
const threeScene = (
  /** @type {{ air?: (c: Pt, hits: Pt[]) => string, ground?: string, foe?: (t: Pt, i: number) => Partial<Actor>, elite?: boolean, released?: boolean, twice?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [dervish(ROW_ME, ROW[0], true), ...ROW.map((t, i) => foe(t, o.foe?.(t, i) ?? {}))],
    air:
      reapOn(ROW_ME, ROW, { elite: o.elite, twice: o.twice ? ROW : [] }) +
      (o.released ? rel(ROW_ME, { others: ROW }) : "") +
      (o.air?.(ROW_ME, ROW) ?? ""),
  });
/**
 * Three pairs at game zoom in one panel: `looks` draws each pair's air art
 * at 1 px/u, bodies 14 px, 39 u apart; `others` are the other pairs' bodies.
 * @param {Array<(c: Pt, t: Pt, others: Pt[]) => string>} looks
 * @param {Array<Partial<Actor>>} [foes]
 */
const zoomRow = (
  looks,
  labels = /** @type {string[]} */ ([]),
  y = 118,
  reaping = [true, true, true],
  foes = [],
) => {
  const pairs = looks.map((_, i) => {
    const c = /** @type {Pt} */ ([28 + i * 82, y]);
    const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
    return /** @type {[Pt, Pt]} */ ([c, t]);
  });
  const all = pairs.flat();
  return scene({
    Z: 1,
    actors: pairs.flatMap(([c, t], i) => [
      dervish(c, t, reaping[i] ?? true, { bar: true }, D1),
      foe(t, { bar: true, ...(foes[i] ?? {}) }),
    ]),
    air:
      looks
        .map((look, i) => {
          const c = /** @type {Pt} */ ([28 + i * 82, y]);
          const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
          return look(
            c,
            t,
            all.filter((p) => p[0] !== c[0] && p[0] !== t[0]),
          );
        })
        .join("") + labels.map((l, i) => ctext(47 + i * 82, y + 84, l, 8)).join(""),
  });
};
/** A close-up of the pair at 2.6x, the Dervish left. */
const closeUp = (
  /** @type {(c: Pt, t: Pt, V: Vocab) => string} */ look,
  moreFoe = /** @type {Partial<Actor>} */ ({}),
  reaping = true,
) => {
  const c = /** @type {Pt} */ ([64, 134]);
  const t = /** @type {Pt} */ ([166, 112]);
  return scene({
    Z: 2.6,
    actors: [dervish(c, t, reaping, { bar: false }, D26), foe(t, { bar: false, ...moreFoe })],
    air: look(c, t, D26),
  });
};

// ---- the band measurements ------------------------------------------------------------
// One foe at 39 u over 360 facings: how much of the release ring is kept
// (whole, trimmed to 75% or more, cut, gone), how often the strip slides or
// is left out, and the independent band check on every grain and strip point.
const MEASURE = (() => {
  const steps = 360;
  let whole = 0,
    trimmed = 0,
    cut = 0,
    gone = 0,
    stripSlid = 0,
    stripGone = 0,
    fails = 0,
    tested = 0;
  const far = 39 * S;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const t = /** @type {Pt} */ ([Math.cos(a) * far, Math.sin(a) * far]);
    const G = D.releaseGrains(c, [t]);
    const kept = G.length / D.GRAINS;
    if (kept === 1) whole++;
    else if (kept >= 0.75) trimmed++;
    else if (kept > 0) cut++;
    else gone++;
    const P = D.stripAt(t, c);
    if (P.clear && P.slid > 0) stripSlid++;
    if (!P.clear) stripGone++;
    const pts = /** @type {Array<[Pt, number]>} */ ([
      ...G.map((g) => /** @type {[Pt, number]} */ ([g.p, g.r + D.u(0.2)])),
      ...G.map((g) => /** @type {[Pt, number]} */ ([g.tail, D.u(0.35)])),
      ...(P.clear
        ? [...P.outer, ...P.inner, ...P.notch].map(
            (p) => /** @type {[Pt, number]} */ ([p, D.u(0.35)]),
          )
        : []),
    ]);
    for (const [p, hw] of pts) {
      tested += 1;
      if (overBand(p, c, hw - 0.01, S) || overBand(p, t, hw - 0.01, S)) fails++;
    }
  }
  const pct = (/** @type {number} */ n) => `${((100 * n) / steps).toFixed(1)}%`;
  return {
    whole: pct(whole),
    trimmed: pct(trimmed),
    cut: pct(cut),
    gone: pct(gone),
    stripSlid: pct(stripSlid),
    stripGone: pct(stripGone),
    fails,
    tested,
  };
})();
if (MEASURE.fails > 0) {
  throw new Error(`band check: ${String(MEASURE.fails)} points over a band in the 360 facings`);
}
console.log(
  `release on one foe at 39 u over 360 facings: ring whole on ${MEASURE.whole}, trimmed on ${MEASURE.trimmed}, cut on ${MEASURE.cut}, gone on ${MEASURE.gone}; strip slid on ${MEASURE.stripSlid}, left out on ${MEASURE.stripGone}; ${String(MEASURE.tested)} points tested, none over a band`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];
/** @param {Row} row */
const pushRow = (row) => rows.push(row);
/** Name the panels for the band check's messages, then build them. @param {string} name @param {() => Row} build */
const row = (name, build) => {
  panelName = name;
  pushRow(build());
};

// 0 Family language ------------------------------------------------------------------
row("row 0", () => ({
  name: "Steel, the release: a reap that cost the Dervish an enchantment sheds one ring of sand off her; one that cost nothing is A's reap",
  beats: [
    reapScene({
      released: true,
      air: note(8, 206, "released: A's reap, the ring shed off her"),
    }),
    reapScene({ air: note(8, 206, "nothing to spend: A's reap alone") }),
    scene({
      actors: [dervish(ME, FOE, true), foe(FOE)],
      air:
        rel(ME, { others: [FOE] }) +
        float(FOE, "Miss") +
        note(8, 206, "released on a miss: the ring alone"),
    }),
    zoomRow(
      [
        (c, t, o) => reapOn(c, [t], { others: o }, D1) + rel(c, { others: [t, ...o] }, D1),
        (c, t, o) => reapOn(c, [t], { others: o }, D1),
        (c, t, o) => reapOn(c, [t], { others: o }, D1) + D1.drawIn(c, t, o),
      ],
      ["released", "A's reap", "A's draw-in"],
    ),
  ],
  captions: [
    "THE RELEASE: one short ring of 14 matte sand grains shed outward off the Dervish, about `casterFeet`, r+2 to r+6 out, each grain over A's shade dot with a shade tail back toward her. A's sand pair, nothing new. It plays as the enchantment is spent, with the land, and leaves. THE RELEASED REAP: A's crescent, bite and sand, unchanged.",
    "The same skill with no Dervish enchantment to spend: nothing is removed, no payoff, and the look is A's reap alone. That is the board's other half: a board-B attack that released nothing is not told apart from board A, because nothing happened that is B's.",
    "Pious Assault, Wearying Strike, Irresistible Sweep and Twin Moon Sweep spend hit or miss. A whiff is a message with no struck hit (#5499): no crescent, no bite. The ring still plays at the Dervish, through the `casterRemovedOnly` opt-in (open point 2). Nothing at the foe.",
    "Game zoom (1 px/u, bodies 14 px): the released reap is A's crescent plus a dotted ring round the Dervish herself, bigger than her body, all round; A's reap has nothing at her; A's draw-in is three short streams into her front. Out, round, at her: B. In, from the front: A.",
  ],
}));

// 1 Wounding Strike ----------------------------------------------------------------------
row("row 1", () => ({
  name: "Wounding Strike (elite): Bleeding; released, a Deep Wound too; the elite hairline on the crescent",
  beats: [
    reapScene({
      elite: true,
      released: true,
      foe: { over: D.bleedDrop(FOE) + D.stain(FOE) },
      air: note(8, 206, "released: the ring; `applied` bleeding, deep-wound"),
    }),
    reapScene({
      elite: true,
      foe: { over: D.bleedDrop(FOE) },
      air: note(8, 206, "nothing spent: Bleeding alone, no ring"),
    }),
    threeScene({
      elite: true,
      released: true,
      foe: (t) => ({ over: D.bleedDrop(t) + D.stain(t) }),
      air: () => note(8, 206, "three: one ring, three Deep Wounds"),
    }),
    closeUp((c, t, V) => reapOn(c, [t], { elite: true }, V) + rel(c, { others: [t] }, V), {
      over: D26.bleedDrop([166, 112]) + D26.stain([166, 112]),
    }),
  ],
  captions: [
    "The land (`dervish.ts:291-361`, elite, 5e, 0 s, 3 s): the reap and the bite, Warrior A's gold hairline just inside the crescent's lit edge. `applied` holds `bleeding`, and `deep-wound` exactly when the enchantment went. The renderer's Bleeding drop and Deep Wound stain carry the payoff; the ring says what it cost.",
    "The other case: no Dervish enchantment. Bleeding still lands, so the drop; nothing is removed, so no `deep-wound` and no ring. The hairline stays: it is the skill's, not the release's. 17 s and 17 s are amounts.",
    "On three: the loss is caster-side and runs once (`effectActsOnCaster`, `effects.ts:3990`), so one `status-removed` and one ring; the `if removed` runs per foe hit and holds for each, so each cleaved foe gets its Deep Wound. One ring per message, never per foe.",
    "Close-up, 2.6x: the hairline, gold, 0.7 u, inside the lit edge where the lune is thicker than 2.2 u, cut where the crescent is; the ring's grains, grain over shade, tails pointing back at her. Matte: no glow, no wash, no disc under her.",
  ],
}));

// 2 Eremite's Attack --------------------------------------------------------------------
{
  const four = FOUR;
  row("row 2", () => ({
    name: "Eremite's Attack: released, it strikes all adjacent foes; four bodies prove it, one to three do not, the ring does",
    beats: [
      scene({
        actors: [dervish(ROW_ME, ROW[0], true), ...four.map((t) => foe(t))],
        air:
          reapOn(ROW_ME, four) +
          rel(ROW_ME, { others: four }) +
          note(8, 206, "four foes: cleave-all, one crescent, the ring"),
      }),
      scene({
        actors: [dervish(ROW_ME, ROW[0], true), foe(ROW[0]), foe(ROW[1])],
        air:
          reapOn(ROW_ME, [ROW[0], ROW[1]]) +
          rel(ROW_ME, { others: [ROW[0], ROW[1]] }) +
          note(8, 206, "two foes, released: the ring is the tell"),
      }),
      scene({
        actors: [dervish(ROW_ME, ROW[0], true), foe(ROW[0]), foe(ROW[1])],
        air: reapOn(ROW_ME, [ROW[0], ROW[1]]) + note(8, 206, "two foes, nothing spent: A's reap"),
      }),
      (() => {
        // The panels' own geometry at half size.
        const c1 = /** @type {Pt} */ ([20, 115]);
        const h1 = /** @type {Pt[]} */ ([
          [59, 115],
          [82, 89],
          [98, 115],
          [82, 141],
        ]);
        const c2 = /** @type {Pt} */ ([140, 115]);
        const h2 = /** @type {Pt[]} */ ([
          [179, 115],
          [200, 93],
          [216, 119],
        ]);
        const all = [c1, ...h1, c2, ...h2];
        const others1 = all.filter((p) => p !== c1 && !h1.includes(p));
        const others2 = all.filter((p) => p !== c2 && !h2.includes(p));
        return scene({
          Z: 1,
          actors: [
            dervish(c1, h1[0], true, {}, D1),
            ...h1.map((t) => foe(t)),
            dervish(c2, h2[0], true, {}, D1),
            ...h2.map((t) => foe(t)),
          ],
          air:
            reapOn(c1, h1, { others: others1 }, D1) +
            rel(c1, { others: [...h1, ...others1] }, D1) +
            reapOn(c2, h2, { others: others2 }, D1) +
            ctext(60, 204, "Eremite's, four", 8) +
            ctext(185, 204, "A's reap, three", 8),
        });
      })(),
    ],
    captions: [
      "The land (`:718-773`, 5e, 0 s, 6 s): released, `cleavesAllWhen` (`:747`) takes every foe adjacent to the target, not the scythe's two (`weapon-attack.ts:1663-1680`). A's crescent through all four, a bite on each, and the ring. The +8 and +8 are amounts and drive nothing. The catalog spends on a hit only.",
      "Released on two: the cleave-all found only one neighbour, so the frame holds two hits, as A's reap on two would. The count proves nothing below four; the ring does. This is why the release needs `casterRemoved` (open point 1): without it, Eremite's on one to three foes shows nothing of B's.",
      "The other case: no enchantment, no removal, no bonus, the scythe's own cleave. A's reap alone. The look never counts bodies to guess a release and never reads the Dervish's statuses.",
      "Game zoom: four foes in one crescent and the ring at her, beside A's three. The crescent carries cleave-all with no new shape (A's plan); the ring is what says it was paid for.",
    ],
  }));
}

// 3 Reaper's Sweep ------------------------------------------------------------------------
{
  const rnd = prng(5745);
  row("row 3", () => ({
    name: "Reaper's Sweep (elite): Crippled; released, knocked down: K's clamped fall; the elite hairline",
    beats: [
      reapScene({
        elite: true,
        released: true,
        foe: { down: true, over: D.crippleDust(FOE, EAST) },
        ground: K2.fall(FOE, ME, rnd, [ME]),
        air: note(8, 206, "released: `knocked`, the fall; the ring"),
      }),
      reapScene({
        elite: true,
        foe: { over: D.crippleDust(FOE, EAST) },
        air: note(8, 206, "nothing spent: Crippled, standing, no ring"),
      }),
      threeScene({
        elite: true,
        released: true,
        foe: () => ({ down: true }),
        ground: ROW.map((t) =>
          K2.fall(t, ROW_ME, rnd, [ROW_ME, ...ROW.filter((x) => x !== t)]),
        ).join(""),
        air: () => note(8, 206, "three, released: three falls, one ring"),
      }),
      zoomRow(
        [
          (c, t, o) =>
            K1.fall(t, c, rnd, [c, ...o]) +
            reapOn(c, [t], { others: o, elite: true }, D1) +
            rel(c, { others: [t, ...o] }, D1),
          (c, t) => D1.smash(c, t) + D1.print(t, c),
          (c, t, o) => reapOn(c, [t], { others: o, elite: true }, D1) + D1.crippleDust(t, EAST),
        ],
        ["Reaper's, released", "F's smash", "nothing spent"],
        118,
        [true, false, true],
        [{ down: true }, {}, {}],
      ),
    ],
    captions: [
      "The land (`:1355-1395`, elite, 7 adrenaline): the reap, the bite, the hairline; `applied` holds `crippled`, the renderer's cue. Released, `knocked`: K's fall, A's slam clamped out of every band, under the renderer's lying pose. The fall is the payoff; the ring is the price. 13 s and 3 s are amounts.",
      "The other case: Crippled, still standing, no ring. `knocked` is false exactly when nothing was spent, so the fall is never drawn without the ring, and the ring never with a fall on a standing foe.",
      "On three: the knockdown sits in the per-foe `if`, so every foe hit falls; the loss is once. Three falls, each clamped against the others' bands, one ring. Looks per hit for the payoff, per message for the release.",
      "Game zoom: Reaper's fall is ground art round a lying body with a crescent through it; F's smash is a thick iron trail over the top of the foe ending in a print, no crescent. The ring at the Dervish is the third difference.",
    ],
  }));
}

// 4 Pious Assault -------------------------------------------------------------------------
{
  const [T, A, B] = ROW;
  const others = [ROW_ME, ...ROW];
  const N = /** @type {Pt} */ ([206, 112]);
  row("row 4", () => ({
    name: "Pious Assault: spent hit or miss; released, adjacent foes take more: A's round from the counts; the recharge is cut",
    beats: [
      threeScene({
        released: true,
        ground:
          D.round(T, { others: others.filter((p) => p !== T) }) +
          D.round(A, { others: others.filter((p) => p !== A) }) +
          D.round(B, { others: others.filter((p) => p !== B) }),
        air: () =>
          countTag(T, "3") +
          countTag(A, "3") +
          countTag(B, "3") +
          note(8, 206, "released on a hit: the round on 2+, the ring"),
      }),
      threeScene({
        air: () =>
          countTag(T, "1") +
          countTag(A, "1") +
          countTag(B, "1") +
          note(8, 206, "nothing spent: 1 each, no round, no ring"),
      }),
      scene({
        actors: [dervish(ME, FOE, true), foe(FOE)],
        air:
          rel(ME, { others: [FOE] }) +
          float(FOE, "Miss") +
          note(8, 206, "missed, alone: no hit; the ring at her"),
      }),
      scene({
        actors: [dervish(ME, FOE, true), foe(FOE), foe(N)],
        air:
          reapOn(ME, [FOE, N]) +
          rel(ME, { others: [FOE, N] }) +
          countTag(FOE, "1") +
          countTag(N, "1") +
          note(8, 206, "missed, a neighbour: the splash makes hits"),
      }),
    ],
    captions: [
      "The land (`:1399-1425`, 5e, 0 s, 12 s, class `melee`, cleaves with a scythe): released on a hit, the `if` runs per foe hit, so 35 splashes round each; the three stand adjacent to one another, so each counts 3: its blow and two splashes. A's round on 2 or more, from the counts, and the ring. The 35 and the 75% faster recharge are cut.",
      "The other case: nothing to spend, no splash. Each hit counts 1: no round and no ring. The recharge is a `recharge-faster` on the caster's bar and is on no impact field (A's rule: the bar shows it).",
      "Missed alone (`PIOUS_ASSAULT` `:91` rides `onFailedToHit` too): the enchantment goes, the splash finds no neighbour, and the message holds no hit. The ring plays at her through `casterRemovedOnly`; nothing at the foe. A whiff with nothing to spend is nothing of ours.",
      "The gap, named: both missed (she is Blinded), the splash round each missed foe hits the other: two hits counting 1, `targeted` on T. They draw as A's reap through both, as A's splash-only foe does (A, decision 1). No flag tells a splash from a blow; the ring is right either way.",
    ],
  }));
}

// 5 Wearying Strike ---------------------------------------------------------------------
row("row 5", () => ({
  name: "Wearying Strike: spent hit or miss; released, a Deep Wound; nothing to spend, Weakness on the Dervish: the not-released tell",
  beats: [
    reapScene({
      released: true,
      foe: { over: D.stain(FOE) },
      air: note(8, 206, "released on a hit: deep-wound, the ring"),
    }),
    reapScene({
      me: { over: D.weakWeapon(ME, FOE) },
      air: note(8, 206, "nothing spent: `casterApplied` weakness"),
    }),
    scene({
      actors: [dervish(ME, FOE, true), foe(FOE)],
      air:
        rel(ME, { others: [FOE] }) +
        float(FOE, "Miss") +
        note(8, 206, "released on a miss: the ring alone"),
    }),
    scene({
      actors: [dervish(ME, FOE, true, { over: D.weakWeapon(ME, FOE) }), foe(FOE)],
      air: float(FOE, "Miss") + note(8, 206, "a miss, nothing spent: nothing of ours"),
    }),
  ],
  captions: [
    "The land (`:1474-1516`, 6 adrenaline): released on a hit, `applied` holds `deep-wound` (9 s, an amount), the renderer's stain, and the ring. `WEARYING_STRIKE_EITHER_WAY` (`:130`) reads `caster-lacks` before the loss, so a Dervish who had one to spend takes no Weakness.",
    "The other case: no enchantment. The Weakness is a `status-applied` on the caster: `frame.casterApplied` holds `weakness` (#5486), never a hit. The renderer's Weakness cue at her hand says it; B draws no ring and nothing at her. Weakness and the ring are exclusive on a clean hit.",
    "Released on a miss: the spend rides `onFailedToHit`, so the enchantment goes with no hit and no Deep Wound (it needs the hit). The ring plays at her through `casterRemovedOnly`. Nothing at the foe.",
    "A miss with nothing to spend: Weakness on her, no hit, no removal. The renderer's cue alone; `casterApplied` makes no hit and B's opt-in keys on `casterRemoved` only, so nothing of ours plays. The Weakness is the renderer's to say.",
  ],
}));

// 6 Irresistible Sweep ------------------------------------------------------------------
row("row 6", () => ({
  name: "Irresistible Sweep: spent hit or miss; released, unblockable and strips a stance: the strip; unblockable is cut",
  beats: [
    reapScene({
      released: true,
      air: stripOn(FOE, ME, [ME]) + note(8, 206, "released, a foe in a stance: the strip"),
    }),
    reapScene({
      released: true,
      air: note(8, 206, "released, no stance: the ring, no strip"),
    }),
    reapScene({
      foe: { over: D.stanceRing(FOE) },
      air: note(8, 206, "nothing spent: the stance holds, A's reap"),
    }),
    closeUp(
      (c, t, V) => reapOn(c, [t], {}, V) + rel(c, { others: [t] }, V) + stripOn(t, c, [c], V),
    ),
  ],
  captions: [
    "The land (`:1566-1606`, 5 adrenaline): released, `removedIds` on the struck foe holds a stance id (its definition's category says so), and the renderer's stance ring is gone. THE STRIP: a short steel sliver peeled off the far rim and lifted clear, a dark notch where it came from. The +13 is an amount.",
    "Released on a foe in no stance: the loss happens and the blow cannot be blocked, but nothing is stripped, so `removedIds` is empty: the ring and A's reap, no strip. Unblockable is on no field and has no tell; a blow that was not blocked simply landed.",
    "The other case: nothing spent, the blow could have been blocked, and the stance stays (the renderer's pale ring at r+5). A's reap alone. The miss case is Wearying's: the ring alone through `casterRemovedOnly`.",
    "Close-up, 2.6x: the strip, a 9 u lune 2.6 u thick, 3.5 u off the far rim, its ends turned out, iron outline, A's lit edge outside; the notch on the rim. Steel, not the stance ring's pale or the enchantment ring's brass: one mark for both strips. It slides down the rim to clear any band.",
  ],
}));

// 7 Rending Sweep -----------------------------------------------------------------------
{
  const others = [ROW_ME, ...ROW];
  row("row 7", () => ({
    name: "Rending Sweep: released, each foe hit loses an enchantment: the strip at each `removedEnchantments`",
    beats: [
      threeScene({
        released: true,
        air: (c, h) =>
          h
            .map((t) =>
              stripOn(
                t,
                c,
                others.filter((p) => p !== t && p !== c),
              ),
            )
            .join("") + note(8, 206, "released, three enchanted: three strips, one ring"),
      }),
      threeScene({
        released: true,
        air: (c, h) =>
          h
            .slice(0, 2)
            .map((t) =>
              stripOn(
                t,
                c,
                others.filter((p) => p !== t && p !== c),
              ),
            )
            .join("") + note(8, 206, "released, one unenchanted: two strips"),
      }),
      threeScene({
        foe: (t) => ({ over: D.enchantRing(t) }),
        air: () => note(8, 206, "nothing spent: the enchantments stay"),
      }),
      (() => {
        const c = /** @type {Pt} */ ([20, 115]);
        const h = /** @type {Pt[]} */ ([
          [59, 115],
          [80, 93],
          [96, 119],
        ]);
        const c2 = /** @type {Pt} */ ([150, 118]);
        const t2 = /** @type {Pt} */ ([188, 109]);
        const all = [c, ...h, c2, t2];
        const o1 = all.filter((p) => p !== c && !h.includes(p));
        const o2 = all.filter((p) => p !== c2 && p !== t2);
        return scene({
          Z: 1,
          actors: [
            dervish(c, h[0], true, {}, D1),
            ...h.map((t) => foe(t)),
            dervish(c2, t2, true, {}, D1),
            foe(t2, { over: D1.stanceRing(t2) }),
          ],
          air:
            reapOn(c, h, { others: o1 }, D1) +
            rel(c, { others: [...h, ...o1] }, D1) +
            h.map((t) => stripOn(t, c, [...h.filter((x) => x !== t), ...o1], D1)).join("") +
            reapOn(c2, [t2], { others: o2 }, D1) +
            D1.unstance(t2, c2) +
            ctext(58, 204, "Rending, three", 8) +
            ctext(185, 204, "E's unstance", 8),
        });
      })(),
    ],
    captions: [
      "The land (`:1650-1687`, 6 adrenaline): the loss is once a use, and the `if removed` strips each foe hit. `removedEnchantments` ≥ 1 on each struck foe: the strip at each, and one ring. The +17 is an amount. The renderer's enchantment ring on each is gone with what it showed.",
      "Released, one foe holding nothing: the strip is drawn only where `removedEnchantments` says one went. Never from the snapshot, never guessed from a ring the renderer drew a moment before.",
      "The other case: nothing spent, nothing stripped. The foes keep their enchantments (the renderer's brass ring at r+3.25); A's reap alone. A foe stripped of one of two keeps its ring; the strip still says one went.",
      "Game zoom: Rending's three strips round a row, the ring at the Dervish; beside, E's unstance (three stance-ring pieces skidding along a chop). The strip is one lit sliver per body at its far rim, not a scatter of pale ring.",
    ],
  }));
}

// 8 Twin Moon Sweep -----------------------------------------------------------------------
row("row 8", () => ({
  name: "Twin Moon Sweep: released before the blows, it strikes twice: one reap that bites twice, Assassin B's second star on `damage` 2",
  beats: [
    reapScene({
      released: true,
      twice: true,
      me: { health: 0.75 },
      air: countTag(FOE, "2") + note(8, 206, "released: `damage` 2, the second star, the ring"),
    }),
    reapScene({
      me: { health: 0.75 },
      air: countTag(FOE, "1") + note(8, 206, "nothing spent: one strike, one star"),
    }),
    threeScene({
      released: true,
      twice: true,
      air: (c, h) =>
        h.map((t) => countTag(t, "2")).join("") +
        note(8, 206, "three, released: two each, one ring"),
    }),
    closeUp(
      (c, t, V) =>
        reapOn(c, [t], { twice: [t] }, V) + rel(c, { others: [t] }, V) + countTag(t, "2", 2.6),
    ),
  ],
  captions: [
    "The land (`:3156-3217`, 7 adrenaline): `onRelease` runs before the blows (`weapon-attack.ts:1644-1653`): a heal, the loss, and, if lost, a second heal; then two strikes at 75%, unblockable. Every struck body counts `damage` 2: A's reap and bite, and Assassin B's second star out along the bite's normal. The ring. No draw-in.",
    "The other case: no enchantment, one strike (`oneWhile`), one heal. `damage` 1: A's reap alone. The caster's own hit carries `healed` 1 or 2, but a heal counts at full Health as nothing (no event), so the heals are never the tell; the count and the ring are.",
    "On three: each cleaved foe takes both strikes and counts 2; a star each, one ring. GW1: 'always attacks only once … both attacks hit simultaneously': one crescent, never two passes, never a dual.",
    "Close-up, 2.6x: the bite and its gold star (the renderer's), the second star 5 u further out (`STAR_STEP`, Assassin B's), the ring at her. 18 and 26 are amounts: the floats say them. No draw-in: the heal comes from the spend, and sand in and out at once would muddle the one idea.",
  ],
}));

// 9 Reads apart I ----------------------------------------------------------------------
{
  const rnd = prng(5746);
  row("row 9", () => ({
    name: "Reads apart I: the release beside A's draw-in and Earth's dust; the released reap beside A's; the ring at study scale",
    beats: [
      (() => {
        const ps = /** @type {Pt[]} */ ([
          [34, 110],
          [96, 110],
          [158, 110],
          [220, 110],
        ]);
        const t = /** @type {Pt} */ ([250, 60]);
        const feet = (/** @type {Pt} */ b) => /** @type {Pt} */ ([b[0], b[1] + 0.7 * BODY]);
        return scene({
          Z: 1,
          ground:
            E1.dustRing(feet(ps[2]), BODY * 1.4, rnd, 0.8, true) +
            E1.dustPuff(feet(ps[3]), 9, 0.9, rnd, true),
          actors: ps.map((p) => dervish(p, t, false, { bar: true }, D1)),
          air:
            rel(ps[0], { others: ps.slice(1) }, D1) +
            D1.drawIn(
              ps[1],
              [ps[1][0] + 38, 100],
              ps.filter((p) => p !== ps[1]),
            ) +
            ctext(34, 164, "release", 8) +
            ctext(96, 164, "draw-in", 8) +
            ctext(158, 164, "Earth ring", 8) +
            ctext(220, 164, "Earth puff", 8),
        });
      })(),
      zoomRow(
        [
          (c, t, o) => reapOn(c, [t], { others: o }, D1) + rel(c, { others: [t, ...o] }, D1),
          (c, t, o) => reapOn(c, [t], { others: o }, D1),
          (c, t, o) =>
            reapOn(c, [t], { others: o, elite: true }, D1) + rel(c, { others: [t, ...o] }, D1),
        ],
        ["released", "A's reap", "released, elite"],
      ),
      (() => {
        const a = /** @type {Pt} */ ([64, 120]);
        const b = /** @type {Pt} */ ([186, 120]);
        return scene({
          actors: [dervish(a, [120, 90], false), dervish(b, [240, 90], false)],
          air:
            rel(a, { others: [b] }) +
            D.drawIn(b, [240, 90], [a]) +
            ctext(64, 200, "release: out, all round", 8) +
            ctext(186, 200, "draw-in: in, from front", 8),
        });
      })(),
      (() => {
        const a = /** @type {Pt} */ ([64, 120]);
        const b = /** @type {Pt} */ ([186, 120]);
        return scene({
          ground: E2.dustRing([b[0], b[1] + 0.7 * R], R * 1.4, rnd, 0.8, true),
          actors: [dervish(a, [120, 90], false), dervish(b, [240, 90], false)],
          air:
            rel(a, { others: [b] }) +
            ctext(64, 200, "release: grains, in air", 8) +
            ctext(186, 200, "Earth: puffs, on floor", 8),
        });
      })(),
    ],
    captions: [
      "Game zoom, the four: the release is a dotted ring of 1 px grains round her, all round, in the air, each with a dark tail inward; A's draw-in is three short streams into her front; Earth's dust ring is soft ochre puffs on the floor round the feet; Earth's puff is one soft cloud. Same warm family, four shapes.",
      "Game zoom, the reaps: the released reap and A's differ only by the ring at the Dervish, which is the point; the elite adds a gold line inside the crescent's edge, at 1 px the faintest read, and the bar names the skill.",
      "Study scale: the release beside the draw-in. A's sand runs in toward her chest from the front; B's leaves her in every direction at once. Never both from one message: Twin Moon's heal draws no draw-in (row 8).",
      "Study scale: the release beside Earth's dust ring. Earth's is a disc of soft ochre puffs with a rim, on the floor, settling; the release is fourteen hard matte grains, in the air, each with a tail, leaving. No disc, no puff, no rim, no ochre.",
    ],
  }));
}

// 10 Reads apart II ----------------------------------------------------------------------
{
  const rnd = prng(5747);
  row("row 10", () => ({
    name: "Reads apart II: Twin Moon beside Warrior I's twin pass and Assassin B's dual; the strip beside A's bite and E's unstance",
    beats: [
      zoomRow(
        [
          (c, t, o) =>
            reapOn(c, [t], { others: o, twice: [t] }, D1) + rel(c, { others: [t, ...o] }, D1),
          (c, t) => D1.slash(c, t) + D1.slashBite(c, t) + D1.twinPass(c, t) + D1.twinBite(c, t),
          (c, t) => DL1.dualLand(c, t, { count: 2 }),
        ],
        ["Twin Moon", "I's twin pass", "B's dual"],
        118,
        [true, false, false],
      ),
      scene({
        actors: [dervish(ME, FOE, true), foe(FOE)],
        air:
          reapOn(ME, [FOE], { twice: [FOE] }) +
          rel(ME, { others: [FOE] }) +
          note(8, 206, "Twin Moon: one crescent, two stars"),
      }),
      zoomRow(
        [
          (c, t, o) => reapOn(c, [t], { others: o }, D1) + stripOn(t, c, o, D1),
          (c, t) => D1.edge(c, t) + D1.bite(t, c),
          (c, t) => D1.chop(c, t) + D1.notch(t, c) + D1.unstance(t, c),
        ],
        ["the strip", "A's bite", "E's unstance"],
        118,
        [true, false, false],
      ),
      (() => {
        const ground = K2.fall(FOE, ME, rnd, [ME]);
        return scene({
          ground,
          actors: [dervish(ME, FOE, true), foe(FOE, { down: true })],
          air:
            reapOn(ME, [FOE], { elite: true }) +
            rel(ME, { others: [FOE] }) +
            note(8, 206, "Reaper's: the crescent, the fall, the ring"),
        });
      })(),
    ],
    captions: [
      "Game zoom: Twin Moon is one crescent round the Dervish with two gold stars on the foe; Warrior I's twin pass is a sword slash and a second blade crossing back through the foe; Assassin B's dual is two thrusts from two hands meeting at one landing. One sweep, two passes, two blades.",
      "Study scale, Twin Moon released: the second star sits on the bite's normal, outside the rim, clear of every band; it is drawn only where clear. The crescent is never doubled: the game strikes twice in one swing.",
      "Game zoom: the strip is a lit sliver at the far rim, away from the Dervish; A's bite is a chevron at the near rim from the shoulder; E's unstance is three pale ring pieces skidding past the foe along a chop. The strip is small and in one place.",
      "Study scale, Reaper's released: the crescent through a lying foe, K's fall round it on the floor, the hairline, the ring. F's smash (row 3, game zoom) comes over the top as an iron trail; the reap stays low and the fall stays on the ground.",
    ],
  }));
}

// 11 The stack -----------------------------------------------------------------------------------
{
  const twoA = /** @type {Pt} */ ([42, 128]);
  const twoB = /** @type {Pt} */ ([198, 128]);
  const twoT = /** @type {Pt} */ ([120, 128]);
  const twoN = /** @type {Pt} */ ([162, 84]);
  const nMe = /** @type {Pt} */ ([64, 196]);
  const nFoe = /** @type {Pt} */ ([64, 196 - 39 * S]);
  const sMe = /** @type {Pt} */ ([186, 72]);
  const sFoe = /** @type {Pt} */ ([186, 72 + 39 * S]);
  const ledge = /** @type {Pt} */ ([196, 60]);
  row("row 11", () => ({
    name: "The stack: two Dervishes; the caster gone; a foe on another layer; a foe due north and due south, every r+8 dashed",
    beats: [
      scene({
        actors: [
          dervish(twoA, twoT, true, { over: enchPip(twoA) }),
          dervish(twoB, twoT, true),
          foe(twoT, { over: D.stain(twoT) }),
          foe(twoN),
        ],
        air:
          reapOn(twoA, [twoT, twoN], { others: [twoB] }) +
          rel(twoA, { others: [twoB, twoT, twoN] }) +
          reapOn(twoB, [twoT], { others: [twoA, twoN] }) +
          note(8, 206, "two messages: one released, one not"),
      }),
      scene({
        actors: [
          { x: ME[0], y: ME[1], team: C.friend, gone: true },
          foe(FOE, { over: D.stain(FOE) }),
        ],
        air: stripOn(FOE, ME, []) + note(8, 206, "caster gone: no crescent, no ring"),
      }),
      scene({
        ground: `<rect x="150" y="18" width="96" height="70" rx="6" fill="#55524a" fill-opacity="0.55" stroke="${C.ink}" stroke-dasharray="4 3"/>`,
        actors: [dervish(ME, FOE, true), foe(FOE), foe(ledge, { fade: 0.8 })],
        air:
          reapOn(ME, [FOE], { others: [ledge] }) +
          rel(ME, { others: [FOE, ledge] }) +
          note(8, 206, "the ledge foe: not cleaved, not on the frame"),
      }),
      scene({
        actors: [dervish(nMe, nFoe, true), foe(nFoe), dervish(sMe, sFoe, true), foe(sFoe)],
        air:
          bands(nMe) +
          bands(nFoe) +
          bands(sMe) +
          bands(sFoe) +
          reapOn(nMe, [nFoe], { others: [sMe, sFoe] }) +
          rel(nMe, { others: [nFoe, sMe, sFoe] }) +
          reapOn(sMe, [sFoe], { others: [nMe, nFoe] }) +
          rel(sMe, { others: [sFoe, nMe, nFoe] }) +
          ctext(62, 14, "foe due north", 8) +
          ctext(190, 14, "foe due south", 8),
      }),
    ],
    captions: [
      "Two Dervishes on one foe: two messages. The one who spent gets her ring, the other none; each crescent from its own hand through its own hits. Per message and per hit, never per foe, and the ring is always at the Dervish who paid, keyed on her own message's `casterRemoved`.",
      "The caster dead or gone: `casterFeet` is `undefined`, so no ring and no crescent (it is centred there). The payoffs on the hits are theirs and still land: the renderer's stain, the strip (drawn from `at`, away from the hit's own `facing`).",
      "A foe on another layer is not cleaved (`cleaveVictims` reads `floors`, `weapon-attack.ts:221-240`) and makes no hit, so the crescent does not reach for it. The ring is tested against its band all the same: every body drawn counts.",
      `Every r+8 dashed. Left, foe due north: the crescent is cut over her own band, the ring is whole: it stays inside r+6, under her own line. Right, foe due south: she stands inside its column, over its line, and the ring keeps only what lies under it. Over 360 facings: whole ${MEASURE.whole}, trimmed ${MEASURE.trimmed}, cut ${MEASURE.cut}, gone ${MEASURE.gone}.`,
    ],
  }));
}

const EXTRA_ROWS = 2;

// ---- the board -----------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "released: the reap and the ring",
  "nothing spent, or the other case",
  "the case left, or the stack",
  "at game zoom, close up, or apart",
];
/** @type {string[]} */
const longCaptions = [];
const checkCaption = (
  /** @type {number} */ ri,
  /** @type {number} */ bi,
  /** @type {string} */ cap,
) => {
  const n = wrapCaption(cap, PW, 11).length;
  if (n > CAPTION_LINES)
    longCaptions.push(
      `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
    );
};
let boardBody = "";
rows.forEach((r, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${r.name}`, 13, "#d8dde3");
  r.beats.forEach((art, bi) => {
    checkCaption(ri, bi, r.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, r.captions[bi], ri * 100 + bi, STUDY)}</g>`;
  });
});
/**
 * @param {number} ri @param {string} title
 * @param {Array<[string, string, { fill: string, dark: string, light: string }]>} extras
 */
const extraRow = (ri, title, extras) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 13, "#d8dde3");
  extras.forEach(([art, cap, floor], bi) => {
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};
/**
 * The kit on a floor: a released reap with the strip, and the ring alone.
 * The lone Dervish stands up and right, out of the pair's columns: a body
 * drawn over another's r+8 line would lose its ring (row 11).
 */
const kitOn = () => {
  const a = /** @type {Pt} */ ([40, 160]);
  const b = /** @type {Pt} */ ([116, 146]);
  const d = /** @type {Pt} */ ([200, 74]);
  return scene({
    actors: [
      dervish(a, b, true, { bar: false }),
      foe(b, { bar: false }),
      dervish(d, [240, 50], false, { bar: false }),
    ],
    air:
      reapOn(a, [b], { others: [d] }) +
      rel(a, { others: [b, d] }) +
      stripOn(b, a, [d]) +
      rel(d, { others: [a, b] }),
  });
};
panelName = "floors";
extraRow(
  rows.length,
  "Floors: the released reap, the strip and the ring alone on the darkest, the palest and the sand floors; sand on sand is the risk",
  [
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor: the grains are the lightest warm thing on it and read at once, the shade tails all but vanish. The strip's steel and lit edge read like A's crescent; its notch is within a step of the floor and does not need to.`,
      HALL,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass: as the hall. The sand's warm grains sit apart from the green; nothing of B's is green or dark enough to sink.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the palest floor: the grains go pale on pale and the ring reads by its shade dots and tails, a dotted ring of dark ticks pointing in; the strip reads by its iron outline and notch.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${SANDSTONE.fill} Sandstone Steps (the desert's ground): sand on sand. The grains are two steps lighter than the floor with a shade dot and tail each, and read as grains because they stand in one ring round her, evenly spaced, never scattered.`,
      SANDSTONE,
    ],
  ],
);
panelName = "reduced motion";
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours, no shake; the ring is a still at full spread",
  [
    [
      reapScene({ released: true }),
      "The release, held: the ring at its full spread (r+6), every grain at once, no travel out; A's crescent a still with its ghosts as lines. The 300 ms fade in and out is the only motion.",
      STUDY,
    ],
    [
      scene({
        actors: [dervish(ME, FOE, true), foe(FOE)],
        air: rel(ME, { others: [FOE] }) + float(FOE, "Miss"),
      }),
      "The release on a miss, held: the ring alone, at full spread, 300 ms. Nothing at the foe; the renderer's float keeps its own rule.",
      STUDY,
    ],
    [
      reapScene({ released: true, air: stripOn(FOE, ME, [ME]) }),
      "The strip, held: the sliver drawn lifted, at its full 3.5 u off the rim; it does not peel in.",
      STUDY,
    ],
    (() => {
      const rnd = prng(5748);
      return [
        reapScene({
          released: true,
          elite: true,
          twice: false,
          foe: { down: true },
          ground: K2.fall(FOE, ME, rnd, [ME]),
        }),
        "Reaper's, held: the fall drawn whole, K's rule (no shake: no art of B's shakes the camera), the hairline, the ring.",
        STUDY,
      ];
    })(),
  ],
);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
if (bandFails.length > 0) {
  throw new Error(
    `band check: ${String(bandFails.length)} drawn points over a body's r+8 line:\n  ${bandFails.slice(0, 20).join("\n  ")}`,
  );
}
console.log(
  `band check: ${String(checkedPoints)} drawn points in the panels, none over any body's band`,
);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Dervish slice, board B: Scythe Mastery, the release. A reap that cost an enchantment sheds one ring of sand",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. One slice, B: rows 1-8. A's reap, bite, round, sand: board A's. Pose, arc, star, floats, cues: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `sand ${SAND.grain} / ${SAND.shade} (A's, the release's grains and tails) · steel ${STEEL.steel} · edge ${STEEL.edge} (the strip's outside) · iron ${STEEL.iron} · notch ${STEEL.ironDark} · elite ${STEEL.eliteGold} · gold ${STEEL.gold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's reap, bite, round · Warrior A's hairline · K's clamped fall · Assassin B's second star · E's crit · the renderer's Bleeding, Deep Wound, Crippled, Weakness cues · nothing new mixed`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `the release: ${String(D.GRAINS)} grains about casterFeet, r+${String(D.RING_FROM)} to r+${String(D.RING_TO)}, tails ${String(D.TAIL)} u in · the strip: 9 u, 3.5 u off the far rim, slides ≤ 2.25 rad · band: over r+8, r+8 wide, open up, every body`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-releases-study", svg, W);
execFileSync("magick", [
  out,
  "-alpha",
  "off",
  "-strip",
  "-define",
  "png:compression-level=9",
  "-define",
  "png:compression-filter=1",
  "-define",
  "png:compression-strategy=1",
  out,
]);
console.log(
  `${out}: ${String(Math.round(statSync(out).size / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(bytes)} bytes)`,
);
