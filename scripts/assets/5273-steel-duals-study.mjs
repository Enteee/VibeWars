// Study board for #5273, Assassin slice, Dagger Mastery board B: the duals.
// Six duals (Death Blossom, Horns of the Ox, Trampling Ox, Exhausting
// Assault, Nine Tail Strike, Blades of Steel) and the two Dagger Mastery
// elites that are not attacks (Fox's Promise, Flashing Blades). Nothing here
// is in the game yet (`signatures/assassin.ts` is an empty table); the board
// stacks on board A (`steel-dagger-vocab.mjs`) and adds only what the dual
// and the two elites need (`steel-dual-vocab.mjs`).
//
// The one idea: BOTH HANDS AT ONCE. A set the chain's first two steps, the
// lead that opens and the off-hand that answers; the dual is the step that
// spends what the answer left. A dual's own landed hit proves the mark was
// there (the server refuses it otherwise), so the dual is drawn wholly on its
// own hit, both thrusts at once meeting at one landing, with nothing joining
// it to the messages before it.
//
// Three beats of ours, on top of the renderer's pose, orange arc, gold star,
// floats, knockdown, rings and cues:
//   the dual's thrust (A's two thrusts and two shadows, one landing),
//   the land (the renderer's star; a second star when `damage` counts 2),
//   the elites' worn looks (the pledge; the blades up) and their ends.
// The payoffs are earlier boards' marks: A's spokes, slam and parry, E's crit,
// J's guard flare.
//
// Rows: 0 the family; 1-6 the duals; 7-8 the elites; 9 reads apart; 10-11
// the stack; 12 floors; 13 reduced motion.
//
// `node scripts/assets/5273-steel-duals-study.mjs` writes
// docs/art/5273-steel-duals-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import {
  C,
  body,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelDualVocab } from "./steel-dual-vocab.mjs";
import { steelHammerVocab } from "./steel-hammer-vocab.mjs";
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelDualVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelDualVocab(S);
const D26 = steelDualVocab(2.6); // the close-ups
const D1 = steelDualVocab(1); // game zoom
const D16 = steelDualVocab(1.6);
const D15 = steelDualVocab(1.5);
const F1 = steelHammerVocab(1); // Warrior F's smash, to show the fall apart
const R2 = steelInterruptVocab(S); // Ranger A's bow for the archer
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The Dark family's smoke and the Arcane family's pane, the accent's two risks (their vocab headers). */
const DARK = { smoke: "#4a3660", core: "#1e1626", rim: "#8d74a8" };
const ARCANE = { pane: "#d9a9ff", violet: "#b35fe0", prism: "#ff8fd4", plum: "#4e2466" };
const rnd = prng(5690);

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   ring?: boolean, down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band or the
 * enchantment ring, the marks over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelDualVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.stanceRing([x, y]);
  if (o.ring && !o.down) s += V.enchantRing([x, y]);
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
// A melee pair 39 u apart (RANGE_MELEE is 40), the foe a little higher, as A's boards.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
/** A second Assassin on the same foe, 39 u off to its north-east. */
const ME2 = /** @type {Pt} */ ([181, 60]);
/** Death Blossom's cluster, A's Jungle cluster: two neighbours 44 u from the foe at ±28°. */
const ME_J = /** @type {Pt} */ ([44, 150]);
const FOE_J = /** @type {Pt} */ ([120, 132]);
const N1 = /** @type {Pt} */ ([198, 91]);
const N2 = /** @type {Pt} */ ([198, 173]);
/** An ally adjacent to the foe, for Horns of the Ox's other case. */
const ALLY = /** @type {Pt} */ ([196, 100]);
/** An archer 85 u off, for Flashing Blades' counter at range. */
const ARCHER = /** @type {Pt} */ ([182, 50]);
/** The Assassin for the archer scene: moved down-left so 85 u fits the panel with margins. */
const ME_R = /** @type {Pt} */ ([52, 160]);
const EAST = /** @type {Pt} */ ([1, 0]);

/**
 * The Assassin at `c` facing `t`: the dagger at rest in each hand that is
 * not thrusting (`thrusting`: "main", "off", "both" or "none"), `mark`
 * over the body. @param {Pt} c @param {Pt} t
 * @param {"main" | "off" | "both" | "none"} thrusting @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const assassin = (c, t, thrusting, mark, more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over:
      (thrusting === "main" || thrusting === "both" ? "" : V.dagger(c, t, "main")) +
      (thrusting === "off" || thrusting === "both" ? "" : V.dagger(c, t, "off")) +
      mark +
      (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `t`, A's sword out toward `c`. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** A small note on a panel, the study's stand-in for a state the client holds; wrapped to the panel. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  wrapCaption(s, PW - 16, 8)
    .map((l, i) =>
      text(Math.max(6, Math.min(x, PW - 6 - l.length * 4.6)), y + i * 9.5, l, 8, C.ink),
    )
    .join("");
/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = CAST) => {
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
/**
 * The dashed r+8 of a body and its bar band, #5652's `overBand`: the column
 * r+8 either side over the r+8 line, open upward, boxed in red with no top
 * and a faint red wash. @param {Pt} c
 */
const bands = (c, Z = S) => {
  const u = (/** @type {number} */ n) => n * Z;
  const lineY = c[1] - u(BODY + 8);
  const x0 = c[0] - u(BODY + 8);
  const x1 = c[0] + u(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<path d="M${f(x0)} ${f(lineY - u(90))} V${f(lineY)} H${f(x1)} V${f(lineY - u(90))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
/** The renderer's Blind cue stand-in: a grey smudge across the head (body-conditions SMOKE_EDGE). @param {Pt} t */
const blindCue = (t, Z = S) =>
  `<ellipse cx="${f(t[0])}" cy="${f(t[1] - 9 * Z)}" rx="${f(6 * Z)}" ry="${f(2.2 * Z)}" fill="#7d8590" fill-opacity="0.8"/>`;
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

/** A's lead, for the reads apart and the stack. @param {Pt} c @param {Pt} t */
const lead = (c, t, /** @type {{ others?: Pt[] }} */ o = {}, V = D) => {
  const L = V.landing(t, c, "main", o.others ?? []);
  return V.thrust(c, t, "main", { ...o, land: L }) + V.opening(t, c, { ...o, land: L });
};
/** A's answer. @param {Pt} c @param {Pt} t */
const answer = (c, t, /** @type {{ others?: Pt[] }} */ o = {}, V = D) => {
  const L = V.landing(t, c, "off", o.others ?? []);
  return V.thrust(c, t, "off", { ...o, land: L }) + V.answer(t, c, { ...o, land: L });
};
/** The pair with the dual landed. */
const dualScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, count?: 1 | 2 }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [assassin(ME, FOE, "both", "", o.me), foe(FOE, o.foe)],
    air: D.dualLand(ME, FOE, { count: o.count ?? 2 }) + (o.air ?? ""),
  });
/** The pair with the dual landed and the foe knocked down: A's slam under, the renderer's lying pose. */
const fallScene = (
  /** @type {{ foe?: Partial<Actor>, air?: string, ground?: string, count?: 1 | 2 }} */ o = {},
) =>
  scene({
    ground: D.slam(FOE, ME, rnd) + (o.ground ?? ""),
    actors: [assassin(ME, FOE, "both", ""), foe(FOE, { down: true, ...o.foe })],
    air: D.dualLand(ME, FOE, { count: o.count ?? 2 }) + (o.air ?? ""),
  });
/**
 * A game-zoom label at 8 px: over 14 characters it breaks into two lines at the break
 * nearest its middle, so three labels 74 px apart never run into each other.
 */
const zoomLabel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (s.length <= 14) return ctext(x, y, s, 8);
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[,:]? /g)) {
    const at = m.index + m[0].length;
    if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at;
  }
  if (best < 0) return ctext(x, y, s, 8);
  return ctext(x, y, s.slice(0, best).trimEnd(), 8) + ctext(x, y + 10, s.slice(best), 8);
};
/**
 * Three pairs at game zoom in one panel: `looks` draws each pair's air art
 * at 1 px/u, bodies 14 px, 39 u apart, the pairs 74 px apart with 18 px to each edge; `hands` says which daggers are out.
 * @param {Array<(c: Pt, t: Pt) => string>} looks
 * @param {string[]} [labels] @param {Array<"main" | "off" | "both" | "none">} [hands]
 */
const zoomRow = (
  looks,
  labels = /** @type {string[]} */ ([]),
  hands = /** @type {Array<"main" | "off" | "both" | "none">} */ (["both", "both", "both"]),
  y = 118,
  /** @type {Array<Partial<Actor>>} */ me = [{}, {}, {}],
  /** @type {Array<Partial<Actor>>} */ them = [{}, {}, {}],
) =>
  scene({
    Z: 1,
    actors: looks.flatMap((_, i) => {
      const c = /** @type {Pt} */ ([32 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [
        assassin(c, t, hands[i] ?? "both", "", { bar: true, ...(me[i] ?? {}) }, D1),
        foe(t, { bar: true, ...(them[i] ?? {}) }),
      ];
    }),
    air:
      looks
        .map((look, i) => {
          const c = /** @type {Pt} */ ([32 + i * 74, y]);
          const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
          return look(c, t);
        })
        .join("") + labels.map((l, i) => zoomLabel(51 + i * 74, y + 46, l)).join(""),
  });
/** A close-up of the pair at 2.6x, the Assassin left. */
const closeUp = (
  /** @type {(c: Pt, t: Pt, V: Vocab) => string} */ look,
  which = /** @type {"main" | "off" | "both" | "none"} */ ("both"),
  moreFoe = /** @type {Partial<Actor>} */ ({}),
  ground = /** @type {(c: Pt, t: Pt, V: Vocab) => string} */ (() => ""),
) => {
  const c = /** @type {Pt} */ ([64, 134]);
  const t = /** @type {Pt} */ ([166, 112]);
  return scene({
    Z: 2.6,
    ground: ground(c, t, D26),
    actors: [assassin(c, t, which, "", { bar: false }, D26), foe(t, { bar: false, ...moreFoe })],
    air: look(c, t, D26),
  });
};

// ---- the rejected land marks, drawn once (row 6) -------------------------------------
/** Alternative 1: the latched notch cut through, A's answer with its latch broken at the middle. */
const cutLatch = (/** @type {Pt} */ c, /** @type {Pt} */ t, V = D) => {
  const L = V.landing(t, c);
  const out = V.unit(L.a);
  const side = V.rot(out, Math.PI / 2);
  const mouth = add(L.p, out, V.u(3));
  const a = add(mouth, side, V.u(4.2)),
    b = add(mouth, side, -V.u(4.2));
  const m1 = add(mouth, side, V.u(1.2)),
    m2 = add(mouth, side, -V.u(1.2));
  return (
    V.opening(t, c, { land: L }) +
    line([a, m1], STEEL.iron, V.u(2.6), 1) +
    line([a, m1], STEEL.steel, V.u(1.3), 1) +
    line([m2, b], STEEL.iron, V.u(2.6), 1) +
    line([m2, b], STEEL.steel, V.u(1.3), 1)
  );
};
/** Alternative 2: a lit meet spark where the two tips touch, in place of the second star. */
const meetSpark = (/** @type {Pt} */ c, /** @type {Pt} */ t, V = D) => {
  const L = V.landing(t, c);
  return V.star(L.p, V.u(3.6), STEEL.edge, 0.95, 6) + V.star(L.p, V.u(1.6), STEEL.spark, 1, 6);
};

// ---- the band measurements ------------------------------------------------------------
// The dual at 39 u over 360 facings: how often the shared landing turns about
// the foe, either blade swings, either is cut by a band, either is wholly
// gone, both are gone (the stars alone), or the landing clears no band and
// nothing of ours is drawn; and the bearing off due north at which it first clears.
const MEASURE = (() => {
  const steps = 360;
  let turned = 0,
    swung = 0,
    cut = 0,
    oneGone = 0,
    bothGone = 0,
    nothing = 0;
  const far = 39 * S;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const t = /** @type {Pt} */ ([Math.cos(a) * far, Math.sin(a) * far]);
    const L = D.landing(t, c);
    if (!L.clear) {
      nothing++;
      continue;
    }
    const P1 = D.plan(c, t, "main", [], L);
    const P2 = D.plan(c, t, "off", [], L);
    if (L.turned > 0) turned++;
    if (P1.swung > 0 || P2.swung > 0) swung++;
    const isCut = (/** @type {number} */ s) => s < 0.98 && s >= 0.08;
    if (isCut(P1.shown) || isCut(P2.shown)) cut++;
    const g1 = P1.shown < 0.08,
      g2 = P2.shown < 0.08;
    if (g1 !== g2) oneGone++;
    if (g1 && g2) bothGone++;
  }
  let firstClear = 90;
  for (let deg = 0; deg <= 90; deg += 0.5) {
    const r = (deg * Math.PI) / 180;
    if (D.landing([Math.sin(r) * far, -Math.cos(r) * far], c).clear) {
      firstClear = deg;
      break;
    }
  }
  const pct = (/** @type {number} */ n) => `${((100 * n) / steps).toFixed(1)}%`;
  return {
    turned: pct(turned),
    swung: pct(swung),
    cut: pct(cut),
    oneGone: pct(oneGone),
    bothGone: pct(bothGone),
    nothing: pct(nothing),
    firstClear: `${String(firstClear)}°`,
  };
})();
console.log(
  `dual at 39 u over 360 facings: landing turned on ${MEASURE.turned}, a blade swung on ${MEASURE.swung}, a blade cut by a band on ${MEASURE.cut}, one blade gone on ${MEASURE.oneGone}, both gone and the stars alone on ${MEASURE.bothGone}, nothing of ours on ${MEASURE.nothing}; the landing first clears ${MEASURE.firstClear} off due north`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Steel, the duals: both hands at once; the land is the renderer's star, and a second star when the count is two",
  beats: [
    dualScene({
      air:
        float(FOE, "-31 -31", FLOAT_HARM) +
        note(8, 206, "the dual: both thrusts, one landing, two stars"),
    }),
    dualScene({
      count: 1,
      air:
        float(FOE, "-31 Blocked", FLOAT_HARM) +
        note(8, 196, "one of two: `damage` 1, `blocked`; one star, both blades"),
    }),
    scene({
      actors: [assassin(ME, FOE, "none", ""), foe(FOE)],
      air:
        D.star(D.chest(FOE, ME), D.u(2.6), STEEL.gold) +
        float(FOE, "-12 -12", FLOAT_HARM) +
        note(8, 196, "the plain double strike (a weapon message flag):") +
        note(8, 206, "the pose stabs twice; nothing of ours"),
    }),
    zoomRow(
      [(c, t) => lead(c, t, {}, D1), (c, t) => answer(c, t, {}, D1), (c, t) => D1.dualLand(c, t)],
      ["lead", "answer", "dual"],
      ["main", "off", "both"],
    ),
  ],
  captions: [
    "THE DUAL. Both of A's thrusts at once, from the main hand (the high side) and the off hand (the low side), meeting at A's landing, each with its blur and its SHADOW; no notch, no latch: the dual spends what the answer closed. THE LAND is the renderer's gold star, and THE SECOND STAR, ours, 5 u further out along the landing's normal when the targeted hit's `damage` counts 2.",
    "ONE OF TWO. Two strikes are one message, and `damage` counts the ones that landed (1 or 2); `blocked` is set when the other struck a body already hit (#5499). Both blades are always drawn, because the thrust is the skill's and the frame never says which hand's strike landed; the count shows in the stars, one here, and the float says the rest.",
    "The plain double strike is not a dual. It is the wire's `doubleStrike` flag on a weapon message, which makes the pose stab with the other hand 0.09 s behind (`struckTwice`); a dual is a skill message and gets one stab. Nothing of ours is drawn on it. Every board-B look sits on the renderer's pose, arc, star, floats, rings and cues and repaints none.",
    "At game zoom (1 px/u, bodies 14 px) the per-skill read is at body scale: one blade from the high side with a notch is a lead; one from the low side with the latch is an answer; two blades converging with two dark streaks under them is a dual. The second star is 5 px and the second read. The bar names the skill; the family's job is that the three steps never look alike.",
  ],
});

// 1 Death Blossom --------------------------------------------------------------------
rows.push({
  name: "Death Blossom: the dual; both blows splash, so the shadow is thrown to every adjacent foe the frame lists",
  beats: [
    (() => {
      // the neighbours sit lower than N1/N2 so the top float clears the panel, and the
      // lower neighbour's float is drawn mid-rise, clear of the upper body
      const n1 = /** @type {Pt} */ ([196, 101]),
        n2 = /** @type {Pt} */ ([196, 177]);
      return scene({
        ground: D.spokes(FOE_J, [n1, n2]),
        actors: [
          assassin(ME_J, FOE_J, "both", ""),
          foe(FOE_J),
          foe(n1, { health: 0.7 }),
          foe(n2, { health: 0.7 }),
        ],
        air:
          D.dualLand(ME_J, FOE_J, { others: [n1, n2] }) +
          D.splashStars(FOE_J, n1, 2) +
          D.splashStars(FOE_J, n2, 1) +
          float(FOE_J, "-30 -30", FLOAT_HARM) +
          float(n1, "-24 -24", FLOAT_HARM) +
          float([n2[0] - 22, n2[1] + 40], "-24 Blocked", FLOAT_HARM),
      });
    })(),
    scene({
      actors: [assassin(ME_J, FOE_J, "both", ""), foe(FOE_J)],
      air:
        D.dualLand(ME_J, FOE_J) +
        float(FOE_J, "-30 -30", FLOAT_HARM) +
        note(8, 196, "a lone foe: the targeted hit only, no other hits, no spokes"),
    }),
    (() => {
      const c1 = /** @type {Pt} */ ([32, 118]),
        t1 = /** @type {Pt} */ ([70, 109]);
      const n1 = /** @type {Pt} */ ([109, 88]),
        n2 = /** @type {Pt} */ ([109, 130]);
      const c2 = /** @type {Pt} */ ([130, 118]),
        t2 = /** @type {Pt} */ ([168, 109]);
      const m1 = /** @type {Pt} */ ([207, 88]),
        m2 = /** @type {Pt} */ ([207, 130]);
      return scene({
        Z: 1,
        ground: D1.spokes(t1, [n1, n2]) + D1.spokes(t2, [m1, m2]),
        actors: [
          assassin(c1, t1, "both", "", {}, D1),
          foe(t1),
          foe(n1, { health: 0.7 }),
          foe(n2, { health: 0.7 }),
          assassin(c2, t2, "off", "", {}, D1),
          foe(t2),
          foe(m1, { health: 0.7 }),
          foe(m2, { health: 0.7 }),
        ],
        air:
          D1.dualLand(c1, t1, { others: [n1, n2] }) +
          D1.splashStars(t1, n1) +
          D1.splashStars(t1, n2) +
          answer(c2, t2, { others: [m1, m2] }, D1) +
          D1.splashBite(t2, m1) +
          D1.splashBite(t2, m2) +
          zoomLabel(70, 164, "Death Blossom: a dual with spokes") +
          zoomLabel(168, 164, "Jungle Strike: an answer with spokes"),
      });
    })(),
    closeUp((c, t, V) => V.dualLand(c, t)),
  ],
  captions: [
    "The land (`:204-264`, 5e, 0 s, 6 s): the dual, and A's SPOKES: the shadow thrown flat from the foe's feet to each neighbour the frame lists as a hit, a small star where each arrives, a second when that neighbour's `damage` counts 2 (once per landed strike, `weapon-attack.ts:1790`; target excluded, `effects.ts:1766`). Needs `hitBounds` (#5486). Ground art.",
    "The other case: a lone foe. The targeted hit alone, no other hits, so the dual alone. The message carries no `area` and plays at the first body; who was adjacent is read from the hits the frame lists, never from the snapshot. The +40 and the 40 piercing are amounts with no tell.",
    "Reads apart at game zoom: Death Blossom's spokes come off a dual (two blades, two streaks), Jungle's off an answer (one blade from the low side, the latch). The spokes are the same shadow thrown and are meant to be: both say 'the splash went there'. A 'blossom' of its own round the foe is not needed and is not proposed.",
    "Close-up of the land at 2.6x: the two blades meeting at A's landing (r-3 in, 3 u up, turned out of any band), the renderer's star at the rim and the second star 5 u past it along the normal. Two shadows, one from each hand, converge under the blades.",
  ],
});

// 2 Horns of the Ox -----------------------------------------------------------------
rows.push({
  name: "Horns of the Ox: the dual; the fall only when the foe stood alone, read through `knocked`",
  beats: [
    fallScene({ air: float(FOE, "-18 -18", FLOAT_HARM) }),
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE), foe(ALLY, { health: 0.9 })],
      air:
        D.dualLand(ME, FOE, { others: [ALLY] }) +
        float(FOE, "-18 -18", FLOAT_HARM) +
        note(8, 196, "an ally adjacent: no `knocked`, no fall; the dual alone"),
    }),
    fallScene({
      count: 1,
      air:
        float(FOE, "-18 Blocked", FLOAT_HARM) +
        note(8, 196, "one strike landed and knocked: `damage` 1, `knocked`"),
    }),
    zoomRow(
      [
        (c, t) => D1.slam(t, c, rnd) + D1.dualLand(c, t),
        (c, t) => F1.smash(c, t) + D1.slam(t, c, rnd),
        () => "",
      ],
      ["Horns: the dual, A's slam", "F's smash, A's slam", "the plain knockdown"],
      ["both", "none", "none"],
      118,
      [{}, {}, {}],
      [{ down: true }, { down: true }, { down: true }],
    ),
  ],
  captions: [
    "The land (`:326-375`, 5e, 0 s, 12 s) on a foe with no ally adjacent: the dual, and the payoff: `knocked` on the targeted hit, so A's SLAM under the foe (the flat cracks and dust of a body hitting the ground) beneath the renderer's lying pose. Not F's smash, which is a hammer's weight; the dagger has none. Nothing of ours says '+9'.",
    "The other case: an ally stood adjacent. The server's test (`effects.ts:3413-3424`, a living team-mate within the radius) fails, no `knocked-down` event, so no fall. 'Alone' is never read from the snapshot: the dual is drawn the same and the frame's `knocked` alone adds the slam. The ally's band counts for the landing (`others`).",
    "One of two with the fall: the first strike landed and knocked the foe down, the second was blocked, or the first was blocked and the second knocked. `damage` 1, `knocked`, one star, both blades, the slam. A hit with no damage that still knocked is `struck` (`steel-blows.ts:199-201`).",
    "Reads apart at game zoom: Horns' fall is two converging blades over A's slam; Warrior F's is the hammer's smash over the same slam; the plain knockdown (a trap, a shove) is the renderer's lying pose alone. The slam is the fall's mark across the Steel family and the weapon over it says whose.",
  ],
});

// 3 Trampling Ox --------------------------------------------------------------------
rows.push({
  name: "Trampling Ox: the dual; the fall only on a Crippled foe, read through `knocked`",
  beats: [
    fallScene({
      ground: D.crippleDust(FOE, EAST),
      air: float(FOE, "-26 -26", FLOAT_HARM),
    }),
    dualScene({
      air:
        float(FOE, "-26 -26", FLOAT_HARM) +
        note(8, 206, "a sound foe: no `knocked`, no fall; the dual alone"),
    }),
    fallScene({
      ground: D.crippleDust(FOE, EAST),
      air:
        float(FOE, "-26 -26", FLOAT_HARM) +
        note(8, 196, "both strikes may knock; the second finds it down") +
        note(8, 206, "`knocked` is one boolean: one slam"),
    }),
    zoomRow(
      [
        (c, t) => D1.crippleDust(t, EAST) + D1.slam(t, c, rnd) + D1.dualLand(c, t),
        (c, t) => D1.slam(t, c, rnd) + D1.dualLand(c, t),
        (c, t) => D1.dualLand(c, t),
      ],
      ["Trampling Ox, Crippled", "Horns of the Ox, alone", "either, no fall"],
      ["both", "both", "both"],
      118,
      [{}, {}, {}],
      [{ down: true }, { down: true }, {}],
    ),
  ],
  captions: [
    "The land (`:778-827`, 5e, 0 s, 8 s) on a Crippled foe: the dual, A's slam on `knocked`, the renderer's lying pose and the renderer's Crippled dust where it was. 'Crippled' is never read from the foe's statuses: the condition is the server's test (`if target-has-status crippled`) and `knocked` says it landed. The +17 is an amount.",
    "The other case: a sound foe. No fall, no cue, the dual alone with both stars. A Trampling Ox on a sound foe is exactly a Nine Tail Strike to the eye, and the bar tells them apart, as A's Leaping Mantis Sting on a standing foe is a Jagged Strike without the drop.",
    "The edge: both strikes may knock down, and the second finds the foe already down (the catalog's comment). `knocked` is one boolean on the hit and the renderer's knockdown is one pose, so one slam, drawn once with the dual. Nothing of ours counts knockdowns.",
    "Game zoom: Trampling Ox on a Crippled foe and Horns of the Ox on a lone foe are the same fall; the dust is the renderer's and the only difference. Either dual without the fall is the family's dual. The two skills share one look by design: what differs between them is on no field.",
  ],
});

// 4 Exhausting Assault -------------------------------------------------------------
rows.push({
  name: "Exhausting Assault: the one dual that follows a lead and winds up; A's parry on `interrupted`; the Overcast has no event",
  beats: [
    dualScene({
      foe: { over: cutCast(FOE) },
      air:
        D.parry(FOE, ME) +
        float(FOE, "Interrupted") +
        note(8, 196, "a caster: `interrupted`, the parry; the hit proves a lead mark"),
    }),
    scene({
      actors: [assassin(ME, FOE, "both", ""), swinging(FOE, ME)],
      air:
        D.dualLand(ME, FOE) +
        D.parry(FOE, ME) +
        float(FOE, "Interrupted") +
        note(8, 196, "an attacker mid-swing: interrupted too; the same parry"),
    }),
    dualScene({
      air:
        float(FOE, "-20 -20", FLOAT_HARM) +
        note(8, 196, "idle: `interrupt-missed`, the blows alone; no Overcast tell"),
    }),
    zoomRow(
      [
        (c, t) => D1.dualLand(c, t) + D1.parry(t, c),
        (c, t) => lead(c, t, {}, D1) + D1.parry(t, c),
        (c, t) => D1.parry(t, c),
      ],
      ["Exhausting Assault", "Disrupting Stab (A)", "the feint (M)"],
      ["both", "main", "none"],
    ),
  ],
  captions: [
    "The land (`:1784-1832`, 5e, 1/2 s, 8 s): the dual, and on `interrupted` A's PARRY at the foe's hand (crossed blades and spark, `combat-feedback.ts:415-417`). Its chain `follows: \"lead\"`, so this hit proves a lead mark where the other five prove an off-hand's; the land is the same. The 1/2 s wind-up is the renderer's pose, no cast art (`cast-beats.ts:65`).",
    "On an attacker mid-swing: the interrupt takes any action, so `interrupted` and the parry again. The Overcast (10, only `if interrupted-spell`, `effects.ts:2934-2938`) pushes no event and gets no tell: whether the action was a spell is on no field. A caster and a swordsman interrupted look the same from the frame, which is what the frame knows.",
    "On an idle foe: `interrupt-missed`, so the blows alone, both stars, no parry and no float of ours. When the interrupt lands but the damage was reduced to nothing, `interrupted` is still on the hit: the dual's thrust is drawn then too, since the hit landed, and the stars follow `damage` (none).",
    "Reads apart at game zoom: Exhausting Assault is two blades with the parry; Disrupting Stab is one blade from the high side with the notch and the parry; Warrior M's feint is the parry alone. The parry is the Steel family's interrupt mark and the steel in front of it says whose.",
  ],
});

// 5 Nine Tail Strike -----------------------------------------------------------------
rows.push({
  name: "Nine Tail Strike: the dual plain; a critical dual; unblockable has no tell",
  beats: [
    dualScene({ air: float(FOE, "-35 -35", FLOAT_HARM) }),
    dualScene({
      air:
        D.crit(FOE, ME, 0.9, D.landing(FOE, ME).p) +
        float(FOE, "-35 -52", "#ffd23d") +
        note(8, 196, "`critical`: E's crit flash at the landing, once per body"),
    }),
    dualScene({
      air:
        float(FOE, "-35 -35", FLOAT_HARM) +
        note(8, 196, "unblockable: on no field; a block that did not happen sends nothing"),
    }),
    zoomRow(
      [(c, t) => D1.dualLand(c, t), (c, t) => D1.dualLand(c, t), (c, t) => D1.dualLand(c, t)],
      ["Nine Tail Strike", "Blades of Steel", "Death Blossom, lone"],
    ),
  ],
  captions: [
    "The land (`:2310-2352`, 5e, 0 s, 8 s): the dual as the family draws it, nothing added. Its hit proves an off-hand mark; the +35 is an amount with no tell. On this board three duals have exactly this look and are told apart by the bar, which is the plan: the Assassin's read is the step, not the skill.",
    "A critical dual: `critical` is true if either strike crit (`signatureStrikeOf` ORs the damage events) and E's crit flash sits at the landing once, as on every Steel board, under the two stars. The frame does not say which strike crit, so nothing of ours points at a hand.",
    "The cut: `unblockable: true` (`:2336`) is server data on the attack and never on the wire. A block that did not happen sends nothing, so the look cannot tell a Nine Tail Strike from any dual that was simply not blocked, and does not try. As A cut Fox Fangs' and Golden Fox's.",
    "Game zoom: Nine Tail Strike, Blades of Steel and Death Blossom on a lone foe are one look, two blades with two stars. This is the family's promise kept the other way round: nothing per skill is smaller than a body-scale difference, so where the frame gives none, the duals share.",
  ],
});

// 6 Blades of Steel and the land's alternatives ----------------------------------------
rows.push({
  name: "Blades of Steel: the dual; the recharging count is cut; and the two land marks the study drew and rejected",
  beats: [
    dualScene({
      air:
        float(FOE, "-28 -28", FLOAT_HARM) +
        note(8, 196, "+13.8 per recharging dagger attack, at most 60: amounts; cut"),
    }),
    closeUp(
      (c, t, V) => V.dualLand(c, t),
      "both",
      {},
      () => "",
    ),
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
      air:
        D.thrust(ME, FOE, "main") +
        D.thrust(ME, FOE, "off") +
        cutLatch(ME, FOE) +
        note(8, 206, "rejected: the latched notch cut through"),
    }),
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
      air:
        D.thrust(ME, FOE, "main") +
        D.thrust(ME, FOE, "off") +
        D.star(
          add(D.landing(FOE, ME).p, D.unit(D.landing(FOE, ME).a), D.u(4.2)),
          D.u(2.6),
          STEEL.gold,
        ) +
        meetSpark(ME, FOE) +
        note(8, 206, "rejected: a lit meet spark where the tips touch"),
    }),
  ],
  captions: [
    "The land (`:4182-4234`, 5e, 0 s, 8 s): the dual plain. The bonus (`bonusPer` recharging dagger attack, `:4206-4218`) is an amount whose count lives in the caster's skill bar; reading the bar's recharges would be a client game test, so the bonus has no tell. Cut, as A cut Desperate Strike.",
    "Close-up at 2.6x of the two shadows: each is its own blade's silhouette and travel dropped 2.8 u and squashed to half height, A's charcoal with A's rim, and the two converge under the blades. At game zoom the pair of dark streaks is the dual's first read.",
    "Open point 1, the alternative drawn: a third land mark, A's latched notch with the latch cut through, 'the dual spends the answer'. Rejected: the cut is 2 to 3 px at game zoom and collapses, and it claims the answer's proof twice; the dual's own hit proves only that a mark was there, which two blades already say.",
    "Open point 2, the alternative drawn: a lit six-point spark where the tips meet, in place of the second star. Rejected: it sits exactly where E's crit flash goes and the two would fight on a critical dual; and a white spark on steel is Holy's and Arcane's grammar. The second gold star is the renderer's own vocabulary said twice.",
  ],
});

// 7 Fox's Promise --------------------------------------------------------------------
rows.push({
  name: "Fox's Promise (elite): the pledge, the rest daggers' shadows; its break on her own miss; the run-out fades",
  beats: [
    scene({
      ground: D.pledge(ME, dir(ME, FOE)),
      actors: [assassin(ME, FOE, "none", "", { ring: true }), foe(FOE)],
      air: note(8, 196, "worn: both rest daggers cast their shadow; the ring is the renderer's"),
    }),
    scene({
      ground: D.pledgeBreak(ME, dir(ME, FOE), 0.5),
      actors: [assassin(ME, FOE, "main", "", { ring: true, over: blindCue(ME) }), foe(FOE)],
      air:
        `<g opacity="0.5">${D.thrust(ME, FOE, "main", { noShadow: true })}</g>` +
        float(FOE, "Miss") +
        note(8, 196, "the break: blind, her Jagged Strike missed; `spentBy` names it"),
    }),
    scene({
      ground: `<g opacity="0.4">${D.pledge(ME, dir(ME, FOE))}</g>`,
      actors: [assassin(ME, FOE, "none", "", { ring: true, fade: 1 }), foe(FOE)],
      air: note(8, 196, "the run-out: neither `spentBy` nor `endedBySwing`; the plain fade"),
    }),
    zoomRow(
      [
        (c, t) => D1.pledge(c, dir(c, t)),
        (c) => D1.plate(c),
        (c) =>
          `<ellipse cx="${f(c[0] - 12)}" cy="${f(c[1] + 16)}" rx="7" ry="4" fill="${DARK.smoke}" fill-opacity="0.9" stroke="${DARK.rim}" stroke-width="0.6"/>` +
          `<ellipse cx="${f(c[0] + 12)}" cy="${f(c[1] + 16)}" rx="7" ry="4" fill="${DARK.smoke}" fill-opacity="0.9" stroke="${DARK.rim}" stroke-width="0.6"/>`,
      ],
      ["Fox's Promise", "B's plate (stance)", "a Dark enchantment"],
      ["none", "none", "none"],
      118,
      [{ ring: true }, { band: true }, { ring: true }],
    ),
  ],
  captions: [
    "Worn (`:3900-3933`, 10e, 1 s, 20 s; status `statuses/assassin.ts:403-408`): THE PLEDGE. The two rest daggers at the hips cast their shadows on the floor, A's shadow in A's place under each blade, the elite's gold thread along the rim: the blades promise to land. An `onBody` look over the renderer's brass enchantment ring; ground art. The 1 s cast is the renderer's glow. No fox.",
    "THE BREAK: the promise ends on her next failed hit, in her own attack message (`bearerMissed`, `weapon-attack.ts:1281-1285`), so the frame's `spentBy` is her attack skill or `endedBySwing` is set. Each shadow is cut and its halves part along the blade with a spark at the cut, 250 ms, going. Her miss here is Blind's; the cause is never read.",
    "The run-out at 17 s: neither field is set and the pledge takes the plain 300 ms fade with the ring. A broken chain is not a miss (`weapon-attack.ts:1694` pushes no `bearerMissed`), so an out-of-sequence dual leaves the pledge standing; the study only notes it. 'Unblockable' has no field and no tell. The 17 s is an amount.",
    "Reads apart at game zoom: the pledge is two dark streaks on the floor at the hips under a brass ring; Warrior B's plate is four iron plates on a steel stance band; a Dark enchantment is violet smoke. The accent holds its four lines: hard-edged charcoal with a steel rim, never smoke, glass or red.",
  ],
});

// 8 Flashing Blades -----------------------------------------------------------------
rows.push({
  name: "Flashing Blades (elite): the blades up on the stance band; J's flare on a `\"blocked\"` beat; A's thrust as the counter within reach",
  beats: [
    scene({
      actors: [assassin(ME, FOE, "both", "", { band: true, over: D.bladesUp(ME) }), foe(FOE)],
      air:
        D.dualLand(ME, FOE) +
        float(FOE, "-26 -26", FLOAT_HARM) +
        note(8, 196, "worn, attacking: the mark never dims; 'while attacking' is the server's"),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "none", "", { band: true, over: D.bladesUp(ME) }),
        swinging(FOE, ME),
      ],
      air:
        D.bladesFlare(ME, dir(ME, FOE)) +
        D.counter(ME, FOE) +
        float(ME, "Blocked") +
        float(FOE, "-15", FLOAT_HARM) +
        note(8, 196, "a swordsman blocked: the flare, and the counter's thrust"),
    }),
    scene({
      actors: [
        assassin(ME_R, ARCHER, "none", "", { band: true, over: D.bladesUp(ME_R) }),
        foe(ARCHER, { health: 0.9, over: R2.bow(ARCHER, ME_R, 0.6, true) }),
      ],
      air:
        D.bladesFlare(ME_R, dir(ME_R, ARCHER)) +
        D.counter(ME_R, ARCHER) +
        float(ME_R, "Blocked") +
        // the archer's float drawn mid-rise, beside the bow: at the renderer's height it is off the panel
        float([ARCHER[0] - 60, ARCHER[1] + 110], "-15", FLOAT_HARM) +
        note(8, 14, "an archer blocked, 85 u off:") +
        note(8, 24, "the flare; the counter's star alone"),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "none", "", { band: true, over: D.bladesUp(ME) }),
        swinging(FOE, ME),
      ],
      air:
        D.edge(FOE, ME, { low: true }) +
        D.bite(ME, FOE) +
        float(ME, "-22", FLOAT_HARM) +
        note(8, 206, "idle, struck: no block rolled, no beat, no flare"),
    }),
  ],
  captions: [
    "Worn (`:4079-4113`, 10e, 0 s, 30 s; status `:497-519`): THE BLADES UP, two daggers stood upright on the renderer's stance band at J's flanks, gold hairline along each. The stance blocks only while attacking (`blockWhileAttacking`, `tick.ts:748`), which is on no field, so the mark stands the same attacking or idle. The 25 s and the 75% are amounts.",
    "The flare and THE COUNTER. `attack-blocked` on her is a `\"blocked\"` beat (`guard-beats.ts:37-41`): J's guard flare, A's spark and splinters nearest the attacker. Then `bearer-blocks`' own message, the Assassin casting, one hit on the attacker (`statuses/assassin.ts:503-515`): A's main-hand thrust to it, its shadow and the renderer's star, `casterBounds` set.",
    "At range: the block is `against: \"all\"`, so an archer's shot is blocked and countered too. The counter's hit is on the frame, but her hand is 60 u from the landing: past the blade's REACH (the blade and its blur, 24 u) the thrust is not drawn and the star alone marks the hit. Reach is geometry from `casterFeet` and the hit's `at`, not a range test.",
    "Idle and struck: the server rolled no block, so no `attack-blocked`, no beat, no flare, no counter; the Warrior's blow lands as any blow. A `\"missed\"` beat is not a block and lights nothing. Which status rolled a block is not on `attack-blocked` (J's gap); the look does not need it.",
  ],
});

// 9 Reads apart ------------------------------------------------------------------------
{
  const smoke = (/** @type {Pt} */ p) =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(D.u(7))}" ry="${f(D.u(4))}" fill="${DARK.smoke}" fill-opacity="0.9" stroke="${DARK.rim}" stroke-width="${f(D.u(0.6))}"/>` +
    `<path d="M ${f(p[0] - D.u(4))} ${f(p[1])} q ${f(D.u(2))} ${f(-D.u(7))} ${f(D.u(6))} ${f(-D.u(4))}" fill="none" stroke="${DARK.smoke}" stroke-width="${f(D.u(2))}" stroke-linecap="round"/>` +
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(D.u(3))}" ry="${f(D.u(1.6))}" fill="${DARK.core}"/>`;
  const echo = (/** @type {Pt} */ p) =>
    `<polygon points="${[add(p, [-6, -9], S), add(p, [6, -9], S), add(p, [8, 8], S), add(p, [-8, 8], S)].map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${ARCANE.pane}" fill-opacity="0.7" stroke="${ARCANE.plum}" stroke-width="${f(D.u(0.8))}"/>` +
    line([add(p, [-6, -9], S), add(p, [-8, 8], S)], ARCANE.prism, D.u(0.8), 1) +
    line([add(p, [6, -9], S), add(p, [8, 8], S)], ARCANE.violet, D.u(0.8), 1);
  rows.push({
    name: "Reads apart: the dual against the double strike and I's twin pass; the blades up against J's guards; the counter against J's ripostes",
    beats: [
      zoomRow(
        [
          (c, t) => D1.dualLand(c, t),
          (c, t) => D1.star(D1.chest(t, c), 2.6, STEEL.gold),
          (c, t) => D1.edge(c, t, { low: true }) + D1.twinPass(c, t) + D1.bite(t, c),
        ],
        ["the dual", "plain double strike", "I's twin pass"],
        ["both", "none", "none"],
      ),
      zoomRow(
        [(c) => D1.bladesUp(c), (c) => D1.guardMark(c, "buckler"), (c) => D1.bracket(c)],
        ["Flashing Blades", "J's guard (buckler)", "J's bracket"],
        ["none", "none", "none"],
        118,
        [{ band: true }, { band: true }, { band: true }],
      ),
      zoomRow(
        [
          (c, t) => D1.bladesFlare(c, dir(c, t)) + D1.counter(c, t),
          (c, t) => D1.riposteOn(c, t),
          (c, t) => D1.gladCounter(c, t),
        ],
        ["Flashing Blades' counter", "J's Riposte", "Gladiator's counter"],
        ["none", "none", "none"],
        118,
        [{ band: true }, { band: true }, { band: true }],
        [{}, {}, {}],
      ),
      scene({
        ground: D.pledge(ME, dir(ME, FOE)),
        actors: [assassin(ME, FOE, "none", "", { ring: true }), foe(FOE)],
        air:
          smoke([200, 60]) +
          echo([200, 170]) +
          ctext(200, 92, "Dark's smoke", 8) +
          ctext(200, 202, "Arcane's echo", 8),
      }),
    ],
    captions: [
      "The dual against the plain double strike and Warrior I's twin pass, at game zoom. The dual is two short blades converging from two hands with two dark streaks under them; the double strike is the renderer's second stab and shows nothing of ours; the twin pass is two long strokes of one sword crossing on the body. Two blades in, not two strokes across.",
      "The blades up against Warrior J's guards: J's shapes are small fitted plates on the band at the three places, r-1 to r+4.8 and 6 u along; the bracket is a steel bar under the feet. Flashing Blades stands two 9 u daggers upright at the two flanks, points up, the body's own weapon as its guard. Body-scale, and no plate.",
      "The counter against J's ripostes: Flashing Blades answers a blocked blow with A's thrust from the hand (a dagger's riposte: short, straight, in) under J's flare; Riposte is H's long slash on the attacker with its bite; Gladiator's Defense is H's lead-in and a level sword thrust with the gold hairline. All three ride the trigger's own message.",
      "The accent's two risks, as on A: the pledge is a hard-edged charcoal silhouette with a steel rim, under a brass ring. Not Dark's violet smoke with a lit rim, not Arcane's lilac pane with a prism edge. Fox's Promise is the board's one worn use of the shadow, and it is still the blade's own, in the one place A put it.",
    ],
  });
}

// 10 The stack I ------------------------------------------------------------------------
{
  const c1 = /** @type {Pt} */ ([36, 152]),
    t1 = /** @type {Pt} */ ([94, 138]);
  const c2 = /** @type {Pt} */ ([146, 152]),
    t2 = /** @type {Pt} */ ([204, 138]);
  rows.push({
    name: "The stack I: the whole chain on one foe; a dual out of sequence beside one that follows a lead; one of two; the dual beside the bar",
    beats: [
      scene({
        actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
        air:
          `<g opacity="0.22">${lead(ME, FOE)}</g>` +
          `<g opacity="0.4">${answer(ME, FOE)}</g>` +
          D.dualLand(ME, FOE) +
          note(8, 196, "Jagged, Fox Fangs, Death Blossom: three messages;") +
          note(8, 206, "the earlier looks (dim) are their own fades"),
      }),
      scene({
        Z: 1.5,
        actors: [
          assassin(c1, t1, "none", "", { over: D15.skillArc(c1, t1) }, D15),
          foe(t1),
          assassin(c2, t2, "both", "", {}, D15),
          foe(t2, { over: cutCast(t2, 1.5) }),
        ],
        air:
          float(t1, "Out of sequence", FLOAT_INFO, 1.5) +
          D15.dualLand(c2, t2) +
          D15.parry(t2, c2) +
          float([t2[0], t2[1] - 14], "Interrupted", FLOAT_INFO, 1.5) +
          ctext(64, 14, "Death Blossom on a lead mark: nothing", 8) +
          ctext(176, 24, "Exhausting Assault on it: lands", 8),
      }),
      zoomRow(
        [
          (c, t) => D1.dualLand(c, t, { count: 1 }) + float(t, "-30 Blocked", FLOAT_HARM, 1),
          (c, t) => D1.dualLand(c, t) + float(t, "-30 -30", FLOAT_HARM, 1),
          (c, t) =>
            D1.skillArc(c, t) +
            float(t, "Blocked", FLOAT_INFO, 1) +
            float([t[0], t[1] - 11], "Blocked", FLOAT_INFO, 1),
        ],
        ["one landed, one blocked", "both landed", "both blocked: nothing"],
        ["both", "both", "none"],
        128,
      ),
      dualScene({
        air:
          bands(ME) +
          bands(FOE) +
          note(8, 196, "the dual beside the bar, every r+8 dashed; nothing over a line"),
      }),
    ],
    captions: [
      "The whole chain on one foe: a lead (Jagged Strike), an answer (Fox Fangs), a dual (Death Blossom). Three messages, three complete looks, each drawn wholly at its own hit. Nothing joins them: no line, no fade from the answer, no timing. 'This dual follows that off-hand' is never found by pairing messages in time; the server already proved it by letting the hit land.",
      'A dual on a foe that bears only a lead mark (left): `chainAllows` fails before the strikes, the first strike pushes `attack-missed` with `reason: "out-of-sequence"`, no hit, nothing of ours; the renderer\'s arc and word carry it. Exhausting Assault on the same foe (right) follows a lead and lands: the dual, the parry. No `emptyTarget` on any board-B skill.',
      "One of two at game zoom: one strike landed and one was blocked on a body already hit (`damage` 1, `blocked`), both landed (`damage` 2), both blocked (no hit, nothing of ours, the floats). The blades are the skill's and are drawn whenever there is a hit; the stars count. The frame has no per-strike order, so nothing of ours points at a hand.",
      "The dual next to the foe's health bar, each body's r+8 dashed and its column boxed in red, open upward (#5652's `overBand`). The landing is turned out of any band, each blade turns about it toward the inward normal and is cut where it would still enter one, as A's three rules; the second star is on the landing's normal, below the line.",
    ],
  });
}

// 11 The stack II -----------------------------------------------------------------------
{
  const nMe = /** @type {Pt} */ ([64, 200]);
  const nFoe = /** @type {Pt} */ ([64, 200 - 39 * S]);
  const fMe = /** @type {Pt} */ ([168, 200]);
  const OFF = (25 * Math.PI) / 180;
  const fFoe = /** @type {Pt} */ ([168 + 39 * S * Math.sin(OFF), 200 - 39 * S * Math.cos(OFF)]);
  const sMe = /** @type {Pt} */ ([125, 56]);
  const sFoe = /** @type {Pt} */ ([125, 56 + 39 * S]);
  const cMe = /** @type {Pt} */ ([112, 118]);
  const cFoe = /** @type {Pt} */ ([174.4, 118]);
  const around = /** @type {Pt[]} */ ([
    [112, 55.6],
    [112, 180.4],
    [49.6, 118],
  ]);
  rows.push({
    name: "The stack II: a foe due north; the Assassin north; neighbours all round; two Assassins on one foe",
    beats: [
      scene({
        actors: [
          assassin(nMe, nFoe, "both", ""),
          foe(nFoe),
          assassin(fMe, fFoe, "both", ""),
          foe(fFoe),
        ],
        air:
          bands(nMe) +
          bands(fMe) +
          D.dualLand(nMe, nFoe) +
          D.dualLand(fMe, fFoe) +
          ctext(62, 14, "due north: nothing of ours", 8) +
          ctext(186, 14, "25° east of north: the flank", 8),
      }),
      scene({
        actors: [assassin(sMe, sFoe, "both", ""), foe(sFoe)],
        air:
          bands(sFoe) +
          D.dualLand(sMe, sFoe) +
          note(8, 196, "from the north: both blades come down onto the foe's top"),
      }),
      scene({
        Z: 1.6,
        actors: [
          assassin(cMe, cFoe, "both", "", {}, D16),
          foe(cFoe),
          ...around.map((p) => foe(p, { health: 0.6 })),
        ],
        air:
          bands(cMe, 1.6) +
          bands(cFoe, 1.6) +
          around.map((p) => bands(p, 1.6)).join("") +
          D16.dualLand(cMe, cFoe, { others: around }),
      }),
      scene({
        actors: [assassin(ME, FOE, "both", ""), foe(FOE), assassin(ME2, FOE, "both", "")],
        air:
          D.dualLand(ME, FOE) +
          D.dualLand(ME2, FOE, { count: 1 }) +
          note(8, 196, "two Assassins: marks are per attacker; two duals, two landings"),
      }),
    ],
    captions: [
      `Left, due north at 39 u: the foe stands wholly over the Assassin's r+8 line in her column; no landing turn clears, and nothing of ours is drawn: the renderer's flash, arc, floats and star carry the hit. Right, 25° east of north: the landing turns the shorter way to the east flank and both blades swing about it, hilts outside the foe. First clear: ${MEASURE.firstClear} off north, as A's lead.`,
      "The Assassin north of the foe: the landing sits at the foe's top, 3 u up the near rim, 8 u under its r+8 line; both thrusts come down onto it from either hand and both shadows fall toward the foe's centre. Nothing turns. The second star sits on the landing's normal, which here points up: it is tested against the band and left out when it would cross the line.",
      `Neighbours on every side with each body's r+8 dashed and its column boxed. The landing counts every neighbour's band (\`others\`), each blade, blur and shadow stops at any. Over 360 facings of the pair at 39 u: the landing turns on ${MEASURE.turned}, a blade swings on ${MEASURE.swung}, a blade is cut on ${MEASURE.cut}, one blade is gone on ${MEASURE.oneGone}, both on ${MEASURE.bothGone}, nothing of ours on ${MEASURE.nothing}.`,
      "Two Assassins on one foe: marks are per attacker per foe (`chain.ts:6-8`), so each dual's hit proves its own attacker's mark. Two duals, each at its attacker's landing, each with its own count (two stars left, one right). The look is drawn per message and per hit and never looks at the other attacker's.",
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
  "the thrust and the land",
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
/** The kit on a floor: the dual at the top, the pledge below left, the blades up below right. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([48, 70]);
  const b = /** @type {Pt} */ ([120, 54]);
  const c = /** @type {Pt} */ ([56, 170]);
  const cf = /** @type {Pt} */ ([130, 150]);
  const e = /** @type {Pt} */ ([190, 160]);
  return scene({
    ground: D.pledge(c, dir(c, cf)),
    actors: [
      assassin(a, b, "both", "", { bar: false }),
      foe(b, { bar: false }),
      assassin(c, cf, "none", "", { bar: false, ring: true }),
      assassin(e, add(e, EAST, 40), "none", "", { bar: false, band: true, over: D.bladesUp(e) }),
    ],
    air: D.dualLand(a, b),
  });
};
extraRow(
  rows.length,
  "Floors: the dual, the pledge and the blades up on the palest and darkest shipped floors; two shadows are twice the charcoal",
  [
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the pale risk for steel: the blades read by their iron edge, the shadows and the pledge by their own dark; the rims are lost in the floor and not needed. The upright daggers read by the iron.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${WET_SAND.fill} wet sand: everything reads. The charcoal is 2 steps darker than the sand, the rim 2 steps lighter; the gold thread on the pledge is the elite's and is never the only read.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass: the family's risk floor. Two shadows converging are twice the charcoal and still a little darker than the grass; the steel rim carries each outline, as the dark-decal rule asks. The pledge's two slivers hold the same way.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor. The charcoal is within a step of the floor and would vanish; the 0.45 u edge rim is the shadow here, twice. The pledge is two rimmed slivers and its gold thread; the blades up stand lit against the floor.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours, no shake; the dual is a still at full length, both blades at once",
  [
    [
      dualScene(),
      "The dual, held: both thrusts at full length with their blur as still strokes, both shadows, both stars. No sweep, no blur animation. The 300 ms fade in and out is the only motion, as the existing looks do.",
      STUDY,
    ],
    [
      scene({
        ground: D.spokes(FOE_J, [N1, N2]),
        actors: [assassin(ME_J, FOE_J, "both", ""), foe(FOE_J), foe(N1), foe(N2)],
        air:
          D.dualLand(ME_J, FOE_J, { others: [N1, N2] }) +
          D.splashStars(FOE_J, N1) +
          D.splashStars(FOE_J, N2),
      }),
      "Death Blossom's spokes, held: drawn at full length at once, no travel outward, with the dual. The slam under Horns and Trampling Ox is a still already. The floats keep the renderer's own rule.",
      STUDY,
    ],
    [
      scene({
        ground: D.pledgeBreak(ME, dir(ME, FOE), 0.45),
        actors: [assassin(ME, FOE, "none", "", { ring: true }), foe(FOE)],
      }),
      "The pledge's break, held: the two shadows cut and parted at mid-travel, the spark at the cut, one frame at half for the end's 250 ms, then gone. The worn pledge itself never moves.",
      STUDY,
    ],
    [
      scene({
        actors: [
          assassin(ME, FOE, "none", "", { band: true, over: D.bladesUp(ME) }),
          swinging(FOE, ME),
        ],
        air: D.bladesFlare(ME, dir(ME, FOE)) + D.counter(ME, FOE),
      }),
      "Flashing Blades' flare and counter, held: J's flare at full for the beat's 250 ms, the counter's thrust as a still at full length. The blades up never move.",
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
    "#5273 Assassin slice, board B: Dagger Mastery, the duals. Both hands at once; the elites are the dagger's state",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. B1: rows 1-6, the duals; B2: rows 7-8, the elites. Pose, arc, star, floats, knockdown, rings, cues: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} (the blade's line, the shadow's rim) · iron ${STEEL.iron} · motion ${STEEL.motion} (the blur) · shadow ${SHADOW.cast} (the figure's cloth) · gold ${STEEL.gold} (the stars) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's thrust, shadow, landing, spokes, slam, parry · E's crit · J's guard flare · B's spend timing · the renderer's arc ${D.ARC}, lying pose, dust, blind cue · bodies ${String(BODY)} u, blade ${String(D.BLADE)} u, star +${String(D.STAR_STEP)} u, reach ${String(D.REACH)} u`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `main hand 0.55 rad right of the line, off hand 0.75 rad left, one landing (A's) · pledge under each rest dagger, 2.8 u down · blades up at J's flanks, 9 u · band: over r+8, r+8 wide, open up; nothing of ours in it`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-duals-study", svg, W);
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
