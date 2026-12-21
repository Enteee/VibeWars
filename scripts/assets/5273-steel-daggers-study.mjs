// Study board for #5273, Assassin slice, Dagger Mastery board A: the chain.
// Thirteen attacks: the seven leads (Jagged Strike, Leaping Mantis Sting,
// Golden Lotus Strike, Black Mantis Thrust, Golden Fox Strike, Disrupting
// Stab, Desperate Strike) and the six off-hands that must follow a lead (Fox
// Fangs, Wild Strike, Jungle Strike, Golden Fang Strike, Lotus Strike, Temple
// Strike). Nothing here is in the game yet (`signatures/assassin.ts` is an
// empty table); the board sets the Assassin's family language and the plan
// for boards B to K.
//
// The one idea: THE ASSASSIN HITS IN SEQUENCE. A lead reads as an opening
// and an off-hand as the answer to it, from real events only. The off-hand's
// own landed hit proves the lead mark was there (the server refuses it
// otherwise, `attack-out-of-sequence`), so the answer is drawn wholly on its
// own hit with nothing joining it to the lead's message.
//
// Three beats of ours, on top of the renderer's pose, orange arc, gold star,
// floats, lock layer and condition cues:
//   the thrust (the blade along the line, blur behind, the shadow under it),
//   the opening (the lead's land: a notch in the rim),
//   the answer (the off-hand's land: the notch latched).
// The payoffs are the earlier boards' marks: A's parry and glint, D's
// opener, E's breaker and crit, the renderer's condition cues.
//
// Rows: 0 the family; 1-7 the leads; 8-13 the off-hands; 14-15 reads apart;
// 16 the stack; 17 floors; 18 reduced motion.
//
// `node scripts/assets/5273-steel-daggers-study.mjs` writes
// docs/art/5273-steel-daggers-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import {
  C,
  body,
  f,
  line,
  panel,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelDaggerVocab } from "./steel-dagger-vocab.mjs";
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"main" | "off"} Hand */
/** @typedef {ReturnType<typeof steelDaggerVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelDaggerVocab(S);
const D26 = steelDaggerVocab(2.6); // the close-ups
const D1 = steelDaggerVocab(1); // game zoom
const R2 = steelInterruptVocab(S); // Ranger A and B: the strike, the smear, the daze
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const ENERGY_BAR = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The Dark family's smoke and the Arcane family's pane, the accent's two risks (their vocab headers). */
const DARK = { smoke: "#4a3660", core: "#1e1626", rim: "#8d74a8" };
const ARCANE = { pane: "#d9a9ff", violet: "#b35fe0", prism: "#ff8fd4", plum: "#4e2466" };

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelDaggerVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.stanceRing([x, y]);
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
/** Jungle's cluster: the pair moved left, two neighbours 44 u from the foe at ±28°, room for their floats. */
const ME_J = /** @type {Pt} */ ([44, 150]);
const FOE_J = /** @type {Pt} */ ([120, 132]);
const N1 = /** @type {Pt} */ ([198, 91]);
const N2 = /** @type {Pt} */ ([198, 173]);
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
/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(Math.max(6, Math.min(x, PW - 6 - s.length * 4.6)), y, s, 8, C.ink);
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
/** The renderer's Energy bar under the Assassin, up a notch (the glint's companion). @param {Pt} c @param {number} k */
const energyBar = (c, k, Z = S) => castBar(c, k, Z, ENERGY_BAR);
/**
 * The dashed r+8 of a body and its bar band, #5652's `overBand`: the column
 * r+8 either side over the r+8 line, open upward, boxed in red with no top
 * and a faint red wash. @param {Pt} c
 */
const bands = (c, Z = S) => {
  const u = (/** @type {number} */ n) => n * Z;
  const line = c[1] - u(BODY + 8);
  const x0 = c[0] - u(BODY + 8);
  const x1 = c[0] + u(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<path d="M${f(x0)} ${f(line - u(90))} V${f(line)} H${f(x1)} V${f(line - u(90))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
/** The renderer's hex halo, for context: the #3191 broken hexagon's violet at r+3.25. @param {Pt} t */
const hexRing = (t, Z = S) =>
  `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f((BODY + 3.25) * Z)}" fill="none" stroke="#a77bff" stroke-width="${f(1.2 * Z)}" stroke-dasharray="${f(5 * Z)} ${f(3 * Z)}" stroke-opacity="0.85"/>`;
/** The renderer's Blind cue stand-in: a grey smudge across the head (body-conditions SMOKE_EDGE). @param {Pt} t */
const blindCue = (t, Z = S) =>
  `<ellipse cx="${f(t[0])}" cy="${f(t[1] - 9 * Z)}" rx="${f(6 * Z)}" ry="${f(2.2 * Z)}" fill="#7d8590" fill-opacity="0.8"/>`;
/** The renderer's lock on a bar slot: a small grey pane over the foe's bar (the disable). @param {Pt} t */
const lockPane = (t, Z = S) =>
  `<rect x="${f(t[0] + 6 * Z)}" y="${f(t[1] - BODY * Z - 13 * Z)}" width="${f(6 * Z)}" height="${f(6 * Z)}" fill="#8b949e" fill-opacity="0.9" stroke="#0d1117" stroke-width="${f(0.6 * Z)}"/>`;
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

/** The lead's full look: the main-hand thrust and the opening. @param {Pt} c @param {Pt} t */
const lead = (
  c,
  t,
  /** @type {{ elite?: boolean, others?: Pt[], k?: number }} */ o = {},
  V = D,
) => {
  const L = V.landing(t, c, "main", o.others ?? []);
  return V.thrust(c, t, "main", { ...o, land: L }) + V.opening(t, c, { ...o, land: L });
};
/** The off-hand's full look: the off-hand thrust and the answer. @param {Pt} c @param {Pt} t */
const answer = (
  c,
  t,
  /** @type {{ elite?: boolean, others?: Pt[], k?: number }} */ o = {},
  V = D,
) => {
  const L = V.landing(t, c, "off", o.others ?? []);
  return V.thrust(c, t, "off", { ...o, land: L }) + V.answer(t, c, { ...o, land: L });
};
/** The pair with the lead landed. */
const leadScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, elite?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [assassin(ME, FOE, "main", "", o.me), foe(FOE, o.foe)],
    air: lead(ME, FOE, { elite: o.elite }) + (o.air ?? ""),
  });
/** The pair with the answer landed. */
const answerScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, elite?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [assassin(ME, FOE, "off", "", o.me), foe(FOE, o.foe)],
    air: answer(ME, FOE, { elite: o.elite }) + (o.air ?? ""),
  });
/**
 * Three pairs at game zoom in one panel: `looks` draws each pair's air art
 * at 1 px/u, bodies 14 px, 39 u apart. @param {Array<(c: Pt, t: Pt) => string>} looks
 */
const zoomRow = (looks, labels = /** @type {string[]} */ ([]), y = 118) =>
  scene({
    Z: 1,
    actors: looks.flatMap((_, i) => {
      const c = /** @type {Pt} */ ([30 + i * 82, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [
        assassin(c, t, i === 1 ? "off" : i === 2 ? "none" : "main", "", { bar: true }, D1),
        foe(t, { bar: true }),
      ];
    }),
    air:
      looks
        .map((look, i) => {
          const c = /** @type {Pt} */ ([30 + i * 82, y]);
          const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
          return look(c, t);
        })
        .join("") + labels.map((l, i) => ctext(49 + i * 82, y + 46, l, 8)).join(""),
  });
/** A close-up of the pair at 2.6x, the Assassin left. */
const closeUp = (
  /** @type {(c: Pt, t: Pt, V: Vocab) => string} */ look,
  which = /** @type {"main" | "off" | "both" | "none"} */ ("main"),
  moreFoe = /** @type {Partial<Actor>} */ ({}),
) => {
  const c = /** @type {Pt} */ ([64, 134]);
  const t = /** @type {Pt} */ ([166, 112]);
  return scene({
    Z: 2.6,
    actors: [assassin(c, t, which, "", { bar: false }, D26), foe(t, { bar: false, ...moreFoe })],
    air: look(c, t, D26),
  });
};

// ---- the band measurements ------------------------------------------------------------
// The lead at 39 u over 360 facings: how often the landing turns about the
// foe, the blade swings toward the horizontal, is cut by a band, is wholly
// gone (the notch alone), or the landing clears no band and nothing of ours
// is drawn; and the bearing off due north at which the landing first clears.
const MEASURE = (() => {
  const steps = 360;
  let turned = 0,
    swung = 0,
    cut = 0,
    notchOnly = 0,
    nothing = 0;
  const far = 39 * S;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const t = /** @type {Pt} */ ([Math.cos(a) * far, Math.sin(a) * far]);
    const P = D.plan(c, t, "main");
    if (!P.land.clear) {
      nothing++;
      continue;
    }
    if (P.land.turned > 0) turned++;
    if (P.swung > 0) swung++;
    if (P.shown < 0.98 && P.shown >= 0.08) cut++;
    if (P.shown < 0.08) notchOnly++;
  }
  let firstClear = 90;
  for (let deg = 0; deg <= 90; deg += 0.5) {
    const r = (deg * Math.PI) / 180;
    if (D.plan(c, [Math.sin(r) * far, -Math.cos(r) * far], "main").land.clear) {
      firstClear = deg;
      break;
    }
  }
  const pct = (/** @type {number} */ n) => `${((100 * n) / steps).toFixed(1)}%`;
  return {
    turned: pct(turned),
    swung: pct(swung),
    cut: pct(cut),
    notchOnly: pct(notchOnly),
    nothing: pct(nothing),
    firstClear: `${String(firstClear)}°`,
  };
})();
console.log(
  `lead at 39 u over 360 facings: landing turned on ${MEASURE.turned}, blade swung on ${MEASURE.swung}, blade cut by a band on ${MEASURE.cut}, blade gone and the notch alone on ${MEASURE.notchOnly}, nothing of ours on ${MEASURE.nothing}; the landing first clears ${MEASURE.firstClear} off due north`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Steel, the chain: the thrust, the opening and the answer; the shadow under the blade is the Assassin's accent",
  beats: [
    leadScene({ air: note(8, 206, "the lead: main-hand thrust, the opening") }),
    answerScene({ air: note(8, 206, "the answer: off-hand thrust, the latch") }),
    scene({
      actors: [assassin(ME, FOE, "none", "", { over: D.skillArc(ME, FOE) }), foe(FOE)],
      air:
        D.star(add(D.chest(FOE, ME), [0, 0], 0), D.u(2.6), STEEL.gold) +
        note(8, 206, "a plain stab: the renderer's arc and star only"),
    }),
    zoomRow(
      [
        (c, t) => lead(c, t, {}, D1),
        (c, t) => answer(c, t, {}, D1),
        (c, t) => D1.skillArc(c, t) + D1.star(D1.chest(t, c), 2.6, STEEL.gold),
      ],
      ["lead", "answer", "plain"],
    ),
  ],
  captions: [
    "THE LEAD. The THRUST: the dagger at full stretch from the main hand (A's `hand`, the high side) to the landing, blur behind its hilt, and under it THE SHADOW: the blade and its travel dropped flat on the floor, charcoal `#24262e`, rimmed in A's edge. THE OPENING at the landing: a notch cut in the rim, lips lit, by the renderer's gold star. A still for the strike's life.",
    "THE ANSWER. The same thrust from the off hand (A's `offHand`, the low side), and at the landing the notch again with a steel LATCH laid across its mouth: the off-hand closes the opening its own hit proves was there. Drawn wholly on this hit; no line, fade or timing back to the lead's message. The landing is the same point for both, so they meet.",
    "A plain dagger stab is neither: the renderer's pose, its orange skill arc (6 u wide at r+6, 0.2 s) and the gold star, nothing of ours. Every board-A look sits on top of these and repaints none. Red is the figure's lining and belt and never the accent; the shadow is cool charcoal with a steel rim, not violet, not smoke, not glass.",
    "At game zoom (1 px/u, bodies 14 px) the per-skill read is at body scale: which side the thrust comes from (high = lead, low = answer), the dark streak under it, and the latch. The notch alone is 5 px and is the second read. The bar names the skill; the Assassin's job here is only that an opening and an answer never look like each other or like a plain stab.",
  ],
});

// 1 Jagged Strike --------------------------------------------------------------------
rows.push({
  name: "Jagged Strike: the lead, Bleeding; the puncture hands over to the renderer's drop",
  beats: [
    leadScene(),
    leadScene({
      air: D.bleedDrop(FOE) + note(8, 206, "0.4 s on: the drop falls beside the notch"),
    }),
    leadScene({
      air:
        D.crit(FOE, ME, 0.9, D.landing(FOE, ME).p) +
        note(8, 206, "a critical lead: E's crit flash at the landing"),
    }),
    closeUp((c, t, V) => lead(c, t, {}, V) + V.bleedDrop(t), "main"),
  ],
  captions: [
    "The land, 0 s (`assassin.ts:6-55`, 5e, 1/2 s, 2 s): the main-hand thrust and the opening on the struck hit (`damage` > 0). The 1/2 s wind-up is the renderer's pose alone: `castGlow` returns nothing for an attack (`cast-beats.ts:65`) and the board asks for no cast art; the chain is instant at its core.",
    "The payoff: `applied` holds `bleeding` (`combat-feedback.ts:501`) and the renderer's Bleeding cue, the coral drop, falls beside the body. The notch is the puncture it falls from: nothing of H's vein (a sword's slash line) on a dagger. The 17 s is an amount and drives nothing.",
    "The other case: `hit.critical`. E's crit flash at the landing, over the opening, the renderer's crit tint under both. The Assassin crits more than anyone, so the flash is the family's most common second mark; it is E's shape unchanged, keyed on the hit.",
    "Close-up, 2.6x: the thrust's blade (9 u, iron edge, steel core, the lit edge line), its three blur strokes, the shadow under it as a flat wedge from the hand's travel to the landing, and the opening: a 5.4 u notch with lit lips, the renderer's star at its mouth, the drop below.",
  ],
});

// 2 Leaping Mantis Sting --------------------------------------------------------------
rows.push({
  name: "Leaping Mantis Sting: the lead; Crippled only if the foe was moving, read through the cue",
  beats: [
    leadScene({ foe: { under: D.motion(FOE, EAST) } }),
    leadScene({
      foe: { under: D.motion(FOE, EAST) },
      air:
        D.crippleDust(FOE, EAST) + note(8, 206, "`applied` holds `crippled`: the renderer's dust"),
    }),
    leadScene({ air: note(8, 206, "a standing foe: the opening and nothing more") }),
    zoomRow(
      [(c, t) => lead(c, t, {}, D1) + D1.crippleDust(t, EAST), (c, t) => lead(c, t, {}, D1)],
      ["moving", "standing"],
    ),
  ],
  captions: [
    "The land (`:639-697`, 5e, 1/2 s, 8 s): the lead's thrust and opening on a foe that is running. 'Moving' is the server's test (`:684-695`) and is on no impact field; the study never reads it from the snapshot. The +13 is folded into the one damage packet.",
    "The payoff: `applied` holding `crippled` exactly when the foe was moving. The renderer's Crippled cue, dust behind the feet, carries it; the opening sits where it sits. Not H's hamstring, which is a slash-based leg cut. Nothing of ours says 'moving' or '12.6 s'.",
    "The other case: the foe stood still. The same lead look and no cue; the frame has no `crippled` in `applied`, and the look does not guess. A Leaping Mantis Sting that landed on a standing foe is exactly a Jagged Strike without the drop, and the bar tells them apart.",
    "Game zoom, the two cases: the dust is the only difference, and it is the renderer's.",
  ],
});

// 3 Golden Lotus Strike ----------------------------------------------------------------
rows.push({
  name: "Golden Lotus Strike: the lead; Energy if the Assassin is enchanted, read through A's glint",
  beats: [
    leadScene({ me: { over: D.enchantRing(ME) } }),
    leadScene({
      me: { over: D.enchantRing(ME) },
      air:
        D.glint(ME, FOE) +
        energyBar(ME, 0.75) +
        note(8, 206, "the frame's `energy`: A's glint at the hand"),
    }),
    leadScene({ air: note(8, 206, "not enchanted: no `energy`, no glint") }),
    zoomRow(
      [(c, t) => lead(c, t, {}, D1) + D1.glint(c, t), (c, t) => lead(c, t, {}, D1)],
      ["enchanted", "not"],
    ),
  ],
  captions: [
    "The land (`:1662-1715`, 5e, 0 s, 5 s): the lead's thrust and opening. The Assassin wears an enchantment (the renderer's ring, for context). The +17 is an amount.",
    "The payoff: `energy-gain` on the caster becomes the frame's `energy` (`combat-feedback.ts:420`), and A's glint plays at the Assassin's hand, blue star and two motes into the chest, as Steady Stance's did. 'Enchanted' is read only through this consequence; the 7.4 Energy is an amount and drives nothing.",
    "The other case: no enchantment on her. The lead look alone, no glint. Nothing of ours reads her statuses from the snapshot to say why.",
    "Game zoom: the glint is the one difference, at her hand, the lead's side.",
  ],
});

// 4 Black Mantis Thrust ----------------------------------------------------------------
rows.push({
  name: "Black Mantis Thrust: the board's one 1 s lead, still with no cast art; Crippled if the foe is hexed",
  beats: [
    scene({
      actors: [
        assassin(ME, FOE, "none", "", { over: castBar(ME, 0.6) }),
        foe(FOE, { over: hexRing(FOE) }),
      ],
      air: note(8, 206, "the wind-up: the renderer's pose and cast bar only"),
    }),
    leadScene({ foe: { over: hexRing(FOE) }, air: D.crippleDust(FOE, EAST) }),
    leadScene({ air: note(8, 206, "an unhexed foe: the opening only") }),
    zoomRow(
      [
        (c, t) => lead(c, t, {}, D1) + D1.crippleDust(t, EAST),
        (c, t) => lead(c, t, {}, D1) + D1.crippleDust(t, EAST),
      ],
      ["Leaping Mantis", "Black Mantis"],
    ),
  ],
  captions: [
    "The wind-up (`:1994-2051`, 5e, 1 s, 6 s): a full second of the renderer's pose and cast bar, and nothing of ours. Should an attack's `cast` hook be let through (`cast-beats.ts:65` stops it) for this one skill? Recommend no: one lead would then announce itself and six would not, and the chain's read is at the land.",
    "The land: the lead's thrust and opening, and `applied` holding `crippled` exactly when the foe was hexed (`:2037-2049`), so the renderer's dust. 'Hexed' is read only through `crippled`; the hex ring is the renderer's, for context.",
    "The other case: no hex. The lead look alone. The +17.6 is an amount.",
    "Reads apart: Leaping Mantis Sting and Black Mantis Thrust are the same look when both pay off, dust included. That is right: both are 'a lead that crippled'. The bar names the skill; the study adds no per-skill shape at 2-3 px that would collapse at game zoom.",
  ],
});

// 5 Golden Fox Strike -------------------------------------------------------------------
rows.push({
  name: "Golden Fox Strike: the lead; unblockable if enchanted is on no field and is cut; a blocked lead is no hit",
  beats: [
    leadScene({ me: { over: D.enchantRing(ME) } }),
    scene({
      actors: [assassin(ME, FOE, "main", "", {}), foe(FOE, { over: D.shield(FOE, ME, true) })],
      air:
        float(FOE, "Blocked") +
        note(8, 196, "`attack-blocked`, no damage, no hit:") +
        note(8, 206, "nothing of ours; the renderer's float is the read"),
    }),
    leadScene({ air: note(8, 206, "unblockable: the same lead; no tell exists") }),
    zoomRow([(c, t) => lead(c, t, {}, D1), () => ""], ["landed", "blocked"]),
  ],
  captions: [
    "The land (`:2109-2152`, 5e, 0 s, 4 s): the lead's thrust and opening. The +26 is an amount. The Assassin is enchanted here, which the renderer's ring shows and the frame does not.",
    "The stack: a lead that is blocked. A blocked blow sends `attack-blocked` with no damage, and `signatureStrikeOf` sets `blocked` only on a body that already has a hit, never making one (`combat-feedback.ts:488-495`, #5499): no `ImpactHit` reaches the frame, nothing of ours is drawn, and the chain did not open. The renderer's float is the whole read.",
    "The cut: 'unblockable if enchanted' (`unblockable` `:2136`) is on no frame field, as Warrior M's Wild Blow was. A Golden Fox that went through a guard looks like any lead that landed. Named here, not drawn.",
    "Game zoom: landed against blocked. Right, nothing of ours: no thrust, no notch, no star; the renderer's float, drawn here in the stack only, is the read.",
  ],
});

// 6 Disrupting Stab -----------------------------------------------------------------------
rows.push({
  name: "Disrupting Stab: the lead that interrupts; A's parry on `interrupted`, the disable is the lock layer's",
  beats: [
    scene({
      actors: [assassin(ME, FOE, "main", ""), foe(FOE, { over: cutCast(FOE) })],
      air: lead(ME, FOE) + D.parry(FOE, ME) + float(FOE, "Interrupted"),
    }),
    scene({
      actors: [assassin(ME, FOE, "main", ""), foe(FOE, { over: lockPane(FOE) })],
      air: D.opening(FOE, ME) + note(8, 206, "0.5 s on: the opening fades, the lock pane stays"),
    }),
    leadScene({ air: note(8, 206, "an idle foe: `interrupt-missed`, the lead alone") }),
    zoomRow(
      [
        (c, t) => lead(c, t, {}, D1) + D1.parry(t, c),
        (c, t) => D1.edge(c, t) + D1.bite(t, c) + D1.parry(t, c),
        (c, t) => D1.parry(t, c),
      ],
      ["Disrupting Stab", "Disarm (A)", "the feint (M)"],
    ),
  ],
  captions: [
    "The land (`:2354-2401`, 5e, 0 s, 10 s): the lead's thrust and opening, and on `interrupted` (`combat-feedback.ts:415-417`) A's parry at the foe's hand, the renderer's cut cast bar and its float. The parry is A's shape unchanged, as the feint was.",
    "The payoff: if the cut skill was a spell it is disabled 9 s, a `skill-disabled` event the lock layer draws on the foe's bar (#5373). No art of ours; the 9 s is an amount. Spell or not is on the frame only through that lock.",
    "The other case: the foe was idle. `interrupt-missed`, no `interrupted` on the hit, and only the lead plays: thrust, opening, star. Nothing of ours says a stab 'tried' to interrupt.",
    "Reads apart at game zoom: Disrupting Stab is a thrust with the parry (a blow and a stopped hand); Disarm is A's edge fan with the parry; the feint is the parry alone. Three different amounts of steel on the same cross.",
  ],
});

// 7 Desperate Strike ------------------------------------------------------------------------
rows.push({
  name: "Desperate Strike: the lead; the health test is cut; two Assassins on one foe each open their own",
  beats: [
    leadScene({ me: { health: 0.3 } }),
    leadScene({
      me: { health: 0.9 },
      air: note(8, 206, "above 74%: the same lead; the bonus is cut"),
    }),
    scene({
      actors: [assassin(ME, FOE, "main", ""), assassin(ME2, FOE, "main", ""), foe(FOE)],
      air:
        lead(ME, FOE) +
        lead(ME2, FOE, { others: [ME] }) +
        note(8, 206, "two leads, two notches: each mark its attacker's"),
    }),
    zoomRow([(c, t) => lead(c, t, {}, D1)], ["Desperate Strike"]),
  ],
  captions: [
    "The land (`:2633-2676`, 5e, 0 s, 6 s): the lead's thrust and opening. The Assassin is low (her bar, the renderer's). The +51 below 74% is folded into the one damage packet (`conditionalBonus` `:2655-2658`).",
    "The cut: her health is a snapshot read, and testing it on the client would be a client game test. The look is the same lead at any health, as Warrior A cut Protector's Strike. Named, not drawn.",
    "The stack: two Assassins lead the same foe. Marks are per attacker per foe (`chain.ts:6-8`), so each lead cuts its own notch at its own landing and nothing on the foe says whose. The look is per message and per hit, never per foe.",
    "Game zoom: Desperate Strike is the lead and nothing else; on the board it is the plainest row, which is the point of the cut.",
  ],
});

// 8 Fox Fangs -------------------------------------------------------------------------------
rows.push({
  name: "Fox Fangs: the answer; on a foe with no mark it never hits, and nothing of ours plays",
  beats: [
    answerScene(),
    scene({
      actors: [assassin(ME, FOE, "none", "", { over: D.skillArc(ME, FOE) }), foe(FOE)],
      air:
        float(FOE, "Out of sequence", FLOAT_INFO) +
        note(8, 206, "`attack-out-of-sequence`: the arc, the word, no hit"),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "none", "", { over: D.skillArc(ME, FOE) }),
        foe(FOE, { over: D.shield(FOE, ME) + D.guard(FOE, ME) }),
      ],
      air:
        float(FOE, "Out of sequence", FLOAT_INFO) +
        note(8, 196, "the guard flares on a miss that was no guard's:") +
        note(8, 206, "`guard-beats.ts:41` ignores `reason`; developer card"),
    }),
    zoomRow([(c, t) => answer(c, t, {}, D1), (c, t) => D1.skillArc(c, t)], ["landed", "no mark"]),
  ],
  captions: [
    "The land (`:114-157`, 5e, 1/2 s, 6 s): the off-hand thrust and the answer. A struck hit from a board-A off-hand is, by itself, the fact that this foe bore this Assassin's lead mark: the server checks `chainAllows` as the blow resolves (`chain.ts:28-31`). Unblockable (`:141`) is on no field and is cut.",
    'The broken chain: the same off-hand on a foe with no mark. `attack-missed` with `reason: "out-of-sequence"` (`weapon-attack.ts:1694`), on the wire `attack-out-of-sequence` (`wire.ts:459-466`). `signatureStrikeOf` has no branch for it, so no hit and nothing of ours; no `emptyTarget`. The renderer\'s arc, word and combat log carry it.',
    "A render bug outside this study: `GuardBeats.add` records every `attack-missed` as `missed` with no look at `reason`, so a foe under a guard flares it when the off-hand failed for want of a lead. Named for a one-line developer card (skip `out-of-sequence`), render-only, not fixed here.",
    "Game zoom: the answer against the broken chain. The broken chain is the renderer's arc and nothing else; the study draws no 'wasted' mark.",
  ],
});

// 9 Wild Strike -------------------------------------------------------------------------------
rows.push({
  name: "Wild Strike: the answer that ends a stance; E's breaker on the stance in `removedIds`",
  beats: [
    answerScene({ foe: { band: true }, air: D.unstance(FOE, ME) }),
    answerScene({ air: note(8, 206, "no stance: nothing removed, the answer alone") }),
    zoomRow(
      [
        (c, t) => answer(c, t, {}, D1) + D1.unstance(t, c),
        (c, t) => D1.edge(c, t) + D1.bite(t, c) + D1.stamp(t, c) + D1.unstance(t, c),
      ],
      ["Wild Strike", "Whirling Axe (E)"],
    ),
    closeUp((c, t, V) => answer(c, t, {}, V) + V.unstance(t, c), "off", { band: true }),
  ],
  captions: [
    "The land (`:159-202`, 5e, 0 s, 6 s): the off-hand thrust and the answer, and E's breaker, three arcs of the stance band thrown off, on `removedIds` holding the stance (`combat-feedback.ts:468`), which `heldStance` reads (`steel-sweeps.ts:222`). The +30 is an amount; unblockable is cut.",
    "The other case: the foe was in no stance. Nothing is removed, and only the answer plays. The look never reads the foe's statuses to say 'no stance to break'.",
    "Reads apart at game zoom: Wild Strike is a thrust with the breaker; Whirling Axe is A's edge fan, bite and stamp with the same breaker. The breaker is E's and the weapon under it is the difference.",
    "Close-up, 2.6x: the latch across the notch, the off-hand blade from the low side, the shadow, and the breaker's arcs leaving the band.",
  ],
});

// 10 Jungle Strike --------------------------------------------------------------------------
rows.push({
  name: "Jungle Strike: the answer; on a Crippled foe the shadow is thrown to every adjacent foe the frame lists",
  beats: [
    scene({
      ground: D.spokes(FOE_J, [N1, N2]),
      actors: [
        assassin(ME_J, FOE_J, "off", ""),
        foe(FOE_J),
        foe(N1, { health: 0.7 }),
        foe(N2, { health: 0.7 }),
      ],
      air:
        answer(ME_J, FOE_J, { others: [N1, N2] }) +
        D.splashBite(FOE_J, N1) +
        D.splashBite(FOE_J, N2) +
        float(FOE_J, "-22 -25", FLOAT_HARM) +
        float(N1, "-25", FLOAT_HARM) +
        float(N2, "-25", FLOAT_HARM),
    }),
    scene({
      actors: [
        assassin(ME_J, FOE_J, "off", ""),
        foe(FOE_J),
        foe(N1, { health: 0.7 }),
        foe(N2, { health: 0.7 }),
      ],
      air:
        answer(ME_J, FOE_J, { others: [N1, N2] }) +
        float(FOE_J, "-22", FLOAT_HARM) +
        note(8, 14, "a sound foe: `damage` counts 1, no other hits"),
    }),
    (() => {
      const c1 = /** @type {Pt} */ ([22, 118]),
        t1 = /** @type {Pt} */ ([60, 109]);
      const n1 = /** @type {Pt} */ ([99, 88]),
        n2 = /** @type {Pt} */ ([99, 130]);
      const c2 = /** @type {Pt} */ ([120, 118]),
        t2 = /** @type {Pt} */ ([158, 109]);
      const c3 = /** @type {Pt} */ ([190, 118]),
        t3 = /** @type {Pt} */ ([228, 109]);
      return scene({
        Z: 1,
        ground: D1.spokes(t1, [n1, n2]),
        actors: [
          assassin(c1, t1, "off", "", {}, D1),
          foe(t1),
          foe(n1, { health: 0.7 }),
          foe(n2, { health: 0.7 }),
          assassin(c2, t2, "none", "", {}, D1),
          foe(t2),
          assassin(c3, t3, "none", "", {}, D1),
          foe(t3),
        ],
        air:
          answer(c1, t1, { others: [n1, n2] }, D1) +
          D1.splashBite(t1, n1) +
          D1.splashBite(t1, n2) +
          D1.edge(c2, t2, { low: true }) +
          D1.bite(t2, c2) +
          R2.strike(t3, c3, { noShaft: true }) +
          ctext(60, 164, "Jungle's spokes", 8) +
          ctext(139, 164, "E's fan", 8) +
          ctext(209, 164, "Ranger C's splinter", 8),
      });
    })(),
    closeUp((c, t, V) => answer(c, t, {}, V), "off"),
  ],
  captions: [
    "The land (`:699-776`, 5e, 1/2 s, 6 s) on a Crippled foe: the answer, and the SPOKES: flat charcoal spokes, rimmed, from the foe's feet to each neighbour in the frame, a small star where each arrives. Keyed on events: the targeted hit's `damage` counts 2 (`:745-773`), each adjacent foe is a further hit, `damage` 1, not `targeted`. Needs `hitBounds` (#5486).",
    "The other case: the foe was sound. The targeted hit counts 1 and there are no other hits, so the answer alone. 'Was Crippled' is never read from the foe's statuses; the count and the extra hits say it. The 25 is an amount.",
    "Reads apart at game zoom: the spokes are flat and dark, the family's shadow thrown wide; E's fan is lit steel sweeping low; Ranger C's splinter is a shaft. Nothing of Jungle's is lit except the stars.",
    "Close-up of the answer, 2.6x, for the latch's proportions: 8.4 u long, iron-edged steel, the lit line along it, across a notch 5.4 u wide.",
  ],
});

// 11 Golden Fang Strike ------------------------------------------------------------------------
rows.push({
  name: "Golden Fang Strike: the answer; Deep Wound if the Assassin is enchanted, D's opener on `deep-wound`",
  beats: [
    answerScene({ me: { over: D.enchantRing(ME) }, air: D.opener(FOE, ME) }),
    answerScene({ air: note(8, 206, "not enchanted: the answer alone") }),
    closeUp((c, t, V) => answer(c, t, {}, V) + V.opener(t, c), "off"),
    zoomRow(
      [(c, t) => answer(c, t, {}, D1) + D1.opener(t, c), (c, t) => answer(c, t, {}, D1)],
      ["Deep Wound", "not"],
    ),
  ],
  captions: [
    "The land (`:2154-2209`, 5e, 0 s, 4 s): the off-hand thrust and the answer, and on `applied` holding `deep-wound` D's opener, the wound pried apart on the rim with its three dark drops, over the latch. The 17 s is an amount.",
    "The other case: no enchantment on her. The answer alone. 'Enchanted' (`:2195-2207`) is read only through its consequence.",
    "Close-up, 2.6x: the latch and the opener share the landing. The latch is level steel; the opener is the pried wound and its drops. Both fit inside r+8: the opener's drops are D's, thrown along the body.",
    "Game zoom: the opener is the one difference, and it is D's shape unchanged.",
  ],
});

// 12 Lotus Strike -------------------------------------------------------------------------------
rows.push({
  name: "Lotus Strike: the answer with Energy; A's glint at the hand, the lead's twin on the other side",
  beats: [
    answerScene({ air: D.glint(ME, FOE) + energyBar(ME, 0.8) }),
    zoomRow(
      [
        (c, t) => lead(c, t, {}, D1) + D1.glint(c, t),
        (c, t) => answer(c, t, {}, D1) + D1.glint(c, t),
      ],
      ["Golden Lotus (lead)", "Lotus (answer)"],
    ),
    closeUp((c, t, V) => answer(c, t, {}, V) + V.glint(c, t), "off"),
    scene({
      actors: [assassin(ME, FOE, "off", ""), foe(FOE)],
      air:
        `<g opacity="0.4">${answer(ME, FOE)}</g>` +
        note(8, 206, "0.5 s on: the answer at mid-fade, the glint gone"),
    }),
  ],
  captions: [
    "The land (`:2211-2258`, 10e, 0 s, 12 s): the off-hand thrust, the answer, and A's glint at the Assassin's hand on the frame's `energy` (`:2253-2256`). The 17 Energy is an amount; the glint says 'Energy came back' and no number.",
    "Reads apart at game zoom: Golden Lotus Strike is a lead with the glint, Lotus Strike an answer with it. The side of the thrust and the latch tell them apart; the glint is the same mark at the same hand.",
    "Close-up, 2.6x: the glint's blue star and motes sit at the hand, 15 u from the Assassin's centre, well inside her column but under r+8 at every facing but due north (row 16).",
    "The run-out: the answer fades over 300 ms after its 400 ms life (B's fade); the glint has already gone. Nothing of the answer is held: the frame does not say the mark is still open.",
  ],
});

// 13 Temple Strike -------------------------------------------------------------------------------
rows.push({
  name: "Temple Strike (elite): the answer with the gold hairline; Dazed and Blind are the renderer's; the parry only on a spell",
  beats: [
    scene({
      actors: [
        assassin(ME, FOE, "off", ""),
        foe(FOE, { over: cutCast(FOE) + D.dazed(FOE) + blindCue(FOE) }),
      ],
      air: answer(ME, FOE, { elite: true }) + D.parry(FOE, ME) + float(FOE, "Interrupted"),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "off", ""),
        swinging(FOE, ME, { over: D.dazed(FOE) + blindCue(FOE) }),
      ],
      air:
        answer(ME, FOE, { elite: true }) +
        note(8, 206, "a swordsman: no `interrupted`, no parry; cues still"),
    }),
    scene({
      actors: [assassin(ME, FOE, "off", ""), foe(FOE, { over: cutCast(FOE) + D.dazed(FOE) })],
      air:
        bands(ME) +
        bands(FOE) +
        answer(ME, FOE, { elite: true }) +
        D.parry(FOE, ME) +
        note(8, 206, "the elite answer beside the bar, every r+8 dashed"),
    }),
    zoomRow(
      [
        (c, t) => answer(c, t, { elite: true }, D1) + D1.parry(t, c),
        (c, t) => D1.edge(c, t, { elite: true }) + D1.stamp(t, c) + D1.bite(t, c, 1, D1.head(t)),
        (c, t) => R2.daze(t, c),
      ],
      ["Temple Strike", "Skull Crack (C)", "Ranger B's daze"],
    ),
  ],
  captions: [
    "The land (`:2403-2461`, 15e, 0 s, 20 s): the off-hand thrust and the answer with A's gold hairline along the blade's back and the latch, the only elite on this board. `applied` holds `dazed` and `blind`: the renderer's cues, sparks at the head and the smudge. `interrupt only: \"spell\"` (`:2445`): on a caster, `interrupted`, so A's parry and the float.",
    'The other case: a swordsman. Not interrupted (`only: "spell"`), so no `interrupted`, no parry and no float; the cues still come, because `applied` still holds both. The look keys on the event, not on what the foe was doing.',
    "The stack: the elite answer next to the foe's health bar, each body's r+8 dashed and its column boxed in red, open upward (#5652's `overBand`). The latch sits at the landing, 3 u up the near rim; the parry at the foe's hand; the hairline inside the blade. Nothing over any line.",
    "Reads apart at game zoom: Temple Strike's daze is the renderer's two sparks; Skull Crack is A's elite edge with the bite at the head; Ranger B's daze is three stars from the hand to the head. Recommend the renderer's cues alone for Temple Strike, not B's stars: the dagger adds no head mark.",
  ],
});

// 14 Reads apart I ------------------------------------------------------------------------------
rows.push({
  name: "Reads apart I: the thrust against the sword, the arrow and the twin pass",
  beats: [
    zoomRow(
      [
        (c, t) => lead(c, t, {}, D1),
        (c, t) => D1.vein(c, t) + D1.slash(c, t) + D1.bleedDrop(t),
        (c, t) => D1.edge(c, t) + D1.bite(t, c) + D1.stamp(t, c),
      ],
      ["Jagged Strike", "Sever Artery (H)", "A's blow"],
    ),
    scene({
      actors: [assassin(ME, FOE, "main", ""), foe(FOE)],
      air:
        lead(ME, FOE) +
        ctext(60, 196, "the thrust: 9 u, in, from the hand", 8) +
        ctext(170, 206, "the slash: long, level, through the rim", 8) +
        `<g opacity="0.55">${D.slash(ME, FOE, { lead: false })}</g>`,
    }),
    scene({
      actors: [assassin(ME, FOE, "main", ""), foe(FOE)],
      air:
        `<g opacity="0.6">${R2.strike(FOE, ME, {}) + R2.smear(add(FOE, dir(FOE, ME), D.u(22)), dir(ME, FOE), { fast: 1 })}</g>` +
        lead(ME, FOE) +
        note(8, 206, "Ranger A's strike (dim): shaft stands, smear trails"),
    }),
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
      air:
        D.dual(ME, FOE) +
        `<g opacity="0.5">${D.slash(ME, FOE) + D.twinPass(ME, FOE)}</g>` +
        note(8, 206, "the dual (B's reference) over I's twin pass (dim)"),
    }),
  ],
  captions: [
    "At game zoom: Jagged Strike is a short thrust from the high side with a dark streak under it and a notch; Sever Artery is H's long level slash through the near rim with the vein; A's blow is the edge fan from the shoulder, the bite and the stamp. Length, direction and what lies under the steel tell the three apart.",
    "The thrust against H's slash (dim) on one pair: the slash is long and level and runs through the body; the thrust is 9 u, points in, and ends at the rim. The dagger's weight is speed, not mass: no stamp on any dagger, and A's edge fan is not used.",
    "The thrust against Ranger A's strike (dim): the arrow's shaft stands in the body and its smear trails the head over the distance; a dagger never stays in, and its blur lies along the blade at the hand.",
    "The reference dual (two thrusts at once meeting at one point, no notch, no latch) against I's twin pass (dim): the X is two strokes of one sword crossing on the body; the dual is two blades converging from two hands. Board B draws the duals; A only names the third step.",
  ],
});

// 15 Reads apart II -----------------------------------------------------------------------------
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
    name: "Reads apart II: the shadow against Dark's smoke and Arcane's echo; the opening against D's opener",
    beats: [
      scene({
        actors: [assassin(ME, FOE, "main", ""), foe(FOE)],
        air:
          lead(ME, FOE) +
          smoke([200, 60]) +
          echo([200, 170]) +
          ctext(200, 92, "Dark's smoke", 8) +
          ctext(200, 202, "Arcane's echo", 8),
      }),
      closeUp((c, t, V) => V.thrust(c, t, "main") + V.opening(t, c), "main"),
      scene({
        actors: [
          assassin(ME, FOE, "main", ""),
          foe(FOE),
          foe(/** @type {Pt} */ ([206, 76]), { health: 0.7 }),
        ],
        air:
          D.opening(FOE, ME) +
          D.opener(/** @type {Pt} */ ([206, 76]), ME) +
          ctext(60, 206, "the opening: a notch, nothing in it", 8) +
          ctext(206, 168, "D's opener, on a second foe", 8),
      }),
      scene({
        actors: [assassin(ME, FOE, "none", ""), foe(FOE)],
        air:
          D.thrust(ME, FOE, "main", { noShadow: true }) +
          D.opening(FOE, ME) +
          note(8, 206, "the same thrust without the shadow"),
      }),
    ],
    captions: [
      "The shadow holds four lines. Not Dark's: no violet-black, no smoke curling, no tendril or drip (`dark-strikes.ts:349`). Not Arcane's: no mirrored echo, no glass or prism edge, which is the obvious risk for a 'shadow double'. Not red, though the figure's lining and belt are. One accent in one place: under the blade and nowhere else.",
      "Close-up, 2.6x, of the accent as proposed: the blade's own silhouette and travel dropped 2.8 u down the screen and squashed to half height, hard-edged, unlit, `#24262e`, with a 0.45 u rim in A's edge `#eef3f9`. The rim is what keeps it on the hall floor (row 17). It is a cast shadow, not a second blade.",
      "The opening against D's opener. Both say 'opened' and must not be confused: the opening is a clean charcoal notch with lit lips and nothing in it, the lead's land; the opener is a wound pried apart with three dark drops thrown along the body, the Deep Wound payoff. On Golden Fang both appear together (row 11) and still read as two things.",
      "The same lead with the shadow left out: on this floor the blade alone is a 9 u pale stroke that a Warrior's parry or a stance ring could swallow. The shadow is not decoration; it is the body-scale read of the thrust's direction at game zoom.",
    ],
  });
}

// 16 The stack -----------------------------------------------------------------------------------
{
  const nMe = /** @type {Pt} */ ([64, 200]);
  const nFoe = /** @type {Pt} */ ([64, 200 - 39 * S]);
  const fMe = /** @type {Pt} */ ([168, 200]);
  const OFF = (25 * Math.PI) / 180;
  const fFoe = /** @type {Pt} */ ([168 + 39 * S * Math.sin(OFF), 200 - 39 * S * Math.cos(OFF)]);
  const sMe = /** @type {Pt} */ ([125, 56]);
  const sFoe = /** @type {Pt} */ ([125, 56 + 39 * S]);
  const D16 = steelDaggerVocab(1.6);
  const cMe = /** @type {Pt} */ ([112, 118]);
  const cFoe = /** @type {Pt} */ ([174.4, 118]);
  const around = /** @type {Pt[]} */ ([
    [112, 55.6],
    [112, 180.4],
    [49.6, 118],
  ]);
  rows.push({
    name: "The stack: a lead then an answer are two messages; a foe due north; the Assassin north; neighbours all round",
    beats: [
      scene({
        actors: [assassin(ME, FOE, "off", ""), foe(FOE)],
        air:
          `<g opacity="0.35">${lead(ME, FOE)}</g>` +
          answer(ME, FOE) +
          note(8, 196, "the lead's look (dim) is the earlier message's;") +
          note(8, 206, "the answer draws nothing toward it"),
      }),
      scene({
        actors: [
          assassin(nMe, nFoe, "main", ""),
          foe(nFoe),
          assassin(fMe, fFoe, "main", ""),
          foe(fFoe),
        ],
        air:
          bands(nMe) +
          bands(fMe) +
          lead(nMe, nFoe) +
          lead(fMe, fFoe) +
          ctext(58, 14, "due north: nothing of ours", 8) +
          ctext(186, 14, "25° east of north: the flank", 8),
      }),
      scene({
        actors: [assassin(sMe, sFoe, "off", ""), foe(sFoe)],
        air:
          bands(sFoe) +
          answer(sMe, sFoe) +
          note(8, 206, "from the north: the landing at the foe's top"),
      }),
      scene({
        Z: 1.6,
        actors: [
          assassin(cMe, cFoe, "main", "", {}, D16),
          foe(cFoe),
          ...around.map((p) => foe(p, { health: 0.6 })),
        ],
        air:
          bands(cMe, 1.6) +
          bands(cFoe, 1.6) +
          around.map((p) => bands(p, 1.6)).join("") +
          lead(cMe, cFoe, { others: around }, D16),
      }),
    ],
    captions: [
      "An Assassin leads (Jagged Strike) and answers (Fox Fangs) on one foe: two messages, two complete looks. The answer is drawn wholly at its own hit. Nothing joins them: no line, no fade from the lead, no timing. 'This off-hand follows that lead' is never found by pairing two messages in time, and the opening is never kept alive by a client-side 15 s clock.",
      `Left, due north at 39 u: the whole foe stands over the Assassin's r+8 line in her column; no landing turn clears. Nothing of ours: the renderer's flash, arc, float and star carry the hit. Right, 25° east of north: the landing turns the shorter way to the east flank, out of the column; the blade swings about it, hilt outside the foe. First clear: ${MEASURE.firstClear} off north.`,
      "The Assassin north of the foe: the landing sits at the foe's top, 3 u up the near rim, 14 u above its centre and 8 u under its r+8 line; the thrust comes down onto it from the off hand and the shadow falls toward the foe's centre. No turn needed. The foe's own column opens over its r+8 line, where nothing of ours goes.",
      `Neighbours on every side with each body's r+8 dashed and its column boxed, open upward. The landing counts every neighbour's band (\`others\`), the blade and blur stop at any, and the shadow too. Over 360 facings of the pair at 39 u: the landing turns on ${MEASURE.turned}, the blade swings on ${MEASURE.swung}, is cut on ${MEASURE.cut}, is gone with the notch alone on ${MEASURE.notchOnly}, and nothing of ours shows on ${MEASURE.nothing}.`,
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
/** The kit on a floor: the lead at the top, the answer below, the dual's shadow beside. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([48, 70]);
  const b = /** @type {Pt} */ ([120, 54]);
  const c = /** @type {Pt} */ ([48, 176]);
  const d = /** @type {Pt} */ ([120, 160]);
  const e = /** @type {Pt} */ ([168, 118]);
  const g = /** @type {Pt} */ ([218, 100]);
  return scene({
    actors: [
      assassin(a, b, "main", "", { bar: false }),
      foe(b, { bar: false }),
      assassin(c, d, "off", "", { bar: false }),
      foe(d, { bar: false }),
      assassin(e, g, "both", "", { bar: false }),
      foe(g, { bar: false }),
    ],
    air: lead(a, b) + answer(c, d) + D.dual(e, g),
  });
};
extraRow(
  rows.length,
  "Floors: the lead, the answer and the dual on the palest and darkest shipped floors; the shadow's rim is what holds on the hall",
  [
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the pale risk for steel: the blade reads by its iron edge, the shadow by its own dark; the rim is lost in the floor and is not needed.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${WET_SAND.fill} wet sand: both read. The charcoal is 2 steps darker than the sand, the rim 2 steps lighter.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass: the family's risk floor. The charcoal is darker than the grass by a little; the steel rim carries the shadow's outline, as the dark-decal rule asks.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor. The charcoal is within a step of the floor and would vanish; the 0.45 u edge rim is the shadow here. The notch stays dark inside the lit body and reads by its lips.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours, no shake; the thrust is a still at full length",
  [
    [
      leadScene(),
      "The lead, held: the thrust at full length with its blur drawn as still strokes, the shadow, the opening. No sweep, no blur animation.",
      STUDY,
    ],
    [
      answerScene(),
      "The answer, held: the same, from the off hand, with the latch. The 300 ms fade in and out is the only motion, as the existing looks do.",
      STUDY,
    ],
    [
      scene({ actors: [assassin(ME, FOE, "both", ""), foe(FOE)], air: D.dual(ME, FOE) }),
      "The reference dual, held: both blades at full stretch at once.",
      STUDY,
    ],
    [
      scene({
        ground: D.spokes(FOE_J, [N1, N2]),
        actors: [assassin(ME_J, FOE_J, "off", ""), foe(FOE_J), foe(N1), foe(N2)],
        air:
          answer(ME_J, FOE_J, { others: [N1, N2] }) +
          D.splashBite(FOE_J, N1) +
          D.splashBite(FOE_J, N2),
      }),
      "Jungle's spokes, held: drawn at full length at once, no travel outward. The floats are the renderer's and keep their own reduced-motion rule.",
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
    "#5273 Assassin slice, board A: Dagger Mastery, the chain. The lead opens, the off-hand answers",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice A1: rows 1-7 (the leads); slice A2: rows 8-13 (the answers). Pose, arc, star, floats, cues, lock pane: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} (the blade's line, the lips, the latch, the shadow's rim) · iron ${STEEL.iron} · motion ${STEEL.motion} (the blur) · shadow ${SHADOW.cast} (the figure's cloth) · gold ${STEEL.gold} · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's parry and glint · D's opener, drop and dust · E's crit and breaker · the renderer's arc ${D.ARC}, dazed and blind cues · no new hex · bodies ${String(BODY)} u, blade ${String(D.BLADE)} u, notch 5.4 u, latch 8.4 u`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `main hand at r+1, 0.55 rad right of the line (A's hand); off hand 0.75 rad left · landing at r-3 in, 3 u up, turned about the foe ≤ 2.2 rad out of any band, or nothing · band: over r+8, r+8 wide, open up`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-daggers-study", svg, W);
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
