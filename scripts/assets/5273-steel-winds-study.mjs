// The Steel winds study board: Ranger slice of #5273, board K, the winds and
// the body rituals: Winnowing, Quickening Zephyr, Roaring Winds, Favorable
// Winds, Infuriating Heat, Famine and Pestilence. It takes board J's spirit
// and ritual kit whole (the renderer's stag, the planting, the arrival, the
// two ends, the halo token) and adds the one idea the seven share: THE
// RANGER PLANTS A STAG, AND THE AIR ROUND IT TURNS. A board K patch is what
// the wind or the blight leaves on the ground, one bold silhouette each. It
// is neutral: it works on both sides, the Ranger's own too. Row 0 is the
// language, then a row of four per skill (the planting, the arrival, the
// standing stag with its patch or the payoff, then the end or the other
// read), a row of the floors and the stack, and the reads-apart row with the
// reduced-motion stills. The shapes live in `steel-wind-vocab.mjs`;
// `node scripts/assets/5273-steel-winds-study.mjs` writes
// docs/art/5273-steel-winds-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12. Every
// one: a 2 s cast, target self, one summon of kind spirit, look
// nature-spirit, idle, onDeath vanish, no deathBurst, level 8 and 164 Health
// at rank 12 (spiritBody, shared.ts). Six carry an aura on all in
// RANGE_NATURE_RITUAL (1190); Pestilence has none:
//   winnowing              5e 60s  198 s  physical damage taken +4
//   quickening-zephyr     25e 60s   75 s  skills recharge twice as fast, cost 1.3 of base
//   roaring-winds         10e 60s  150 s  chants and shouts cost 4.2 more (ROARING_WINDS_SURCHARGE)
//   favorable-winds        5e 60s  198 s  a bow's arrows fly twice as fast, +6 damage (Marksmanship)
//   infuriating-heat   E   5e 30s  102 s  adrenaline gained 0.594 faster (Expertise)
//   famine             E  10e 15s  150 s  bearer's Energy drops to 0: 60 typeless (credited to the stag)
//   pestilence             5e 60s  150 s  no aura; onDeathInRange spread-conditions, 109 round the corpse
// Only Famine and Pestilence ever send a message of their own; the other
// five are the cast, the body and the worn status.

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
import { steelWindVocab } from "./steel-wind-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelWindVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelWindVocab(S);
const D1 = steelWindVocab(1); // game zoom
const { BODY, STEEL, VENOM, RITUAL, WIND, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** Where a spirit arrives (#5585): playerRadius + creatureRadius beside its owner, game units. */
const SPAWN_GAP = 14 + 10;
/** The seven, in the board's order: the four winds, then the three on the body. */
const IDS = [
  "winnowing",
  "quickening-zephyr",
  "roaring-winds",
  "favorable-winds",
  "infuriating-heat",
  "famine",
  "pestilence",
];
const NAMES = ["chaff", "curl", "fan", "chevron", "baked clay", "bitten earth", "blight"];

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
  const V = steelWindVocab(Z);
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
  `Standing, both sides alike: the renderer's stag, bar and green reach ring (1190 u, past every panel), ${what} at its feet, still, its token in the halo keyed on creatureSkillId. Bodies in reach wear the status and show nothing: ${rule}`;

// 0 The Ranger plants a stag, and the air round it turns ---------------------------------
{
  const D18 = steelWindVocab(1.8);
  const slot = (/** @type {number} */ i) =>
    /** @type {Pt} */ (i < 4 ? [34 + i * 61, 50] : [64 + (i - 4) * 61, 136]);
  const patches = scene({
    ground: IDS.map((id, i) => D18.patch(id, slot(i))).join(""),
    actors: [],
    air:
      NAMES.map((n, i) => ctext(slot(i)[0], slot(i)[1] + 32, n, 8)).join("") +
      ctext(PW / 2, 210, "the seven land patches at 1.8 px/u, lit north-west", 8),
  });
  const D26 = steelWindVocab(2.6);
  const tokens = scene({
    ground: "",
    actors: [stagOf("famine", [70, 150], 1), stagOf("favorable-winds", [190, 150], -1, C.foe)],
    air:
      IDS.map((id, i) => D26.token(id, [32 + i * 31, 30])).join("") +
      ctext(PW / 2, 56, "the seven tokens at 2.6 px/u", 8) +
      ctext(70, 176, "a Ranger's Famine stag", 8) +
      ctext(190, 176, "a foe's Favorable Winds stag", 8) +
      ctext(PW / 2, 210, "the stag, bar, halo and ring are the renderer's; the token is ours", 8),
  });
  const j = /** @type {Pt} */ ([70, 128]),
    k = /** @type {Pt} */ ([184, 128]);
  const besideJ = scene({
    ground: D.reachRing(j) + D.reachRing(k),
    actors: [stagOf("conflagration", j), stagOf("infuriating-heat", k, -1)],
    air:
      ctext(70, 166, "board J: Conflagration", 8) +
      ctext(184, 166, "board K: Infuriating Heat", 8) +
      ctext(PW / 2, 210, "one stag, one grammar: J's ground, K's air and blight", 8),
  });
  const k1 = /** @type {Pt} */ ([44, 56]),
    k2 = /** @type {Pt} */ ([124, 56]),
    k3 = /** @type {Pt} */ ([204, 56]);
  const bt = /** @type {Pt} */ ([70, 150]),
    ct = /** @type {Pt} */ ([186, 150]);
  const endsAndPays = scene({
    ground:
      D.ending("quickening-zephyr", k1, 0.45) +
      D.cracked("favorable-winds", k2, 0.45) +
      D.patch("roaring-winds", k3, 0.5, 0.55) +
      D.famineBite(bt, 0.3),
    actors: [caster(bt, k3, { bar: false }), foe(ct, { bar: false, over: D.dropCue(ct) })],
    air:
      D.caught(ct, 0.5) +
      float(bt, "-60", FLOAT_HARM, S, -6) +
      ctext(44, 84, "the plain end", 8) +
      ctext(124, 84, "the killed end", 8) +
      ctext(204, 84, "the arrival still", 8) +
      ctext(70, 196, "Famine's bite", 8) +
      ctext(186, 196, "Pestilence's catch", 8),
  });
  rows.push({
    name: "The Ranger plants a stag, and the air round it turns: J's stag, planting, arrival and ends; a wind or blight patch, its token, two payoffs",
    beats: [patches, tokens, besideJ, endsAndPays],
    captions: [
      "The land patch, board J's grammar, 14 to 18 u, flat, lit north-west, a short south-east shadow, still, each ONE bold silhouette: the chaff (a straight band), the curl (a comma), the fan (a wedge), the chevron (a point), the baked clay (a jagged tile, gold), the bitten earth (a bitten disc, gold), the blight (a lobed blot).",
      "The token: the seven in small, 7 u, on J's ink disc inside the halo the renderer draws behind the stag's head, under its bar. Keyed on creatureSkillId, never the body's name: every stag of the seventeen is the same gold animal, and the halo is the one word at range.",
      "Board J and board K side by side: the same renderer's stag, the same reach ring, the same token place. Only the patch and the token differ: J's are earth (here embers on ash), K's are what wind or blight leaves (here baked clay split by heat). Both gold-rimmed elites sit beside J's three.",
      "The ends are J's: the patch closes to its centre (expiry or replacement, nothing sent, 400 ms) or cracks and throws six bits flat to r+8 in its own colour (death in the killer's message, 500 ms). The payoffs, at the hit only: Famine's grey jaws at the feet; Pestilence's mustard ring closing on a catcher's rim.",
    ],
  });
}

// 1 Winnowing ------------------------------------------------------------------------
{
  const ar = /** @type {Pt} */ ([48, 190]),
    tg = /** @type {Pt} */ ([206, 96]);
  const shot = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("winnowing", STAND), ranger(ar, tg), foe(tg, { over: D.strike(tg, ar) })],
    air: float(tg, "-25"),
  });
  rows.push({
    name: "Winnowing: 5e, 2 s, 60 s; 198 s; bodies in reach take 4 more from every physical hit. The chaff; the token; the hit that lands as ever",
    beats: [planting("winnowing"), arrival("winnowing"), standing("winnowing"), shot],
    captions: [
      PLANT_CAP("the chaff token"),
      ARRIVE_CAP("the chaff, a straw swath combed straight"),
      STAND_CAP(
        "the chaff",
        "the +4 is folded into each hit's amount under the attacker's own message.",
      ),
      "A physical hit in reach: board A's strike, the stuck shaft and the float, unchanged; the +4 is inside the amount (damage.ts) and never drawn. A mark on a physical hit because its body wears winnowing would join a worn status, a step behind, to a hit: cut, as J cut Conflagration's.",
    ],
  });
}

// 2 Quickening Zephyr ------------------------------------------------------------------
{
  const old = /** @type {Pt} */ ([64, 120]);
  const replaced = scene({
    ground:
      D.ending("quickening-zephyr", old, 0.5) +
      D.reachRing(STAG) +
      D.arrival("quickening-zephyr", STAG, 0.5),
    actors: [
      stagOf("quickening-zephyr", old, 1, C.friend, { under: "", fade: 0.5 }),
      ranger(ME, AWAY),
      stagOf("quickening-zephyr", STAG, 1, C.friend, { under: "" }),
    ],
    air: D.arrivalMotes(STAG, 0.5),
  });
  rows.push({
    name: "Quickening Zephyr: 25e, 2 s, 60 s; 75 s; skills in reach recharge twice as fast and cost 1.3 as much. The curl; the token; the replaced end",
    beats: [
      planting("quickening-zephyr"),
      arrival("quickening-zephyr"),
      standing("quickening-zephyr"),
      replaced,
    ],
    captions: [
      PLANT_CAP("the curl token"),
      ARRIVE_CAP("the curl, one leaf-green comma"),
      STAND_CAP(
        "the curl",
        "faster recharge and dearer casts are amounts on the skill bar, never drawn.",
      ),
      "The replaced end: a second Zephyr by the same team in reach ends the first as an expiry (#summon, #leaving, nothing sent). The old curl closes to its centre, 400 ms, while the new one arrives beside the Ranger. Not paired: one leaves because its body is gone next snapshot, the other arrives because it is first seen.",
    ],
  });
}

// 3 Roaring Winds ----------------------------------------------------------------------
{
  const killer = /** @type {Pt} */ ([206, 170]);
  const killed = scene({
    ground: D.cracked("roaring-winds", STAND, 0.45),
    actors: [
      stagOf("roaring-winds", STAND, 1, C.friend, { under: "", fade: 0.45, health: 0 }),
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
    name: "Roaring Winds: 10e, 2 s, 60 s; 150 s; chants and shouts in reach cost 4.2 more Energy. The fan; the token; the killed end",
    beats: [planting("roaring-winds"), arrival("roaring-winds"), standing("roaring-winds"), killed],
    captions: [
      PLANT_CAP("the fan token"),
      ARRIVE_CAP("the fan, grass laid flat in a wedge"),
      STAND_CAP(
        "the fan",
        "the surcharge is an amount on the bar; a shout in reach plays its own art and nothing of ours.",
      ),
      "The killed end, J's, 500 ms, on death in the killer's message (a foe's arrow, board A's stuck shaft): the fan cracks along three seams and six tufts of grass are thrown flat to r+8, fading; the stag's own death is the renderer's. An expiry sends nothing: the plain end, row 2.",
    ],
  });
}

// 4 Favorable Winds --------------------------------------------------------------------
{
  const ar = /** @type {Pt} */ ([48, 190]),
    tg = /** @type {Pt} */ ([206, 96]);
  const shot = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("favorable-winds", STAND), ranger(ar, tg), foe(tg, { over: D.strike(tg, ar) })],
    air: float(tg, "-27"),
  });
  rows.push({
    name: "Favorable Winds (Marksmanship): 5e, 2 s, 60 s; 198 s; bow arrows in reach fly twice as fast, +6. The chevron; the token; the arrow unchanged",
    beats: [
      planting("favorable-winds"),
      arrival("favorable-winds"),
      standing("favorable-winds"),
      shot,
    ],
    captions: [
      PLANT_CAP("the chevron token"),
      ARRIVE_CAP("the chevron, dust driven into one point east"),
      STAND_CAP(
        "the chevron",
        "it points east always: no frame field gives the wind a heading, so the decal never turns.",
      ),
      "An archer in reach shoots: board A's arrow, strike and float, unchanged. The faster flight is already the renderer's (a shorter flightSeconds on the wire), and the +6 is in the amount. A streak or recolour because the archer wears favorable-winds joins a lagging aura to a shot: cut, named as a gap only.",
    ],
  });
}

// 5 Infuriating Heat -------------------------------------------------------------------
{
  const foeView = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("infuriating-heat", STAND, -1, C.foe),
      /** @type {Actor} */ ({ x: 206, y: 170, team: C.friend, health: 0.8 }),
      /** @type {Actor} */ ({
        x: 52,
        y: 186,
        team: C.foe,
        health: 0.6,
        over: D.bow([52, 186], STAND, 0, true),
      }),
    ],
  });
  rows.push({
    name: "Infuriating Heat (Expertise, elite): 5e, 2 s, 30 s; 102 s; bodies in reach gain adrenaline 0.594 faster. The baked clay; the token; the foe's view",
    beats: [
      planting("infuriating-heat"),
      arrival("infuriating-heat"),
      standing("infuriating-heat"),
      foeView,
    ],
    captions: [
      PLANT_CAP("the baked clay token"),
      ARRIVE_CAP("the baked clay, a jagged tile split by a red Y under gold"),
      STAND_CAP(
        "the baked clay",
        "faster adrenaline is an amount on the bar; no glow, no heat shimmer on a body.",
      ),
      "The same stag as the foe sees it: the ritual is neutral and nothing in it is hidden. The renderer rims the stag red (the Ranger's team as the foe reads it); the patch, token and ring are the same, and the Ranger (red bow) stands in reach of their own heat like anyone else. No team-only read anywhere on this board.",
    ],
  });
}

// 6 Famine ------------------------------------------------------------------------------
{
  const cf = /** @type {Pt} */ ([200, 108]),
    al = /** @type {Pt} */ ([64, 184]);
  const pays = scene({
    ground: D.reachRing(STAND) + D.famineBite(cf, 0.3) + D.famineBite(al, 0.5),
    actors: [stagOf("famine", STAND), caster(cf, STAND), ally(al)],
    air: float(cf, "-60") + float(al, "-60"),
  });
  const w = /** @type {Pt} */ ([206, 176]);
  const nothing = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("famine", STAND), caster(cf, STAND), foe(w)],
    air:
      ctext(cf[0], cf[1] - 44, "still at 0: nothing", 8) +
      ctext(w[0] - 10, w[1] + 34, "walked in at 0: nothing", 8),
  });
  rows.push({
    name: "Famine (elite): 10e, 2 s, 15 s; 150 s; a body in reach whose Energy drops to 0 takes 60. The bitten earth; the token; the bite",
    beats: [planting("famine"), arrival("famine"), pays, nothing],
    captions: [
      PLANT_CAP("the bitten earth token"),
      ARRIVE_CAP("the bitten earth, a grey disc with a bite out of it, gold-rimmed"),
      "The bite, 400 ms, on the hit with damage under ranger.famine (source the stag, no area): two grey jaws of bare earth close at the bearer's feet and snap shut, with the renderer's float. A foe casting its last, an ally emptied: both. Never the amount, never the Energy bar; a kill carries death and the pose is the renderer's.",
      "Once per drop: a body staying at 0, or walking in at 0, takes nothing and nothing plays. The drain that emptied the bar is its own message and is never joined to the bite. No thread from the stag: the message's caster is the stag, up to 1190 u off, and casterBounds is not asked for.",
    ],
  });
}

// 7 Pestilence --------------------------------------------------------------------------
{
  const corpse = /** @type {Pt} */ ([170, 150]);
  const c1 = /** @type {Pt} */ ([206, 112]),
    c2 = /** @type {Pt} */ ([132, 186]),
    well = /** @type {Pt} */ ([222, 180]);
  const STK = /** @type {Pt} */ ([62, 112]);
  const pays = scene({
    ground: "",
    actors: [
      stagOf("pestilence", STK),
      foe(corpse, { down: true, bar: false }),
      foe(c1, { over: D.dropCue(c1) }),
      ally(c2, { over: D.dropCue(c2, 0.5) }),
      foe(well),
    ],
    air: D.caught(c1, 0.45) + D.caught(c2, 0.6),
  });
  const s1 = /** @type {Pt} */ ([76, 128]),
    s2 = /** @type {Pt} */ ([180, 140]);
  const two = scene({
    ground: "",
    actors: [
      stagOf("pestilence", s1),
      stagOf("pestilence", s2, -1),
      foe([214, 70], { down: true, bar: false }),
      ally([40, 196]),
    ],
    air: ctext(190, 50, "nobody sick near: nothing", 8),
  });
  rows.push({
    name: "Pestilence: 5e, 2 s, 60 s; 150 s; no aura; a death in reach spreads the corpse's conditions to the sick within 109. The blight; the token; the catch",
    beats: [planting("pestilence"), arrival("pestilence", 0.5, false), pays, two],
    captions: [
      PLANT_CAP("the blight token"),
      ARRIVE_CAP("the blight, a lobed blot with no ring round it,"),
      "The catch, 500 ms, on each hit with applied under ranger.pestilence (source the stag, no area): a mustard ring closes on the catcher's rim with two violet blotches, both teams. The well foe bore no condition and catches nothing. Nothing at the corpse, no line from it: the corpse is not in the message.",
      "Standing: the blight and the token, and no ring: Pestilence has no aura, so auraRadius is null and the renderer draws none; the patch and token name it. A second Pestilence by the same team does not end the first (#summon only replaces an aura), and one skill answers a death once. A death with nobody sick near sends nothing.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 9; // the longest caption on this board; a line past the budget lands on the next row's title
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

/** The kit on half a floor, from `x0`: five patches, a stag, the bite and the catch. */
const kitHalf = (/** @type {number} */ x0, /** @type {string} */ sid) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const bt = at(30, 160),
    ct = at(96, 186);
  return scene({
    ground:
      D.patch("winnowing", at(28, 28)) +
      D.patch("quickening-zephyr", at(70, 30)) +
      D.patch("favorable-winds", at(104, 30)) +
      D.patch("roaring-winds", at(28, 74)) +
      D.patch("pestilence", at(104, 74)) +
      D.famineBite(bt, 0.3),
    actors: [
      stagOf(sid, at(66, 126), 1, C.friend, { bar: false }),
      foe(bt, { bar: false }),
      foe(ct, { bar: false }),
    ],
    air: D.caught(ct, 0.5),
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
  const pale = twoFloors(WET_SAND, HALL, 1102, "famine", "winnowing");
  const bright = twoFloors(HEAVENLY, SNOW, 1104, "favorable-winds", "infuriating-heat");
  const b1 = /** @type {Pt} */ ([58, 108]),
    b2 = /** @type {Pt} */ ([200, 96]);
  const vic = /** @type {Pt} */ ([132, 186]);
  const stack = scene({
    ground: D.reachRing(b1) + D.reachRing(b2) + D.famineBite(vic, 0.3) + D.sink(vic, 0.4),
    actors: [
      stagOf("famine", b1),
      stagOf("quicksand", b2, -1, C.foe),
      caster(vic, b1),
      ally([34, 200]),
    ],
    air:
      D.sinkMote(vic, 0.4) +
      float(vic, "-1", FLOAT_ENERGY, S, -2) +
      float(vic, "-60", FLOAT_HARM, S, 10),
  });
  extraRow(
    rows.length,
    "The floors (the study floor and the Training Ground; the Isle's wet sand and the Hall; the Heavenly's marble and the Frozen's snow) and the stack",
    [
      [
        halfFloor(TRAIN, 1100) + kitHalf(0, "pestilence") + kitHalf(PW / 2, "roaring-winds"),
        "The study floor and the Training Ground (right): every patch keeps its lit north-west edge, its dark outline and its shadow, and the token's ink disc holds it in the halo on any floor. The blight is the darkest K patch and keeps a lit edge on the dark ground. The bite and the catch are the only things that leave the stag.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Hall (right): the chaff and the chevron are the pale ones, and their dark husk and dust outlines and the south-east shadow carry them on pale sand; the bitten earth's grey is a value off the Hall and lives on its bite, its gold rim and its dark stalk.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the Frozen's snow (right): every K patch is darker than both and reads on its outline first; the curl's leaf green and the clay's terracotta are the loud ones. The stag is gold on cream and is the renderer's concern (#4428), not this board's.",
        STUDY,
      ],
      [
        stack,
        "The stack: a Ranger's Famine beside a foe's Quicksand, a foe caster at 1 Energy shooting. Quicksand's drain is one message (the sink, the -1); the drop to 0 fires Famine's next (the bite, the -60). Two messages, two arts, at the same feet, never joined. A J and a K stag keep their own patch and token.",
        STUDY,
      ],
    ],
  );
}

{
  const spiritV = spiritVocab(1);
  const wx = [40, 97, 154, 211];
  const g = /** @type {Pt} */ ([64, 170]);
  const apart1 = scene({
    Z: 1,
    ground:
      ["winnowing", "quickening-zephyr", "roaring-winds", "favorable-winds"]
        .map((id, i) => D1.patch(id, [wx[i], 40]))
        .join("") +
      D1.patch("roaring-winds", [180, 170]) +
      spiritV.ring(g, 850),
    actors: [stagOf("roaring-winds", [180, 170], -1, C.friend, {}, D1)],
    air:
      spiritV.ghost(g, [1, 0]) +
      ["chaff", "curl", "fan", "chevron"].map((n, i) => ctext(wx[i], 64, n, 8)).join("") +
      ctext(PW / 2, 84, "the four winds at 1 px/u: bar, comma, wedge, point", 8) +
      ctext(64, 198, "the binding ghost", 8) +
      ctext(180, 198, "the nature stag", 8),
  });
  const x3 = [44, 124, 204];
  const lk = /** @type {Pt} */ ([204, 186]);
  const apart2 = scene({
    Z: 1,
    ground:
      D1.patch("infuriating-heat", [x3[0], 36]) +
      D1.patch("conflagration", [x3[1], 36]) +
      D1.patch("greater-conflagration", [x3[2], 36]) +
      D1.patch("famine", [x3[0], 118]) +
      D1.patch("muddy-terrain", [x3[1], 118]) +
      D1.patch("quicksand", [x3[2], 118]) +
      D1.famineBite([44, 180], 0.3) +
      D1.sink([124, 180], 0.4),
    actors: [
      foe([44, 180], { bar: false }),
      foe([124, 180], { bar: false }),
      foe(lk, { bar: false, over: D1.lick(lk, 0.5) }),
    ],
    air:
      D1.sinkMote([124, 180], 0.4) +
      ["baked clay", "embers", "greater embers"].map((n, i) => ctext(x3[i], 60, n, 8)).join("") +
      ["bitten earth", "mud", "sand"].map((n, i) => ctext(x3[i], 142, n, 8)).join("") +
      ["the bite", "J's sink", "H's ember"].map((n, i) => ctext(x3[i], 214, n, 8)).join(""),
  });
  const gf = /** @type {Pt} */ ([204, 40]);
  const cc = /** @type {Pt} */ ([44, 180]),
    bb = /** @type {Pt} */ ([124, 180]),
    cu = /** @type {Pt} */ ([204, 180]);
  const apart3 = scene({
    Z: 1,
    ground: D1.patch("pestilence", [x3[0], 40]) + D1.patch("tranquility", [x3[1], 40]),
    actors: [
      caster(gf, [150, 40], { bar: false, over: D1.gas(gf, [150, 40], 0.5) }, D1),
      foe(cc, { bar: false, over: D1.dropCue(cc) }),
      foe(bb, { bar: false, over: D1.bleed(bb, 1) }),
      foe(cu, { bar: false, over: D1.dropCue(cu) }),
    ],
    air:
      D1.caught(cc, 0.5) +
      D1.burst(cu, [150, 120], 0.6) +
      ["blight", "still water", "H's gas"].map((n, i) => ctext(x3[i], 66, n, 8)).join("") +
      ["the catch", "I's bleed", "H's venom burst"]
        .map((n, i) => ctext(x3[i], 210, n, 8))
        .join("") +
      ctext(PW / 2, 108, "the catch on a rim, never at the corpse", 8),
  });
  const st = [
    /** @type {Pt} */ ([66, 64]),
    /** @type {Pt} */ ([190, 64]),
    /** @type {Pt} */ ([66, 164]),
    /** @type {Pt} */ ([190, 164]),
  ];
  const stills = scene({
    ground:
      D.arrival("pestilence", st[0], 0.5) + D.ending("winnowing", st[1], 0.5) + D.famineBite(st[2], 0.6),
    actors: [
      stagOf("pestilence", st[0], 1, C.friend, { under: "", bar: false }),
      stagOf("winnowing", st[1], 1, C.friend, { under: "", fade: 0.5, bar: false }),
      foe(st[2], { bar: false }),
      foe(st[3], { bar: false, over: D.dropCue(st[3]) }),
    ],
    air:
      D.caught(st[3], 0.6) +
      ctext(66, 96, "the arrival still", 8) +
      ctext(190, 96, "the end still", 8) +
      ctext(66, 208, "the bite, held shut", 8) +
      ctext(190, 208, "the catch, held at r+2", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart at 1 px/unit: the winds and the ghost; heat and famine against J and H; the blight and the catch; reduced motion",
    [
      [
        apart1,
        "The four winds by silhouette before colour: a straight band, a comma, a wedge, a point. Nothing of J's ten is straight, hooked, wedged or pointed, and board L's Energizing Wind keeps off all four. The stag against the Ritualist's binding ghost: a gold animal on a patch of changed ground, against a green-grey human on stakes; both rings are the renderer's green.",
        STUDY,
      ],
      [
        apart2,
        "The baked clay is light clay with dark seams and red heat, jagged; J's embers are bright dots on dark ash, round, and H's ember a flame on a standing body. The bitten earth is grey and bitten; J's mud is dark and printed, J's sand pale and spiralled. The bite is grey jaws; J's sink a sand whorl with a blue mote.",
        STUDY,
      ],
      [
        apart3,
        "The blight is a lobed mustard blot, violet in it; J's still water a dark oval with one ring; H's gas a grey-green puff in the air at a hand. The catch is a mustard ring on the rim with violet blotches, off the top and bottom; I's bleed two drops under the jaw; H's burst green drops thrown back.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: J's stills, the arrival (the patch full, the ring at its middle width) and the end (the patch at half); the patches never animate, the winds included, and the stag's bob is already 0 (#4428). Famine's bite is one held frame, the jaws shut; Pestilence's catch one held frame, the ring at r+2.",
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
    "#5273 Ranger slice, board K: the winds and the body rituals. The Ranger plants a stag, and the air round it turns",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the stag ${String(D.STAG_TALL)} u tall, the reach 1190 u past every panel); row 9 at 1 px/unit. Stag, halo, bar, ring, lying pose, cues, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `gold ${RITUAL.gold} (the stag's, #4430), elite rim ${WIND.elite} · chaff ${WIND.chaff}, husk ${WIND.husk} · leaf ${WIND.leaf}, dark ${WIND.leafDark} · grass ${WIND.grass}, dark ${WIND.grassDark} · dust ${WIND.dust}, dark ${WIND.dustDark}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `clay ${WIND.clay}, heat ${WIND.heat} · bare ${WIND.bare}, dark ${WIND.bareDark} · blight ${WIND.blight}, sick ${WIND.sick} · ink ${WIND.ink} · cues: Energy ${FLOAT_ENERGY}, H's venom ${VENOM.venom}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · patches 14 to 18 u, one silhouette each · halo token 7 u (r ${f(D.HALO_R)} u at ${f(D.HALO[1])} u, under the bar) · J's planting, arrival and ends · bite inside r+8, 400 ms · catch r+5 to the rim, 500 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-winds-study", svg, W);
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
