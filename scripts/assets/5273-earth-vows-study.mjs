// Study board for #5985: the Dervish's Earth Prayers, board D, the vows (the
// nine Earth Prayers skills board C left: the quiet enchantments, what fires
// from her swings, blocks and would-be knockdowns, the ends that give, the
// signet and the stance). It sits on board C's dust kit
// (`5273-earth-dust-study.mjs`, `earth-dust-vocab.mjs`) and adds, through
// `earth-vows-vocab.mjs`, the seven signs in their places, the swing's
// answers, the shield's catch, the ends that give, the signet's gift and the
// stance tooth. Row 0 is the family language, rows 1-9 the nine, then the
// reads apart, the stack, the floors, and the load with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/dervish.ts and statuses/dervish.ts:
//
//   skill                     cost  cast    recharge  worn                              what fires
//   Mystic Regeneration       15e   1/4 s   15 s      17 s, 3 pips per enchantment       nothing: the bar's pips
//   Fleeting Stability        5e    flash   10 s      6.8 s, +25% speed, no knockdown    a stopped knockdown ends it, silent
//   Vital Boon                5e    1 s     8 s       20 s, +88 max health               ends: heal 175 on her
//   Conviction                5e    flash   10 s      10 s, +10 armor while conditioned  ends: 1.8 conditions cured on her
//   Vow of Strength (elite)   5e    1/4 s   20 s      15 s                               every scythe attack: 22 slashing, adjacent
//   Sand Shards               10e   flash   10 s      30 s, four hits                    each scythe hit: 50 earth, other adjacent
//   Shield of Force           10e   flash   12 s      13 s, blocks the next attack       the block: adjacent attackers knocked down, Weakness 17 s
//   Signet of Pious Light     0e    1 s     20 s      none                               one Dervish enchantment off her; ally healed 126
//   Pious Concentration       10e   flash   10 s      17 s, a stance                     a guarded interrupt: one Dervish enchantment lost
//
// Output: docs/art/5273-earth-vows-study.png. Run from the repo root:
//   node scripts/assets/5273-earth-vows-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { ADJACENT, NEARBY, VOWS, earthVowsVocab } from "./earth-vows-vocab.mjs";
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

/** @typedef {[number, number]} Pt */
/** @typedef {import("./earth-vows-vocab.mjs").Vow} Vow */
/** @typedef {import("./earth-dust-vocab.mjs").Sign} Sign */
/** @typedef {{ under: string, over: string }} Mark */

const S = 2;
const PW = 250;
const PH = 220;
const L = earthVowsVocab(S);
const L2 = earthVowsVocab(2.6); // the close-ups
const L1 = earthVowsVocab(1); // game zoom
const WIDE = 1.15; // the panels that hold her among nearby foes, C's zoom
const LW = earthVowsVocab(WIDE);
const { BODY, EARTH, SAND, TRAIN, HALL, WET_SAND, SANDSTONE, TAU } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#e6edf3";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const EAST = /** @type {Pt} */ ([1, 0]);

/** The kit at a scale. @param {number} Z */
const kitAt = (Z) => (Z === S ? L : Z === 1 ? L1 : Z === WIDE ? LW : L2);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ at: Pt, team?: string, marks?: Mark[], enchanted?: boolean, bar?: boolean, scythe?: Pt,
 *   stance?: Pt, teeth?: boolean, tooth?: boolean, streaks?: Pt, cast?: number, float?: [string, string], seed?: number }} Actor
 */

/** A body at `Z` px/unit in draw order: the marks under it, the body, the marks over, the brass ring, the stance band, the bar. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const V = kitAt(Z);
  const [x, y] = o.at;
  const marks = o.marks ?? [];
  let s = "";
  if (o.streaks) s += V.streaks(o.at, o.streaks);
  if (o.enchanted) s += V.enchantRing(o.at);
  s += marks.map((m) => m.under).join("");
  s += body(x, y, Z, o.team ?? C.friend, BODY);
  s += marks.map((m) => m.over).join("");
  if (o.stance) {
    s += V.band(o.at);
    if (o.teeth) s += V.teeth(o.at, o.stance);
    if (o.tooth ?? true) s += V.tooth(o.at, o.stance, prng(o.seed ?? 7));
  }
  if (o.scythe) s += V.scythe(o.at, o.scythe);
  if (o.bar ?? true) {
    const w = 34 * Z,
      top = y - (BODY + 12) * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(4 * Z)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * 0.85)}" height="${f(4 * Z)}" fill="${BAR_FILL}"/>`;
  }
  if (o.cast !== undefined) {
    const w = 30 * Z,
      top = y + (BODY + 6) * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(3 * Z)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(3 * Z)}" fill="${CAST_FILL}"/>`;
  }
  if (o.float)
    s += text(
      x - o.float[0].length * 3 * Z * 0.5,
      y - (BODY + 16) * Z,
      o.float[0],
      7 * Z,
      o.float[1],
    );
  return s;
};

/** A panel scene: ground art, bodies back to front, then air art. @param {{ ground?: string, actors: Actor[], air?: string, Z?: number }} o */
const scene = (o) =>
  (o.ground ?? "") +
  [...o.actors]
    .sort((p, q) => p.at[1] - q.at[1])
    .map((a) => figure(a, o.Z ?? S))
    .join("") +
  (o.air ?? "");

const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
/** @type {string[]} */
const longNotes = [];
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (x + s.length * 4.75 > PW - 4) longNotes.push(s);
  return text(x, y, s, 9, C.ink);
};
/** A label centred under a body at `c`. @param {Pt} c @param {string} s */
const label = (c, s, drop = 34) => note(c[0] - s.length * 2.6, c[1] + drop, s);
/** A top-of-panel note, clear of the far foe's bar in the top-left corner. @param {string} s */
const topNote = (/** @type {string} */ s) => note(76, 16, s);
const foe = (/** @type {Pt} */ at, /** @type {Mark[]} */ ...marks) =>
  /** @type {Actor} */ ({ at, team: C.foe, marks });
const HEAL = "#7ee787";
const HURT = "#ff7b72";

/**
 * Her, wearing `vows` (and C's `dust` signs) at `Z`.
 * @param {Pt} at @param {Vow[]} vows @param {number} seed
 * @param {{ Z?: number, dust?: Sign[], k?: number, v?: Pt, extra?: Mark[], bar?: boolean, scythe?: Pt, cast?: number, float?: [string, string], stance?: Pt, teeth?: boolean, enchanted?: boolean }} [o]
 */
const her = (at, vows, seed, o = {}) => {
  const V = kitAt(o.Z ?? S);
  const worn = V.worn(at, vows, prng(seed), { dust: o.dust, k: o.k, v: o.v });
  return /** @type {Actor} */ ({
    at,
    enchanted: o.enchanted ?? (vows.length > 0 || (o.dust ?? []).length > 0),
    marks: [worn, ...(o.extra ?? [])],
    bar: o.bar,
    scythe: o.scythe,
    cast: o.cast,
    float: o.float,
    stance: o.stance,
    teeth: o.teeth,
    seed,
  });
};

// ---- positions ---------------------------------------------------------------------

const MID = /** @type {Pt} */ ([125, 108]);
/** The swing panels at 2x: her, three foes adjacent (under 40 u), one out of reach. */
const HER = /** @type {Pt} */ ([108, 112]);
const ADJ = /** @type {Pt[]} */ ([
  [172, 84],
  [60, 150],
  [142, 170],
]);
const FAR = /** @type {Pt} */ ([38, 64]);
/** The quiet casts at WIDE: C's layout, her among three nearby foes and one out of reach. */
const HERW = /** @type {Pt} */ ([118, 112]);
const NEARW = /** @type {Pt[]} */ ([
  [184, 86],
  [60, 88],
  [146, 172],
]);
const FARW = /** @type {Pt} */ ([228, 180]);
const toward = (/** @type {Pt} */ a, /** @type {Pt} */ b) => L.dir(a, b);
const ALL = /** @type {Vow[]} */ (["cap", "built", "brow", "knuckle", "shards", "buckler", "sole"]);
const SIX = /** @type {Vow[]} */ (["cap", "built", "brow", "knuckle", "shards"]);

/** Worn, close up. @param {Vow[]} vows @param {number} seed @param {string} s @param {{ dust?: Sign[], v?: Pt, extra?: Mark[], stance?: Pt, teeth?: boolean, air?: string }} [o] */
const wearing = (vows, seed, s, o = {}) =>
  scene({
    Z: 2.6,
    actors: [
      her(MID, vows, seed, {
        Z: 2.6,
        bar: false,
        dust: o.dust,
        v: o.v,
        extra: o.extra,
        stance: o.stance,
        teeth: o.teeth,
      }),
    ],
    air: (o.air ?? "") + note(18, 206, s),
  });

/** The quiet cast at 2x: her mid-cast among foes, the hem and the sign forming, no ring. @param {Vow[]} vows @param {number} k @param {number} cast @param {number} seed @param {string} s */
const quietCast = (vows, k, cast, seed, s) =>
  scene({
    Z: WIDE,
    actors: [
      her(HERW, vows, seed, { Z: WIDE, k, cast, scythe: [HERW[0] + 40, HERW[1]] }),
      ...NEARW.map((t) => foe(t)),
      foe(FARW),
    ],
    air: note(10, 16, "no ring, nothing lands") + note(18, 206, s),
  });

/** Two ends side by side, early and late. @param {(b: Pt, k: number, rnd: () => number) => string} end @param {number} seed @param {string} s @param {{ hem?: boolean }} [o] */
const ending = (end, seed, s, o = {}) => {
  const a = /** @type {Pt} */ ([72, 112]),
    b = /** @type {Pt} */ ([178, 112]);
  const hemOf = (/** @type {Pt} */ c, /** @type {number} */ k) =>
    o.hem === false ? L.hem(c, prng(seed + 9)) : L.crumbled(c, prng(seed), k);
  return scene({
    actors: [
      { at: a, bar: false, marks: [over(hemOf(a, 0.35) + end(a, 0.35, prng(seed + 1)))] },
      { at: b, bar: false, marks: [over(hemOf(b, 0.85) + end(b, 0.85, prng(seed + 2)))] },
    ],
    air: note(50, 180, "200 ms") + note(156, 180, "500 ms") + note(18, 206, s),
  });
};

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([62, 112]),
    b = /** @type {Pt} */ ([188, 112]);
  const g1 = /** @type {Pt} */ ([42, 110]),
    g2 = /** @type {Pt} */ ([112, 110]),
    g3 = /** @type {Pt} */ ([182, 110]);
  const tags =
    note(96, 34, "cap") +
    note(150, 62, "brow") +
    note(196, 100, "knuckle") +
    note(20, 100, "buckler") +
    note(204, 140, "shards") +
    note(204, 156, "built") +
    note(150, 178, "sole");
  rows.push({
    name: "Earth on a Dervish, board D: the quiet prayers crusted on in their places; no ring at the cast; the swing throws, the end gives",
    beats: [
      wearing(ALL, 1, "the seven, 2.6x", { air: tags }),
      scene({
        actors: [
          her(a, ["cap", "brow", "knuckle", "buckler", "sole"], 2, { bar: false }),
          her(b, ["built", "shards"], 3, { bar: false, dust: ["adrift", "barbs"] }),
        ],
        air:
          note(18, 30, "crown 0.85 r · brow 0.55 r · rims r+1..r+5") +
          note(18, 42, "the sole under the feet, r+1.4..r+3.4") +
          label(a, "outside and above", 50) +
          label(b, "on the hem, with C's", 50),
      }),
      scene({
        Z: 1,
        actors: [
          { at: g1, bar: true },
          her(g2, [], 4, { Z: 1, dust: ["adrift"] }),
          her(g3, SIX, 5, { Z: 1, dust: ["adrift"] }),
        ],
        air:
          label(g1, "bare", 28) +
          label(g2, "Dust Cloak", 28) +
          label(g3, "six worn", 28) +
          note(18, 206, "game zoom, 1 px per unit"),
      }),
      quietCast(["cap"], 0.5, 0.5, 6, "Mystic Regeneration, 0.25 s in"),
    ],
    captions: [
      "D's nine wear C's sand and no second material. Seven signs, each in its own place by height: the cap on the crown, the brow, the knuckle off the strong-side rim, the buckler off the shield side, four shards at the hem's joints, the hem built up with a lip, the sole under the feet.",
      "Height tells them apart, Earth's rule. Above the body: cap, brow. Off the rim: knuckle east, buckler west, the sole below. On the hem itself: the lip and lumps of Vital Boon, the shards between the lobes, beside C's cracks, grains and barbs. Nothing past r+6.",
      "The real Dervish wears six at once: the hem with five signs and Dust Cloak's grains. At game zoom the hem, the cap, the buckler and the knuckle read as shapes; the brow, the lip and the shards read as a heavier crust, and the icons name them.",
      "None of the nine bursts at the cast. The hem and the sign form on her over the cast (400 ms, as C's), and nothing runs to the foes: a closed ring is C's cast, and D has none. A quiet cast is the tell: a Dervish crusting over with no ring is wearing a vow.",
    ],
  });
}

// 1 Mystic Regeneration ----------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([72, 112]),
    b = /** @type {Pt} */ ([178, 112]);
  rows.push({
    name: "Mystic Regeneration (15e, 1/4 s, 15 s): 17 s, 3 pips of regeneration per enchantment on her, capped; the quietest of the nine",
    beats: [
      quietCast(["cap"], 0.55, 0.6, 100, "the cast: the cap forms, the middle lobe first"),
      wearing(["cap"], 101, "the cap: three lobes on the crown at 0.85 r"),
      scene({
        actors: [her(a, ["cap"], 102), her(b, ["cap", "built", "brow", "knuckle"], 103)],
        air: label(a, "one enchantment", 56) + label(b, "four", 56),
      }),
      ending((c, k, rnd) => L.capFall(c, k, rnd), 110, "the end: the cap comes off in three"),
    ],
    captions: [
      "The cast is 0.25 s and strikes nobody: the cast bar, then the hem and the cap crust on over 400 ms. No ring, no landing, nothing on the foes. Her status-applied is the only event, and her own marked hit of it draws nothing.",
      "Worn: the cap, three lobes crusted on the crown at 0.85 r, mirroring the hem, the middle one first. The crown is free on a Dervish: Divine Favor's brow is a Monk primary's and never on her. Nothing above r+6.",
      "Per enchantment: the mark alone. The regen is 3 pips per enchantment she wears, capped (statuses/dervish.ts:81), and no wire field carries the count; the bar's own pips are the cue. The cap is the same with one enchantment or four.",
      "The end: the cap comes off in three pieces, each dropping a little and gone, Earth's 600 ms; with it the hem if the cap owned it. Nothing is paid, nothing flies: no payoff message, only her status-expired.",
    ],
  });
}

// 2 Fleeting Stability ----------------------------------------------------------------
{
  const w = /** @type {Pt} */ ([150, 112]);
  const hammer = /** @type {Pt} */ ([72, 104]);
  rows.push({
    name: "Fleeting Stability (5e, flash, 10 s): 6.8 s, 25% faster and cannot be knocked down; a stopped knockdown ends it, in silence",
    beats: [
      quietCast(["sole"], 0.6, 0, 200, "the flash: the sole lands under her feet"),
      wearing(["sole"], 201, "moving east, 2.6x: the sole and its trail", { v: EAST }),
      scene({
        actors: [
          { at: hammer, team: C.foe, scythe: undefined },
          {
            at: w,
            enchanted: true,
            float: ["-38", HURT],
            marks: [over(L.hem(w, prng(202)) + L.soleSplit(w, 0.5, prng(203)))],
          },
        ],
        air:
          L.swingFlash(hammer, w) +
          note(10, 16, "the hit lands; the knockdown does not") +
          note(18, 206, "a knockdown stopped: the sole breaks"),
      }),
      ending((c, k, rnd) => L.soleCrumble(c, k, rnd), 210, "run out: the sole crumbles in three"),
    ],
    captions: [
      "A flash: the sole, a flat slab of crust under her feet at r+1.4 to r+3.4, lands whole with the hem forming. Straight where the hem is round: planted feet. No ring. The 25% speed shows nothing of its own on a standing body.",
      "Moving: four grains drop behind the sole along her travel (OnBodyFrame.moving, facing). That is the speed's one cue, and it is an enchantment's, not the stance streaks: the streaks draw only for a stance, and this is not one.",
      "A knockdown stopped: the sim skips it in silence (effects.ts:2849-2854) and pushes her status-removed under this id into the message of the skill that tried it; no float, no cue. Her mark's end IS the cue: the sole breaks in two under her and sinks, 600 ms, and she stays standing.",
      "Run out at 6.8 s, or stripped by a foe, or lost to Pious Concentration: the sole crumbles in three as every Earth mark. Only the stopped knockdown splits it: a render-side OnBodyFrame.stoppedKnockdown, set when her status-removed arrives in a skill message whose skill knocks down (no wire change).",
    ],
  });
}

// 3 Vital Boon ------------------------------------------------------------------------
{
  rows.push({
    name: "Vital Boon (5e, 1 s, 8 s): 20 s, +88 maximum health; when it ends she is healed 175, a message of its own under this id",
    beats: [
      quietCast(["built"], 0.6, 0.6, 300, "the cast, 1 s: the hem builds up"),
      wearing(["built"], 301, "the lip at 0.66 r, lumps on the middle lobes"),
      scene({
        Z: 2.6,
        actors: [
          {
            at: MID,
            bar: true,
            enchanted: true,
            float: ["+175", HEAL],
            marks: [over(L2.hem(MID, prng(302)) + L2.builtFall(MID, 0.5, prng(303)))],
          },
        ],
        air: note(18, 206, "the heal: the build-up sinks into the hem"),
      }),
      scene({
        Z: WIDE,
        actors: [
          {
            at: HERW,
            enchanted: false,
            float: ["+175", HEAL],
            marks: [over(LW.crumbled(HERW, prng(304), 0.5) + LW.builtFall(HERW, 0.5, prng(305)))],
            scythe: [HERW[0] + 40, HERW[1]],
          },
          ...NEARW.map((t) => foe(t)),
          foe(FARW),
        ],
        air:
          note(10, 16, "nothing flies") +
          note(18, 206, "the end with foes near: theirs is nothing"),
      }),
    ],
    captions: [
      "A 1 s cast, the only slow one: the cast bar runs and the hem builds up over it, the lip first, then the lumps. +88 maximum health is the bar's; no ring. More body, more sand: the hem grown is the +max health.",
      "Worn: the hem built up. A lip of crust along the hem's inner edge at 0.66 r and three small lumps on the middle lobes' tops at 0.57 r. On the hem, so it reads with the hem at game zoom as a thicker band at the feet.",
      "The end heals her 175: an impact under this id with her own hit carrying healed and healedFor. The heal is Earth's material, not Holy's light: the build-up sinks into the hem and is taken in, the lip fading, the lumps sliding onto the lobes and gone. The float is the renderer's.",
      "Beside C's ends: C's hem throws a piece to each foe it struck; Vital Boon's throws nothing, whoever is near. Her hem crumbles at her feet as every end's. Nothing straight leaves her: a straight line is an end that strikes.",
    ],
  });
}

// 4 Conviction ------------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([72, 112]),
    b = /** @type {Pt} */ ([178, 112]);
  const blindOn = (/** @type {Pt} */ c, /** @type {number} */ alpha, /** @type {number} */ Z) =>
    kitAt(Z).faceBand(c, EAST, prng(401), alpha);
  rows.push({
    name: "Conviction (5e, flash, 10 s): 10 s, 2.6 pips per condition on her, +10 armor while she has one; when it ends 1.8 of her conditions are cured",
    beats: [
      quietCast(["brow"], 0.6, 0, 400, "the flash: the brow sets"),
      wearing(["brow"], 402, "the brow at 0.55 r; Blind on her beside it", {
        extra: [over(blindOn(MID, 1, 2.6))],
      }),
      scene({
        Z: 2.6,
        actors: [
          {
            at: MID,
            bar: true,
            enchanted: true,
            marks: [
              over(
                L2.hem(MID, prng(403)) + blindOn(MID, 0.35, 2.6) + L2.browFall(MID, 0.5, prng(404)),
              ),
            ],
          },
        ],
        air: note(18, 206, "the cure: the brow drops, the cue with it"),
      }),
      scene({
        actors: [her(a, ["brow"], 405, { extra: [over(blindOn(a, 1, S))] }), her(b, ["brow"], 406)],
        air: label(a, "conditioned: +10 armor", 56) + label(b, "clean", 56),
      }),
    ],
    captions: [
      "A flash: the brow, one lump set on the face at 0.55 r, straight up, with the hem. The place is free on a Dervish (Divine Favor is a Monk primary's). No ring. A set brow: the condition borne.",
      "Worn: the brow, above whatever condition cue she carries (Blind's band at the eyes, Burning's flames, the renderer's). The regen per condition is the bar's pips; nothing drawn counts.",
      "The end cures 1.8 conditions on her: an impact under this id whose only effect removes statuses, so it needs removalHits: true (#5374) or it makes no hit; her hit's removedIds names the cured. The brow drops down the face and goes; the condition's own cue goes with it.",
      "The +10 armor while conditioned shows nothing: the mark is the same clean or conditioned. No wire field says it, and the client could read her conditions off the snapshot (a render-side OnBodyFrame.conditioned); not asked for. The condition's own cue is the tell.",
    ],
  });
}

// 5 Vow of Strength -------------------------------------------------------------------
{
  const v = toward(HER, ADJ[0] ?? HER);
  const swing = (/** @type {boolean} */ hit, /** @type {number} */ seed) =>
    scene({
      ground: L.sandArc(HER, v, 0.6, prng(seed)),
      actors: [
        her(HER, ["knuckle"], seed + 1, { bar: true }),
        ...ADJ.map((t, i) => foe(t, over(i === 0 && hit ? L.reapBite(HER, [t], t) : ""))),
        foe(FAR),
      ],
      air:
        L.reap(HER, [ADJ[0] ?? HER], { others: ADJ.slice(1), blade: hit }) +
        topNote(hit ? "hit: the bite and the arc" : "missed: the arc still throws"),
    });
  const g = /** @type {Pt} */ ([110, 110]);
  const gv = toward(g, [170, 90]);
  rows.push({
    name: "Vow of Strength (elite, 5e, 1/4 s, 20 s): 15 s; every scythe attack, hit, miss or block, deals 22 slashing to the adjacent foes, a message under this id",
    beats: [
      wearing(["knuckle"], 500, "the knuckle off the strong-side rim, r+1..r+3.5"),
      swing(true, 510),
      swing(false, 520),
      scene({
        Z: 1,
        ground: L1.sandArc(g, gv, 0.6, prng(530)),
        actors: [
          her(g, ["knuckle"], 531, { Z: 1 }),
          foe([170, 90]),
          foe([84, 140]),
          foe([136, 146]),
          foe([200, 160]),
          foe([40, 60]),
        ],
        air:
          L1.reap(g, [[170, 90]], {
            others: [
              [84, 140],
              [136, 146],
            ],
          }) + note(18, 206, "game zoom: an open arc is a swing"),
      }),
    ],
    captions: [
      "Worn: the knuckle, two lumps packed off the rim on her strong side (the screen's east, as every hem sign is the screen's), r+1 to r+3.5, with the glint on each: the elite's, as Ebon's and the armours'. The cast is quiet: 0.25 s, no ring.",
      "Every scythe swing (bearer-attacks, statuses/dervish.ts:104-125) is 22 slashing to every adjacent foe, its own message. The answer: an open arc of grains thrown along the reap from her feet out to 40 u in 300 ms. Steel's arc with Earth's grains, the bite is the swing's own.",
      "A missed swing: no bite on the target, the reap's ghosts alone, and the arc still throws, because the splash still lands (hit, miss or block alike). The damage floats on the adjacent foes are the renderer's. The arc is open at both ends: a closed ring is a cast.",
      "Game zoom: a Dervish swinging with an open fan of sand at her feet. One arc per swing, gone in 300 ms, nothing on the ground after. It never closes, so it never reads as C's cast ring; and the knuckle names the vow when she stands.",
    ],
  });
}

// 6 Sand Shards -----------------------------------------------------------------------
{
  const hit = ADJ[0] ?? HER;
  const others = ADJ.slice(1);
  rows.push({
    name: "Sand Shards (10e, flash, 10 s): 30 s or four scythe hits; each hit deals 50 earth to the other adjacent foes, a message under this id; the fourth ends it",
    beats: [
      wearing(["shards"], 600, "four shards standing in from the hem's joints"),
      scene({
        actors: [
          her(HER, ["shards"], 601, { bar: true }),
          foe(hit, over(L.reapBite(HER, [hit], hit))),
          ...others.map((t) => foe(t)),
          foe(FAR),
        ],
        air:
          L.reap(HER, [hit], { others }) +
          L.shardFlight(hit, others, 0.6, prng(602)) +
          topNote("a hit: shards from the struck foe"),
      }),
      scene({
        Z: 2.6,
        actors: [
          {
            at: MID,
            team: C.foe,
            bar: true,
            float: ["-50", HURT],
            marks: [over(L2.shardStuck(MID, toward(MID, [40, 60])))],
          },
        ],
        air: note(18, 206, "landed: a shard across the near rim, 300 ms"),
      }),
      scene({
        actors: [
          her(HER, [], 603, {
            bar: true,
            extra: [over(L.shardsFall(HER, 0.5, prng(604)))],
            enchanted: false,
          }),
          foe(hit, over(L.reapBite(HER, [hit], hit))),
          ...others.map((t) => foe(t)),
        ],
        air:
          L.reap(HER, [hit], { others }) +
          L.shardFlight(hit, others, 0.4, prng(605)) +
          topNote("the fourth hit") +
          note(18, 206, "the fourth hit: shards fly, the mark comes loose"),
      }),
    ],
    captions: [
      "Worn: four shards, sharp slivers standing in from the hem's joints, 0.72 r to 0.46 r, between the lobes. Sharp where the lobes are round: the thing that will be thrown. A flash, no ring at the cast.",
      "Each scythe hit (onAttackHit, statuses/dervish.ts:135-158) throws 50 earth at the other adjacent foes, its own message. The answer: a shard flies straight from the struck foe to each other foe in reach; none to the struck one. The bite is the swing's.",
      "Landed: the shard lies across the foe's near rim for 300 ms, the damage float the renderer's. No condition, so nothing stays. Straight lines from a foe to foes: Sand Shards; straight lines from her: C's end.",
      "The count is not on the wire, so the mark stays whole, four shards, until the fourth hit's status-expired in that hit's message: endedBySwing for a swing, spentBy for an attack skill. Then the shards come loose and drop with that hit's flight. A countdown would need StatusView.hitsLeft; named, not asked for.",
    ],
  });
}

// 7 Shield of Force -------------------------------------------------------------------
{
  const att = ADJ[0] ?? HER;
  const burstA = L.shieldBurst(HER, [att], 0.3, prng(700));
  const burstB = L2.shieldBurst([40, 60], [MID], 0.8, prng(701));
  const g1 = /** @type {Pt} */ ([62, 112]),
    g2 = /** @type {Pt} */ ([176, 112]);
  rows.push({
    name: "Shield of Force (10e, flash, 12 s): 13 s, blocks the next attack; at the block the adjacent attackers are knocked down and Weakened 17 s, a message under this id",
    beats: [
      wearing(["buckler"], 702, "the buckler off the shield-side rim, r+1.5..r+5"),
      scene({
        actors: [
          her(HER, ["buckler"], 703, { bar: true }),
          foe(att),
          ...ADJ.slice(1).map((t) => foe(t)),
          foe(FAR),
        ],
        air:
          L.swingFlash(att, HER) +
          L.guardFlare(HER, toward(HER, att), ADJ) +
          burstA.air +
          topNote("the block: flare, buckler flies"),
      }),
      scene({
        Z: 2.6,
        ground: burstB.ground,
        actors: [{ at: MID, team: C.foe, bar: true, marks: [] }],
        air: note(18, 206, "the attacker: Earth's knockdown, crack and dust"),
      }),
      scene({
        Z: 1,
        actors: [
          her(g1, [], 704, {
            Z: 1,
            extra: [over(L1.bucklerFall(g1, 0.5, prng(705)))],
            enchanted: false,
          }),
          foe([g1[0] + 30, g1[1] - 14]),
          her(g2, [], 706, {
            Z: 1,
            extra: [over(L1.bucklerFall(g2, 0.5, prng(707)))],
            enchanted: false,
          }),
          foe([g2[0] + 52, g2[1] - 46]),
        ],
        air:
          L1.guardFlare(g1, toward(g1, [g1[0] + 30, g1[1] - 14])) +
          L1.guardFlare(g2, toward(g2, [g2[0] + 52, g2[1] - 46])) +
          label(g1, "melee: knocked", 30) +
          label(g2, "ranged: no one adjacent", 30) +
          note(18, 206, "game zoom: the shield off, caught or run out"),
      }),
    ],
    captions: [
      "Worn: the buckler, a plate of crust standing off the rim on her shield side (the screen's west), r+1.5 to r+5, three studs, its outer edge lit. The widest thing a Dervish wears and still under r+6. A flash: no ring.",
      "The block: attack-blocked on her draws the generic guard flare (#5392, combat-feedback.ts:444) as under every block; it stays. The shield's own answer, bearer-blocks, is one message under this id: a piece of the buckler flies to each adjacent attacker as the mark comes off.",
      "On each attacker: Earth's knockdown, the 26 u crack and the dust ring running out at its feet (the strikes board's), Weakness's own cue, the lying pose the engine's. The piece lands, the crack opens: 300 ms, then the dust settles with the body.",
      "The catch and the end are one beat: her status-expired (triggers.ts:675) and the knockdowns come in the bearer-blocks message, so spentBy is dervish.shield-of-force; run out it is null and the buckler crumbles. A ranged attack blocked has no adjacent attacker: the flare plays, the buckler comes apart at her side, no piece flies.",
    ],
  });
}

// 8 Signet of Pious Light -------------------------------------------------------------
{
  const ally = /** @type {Pt} */ ([192, 88]);
  const a = /** @type {Pt} */ ([108, 112]);
  rows.push({
    name: "Signet of Pious Light (0e, 1 s, 20 s): one Dervish enchantment comes off her; the target ally is healed 126; it recharges 75% faster if one came off",
    beats: [
      scene({
        actors: [
          her(a, ["built"], 800, { cast: 0.6, scythe: [a[0] + 40, a[1]] }),
          { at: ally },
          foe(FAR),
        ],
        air: note(18, 206, "the cast, 1 s: Vital Boon on her; the ally waits"),
      }),
      scene({
        actors: [
          {
            at: a,
            enchanted: false,
            marks: [],
            scythe: [a[0] + 40, a[1]],
          },
          { at: ally },
          foe(FAR),
        ],
        air:
          L.release(a, { k: 0.5, others: [ally, FAR] }) +
          L.gift(a, ally, 0.45, prng(801)) +
          topNote("the spend: grains, a piece flies"),
      }),
      scene({
        Z: 2.6,
        actors: [
          {
            at: MID,
            bar: true,
            float: ["+126", HEAL],
            marks: [over(L2.settle(MID, [40, 200], 0.4, prng(802)))],
          },
        ],
        air: note(18, 206, "the gift lands: a piece of her hem sinks in"),
      }),
      scene({
        actors: [
          { at: a, enchanted: false, marks: [], scythe: [a[0] + 40, a[1]], cast: 1 },
          { at: ally, float: ["+126", HEAL] },
          foe(FAR),
        ],
        air: topNote("nothing to remove") + note(18, 206, "no enchantment on her: the float alone"),
      }),
    ],
    captions: [
      "A signet, 1 s, no energy. Nothing forms on her: the signet wears nothing. The cast bar and her hem, here Vital Boon's, are what the ally sees before the cast lands. The slow recharge if nothing came off is the bar's.",
      "A spend by a signet is a spend: her status-removed and casterRemoved in the signet's own message, so B's release plays, the grains leaving her (B's ring is the spend, whoever spends), and the stripped mark ends under it with no end beat of its own (C's releasedBy, Decision 4). One piece goes to the ally.",
      "On the ally: the piece settles on the near rim and sinks in, 400 ms, the heal float (healed, healedFor on the ally's hit) the renderer's. Earth's heal is material given. On a green body a piece lands and stays a moment; on a red one, C's, it splits, blinds or snares.",
      "With no Dervish enchantment on her, casterRemoved is empty: no grains, no piece, the heal float alone. Vital Boon stripped this way still pays its 175, a later message under its own id: the build-up sinks (row 3), after the grains. Two messages, two beats.",
    ],
  });
}

// 9 Pious Concentration ---------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([66, 112]),
    b = /** @type {Pt} */ ([184, 112]);
  const mes = /** @type {Pt} */ ([198, 64]);
  const g1 = /** @type {Pt} */ ([70, 110]),
    g2 = /** @type {Pt} */ ([180, 110]);
  const mark1 = L1.tooth(g2, EAST, prng(905));
  rows.push({
    name: "Pious Concentration (stance, 10e, flash, 10 s): 17 s; she cannot be interrupted, and each interrupt it swallows costs her one Dervish enchantment",
    beats: [
      wearing(["built"], 900, "the stance band with a sand tooth, over the hem", { stance: EAST }),
      scene({
        actors: [
          her(a, ["built"], 901, { stance: EAST }),
          her(b, ["built"], 902, { stance: EAST, teeth: true }),
        ],
        air: label(a, "Dervish", 56) + label(b, "D/W in Frenzy too", 56),
      }),
      scene({
        actors: [
          her(HER, [], 903, {
            cast: 0.45,
            stance: EAST,
            extra: [over(L.hem(HER, prng(904)) + L.builtFall(HER, 0.45, prng(906)))],
            enchanted: false,
          }),
          { at: mes, team: C.foe, cast: 1 },
        ],
        air:
          note(10, 16, "swallowed: her cast goes on") +
          note(18, 206, "Vital Boon comes off; no interrupt cue"),
      }),
      scene({
        Z: 1,
        actors: [
          {
            at: g1,
            stance: EAST,
            streaks: EAST,
            enchanted: true,
            marks: [over(L1.hem(g1, prng(907)) + L1.built(g1, prng(908)))],
            seed: 909,
          },
          { at: g2, stance: EAST, tooth: false, cast: 0.3 },
          { at: [222, 72], team: C.foe, cast: 1 },
        ],
        air:
          L1.spend(g2, EAST, mark1, 0.5) +
          label(g1, "moving: streaks", 30) +
          label(g2, "none to lose: it ends", 30) +
          note(18, 206, "game zoom"),
      }),
    ],
    captions: [
      "A stance, so it joins the renderer's band at r+1.25 (body-rings.ts:69, one band however many stances) and gets its own tooth: a lump of sand on the band's front, Earth's material on steel's band. Dark-edged, matte, round, where the Warrior's teeth are steel points.",
      "Beside a Warrior stance on a D/W: one band, Frenzy's three steel points and the sand tooth, 0.3 rad apart as the stances board spaces them. A sand lump among steel points is the Dervish's stance; the brass ring under both is her enchantments'.",
      "A guarded interrupt: the sim removes one Dervish enchantment and logs only its status-removed (effects.ts:1310-1319); interrupted is never logged, and the interrupt cue stays silent. The lost mark's own end beat plays under the band (here Vital Boon's build-up sinking, and its heal after). Enough: the player sees a prayer fall while her cast goes on.",
      "Moving: the streaks, the renderer's for every stance (body-rings.ts:232). With no enchantment to lose, the stance ends (its status-removed) and the interrupt lands: the stance's spend as the stances board draws it, and the renderer's interrupt cue. A wire event for the swallowed interrupt would be a game-core card; not asked for.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 9; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 4;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "worn, close up", "what fires", "the end"];

/** @type {string[]} */
const longCaptions = [];
let boardBody = "";

/**
 * @param {number} ri @param {string} title
 * @param {Array<[string, string, { fill: string, dark: string, light: string }]>} panels
 */
const boardRow = (ri, title, panels) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 12, "#d8dde3");
  panels.forEach(([art, cap, floor], bi) => {
    const n = wrapCaption(cap, PW, 11).length;
    if (n > CAPTION_LINES)
      longCaptions.push(
        `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
      );
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

rows.forEach((row, ri) => {
  boardRow(
    ri,
    row.name,
    row.beats.map((art, bi) => [art, row.captions[bi] ?? "", STUDY]),
  );
});

// 10 Reads apart ---------------------------------------------------------------------------
{
  const g = /** @type {Pt[]} */ ([
    [42, 100],
    [112, 100],
    [182, 100],
  ]);
  const de = /** @type {Pt} */ ([125, 108]);
  const p = /** @type {Pt} */ ([66, 118]),
    q = /** @type {Pt} */ ([170, 140]);
  const pf = /** @type {Pt} */ ([p[0] + 60, p[1] - 44]);
  const qa = /** @type {Pt} */ ([q[0] + 38, q[1] - 56]);
  boardRow(
    rows.length,
    "Reads apart: D's seven against C's seven at game zoom, Earth's own armour on a D/E, the sand tooth among steel teeth, an end that strikes against an end that gives",
    [
      [
        scene({
          Z: 1,
          actors: [
            { at: g[0] ?? de, bar: true },
            her(g[1] ?? de, [], 1000, {
              Z: 1,
              dust: ["cracks", "adrift", "barbs", "ghosts", "strands", "scales"],
            }),
            her(g[2] ?? de, ALL, 1001, { Z: 1 }),
          ],
          air:
            label(g[0] ?? de, "bare", 28) +
            label(g[1] ?? de, "C's seven", 28) +
            label(g[2] ?? de, "D's seven", 28) +
            note(18, 206, "game zoom"),
        }),
        "C's seven are all on or under the hem and the rim's south: black, barbs, ghosts, cracks. D's climb the body: the cap on the crown, the brow, the knuckle and the buckler off the flanks, the sole below. A Dervish crusted above the waist is wearing D.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [
            {
              at: de,
              bar: false,
              enchanted: true,
              marks: [
                L2.earthPlates(de, prng(1002)),
                L2.worn(de, ["cap", "built", "brow"], prng(1003)),
              ],
            },
          ],
          air: note(18, 206, "D/E: Armor of Earth over the cap, brow and lip"),
        }),
        "Earth's own armour on a Dervish with an Elementalist secondary: Armor of Earth's ochre plates on the shoulders, chest and nape, the hem in sand at the feet, the cap on the crown above the nape plate, the brow between. Ochre is the Elementalist's, sand hers; they share no pixel.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [
            {
              at: de,
              bar: false,
              enchanted: true,
              stance: EAST,
              teeth: true,
              marks: [over(L2.hem(de, prng(1004)))],
              seed: 1005,
            },
          ],
          air: note(18, 206, "the band: Frenzy's steel points, the sand tooth"),
        }),
        "On the band: steel points are the Warrior's (a point, a claw, a hammer head), and one round dark-edged lump of sand is the Dervish's. Material, not shape, tells them apart, as everywhere on this body: steel is the weapon's, sand is the prayer's.",
        STUDY,
      ],
      [
        scene({
          actors: [
            { at: p, marks: [over(L.crumbled(p, prng(1006), 0.3))] },
            foe(pf, over(L.split(pf, toward(pf, p), prng(1007)))),
            { at: q, enchanted: false, marks: [] },
            { at: qa, float: ["+126", HEAL] },
          ],
          air:
            L.piece(p, pf, 0.55, prng(1008)) +
            L.release(q, { k: 0.5, others: [qa] }) +
            L.gift(q, qa, 0.5, prng(1009)) +
            label(p, "C: Staggering Force ends", 44) +
            label(q, "D: the signet", 44),
        }),
        "An end that strikes (C): her hem crumbles and a piece flies straight to each foe it struck. An end that gives (D): the signet's grains leave her under B's ring and one piece flies to an ally. Same piece, same line; a red body or a green one, and what it does there.",
        STUDY,
      ],
    ],
  );
}

// 11 The stack ----------------------------------------------------------------------------
{
  const de = /** @type {Pt} */ ([125, 108]);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([36 + (i % 4) * 60, 64 + Math.floor(i / 4) * 86]);
  const b8 = /** @type {Pt} */ ([125, 104]);
  const r8 = (BODY + 8) * 2.6;
  boardRow(
    rows.length + 1,
    "The stack: the six-enchantment Dervish, everything at once with Armor of Earth, eight facings, the bar line",
    [
      [
        wearing(SIX, 1100, "six worn: the five and Dust Cloak, 2.6x", { dust: ["adrift"] }),
        "The real Dervish: Mystic Regeneration, Vital Boon, Conviction, Vow of Strength, Sand Shards and Dust Cloak. One hem, drawn by the first worn; five signs in five places; Dust Cloak's grains adrift in the middle. Crowded on the hem, clear above it.",
        STUDY,
      ],
      [
        scene({
          actors: [
            {
              at: de,
              bar: false,
              enchanted: true,
              marks: [
                L.earthPlates(de, prng(1101)),
                L.worn(de, ALL, prng(1102), { dust: ["adrift", "cracks"] }),
              ],
            },
          ],
          air: note(18, 206, "all seven, two of C's, Armor of Earth; in r+6"),
        }),
        "Everything at once, 2x: D's seven, C's cracks and grains, and Armor of Earth. The buckler reaches r+5, the knuckle r+3.5, the sole r+3.4, the cap and the plates stay inside the rim; the buckler, the knuckle and the sole cross the brass ring at r+3.25 and pass under it. Nothing above r+6.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: Array.from({ length: 8 }, (_, i) => {
            const c = cell(i);
            const ang = (i / 8) * TAU;
            return her(c, ["cap", "knuckle", "buckler", "sole"], 1110 + i, {
              Z: 1,
              scythe: [c[0] + Math.cos(ang) * 30, c[1] + Math.sin(ang) * 30],
            });
          }),
          air: note(18, 206, "eight facings: the marks stay, the scythe turns"),
        }),
        "Eight facings: the hem and D's signs never turn (C's rule: the hem and its signs are the screen's), so the knuckle is always east and the buckler west, whichever way she faces; only the scythe turns with facing. The strong side and the shield side are the screen's, not hers.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [her(b8, ALL, 1120, { Z: 2.6, bar: true })],
          air:
            `<circle cx="${f(b8[0])}" cy="${f(b8[1])}" r="${f(r8)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="4 4"/>` +
            note(18, 206, "r+8 dashed, the bar above; nothing crosses"),
        }),
        "The bands (#5883, #5652): the bar line at r+8, the body height r+8. The buckler stops at r+5, the knuckle at r+3.5, the sole at r+3.4; the cap is inside the rim. Only the swing's arc and the shards cross r+8, on the ground and in the air between bodies, and they are gone in 300 ms.",
        STUDY,
      ],
    ],
  );
}

// 12 Floors ---------------------------------------------------------------------------------
{
  const floors = /** @type {Array<[string, { fill: string, dark: string, light: string }]>} */ ([
    ["grass (Training Ground)", TRAIN],
    ["the hall", HALL],
    ["wet sand", WET_SAND],
    ["sandstone", SANDSTONE],
  ]);
  const c = /** @type {Pt} */ ([96, 112]);
  const t = /** @type {Pt} */ ([168, 80]);
  boardRow(
    rows.length + 2,
    "Floors: the stack worn, a Vow swing's arc and the sole on four floors",
    floors.map(([name, floor], i) => [
      scene({
        ground: L.sandArc(c, toward(c, t), 0.7, prng(1200 + i)),
        actors: [
          her(c, ["cap", "built", "knuckle", "shards", "sole"], 1210 + i, { bar: true }),
          foe(t, over(L.reapBite(c, [t], t))),
        ],
        air: L.reap(c, [t]) + note(18, 206, name),
      }),
      i === 0
        ? "On grass the sand is the palest thing on the floor and the dark edge carries every lump; the arc's grains read as a pale fan. The knuckle and buckler read against the dark floor beside the body, where the body's own dark does not help them."
        : i === 1
          ? "In the hall the floor is near the shade in tone; the grain over the shade line and the dark edge hold the lumps, and the arc reads by its grains more than its line. The glint on the knuckle is the only bright point."
          : i === 2
            ? "On wet sand the material is the floor's own colour. The dark edge and the shade line are everything: the hem, the sole and the arc survive by their edges. The sole's lit line and the buckler's studs do the most work here."
            : "On sandstone the floor is warmer than the sand and darker; the lumps read as pale on it and the arc's grains stand clear. The weakest mark on every floor is the lip; it is a line along the hem's edge, and the hem's own shape carries it.",
      floor,
    ]),
  );
}

// 13 Load and reduced motion ----------------------------------------------------------------
{
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([30 + (i % 8) * 28, 60 + Math.floor(i / 8) * 90]);
  const d1 = cell(2),
    d2 = cell(13);
  const t1 = cell(10),
    t2 = cell(5);
  const still = /** @type {Pt} */ ([125, 108]);
  const a = /** @type {Pt} */ ([72, 112]),
    b = /** @type {Pt} */ ([178, 112]);
  boardRow(
    rows.length + 3,
    "Load and reduced motion: an 8v8 with two Vow Dervishes swinging, what a swing costs, the arc at rest, the ends as stills",
    [
      [
        scene({
          Z: 1,
          ground:
            L1.sandArc(d1, toward(d1, t1), 0.5, prng(1300)) +
            L1.sandArc(d2, toward(d2, t2), 0.8, prng(1301)),
          actors: Array.from({ length: 16 }, (_, i) => {
            const c = cell(i);
            if (i === 2 || i === 13) return her(c, ["knuckle", "built"], 1310 + i, { Z: 1 });
            return i < 8 ? /** @type {Actor} */ ({ at: c }) : foe(c);
          }),
          air:
            L1.reap(d1, [t1]) +
            L1.reap(d2, [t2]) +
            note(18, 206, "8v8: two Vow Dervishes mid-swing"),
        }),
        "An 8v8 with two Vow Dervishes swinging every 1.75 s: at most two arcs alive at once, each 45 grains and one open line for 300 ms, and a shard flight per Sand Shards hit. Nothing of D persists on the ground; the worn marks are stills.",
        STUDY,
      ],
      [
        scene({
          actors: [her(HER, ["knuckle", "shards"], 1320, { bar: true }), ...ADJ.map((t) => foe(t))],
          ground: L.sandArc(HER, toward(HER, ADJ[0] ?? HER), 0.7, prng(1321)),
          air:
            L.shardFlight(ADJ[0] ?? HER, ADJ.slice(1), 1, prng(1322)) +
            note(10, 16, "the arc at its full alpha, 0.7 of its reach") +
            note(18, 206, "a swing's cost: one arc, two shards"),
        }),
        "A swing's cost: one arc (a path and 45 discs), two shard flights (two lines, two slivers), the renderer's own reap. Per worn mark: three to nine small polygons, drawn once and cached as every onBody still. The dearest thing is the buckler, nine points and three studs.",
        STUDY,
      ],
      [
        scene({
          ground: L.sandArc(still, EAST, 1, prng(1330), 1, true),
          actors: [her(still, ["knuckle", "sole"], 1331, { bar: true })],
          air: note(18, 206, "reduced motion: arc at rest, marks laid whole"),
        }),
        "Reduced motion as Earth's: the marks laid whole at once, no forming; the arc at rest at its reach, 40 u, for 300 ms, no run; the shards already landed; no fade on ground art (rm-ground-art: the crack and the dust ring hold, then go).",
        STUDY,
      ],
      [
        scene({
          actors: [
            {
              at: a,
              bar: false,
              marks: [over(L.hem(a, prng(1340)) + L.builtFall(a, 0.6, prng(1341)))],
              float: ["+175", HEAL],
            },
            {
              at: b,
              bar: false,
              marks: [over(L.hem(b, prng(1342)) + L.soleSplit(b, 0.6, prng(1343)))],
            },
          ],
          air:
            label(a, "the heal, held", 50) +
            label(b, "the split, held", 50) +
            note(18, 206, "reduced motion: the ends as stills, 600 ms"),
        }),
        "The ends as stills: one frame of the build-up half sunk, of the sole broken, of the cap's pieces on the ground, for the end's 600 ms. The guard flare and the floats are the renderer's and keep their own reduced-motion rules.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
if (longNotes.length > 0) {
  throw new Error(`notes past their panel edge:\n  ${longNotes.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Dervish slice, Earth Prayers board D: the vows. Sand crusted on in its place, no ring at the cast, the swing throws, the end gives",
    15,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit; close-ups 2.6x, game zoom 1x. Slice D1: the seven worn marks and their ends, the tooth; D2: the swing answers, the shield's catch, the signet's gift, the stance's spend. ${String(VOWS.length)} worn ids.`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `sand ${SAND.grain} over ${SAND.shade} (the scythe's pair) · edge ${EARTH.edge} · lit ${EARTH.rim} · glint ${L.TONE.glint} (Vow of Strength, elite) · crack ${EARTH.crack}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `the band ${L.STEEL.stance} at r+1.25 and the guard flare are the renderer's · no ochre, no granite, no light: the heal is sand taken in`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · cap 0.85 r · brow 0.55 r · lip 0.66 r · shards 0.72 to 0.46 r · knuckle and buckler r+1 to r+5 · sole r+1.4 to r+3.4 · arc 300 ms to ${String(ADJACENT)} u, never ${String(NEARBY)} · ends 600 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-earth-vows-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
