// Study board for #5916: the Paragon's Command, board D, the anthems and the
// refrain (Anthem of Weariness, Crippling Anthem, Anthem of Disruption,
// Anthem of Guidance, Anthem of Envy, Bladeturn Refrain). It sits on board
// C's commands (`5273-steel-commands-study.mjs`), whose spined bark, plate,
// place, break and calls it takes unchanged, and adds, through
// `steel-chant-vocab.mjs`, the sung word: the doubled bark, the held word
// (the cast), the sung plate with the twin spine and the turned edge. Row 0
// is the family language, rows 1-5 the five anthems (slice D1), row 6 the
// refrain (slice D2), then the floors, the reads apart, the stack and
// reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts:
//
//   skill                      cost   cast  recharge  rank 12
//   Anthem of Weariness        5e     1 s   10 s      earshot, 8 s; the next attack skill also causes Weakness 13 s
//   Crippling Anthem (elite)   3 adr  1 s   0 s       earshot, 10 s; the next attack skill causes Crippled 13 s
//   Anthem of Disruption       10e    2 s   15 s      earshot, 8 s; the next attack skill also interrupts
//   Anthem of Guidance (elite) 2 adr  1 s   0 s       earshot, 10 s; the next attack skill cannot be blocked
//   Anthem of Envy             6 adr  1 s   6 s       earshot, 10 s; the next attack skill +18 vs foes above 50% Health
//   Bladeturn Refrain (echo)   5e     1 s   8 s       one ally, 20 s; +34 armour vs slashing; renewed when a chant or shout ends on them
//
// Output: docs/art/5273-steel-chants-study.png. Run from the repo root:
// node scripts/assets/5273-steel-chants-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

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
import { plateOwner, steelChantVocab } from "./steel-chant-vocab.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";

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
const CAST_FILL = "#dfe7f1";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, casting?: number, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bars on top: Health, and the cast bar under it while `casting`.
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
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
    if (o.casting !== undefined) {
      const ct = top + h + 1.5 * Z,
        ch = 3 * Z;
      s += `<rect x="${f(x - w / 2)}" y="${f(ct)}" width="${f(w)}" height="${f(ch)}" fill="${BAR_BG}"/>`;
      s += `<rect x="${f(x - w / 2)}" y="${f(ct)}" width="${f(w * o.casting)}" height="${f(ch)}" fill="${CAST_FILL}"/>`;
    }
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
// A chant: the chanter and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([125, 120]);

/**
 * A Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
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
/** A friend with no bar, for the keys and the close-ups. @param {Pt} p @param {string} mark */
const bare = (p, mark = "") => ally(p, mark, { bar: false });
/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => warrior(c, t, "rest", mark, more, V);

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;
/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);
/** A label under a body. @param {Pt} p @param {string} s */
const label = (p, s, Z = 1) => text(p[0] - s.length * 2.4, p[1] + BODY * Z + 14, s, 9, C.ink);

/** The renderer's chevrons over each body of the chanter's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");
/** A plain blow on the foe: the bite and the stamp, no weapon's edge. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.stamp(t, c, 1) + V.bite(t, c, 1);
/** C's order going out: the ring and one spined bark. @param {Pt} c @param {Pt} v */
const order = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.callBark(c, v, k, { elite });
/** The chant landing: the ring and the doubled bark toward `v`. @param {Pt} c @param {Pt} v */
const sung = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.sungBark(c, v, k, { elite });

/** The land: the chanter and two hearers, each with the sung plate. */
const land = (elite = false) =>
  scene({
    ground: sung(SH, SHF, 0.35, L, elite),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF, { elite })),
      ally(A1, L.anthem(A1, dir(A1, SH), { elite })),
      ally(A2, L.anthem(A2, RIGHT, { elite })),
    ],
    air: chevrons([SH, A1, A2]),
  });
/** The cast: the chanter `p` of the way through, the held word at the rim, the hearers plain. @param {number} p */
const casting = (p, elite = false) =>
  scene({
    actors: [
      paragon(SH, add(SH, SHF, 60), L.heldWord(SH, SHF, p, { elite }), { casting: p }),
      ally(A1),
      ally(A2),
    ],
  });
/** The spend: the ally at ME uses an attack skill on the foe; the break at the ally, `rider` over the foe. */
const spend = (rider = "", elite = false, foeHealth = 0.8) =>
  scene({
    ground: blow(ME, FOE),
    actors: [
      warrior(ME, FOE, "strike", L.anthemBreak(ME, dir(ME, FOE), 0.35)),
      foe(FOE, { health: foeHealth }),
    ],
    air: rider + note(12, 18, elite ? "spent: the break, elite or not" : "spent: the break"),
  });
/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const b1 = /** @type {Pt} */ ([56, 62]),
    b2 = /** @type {Pt} */ ([56, 164]);
  const w = /** @type {Pt} */ ([66, 104]),
    p = /** @type {Pt} */ ([184, 104]);
  const e1 = /** @type {Pt} */ ([70, 100]),
    e2 = /** @type {Pt} */ ([184, 100]);
  rows.push({
    name: "Steel, the Paragon's sung word: C's bark and plate doubled. Two barks for a chant, the twin spine on the plate, the held word, the turned edge",
    beats: [
      scene({
        ground: order(b1, RIGHT, 0.45) + sung(b2, RIGHT, 0.45),
        actors: [
          paragon(b1, add(b1, RIGHT, 60), "", { bar: false }),
          paragon(b2, add(b2, RIGHT, 60), "", { bar: false }),
        ],
        air: note(150, 40, "C: one bark, shouted") + note(150, 206, "D: two, sung"),
      }),
      scene({
        Z: 2.6,
        actors: [bare(w, L2.command(w, RIGHT, "strike")), bare(p, L2.anthem(p, RIGHT))],
        air: note(22, 170, "C: Go for the Eyes!") + note(140, 170, "D: an anthem"),
      }),
      scene({
        actors: [
          paragon(SH, add(SH, SHF, 60), L.heldWord(SH, SHF, 0.6), { casting: 0.6 }),
          ally(A1),
          ally(A2),
        ],
        air: note(12, 18, "the cast, 0.6 s of 1 s: the near bark grows at her rim"),
      }),
      scene({
        ground: L.turnedEdge(e1, RIGHT) + L.turnedEdge(e2, RIGHT, { pulse: 1 }),
        actors: [bare(e1), bare(e2)],
        air: note(30, 170, "the refrain, worn") + note(140, 170, "renewed: the lit edge"),
      }),
    ],
    captions: [
      "The doubled bark: two of C's spined barks on the renderer's ring, one behind the other along the word, 12 u apart, both leaving with the ring. One bark is a shouted word, two a sung one. C never doubles.",
      "The sung plate, 2.6x: L's plate at L's place with the twin spine, two gold lines where C runs one, and no shape over them. Every Command anthem rides the next attack skill; the icon names which. C's plates all carry a shape.",
      "The held word: the first Command skills with a cast. The near bark forms at the chanter's own rim toward the facing and grows over the cast; at the release it is the near of the pair. Stopped, it is gone.",
      "The turned edge: Bladeturn Refrain worn, on the ground in front of the feet, a steel bar lying across the facing with its leading third bent away, the twin spine along it. Renewed, its outer edge lights 250 ms.",
    ],
  });
}

// 1 Anthem of Weariness ---------------------------------------------------------------
rows.push({
  name: "Anthem of Weariness (5e, 1 s, 10 s): for 8 s, each earshot ally's next attack skill also causes Weakness, 13 s",
  beats: [
    land(),
    alone(L.anthem(MID, RIGHT), "worn: 8 s, or the next attack skill"),
    spend(float(FOE, "Weakness", FLOAT_HARM)),
    alone(fading(L.anthem(MID, RIGHT)), "8 s with no attack skill: the fade"),
  ],
  captions: [
    "The land: the ring, the doubled bark along the facing and the renderer's chevrons; the sung plate on every hearer, the chanter among them. One message, a hit per hearer; the barks paint once, at the chanter.",
    "Worn: the sung plate at L's place, the twin spine and nothing cut over it. The status icon says Weariness; the plate says only that a sung word is worn.",
    "The spend: the ally's next attack skill. Its own message ends the anthem (status-expired, spentBy the attack), so the plate breaks as L's with the twin spine snapped. The Weakness on the foe is the renderer's cue.",
    "No attack skill in 8 s: the 300 ms fade, when no other shout or anthem is left to take the plate. A plain attack spends nothing and draws nothing.",
  ],
});

// 2 Crippling Anthem -------------------------------------------------------------------
{
  const worn = ["crippling-anthem", "go-for-the-eyes"];
  if (plateOwner(worn) !== "crippling-anthem") throw new Error("row 2 panel 2 draws the anthem");
  rows.push({
    name: "Crippling Anthem (elite, 3 adrenaline, 1 s, 0 s): for 10 s, each earshot ally's next attack skill causes Crippled, 13 s",
    beats: [
      land(true),
      alone(
        L.anthem(MID, RIGHT, { elite: true }),
        "with Go for the Eyes!: the anthem owns the plate",
      ),
      spend(float(FOE, "Crippled", FLOAT_HARM), true),
      scene({
        ground: sung(SH, SHF, 0.35, L, true),
        actors: [
          paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF, { elite: true })),
          ally(A1, L.anthem(A1, dir(A1, SH), { elite: true })),
          ally(A2, L.anthem(A2, RIGHT, { elite: true })),
        ],
        air: chevrons([SH, A1, A2]) + note(12, 18, "4 s later, still worn: the plates stay"),
      }),
    ],
    captions: [
      "The elite: A's hairline along both barks and the plate's inner edge, as Incoming!'s. Adrenaline changes nothing drawn.",
      "The common case, a Warrior under Go for the Eyes! and this: one plate, the first id sorted. crippling-anthem sorts before go-for-the-eyes, so the plate is sung: twin spine, no shape, hairline. The icons name both.",
      "The spend: the break, and the renderer's Crippled cue on the foe. Go for the Eyes! ends on the same swing, but it did not own the plate, so one break plays, not two.",
      "0 s recharge: chanted again while worn. The statuses are reapplied in place, nothing ends: no break, no fade, the plates stay. Only the ring, the two barks and the chevrons are added.",
    ],
  });
}

// 3 Anthem of Disruption ---------------------------------------------------------------
rows.push({
  name: "Anthem of Disruption (10e, 2 s, 15 s): for 8 s, each earshot ally's next attack skill also interrupts",
  beats: [
    casting(0.5),
    land(),
    scene({
      ground: blow(ME, FOE),
      actors: [
        warrior(ME, FOE, "strike", L.anthemBreak(ME, dir(ME, FOE), 0.35)),
        foe(FOE, { casting: 0.6 }),
      ],
      air:
        float(FOE, "Interrupted", FLOAT_INFO) +
        note(12, 18, "the foe's cast bar stops: the renderer's"),
    }),
    scene({
      actors: [
        paragon(SH, add(SH, SHF, 60), L.heldWord(SH, SHF, 0.7, { a: 0.35 }), { casting: 0.7 }),
        ally(A1),
        ally(A2),
      ],
      air:
        float(SH, "Interrupted", FLOAT_INFO) +
        note(12, 18, "her cast stopped: the held word goes, nothing lands"),
    }),
  ],
  captions: [
    "The longest cast on the board, 2 s: the held word grows twice as slowly, here at 1 s. The cast bar is the renderer's; the word at her rim is ours, and it says a sung word is coming.",
    "The land at 2 s: the same as every anthem. Cost, cast and length size nothing.",
    "The spend: the ally's attack skill interrupts whatever the foe was casting. The stopped cast bar and the word are the renderer's; ours is the break at the ally.",
    "The cast stopped (interrupted, or let go): the held word fades over 250 ms, as E's spark. No ring, no bark, no plate: nothing was sung.",
  ],
});

// 4 Anthem of Guidance -----------------------------------------------------------------
{
  const worn = ["anthem-of-guidance", "go-for-the-eyes", "shields-up"];
  if (plateOwner(worn) !== "anthem-of-guidance") throw new Error("row 4 panel 2 draws the anthem");
  rows.push({
    name: "Anthem of Guidance (elite, 2 adrenaline, 1 s, 0 s): for 10 s, each earshot ally's next attack skill cannot be blocked",
    beats: [
      land(true),
      scene({
        Z: 2.6,
        actors: [bare(MID, L2.stitches(MID, RIGHT, 2) + L2.anthem(MID, RIGHT, { elite: true }))],
        air: note(12, 206, "Guidance, Go for the Eyes!, Shields Up!: one plate"),
      }),
      scene({
        ground: blow(ME, FOE),
        actors: [
          warrior(ME, FOE, "strike", L.anthemBreak(ME, dir(ME, FOE), 0.35)),
          foe(FOE, { band: true, over: L.guardMark(FOE, "buckler") }),
        ],
        air: float(FOE, "31", FLOAT_HARM) + note(12, 18, "a blocking foe: the hit lands, no flare"),
      }),
      alone(
        L.anthem(MID, RIGHT, { elite: true }),
        "a plain attack: Go for the Eyes! ends, the anthem stays",
      ),
    ],
    captions: [
      "The land, with the hairline. Unblockable has no event of its own, as B's unblockables: the hit that lands is the tell.",
      "Three words of two professions, 2.6x: the first id sorted owns the plate, Guidance here. The Warrior's stitches keep their place. Nothing of ours says three.",
      "The spend through a block stance: the blow lands and J's flare does not play, which is the whole read. The break at the ally. This anthem ends in a message of its own under the chant's id; the break does not care whose.",
      "The bearer swings without a skill: Go for the Eyes! ends, the anthem does not. It owned the plate, so nothing breaks and the plate stays sung. The shout's icon goes; that is its end.",
    ],
  });
}

// 5 Anthem of Envy ---------------------------------------------------------------------
{
  const worn = ["anthem-of-disruption", "anthem-of-envy", "anthem-of-weariness"];
  if (plateOwner(worn) !== "anthem-of-disruption")
    throw new Error("row 5 panel 2 draws Disruption's");
  rows.push({
    name: "Anthem of Envy (6 adrenaline, 1 s, 6 s): for 10 s, each earshot ally's next attack skill deals +18 against foes above 50% Health",
    beats: [
      land(),
      alone(L.anthem(MID, RIGHT), "Disruption, Envy, Weariness: one plate"),
      spend(float(FOE, "49", FLOAT_HARM), false, 0.8),
      spend(float(FOE, "31", FLOAT_HARM), false, 0.3),
    ],
    captions: [
      "The land. Six adrenaline is the dearest word here and changes nothing drawn: amounts size nothing.",
      "Three anthems on one body: one plate, the first id sorted, Disruption's. All three ride the same next attack skill and all three end on it; the icons count them.",
      "The spend on a foe above half: the +18 is inside the blow's damage, so the float carries it and nothing of ours does. The break at the ally.",
      "The spend on a foe below half: the same break, a plainer float. The test is the server's; D reads it only through the number.",
    ],
  });
}

// 6 Bladeturn Refrain ------------------------------------------------------------------
{
  const N = /** @type {Pt} */ ([186, 100]);
  const c = /** @type {Pt} */ ([70, 150]);
  const v = dir(c, N);
  rows.push({
    name: "Bladeturn Refrain (echo, 5e, 1 s, 8 s): for 20 s, one ally has +34 armour against slashing; renewed each time a chant or shout ends on them",
    beats: [
      scene({
        ground: L.sungBark(c, v, 0.35) + L.turnedEdge(N, RIGHT),
        actors: [paragon(c, N), ally(N)],
        air: note(12, 18, "no ring, no chevron: an echo is not shouted"),
      }),
      scene({
        ground: L.turnedEdge(MID, RIGHT) + blow(FOE, MID),
        actors: [ally(MID), foe(FOE)],
        air:
          float(MID, "12", FLOAT_HARM) +
          note(12, 206, "a slashing blow: the float is smaller, nothing of ours"),
      }),
      scene({
        ground: L.turnedEdge(MID, RIGHT, { pulse: 1 }),
        actors: [ally(MID, L.commandBreak(MID, RIGHT, 0.35))],
        air: note(12, 206, "Go for the Eyes! ends on them: the break, and the edge lights"),
      }),
      scene({
        ground: L.turnedEdge(MID, RIGHT) + fading(L.turnedEdge(A2, RIGHT)),
        actors: [ally(MID, L.anthem(MID, RIGHT)), ally(A2)],
        air: note(12, 206, "left: under a sung plate; right: the 20 s run out"),
      }),
    ],
    captions: [
      "The cast is the held word, then the sung call: the doubled bark turned to the one ally named. The renderer's ring and chevron skip echoes, so the pair rides its own 300 ms. The edge appears at the ally's feet.",
      "Worn: the turned edge in front of the feet, moving with the facing, 20 s. A slashing blow against it draws nothing of ours: the armour is in the float. A state, never the 34.",
      "The renewal: a chant or shout ending on that ally resets the 20 s and sends no event; the client sees the end jump (renewedAt) and the edge's outer edge lights spark-white for 250 ms. Here the plate's break and the pulse come together.",
      "The edge stacks under any plate: the plate is on the rim, the edge on the ground. Run out, the 300 ms fade. Stripped, the same.",
    ],
  });
}

// ---- layout -----------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast and the land",
  "worn, or the other case",
  "the spend",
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

/** The kit on a floor: the doubled bark, the held word, two sung plates, a break and the turned edge. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([46, 66]),
    q = /** @type {Pt} */ ([190, 60]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([112, 172]),
    c = /** @type {Pt} */ ([180, 172]);
  return scene({
    ground: sung(p, dir(p, q), 0.45, L, true) + L.turnedEdge(c, RIGHT),
    actors: [
      paragon(p, q, L.anthem(p, dir(p, q), { elite: true }), { bar: false }),
      bare(q, L.heldWord(q, RIGHT, 0.7) + L.anthem(q, RIGHT)),
      bare(a, L.anthem(a, RIGHT)),
      bare(b, L.anthemBreak(b, RIGHT, 0.35)),
      bare(c, L.anthem(c, RIGHT)),
    ],
  });
};

{
  extraRow(rows.length, "Floors: the kit on four shipped floors", [
    [
      kitOn(),
      "Heavenly ground: the risk, gold on cream. The twin spine lies inside steel outlined in iron, as C's, and the turned edge is iron-outlined on the ground; neither meets the floor bare.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Wet sand: the barks read by their outline, the spines by hue, the edge by its iron.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass: the two barks are the brightest things on the ground; the edge is a steel tick in front of the feet.",
      TRAIN,
    ],
    [kitOn(), "The hall: steel and gold both read at once.", HALL],
  ]);
}

{
  const v = RIGHT;
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const g1 = /** @type {Pt} */ ([60, 104]),
    g2 = /** @type {Pt} */ ([190, 104]);
  const j1 = /** @type {Pt} */ ([44, 110]),
    j2 = /** @type {Pt} */ ([124, 110]),
    j3 = /** @type {Pt} */ ([204, 110]);
  const M = holyMendVocab(1);
  const hm = /** @type {Pt} */ ([190, 110]);
  const hp = /** @type {Pt} */ ([56, 110]);
  const monk = M.heal(hm, 41, 0.9, prng(41));
  extraRow(
    rows.length + 1,
    "Reads apart: sung against shouted at game zoom, the plates close, the edge against Warrior J's guards, the gold against the Monk's light",
    [
      [
        scene({
          Z: 1,
          ground: L1.shoutRing(self, 0.35) + L1.sungBark(self, v, 0.35),
          actors: team.map((p) => bare(p, L1.anthem(p, v))),
          air:
            chevrons(team, L1) +
            label(/** @type {Pt} */ ([125, 190]), "a chant over eight, 1 px/u", 0),
        }),
        "Game zoom, a team of eight under Crippling Anthem: one ring, two barks, eight chevrons, eight plates. The two barks read as two at 1 px/u; the twin spine on a 1 px plate is a warmer fleck, a hint, and the icon names it.",
        STUDY,
      ],
      [
        scene({
          Z: 2.6,
          actors: [
            bare(g1, L2.command(g1, v, "strike")),
            bare(g2, L2.anthem(g2, v, { elite: true })),
          ],
          air: note(30, 176, "Go for the Eyes!") + note(150, 176, "Crippling Anthem"),
        }),
        "The plates close, 2.6x: C's strike plate and D's sung one. One spine under a sawtooth against two clean lines and nothing over them; the hairline on the elite. Apart by count, as the barks are.",
        STUDY,
      ],
      [
        scene({
          ground: L.turnedEdge(j2, RIGHT),
          actors: [
            bare(j1, L.guardMark(j1, "buckler")),
            bare(j2),
            bare(j3, L.guardMark(j3, "buckler") + L.command(j3, RIGHT, "guard")),
          ],
          air:
            note(22, 176, "J: a block stance") +
            note(104, 176, "D: the refrain") +
            note(176, 176, "both, and a plate"),
        }),
        "Against Warrior J's guards: J's nubs sit in the stance band at the flanks and the bottom, round the body; the turned edge lies on the ground in front of the feet, one bar with a bend. Both on one body keep their places, and the plate its rim.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: monk.under + L1.shoutRing(hp, 0.35) + L1.sungBark(hp, v, 0.35),
          actors: [bare(hp, L1.anthem(hp, v)), bare(hm, monk.over)],
          air: label(hp, "Anthem of Envy") + label(hm, "Monk heal"),
        }),
        "Against the Monk's light: a Paragon's gold is a hard line inside iron-edged steel; the Monk's pours soft from above with no edge. A sung word and a party heal side by side at game zoom.",
        STUDY,
      ],
    ],
  );
}

{
  const big = /** @type {Pt} */ ([125, 104]);
  const v = RIGHT;
  const worn = ["anthem-of-guidance", "bladeturn-refrain", "go-for-the-eyes", "shields-up"];
  if (plateOwner(worn) !== "anthem-of-guidance") throw new Error("the stack panel draws Guidance");
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const w1 = /** @type {Pt} */ ([50, 60]),
    w2 = /** @type {Pt} */ ([50, 170]),
    w3 = /** @type {Pt} */ ([186, 116]);
  extraRow(
    rows.length + 2,
    "The stack: four words on one body, the adrenal loop over eight, a shout and a chant at once; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          ground: L2.turnedEdge(big, v),
          actors: [bare(big, L2.stitches(big, v, 2) + L2.anthem(big, v, { elite: true }))],
          air: note(12, 206, "Guidance, the refrain, Go for the Eyes!, Shields Up!"),
        }),
        "Four words of two professions, 2.6x: one plate, Guidance's by id, sung; the turned edge on the ground under it; the Warrior's stitches at their place. Two marks say four words, and the icons count them.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: L1.shoutRing(self, 0.35) + L1.sungBark(self, v, 0.35, { elite: true }),
          actors: team.map((p) => bare(p, L1.anthem(p, v, { elite: true }))),
          air: chevrons(team, L1),
        }),
        "Crippling Anthem every 4 s from an adrenal Paragon, game zoom: the eight plates are worn already, so each cast adds the ring, the two barks and eight chevrons, 1 s each, under MAX_SHOUT_MARKS. Nothing accumulates.",
        STUDY,
      ],
      [
        scene({
          ground: sung(w1, v, 0.35) + order(w2, v, 0.35) + sung(w3, [-1, 0], 0.35, L, true),
          actors: [
            paragon(w1, add(w1, v, 60), L.anthem(w1, v), { bar: false }),
            warrior(w2, add(w2, v, 60), "rest", L.command(w2, v, "move"), { bar: false }),
            paragon(w3, add(w3, [-1, 0], 60), L.anthem(w3, [-1, 0], { elite: true }), {
              bar: false,
            }),
          ],
        }),
        "Two chanters and a Warrior shouting at once: three rings; two barks, one, two; each at its own voice. Still one plate a body, whoever's word came first by id.",
        STUDY,
      ],
      [
        scene({
          ground: sung(SH, SHF, 0.5) + L.turnedEdge(A2, RIGHT, { pulse: 1 }),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.anthem(SH, SHF)),
            ally(A1, L.heldWord(A1, RIGHT, 1), { casting: 0.3 }),
            ally(A2, fading(L.anthem(A2, RIGHT))),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the plate and the edge are still already. The held word is full-size from the first frame; the two barks are held at half earshot on the still ring, 0.5 s; a break is the plain fade; the pulse is one frame.",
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
    "#5273 Paragon slice, Command board D: the anthems and the refrain. C's bark and plate doubled: the sung word",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice D1: rows 1-5 (the anthems); slice D2: row 6 (the refrain). Rank 12. Ring, chevrons, bars, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the barks, the plate, the turned edge) · spark ${STEEL.spark} (the renewal) · elite ${STEEL.eliteGold} (Crippling Anthem, Anthem of Guidance) · Paragon gold ${PARAGON.gold} (the spines)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${L.SHOUT} is the renderer's ring and chevron · floats, condition cues, the interrupt, icons, cast bars: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · plate at Warrior L's place, twin spine 0.7 u at ±0.8 u · barks 12 u apart · turned edge r+3.5, 11 u · one plate per body, both professions, shouts and anthems`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-chants-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
