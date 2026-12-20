// The Steel rituals study board: Ranger slice of #5273, board J, the ground
// rituals: Frozen Soil, Muddy Terrain, Quicksand, Brambles, Conflagration,
// Greater Conflagration, Winter, Tranquility, Nature's Renewal and Equinox.
// It extends boards A to I (the point, the strike and the bar line, the pin,
// the fan, the spark take, the wild kit, the venom, the ember and the gas,
// the laid thing and the spring) with the one idea the ten share: THE RANGER
// PLANTS A STAG, AND THE GROUND ROUND IT TURNS. It is neutral land: it works
// on both sides, the Ranger's own too. Row 0 is the ritual language, then a
// row of four per skill (the planting, the arrival, the standing stag with
// its patch, then the payoff, the end or the other read), a row of the
// floors, the stack and the foe's view, and the reads-apart row with the
// reach and the reduced-motion stills. The shapes live in
// `steel-ritual-vocab.mjs`; `node scripts/assets/5273-steel-rituals-study.mjs`
// writes docs/art/5273-steel-rituals-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12. Every
// one: a 2 s cast, target self, one summon of kind spirit, look
// nature-spirit, idle, onDeath vanish, aura on all in RANGE_NATURE_RITUAL
// (1190), level 8 and 164 Health at rank 12 (spiritBody, shared.ts):
//   frozen-soil            10e 30s  150 s  no resurrection in reach
//   muddy-terrain           5e 30s  150 s  move 0.9, no speed boosts
//   quicksand           E  10e 30s  150 s  per skill or attack by a bearer: energy-loss 1 (credited to the stag)
//   brambles               10e 60s  198 s  per bearer knocked down: 5 damage, bleeding 17 s (credited to the stag)
//   conflagration           5e 60s  198 s  bow attacks deal fire
//   greater-conflagration E 5e 15s  198 s  all physical damage dealt as fire
//   winter                  5e 60s  198 s  elemental damage taken as cold
//   tranquility            15e 60s   99 s  bearers' enchantments last 0.74
//   natures-renewal         5e 60s  198 s  enchantment and hex casts 1.7 longer, upkeep doubled
//   equinox             E  10e 15s  198 s  overcast surcharge 10
// Only Quicksand and Brambles ever send a message of their own; the other
// eight are the cast, the body and the worn status.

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
import { steelRitualVocab } from "./steel-ritual-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelRitualVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelRitualVocab(S);
const D1 = steelRitualVocab(1); // game zoom
const { BODY, STEEL, VENOM, TRAP, RITUAL, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY, u } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** Where a spirit arrives (#5585): playerRadius + creatureRadius beside its owner, game units. */
const SPAWN_GAP = 14 + 10;
/** The ten, in the board's order. */
const IDS = [
  "frozen-soil",
  "muddy-terrain",
  "quicksand",
  "brambles",
  "conflagration",
  "greater-conflagration",
  "winter",
  "tranquility",
  "natures-renewal",
  "equinox",
];
const NAMES = [
  "rime",
  "mud",
  "sand",
  "thorns",
  "embers",
  "greater embers",
  "frost",
  "still water",
  "sprouts",
  "balance",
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
  const V = steelRitualVocab(Z);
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
const FAR = /** @type {Pt} */ ([30, 196]);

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
const arrival = (id, k = 0.5) =>
  scene({
    ground: D.reachRing(STAG) + D.arrival(id, STAG, k),
    actors: [ranger(ME, AWAY), stagOf(id, STAG, 1, C.friend, { under: "" }), foe(AWAY)],
    air: D.arrivalMotes(STAG, k),
  });

/** Standing: the stag with its patch and token, the Ranger gone off, an ally and a foe in reach wearing the status and nothing else. @param {string} id */
const standing = (id, /** @type {Actor[]} */ others = [ally([52, 186]), foe([206, 170])]) =>
  scene({
    ground: D.reachRing(STAND),
    actors: [stagOf(id, STAND), ...others],
  });

const PLANT_CAP = (/** @type {string} */ what) =>
  `The planting, the 2 s cast: the near hand goes to the ground, a gold ring (the stag's gold) opens past the rim at the feet, r 2 to 9 u over progress, four seed-ticks rising off it, and ${what} sinks from the hand into it. Released: the ring snaps shut in 0.15 s. Stopped: it fades. The message after has skill-used only: the impact draws nothing on it.`;
const ARRIVE_CAP = (/** @type {string} */ what) =>
  `The arrival, 400 ms, at the renderer's first sight of a new nature-spirit body (no event; never paired with the cast by time): ${what} opens from its centre under the stag's feet inside a gold ring widening 6 to 22 u and fading, four motes rising. The stag lands 24 u beside the Ranger (#5585). The spirit-up sound already plays.`;
const STAND_CAP = (/** @type {string} */ what, /** @type {string} */ rule) =>
  `Standing, the same for both sides: the renderer's stag, bar and green reach ring (1190 u, past every panel), ${what} at its feet, still, and the token in the halo keyed on creatureSkillId. The ally and the foe in reach wear the status and show nothing: ${rule}`;

// 0 The Ranger plants a stag, and the ground round it turns -------------------------------
{
  const D18 = steelRitualVocab(1.8);
  const slot = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([28 + (i % 5) * 48, i < 5 ? 52 : 136]);
  const patches = scene({
    ground: IDS.map((id, i) => D18.patch(id, slot(i))).join(""),
    actors: [],
    air:
      NAMES.map((n, i) => ctext(slot(i)[0], slot(i)[1] + 32, n, 8)).join("") +
      ctext(PW / 2, 210, "the ten land patches at 1.8 px/u, lit north-west", 8),
  });
  const D26 = steelRitualVocab(2.6);
  const tokens = scene({
    ground: "",
    actors: [stagOf("brambles", [70, 150], 1), stagOf("winter", [190, 150], -1, C.foe)],
    air:
      IDS.map((id, i) => D26.token(id, [28 + i * 24, 30])).join("") +
      ctext(PW / 2, 56, "the ten tokens at 2.6 px/u", 8) +
      ctext(70, 176, "a Ranger's Brambles stag", 8) +
      ctext(190, 176, "a foe's Winter stag", 8) +
      ctext(PW / 2, 210, "the stag, bar, halo and ring are the renderer's; the token is ours", 8),
  });
  const c = /** @type {Pt} */ ([56, 104]),
    t = /** @type {Pt} */ ([120, 70]);
  const b = /** @type {Pt} */ ([178, 118]);
  const plantAndArrive = scene({
    ground: D.planting("natures-renewal", c, t, 0.7) + D.arrival("natures-renewal", b, 0.45),
    actors: [ranger(c, t, { cast: 0.7, over: D.plantingHand("natures-renewal", c, t, 0.7) })],
    air:
      D.arrivalMotes(b, 0.45) +
      ctext(56, 170, "the planting, 0.7 of the cast", 8) +
      ctext(178, 170, "the arrival, 0.45 of 400 ms", 8) +
      ctext(PW / 2, 210, "the planting at the Ranger; the arrival where the body is first seen", 8),
  });
  const k1 = /** @type {Pt} */ ([44, 56]),
    k2 = /** @type {Pt} */ ([116, 56]),
    k3 = /** @type {Pt} */ ([190, 56]);
  const kd = /** @type {Pt} */ ([70, 150]),
    sq = /** @type {Pt} */ ([190, 146]);
  const endsAndPays = scene({
    ground:
      D.ending("tranquility", k1, 0.45) +
      D.cracked("frozen-soil", k2, 0.45) +
      D.patch("equinox", k3, 0.5, 0.55) +
      D.sink(sq, 0.4),
    actors: [
      foe(kd, { down: true, over: D.brambleThorns(kd, 0.6), bar: false }),
      caster(sq, k3, { bar: false }),
    ],
    air:
      D.sinkMote(sq, 0.4) +
      float(kd, "-5", FLOAT_HARM, S, -6) +
      float(sq, "-1", FLOAT_ENERGY, S, -6) +
      ctext(44, 84, "the plain end", 8) +
      ctext(116, 84, "the killed end", 8) +
      ctext(190, 84, "the arrival still", 8) +
      ctext(70, 196, "Brambles' thorns and bleed", 8) +
      ctext(190, 196, "Quicksand's sink", 8),
  });
  rows.push({
    name: "The Ranger plants a stag, and the ground round it turns: a land patch under the stag, its token in the halo, the planting, the arrival, the ends, two payoffs",
    beats: [patches, tokens, plantAndArrive, endsAndPays],
    captions: [
      "The land patch, one per ritual at the stag's feet, 14 to 18 u across, flat, lit north-west with a short south-east shadow, still: the rime (a faceted crust), the mud, the sand (gold rim), the thorns (a hedge, the floor showing through), the embers, the greater embers (gold), the frost, the still water, the sprouts, the balance (gold).",
      "The token: the same ten in small, 7 u, on the ink disc inside the halo the renderer already draws behind the stag's head, under its bar. Keyed on creatureSkillId (on the wire since #5511), never the body's name. One set to learn: the eye reads the halo at range and the patch up close.",
      "The planting is the Ranger's cast art and ends with the cast. The arrival is the renderer's first sight of a new nature-spirit body, wherever it is (24 u beside the Ranger since #5585), never on the scene's first snapshot. Nothing joins them: no event, no timing.",
      "The ends: the patch closing to its centre (expiry or replacement, nothing sent, 400 ms) and the cracked patch thrown to r+8 (death in the killer's message, 500 ms). The payoffs, at the hit only: Brambles' five canes round a knocked body's far rim with board H's bleed; Quicksand's 8 u whorl at the feet, one Energy mote down it, 300 ms.",
    ],
  });
}

// 1 Frozen Soil ----------------------------------------------------------------------
{
  const corpse = /** @type {Pt} */ ([150, 176]);
  const monk = /** @type {Pt} */ ([206, 120]);
  const refused = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("frozen-soil", STAND),
      ally(corpse, { down: true, bar: false }),
      caster(monk, corpse),
    ],
  });
  rows.push({
    name: "Frozen Soil: 10e, 2 s, 30 s; 150 s; no body in reach can be resurrected. The rime; the token; the refusal that draws nothing",
    beats: [planting("frozen-soil"), arrival("frozen-soil"), standing("frozen-soil"), refused],
    captions: [
      PLANT_CAP("the rime token"),
      ARRIVE_CAP("the rime"),
      STAND_CAP(
        "the rime",
        "preventsResurrection is a rule, not a look; the worn status is the effects monitor's icon. No fill to 1190 u: it would cover the arena.",
      ),
      "A Monk tries a resurrection on the fallen ally in reach: the refusal is the refuser's own reject(cannot-resurrect), never a combat message, so nobody else sees a thing. The panel draws nothing for it, as the rule says: the Monk's spark, the corpse, the stag. The rime is the only word for it, and it was already there.",
    ],
  });
}

// 2 Muddy Terrain --------------------------------------------------------------------
{
  const killer = /** @type {Pt} */ ([206, 170]);
  const killed = scene({
    ground: D.cracked("muddy-terrain", STAND, 0.45),
    actors: [
      stagOf("muddy-terrain", STAND, 1, C.friend, { under: "", fade: 0.45, health: 0 }),
      /** @type {Actor} */ ({
        x: killer[0],
        y: killer[1],
        team: C.foe,
        health: 0.8,
        over: D.bow(killer, STAND, 0, true),
      }),
    ],
    air: D.strike([STAND[0], STAND[1] - u(16)], killer, { k: 0.8 }),
  });
  rows.push({
    name: "Muddy Terrain: 5e, 2 s, 30 s; 150 s; everyone in reach moves at 0.9 and no speed boost takes. The mud; the token; the killed end",
    beats: [planting("muddy-terrain"), arrival("muddy-terrain"), standing("muddy-terrain"), killed],
    captions: [
      PLANT_CAP("the mud token"),
      ARRIVE_CAP("the mud, three hoofprints sunk in it"),
      STAND_CAP(
        "the mud",
        "the slowing is only in positions and is never read off movement (a timing heuristic). No dust, no drag mark on the bodies.",
      ),
      "The killed end, 500 ms, on death in the killer's message (a foe's arrow here, board A's stuck shaft): the mud cracks along three seams and six clods are thrown flat to r+8, fading; the stag's own death is the renderer's. An expiry (150 s) sends nothing: the plain end, row 7.",
    ],
  });
}

// 3 Quicksand ------------------------------------------------------------------------
{
  const cf = /** @type {Pt} */ ([200, 108]),
    sw = /** @type {Pt} */ ([64, 184]);
  const pays = scene({
    ground: D.reachRing(STAND) + D.sink(cf, 0.4) + D.sink(sw, 0.25),
    actors: [
      stagOf("quicksand", STAND),
      caster(cf, STAND),
      ally(sw, { over: D.foeSwing(sw, [110, 200], 0.5) }),
    ],
    air:
      D.sinkMote(cf, 0.4) +
      D.sinkMote(sw, 0.25) +
      float(cf, "-1", FLOAT_ENERGY) +
      float(sw, "-1", FLOAT_ENERGY),
  });
  const empty = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("quicksand", STAND), caster(cf, STAND)],
    air: ctext(cf[0], cf[1] - 44, "0 Energy: no message", 8),
  });
  rows.push({
    name: "Quicksand (elite): 10e, 2 s, 30 s; 150 s; every skill and every attack by a body in reach costs it 1 Energy. The sand; the token; the sink",
    beats: [planting("quicksand"), arrival("quicksand"), pays, empty],
    captions: [
      PLANT_CAP("the sand token"),
      ARRIVE_CAP("the sand, gold-rimmed for the elite, one groove spiralling in"),
      "The sink, 300 ms, on each message under ranger.quicksand whose source is the stag, with energyLost on the bearer (the art sets energyLossHits): an 8 u whorl at the bearer's feet and one Energy mote going down it, with the renderer's float. A foe casting, an ally swinging: both. An attack skill is two messages: two sinks. Never the amount.",
      "A bearer at 0 Energy loses nothing: the message is empty and never sent, so nothing plays. The sink is tiny and brief on purpose: it fires on every skill and swing in 1190 u, both teams. No thread from the stag: the caster of the message is the stag, up to a screen away, and casterBounds is not asked for.",
    ],
  });
}

// 4 Brambles -------------------------------------------------------------------------
{
  const kf = /** @type {Pt} */ ([200, 150]),
    ka = /** @type {Pt} */ ([60, 180]);
  const pays = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("brambles", STAND),
      foe(kf, { down: true, over: D.brambleThorns(kf, 0.6) }),
      ally(ka, { down: true, over: D.brambleThorns(ka, 0.3) }),
    ],
    air: float(kf, "-5") + float(ka, "-5"),
  });
  const again = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("brambles", STAND), foe(kf, { down: true, over: D.dropCue(kf) })],
    air: ctext(kf[0], kf[1] - 40, "knocked while down: nothing", 8),
  });
  rows.push({
    name: "Brambles: 10e, 2 s, 60 s; 198 s; a body knocked down in reach takes 5 damage and bleeds. The thorns; the token; the thorns on the fallen",
    beats: [planting("brambles"), arrival("brambles"), pays, again],
    captions: [
      PLANT_CAP("the thorns token"),
      ARRIVE_CAP("the thorns, six canes in a ring, the floor between them"),
      "The thorns, 500 ms, on the message under ranger.brambles (source the stag, no area) with damage and applied bleeding on a knocked body: five canes rise round the lying pose's far rim, never over it, inside r+8, and board H's two drops fall off the near rim. A foe and an ally alike. The knockdown is another message, never joined.",
      "A knockdown on a body already down fires nothing: the foe lies there with the renderer's bleed drops from the first hit and the thorns are gone. The thorns key on the hit, never on the bleed worn. The pose is the renderer's; the thorns are the only thing Brambles adds to it.",
    ],
  });
}

// 5 Conflagration --------------------------------------------------------------------
{
  const ar = /** @type {Pt} */ ([48, 190]),
    tg = /** @type {Pt} */ ([206, 96]);
  const shot = scene({
    ground: D.reachRing(STAND),
    actors: [stagOf("conflagration", STAND), ranger(ar, tg), foe(tg, { over: D.strike(tg, ar) })],
    air: float(tg, "-21"),
  });
  rows.push({
    name: "Conflagration: 5e, 2 s, 60 s; 198 s; bow attacks in reach deal fire. The embers; the token; the arrow that hits as ever",
    beats: [planting("conflagration"), arrival("conflagration"), standing("conflagration"), shot],
    captions: [
      PLANT_CAP("the embers token"),
      ARRIVE_CAP("the embers, seven round an ash disc"),
      STAND_CAP(
        "the embers",
        "the damage type is a rule on the archer's hits, and nothing marks a bow in reach.",
      ),
      "An archer in reach shoots: board A's strike, the stuck shaft and the float, unchanged. The damage type is not on the wire (amount and crit only), so no fire tint on the hit: cut. Recolouring the arrow because the archer wears conflagration would join an aura that lags a step to a hit: also cut, named as a gap only.",
    ],
  });
}

// 6 Greater Conflagration ------------------------------------------------------------
{
  const s1 = /** @type {Pt} */ ([76, 128]),
    s2 = /** @type {Pt} */ ([186, 148]);
  const both = scene({
    ground: D.reachRing(s1) + D.reachRing(s2),
    actors: [
      stagOf("greater-conflagration", s1),
      stagOf("greater-conflagration", s2, -1, C.foe),
      ally([40, 196]),
      foe([222, 60]),
    ],
  });
  rows.push({
    name: "Greater Conflagration (elite): 5e, 2 s, 15 s; 198 s; all physical damage in reach is fire. The greater embers; the token; the two teams' stags",
    beats: [
      planting("greater-conflagration"),
      arrival("greater-conflagration"),
      standing("greater-conflagration"),
      both,
    ],
    captions: [
      PLANT_CAP("the greater embers token"),
      ARRIVE_CAP("the greater embers, nine round five white-hot, gold-rimmed"),
      STAND_CAP(
        "the greater embers",
        "the same as Conflagration for every physical hit, and the same nothing on any of them.",
      ),
      "Both teams' Greater Conflagration: a Ranger's stag and a foe Ranger's side by side, each with its patch, each rimmed in its team's colour by the renderer. One body in reach of both wears the status once, named for the first stag (#projectAuras): nothing on the body says which, and nothing needs to. A foe's same ritual never ends the Ranger's.",
    ],
  });
}

// 7 Winter ---------------------------------------------------------------------------
{
  const old = /** @type {Pt} */ ([64, 120]);
  const replaced = scene({
    ground: D.ending("winter", old, 0.5) + D.reachRing(STAG) + D.arrival("winter", STAG, 0.5),
    actors: [
      stagOf("winter", old, 1, C.friend, { under: "", fade: 0.5 }),
      ranger(ME, AWAY),
      stagOf("winter", STAG, 1, C.friend, { under: "" }),
    ],
    air: D.arrivalMotes(STAG, 0.5),
  });
  rows.push({
    name: "Winter: 5e, 2 s, 60 s; 198 s; elemental damage taken in reach is cold. The frost; the token; the replaced end",
    beats: [planting("winter"), arrival("winter"), standing("winter"), replaced],
    captions: [
      PLANT_CAP("the frost token"),
      ARRIVE_CAP("the frost, a drift with one star of frost lying on it"),
      STAND_CAP(
        "the frost",
        "the damage type taken is not on the wire either; an Elementalist's bolt hits as ever.",
      ),
      "The replaced end: a second Winter by the same team in reach ends the first as an expiry (#leaving, nothing sent). The old patch closes to its centre, 400 ms, while the new body's arrival plays beside the Ranger. The two are not paired: the old one leaves because its body is gone next snapshot, the new one arrives because it is first seen.",
    ],
  });
}

// 8 Tranquility ----------------------------------------------------------------------
{
  const Z = 0.1;
  const c = /** @type {Pt} */ ([PW / 2, PH / 2 + 6]);
  const vw = 1280 * Z,
    vh = 720 * Z;
  let reach = `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(D.REACH * Z)}" fill="#76c96f" fill-opacity="0.04" stroke="#76c96f" stroke-width="1.5" stroke-opacity="0.5"/>`;
  reach += `<rect x="${f(c[0] - vw / 2)}" y="${f(c[1] - vh / 2)}" width="${f(vw)}" height="${f(vh)}" fill="none" stroke="#d8dde3" stroke-width="1" stroke-dasharray="3 2"/>`;
  reach += D1.patch("tranquility", c, 1, 1);
  const rnd = prng(808);
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2,
      r = 40 + rnd() * 1100;
    reach += disc(
      c[0] + Math.cos(a) * r * Z,
      c[1] + Math.sin(a) * r * Z,
      1.6,
      i % 2 ? C.friend : C.foe,
      0.9,
    );
  }
  reach += ctext(c[0], c[1] + vh / 2 + 10, "the view, 1280 by 720 u", 8);
  reach += ctext(c[0], c[1] - D.REACH * Z - 4, "the reach, 1190 u", 8, "#76c96f");
  reach += ctext(c[0], PH - 6, "at 0.1 px/u: the patch is 8 px, the ring 238", 8);
  rows.push({
    name: "Tranquility: 15e, 2 s, 60 s; 99 s; enchantments on bodies in reach last 0.74 as long. The still water; the token; the reach",
    beats: [planting("tranquility"), arrival("tranquility"), standing("tranquility"), reach],
    captions: [
      PLANT_CAP("the still water token"),
      ARRIVE_CAP("the still water, a dark pool with one ripple and no more"),
      STAND_CAP(
        "the still water",
        "a shorter enchantment is a smaller durationSeconds on it, an amount, never drawn.",
      ),
      "The reach at 0.1 px/u: 1190 u is wider than the whole view, so nothing fills it. The renderer's ring is the only mark of the edge; the patch stays at the stag's feet, a body's width across. A fill or a tint that size would cover the arena and lie about the floor. Bodies in reach wear no mark (the aura walk is not asked for).",
    ],
  });
}

// 9 Nature's Renewal -----------------------------------------------------------------
{
  const stills = scene({
    ground:
      D.arrival("natures-renewal", [70, 120], 0.5) + D.ending("natures-renewal", [186, 120], 0.5),
    actors: [
      stagOf("natures-renewal", [70, 120], 1, C.friend, { under: "" }),
      stagOf("natures-renewal", [186, 120], 1, C.friend, { under: "", fade: 0.5 }),
    ],
    air:
      ctext(70, 174, "the arrival still", 8) +
      ctext(186, 174, "the end still", 8) +
      ctext(PW / 2, 210, "reduced motion: one frame each, the patch never animates", 8),
  });
  rows.push({
    name: "Nature's Renewal: 5e, 2 s, 60 s; 198 s; enchantments and hexes cast 1.7 as long in reach, upkeep doubled. The sprouts; the token; reduced motion",
    beats: [
      planting("natures-renewal"),
      arrival("natures-renewal"),
      standing("natures-renewal"),
      stills,
    ],
    captions: [
      PLANT_CAP("the sprouts token"),
      ARRIVE_CAP("the sprouts, three seedlings standing off a turf disc"),
      STAND_CAP(
        "the sprouts",
        "the longer cast is the cast bar's own, the doubled upkeep an amount on the bar.",
      ),
      "Reduced motion: the arrival is one still (the patch full, the gold ring at its middle width), the end one still (the patch at half), the patch never animates and the stag's bob is already 0 (#4428). Brambles' thorns and Quicksand's sink are one held frame each. The planting is a still at the cast's middle.",
    ],
  });
}

// 10 Equinox -------------------------------------------------------------------------
{
  const foeView = scene({
    ground: D.reachRing(STAND),
    actors: [
      stagOf("equinox", STAND, -1, C.foe),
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
    name: "Equinox (elite): 10e, 2 s, 15 s; 198 s; overcast in reach costs 10 more. The balance; the token; the foe's view",
    beats: [planting("equinox"), arrival("equinox"), standing("equinox"), foeView],
    captions: [
      PLANT_CAP("the balance token"),
      ARRIVE_CAP("the balance, day west and night east under a gold rim"),
      STAND_CAP("the balance", "overcast is an amount on the bar, never drawn."),
      "The same stag as the foe sees it: the ritual is neutral and nothing in it is hidden. The renderer rims the stag red (the Ranger's team as the foe reads it), the patch, the token and the ring are the same, and the Ranger (red bow) stands in reach of their own ritual like anyone else. No foe-only or team-only read anywhere on this board.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "the planting (the cast)",
  "the arrival (first sight of the body)",
  "standing, the same for both sides",
  "the payoff, the end, or the other read",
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
/** Two floors side by side, the kit on each. @param {{ fill: string, dark: string, light: string }} l @param {{ fill: string, dark: string, light: string }} r */
const twoFloors = (l, r, seed, /** @type {string} */ s1, /** @type {string} */ s2) =>
  halfFloor(l, seed, 0) + halfFloor(r, seed + 1) + kitHalf(0, s1) + kitHalf(PW / 2, s2);

/** The kit on half a floor, from `x0`: five patches, a stag, a sink and the thorns on a fallen foe. */
const kitHalf = (/** @type {number} */ x0, /** @type {string} */ sid) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const kd = at(90, 186);
  return scene({
    ground:
      D.patch("frozen-soil", at(26, 30)) +
      D.patch("winter", at(68, 30)) +
      D.patch("tranquility", at(108, 30)) +
      D.patch("conflagration", at(26, 68)) +
      D.patch("equinox", at(108, 68)) +
      D.sink(at(30, 150), 0.4),
    actors: [
      stagOf(sid, at(66, 124), 1, C.friend, { bar: false }),
      foe(kd, { down: true, bar: false, over: D.brambleThorns(kd, 0.6) }),
    ],
    air: D.sinkMote(at(30, 150), 0.4),
  });
};

{
  const pale = twoFloors(WET_SAND, HALL, 1102, "brambles", "muddy-terrain");
  const bright = twoFloors(HEAVENLY, SNOW, 1104, "quicksand", "winter");
  const b1 = /** @type {Pt} */ ([70, 118]),
    b2 = /** @type {Pt} */ ([150, 136]);
  const body1 = /** @type {Pt} */ ([206, 110]);
  const stack = scene({
    ground: D.reachRing(b1) + D.reachRing(b2),
    actors: [
      stagOf("brambles", b1),
      stagOf("muddy-terrain", b2, -1, C.foe),
      ally(body1),
      foe([40, 196]),
    ],
    air: ctext(PW / 2, 210, "a Ranger's Brambles and a foe's Muddy Terrain, 56 u apart", 8),
  });
  extraRow(
    rows.length,
    "The floors (the study floor and the Training Ground; the Isle's wet sand and the Hall; the Heavenly's marble and the Frozen's snow) and the stack",
    [
      [
        halfFloor(TRAIN, 1100) +
          kitHalf(0, "greater-conflagration") +
          kitHalf(PW / 2, "tranquility"),
        "The study floor and the Training Ground (right): every patch keeps its lit north-west rim and its shadow, and the token's ink disc holds it in the halo on any floor. The thorns and the sink are the two things that ever leave the stag's feet, and both sit at a body.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Hall (right): the sand patch is the one at risk on a pale floor, and its gold rim and dark spiral carry it; the frost's blue shade does the same for Winter. The mud and the still water are the darkest things on the board and read on anything light.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the Frozen's snow (right): the rime and the frost are a shade off both and live on their dark cracks, needles, shade and star; the sprouts and the embers are safe. The stag is gold on cream and is the renderer's concern (#4428), not this board's.",
        STUDY,
      ],
      [
        stack,
        "The stack: two stags in reach of one body. Each keeps its own patch and token and the renderer rims each in its team's colour; the patches never merge and no mark on the body counts rituals (both teams' bodies wear both statuses; none of that is drawn).",
        STUDY,
      ],
    ],
  );
}

{
  const ghost = spiritVocab(1).ghost;
  const spiritV = spiritVocab(1);
  const g = /** @type {Pt} */ ([64, 150]);
  const apart1 = scene({
    Z: 1,
    ground: D1.patch("brambles", [172, 150]) + spiritV.ring(g, 850),
    actors: [stagOf("brambles", [172, 150], -1, C.friend, {}, D1)],
    air:
      ghost(g, [1, 0]) +
      ctext(64, 180, "the binding ghost (board A)", 8) +
      ctext(172, 180, "the nature stag, 1 px/u", 8) +
      ctext(PW / 2, 210, "gold animal on a patch against a green-grey human on stakes", 8),
  });
  const kd = /** @type {Pt} */ ([44, 150]),
    coilAt = /** @type {Pt} */ ([124, 150]),
    bl = /** @type {Pt} */ ([204, 150]);
  const apart2 = scene({
    Z: 1,
    ground:
      D1.laid("barbed-trap", coilAt) +
      D1.patch("brambles", [124, 60]) +
      D1.patch("conflagration", [44, 60]) +
      D1.patch("greater-conflagration", [204, 60]),
    actors: [
      foe(kd, { down: true, bar: false, over: D1.brambleThorns(kd, 0.6) }),
      foe(bl, { bar: false, over: D1.bleed(bl, 1) + D1.lick(bl, 0.5) }),
    ],
    air:
      ctext(44, 184, "Brambles' thorns", 8) +
      ctext(124, 184, "I's coil", 8) +
      ctext(204, 184, "H's bleed and ember", 8) +
      ctext(44, 86, "embers", 8) +
      ctext(124, 86, "thorns", 8) +
      ctext(204, 86, "greater embers", 8),
  });
  const apart3 = scene({
    Z: 1,
    ground:
      D1.patch("frozen-soil", [44, 70]) +
      D1.patch("muddy-terrain", [124, 70]) +
      D1.patch("quicksand", [204, 70]) +
      D1.patch("winter", [44, 150]) +
      D1.patch("tranquility", [124, 150]) +
      D1.patch("natures-renewal", [204, 150]) +
      D1.patch("equinox", [124, 196]),
    actors: [],
    air:
      ctext(44, 94, "rime", 8) +
      ctext(124, 94, "mud", 8) +
      ctext(204, 94, "sand", 8) +
      ctext(44, 172, "frost", 8) +
      ctext(124, 172, "still water", 8) +
      ctext(204, 172, "sprouts", 8) +
      ctext(PW / 2, 216, "the ten at 1 px/u: the grip row, the seasons row, the balance", 8),
  });
  const c = /** @type {Pt} */ ([70, 150]);
  const fight = scene({
    Z: 1,
    ground: D1.reachRing([132, 120]) + D1.sink([184, 164], 0.4),
    actors: [
      stagOf("quicksand", [132, 120], 1, C.friend, {}, D1),
      ranger(c, [184, 110], {}, D1),
      caster([184, 164], c, {}, D1),
      foe([196, 92], { over: D1.strike([196, 92], c) }),
      ally([60, 190]),
    ],
    air:
      D1.sinkMote([184, 164], 0.4) +
      float([196, 92], "-21", FLOAT_HARM, 1) +
      float([184, 164], "-1", FLOAT_ENERGY, 1),
  });
  extraRow(
    rows.length + 1,
    "Reads apart at 1 px/unit: the stag against the binding ghost, the thorns against board I's coil and board H's marks, the ten against each other, and a ritual in a fight",
    [
      [
        apart1,
        "From the Ritualist's binding spirit: the stag is a gold animal on a patch of changed ground; the ghost is a green-grey human on stakes and chains and changes no ground. Their rings are both the renderer's green: the token in the halo and the patch tell the stag's ritual, the stance and the mark the ghost's.",
        STUDY,
      ],
      [
        apart2,
        "Brambles' thorns rise round a body lying down, green canes; board I's coil is iron lying flat at a trap that springs; board H's bleed is two drops and its ember a flame on a standing body. Conflagration's seven embers on ash against Greater Conflagration's nine round five white-hot under gold; neither is H's ember, which is never on the ground.",
        STUDY,
      ],
      [
        apart3,
        "The grip three: the rime is faceted and cracked, the mud is dark and printed, the sand is pale and grooved under gold. The cold two: the rime is a hard crust (grey-blue, facets, needles), the frost a soft drift (white, a star). The casting three: the still water is dark and ringed, the sprouts stand, the balance is split. Nothing is the Elementalist's ward ring or ice shard.",
        STUDY,
      ],
      [
        fight,
        "A Quicksand stag in a fight at game zoom: the Ranger shoots (board A's strike), the foe caster pays the sink at their feet; the ally and the Ranger would pay the same. The stag is the tallest thing on the floor, its halo token the one word for its ritual; the patch is 16 px.",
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
    "#5273 Ranger slice, board J: the ground rituals. The Ranger plants a stag, and the ground round it turns",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the stag ${String(D.STAG_TALL)} u tall, the reach 1190 u past every panel); reads-apart rows at 1 px/unit. Stag, halo, bar, reach ring, lying pose, bleed cue, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `gold ${RITUAL.gold}, light ${RITUAL.goldLight} (the stag's, #4430) · rime ${RITUAL.rime}, crack ${RITUAL.crack} · mud ${RITUAL.mud}, wet ${RITUAL.wet} · sand ${RITUAL.sand}, dark ${RITUAL.sandDark} · cane ${RITUAL.cane}, thorn ${RITUAL.thorn} · ash ${RITUAL.ash}, ember ${RITUAL.ember}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `snow ${RITUAL.snow}, shade ${RITUAL.snowShade} · still ${RITUAL.still}, mirror ${RITUAL.mirror} · turf ${RITUAL.turf}, sprout ${RITUAL.sprout} · day ${RITUAL.day}, night ${RITUAL.night} · elite rim ${RITUAL.elite} · the cues' own: drop ${TRAP.drop} (bleeding), Energy ${FLOAT_ENERGY} · H's venom ${VENOM.venom}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · patches 14 to 18 u, the token 7 u in the halo (r ${f(D.HALO_R)} u at ${f(D.HALO[1])} u, under the bar) · planting ring r 2 to 9 u · arrival ring 6 to 22 u, 400 ms · ends 400 and 500 ms, clods to r+8 · thorns to r+8 of the lying pose, 500 ms · sink 8 u, 300 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-rituals-study", svg, W);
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
