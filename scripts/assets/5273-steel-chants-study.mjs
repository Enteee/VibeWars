// Study board for #5916: the Paragon's Command, board D, the anthems and the
// refrain (Anthem of Weariness, Anthem of Disruption, Anthem of Envy,
// Crippling Anthem, Anthem of Guidance, Bladeturn Refrain). It sits on board
// C (`5273-steel-commands-study.mjs`), whose bark, plate, break and strike
// shape it takes unchanged; it adds, through `steel-chant-vocab.mjs`, the
// sung word: the held word of the cast, the pair of barks, the double spine,
// and the refrain's edge with its pulse. Row 0 is the family language, rows
// 1-5 the anthems (slice 1), row 6 the refrain (slice 2), then the floors,
// the reads apart, and the stack with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts:
//
//   skill                      cost   cast  recharge  rank 12
//   Anthem of Weariness        5e     1 s   10 s      earshot; next attack skill: Weakness 13 s; 8 s
//   Anthem of Disruption       10e    2 s   15 s      earshot; next attack skill interrupts; 8 s
//   Anthem of Envy             6 adr  1 s   6 s       earshot; next attack skill +18 above 50% Health; 10 s
//   Crippling Anthem (elite)   3 adr  1 s   0 s       earshot; next attack skill: Crippled 13 s; 10 s
//   Anthem of Guidance (elite) 2 adr  1 s   0 s       earshot; next attack skill cannot be blocked; 10 s
//   Bladeturn Refrain          5e     1 s   8 s       one ally; +34 armor against slashing, 20 s, renewed
//
// Output: docs/art/5273-steel-chants-study.png. Run from the repo root:
// node scripts/assets/5273-steel-chants-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelChantVocab, wordOwner } from "./steel-chant-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelChantVocab(S);
const L2 = steelChantVocab(2.6); // the close-ups
const L1 = steelChantVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, dir, add } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, bleed?: boolean, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelChantVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.bleed) s += V.bleedDrop([x, y]);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([70, 140]);
const FOE = /** @type {Pt} */ ([190, 108]);
const FACE = dir(ME, FOE);
// A party shout: the shouter and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = L) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    ...more,
    over: mark + (more.over ?? ""),
  });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The shout going out: the renderer's ring and Steel's bark on it, toward `v`. @param {Pt} c @param {Pt} v */
const shout = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.bark(c, v, k, { elite });

/** The renderer's chevrons over each body of the shouter's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");

/** A plain blow on the foe: the bite and the stamp, no weapon's edge. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.stamp(t, c, 1) + V.bite(t, c, 1);

/** The Paragon's order going out: the renderer's ring and the gold-spined bark on it, toward `v`. @param {Pt} c @param {Pt} v */
const order = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.callBark(c, v, k, { elite });

/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => warrior(c, t, "rest", mark, more, V);

/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });
const MID = /** @type {Pt} */ ([125, 120]);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The chant going out: the renderer's ring and the pair of barks on it. @param {Pt} c @param {Pt} v */
const sing = (c, v, k = 0.45, elite = false, V = L) =>
  V.shoutRing(c, k) + V.pair(c, v, k, { elite });

/** The renderer's cast bar over a body, `t` 0..1. @param {Pt} c @param {number} t */
const castBar = (c, t, Z = S) => {
  const w = 34 * Z,
    y = c[1] - BODY * Z - 18 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(3 * Z)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w * t)}" height="${f(3 * Z)}" fill="${C.dangerHot}"/>`
  );
};

/** The Paragon singing alone, the word held at cast progress `t`. @param {number} t @param {string} s @param {{ sung?: boolean, elite?: boolean }} o */
const casting = (t, s, o) =>
  scene({
    ground: L.heldWord(MID, RIGHT, t, o),
    actors: [paragon(MID, add(MID, RIGHT, 60))],
    air: castBar(MID, t) + note(18, 206, s),
  });

/** An anthem landing: the pair, and the anthem plate on the chanter and two hearers. */
const landed = (elite = false) =>
  scene({
    ground: sing(SH, SHF, 0.45, elite),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF, { elite })),
      ally(A1, L.anthem(A1, dir(A1, SH), { elite })),
      ally(A2, L.anthem(A2, RIGHT, { elite })),
    ],
    air: chevrons([SH, A1, A2]),
  });

/** An ally's attack skill spending its anthem on the foe, who wears `cue`. @param {string} air @param {Partial<Actor>} [more] */
const spend = (air, more = {}) =>
  scene({
    actors: [warrior(ME, FOE, "strike", L.anthemBreak(ME, FACE, 0.35)), foe(FOE, more)],
    air: blow(ME, FOE) + air,
  });

// 0 Family language ------------------------------------------------------------------
{
  const b1 = /** @type {Pt} */ ([58, 62]),
    b2 = /** @type {Pt} */ ([58, 164]);
  const h = [0.15, 0.6, 1].map((_, i) => /** @type {Pt} */ ([46 + i * 76, 108]));
  const p1 = /** @type {Pt} */ ([66, 104]),
    p2 = /** @type {Pt} */ ([184, 104]);
  rows.push({
    name: "Steel, the word that is sung: board C's bark, spine and plate, each doubled; and the refrain's own small edge",
    beats: [
      scene({
        ground: h
          .map((p, i) => L.heldWord(p, RIGHT, [0.15, 0.6, 1][i] ?? 1, { sung: true }))
          .join(""),
        actors: h.map((p) => ally(p, "", { bar: false })),
        air: h.map((p, i) => note(p[0] - 12, p[1] + 48, ["15%", "60%", "100%"][i] ?? "")).join(""),
      }),
      scene({
        ground: order(b1, RIGHT, 0.45) + sing(b2, RIGHT),
        actors: [
          paragon(b1, add(b1, RIGHT, 60), "", { bar: false }),
          paragon(b2, add(b2, RIGHT, 60), "", { bar: false }),
        ],
        air: note(168, 40, "C: shouted") + note(168, 206, "D: sung"),
      }),
      scene({
        Z: 2.6,
        actors: [
          ally(p1, L2.command(p1, RIGHT, "strike"), { bar: false }),
          ally(p2, L2.anthem(p2, RIGHT), { bar: false }),
        ],
        air: note(42, 170, "C: shouted") + note(164, 170, "D: sung"),
      }),
      scene({
        Z: 2.6,
        actors: [
          ally(p1, L2.refrain(p1, RIGHT), { bar: false }),
          ally(p2, L2.refrain(p2, RIGHT, { pulse: 0.5 }), { bar: false }),
        ],
        air: note(48, 170, "worn") + note(158, 170, "renewed"),
      }),
    ],
    captions: [
      "The held word: the first Command skills with a cast. A short gold-spined arc in front of the mouth grows with the cast bar, where the bark will leave from. An anthem's second stands behind it over the last third. No light, no flare: it is breath.",
      "The pair: C's bark on the renderer's ring, and the same bark a beat behind, nearer the singer, smaller and fainter. Two in line, never two equal. One is a shout, two are a chant.",
      "The anthem plate, 2.6x: C's plate at C's place with two gold lines for one, and C's strike shape. All five anthems act on the next attack skill, so all five are strike. The icon names which.",
      "The refrain, 2.6x: not the plate but a mark of its own, a small steel blade slid past the shield shoulder, one gold line along it. When a chant or shout ends on the bearer the echo renews, and a bright run goes down the line.",
    ],
  });
}

// 1 Anthem of Weariness ------------------------------------------------------------
rows.push({
  name: "Anthem of Weariness (5e, 1 s cast, 10 s): each earshot ally's next attack skill also causes Weakness, 8 s to use it",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    spend(note(18, 206, "the next attack skill: spent"), { over: L.weakWeapon(FOE, ME) }),
    alone(fading(L.anthem(MID, RIGHT)), "8 s with no attack skill"),
  ],
  captions: [
    "The held word at half the cast: one arc, growing. The second comes over the last third. Interrupted or cancelled, both go at once and no bark leaves.",
    "The song lands as the cast ends: the ring, the pair, a chevron and the anthem plate on every ally in earshot, the Paragon too. Painted once, at the singer.",
    "Each bearer spends its own: the break, both lines snapped, in its attack skill's message, hit or miss. The Weakness is the condition's own cue on the foe. A plain attack spends nothing.",
    "Not used: the 300 ms fade. An ally that brings no attack skill wears it to the end.",
  ],
});

// 2 Anthem of Disruption -----------------------------------------------------------
rows.push({
  name: "Anthem of Disruption (10e, 2 s cast, 15 s): each earshot ally's next attack skill also interrupts, 8 s to use it",
  beats: [
    casting(0.9, "casting, 1.8 of 2 s", { sung: true }),
    landed(),
    spend(L.breakCast(FOE, ME) + note(18, 206, "spent: the interrupt's own spark")),
    scene({
      actors: [warrior(ME, FOE, "strike", L.anthemBreak(ME, FACE, 0.35)), foe(FOE)],
      air: float(FOE, "miss") + note(18, 206, "missed or blocked: still spent"),
    }),
  ],
  captions: [
    "The longest cast here, so the slowest word: both arcs grow with the bar, never by a clock. At 90% the second is nearly full.",
    "The same landing as every anthem. The two seconds and the ten energy make it no louder.",
    "The break at the attacker; at the foe, the family's interrupt spark, and only when a cast was stopped. The chant's id is nowhere in the message, so D adds nothing on the foe.",
    "The attack skill misses or is blocked and the anthem is gone all the same: the break, and no interrupt. The plate tells the truth, the word was used.",
  ],
});

// 3 Anthem of Envy -----------------------------------------------------------------
rows.push({
  name: "Anthem of Envy (6 adrenaline, 1 s cast, 6 s): each earshot ally's next attack skill deals +18 above 50% Health, 10 s to use it",
  beats: [
    casting(0.3, "casting, 0.3 of 1 s", { sung: true }),
    landed(),
    spend(float(FOE, "-61", FLOAT_HARM) + note(18, 206, "above 50%: the float has the +18")),
    spend(float(FOE, "-43", FLOAT_HARM) + note(18, 206, "below 50%: spent for nothing"), {
      health: 0.35,
    }),
  ],
  captions: [
    "Early in the cast: a fleck of steel with a gold line. Small on purpose, the bar above says how long.",
    "The same landing. Nothing marks a foe above 50% Health: that test is the server's, at the blow.",
    "The bonus is inside the blow's damage and has no event of its own. The break on the attacker and the float are the whole read.",
    "Against a foe below half the attack skill spends the anthem and adds nothing. The same break: the word was used, whatever it was worth.",
  ],
});

// 4 Crippling Anthem ---------------------------------------------------------------
rows.push({
  name: "Crippling Anthem (elite, 3 adrenaline, 1 s cast, no recharge): each earshot ally's next attack skill causes Crippled, 10 s to use it",
  beats: [
    casting(1, "the cast's last frame", { sung: true, elite: true }),
    landed(true),
    spend(note(18, 206, "spent: the Crippled cue"), { under: L.crippleDust(FOE, FACE) }),
    scene({
      ground: sing(SH, SHF, 0.45, true),
      actors: [
        paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF, { elite: true })),
        ally(A1, L.anthem(A1, dir(A1, SH), { elite: true })),
        ally(A2, L.anthem(A2, RIGHT, { elite: true })),
      ],
      air: chevrons([SH, A1, A2]) + note(110, 18, "sung again: renewed in place"),
    }),
  ],
  captions: [
    "Both arcs full, the elite hairline on the near one's outer edge. On the next frame they leave as the pair.",
    "The landing with C's elite hairline: on both barks and along the plate's inner edge. Beside the two gold lines it is a third, under a pixel at game zoom. The icon says elite.",
    "The break on the attacker, the Crippled cue on the foe.",
    "No recharge: a Paragon with the adrenaline sings it again at once. A plate still worn is renewed in place and does not flash; only the ring, the pair and the chevrons play again.",
  ],
});

// 5 Anthem of Guidance -------------------------------------------------------------
rows.push({
  name: "Anthem of Guidance (elite, 2 adrenaline, 1 s cast, no recharge): each earshot ally's next attack skill cannot be blocked, 10 s to use it",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", { sung: true, elite: true }),
    landed(true),
    scene({
      ground: L.shoutRing(ME, 0.35),
      actors: [warrior(ME, FOE, "wind", L.anthemBreak(ME, FACE, 0.35)), foe(FOE)],
      air: chevrons([ME]) + note(18, 18, "the attack skill starts: spent"),
    }),
    scene({
      actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { band: true })],
      air: blow(ME, FOE) + note(18, 206, "it lands through the stance"),
    }),
  ],
  captions: [
    "As Crippling Anthem: the hairline is on the near arc from the start.",
    "The same landing. The two elites are one look; what they do shows only at the spend.",
    "The odd one: it is spent as the attack skill starts, not as it lands, under the chant's own id. So the renderer's ring and a chevron replay on the bearer. The break plays; the pair must not.",
    "The blow lands on a body in a blocking stance. No tell for 'cannot be blocked', as on board B: a blow that landed is the read. Interrupted before it, the anthem is still gone.",
  ],
});

// 6 Bladeturn Refrain --------------------------------------------------------------
{
  const N = /** @type {Pt} */ ([188, 92]);
  const P = /** @type {Pt} */ ([62, 146]);
  const v = dir(P, N);
  rows.push({
    name: "Bladeturn Refrain (echo, 5e, 1 s cast, 8 s): one ally has +34 armor against slashing, 20 s, renewed each time a chant or shout ends on it",
    beats: [
      casting(1, "one arc: said to one ally", {}),
      scene({
        ground: L.callBark(P, v, 0.45),
        actors: [paragon(P, N), ally(N, L.refrain(N, RIGHT))],
        air: note(18, 206, "no ring: an echo is no shout"),
      }),
      scene({
        actors: [
          warrior(
            ME,
            FOE,
            "strike",
            L.anthemBreak(ME, FACE, 0.35) + L.refrain(ME, FACE, { pulse: 0.5 }),
          ),
          foe(FOE),
        ],
        air: blow(ME, FOE) + note(18, 206, "an anthem spent: the refrain renewed"),
      }),
      alone(fading(L.refrain(MID, RIGHT)), "20 s with no word ending"),
    ],
    captions: [
      "The held word with no second arc: a refrain is not a chant. It is one word to one ally, as C's call.",
      "C's call, turned to the ally named, with no ring and no chevron: the renderer gives those to shouts and chants alone. The refrain's edge is on that ally.",
      "The pay: any chant or shout that ends on the bearer, spent or run out, renews the 20 s, and the line lights along its length, 300 ms. The plate goes, the edge stays.",
      "Left alone, the fade. Nothing shows a slashing blow turned: the armor is inside its damage. The edge stands apart from the plate, so a body can wear both.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast",
  "the word lands",
  "the spend, or the renewal",
  "the end, or the case left",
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
/** The kit on a floor: a singer holding, a chant going out, the plate, the break, the refrain. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([52, 66]),
    q = /** @type {Pt} */ ([190, 60]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([120, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    ground: sing(p, RIGHT, 0.45, true) + L.heldWord(q, RIGHT, 1, { sung: true }),
    actors: [
      paragon(p, add(p, RIGHT, 60), L.anthem(p, RIGHT, { elite: true }), { bar: false }),
      ally(q, "", { bar: false }),
      ally(a, L.anthem(a, RIGHT), { bar: false }),
      ally(b, L.anthemBreak(b, RIGHT, 0.35), { bar: false }),
      ally(c, L.refrain(c, RIGHT, { pulse: 0.5 }), { bar: false }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the pair, the held word, the plate, the break, the refrain renewed) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the far bark is the risk, faint steel on cream. Its iron outline holds it; it may not go under 0.6.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the pair reads by its outlines. The refrain's edge is the one mark that lies past the rim, and its iron keeps it off the sand.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the two barks in line are the brightest thing on the ground.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: every gold line reads, the held word's too.`,
      HALL,
    ],
  ],
);

// Reads apart ------------------------------------------------------------------------
{
  const v = RIGHT;
  const bare = (/** @type {Pt} */ c, /** @type {string} */ mark, more = {}) =>
    ally(c, mark, { bar: false, ...more });
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 30, s, 9, C.ink);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 44 + Math.floor(i / 3) * 68]);

  /** @type {Array<[string, string]>} */
  const worn = [
    ["L fear", L1.rally(cell(0), v, "fear")],
    ["C strike", L1.command(cell(1), v, "strike")],
    ["D anthem", L1.anthem(cell(2), v)],
    ["D elite", L1.anthem(cell(3), v, { elite: true })],
    ["D refrain", L1.refrain(cell(4), v)],
    ["renewed", L1.refrain(cell(5), v, { pulse: 0.5 })],
    ["both", L1.anthem(cell(6), v) + L1.refrain(cell(6), v)],
    ["C + refrain", L1.command(cell(7), v, "guard") + L1.refrain(cell(7), v)],
    ["bare", ""],
  ];
  const marks = scene({
    Z: 1,
    actors: worn.map(([, mark], i) => bare(cell(i), mark)),
    air: worn.map(([s], i) => label(cell(i), s)).join(""),
  });

  const from = [40, 92, 144, 196].map((y) => /** @type {Pt} */ ([40, y - 6]));
  const at = (/** @type {number} */ i) => from[i] ?? ME;
  const barks = scene({
    Z: 1,
    ground:
      shout(at(0), v, 0.45, L1) +
      order(at(1), v, 0.45, L1) +
      sing(at(2), v, 0.45, false, L1) +
      L1.callBark(at(3), v, 0.45),
    actors: from.map((p) => warrior(p, add(p, v, 40), "rest", "", { bar: false }, L1)),
    air: ["L shout", "C order", "D chant", "D refrain"]
      .map((s, i) => text(150, at(i)[1] + 3, s, 9, C.ink))
      .join(""),
  });

  const g = [50, 125, 200].map((x) => /** @type {Pt} */ ([x, 104]));
  const [g1 = ME, g2 = ME, g3 = ME] = g;
  const guards = scene({
    actors: [
      bare(g1, L.guardMark(g1, "slant"), { band: true }),
      bare(g2, L.refrain(g2, v)),
      bare(g3, L.guardMark(g3, "slant") + L.refrain(g3, v), { band: true }),
    ],
    air:
      note(g1[0] - 30, 160, "Warrior J") +
      note(g2[0] - 20, 160, "refrain") +
      note(g3[0] - 14, 160, "both"),
  });

  const e1 = /** @type {Pt} */ ([66, 104]),
    e2 = /** @type {Pt} */ ([184, 104]);
  const kept = scene({
    Z: 2.6,
    actors: [bare(e1, L2.anthem(e1, v)), bare(e2, L2.sungPlate(e2, v))],
    air: note(36, 170, "D: strike") + note(136, 170, "E and G: their own shape"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: sung against shouted, the refrain against Warrior J's guard (game zoom is 1 px/unit), and what is kept for the later chants",
    [
      [
        marks,
        "At 1 px/unit the double spine is one wider gold line: warmer than C's, not countable. On the plate it is a hint, and the icon names the anthem. The refrain's edge stands off the rim and is never taken for the plate.",
        STUDY,
      ],
      [
        barks,
        "The bark is where sung reads apart from shouted: two in line against one, at game zoom and from across the field. The refrain's lone bark has no ring round it.",
        STUDY,
      ],
      [
        guards,
        "A guard stance is three marks round the band and flares when it blocks. The refrain is one blade on one side, never sparks and turns no blow away: it is armor, not a block. Worn together they stay two things.",
        STUDY,
      ],
      [
        kept,
        "Kept for Leadership (E) and Motivation (G): the pair and the double spine are every chant's. The strike shape and the refrain's edge are Command's, so E and G bring their own shape to the same plate.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const words = [
    "anthem-of-guidance",
    "anthem-of-weariness",
    "crippling-anthem",
    "go-for-the-eyes",
    "watch-yourself",
  ];
  const owner = wordOwner(words);
  if (owner !== "anthem-of-guidance")
    throw new Error(`the stack panel draws Anthem of Guidance, not ${String(owner)}`);
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 66 : 160]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  extraRow(
    rows.length + 2,
    "The stack: five words and the refrain on one body, a team of eight, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [
            bare(
              big,
              L2.stitches(big, v, 2) +
                L2.pennant(big, v) +
                L2.anthem(big, v, { elite: true }) +
                L2.refrain(big, v),
            ),
          ],
          air: note(12, 206, "Anthem of Guidance and four more: one plate"),
        }),
        "One plate a body, shouted or sung: the first worn id, sorted. Anthem of Guidance here over two more anthems, Go for the Eyes! and Watch Yourself!. The refrain keeps its own place, as the stitches and the pennant do.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: sing(self, v, 0.45, true, L1),
          actors: team.map((p, i) =>
            bare(
              p,
              L1.anthem(p, v, { elite: true }) + (i === 2 || i === 7 ? L1.refrain(p, v) : ""),
            ),
          ),
          air: chevrons(team, L1),
        }),
        "Crippling Anthem over a team of eight, game zoom: one ring, one pair, eight chevrons, eight plates, two refrains. A second song adds only the ring, the pair and the chevrons.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v: w }) =>
            bare(c, L1.weapon(c, add(c, w, 40), "rest") + L1.anthem(c, w) + L1.refrain(c, w)),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The two places turn with the body: the plate in L's free run past the front, the edge behind the shield shoulder, slid off the top so the health bar stays clear. They never meet.",
        STUDY,
      ],
      [
        scene({
          ground: sing(SH, SHF, 0.5) + L.heldWord(A2, RIGHT, 1, { sung: true }),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF)),
            ally(A1, L.anthem(A1, dir(A1, SH)) + L.refrain(A1, dir(A1, SH), { lit: true })),
            ally(A2),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the held word stands at full size through the cast. The pair is held at half earshot on the still ring, 0.5 s. A renewal lights the whole line, still, 300 ms. A break is the plain fade.",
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
    "#5273 Paragon slice, Command board D: the anthems and the refrain. Board C's gold-spined word, sung: everything doubled",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-5 (the anthems); slice 2: row 6 (the refrain). Rank 12. Ring, chevrons, cast bar: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the word, the plate, the refrain's edge) · spark ${STEEL.spark} (the renewal) · elite ${STEEL.eliteGold} (the two elites) · Paragon gold ${PARAGON.gold} (every spine)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${L.SHOUT} is the renderer's ring and chevron · floats, condition cues, the interrupt, icons: existing looks · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · held word r+5.8 and r+2.6 · far bark 10 u behind at 0.6 · double spine 2 x 0.9 u · refrain's edge at r+4.8, 2.2 rad off the facing`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-chants-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
