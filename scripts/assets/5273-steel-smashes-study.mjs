// Study board for #5561: the Warrior's Hammer Mastery, board G, the smashes
// on the fallen and the plain blows (Mighty Blow, Crushing Blow, Staggering
// Blow, Fierce Blow, Overbearing Smash, Belly Smash, Forceful Blow,
// Auspicious Blow, Pulverizing Smash, Renewing Smash, Mokele Smash). It
// sits on board F (`5273-steel-hammers-study.mjs`, the smash and the print)
// and adds, through `steel-smash-vocab.mjs`, the smash on the fallen (F's
// trail driven onto the renderer's lying pose), the wound (A's gash at the
// print), the ringing (the Dazed going on) and the dust (Belly Smash's
// cloud to each blinded neighbour). Row 0 is the family language, rows 1-11
// the skills, then the floors, the reads-apart/stack/4v4/reduced-motion row
// and the r+8 clamps with the foe due north.
//
// Output: docs/art/5273-steel-smashes-study.png (and the .svg it is rendered
// from). Run from the repo root: node scripts/assets/5273-steel-smashes-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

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
import { steelSmashVocab } from "./steel-smash-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const G = steelSmashVocab(S);
const G2 = steelSmashVocab(2.4); // the close-ups
const G1 = steelSmashVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY } = G;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = STEEL.energy;
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(5561);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, stanceFade?: number, bar?: boolean, cast?: number,
 *   health?: number, down?: boolean, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or the renderer's lying pose), over-body marks, then rings,
 * bar and cast bar on top. @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelSmashVocab(Z);
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + V.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
  if (o.stance) s += V.stanceRing([x, y]);
  if (o.stanceFade !== undefined)
    s += `<g opacity="${f(o.stanceFade)}">${V.stanceRing([x, y])}</g>`;
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** @typedef {Omit<Figure, "S">} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** The Warrior at `c` facing `t`, hammer posed. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest" | "low"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = G) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.hammer(c, t, pose),
  });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe on the floor: the renderer's lying pose. @param {Pt} t */
const down = (t, /** @type {Partial<Actor>} */ more = {}) => foe(t, { ...more, down: true });
/** A foe's blade at rest, lowered. @param {Pt} t @param {Pt} c */
const armed = (t, c, /** @type {Partial<Actor>} */ more = {}, V = G) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "rest", true) });
/** A foe wearing the renderer's Weakness cue: its weapon dull, a flake off it. @param {Pt} t @param {Pt} c */
const weak = (t, c, /** @type {Partial<Actor>} */ more = {}, V = G) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weakWeapon(t, c) });
/** A foe wearing the renderer's Blind cue. @param {Pt} t */
const blinded = (t, /** @type {Partial<Actor>} */ more = {}, V = G, phase = 0) =>
  foe(t, { ...more, over: (more.over ?? "") + V.blindCue(t, phase) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([70, 142]);
const FOE = /** @type {Pt} */ ([142, 116]);
const LYING = /** @type {Pt} */ ([146, 124]);
const C2 = /** @type {Pt} */ ([64, 156]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([150, 110]);
const L2 = /** @type {Pt} */ ([152, 118]); // the lying foe in a close-up
// Belly Smash: the fallen target among neighbours.
const BELLY_C = /** @type {Pt} */ ([54, 150]);
const BELLY_T = /** @type {Pt} */ ([128, 124]);
const BELLY_N = /** @type {Pt[]} */ ([
  [196, 100],
  [178, 182],
]);

// ---- the combos ------------------------------------------------------------------

/** The plain smash landing: F's drop and head-print on a standing foe. @param {Pt} c @param {Pt} t */
const smashOn = (c, t, V = G, o = {}, k = 1) => V.smash(c, t, o) + V.print(t, c, k);
/** The smash on the fallen: F's trail onto the lying pose's near side, the print at 0.9 there. @param {Pt} c @param {Pt} t */
const smashFallen = (c, t, V = G, o = {}, k = 0.9) => V.smashFallen(c, t, o, k);
/** The plain smash on a body already down, nothing else: F's `low` aim and the print. @param {Pt} c @param {Pt} t */
const smashLow = (c, t, V = G, o = {}, k = 0.9) =>
  V.smash(c, t, { ...o, low: true }) + V.print(t, c, k, V.fallenAt(t, c));
/** The crit smash: the plain smash with E's mark at the print. @param {Pt} c @param {Pt} t */
const critSmash = (c, t, V = G, o = {}, k = 1) => smashOn(c, t, V, o, k) + V.crit(t, c, k);
/** E's crit mark on the fallen body's print. @param {Pt} t @param {Pt} c */
const critFallen = (t, c, V = G, k = 0.9) => V.crit(t, c, k, V.fallenAt(t, c));
/** A's wound at the fallen body's print. @param {Pt} t @param {Pt} c */
const woundFallen = (t, c, V = G) => V.wound(t, c, V.fallenAt(t, c), V.lyingAxis(t, c));
/** The ringing off the fallen body's print. @param {Pt} t @param {Pt} c */
const ringingFallen = (t, c, V = G, k = 1) => V.ringing(t, c, V.fallenAt(t, c), k);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const trio = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [28, 96],
      [66, 72],
    ],
    [
      [110, 100],
      [148, 76],
    ],
    [
      [176, 104],
      [210, 80],
    ],
  ]);
  const n0 = /** @type {Pt} */ ([244, 58]);
  const cL = /** @type {Pt} */ ([44, 186]),
    fL = /** @type {Pt} */ ([100, 156]);
  const cR = /** @type {Pt} */ ([152, 190]),
    fR = /** @type {Pt} */ ([208, 160]);
  rows.push({
    name: "The plain smash, the smash on the fallen, the wound, the ringing, the dust. Nothing here knocks down; the payoff says the body was on the floor.",
    beats: [
      scene({
        Z: 1,
        ground: G1.stamp(trio[0][1], trio[0][0]),
        actors: [
          warrior(trio[0][0], trio[0][1], "strike", { bar: false }, G1),
          foe(trio[0][1], { bar: false }),
          warrior(trio[1][0], trio[1][1], "low", { bar: false }, G1),
          down(trio[1][1], { bar: false, over: G1.stainDown(trio[1][1]) }),
          warrior(trio[2][0], trio[2][1], "low", { bar: false }, G1),
          down(trio[2][1], { bar: false }),
          blinded(n0, { bar: false }, G1),
          warrior(cL, fL, "strike", { bar: false }, G1),
          weak(fL, cL, { bar: false, stanceFade: 0.35 }, G1),
          warrior(cR, fR, "low", { bar: false }, G1),
          down(fR, { bar: false }),
        ],
        air:
          smashOn(trio[0][0], trio[0][1], G1) +
          smashFallen(trio[1][0], trio[1][1], G1) +
          woundFallen(trio[1][1], trio[1][0], G1) +
          G1.dust(trio[2][1], [n0]) +
          smashFallen(trio[2][0], trio[2][1], G1) +
          smashOn(cL, fL, G1, { elite: true }) +
          G1.dulling(fL, cL) +
          G1.unstance(fL, cL) +
          smashFallen(cR, fR, G1) +
          ringingFallen(fR, cR, G1) +
          text(8, 120, "the plain smash", 8, C.ink) +
          text(84, 124, "on the fallen, the wound", 8, C.ink) +
          text(200, 136, "the dust", 8, C.ink) +
          text(14, 212, "the dulling, the breaker", 8, C.ink) +
          text(150, 214, "the ringing", 8, C.ink),
      }),
      scene({
        ground: G.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
        air: smashOn(CASTER, FOE) + float(FOE, "-58"),
      }),
      scene({
        actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
        air: smashFallen(CASTER, LYING) + woundFallen(LYING, CASTER) + float(LYING, "-40"),
      }),
      scene({
        Z: 2.4,
        actors: [warrior(C2, L2, "low", {}, G2), down(L2)],
        air:
          smashFallen(C2, L2, G2) +
          woundFallen(L2, C2, G2) +
          ringingFallen(L2, C2, G2) +
          G2.dulling(L2, C2),
      }),
    ],
    captions: [
      "At 1 px/unit: F's smash and print on a standing foe (the baseline, nothing new); the smash driven onto the lying pose with A's gash moved to the print; the dust from a lying body to a blinded neighbour; the elite smash with F's dulling and E's breaker; the ringing off the print.",
      "The plain blow at study zoom: F's trail runs under the Warrior's bar, hooks onto the near rim and ends blunt; the print is a flat iron slab over the renderer's gold star. No fall: nothing on this board knocks down. The float is the renderer's.",
      "The smash on the fallen: the same trail aimed at the lying pose's near side, the print at 0.9 there, and the payoff on the body (here A's gash, the Deep Wound). No fall under the body: it was already down, and only the payoff says so.",
      "At 2.4x, every G payoff on one lying body: the slab on its near side, A's gash through the slab's line, the three ringing sparks thrown on along the blow, F's three dull flakes off the hand. Each keeps its own place.",
    ],
  });
}

// 1 Mighty Blow ------------------------------------------------------------------
rows.push({
  name: "Mighty Blow (7 adrenaline, 0 s): +34 damage. The plain smash, the hammer's baseline; the bonus is a number and never a weight.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: smashOn(CASTER, FOE) + float(FOE, "-58"),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), foe(T2)],
      air: smashOn(C2, T2, G2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: critSmash(CASTER, FOE) + float(FOE, "-91"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's hammer pose (weapon-pose.ts: held back and up, rot 12, dx -8); an attack's cast hook never draws. Nothing of ours yet. The seven adrenaline have no event.",
    "F's smash and print, unchanged: the trail at 7 u under the Warrior's bar, the hook onto the near rim, the slab on the gold star, A's stamp under the feet. The +34 is in the float, the renderer's; the trail is the plain 7 u (decision 4).",
    "At 2.4x: the level run, the hook with its lit outer edge, the blunt end where the head stopped, the slab's lit top edge over the star, the two corner cracks. Identical to Hammer Bash's smash without its fall: the read is 'a hammer hit', and the bar says how hard.",
    "Crit: E's six-point mark at the print, from the hit's `critical`, under the renderer's crit tint and slide. One Warrior crit mark for axe and hammer (F's decision 1). Nothing else changes.",
  ],
});

// 2 Crushing Blow ------------------------------------------------------------------
rows.push({
  name: "Crushing Blow (5 Energy, 10 s): +16; on a knocked-down foe, Deep Wound 17 s. The smash on the fallen with the wound.",
  beats: [
    scene({ actors: [warrior(CASTER, LYING, "wind"), down(LYING)] }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air: smashFallen(CASTER, LYING) + woundFallen(LYING, CASTER) + float(LYING, "-40"),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, L2, "low", {}, G2), down(L2, { over: G2.stainDown(L2) })],
      air: smashFallen(C2, L2, G2) + woundFallen(L2, C2, G2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: smashOn(CASTER, FOE) + float(FOE, "-40"),
    }),
  ],
  captions: [
    "The foe lies in the renderer's pose (lying-pose.ts: the body as an ellipse along its `facing`, no head). The Warrior winds up over it; the pose is the renderer's and the cast hook draws nothing.",
    "The smash on the fallen: F's trail aimed at the lying pose's near side, the print at 0.9 there, and A's gash moved onto the print: the hit's `applied` holds `deep-wound`, which it does only when the foe was down. No fall: the body was already on the floor.",
    "At 2.4x: the gash's dark-red bite runs along the blow through the slab's line, its upper lip lit; the renderer's stain (`#7a1018`) is already on the body under it. The slab is 0.9 of the standing one. 'Was down' is nowhere on the frame; the wound is the whole read.",
    "On a standing foe: the condition fails on the server, no Deep Wound, no `applied`. The plain smash and nothing says why, as F's conditional smashes. The 17 s are the catalog's: cut.",
  ],
});

// 3 Staggering Blow ------------------------------------------------------------------
rows.push({
  name: "Staggering Blow (4 adrenaline, 0 s): Weakness 17 s, no bonus. The smash with F's dulling.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER)] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), armed(FOE, CASTER)],
      air: smashOn(CASTER, FOE) + G.dulling(FOE, CASTER) + float(FOE, "-24"),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), armed(T2, C2, {}, G2)],
      air: smashOn(C2, T2, G2) + G2.dulling(T2, C2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), weak(FOE, CASTER)],
      air: smashOn(CASTER, FOE) + G.dulling(FOE, CASTER) + float(FOE, "-24"),
    }),
  ],
  captions: [
    "The foe's blade is lowered at rest; the wind-up is the renderer's pose. Four adrenaline, no event: cut.",
    "F's smash and print, then F's dulling: three dull flakes thrown off the foe's weapon hand along the blow, from the hit's `applied` holding `weakness`. The renderer's Weakness cue (the dull weapon, body-conditions.ts) follows on its own.",
    "At 2.4x: the slab on the rim, the flakes off the hand in a line past the body, the largest nearest the hand. No bonus damage, so the float is the base hit and the flakes are what the blow was for.",
    "Already Weak: the foe wears the renderer's dull weapon (`#7a8088`); the refresh still sends `status-applied`, so the dulling plays again over it. An immune foe sends none and gets the plain smash. The 17 s: cut.",
  ],
});

// 4 Fierce Blow ------------------------------------------------------------------
rows.push({
  name: "Fierce Blow (6 adrenaline, 0 s): +17; on a foe with Weakness, Deep Wound 6.6 s. The smash with the wound on a standing chest.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), weak(FOE, CASTER)] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), weak(FOE, CASTER)],
      air: smashOn(CASTER, FOE) + G.wound(FOE, CASTER) + float(FOE, "-41"),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), weak(T2, C2, { over: G2.stain(T2) }, G2)],
      air: smashOn(C2, T2, G2) + G2.wound(T2, C2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), armed(FOE, CASTER)],
      air: smashOn(CASTER, FOE) + float(FOE, "-41"),
    }),
  ],
  captions: [
    "The foe already wears the renderer's Weakness cue: its weapon dull, a flake off it. That cue is the player's tell that the cash-in is live; nothing of ours draws before the hit.",
    "The smash and print, and A's gash at the print: the hit's `applied` holds `deep-wound`, which it does only when the foe was Weak. The same wound as Crushing Blow's, here on a standing chest where the print is (decision 3).",
    "At 2.4x: the gash from the shoulder down along the blow through the slab, lit upper lip, over the renderer's stain. The dull weapon stays as it was: Fierce Blow adds no Weakness and the dulling does not play.",
    "On a foe without Weakness: no Deep Wound, no `applied`, the plain smash. 'Was weak' is the server's; the client could read the foe's `worn`, and does not: the wound is the read, as everywhere on this board.",
  ],
});

// 5 Overbearing Smash ------------------------------------------------------------------
rows.push({
  name: "Overbearing Smash (5 Energy, 20 s): +16; on a knocked-down foe, Dazed 6.6 s. The smash on the fallen with the ringing.",
  beats: [
    scene({ actors: [warrior(CASTER, LYING, "wind"), down(LYING)] }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air: smashFallen(CASTER, LYING) + ringingFallen(LYING, CASTER) + float(LYING, "-40"),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, L2, "low", {}, G2), down(L2)],
      air: smashFallen(C2, L2, G2) + ringingFallen(L2, C2, G2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: smashOn(CASTER, FOE) + float(FOE, "-40"),
    }),
  ],
  captions: [
    "The foe lies in the renderer's pose; the Warrior winds up. Twenty seconds of recharge and five Energy: the skill bar's, not the frame's.",
    "The smash on the fallen, and the ringing: three pale sparks (`#fff3b0`, the renderer's Dazed colour) thrown off the print along the blow and past the body, each smaller and fainter, a short lit tail behind each. From `applied` holding `dazed`, only ever on a fallen foe.",
    "At 2.4x: the sparks leave the slab in a line along the blow, not up. The renderer's Dazed cue (two sparks circling the head, body-conditions.ts) follows on its own and circles; ours are thrown and gone in 300 ms.",
    "On a standing foe: no Dazed, no `applied`, the plain smash. An immune fallen foe sends no `status-applied` either and gets the smash on the fallen with no ringing: nothing says why (edge case, accepted).",
  ],
});

// 6 Belly Smash ------------------------------------------------------------------
rows.push({
  name: "Belly Smash (5 Energy, 1 s, 10 s): on a knocked-down foe, Blind 6.2 s on the foes adjacent to it, not on it. The dust.",
  beats: [
    scene({
      actors: [
        warrior(BELLY_C, BELLY_T, "wind", { cast: 0.6 }),
        down(BELLY_T),
        ...BELLY_N.map((n) => foe(n)),
      ],
    }),
    scene({
      actors: [
        warrior(BELLY_C, BELLY_T, "low", { over: G.shake(BELLY_C, BELLY_T) }),
        down(BELLY_T),
        ...BELLY_N.map((n, i) => blinded(n, {}, G, i * 1.3)),
      ],
      air:
        G.dust(BELLY_T, BELLY_N) +
        smashFallen(BELLY_C, BELLY_T) +
        float(BELLY_T, "-24") +
        BELLY_N.map((n) => float(n, "Blind", FLOAT_INFO, S, 8)).join(""),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, L2, "low", {}, G2), down(L2), blinded([232, 54], {}, G2)],
      air: G2.dust(L2, [[232, 54]]) + smashFallen(C2, L2, G2),
    }),
    scene({
      ground: G.stamp(BELLY_T, BELLY_C),
      actors: [
        warrior(BELLY_C, BELLY_T, "strike", { over: G.shake(BELLY_C, BELLY_T) }),
        foe(BELLY_T),
        ...BELLY_N.map((n) => foe(n)),
      ],
      air: smashOn(BELLY_C, BELLY_T) + float(BELLY_T, "-24"),
    }),
  ],
  captions: [
    "The 1 s wind-up: the renderer's cast bar over the Warrior and the hammer held back. An attack's cast hook never draws, one second or none (cast-beats.ts:65). Two foes stand adjacent to the lying one.",
    "The smash on the fallen, then the dust: from the lying body's floor edge, one low chain of tan puffs to each neighbour whose hit carries `applied` `blind` and `targeted` false, growing and thinning toward its feet. The renderer's Blind smoke circles each neighbour's head on its own.",
    "At 2.4x: four puffs in D's cripple tan with a dark underside, flat on the floor, lapping at the neighbour's feet and never above its knee. Apart from the renderer's smoke (dark, at the head) and from F's quake (a dark iron line between fallen bodies).",
    "On a standing target: no splash, no neighbour hits, the plain smash; the neighbours are untouched and nothing says why. The splash leaves `area` undefined on the frame, so no flash and never a ring sized by AREA_ADJACENT.",
  ],
});

// 7 Forceful Blow ------------------------------------------------------------------
rows.push({
  name: "Forceful Blow (elite, 5 adrenaline, 0 s): +26, ends the target's stance, Weakness 17 s, unblockable. The elite smash, the breaker, the dulling.",
  elite: true,
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [
        warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }),
        armed(FOE, CASTER, { stanceFade: 0.35 }),
      ],
      air:
        smashOn(CASTER, FOE, G, { elite: true }) +
        G.unstance(FOE, CASTER) +
        G.dulling(FOE, CASTER) +
        float(FOE, "-50"),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), armed(T2, C2, { stanceFade: 0.35 }, G2)],
      air: smashOn(C2, T2, G2, { elite: true }) + G2.unstance(T2, C2) + G2.dulling(T2, C2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), armed(FOE, CASTER)],
      air: smashOn(CASTER, FOE, G, { elite: true }) + G.dulling(FOE, CASTER) + float(FOE, "-50"),
    }),
  ],
  captions: [
    "The foe stands in a stance: the renderer's pale ring at r+5. The wind-up is the renderer's pose; the unblockability is not on the frame and draws nothing (no ring to notch).",
    "The 7 u smash with A's gold hairline on its outer edge, the board's only elite; E's breaker, three arcs of the pale ring thrown off along the blow on the far side, from `removedIds` holding a stance; F's dulling off the hand from `applied` `weakness`. The ring's fade is the renderer's.",
    "At 2.4x: the hairline stops at the blunt end; the ring pieces sit past the body, the dull flakes off the hand on the near side. Three payoffs, three places: trail, far side, hand. The +26 is the float's.",
    "No stance worn: `removedIds` is empty, no pieces; the elite smash and the dulling alone. The pieces are never drawn from the catalog's 'ends a stance', only from what the hit says came off.",
  ],
});

// 8 Auspicious Blow ------------------------------------------------------------------
rows.push({
  name: "Auspicious Blow (5 adrenaline, 0 s): +17 and gain 3.6 Energy; unblockable on a foe with Weakness. The smash with A's glint.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air:
        smashOn(CASTER, FOE) +
        G.glint(CASTER, FOE) +
        float(FOE, "-41") +
        float(CASTER, "+3", FLOAT_ENERGY),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), foe(T2)],
      air: smashOn(C2, T2, G2) + G2.glint(C2, T2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), weak(FOE, CASTER)],
      air: smashOn(CASTER, FOE) + float(FOE, "-41"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose. Whether the foe is Weak decides the unblockability on the server; the client sees only whether a hit arrives.",
    "The smash and print, and A's glint: a blue four-point star at the Warrior's weapon hand with two motes going into the chest, from the frame's `energy` (the caster's `energy-gain`). The amount is the renderer's float; the glint never counts.",
    "At 2.4x: the glint at the hand where the trail's heel is, the motes toward the chest. Caster-drawn, so the row sets `casterBounds` (skill-signatures.ts:438). A's riposte glint and this are one shape: the Warrior's Energy back.",
    "Weak foe, Warrior at full Energy: the blow goes through (nothing on the frame says so, cut) and `gainEnergy` sends no event at full (effects.ts:797-799), so no `energy`, no glint. The plain smash.",
  ],
});

// 9 Pulverizing Smash ------------------------------------------------------------------
rows.push({
  name: "Pulverizing Smash (4 adrenaline, 0 s): on a knocked-down foe, Weakness and Deep Wound 17 s. The smash on the fallen, the wound and the dulling.",
  beats: [
    scene({ actors: [warrior(CASTER, LYING, "wind"), down(LYING)] }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air:
        smashFallen(CASTER, LYING) +
        woundFallen(LYING, CASTER) +
        G.dulling(LYING, CASTER) +
        float(LYING, "-24"),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, L2, "low", {}, G2), down(L2)],
      air: smashFallen(C2, L2, G2) + woundFallen(L2, C2, G2) + G2.dulling(L2, C2),
    }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air:
        smashFallen(CASTER, LYING) +
        woundFallen(LYING, CASTER) +
        critFallen(LYING, CASTER) +
        float(LYING, "-36"),
    }),
  ],
  captions: [
    "The foe lies in the renderer's pose; the wind-up is the renderer's. Four adrenaline, no event.",
    "The smash on the fallen with both payoffs: A's gash at the print (`applied` holds `deep-wound`) and F's dulling off the hand (`applied` holds `weakness`). Both land only on a fallen foe; both draw from the same hit.",
    "At 2.4x: the gash through the slab's line, the flakes off the hand beside it, each where its own board put it. No bonus damage: the float is the base hit and the two payoffs are the blow.",
    "Crit on the fallen: E's mark at the 0.9 print, under the renderer's tint and slide, beside the gash. With Deep Wound immune and Weakness landing, only the flakes show; both immune, the smash on the fallen alone.",
  ],
});

// 10 Renewing Smash ------------------------------------------------------------------
rows.push({
  name: "Renewing Smash (5 Energy, 30 s): +17; on a knocked-down foe, gain 3 Energy and recharge at once. The smash on the fallen with the glint.",
  beats: [
    scene({ actors: [warrior(CASTER, LYING, "wind"), down(LYING)] }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air:
        smashFallen(CASTER, LYING) +
        G.glint(CASTER, LYING) +
        float(LYING, "-41") +
        float(CASTER, "+3", FLOAT_ENERGY),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, L2, "low", {}, G2), down(L2)],
      air: smashFallen(C2, L2, G2) + G2.glint(C2, L2),
    }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: smashOn(CASTER, FOE) + float(FOE, "-41"),
    }),
  ],
  captions: [
    "The foe lies in the renderer's pose. Thirty seconds of recharge: the skill bar's.",
    "The smash on the fallen and A's glint at the Warrior's hand, from the frame's `energy`: the Energy back is the only on-the-fallen read this skill has. The instant recharge sends nothing ('nothing lands on anyone', effects.ts:3232-3236): the bar shows it, cut.",
    "At 2.4x: the glint at the heel of the trail, the slab on the lying pose. The same glint as Auspicious Blow's; the lying body under it is what tells the two apart, and the bar's recharge after.",
    "On a standing foe: no Energy, no recharge, the plain smash. A fallen foe with the Warrior at full Energy sends no `energy-gain` either: the smash on the fallen with no glint, and the recharge happens unseen.",
  ],
});

// 11 Mokele Smash ------------------------------------------------------------------
rows.push({
  name: "Mokele Smash (5 Energy, 12 s): +17 and gain two strikes of adrenaline. The plain smash; the adrenaline is off the wire.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: G.stamp(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { over: G.shake(CASTER, FOE) }), foe(FOE)],
      air: smashOn(CASTER, FOE) + float(FOE, "-41"),
    }),
    scene({
      Z: 2.4,
      ground: G2.stamp(T2, C2),
      actors: [warrior(C2, T2, "strike", {}, G2), foe(T2)],
      air: critSmash(C2, T2, G2),
    }),
    scene({
      actors: [warrior(CASTER, LYING, "low", { over: G.shake(CASTER, LYING) }), down(LYING)],
      air: smashLow(CASTER, LYING) + float(LYING, "-41"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose. Five Energy, twelve seconds: the bar's.",
    "F's smash and print, nothing else: the adrenaline gained is dropped on the wire (wire.ts:481-483) and the +17 is the float's. The second plain blow on the board, told from Mighty Blow by the bar and the float alone (decision 4).",
    "At 2.4x, crit: E's mark at the print under the renderer's tint and slide. The plain blows share every shape with each other and with F's smash; only the payoffs on the other rows differ.",
    "On a foe already down (an ally's knockdown): the plain smash comes down low onto the lying body with the print at 0.9, as F's Hammer Bash does on a fallen foe. No payoff, so nothing says the body was down: the plain blows have no fallen case.",
  ],
});

// ---- layout ----------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the wind-up", "the smash", "the close-up", "the other case"];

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

/** The kit on a floor: a plain smash, a smash on the fallen with the wound, a Belly Smash's dust, an Overbearing's ringing. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([42, 92]),
    t1 = /** @type {Pt} */ ([98, 66]);
  const c2 = /** @type {Pt} */ ([150, 92]),
    t2 = /** @type {Pt} */ ([206, 66]);
  const c3 = /** @type {Pt} */ ([30, 190]),
    t3 = /** @type {Pt} */ ([86, 164]),
    n3 = /** @type {Pt} */ ([134, 200]);
  const c4 = /** @type {Pt} */ ([166, 190]),
    t4 = /** @type {Pt} */ ([222, 164]);
  return scene({
    ground: G.stamp(t1, c1),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "low", { bar: false }),
      down(t2, { bar: false }),
      warrior(c3, t3, "low", { bar: false }),
      down(t3, { bar: false }),
      blinded(n3, { bar: false }),
      warrior(c4, t4, "low", { bar: false }),
      down(t4, { bar: false }),
    ],
    air:
      smashOn(c1, t1) +
      smashFallen(c2, t2) +
      woundFallen(t2, c2) +
      G.dust(t3, [n3]) +
      smashFallen(c3, t3) +
      smashFallen(c4, t4) +
      ringingFallen(t4, c4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a plain smash, a smash on the fallen with the wound, the dust to one neighbour, the ringing) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      "Heavenly act tone, the palest floor. The iron-dark slab and trail outline carry the smash; the gash's dark red carries the wound; the dust's dark underside is what keeps tan puffs on a pale floor; the ringing's pale sparks sit on their lit tails, not on the floor.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Coast wet sand. The risk floor for the dust: tan on tan. The underside (`#5c5346`) and the puffs' growth toward the neighbour carry it; the slab's lit top edge sits between the two greys as on F.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass. Every mark reads by its lit edge: the trail's, the slab's top, the gash's lip, the sparks. The dust is the lightest thing on the floor and reads as a cloud, not a stain.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall, the darkest floor. The tan dust and the pale sparks are the brightest things in the panel after the renderer's star; the gash's red holds against the dark lying pose by its lit lip.",
      HALL,
    ],
  ],
);

// 13 Reads apart, the stack, the 4v4, reduced motion ------------------------------------
{
  // Reads apart at game zoom: F's knockdown (A's fall under the body) against
  // G's smash on the fallen (no fall), the wound against the renderer's
  // stain, the ringing against the renderer's Dazed cue, the dust against
  // the renderer's smoke and F's quake.
  const a1c = /** @type {Pt} */ ([28, 96]),
    a1t = /** @type {Pt} */ ([70, 72]);
  const a2c = /** @type {Pt} */ ([112, 96]),
    a2t = /** @type {Pt} */ ([154, 72]);
  const a3t = /** @type {Pt} */ ([212, 72]);
  const b1c = /** @type {Pt} */ ([28, 196]),
    b1t = /** @type {Pt} */ ([70, 172]);
  const b2c = /** @type {Pt} */ ([112, 196]),
    b2t = /** @type {Pt} */ ([154, 172]),
    b2n = /** @type {Pt} */ ([206, 196]);
  const apart = scene({
    Z: 1,
    ground: G1.slam(a1t, a1c, rnd),
    actors: [
      warrior(a1c, a1t, "strike", { bar: false }, G1),
      down(a1t, { bar: false }),
      warrior(a2c, a2t, "low", { bar: false }, G1),
      down(a2t, { bar: false, over: G1.stainDown(a2t) }),
      foe(a3t, { bar: false, over: G1.dazed(a3t) }),
      warrior(b1c, b1t, "low", { bar: false }, G1),
      down(b1t, { bar: false }),
      warrior(b2c, b2t, "low", { bar: false }, G1),
      down(b2t, { bar: false }),
      blinded(b2n, { bar: false }, G1),
    ],
    air:
      G1.smash(a1c, a1t, { at: G1.fallenAt(a1t, a1c) }) +
      G1.print(a1t, a1c, 0.9, G1.fallenAt(a1t, a1c)) +
      smashFallen(a2c, a2t, G1) +
      woundFallen(a2t, a2c, G1) +
      smashFallen(b1c, b1t, G1) +
      ringingFallen(b1t, b1c, G1) +
      G1.dust(b2t, [b2n]) +
      smashFallen(b2c, b2t, G1) +
      text(6, 118, "F: the fall under", 8, C.ink) +
      text(94, 118, "G: no fall, the wound", 8, C.ink) +
      text(188, 118, "Dazed cue", 8, C.ink) +
      text(6, 214, "G: the ringing", 8, C.ink) +
      text(110, 214, "G: the dust, the smoke", 8, C.ink),
  });

  // The stack: Pulverizing Smash on a foe lying from an ally's knockdown,
  // already Deep Wounded and Bleeding (the renderer's cues), crit, the
  // Warrior in a Strength stance; beside it a Belly Smash whose dust reaches
  // two of three neighbours, the third already Blind.
  const sc = /** @type {Pt} */ ([30, 172]),
    st = /** @type {Pt} */ ([92, 150]);
  const bc = /** @type {Pt} */ ([120, 92]),
    bt = /** @type {Pt} */ ([172, 70]),
    bn = /** @type {Pt[]} */ ([
      [228, 50],
      [226, 118],
    ]),
    bBlind = /** @type {Pt} */ ([150, 196]);
  const stack = scene({
    actors: [
      warrior(sc, st, "low", { stance: true }),
      down(st, { over: G.stainDown(st) + G.bleedDrop(st) }),
      warrior(bc, bt, "low"),
      down(bt),
      ...bn.map((n, i) => blinded(n, {}, G, i * 1.1)),
      blinded(bBlind, {}, G, 2.2),
    ],
    air:
      smashFallen(sc, st) +
      woundFallen(st, sc) +
      G.dulling(st, sc) +
      critFallen(st, sc) +
      float(st, "-36") +
      G.dust(bt, bn) +
      smashFallen(bc, bt) +
      float(bt, "-24"),
  });

  // The 4v4 at game zoom: a Crushing Blow on a fallen foe at the left, a
  // Belly Smash on another at the right with two neighbours blinded, allies
  // casting and standing by.
  const crowd = scene({
    Z: 1,
    actors: [
      warrior([44, 120], [92, 96], "low", {}, G1),
      down([92, 96]),
      warrior([150, 150], [198, 128], "low", {}, G1),
      down([198, 128]),
      blinded([236, 96], {}, G1),
      blinded([226, 180], {}, G1, 1.5),
      { x: 30, y: 196, team: C.friend, health: 0.6 },
      { x: 110, y: 50, team: C.friend, health: 0.9, cast: 0.5 },
      foe([70, 50], { enchanted: true }),
      foe([160, 60]),
    ],
    air:
      smashFallen([44, 120], [92, 96], G1) +
      woundFallen([92, 96], [44, 120], G1) +
      G1.dust(
        [198, 128],
        [
          [236, 96],
          [226, 180],
        ],
      ) +
      smashFallen([150, 150], [198, 128], G1),
  });

  // Reduced motion: three stills, what each shape holds when nothing moves.
  const stills = scene({
    Z: 1,
    ground: G1.stamp([76, 64], [30, 90]),
    actors: [
      warrior([30, 90], [76, 64], "strike", { bar: false }, G1),
      foe([76, 64], { bar: false }),
      warrior([130, 96], [180, 70], "low", { bar: false }, G1),
      down([180, 70], { bar: false }),
      warrior([30, 200], [76, 176], "low", { bar: false }, G1),
      down([76, 176], { bar: false }),
      blinded([150, 196], { bar: false }, G1),
    ],
    air:
      smashOn([30, 90], [76, 64], G1) +
      smashFallen([130, 96], [180, 70], G1) +
      ringingFallen([180, 70], [130, 96], G1) +
      G1.dust([76, 176], [[150, 196]]) +
      smashFallen([30, 200], [76, 176], G1) +
      text(10, 118, "the smash, held", 9, C.ink) +
      text(118, 124, "the ringing, held", 9, C.ink) +
      text(96, 158, "the dust, held", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit: F's knockdown ends in A's fall under the body; G's smash on the fallen has no fall and a payoff on the body. The gash is a cut with a lit lip, the renderer's stain a flat dark pool. The ringing is thrown in a line; the Dazed cue circles. The dust lies between bodies; the smoke circles a head.",
      STUDY,
    ],
    [
      stack,
      "Pulverizing Smash on a foe lying from an ally's knockdown, already Deep Wounded and Bleeding (the renderer's stain and drop), crit (E's mark at the print), the Warrior in a Strength stance. Beside it a Belly Smash: dust to two of three neighbours; the third, already Blind, is not adjacent and gets no puff.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at game zoom: a Crushing Blow on a fallen foe at the left, its gash on the slab; a Belly Smash at the right with its dust to two blinded neighbours. Each mark stays inside its own pair; the dust reaches only bodies the hits name.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: each shape held at its last frame. The smash is a trail and a print; the ringing three sparks past the body; the dust a chain of puffs between two bodies. None of it depends on movement to read, and nothing is thrown or runs when motion is reduced.",
      STUDY,
    ],
  ]);
}

// 14 The r+8 clamps, the foe due north -------------------------------------------------------
{
  const nc = /** @type {Pt} */ ([124, 180]),
    nt = /** @type {Pt} */ ([124, 100]);
  const fallenNorth = scene({
    actors: [warrior(nc, nt, "low"), down(nt)],
    air: smashFallen(nc, nt) + woundFallen(nt, nc) + G.barLine(nc) + G.barLine(nt),
  });
  const dc = /** @type {Pt} */ ([124, 190]),
    dt = /** @type {Pt} */ ([124, 126]),
    dn = /** @type {Pt[]} */ ([
      [124, 60],
      [194, 140],
    ]);
  const dustNorth = scene({
    actors: [warrior(dc, dt, "low"), down(dt), ...dn.map((p, i) => blinded(p, {}, G, i * 1.3))],
    air:
      G.dust(dt, dn) +
      smashFallen(dc, dt) +
      G.barLine(dc) +
      G.barLine(dt) +
      dn.map((p) => G.barLine(p)).join(""),
  });
  const fc = /** @type {Pt} */ ([124, 180]),
    ft = /** @type {Pt} */ ([124, 96]);
  const forcefulNorth = scene({
    ground: G.stamp(ft, fc),
    actors: [warrior(fc, ft, "strike"), armed(ft, fc, { stanceFade: 0.35 })],
    air:
      smashOn(fc, ft, G, { elite: true }) +
      G.unstance(ft, fc) +
      G.dulling(ft, fc) +
      G.barLine(fc) +
      G.barLine(ft),
  });
  const rc = /** @type {Pt} */ ([124, 180]),
    rt = /** @type {Pt} */ ([124, 100]);
  const ringingNorth = scene({
    actors: [warrior(rc, rt, "low"), down(rt)],
    air: smashFallen(rc, rt) + ringingFallen(rt, rc) + G.barLine(rc) + G.barLine(rt),
  });
  extraRow(
    rows.length + 2,
    "The r+8 clamps with the foe due north: the smash on the fallen, the dust, the elite smash with the breaker, the ringing (dashed: each body's health bar line)",
    [
      [
        fallenNorth,
        "The smash on the fallen north: F's run leaves the Warrior's bar column to the side and the hook comes back in only above the band, onto the lying pose's near side. The gash lies on the slab, under the foe's dashed line. A step in from the side, never a drop from over the head.",
        STUDY,
      ],
      [
        dustNorth,
        "The dust north: the puffs run on the floor from the lying body's edge to each blinded neighbour's feet, half a body out from each, and never rise above a knee. A puff that would lie under a bar steps out to the band's side, as F's smash does; nothing of ours sits under a dashed line.",
        STUDY,
      ],
      [
        forcefulNorth,
        "Forceful Blow north: the elite hairline follows F's clamped trail; E's breaker pieces fly off along the blow on the far side with E's 0.15 upward cap, so they pass beside the foe's bar, never through it; the dull flakes stay at the hand.",
        STUDY,
      ],
      [
        ringingNorth,
        "The ringing north: the sparks leave the slab along the blow, which runs up the screen here, and the last stops short of the foe's r+8 line: 16 u from a print 14 u under the centre, against a line 21 u over it. Nothing of ours crosses a dashed line.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Warrior slice, Hammer Mastery board G: the smashes on the fallen and the plain blows. The payoff says the body was down",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, reads apart 1 px/unit. Slice 1: rows 1, 3, 4, 7, 8, 11 (plain and cash-in blows); slice 2: rows 2, 5, 6, 9, 10 (on the fallen). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} · iron dark ${STEEL.ironDark} (the print) · wound ${STEEL.wound} (A's gash) · ringing ${STEEL.dazed} · dust ${G.SMASH.dust} on ${G.SMASH.dustShade} · glint ${STEEL.energy} · flash ${G.AXE.crit} (E's) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · stain ${STEEL.stain}, drop ${G.AXE.drop}, dull ${G.AXE.dull}, flake ${G.AXE.flake}, smoke ${G.SMASH.smoke} the renderer's cues · lying pose, hammer shake, crit tint and slide, floats: the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · smash 7 u, run under r+8, hook 20 u (14 low), lands 3 u low · print 9×5.2 u (0.9 on the fallen) · gash is A's, moved · ringing 3 sparks 6/11/16 u · dust 4 puffs 5.2 to 10.8 u wide, floor-bound`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-smashes-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
