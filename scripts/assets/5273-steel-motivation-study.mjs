// Study board for #5967: the Paragon's Motivation, board G, the chants (Song
// of Restoration, Aria of Restoration, Chorus of Restoration, Ballad of
// Restoration, Zealous Anthem, Aria of Zeal, Lyric of Zeal, Energizing
// Chorus, Lyric of Purification, Song of Purification, Song of Power). It
// sits on boards D and E (`5273-steel-chants-study.mjs`,
// `5273-steel-echoes-study.mjs`), whose held word, pair and double spine it
// takes unchanged; it adds, through `steel-motivation-vocab.mjs`, the cup and
// its bead on the plate, the bead taken, the breath with the gold line and
// the wipe. Row 0 is the family language, rows 1-4 the Restorations (slice
// 1), rows 5-8 the Zeals and Energizing Chorus (slice 2), rows 9-11 the
// Purifications and Song of Power (slice 3), then the floors, the reads
// apart, and the stack with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts and statuses/paragon.ts:
//
//   skill                         cost   cast  recharge  each earshot ally
//   Song of Restoration (elite)   10e    1 s   20 s      next skill: +97 Health; 10 s
//   Aria of Restoration           10e    1 s   10 s      next spell: +78 Health; 10 s
//   Chorus of Restoration         4 adr  1 s   5 s       next shout or chant: healed 78; 10 s
//   Ballad of Restoration         10e    1 s   20 s      next damage taken: +63 Health; 10 s
//   Zealous Anthem                10e    1 s   10 s      next attack skill: +7 Energy; 10 s
//   Aria of Zeal                  5e     1 s   10 s      next spell: +5 Energy; 10 s
//   Lyric of Zeal                 6 adr  1 s   0 s       next signet: +7 Energy; 10 s
//   Energizing Chorus             3 adr  1 s   0 s       next shout or chant: 6 less Energy; 10 s
//   Lyric of Purification         5e     1 s   10 s      next signet: loses 1 condition; 17 s
//   Song of Purification (elite)  3 adr  2 s   0 s       next 5 skills: lose 1 condition each; 20 s
//   Song of Power                 15e    1 s   30 s      +4 Energy regeneration until it uses a skill; 17 s
//
// Output: docs/art/5273-steel-motivation-study.png. Run from the repo root:
//   node scripts/assets/5273-steel-motivation-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { holyMendVocab } from "./holy-mend-vocab.mjs";
import {
  C,
  body,
  f,
  panel,
  render,
  prng,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { spiritMendVocab } from "./spirit-mend-vocab.mjs";
import { keptOwner, steelMotivationVocab } from "./steel-motivation-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelMotivationVocab(S);
const L2 = steelMotivationVocab(2.6); // the close-ups
const L1 = steelMotivationVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, dir, add } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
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
  const V = steelMotivationVocab(Z);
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

const ME = /** @type {Pt} */ ([70, 140]);
const FOE = /** @type {Pt} */ ([190, 108]);
const FACE = dir(ME, FOE);
// A party chant: the singer and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([125, 120]);

// ---- figures -----------------------------------------------------------------------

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
/** A friend with no bar, for keys and close-ups. @param {Pt} c @param {string} mark @param {Partial<Actor>} [more] */
const bare = (c, mark, more = {}) => ally(c, mark, { bar: false, ...more });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The renderer's chevrons over each body of the singer's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");

/** A plain blow on the foe: the bite and the stamp, no weapon's edge. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.stamp(t, c, 1) + V.bite(t, c, 1);

/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => warrior(c, t, "rest", mark, more, V);

/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });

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

/** A Motivation chant landing: the pair, and the cup plate on the singer and two hearers. */
const landed = (elite = false) =>
  scene({
    ground: sing(SH, SHF, 0.45, elite),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.kept(SH, SHF, { elite })),
      ally(A1, L.kept(A1, dir(A1, SH), { elite })),
      ally(A2, L.kept(A2, RIGHT, { elite })),
    ],
    air: chevrons([SH, A1, A2]),
  });

/** An ally at the middle answering: `mark` over it, and what the study says of it. @param {string} mark @param {string} s @param {string} [air] */
const answers = (mark, s, air = "") =>
  scene({ actors: [ally(MID, mark)], air: air + note(18, 206, s) });

const HEALED = BAR_FILL;
const ENERGY = STEEL.energy;

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const K = steelMotivationVocab(7);
  const k1 = /** @type {Pt} */ ([125, 118]);
  const b1 = /** @type {Pt} */ ([46, 118]),
    b2 = /** @type {Pt} */ ([125, 118]),
    b3 = /** @type {Pt} */ ([204, 118]);
  rows.push({
    name: "Steel, the word kept for you: the cup on D's plate, the bead that goes in when the ally acts, and what it turns into",
    beats: [
      scene({
        Z: 2.6,
        actors: [bare(k1, L2.kept(k1, RIGHT))],
        air:
          K.cup([46, 44], [0, -1], [1, 0]) +
          K.cup([204, 44], [0, -1], [1, 0], { full: false }) +
          note(24, 82, "kept") +
          note(178, 82, "taken"),
      }),
      scene({
        actors: [
          bare(b1, L.taken(b1, RIGHT, 0.1)),
          bare(b2, L.taken(b2, RIGHT, 0.5)),
          bare(b3, L.taken(b3, RIGHT, 0.9)),
        ],
        air: note(32, 170, "25 ms") + note(108, 170, "125 ms") + note(186, 170, "225 ms"),
      }),
      scene({
        actors: [
          bare(b1, L.sungBreath(b1, RIGHT, 0.35)),
          bare(b2, L.zeal(b2, RIGHT)),
          bare(b3, L.wipe(b3, 0.6)),
        ],
        air: note(28, 170, "Health") + note(107, 170, "Energy") + note(168, 170, "a condition"),
      }),
      scene({
        ground: sing(SH, SHF, 0.45),
        actors: [
          paragon(SH, add(SH, SHF, 60), L.kept(SH, SHF)),
          ally(A2, L.taken(A2, RIGHT, 0.4) + L.sungBreath(A2, RIGHT, 0.4)),
        ],
        air: note(18, 206, "the pair is the song's; the answer is the ally's"),
      }),
    ],
    captions: [
      "The cup, 2.6x and 7x: Motivation's shape on D's plate. A filled iron bowl, open outward, with one gold bead in it. Command cuts a strike, Leadership sets a spearhead; Motivation keeps something for you. One glyph for all eleven.",
      "The bead taken, 250 ms: when the ally does what the chant waits for, the bead runs from the cup to the chest and the empty plate goes out behind it. Nothing snaps: D's break is a word spent on a foe, this is a word received.",
      "What the bead turns into: Health is the breath of Lion's Comfort with a gold line down each stroke; Energy is board A's glint at the hand; a condition lost is the wipe, a gold-lined stroke down the body with a dark chip off its foot.",
      "Two moments, two bodies. The song is one ring and one pair at the singer. The answer comes later, on one ally, with no ring, no bark and no chevron: the ally did it, not the Paragon.",
    ],
  });
}

// 1 Song of Restoration ---------------------------------------------------------------
rows.push({
  name: "Song of Restoration (elite, 10e, 1 s cast, 20 s): the next skill each earshot ally uses gives it 97 Health; 10 s to use one",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", { sung: true, elite: true }),
    landed(true),
    answers(
      L.taken(MID, RIGHT, 0.4, { elite: true }) + L.sungBreath(MID, RIGHT, 0.4),
      "any skill used: the bead, the breath",
      float(MID, "+97", HEALED),
    ),
    alone(fading(L.kept(MID, RIGHT, { elite: true })), "10 s with no skill used"),
  ],
  captions: [
    "D's held word, sung: two arcs, the second over the last third. The hairline on the near arc says elite. Nothing on the cast says which line or which chant.",
    "The song lands as the cast ends: the ring, the pair, a chevron and the cup plate on every ally in earshot, the Paragon too. The hairline runs on the pair and on the plate's inner edge.",
    "The ally uses any skill. The heal comes under the song's id and paints the breath; the end comes in a second message, under the ally's own skill. Same tick, one beat on the screen.",
    "Not used: C's 300 ms fade, bead and all. The bead never goes in on a run-out, so a plate that fades full is a heal nobody took.",
  ],
});

// 2 Aria of Restoration ---------------------------------------------------------------
rows.push({
  name: "Aria of Restoration (10e, 1 s cast, 10 s): the next spell each earshot ally uses gives it 78 Health; 10 s",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    answers(
      L.taken(MID, RIGHT, 0.4) + L.sungBreath(MID, RIGHT, 0.4),
      "a spell finished: the bead, the breath",
      float(MID, "+78", HEALED),
    ),
    answers(L.kept(MID, RIGHT), "an attack skill, a signet, a shout: still kept"),
  ],
  captions: [
    "The held word before its second arc is grown. Ten of the eleven are cast in 1 s and hold the same word.",
    "The same landing without the hairline. The aria waits for a spell, the chorus for a shout or chant, the lyric for a signet: the plate does not say which, the status icon does.",
    "The heal and the end are one message here, under the aria's id with the ally as its source. The breath does not grow with the number, as Lion's Comfort's does not; the float is the size.",
    "The wrong kind of skill sends nothing, and nothing plays: the cup stays full. That the plate is still there is the tell.",
  ],
});

// 3 Chorus of Restoration -------------------------------------------------------------
rows.push({
  name: "Chorus of Restoration (4 adrenaline, 1 s cast, 5 s): the next shout or chant each earshot ally uses heals it for 78; 10 s",
  beats: [
    casting(1, "an adrenaline chant: the same word", { sung: true }),
    landed(),
    scene({
      ground: sing(SH, SHF, 0.3),
      actors: [
        paragon(SH, add(SH, SHF, 60), L.taken(SH, SHF, 0.4) + L.sungBreath(SH, SHF, 0.4)),
        ally(A1, L.anthem(A1, dir(A1, SH))),
        ally(A2, L.anthem(A2, RIGHT)),
      ],
      air:
        chevrons([SH, A1, A2]) +
        float(SH, "+78", HEALED) +
        note(130, 206, "a chant answers a chant"),
    }),
    answers(L.taken(MID, RIGHT, 0.4), "at full Health: the bead, no breath"),
  ],
  captions: [
    "Paid in adrenaline, sung like the rest: four of the eleven take adrenaline and the held word does not show it. What a word costs is the singer's own business, as in A.",
    "The same landing. The chorus never answers its own cast: the singer's plate lands full and stays full until the next shout or chant.",
    "The one crowded answer. A Paragon under a chorus sings an anthem: that anthem's ring and pair go out, and the breath comes in on the singer in the same beat. The pair leaves in front, the breath enters at the side.",
    "A heal that finds full Health sends no heal, only the end. The bead still goes in, since the chorus was used up, and no breath follows. True for all four Restorations.",
  ],
});

// 4 Ballad of Restoration -------------------------------------------------------------
rows.push({
  name: "Ballad of Restoration (10e, 1 s cast, 20 s): the next time each earshot ally takes damage it gains 63 Health; 10 s",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    scene({
      actors: [
        ally(ME, L.taken(ME, FACE, 0.4) + L.sungBreath(ME, FACE, 0.4), { health: 0.6 }),
        warrior(FOE, ME, "strike", "", { team: C.foe, health: 0.8 }),
      ],
      air:
        blow(FOE, ME) +
        float(ME, "+63", HEALED) +
        note(18, 206, "a foe's blow lands: the breath follows"),
    }),
    alone(fading(L.kept(MID, RIGHT)), "10 s with no damage taken"),
  ],
  captions: [
    "The held word. The ballad is the one chant of the eleven that waits for a foe and not for the ally.",
    "The same landing, the same cup. It is a wall of small heals laid before the fight; the plate says only that something is kept.",
    "Struck, the ally takes the bead: the foe's bite and stamp, then the breath from the side the blows do not use. A blocked blow or one cut to no damage takes nothing. The message names the Paragon as its source; the art is at the healed body.",
    "Never struck: the fade. A ballad on an ally who leaves the fight goes out full.",
  ],
});

// 5 Zealous Anthem --------------------------------------------------------------------
rows.push({
  name: "Zealous Anthem (10e, 1 s cast, 10 s): the next attack skill each earshot ally uses gives it 7 Energy; 10 s",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", { sung: true }),
    landed(),
    scene({
      actors: [warrior(ME, FOE, "strike", L.taken(ME, FACE, 0.4) + L.zeal(ME, FACE)), foe(FOE)],
      air:
        blow(ME, FOE) +
        float(ME, "+7", ENERGY) +
        note(18, 206, "an attack skill used: the bead, the glint"),
    }),
    answers(L.taken(MID, RIGHT, 0.4), "at full Energy: the bead, no glint"),
  ],
  captions: [
    "The held word. An anthem by name, and a Motivation chant all the same: the plate carries the cup and not Command's strike.",
    "The same landing. Worn, it is told from Aria of Zeal and Lyric of Zeal by its icon alone, and from a Command anthem by the bead.",
    "The attack skill's own art plays and the glint sits on the weapon hand: A's star with two motes going in to the chest. It answers the use, not the hit: a blocked or missed attack skill pays too.",
    "Full Energy sends no gain, only the end: the bead goes in and nothing lights. A plain attack is not a skill and takes nothing.",
  ],
});

// 6 Aria of Zeal ----------------------------------------------------------------------
rows.push({
  name: "Aria of Zeal (5e, 1 s cast, 10 s): the next spell each earshot ally uses gives it 5 Energy; 10 s",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    answers(
      L.taken(MID, RIGHT, 0.4) + L.zeal(MID, RIGHT),
      "a spell finished: the bead, the glint",
      float(MID, "+5", ENERGY),
    ),
    alone(fading(L.kept(MID, RIGHT)), "10 s with no spell"),
  ],
  captions: [
    "The held word, the plain one.",
    "The same landing. A Monk under an aria wears iron and gold round its own soft light: the plate is the only steel on it.",
    "The glint is at the hand the Monk or the Elementalist casts with, a blue star with two motes, after the spell's own art has left it. 5 Energy or 7 draw the same glint.",
    "Not used: the fade, bead and all. An interrupted spell uses nothing up, so the cup stays full through an interrupt.",
  ],
});

// 7 Lyric of Zeal ---------------------------------------------------------------------
rows.push({
  name: "Lyric of Zeal (6 adrenaline, 1 s cast, no recharge): the next signet each earshot ally uses gives it 7 Energy; 10 s",
  beats: [
    casting(1, "casting, 1 of 1 s", { sung: true }),
    landed(),
    answers(
      L.taken(MID, RIGHT, 0.4) + L.zeal(MID, RIGHT),
      "a signet used: the bead, the glint",
      float(MID, "+7", ENERGY),
    ),
    answers(L.kept(MID, RIGHT), "sung again: the plate stays, no new beat"),
  ],
  captions: [
    "The held word, full. A lyric waits for a signet.",
    "The same landing.",
    "The same answer as the aria's, on a signet. F's clasp or a Warrior's signet plays its own art at the hand first; the glint follows it there.",
    "No recharge, so it is sung again and again. A second song on a full cup moves the end and changes nothing on the plate. The ring, the pair and the chevrons say it was sung.",
  ],
});

// 8 Energizing Chorus -----------------------------------------------------------------
rows.push({
  name: "Energizing Chorus (3 adrenaline, 1 s cast, no recharge): the next shout or chant each earshot ally uses costs it 6 less Energy; 10 s",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    scene({
      ground: L.heldWord(MID, RIGHT, 0.2, { sung: true }),
      actors: [paragon(MID, add(MID, RIGHT, 60), L.taken(MID, RIGHT, 0.6))],
      air: castBar(MID, 0.2) + note(18, 206, "a chant begins: the bead goes in, no glint"),
    }),
    scene({
      ground: L.shoutRing(MID, 0.3) + L.callBark(MID, RIGHT, 0.3),
      actors: [paragon(MID, add(MID, RIGHT, 60), L.taken(MID, RIGHT, 0.4))],
      air: note(18, 206, "a shout: the bead and the bark together"),
    }),
  ],
  captions: [
    "The held word. The one chant of the eleven that pays before the ally's word and not after it.",
    "The same landing.",
    "The discount is taken when the next word is paid for, so on a chant the bead goes in as the held word starts, a second before the pair. No Energy came in, so no glint: only the bead. Interrupted, the word is lost and the bead with it.",
    "A shout has no cast: the bead goes in as its bark goes out. The 6 Energy itself is never drawn. The end is an event under the chorus's id; the amount is not on the wire (a gap, named).",
  ],
});

// 9 Lyric of Purification -------------------------------------------------------------
rows.push({
  name: "Lyric of Purification (5e, 1 s cast, 10 s): the next signet each earshot ally uses takes 1 condition off it; 17 s",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", { sung: true }),
    landed(),
    answers(L.taken(MID, RIGHT, 0.4) + L.wipe(MID, 0.55), "a signet used: the bead, the wipe"),
    answers(L.taken(MID, RIGHT, 0.4), "no condition on it: the bead, no wipe"),
  ],
  captions: [
    "The held word.",
    "The same landing.",
    "The wipe, 300 ms: a gold-lined steel stroke runs down the body and pushes one dark chip off its foot. It is the blade cleaned, not a light. The condition's own cue and icon go with it; the chip is always iron, never the condition's colour.",
    "A signet used with nothing to lose uses the lyric up all the same. The bead goes in, no stroke follows: wasted, and it shows.",
  ],
});

// 10 Song of Purification -------------------------------------------------------------
rows.push({
  name: "Song of Purification (elite, 3 adrenaline, 2 s cast, no recharge): the next 5 skills each earshot ally uses take 1 condition off it each; 20 s",
  beats: [
    casting(0.9, "casting, 1.8 of 2 s", { sung: true, elite: true }),
    landed(true),
    answers(
      L.kept(MID, RIGHT, { elite: true }) + L.wipe(MID, 0.55),
      "skills 1 to 4: the wipe, the cup still full",
    ),
    answers(
      L.taken(MID, RIGHT, 0.4, { elite: true }) + L.wipe(MID, 0.55),
      "skill 5: the wipe, and the bead goes in",
    ),
  ],
  captions: [
    "The one 2 s cast on the board: both arcs grow at half the speed, with the hairline. Interrupted, both go at once and no bark leaves.",
    "The elite landing, as Song of Restoration's.",
    "Five answers, one bead. The first four take a condition each and leave the plate as it was: the wipe alone. No count is drawn, since the snapshot carries none. A skill used with no condition on the ally sends nothing, and still counts.",
    "The fifth ends it: the bead at last, with a wipe if there was a condition. The cup says something is still kept, not how much.",
  ],
});

// 11 Song of Power --------------------------------------------------------------------
rows.push({
  name: "Song of Power (15e, 1 s cast, 30 s): each earshot ally has +4 Energy regeneration until it uses a skill; 17 s",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed(),
    scene({
      Z: 2.6,
      actors: [
        bare([66, 104], L2.kept([66, 104], RIGHT)),
        bare([184, 104], L2.kept([184, 104], RIGHT, { swell: 1.3 })),
      ],
      air: note(46, 170, "at rest") + note(152, 170, "at the swell"),
    }),
    alone(fading(L.kept(MID, RIGHT)), "a skill used, or 17 s: the fade"),
  ],
  captions: [
    "The held word. Fifteen Energy, the dearest of the eleven, and nothing on the cast says so.",
    "The same landing, the same cup.",
    "The one chant that pays while it is worn. Its bead breathes: it swells by 0.3 and back every 2 s, for as long as the ally holds still. A state, not a beat; no glint and no float, as regeneration has none.",
    "The ally uses a skill and the song ends, under that skill's id. Nothing was waiting to be paid, so the bead does not go in: the plate fades full, exactly as on a run-out.",
  ],
});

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

/** The kit on a floor: a singer with the pair and an elite cup, the bead going in, and the three answers. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([52, 66]),
    q = /** @type {Pt} */ ([196, 66]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([120, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    ground: sing(p, RIGHT, 0.45, true),
    actors: [
      paragon(p, add(p, RIGHT, 60), L.kept(p, RIGHT, { elite: true }), { bar: false }),
      bare(q, L.taken(q, RIGHT, 0.5)),
      bare(a, L.sungBreath(a, RIGHT, 0.35)),
      bare(b, L.zeal(b, RIGHT)),
      bare(c, L.wipe(c, 0.6)),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the pair, the elite cup, the bead going in, the breath, the glint, the wipe) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: everything of G is on the body but the breath's far ends and the chip, and those carry iron. The glint is the palest mark here; its star sits over the hand.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the gold line on the breath is near the sand in hue; the iron either side of it holds the stroke, as it holds D's spine.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the breath reads as steel, never as the green of the heal float above it. The blue glint has the floor to itself.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the chip is iron on near black and leans on its steel edge; the stroke above it is what is seen. The bead and the glint read at once.`,
      HALL,
    ],
  ],
);

{
  const v = /** @type {Pt} */ ([0.94, -0.34]);
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 30, s, 9, C.ink);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 60 + Math.floor(i / 3) * 84]);
  const plates = /** @type {Array<[string, (c: Pt) => string]>} */ ([
    ["C strike", (c) => L1.command(c, v, "strike")],
    ["D anthem", (c) => L1.anthem(c, v)],
    ["E fury", (c) => L1.lead(c, v, "fury")],
    ["E guard", (c) => L1.lead(c, v, "guard")],
    ["G cup", (c) => L1.kept(c, v)],
    ["G elite", (c) => L1.kept(c, v, { elite: true })],
  ]);
  const marks = scene({
    Z: 1,
    actors: plates.map(([, m], i) => bare(cell(i), m(cell(i)))),
    air: plates.map(([s], i) => label(cell(i), s)).join(""),
  });
  const close = /** @type {Array<[string, Pt, (c: Pt) => string]>} */ ([
    ["D's strike", [46, 104], (c) => L2.anthem(c, v)],
    ["E's spearhead", [125, 104], (c) => L2.lead(c, v, "fury")],
    ["G's cup", [204, 104], (c) => L2.kept(c, v)],
  ]);
  const shapes = scene({
    Z: 2.6,
    actors: close.map(([, c, m]) => bare(c, m(c))),
    air: close.map(([s, c]) => text(c[0] - s.length * 2.5, 170, s, 9, C.ink)).join(""),
  });
  const h1 = /** @type {Pt} */ ([42, 130]),
    h2 = /** @type {Pt} */ ([125, 130]),
    h3 = /** @type {Pt} */ ([208, 130]);
  const holy = holyMendVocab(S);
  const spirit = spiritMendVocab(S);
  const heals = scene({
    actors: [bare(h1, ""), bare(h2, ""), bare(h3, L.sungBreath(h3, RIGHT, 0.35))],
    air:
      holy.pour(h1, holy.widthFor(78)) +
      spirit.mend(h2, 0.8, prng(5967)) +
      note(24, 184, "Monk") +
      note(100, 184, "Ritualist") +
      note(184, 184, "Paragon"),
  });
  const g1 = /** @type {Pt} */ ([42, 110]),
    g2 = /** @type {Pt} */ ([125, 110]),
    g3 = /** @type {Pt} */ ([208, 110]);
  const ends = scene({
    actors: [
      bare(g1, L.anthemBreak(g1, RIGHT, 0.35)),
      bare(g2, L.taken(g2, RIGHT, 0.4)),
      bare(g3, fading(L.kept(g3, RIGHT))),
    ],
    air: note(12, 170, "spent on a foe") + note(104, 170, "received") + note(180, 170, "run out"),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the cup against C, D and E (game zoom, then 2.6x), the breath against the Monk's and the Ritualist's heals, the three ends",
    [
      [
        marks,
        "At 1 px/unit C's strike and E's head are a dark fleck on the gold; the cup is a dark fleck with a light in it. It is the one plate glyph with gold of its own, and that is what is left at game zoom. The icon names the chant.",
        STUDY,
      ],
      [
        shapes,
        "Close up: strokes, a solid point, a round bowl. E called its diamond the last silhouette among strokes, and it is the last solid one. The cup is not another solid: it is a vessel, two tones, and its bead can leave.",
        STUDY,
      ],
      [
        heals,
        "Three heals on three bodies. The Monk's falls from the sky, soft, with no edge; the Ritualist's rises off the ground in ash; the Paragon's comes in from the side, three edged steel strokes with a gold line. Three directions, three stuffs.",
        STUDY,
      ],
      [
        ends,
        "The three ways a Paragon's plate goes. Snapped in two, a Command or Leadership word was spent on a foe. Emptied, a Motivation word was received. Faded whole, it ran out, or it was Song of Power.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const words = ["zealous-anthem", "aria-of-restoration", "song-of-power", "crippling-anthem"];
  const owner = keptOwner(words);
  if (owner !== "aria-of-restoration")
    throw new Error(`the stack panel draws Aria of Restoration, not ${String(owner)}`);
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const other = team[3] ?? ME;
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 66 : 160]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  const answersAt = [
    (/** @type {Pt} */ p) => L1.taken(p, v, 0.4) + L1.sungBreath(p, v, 0.4),
    (/** @type {Pt} */ p) => L1.taken(p, v, 0.4) + L1.zeal(p, v),
    (/** @type {Pt} */ p) => L1.kept(p, v) + L1.wipe(p, 0.55),
  ];
  extraRow(
    rows.length + 2,
    "The stack: four chants on one body, two Paragons over a team of eight, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [bare(big, L2.kept(big, v) + L2.refrain(big, v) + L2.echo(big, v, "brand"))],
          air: note(12, 206, "four chants: one plate; one edge, one arc"),
        }),
        "One plate a body, the first worn id sorted over every shout and chant: Aria of Restoration here, over Crippling Anthem, Song of Power and Zealous Anthem. Each answer still plays on the body whichever plate shows: it is the message's, not the plate's.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: sing(self, v, 0.45, false, L1) + sing(other, v, 0.3, false, L1),
          actors: team.map((p, i) =>
            bare(p, (answersAt[i % 4] ?? ((/** @type {Pt} */ q) => L1.kept(q, v)))(p)),
          ),
          air: chevrons(team, L1),
        }),
        "Two Paragons land on the same second over eight allies, six of whom answer at once, game zoom: two rings, two pairs, eight plates. No answer has a ring, a bark or a mark off its own body, so the worst second is still eight small things on eight bodies.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v: w }) =>
            bare(
              c,
              L1.weapon(c, add(c, w, 40), "rest") + L1.kept(c, w) + L1.sungBreath(c, w, 0.35),
            ),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The plate turns with the body in L's free run past the front, off the top. The breath comes from the shield side of the way it faces, C's own rule. The wipe is the screen's and never turns.",
        STUDY,
      ],
      [
        scene({
          ground: sing(SH, SHF, 0.5),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.kept(SH, SHF)),
            ally(A1, fading(L.kept(A1, dir(A1, SH))) + L.sungBreath(A1, dir(A1, SH), 0)),
            ally(A2, L.kept(A2, RIGHT, { elite: true }) + L.wipe(A2, 0.5)),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the held word stands full through the cast and the pair is held, as D. A bead taken is the plain fade. The breath, the glint and the wipe stand still at one frame for 300 ms. Song of Power's bead does not swell.",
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
    "#5273 Paragon slice, Motivation board G: the chants. The cup on D's plate, and the bead that goes in when the ally acts",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-4; slice 2: rows 5-8; slice 3: rows 9-11. Rank 12. Ring, chevrons, bar, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the plate, the cup, the chip) · spark ${STEEL.spark} (the bead's core) · elite ${STEEL.eliteGold} (the two elites) · Paragon gold ${PARAGON.gold} (the spines, the bead, the breath's and the wipe's line)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `energy ${STEEL.energy}, board A's glint · shout ${L.SHOUT} is the renderer's ring and chevron · floats, icons: existing looks · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · bowl r 2.1 u, bead r 1.15 u in L's glyph scale · bead taken 250 ms · breath, glint 300 ms · wipe 16 u long, 300 ms · Song of Power's swell 1 to 1.3, 2 s`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-motivation-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
