// Study board for #5273, Dervish slice, Scythe Mastery board A: the reap.
// Nine attacks that lose no Dervish enchantment: Victorious Sweep, Zealous
// Sweep, Chilling Victory, Crippling Sweep, Reap Impurities, Crippling
// Victory, Lyssa's Assault, Radiant Scythe and Farmer's Scythe. Nothing here
// is in the game yet (`signatures/dervish.ts` is an empty table); the board
// sets the Dervish's family language and the Scythe Mastery board plan.
//
// The one idea: THE REAP. A scythe hits whoever stands in its crescent (the
// wielded scythe's `cleaveTargets: 2`, every attack skill too, #977). One
// sweep reads as one crescent that lands on several bodies, from the frame's
// hits only, and a plain scythe swing reads as neither.
//
// Three beats of ours, on top of the renderer's pose, orange arc, swing
// flash, gold star, floats, lock layer and condition cues:
//   the reap (one translucent steel crescent from the scythe hand round the
//     front, through exactly the bodies struck, sand off its trailing edge),
//   the bite per body (a short curved slit where the crescent met each),
//   the round (the three splash skills: three dark iron blades in a broken ring
//     at the feet of each body the counts prove the round reached).
// The payoffs are the earlier boards' marks: A's parry and glint, E's crit,
// the renderer's Crippled cue; Victorious Sweep's gain is a sand draw-in.
//
// Rows: 0 the family; 1-9 the nine; 10-11 reads apart; 12 the stack;
// 13 floors; 14 reduced motion.
//
// `node scripts/assets/5273-steel-scythes-study.mjs` writes
// docs/art/5273-steel-scythes-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { earthVocab } from "./earth-study-vocab.mjs";
import { holyVocab } from "./holy-study-vocab.mjs";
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
import { steelScytheVocab } from "./steel-scythe-vocab.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelScytheVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelScytheVocab(S);
const D26 = steelScytheVocab(2.6); // the close-ups
const D1 = steelScytheVocab(1); // game zoom
const E2 = earthVocab(S);
const E1 = earthVocab(1);
const W2 = waterVocab(S);
const W1 = waterVocab(1);
const H1 = holyVocab(1);
const { BODY, STEEL, SAND, TRAIN, HALL, HEAVENLY } = D;
const { SANDSTONE } = E2;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const ENERGY_BAR = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string,
 *   bar?: boolean, health?: number, fade?: number }} Actor
 */
/** Everything a body wears at `Z` px/unit. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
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
/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------
// A melee pair 39 u apart (RANGE_MELEE is 40), the foe a little higher, as the Steel boards.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
/**
 * Three in a row across the Dervish's front, on an arc 40 u round her,
 * the Dervish facing south: the target and two cleaved foes, each 34 u from
 * the target (within AREA_ADJACENT, 40 u) and none in another's column.
 */
const ROW_ME = /** @type {Pt} */ ([125, 58]);
const ROW = /** @type {Pt[]} */ ([
  [125, 140],
  [186, 111],
  [64, 111],
]);
/** Three in a cluster: the target and two cleaved foes behind it. */
const CL_ME = /** @type {Pt} */ ([48, 140]);
const CL = /** @type {Pt[]} */ ([
  [122, 122],
  [190, 92],
  [184, 158],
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
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(Math.max(6, Math.min(x, PW - 6 - s.length * 4.6)), y, s, 8, C.ink);
/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = "#ffd9a0") => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${fill}"/>`
  );
};
/** A foe's spell cast the blow cut short: its bar stopped, dimmed (the renderer's). @param {Pt} t */
const cutCast = (t, Z = S) => `<g opacity="0.45">${castBar(t, 0.55, Z, "#b39ddb")}</g>`;
/** The renderer's Energy bar under the Dervish, up a notch (the glint's companion). @param {Pt} c @param {number} k */
const energyBar = (c, k, Z = S) => castBar(c, k, Z, ENERGY_BAR);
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
/** The renderer's lock on a bar slot: a small grey pane over the foe's bar (the disable). @param {Pt} t */
const lockPane = (t, Z = S) =>
  `<rect x="${f(t[0] + 6 * Z)}" y="${f(t[1] - BODY * Z - 13 * Z)}" width="${f(6 * Z)}" height="${f(6 * Z)}" fill="#8b949e" fill-opacity="0.9" stroke="#0d1117" stroke-width="${f(0.6 * Z)}"/>`;
/** A condition pip on a body's flank, the study's stand-in for "it holds a condition". @param {Pt} t */
const condPip = (t, fill = "#d29922", Z = S) =>
  `<circle cx="${f(t[0] + 10 * Z)}" cy="${f(t[1] - 8 * Z)}" r="${f(2.6 * Z)}" fill="${fill}" stroke="#0d1117" stroke-width="${f(0.6 * Z)}"/>`;
/**
 * The study's tag for a hit's `damage` count, beside the body's flank: what
 * the frame holds, not a float the renderer draws. @param {Pt} t @param {string} n
 */
const countTag = (t, n, Z = S) =>
  `<rect x="${f(t[0] + 9 * Z)}" y="${f(t[1] + 4 * Z)}" width="${f(9 * Z)}" height="${f(8 * Z)}" rx="${f(1.5 * Z)}" fill="#0d1117" fill-opacity="0.85" stroke="${FLOAT_HARM}" stroke-width="${f(0.5 * Z)}"/>` +
  `<text x="${f(t[0] + 13.5 * Z)}" y="${f(t[1] + 10.5 * Z)}" font-family="DejaVu Sans" font-size="${f(6.5 * Z)}" font-weight="bold" fill="${FLOAT_HARM}" text-anchor="middle">${n}</text>`;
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

/**
 * The full reap look: the crescent through every hit and a bite on each
 * struck body. `struck` defaults to all hits; a hit with no blow of its own
 * is still passed through. @param {Pt} c @param {Pt[]} hits
 */
const reapOn = (
  c,
  hits,
  /** @type {{ struck?: Pt[], others?: Pt[], k?: number, sand?: boolean, crit?: Pt[] }} */ o = {},
  V = D,
) =>
  V.reap(c, hits, o) +
  (o.struck ?? hits).map((t) => V.reapBite(c, hits, t, { others: o.others })).join("") +
  (o.crit ?? []).map((t) => V.biteCrit(c, hits, t, o.others)).join("");
/** The pair with the reap landed. */
const reapScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, crit?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [dervish(ME, FOE, true, o.me), foe(FOE, o.foe)],
    air: reapOn(ME, [FOE], { crit: o.crit ? [FOE] : [] }) + (o.air ?? ""),
  });
/** Three foes, the reap through all three. */
const threeScene = (
  /** @type {{ row?: boolean, health?: number[], air?: string, ground?: string, foeOver?: string[], struck?: Pt[] }} */ o = {},
) => {
  const c = o.row === false ? CL_ME : ROW_ME;
  const hits = o.row === false ? CL : ROW;
  return scene({
    ground: o.ground,
    actors: [
      dervish(c, hits[0], true),
      ...hits.map((t, i) => foe(t, { health: o.health?.[i] ?? 0.8, over: o.foeOver?.[i] })),
    ],
    air: reapOn(c, hits, { struck: o.struck }) + (o.air ?? ""),
  });
};
/**
 * Three pairs at game zoom in one panel: `looks` draws each pair's air art
 * at 1 px/u, bodies 14 px, 39 u apart. @param {Array<(c: Pt, t: Pt) => string>} looks
 */
const zoomRow = (
  looks,
  labels = /** @type {string[]} */ ([]),
  y = 118,
  reaping = [true, true, true],
) =>
  scene({
    Z: 1,
    actors: looks.flatMap((_, i) => {
      const c = /** @type {Pt} */ ([28 + i * 82, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [dervish(c, t, reaping[i] ?? true, { bar: true }, D1), foe(t, { bar: true })];
    }),
    air:
      looks
        .map((look, i) => {
          const c = /** @type {Pt} */ ([28 + i * 82, y]);
          const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
          return look(c, t);
        })
        .join("") + labels.map((l, i) => ctext(47 + i * 82, y + 46, l, 8)).join(""),
  });
/** Game zoom of three foes in a row and in a cluster, side by side. */
const zoomThree = (
  /** @type {(c: Pt, hits: Pt[]) => string} */ extra = () => "",
  labels = ["a row", "a cluster"],
) => {
  const c1 = /** @type {Pt} */ ([58, 70]);
  const h1 = /** @type {Pt[]} */ ([
    [58, 110],
    [89, 96],
    [27, 96],
  ]);
  const c2 = /** @type {Pt} */ ([140, 118]);
  const h2 = /** @type {Pt[]} */ ([
    [177, 109],
    [211, 94],
    [208, 127],
  ]);
  return scene({
    Z: 1,
    actors: [
      dervish(c1, h1[0], true, {}, D1),
      ...h1.map((t) => foe(t)),
      dervish(c2, h2[0], true, {}, D1),
      ...h2.map((t) => foe(t)),
    ],
    air:
      reapOn(c1, h1, {}, D1) +
      reapOn(c2, h2, {}, D1) +
      extra(c1, h1) +
      extra(c2, h2) +
      ctext(55, 204, labels[0], 8) +
      ctext(180, 204, labels[1], 8),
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
// The reap on one foe at 39 u over 360 facings: how often the sweep is
// mirrored to the off side; how often the crescent is whole, trimmed at a
// tip (80% or more kept), cut through, or gone; how often the bite slides
// down the rim or is left out; how often nothing of ours shows; and the
// bearing off due north at which the bite first holds.
const MEASURE = (() => {
  const steps = 360;
  let mirrored = 0,
    whole = 0,
    trimmed = 0,
    cut = 0,
    gone = 0,
    slid = 0,
    biteGone = 0,
    nothing = 0;
  const far = 39 * S;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const t = /** @type {Pt} */ ([Math.cos(a) * far, Math.sin(a) * far]);
    const P = D.bestPath(c, [t], [c, t]);
    const kept = D.runs(P, [c, t]).reduce((n, r) => n + r.length, 0) / P.pts.length;
    const M = D.meet(c, [t], t);
    if (P.back < 0) mirrored++;
    if (kept === 1) whole++;
    else if (kept >= 0.8) trimmed++;
    else if (kept > 0) cut++;
    else gone++;
    if (M.clear && M.slid > 0) slid++;
    if (!M.clear) biteGone++;
    if (kept === 0 && !M.clear) nothing++;
  }
  let firstClear = 90;
  for (let deg = 0; deg <= 90; deg += 0.5) {
    const r = (deg * Math.PI) / 180;
    const t = /** @type {Pt} */ ([Math.sin(r) * far, -Math.cos(r) * far]);
    if (D.meet(c, [t], t).clear) {
      firstClear = deg;
      break;
    }
  }
  const pct = (/** @type {number} */ n) => `${((100 * n) / steps).toFixed(1)}%`;
  return {
    mirrored: pct(mirrored),
    whole: pct(whole),
    trimmed: pct(trimmed),
    cut: pct(cut),
    gone: pct(gone),
    slid: pct(slid),
    biteGone: pct(biteGone),
    nothing: pct(nothing),
    firstClear: `${String(firstClear)}°`,
  };
})();
console.log(
  `reap on one foe at 39 u over 360 facings: mirrored on ${MEASURE.mirrored}; crescent whole on ${MEASURE.whole}, trimmed at a tip on ${MEASURE.trimmed}, cut through on ${MEASURE.cut}, gone on ${MEASURE.gone}; bite slid down the rim on ${MEASURE.slid}, left out on ${MEASURE.biteGone}; nothing of ours on ${MEASURE.nothing}; the bite first holds ${MEASURE.firstClear} off due north`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Steel, the reap: one crescent through every body struck, a bite on each; sand off its trailing edge is the Dervish's accent",
  beats: [
    reapScene({ air: note(8, 206, "the reap on one foe: crescent, bite, sand") }),
    threeScene({ air: note(8, 206, "on three: one crescent, three bites") }),
    scene({
      actors: [dervish(ME, FOE, false, { over: D.swingFlash(ME, FOE) }), foe(FOE)],
      air: note(8, 206, "a plain swing: the pose and the swing flash"),
    }),
    zoomRow(
      [
        (c, t) => reapOn(c, [t], {}, D1),
        (c, t) => reapOn(c, [t], {}, D1) + D1.skillArc(c, t),
        (c, t) => D1.swingFlash(c, t),
      ],
      ["reap", "reap + the arc", "plain"],
      118,
      [true, true, false],
    ),
  ],
  captions: [
    "THE REAP: one translucent steel crescent from the scythe hand (back-right of the line, r+1) round the front, low at the feet, through the struck body and 0.35 rad past, at least 110°. Lit edge outside, three motion ghosts behind, the blade at the leading tip. THE BITE: a short curved slit where the crescent met the rim, by the gold star. THE SAND: matte grains off the tail's inside.",
    "The reap on three in a row: the target and the two the scythe cleaved (`cleaveTargets: 2`, `weapons.ts:303`). One crescent, its radius running from body to body, through exactly the three struck; a bite on each, on the side the crescent came from. Each cleaved foe is its own `ImpactHit`, `targeted` false; the primary is `targeted`. Never an area test.",
    "A plain scythe swing is neither: the renderer's pose (the 110° reap about the body's centre, `weapon-pose.ts:148`) and its swing flash, a 2 u arc at r+6 for 0.12 s. No crescent, no bite, no sand. An attack skill adds the renderer's orange arc and gold star; every board-A look sits on top of those and repaints none.",
    "At game zoom (1 px/u, bodies 14 px) the read is at body scale: a pale crescent wider than the body, bending round the Dervish's front, a dark slit on the foe. The orange skill arc (6 u at r+6) lies inside the crescent and does not hide it. The sand is 1 px grains and is the second read. The bar names the skill.",
  ],
});

// 1 Victorious Sweep --------------------------------------------------------------------
rows.push({
  name: "Victorious Sweep: the reap; a gain on the caster's `healed` hit draws sand in to the Dervish",
  beats: [
    reapScene({ foe: { health: 0.35 } }),
    reapScene({
      foe: { health: 0.35 },
      me: { health: 0.6 },
      air:
        D.drawIn(ME, FOE) +
        float(ME, "+70", FLOAT_HEAL) +
        note(8, 206, "the caster's hit, `healed` 1: the draw-in"),
    }),
    reapScene({
      foe: { health: 0.95 },
      me: { health: 0.6 },
      air: note(8, 206, "the foe had more Health: no `healed`, the reap only"),
    }),
    closeUp((c, t, V) => reapOn(c, [t], {}, V) + V.drawIn(c, t), { health: 0.35 }),
  ],
  captions: [
    "The land (`dervish.ts:568-624`, 5e, 0 s, 4 s): the reap and the bite on the struck hit (`damage` > 0). Its attack class is `melee`, but cleave is the wielded weapon's (`weapon-attack.ts:228`): with a scythe it cleaves like the rest. The +21 is an amount and drives nothing.",
    "The payoff: the gain is a `heal` on the caster (`effects.ts:687-709`), and `signatureStrikeOf` makes it a hit on the caster with `healed` > 0, `targeted` false. THE DRAW-IN: three short sand streams curling in to the chest, a faint matte wash. Once per message: `healed` counts each cleaved foe that qualified, but a count of heals is not drawn as three draw-ins.",
    "The other case: the foe had more Health. No heal event, no caster hit, the reap alone. Also at full Health: `applyHeal` pushes nothing when nothing is missing, so the look says only what the frame says. 'Less Health' is never read from the snapshot.",
    "Close-up, 2.6x: the crescent's lune (11 u at its thickest, thin at both ends, run at the feet), its iron outline and lit outer edge, the ghosts, the blade at the tip; the bite's slit along the travel; the draw-in's grains, shade under grain, thinning as they arrive. No ray, no light from above: that is Holy.",
  ],
});

// 2 Zealous Sweep ----------------------------------------------------------------------
rows.push({
  name: "Zealous Sweep: Energy and adrenaline per foe hit; the bites are the count, A's glint is the frame's `energy`",
  beats: [
    reapScene({
      air: D.glint(ME, FOE) + energyBar(ME, 0.55) + note(8, 206, "one foe: one bite, the glint"),
    }),
    threeScene({
      air: D.glint(ROW_ME, ROW[0]) + note(8, 206, "three foes: three bites, one glint"),
    }),
    threeScene({
      row: false,
      air: D.glint(CL_ME, CL[0]) + note(8, 206, "a cluster: the crescent cut at the bands"),
    }),
    zoomThree((c, h) => D1.glint(c, h[0])),
  ],
  captions: [
    "The land (`:626-670`, 5e, 0 s, 10 s): the reap, the bite, and A's glint at the hand on the frame's `energy` (`skill-signatures.ts:376`). 'For each foe you hit' is `perTarget` on the gain, so one foe pays once.",
    "On three: the scythe cleaves, so three hits, three bites, and the caster gains three times. The frame says so only as one `energy` flag; the count is the bites. One glint, never three, and never an amount: 9 Energy and 3 adrenaline are numbers the bar and the Energy bar show.",
    "The cluster: two cleaved foes behind the target (cleave is measured from the target, `weapon-attack.ts:221-240`). The crescent's radius follows them out, but one stands over another's r+8 line in its column, so the crescent is cut there by the band rule: its low run and the three bites carry the read.",
    "Game zoom, a row and a cluster: one crescent and three slits each, the glint at the hand. The crescent is the per-foe read; the glint is the payoff and is the same however many foes paid.",
  ],
});

// 3 Chilling Victory ------------------------------------------------------------------
{
  const T = ROW[0];
  const A = ROW[1];
  const B = ROW[2];
  rows.push({
    name: "Chilling Victory: a foe hit with less Health takes cold, and so does every foe next to it; the round where `damage` counts 2 or more",
    beats: [
      threeScene({
        health: [0.35, 0.9, 0.9],
        ground:
          D.round(T, { others: [ROW_ME, A, B] }) +
          D.round(A, { others: [ROW_ME, T, B] }) +
          D.round(B, { others: [ROW_ME, T, A] }),
        air:
          countTag(T, "2") +
          countTag(A, "2") +
          countTag(B, "2") +
          note(8, 206, "T qualifies: T 2, A 2, B 2 (blow + cold)"),
      }),
      threeScene({
        health: [0.9, 0.9, 0.9],
        air:
          countTag(T, "1") +
          countTag(A, "1") +
          countTag(B, "1") +
          note(8, 206, "none qualifies: 1 each, no round"),
      }),
      scene({
        ground: D.round(T, { others: [ROW_ME, A, B] }) + D.round(A, { others: [ROW_ME, T, B] }),
        actors: [
          dervish(ROW_ME, T, true),
          foe(T, { health: 0.35 }),
          foe(A, { health: 0.9 }),
          foe(B, { health: 0.9 }),
        ],
        air:
          reapOn(ROW_ME, [T, A, B]) +
          countTag(T, "2") +
          countTag(A, "2") +
          countTag(B, "1") +
          note(8, 206, "B not cleaved, only T's cold: 1, drawn as cleaved"),
      }),
      zoomThree(
        (c, h) => h.map((t) => D1.round(t, { others: [c, ...h.filter((x) => x !== t)] })).join(""),
        ["all at 2+: three rounds", "the same in a cluster"],
      ),
    ],
    captions: [
      "The land (`:1427-1472`, 6 adrenaline): the reap through three. Only T has less Health; the effects run once per foe hit (`weapon-attack.ts:1794`), so T takes its cold and the splash goes to every foe next to T: A and B. Each body then counts 2. THE ROUND, three steel blades in a broken ring at the feet, at every hit counting 2 or more: the cold reached it.",
      "The other case: no foe had less Health. One damage event each, no round. 'Less Health' is never read from the snapshot; the count is the only read. The +13 and the 26 are amounts; cold is on no `ImpactHit` field (the damage event carries no type), so the round stays Steel.",
      "The gap, named: here B was not cleaved (it missed, or the scythe found two others) and took T's cold alone. It counts 1, exactly like a plain cleaved foe: the frame cannot tell a splash hit from a cleave hit (`effects.ts:500-506`: no type, no area, no flag). So B gets the crescent and a bite, and no round. Drawn the same; no position test.",
      "Game zoom: the round is a ground mark round the feet, under the bodies, the size of a body and a half; it reads as 'this one took more' beside the slit. Up to 4 on a body when all three qualify and stand together: the round is drawn once, never per count.",
    ],
  });
}

// 4 Crippling Sweep ---------------------------------------------------------------------
rows.push({
  name: "Crippling Sweep: every foe hit is Crippled; the moving bonus is cut",
  beats: [
    reapScene({
      air: D.crippleDust(FOE, EAST) + note(8, 206, "`applied` holds `crippled`: the cue"),
    }),
    threeScene({
      air:
        ROW.map((t) => D.crippleDust(t, EAST)).join("") +
        note(8, 206, "three foes: three cues, per hit"),
    }),
    reapScene({
      foe: { under: D.motion(FOE, EAST) },
      air: D.crippleDust(FOE, EAST) + note(8, 206, "a running foe: the same; +13 has no tell"),
    }),
    zoomRow(
      [
        (c, t) => reapOn(c, [t], {}, D1) + D1.crippleDust(t, EAST),
        (c, t) => reapOn(c, [t], {}, D1),
      ],
      ["Crippling Sweep", "Farmer's Scythe"],
    ),
  ],
  captions: [
    "The land (`:1608-1648`, 5e, 0 s, 6 s): the reap and the bite, and `applied` holding `crippled` on each hit. The renderer's Crippled cue, the dust behind the feet, carries the payoff (`body-conditions`); nothing of ours repaints it. The 10 s is an amount.",
    "On three: the effects run per foe hit, so each cleaved foe is Crippled too, and each gets its own cue. The payoff is per foe because the game's is.",
    "The cut: '+13 if the foe is moving' is the server's test (`target-moving`) and is folded into the one damage packet. A running foe and a standing one draw the same. Nothing of ours says 'moving'.",
    "Game zoom: the dust is the only difference from a skill with no payoff, and it is the renderer's.",
  ],
});

// 5 Reap Impurities ------------------------------------------------------------------
{
  const T = ROW[0];
  const A = ROW[1];
  const B = ROW[2];
  rows.push({
    name: "Reap Impurities: each foe hit loses a condition; for each that does, the foes next to it take holy; the round where `removed` holds one",
    beats: [
      threeScene({
        foeOver: [condPip(T), "", ""],
        ground: D.round(T, { others: [ROW_ME, A, B] }),
        air:
          countTag(T, "1") +
          countTag(A, "2") +
          countTag(B, "2") +
          note(8, 206, "T loses one: `removed` 1 on T, the round at T"),
      }),
      threeScene({
        air:
          countTag(T, "1") +
          countTag(A, "1") +
          countTag(B, "1") +
          note(8, 206, "no conditions: nothing removed, no round"),
      }),
      reapScene({
        foe: { over: condPip(FOE) },
        ground: D.round(FOE, { others: [ME] }),
        air: note(8, 206, "one foe, with a condition: the round, no one hurt"),
      }),
      closeUp((c, t, V) => V.round(t, { others: [c] }) + reapOn(c, [t], {}, V), {
        over: condPip([166, 112], "#d29922", 2.6),
      }),
    ],
    captions: [
      "The land (`:1879-1936`, 5 adrenaline, class `melee`, cleaves with a scythe): the reap through three. T held a condition and lost it: `removed` ≥ 1 on T's hit (`combat-feedback.ts:477-485`). THE ROUND at T: the holy went out from it, to A and B and never to T (the wiki: 'only to adjacent foes'). The source is exact here, from `removed`.",
      "The other case: no one held a condition. Nothing is removed and nothing splashes; the reap alone. The look never reads statuses from the snapshot to guess. The 34 is an amount; holy is on no field, so the round stays Steel and never takes Holy's white-gold.",
      "One foe alone with a condition: it loses it, `removed` 1, and the round is drawn at it though no other foe stands near. The round says 'it went out from here', which the frame proves; who it reached is the receivers' own hits.",
      "Close-up, 2.6x: the round's three blades, 1.35 rad each, 120° apart, dark iron with a lit outer edge, each hooked outward at its tip: the blow handed on. A ground ellipse at 0.45, r+12 wide round the feet. Never a full ring, never a ripple, never a pulse.",
    ],
  });
}

// 6 Crippling Victory --------------------------------------------------------------------
{
  const T = FOE;
  const N1 = /** @type {Pt} */ ([208, 100]);
  rows.push({
    name: "Crippling Victory: Crippled on every foe hit; with more Health, the foes next to it take earth and the foe struck is spared",
    beats: [
      scene({
        ground: D.round(N1, { others: [ME, T] }),
        actors: [
          dervish(ME, T, true, { health: 0.9 }),
          foe(T, { health: 0.4 }),
          foe(N1, { health: 0.9 }),
        ],
        air:
          reapOn(ME, [T], { others: [N1] }) +
          D.crippleDust(T, EAST) +
          countTag(T, "1") +
          countTag(N1, "1") +
          note(8, 206, "N took no blow: no `crippled`, so the round"),
      }),
      threeScene({
        health: [0.95, 0.95, 0.95],
        air:
          ROW.map((t) => D.crippleDust(t, EAST)).join("") +
          note(8, 206, "less Health than all three: Crippled, no earth"),
      }),
      threeScene({
        health: [0.35, 0.95, 0.95],
        ground:
          D.round(ROW[1], { others: [ROW_ME, ROW[0], ROW[2]] }) +
          D.round(ROW[2], { others: [ROW_ME, ROW[0], ROW[1]] }),
        air:
          ROW.map((t) => D.crippleDust(t, EAST)).join("") +
          countTag(ROW[0], "1") +
          countTag(ROW[1], "2") +
          countTag(ROW[2], "2") +
          note(8, 206, "cleaved and splashed: `crippled` and 2"),
      }),
      zoomRow(
        [
          (c, t) => reapOn(c, [t], {}, D1) + D1.crippleDust(t, EAST),
          (c, t) => reapOn(c, [t], {}, D1) + D1.round(t, { others: [c] }),
        ],
        ["struck: the cue", "struck and splashed"],
      ),
    ],
    captions: [
      "The land (`:1985-2042`, 6 adrenaline): the reap, Crippled on the target; it has less Health, so its neighbours take earth and it is spared. N1 and N2 took no blow (missed, or the scythe found two others). They count 1 with no `crippled`: the blow always cripples, so a hit without it is a splash. The crescent skips them; the round is drawn at each.",
      "The other case: the Dervish had less Health than every foe. Every hit is Crippled and counts 1; nothing splashes, no round. 'More Health' is never read from the snapshot. The 7 s and the 26 are amounts; earth is on no field.",
      "A cleaved foe can be splashed too. T qualifies; A and B, next to T and cleaved, hold `crippled` and count 2: blow plus T's earth. The round at each: `crippled` with 2 or more, or no `crippled` at all. This skill alone tells cleave from splash, through `applied`, because only the blow cripples.",
      "Game zoom: a struck foe shows the cue and the slit; a foe struck and splashed adds the round under it, dark iron on the ground. A foe that was only splashed shows the round alone, with no crescent. The target is never splashed by its own earth.",
    ],
  });
}

// 7 Lyssa's Assault ----------------------------------------------------------------------
rows.push({
  name: "Lyssa's Assault: the reap interrupts; on a caster, A's parry, and the lock layer shows the disable",
  beats: [
    reapScene({
      foe: { over: cutCast(FOE) },
      air:
        D.parry(FOE, ME) +
        lockPane(FOE) +
        note(8, 206, "`interrupted`: A's parry; the lock layer's pane"),
    }),
    reapScene({ air: note(8, 206, "an idle foe: the blow only, no parry") }),
    threeScene({
      foeOver: [cutCast(ROW[0]), "", cutCast(ROW[2])],
      air:
        D.parry(ROW[0], ROW_ME) +
        D.parry(ROW[2], ROW_ME) +
        note(8, 206, "two of three casting: two parries, per hit"),
    }),
    closeUp((c, t, V) => reapOn(c, [t], {}, V) + V.parry(t, c), { over: cutCast([166, 112], 2.6) }),
  ],
  captions: [
    "The land (`:2044-2085`, 5e, 1/2 s, 15 s, 50% damage): the reap and the bite, and A's parry at the foe's hand when the hit is `interrupted` (`combat-feedback.ts:433`). The 1/2 s wind-up gets no cast art (`cast-beats.ts:65`). If the Dervish is enchanted, the disable is a `skill-disabled`, drawn by the lock layer (`skill-locks.ts:191-195`).",
    "The other case: the foe was doing nothing to interrupt. The hit has no `interrupted`, so the reap and bite alone. 'Enchanted' is read only through the lock layer's own event, never from the Dervish's statuses. The 8 s is an amount.",
    "The interrupt is an effect, and effects run once per foe hit: a cleaved foe that was casting is interrupted too. Two of three casting, two parries; the third, idle, gets its bite. Each parry is keyed on its own hit's `interrupted`.",
    "Close-up, 2.6x: the parry is A's unchanged, two blades crossing at the foe's hand with a spark; it sits on top of the bite. The scythe's crescent carries the parry's second blade at game zoom, and the two do not merge.",
  ],
});

// 8 Radiant Scythe --------------------------------------------------------------------------
rows.push({
  name: "Radiant Scythe: Energy if it hits, through A's glint; the bonus per point of Energy is cut",
  beats: [
    reapScene({
      air: D.glint(ME, FOE) + energyBar(ME, 0.7) + note(8, 206, "the frame's `energy`: A's glint"),
    }),
    threeScene({
      air: D.glint(ROW_ME, ROW[0]) + note(8, 206, "three foes: three bites, one glint"),
    }),
    reapScene({
      me: { health: 0.8 },
      air: energyBar(ME, 0.95) + note(8, 206, "at full Energy: no gain event, no glint"),
    }),
    zoomRow(
      [(c, t) => reapOn(c, [t], {}, D1) + D1.glint(c, t), (c, t) => reapOn(c, [t], {}, D1)],
      ["Radiant, gained", "full Energy"],
    ),
  ],
  captions: [
    "The land (`:3000-3053`, 6 adrenaline): the reap, the bite, and A's glint on the frame's `energy`. The 5.8 Energy is gained once however many foes the scythe cleaves (the corpus text, ADR-0038): one glint either way.",
    "On three: three bites, one glint. Zealous Sweep's three gains and Radiant's one look the same, because the frame's `energy` is one flag; the bar tells them apart.",
    "The other case: at full Energy the gain pushes no event (`effects.ts:798-800`), so no glint. The look follows the frame and never fills in what a hit 'should' have given. The +1 per point of Energy (up to 25) is an amount: cut.",
    "Game zoom: the glint is a small blue spark at the hand, inside the crescent's start; it reads as the Dervish's, not the foe's.",
  ],
});

// 9 Farmer's Scythe --------------------------------------------------------------------------
rows.push({
  name: "Farmer's Scythe: recharges at once if it hits more than one foe; the bites are the fact, the bar shows the recharge",
  beats: [
    reapScene({ air: note(8, 206, "one foe: the reap, one bite") }),
    scene({
      actors: [dervish(ROW_ME, ROW[0], true), foe(ROW[0]), foe(ROW[1])],
      air:
        reapOn(ROW_ME, [ROW[0], ROW[1]]) +
        note(8, 206, "two foes: two bites; that is the whole tell"),
    }),
    threeScene({ air: note(8, 206, "three: three bites") }),
    zoomThree(),
  ],
  captions: [
    "The land (`:3055-3089`, 5e, 0 s, 20 s): the reap and the bite. +29 is an amount. With one foe there is nothing more to say, and the look says nothing more.",
    "Two foes hit: the recharge is a `recharge-faster` on the caster's bar and is on no impact field. The two bites are the fact 'more than one'; the client never counts hits to fire a look of its own. The skill bar's slot coming back at once is the renderer's and says the rest.",
    "Three: the same, one bite more. No elite on board A, so no gold hairline anywhere on this board.",
    "Game zoom, a row and a cluster. Farmer's is the plainest skill of the nine and is the reference for 'the reap and nothing else'.",
  ],
});

// 10 Reads apart I ------------------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([30, 118]);
  const t = /** @type {Pt} */ ([68, 109]);
  const pairs = /** @type {Array<[Pt, Pt]>} */ ([
    [c, t],
    [
      [112, 118],
      [150, 109],
    ],
    [
      [190, 118],
      [228, 109],
    ],
  ]);
  rows.push({
    name: "Reads apart I: the reap beside Warrior A's edge and stamp, Warrior E's Cleave and Assassin A's thrust",
    beats: [
      threeScene({ air: note(8, 206, "the reap: one crescent through all three") }),
      scene({
        actors: [
          { x: ROW_ME[0], y: ROW_ME[1], team: C.friend, over: D.axe(ROW_ME, ROW[0], "strike") },
          ...ROW.map((t) => foe(t)),
        ],
        air:
          D.chop(ROW_ME, ROW[0]) +
          D.notch(ROW[0], ROW_ME) +
          D.carry(ROW[0], ROW[1], ROW_ME) +
          D.carry(ROW[0], ROW[2], ROW_ME) +
          note(8, 206, "E's Cleave: a chop, then a carry to each"),
      }),
      scene({
        actors: [
          { x: ME[0], y: ME[1], team: C.friend, over: D.weapon(ME, FOE, "strike") },
          foe(FOE),
        ],
        ground: D.stamp(FOE, ME),
        air:
          D.edge(ME, FOE) +
          D.bite(FOE, ME) +
          note(8, 206, "Warrior A: the edge fan from the shoulder, the stamp"),
      }),
      scene({
        Z: 1,
        actors: pairs.flatMap(([a, b], i) => [dervish(a, b, i === 0, {}, D1), foe(b)]),
        air:
          reapOn(c, [t], {}, D1) +
          D1.edge(pairs[1][0], pairs[1][1]) +
          D1.bite(pairs[1][1], pairs[1][0]) +
          D1.thrust(pairs[2][0], pairs[2][1]) +
          D1.opening(pairs[2][1], pairs[2][0]) +
          ctext(49, 164, "the reap", 8) +
          ctext(131, 164, "A's edge", 8) +
          ctext(209, 164, "Assassin A", 8),
      }),
    ],
    captions: [
      "The reap through three: one sweep, from the hand round the front, its radius running body to body. The bites face the way it came. Nothing lands first: all three are met by the same stroke.",
      "Warrior E's Cleave (`steel-sweeps.ts:814-815`): the axe's chop and wedge on the target, then a lower, thinner carry from the target's chest to each splashed foe. A chop plus carries, starting at the target; the reap is one crescent starting at the hand and passing through the target, with no wedge.",
      "Warrior A's edge: a fan filled from the shoulder to a lit arc over the foe, the chevron bite, the stamp on the floor behind. The reap is wider and lower, a lune not filled to the body, curved round the Dervish's front; no stamp, no chevron. Weight is the crescent's width.",
      "Game zoom: the reap is the widest pale shape of the three and the only one that bends round the attacker; A's edge is a fan; Assassin A's thrust is short and straight with its dark shadow. Each reads at body scale without the bar.",
    ],
  });
}

// 11 Reads apart II -----------------------------------------------------------------------------
{
  const rnd = prng(5730);
  const p = /** @type {Pt} */ ([125, 104]);
  const n1 = /** @type {Pt} */ ([28, 110]);
  const n2 = /** @type {Pt} */ ([90, 110]);
  const n3 = /** @type {Pt} */ ([160, 110]);
  const n4 = /** @type {Pt} */ ([222, 110]);
  const feet = (/** @type {Pt} */ b) => /** @type {Pt} */ ([b[0], b[1] + 0.7 * BODY]);
  rows.push({
    name: "Reads apart II: the round beside Jungle's spokes and the Water, Earth and Holy splashes; the sand beside Earth's dust",
    beats: [
      scene({
        ground: D.round(p),
        actors: [foe(p)],
        air: note(8, 206, "the round: three iron blades, hooked out"),
      }),
      scene({
        ground: D.spokes(
          [62, 120],
          [
            [190, 70],
            [190, 170],
          ],
        ),
        actors: [foe([62, 120]), foe([190, 70]), foe([190, 170])],
        air:
          D.splashBite([62, 120], [190, 70]) +
          D.splashBite([62, 120], [190, 170]) +
          note(8, 206, "Assassin A, Jungle: charcoal spokes"),
      }),
      scene({
        ground: W2.splash(p, R * 1.3, rnd, 1, true),
        actors: [foe(p)],
        air: note(8, 206, "Water's splash: teal ring, droplets"),
      }),
      scene({
        Z: 1,
        ground:
          D1.round(n1) +
          W1.splash(n2, BODY * 1.3, rnd, 1, true) +
          E1.dustRing(feet(n3), BODY * 1.4, rnd, 0.8, true) +
          H1.flashRing(feet(n4), BODY * 1.5),
        actors: [foe(n1), foe(n2), foe(n3), foe(n4)],
        air:
          ctext(28, 164, "round", 8) +
          ctext(90, 164, "Water", 8) +
          ctext(160, 164, "Earth", 8) +
          ctext(222, 164, "Holy", 8) +
          `<g>${(() => {
            const q = /** @type {Pt} */ ([125, 40]);
            return (
              D1.reap([q[0] - 60, q[1]], [[q[0] - 22, q[1] - 6]], { blade: false }) +
              E1.dustPuff([q[0] + 50, q[1] + 6], 9, 0.9, rnd, true)
            );
          })()}</g>` +
          ctext(80, 70, "sand (a line of grains)", 7) +
          ctext(178, 70, "Earth's dust (puffs)", 7),
      }),
    ],
    captions: [
      "THE ROUND: three short dark iron blades laid in a broken ring at the feet, the lit edge outside, each hooked outward at its tip. It hands the blow on to the ground round the body; it never points at a neighbour, because the frame does not say which neighbour the splash came from.",
      "Assassin A's Jungle Strike (`5273-steel-daggers-study.md`): flat charcoal spokes from the foe's feet to each neighbour, the shadow thrown. The round is lit steel, curved, and stays at one body's feet; the spokes are dark, straight, and run between bodies.",
      "Water's splash (`5273-water-strikes-study.md`): a teal ring at the feet, a crown of droplets, mist; Holy's flash ring is white-gold on a warm edge, Earth's dust ring is ochre puffs. The round has no colour but steel's and no particles: three blades.",
      "Game zoom, the four splashes side by side; above, the sand against Earth's dust. The sand is a single line of 1 px grains along the crescent's tail, in the air; Earth's dust is soft puffs on the ground with an ochre core and a rim. Same warm family, two shapes.",
    ],
  });
}

// 12 The stack -----------------------------------------------------------------------------------
{
  const nMe = /** @type {Pt} */ ([64, 204]);
  const nFoe = /** @type {Pt} */ ([64, 204 - 39 * S]);
  const fMe = /** @type {Pt} */ ([172, 204]);
  const OFF = (30 * Math.PI) / 180;
  const fFoe = /** @type {Pt} */ ([172 + 39 * S * Math.sin(OFF), 204 - 39 * S * Math.cos(OFF)]);
  const bT = FOE;
  const bA = /** @type {Pt} */ ([206, 98]);
  const twoA = /** @type {Pt} */ ([40, 92]);
  const twoB = /** @type {Pt} */ ([44, 176]);
  const twoT = /** @type {Pt} */ ([124, 128]);
  const twoN = /** @type {Pt} */ ([196, 148]);
  rows.push({
    name: "The stack: a blocked target with a struck cleaved foe; a critical reap; two Dervishes; a foe due north, every r+8 dashed",
    beats: [
      scene({
        actors: [dervish(ME, bT, true), foe(bT), foe(bA)],
        air:
          reapOn(ME, [bA]) +
          float(bT, "Blocked", FLOAT_INFO) +
          float(bA, "-31", FLOAT_HARM) +
          note(8, 206, "the target blocked: no hit; the crescent through A"),
      }),
      reapScene({
        crit: true,
        foe: { over: "" },
        air: float(FOE, "-48", "#ffd23d") + note(8, 206, "`critical`: E's crit mark at the bite"),
      }),
      scene({
        actors: [dervish(twoA, twoT, true), dervish(twoB, twoT, true), foe(twoT), foe(twoN)],
        air:
          reapOn(twoA, [twoT, twoN]) +
          reapOn(twoB, [twoT]) +
          note(8, 206, "two messages: two crescents, two bites on T"),
      }),
      scene({
        actors: [dervish(nMe, nFoe, true), foe(nFoe), dervish(fMe, fFoe, true), foe(fFoe)],
        air:
          bands(nMe) +
          bands(nFoe) +
          bands(fMe) +
          bands(fFoe) +
          reapOn(nMe, [nFoe]) +
          reapOn(fMe, [fFoe]) +
          ctext(62, 14, "due north", 8) +
          ctext(190, 14, "30° east of north", 8),
      }),
    ],
    captions: [
      "The target blocked, the cleaved foe struck. A blocked blow makes no hit: `blocked` is only added to a body that already has one (`combat-feedback.ts:503-510`), and nothing else lands on it. So the frame holds A alone: the crescent through A, A's bite; the target gets the renderer's float. Bite only where struck.",
      "A critical reap: E's crit mark at the bite's mouth on `critical` (per hit: each cleaved foe rolls its own crit, `weapon-attack.ts:1752-1765`), the renderer's crit tint under it. One mark per critted body, never on the crescent.",
      "Two Dervishes on one foe: two messages, two complete looks, each crescent from its own hand through its own hits. Looks are per message and per hit, never per foe; nothing merges the two on T. A dead target makes no hit and no look; a foe on another floor is not cleaved (`cleaveVictims` reads `floors`) and is not on the frame.",
      `Left, due north at 39 u: the foe stands over the Dervish's r+8 line in her column. The crescent is cut there, its two ends stay, and the bite is left out: the renderer's star and float carry it. Right, 30° off north: the bite holds (first at ${MEASURE.firstClear}). Over 360 facings: whole ${MEASURE.whole}, trimmed ${MEASURE.trimmed}, cut ${MEASURE.cut}; bite left out ${MEASURE.biteGone}.`,
    ],
  });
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
  "the reap and the land",
  "the payoff, or the other case",
  "the case left, or the stack",
  "at game zoom, or the read apart",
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
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${row.name}`, 13, "#d8dde3");
  row.beats.forEach((art, bi) => {
    checkCaption(ri, bi, row.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, row.captions[bi], ri * 100 + bi, STUDY)}</g>`;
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
/** The kit on a floor: the reap on one foe, on two with a round, and the draw-in. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([40, 60]);
  const b = /** @type {Pt} */ ([114, 46]);
  const d = /** @type {Pt} */ ([200, 60]);
  const c = /** @type {Pt} */ ([44, 168]);
  const h = /** @type {Pt[]} */ ([
    [118, 160],
    [190, 128],
  ]);
  return scene({
    ground: D.round(h[0], { others: [c, h[1]] }),
    actors: [
      dervish(a, b, true, { bar: false }),
      foe(b, { bar: false }),
      dervish(c, h[0], true, { bar: false }),
      ...h.map((t) => foe(t, { bar: false })),
      dervish(d, [240, 40], false, { bar: false }),
    ],
    air: reapOn(a, [b]) + reapOn(c, h) + D.drawIn(d, [240, 40]),
  });
};
extraRow(
  rows.length,
  "Floors: the reap, the round and the draw-in on the darkest, the palest and the sand floors; sand on sand is the risk",
  [
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor: the crescent's pale fill and lit edge read at once; the grains are the lightest warm thing on it. The round's iron is within a step of the floor and its lit edge carries it.`,
      HALL,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass: as the hall. The sand's warm grains sit apart from the green; nothing of ours is green or dark enough to sink.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the palest floor: the crescent's fill vanishes and the iron outline and the ghosts carry it; the grains read by their shade dot. The round reads by its iron.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${SANDSTONE.fill} Sandstone Steps (the desert's ground): sand on sand. The grains are two steps lighter than the floor with a shade under each; they read as grains, not as floor, because they lie in a line along steel.`,
      SANDSTONE,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours, no shake; the crescent is a still at full sweep",
  [
    [
      reapScene(),
      "The reap, held: the crescent at its full sweep with its ghosts drawn as still lines, the bite, the sand. No sweep animation, no shake.",
      STUDY,
    ],
    [
      threeScene({ ground: D.round(ROW[0], { others: [ROW_ME, ROW[1], ROW[2]] }) }),
      "On three with a round, held: every bite and the round drawn at once at full size. The 300 ms fade in and out is the only motion, as the existing looks do.",
      STUDY,
    ],
    [
      reapScene({ me: { health: 0.6 }, air: D.drawIn(ME, FOE) }),
      "The draw-in, held: the grains still, at full length; nothing travels in.",
      STUDY,
    ],
    [
      reapScene({ foe: { over: cutCast(FOE) }, air: D.parry(FOE, ME) }),
      "Lyssa's parry, held: A's rule. The floats and the lock pane are the renderer's and keep their own reduced-motion rule.",
      STUDY,
    ],
  ],
);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Dervish slice, board A: Scythe Mastery, the reap. One crescent through every body struck",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. One slice, A: rows 1-9. Pose, arc, swing flash, star, floats, cues, lock pane: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} (the crescent's outside, the slit's lip, the round's edge) · iron ${STEEL.iron} · motion ${STEEL.motion} (the ghosts) · sand ${SAND.grain} / ${SAND.shade} (new) · gold ${STEEL.gold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's parry and glint · E's crit · the renderer's arc ${D.ARC}, swing flash, Crippled cue and lock layer · bodies ${String(BODY)} u, crescent ${String(D.WIDE * 2)} u at its thickest, bite 6 u, round r+6`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `the reap from the scythe hand (r+1, ${String(D.HAND_TURN)} rad right of the line) round the front, ≥ 110°, through every hit · cut at bands · bite slides down the rim ≤ 2.2 rad · band: over r+8, r+8 wide, open up`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-scythes-study", svg, W);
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
