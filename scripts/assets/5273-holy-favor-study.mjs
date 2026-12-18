// Holy, Divine Favor: the signature study for Monk slice 5 of #5273, board A
// of two (the favor, the heals, the boons and the watch; board B is the vows
// and the strips). Row 0 is what this board adds to the Holy family
// language: the favor (the second heal every Monk spell on an ally brings,
// a white-hearted point falling from above the ring onto the brow, never a
// pour), the seal (a Divine Favor enchantment worn, at the brow, the one
// place no other Holy mark uses), the boon (the seal with two rays down to
// the shoulders, a Monk whose spells carry more; the rays flare to the hands
// when it pays), the eye (the seal under a gold lid, a watch kept on an ally
// that pays when it ends; the lid drops to close it) and the blaze (Divine
// Intervention's fatal blow turned at the brow). Then twelve skills, four
// beats each: the cast, the worn or the target, the beat and the end or the
// case that tells the skill apart. Then the kit on four floors, the
// reads-apart panels with a 4v4 at game zoom, and the cases with reduced
// motion, no caster in view and after the ends.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (brass ring, health bar, cast bar, the violet hex arc). Numbers are the
// catalog's at rank 12 (`catalog/monk.ts`, `statuses/monk.ts`); the favor is
// `divineFavorHeal(12)` = 38 (`primary-attributes.ts`).
//
// `node scripts/assets/5273-holy-favor-study.mjs` writes
// docs/art/5273-holy-favor-study.png.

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
import { holyFavorVocab } from "./holy-favor-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyFavorVocab(S);
const K2 = holyFavorVocab(2.4); // the close-ups
const K19 = holyFavorVocab(1.9); // the 1.9x panels
const K1 = holyFavorVocab(1); // game zoom
/** The kit at a zoom. @param {number} Z */
const kit = (Z) =>
  Z === S ? K : Z === 2.4 ? K2 : Z === 1.9 ? K19 : Z === 1 ? K1 : holyFavorVocab(Z);
const { BODY, TRAIN, SNOW, WET_SAND, HEAVENLY, HOLY, TONE, R, castGlow, fallen } = K;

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
/** The Monk's hand, where the cast glow and the returns end. @param {Pt} b */
const hand = (b) => /** @type {Pt} */ ([b[0] + R * 0.9, b[1] - R * 0.5]);
/** A point above a body, for a cast on the Monk's own body. @param {Pt} b */
const up = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 3]);
/** A foe wearing marks. @param {Pt} b @param {number} health @param {Mark[]} marks */
const foe = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, health }, ...marks);
/** A corpse at `d`, with marks. @param {Pt} d @param {Mark[]} marks */
const corpse = (d, ...marks) =>
  wear(
    /** @type {Actor} */ ({ x: d[0], y: d[1], team: C.friend, down: true, bar: false }),
    ...marks,
  );
/** The rise at `d`, `k` 0..1 up, past 1 fading, as an actor drawn flat. @param {Pt} d @param {number} k @param {Rnd} rnd @param {number} health */
const rising = (d, k, rnd, health, Z = S) =>
  /** @type {Actor} */ ({
    x: d[0],
    y: d[1],
    team: C.friend,
    health,
    bar: k >= 1,
    flat: kit(Z).rise(d, C.friend, k, rnd, 10),
  });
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
const D = /** @type {Pt} */ ([206, 172]); // the corpse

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
    name: "The favor language: the favor, the seal, the boon, the eye, the blaze; every Divine Favor mark at the brow",
    beats: [
      scene({
        Z: 2.4,
        actors: [ally(b, 0.75, K2.heal(b, 70, 0.9, rnd), favor(b, 1.1, false, 2.4))],
        air: limitRing(b, 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.8, mark(K19.seal(trio[0]))),
          ench(trio[1], 0.8, mark(K19.boon(trio[1]))),
          ench(trio[2], 0.8, mark(K19.eye(trio[2]))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, mark(K19.boon(trio[0], 1, 1))),
          ally(trio[1], 0.8, shared(trio[1], 51, 0.7, rnd, 1.9), favor(trio[1], 1.1, false, 1.9)),
          ally(trio[2], 0.8, K19.heal(trio[2], 100, 0.8, rnd)),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ally(trio[0], 0.8, K19.close(trio[0], 150, 0.7, rnd)),
          ally(trio[1], 0.8, K19.close(trio[1], 0, 1, rnd)),
          ally(trio[2], 0.2, mark(K19.blaze(trio[2], 1))),
        ],
      }),
    ],
    captions: [
      "2.4x: the favor. Every Monk spell on an ally brings a second heal after the spell's own, 38 at 12: a white-hearted point falls from under r+6, over the ring, onto the brow and opens a soft 0.16 r flash there. The spell's pour stays on the chest. No pour, no pool, no edge.",
      "1.9x: the three worn kinds, all at the brow, where no other Holy mark sits. The seal, 0.18 r soft gold with a white heart: a Divine Favor enchantment on the wearer. The boon: the seal with two rays down to the shoulders, a Monk whose spells carry more. The eye: the seal under a gold lid, a watch kept on an ally.",
      "1.9x: the boon's beat, the rays flaring out to the hands as the ally its spell touched blooms the boon's heal on the chest, 51 is 6.8 u, no pour of its own, with the favor's drop a beat after. Right, a signet's heal: the pour by the ladder, 100 is 9.6 u, and no drop. A signet is not a spell.",
      "1.9x: the watch's ends. The lid drops flat over the seal. Watchful Spirit's close opens the end bloom on the chest, 150 is 12.3 u; Watchful Healing run out closes on nothing; Divine Intervention's blaze, the fatal blow turned at the brow, a 0.45 r white flash with six soft rays, no edge, no ring.",
    ],
  });
}

// 1 Signet of Devotion -------------------------------------------------------------------
{
  const rnd = prng(11);
  rows.push({
    name: "Signet of Devotion: a heal that is not a spell, so no favor comes with it",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.5), ally(ALLY, 0.45), plain(FOE)] }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.45), plain(FOE)], air: limitRing(ALLY) }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.85, K.heal(ALLY, 100, 0.8, rnd), num(ALLY, "+100", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.85, K.heal(ALLY, 100, 1.3, rnd), num(ALLY, "+100", HOLY.light)),
          ally(
            ALLY2,
            0.8,
            K.heal(ALLY2, 70, 1.3, rnd),
            favor(ALLY2, 1.1),
            num(ALLY2, "+70 +38", HOLY.light),
          ),
        ],
      }),
    ],
    captions: [
      "the cast: 2 s, no energy, 5 s recharge. The glow on the hand toward the ally and the cast bar at half. A signet's cast is the same glow as a spell's; the difference comes at the land.",
      "the target: one ally in spell range, at any health. Nothing is worn before the land and nothing after; a signet heal leaves no mark on the body. The dashed r+6 is the study's.",
      "the land: 100 at 12, the healing board's pour at 9.6 u by the ladder onto the chest, the bloom, the settle, the pool. No drop onto the brow: the favor is a spell's and a signet is not a spell. One number.",
      "the case: an Orison on the next ally for contrast. The pour at 7 u, then the favor, 38 at 12, falling onto the brow a beat after it with its own number. Two lights say spell; one light says signet.",
    ],
  });
}

// 2 Divine Healing ------------------------------------------------------------------------
{
  const rnd = prng(12);
  const party = [CASTER, ALLY, ALLY2, ALLY3];
  rows.push({
    name: "Divine Healing: the Monk and everyone in earshot, the party board's spill, the favor on the Monk's own brow",
    beats: [
      scene({
        actors: [
          monk(CASTER, up(CASTER), rnd, 0.6),
          ally(ALLY, 0.5),
          ally(ALLY2, 0.6),
          ally(ALLY3, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.5), ally(ALLY2, 0.6), ally(ALLY3, 0.7), plain(FOE)],
        air: K.reachRing(CASTER, 118),
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            shared(CASTER, 51, 0.7, rnd),
            favor(CASTER, 1.1),
            num(CASTER, "+51 +38", HOLY.light),
          ),
          ...party
            .slice(1)
            .map((p) => ally(p, 0.75, shared(p, 51, 0.7, rnd), num(p, "+51", HOLY.light))),
          plain(FOE),
        ],
        air: K.spill(CASTER, 118, 0.7, 0.8),
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            shared(CASTER, 51, 0.8, rnd),
            favor(CASTER, 1.2),
            num(CASTER, "+51 +38", HOLY.light),
          ),
          plain(FOE),
        ],
        air: K.spill(CASTER, 118, 0.9, 0.7),
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 12 s recharge, on the Monk's own body: the glow on the raised hand with no target to lean toward, the cast bar at half. Three allies and a foe stand in earshot.",
      "the reach: everyone in earshot of the Monk, the Monk included, foes untouched. The study's reach ring stands at 118 u for the panel; in game it is 350 u, past any panel. No one wears anything yet.",
      "the land: 51 at 12 on every ally in earshot as the party board's spill, the light running out along the floor from the Monk's feet, each body it crosses blooming 6.8 u with the settle, no pour anywhere. The favor's drop lands on the Monk alone: the primary target is the Monk.",
      "the case: the Monk alone in earshot. The spill runs out to the reach over empty ground and only the Monk blooms, 51, with the favor's drop and its 38 onto the Monk's own brow. Two numbers on one body, one of them the favor's.",
    ],
  });
}

// 3 Heaven's Delight ---------------------------------------------------------------------
{
  const rnd = prng(13);
  const party = [ALLY, ALLY2, ALLY3, CASTER];
  rows.push({
    name: "Heaven's Delight: Divine Healing's twin, so it rains from one source instead of running along the floor",
    beats: [
      scene({
        actors: [
          monk(CASTER, up(CASTER), rnd, 0.6),
          ally(ALLY, 0.5),
          ally(ALLY2, 0.6),
          ally(ALLY3, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, up(CASTER), rnd, 0.95),
          ally(ALLY, 0.5),
          ally(ALLY2, 0.6),
          ally(ALLY3, 0.7),
          plain(FOE),
        ],
        air: K.fan(CASTER, party, 0.25, 0.9),
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            K.heal(CASTER, 51, 0.8, rnd),
            favor(CASTER, 1.1),
            num(CASTER, "+51 +38", HOLY.light),
          ),
          ally(ALLY, 0.75, K.heal(ALLY, 51, 0.8, rnd), num(ALLY, "+51", HOLY.light)),
          ally(ALLY2, 0.8, K.heal(ALLY2, 51, 0.8, rnd), num(ALLY2, "+51", HOLY.light)),
          ally(ALLY3, 0.85, K.heal(ALLY3, 51, 0.8, rnd), num(ALLY3, "+51", HOLY.light)),
          plain(FOE),
        ],
        air: K.fan(CASTER, party, 0.9, 0.9),
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, shared(CASTER, 51, 0.8, rnd)),
          ally(ALLY, 0.75, shared(ALLY, 51, 0.8, rnd)),
          ally(ALLY2, 0.8, shared(ALLY2, 51, 0.8, rnd)),
          ally(ALLY3, 0.85, shared(ALLY3, 51, 0.8, rnd)),
          plain(FOE),
        ],
        air: K.spill(CASTER, 118, 0.9, 0.7),
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 12 s recharge, on the Monk's own body, the same cast as Divine Healing's to the frame. The catalog gives the two the same numbers; the board gives them two lands.",
      "the source: in the last quarter of the cast the party board's rain source gathers, a bright point 46 u over the Monk's head, and the first thin bands lean toward every chest in earshot.",
      "the land: 51 at 12 on everyone in earshot, each with its own pour from the source, fanned, bloom, settle and pool by the ladder (51 is the ladder's floor, 7 u). The favor's drop lands on the Monk alone. Four pours at one instant is what no single heal does.",
      "the case, for the tell: Divine Healing at the same frame. Its light runs along the floor and blooms without pours; the Delight's falls from one point and pours. Same numbers, two skies: one from the ground up, one from above.",
    ],
  });
}

// 4 Blessed Light (elite) ----------------------------------------------------------------
{
  const rnd = prng(14);
  rows.push({
    name: "Blessed Light: a heal with one condition wiped and one hex lifted, and the favor",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.5, 0, 0.9, elite(CASTER)),
          hexed(ALLY, 0.4, K.conditions(ALLY, 1, rnd), mark(K.hexPane(K.slot(ALLY)))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          hexed(ALLY, 0.4, K.conditions(ALLY, 1, rnd), mark(K.hexPane(K.slot(ALLY)))),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          hexed(
            ALLY,
            0.8,
            K.heal(ALLY, 98, 0.8, rnd),
            K.wipe(ALLY, 1, 0.6, rnd),
            mark(K.paneLift(ALLY, 1, 0.5, 0)),
            favor(ALLY, 1.05),
            num(ALLY, "+98 +38", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          ally(ALLY, 0.85, K.heal(ALLY, 98, 1.7, rnd)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 0.75 s, 5 energy, 5 s recharge, the elite's sigil on the Monk. The ally carries one condition, the statuses board's smudge on the left shoulder, and one hex pane in the right shoulder slot under the violet arc.",
      "the target: one ally in spell range. Blessed Light takes the first condition and the first hex, whichever they are, and heals; nothing on the body says which will go, because any will.",
      "the land, all at once: the pour at 9.5 u for 98, the cleanse board's wipe lifting the smudge to grey motes under the palm's stroke, the hex pane lifting off the slot ungilded, the violet arc still over the bar this frame, and the favor's drop onto the brow, 38. Two numbers.",
      "after: the body plain, the last settle at 1.7 of its life, both shoulders clear, nothing worn. Blessed Light leaves no mark; the sigil stays on the Monk. An elite Orison that also cleans.",
    ],
  });
}

// 5 Boon Signet (elite) ------------------------------------------------------------------
{
  const rnd = prng(15);
  rows.push({
    name: "Boon Signet: a signet heal, and a boon on the Monk that waits for the next spell on another ally",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.5, 0, 0.9, elite(CASTER)),
          ally(ALLY, 0.5),
          ally(ALLY2, 0.5),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER), mark(K.boon(CASTER, 0.9))),
          ally(ALLY, 0.8, K.heal(ALLY, 68, 0.8, rnd), num(ALLY, "+68", HOLY.light)),
          ally(ALLY2, 0.5),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY2, rnd, 1, 0, 0.9, elite(CASTER), mark(K.boon(CASTER, 1, 1))),
          ally(ALLY, 0.8),
          ally(
            ALLY2,
            0.85,
            K.heal(ALLY2, 70, 0.7, rnd),
            K.endHeal(ALLY2, 84, 0.6, rnd),
            favor(ALLY2, 1.05),
            num(ALLY2, "+70 +84 +38", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monk(
            CASTER,
            up(CASTER),
            rnd,
            0.7,
            0,
            0.7,
            elite(CASTER),
            mark(K.boon(CASTER, 1)),
            K.heal(CASTER, 70, 0.4, rnd),
          ),
          ally(ALLY, 0.8),
          ally(ALLY2, 0.85),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, no energy, 6 s recharge, the sigil on the Monk, the glow toward the ally. Two allies stand in range; the second is who the boon will pay for.",
      "the land: 68 at 12 on the ally, the pour at 7 u, no favor: a signet. On the Monk the boon lights at the brow, the seal with two rays to the shoulders. It has no clock: it waits for the Monk's next Healing or Protection spell on another ally.",
      "the beat: an Orison on the second ally. The spell's pour at 7 u, the boon's 84 as the worn board's answer bloom on the same chest, 8.7 u, no second pour, and the favor's drop after. The rays flare out to the hands and the boon goes with the cast. Three numbers, three lights.",
      "the case: a spell on the Monk's own body does not spend it. Orison on the Monk pours, the favor lands on the Monk's brow, and the boon stays lit and unflared beside it. Only a Healing or Protection spell on another ally pays it out.",
    ],
  });
}

// 6 Divine Boon --------------------------------------------------------------------------
{
  const rnd = prng(16);
  rows.push({
    name: "Divine Boon: the maintained boon, a heal on every Protection or Divine Favor spell's ally for one energy each",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.3), ally(ALLY, 0.5), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER, 1, 0.9, mark(K.boon(CASTER)), K.upkeep(CASTER)),
          ally(ALLY, 0.5),
          plain(FOE),
        ],
        air: limitRing(CASTER),
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 1, 1, 0.9, mark(K.boon(CASTER, 1, 1)), K.upkeep(CASTER)),
          ench(
            ALLY,
            0.75,
            mark(K.seal(ALLY)),
            K.endHeal(ALLY, 51, 0.6, rnd),
            favor(ALLY, 1.05),
            num(ALLY, "+51 +38", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(
            CASTER,
            0,
            0.9,
            mark(
              K.boon(CASTER, 0.35, 0, 0.5) + K.holyMotes(K.sealAt(CASTER), 4, R * 0.35, rnd, 0.6),
            ),
          ),
          ench(ALLY, 0.8, mark(K.seal(ALLY))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 0.25 s, 5 energy, 10 s recharge, on the Monk's own body: a flick of the glow with no target to lean toward, the cast bar nearly full at once.",
      "worn: the boon at the brow, maintained: the renderer's upkeep mote at the upper left and the banked hand in the weapon-hand place, as every maintained enchantment on the bond board. No clock; it stays until the Monk drops it or the energy fails.",
      "the beat: a Protection or Divine Favor spell on an ally, here Spell Breaker (board B): the ally's own light is the seal; the boon's 51 opens as a bloom on the chest, 6.8 u, no pour, with the favor's drop. The rays flare to the hands. The Monk's one energy is the client's number, nothing on the body.",
      "the end: dropped, or the energy gone (upkeep-lost): the seal dims and the rays thin over 400 ms, four motes leaving upward inside r+6, the upkeep mote and the banked hand gone with it. The ally's seal is its own and stays.",
    ],
  });
}

// 7 Healer's Boon (elite) ----------------------------------------------------------------
{
  const rnd = prng(17);
  rows.push({
    name: "Healer's Boon: Healing Prayers spells in half the time and half again as big, the favor unchanged",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, up(CASTER), rnd, 0.3, 0, 0.9, elite(CASTER)),
          ally(ALLY, 0.5),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER), mark(K.boon(CASTER))),
          ally(ALLY, 0.5),
          plain(FOE),
        ],
        air: limitRing(CASTER),
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.95, 0, 0.9, elite(CASTER), mark(K.boon(CASTER, 1, 1))),
          ally(
            ALLY,
            0.85,
            K.heal(ALLY, 105, 0.8, rnd),
            favor(ALLY, 1.05),
            num(ALLY, "+105 +38", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER), mark(K.boon(CASTER))),
          ally(ALLY, 0.8, K.heal(ALLY, 70, 0.8, rnd), num(ALLY, "70: 7 u", HOLY.light)),
          ally(ALLY2, 0.85, K.heal(ALLY2, 105, 0.8, rnd), num(ALLY2, "105: 10 u", HOLY.light)),
        ],
      }),
    ],
    captions: [
      "the cast: 0.25 s, 5 energy, 10 s recharge, on the Monk's own body, the sigil on the Monk. The same flick of a cast as Divine Boon's; the sigil is the one difference before the land.",
      "worn: the same boon as Divine Boon's, not maintained: 46 s at 12, no upkeep mote and no banked hand, the sigil round the Monk. The two boons tell apart by the beat and the bands, not by the mark.",
      "the beat: an Orison, 70 made 105 by the boon's half again: the pour 10 u wide by the ladder instead of 7, landed in half the cast (the bar runs twice as fast). The favor's drop is 38 still; the boon's half again is the spell's and not the favor's. The rays flare with every Healing spell.",
      "the case, the tell: Orison plain on one ally and under the boon on the next, side by side. The ladder does the telling: a bigger heal is a wider light at any zoom. Nothing else about the two lands differs.",
    ],
  });
}

// 8 Smiter's Boon ------------------------------------------------------------------------
{
  const rnd = prng(18);
  rows.push({
    name: "Smiter's Boon: four seconds of the favor doubled for Smiting Prayers spells, which means spells on allies",
    beats: [
      scene({ actors: [monk(CASTER, up(CASTER), rnd, 0.3), ally(ALLY, 0.7), plain(FOE)] }),
      scene({
        actors: [monkIdle(CASTER, 0, 0.9, mark(K.boon(CASTER))), ally(ALLY, 0.7), plain(FOE)],
        air: limitRing(CASTER),
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 1, 0, 0.9, mark(K.boon(CASTER, 1, 1))),
          ench(ALLY, 0.8, K.honorHand(ALLY), favor(ALLY, 1.05, true), num(ALLY, "+76", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, FOE, rnd, 1, 0, 0.9, mark(K.boon(CASTER))),
          ally(ALLY, 0.7),
          foe(FOE, 0.5, mark(K.holyRay(K.feet(FOE), 6, 30, 1)), num(FOE, "-42", "#ffffff")),
        ],
      }),
    ],
    captions: [
      "the cast: 0.25 s, 25 energy, 90 s recharge, on the Monk's own body: the board's heaviest cost, for four seconds. The flick of a cast is the same as the other boons'.",
      "worn: the boon at the brow for 4 s at any rank, not maintained. The rays flare for Smiting Prayers spells only, and only when the spell lands on an ally; a smite on a foe leaves it still.",
      "the beat: a Smiting spell on an ally, Strength of Honor: the statuses board's honor on the hand, the brass ring, and the favor doubled: two drops side by side onto the brow, 76 at 12, one number. The boon's only work is the favor's size.",
      "the case: a smite on a foe, the Smiting board's 6 u ray onto the feet, gets nothing: the favor is for allies, the boon does not flare and no drop falls. A Monk who smites foes bought four seconds of nothing.",
    ],
  });
}

// 9 Watchful Healing ---------------------------------------------------------------------
{
  const rnd = prng(19);
  rows.push({
    name: "Watchful Healing: an eye with a breath for ten seconds, paying only if it is cut short",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.5), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, mark(K.eye(ALLY)), K.breath(ALLY, 3.4, rnd, 1, true)),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.8, K.close(ALLY, 102, 0.7, rnd), num(ALLY, "+102", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.7, K.close(ALLY, 0, 1, rnd)), plain(FOE)],
      }),
    ],
    captions: [
      "the cast: 1 s, 5 energy, 10 s recharge, on one ally in spell range: the glow toward the ally, the cast bar past half. Nothing lands on the chest: this spell heals later, or never.",
      "worn: the eye at the brow, 10 s, the lid open: the watch is kept. +3.4 regeneration at 12 as the worn board's breath, half the pips in motes, two parked along the skin. The brass ring says enchanted.",
      "the beat: ended early, by a strip or a replacement (status-removed, not expired): the lid drops flat over the seal and the end bloom opens on the chest, 102 at 12 is 9.7 u, with the settle. The watch paid because it was cut short.",
      "the case: the 10 s run out (status-expired): the lid closes on nothing. No bloom, no number; the breath stops with it. Watchful Healing pays only when cut short, which is the eye's whole tell: a watch is a promise about its end.",
    ],
  });
}

// 10 Watchful Spirit ---------------------------------------------------------------------
{
  const rnd = prng(20);
  rows.push({
    name: "Watchful Spirit: the maintained eye, a slower breath, and a heal at any end at all",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.5), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.5, mark(K.eye(ALLY)), K.breath(ALLY, 2, rnd, 1, true), K.upkeep(ALLY)),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.9, K.close(ALLY, 150, 0.7, rnd), num(ALLY, "+150", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.5, mark(K.eye(ALLY)), K.breath(ALLY, 2, rnd, 1, true), K.upkeep(ALLY)),
          ench(ALLY2, 0.6, mark(K.eye(ALLY2)), K.breath(ALLY2, 2, rnd, 1, true), K.upkeep(ALLY2)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast: 1 s, 15 energy, 5 s recharge, on one ally in spell range. The costliest watch, because it is kept: the energy stays pledged after the cast.",
      "worn: the eye, +2 regeneration as one parked mote, the renderer's upkeep mote at the ally's upper left and the Monk's banked hand holding it. Maintained: no clock, kept until dropped, stripped, or the Monk's energy fails.",
      "the beat: any end at all, dropped, stripped or the energy gone (upkeep-lost, then the heal): the lid drops and the end bloom opens, 150 at 12 is 12.3 u, the board's biggest end. A watch that always pays, which is how it differs from Watchful Healing's.",
      "the case: two watches kept. Two eyes, two upkeep motes, two in the Monk's hand (the renderer counts them). When the Monk's energy fails both close in one frame, two blooms at once; the Monk's hand opens.",
    ],
  });
}

// 11 Divine Intervention -----------------------------------------------------------------
{
  const rnd = prng(21);
  rows.push({
    name: "Divine Intervention: an eye that turns the one blow that would kill, and heals for it",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.3), ally(ALLY, 0.5), plain(FOE)] }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.35, mark(K.eye(ALLY))), plain(FOE)],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.08,
            mark(K.blaze(ALLY, 1)),
            K.endHeal(ALLY, 197, 0.5, rnd),
            num(ALLY, "+197", HOLY.light),
          ),
          plain(FOE),
        ],
        air: K.blowLine(FOE, ALLY),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.6, K.close(ALLY, 0, 1, rnd)), plain(FOE)],
      }),
    ],
    captions: [
      "the cast: 0.25 s, 5 energy, 30 s recharge, on one ally in spell range, the flick of a cast toward them. Best cast early on a body that will be hit; nothing shows what it is for until the blow.",
      "worn: the eye alone, 10 s: no breath, no upkeep. Blows that leave the ally alive pass through it untouched, no flare, no number of its own: the eye watches for exactly one thing.",
      "the beat: a blow that would kill. It is dropped whole: no damage, no number for it; the eye blazes at the brow, a 0.45 r white flash with six soft rays and no edge, and the end bloom opens at the ladder's top, 197 at 12 capped at 14 u. The eye is spent with it (status-expired).",
      "the case: 10 s pass and no blow was fatal: the lid closes on nothing, no bloom and no number. Only the killing blow is turned; a hundred that leave one health are not.",
    ],
  });
}

// 12 Unyielding Aura (elite) -------------------------------------------------------------
{
  const rnd = prng(22);
  rows.push({
    name: "Unyielding Aura: a rise at full health and energy, and the eye kept on the risen; when it closes, they fall",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, D, rnd, 0.5, 0, 0.9, elite(CASTER)),
          corpse(D, mark(K.vigil(D, 0.5, rnd, hand(CASTER)))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER, 1, 0.9, elite(CASTER)), rising(D, 0.75, rnd, 1), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1, 0.9, elite(CASTER)),
          ench(D, 1, mark(K.eye(D)), K.upkeep(D)),
          plain(FOE),
        ],
        air: limitRing(D),
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9, elite(CASTER)),
          corpse(D, mark(K.pinFlash(D, 0.7))),
          plain(FOE),
        ],
        air: K.eye(D, 0.5, 1, 0.6),
      }),
    ],
    captions: [
      "the cast: 3 s, 5 energy, 15 s recharge, on a dead ally in spell range, the sigil on the Monk: the party board's vigil from the Monk's palm, motes falling on the fallen and the pool gathering for the whole cast. Under rank 5 it fails half the time (spell-failed): the vigil just stops.",
      "the rise: the party board's land, the 14 u soft column standing on the corpse, the body upright inside it with its bar full: 100% health and 100% energy, the only rise on any Holy board that is whole. The Monk's hand banks a mote.",
      "worn: the eye on the risen, maintained: the upkeep mote at the upper left, the banked hand on the Monk. This eye is the aura: while it is kept the body stands. The sigil stays on the Monk.",
      "the end: dropped, stripped, or the energy gone: the lid closes and the body falls where it stands, a death with no death penalty and a corpse that can be used. The one watch whose close is a death; nothing heals, nothing blooms. The lid is the last to go.",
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

/** The kit: a boon paying, an eye with the favor landing, a seal with a breath, a watch closing, on one floor. */
const kitOn = () => {
  const rnd = prng(1300);
  return scene({
    actors: [
      monk(CASTER, ALLY, rnd, 1, 1, 0.9, mark(K.boon(CASTER, 1, 1)), K.upkeep(CASTER)),
      ench(ALLY, 0.7, mark(K.eye(ALLY)), K.endHeal(ALLY, 51, 0.6, rnd), favor(ALLY, 1.1)),
      ench(ALLY2, 0.8, mark(K.seal(ALLY2)), K.breath(ALLY2, 2, rnd, 1, true)),
      ally(ALLY3, 0.8, K.close(ALLY3, 102, 0.7, rnd)),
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
      "heavenly ground #e8dfc8: the hard case. Every mark here sits on the dark body, not the floor, so the brow marks carry; the blooms and the favor's flash are the ones to check, and their white hearts do it. The lid's deeper gold separates from the body's rim.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "snow #7d8a8e: the grey floor. The seal, boon and eye are read against the body and do not change; the end bloom's light edge is nearest the floor's value and the white heart carries it.",
      SNOW,
    ],
    [
      kitOn(),
      "wet sand #878472: the floor is nearly the light's hue. On the body nothing changes; the favor's falling point over the ring is the one mark that crosses the floor, and its white heart is why it has one.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #3f6b3a: the dark floor, the easy case. Everything carries. The one thing to check is the lid against the brass ring when a body is enchanted: 2 u of skin between them at 1.4x, 1.4 px at game zoom.",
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
  /** The 4v4 at game zoom: a Monk with the boon paying, the allies watched, sealed and favored, the foes plain with one smitten. */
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
        monk(L[1], L[0], rnd, 1, 1, 0.9, mark(K1.boon(L[1], 1, 1)), K1.upkeep(L[1])),
        ench(
          L[0],
          0.7,
          mark(K1.eye(L[0])),
          K1.endHeal(L[0], 51, 0.6, rnd),
          favor(L[0], 1.1, false, 1),
        ),
        ench(L[2], 0.8, mark(K1.seal(L[2])), K1.breath(L[2], 2, rnd, 1, true)),
        ally(L[3], 0.6, K1.close(L[3], 150, 0.7, rnd)),
        plain(Rr[0]),
        foe(Rr[1], 0.5, mark(K1.holyRay(K1.feet(Rr[1]), 6, 30, 1))),
        plain(Rr[2]),
        plain(Rr[3]),
      ],
    });
  };
  extraRow(
    rows.length + 1,
    "Reads apart: the brow against the shawl's point, the lamp and the guard; the three lights on one chest; the 4v4",
    [
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.8, K19.spotless(trio[0], "mind"), mark(K19.eye(trio[0]))),
            ench(trio[1], 0.8, K19.lamp(trio[1], "fill"), mark(K19.seal(trio[1]))),
            ench(trio[2], 0.8, K19.guard(trio[2], 45), mark(K19.eye(trio[2]))),
          ],
        }),
        "1.9x: the stacks. Spotless Mind's shawl with its 1 u white point at the brow under a watch's eye: the seal covers the point, the shawl still tells Spotless and the eye tells the watch. A heart-side lamp beside a seal: two places. A 50% guard on the top rim over an eye: the lid is 2 u inside the skin, the guard 1 u outside it.",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [ally(b, 0.8, K2.hook(b), favor(b, 0.55, false, 2.4))],
          air: limitRing(b, 2.4),
        }),
        "2.4x: the two drops. The bond board's held drop, a white point in a gold halo at the end of a Reversal's hook, curled in from the top rim, sits still; the favor's falling point, white heart and short mote trail, is on its way down the centre line and lands on the brow. One is a mark worn, the other is 300 ms in the air.",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ally(trio[0], 0.8, K19.heal(trio[0], 100, 0.8, rnd)),
            ally(trio[1], 0.8, K19.endHeal(trio[1], 100, 0.6, rnd)),
            ally(trio[2], 0.8, favor(trio[2], 1.1, false, 1.9)),
          ],
        }),
        "1.9x: the three Holy heals, 100 each, on three chests. The pour from the sky onto the chest, 9.6 u wide: a spell's own heal. The bloom with no pour, 9.6 u across: a heal that did not come from the sky, a boon's or a watch's. The favor's flash at the brow: the second heal a spell brings. Three sources, three places.",
        STUDY,
      ],
      [
        fourVfour(),
        "game zoom, 4v4. The Monk's boon flaring as a spell lands; one ally under the favor's flash with a bloom, one sealed with a parked mote, one closing a watch with the big bloom; a foe under a 6 u smite ray. At r 14 px the seal is a 2.5 px dot and the lid a 1.6 px arc: the brow reads as lit or not, and the bloom and the breath carry the rest.",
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
              K2.guard(b, 45),
              K2.lamp(b, "fill"),
              mark(K2.eye(b)),
              K2.breath(b, 2, rnd, 1, true),
              favor(b, 1.05, false, 2.4),
            ),
          ],
          air: limitRing(b, 2.4),
        }),
        "2.4x: a body in trouble, everything at once: hexed, two conditions on the left shoulder, a guard on the top rim, a lamp at the heart side, the eye at the brow with its breath, and the favor landing. Each Holy mark has its own place and none sits on another; the brow was the last place free, and this board takes it.",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkIdle(CASTER, 0, 0.9, mark(K.boon(CASTER, 1, 1))),
            ally(
              ALLY,
              0.85,
              K.heal(ALLY, 70, 1, rnd),
              favor(ALLY, 1),
              num(ALLY, "+70 +38", HOLY.light),
            ),
            ally(ALLY2, 0.8, K.close(ALLY2, 150, 1, rnd)),
            plain(FOE),
          ],
        }),
        "reduced motion: the favor as a still. No falling point: the flash stands at the brow at its fullest while the pour stands at full, one frame. The boon's rays stand out at full without the flare's travel; a watch closes in one step, lid flat and the end bloom at full. Nothing moves, everything is said.",
        STUDY,
      ],
      [
        scene({
          actors: [
            ally(ALLY, 0.6, K.heal(ALLY, 70, 0.7, rnd), favor(ALLY, 0.5)),
            ally(ALLY2, 0.7, K.endHeal(ALLY2, 51, 0.6, rnd), favor(ALLY2, 1.1)),
            plain(FOE),
          ],
        }),
        "no caster in view: the Monk is off the left edge. The pour and the favor's falling point are the ally's own, from the sky; the boon's bloom on the next ally needs no Monk in frame either. Nothing on this board draws a line to the caster, so nothing is lost when the caster is out of the panel.",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkIdle(CASTER),
            ally(ALLY, 0.85, K.heal(ALLY, 70, 1.7, rnd), favor(ALLY, 1.85)),
            ally(ALLY2, 0.8, mark(K.eye(ALLY2, 0.3, 1, 0.3))),
            plain(FOE),
          ],
        }),
        "after the ends: the body plain, the favor's flash at 1.85 of its life, nearly gone, the pour's last settle drifting; on the next ally the closed lid fading out over 400 ms, the last of a watch. Nothing is worn past the end; the brow goes dark until the next favor.",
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
    "Holy (Monk Divine Favor): signature study for Monk slice 5 of #5273, board A of two, the favor, the heals, the boons and the watch, twelve skills",
    13,
  ) +
  text(
    LEFT,
    38,
    "Devotion is worn in the mind: every Divine Favor mark sits at the brow. The favor falls onto it; a boon's rays reach for the hands; an eye closes when a watch pays.",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (hearts, the favor's point, the blaze) · light #ffe9b0 (seal, rays, flash) · gold #e8c060 (the lid) · glow #f0d890 (the seal's halo) · mote #ffd978 (the favor's trail) · no edge anywhere",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "seal 0.18 r at (0, −0.64 r) · lid 0.22 r round it, 1.6 u, 200° to 340° · boon rays from (±0.13 r, −0.54 r) to (±0.4 r, −0.34 r), 1.4 u; flared to ±0.82 r · favor from r+5.5 u onto the brow, flash 0.16 r to 0.34 r",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `favor ${String(FAVOR)} at rank 12, doubled under Smiter's Boon for Smiting spells · blaze 0.45 r, six rays to 0.63 r · end bloom 4 u + 1 u per 18 health, capped 14 u · pours by the healing board's ladder, 7 u at 70 to 14 u at 150`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const { out, bytes } = render("5273-holy-favor-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
