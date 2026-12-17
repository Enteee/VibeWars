// Earth Magic wards: the signature study for #5320 (slice 12 of #5273).
// Five wards on the groundAura hook, four beats each: the cast as the
// stones rise (first 400 ms), standing at 5 s, a mid-life moment (the rune
// cycle's next step, a block inside, the ripples a step on, the sheen
// moved, the grit sifting), and the end as the stones sink in dust (last
// 800 ms), which is also where reduced motion is described. Then a
// sand-floor row (a granite ward on the desert's sandstone is this slice's
// risk: the kerb keeps a dark shadow line), a dark-floor row (Training
// Ground grass and the hall flagstone, with and without the lit rim) and a
// row of edges and overlaps (four bodies on one edge, an ally ward over a
// foe ward, the five at half scale by edge shape alone, an 8v8 with three
// wards up).
//
// Everything is flat fills, polylines and stepped alpha discs, as the
// renderer's SignaturePainter paints them: no gradients, no blur, no
// filters. The Earth vocabulary is earth-study-vocab.mjs (#5310's stone and
// dust, #5318's soil and slabs, and this slice's kerb, uprights, mud,
// paving and teeth), so the renderer's earth-wards.ts reuses
// earth-strikes.ts and earth-areas.ts the same way.
//
// A ward is 109 u (in the area) and sits 10 to 25 s. Drawn at 0.9 px per
// unit it is 98 px to its edge and fills a panel, caster in the middle. The
// five share one base, a low granite kerb at the edge, and differ in what
// stands on it: a shield wall, four standing stones, churned mud (no stone),
// broad paving, crumbling teeth. Inside, each is calm: a carved glyph at 0.2
// alpha or less. The only blue is the renderer's own pale ward pool under
// every one; the friend and foe rings are the bodies' own.
//
// Run: node scripts/assets/5273-earth-wards-study.mjs
import { earthVocab } from "./earth-study-vocab.mjs";
import { C, body, f, panel, prng, render, text } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"melee" | "elements" | "foes" | "stability" | "weakness"} Kind */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */

const SA = 0.9;
const SH = 0.42;
const SC = 0.5;
const PW = 250;
const PH = 220;
const KA = earthVocab(SA);
const KH = earthVocab(SH);
const KC = earthVocab(SC);
const { TRAIN, HALL, SANDSTONE, WET_SAND, TAU } = KA;
const STUDY_FLOOR = /** @type {Floor} */ ({
  fill: C.floor,
  dark: C.floorDark,
  light: C.floorLight,
});

/** In the area, in GW1 units (AREA_IN_THE_AREA in game-core). */
const R_AREA = 109;
/** The ward's centre: the caster stands here. */
const WC = /** @type {Pt} */ ([125, 116]);
const RA = KA.u(R_AREA);

/** @param {number} kx @param {number} ky */
const at = (kx, ky) => /** @type {Pt} */ ([WC[0] + RA * kx, WC[1] + RA * ky]);

/** @typedef {{ name: string, scale: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The ochre dust every Earth cast starts with at the hand. @param {Rnd} rnd */
const dustHand = (rnd) =>
  KA.dustPuff(KA.hand(WC, [WC[0] + 30, WC[1] - 40]), KA.u(7), 0.9, rnd, false, 0.3);

/**
 * One ward beat at 0.9 px/u with the given bodies.
 * @param {Kind} kind @param {number} seed @param {{ k?: number, a?: number, rimmed?: boolean, lit?: number, phase?: number, dry?: number, sheen?: number | null, grit?: number }} o
 * @param {{ allies?: Pt[], foes?: Pt[], down?: Pt[], dust?: number, hand?: boolean, extra?: string }} [b]
 */
const beat = (kind, seed, o, b = {}) => {
  const rnd = prng(seed);
  let ground = KA.earthWard(kind, WC, RA, rnd, o);
  if (b.dust) ground += KA.ringDust(WC, RA, b.dust, prng(seed + 1), 0.85, o.rimmed);
  if (b.extra) ground += b.extra;
  return KA.scene({
    casterAt: WC,
    allies: b.allies ?? [],
    foes: b.foes ?? [],
    down: b.down ?? [],
    seed,
    ground,
    air: b.hand ? dustHand(prng(seed + 2)) : "",
  });
};

// 1 Ward Against Melee: a shield wall --------------------------------------------
rows.push({
  name: "Ward Against Melee",
  scale: "0.9 px/u",
  beats: [
    beat(
      "melee",
      101,
      { k: 0.4 },
      { allies: [at(-0.45, 0.35)], foes: [at(0.95, -0.4)], dust: 8, hand: true },
    ),
    beat("melee", 102, {}, { allies: [at(-0.45, 0.35)], foes: [at(0.95, -0.4)] }),
    beat("melee", 103, {}, { allies: [at(-0.45, 0.35)], foes: [at(-0.15, 0.3), at(0.95, -0.4)] }),
    beat(
      "melee",
      104,
      { k: 0.35, a: 0.75 },
      { allies: [at(-0.45, 0.35)], foes: [at(0.95, -0.4)], dust: 10 },
    ),
  ],
  captions: [
    "cast, first 400 ms: dust at the hand; the kerb rises from the floor and the slabs come up to 40% with a puff of dust at each · 1 s cast",
    "standing: upright granite slabs 10 u wide, 13 u tall, every 12 u on the kerb, a boss on every other one; the crossed blades carved faint on the floor. Still",
    "a foe steps in and swings at the ally: the body's block look is the block; the ward draws nothing extra. The slab wall says melee from across the arena",
    "end, last 800 ms: the slabs sink to a third and the kerb with them, dust at each. Reduced motion: the standing frame; the end is a fade",
  ],
});

// 2 Ward Against Elements: four standing stones ----------------------------------
rows.push({
  name: "Ward Against Elements",
  scale: "0.9 px/u",
  beats: [
    beat(
      "elements",
      201,
      { k: 0.45 },
      { allies: [at(0.4, 0.4)], foes: [at(-0.95, -0.45)], dust: 4, hand: true },
    ),
    beat("elements", 202, { lit: 0 }, { allies: [at(0.4, 0.4)], foes: [at(-0.95, -0.45)] }),
    beat("elements", 202, { lit: 1 }, { allies: [at(0.4, 0.4)], foes: [at(-0.95, -0.45)] }),
    beat(
      "elements",
      204,
      { k: 0.3, a: 0.75 },
      { allies: [at(0.4, 0.4)], foes: [at(-0.95, -0.45)], dust: 4 },
    ),
  ],
  captions: [
    "cast: four standing stones rise at the quarter points, 12 u wide, 26 u tall when up, with a dust puff under each; a carved groove joins them on the kerb",
    "standing: the four stones, each with a tiny rune in a muted element tint (fire, water, air, earth), the fire rune glinting; a faint four-way sigil on the floor",
    "a cycle step on (every 2 s): the glint moves to the next stone, here water. Two clocks a step apart paint a different lit rune; the rest is the same frame",
    "end: the stones sink to a third, dust under each, the groove fades. Reduced motion: no glint anywhere (lit -1), the stones and sigil still",
  ],
});

// 3 Ward Against Foes: churned mud, no stone -------------------------------------
rows.push({
  name: "Ward Against Foes",
  scale: "0.9 px/u",
  beats: [
    beat(
      "foes",
      301,
      { k: 0.4 },
      { allies: [at(0.9, 0.55)], foes: [at(-0.35, -0.3), at(0.4, 0.2)], hand: true },
    ),
    beat(
      "foes",
      302,
      { phase: 0 },
      { allies: [at(0.9, 0.55)], foes: [at(-0.35, -0.3), at(0.4, 0.2)] },
    ),
    beat(
      "foes",
      302,
      { phase: 0.33 },
      { allies: [at(0.9, 0.55)], foes: [at(-0.35, -0.3), at(0.4, 0.2)] },
    ),
    beat(
      "foes",
      304,
      { dry: 0.75 },
      { allies: [at(0.9, 0.55)], foes: [at(-0.35, -0.3), at(0.4, 0.2)] },
    ),
  ],
  captions: [
    "cast: the floor inside darkens to damp soil and a ring of mud wells up at the edge, half its height; no kerb, no stone: the only one of the five without an upright",
    "standing: a 13 u band of churned mud and clods at the edge, each clod edged dark, a stone in every fourth; inside, three slow ripples sink toward the centre",
    "3 s on: the ripples have sunk a step inward (phase 0.33) and the one that reached the centre is born again at the edge. Heavy ground; the foes inside walk slow",
    "end: the mud dries pale and fades over 1 s, a dotted crack line round the edge; no sinking. Reduced motion: still ripples at phase 0, a plain fade",
  ],
});

// 4 Ward of Stability: fitted paving ---------------------------------------------
rows.push({
  name: "Ward of Stability",
  scale: "0.9 px/u",
  beats: [
    beat(
      "stability",
      401,
      { k: 0.4, sheen: null },
      { allies: [at(-0.35, 0.3)], foes: [at(1.0, 0.2)], dust: 8, hand: true },
    ),
    beat("stability", 402, { sheen: -TAU / 8 }, { allies: [at(-0.35, 0.3)], foes: [at(1.0, 0.2)] }),
    beat(
      "stability",
      402,
      { sheen: TAU / 8 + 0.6 },
      { allies: [at(-0.35, 0.3)], foes: [at(0.55, -0.2), at(1.0, 0.2)] },
    ),
    beat(
      "stability",
      404,
      { k: 0.3, a: 0.7, sheen: null },
      { allies: [at(-0.35, 0.3)], foes: [at(1.0, 0.2)], dust: 10 },
    ),
  ],
  captions: [
    "cast: a broad ring of paving stones settles into the floor from 0.8 R to the edge, dust along it as it beds; the pillar glyph is carved in the centre",
    "standing: two courses of fitted granite pavers with dark joints, 22 u wide, flat; a pale sheen lies across one stretch. The most solid and still of the five",
    "8 s on: the sheen has moved round (one turn in 20 s). A foe's knockdown lands on the ally inside and nothing happens: the ally stays up, the ward draws nothing",
    "end: the pavers sink flush and fade, dust at the joints. Reduced motion: no sheen, the pavers and glyph still; the end is a fade",
  ],
});

// 5 Ward of Weakness: crumbling teeth --------------------------------------------
rows.push({
  name: "Ward of Weakness",
  scale: "0.9 px/u",
  beats: [
    beat(
      "weakness",
      501,
      { k: 0.45 },
      { allies: [at(0.9, 0.5)], foes: [at(-0.3, -0.25), at(0.35, 0.3)], dust: 6, hand: true },
    ),
    beat(
      "weakness",
      502,
      { grit: 0.3 },
      { allies: [at(0.9, 0.5)], foes: [at(-0.3, -0.25), at(0.35, 0.3)] },
    ),
    beat(
      "weakness",
      502,
      { grit: 0.9 },
      { allies: [at(0.9, 0.5)], foes: [at(-0.3, -0.25), at(0.35, 0.3)] },
    ),
    beat(
      "weakness",
      504,
      { k: 0.3, a: 0.75, grit: 0.5 },
      { allies: [at(0.9, 0.5)], foes: [at(-0.3, -0.25), at(0.35, 0.3)], dust: 12 },
    ),
  ],
  captions: [
    "cast: thin cracked teeth 4 u wide and 6 to 15 u tall push up every 11 u on the kerb, every fourth already broken; eleven fine cracks run inward from the edge",
    "standing: the teeth lean at random, each with a dark crack down it, grit just starting to sift off every other one; the cracks reach 0.45 R inward",
    "mid-life: the grit sifts freely, a grain or two dropping off each tooth per second (the only motion). A foe taking elemental damage in it is Weakened: that look is the condition's",
    "end: the teeth sink and crumble, a dust puff at each; the inward cracks fade last. Reduced motion: no grit falls, the teeth and cracks still",
  ],
});

// ---- extra rows -------------------------------------------------------------------

/** A ward standing on another floor, with a friend inside and a foe at the edge. @param {Kind} kind @param {Rnd} rnd @param {{ rimmed?: boolean, lit?: number, grit?: number, sheen?: number | null }} [o] */
const onFloor = (kind, rnd, o = {}) =>
  KA.scene({
    casterAt: WC,
    allies: [at(-0.4, 0.35)],
    foes: [at(0.98, -0.3)],
    seed: 900,
    ground: KA.earthWard(kind, WC, RA, rnd, o),
  });

/** Ward Against Melee with four bodies in, on and round its edge. @param {Rnd} rnd */
const wardWithBodies = (rnd) =>
  KA.scene({
    casterAt: WC,
    allies: [at(-0.5, -0.3), at(0.62, 0.78)],
    foes: [at(0.98, -0.2), at(-0.86, 0.62)],
    seed: 801,
    ground: KA.earthWard("melee", WC, RA, rnd, {}),
  });

/** An ally ward (Melee) over a foe ward (Foes), centres 60 u apart, different seeds. @param {Rnd} rnd */
const twoWards = (rnd) => {
  const R = RA * 0.78;
  const a = /** @type {Pt} */ ([92, 112]);
  const b = /** @type {Pt} */ ([158, 122]);
  return KA.scene({
    casterAt: a,
    allies: [[70, 150]],
    foes: [b, [182, 70]],
    seed: 802,
    ground:
      KA.earthWard("foes", b, R, prng(8021), { phase: 0.5 }) + KA.earthWard("melee", a, R, rnd, {}),
  });
};

/** The five at 0.42 px/u, three above and two below: the edge shapes alone, the test of telling them apart at distance. */
const fiveSmall = () => {
  const R = KH.u(R_AREA);
  /** @type {Array<[Kind, Pt, number]>} */
  const list = [
    ["melee", [50, 58], 701],
    ["elements", [125, 58], 702],
    ["foes", [200, 58], 703],
    ["stability", [88, 162], 704],
    ["weakness", [162, 162], 705],
  ];
  let g = "";
  for (const [kind, c, seed] of list) {
    g += KH.earthWard(
      kind,
      c,
      R,
      prng(seed),
      kind === "elements" ? { lit: 3 } : kind === "stability" ? { sheen: 0.5 } : { grit: 0.4 },
    );
    g += body(c[0], c[1], SH, C.friend, KH.BODY);
  }
  return g;
};

/** 8v8 at 0.5 px/u with three wards up: Melee and Stability on our side, a foe's Ward Against Foes across the line. */
const crowd = () => {
  const R = KC.u(R_AREA);
  const a = /** @type {Pt} */ ([70, 120]);
  const b = /** @type {Pt} */ ([120, 150]);
  const c = /** @type {Pt} */ ([185, 85]);
  const ground =
    KC.earthWard("stability", b, R, prng(1301), { sheen: 1 }) +
    KC.earthWard("melee", a, R, prng(1302), {}) +
    KC.earthWard("foes", c, R, prng(1303), { phase: 0.2 });
  /** @type {Pt[]} */
  const friends = [a, b, [48, 90], [96, 100], [84, 150], [130, 118], [60, 160], [110, 180]];
  /** @type {Pt[]} */
  const foes = [c, [160, 70], [205, 120], [150, 105], [230, 90], [175, 140], [215, 165], [195, 50]];
  return KC.scene({
    casterAt: friends[0] ?? a,
    allies: friends.slice(1),
    foes,
    seed: 1304,
    ground,
  });
};

/** @type {Array<[string, Array<[string, string, Floor]>]>} */
const extras = [
  [
    `${String(rows.length + 1)}. Sand floors: granite wards on the desert's sandstone and the coast's wet sand, the slice's risk`,
    [
      [
        onFloor("melee", prng(1001)),
        "Ward Against Melee on sandstone #5e5441: the granite is a shade off the floor, so the dark shadow line outside the kerb and each slab's edge carry it. Readable",
        SANDSTONE,
      ],
      [
        onFloor("stability", prng(1002), { sheen: 0.8 }),
        "Ward of Stability on sandstone, the weakest case: flat pavers near the floor's value. The three dark joint rings and the outer shadow line read; the sheen is lost, fine",
        SANDSTONE,
      ],
      [
        onFloor("foes", prng(1003)),
        "Ward Against Foes on wet sand #878472: dark mud on pale sand is the strongest edge of the board; the ripples read as darker lines. Nothing to fix",
        WET_SAND,
      ],
      [
        onFloor("weakness", prng(1004), { grit: 0.6 }),
        "Ward of Weakness on sandstone: the teeth read by their dark edges and cracks, the inward cracks are dark on pale, the grit vanishes (pale on pale): acceptable",
        SANDSTONE,
      ],
    ],
  ],
  [
    `${String(rows.length + 2)}. Dark floors: Training Ground grass and the hall flagstone, with and without the lit rim`,
    [
      [
        onFloor("weakness", prng(1101), { grit: 0.6 }),
        "Ward of Weakness on Training Ground #353926, no rim: the inward cracks sink into the grass and the kerb's facet line is lost; the teeth still read by their lit tops",
        TRAIN,
      ],
      [
        onFloor("weakness", prng(1101), { grit: 0.6, rimmed: true }),
        "the same, rimmed: the pale lip beside each carved crack at 0.9, the lit line on the kerb's inner edge, rim-coloured tooth tops. The dark-floor rule for every ward glyph",
        TRAIN,
      ],
      [
        onFloor("foes", prng(1102), { rimmed: true, phase: 0.6 }),
        "Ward Against Foes on hall flagstone #3a3834, rimmed: soil is near the flagstone's value, so the clods' dark edges and a rim dot on every other clod make the band; ripples read",
        HALL,
      ],
      [
        onFloor("elements", prng(1103), { rimmed: true, lit: 2 }),
        "Ward Against Elements on Training Ground, rimmed: the four stones carry their own lit tops; the sigil gets its pale lip; the air rune is the one glinting here",
        TRAIN,
      ],
    ],
  ],
  [
    `${String(rows.length + 3)}. Edges and overlaps: four bodies on one edge, an ally ward over a foe ward, the five by shape, an 8v8`,
    [
      [
        wardWithBodies(prng(1201)),
        "Ward Against Melee, four bodies: a friend inside, a friend and a foe standing on the kerb, a foe outside. The slabs pass behind a body and go on; bars and names sit above",
        STUDY_FLOOR,
      ],
      [
        twoWards(prng(1202)),
        "an ally's Ward Against Melee over a foe's Ward Against Foes, 60 u apart: slabs and mud never confuse; the pools add to 0.3 where they cross; no shared state",
        STUDY_FLOOR,
      ],
      [
        fiveSmall(),
        "the five at 0.42 px/u, colour and bodies identical: slab wall, four stones, mud band, paving, teeth. Told apart by edge shape alone, the brief's test",
        STUDY_FLOOR,
      ],
      [
        crowd(),
        "8v8 at 0.5 px/u with three wards up (Melee, Stability, a foe's Foes): 16 bodies read over calm floors; the wards are ground, the only air is the cast dust. No shake",
        STUDY_FLOOR,
      ],
    ],
  ],
];

// ---- the board ----------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + extras.length) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast: rising, first 400 ms",
  "standing, 5 s in",
  "mid-life: a step on / a block / the sheen moved",
  "end: sinking, last 800 ms / reduced motion",
];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri + 1)}. ${row.name} · ${row.scale}`, 13, "#d8dde3");
  row.beats.forEach((b, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, b, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});
extras.forEach(([title, panels], ei) => {
  const y = TOP + (rows.length + ei) * ROW_H;
  boardBody += text(LEFT, y + 12, title, 13, "#d8dde3");
  panels.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1000 + ei * 100 + bi, floor)}</g>`;
  });
});

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5320 Earth Magic wards: signature study, 0.9 px/unit (in the area 109 u = 98 px), the caster in the middle",
    13,
  ) +
  text(
    LEFT,
    38,
    "one kerb for all five, what stands on it is the skill; the inside stays calm",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "granite #8e877a (pavers also #837c6f / #978f82) · facet #4a453c · edge #1f1c18 · ochre #c98d3c · pale #d9b27a · dust #cbb897 with rim #e8d8b8 · crack #1a1410 (carved glyphs, with the pale lip beside)",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "soil #6b5338 / #3f2f20 / lit #8a6d4a (Ward Against Foes' mud) · runes, 1 u strokes only: fire #b5603a, water #4e8a96, air #9aa6b0, earth #c98d3c · ward pool #78c8ff / #aae1ff is the renderer's own",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies 14 u · in the area ${String(R_AREA)} u · no red, no large blue; the friend and foe colours are the body rings only · kerb shadow line on every ward · no shake, no pulses, no onBody`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-earth-wards-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(rows.length)} rows`,
);
