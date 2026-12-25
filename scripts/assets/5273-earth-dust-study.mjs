// Study board for #5982: the Dervish's Earth Prayers, board C, the dust (the
// seven flash enchantments whose cast strikes the foes around her, and
// Mystic Sandstorm). It sits on the worn Earth marks
// (`5273-earth-statuses-study.mjs`) and takes its sand from the scythes
// (`5273-steel-scythes-study.mjs`, `5273-steel-releases-study.mjs`); it adds,
// through `earth-dust-vocab.mjs`, the hem and its signs, the cast ring, the
// landings and the end that strikes. Row 0 is the family language, rows 1-7
// the seven (slice C1; their end payoffs C2), row 8 the sandstorm (C2), then
// the reads apart, the stack, the floors, and the load with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/dervish.ts and statuses/dervish.ts:
//
//   skill                    cost   cast    recharge  the cast                      worn, and the end
//   Staggering Force         10e    flash   6 s       nearby foes 34 earth          30 s; nearby foes Cracked Armor 8 s
//   Dust Cloak               10e    flash   10 s      nearby foes 34 earth          30 s; nearby foes Blind 3 s
//   Aura of Thorns           10e    flash   10 s      nearby foes Bleeding 13 s     30 s; nearby foes Crippled 7 s
//   Mirage Cloak             10e    flash   15 s      nearby foes 34 earth          6 s, blocks 54%; nothing
//   Veil of Thorns           10e    flash   15 s      nearby foes 41 piercing       21 s, 29% less spell damage; nothing
//   Ebon Dust Aura (elite)   10e    flash   20 s      nearby foes Blind 5.8 s       30 s, +24.6 earth a hit; her own Blind goes
//   Armor of Sanctity        5e     1/4 s   15 s      adjacent foes Weakness 13 s   15 s, 17 less from conditioned foes; nothing
//   Mystic Sandstorm         5 adr  1 s     8 s       34 earth a second nearby, 18 more to attackers; 3 s, or 6 s enchanted
//
// Output: docs/art/5273-earth-dust-study.png. Run from the repo root:
//   node scripts/assets/5273-earth-dust-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { ADJACENT, DUST, NEARBY, earthDustVocab } from "./earth-dust-vocab.mjs";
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

/** @typedef {[number, number]} Pt */
/** @typedef {import("./earth-dust-vocab.mjs").Sign} Sign */
/** @typedef {{ under: string, over: string }} Mark */

const S = 2;
const PW = 250;
const PH = 220;
const WIDE = 1.15; // the panels that hold the whole nearby ring
const L = earthDustVocab(S);
const L2 = earthDustVocab(2.6); // the close-ups
const LW = earthDustVocab(WIDE);
const L1 = earthDustVocab(1); // game zoom
const { BODY, EARTH, SAND, TRAIN, HALL, WET_SAND, SANDSTONE } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** The kit at a scale. @param {number} Z */
const kitAt = (Z) => (Z === S ? L : Z === WIDE ? LW : Z === 1 ? L1 : L2);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ at: Pt, team?: string, marks?: Mark[], enchanted?: boolean, bar?: boolean, scythe?: Pt }} Actor
 */

/** A body at `Z` px/unit in draw order: the marks under it, the body, the marks over, the brass ring, the bar. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const V = kitAt(Z);
  const [x, y] = o.at;
  const marks = o.marks ?? [];
  let s = o.enchanted ? V.enchantRing(o.at) : "";
  s += marks.map((m) => m.under).join("");
  s += body(x, y, Z, o.team ?? C.friend, BODY);
  s += marks.map((m) => m.over).join("");
  if (o.scythe) s += V.scythe(o.at, o.scythe);
  if (o.bar ?? true) {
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
/** A label centred under a body at `c`. @param {Pt} c @param {string} s */
const label = (c, s, drop = 34) => note(c[0] - s.length * 2.6, c[1] + drop, s);
const foe = (/** @type {Pt} */ at, /** @type {Mark[]} */ ...marks) =>
  /** @type {Actor} */ ({ at, team: C.foe, marks });

// ---- positions ---------------------------------------------------------------------

const DOWN = /** @type {Pt} */ ([0, 1]);
const MID = /** @type {Pt} */ ([125, 108]);
/** The wide panels: her, three foes nearby, one out of reach. */
const HER = /** @type {Pt} */ ([118, 112]);
const NEAR = /** @type {Pt[]} */ ([
  [184, 86],
  [60, 88],
  [146, 172],
]);
const FAR = /** @type {Pt} */ ([228, 180]);
const toward = (/** @type {Pt} */ a, /** @type {Pt} */ b) => L.dir(a, b);

// ---- the four beats ----------------------------------------------------------------

/**
 * The cast, 250 ms: the ring most of the way out, what it carries on each
 * foe it has passed, the hem forming.
 * @param {Sign[]} signs @param {(t: Pt, c: Pt, rnd: () => number) => string} lands
 * @param {{ reach?: number, black?: boolean, seed: number }} o
 */
const casting = (signs, lands, o) => {
  const reach = o.reach ?? NEARBY;
  const close = /** @type {Pt} */ ([150, 84]);
  const hit = reach === ADJACENT ? [close] : NEAR;
  const missed = reach === ADJACENT ? NEAR.slice(1).concat([FAR]) : [FAR];
  return scene({
    Z: WIDE,
    ground: LW.castRing(HER, reach, 1, prng(o.seed), { black: o.black }),
    actors: [
      {
        at: HER,
        enchanted: true,
        marks: [LW.worn(HER, signs, prng(o.seed + 1), { k: 0.7 })],
        scythe: [HER[0] + 40, HER[1]],
      },
      ...hit.map((t, i) => foe(t, over(lands(t, HER, prng(o.seed + 2 + i))))),
      ...missed.map((t) => foe(t)),
    ],
    air: note(10, 16, reach === ADJACENT ? "adjacent, 40 u" : "nearby, 81 u"),
  });
};

/** Worn, close up. @param {Sign[]} signs @param {number} seed @param {string} s */
const wearing = (signs, seed, s) =>
  scene({
    Z: 2.6,
    actors: [{ at: MID, enchanted: true, bar: false, marks: [L2.worn(MID, signs, prng(seed))] }],
    air: note(18, 206, s),
  });

/** One foe, close up, after `lands`. @param {string} mark @param {string} s @param {string} [air] */
const landing = (mark, s, air = "") =>
  scene({
    Z: 2.6,
    actors: [{ at: MID, team: C.foe, bar: false, marks: [over(mark)] }],
    air: air + note(18, 206, s),
  });

/** The end that only crumbles. @param {number} seed @param {string} s */
const crumbles = (seed, s) =>
  scene({
    actors: [
      { at: [72, 112], bar: false, marks: [over(L.crumbled([72, 112], prng(seed), 0.35))] },
      { at: [178, 112], bar: false, marks: [over(L.crumbled([178, 112], prng(seed), 0.85))] },
    ],
    air: note(50, 180, "200 ms") + note(156, 180, "500 ms") + note(18, 206, s),
  });

/** The end that strikes: a piece on its way to one foe, landed on the other two. @param {(t: Pt, v: Pt, rnd: () => number) => string} lands @param {number} seed */
const strikes = (lands, seed) =>
  scene({
    Z: WIDE,
    actors: [
      { at: HER, marks: [over(LW.crumbled(HER, prng(seed), 0.3))], scythe: [HER[0] + 40, HER[1]] },
      ...NEAR.map((t, i) =>
        foe(t, over(i === 0 ? "" : lands(t, toward(t, HER), prng(seed + 2 + i)))),
      ),
      foe(FAR),
    ],
    air:
      NEAR.map((t, i) => (i === 0 ? LW.piece(HER, t, 0.6, prng(seed + 1)) : "")).join("") +
      note(10, 16, "no ring"),
  });

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([70, 112]),
    b = /** @type {Pt} */ ([180, 112]);
  rows.push({
    name: "Earth on a Dervish: her scythe's sand, crusted on the hem; the cast is a ring, the end is a piece thrown",
    beats: [
      scene({
        Z: 2.6,
        actors: [{ at: MID, bar: false, marks: [over(L2.hem(MID, prng(1)))] }],
        air: note(18, 206, "the hem, 2.6x"),
      }),
      scene({
        actors: [
          { at: a, bar: false, marks: [L.earthPlates(a, prng(2))] },
          { at: b, bar: false, marks: [L.earthPlates(b, prng(2)), over(L.hem(b, prng(3)))] },
        ],
        air: label(a, "Armor of Earth", 56) + label(b, "both", 56),
      }),
      casting([], (t, c, rnd) => LW.slap(t, c, rnd), { seed: 10 }),
      strikes((t, v, rnd) => LW.split(t, v, rnd), 20),
    ],
    captions: [
      "The one mark all seven share: her scythe's sand, packed into a crust of five lobes along the south hem, with Earth's dark edge. Worn it is Earth; loose it is the scythe's sand.",
      "Earth's other wearer. Armor of Earth holds the shoulders, chest and nape in ochre; the hem holds the feet in sand. A Dervish with both shows both.",
      "The cast: one closed ring of grains runs from her feet to the reach in 250 ms, whether or not a foe is there. What it carries is left on each foe it passes.",
      "The end: no ring. A piece of the hem flies straight to each foe it strikes and nowhere else; the rest drops at her feet. A closed ring is a cast, straight lines are an end.",
    ],
  });
}

const slapped = (/** @type {Pt} */ t, /** @type {Pt} */ c, /** @type {() => number} */ rnd) =>
  LW.slap(t, c, rnd);
const barbed = (/** @type {Pt} */ t, /** @type {Pt} */ c) => LW.stuck(t, c);

// 1 Staggering Force --------------------------------------------------------------------
rows.push({
  name: "Staggering Force (10e, flash, 6 s): nearby foes take 34 earth; her attacks deal earth 30 s; at its end nearby foes have Cracked Armor 8 s",
  beats: [
    casting(["cracks"], slapped, { seed: 100 }),
    wearing(["cracks"], 101, "cracks through the lobes"),
    landing(L2.split(MID, DOWN, prng(102)), "the end on a foe facing south: Cracked Armor"),
    strikes((t, v, rnd) => LW.split(t, v, rnd), 103),
  ],
  captions: [
    "The ring, and a slap of sand on the near side of each foe it passes: the earth hit. The hem forms on her over 400 ms.",
    "The sign is the hem already cracked: dark lines through every lobe. The crack is what the foes will get.",
    "The piece breaks in two on the chest, a dark crack between the halves. It holds 300 ms, then the condition's own look has the foe.",
    "The hem flies apart: a piece to each nearby foe, 200 ms on the way. The fourth foe is out of reach and gets nothing.",
  ],
});

// 2 Dust Cloak ----------------------------------------------------------------------------
rows.push({
  name: "Dust Cloak (10e, flash, 10 s): nearby foes take 34 earth; her attacks deal earth 30 s; at its end nearby foes are Blind 3 s",
  beats: [
    casting(["adrift"], slapped, { seed: 200 }),
    wearing(["adrift"], 201, "grains adrift, a turn in 6 s"),
    landing(L2.faceBand(MID, DOWN, prng(202)), "the end on a foe facing south: Blind"),
    strikes((t, v, rnd) => LW.faceBand(t, v, rnd), 203),
  ],
  captions: [
    "The same ring and the same slap as Staggering Force: the same 34 earth. The icon and what she wears after tell them apart.",
    "The sign is dust that has not settled: thirteen loose grains drifting round over the robe, inside the hem.",
    "The piece bursts across the eyes: one band of sand over the front of the head, held 300 ms. It turns with the foe.",
    "Pieces again, no ring. Sand on the face where Staggering Force splits on the chest.",
  ],
});

// 3 Aura of Thorns ------------------------------------------------------------------------
rows.push({
  name: "Aura of Thorns (10e, flash, 10 s): nearby foes bleed 13 s; worn 30 s; at its end nearby foes are Crippled 7 s",
  beats: [
    casting(["barbs"], barbed, { seed: 300 }),
    wearing(["barbs"], 301, "barbs out to r+6"),
    landing(L2.snare(MID), "the end: Crippled"),
    strikes((t) => LW.snare(t), 303),
  ],
  captions: [
    "The ring leaves three thorns in the near side of each foe, points in. No slap: it deals no hit, only the Bleeding, whose own look follows.",
    "Six thorns stand out of the hem, to r+6 at the longest. The only sign outside the rim, over the brass ring.",
    "Three thorns stand in the ground round the feet, 300 ms. Thorns in the body bleed; thorns in the ground slow.",
    "The pieces come down as thorns at each foe's feet.",
  ],
});

// 4 Mirage Cloak --------------------------------------------------------------------------
rows.push({
  name: "Mirage Cloak (10e, flash, 15 s): nearby foes take 34 earth; she blocks 54% for 6 s; no end payoff",
  beats: [
    casting(["ghosts"], slapped, { seed: 400 }),
    wearing(["ghosts"], 401, "two ghosts, 6 u to either side"),
    landing(L2.slap(MID, [MID[0] - 120, MID[1]], prng(402)), "the slap, thrown from the left"),
    crumbles(403, "nothing flies"),
  ],
  captions: [
    "The ring and the slap once more. Six seconds is short, so the hem is hardly formed before it matters.",
    "The sign is a hem that is not quite where she is: two pale copies under the body, one to each side. A block is Steel's own beat and is not redrawn.",
    "The slap close up, shared by three of the seven: a flat splash on the near rim and grains thrown on past it, 300 ms.",
    "The hem comes off in lumps, drops round her feet and is gone in 600 ms, as Earth's other materials do.",
  ],
});

// 5 Veil of Thorns ------------------------------------------------------------------------
rows.push({
  name: "Veil of Thorns (10e, flash, 15 s): nearby foes take 41 piercing; she takes 29% less spell damage 21 s; no end payoff",
  beats: [
    casting(["strands"], barbed, { seed: 500 }),
    wearing(["strands"], 501, "strands up both flanks"),
    landing(L2.stuck(MID, [MID[0] - 120, MID[1]]), "thorns, thrown from the left"),
    crumbles(503, "nothing flies"),
  ],
  captions: [
    "Thorns on the ring, as Aura of Thorns, and here with a damage number: the hit is piercing, not earth.",
    "Two thin barbed strands cross up each flank from the hem to the shoulders, inside the rim: a veil against what is thrown at her.",
    "The thorns close up, shared by the two thorn skills: three, point in, on the side they came from, 300 ms.",
    "The strands go with the hem. Nothing reaches a foe.",
  ],
});

// 6 Ebon Dust Aura ------------------------------------------------------------------------
{
  const p = /** @type {Pt} */ ([72, 112]),
    q = /** @type {Pt} */ ([178, 112]);
  rows.push({
    name: "Ebon Dust Aura (elite, 10e, flash, 20 s): nearby foes are Blind 5.8 s; 24.6 more earth on each earth melee hit 30 s; its end cures her Blind",
    beats: [
      casting(["black"], (t, c, rnd) => LW.eyes(t, toward(t, c), rnd), { seed: 600, black: true }),
      wearing(["black"], 601, "the crust itself black"),
      landing(L2.eyes(MID, DOWN, prng(602)), "black grains at the eyes: Blind"),
      scene({
        actors: [
          {
            at: p,
            bar: false,
            marks: [
              over(
                L.crumbled(p, prng(603), 0.35, { black: true }) + L.eyes(p, DOWN, prng(604), 0.1),
              ),
            ],
          },
          {
            at: q,
            bar: false,
            marks: [
              over(
                L.crumbled(q, prng(603), 0.8, { black: true }) + L.eyes(q, DOWN, prng(604), 0.8),
              ),
            ],
          },
        ],
        air:
          note(50, 180, "200 ms") + note(156, 180, "500 ms") + note(18, 206, "only when it cured"),
      }),
    ],
    captions: [
      "The one ring that is not sand: black glass dust. It leaves grains at the eyes and no slap, for it deals no hit.",
      "The elite: glass with a violet edge in place of sand, and no other sign. Its extra 24.6 on a hit shows as the number alone.",
      "Loose black grains over the eyes, each with a violet glint so it holds on a dark head. Dust Cloak's blind is one sand band; this is a scatter.",
      "Her own Blind lifts off her eyes and falls with the crust. With no Blind to cure, the hem only crumbles.",
    ],
  });
}

// 7 Armor of Sanctity ---------------------------------------------------------------------
rows.push({
  name: "Armor of Sanctity (5e, 1/4 s, 15 s): adjacent foes have Weakness 13 s; conditioned foes deal 17 less to her 15 s; no end payoff",
  beats: [
    casting(["scales"], () => "", { seed: 700, reach: ADJACENT }),
    wearing(["scales"], 701, "smooth scales, one lit line"),
    scene({
      Z: WIDE,
      ground:
        LW.castRing([125, 112], NEARBY, 1, prng(702)) +
        LW.castRing([125, 112], ADJACENT, 1, prng(703)),
      actors: [{ at: [125, 112], bar: false }],
      air: note(112, 60, "40 u") + note(112, 14, "81 u"),
    }),
    crumbles(704, "nothing flies"),
  ],
  captions: [
    "Half the reach: the ring stops at 40 u, and only the foe inside it is weakened. It leaves nothing: Weakness has its own look.",
    "The sign is a hem laid in order: seven smooth scales and one lit line along the top edge. Matte sand, no glow: Holy's light is Mysticism's.",
    "The two reaches on one body. The grain, the width and the 250 ms are the same, so the short ring runs slower.",
    "The scales go as lumps, like every hem.",
  ],
});

// 8 Mystic Sandstorm ----------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([125, 112]);
  const reach = NEARBY * WIDE;
  /** @param {{ gust?: number, thin?: number }} o @param {Pt} her @param {number} seed @param {string} s @param {Mark[]} [marks] */
  const storm = (o, her, seed, s, marks = []) => {
    const w = LW.sandWall(c, reach, prng(seed), o);
    return scene({
      Z: WIDE,
      ground: w.ground,
      actors: [
        { at: her, enchanted: marks.length > 0, marks, scythe: [her[0] + 40, her[1]] },
        foe([178, 92]),
        foe([92, 158]),
      ],
      air: w.air + note(10, 212, s),
    });
  };
  rows.push({
    name: "Mystic Sandstorm (5 adrenaline, 1 s, 8 s): 34 earth a second nearby, 18 more to attacking foes; 3 s, or 6 s if she is enchanted",
    beats: [
      storm({ gust: 0.1 }, c, 800, "between pulses"),
      storm({ gust: 1 }, c, 801, "a pulse"),
      storm({ gust: 0.1 }, [204, 176], 802, "she has walked out"),
      storm({ thin: 0.8 }, c, 803, "the last of it", [LW.worn(c, ["adrift"], prng(804))]),
    ],
    captions: [
      "The Elementalist's Sandstorm, unchanged: the same effect in the sim, so the same art. It is spell ground, not her hem.",
      "Each second the wall gusts and 34 lands on every foe inside; 18 more on one that is attacking shows as the number.",
      "It is placed where she cast it and does not follow her.",
      "Enchanted, the storm lasts 6 s instead of 3: three more gusts before it thins. The time is the tell; nothing is added.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 4;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "worn", "the landing, close up", "the end"];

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

// 9 Reads apart ---------------------------------------------------------------------------
{
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([36 + (i % 4) * 60, 58 + Math.floor(i / 4) * 86]);
  const p = /** @type {Pt} */ ([66, 116]),
    q = /** @type {Pt} */ ([184, 116]);
  const spent = /** @type {Pt} */ ([70, 122]);
  const holy = holyMendVocab(S);
  boardRow(
    rows.length,
    "Reads apart: the seven at game zoom, Earth's own armours, a hem spent by a scythe, Holy's light on the same body",
    [
      [
        scene({
          Z: 1,
          actors: DUST.map(([, sign], i) => ({
            at: cell(i),
            bar: false,
            enchanted: true,
            marks: [L1.worn(cell(i), [sign], prng(900 + i))],
          })),
          air: DUST.map(([, sign], i) => label(cell(i), sign, 30)).join(""),
        }),
        "The seven at 1 px a unit. The hem says a Dervish's Earth prayer; black, barbs and ghosts read at once, the other four need a look. The icons name them.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            { at: cell(0), bar: false, marks: [L1.earthPlates(cell(0), prng(910))] },
            { at: cell(1), bar: false, marks: [L1.stoneSkin(cell(1), prng(911))] },
            { at: cell(2), bar: false, marks: [L1.ironHaze(cell(2), prng(912))] },
            { at: cell(3), bar: false, marks: [L1.sheathPlates(cell(3), prng(913))] },
            { at: cell(4), bar: false, marks: [over(L1.hem(cell(4), prng(914)))] },
          ],
          air: ["earth", "stone", "iron", "sheath", "hem"]
            .map((s, i) => label(cell(i), s, 30))
            .join(""),
        }),
        "Against Earth's armours on others: ochre on the shoulders, grey skin, grey haze, grey shins. Only the hem is pale sand, and only it is a band at the feet.",
        STUDY,
      ],
      [
        scene({
          ground: L.release(spent),
          actors: [{ at: spent, scythe: [spent[0] + 80, spent[1]] }, foe([190, 122])],
          air:
            L.piece(spent, [190, 122], 0.55, prng(920)) +
            note(18, 206, "spent: board B's ring, C's piece"),
        }),
        "A scythe that spends the prayer: board B's short ring stands alone on her and the hem is simply gone. The end still strikes, so its pieces still fly.",
        STUDY,
      ],
      [
        scene({
          ground: "",
          actors: [
            { at: p, bar: false, marks: [L.worn(p, ["scales"], prng(930))] },
            { at: q, bar: false, marks: [over(holy.pour(q, 9)), L.worn(q, ["scales"], prng(931))] },
          ],
          air: label(p, "Earth", 56) + label(q, "Holy over it", 56),
        }),
        "Mysticism is Holy: light with no outline, from above. Earth is matter with a dark edge, at the feet. Armor of Sanctity is the nearest to it by name and stays matte.",
        STUDY,
      ],
    ],
  );
}

// 10 The stack ----------------------------------------------------------------------------
{
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 66 : 160]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  const four = /** @type {Sign[]} */ (["ghosts", "strands", "adrift", "scales"]);
  const all = /** @type {Sign[]} */ (DUST.map(([, s]) => s));
  boardRow(
    rows.length + 1,
    "The stack: four on one body, all seven, Armor of Earth with two; eight facings",
    [
      [
        wearing(four, 1000, "Mirage, Veil, Dust Cloak, Sanctity"),
        "One hem however many are worn, and each sign in its own place: ghosts under the body, strands on the flanks, grains inside the hem, scales along it.",
        STUDY,
      ],
      [
        wearing(all, 1001, "all seven"),
        "The worst case. The hem goes black for Ebon Dust Aura and the scales lie over it in sand. Crowded, but nothing leaves r+6 or climbs over the head.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [
            {
              at: MID,
              enchanted: true,
              bar: false,
              marks: [
                L2.earthPlates(MID, prng(1002)),
                L2.worn(MID, ["barbs", "cracks"], prng(1003)),
              ],
            },
          ],
          air: note(18, 206, "Armor of Earth, Aura of Thorns, Staggering Force"),
        }),
        "A Dervish with Elementalist as her second profession. The chest plate stops above the hem; ochre and sand keep their own heights.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v }, i) =>
            foe(
              c,
              over(
                i % 2 === 0 ? L1.faceBand(c, v, prng(1010 + i)) : L1.split(c, v, prng(1010 + i)),
              ),
            ),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The hem and its signs are the screen's and never turn: the robe's hem is always at the south. The band on the face and the split plate turn with the foe.",
        STUDY,
      ],
    ],
  );
}

// 11 Floors ---------------------------------------------------------------------------------
{
  /** The kit on a floor: her with the hem and thorns on the near ring's edge, the black elite, and the landings. */
  const kitOn = (/** @type {number} */ seed) => {
    const h = /** @type {Pt} */ ([66, 70]),
      e = /** @type {Pt} */ ([186, 70]),
      a = /** @type {Pt} */ ([44, 174]),
      b = /** @type {Pt} */ ([125, 174]),
      c = /** @type {Pt} */ ([206, 174]);
    return scene({
      Z: WIDE,
      ground:
        LW.castRing(h, ADJACENT, 1, prng(seed)) +
        LW.castRing(e, ADJACENT, 1, prng(seed + 1), { black: true }),
      actors: [
        { at: h, bar: false, marks: [LW.worn(h, ["barbs"], prng(seed + 2))] },
        { at: e, bar: false, marks: [LW.worn(e, ["black"], prng(seed + 3))] },
        { at: a, team: C.foe, bar: false, marks: [over(LW.split(a, DOWN, prng(seed + 4)))] },
        { at: b, team: C.foe, bar: false, marks: [over(LW.faceBand(b, DOWN, prng(seed + 5)))] },
        { at: c, team: C.foe, bar: false, marks: [over(LW.snare(c))] },
      ],
    });
  };
  boardRow(rows.length + 2, "Floors: both rings, both coats and the three end landings", [
    [
      kitOn(1100),
      `wet sand ${WET_SAND.fill}, the palest: the ring's grains are close to the floor and its shade line carries it. The black ring is at its best here.`,
      WET_SAND,
    ],
    [
      kitOn(1110),
      `sandstone ${SANDSTONE.fill}, the desert, the family's own risk: sand on sand. The dark edge and the shade line hold every mark.`,
      SANDSTONE,
    ],
    [
      kitOn(1120),
      `Training Ground grass ${TRAIN.fill}: the sand reads at full strength; the black ring leans on its violet grains.`,
      TRAIN,
    ],
    [
      kitOn(1130),
      `the hall ${HALL.fill}: the black ring is the weakest mark on the board. The grains at each foe's eyes and the Blind icon carry the hit.`,
      HALL,
    ],
  ]);
}

// 12 Load and reduced motion ----------------------------------------------------------------
{
  const dervishes = /** @type {Pt[]} */ ([
    [84, 92],
    [128, 132],
    [170, 92],
  ]);
  const crowd = /** @type {Pt[]} */ ([
    [56, 128],
    [104, 60],
    [128, 92],
    [150, 60],
    [196, 130],
    [90, 160],
    [166, 164],
    [214, 78],
  ]);
  const signs = /** @type {Sign[][]} */ ([["cracks"], ["barbs"], ["black"]]);
  const still = /** @type {Pt} */ ([125, 108]);
  boardRow(
    rows.length + 3,
    "Load, 8v8 at game zoom: three Dervishes cast in one second, then all three end; reduced motion",
    [
      [
        scene({
          Z: 1,
          ground: dervishes
            .map((d, i) =>
              L1.castRing(d, NEARBY, [1, 0.7, 0.4][i] ?? 1, prng(1200 + i), { black: i === 2 }),
            )
            .join(""),
          actors: [
            ...dervishes.map((d, i) => ({
              at: d,
              enchanted: true,
              marks: [L1.worn(d, signs[i] ?? [], prng(1210 + i))],
            })),
            ...crowd.map((t, i) =>
              foe(
                t,
                over(
                  i % 2 === 0
                    ? L1.slap(t, dervishes[0] ?? t, prng(1220 + i))
                    : L1.stuck(t, dervishes[1] ?? t),
                ),
              ),
            ),
          ],
        }),
        "Three rings within a second over eight foes. A ring is on the ground and gone in 350 ms, so it is under every body, and no body carries more than one landing a cast.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...dervishes.map((d, i) => ({
              at: d,
              marks: [over(L1.crumbled(d, prng(1230 + i), 0.3))],
            })),
            ...crowd.map((t) => foe(t)),
          ],
          air: crowd
            .map((t, i) => L1.piece(dervishes[i % 3] ?? t, t, 0.55, prng(1240 + i)))
            .join(""),
        }),
        "The three ends together: a piece for each foe struck, no ring. Straight short lines out of three bodies, over in 200 ms.",
        STUDY,
      ],
      [
        casting(["cracks"], slapped, { seed: 1250 }),
        "Reduced motion, the cast: the ring stands at its reach for 150 ms, the hem is whole at once, the landing is on each foe. Nothing travels.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [{ at: still, bar: false, marks: [over(L2.crumbled(still, prng(1260), 0.6))] }],
          air: note(18, 206, "held"),
        }),
        "Reduced motion, the end: one frame of the lumps on the ground for 600 ms, the pieces already landed on the foes. The storm's ground holds, then goes.",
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
    "#5273 Dervish slice, Earth Prayers board C: the dust. Sand crusted on the hem, a ring at the cast, a piece thrown at the end",
    15,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit; close-ups 2.6x, whole-ring panels ${f(WIDE)}x, game zoom 1x. Slice C1: rows 1-7's casts, hems and signs; C2: their end payoffs and row 8. Rank 12. Brass ring, bars: the renderer's.`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `sand ${SAND.grain} over ${SAND.shade} (the scythe's pair) · edge ${EARTH.edge} · lit ${EARTH.rim} · crack ${EARTH.crack}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `Ebon Dust Aura: obsidian ${EARTH.obsidian}, glass ${EARTH.glass}, glint ${EARTH.violetGlint} · the storm: ${EARTH.sand}, ${EARTH.sandPale} (the Elementalist's) · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · hem 0.68 r to r, 0.06 to 0.44 TAU · ring 250 ms to ${String(NEARBY)} or ${String(ADJACENT)} u · hem forms 400 ms · landings 300 ms · end 600 ms, pieces 200 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-earth-dust-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
