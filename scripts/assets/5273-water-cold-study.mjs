// Study board for #5999: the Dervish's Wind Prayers, board I, the cold and
// the mending (three colds worn, three thrown, what a spell spends, and the
// first Water heals). It sits on board H (`5273-water-winds-study.mjs`) and,
// through `water-cold-vocab.mjs`, adds the cold signs, the cold ring, the
// landings and the waterline. Row 0 is the family language, rows 1-9 the
// eleven, then the reads apart, the stack, the floors, and the load with
// reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/dervish.ts and statuses/dervish.ts:
//
//   skill                      cost   cast    recharge  at cast                                   after
//   Grenth's Aura              10e    flash   10 s      adjacent foes: steals 21                  20 s: scythe hits steal 21, deal 21 less
//   Grenth's Fingers           5e     flash   10 s      nearby foes: 34 cold                      30 s: attacks are cold; end: 1.8 conditions to nearby foes
//   Rending Aura               10e    flash   10 s      nearby foes: 34 cold                      30 s: attack skills strip a knocked-down foe; end: Cracked Armor 8 s
//   Mystic Twister             5 adr  1/2 s   4 s       nearby foes: 50 cold, 100 if enchanted
//   Winds of Disenchantment    5e     3/4 s   15 s      spends one: nearby foes lose one, 68 cold
//   Test of Faith              5 adr  1/2 s   5 s       63 cold, strips one; Dazed 5.2 s if bare
//   Pious Restoration          5e     1 s     15 s      heals 136; spends one: a hex goes
//   Natural Healing            5e     1 s     6 s       heals 146; 1/2 s to cast if unenchanted
//   Mystic Healing             5e     1 s     10 s      heals 53, and each enchanted ally 53
//   Dwayna's Touch             5e     3/4 s   5 s       touch: 60 per enchantment on her, to 204
//   Signet of Pious Restraint  0      1 s     16 s      Crippled 13 s; spends one: recharges 50% faster
//
// Output: docs/art/5273-water-cold-study.png. Run from the repo root:
//   node scripts/assets/5273-water-cold-study.mjs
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
import { holyWornVocab } from "./holy-worn-vocab.mjs";
import { spiritHealVocab } from "./spirit-heal-vocab.mjs";
import { COLDS, NEARBY, waterColdVocab } from "./water-cold-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./water-cold-vocab.mjs").Cold} Cold */

/** @typedef {[number, number]} Pt */
/** @typedef {import("./water-wind-vocab.mjs").Sign} Sign */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */
/** @typedef {[string, string, Floor?]} Cell */

const S = 2;
const CLOSE = 2.6;
const PW = 250;
const PH = 200;
const L = waterColdVocab(S);
const L2 = waterColdVocab(CLOSE);
const L1 = waterColdVocab(1); // game zoom
const worn = holyWornVocab(CLOSE);
const { BODY, WATER, TRAIN, WET_SAND, RIVER_ICE } = L;
const { HEAVENLY } = holyMendVocab(S);
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** The kit at a scale. @param {number} Z */
const kitAt = (Z) => (Z === S ? L : Z === 1 ? L1 : L2);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ at: Pt, team?: string, marks?: Mark[], enchanted?: boolean, bar?: boolean, scythe?: Pt, real?: boolean }} Actor
 */

/**
 * The ground a figure really has in play (`paintFigureGround`,
 * `body-painter.ts:147`) and a stand-in for its sprite: no disc, a half-black
 * shadow to the lower right, and a narrow figure. Every mark of this board is
 * drawn over the sprite (`render-order.ts`, `marks`).
 * @param {Pt} c @param {number} Z @param {string} team
 */
const realFigure = ([x, y], Z, team) => {
  const r = BODY * Z,
    w = 0.9 * r;
  return (
    `<ellipse cx="${f(x + 0.24 * r)}" cy="${f(y + 0.21 * r)}" rx="${f(0.95 * r)}" ry="${f(0.7 * r)}" fill="#000000" fill-opacity="0.5"/>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * Z)}" fill="none" stroke="${team}" stroke-width="${f(2 * Z)}"/>` +
    `<rect x="${f(x - w / 2)}" y="${f(y - 2 * r)}" width="${f(w)}" height="${f(2.35 * r)}" rx="${f(w / 2)}" fill="#3b3f47" stroke="#08080a" stroke-width="${f(Z)}"/>`
  );
};

/** A body at `Z` px/unit in draw order: the marks under it, the brass ring, the body, the marks over, the scythe, the bar. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const V = kitAt(Z);
  const [x, y] = o.at;
  const marks = o.marks ?? [];
  let s = marks.map((m) => m.under).join("");
  if (o.enchanted) s += V.enchantRing(o.at);
  s += o.real ? realFigure(o.at, Z, o.team ?? C.friend) : body(x, y, Z, o.team ?? C.friend, BODY);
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
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);
/** The panel's own line, bottom left. @param {string} s */
const foot = (s) => note(12, PH - 10, s);
/** A label centred under a body at `c`. @param {Pt} c @param {string} s */
const label = (c, s, drop = 34) => note(c[0] - s.length * 2.6, c[1] + drop, s);

const EAST = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([125, 96]);
/** Where she stands to strike, the foe she strikes, and two more near it. */
/** Where she stands to strike, and the foe she strikes. */
const HER = /** @type {Pt} */ ([80, 104]);
const FOE = /** @type {Pt} */ ([172, 104]);
/** Two bodies side by side. */
const P = /** @type {Pt} */ ([64, 96]);
const Q = /** @type {Pt} */ ([184, 96]);

/** @typedef {NonNullable<Parameters<typeof L.chilled>[3]>} Worn */

/** Worn and standing, facing east, close up unless `at` and `Z` say otherwise. @param {Cold[]} colds @param {number} seed @param {string} s @param {Worn} [o] */
const wearing = (colds, seed, s, o = {}) =>
  scene({
    Z: CLOSE,
    actors: [
      {
        at: MID,
        enchanted: true,
        marks: [L2.chilled(MID, colds, prng(seed), { v: EAST, ...o })],
      },
    ],
    air: foot(s),
  });

/** One body, close up. @param {string} mark @param {string} s @param {{ team?: string, ground?: string, enchanted?: boolean }} [o] */
const landing = (mark, s, o = {}) =>
  scene({
    Z: CLOSE,
    ground: o.ground,
    actors: [{ at: MID, team: o.team ?? C.foe, enchanted: o.enchanted, marks: [over(mark)] }],
    air: foot(s),
  });

/** Her and one foe, with what goes between. @param {{ her?: Mark[], foe?: Mark[], ground?: string, air?: string, enchanted?: boolean, scythe?: boolean }} o @param {string} s */
const pair = (o, s) =>
  scene({
    ground: o.ground,
    actors: [
      { at: HER, enchanted: o.enchanted, marks: o.her, scythe: o.scythe ? FOE : undefined },
      { at: FOE, team: C.foe, marks: o.foe },
    ],
    air: (o.air ?? "") + foot(s),
  });

/** Her at the middle at game zoom, three foes nearby (81 u) and one past it. */
const AROUND = /** @type {Pt} */ ([125, 98]);
const NEAR = /** @type {Pt[]} */ ([
  [184, 74],
  [84, 52],
  [92, 146],
]);
const OUTSIDE = /** @type {Pt} */ ([230, 158]);

/** A nearby cast or end at game zoom. @param {{ ground?: string, her?: Mark[], enchanted?: boolean, lands?: (t: Pt, i: number) => string, air?: string }} o @param {string} s */
const nearby = (o, s) =>
  scene({
    Z: 1,
    ground: o.ground,
    actors: [
      { at: AROUND, enchanted: o.enchanted, marks: o.her },
      ...NEAR.map((t, i) => ({ at: t, team: C.foe, marks: [over(o.lands?.(t, i) ?? "")] })),
      { at: OUTSIDE, team: C.foe },
    ],
    air: (o.air ?? "") + foot(s),
  });

/** Ice in each foe nearby, thrown from her. @param {number} seed @param {string} [more] */
const iced = (seed) => (/** @type {Pt} */ t, /** @type {number} */ i) =>
  L1.splashed(t, AROUND, prng(seed + i));

/** Ribbons to the foes nearby. */
const ribbons = () => NEAR.map((t) => L1.ribbonTo(AROUND, t, 0.9)).join("");

/** @type {Array<{ name: string, cells: Cell[] }>} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([125, 98]);
  rows.push({
    name: "The cold is what the wind carries: it bites the collar, rides a closed ring out, and melts to mend",
    cells: [
      [
        wearing(["fangs", "icicles", "rents"], 1, "all three colds, 2.6x"),
        "Board H's collar, and what each cold does to it: dark fangs under it, icicles off its ends, cuts through it. Never a second collar.",
      ],
      [
        scene({
          Z: 1,
          ground: L1.coldRing(c, NEARBY, 1, prng(2)),
          actors: [{ at: c, enchanted: true, marks: [L1.chilled(c, ["rents"], prng(3))] }],
          air: foot("a cast: a closed ring, 81 u, game zoom"),
        }),
        "A cast is one closed ring with ice standing on it, 250 ms out to its reach. The ice is the Elementalist's shard, borrowed only where a hit deals cold.",
      ],
      [
        nearby(
          { her: [over(L1.unwind(AROUND, 0.4))], air: ribbons() },
          "an end: straight ribbons, no ring",
        ),
        "An end that strikes has no ring: board H's straight ribbon to each foe it reached, 150 ms, and the collar unwinding.",
      ],
      [
        landing(L2.waterline(MID, 1, prng(4)), "a heal: the waterline", { team: C.friend }),
        "A heal is meltwater. Clear water fills the body from the feet to the chest, a white wave on top, and drains. The height never tells the amount.",
      ],
    ],
  });
}

// 1 Grenth's Aura ----------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([112, 100]);
  const adj = /** @type {Pt[]} */ ([
    [178, 72],
    [58, 140],
  ]);
  rows.push({
    name: "1. Grenth's Aura (10e, flash, 10 s): steals 21 from each adjacent foe; for 20 s her scythe steals 21 a hit and deals 21 less",
    cells: [
      [
        wearing(["fangs"], 100, "dark fangs"),
        "The sign: five dark fangs hanging inward off the collar. Dark ice is Grenth's, as his Grasp's fingers are on board H.",
      ],
      [
        scene({
          ground: L.coldRing(c, 40, 1, prng(110), { dark: true }),
          actors: [
            { at: c, enchanted: true, marks: [L.chilled(c, ["fangs"], prng(111))] },
            ...adj.map((t) => ({ at: t, team: C.foe })),
            { at: /** @type {Pt} */ ([222, 160]), team: C.foe },
          ],
          air: adj.map((t) => L.steal(t, c, 0.7)).join("") + foot("the cast, 40 u"),
        }),
        "The cast: the ring's fangs point home, because it takes. A dark thread runs from each adjacent foe back to her, 300 ms. No shards: a steal is not cold damage.",
      ],
      [
        pair(
          {
            enchanted: true,
            scythe: true,
            her: [L.chilled(HER, ["fangs"], prng(120), { v: EAST })],
            air: L.steal(FOE, HER, 0.75),
          },
          "a scythe hit",
        ),
        "Every scythe hit: the same thread from the struck foe over the scythe's own bite. No ring, so a swing is never read as a cast.",
      ],
      [
        scene({
          actors: [
            { at: P, marks: [over(L.unwind(P, 0.33))] },
            { at: Q, marks: [over(L.unwind(Q, 0.75))] },
          ],
          air: label(P, "100 ms", 50) + label(Q, "220 ms", 50) + foot("the end"),
        }),
        "The end strikes nobody: the fangs drop first and the collar unwinds, as on board H.",
      ],
    ],
  });
}

// 2 Grenth's Fingers ---------------------------------------------------------------------
rows.push({
  name: "2. Grenth's Fingers (5e, flash, 10 s): 34 cold nearby; for 30 s her attacks are cold; as it ends 1.8 conditions go to all nearby foes",
  cells: [
    [
      wearing(["icicles"], 200, "icicles off the collar's ends"),
      "The sign: two long icicles hanging down each flank, off the ends of the collar. White, since these deal cold. They stay upright whichever way she faces.",
    ],
    [
      nearby(
        {
          ground: L1.coldRing(AROUND, NEARBY, 1, prng(210)),
          enchanted: true,
          her: [L1.chilled(AROUND, ["icicles"], prng(211))],
          lands: iced(212),
        },
        "the cast, 81 u, game zoom",
      ),
      "The cast: the ice ring to 81 u, and shards in the near rim of each foe it hit. The foe outside the ring has none.",
    ],
    [
      nearby(
        {
          her: [over(L1.unwind(AROUND, 0.4))],
          air:
            ribbons() +
            NEAR.map((t) => L1.mote(AROUND, t, 0.62, 5) + L1.mote(AROUND, t, 0.85, -5)).join(""),
        },
        "the end, two conditions",
      ),
      "The end: a ribbon to each nearby foe with a dark mote on it per condition, the motes of board H. What lands is the condition's own look.",
    ],
    [
      scene({
        actors: [
          { at: P, marks: [over(L.unwind(P, 0.33))] },
          { at: Q, marks: [over(L.unwind(Q, 0.75))] },
        ],
        air:
          label(P, "100 ms", 50) + label(Q, "220 ms", 50) + foot("the end, no condition or no foe"),
      }),
      "With no condition on her or nobody near, nothing moves and no message comes. The collar only unwinds.",
    ],
  ],
});

// 3 Rending Aura -------------------------------------------------------------------------
rows.push({
  name: "3. Rending Aura (10e, flash, 10 s): 34 cold nearby; for 30 s attack skills strip a knocked-down foe; as it ends nearby foes get Cracked Armor 8 s",
  cells: [
    [
      wearing(["rents"], 300, "the collar cut through"),
      "The sign: two dark cuts right through the collar, one lit lip each. What it does to the foe's enchantment and armour, it shows on her own band.",
    ],
    [
      pair(
        {
          enchanted: true,
          scythe: true,
          her: [L.chilled(HER, ["rents"], prng(310), { v: EAST })],
          foe: [over(L.strip(FOE, HER))],
        },
        "an attack skill on a knocked-down foe",
      ),
      "The strip: Scythe Mastery's own sliver lifting off the far rim, unchanged. No shards and no ring; the attack skill's signature is the impact.",
    ],
    [
      nearby(
        {
          her: [over(L1.unwind(AROUND, 0.4))],
          lands: (t) => L1.split(t, AROUND),
          air: ribbons(),
        },
        "the end, game zoom",
      ),
      "The end: a ribbon to each nearby foe, and its near rim splits. The cast is the same ice ring as Grenth's Fingers': the two hit alike.",
    ],
    [
      landing(L2.split(MID, /** @type {Pt} */ ([20, 96])), "the split, 300 ms"),
      "Close up: two gashes on the side she stands. They close in 300 ms and Cracked Armor's own look goes on.",
    ],
  ],
});

// 4 Mystic Twister --------------------------------------------------------------------------
rows.push({
  name: "4. Mystic Twister (5 adrenaline, 1/2 s, 4 s): 50 cold to nearby foes, 100 if she wears an enchantment",
  cells: [
    [
      nearby({ ground: L1.twister(AROUND, 0.5, prng(400)), her: [] }, "120 ms: half way out"),
      "Three arms of mist wind out from her rim with ice in them, a third of a turn as they go. The only turning cast on the board.",
    ],
    [
      nearby({ ground: L1.twister(AROUND, 1, prng(401)), lands: iced(410) }, "250 ms: 81 u"),
      "At its reach. Each foe hit takes the same shards as any cold of hers, so a cold hit is always the one picture.",
    ],
    [
      nearby(
        {
          ground: L1.twister(AROUND, 1, prng(401)),
          enchanted: true,
          her: [L1.chilled(AROUND, ["icicles"], prng(420))],
          lands: iced(410),
        },
        "enchanted: twice the damage",
      ),
      "Enchanted it hits twice as hard and looks the same. The brass ring and the collar already say she is enchanted, and an amount never drives a look.",
    ],
    [
      landing(
        L2.splashed(MID, /** @type {Pt} */ ([20, 96]), prng(430)),
        "34, 50, 68 or 100 cold, 300 ms",
      ),
      "The shards close up: board H's from Whirling Charge. The adrenaline has no mark; the skill bar shows the cost.",
    ],
  ],
});

// 5 Winds of Disenchantment ------------------------------------------------------------------
rows.push({
  name: "5. Winds of Disenchantment (5e, 3/4 s, 15 s): ends one of her Dervish enchantments; if it did, nearby foes lose one enchantment and take 68 cold",
  cells: [
    [
      nearby(
        { ground: L1.release(AROUND) + L1.coldRing(AROUND, NEARBY, 0.35, prng(500)) },
        "80 ms: the spend, then the ring",
      ),
      "The spend is the scythe boards' ring of sand grains off her rim: a prayer paid looks the same whoever asks for it. The ended collar is gone at once.",
    ],
    [
      nearby(
        {
          ground: L1.coldRing(AROUND, NEARBY, 1, prng(501)),
          lands: (t, i) => iced(510)(t, i) + (i < 2 ? L1.strip(t, AROUND) : ""),
        },
        "250 ms: two foes lost an enchantment",
      ),
      "Then the ice ring and the shards. A foe that lost an enchantment also sheds the sliver on its far side; the third had none to lose.",
    ],
    [
      landing(
        L2.splashed(MID, /** @type {Pt} */ ([20, 96]), prng(520)) +
          L2.strip(MID, /** @type {Pt} */ ([20, 96])),
        "both on one foe",
      ),
      "Close up: the cold on the near rim, the loss on the far one. They never overlap.",
    ],
    [
      nearby({ ground: L1.fizzle(AROUND, prng(530)) }, "nothing to spend"),
      "With nothing to spend: a low puff at her feet, no grains and no ring. It hits nobody, and she sees that it was wasted.",
    ],
  ],
});

// 6 Test of Faith ------------------------------------------------------------------------------
rows.push({
  name: "6. Test of Faith (5 adrenaline, 1/2 s, 5 s, touch range): 63 cold; an enchanted foe loses one, a bare foe is Dazed 5.2 s",
  cells: [
    [
      pair(
        { foe: [over(L.palm(FOE, HER, prng(600)) + L.strip(FOE, HER))] },
        "the foe was enchanted",
      ),
      "One foe at arm's length: a fan of five shards driven into the near rim, wider than a splash. It had an enchantment, so the sliver comes off.",
    ],
    [
      pair({ foe: [over(L.palm(FOE, HER, prng(600)) + L.numbed(FOE))] }, "the foe was bare"),
      "No enchantment: rime caps its brow instead. The two answers are never seen together, because the test asks one question.",
    ],
    [
      landing(L2.palm(MID, /** @type {Pt} */ ([20, 96]), prng(610)), "the fan"),
      "The fan close up, 300 ms. Nothing crosses the gap: she is close enough to touch.",
    ],
    [
      landing(L2.numbed(MID), "the numbed brow"),
      "The cap close up, 400 ms. Then Dazed's own look carries the 5 seconds.",
    ],
  ],
});

// 7 Natural Healing: the waterline -----------------------------------------------------------------
{
  const at = /** @type {Array<[number, string]>} */ ([
    [0.12, "40 ms: the rime melts"],
    [0.55, "110 ms: it rises"],
    [1, "200 ms: full, held 200 ms"],
    [0.4, "520 ms: it drains, gone at 600 ms"],
  ]);
  const caps = [
    "Natural Healing is the plain one. A crust of rime at the feet melts first: ice that mends has to thaw.",
    "Clear water climbs the body, drops running up ahead of the wave. Up, where Holy comes down.",
    "Full, just over the chest, however much it healed: a skill has one line and always fills to it. The Health bar has the number.",
    "It drains back out at the feet, fainter as it goes. All of it fits the 600 ms any art may lie over a body.",
  ];
  rows.push({
    name: "7. Natural Healing (5e, 1 s or 1/2 s unenchanted, 6 s): heals 146. The waterline, frame by frame",
    cells: at.map(
      ([k, s], i) =>
        /** @type {Cell} */ ([
          landing(
            (i === 0 ? L2.crust(MID, 0.8) : "") +
              L2.waterline(MID, k, prng(700 + i), { a: i === 3 ? 0.6 : 1 }),
            s,
            { team: C.friend },
          ),
          caps[i] ?? "",
        ]),
    ),
  });
}

// 8 Pious Restoration and the signet ----------------------------------------------------------------
rows.push({
  name: "8. Pious Restoration (5e, 1 s, 15 s): heals 136, spends one to lose a hex. Signet of Pious Restraint (1 s, 16 s): Crippled 13 s, spends one to recharge sooner",
  cells: [
    [
      landing(
        L2.waterline(MID, 1, prng(800)) + L2.washed(MID, 0.8),
        "Pious Restoration: spent, a hex gone",
        { team: C.friend, ground: L2.release(MID) },
      ),
      "The waterline, the sand grains of the spend, and the hex washed out of her: a dark drop run down off the hip, 300 ms.",
    ],
    [
      scene({
        ground: L.release(P),
        actors: [
          { at: P, marks: [over(L.waterline(P, 1, prng(810)))] },
          { at: Q, marks: [over(L.waterline(Q, 1, prng(811)))] },
        ],
        air: label(P, "spent, no hex", 54) + label(Q, "nothing to spend", 54),
      }),
      "The three cases read by what is missing: no drop when there was no hex, no grains when she had nothing to spend. The heal comes regardless.",
    ],
    [
      pair({ ground: L.release(HER), foe: [over(L.cuff(FOE))] }, "the signet, a prayer spent"),
      "The signet: a cuff of rime shuts round both ankles of the foe, 300 ms, and Crippled's own look follows. The grains say she paid.",
    ],
    [
      landing(L2.cuff(MID), "the cuff"),
      "The cuff is low and joined; Harrier's talons are high and apart. The sooner recharge is on her skill bar and has no mark in the world.",
    ],
  ],
});

// 9 Mystic Healing, Dwayna's Touch ----------------------------------------------------------------------
{
  const team = /** @type {Array<[Pt, boolean]>} */ ([
    [[52, 58], true],
    [[196, 62], true],
    [[200, 146], false],
  ]);
  rows.push({
    name: "9. Mystic Healing (5e, 1 s, 10 s): 53 to her and each enchanted ally in the party. Dwayna's Touch (5e, 3/4 s, 5 s): 60 per enchantment on her, to 204",
    cells: [
      [
        scene({
          ground: [MID, ...team.filter(([, e]) => e).map(([t]) => t)]
            .map((t) => L.ripples(t))
            .join(""),
          actors: [
            { at: MID, marks: [over(L.waterline(MID, 1, prng(900)))] },
            ...team.map(([t, e], i) => ({
              at: t,
              enchanted: e,
              marks: e ? [over(L.waterline(t, 1, prng(901 + i), { small: true }))] : [],
            })),
          ],
          air: foot("Mystic Healing"),
        }),
        "The same water at the same moment on each ally it healed, to the waist, and two ripples under every one. The ally with no brass ring shows nothing.",
      ],
      [
        landing(
          L2.waterline(MID, 1, prng(910), { small: true }),
          "on an ally, wherever they stand",
          {
            team: C.friend,
            ground: L2.ripples(MID),
            enchanted: true,
          },
        ),
        "An ally across the map gets exactly this. Nothing travels, because the reach is the whole party's; the ripples tie them together.",
      ],
      [
        scene({
          actors: [
            { at: HER, enchanted: true, marks: [L.chilled(HER, ["icicles"], prng(920))] },
            {
              at: /** @type {Pt} */ ([150, 104]),
              marks: [over(L.waterline([150, 104], 0.6, prng(921)))],
            },
          ],
          air: L.poured(HER, [150, 104], prng(922)) + foot("Dwayna's Touch"),
        }),
        "The touch: clear water runs from her hand onto the ally's near shoulder for the first 150 ms, while the waterline fills the ally. Her own body stays dry.",
      ],
      [
        scene({
          actors: [{ at: HER }, { at: /** @type {Pt} */ ([150, 104]) }],
          air: foot("she wears no enchantment"),
        }),
        "The count is the enchantments on her, not the ally's. With none it heals nothing, sends no heal, and nothing is drawn.",
      ],
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 52;
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;

// 10 Reads apart ---------------------------------------------------------------------------
{
  const three = /** @type {Pt[]} */ ([
    [46, 104],
    [125, 104],
    [204, 104],
  ]);
  const [a, b, c] = /** @type {[Pt, Pt, Pt]} */ (three);
  const holy = holyMendVocab(S);
  const ash = spiritHealVocab(S);
  const cell = (/** @type {number} */ i) => /** @type {Pt} */ ([44 + i * 54, 60]);
  const row2 = (/** @type {number} */ i) => /** @type {Pt} */ ([44 + i * 54, 138]);
  const west = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 60, t[1]]);
  const lands = /** @type {Array<[string, (t: Pt) => string]>} */ ([
    ["shards", (t) => L1.splashed(t, west(t), prng(1010))],
    ["fan+cap", (t) => L1.palm(t, west(t), prng(1011)) + L1.numbed(t)],
    ["split", (t) => L1.split(t, west(t))],
    ["cuff", (t) => L1.cuff(t)],
  ]);
  rows.push({
    name: "10. Reads apart: three heals, the signs and landings at game zoom, the Elementalist's shatter, a D/Mo",
    cells: [
      [
        scene({
          actors: [
            { at: a, marks: [over(L.waterline(a, 1, prng(1000)))] },
            { at: b, marks: [over(holy.pour(b, 9))] },
            { at: c, marks: [over(ash.mend(c, 0.7, prng(1001)))] },
          ],
          air: label(a, "Water", 52) + label(b, "Holy", 52) + label(c, "Ritualist", 52),
        }),
        "Water fills from the feet and has a surface. Holy pours from the sky and has no edge. The Ritualist's climbs too, but as dark ash gathering in to a thread at the chest, with no surface.",
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...COLDS.map(([, cold], i) => ({
              at: cell(i),
              enchanted: true,
              marks: [L1.chilled(cell(i), [cold], prng(1020 + i))],
            })),
            { at: cell(3), marks: [over(L1.waterline(cell(3), 1, prng(1024)))] },
            ...lands.map(([, m], i) => ({ at: row2(i), team: C.foe, marks: [over(m(row2(i)))] })),
          ],
          air:
            [...COLDS.map(([, sign]) => sign), "waterline"]
              .map((s, i) => label(cell(i), s, 27))
              .join("") + lands.map(([s], i) => label(row2(i), s, 27)).join(""),
        }),
        "At 1 px a unit. Icicles, waterline, shards and cuff read at once. The fangs and the cuts need a look; the icons name them.",
      ],
      [
        scene({
          actors: [
            { at: P, team: C.foe, marks: [over(L.shatter(P, 11, 18, 40, 22, prng(1030)))] },
            { at: Q, team: C.foe, marks: [over(L.splashed(Q, P, prng(1031)))] },
          ],
          air: label(P, "the Elementalist's", 62) + label(Q, "the Dervish's", 62),
        }),
        "The Elementalist's ice bursts on the body, shards flying out. Hers is stuck in the side she stands on, three pieces pointing in.",
      ],
      [
        scene({
          Z: CLOSE,
          actors: [
            {
              at: MID,
              enchanted: true,
              marks: [
                over(L2.waterline(MID, 1, prng(1040))),
                over(worn.lampAt(worn.heartSide(MID), worn.R * 0.22, 1, 0.6)),
              ],
            },
          ],
          air: foot("Natural Healing under a Healing Prayers lamp"),
        }),
        "A D/Mo wearing a Healing Prayers lamp: the lamp keeps the heart side and burns above the water. Gold with no edge, clear with one.",
      ],
    ],
  });
}

// 11 The stack ----------------------------------------------------------------------------
{
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([32 + (i % 4) * 62, i < 4 ? 56 : 142]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  const earth = earthDustVocab(CLOSE);
  const earth1 = earthDustVocab(1);
  rows.push({
    name: "11. The stack: colds with a wind and Dust Cloak, everything at once, a spend from inside it, eight facings",
    cells: [
      [
        scene({
          Z: CLOSE,
          actors: [
            {
              at: MID,
              enchanted: true,
              bar: true,
              marks: [
                earth.worn(MID, ["adrift"], prng(1100)),
                L2.chilled(MID, ["fangs", "rents"], prng(1101), { v: EAST, signs: ["talon"] }),
              ],
            },
          ],
          air: foot("two colds, Harrier's Haste, Dust Cloak"),
        }),
        "One collar, one brass ring. The colds are on the collar, the talon at the front, Earth's hem at the south. Nothing reaches the bar.",
      ],
      [
        wearing(["fangs", "icicles", "rents"], 1110, "three colds and four winds", {
          signs: ["plumes", "talon", "fold", "drop"],
        }),
        "The worst case, which nobody runs. The fangs lie on Piety's fold and are lost first; the icicles and the plumes hold the flanks.",
      ],
      [
        nearby(
          {
            ground: L1.release(AROUND) + L1.coldRing(AROUND, NEARBY, 1, prng(1120)),
            enchanted: true,
            her: [
              earth1.worn(AROUND, ["adrift"], prng(1121)),
              L1.chilled(AROUND, ["fangs"], prng(1122), { signs: ["talon"], v: EAST }),
            ],
            lands: (t, i) => iced(1123)(t, i) + (i === 0 ? L1.strip(t, AROUND) : ""),
          },
          "Winds of Disenchantment spends Rending Aura",
        ),
        "One prayer goes under the grains, its cuts leave the collar, and the rest stay. If it was Rending Aura, its own ribbons follow the ring.",
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c: at, v }, i) => ({
            at,
            enchanted: true,
            bar: true,
            marks: [
              L1.chilled(at, ["fangs", "icicles"], prng(1130 + i), {
                v,
                moving: true,
                signs: ["talon"],
              }),
            ],
          })),
          air: foot("eight ways, game zoom"),
        }),
        "The cold signs belong to the collar and stay put at every facing; only the talon and the tail turn.",
      ],
    ],
  });
}

// 12 Floors ---------------------------------------------------------------------------------
{
  /** Half a ring, her worn colds, a heal and the landings. @param {number} seed */
  const kitOn = (seed) => {
    const h = /** @type {Pt} */ ([58, 60]),
      w = /** @type {Pt} */ ([190, 60]);
    const foes = [0, 1, 2, 3, 4].map((i) => /** @type {Pt} */ ([25 + i * 40, 152]));
    const west = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 60, t[1]]);
    const marks = [
      (/** @type {Pt} */ t) => L1.splashed(t, west(t), prng(seed + 1)),
      (/** @type {Pt} */ t) => L1.palm(t, west(t), prng(seed + 2)),
      (/** @type {Pt} */ t) => L1.numbed(t),
      (/** @type {Pt} */ t) => L1.split(t, west(t)),
      (/** @type {Pt} */ t) => L1.cuff(t),
    ];
    return (
      scene({
        ground: L.ripples(w),
        actors: [
          {
            at: h,
            enchanted: true,
            real: true,
            marks: [L.chilled(h, ["fangs", "icicles", "rents"], prng(seed + 3))],
          },
          { at: w, real: true, marks: [over(L.waterline(w, 1, prng(seed + 4)))] },
        ],
      }) +
      scene({
        Z: 1,
        ground:
          L1.coldRing([124, 60], 34, 1, prng(seed + 5)) +
          L1.twister([124, 60], 0.17, prng(seed + 6)) +
          L1.fizzle([225, 152], prng(seed + 7)),
        actors: foes.map((t, i) => ({
          at: t,
          team: C.foe,
          real: true,
          marks: [over(marks[i]?.(t) ?? "")],
        })),
        air: note(12, PH - 10, "ring and arms; shards, fan, cap, split, cuff, puff"),
      })
    );
  };
  rows.push({
    name: "12. Floors, on the ground a figure really has: no disc, a shadow, a narrow sprite. Worn colds and a heal at 2x, the rest at game zoom",
    cells: [
      [
        kitOn(1200),
        `The heavenly floor ${HEAVENLY.fill}, the worst case: white is lost here, so the teal and deep edges carry every mark: the collar, the arms and the puff are only their teal line.`,
        HEAVENLY,
      ],
      [
        kitOn(1210),
        `River ice ${RIVER_ICE.fill}: the teal is the floor's own value and drops out, so the white and the pale carry the ring and the ripples. The heal keeps its deep line.`,
        RIVER_ICE,
      ],
      [
        kitOn(1220),
        `Wet sand ${WET_SAND.fill}: as on ice, the pale side carries everything on the ground. The ripples are the weakest mark.`,
        WET_SAND,
      ],
      [
        kitOn(1230),
        `Training Ground grass ${TRAIN.fill}: everything at full strength. The hall is the same.`,
        TRAIN,
      ],
    ],
  });
}

// 13 Load and reduced motion ----------------------------------------------------------------
{
  const casters = /** @type {Pt[]} */ ([
    [70, 66],
    [184, 78],
    [112, 140],
  ]);
  const crowd = /** @type {Pt[]} */ ([
    [28, 40],
    [124, 38],
    [128, 92],
    [226, 40],
    [222, 124],
    [38, 118],
    [66, 166],
    [172, 158],
  ]);
  const nearest = (/** @type {Pt} */ t) =>
    casters.reduce((p, c) =>
      Math.hypot(c[0] - t[0], c[1] - t[1]) < Math.hypot(p[0] - t[0], p[1] - t[1]) ? c : p,
    );
  rows.push({
    name: "13. Load, 8v8 at game zoom, three Dervishes casting at once; reduced motion",
    cells: [
      [
        scene({
          Z: 1,
          ground:
            L1.coldRing(casters[0] ?? MID, NEARBY, 0.8, prng(1300), { a: 0.7 }) +
            L1.twister(casters[1] ?? MID, 1, prng(1301), 0.8) +
            L1.twister(casters[2] ?? MID, 0.7, prng(1302), 0.8),
          actors: [
            ...casters.map((at, i) => ({
              at,
              enchanted: true,
              bar: true,
              marks: [L1.chilled(at, ["icicles"], prng(1310 + i))],
            })),
            ...crowd.map((at, i) => ({
              at,
              team: C.foe,
              bar: true,
              marks: [over(L1.splashed(at, nearest(at), prng(1320 + i)))],
            })),
          ],
        }),
        "The same 250 ms, which is rare: a ring and two twisters, all on the ground under every body and gone in 400 ms. Shards on one foe do not add up.",
      ],
      [
        nearby(
          {
            ground: L1.coldRing(AROUND, NEARBY, 1, prng(1330)),
            lands: iced(1331),
            enchanted: true,
            her: [L1.chilled(AROUND, ["icicles"], prng(1332))],
          },
          "reduced motion, any cast, 150 ms",
        ),
        "Reduced motion: the ring stands whole at its reach and the shards are in at once. The twister stands at full reach, not turning.",
      ],
      [
        nearby(
          {
            her: [over(L1.unwind(AROUND, 0.5))],
            lands: (t, i) => {
              const d = L1.dir(AROUND, t);
              const from = /** @type {Pt} */ ([t[0] - d[0] * 60, t[1] - d[1] * 60]);
              return L1.mote(from, t, 0.95, i);
            },
          },
          "reduced motion, Grenth's Fingers' end",
        ),
        "The end without ribbons: one still frame of the loose collar, 300 ms, and the mote already at each foe's rim, 150 ms.",
      ],
      [
        landing(L2.waterline(MID, 1, prng(1350)), "reduced motion, a heal, 150 ms", {
          team: C.friend,
        }),
        "Everything over a body is one still, 150 ms: the heal full, the thread whole, the washed hex one low drop. The ground keeps the ripples to 600 ms.",
      ],
    ],
  });
}

/** @type {string[]} */
const longCaptions = [];
let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, ri === 0 ? `0. ${row.name}` : row.name, 11, "#d8dde3");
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
    "#5273 Dervish slice, Wind Prayers board I: the cold and the mending. Ice on the collar, a ring out, meltwater to heal",
    15,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit; close-ups ${f(CLOSE)}x, game zoom 1x. Rank 12. Brass ring, bars, scythe: the renderer's.`,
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
    `bodies ${String(BODY)} u · cold ring 250 ms to 40 or 81 u · landings 300 ms · steal 300 ms · waterline 200 ms up, 200 held, 200 down · still 150 ms over a body · end 300 ms, ribbons 150 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-water-cold-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
