// Holy, Divine Favor: the signature study for Monk slice 5 of #5273, board B
// of two (the vows and the strips; board A is the favor, the heals, the boons
// and the watch). Row 0 is what this board adds to the Holy family language:
// the vow (board A's seal bound by a fillet, a soft gold band across the brow
// from temple to temple: a Divine Favor enchantment the Monk wears for
// itself), the pay (the vow's motes running from the seal to the casting
// hand, Energy being the hand's on every Holy board), the gather (Blessed
// Signet's mote threads from each maintained ally's parked ring mote back to
// the hand), the veil (a pale cap over the upper body no foe's spell sees
// through), the release (the Monk's own marks thinning as motes rise off
// them, then the bloom with no pour), the toll (the recharge paid at the
// hand slot), the gutter (a failed cast's light falling off the hand) and
// the quick (Peace and Harmony's seal with a running hand). Then twelve
// skills, four beats each: the cast, the worn or the target, the beat and
// the end or the case that tells the skill apart. Then the kit on four
// floors, the reads-apart panels with a 4v4 at game zoom, and the cases with
// reduced motion, no caster in view and after the ends.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (brass ring, health bar, cast bar, the violet hex arc). Numbers are the
// catalog's at rank 12 (`catalog/monk.ts`, `statuses/monk.ts`); the favor is
// `divineFavorHeal(12)` = 38 (`primary-attributes.ts`).
//
// `node scripts/assets/5273-holy-vow-study.mjs` writes
// docs/art/5273-holy-vow-study.png.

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
import { holyVowVocab } from "./holy-vow-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyVowVocab(S);
const K2 = holyVowVocab(2.4); // the close-ups
const K19 = holyVowVocab(1.9); // the 1.9x panels
const K1 = holyVowVocab(1); // game zoom
/** The kit at a zoom. @param {number} Z */
const kit = (Z) =>
  Z === S ? K : Z === 2.4 ? K2 : Z === 1.9 ? K19 : Z === 1 ? K1 : holyVowVocab(Z);
const { BODY, TRAIN, SNOW, WET_SAND, HEAVENLY, HOLY, TONE, R, castGlow, fallen, TAU } = K;

const BRASS = TONE.brass;
const VIOLET = TONE.violet;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The favor at rank 12. */
const FAVOR = 38;
/** The worn board's bloom for a heal that did not come from the sky: 4 u and a unit per 18 health, capped at the ladder's top. @param {number} hp */
const bloomU = (hp) => Math.min(14, 4 + hp / 18);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, flat?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
  if (o.flat !== undefined) return s + o.flat + (o.over ?? "");
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.elite) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, bar?: boolean, flat?: string }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** A mark placed on an actor. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

/** A friendly body at `b` with `health` wearing `marks`. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ally = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, health }, ...marks);
/** An enchanted friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ench = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** A hexed friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexed = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {number} [banked] @param {number} [health] @param {...Mark} marks */
const monk = (b, t, rnd, k = 0.6, banked = 0, health = 0.9, ...marks) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      health,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
    ...marks,
  );
/** The Monk after the cast, no glow. @param {Pt} b @param {number} [banked] @param {number} [health] @param {...Mark} marks */
const monkIdle = (b, banked = 0, health = 0.9, ...marks) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
    ...marks,
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** The renderer's number over a head, as a Mark. @param {Pt} b @param {string} s */
const num = (b, s, fill = "#ffffff", Z = S) => mark(kit(Z).figureText(b, s, fill));
/** A point above a body, for a cast on the Monk's own body. @param {Pt} b */
const up = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 3]);
/** The elite sigil on the Monk, as a Mark. @param {Pt} b */
const elite = (b, Z = S) => mark(kit(Z).eliteSigil(b));
/** A shared heal's bloom on a body: no pour, the bloom by the worn board's size, the settle. @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd */
const shared = (b, hp, k, rnd, Z = S) => {
  const KZ = kit(Z);
  return mark(KZ.bloom(b, k, 1, bloomU(hp)) + KZ.settle(b, 3, rnd, k));
};
/** The favor landing on a body, as a Mark. @param {Pt} b @param {number} [k] */
const favor = (b, k = 1.15, twice = false, Z = S) => mark(kit(Z).favor(b, k, 1, twice));

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const ALLY3 = /** @type {Pt} */ ([104, 86]);
const FOE = /** @type {Pt} */ ([212, 98]);

/** The Monk's own body, enchanted, idle. @param {Pt} b @param {Mark[]} marks */
const monkE = (b, ...marks) => ench(b, 0.9, ...marks);
/** The Monk's own body, enchanted, mid-cast toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {number} k @param {Mark[]} marks */
const monkEC = (b, t, rnd, k, ...marks) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      health: 0.9,
      enchanted: true,
      over: castGlow(b, t, rnd),
    }),
    ...marks,
  );
/** A body mid-cast at a zoom, glow toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {number} k @param {number} Z @param {Mark[]} marks */
const casterZ = (b, t, rnd, k, Z, team = C.friend, enchanted = false, ...marks) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team,
      cast: k,
      health: 0.85,
      enchanted,
      over: kit(Z).castGlow(b, t, rnd),
    }),
    ...marks,
  );
/** A foe mid-cast toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {number} k */
const foeCasting = (b, t, rnd, k) => casterZ(b, t, rnd, k, S, C.foe);
/** Straight up from a body at a zoom. @param {Pt} b @param {number} Z */
const upZ = (b, Z) => /** @type {Pt} */ ([b[0], b[1] - BODY * Z * 3]);
/** The `i`th hex pane worn still on the right shoulder. @param {Pt} b @param {number} i */
const stillPane = (b, i, Z = S) => {
  const KZ = kit(Z);
  const base = /** @type {Pt} */ ([b[0] + KZ.R * 0.26 * i, b[1] - KZ.R * 0.1 * i]);
  return KZ.hexPane(KZ.slot(base), 1);
};
/** `n` hex panes worn still. @param {Pt} b @param {number} n */
const panes = (b, n, Z = S) => {
  let s = "";
  for (let i = 0; i < n; i++) s += stillPane(b, i, Z);
  return mark(s);
};
/** A mark at `a` opacity. @param {Mark} m @param {number} a */
const dim = (m, a) =>
  /** @type {Mark} */ ({
    under: `<g opacity="${f(a)}">${m.under}</g>`,
    over: `<g opacity="${f(a)}">${m.over}</g>`,
  });
/** The release heal: the bloom with no pour by the worn board's ladder, the settle. @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd */
const releaseHeal = (b, hp, k, rnd, Z = S) => shared(b, hp, k, rnd, Z);
/** Energy's number, in the mote gold. @param {Pt} b @param {string} s */
const energy = (b, s, Z = S) => num(b, s, HOLY.mote, Z);

const ADJ = /** @type {Pt} */ ([174, 146]); // adjacent to ALLY

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  const b = /** @type {Pt} */ ([125, 122]);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  rows.push({
    name: "The vow language: the fillet, the vow paying, the gather, the veil, the release, the toll, the gutter, the quick",
    beats: [
      scene({
        Z: 2.4,
        actors: [
          casterZ(
            b,
            upZ(b, 2.4),
            rnd,
            0.5,
            2.4,
            C.friend,
            true,
            mark(K2.vow(b, 1, 0.7)),
            mark(K2.pay(b, 3, rnd, 0.65)),
          ),
        ],
        air: limitRing(b, 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.8, mark(K19.vow(trio[0]))),
          ench(trio[1], 0.8, mark(K19.hasteVow(trio[1]))),
          ench(trio[2], 0.8, mark(K19.veil(trio[2])), mark(K19.seal(trio[2]))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(
            trio[0],
            0.9,
            mark(K19.vow(trio[0], 1, 0.8)),
            mark(K19.pay(trio[0], 3, rnd, 0.9)),
            energy(trio[0], "+3", 1.9),
          ),
          ally(
            trio[1],
            0.9,
            mark(K19.gather([trio[2]], trio[1], rnd, 0.8)),
            energy(trio[1], "+3", 1.9),
          ),
          ench(trio[2], 0.8, K19.upkeep(trio[2])),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ally(
            trio[0],
            0.8,
            dim(K19.lamp(trio[0], "fill"), 0.45),
            mark(K19.seal(trio[0], 0.4, 0.45) + K19.release(trio[0], 2, 0.6, rnd)),
          ),
          ally(
            trio[1],
            0.9,
            mark(K19.toll(trio[1], 3, 0.15)),
            mark(K19.gutter(trio[1], rnd, 0.55)),
          ),
          ench(trio[2], 0.7, mark(K19.quick(trio[2], 0.3)), mark(K19.paneLift(trio[2], 2, 0.5))),
        ],
      }),
    ],
    captions: [
      "2.4x: the vow. A Divine Favor enchantment the Monk wears for itself: board A's seal bound by a fillet, a soft gold band across the brow, temple to temple, 0.62 r each side. As a Monk spell's cast begins it pays: three motes run from the seal to the casting hand.",
      "1.9x: the worn kinds. The vow (Divine Spirit, Blessed Aura, Scribe's Insight), the haste vow with two ticks slanting off the band, and the veil: a pale cap over the upper body inside the rim, hem 0.15 r above the centre. No foe's spell finds the face under it.",
      "1.9x: Energy is the hand's on every Holy board. The vow's pay, brow to hand, three motes, +3 (Scribe's Insight as a signet lands). The gather, Blessed Signet: a thread from each maintained ally's parked ring mote back to the Monk's hand, 3 Energy each.",
      "1.9x: the strips' tells. The release: a lamp and a seal thinning as motes leave them, the Monk's own enchantments spent. The toll, gold ticks over the hand slot, one per hex; the gutter, a failed cast's light falling off the hand. The quick: the seal with a running hand.",
    ],
  });
}

// 1 Divine Spirit -------------------------------------------------------------------------
{
  const rnd = prng(11);
  rows.push({
    name: "Divine Spirit: the vow that pays, 5 Energy off every Monk spell",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.8), ally(ALLY, 0.7), plain(FOE)] }),
      scene({
        actors: [
          monkE(CASTER, mark(K.vow(CASTER)), favor(CASTER, 1.1), num(CASTER, "+38", HOLY.light)),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkEC(
            CASTER,
            ALLY,
            rnd,
            0.3,
            mark(K.vow(CASTER, 1, 0.8)),
            mark(K.pay(CASTER, 3, rnd, 0.7)),
          ),
          ally(ALLY, 0.55),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            mark(K.vow(CASTER, 0.3, 0, 0.4) + K.leaving(CASTER, 0.55, rnd, 5)),
          ),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: a quarter second, 10 energy, 60 s recharge. Cast on the Monk's own body: the glow on the raised hand with no target to lean toward, the cast bar nearly full at once. Nothing is worn yet.",
      "worn: the vow, 11.4 s at 12. The fillet across the brow with the seal on it, the Monk's own enchantment ring under. The favor's drop lands on the Monk's brow a beat after the cast: the Monk is an ally of its own, and an enchantment is a spell. +38.",
      "the beat: every Monk spell costs 5 less. As an Orison's cast begins the vow flares and three motes run from the seal down to the casting hand: the vow pays. Nothing on the wire carries this; the client draws it from a Monk spell's cast by a bearer of the vow.",
      "the end: the clock. The fillet and the seal thin and 1 u motes leave upward off the brow, no higher than r+6; the ring goes with them. The next spell costs its whole price and the hand shows no motes: the brow dark is the read.",
    ],
  });
}

// 2 Blessed Aura --------------------------------------------------------------------------
{
  const rnd = prng(12);
  rows.push({
    name: "Blessed Aura: the maintained vow, Monk enchantments last 1.3x",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.5), ally(ALLY, 0.7), plain(FOE)] }),
      scene({
        actors: [
          monkE(CASTER, mark(K.vow(CASTER)), K.upkeep(CASTER), favor(CASTER, 1.1)),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkEC(
            CASTER,
            ALLY,
            rnd,
            1,
            mark(K.vow(CASTER, 1, 0.8)),
            K.upkeep(CASTER, -TAU / 8 + 0.6),
          ),
          ench(ALLY, 0.6, K.guard(ALLY, 0.5, { flare: 0.5 }), favor(ALLY, 0.6)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            mark(K.vow(CASTER, 0.3, 0, 0.4) + K.leaving(CASTER, 0.55, rnd, 5)),
          ),
          ench(ALLY, 0.6, K.guard(ALLY, 0.5)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 2 s, 10 energy, 2 s recharge, maintained: the only Divine Favor vow that is. On the Monk's own body, the glow on the raised hand, the cast bar at half.",
      "worn: the vow with the status board's upkeep mote circling the ring at r+3.25, once every 4 s, the read of maintained. The favor's drop on the Monk's brow. No clock: this lasts while the Monk pays the pip for it.",
      "the beat: a Monk enchantment lands on an ally, here a 50% guard, and lasts 1.3x at 12. On the Monk the vow flares as the cast lands; on the ally nothing is drawn differently, and the favor's drop is the guard's own. A longer life is read on the clock, not the body.",
      "the end: dropped, stripped or lost. The Monk lets it go, or cannot pay it and `upkeep-lost` names it: the fillet and the seal thin, the motes leave, the parked mote on the ring goes with them. The guard already cast keeps its lengthened time.",
    ],
  });
}

// 3 Holy Haste --------------------------------------------------------------------------------
{
  const rnd = prng(13);
  rows.push({
    name: "Holy Haste: the haste vow, Healing Prayers cast in half the time, ended by an enchantment",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.6), ally(ALLY, 0.6), plain(FOE)] }),
      scene({
        actors: [
          monkE(CASTER, mark(K.hasteVow(CASTER)), favor(CASTER, 1.1)),
          ally(ALLY, 0.6),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkEC(CASTER, ALLY, rnd, 0.9, mark(K.hasteVow(CASTER, 1, 0.9))),
          ally(ALLY, 0.45),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkEC(
            CASTER,
            ALLY,
            rnd,
            1,
            mark(K.hasteVow(CASTER, 0.3, 0, 0.4) + K.leaving(CASTER, 0.5, rnd, 5)),
          ),
          ench(ALLY, 0.6, K.lamp(ALLY, "fill"), favor(ALLY, 1.1)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 10 s recharge, on the Monk's own body: the glow on the raised hand, the cast bar past half.",
      "worn: the haste vow, 48 s at 12. The fillet and the seal with two short ticks slanting back off the band at 0.2 r each side: motion lines, speed. The favor's drop on the brow a beat after the cast; the enchantment ring under.",
      "the beat: a Healing Prayers spell casts in half its time. The cast bar runs twice as fast and the haste vow flares for the length of it, the ticks stretching with the flare; a 1 s Orison is half a second. The land is the healing board's as ever.",
      "the end: the Monk casts an enchantment, here a lamp onto an ally, and the vow ends as it lands: `bearer-uses-skill` with `endsWhenTriggered`, `status-expired`. The ticks and the fillet thin, the motes leave. Healing spells take their whole time again.",
    ],
  });
}

// 4 Scribe's Insight ----------------------------------------------------------------------------
{
  const rnd = prng(14);
  rows.push({
    name: "Scribe's Insight: the vow that pays 3 Energy for every signet",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, up(CASTER), rnd, 0.8, 0, 0.9, elite(CASTER)),
          ally(ALLY, 0.6),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkE(CASTER, elite(CASTER), mark(K.vow(CASTER)), favor(CASTER, 1.1)),
          ally(ALLY, 0.6),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkE(
            CASTER,
            elite(CASTER),
            mark(K.vow(CASTER, 1, 0.8)),
            mark(K.pay(CASTER, 3, rnd, 0.85)),
            energy(CASTER, "+3"),
          ),
          ally(ALLY, 0.85, K.heal(ALLY, 100, 0.8, rnd), num(ALLY, "+100", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkE(
            CASTER,
            elite(CASTER),
            mark(K.vow(CASTER, 1, 0.8)),
            mark(K.pay(CASTER, 3, rnd, 0.9)),
            mark(K.gather([ALLY, ALLY2], CASTER, rnd, 0.8)),
            energy(CASTER, "+9"),
          ),
          ench(ALLY, 0.8, K.upkeep(ALLY)),
          ench(ALLY2, 0.8, K.upkeep(ALLY2, -TAU / 8 + 1.1)),
        ],
      }),
    ],
    captions: [
      "the cast: a quarter second, 5 energy, 20 s recharge, elite: the sigil on the Monk. On the Monk's own body, the cast bar nearly full at once.",
      "worn: the plain vow, 30 s at 12, the same fillet and seal as Divine Spirit's, the favor's drop on the brow. The two are told apart by when they pay: Divine Spirit as a spell's cast begins, Scribe's Insight as a signet lands.",
      "the beat: a signet lands, here Signet of Devotion's 100 on an ally, and the Monk gains 3: an `energy-gain` on the Monk, three motes from the seal down to the hand with the vow flaring, +3 in the mote gold at the hand. No favor on the ally: a signet is not a spell.",
      "the case: Blessed Signet under Scribe's Insight. Two maintained allies' motes gather back to the hand, 6, and the vow pays its 3: one event, +9. The brow-to-hand thread is the vow's; the ring-to-hand threads are the signet's. Both end at the hand.",
    ],
  });
}

// 5 Blessed Signet ----------------------------------------------------------------------------------
{
  const rnd = prng(15);
  const kept = [ALLY, ALLY2, ALLY3];
  const keptBodies = (/** @type {number} */ k) =>
    kept.map((a, i) => ench(a, 0.8, K.upkeep(a, -TAU / 8 + i * 0.7 + k)));
  rows.push({
    name: "Blessed Signet: the gather, 3 Energy for every maintained enchantment, 19.8 at most",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.5), ...keptBodies(0)] }),
      scene({ actors: [monkIdle(CASTER), ...keptBodies(0.3)], air: limitRing(CASTER) }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, mark(K.gather(kept, CASTER, rnd, 0.75)), energy(CASTER, "+9")),
          ...keptBodies(0.6),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.8, K.lamp(ALLY, "fill")),
          ally(ALLY2, 0.7),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 2 s, no energy, 10 s recharge, on the Monk's own body, the glow on the raised hand. Three allies wear maintained enchantments, each with its parked mote on the ring at r+3.25: those are what the signet counts.",
      "the target: the Monk itself. Nothing is worn before the land and nothing after: a signet leaves no mark on the body and brings no favor. The dashed r+6 round the Monk is the study's.",
      "the land: 3 Energy per maintained enchantment, 9 here, 19.8 at most at 12. A mote thread from each parked mote back to the Monk's hand, five motes each, the status board's tie run the other way; one `energy-gain`, one number. The allies keep what they wear.",
      "the case: no maintained enchantment. The ally's lamp is timed, no mote on its ring, and the signet counts nothing: no thread, no number, nothing drawn but the cast. Two seconds for nothing is the signet's own risk, and the body says so by staying plain.",
    ],
  });
}

// 6 Spell Shield -----------------------------------------------------------------------------------------
{
  const rnd = prng(16);
  rows.push({
    name: "Spell Shield: the veil while the cast bar runs, every skill banked at the end",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.6), ally(ALLY, 0.7), plain(FOE)] }),
      scene({
        actors: [
          monkE(CASTER, mark(K.seal(CASTER)), favor(CASTER, 1.1)),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkEC(CASTER, ALLY, rnd, 0.5, mark(K.veil(CASTER)), mark(K.seal(CASTER))),
          ally(ALLY, 0.5),
          foeCasting(FOE, CASTER, rnd, 0.4),
        ],
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0.9,
            0.9,
            mark(K.seal(CASTER, 0.3, 0.4) + K.leaving(CASTER, 0.5, rnd, 4)),
          ),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 10 energy, 30 s recharge, on the Monk's own body; the glow on the raised hand, the cast bar past half. A foe Monk stands in range.",
      "worn, idle: the seal alone, 17 s at 12, the favor's drop, the ring. Spell Shield is a Divine Favor enchantment, so the brow is lit, but the veil is not up: between casts a foe's spell finds the Monk as ever.",
      "the beat: while the Monk's cast bar runs the veil is up, a pale cap over the upper body inside the rim, hem 0.15 r above the centre, light line along it. The foe's spell cannot take the Monk as its target: refused at activation, nothing arrives, nothing is drawn.",
      "the end: the seal thins and the motes leave; then the price. Every skill on the Monk's bar disabled 4.8 s at 12, `skill-disabled` for each: the mend board's banked hand on the weapon hand, the dark disc with the gold rim thinning as the time runs out.",
    ],
  });
}

// 7 Spell Breaker ------------------------------------------------------------------------------------------
{
  const rnd = prng(17);
  rows.push({
    name: "Spell Breaker: the veil worn on an ally for 14.6 s",
    elite: true,
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6, 0, 0.9, elite(CASTER)), ally(ALLY, 0.7), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ench(ALLY, 0.7, mark(K.veil(ALLY)), mark(K.seal(ALLY)), favor(ALLY, 1.1)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ench(ALLY, 0.7, mark(K.veil(ALLY)), mark(K.seal(ALLY))),
          foeCasting(FOE, ALLY, rnd, 0.45),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ally(
            ALLY,
            0.6,
            mark(K.veil(ALLY, 1, 0.3) + K.seal(ALLY, 0.3, 0.4) + K.leaving(ALLY, 0.5, rnd, 4)),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 15 energy, 45 s recharge, elite: the sigil on the Monk, the glow leaning toward the ally, the cast bar past half.",
      "worn: the veil up for 14.6 s at 12, the seal at the brow under it, the favor's drop, the ring. A veil on a body that is not casting is Spell Breaker's and only Spell Breaker's; Spell Shield's is up only with a cast bar.",
      "the beat: a foe casts at the veiled ally and cannot: the spell is refused at targeting, before any cast bar. Nothing crosses the floor, no float, no flash on the veil. The whole read is the veil standing; a foe who knows it casts at someone else.",
      "the end: the veil thins and the seal goes with the motes. An attack is not a spell: for the whole 14.6 s a foe's sword, arrow and the hexes already worn do their work; only new foe spells are turned. A stripped Spell Breaker ends the same way, early.",
    ],
  });
}

// 8 Contemplation of Purity ---------------------------------------------------------------------------------
{
  const rnd = prng(18);
  /** The Monk in trouble: two enchantments, two hexes, two conditions. @param {number} k the strip, 0 still */
  const troubled = (
    /** @type {number} */ cast,
    /** @type {number} */ k,
    /** @type {Mark[]} */ ...more
  ) =>
    wear(
      /** @type {Actor} */ ({
        x: CASTER[0],
        y: CASTER[1],
        team: C.friend,
        cast,
        health: 0.5,
        enchanted: k < 1,
        hexed: true,
        over: cast > 0 ? castGlow(CASTER, up(CASTER), rnd) : "",
      }),
      dim(K.lamp(CASTER, "fill"), 1 - k),
      mark(K.vow(CASTER, 1 - k * 0.7, 0, 1 - k)),
      ...more,
    );
  rows.push({
    name: "Contemplation of Purity: the release, a skill that spends the Monk's own enchantments for health and cleaning",
    beats: [
      scene({
        actors: [
          troubled(0.8, 0, K.conditions(CASTER, 2, rnd), panes(CASTER, 2)),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          troubled(
            0,
            0.6,
            K.conditions(CASTER, 2, rnd),
            panes(CASTER, 2),
            mark(K.release(CASTER, 2, 0.6, rnd)),
          ),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            /** @type {Actor} */ ({
              x: CASTER[0],
              y: CASTER[1],
              team: C.friend,
              health: 0.8,
              hexed: false,
            }),
            releaseHeal(CASTER, 128, 0.8, rnd),
            mark(K.paneLift(CASTER, 2, 0.6)),
            K.wipe(CASTER, 2, 0.6, rnd),
            num(CASTER, "+128", HOLY.light),
          ),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            /** @type {Actor} */ ({
              x: CASTER[0],
              y: CASTER[1],
              team: C.friend,
              health: 0.5,
              hexed: true,
            }),
            K.conditions(CASTER, 2, rnd),
            panes(CASTER, 2),
          ),
          ally(ALLY, 0.7),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: a quarter second, 5 energy, 10 s recharge, a skill, not a spell. The Monk in trouble: a lamp and a vow worn, two hex panes on the right shoulder, two smudges on the left, half health. Cast on the Monk's own body.",
      "the strip: both enchantments go at once, `status-removed` each on the Monk. The lamp and the vow thin while 1 u motes rise off them, eight for two marks, no higher than r+6; the ring goes. The hexes and the smudges have not moved yet.",
      "the land: 64 per enchantment lost at 12, 128 here, the bloom with no pour at 11.1 u by the worn ladder, the settle. One hex and one condition off per enchantment: the cleanse board's pane lift right, the palm's wipe left, two each. No favor: a skill is not a spell.",
      "the case: nothing worn to lose. Contemplation with no enchantment strips nothing, heals nothing and cleans nothing: the cast glow and the energy are all it costs. The panes and the smudges stay where they were, and the body says so by not changing.",
    ],
  });
}

// 9 Release Enchantments -------------------------------------------------------------------------------------
{
  const rnd = prng(19);
  const party = [ALLY, ALLY2, ALLY3];
  const wornMonk = (
    /** @type {number} */ cast,
    /** @type {number} */ k,
    /** @type {Mark[]} */ ...more
  ) =>
    wear(
      /** @type {Actor} */ ({
        x: CASTER[0],
        y: CASTER[1],
        team: C.friend,
        cast,
        health: 0.6,
        enchanted: k < 1,
        over: cast > 0 ? castGlow(CASTER, up(CASTER), rnd) : "",
      }),
      dim(K.lamp(CASTER, "fill"), 1 - k),
      mark(K.vow(CASTER, 1 - k * 0.7, 0, 1 - k)),
      ...more,
    );
  rows.push({
    name: "Release Enchantments: the release as a spell, the party healed for every Monk enchantment spent",
    beats: [
      scene({ actors: [wornMonk(0.8, 0), ally(ALLY, 0.5), ally(ALLY2, 0.7), ally(ALLY3, 0.6)] }),
      scene({
        actors: [
          wornMonk(0, 0.6, mark(K.release(CASTER, 2, 0.6, rnd)), favor(CASTER, 0.5)),
          ally(ALLY, 0.5),
          ally(ALLY2, 0.7),
          ally(ALLY3, 0.6),
        ],
      }),
      scene({
        actors: [
          ally(
            CASTER,
            0.75,
            releaseHeal(CASTER, 58, 0.8, rnd),
            favor(CASTER, 1.15),
            num(CASTER, "+58 +38", HOLY.light),
          ),
          ...party.map((p) =>
            ally(p, 0.8, releaseHeal(p, 58, 0.7, rnd), num(p, "+58", HOLY.light)),
          ),
        ],
        air: K.fan(CASTER, [CASTER, ...party], 0.85),
      }),
      scene({
        actors: [
          ally(
            CASTER,
            0.7,
            releaseHeal(CASTER, 29, 0.8, rnd),
            favor(CASTER, 1.15),
            num(CASTER, "+29 +38", HOLY.light),
          ),
          ...party.map((p) =>
            ally(p, 0.75, releaseHeal(p, 29, 0.7, rnd), num(p, "+29", HOLY.light)),
          ),
        ],
        air: K.fan(CASTER, [CASTER, ...party], 0.85),
      }),
    ],
    captions: [
      "the cast: a quarter second, 5 energy, 5 s recharge, a spell on the Monk's own body: the glow on the raised hand, the bar nearly full at once. The Monk wears a lamp and a vow, both Monk enchantments; the party stands about, hurt.",
      "the strip: both go, `status-removed` each, the motes rising off the lamp and the vow, the ring too. Then the favor's drop: Release is a spell on an ally, the Monk, so 38 falls onto the brow as the marks leave. Contemplation has no drop: the tell.",
      "the land: 29 per Monk enchantment lost at 12, 58 here, to every party member however far: the party board's fan from over the Monk's head to each chest, the bloom with no pour at 7.2 u on each. The Monk's own bloom too, the favor's flash at its brow. Four numbers and one more.",
      "the case: one enchantment lost. 29 to each, 5.6 u blooms, and still the favor's 38 on the Monk's brow: on a thin Release the favor is the bigger heal and the brow outshines the chest. The fan is as wide as ever; the amount is in the bloom, never in the band.",
    ],
  });
}

// 10 Withdraw Hexes --------------------------------------------------------------------------------------------
{
  const rnd = prng(20);
  rows.push({
    name: "Withdraw Hexes: every hex off an ally and its neighbours, the toll at the hand, the gutter at low rank",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.6, 0, 0.9, elite(CASTER)),
          hexed(ALLY, 0.5, panes(ALLY, 3)),
          hexed(ADJ, 0.6, panes(ADJ, 1)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          hexed(ALLY, 0.5, panes(ALLY, 3)),
          hexed(ADJ, 0.6, panes(ADJ, 1)),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER), mark(K.toll(CASTER, 4, 0.1))),
          ally(ALLY, 0.5, mark(K.paneLift(ALLY, 3, 0.6)), favor(ALLY, 1.1)),
          ally(ADJ, 0.6, mark(K.paneLift(ADJ, 1, 0.6))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER), mark(K.gutter(CASTER, rnd, 0.6))),
          hexed(ALLY, 0.5, panes(ALLY, 3)),
          hexed(ADJ, 0.6, panes(ADJ, 1)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 5 s recharge, elite. The target ally wears three hexes, the violet arc over its bar and three panes on the right shoulder; an adjacent ally wears one more. The glow leans toward the target; the neighbour is not pointed at.",
      "the target: one ally and every ally adjacent to it, 1.5 r around; the neighbour is inside. All their hexes go, however many: there is no count to read before the land. The dashed r+6 is the study's.",
      "the land: four panes lift softly off two right shoulders, half a radius and gone, no ray: not Smiting. The favor's drop on the target alone, not the neighbour. On the Monk the toll: four gold ticks over the hand slot, one per hex, the recharge 2 s longer each, fading as it is paid.",
      "the case: Divine Favor 4 or less, and half the casts fail, `spell-failed` on the Monk. The gutter: the cast glow goes out and five motes fall off the hand toward the feet, dimming. The panes stay, no favor, no toll: the energy is spent and the recharge runs as written.",
    ],
  });
}

// 11 Deny Hexes -----------------------------------------------------------------------------------------------
{
  const rnd = prng(21);
  rows.push({
    name: "Deny Hexes: one hex and one more for every Divine Favor skill of the Monk's recharging",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), hexed(ALLY, 0.5, panes(ALLY, 3)), plain(FOE)],
      }),
      scene({
        actors: [monkIdle(CASTER), hexed(ALLY, 0.5, panes(ALLY, 3)), plain(FOE)],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          hexed(ALLY, 0.5, mark(K.paneLift(ALLY, 2, 0.6) + stillPane(ALLY, 2)), favor(ALLY, 1.1)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.5, mark(K.paneLift(ALLY, 3, 0.6)), favor(ALLY, 1.1)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 12 s recharge. The ally wears three hexes. How many go depends on the Monk's bar, not the ally: one, and one more for each Divine Favor skill of the Monk's that is recharging, Deny Hexes itself among them as it lands.",
      "the target: one ally in spell range, hexed. Nothing is worn before the land and, past the favor's flash, nothing after. The count is read before either removal, so a bar with Deny Hexes alone recharging takes two.",
      "the land: two of three. Two panes lift and the third stays on the shoulder, still, the violet arc over the bar: Deny Hexes recharging and nothing else of Divine Favor on cooldown. The favor's drop on the brow. What is left reads beside what went.",
      "the case: a Monk who has just cast Divine Healing and Spell Shield, both recharging, takes four: all three panes lift, the arc goes, and the fourth was not there. The lift is the same shape; the count is the Monk's bar's, read nowhere on the body.",
    ],
  });
}

// 12 Peace and Harmony ---------------------------------------------------------------------------------------
{
  const rnd = prng(22);
  rows.push({
    name: "Peace and Harmony: three off, the quick worn, the Monk's Smiting banked 20 s",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8, 0, 0.9, elite(CASTER)),
          hexed(ALLY, 0.45, panes(ALLY, 2), K.conditions(ALLY, 3, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ally(
            ALLY,
            0.45,
            mark(K.paneLift(ALLY, 2, 0.6)),
            K.wipe(ALLY, 1, 0.6, rnd, { remaining: 2 }),
            favor(ALLY, 1.1),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ench(ALLY, 0.5, mark(K.quick(ALLY, 0.35)), dim(K.conditions(ALLY, 2, rnd), 0.5)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER, 0.95, 0.9, elite(CASTER)), ally(ALLY, 0.55), plain(FOE)],
      }),
    ],
    captions: [
      "the cast: a quarter second, 5 energy, 15 s recharge, elite. The ally wears two hexes and three conditions, five marks on two shoulders; the glow leans toward it, the cast bar nearly full at once.",
      "the land: 3.2 at 12, so three go, conditions or hexes in the order worn: both panes lift, one smudge wipes under the palm's stroke, two smudges stay, the arc goes. The favor's drop onto the brow. The quick is set as the panes clear.",
      "worn: the quick, 2.6 s at 12, the seal with a thin gold hand running round it from the centre out to 0.3 r, a clock that goes fast. The two smudges left run out nine tenths faster and thin as the hand goes round; the enchantment ring under for two and a half seconds.",
      "the price: all the Monk's Smiting Prayers disabled 20 s, `skill-disabled` for each. The banked hand on the weapon hand, the mend board's mark for a Monk whose own skills are locked by its own skill, here the longest it ever holds. The quick on the ally is long gone.",
    ],
  });
}

// ---- the board ----------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "worn / the target", "the beat", "the end / the case"];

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
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, row.captions[bi]);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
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
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, cap);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

// ---- the extra rows ------------------------------------------------------------------

/** The kit: a Monk paying its vow mid-cast, a veiled ally, a hex lift with the favor, the quick over fading smudges, on one floor. */
const kitOn = () => {
  const rnd = prng(1300);
  return scene({
    actors: [
      monkEC(
        CASTER,
        ALLY2,
        rnd,
        0.4,
        mark(K.vow(CASTER, 1, 0.8)),
        mark(K.pay(CASTER, 3, rnd, 0.7)),
        mark(K.toll(CASTER, 2, 0.3)),
      ),
      ench(ALLY, 0.7, mark(K.veil(ALLY)), mark(K.seal(ALLY))),
      ally(ALLY2, 0.6, mark(K.paneLift(ALLY2, 2, 0.5)), favor(ALLY2, 1.1)),
      ench(ALLY3, 0.6, mark(K.quick(ALLY3, 0.4)), dim(K.conditions(ALLY3, 2, rnd), 0.5)),
      plain(FOE),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(),
      "heavenly ground #e8dfc8: the hard case. The vow, the veil and the quick sit on the dark body and carry; the veil's cap is a fill on the skin, not the floor. The pay's motes cross skin only. The toll's ticks are the one gold on the pale: their white hearts do it.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "snow #7d8a8e: the grey floor. Nothing here touches the floor but the panes lifting past the rim and the favor's falling point, both board A's problems and both solved by a white heart. The veil's hem is read against the body's dark, not the snow.",
      SNOW,
    ],
    [
      kitOn(),
      "wet sand #878472: the floor is nearly the light's hue. On the body nothing changes. The fillet is the widest pale line on these boards, 1.4 u; it sits on skin and never leaves it, so the sand never meets it.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #3f6b3a: the dark floor, the easy case. Everything carries. The one thing to check is the veil's hem against the brass ring on an enchanted body: the hem stops 0.06 r inside the skin, 1 u clear of the ring at 1.4x.",
      TRAIN,
    ],
  ],
);

{
  const rnd = prng(1400);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const b = /** @type {Pt} */ ([125, 122]);
  /** The 4v4 at game zoom: a Monk paying its vow mid-cast, an ally veiled, one with panes lifting, one with the quick; a foe Monk refused. */
  const fourVfour = () => {
    const L = /** @type {Pt[]} */ ([
      [40, 70],
      [70, 110],
      [40, 150],
      [70, 190],
    ]);
    const Rr = /** @type {Pt[]} */ ([
      [200, 70],
      [170, 110],
      [200, 150],
      [170, 190],
    ]);
    return scene({
      Z: 1,
      actors: [
        casterZ(
          L[1],
          L[0],
          rnd,
          0.5,
          1,
          C.friend,
          true,
          mark(K1.vow(L[1], 1, 0.8)),
          mark(K1.pay(L[1], 3, rnd, 0.7)),
        ),
        ench(L[0], 0.7, mark(K1.veil(L[0])), mark(K1.seal(L[0]))),
        ally(L[2], 0.6, mark(K1.paneLift(L[2], 2, 0.5)), favor(L[2], 1.1, false, 1)),
        ench(L[3], 0.6, mark(K1.quick(L[3], 0.4))),
        plain(Rr[0]),
        casterZ(Rr[1], L[0], rnd, 0.3, 1, C.foe),
        plain(Rr[2]),
        plain(Rr[3]),
      ],
    });
  };
  extraRow(
    rows.length + 1,
    "Reads apart: the three brow marks; the veil against the guard; the two Energy threads; the 4v4",
    [
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.8, mark(K19.eye(trio[0]))),
            ench(trio[1], 0.8, mark(K19.vow(trio[1]))),
            ench(trio[2], 0.8, mark(K19.quick(trio[2], 0.3))),
          ],
        }),
        "1.9x: three seals, three frames. The eye's lid is an arc capping the seal at 0.22 r, 200° to 340°. The fillet is a band through the seal reaching the temples, 0.62 r each side, dipping at the ends. The quick's hand is one radial stroke to 0.3 r. Cap, band, hand.",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [ench(b, 0.8, K2.guard(b, 0.5), mark(K2.veil(b)), mark(K2.seal(b)))],
          air: limitRing(b, 2.4),
        }),
        "2.4x: a 50% guard and the veil on one body. The guard is a line on the top rim outside the skin, the guard board's. The veil is a fill inside the rim with a hem at 0.15 r above the centre: a cap, not a line, and it covers the seal rather than sitting beside it.",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ench(
              trio[0],
              0.9,
              mark(K19.vow(trio[0], 1, 0.8)),
              mark(K19.pay(trio[0], 3, rnd, 0.85)),
            ),
            ally(trio[1], 0.9, mark(K19.gather([trio[2]], trio[1], rnd, 0.85))),
            ench(trio[2], 0.8, K19.upkeep(trio[2])),
          ],
        }),
        "1.9x: the two Energy threads. The vow's pay runs inside one body, seal to hand, three motes on a short arc. The gather runs between bodies, from a parked ring mote to the Monk's hand, the status board's tie reversed. Both end at the hand, where Energy lives on Holy boards.",
        STUDY,
      ],
      [
        fourVfour(),
        "game zoom, 4v4. A Monk paying its vow as a spell begins, an ally veiled, one with two panes lifting under the favor's flash, one wearing the quick; a foe Monk's glow aimed at the veiled ally, nowhere to land. At r 14 px the fillet is a 9 px band, the hem a 1.3 px line.",
        STUDY,
      ],
    ],
  );
  extraRow(
    rows.length + 2,
    "Cases: a body in trouble at 2.4x, reduced motion, no caster in view, after the ends",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            wear(
              { x: b[0], y: b[1], team: C.friend, health: 0.3, enchanted: true, hexed: true },
              K2.conditions(b, 2, rnd),
              K2.guard(b, 0.5),
              K2.lamp(b, "fill", 0.45),
              mark(K2.veil(b)),
              mark(K2.seal(b)),
              mark(K2.paneLift(b, 1, 0.5)),
              favor(b, 1.05, false, 2.4),
            ),
          ],
          air: limitRing(b, 2.4),
        }),
        "2.4x: a body in trouble, all at once: hexed with a pane lifting, two conditions, a guard on the rim, a lamp at the heart side, the veil over the seal, the favor landing through it. The veil covers the brow and the shoulders; every other mark keeps its place.",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkEC(
              CASTER,
              ALLY,
              rnd,
              0.5,
              mark(K.vow(CASTER, 1, 1)),
              mark(K.pay(CASTER, 3, rnd, 1)),
            ),
            ally(ALLY, 0.5, mark(K.paneLift(ALLY, 2, 0.5)), favor(ALLY, 1)),
            ench(ALLY2, 0.6, mark(K.quick(ALLY2, 0))),
            plain(FOE),
          ],
        }),
        "reduced motion: the vow stands at full flare with its three motes parked at the hand, one frame. The panes stand half lifted, the favor's flash at the brow at its fullest. The quick's hand stands at twelve and does not run; the veil comes and goes in a step with the cast bar.",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(ALLY, 0.7, mark(K.veil(ALLY)), mark(K.seal(ALLY)), favor(ALLY, 1.1)),
            ally(ALLY2, 0.5, mark(K.paneLift(ALLY2, 3, 0.6)), favor(ALLY2, 0.5)),
            plain(FOE),
          ],
        }),
        "no caster in view: the Monk is off the left edge. The veil, the seal and the favor are the ally's own; the panes lift off the other on their own. The toll and the gutter are the Monk's and go with it: they are for the Monk's player, who always has the Monk in view.",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkIdle(CASTER, 0.15, 0.9, mark(K.vow(CASTER, 0.15, 0, 0.2))),
            ally(ALLY, 0.7, mark(K.veil(ALLY, 1, 0.2) + K.seal(ALLY, 0.2, 0.3))),
            ally(ALLY2, 0.6, mark(K.quick(ALLY2, 0.95, 0.2, 0.25))),
            plain(FOE),
          ],
        }),
        "after the ends: the vow's last 400 ms on the Monk's brow, its banked hand's rim down to its thinnest with the lock about to lift; the veil fading off the ally with the seal; the quick's hand at its last minute, nearly gone. Nothing is worn past the end; the brow goes dark.",
        STUDY,
      ],
    ],
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Holy (Monk Divine Favor): signature study for Monk slice 5 of #5273, board B of two, the vows and the strips, twelve skills",
    13,
  ) +
  text(
    LEFT,
    38,
    "A vow is the seal bound by a fillet, paying in motes to the hand. The veil is a pale cap no foe's spell sees through. The strips spend the Monk's marks.",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (hearts) · light #ffe9b0 (fillet, veil, seal) · gold #e8c060 (toll ticks, the quick's hand) · glow #f0d890 (halos) · mote #ffd978 (pay, gather, gutter, Energy numbers) · no edge anywhere",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "fillet 0.62 r each side, 1.4 u, dipping 0.22 r at the ends · haste ticks 2.2 u at ±0.2 r · veil inside 0.94 r, hem 0.15 r above centre, 1.3 u · quick's hand to 0.3 r · toll ticks 2.6 u, 1.6 u apart, at the hand slot",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `pay 3 motes, seal to hand · gather 3 motes per parked ring mote, to the hand · release 4 motes per mark, heal by the worn ladder · favor ${String(FAVOR)} on every spell, self included; none on a skill or signet`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const { out, bytes } = render("5273-holy-vow-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
