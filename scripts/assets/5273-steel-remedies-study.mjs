// Study board for #5980: the Paragon's board I, the skills of no attribute
// (Hexbreaker Aria, Song of Concentration, Signet of Aggression, Remedy
// Signet, Cautery Signet). It sits on board G
// (`5273-steel-motivation-study.mjs`), whose cup, bead and wipe it takes
// unchanged, and on board F's clasp (`5273-steel-leadership-study.mjs`); it
// adds, through `steel-remedy-vocab.mjs`, the cut link, the notches and the
// hot clasp. Row 0 is the family language, rows 1-2 the chants (slice 1),
// rows 3-5 the signets (slice 2), then the floors, the reads apart, and the
// stack with reduced motion.
//
// The numbers on the board, flat at every rank, checked against
// packages/game-core/src/skills/catalog/paragon.ts and statuses/paragon.ts:
//
//   skill                    cost   cast  recharge  what it does
//   Hexbreaker Aria          8 adr  2 s   0 s       each earshot ally's next spell: loses 1 hex; 10 s
//   Song of Concentration    8 adr  2 s   5 s       each earshot ally's next skill cannot be interrupted; 10 s
//   Signet of Aggression     none   1 s   5 s       under a shout or chant: 2 strikes of adrenaline
//   Remedy Signet            none   1 s   4 s       she loses 1 condition
//   Cautery Signet (elite)   none   2 s   15 s      the party loses all conditions; she burns 1 s for each
//
// Output: docs/art/5273-steel-remedies-study.png. Run from the repo root:
//   node scripts/assets/5273-steel-remedies-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { holyCleanseVocab } from "./holy-cleanse-vocab.mjs";
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelRemedyVocab, unboundOwner } from "./steel-remedy-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelRemedyVocab(S);
const L2 = steelRemedyVocab(2.6); // the close-ups
const L1 = steelRemedyVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, dir, add } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelRemedyVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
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

// A party chant: the singer and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([125, 120]);

// ---- figures -----------------------------------------------------------------------

/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    ...more,
    over: mark + (more.over ?? ""),
  });
/** A friend with no bar, for keys and close-ups. @param {Pt} c @param {string} mark @param {Partial<Actor>} [more] */
const bare = (c, mark, more = {}) => ally(c, mark, { bar: false, ...more });
/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);
/** The renderer's chevrons over each body of the singer's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");
/** The Paragon at `c` facing `t`, the spear in hand, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => ally(c, V.heldSpear(c, t) + mark, more);

/** The point a body at `c` facing right looks at. @param {Pt} c */
const ahead = (c) => add(c, RIGHT, 60);

/** The Paragon alone at the middle, `mark` over her, and what the study says of it. @param {string} mark @param {string} s @param {{ more?: Partial<Actor>, air?: string, ground?: string }} [o] */
const hers = (mark, s, o = {}) =>
  scene({
    ground: o.ground,
    actors: [paragon(MID, ahead(MID), mark, o.more)],
    air: (o.air ?? "") + note(18, 206, s),
  });

/** An ally at the middle, `mark` over it. @param {string} mark @param {string} s @param {string} [air] */
const answers = (mark, s, air = "") =>
  scene({ actors: [ally(MID, mark)], air: air + note(18, 206, s) });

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
/** The Paragon singing alone, the word held at cast progress `t`. @param {number} t @param {string} s */
const casting = (t, s) =>
  hers("", s, { ground: L.heldWord(MID, RIGHT, t, { sung: true }), air: castBar(MID, t) });

/** A chant of no attribute landing: the pair, and the cup plate on the singer and two hearers. */
const landed = () =>
  scene({
    ground: sing(SH, SHF, 0.45),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.kept(SH, SHF)),
      ally(A1, L.kept(A1, dir(A1, SH))),
      ally(A2, L.kept(A2, RIGHT)),
    ],
    air: chevrons([SH, A1, A2]),
  });

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const b1 = /** @type {Pt} */ ([46, 110]),
    b2 = /** @type {Pt} */ ([125, 110]),
    b3 = /** @type {Pt} */ ([204, 110]);
  const z = /** @type {Pt} */ ([125, 116]);
  rows.push({
    name: "Steel, the words of no line: the cup for any word kept until you act; a hex cut, adrenaline notched, a price in heat",
    beats: [
      scene({
        actors: [
          bare(b1, L.kept(b1, RIGHT)),
          bare(b2, L.taken(b2, RIGHT, 0.4)),
          bare(b3, fading(L.kept(b3, RIGHT))),
        ],
        air: note(30, 170, "kept") + note(106, 170, "taken") + note(182, 170, "run out"),
      }),
      scene({
        actors: [
          bare(b1, L.cutLink(b1, 0.2)),
          bare(b2, L.cutLink(b2, 0.55)),
          bare(b3, L.cutLink(b3, 0.85)),
        ],
        air: note(32, 170, "60 ms") + note(108, 170, "165 ms") + note(186, 170, "255 ms"),
      }),
      scene({
        Z: 2.6,
        actors: [
          paragon(z, add(z, RIGHT, 60), L2.notches(z, add(z, RIGHT, 60), 0.5), { bar: false }, L2),
        ],
        air: note(18, 206, "two notches: two strikes"),
      }),
      scene({
        Z: 2.6,
        actors: [
          paragon(
            z,
            add(z, RIGHT, 60),
            L2.hotClasp(z, add(z, RIGHT, 60), 0.55),
            { bar: false },
            L2,
          ),
        ],
        air: note(18, 206, "the hot clasp, with the elite hairline"),
      }),
    ],
    captions: [
      "Board G's cup and bead, unchanged. The cup was Motivation's shape; this board widens the rule to any chant kept until the bearer acts, whatever its attribute. These two chants belong to no line, and they are kept in just that way.",
      "The cut link, 300 ms: a hex lost. A gold-lined steel stroke runs level across the body, the dark ring at the chest is cut in two and the halves part. A condition is wiped off the body; a hex holds it, so it is cut.",
      "The notches, 2.6x, 300 ms: adrenaline gained. Two gold-lined strokes across the shaft under the hand, the upper first. Leadership's temper wears short notches for its fury, so the mark is already the family's.",
      "The hot clasp, 2.6x, 300 ms: F's clasp still shut, the gold line in it gone to flame from the hand up. It is Cautery Signet's price and stands on her alone. The hairline down its side says elite.",
    ],
  });
}

// 1 Hexbreaker Aria -------------------------------------------------------------------
rows.push({
  name: "Hexbreaker Aria (8 adrenaline, 2 s cast, no recharge): the next spell each earshot ally casts takes 1 hex off it; 10 s to cast one",
  beats: [
    casting(0.75, "casting, 1.5 of 2 s"),
    landed(),
    answers(
      L.taken(MID, RIGHT, 0.4) + L.cutLink(MID, 0.5),
      "a spell finished: the bead, the cut link",
    ),
    answers(L.taken(MID, RIGHT, 0.4), "no hex on it: the bead, no cut"),
  ],
  captions: [
    "D's held word, sung, both arcs at half the speed, as the cast is 2 s. The adrenaline it costs shows nowhere, as on every chant.",
    "D's landing: the ring, the pair, a chevron and the cup plate on every ally in earshot, the Paragon too.",
    "The ally's spell finishes. The hex and the aria end in one message under the aria's id, so the bead and the cut are one beat. The hex's own look leaves by its own end under them.",
    "A spell cast with no hex on the ally uses the aria up all the same: the bead goes in and nothing is cut. An interrupted spell uses nothing, and the cup stays.",
  ],
});

// 2 Song of Concentration -------------------------------------------------------------
rows.push({
  name: "Song of Concentration (8 adrenaline, 2 s cast, 5 s): the next skill each earshot ally uses cannot be interrupted; 10 s to use one",
  beats: [
    casting(1, "casting, 2 of 2 s"),
    landed(),
    answers(L.taken(MID, RIGHT, 0.5), "a cast begins: the bead goes in", castBar(MID, 0.1)),
    answers(fading(L.kept(MID, RIGHT)), "10 s with no skill used"),
  ],
  captions: [
    "The same held word, full.",
    "The same landing, the same cup. The icon names the song.",
    "The bead goes in as the ally's skill starts, not as it ends: from here to the end of this cast nothing can stop it. No second mark on the caster. An interrupt that fails on it is the renderer's own miss.",
    "Not used: the plain fade, bead and all. Any skill takes the song, a signet or a shout too, so a careless one wastes it, and the bead going in shows that.",
  ],
});

// 3 Signet of Aggression --------------------------------------------------------------
{
  const T = ahead(MID);
  rows.push({
    name: "Signet of Aggression (no cost, 1 s cast, 5 s): under a shout or a chant she gains 2 strikes of adrenaline",
    beats: [
      hers(L.kept(MID, RIGHT) + L.clasp(MID, T, 0.6), "casting, 0.6 of 1 s, under a chant", {
        air: castBar(MID, 0.6),
      }),
      hers(
        L.kept(MID, RIGHT) + L.clasp(MID, T, 1, { lit: true }),
        "the cast ends: the clasp lights",
      ),
      hers(L.kept(MID, RIGHT) + L.notches(MID, T, 0.5), "under a word: the two notches"),
      hers(L.clasp(MID, T, 1, { lit: true }), "under none: the clasp, and nothing"),
    ],
    captions: [
      "F's clasp: iron on the spear's shaft, a gold line growing in it, a steel ring tightening onto it. The plate is some word already on her: that is what the signet asks for.",
      "The clasp lights as the cast ends, as F draws every signet. No ring and no bark: a signet is a word held, not spoken.",
      "Two notches, 300 ms, the upper first. Always two, as the signet always gives two strikes. No number floats: the adrenaline shows on her own skill bar.",
      "With no shout or chant on her the same cast plays and nothing lands. An echo is neither, so an echo arc alone earns no notches.",
    ],
  });

  // 4 Remedy Signet -------------------------------------------------------------------
  rows.push({
    name: "Remedy Signet (no cost, 1 s cast, 4 s): she loses 1 condition",
    beats: [
      hers(L.clasp(MID, T, 0.4), "casting, 0.4 of 1 s", { air: castBar(MID, 0.4) }),
      hers(L.clasp(MID, T, 1, { lit: true }), "the cast ends: the clasp lights"),
      hers(L.wipe(MID, 0.55), "one condition off her: the wipe"),
      hers(L.clasp(MID, T, 1, { lit: true }), "a clean body: the clasp, and nothing"),
    ],
    captions: [
      "The same clasp. Which signet it is, the cast bar names; the clasp says only that it is a signet and a Paragon's.",
      "The same light. The three signets of this board share their first two beats.",
      "G's wipe on herself, 300 ms: the gold-lined stroke down the body and the dark chip off its foot. One stroke for one condition, whichever it was.",
      "Nothing to lose: the message says only that the signet was used, and nothing plays after the clasp.",
    ],
  });

  // 5 Cautery Signet ------------------------------------------------------------------
  const P1 = /** @type {Pt} */ ([66, 128]),
    Q1 = /** @type {Pt} */ ([150, 70]),
    Q2 = /** @type {Pt} */ ([206, 128]),
    Q3 = /** @type {Pt} */ ([140, 182]);
  rows.push({
    name: "Cautery Signet (elite, no cost, 2 s cast, 15 s): the whole party loses all conditions, at any range; she burns 1 s for each",
    beats: [
      hers(L.eliteClasp(MID, T, 0.7), "casting, 1.4 of 2 s", { air: castBar(MID, 0.7) }),
      scene({
        actors: [
          paragon(P1, ahead(P1), L.hotClasp(P1, ahead(P1), 0.55) + L.flameCue(P1)),
          ally(Q1, L.wipe(Q1, 0.55)),
          ally(Q2, L.wipe(Q2, 0.55)),
          ally(Q3, ""),
        ],
        air: note(18, 206, "the fourth: clean"),
      }),
      hers(
        L.wipe(MID, 0.55) + L.hotClasp(MID, T, 0.55) + L.flameCue(MID),
        "her own condition too: wipe and heat",
      ),
      hers(L.eliteClasp(MID, T, 1, { lit: true }), "nobody had one: the clasp, no fire"),
    ],
    captions: [
      "The clasp at half the speed with L's hairline down its side: the elite tell, on the clasp and nowhere else.",
      "One wipe on every body that lost something, all in one beat, near or far, and one stroke however many it lost. On her the clasp's gold goes to flame as the Burning lands. Nothing runs between the bodies.",
      "She is one of the party: her own conditions go first, then the fire comes. The flames are the renderer's Burning; the board adds the hot line on the spear, which says the fire is her own doing.",
      "A clean party: no wipe, no fire. The clasp lights and is gone. How long she burns is the Burning icon's to say; the hot line is the same for 1 s or for 20.",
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
const HEADS = ["the cast", "the word lands", "the answer", "the end, or the case left"];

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
/** The kit on a floor: the cup under its pair, the bead with the cut link, the notches, the wipe, the hot clasp. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([52, 66]),
    q = /** @type {Pt} */ ([196, 66]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([120, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    ground: sing(p, RIGHT, 0.45),
    actors: [
      paragon(p, ahead(p), L.kept(p, RIGHT), { bar: false }),
      bare(q, L.taken(q, RIGHT, 0.5) + L.cutLink(q, 0.6)),
      paragon(a, ahead(a), L.notches(a, ahead(a), 0.5), { bar: false }),
      bare(b, L.wipe(b, 0.6)),
      paragon(c, ahead(c), L.hotClasp(c, ahead(c), 0.55), { bar: false }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the pair and the cup, the bead with the cut link, the notches, the wipe, the hot clasp) on four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: every mark here lies over a body or on the spear, so the pale floor touches only the stroke's ends, the notches and the chip. All three carry iron.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the gold is near the sand in hue, and the iron on either side holds it. The hot line is the most orange thing on the floor.`,
      WET_SAND,
    ],
    [kitOn(), `Training Ground grass ${TRAIN.fill}: all of it reads.`, TRAIN],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the link's iron leans on its steel edge, and the bright stroke through it is what is seen. The hot clasp is the brightest mark.`,
      HALL,
    ],
  ],
);

{
  const v = /** @type {Pt} */ ([0.94, -0.34]);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 60 + Math.floor(i / 3) * 84]);
  const small = /** @type {Array<[string, (c: Pt) => string]>} */ ([
    ["aria taken", (c) => L1.taken(c, v, 0.4) + L1.cutLink(c, 0.5)],
    ["song taken", (c) => L1.taken(c, v, 0.4)],
    ["the wipe", (c) => L1.wipe(c, 0.55)],
    ["aggression", (c) => L1.heldSpear(c, ahead(c)) + L1.notches(c, ahead(c), 0.5)],
    ["the clasp", (c) => L1.heldSpear(c, ahead(c)) + L1.clasp(c, ahead(c), 1)],
    ["hot clasp", (c) => L1.heldSpear(c, ahead(c)) + L1.hotClasp(c, ahead(c), 0.55)],
  ]);
  const marks = scene({
    Z: 1,
    actors: small.map(([, m], i) => bare(cell(i), m(cell(i)))),
    air: small
      .map(([s], i) => text(cell(i)[0] - s.length * 2.5, cell(i)[1] + 30, s, 9, C.ink))
      .join(""),
  });
  const h1 = /** @type {Pt} */ ([42, 112]),
    h2 = /** @type {Pt} */ ([125, 112]),
    h3 = /** @type {Pt} */ ([208, 112]);
  const shapes = scene({
    Z: 2.6,
    actors: [
      bare([70, 104], L2.wipe([70, 104], 0.55)),
      bare([180, 104], L2.cutLink([180, 104], 0.55)),
    ],
    air: note(40, 170, "a condition") + note(166, 170, "a hex"),
  });
  const holy = holyCleanseVocab(S);
  const m1 = /** @type {Pt} */ ([70, 118]),
    m2 = /** @type {Pt} */ ([180, 118]);
  const holyBeat = scene({
    actors: [bare(m1, holy.paneLift(m1, 1, 0.5)), bare(m2, L.cutLink(m2, 0.55))],
    air: note(56, 178, "Monk") + note(156, 178, "Paragon"),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the board's own at game zoom, the wipe against the cut link, a hex lost to a Monk, the burning Paragon against a burning foe",
    [
      [
        marks,
        "At 1 px/unit the wipe is upright and the cut link is level: the direction is what is left of them. The notches are two flecks under the hand, the clasp one over it, and the hot clasp the same one in orange.",
        STUDY,
      ],
      [
        shapes,
        "Close up: the wipe is one stroke down with a chip pushed off its foot; the cut is one stroke across with a ring opened by it. The same steel and gold: the Paragon's two cleanses, one blade.",
        STUDY,
      ],
      [
        holyBeat,
        "A hex off an ally, two ways. The Monk's leaves as a violet pane, lifted off the shoulder in soft light. The Paragon's is iron, cut open at the chest by an edged stroke. No violet is drawn here: the hex's own look is its own to end.",
        STUDY,
      ],
      [
        scene({
          actors: [
            paragon(h1, ahead(h1), L.hotClasp(h1, ahead(h1), 0.55) + L.flameCue(h1)),
            ally(h2, L.flameCue(h2)),
            { x: h3[0], y: h3[1], team: C.foe, health: 0.7, over: L.flameCue(h3) },
          ],
          air: note(16, 178, "Cautery") + note(98, 178, "an ally") + note(190, 178, "a foe"),
        }),
        "Burning is the same cue on all three. Only the Paragon who chose it has the hot line on the spear, for the first 300 ms. No heat is drawn on the bodies she cleaned: heat there would read as their own Burning.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const words = ["song-of-concentration", "hexbreaker-aria", "anthem-of-flame"];
  const owner = unboundOwner(words);
  if (owner !== "anthem-of-flame")
    throw new Error(`the stack panel draws Anthem of Flame, not ${String(owner)}`);
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 66 : 160]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  extraRow(
    rows.length + 2,
    "The stack: three chants on one body, two Cautery Signets in one second over a team of eight, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [bare(big, L2.lead(big, v, "flame") + L2.cutLink(big, 0.55))],
          air: note(12, 206, "three chants, one plate; the aria answers"),
        }),
        "One plate a body, the first worn id sorted over every shout and chant: Anthem of Flame here, over the aria and the song. A spell still answers the aria, and the cut plays under a plate that is not the aria's; only the bead is missing.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: team.map((p, i) =>
            i === 7 || i === 3
              ? paragon(
                  p,
                  ahead(p),
                  L1.wipe(p, 0.55) + L1.hotClasp(p, ahead(p), 0.55) + L1.flameCue(p),
                  { bar: false },
                  L1,
                )
              : bare(p, L1.wipe(p, 0.55)),
          ),
        }),
        "Two Paragons cast Cautery in one second. The first strips all eight; the second finds only what came back between, so sixteen strips take sixteen new conditions. At most a wipe a body and two hot clasps, no ring, no bark, gone in 300 ms.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v: w }) =>
            paragon(
              c,
              add(c, w, 40),
              L1.hotClasp(c, add(c, w, 40), 0.55) + L1.notches(c, add(c, w, 40), 0.5),
              { bar: false },
              L1,
            ),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The clasp and the notches sit on the upright spear and go where the hand goes, as F's. The wipe and the cut are the screen's and never turn. The two never share a cast; they are drawn together to show the places.",
        STUDY,
      ],
      [
        scene({
          ground: sing(SH, SHF, 0.5),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.kept(SH, SHF) + L.clasp(SH, add(SH, SHF, 60), 1)),
            ally(A1, fading(L.kept(A1, dir(A1, SH))) + L.cutLink(A1, 0.55)),
            ally(A2, L.wipe(A2, 0.5)),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the held word, the pair and the clasp stand full, as D and F. A bead taken is the plain fade. The cut link stands with its halves half parted, the notches both drawn, the hot line whole: each one still frame, 300 ms.",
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
    "#5273 Paragon slice, board I: the chants and signets of no attribute. A hex cut, adrenaline notched, a price in heat",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-2; slice 2: rows 3-5. Flat at every rank. Ring, chevrons, bar, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the plate, the cup, the clasp, the link) · spark ${STEEL.spark} (the bead's core) · elite ${STEEL.eliteGold} (Cautery Signet)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `Paragon gold ${PARAGON.gold} (the spines, the bead, the answers' line) · flame ${L.ARROW.flame} (the hot line) · shout ${L.SHOUT} (the renderer's ring, chevron) · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · link r 4.6 u, cut 22 u level, 300 ms · notches 8.8 u wide, 300 ms · hot line 300 ms · bead taken 250 ms, wipe 300 ms (G)`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-remedies-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
