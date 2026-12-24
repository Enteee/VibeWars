// Study board for #5273, Assassin slice, Critical Strikes board D: the crit
// attacks and the touches. Black Lotus Strike, Unsuspecting Strike, Malicious
// Strike, Twisting Fangs, Critical Strike, Shattering Assault, Palm Strike and
// Critical Eye. Nothing here is in the game yet; the board stacks on boards A,
// B and C (`steel-offhand-vocab.mjs` and what is under it) and adds only the
// critical's mark, the open hand and the worn eye (`steel-crit-vocab.mjs`).
//
// The one idea: THE RUN-THROUGH. A critical is the blow that went all the way
// in, so A's shadow comes out of the foe's far side, a sliver on the floor
// where no other dagger mark lies. The renderer's star and E's flash stay on
// the near side; D adds no star and no gold.
//
// Rows: 0 the family; 1-8 the eight; 9 the alternatives rejected; 10 reads
// apart; 11 the stack; 12 floors; 13 reduced motion.
//
// `node scripts/assets/5273-steel-crits-study.mjs` writes
// docs/art/5273-steel-crits-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelCritVocab } from "./steel-crit-vocab.mjs";
import { steelPayoffVocab } from "./steel-payoff-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelCritVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelCritVocab(S);
const D26 = steelCritVocab(2.6); // the close-ups
const D1 = steelCritVocab(1); // game zoom
const P26 = steelPayoffVocab(2.6); // for one rejected alternative
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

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
  const V = steelCritVocab(Z);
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
// A melee pair 39 u apart (RANGE_MELEE is 40), the foe a little higher, as A's and B's boards.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
/** A second Assassin on the same foe, 39 u off to its north-east. */
const ME2 = /** @type {Pt} */ ([181, 60]);
/** The foe due north of the Assassin, and the Assassin due north of the foe. */
const ME_S = /** @type {Pt} */ ([125, 190]);
const FOE_N = /** @type {Pt} */ ([125, 112]);
const FOE_NE = /** @type {Pt} */ ([164, 122]);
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
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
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
/** Art at an opacity, a still of an earlier beat. */
const faded = (/** @type {string} */ s, a = 0.4) => `<g opacity="${f(a)}">${s}</g>`;

/** A's answer, the in-order off-hand. @param {Pt} c @param {Pt} t */
const answer = (c, t, /** @type {{ others?: Pt[] }} */ o = {}, V = D) => {
  const L = V.landing(t, c, "off", o.others ?? []);
  return V.thrust(c, t, "off", { ...o, land: L }) + V.answer(t, c, { ...o, land: L });
};
/** Which hands thrust for a strike. */
const HANDS = /** @type {const} */ ({ lead: "main", stab: "main", dual: "both", palm: "none" });
/** @typedef {"lead" | "stab" | "dual" | "palm"} Strike */
/**
 * @typedef {{ crit?: boolean, fork?: boolean, elite?: boolean, count?: 1 | 2,
 *   others?: Pt[], k?: number }} Blow
 */
/** What a strike leaves on the floor: the run-through on a critical. @param {Strike} s @param {Blow} o */
const blowGround = (s, o, c = ME, t = FOE, V = D) =>
  o.crit
    ? V.runThrough(c, t, {
        kind: o.fork ? "fork" : s === "dual" ? "dual" : "main",
        others: o.others,
      })
    : "";
/** What a strike paints over the bodies, E's flash with it on a critical. @param {Strike} s @param {Blow} o */
const blowAir = (s, o, c = ME, t = FOE, V = D) =>
  (s === "lead"
    ? V.lead(c, t, o)
    : s === "stab"
      ? V.stab(c, t, o)
      : s === "dual"
        ? V.dualLand(c, t, o)
        : V.palmStrike(c, t, o)) + (o.crit ? V.critFlash(c, t, { others: o.others }) : "");
/**
 * The pair with a strike landed. @param {Strike} s
 * @param {Blow & { foe?: Partial<Actor>, me?: Partial<Actor>, air?: string }} [o]
 */
const blowScene = (s, o = {}) =>
  scene({
    ground: blowGround(s, o),
    actors: [assassin(ME, FOE, HANDS[s], "", o.me), foe(FOE, o.foe)],
    air: blowAir(s, o) + (o.air ?? ""),
  });
/** A strike up close at 2.6x. @param {Strike} s @param {Blow} [o] @param {(c: Pt, t: Pt) => string} [more] */
const blowClose = (s, o = {}, more = () => "", moreFoe = /** @type {Partial<Actor>} */ ({})) =>
  closeUp(
    (c, t, V) => blowAir(s, o, c, t, V) + more(c, t),
    HANDS[s],
    moreFoe,
    {},
    (c, t, V) => blowGround(s, o, c, t, V),
  );
/** Three strikes at game zoom. @param {Array<[Strike, Blow, string]>} three @param {Array<Partial<Actor>>} [them] */
const blowZoom = (three, them = [{}, {}, {}]) =>
  zoomRow(
    three.map(
      ([s, o]) =>
        (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
          blowAir(s, o, c, t, D1),
    ),
    three.map(([, , l]) => l),
    three.map(([s]) => HANDS[s]),
    118,
    [{}, {}, {}],
    them,
    three.map(
      ([s, o]) =>
        (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
          blowGround(s, o, c, t, D1),
    ),
  );
/** The renderer's two motes off a stripped enchantment, for context. @param {Pt} t @param {1 | 2} n */
const stripMotes = (t, n) =>
  Array.from({ length: n * 2 }, (_, i) =>
    f3(add(t, [i % 2 === 0 ? -1 : 1, 0], (13 + i * 2) * S), 10 + i * 5),
  ).join("");
/** One brass mote `up` u over `p`. @param {Pt} p @param {number} up */
const f3 = (p, up) =>
  `<circle cx="${f(p[0])}" cy="${f(p[1] - up * S * 0.5)}" r="${f(1.5 * S)}" fill="${STEEL.enchantBrass}" fill-opacity="0.9"/>`;
/** The renderer's conditions of Twisting Fangs: the Deep Wound's stain, the Bleeding's drop. @param {Pt} t */
const wounds = (t) => D.stain(t) + D.bleedDrop(t);
const CRIT_FLOAT = "#ffd23d";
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
  hands = /** @type {Array<"main" | "off" | "both" | "none">} */ (["off", "off", "off"]),
  y = 118,
  /** @type {Array<Partial<Actor>>} */ me = [{}, {}, {}],
  /** @type {Array<Partial<Actor>>} */ them = [{}, {}, {}],
  /** @type {Array<(c: Pt, t: Pt) => string>} */ grounds = [],
) =>
  scene({
    Z: 1,
    ground: grounds
      .map((g, i) => {
        const c = /** @type {Pt} */ ([32 + i * 74, y]);
        const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
        return g(c, t);
      })
      .join(""),
    actors: looks.flatMap((_, i) => {
      const c = /** @type {Pt} */ ([32 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [
        assassin(c, t, hands[i] ?? "off", "", { bar: true, ...(me[i] ?? {}) }, D1),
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
  which = /** @type {"main" | "off" | "both" | "none"} */ ("off"),
  moreFoe = /** @type {Partial<Actor>} */ ({}),
  moreMe = /** @type {Partial<Actor>} */ ({}),
  ground = /** @type {(c: Pt, t: Pt, V: Vocab) => string} */ (() => ""),
) => {
  const c = /** @type {Pt} */ ([64, 134]);
  const t = /** @type {Pt} */ ([166, 112]);
  return scene({
    Z: 2.6,
    ground: ground(c, t, D26),
    actors: [
      assassin(c, t, which, "", { bar: false, ...moreMe }, D26),
      foe(t, { bar: false, ...moreFoe }),
    ],
    air: look(c, t, D26),
  });
};

// ---- the band measurements ------------------------------------------------------------
// Over 360 facings at 39 u: on how many the landing is blocked (A's figure, so no mark at
// all); of the rest, on how many the run-through is cut short at a band and on how many
// it is gone; and on how many Palm Strike's hand slides out of a band or finds no clear
// place, and the held palm none.
const MEASURE = (() => {
  let blocked = 0;
  let cut = 0;
  let gone = 0;
  let forkLess = 0;
  let palmGone = 0;
  let palmSlid = 0;
  let heldGone = 0;
  const c = /** @type {Pt} */ ([200, 200]);
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180;
    const t = /** @type {Pt} */ ([c[0] + 39 * S * Math.cos(a), c[1] + 39 * S * Math.sin(a)]);
    if (D.palmHeld(c, t, 1) === "") heldGone++;
    const L = D.landing(t, c, "main");
    if (!L.clear) {
      blocked++;
      continue;
    }
    const run = D.sliverOf(t, L.p, D.plan(c, t, "main", [], L).d, [c, t]);
    if (run === null) gone++;
    else if (D.dist(run.from, run.to) < (D.RUN_TO - D.RUN_FROM) * S * 0.9) cut++;
    if (D.linesOf(c, t, "fork", [], L).some((d) => D.sliverOf(t, L.p, d, [c, t]) === null))
      forkLess++;
    const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
    const at = add(L.p, out, S);
    const palm = D.palmPlace(at, [c, t]);
    if (palm === null) palmGone++;
    else if (D.dist(palm, at) > 0) palmSlid++;
  }
  return { blocked, cut, gone, forkLess, palmGone, palmSlid, heldGone };
})();
console.log(
  `band measurements, 360 facings at 39 u: landing blocked on ${String(MEASURE.blocked)}; run-through cut on ${String(MEASURE.cut)}, gone on ${String(MEASURE.gone)}; the fork short of a tine on ${String(MEASURE.forkLess)}; palm slid on ${String(MEASURE.palmSlid)}, gone on ${String(MEASURE.palmGone)}; held palm left out on ${String(MEASURE.heldGone)}`,
);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Family language: the run-through, a critical's shadow out of the far side; the palm; the worn eye",
  beats: [
    blowScene("lead", { crit: true, air: float(FOE, "-71", CRIT_FLOAT) }),
    blowClose("lead", { crit: true }),
    blowZoom([
      ["lead", {}, "a lead"],
      ["lead", { crit: true }, "a lead that crit"],
      ["dual", { crit: true }, "a dual that crit"],
    ]),
    scene({
      actors: [assassin(ME, FOE, "none", "", { over: D.wornEye(ME) }), foe(FOE)],
      air: D.palmStrike(ME, FOE),
    }),
  ],
  captions: [
    "`critical` on a D attack: A's thrust and mark as shipped, E's flash at the landing as shipped, and THE RUN-THROUGH: A's shadow out of the foe's far side, a charcoal sliver on the floor from r+1 to r+8 along the blade's line, rimmed in A's edge. No star, no gold: the renderer's star is on the near side.",
    "Up close at 2.6x: the near side holds the notch, the star and the flash; the far side holds only the sliver. It starts a unit off the rim, so it is the floor's and not the body's, and points the way the blade went.",
    "At game zoom: the same lead without and with a critical, and a dual. The dark point past the foe is the whole difference that is D's; it is where no other dagger mark is ever drawn, so it cannot be read as part of the stars.",
    "The other two pieces: Palm Strike's open hand on C's bolt, no blade in it, and Critical Eye worn, C's eye grown 1.7 times with a lit slit, on her lower left rim.",
  ],
});

// 1 Black Lotus Strike -----------------------------------------------------------------
rows.push({
  name: "Black Lotus Strike: A's lead whole; the glint at her hand on `energy`",
  beats: [
    blowScene("lead"),
    blowScene("lead", {
      foe: { over: D.hexHalo(FOE) },
      air: D.glint(ME, FOE) + float(ME, "+11", FLOAT_ENERGY),
    }),
    blowScene("lead", { crit: true, air: D.glint(ME, FOE) + float(ME, "+3", FLOAT_ENERGY) }),
    blowZoom(
      [
        ["lead", {}, "no Energy"],
        ["lead", { crit: true }, "a critical"],
        ["lead", {}, "hexed"],
      ],
      [{}, {}, { over: D1.hexHalo([32 + 148 + 38, 109]) }],
    ),
  ],
  captions: [
    "The land on a foe with no hex: A's lead, thrust, star and notch, exactly Golden Lotus Strike's. The +27 is an amount: no tell.",
    "On a hexed foe `ImpactFrame.energy` is set, so A's glint at the main hand, as Golden Lotus Strike shows its own. The halo is the renderer's and says the hex; no eye on the notch says it again.",
    "A critical gives her Energy too (`landedCritical`), in the same message, so the glint shows with no hex on the foe. It claims only what is true: she got Energy. The run-through beside it says why.",
    "At game zoom, the glint left off to show the strike alone: the lead, the lead that crit, the lead under the renderer's halo.",
  ],
});

// 2 Unsuspecting Strike ----------------------------------------------------------------
rows.push({
  name: "Unsuspecting Strike: A's lead whole; the heavy blow on a near-full foe has no field and no mark",
  beats: [
    blowScene("lead", { foe: { health: 0.98 }, air: float(FOE, "-118") }),
    blowScene("lead", { foe: { health: 0.6 }, air: float(FOE, "-55") }),
    blowScene("lead", { crit: true, foe: { health: 0.98 }, air: float(FOE, "-139", CRIT_FLOAT) }),
    blowClose(
      "lead",
      {},
      (c, t) =>
        faded(P26.weight(t, c), 0.75) + ctext(PW / 2, 206, "rejected: a weight on the blow", 8),
    ),
  ],
  captions: [
    "On a foe above 90 % Health: A's lead. The +63 is inside the one `damage` event, so nothing on the frame says the condition held. The renderer's float is the tell, twice the size of the case beside it.",
    "Under 90 %: the same lead. The two are told apart by the number and by the bar's fall, both the renderer's.",
    "When it crits, the run-through. A critical and the heavy blow are different things, and only the first is on the wire.",
    "Drawn once and rejected: the payoffs' weight on a heavy blow. It would need a health read from the snapshot before the hit, a client game test (A cut Desperate Strike's for the same reason), and it is the Ranger's and the Warrior's read.",
  ],
});

// 3 Malicious Strike -------------------------------------------------------------------
rows.push({
  name: "Malicious Strike: the chainless dagger, the thrust and the star alone; the run-through on a conditioned foe",
  beats: [
    blowScene("stab", { air: float(FOE, "-22") }),
    blowScene("stab", {
      crit: true,
      foe: { over: D.bleedDrop(FOE) },
      air: float(FOE, "-67", CRIT_FLOAT),
    }),
    blowClose("stab", { crit: true }, () => "", { over: D26.bleedDrop([166, 112]) }),
    blowZoom([
      ["lead", { crit: true }, "a lead that crit"],
      ["stab", { crit: true }, "Malicious Strike"],
      ["stab", {}, "no condition"],
    ]),
  ],
  captions: [
    "On a clean foe: the main hand's thrust, its shadow, the renderer's star. No notch and no latch: it leaves no chain mark, so nothing follows it, and nothing drawn invites a follow-up.",
    "On a foe with a condition `criticalWhen` forces the critical, so the run-through is there every time. The condition is the renderer's cue. The blow that goes in on a wound and comes out behind: the skill's whole text.",
    "Up close: an uncut rim under the star, and the sliver opposite. The hand is the main one: `handsOf` in steel-daggers.ts gives it to an attack with no `chain`, so the art needs no hand of its own.",
    "At game zoom against a lead that crit: the notch is the second read and the bar names the skill; both ran through, which is what matters to the foe.",
  ],
});

// 4 Twisting Fangs ---------------------------------------------------------------------
rows.push({
  name: "Twisting Fangs: B's dual whole; D's opener on `deep-wound`; the Bleeding is the renderer's",
  beats: [
    blowScene("dual"),
    blowScene("dual", { foe: { over: wounds(FOE) }, air: D.opener(FOE, ME) }),
    blowScene("dual", { crit: true, foe: { over: wounds(FOE) }, air: D.opener(FOE, ME) }),
    closeUp((c, t, V) => blowAir("dual", {}, c, t, V) + V.opener(t, c), "both"),
  ],
  captions: [
    "The land: both blades meeting at A's landing, the stars by `damage`, two here. No latch: a dual never has one.",
    "`applied` holds `deep-wound`: D's opener, the pried gash with its drops, as Golden Fang Strike's. The stain on the chest and the falling drop are the renderer's two condition cues. One gash for two conditions: the Bleeding needs no second one.",
    "With a critical, one run-through on the landing's inward normal, between the two blades: `critical` is one flag for the body and does not say which blade.",
    "Up close: the opener is on the rim, the two blades end on it, the stars stand out along the normal. Nothing overlaps the far side.",
  ],
});

// 5 Critical Strike --------------------------------------------------------------------
rows.push({
  name: "Critical Strike: B's dual; both blades crit for certain, so the run-through forks; the glint on `energy`",
  beats: [
    blowScene("dual", {
      crit: true,
      fork: true,
      air: D.glint(ME, FOE) + float(FOE, "-58 -58", CRIT_FLOAT) + float(ME, "+3 +3", FLOAT_ENERGY),
    }),
    blowScene("dual", {
      crit: true,
      count: 1,
      air: D.glint(ME, FOE) + float(ME, "+3", FLOAT_ENERGY),
    }),
    blowClose("dual", { crit: true, fork: true }),
    blowZoom([
      ["dual", { crit: true, fork: true }, "Critical Strike"],
      ["dual", { crit: true }, "a dual that crit"],
      ["dual", {}, "a dual"],
    ]),
  ],
  captions: [
    '`criticalWhen: "always"`: with `damage` 2 both blows landed and both crit, so the run-through FORKS, one sliver on each blade\'s own line. The only attack that may: elsewhere the frame cannot say both.',
    "One blade landed (`damage` 1, the other blocked or missed): one star and one sliver, on the normal, as any dual's critical.",
    "Up close: the blades cross at the landing and leave on the lines they came in on, so the two slivers part past the foe by geometry alone. Nothing is added to the near side.",
    "At game zoom: two dark points behind the foe, one, none. The skill's certainty is the fork, seen every time it lands whole.",
  ],
});

// 6 Shattering Assault -----------------------------------------------------------------
rows.push({
  name: "Shattering Assault (elite): B's dual with A's gold hairline; the strips are the renderer's motes",
  beats: [
    blowScene("dual", { elite: true }),
    blowScene("dual", { elite: true, foe: { ring: true }, air: stripMotes(FOE, 2) }),
    blowScene("dual", { elite: true, crit: true, foe: { ring: true }, air: stripMotes(FOE, 1) }),
    blowClose("dual", { elite: true }),
  ],
  captions: [
    "The land: B's dual, the first elite one, so both blades carry A's hairline along the back. B kept the switch in its vocab for this board and for F.",
    "`removedEnchantments` 2: the renderer's motes leave the foe, two strips' worth. Nothing of ours on top: a cut of our own would say a second time what the motes and the bar say.",
    "One strip and a critical: the run-through on the normal. The three reads are in three places: hairline on the blades, motes round the body, sliver behind it.",
    "Up close: the hairline is a hair and never alone; the two blades are the read. That it cannot be blocked has no tell (Paragon B's rule): a blow that lands looks the same either way.",
  ],
});

// 7 Palm Strike ------------------------------------------------------------------------
rows.push({
  name: "Palm Strike (elite): the open hand held through the cast, then laid on C's bolt with the hairline; no blade",
  beats: [
    scene({
      actors: [assassin(ME, FOE, "off", ""), foe(FOE)],
      air: D.palmHeld(ME, FOE, 0.8) + castBar(ME, 0.6),
    }),
    blowScene("palm", { foe: { over: D.crippleDust(FOE, [1, 0]) }, air: float(FOE, "-54") }),
    closeUp((c, t, V) => V.palmStrike(c, t), "none"),
    zoomRow(
      [
        (c, t) => D1.palmHeld(c, t, 1),
        (c, t) => D1.palmStrike(c, t),
        (c, t) => D1.dualLand(c, t, { count: 2 }),
      ],
      ["the cast", "the land", "the dual after it"],
      ["off", "none", "both"],
    ),
  ],
  captions: [
    "The 0.75 s cast, the board's only one: the off hand lets its dagger go and opens, fingers up, as the bar fills. The dagger at rest in that hand is left out of the study's figure. The bar is the renderer's.",
    "The land: a hit with `damage` > 0 on the touched foe. C's bolt, since the touch counts as an off-hand with no lead, the open hand over it, three blur strokes behind the hand. No thrust and no blade's shadow: no blade went in. The Crippled dust is the renderer's.",
    "Up close: the hand is A's charcoal with A's edge round it, the bolt's two ends out either side, the gold hairline along them. The rim is uncut.",
    "At game zoom: the palm, the bolt under it, then a dual. The bolt is there because a dual may follow; that is the read a dagger player wants, and the hand on it says how it got there.",
  ],
});

// 8 Critical Eye -----------------------------------------------------------------------
rows.push({
  name: "Critical Eye: C's eye worn 30 s on her lower left rim; still; no beat when a critical pays",
  beats: [
    scene({ actors: [assassin(ME, FOE, "none", "", { over: D.wornEye(ME) }), foe(FOE)] }),
    blowScene("lead", {
      crit: true,
      me: { over: D.wornEye(ME) },
      air: float(ME, "+1", FLOAT_ENERGY),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "none", "", { band: true, ring: true, over: D.wornEye(ME) }),
        foe(FOE),
      ],
    }),
    closeUp(() => "", "none", {}, { over: D26.wornEye([64, 134]) }),
  ],
  captions: [
    'Worn: `onBody` on the `critical-eye` status. One eye at a fixed place, 0.65 rad left of the bottom of the rim, C\'s "mine" end: down-screen. It has no category ring, being a `skill-effect`, so this mark is all that says it is up.',
    "She crits: the eye does not change. No event names Critical Eye, `OnBodyFrame` has no field for a critical its bearer lands, and the run-through and the float already say it. A wink would need a client guess.",
    "With an enchantment ring at r+3.25 and a stance band at r+5 the eye sits over both, dark-backed, so neither line runs through it.",
    "Up close: iron, charcoal, a lit ring and a lit slit. Drawn over the hands, so a dagger at rest in that quarter passes under it. Clear of the block kit's three places and of the cast bar under the body.",
  ],
});

// 9 Alternatives rejected ----------------------------------------------------------------
rows.push({
  name: "Alternatives for the critical, each drawn once and rejected",
  beats: [
    blowScene("dual", { air: D.critFlash(ME, FOE) + D.farStar(ME, FOE) }),
    scene({
      ground: D.runThrough(ME, FOE, { kind: "main" }),
      actors: [assassin(ME, FOE, "main", ""), foe(FOE)],
      air: D.lead(ME, FOE) + D.critFlash(ME, FOE) + D.bolt(FOE, ME),
    }),
    blowScene("lead", { air: D.critFlash(ME, FOE) + D.glint(FOE, ME) }),
    scene({
      actors: [assassin(ME, FOE, "none", ""), foe(FOE)],
      air:
        D.palm(add(D.landing(FOE, ME).p, dir(FOE, ME), S)) +
        ctext(PW / 2, 24, "the palm with no bolt", 8),
    }),
  ],
  captions: [
    "A star on the far rim: a third gold star on a dual that has two and a flash. Gold is the Warrior's and the renderer's; the count of stars already means blows landed.",
    "A latch across the notch on a critical: it is A's answer, and would tell a dagger player that step two is done when it is not.",
    "A second glint, on the foe: the glint is Energy at the hand that got it. On the foe it says the foe gained some.",
    "Palm Strike without the bolt: a hand on a body, and nothing to say that a dual may follow. Reserved for the palms that leave no chain mark, if any board has one.",
  ],
});

// 10 Reads apart ---------------------------------------------------------------------------
rows.push({
  name: "Reads apart: a dual with and without the cut; A's own shadow; the Warrior's hammer; the two eyes",
  beats: [
    blowZoom([
      ["dual", {}, "two stars"],
      ["dual", { crit: true }, "two stars, a critical"],
      ["dual", { crit: true, fork: true }, "Critical Strike"],
    ]),
    scene({
      ground: D.runThrough(ME, FOE),
      actors: [assassin(ME, FOE, "main", ""), foe(FOE)],
      air:
        blowAir("stab", { crit: true }) +
        ctext(PW / 2, 206, "the blade's shadow near, the run-through far", 8),
    }),
    scene({
      actors: [{ x: ME[0], y: ME[1], team: C.friend }, foe(FOE)],
      air: D.smash(ME, FOE),
    }),
    closeUp(
      (c, t, V) => V.outOfOrder(c, t, { eye: "enchantment" }),
      "off",
      {},
      { over: D26.wornEye([64, 134]) },
    ),
  ],
  captions: [
    "On a dual that already has two stars the cut is not in the stars: it is on the other side of the foe, in the other colour. Three states, told apart by the floor behind the body.",
    "Against A's own shadow: the blade's shadow lies between the bodies, wide at her and narrow at the foe; the run-through lies past the foe, wide at the foe and narrow away. They never touch: the body is between them.",
    "Against the Warrior's heavy blows: the hammer and its print are on the near side, broad and lit. D's mark is dark, thin and behind. Neither uses the other's place.",
    "The two eyes: C's, 2.8 u on a bolt's end, one still at a landing; Critical Eye's, 4.8 u with a slit, worn on her rim for 30 s. Different body, different size.",
  ],
});

// 11 The stack --------------------------------------------------------------------------
const W1 = /** @type {Pt} */ ([48, 146]);
const T0 = /** @type {Pt} */ ([124, 128]);
rows.push({
  name: "The stack: a whole chain in 1.5 s; two Assassins; a foe up the screen and one due south",
  beats: [
    scene({
      ground:
        faded(D.runThrough(ME, FOE, { kind: "main" }), 0.35) +
        D.runThrough(ME, FOE, { kind: "fork" }),
      actors: [assassin(ME, FOE, "both", "", { over: D.wornEye(ME) }), foe(FOE)],
      air:
        faded(D.lead(ME, FOE), 0.25) +
        faded(answer(ME, FOE), 0.45) +
        blowAir("dual", { crit: true, fork: true }),
    }),
    scene({
      ground: D.runThrough(W1, T0, { others: [ME2] }) + D.runThrough(ME2, T0, { others: [W1] }),
      actors: [assassin(W1, T0, "main", ""), assassin(ME2, T0, "main", ""), foe(T0)],
      air:
        blowAir("lead", { crit: true, others: [ME2] }, W1, T0) +
        blowAir("stab", { crit: true, others: [W1] }, ME2, T0),
    }),
    scene({
      actors: [assassin(ME_S, FOE_NE, "none", ""), foe(FOE_NE)],
      air: D.palmStrike(ME_S, FOE_NE) + bands(ME_S) + bands(FOE_NE),
    }),
    scene({
      ground: D.runThrough(FOE_N, ME_S),
      actors: [assassin(FOE_N, ME_S, "main", "", { bar: false }), foe(ME_S, { bar: false })],
      air: blowAir("lead", { crit: true }, FOE_N, ME_S) + bands(FOE_N) + bands(ME_S),
    }),
  ],
  captions: [
    "The whole chain on one foe: a lead that crit (faded, its sliver going), an answer, Critical Strike at full. One landing, so the near side stacks as A's and B's boards showed; behind the foe the newest slivers are on top and the old one is on its way out.",
    "Two Assassins, both crit: each sliver lies on its own Assassin's far side of the foe, so it also says who. Neither enters the other's bar band: the bands count as A's `others`.",
    "The foe up the screen, partly behind her bar band: Palm Strike's hand slides out of the band, down or aside, 4 u at most, and stays on the bolt. A foe within 18° of due north has no clear landing at all, and nothing of ours is drawn (A's rule).",
    "The foe due south: the blade lies level under his bar band. It comes in from the right, and the sliver leaves on the left, whole, on the blade's line.",
  ],
});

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
  "the rider, or the other case",
  "the case left, or the stack",
  "at game zoom, or up close",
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
/** The kit on a floor: a critical dual with the worn eye at the top, Palm Strike below. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([48, 70]);
  const b = /** @type {Pt} */ ([124, 54]);
  const c = /** @type {Pt} */ ([70, 176]);
  const d = /** @type {Pt} */ ([146, 158]);
  return scene({
    ground: D.runThrough(a, b, { kind: "fork" }),
    actors: [
      assassin(a, b, "both", "", { bar: false, over: D.wornEye(a) }),
      foe(b, { bar: false }),
      assassin(c, d, "none", "", { bar: false }),
      foe(d, { bar: false }),
    ],
    air: blowAir("dual", { crit: true }, a, b) + D.palmStrike(c, d),
  });
};
extraRow(rows.length, "Floors: the fork, the worn eye and the palm on the four shipped floors", [
  [
    kitOn(),
    `${HEAVENLY.fill} heavenly ground, the lightest floor: the slivers are the darkest thing on it and need no rim; the glove reads by its own dark.`,
    HEAVENLY,
  ],
  [
    kitOn(),
    `${WET_SAND.fill} wet sand: the charcoal holds by its dark, the rim by its light. The worn eye is lit steel on a dark back and owes the floor nothing.`,
    WET_SAND,
  ],
  [
    kitOn(),
    `${TRAIN.fill} Training Ground grass: the family's risk floor. The sliver is a little darker than the grass; its 0.6 u rim carries it, a third heavier than the blade shadow's, because nothing else marks the place.`,
    TRAIN,
  ],
  [
    kitOn(),
    `${HALL.fill} the hall, the darkest floor. The charcoal is within a step of the floor; the rim is the mark here, two lit points behind the foe. The glove's edge does the same for the hand.`,
    HALL,
  ],
]);
extraRow(rows.length + 1, "Reduced motion: one frame held 300 ms, no travel of ours, no shake", [
  [
    blowScene("lead", { crit: true }),
    "The run-through, held: whole at once, no growth outward, gone with the strike's fade. In full motion it grows from r+1 to r+8 over the first 80 ms and is a still from there.",
    STUDY,
  ],
  [
    blowScene("dual", { crit: true, fork: true }),
    "The fork, held: both slivers whole at once. The flash keeps the shipped daggers' rule.",
    STUDY,
  ],
  [
    scene({
      actors: [assassin(ME, FOE, "off", ""), foe(FOE)],
      air: D.palmHeld(ME, FOE, 1) + castBar(ME, 0.6),
    }),
    "Palm Strike's cast, held: the hand open from the first frame, not opening. The land is a still already.",
    STUDY,
  ],
  [
    scene({ actors: [assassin(ME, FOE, "none", "", { over: D.wornEye(ME) }), foe(FOE)] }),
    "Critical Eye, held: the same as in full motion. It has none.",
    STUDY,
  ],
]);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Assassin slice, board D: Critical Strikes, the crit attacks and the touches. A critical runs through the foe",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. D1: rows 1-6; D2: rows 7-8. Pose, star, rings, halo, condition cues, motes, floats, bars: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} (the blade's line, the sliver's rim, the glove's edge, the eye's ring) · iron ${STEEL.iron} · motion ${STEEL.motion} · shadow ${SHADOW.cast} · gold ${STEEL.gold} (the stars) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's lead, thrust, shadow, landing, glint, hairline · B's dual and second star · C's bolt and eye · E's crit flash · D's opener · the renderer's halo, brass ring, stain, drop, dust, motes`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `run-through r+1 to r+8 on the blade's line, a dual's on the normal, forked for Critical Strike · palm 5.8 u, off hand · worn eye 4.8 u, 0.65 rad left of the bottom · band over r+8`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-crits-study", svg, W);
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
