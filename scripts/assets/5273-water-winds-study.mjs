// Study board for #5988: the Dervish's Wind Prayers, board H, the winds (the
// eleven enchantments that speed her up, make her attacks hunt or guard her,
// Signet of Mystic Speed, and Enchanted Haste of no attribute). It sits on
// the Water kit (`5273-water-statuses-study.mjs`) and, through
// `water-wind-vocab.mjs`, adds the collar, the tail, the signs, the hunt's
// answers and the end that blows out. Row 0 is the family language, rows
// 1-10 the thirteen, then the reads apart, the stack, the floors, and the
// load with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/dervish.ts and statuses/dervish.ts:
//
//   skill                    cost  cast   recharge  worn                              fires, and the end
//   Harrier's Haste          10e   flash  10 s      6.8 s, 25% faster                 +10 on a moving foe
//   Whirling Charge          5e    flash  10 s      5 s, 33% faster                   42 cold on other nearby foes, then ends
//   Featherfoot Grace        10e   1/4 s  15 s      17 s, 25% faster, conditions -50% nothing
//   Enchanted Haste          10e   flash  15 s      7 s, 25% faster                   cut short: one condition off her
//   Harrier's Grasp          10e   flash  15 s      17 s                              melee on a moving foe: Crippled 7.6 s
//   Grenth's Grasp (elite)   5e    flash  10 s      20 s                              attack skill: Crippled 9 s, 3 conditions over
//   Guiding Hands            10e   1/4 s  15 s      20 s, 2 attacks unblockable       cast: her Blind goes
//   Onslaught (elite)        10e   flash  10 s      7 s, attacks 25% faster           nothing
//   Zealous Vow (elite)      5e    1/4 s  12 s      20 s, -2 pips                     5 Energy a hit
//   Signet of Mystic Speed   0     1 s    20 s      30 s                              next 2.6 enchantments instant
//   Attacker's Insight       10e   flash  10 s      8.6 s, blocks 50% attacking       end: adjacent foes Weakness 12.6 s
//   Vow of Piety             15e   1/4 s  45 s      20 s, +24 armour, +3.4 pips       renews when an enchantment on her ends
//   Lyssa's Haste            5e    flash  25 s      12.6 s, enchantments back 33% sooner  cast and end: adjacent foes interrupted
//
// Output: docs/art/5273-water-winds-study.png. Run from the repo root:
//   node scripts/assets/5273-water-winds-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { earthDustVocab } from "./earth-dust-vocab.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";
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
import { WINDS, waterWindVocab } from "./water-wind-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./water-wind-vocab.mjs").Sign} Sign */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */
/** @typedef {[string, string, Floor?]} Cell */

const S = 2;
const CLOSE = 2.6;
const PW = 250;
const PH = 200;
const L = waterWindVocab(S);
const L2 = waterWindVocab(CLOSE);
const L1 = waterWindVocab(1); // game zoom
const { BODY, WATER, TRAIN, HALL, WET_SAND, RIVER_ICE } = L;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** The kit at a scale. @param {number} Z */
const kitAt = (Z) => (Z === S ? L : Z === 1 ? L1 : L2);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ at: Pt, team?: string, marks?: Mark[], enchanted?: boolean, bar?: boolean, scythe?: Pt }} Actor
 */

/** A body at `Z` px/unit in draw order: the marks under it, the brass ring, the body, the marks over, the scythe, the bar. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const V = kitAt(Z);
  const [x, y] = o.at;
  const marks = o.marks ?? [];
  let s = marks.map((m) => m.under).join("");
  if (o.enchanted) s += V.enchantRing(o.at);
  s += body(x, y, Z, o.team ?? C.friend, BODY);
  s += marks.map((m) => m.over).join("");
  if (o.scythe) s += V.scythe(o.at, o.scythe);
  if (o.bar ?? false) {
    const w = 34 * Z,
      top = y - (BODY + 12) * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(4 * Z)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * 0.85)}" height="${f(4 * Z)}" fill="${BAR_FILL}"/>`;
  }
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
const under = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: s, over: "" });
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);
/** The panel's own line, bottom left. @param {string} s */
const foot = (s) => note(12, PH - 10, s);
/** A label centred under a body at `c`. @param {Pt} c @param {string} s */
const label = (c, s, drop = 34) => note(c[0] - s.length * 2.6, c[1] + drop, s);

const EAST = /** @type {Pt} */ ([1, 0]);
const SOUTH = /** @type {Pt} */ ([0, 1]);
const NORTH = /** @type {Pt} */ ([0, -1]);
const MID = /** @type {Pt} */ ([125, 96]);
/** Where she stands to strike, the foe she strikes, and two more near it. */
const HER = /** @type {Pt} */ ([88, 104]);
const FOE = /** @type {Pt} */ ([176, 104]);

/** Worn and standing, close up, facing east. @param {Sign[]} signs @param {number} seed @param {string} s @param {Parameters<typeof L2.worn>[3]} [o] */
const wearing = (signs, seed, s, o = {}) =>
  scene({
    Z: CLOSE,
    actors: [
      {
        at: MID,
        enchanted: signs.some((x) => x !== "coin"),
        marks: [L2.worn(MID, signs, prng(seed), { v: EAST, ...o })],
      },
    ],
    air: foot(s),
  });

/** On the move, going east. @param {Sign[]} signs @param {number} seed @param {string} s @param {Parameters<typeof L.worn>[3]} [o] */
const running = (signs, seed, s, o = {}) => {
  const c = /** @type {Pt} */ ([150, 96]);
  return scene({
    actors: [
      {
        at: c,
        enchanted: true,
        marks: [L.worn(c, signs, prng(seed), { v: EAST, moving: true, ...o })],
      },
    ],
    air: foot(s),
  });
};

/** One foe, close up. @param {string} mark @param {string} s @param {string} [ground] */
const landing = (mark, s, ground = "") =>
  scene({
    Z: CLOSE,
    ground,
    actors: [{ at: MID, team: C.foe, marks: [over(mark)] }],
    air: foot(s),
  });

/**
 * Her swing on one foe: her marks, the foe's, and what goes between.
 * @param {Sign[]} signs @param {number} seed @param {string} s
 * @param {{ foe?: Mark, moving?: boolean, air?: string, worn?: Parameters<typeof L.worn>[3] }} o
 */
const swing = (signs, seed, s, o) =>
  scene({
    ground: o.moving ? L.going(FOE, EAST) : "",
    actors: [
      {
        at: HER,
        enchanted: true,
        marks: [L.worn(HER, signs, prng(seed), { v: EAST, ...o.worn })],
        scythe: FOE,
      },
      { at: FOE, team: C.foe, marks: o.foe ? [o.foe] : [] },
    ],
    air: (o.air ?? "") + foot(s),
  });

/** The end with nothing in it: the collar at 100 and 220 ms. @param {string} s @param {(c: Pt, i: number) => string} [more] */
const unwinds = (s, more = () => "") => {
  const p = /** @type {Pt} */ ([64, 96]),
    q = /** @type {Pt} */ ([176, 96]);
  return scene({
    actors: [
      { at: p, marks: [over(L.unwind(p, 0.33) + more(p, 0))] },
      { at: q, marks: [over(L.unwind(q, 0.75) + more(q, 1))] },
    ],
    air: label(p, "100 ms", 50) + label(q, "220 ms", 50) + foot(s),
  });
};

/** The scene of an adjacent end or cast: her, two foes adjacent, one not. */
const AROUND = /** @type {Pt} */ ([112, 100]);
const NEAR = /** @type {Pt[]} */ ([
  [178, 72],
  [58, 140],
]);
const OUTSIDE = /** @type {Pt} */ ([214, 150]);
const toward = (/** @type {Pt} */ a, /** @type {Pt} */ b) => L.dir(a, b);

/** The end that strikes: ribbons to the adjacent foes, no ring. @param {(t: Pt, i: number) => string} lands @param {string} s */
const strikes = (lands, s) =>
  scene({
    actors: [
      { at: AROUND, marks: [over(L.unwind(AROUND, 0.4))] },
      ...NEAR.map((t, i) => ({ at: t, team: C.foe, marks: [over(lands(t, i))] })),
      { at: OUTSIDE, team: C.foe },
    ],
    air: NEAR.map((t, i) => L.ribbonTo(AROUND, t, i === 0 ? 1 : 0.8)).join("") + foot(s),
  });

/** @type {Array<{ name: string, cells: Cell[] }>} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([64, 96]),
    b = /** @type {Pt} */ ([180, 96]);
  rows.push({
    name: "Water on a Dervish is a wind: a collar of rime-edged mist on the shoulders, a tail when it makes her faster, a small sign for each skill",
    cells: [
      [
        wearing(["plain"], 1, "the collar, 2.6x"),
        "The one mark they all share: a band of cold mist on the shoulders, teal below, rime teeth above. One collar however many are worn. The hem at the south is Earth's.",
      ],
      [
        running(["plain"], 2, "the tail, moving east"),
        "The speed cue, only while she moves: one broad curved lick of mist off her back, under the body. One tail for 25% and 33% alike, and one for two speeds at once.",
      ],
      [
        scene({
          ground: "",
          actors: [
            { at: a, marks: [under(L.streaks(a, EAST)), over(L.band(a))] },
            { at: b, marks: [L.worn(b, ["plain"], prng(3), { v: EAST, moving: true })] },
          ],
          air: label(a, "a stance", 50) + label(b, "a wind", 50) + foot("both moving east"),
        }),
        "Beside Steel: a stance runs on three short straight lines and a pale ring; a wind on one long soft curve and a collar.",
      ],
      [
        unwinds("the end, 300 ms"),
        "The end: the collar comes loose at one side, blows out and thins. It never breaks or falls: ice shatters, sand crumbles, a wind just leaves.",
      ],
    ],
  });
}

// 1 Harrier's Haste -------------------------------------------------------------------
rows.push({
  name: "Harrier's Haste (10e, flash, 10 s): 25% faster 6.8 s; her hits on a moving foe deal 10 more",
  cells: [
    [
      wearing(["talon"], 100, "one talon, at the front"),
      "The sign: one hooked talon pointing where she faces. It turns with her.",
    ],
    [
      running(["talon"], 101, "the tail and the talon"),
      "On the move: the tail, and the talon leads.",
    ],
    [
      swing(["talon"], 102, "the foe is moving", {
        moving: true,
        foe: over(L.rake(FOE, HER, prng(103))),
        worn: { moving: true },
      }),
      "The answer, only on a moving foe: one talon's rake down the near side, on top of the scythe's own bite, 200 ms. The 10 comes in a message of its own, sent only when the foe was moving.",
    ],
    [
      landing(L2.rake(MID, [MID[0] - 120, MID[1]], prng(104)), "the rake, struck from the left"),
      "Close up. A hit on a foe that stands still shows the scythe's bite alone.",
    ],
  ],
});

// 2 Whirling Charge ----------------------------------------------------------------------
{
  const h = /** @type {Pt} */ ([66, 112]),
    t = /** @type {Pt} */ ([136, 112]),
    o1 = /** @type {Pt} */ ([190, 62]),
    o2 = /** @type {Pt} */ ([206, 146]);
  rows.push({
    name: "Whirling Charge (5e, flash, 10 s): 33% faster 5 s; her next hit deals 42 cold to the other foes near the one she struck, and it ends",
    cells: [
      [
        wearing(["shards"], 200, "ice held at the shoulders"),
        "The one prayer here that deals cold, so the one that carries ice: three shards under the collar while she stands.",
      ],
      [
        running(["shards"], 201, "the ice goes into the tail"),
        "Moving, the shards ride in the tail. The tail is the same length as any other: 33% against 25% has no mark of its own.",
      ],
      [
        scene({
          actors: [
            { at: h, marks: [over(L.unwind(h, 0.35))], scythe: t },
            { at: t, team: C.foe },
            { at: o1, team: C.foe, marks: [over(L.splashed(o1, t, prng(202)))] },
            { at: o2, team: C.foe, marks: [over(L.splashed(o2, t, prng(203)))] },
          ],
          air: foot("she struck the middle foe"),
        }),
        "The hit: tail and ice are gone from her at once, and three shards stand in each other foe, on the side of the one she struck. That one shows the scythe's bite alone.",
      ],
      [
        landing(L2.splashed(MID, [MID[0] - 120, MID[1]], prng(204)), "42 cold, from the left"),
        "Close up, 300 ms. If it runs out unused the collar only unwinds and no ice flies.",
      ],
    ],
  });
}

// 3 Featherfoot Grace, Enchanted Haste ------------------------------------------------------
rows.push({
  name: "Featherfoot Grace (10e, 1/4 s, 15 s): 25% faster 17 s, conditions run out twice as fast. Enchanted Haste (10e, flash, 15 s): 25% faster 7 s",
  cells: [
    [
      wearing(["plumes"], 300, "Featherfoot Grace: plumes"),
      "The sign: a plume of three feathers low on each flank, out to r+6, the only sign outside the rim. That conditions run out sooner shows in their own timers.",
    ],
    [
      running(["plumes"], 301, "Featherfoot Grace, moving"),
      "The plumes are the screen's and do not turn: left and right at every facing.",
    ],
    [
      running(["plain"], 302, "Enchanted Haste, moving"),
      "Enchanted Haste is the plain one: collar and tail, no sign. It has no attribute, and joins this board because a speed is all it is.",
    ],
    [
      unwinds("Enchanted Haste cut short", (c, i) => L.blown(c, i === 0 ? 0.15 : 0.7)),
      "Cut short by a spend or a strip it takes one condition with it: a dark mote blows off with the collar. Run out in full, the collar goes alone.",
    ],
  ],
});

// 4 Harrier's Grasp ----------------------------------------------------------------------------
rows.push({
  name: "Harrier's Grasp (10e, flash, 15 s): she loses Crippled and one more condition; for 17 s her melee hits on moving foes leave them Crippled 7.6 s",
  cells: [
    [
      scene({
        Z: CLOSE,
        actors: [
          {
            at: MID,
            enchanted: true,
            marks: [
              L2.worn(MID, ["talons"], prng(400), { v: EAST, k: 0.7 }),
              over(L2.blown(MID, 0.25) + L2.blown(MID, 0.55, 14)),
            ],
          },
        ],
        air: foot("the cast: two conditions blown off"),
      }),
      "The cast: a dark mote for each condition she lost blows off her shoulder as the collar winds on. With none to lose, the collar alone.",
    ],
    [
      wearing(["talons"], 401, "two talons, a little apart"),
      "The sign: two talons, closing. No tail: this one does not make her faster.",
    ],
    [
      swing(["talons"], 402, "the foe is moving", { moving: true, foe: over(L.heels(FOE)) }),
      "The answer on a moving foe: two talons close on its heels. Crippled's own look follows.",
    ],
    [
      landing(L2.heels(MID), "the heels caught, 300 ms"),
      "Close up. It ends after 2.6 of these on average. How many are left is not on the wire, so the talons stay whole until the last one.",
    ],
  ],
});

// 5 Grenth's Grasp -------------------------------------------------------------------------------
rows.push({
  name: "Grenth's Grasp (elite, 5e, flash, 10 s): for 20 s her attack skills leave the foe Crippled 9 s and hand it up to 3 of her conditions",
  cells: [
    [
      wearing(["fingers"], 500, "dark fingers, wide of the front"),
      "The elite: two dark fingers on each side, the only dark sign on the board, edged pale so they hold on a dark body.",
    ],
    [
      swing(["fingers"], 501, "an attack skill, foe moving or not", {
        foe: over(L.grave(FOE)),
        air: [-9, 0, 9].map((l, i) => L.mote(HER, FOE, 0.35 + i * 0.2, l)).join(""),
      }),
      "An attack skill that hits: three dark fingers out of the ground at its feet, and a mote from her to it for each condition that went over.",
    ],
    [
      landing(L2.grave(MID), "Crippled, from below, 300 ms"),
      "Close up. Harrier's talons are white and close from the sides; Grenth's fingers are dark and come up from under.",
    ],
    [
      swing(["fingers"], 502, "a plain swing", {}),
      "A plain swing does nothing more, and shows nothing more. With no conditions on her, the fingers come without motes.",
    ],
  ],
});

// 6 Guiding Hands, Onslaught -----------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([112, 112]);
  const t = /** @type {Pt} */ ([212, 112]);
  const held = (
    /** @type {number} */ seed,
    /** @type {string} */ s,
    /** @type {string} */ air = "",
  ) =>
    scene({
      actors: [
        {
          at: c,
          enchanted: true,
          marks: [L.worn(c, ["blade"], prng(seed), { v: EAST })],
          scythe: t,
        },
      ],
      air: L.blade(c, t) + air + foot(s),
    });
  rows.push({
    name: "Guiding Hands (10e, 1/4 s, 15 s): she loses Blind, her next 2 attacks cannot be blocked. Onslaught (elite, 10e, flash, 10 s): attacks 25% faster 7 s",
    cells: [
      [
        held(600, "Guiding Hands, the cast", L.blown(c, 0.3)),
        "Guiding Hands: the Blind goes off her as a mote, if she had it, and rime runs along the blade.",
      ],
      [
        held(601, "Guiding Hands, worn"),
        "The sign is on the scythe, not on her: a line of rime with a lit point. It stays whole for both attacks and goes with the second, hit or miss.",
      ],
      [
        wearing(["gusts"], 602, "Onslaught, facing east"),
        "Onslaught: two gusts on each flank swept the way she faces. No tail, since it does not move her faster; it is her arms that are quick.",
      ],
      [
        swing(["gusts"], 603, "Onslaught, striking", {}),
        "Nothing fires. The mark is enough: the swings themselves come faster, which is what a foe has to see.",
      ],
    ],
  });
}

// 7 Zealous Vow, Signet of Mystic Speed ----------------------------------------------------------------
rows.push({
  name: "Zealous Vow (elite, 5e, 1/4 s, 12 s): 2 pips less, 5 Energy a hit, 20 s. Signet of Mystic Speed (1 s, 20 s): her next enchantments on herself are instant, 30 s",
  cells: [
    [
      wearing(["drop"], 700, "Zealous Vow: a hollow drop"),
      "Zealous Vow: a drop on the chest, empty. It is what the lost pips look like.",
    ],
    [
      swing(["drop"], 701, "a hit: the drop fills", { worn: { full: 1 } }),
      "Each hit that pays fills it white in 80 ms, and it drains in 300. Nothing crosses from the foe: the Energy is the vow's, not stolen.",
    ],
    [
      wearing(["coin"], 702, "the signet: a rime coin"),
      "Signet of Mystic Speed is no enchantment, so no collar and no brass ring: a white coin on the left flank with two strokes of wind.",
    ],
    [
      wearing(["coin", "plumes"], 703, "with the prayer it hurried"),
      "The next prayer lands with no cast bar, and that is the tell. The coin stays whole until the last use, since the count is not on the wire.",
    ],
  ],
});

// 8 Attacker's Insight -----------------------------------------------------------------------------------
rows.push({
  name: "Attacker's Insight (10e, flash, 10 s): she blocks 50% while attacking, 8.6 s; when it ends adjacent foes have Weakness 12.6 s",
  cells: [
    [
      wearing(["lens"], 800, "a thin lens at the brow"),
      "The sign: a lens of clear ice-light across the brow, on the side she faces.",
    ],
    [
      wearing(["lens"], 801, "a block, 250 ms", { lit: true }),
      "A block lights it for 250 ms, beside the renderer's own block flare, which stays as it is.",
    ],
    [
      strikes((t, i) => (i === 0 ? L.limp(t) : ""), "the end: no ring"),
      "The end that strikes: a straight ribbon to each foe adjacent to her, 150 ms, and nothing toward the rest. As on Earth's board, straight lines are an end.",
    ],
    [
      landing(L2.limp(MID), "Weakness, 300 ms"),
      "The ribbon hangs off both shoulders like wet cloth. Weakness's own look follows.",
    ],
  ],
});

// 9 Vow of Piety ----------------------------------------------------------------------------------------
rows.push({
  name: "Vow of Piety (15e, 1/4 s, 45 s): 24 more armour and 3.4 pips, 20 s; it starts over each time another enchantment on her ends",
  cells: [
    [
      wearing(["fold"], 900, "a second, wider fold"),
      "The sign: a second fold of mist under the collar. She is wrapped, not armoured: no plate, no facet.",
    ],
    [
      wearing(["fold"], 901, "the renewal, 180 ms in", { run: 0.55 }),
      "The renewal: one white light runs round the fold, left to right, 400 ms.",
    ],
    [
      scene({
        actors: [
          {
            at: MID,
            enchanted: true,
            marks: [
              L.worn(MID, ["fold"], prng(902), { v: EAST, run: 0.3 }),
              over(L.unwind(MID, 0.5)),
            ],
          },
        ],
        air: foot("Featherfoot Grace ends, the vow renews"),
      }),
      "In play the two come together: something else blows off her, and the vow lights up under it. A new cast of the vow shows the same run.",
    ],
    [
      unwinds("the vow's own end"),
      "Its own end renews nothing: the collar and the fold unwind as one.",
    ],
  ],
});

// 10 Lyssa's Haste ---------------------------------------------------------------------------------------
rows.push({
  name: "Lyssa's Haste (5e, flash, 25 s): adjacent foes are interrupted at the cast and at the end; her Dervish enchantments come back 33% sooner, 12.6 s",
  cells: [
    [
      scene({
        ground: L.gale(AROUND, 1, prng(1000)),
        actors: [
          {
            at: AROUND,
            enchanted: true,
            marks: [L.worn(AROUND, ["dashes"], prng(1001), { v: EAST, k: 0.7 })],
          },
          {
            at: NEAR[0] ?? MID,
            team: C.foe,
            marks: [over(L.hands(NEAR[0] ?? MID, toward(NEAR[0] ?? MID, AROUND), prng(1002)))],
          },
          { at: NEAR[1] ?? MID, team: C.foe },
          { at: OUTSIDE, team: C.foe },
        ],
        air: foot("the cast: a ring to 40 u"),
      }),
      "The cast: one closed ring of wind out to 40 u in 150 ms. Frost shuts on the hands of a foe it cut off; one that was doing nothing shows nothing.",
    ],
    [
      wearing(["dashes"], 1003, "three dashes, a turn in 3 s"),
      "The sign: three short curls going round over the robe, like a dial. The sooner return shows on her own skill bar.",
    ],
    [
      strikes(
        (t, i) => (i === 0 ? L.hands(t, toward(t, AROUND), prng(1004)) : ""),
        "the end: no ring",
      ),
      "The end strikes again, and reads apart by shape: ribbons to the adjacent foes, no ring.",
    ],
    [
      landing(L2.hands(MID, SOUTH, prng(1005)), "interrupted, foe facing south, 300 ms"),
      "Close up. The renderer's interrupt cue over the bar stays; the frost says which skill did it.",
    ],
  ],
});

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 52;
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;

// 11 Reads apart ---------------------------------------------------------------------------
{
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([30 + (i % 5) * 47, 34 + Math.floor(i / 5) * 60]);
  const p = /** @type {Pt} */ ([64, 96]),
    q = /** @type {Pt} */ ([184, 96]);
  const holy = holyMendVocab(S);
  const earth = earthDustVocab(S);
  const seen = WINDS.filter(([, s]) => s !== "blade");
  rows.push({
    name: "Reads apart: the signs at game zoom, the Elementalist's Water, a prayer spent by a scythe, Earth and Holy on the same body",
    cells: [
      [
        scene({
          Z: 1,
          actors: seen.map(([, sign], i) => ({
            at: cell(i),
            enchanted: sign !== "coin",
            marks: [L1.worn(cell(i), [sign], prng(1100 + i), { v: EAST })],
          })),
          air: seen.map(([, sign], i) => label(cell(i), sign, 27)).join(""),
        }),
        "Twelve at 1 px a unit; the blade is on the scythe. The collar says a wind prayer. Talons, fingers, plumes and coin read at once; the rest need a look, and the icons name them.",
      ],
      [
        scene({
          actors: [
            {
              at: p,
              marks: [
                over(L.mist(p, 34, 0.7, prng(1110), true) + L.frostBand(p, "jagged", prng(1111))),
              ],
            },
            { at: q, marks: [L.worn(q, ["plumes"], prng(1112), { v: EAST, moving: true })] },
          ],
          air: label(p, "ice on the feet", 54) + label(q, "a wind", 54),
        }),
        "The Elementalist's Water sits: mist all over the body, facets and frost at the feet, and it shatters. The Dervish's moves: one band high up and a tail.",
      ],
      [
        scene({
          ground: L.release(p),
          actors: [
            { at: p, scythe: q },
            { at: q, team: C.foe, marks: [over(L.limp(q))] },
          ],
          air: L.ribbonTo(p, q, 0.9) + foot("spent: the scythe's ring, the wind's ribbon"),
        }),
        "A prayer spent by a scythe: the scythe board's sand ring stands alone on her, no unwinding. An end that strikes still sends its ribbons.",
      ],
      [
        scene({
          actors: [
            {
              at: p,
              enchanted: true,
              marks: [
                earth.worn(p, ["adrift"], prng(1120)),
                L.worn(p, ["fold"], prng(1121), { v: EAST }),
              ],
            },
            {
              at: q,
              enchanted: true,
              marks: [over(holy.pour(q, 9)), L.worn(q, ["fold"], prng(1122), { v: EAST })],
            },
          ],
          air: label(p, "Earth and Water", 54) + label(q, "Holy over Water", 54),
        }),
        "Earth holds the hem and Water the shoulders, so Dust Cloak and Vow of Piety share a body. Holy is light from above with no edge; the collar keeps its teal line under it.",
      ],
    ],
  });
}

// 12 The stack ----------------------------------------------------------------------------
{
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([32 + (i % 4) * 62, i < 4 ? 56 : 142]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  const c = /** @type {Pt} */ ([150, 96]);
  const earth = earthDustVocab(S);
  const all = /** @type {Sign[]} */ (WINDS.map(([, s]) => s));
  rows.push({
    name: "The stack: three winds over Dust Cloak, everything at once, a wind with a stance, eight facings",
    cells: [
      [
        scene({
          actors: [
            {
              at: c,
              enchanted: true,
              bar: true,
              marks: [
                earth.worn(c, ["adrift"], prng(1200)),
                L.worn(c, ["plumes", "talon", "fold"], prng(1201), { v: EAST, moving: true }),
              ],
            },
          ],
          air: foot("Featherfoot, Harrier's Haste, Piety, Dust Cloak"),
        }),
        "One collar, one tail, three signs, each in its own place, and Earth's hem below. Two speeds do not add up in the game, so they do not here.",
      ],
      [
        wearing(all, 1202, "all but the blade, standing"),
        "The worst case, which nobody runs. It is a crowd inside the rim, but the front, the chest and the flanks keep their own signs.",
      ],
      [
        scene({
          actors: [
            {
              at: c,
              enchanted: true,
              marks: [
                L.worn(c, ["plumes"], prng(1203), { v: EAST, moving: true }),
                { under: L.streaks(c, EAST), over: L.band(c) },
              ],
            },
          ],
          air: foot("Featherfoot Grace and Pious Haste"),
        }),
        "A wind and a stance together: the straight steel lines lie on the soft tail and are faint there. The stance's pale ring, outside the collar, is what tells.",
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c: at, v }, i) => ({
            at,
            enchanted: true,
            bar: true,
            marks: [L1.worn(at, ["talon", "plumes"], prng(1210 + i), { v, moving: true })],
          })),
          air: foot("eight ways, game zoom"),
        }),
        "The collar and plumes stay put; the talon and tail turn. Going south, the tail lies behind the bar, as the stance lines do. The bar is drawn over it.",
      ],
    ],
  });
}

// 13 Floors ---------------------------------------------------------------------------------
{
  /** Her on the run, her ring, and the four landings. @param {number} seed */
  const kitOn = (seed) => {
    const h = /** @type {Pt} */ ([106, 50]),
      r = /** @type {Pt} */ ([196, 52]);
    const foes = [0, 1, 2, 3, 4].map((i) => /** @type {Pt} */ ([29 + i * 48, 150]));
    const left = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 60, t[1]]);
    const marks = [
      (/** @type {Pt} */ t) => L1.rake(t, left(t), prng(seed + 1)),
      (/** @type {Pt} */ t) => L1.heels(t),
      (/** @type {Pt} */ t) => L1.grave(t),
      (/** @type {Pt} */ t) => L1.limp(t),
      (/** @type {Pt} */ t) => L1.hands(t, SOUTH, prng(seed + 2)),
    ];
    return (
      scene({
        actors: [
          {
            at: h,
            enchanted: true,
            marks: [L.worn(h, ["talon"], prng(seed), { v: EAST, moving: true })],
          },
        ],
      }) +
      scene({
        Z: 1,
        ground: L1.gale(r, 1, prng(seed + 3)),
        actors: [
          { at: r, enchanted: true, marks: [L1.worn(r, ["dashes"], prng(seed + 4))] },
          ...foes.map((t, i) => ({ at: t, team: C.foe, marks: [over(marks[i]?.(t) ?? "")] })),
        ],
        air: foot("rake, heels, fingers, wisps, frost: game zoom"),
      })
    );
  };
  rows.push({
    name: "Floors: the collar and tail at 2x, the ring and the five landings at game zoom",
    cells: [
      [
        kitOn(1300),
        `River ice ${RIVER_ICE.fill}, the family's own risk: mist on ice. The teal edge holds the tail and the ring, and the marks on bodies do not care about the floor.`,
        RIVER_ICE,
      ],
      [
        kitOn(1310),
        `Wet sand ${WET_SAND.fill}, the palest warm floor: the tail is close in value and its teal side carries it.`,
        WET_SAND,
      ],
      [
        kitOn(1320),
        `Training Ground grass ${TRAIN.fill}: full strength. Grenth's fingers are the weak mark, held by their pale edge.`,
        TRAIN,
      ],
      [
        kitOn(1330),
        `The hall ${HALL.fill}: as on grass. The tail is the brightest thing on the floor, and no longer than one body is wide.`,
        HALL,
      ],
    ],
  });
}

// 14 Load and reduced motion ----------------------------------------------------------------
{
  const four = /** @type {Array<[Pt, Pt, Sign[]]>} */ ([
    [[84, 48], EAST, ["talon", "fold"]],
    [[166, 78], L.dir([0, 0], [-1, 0.4]), ["plumes", "drop"]],
    [[74, 120], L.dir([0, 0], [0.8, 0.6]), ["shards"]],
    [[178, 142], NORTH, ["plain", "lens"]],
  ]);
  const crowd = /** @type {Pt[]} */ ([
    [36, 78],
    [122, 34],
    [222, 40],
    [120, 100],
    [222, 106],
    [30, 150],
    [128, 158],
    [220, 168],
  ]);
  const c = /** @type {Pt} */ ([150, 96]);
  rows.push({
    name: "Load, 8v8 at game zoom with four Dervishes on the run; reduced motion",
    cells: [
      [
        scene({
          Z: 1,
          actors: [
            ...four.map(([at, v, signs], i) => ({
              at,
              enchanted: true,
              bar: true,
              marks: [L1.worn(at, signs, prng(1400 + i), { v, moving: true })],
            })),
            ...crowd.map((at) => ({ at, team: C.foe, bar: true })),
          ],
        }),
        "Four tails, each under every body and gone when she stops. None is longer than one body is wide.",
      ],
      [
        running(["talon"], 1410, "reduced motion, moving", { still: true }),
        "Reduced motion: a short still tail, a third of the length, for as long as she moves. It says faster without streaming.",
      ],
      [
        scene({
          ground: L.gale(AROUND, 1, prng(1420)),
          actors: [
            {
              at: AROUND,
              enchanted: true,
              marks: [L.worn(AROUND, ["dashes"], prng(1421), { v: EAST })],
            },
            ...NEAR.map((t) => ({
              at: t,
              team: C.foe,
              marks: [over(L.hands(t, toward(t, AROUND), prng(1422)))],
            })),
          ],
          air: foot("reduced motion, Lyssa's cast"),
        }),
        "The ring stands at 40 u for 150 ms and the frost is on the hands at once. The dashes, the vow's light and the drop hold still.",
      ],
      [
        scene({
          actors: [{ at: c, marks: [over(L.unwind(c, 0.5))] }],
          air: foot("reduced motion, the end, held 300 ms"),
        }),
        "The end is one frame of the loose collar for its 300 ms; the ribbons are not drawn, only what they leave on each foe.",
      ],
    ],
  });
}

/** @type {string[]} */
const longCaptions = [];
let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${row.name}`, 11, "#d8dde3");
  row.cells.forEach(([art, cap, floor], bi) => {
    const n = wrapCaption(cap, PW, 11).length;
    if (n > CAPTION_LINES)
      longCaptions.push(
        `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
      );
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor ?? STUDY)}</g>`;
  });
});
if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const H = TOP + rows.length * ROW_H + 36;
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Dervish slice, Wind Prayers board H: the winds. A collar of mist, a tail when she is faster, a sign for each",
    15,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit; close-ups ${f(CLOSE)}x, game zoom 1x. Rank 12. Brass ring, stance ring and lines, bars, scythe: the renderer's.`,
    10,
    C.inkDim,
  ) +
  boardBody +
  text(
    LEFT,
    H - 22,
    `mist ${WATER.mist} · pale ${WATER.pale} · rime ${WATER.core} · edge ${WATER.teal} · deep ${WATER.deep} · rim ${WATER.rim}: Water's own, no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · collar 0.7 r to 0.94 r, 0.56 to 0.94 TAU, on in 250 ms · tail 2 r · landings 200 to 300 ms · end 300 ms, ribbons 150 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-water-winds-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
