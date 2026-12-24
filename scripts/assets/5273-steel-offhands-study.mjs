// Study board for #5273, Assassin slice, Dagger Mastery board C: the
// off-hands out of order. The seven Dagger Mastery off-hands whose
// `chain.follows` is not "lead": Falling Spider, Falling Lotus Strike, Black
// Spider Strike, Golden Phoenix Strike, Repeating Strike, Moebius Strike and
// Golden Skull Strike. Nothing here is in the game yet; the board stacks on
// boards A and B (`steel-dagger-vocab.mjs`, `steel-dual-vocab.mjs`) and adds
// only what an off-hand without a lead needs (`steel-offhand-vocab.mjs`).
//
// The one idea: STEP TWO WITHOUT STEP ONE. A's answer is a latch laid across
// the notch a lead cut. These seven land with no lead before them: the foe
// was down, the foe was hexed, she was enchanted, or her last step was a dual
// or an off-hand. The hit proves the condition (the server refuses it
// otherwise), so the land is A's latch on an UNCUT rim, the bolt: the same
// first read as an answer, so B's dual follows it; up close, nothing was
// opened first. One eye on the bolt says what let it in; a foe already down
// takes the stoop instead.
//
// Rows: 0 the family; 1-7 the seven; 8 the alternatives rejected; 9 reads
// apart; 10 the stack; 11 floors; 12 reduced motion.
//
// `node scripts/assets/5273-steel-offhands-study.mjs` writes
// docs/art/5273-steel-offhands-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelOffhandVocab } from "./steel-offhand-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelOffhandVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelOffhandVocab(S);
const D26 = steelOffhandVocab(2.6); // the close-ups
const D1 = steelOffhandVocab(1); // game zoom
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The Arcane family's violet, the hex halo's own and the eye's rejected colour. */
const ARCANE_VIOLET = "#b35fe0";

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
  const V = steelOffhandVocab(Z);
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
/** The foe a step on, for Repeating Strike's run while it moves. */
const FOE_ON = /** @type {Pt} */ ([154, 118]);
/** A second Assassin on the same foe, 39 u off to its north-east. */
const ME2 = /** @type {Pt} */ ([181, 60]);
/** Golden Phoenix's cluster, A's Jungle cluster: two neighbours 44 u from the foe at ±28°. */
const ME_J = /** @type {Pt} */ ([44, 150]);
const FOE_J = /** @type {Pt} */ ([120, 132]);
const N1 = /** @type {Pt} */ ([198, 91]);
const N2 = /** @type {Pt} */ ([198, 173]);
/** The foe due north of the Assassin, and the Assassin due north of the foe. */
const ME_S = /** @type {Pt} */ ([125, 190]);
const FOE_N = /** @type {Pt} */ ([125, 112]);
/** The same pair twice in one panel: the foe standing, left, and lying, right. */
const ME_SL = /** @type {Pt} */ ([68, 190]);
const FOE_NL = /** @type {Pt} */ ([68, 112]);
const ME_SR = /** @type {Pt} */ ([182, 190]);
const FOE_NR = /** @type {Pt} */ ([182, 112]);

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
/** A foe's spell cast the Daze cut short: its bar stopped, dimmed (the renderer's). @param {Pt} t */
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

/** A's lead, for the reads apart and the stack. @param {Pt} c @param {Pt} t */
const lead = (c, t, /** @type {{ others?: Pt[] }} */ o = {}, V = D) => {
  const L = V.landing(t, c, "main", o.others ?? []);
  return V.thrust(c, t, "main", { ...o, land: L }) + V.opening(t, c, { ...o, land: L });
};
/** A's answer, the in-order off-hand. @param {Pt} c @param {Pt} t */
const answer = (c, t, /** @type {{ others?: Pt[] }} */ o = {}, V = D) => {
  const L = V.landing(t, c, "off", o.others ?? []);
  return V.thrust(c, t, "off", { ...o, land: L }) + V.answer(t, c, { ...o, land: L });
};
/** The pair with the bolt landed on a standing foe. */
const boltScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, eye?: "hex" | "enchantment", elite?: boolean, k?: number }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [assassin(ME, FOE, "off", "", o.me), foe(FOE, o.foe)],
    air: D.outOfOrder(ME, FOE, { eye: o.eye, elite: o.elite, k: o.k }) + (o.air ?? ""),
  });
/** The pair with the foe down and the stoop landed: the renderer's lying pose, no slam (nothing here knocks down). */
const stoopScene = (
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string, ground?: string, k?: number }} */ o = {},
) =>
  scene({
    ground: o.ground,
    actors: [assassin(ME, FOE, "off", "", o.me), foe(FOE, { down: true, ...o.foe })],
    air: D.stoop(ME, FOE, { k: o.k }) + (o.air ?? ""),
  });
/** The miss: the renderer's orange arc and its word, nothing of ours. */
const missScene = (
  word = "Miss",
  /** @type {{ foe?: Partial<Actor>, me?: Partial<Actor>, air?: string }} */ o = {},
) =>
  scene({
    actors: [assassin(ME, FOE, "none", "", o.me), foe(FOE, o.foe)],
    air: D.skillArc(ME, FOE) + float(FOE, word) + (o.air ?? ""),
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
// Over 360 facings at 39 u: the off-hand landing clears a band or not (A's rule, the
// same point as the answer's), on how many a bolt's end is cut at one; and, counted on
// every facing since the stoop has its own landing, on how many the stoop's landing
// slides toward her to clear a band, by how much at most, and on how many it cannot.
const MEASURE = (() => {
  let blocked = 0;
  let boltIn = 0;
  let stoopSlid = 0;
  let slideMax = 0;
  let stoopBlocked = 0;
  const c = /** @type {Pt} */ ([200, 200]);
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180;
    const t = /** @type {Pt} */ ([c[0] + 39 * S * Math.cos(a), c[1] + 39 * S * Math.sin(a)]);
    const L = D.landing(t, c, "off");
    if (!L.clear) blocked++;
    else {
      const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
      const side = D.rot(out, Math.PI / 2);
      const mouth = add(L.p, out, 3 * S);
      const ends = [add(mouth, side, D.LATCH * S), add(mouth, side, -D.LATCH * S)];
      if (ends.some((e) => D.cutAtBand(e, mouth, [c, t]) !== e)) boltIn++;
    }
    const F = D.fallenLanding(t, c);
    if (!F.clear) stoopBlocked++;
    else if (F.slid > 0) {
      stoopSlid++;
      slideMax = Math.max(slideMax, F.slid);
    }
  }
  return { blocked, boltIn, stoopSlid, slideMax, stoopBlocked };
})();
console.log(
  `band measurements, 360 facings at 39 u: off-hand landing blocked on ${String(MEASURE.blocked)} (${f((MEASURE.blocked / 360) * 100)}%); bolt cut at a band on ${String(MEASURE.boltIn)}; stoop's landing slides on ${String(MEASURE.stoopSlid)}, by ${f(MEASURE.slideMax)} u at most, blocked on ${String(MEASURE.stoopBlocked)}`,
);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Family language: the bolt, an off-hand's latch on an uncut rim; the eye for what let it in; the stoop on a foe already down",
  beats: [
    boltScene({ eye: "hex", foe: { over: D.hexHalo(FOE) } }),
    closeUp((c, t, V) => answer(c, t, {}, V)) +
      ctext(PW / 2, 206, "A's answer: the notch under the latch", 8),
    closeUp((c, t, V) => V.outOfOrder(c, t, { eye: "hex" }), "off", {
      over: D26.hexHalo([166, 112]),
    }) + ctext(PW / 2, 206, "the bolt: the same latch, the rim whole, the eye", 8),
    zoomRow(
      [
        (c, t) => answer(c, t, {}, D1),
        (c, t) => D1.outOfOrder(c, t, { eye: "hex" }),
        (c, t) => D1.dualLand(c, t, { count: 2 }),
      ],
      ["A's answer", "the bolt", "B's dual, after either"],
      ["off", "off", "both"],
      118,
      [{}, {}, {}],
      [{}, { over: D1.hexHalo([32 + 74 + 38, 109]) }, {}],
    ),
  ],
  captions: [
    "The out-of-order land, Black Spider Strike on a hexed foe: the off-hand THRUST from A's `offHand` with its shadow, then THE BOLT, A's latch 8.4 u laid level across the landing with no notch under it: no lead cut one. THE EYE at its up-screen end says the foe's hex let it in; the halo above the head is the renderer's. One still, 400 ms, then B's fade.",
    "A's answer up close: the charcoal notch the lead cut, redrawn, and the latch across its mouth. The latch is the off-hand's first read at body scale; the notch, 5 px at game zoom, is the second. C keeps the first read and drops the second.",
    "The bolt up close: the same latch, the rim whole under it, the eye on the end nearest the halo. Iron and A's edge, no new colour. Up close the difference is plain; at game zoom the two read the same, so B's dual follows a bolt as it follows an answer.",
    "At game zoom, 1 px/u: A's answer, the bolt, and B's dual after either. The latch is the read on both; the eye is a dot. The dual draws nothing of the mark it followed (B § For the renderer), so a C → B pair reads as a chain by sequence at one landing, the same point for all three.",
  ],
});

// 1 Falling Spider ---------------------------------------------------------------------
rows.push({
  name: "Falling Spider: the stoop on a foe already down, and the venoms' smear; standing, it misses as the renderer says",
  beats: [
    stoopScene(),
    stoopScene({ air: D.poisonSmear(FOE, ME, 0.7) }),
    missScene("Miss"),
    closeUp((c, t, V) => V.stoop(c, t) + V.poisonSmear(t, c, 0.7), "off", { down: true }),
  ],
  captions: [
    "The land: a targeted hit, `damage` > 0, on a foe the renderer already draws lying (`knockdownRemaining`). THE STOOP: the landing moves to the lying pose's near side, F's `downAt`, 5 u under the centre and 9 u toward her; A's thrust comes down to it; the bolt lies flat on the body, level on the screen. No eye: the pose is the accent. No slam: nothing here knocks down.",
    "The rider: `applied` holds `poison`, so the venoms' smear runs from the entry over its 500 ms, as any Poison on a blow. Green on the foe is this skill's second read; the bolt on a lying body is the first.",
    "The case left: on a standing foe the server misses it out of sequence (`attack-missed`, `reason: \"out-of-sequence\"`), Energy spent, recharged at once. Nothing of ours (A's decision 3): the renderer's arc, its word and the log carry it.",
    "Up close at 2.6x: the thrust steeper and shorter in travel than A's, its hilt still outside her rim; the bolt across the lying body's near side; the smear from the entry. The landing is 30 u from her, under the foe's band always; with the foe due north of her it sits on her r+8 line and slides toward her until the bolt clears it (row 10).",
  ],
});

// 2 Falling Lotus Strike ---------------------------------------------------------------
rows.push({
  name: "Falling Lotus Strike: the same stoop, the payoffs' return at her grip on `energy`; Spider and Lotus apart by rider alone",
  beats: [
    stoopScene(),
    stoopScene({ air: D.energyReturn(ME, FOE, 1) + float(ME, "+10", FLOAT_ENERGY) }),
    zoomRow(
      [
        (c, t) => D1.stoop(c, t) + D1.poisonSmear(t, c, 0.7),
        (c, t) => D1.stoop(c, t) + D1.energyReturn(c, t, 1),
        (c, t) => D1.stoop(c, t),
      ],
      ["Falling Spider", "Falling Lotus", "either, before its rider"],
      ["off", "off", "off"],
      118,
      [{}, {}, {}],
      [{ down: true }, { down: true }, { down: true }],
    ),
    closeUp((c, t, V) => V.stoop(c, t) + V.energyReturn(c, t, 1), "off", { down: true }),
  ],
  captions: [
    "The land: the same hit on the same lying foe, `requires: target-knocked-down` passed on the server, so the stoop is identical to Falling Spider's, bolt and all. The +31 is an amount: no tell.",
    "The rider: `ImpactFrame.energy` is set (an `energy-gain` event on her), so the payoffs' return: the blue star at the off hand's grip and two motes drawn in along the blade's line. The amount is the float's.",
    "Apart at game zoom: the two stoops are one shape; Spider puts green on the foe, Lotus puts blue on her. Different body, different colour, one glance. Before the rider lands (the smear's and the return's first 100 ms) they are the same strike, and the bar names it.",
    "Up close: the return sits at the hand the thrust came from, inside her r+1, the motes between hand and landing; nothing of it on the foe. The stoop is unchanged.",
  ],
});

// 3 Black Spider Strike ----------------------------------------------------------------
rows.push({
  name: "Black Spider Strike: the bolt with the hex's eye under the renderer's halo, the venoms' smear; unhexed, it misses",
  beats: [
    boltScene({ eye: "hex", foe: { over: D.hexHalo(FOE) } }),
    boltScene({ eye: "hex", foe: { over: D.hexHalo(FOE) }, air: D.poisonSmear(FOE, ME, 0.7) }),
    missScene("Miss"),
    zoomRow(
      [
        (c, t) => D1.outOfOrder(c, t, { eye: "hex" }) + D1.poisonSmear(t, c, 0.7),
        (c, t) => D1.outOfOrder(c, t, { eye: "hex" }),
        (c, t) => D1.skillArc(c, t),
      ],
      ["hexed: bolt, eye, smear", "hexed, before the smear", "unhexed: the miss"],
      ["off", "off", "none"],
      118,
      [{}, {}, {}],
      [{ over: D1.hexHalo([70, 109]) }, { over: D1.hexHalo([144, 109]) }, {}],
    ),
  ],
  captions: [
    "The land: a targeted hit, `damage` > 0, on a foe whose hex let the off-hand in (`requires: target-has hex`, passed on the server). The thrust, the bolt, and THE EYE at the bolt's up-screen end, the end nearest the halo: an iron ring 2.8 u across with A's lit line. The halo is the renderer's and was there before the hit.",
    "The rider: `applied` holds `poison`, the venoms' smear from the entry. Black Spider against Falling Spider: both green on the foe, but one foe stands under a halo with the eye on the bolt, the other lies under a flat bolt with no eye.",
    "The case left: no hex, the server misses it out of sequence. Nothing of ours. The hex is on the foe's status list in the snapshot, not on the message; the renderer draws its halo whether or not we strike.",
    "At game zoom: the eye is one dot at the latch's upper end, the second read; the halo and the latch are the first. The third pair is the miss: arc and word, the renderer's.",
  ],
});

// 4 Golden Phoenix Strike -------------------------------------------------------------
rows.push({
  name: "Golden Phoenix Strike: the bolt with her enchantment's eye, and A's spokes to every adjacent foe; unenchanted, it misses",
  beats: [
    boltScene({ eye: "enchantment", me: { ring: true } }),
    scene({
      ground: D.spokes(FOE_J, [N1, N2]),
      actors: [assassin(ME_J, FOE_J, "off", "", { ring: true }), foe(FOE_J), foe(N1), foe(N2)],
      air:
        D.outOfOrder(ME_J, FOE_J, { eye: "enchantment", others: [N1, N2] }) +
        D.splashBite(FOE_J, N1) +
        D.splashBite(FOE_J, N2),
    }),
    missScene("Miss"),
    closeUp((c, t, V) => V.outOfOrder(c, t, { eye: "enchantment" }), "off", {}, { ring: true }),
  ],
  captions: [
    "The land: a targeted hit, `damage` > 0, while she wears an enchantment (`requires: caster-has enchantment`, passed). The thrust, the bolt, and the eye at the bolt's DOWN-screen end, toward the brass ring at her feet: her own state let it in. The ring is the renderer's.",
    "The splash: each adjacent foe is a further hit in `hits`, not `targeted`, so A's spokes run from the foe's feet to each, ground art, with A's small star where each arrives, exactly Jungle Strike's. The eye stays on the bolt; the neighbours take no latch: they were not struck by the off-hand.",
    "The case left: unenchanted, it misses out of sequence, no damage, no splash, no mark. The renderer's arc and word. Whether she is enchanted is her own state; the hit is the only proof we read.",
    'Up close: the eye on the lower end, the ring under her, the latch across the whole rim. The eye\'s two positions are the whole difference between "the foe\'s state" and "mine": up toward the halo, down toward the ring.',
  ],
});

// 5 Repeating Strike -------------------------------------------------------------------
rows.push({
  name: "Repeating Strike: the bolt after any off-hand, at 0 s; a run is one bolt at one landing; the miss is the renderer's word and 15 s on her bar",
  beats: [
    boltScene(),
    boltScene({
      air: ctext(PW / 2, 24, "hits at 0, 0.5 and 1.0 s: one landing, one bolt, restarted", 8),
    }),
    scene({
      actors: [assassin(ME, FOE_ON, "off", ""), foe(FOE_ON)],
      air: faded(D.bolt(FOE, ME), 0.4) + D.outOfOrder(ME, FOE_ON),
    }),
    missScene("Miss", {
      air: note(
        12,
        24,
        "her bar: Repeating Strike 15 s (`recharge-lengthened`, `ImpactFrame.lengthened`)",
      ),
    }),
  ],
  captions: [
    "The land: a targeted hit, `damage` > 0, after an off-hand of hers on this foe (`follows: \"off-hand\"`: A's answer, any of this board's, or itself). The thrust and the bolt, nothing more: no eye, because no state of either body let it in, the chain did. The rhythm skill: 0 s recharge, so it runs as fast as she attacks.",
    "The run: a hit every 0.5 s at the fastest. Each bolt lives 400 ms and fades 300 ms; the landing is the same point each time (A's rule from the two bodies), so the new bolt is drawn over the old and restarts the still. CAP: one bolt and one thrust per foe, the newest; the blur restarts; nothing accumulates.",
    "The run while the foe steps: the landing moves with the bodies, the old bolt fades where it was (0.4 here, 200 ms in) and the new one stands at the new point. At most two visible, never longer than the fade. Two bolts 10 u apart read as the run, not as two marks.",
    "The miss, the one a player plays around: a block or a dodge puts it on 15 s. On the foe nothing of ours (A's decision 3): the arc and the word. The 15 s reaches the client as `recharge-lengthened` on her, `ImpactFrame.lengthened`, and her bar shows it; no mark of ours on either body. Cut, not a gap: the bar is the tell.",
  ],
});

// 6 Moebius Strike (elite) -------------------------------------------------------------
rows.push({
  name: "Moebius Strike (elite): the bolt with the hairline after B's dual; the loop closes, a dual may follow again; the recharge has no event",
  beats: [
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
      air: D.dualLand(ME, FOE, { count: 2 }),
    }),
    boltScene({
      elite: true,
      air: "",
    }),
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE, { health: 0.4 })],
      air:
        faded(D.bolt(FOE, ME, { elite: true }), 0.35) +
        D.dualLand(ME, FOE, { count: 2 }) +
        note(12, 24, "her bar: every other attack skill ready (`recharge-others`: no event)"),
    }),
    zoomRow(
      [
        (c, t) => D1.dualLand(c, t, { count: 2 }),
        (c, t) => D1.outOfOrder(c, t, { elite: true }),
        (c, t) => D1.dualLand(c, t, { count: 2 }),
      ],
      ["the dual", "Moebius: bolt, gold", "the dual again"],
      ["both", "off", "both"],
    ),
  ],
  captions: [
    "Before it: B's dual on the foe (`follows: \"dual\"`), both thrusts, the stars by count, no notch and no latch. The dual leaves nothing to latch, so Moebius's land is the bolt, not A's answer: the rim is uncut.",
    "The land: a targeted hit, `damage` > 0. The thrust and the bolt with THE ELITE HAIRLINE, A's gold along the blade's back and 1.1 u out along the latch, as Temple Strike's. No eye: the chain let it in, not a state. It is both an answer and a new opening, and needs nothing more for that: every off-hand lets a dual follow.",
    "The loop: the dual again, over the bolt's fade, at the same landing. The 50 % test and the recharge of her other attack skills push no event (`recharge-others`, `effects.ts`), so nothing of ours says it fired: her bar does, to her. Cut, named in § For the renderer.",
    "At game zoom: dual, Moebius, dual. The gold hairline is the one thing that says Moebius rather than Repeating Strike at this size, and it is never the only read: the bar names the skill.",
  ],
});

// 7 Golden Skull Strike (elite) ----------------------------------------------------------
rows.push({
  name: "Golden Skull Strike (elite): the bolt with the hairline; her enchantment's eye exactly when `applied` holds `dazed`; the Daze is the renderer's cue",
  beats: [
    boltScene({ elite: true, eye: "enchantment", me: { ring: true }, air: D.dazed(FOE) }),
    boltScene({ elite: true }),
    boltScene({
      elite: true,
      eye: "enchantment",
      me: { ring: true },
      air: D.dazed(FOE) + cutCast(FOE) + float(FOE, "Interrupted"),
    }),
    zoomRow(
      [
        (c, t) => D1.outOfOrder(c, t, { elite: true, eye: "enchantment" }) + D1.dazed(t),
        (c, t) => D1.outOfOrder(c, t, { elite: true }),
        (c, t) => D1.outOfOrder(c, t, { elite: true }) + D1.dazed(t),
      ],
      ["enchanted: eye, Dazed", "unenchanted: bolt alone", "Temple Strike (A)"],
      ["off", "off", "off"],
      118,
      [{ ring: true }, {}, {}],
    ),
  ],
  captions: [
    "The land, enchanted: a targeted hit, `damage` > 0, `applied` holds `dazed`. The thrust and the bolt with the elite hairline, and the eye at the down-screen end: her enchantment let the Daze through. The Daze itself is the renderer's cue, as A decided for Temple Strike; no stars of ours. No bonus damage: the bolt is the whole strike.",
    "The land, unenchanted: it hits all the same (`follows: undefined`, no `requires`), 10 Energy spent, `applied` empty. The bolt with the hairline and no eye: nothing let anything in, and the frame says so by what it lacks. The eye keys on `applied`, never on her status list.",
    "On a casting foe: the Daze lands as the renderer's cue and the renderer's cut cast bar and word; ours is unchanged. Nothing of ours reads the foe's cast: the cue does that.",
    "At game zoom: the enchanted land, the unenchanted one, and A's Temple Strike beside them. Skull and Temple share the hairline and the Daze; they differ by the notch under Temple's latch (a lead cut it) and by the eye on Skull's (nothing cut; her ring let it in).",
  ],
});

// 8 The alternatives, drawn once and rejected -------------------------------------------
rows.push({
  name: "The land's alternatives, drawn once: the broken latch, A's answer as it stands, a coloured eye; and the bolt as chosen",
  beats: [
    closeUp((c, t, V) => V.thrust(c, t, "off") + V.brokenLatch(t, c)),
    closeUp((c, t, V) => answer(c, t, {}, V)),
    closeUp((c, t, V) => {
      const L = V.landing(t, c, "off");
      const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
      const side = V.rot(out, Math.PI / 2);
      const mouth = add(L.p, out, V.u(3));
      const a = add(mouth, side, V.u(V.LATCH));
      const b = add(mouth, side, -V.u(V.LATCH));
      const hi = a[1] < b[1] ? a : b;
      const lo = hi === a ? b : a;
      return (
        V.outOfOrder(c, t) +
        `<circle cx="${f(hi[0])}" cy="${f(hi[1])}" r="${f(V.u(V.EYE))}" fill="none" stroke="${ARCANE_VIOLET}" stroke-width="${f(V.u(1.1))}"/>` +
        `<circle cx="${f(lo[0])}" cy="${f(lo[1])}" r="${f(V.u(V.EYE))}" fill="none" stroke="${STEEL.enchantBrass}" stroke-width="${f(V.u(1.1))}"/>`
      );
    }),
    closeUp((c, t, V) => V.outOfOrder(c, t, { eye: "hex" }), "off", {
      over: D26.hexHalo([166, 112]),
    }),
  ],
  captions: [
    'REJECTED: the broken latch, the half toward the missing lead gone. It says "entered mid-chain" up close, but a half latch is a 4 u stroke that reads as the blur at game zoom, and a broken thing reads as a failed thing: the renderer\'s miss word is the failure read, and a landed hit must not share it.',
    "REJECTED: A's answer as it stands, notch and all. The notch is a lead's cut, redrawn from the off-hand's own hit because that hit proves the lead (A's decision 1). Here nothing proves a lead; drawing the cut would claim one. The latch alone claims exactly what the hit proves: an off-hand landed.",
    "REJECTED: the eye in the condition's colour, the halo's violet for a hex and the ring's brass for an enchantment. Two new colours on a steel mark, the violet across the family line the shadow holds (not Dark's, not Arcane's), the brass a hair from the elite's gold. Position carries it instead: up or down.",
    "CHOSEN: the bolt, the latch on an uncut rim, the iron eye at the end nearest the state that let it in. Nothing new is mixed. At game zoom it is A's answer; up close it is step two with no step one.",
  ],
});

// 9 Reads apart ---------------------------------------------------------------------------
rows.push({
  name: "Reads apart: the bolt against A's answer, B's dual, I's twin pass, a stab; the stoop against the pounce and F's smash; the eyes and the hairline",
  beats: [
    zoomRow(
      [
        (c, t) => answer(c, t, {}, D1),
        (c, t) => D1.outOfOrder(c, t),
        (c, t) => D1.dualLand(c, t, { count: 2 }),
      ],
      ["A's answer", "the bolt", "B's dual"],
      ["off", "off", "both"],
    ),
    zoomRow(
      [(c, t) => D1.stoop(c, t), () => "", (c, t) => D1.smashFallen(c, t)],
      [
        "the stoop: foe already down",
        "a pounce: the ring, the fall's moment",
        "F's smash on the fallen",
      ],
      ["off", "none", "none"],
      118,
      [{}, {}, {}],
      [{ down: true }, { down: true }, { down: true }],
      [() => "", (c, t) => D1.knockRing(t, 0.5), () => ""],
    ),
    zoomRow(
      [
        (c, t) => D1.outOfOrder(c, t),
        (c, t) => D1.twinPass(c, t) + D1.twinBite(c, t),
        (c, t) => D1.skillArc(c, t) + D1.star(add(t, dir(t, c), 12), 2.6, STEEL.gold),
      ],
      ["the bolt", "I's twin pass", "a plain stab: arc, star"],
      ["off", "none", "none"],
    ),
    zoomRow(
      [
        (c, t) => D1.outOfOrder(c, t, { eye: "hex" }),
        (c, t) => D1.outOfOrder(c, t, { eye: "enchantment" }),
        (c, t) => D1.outOfOrder(c, t, { elite: true }),
      ],
      ["the hex's eye, up", "her enchantment's eye, down", "the elite hairline"],
      ["off", "off", "off"],
      118,
      [{}, { ring: true }, {}],
      [{ over: D1.hexHalo([70, 109]) }, {}, {}],
    ),
  ],
  captions: [
    "Against its own family: A's answer and the bolt share the latch and differ by the notch, the second read; B's dual has no latch at all, two blades and the stars. In order or out, an off-hand is the latch; a dual is never one.",
    "Against the other \"foe down\" families: a Ranger pounce's knock ring is the knockdown's own moment, dust widening under the body as it falls; F's smash on the fallen is the hammer's print on the lying pose. The stoop is neither: no ring, no print, a short dagger and a flat latch on a body that was already down.",
    "Against the Warrior and the plain strike: I's twin pass is two strokes of one sword crossing on the body, long and flat; a plain stab is the renderer's arc and star with nothing of ours. The bolt is a short thrust, a dark streak under it and a latch: the family's off-hand, as A set it.",
    "The two eyes and the hairline: up toward the halo, down toward the ring, and the gold line that says elite. At this size each is a dot or a hair, a second read; none is ever alone, the latch is always under it and the bar names the skill.",
  ],
});

// 10 The stack ----------------------------------------------------------------------------
rows.push({
  name: "The stack: the whole chain on one foe at one landing; two Assassins on one foe; the foe due north; the Assassin due north",
  beats: [
    scene({
      actors: [assassin(ME, FOE, "both", ""), foe(FOE)],
      air:
        faded(lead(ME, FOE), 0.25) +
        faded(D.outOfOrder(ME, FOE, { eye: "hex" }), 0.5) +
        D.dualLand(ME, FOE, { count: 2 }),
    }),
    scene({
      actors: [
        assassin(ME, FOE, "main", ""),
        assassin(ME2, FOE, "off", "", { ring: true }),
        foe(FOE),
      ],
      air:
        lead(ME, FOE, { others: [ME2] }) +
        D.outOfOrder(ME2, FOE, { eye: "enchantment", others: [ME] }),
    }),
    scene({
      ground: bands(FOE_NL) + bands(ME_SL) + bands(FOE_NR) + bands(ME_SR),
      actors: [
        assassin(ME_SL, FOE_NL, "off", ""),
        foe(FOE_NL, { over: D.hexHalo(FOE_NL) }),
        assassin(ME_SR, FOE_NR, "off", ""),
        foe(FOE_NR, { down: true }),
      ],
      air: D.outOfOrder(ME_SL, FOE_NL, { eye: "hex" }) + D.stoop(ME_SR, FOE_NR),
    }),
    scene({
      ground: bands(FOE_N) + bands(ME_S),
      actors: [assassin(FOE_N, ME_S, "off", ""), foe(ME_S)],
      air: D.outOfOrder(FOE_N, ME_S, { eye: "enchantment" }),
    }),
  ],
  captions: [
    "The whole chain in 1.5 s on one foe: a lead (faded, its notch), a bolt that followed something else (Black Spider on a hex, half faded), B's dual at full. One landing for all three (A's rule from the two bodies), so the stills stack on one point and the newest is on top. Three marks, no clutter, because nothing of ours is ever held.",
    "Two Assassins on one foe: a lead from the west, Golden Phoenix from the north-east, each landing turned clear of the other's band (`others`). Two landings, two reads; her eye is on her bolt, at its lower end toward her ring.",
    "The foe due north of her, standing (left) and down (right): her band is open upward and his r+8 line sits in it. Standing, A's landing turns the shorter way round until the bolt clears both, the eye on its upper end; where no turn clears, nothing of ours. Down, the stoop's landing sits on her r+8 line and slides toward her until the flat bolt clears it; the blade stops at her line.",
    "The Assassin due north of the foe: the landing turns toward a flank, the bolt lies along it, the thrust comes down the screen and is cut where it would enter his band. The same rules as A's answer, since it is A's landing.",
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
/** The kit on a floor: the bolt with the hex's eye at the top, the stoop with the smear below. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([48, 70]);
  const b = /** @type {Pt} */ ([120, 54]);
  const c = /** @type {Pt} */ ([70, 176]);
  const d = /** @type {Pt} */ ([146, 158]);
  return scene({
    actors: [
      assassin(a, b, "off", "", { bar: false }),
      foe(b, { bar: false, over: D.hexHalo(b) }),
      assassin(c, d, "off", "", { bar: false }),
      foe(d, { bar: false, down: true }),
    ],
    air: D.outOfOrder(a, b, { eye: "hex" }) + D.stoop(c, d) + D.poisonSmear(d, c, 0.7),
  });
};
const measured = `Over 360 facings at 39 u the off-hand landing is blocked on ${String(MEASURE.blocked)} (${f((MEASURE.blocked / 360) * 100)} %, A's figure: the same point); a bolt's end is cut at a band on ${String(MEASURE.boltIn)}.`;
const measuredStoop = `The stoop's landing slides toward her on ${String(MEASURE.stoopSlid)} of 360 facings (the foe near due north), by ${f(MEASURE.slideMax)} u at most, and is blocked on ${String(MEASURE.stoopBlocked)}.`;
extraRow(
  rows.length,
  "Floors: the bolt and the stoop on the palest and darkest shipped floors; the eye is iron on steel and owes the floor nothing",
  [
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the pale risk for steel: the latch reads by its iron edge, the shadow by its own dark, the eye as a dark ring on the latch. The flat bolt on the lying pose reads against the pose's grey. ${measured}`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${WET_SAND.fill} wet sand: everything reads. The charcoal is 2 steps darker than the sand, the rim 2 steps lighter; the smear's green is the venoms' and sits apart from the steel. ${measuredStoop}`,
      WET_SAND,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass: the family's risk floor. The shadow is a little darker than the grass and its steel rim carries the outline, as the dark-decal rule asks; the latch and the eye are lit steel and never depend on the floor.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor. The charcoal is within a step of the floor; the 0.45 u edge rim is the shadow here. The latch's lit line and the eye's lit ring hold; the stoop's short shadow is two rimmed slivers under the blade.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours, no shake; the bolt and the stoop are stills already",
  [
    [
      boltScene({ eye: "hex", foe: { over: D.hexHalo(FOE) } }),
      "The bolt, held: the thrust at full length with its blur as still strokes, the shadow, the latch and the eye. No sweep. The 300 ms fade in and out is the only motion, as the existing looks do.",
      STUDY,
    ],
    [
      stoopScene({ air: D.poisonSmear(FOE, ME, 1) }),
      "The stoop, held, with the smear at its full run: the venoms' own reduced-motion rule, the streak drawn whole at once. The lying pose is the renderer's and keeps its rule.",
      STUDY,
    ],
    [
      scene({
        actors: [assassin(ME, FOE, "off", ""), foe(FOE)],
        air:
          D.outOfOrder(ME, FOE) +
          ctext(PW / 2, 24, "the run: one bolt, restarted, no blur travel", 8),
      }),
      "Repeating Strike's run, held: one bolt at one landing, each hit restarting the still; the blur strokes stand, they never trail. Two bolts only while the foe steps, the older at its held fade.",
      STUDY,
    ],
    [
      scene({
        ground: D.spokes(FOE_J, [N1, N2]),
        actors: [assassin(ME_J, FOE_J, "off", "", { ring: true }), foe(FOE_J), foe(N1), foe(N2)],
        air:
          D.outOfOrder(ME_J, FOE_J, { eye: "enchantment", others: [N1, N2] }) +
          D.splashBite(FOE_J, N1) +
          D.splashBite(FOE_J, N2),
      }),
      "Golden Phoenix's spokes, held: drawn at full length at once, no travel outward, A's rule for Jungle Strike. The return and the Daze keep their own boards' and the renderer's rules.",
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
    "#5273 Assassin slice, board C: Dagger Mastery, the off-hands out of order. Step two without step one: the latch on an uncut rim",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. C1: rows 1-3, 5; C2: rows 4, 6-7. Pose, arc, star, lying pose, rings, halo, cues: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} (the blade's line, the latch's line, the eye's ring, the shadow's rim) · iron ${STEEL.iron} · motion ${STEEL.motion} · shadow ${SHADOW.cast} · gold ${STEEL.gold} (the stars) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's thrust, shadow, landing, latch, spokes, splash star · the venoms' smear · the payoffs' return · F's downAt · the renderer's arc ${D.ARC}, lying pose, halo, brass ring, Dazed cue`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `off hand 0.75 rad left, A's landing · bolt 8.4 u level across the mouth, no notch · eye 2.8 u: up for a hex, down for her enchantment · stoop 5 u under, 9 u toward her, slid clear of a band · band over r+8, open up`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-offhands-study", svg, W);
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
