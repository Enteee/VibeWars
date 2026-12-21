// The Steel seasons study board: Ranger slice of #5273, board L, the seasons
// and the predators: Fertile Season, Symbiosis, Energizing Wind, Primal
// Echoes, Toxicity, Predatory Season, Edge of Extinction and Lacerate, the
// eight Beast Mastery nature rituals. It takes board J's spirit and ritual
// kit whole, through board K's (the renderer's stag, the planting, the
// arrival, the two ends, the halo token) and adds the one idea the eight
// share: THE RANGER PLANTS A STAG, AND A BEAST HAS BEEN HERE. A board L
// patch is a beast's sign on the ground, one bold silhouette each, and each
// of the three payoffs is a beast's mark at a body's feet. It is neutral: it
// works on both sides, the Ranger's own too. Row 0 is the language, then a
// row of four per skill (the planting, the arrival, the standing stag with
// its patch or the payoff, then the end or the other read), a row of the
// floors and the stack, and the reads-apart row with the reduced-motion
// stills. The shapes live in `steel-season-vocab.mjs`;
// `node scripts/assets/5273-steel-seasons-study.mjs` writes
// docs/art/5273-steel-seasons-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12. Every
// one: a 2 s cast, target self, one summon of kind spirit, look
// nature-spirit, idle, onDeath vanish, level 8 and 164 Health at rank 12
// (spiritBody, shared.ts), except Energizing Wind, level 5 and 100. Six
// carry an aura on all in RANGE_NATURE_RITUAL (1190); Edge of Extinction
// has none, and Lacerate alone has a deathBurst:
//   fertile-season       15e 60s   75 s  +130 max Health, +8 armor
//   symbiosis             5e 60s  198 s  +125 max Health per enchantment
//   energizing-wind      15e 60s   48 s  skills cost 15 less (floor 10), recharge 25% slower
//   primal-echoes         5e 60s  198 s  signets cost 10 Energy
//   toxicity             15e 60s  150 s  Poisoned or Diseased: 2 more pips of degeneration
//   predatory-season      5e 60s  198 s  healing 0.8; a bearer's landed blow heals it 5
//   edge-of-extinction    5e 60s  198 s  no aura; a death in reach: 43 to its kind below 90%
//   lacerate           E 10e 15s  198 s  Bleeding: 2 more pips; at its end all in reach below 90% bleed 21 s
// Only Predatory Season, Edge of Extinction and Lacerate ever send a message
// of their own; the other five are the cast, the body and the worn status.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import {
  C,
  body,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { spiritVocab } from "./spirit-study-vocab.mjs";
import { steelSeasonVocab } from "./steel-season-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelSeasonVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelSeasonVocab(S);
const D1 = steelSeasonVocab(1); // game zoom
const { BODY, STEEL, VENOM, RITUAL, WIND, SEASON, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#8be28b";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** Where a spirit arrives (#5585): playerRadius + creatureRadius beside its owner, game units. */
const SPAWN_GAP = 14 + 10;
/** The eight, in the board's order: the four seasons and costs, then the four predators. */
const IDS = [
  "fertile-season",
  "symbiosis",
  "energizing-wind",
  "primal-echoes",
  "toxicity",
  "predatory-season",
  "edge-of-extinction",
  "lacerate",
];
const NAMES = [
  "fertile turf",
  "knot",
  "horseshoe",
  "seal-stone",
  "toadstools",
  "paw",
  "long bone",
  "claw rakes",
];

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   bar?: boolean, cast?: number, health?: number, down?: boolean, fade?: number,
 *   stag?: string, facing?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: under-body marks,
 * the body (the renderer's lying pose, or the stag with the token in its
 * halo when `stag` names a ritual), over-body marks, then the bar and cast
 * bar on top. The stag's bar sits over its halo, as the renderer puts a
 * creature's bar over its height.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelSeasonVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.stag !== undefined) {
    const fx = o.facing ?? 1;
    s += V.stag([x, y], fx, o.team);
    s += V.token(o.stag, V.haloOf([x, y], fx));
  } else s += o.down ? V.fallen([x, y], o.team) : body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  const barTop = o.stag !== undefined ? y - V.u(V.STAG_TALL) - 6 * Z : y - r - 12 * Z;
  if (o.bar ?? true) {
    const top = barTop,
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

/** The Ranger at `c` facing `t`, bow at rest. @param {Pt} c @param {Pt} t */
const ranger = (c, t, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: V.bow(c, t, 0) + (more.over ?? ""),
  });
/** An ally at `t`. @param {Pt} t */
const ally = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.friend, health: 0.6, ...more });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe caster at `t`: a dim spark at its near hand, aimed at `c`, mid-spell. @param {Pt} t @param {Pt} c */
const caster = (t, c, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) =>
  foe(t, {
    ...more,
    over: (more.over ?? "") + V.star(V.nearHand(t, c), V.u(2.6), STEEL.energy, 0.7),
  });
/** The stag of ritual `id` standing at `b`, facing `fx`, its team `team`, its patch under it. @param {string} id @param {Pt} b */
const stagOf = (id, b, fx = 1, team = C.friend, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: b[0],
    y: b[1],
    team,
    health: 0.7,
    stag: id,
    facing: fx,
    ...more,
    under: V.patch(id, b) + (more.under ?? ""),
  });
/** The renderer's poison bubbles, context only: two pale discs on the body's upper flanks. @param {Pt} t */
const bubbleCue = (t, /** @type {Vocab} */ V = D) =>
  [-Math.PI / 2 - 1, -Math.PI / 2 + 1]
    .map((th, i) => {
      const q = V.on(t, V.u(BODY - 1), th);
      return disc(q[0], q[1] - V.u(i * 2), V.u(1.6), VENOM.venom, 0.9);
    })
    .join("");

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([92, 150]);
const AWAY = /** @type {Pt} */ ([214, 78]);
/** Where the stag lands: SPAWN_GAP beside the Ranger, on the side away from the foe (#5585 walks it there). */
const STAG = /** @type {Pt} */ ([ME[0] + SPAWN_GAP * S, ME[1] - 4]);
const STAND = /** @type {Pt} */ ([124, 132]);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The planting: the Ranger at `k` of the cast, hand to the ground, the token sinking, a foe far off. @param {string} id */
const planting = (id, k = 0.6) =>
  scene({
    ground: D.planting(id, ME, AWAY, k),
    actors: [ranger(ME, AWAY, { cast: k, over: D.plantingHand(id, ME, AWAY, k) }), foe(AWAY)],
  });

/** The arrival: the cast done, the new body beside the Ranger at `k` of its 400 ms, the patch opening in the gold ring. @param {string} id */
const arrival = (id, k = 0.5, ringed = true) =>
  scene({
    ground: (ringed ? D.reachRing(STAG) : "") + D.arrival(id, STAG, k),
    actors: [ranger(ME, AWAY), stagOf(id, STAG, 1, C.friend, { under: "" }), foe(AWAY)],
    air: D.arrivalMotes(STAG, k),
  });

/** Standing: the stag with its patch and token, an ally and a foe in reach wearing the status and nothing else. @param {string} id */
const standing = (id, /** @type {Actor[]} */ others = [ally([52, 186]), foe([206, 170])]) =>
  scene({
    ground: D.reachRing(STAND),
    actors: [stagOf(id, STAND), ...others],
  });

const PLANT_CAP = (/** @type {string} */ what) =>
  `The planting, board J's, unchanged: the 2 s cast, the near hand to the ground, the gold ring opening r 2 to 9 u at the feet, four seed-ticks, ${what} sinking from the hand into it. Released: shut in 0.15 s. Stopped: it fades. The impact draws nothing on the skill-used message after.`;
const ARRIVE_CAP = (/** @type {string} */ what) =>
  `The arrival, board J's, at the renderer's first sight of a new nature-spirit body (no event, never paired with the cast): ${what} opens under the stag's feet in a gold ring widening 6 to 22 u, 400 ms, four motes rising. The stag lands 24 u beside the Ranger (#5585).`;
const STAND_CAP = (/** @type {string} */ what, /** @type {string} */ rule) =>
  `Standing, both sides alike: the renderer's stag, bar and green reach ring (1190 u, past every panel), ${what} at its feet, still, its token in the halo keyed on creatureSkillId. Bodies in reach, pets too, wear the status and show nothing: ${rule}`;

// 0 The Ranger plants a stag, and a beast has been here ----------------------------------
{
  const D18 = steelSeasonVocab(1.8);
  const slot = (/** @type {number} */ i) =>
    /** @type {Pt} */ (i < 4 ? [34 + i * 61, 50] : [34 + (i - 4) * 61, 136]);
  const patches = scene({
    ground: IDS.map((id, i) => D18.patch(id, slot(i))).join(""),
    actors: [],
    air:
      NAMES.map((n, i) => ctext(slot(i)[0], slot(i)[1] + 32, n, 8)).join("") +
      ctext(PW / 2, 210, "the eight land patches at 1.8 px/u, lit north-west", 8),
  });
  const D26 = steelSeasonVocab(2.6);
  const tokens = scene({
    ground: "",
    actors: [stagOf("lacerate", [70, 150], 1), stagOf("fertile-season", [190, 150], -1, C.foe)],
    air:
      IDS.map((id, i) => D26.token(id, [18 + i * 30, 30])).join("") +
      ctext(PW / 2, 56, "the eight tokens at 2.6 px/u", 8) +
      ctext(70, 176, "a Ranger's Lacerate stag", 8) +
      ctext(190, 176, "a foe's Fertile Season stag", 8) +
      ctext(PW / 2, 210, "the stag, bar, halo and ring are the renderer's; the token is ours", 8),
  });
  const j = /** @type {Pt} */ ([46, 128]),
    k = /** @type {Pt} */ ([125, 128]),
    l = /** @type {Pt} */ ([204, 128]);
  const besideJK = scene({
    ground: D.reachRing(j) + D.reachRing(k) + D.reachRing(l),
    actors: [stagOf("natures-renewal", j), stagOf("famine", k), stagOf("predatory-season", l, -1)],
    air:
      ctext(46, 166, "J: Nature's Renewal", 8) +
      ctext(125, 166, "K: Famine", 8) +
      ctext(204, 166, "L: Predatory Season", 8) +
      ctext(PW / 2, 210, "one stag, one grammar: J's ground, K's air, L's beast", 8),
  });
  const e1 = /** @type {Pt} */ ([44, 56]),
    e2 = /** @type {Pt} */ ([124, 56]),
    e3 = /** @type {Pt} */ ([204, 56]);
  const m1 = /** @type {Pt} */ ([44, 150]),
    m2 = /** @type {Pt} */ ([124, 150]),
    m3 = /** @type {Pt} */ ([204, 150]);
  const endsAndPays = scene({
    ground:
      D.ending("symbiosis", e1, 0.45) +
      D.cracked("energizing-wind", e2, 0.45) +
      D.patch("toxicity", e3, 0.5, 0.55) +
      D.feed(m1, 0.4) +
      D.cull(m2, 0.45) +
      D.rake(m3, 0.5),
    actors: [
      ally(m1, { bar: false }),
      foe(m2, { bar: false }),
      foe(m3, { bar: false, over: D.dropCue(m3) }),
    ],
    air:
      float(m1, "+5", FLOAT_HEAL, S, -6) +
      float(m2, "-43", FLOAT_HARM, S, -6) +
      ctext(44, 84, "the plain end", 8) +
      ctext(124, 84, "the killed end", 8) +
      ctext(204, 84, "the arrival still", 8) +
      ctext(44, 196, "the feed", 8) +
      ctext(124, 196, "the cull", 8) +
      ctext(204, 196, "the rake", 8),
  });
  rows.push({
    name: "The Ranger plants a stag, and a beast has been here: J's stag, planting, arrival and ends; a beast's sign for a patch, its token, three marks",
    beats: [patches, tokens, besideJK, endsAndPays],
    captions: [
      "The land patch, board J's grammar, 14 to 18 u, flat, lit north-west, a short south-east shadow, still, each ONE bold silhouette, a beast's sign: the fertile turf (a leaf with a hoofprint), the knot (two linked loops), the horseshoe (stones in a U), the seal-stone (a square), the toadstools (three caps), the paw (one print), the long bone, the claw rakes (three gashes, gold).",
      "The token: the eight in small, 7 u, on J's ink disc inside the halo the renderer draws behind the stag's head, under its bar. Keyed on creatureSkillId, never the body's name: every stag of the twenty-five is the same gold animal, and the halo is the one word at range; up close the patch names the one.",
      "Boards J, K and L side by side: the same renderer's stag, the same reach ring, the same token place. Only the patch and the token differ: J's are earth (turf and sprouts), K's what wind or blight leaves (bitten earth), L's a beast's sign (one big paw). The one L elite, Lacerate, is gold-rimmed beside J's three and K's two.",
      "The ends are J's: the patch closes to its centre (expiry or replacement, nothing sent, 400 ms) or cracks and throws six bits flat to r+8 (death in the killer's message, 500 ms). The three marks, at the hit only, one family: a beast's mark at the feet, a ground part inside r+8. The feed, one print; the cull, crossed bones; the rake, three red gashes.",
    ],
  });
}

// 1 Fertile Season -------------------------------------------------------------------------
{
  const ar = /** @type {Pt} */ ([206, 96]),
    tg = /** @type {Pt} */ ([48, 190]);
  const pet = /** @type {Pt} */ ([196, 186]);
  const stand = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("fertile-season", STAND),
      ally(tg),
      foe([206, 170]),
      ally(pet, { health: 0.9 }),
    ],
    air: ctext(pet[0] - 10, pet[1] + 32, "a pet: a body like any", 8),
  });
  const hit = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("fertile-season", STAND),
      /** @type {Actor} */ ({
        x: ar[0],
        y: ar[1],
        team: C.foe,
        health: 0.8,
        over: D.bow(ar, tg, 0, true),
      }),
      ally(tg, { over: D.strike(tg, ar) }),
    ],
    air: float(tg, "-18"),
  });
  rows.push({
    name: "Fertile Season: 15e, 2 s, 60 s; 75 s; bodies in reach have 130 more Health and 8 more armor. The fertile turf; the token; a hit as ever",
    beats: [planting("fertile-season"), arrival("fertile-season"), stand, hit],
    captions: [
      PLANT_CAP("the fertile turf token"),
      ARRIVE_CAP("the fertile turf, a broad bright leaf with a cloven hoofprint pressed in it"),
      STAND_CAP(
        "the fertile turf",
        "the +130 is in maxHealth and the +8 armor nowhere on the wire, amounts both; the pet (lower right) wears it as any body.",
      ),
      "A foe's arrow on an ally in reach: board A's strike, stuck shaft and float, unchanged; the 8 armor is inside the amount and the longer bar is the renderer's own bar. No glow on a bearer for its bigger Health: a mark because a body wears fertile-season is a state read J's rule forbids. Both teams wear it.",
    ],
  });
}

// 2 Symbiosis ---------------------------------------------------------------------------------
{
  const old = /** @type {Pt} */ ([64, 120]);
  const replaced = scene({
    ground: D.ending("symbiosis", old, 0.5) + D.reachRing(STAG) + D.arrival("symbiosis", STAG, 0.5),
    actors: [
      stagOf("symbiosis", old, 1, C.friend, { under: "", fade: 0.5 }),
      ranger(ME, AWAY),
      stagOf("symbiosis", STAG, 1, C.friend, { under: "" }),
    ],
    air: D.arrivalMotes(STAG, 0.5),
  });
  rows.push({
    name: "Symbiosis: 5e, 2 s, 60 s; 198 s; a body in reach has 125 more Health per enchantment on it. The knot; the token; the replaced end",
    beats: [planting("symbiosis"), arrival("symbiosis"), standing("symbiosis"), replaced],
    captions: [
      PLANT_CAP("the knot token"),
      ARRIVE_CAP("the knot, a green runner and a tan one linked through each other"),
      STAND_CAP(
        "the knot",
        "the bonus is in maxHealth, rising and falling with each enchantment, an amount and a count both, never drawn; an enchantment's own art is its own.",
      ),
      "The replaced end: a second Symbiosis by the same team in reach ends the first as an expiry (#summon, #leaving, nothing sent). The old knot closes to its centre, 400 ms, while the new one arrives beside the Ranger. Not paired: one leaves because its body is gone next snapshot, the other arrives because it is first seen.",
    ],
  });
}

// 3 Energizing Wind -------------------------------------------------------------------------
{
  const killer = /** @type {Pt} */ ([206, 170]);
  const killed = scene({
    ground: D.cracked("energizing-wind", STAND, 0.45),
    actors: [
      stagOf("energizing-wind", STAND, 1, C.friend, { under: "", fade: 0.45, health: 0 }),
      /** @type {Actor} */ ({
        x: killer[0],
        y: killer[1],
        team: C.foe,
        health: 0.8,
        over: D.bow(killer, STAND, 0, true),
      }),
    ],
    air: D.strike([STAND[0], STAND[1] - D.u(16)], killer, { k: 0.8 }),
  });
  rows.push({
    name: "Energizing Wind: 15e, 2 s, 60 s; 48 s; level 5, 100 Health; skills in reach cost 15 less (floor 10) and recharge 25% slower. The horseshoe; the killed end",
    beats: [
      planting("energizing-wind"),
      arrival("energizing-wind"),
      standing("energizing-wind"),
      killed,
    ],
    captions: [
      PLANT_CAP("the horseshoe token"),
      ARRIVE_CAP("the horseshoe, seven pale blue stones set in a U open to the east"),
      STAND_CAP(
        "the horseshoe",
        "cheaper casts and slower recharge are amounts on the skill bar. The stones are a U, never K's band, comma, wedge or point, and never Quicksand's blue mote.",
      ),
      "The killed end, J's, 500 ms, on death in the killer's message (a foe's arrow, board A's stuck shaft): the horseshoe cracks along three seams and six pale stones are thrown flat to r+8, fading; the stag's own death is the renderer's. Its 100 Health against the others' 164 is the renderer's bar, never ours. An expiry sends nothing: the plain end, row 2.",
    ],
  });
}

// 4 Primal Echoes ----------------------------------------------------------------------------
{
  const sig = /** @type {Pt} */ ([52, 186]);
  const foeView = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("primal-echoes", STAND, -1, C.foe),
      /** @type {Actor} */ ({ x: 206, y: 170, team: C.friend, health: 0.8 }),
      /** @type {Actor} */ ({
        x: sig[0],
        y: sig[1],
        team: C.foe,
        health: 0.6,
        over: D.seal(sig, [1, -0.4]),
      }),
    ],
    air: ctext(sig[0] + 4, sig[1] + 36, "a signet used: its own art", 8),
  });
  rows.push({
    name: "Primal Echoes: 5e, 2 s, 60 s; 198 s; signets used in reach cost 10 Energy. The seal-stone; the token; the foe's view",
    beats: [
      planting("primal-echoes"),
      arrival("primal-echoes"),
      standing("primal-echoes"),
      foeView,
    ],
    captions: [
      PLANT_CAP("the seal-stone token"),
      ARRIVE_CAP("the seal-stone, a squared slate pressed with one ring"),
      STAND_CAP(
        "the seal-stone",
        "the cost is an amount on the bar; a signet used in reach plays its own art (here board G's Archer's Signet seal) and nothing of ours.",
      ),
      "The same stag as the foe sees it: the ritual is neutral and nothing in it is hidden. The renderer rims the stag red (the Ranger's team as the foe reads it); the patch, token and ring are the same, and the Ranger's own signets pay in reach of their own stag like anyone's. No team-only read anywhere on this board.",
    ],
  });
}

// 5 Toxicity -----------------------------------------------------------------------------------
{
  const sick = /** @type {Pt} */ ([206, 170]),
    well = /** @type {Pt} */ ([52, 186]);
  const sickened = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("toxicity", STAND), foe(sick, { over: bubbleCue(sick) }), ally(well)],
    air:
      ctext(sick[0] - 40, sick[1] + 36, "Poisoned: the renderer's bubbles only", 8) +
      ctext(well[0] + 10, well[1] + 30, "well: nothing", 8),
  });
  rows.push({
    name: "Toxicity: 15e, 2 s, 60 s; 150 s; a Poisoned or Diseased body in reach loses 2 more pips. The toadstools; the token; the sick in reach",
    beats: [planting("toxicity"), arrival("toxicity"), standing("toxicity"), sickened],
    captions: [
      PLANT_CAP("the toadstools token"),
      ARRIVE_CAP("the toadstools, three flat teal caps with cream spots"),
      STAND_CAP(
        "the toadstools",
        "the extra degeneration is in a bearer's healthPips, an amount, and only while it is Poisoned or Diseased; the arrows are the renderer's.",
      ),
      "A Poisoned foe in reach: the renderer's bubbles and degeneration arrows, and nothing of ours. A mark on a body because it wears toxicity and is Poisoned joins two state reads to no event, and degeneration never sends a message under the skill (cause degeneration, no skillId): cut, named as a gap only. The well ally wears it too and shows nothing.",
    ],
  });
}

// 6 Predatory Season ---------------------------------------------------------------------------
{
  const ar = /** @type {Pt} */ ([48, 190]),
    tg = /** @type {Pt} */ ([206, 96]);
  const feeds = scene({
    ground: D.reachRing(STAND) + D.feed(ar, 0.4),
    actors: [
      stagOf("predatory-season", STAND),
      ranger(ar, tg),
      foe(tg, { over: D.strike(tg, ar) }),
    ],
    air: float(tg, "-23") + float(ar, "+5", FLOAT_HEAL),
  });
  const a1 = /** @type {Pt} */ ([66, 170]),
    f1 = /** @type {Pt} */ ([104, 190]),
    a2 = /** @type {Pt} */ ([140, 166]),
    f2 = /** @type {Pt} */ ([178, 188]);
  const scrum = scene({
    ground:
      D.reachRing([214, 56]) +
      D.feed(a1, 0.25) +
      D.feed(f1, 0.7) +
      D.feed(a2, 0.5) +
      D.feed(f2, 0.9),
    actors: [
      stagOf("predatory-season", [214, 56], -1, C.friend, { bar: false }),
      ally(a1, { over: D.bow(a1, f1, 0, true) }),
      foe(f1),
      ally(a2, { over: D.bow(a2, f2, 0, true) }),
      foe(f2),
    ],
    air:
      float(a1, "+5", FLOAT_HEAL) +
      float(a2, "+5", FLOAT_HEAL) +
      float(f1, "+5", FLOAT_HEAL, S, 8) +
      float(f2, "+5", FLOAT_HEAL, S, 8) +
      text(14, 62, "a scrum: four bearers, four blows,", 8, C.inkDim) +
      text(14, 76, "four prints, each 300 ms, under its own", 8, C.inkDim) +
      text(14, 90, "body, never two on one", 8, C.inkDim),
  });
  rows.push({
    name: "Predatory Season: 5e, 2 s, 60 s; 198 s; healing in reach is 0.8; a bearer's landed blow heals it 5. The paw; the feed; the scrum",
    beats: [planting("predatory-season"), arrival("predatory-season"), feeds, scrum],
    captions: [
      PLANT_CAP("the paw token"),
      ARRIVE_CAP("the paw, one big print pressed into tawny earth, gold-ringed as every arrival,"),
      "The feed, 300 ms, on the hit with healed under ranger.predatory-season (source the attacker, its one hit the attacker itself): one small paw print presses in at the attacker's lower rim, toes out, inside r+8, under the body, with the renderer's heal float. The blow on the foe is board A's and its own message: never joined. At full Health no event, nothing.",
      "The frequency: one message per landed blow per hurt bearer in reach, both teams, pets too. In a scrum each body gets at most one print at a time, under its own feet, 300 ms, gone before its next swing (1.33 s at the fastest): quiet, and kept. The 0.8 on healing is an amount; a Monk's heal in reach plays its own art, smaller, and nothing of ours.",
    ],
  });
}

// 7 Edge of Extinction -----------------------------------------------------------------------------
{
  const corpse = /** @type {Pt} */ ([150, 150]);
  const c1 = /** @type {Pt} */ ([206, 108]),
    c2 = /** @type {Pt} */ ([110, 190]),
    well = /** @type {Pt} */ ([222, 176]);
  const STK = /** @type {Pt} */ ([56, 110]);
  const culls = scene({
    ground: D.cull(c1, 0.45) + D.cull(c2, 0.6),
    actors: [
      stagOf("edge-of-extinction", STK),
      foe(corpse, { down: true, bar: false }),
      foe(c1),
      ally(c2),
      foe(well, { health: 1 }),
    ],
    air:
      float(c1, "-43") +
      float(c2, "-43") +
      ctext(well[0] - 14, well[1] + 30, "above 90%: nothing", 8) +
      ctext(corpse[0] + 6, corpse[1] - 28, "the corpse: nothing", 8),
  });
  const s1 = /** @type {Pt} */ ([76, 128]),
    s2 = /** @type {Pt} */ ([180, 140]);
  const two = scene({
    ground: "",
    actors: [
      stagOf("edge-of-extinction", s1),
      stagOf("edge-of-extinction", s2, -1),
      foe([214, 70], { down: true, bar: false }),
      ally([40, 196], { health: 1 }),
    ],
    air: text(10, 30, "nobody of its kind hurt near: nothing", 8, C.inkDim),
  });
  rows.push({
    name: "Edge of Extinction: 5e, 2 s, 60 s; 198 s; no aura; a death in reach deals 43 to every body of its kind below 90%. The long bone; the cull",
    beats: [planting("edge-of-extinction"), arrival("edge-of-extinction", 0.5, false), culls, two],
    captions: [
      PLANT_CAP("the long bone token"),
      ARRIVE_CAP(
        "the long bone, one bleached bone lying across the grass, with no reach ring round it,",
      ),
      "The cull, 400 ms, on each hit with damage under ranger.edge-of-extinction (source the stag, no area): two pale bones cross under the body, their knobbed ends out past the rim, both teams, with the renderer's float. A human died: the hurt foe and the hurt ally take it, the well foe does not. Nothing at the corpse, no line from it or the stag: neither is in the hit.",
      "Standing: the bone and the token, and no ring: there is no aura, so auraRadius is null and the renderer draws none; the patch and token name it. A second Edge by the same team does not end the first (#summon replaces only an aura), and one skill answers a death once, the hardest. A death with nobody of its kind hurt in reach sends nothing. The kind is the sim's; the client never reads a species.",
    ],
  });
}

// 8 Lacerate ---------------------------------------------------------------------------------------
{
  const b1 = /** @type {Pt} */ ([200, 108]),
    b2 = /** @type {Pt} */ ([132, 190]),
    well = /** @type {Pt} */ ([222, 176]);
  const rg = /** @type {Pt} */ ([36, 62]);
  const burst = scene({
    ground: D.ending("lacerate", STAND, 0.5) + D.rake(b1, 0.45) + D.rake(b2, 0.6),
    actors: [
      stagOf("lacerate", STAND, 1, C.friend, { under: "", fade: 0.5 }),
      foe(b1, { over: D.dropCue(b1) }),
      ally(b2, { over: D.dropCue(b2, 0.5) }),
      foe(well, { health: 1 }),
      ranger(rg, b1, { health: 1 }),
    ],
    air:
      ctext(well[0] - 14, well[1] + 30, "above 90%: nothing", 8) +
      text(10, 100, "the source: nothing", 8, C.inkDim) +
      text(10, 212, "the plain end, J's, apart", 8, C.inkDim),
  });
  const old = /** @type {Pt} */ ([64, 120]);
  const hurt = /** @type {Pt} */ ([44, 196]);
  const replaced = scene({
    ground:
      D.ending("lacerate", old, 0.5) +
      D.reachRing(STAG) +
      D.arrival("lacerate", STAG, 0.5) +
      D.rake(hurt, 0.5),
    actors: [
      stagOf("lacerate", old, 1, C.friend, { under: "", fade: 0.5 }),
      ranger(ME, AWAY),
      stagOf("lacerate", STAG, 1, C.friend, { under: "" }),
      foe(hurt, { over: D.dropCue(hurt) }),
    ],
    air:
      D.arrivalMotes(STAG, 0.5) +
      ctext(hurt[0] + 96, hurt[1] + 22, "the replaced stag bursts too", 8),
  });
  rows.push({
    name: "Lacerate (elite): 10e, 2 s, 15 s; 198 s; a Bleeding body in reach loses 2 more pips; at its every end, all in reach below 90% bleed 21 s. The claw rakes; the rake",
    beats: [planting("lacerate"), arrival("lacerate"), burst, replaced],
    captions: [
      PLANT_CAP("the claw rakes token"),
      ARRIVE_CAP("the claw rakes, three gashes torn through turf, red in the furrows, under gold"),
      "The rake, 400 ms, on each hit with applied bleeding under ranger.lacerate (source the Ranger, no area, at every end): three red gashes tear across the ground under each bled body, inside r+8, with the renderer's bleeding drops. The stag's end is J's plain or cracked end, at the stag; nothing travels between them. The Ranger, if bled, is casterApplied, not a hit: nothing plays there.",
      "The replaced end: a second Lacerate by the same team ends the first as an expiry, and the old stag still bursts (#leaving, then #burstLeaving): the old rakes close while the new ones arrive, and a hurt foe near is raked. Three things, three causes, never paired. The extra pips on a Bleeding bearer are an amount; a mark for wearing lacerate while Bleeding is cut, as Toxicity's.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 11; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "the planting (the cast, board J's)",
  "the arrival (first sight of the body)",
  "standing, or the payoff at the hit",
  "the end, or the other read",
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

/**
 * Half a panel laid over in `floor` with its own specks, from `x0`, and a
 * line down the middle. @param {{ fill: string, dark: string, light: string }} floor @param {number} seed
 */
const halfFloor = (floor, seed, x0 = PW / 2) => {
  const rnd = prng(seed);
  let s = `<rect x="${f(x0)}" y="0" width="${f(PW / 2)}" height="${f(PH)}" fill="${floor.fill}"/>`;
  for (let i = 0; i < 35; i++) {
    s += disc(
      x0 + rnd() * (PW / 2),
      rnd() * PH,
      1.5 + rnd() * 3,
      i % 2 ? floor.dark : floor.light,
      0.8,
    );
  }
  return (
    s +
    `<line x1="${f(PW / 2)}" y1="0" x2="${f(PW / 2)}" y2="${f(PH)}" stroke="#000" stroke-opacity="0.5"/>`
  );
};

/** The kit on half a floor, from `x0`: five patches, a stag, the feed, the cull and the rake. */
const kitHalf = (/** @type {number} */ x0, /** @type {string} */ sid) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const m1 = at(26, 170),
    m2 = at(66, 194),
    m3 = at(104, 170);
  return scene({
    ground:
      D.patch("fertile-season", at(28, 28)) +
      D.patch("symbiosis", at(70, 30)) +
      D.patch("energizing-wind", at(104, 30)) +
      D.patch("edge-of-extinction", at(28, 74)) +
      D.patch("lacerate", at(104, 74)) +
      D.feed(m1, 0.4) +
      D.cull(m2, 0.45) +
      D.rake(m3, 0.5),
    actors: [
      stagOf(sid, at(66, 126), 1, C.friend, { bar: false }),
      foe(m1, { bar: false }),
      foe(m2, { bar: false }),
      foe(m3, { bar: false }),
    ],
  });
};
/** Two floors side by side, the kit on each. @param {{ fill: string, dark: string, light: string }} l @param {{ fill: string, dark: string, light: string }} r */
const twoFloors = (
  l,
  r,
  /** @type {number} */ seed,
  /** @type {string} */ s1,
  /** @type {string} */ s2,
) => halfFloor(l, seed, 0) + halfFloor(r, seed + 1) + kitHalf(0, s1) + kitHalf(PW / 2, s2);

{
  const pale = twoFloors(WET_SAND, HALL, 1202, "primal-echoes", "toxicity");
  const bright = twoFloors(HEAVENLY, SNOW, 1204, "predatory-season", "symbiosis");
  const bj = /** @type {Pt} */ ([44, 100]),
    bk = /** @type {Pt} */ ([124, 92]),
    bl = /** @type {Pt} */ ([204, 100]);
  const vic = /** @type {Pt} */ ([124, 186]);
  const stack = scene({
    ground: D.reachRing(bj) + D.reachRing(bk) + D.ending("lacerate", bl, 0.5) + D.rake(vic, 0.5),
    actors: [
      stagOf("brambles", bj),
      stagOf("winnowing", bk),
      stagOf("lacerate", bl, -1, C.friend, { under: "", fade: 0.5 }),
      foe(vic, { down: true, bar: false, over: D.bleed(vic, 1) }),
    ],
    air:
      D.brambleThorns(vic, 0.5) +
      ctext(PW / 2, 214, "J's thorns and I's bleed, then L's rake: three arts, one body", 8),
  });
  extraRow(
    rows.length,
    "The floors (the study floor and the Training Ground; the Isle's wet sand and the Hall; the Heavenly's marble and the Frozen's snow) and the stack",
    [
      [
        halfFloor(TRAIN, 1200) + kitHalf(0, "edge-of-extinction") + kitHalf(PW / 2, "lacerate"),
        "The study floor and the Training Ground (right): every patch keeps its lit north-west edge, its dark outline and its shadow, and the token's ink disc holds it in the halo on any floor. The three marks are the only things that leave the stag: the feed's tawny print and the cull's bone are light on the dark ground, the rake's red is outlined in its own bright red.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Hall (right): the long bone and the horseshoe are the pale ones, and their dark outlines and the south-east shadow carry them on pale sand; the bone is a value off the Hall's stone and lives on its knobbed ends and its dark rim. The seal-stone's slate is cooler than either floor.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the Frozen's snow (right): every L patch but the bone is darker than both and reads on its outline first; the bone on snow is its dark rim and its shadow. The turf's green and the paw's tawny are the loud ones. The stag is gold on cream and is the renderer's concern (#4428), not this board's.",
        STUDY,
      ],
      [
        stack,
        "The stack: a J, a K and an L stag side by side, each its own patch and token. A knocked body Brambles already bled (J's thorns, I's two drops) is raked by a Lacerate ending beside it: three arts from three messages on one body, the rake under it and inside r+8, the thorns on its far rim, the drops in the air. Nothing joined, nothing repainted.",
        STUDY,
      ],
    ],
  );
}

{
  const spiritV = spiritVocab(1);
  const wx = [36, 90, 144, 198];
  const g = /** @type {Pt} */ ([64, 186]);
  const apart1 = scene({
    Z: 1,
    ground:
      IDS.slice(0, 4)
        .map((id, i) => D1.patch(id, [wx[i], 32]))
        .join("") +
      IDS.slice(4)
        .map((id, i) => D1.patch(id, [wx[i], 86]))
        .join("") +
      D1.patch("predatory-season", [180, 186]) +
      spiritV.ring(g, 850),
    actors: [stagOf("predatory-season", [180, 186], -1, C.friend, {}, D1)],
    air:
      spiritV.ghost(g, [1, 0]) +
      NAMES.slice(0, 4)
        .map((n, i) => ctext(wx[i], 56, n, 8))
        .join("") +
      NAMES.slice(4)
        .map((n, i) => ctext(wx[i], 110, n, 8))
        .join("") +
      ctext(
        PW / 2,
        128,
        "the eight at 1 px/u: leaf, loops, U, square, caps, print, bone, gashes",
        8,
      ) +
      ctext(64, 214, "the binding ghost", 8) +
      ctext(180, 214, "the nature stag", 8),
  });
  const x3 = [44, 124, 204];
  const gf = /** @type {Pt} */ ([204, 190]);
  const bl = /** @type {Pt} */ ([204, 118]);
  const apart2 = scene({
    Z: 1,
    ground:
      D1.patch("natures-renewal", [x3[0], 34]) +
      D1.patch("fertile-season", [x3[1], 34]) +
      D1.patch("symbiosis", [x3[2], 34]) +
      D1.patch("brambles", [x3[0], 108]) +
      D1.patch("lacerate", [x3[1], 108]) +
      D1.patch("pestilence", [x3[0], 180]) +
      D1.patch("toxicity", [x3[1], 180]),
    actors: [
      foe(bl, { bar: false, over: D1.bleed(bl, 1) }),
      caster(gf, [150, 190], { bar: false, over: D1.gas(gf, [150, 190], 0.5) }, D1),
    ],
    air:
      ["J's sprouts", "fertile turf", "knot"].map((n, i) => ctext(x3[i], 58, n, 8)).join("") +
      ["J's brambles", "claw rakes", "I's bleed"].map((n, i) => ctext(x3[i], 140, n, 8)).join("") +
      ["K's blight", "toadstools", "H's gas"].map((n, i) => ctext(x3[i], 212, n, 8)).join(""),
  });
  const r1 = /** @type {Pt} */ ([44, 176]),
    r2 = /** @type {Pt} */ ([124, 176]),
    r3 = /** @type {Pt} */ ([204, 176]);
  const apart3 = scene({
    Z: 1,
    ground:
      D1.patch("edge-of-extinction", [x3[0], 30]) +
      D1.patch("famine", [x3[1], 30]) +
      D1.patch("frozen-soil", [x3[2], 30]) +
      D1.patch("energizing-wind", [x3[0], 92]) +
      D1.patch("favorable-winds", [x3[1], 92]) +
      D1.patch("quicksand", [x3[2], 92]) +
      D1.feed(r1, 0.4) +
      D1.famineBite(r1, 0.3) +
      D1.cull(r2, 0.45) +
      D1.rake(r3, 0.5),
    actors: [
      foe(r1, { bar: false }),
      foe(r2, { bar: false, over: D1.dropCue(r2) }),
      foe(r3, { bar: false, over: D1.bleed(r3, 1) }),
    ],
    air:
      D1.caught(r2, 0.5) +
      ["long bone", "K's bitten earth", "J's rime"].map((n, i) => ctext(x3[i], 54, n, 8)).join("") +
      ["horseshoe", "K's chevron", "J's sand"].map((n, i) => ctext(x3[i], 116, n, 8)).join("") +
      ["feed on K's bite", "cull in K's catch", "rake under I's bleed"]
        .map((n, i) => ctext(x3[i], 210, n, 8))
        .join("") +
      ctext(PW / 2, 138, "the three marks against the kit's other marks at 1 px/u", 8),
  });
  const st = [
    /** @type {Pt} */ ([56, 64]),
    /** @type {Pt} */ ([190, 64]),
    /** @type {Pt} */ ([44, 170]),
    /** @type {Pt} */ ([124, 170]),
    /** @type {Pt} */ ([204, 170]),
  ];
  const stills = scene({
    ground:
      D.arrival("edge-of-extinction", st[0], 0.5) +
      D.ending("toxicity", st[1], 0.5) +
      D.feed(st[2], 0.35) +
      D.cull(st[3], 0.4) +
      D.rake(st[4], 0.5),
    actors: [
      stagOf("edge-of-extinction", st[0], 1, C.friend, { under: "", bar: false }),
      stagOf("toxicity", st[1], 1, C.friend, { under: "", fade: 0.5, bar: false }),
      ally(st[2], { bar: false }),
      foe(st[3], { bar: false }),
      foe(st[4], { bar: false, over: D.dropCue(st[4]) }),
    ],
    air:
      ctext(56, 96, "the arrival still", 8) +
      ctext(190, 96, "the end still", 8) +
      ctext(44, 212, "the feed, pressed", 8) +
      ctext(124, 212, "the cull, settled", 8) +
      ctext(204, 212, "the rake, torn", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart at 1 px/unit: the eight and the ghost; the greens, the reds and the sick; bone, stones and the three marks; reduced motion",
    [
      [
        apart1,
        "The eight by silhouette before colour: a leaf, two loops, a U, a square, three caps, one print, a bone, three gashes. None of J's ten nor K's seven takes any of them, and the horseshoe is no band, comma, wedge or point. The stag against the Ritualist's binding ghost: a gold animal on a beast's sign, against a green-grey human on stakes; both rings are the renderer's green.",
        STUDY,
      ],
      [
        apart2,
        "The greens: J's Nature's Renewal is a dark round turf with sprouts standing up; the fertile turf a bright pointed leaf with a dark hoofprint; the knot two linked loops, one tan. The reds: J's brambles are canes with thorns, the claw rakes three straight gashes; I's bleed two drops in the air. The sick: K's blight one lobed mustard blot, violet in it; the toadstools three teal caps; H's gas a puff at a hand.",
        STUDY,
      ],
      [
        apart3,
        "The long bone is a pale dumbbell lying north-east; K's bitten earth a grey disc bitten; J's rime a crust. The horseshoe is stones in a U; K's chevron a point; J's sand a whorl. The marks: the feed is one tawny print on the lower rim, K's bite grey jaws there; the cull pale bones out past the rim on the diagonals, K's catch a mustard ring on it; the rake red gashes on the ground, I's bleed drops under the jaw.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: J's stills, the arrival (the patch full, the ring at its middle width) and the end (the patch at half); the patches never animate and the stag's bob is already 0 (#4428). The feed is one held frame, the print pressed; the cull one held frame, the bones settled at r+5.6; the rake one held frame, the three gashes torn their full length.",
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
    "#5273 Ranger slice, board L: the seasons and the predators. The Ranger plants a stag, and a beast has been here",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the stag ${String(D.STAG_TALL)} u tall, the reach 1190 u past every panel); row 10 at 1 px/unit. Stag, halo, bar, ring, lying pose, cues, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `gold ${RITUAL.gold} (the stag's, #4430), elite rim ${WIND.elite} · turf ${SEASON.turf}, hoof ${SEASON.hoof} · vine ${SEASON.vine}, runner ${SEASON.runner} · stone ${SEASON.stone} · slate ${SEASON.slate}, press ${SEASON.press} · cap ${SEASON.cap}, spot ${SEASON.spot}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `tawny ${SEASON.tawny}, pad ${SEASON.pad} · bone ${SEASON.bone}, dark ${SEASON.boneDark} · gash ${SEASON.gash}, lit ${SEASON.gashLit} · ink ${WIND.ink} · cues: heal float ${FLOAT_HEAL}, harm ${FLOAT_HARM}, H's venom ${VENOM.venom}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · patches 14 to 18 u, one silhouette each · halo token 7 u (r ${f(D.HALO_R)} u, under the bar) · J's planting, arrival, ends · feed r+1.5 to r+7.6, 300 ms · cull r+5.6 to r+8, 400 ms · rake inside r+8, 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-seasons-study", svg, W);
// Lossless: the board has no transparency, so the alpha channel goes and the
// rows are filtered one way; every pixel is the same, the file a fifth smaller.
execFileSync(
  "magick",
  [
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
  ],
  { stdio: "ignore" },
);
const bytes = statSync(out).size;
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
