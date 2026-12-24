// Study board for #5922: the Paragon's Leadership, board F, all but the
// chants and echoes (Signet of Return, Glowing Signet, Leader's Comfort,
// Focused Anger, Natural Temper, Awe, Angelic Bond, Angelic Protection,
// Burning Shield, Lead the Way!, Make Your Time!, They're on Fire!, Spear
// Swipe). It sits on board C (`5273-steel-commands-study.mjs`) for the
// shouts, Paragon A for the spear and the Warrior's signets for the sliver;
// what it adds is in `steel-leadership-vocab.mjs`. Row 0 is the family
// language, rows 1-4 the shouts and Spear Swipe (slice 1), rows 5-10 the
// signets, the test and the leader's own (slice 2), rows 11-13 the guardians
// (slice 3), then the floors, the reads apart, and the stack with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts:
//
//   skill                      cost   cast    recharge  rank 12
//   Lead the Way!              5e     0 s     8 s       one ally; +25% speed, 4 s per ally in earshot, max 30 s
//   Make Your Time!            10e    0 s     10 s      2 adrenaline per other ally in earshot, max 6.6
//   They're on Fire!           10e    0 s     10 s      earshot; -29% damage from Burning foes; 10 s
//   Spear Swipe                5e     0 s     20 s      melee range; +17, Dazed 8.8 s
//   Signet of Return           0      4 s     20 s      one dead ally; 13% Health, 3.4% Energy per ally in earshot
//   Glowing Signet             0      0.25 s  15 s      13 Energy if the foe is Burning
//   Awe                        10e    0.75 s  10 s      Dazed 13 s if the foe is knocked down
//   Leader's Comfort           5e     2 s     8 s       heal 66, +18 per ally in earshot, max 140
//   Focused Anger (elite)      10e    0 s     45 s      +120% adrenaline; 45 s
//   Natural Temper             3 adr  0 s     0 s       +33% adrenaline while not enchanted; 12.8 s
//   Angelic Bond (elite)       5e     1 s     15 s      earshot; the next fatal damage is negated, heal 164; 10 s
//   Angelic Protection         5e     0 s     30 s      one other ally; damage over 114/s healed back; 10 s
//   Burning Shield             5e     0 s     20 s      shield held: next attack skill blocked, melee burns 5 s; 7.8 s
//
// Output: docs/art/5273-steel-leadership-study.png. Run from the repo root:
// node scripts/assets/5273-steel-leadership-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelChantVocab } from "./steel-chant-vocab.mjs";
import { leaderOwner, steelLeadershipVocab } from "./steel-leadership-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelLeadershipVocab(S);
const L2 = steelLeadershipVocab(2.6); // the close-ups
const L1 = steelLeadershipVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, dir, add } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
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
  const V = steelLeadershipVocab(Z);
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
const MID = /** @type {Pt} */ ([125, 120]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
// Earshot: the leader and two allies.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 180]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
// Melee range: 40 u between centres.
const NEAR = /** @type {Pt} */ ([88, 128]);
const NEARFOE = /** @type {Pt} */ ([164, 112]);

/** The Paragon at `c` facing `t`, its spear upright in the hand, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.heldSpear(c, t) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: C.friend, ...more, over: mark });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of the 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The renderer's chevrons over each body of the shouter's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");

/** C's order going out: the renderer's ring and the gold-spined bark on it, toward `v`. @param {Pt} c @param {Pt} v */
const order = (c, v, k = 0.35, V = L) => V.shoutRing(c, k) + V.callBark(c, v, k);

/** The renderer's cast bar over a body, `t` 0..1. @param {Pt} c @param {number} t */
const castBar = (c, t, Z = S) => {
  const w = 34 * Z,
    y = c[1] - BODY * Z - 18 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(3 * Z)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w * t)}" height="${f(3 * Z)}" fill="${C.dangerHot}"/>`
  );
};

/** One Paragon alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({
    actors: [paragon(MID, add(MID, RIGHT, 60), mark, more)],
    air: note(18, 206, s),
  });
/** One ally alone at the middle, `under` it. @param {string} under @param {string} s @param {Partial<Actor>} [more] */
const bearer = (under, s, more = {}) =>
  scene({ actors: [ally(MID, "", { under, ...more })], air: note(18, 206, s) });

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const p1 = /** @type {Pt} */ ([66, 104]),
    p2 = /** @type {Pt} */ ([184, 104]);
  const bare = (/** @type {Pt} */ p, /** @type {string} */ mark) => ally(p, mark, { bar: false });
  rows.push({
    name: "Steel, the leader who does not shout: the word held in the spear, the foe put to the test, and the guardian's wings",
    beats: [
      scene({
        Z: 2.6,
        actors: [
          paragon(
            p1,
            add(p1, RIGHT, 60),
            L2.clasp(p1, add(p1, RIGHT, 60), 0.5),
            { bar: false },
            L2,
          ),
          paragon(p2, add(p2, RIGHT, 60), L2.clasp(p2, add(p2, RIGHT, 60), 1), { bar: false }, L2),
        ],
        air: note(48, 170, "50%") + note(166, 170, "100%"),
      }),
      scene({
        Z: 2.6,
        actors: [
          foe(p1, { over: L2.jaws(p1, true), bar: false }),
          foe(p2, { over: L2.jaws(p2, false), bar: false }),
        ],
        air: note(48, 170, "it holds") + note(166, 170, "it does not"),
      }),
      scene({
        Z: 2.6,
        actors: [
          ally(p1, "", { under: L2.wings(p1), bar: false }),
          ally(p2, "", { under: L2.lowWing(p2), bar: false }),
        ],
        air: note(40, 170, "Bond: a pair") + note(148, 170, "Protection: one"),
      }),
      scene({
        Z: 2.6,
        actors: [bare(p1, L2.temper(p1, RIGHT, { elite: true })), bare(p2, L2.hotRim(p2, RIGHT))],
        air: note(48, 170, "the temper") + note(156, 170, "the hot rim"),
      }),
    ],
    captions: [
      "The clasp, 2.6x: a signet's word is kept in the spear, not spoken. An iron clasp on the shaft over the hand, a gold line growing in it, a steel ring tightening onto it over the cast. No ring, no bark.",
      "The jaws, 2.6x: a skill that asks something of its foe. Two steel arcs either side of it. The answer is yes: they shut, gold lit. No: they stay open, grey, and fade. The gold is the answer.",
      "The wings, 2.6x: steel pinions behind the shoulders, gold down the leading one. Under the body, so only the ends show. A pair on many for Angelic Bond, one low wing on one ally for Angelic Protection.",
      "The leader's own, 2.6x: the temper is the Warrior's sliver with a gold spine. The hot rim is a buckler's edge on the shield side with a line of the renderer's flame colour along it.",
    ],
  });
}

// 1 Lead the Way! ------------------------------------------------------------------
{
  const v = dir(ME, FOE);
  rows.push({
    name: "Lead the Way! (shout, 5e, 8 s): one ally moves 25% faster, 4 s per ally in earshot, up to 30 s",
    beats: [
      scene({
        ground: order(ME, v, 0.45),
        actors: [paragon(ME, FOE), ally(FOE, L.command(FOE, RIGHT, "move"))],
        air: chevrons([FOE]),
      }),
      scene({
        actors: [ally(MID, L.command(MID, RIGHT, "move", { moving: true }))],
        air: note(18, 206, "on the move"),
      }),
      scene({
        ground: order(MID, RIGHT, 0.45),
        actors: [paragon(MID, add(MID, RIGHT, 60), L.command(MID, RIGHT, "move"))],
        air: chevrons([MID]) + note(18, 206, "said to itself"),
      }),
      scene({
        actors: [ally(MID, fading(L.command(MID, RIGHT, "move")))],
        air: note(18, 206, "run out"),
      }),
    ],
    captions: [
      "C's call, whole: the renderer's ring, the gold-spined bark turned to the ally named, one chevron, and C's command plate with the move shape on that ally.",
      "While it walks the plate's outer edge lights, C's rule for its four move shouts. This is the fifth.",
      "Said to itself, the bark keeps the facing. How many allies stood in earshot is only in the time left on the icon; nothing on the body counts it.",
      "The end is C's 300 ms fade. No deed spends it, so it never breaks.",
    ],
  });
}

// 2 Make Your Time! ----------------------------------------------------------------
rows.push({
  name: "Make Your Time! (shout, 10e, 10 s): the Paragon gains 2 strikes of adrenaline per other ally in earshot, up to 6.6",
  beats: [
    scene({
      ground: order(SH, SHF, 0.2),
      actors: [paragon(SH, add(SH, SHF, 60)), ally(A1), ally(A2)],
      air: note(18, 18, "0.06 s"),
    }),
    scene({
      ground: order(SH, SHF, 0.6),
      actors: [paragon(SH, add(SH, SHF, 60)), ally(A1), ally(A2)],
      air: chevrons([SH]) + note(18, 18, "0.18 s"),
    }),
    alone("", "after: nothing is worn"),
    scene({
      ground: order(MID, RIGHT, 0.45),
      actors: [paragon(MID, add(MID, RIGHT, 60))],
      air: chevrons([MID]) + note(18, 206, "nobody in earshot: the same"),
    }),
  ],
  captions: [
    "The one shout with no status and no ally named: the ring and C's bark along the facing, and that is all.",
    "The renderer's chevron is on the Paragon alone. The allies who make it worth more get nothing, so they show nothing.",
    "No plate: there is nothing to wear. The adrenaline shows on the player's own skill bar.",
    "Alone it gains nothing. The client is not told, so the look is the same.",
  ],
});

// 3 They're on Fire! ---------------------------------------------------------------
rows.push({
  name: "They're on Fire! (shout, 10e, 10 s): allies in earshot take 29% less damage from Burning foes, 10 s",
  beats: [
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), L.command(SH, SHF, "guard")),
        ally(A1, L.command(A1, dir(A1, SH), "guard")),
        ally(A2, L.command(A2, RIGHT, "guard")),
      ],
      air: chevrons([SH, A1, A2]),
    }),
    scene({
      actors: [ally(ME, L.command(ME, FACE, "guard")), foe(FOE, { over: L.flameCue(FOE) })],
      air: float(ME, "-29", FLOAT_HARM) + note(18, 206, "a Burning foe: inside the float"),
    }),
    scene({
      actors: [ally(ME, L.command(ME, FACE, "guard")), foe(FOE)],
      air: float(ME, "-41", FLOAT_HARM) + note(18, 206, "not Burning: the full blow"),
    }),
    scene({
      actors: [ally(MID, fading(L.command(MID, RIGHT, "guard")))],
      air: note(18, 206, "run out"),
    }),
  ],
  captions: [
    "C's order: the ring, the bark along the facing, a chevron and the plate on every ally in earshot, up to eight. The guard shape: it is a guard.",
    "The foe wears the renderer's own flames. The softer blow is inside its number and has no field, so the plate does not answer.",
    "Against any other foe the shout does nothing. The same plate: it says what is worn, not what it is worth.",
    "The 300 ms fade. The plate carries no flame: the fire is the foe's, and a flame on an ally would read as its own Burning.",
  ],
});

// 4 Spear Swipe --------------------------------------------------------------------
rows.push({
  name: "Spear Swipe (attack, 5e, 20 s): melee range, +17 damage and Dazed for 8.8 s",
  beats: [
    scene({
      actors: [paragon(NEAR, NEARFOE), foe(NEARFOE)],
      air: note(18, 206, "40 u apart: melee range"),
    }),
    scene({
      actors: [paragon(NEAR, NEARFOE), foe(NEARFOE)],
      air: L.bite(NEARFOE, NEAR, { noStand: true }) + float(NEARFOE, "-52", FLOAT_HARM),
    }),
    scene({
      actors: [paragon(NEAR, NEARFOE), foe(NEARFOE, { over: L.dazed(NEARFOE) })],
      air: note(18, 206, "Dazed: the renderer's sparks"),
    }),
    scene({
      actors: [paragon(NEAR, NEARFOE), foe(NEARFOE)],
      air:
        L.guard(NEAR, NEARFOE) +
        float(NEARFOE, "blocked") +
        note(18, 206, "blocked: no bite, no daze"),
    }),
  ],
  captions: [
    "The one spear attack that never leaves the hand. The server still sends a very short projectile; F gives it an art that draws nothing, no javelin and no smear.",
    "A's bite at the chest, the star, the chips and the iron dot, with no standing spear: the spear is still in the hand.",
    "The daze is the renderer's own cue, the moment it is applied. Nothing new is reserved for it.",
    "Blocked or missed: the renderer's spark and float alone, as every spear on A.",
  ],
});

// 5 Signet of Return ---------------------------------------------------------------
{
  const D = /** @type {Pt} */ ([180, 130]);
  const P = /** @type {Pt} */ ([66, 140]);
  rows.push({
    name: "Signet of Return (signet, 4 s cast, 20 s): resurrects one dead ally with 13% Health and 3.4% Energy per ally in earshot",
    beats: [
      scene({
        actors: [paragon(P, D, L.clasp(P, D, 0.5)), ally(D, "", { down: true, bar: false })],
        air: castBar(P, 0.5) + note(18, 206, "casting, 2 of 4 s"),
      }),
      scene({
        actors: [
          paragon(P, D, L.clasp(P, D, 1, { lit: true })),
          ally(D, L.raisedLine(D, 0.25), { down: true, bar: false }),
        ],
        air: note(18, 206, "0.15 s: the line is levered up"),
      }),
      scene({
        actors: [paragon(P, D), ally(D, L.raisedLine(D, 0.6), { health: 0.4 })],
        air: note(18, 206, "0.36 s: up, and the ally with it"),
      }),
      scene({
        actors: [paragon(P, D), ally(D, L.raisedLine(D, 0.85), { health: 0.4 })],
        air: note(18, 206, "0.5 s: it fades"),
      }),
    ],
    captions: [
      "Four seconds of the clasp closing on the spear, by the bar and never by a clock. The client is not told which corpse is meant, so nothing marks one. Interrupted, the clasp is gone and nothing lands.",
      "The clasp lights as it lets go. At the body a steel post with the gold spine is levered up off the floor.",
      "It stands beside the body it raised, clear of the bar. A line that lay flat stands up: that is the whole picture.",
      "0.6 s in all. No light falls and nothing glows: a Monk's raise is a white column from above, this is a post set upright from below.",
    ],
  });
}

// 6 Glowing Signet -----------------------------------------------------------------
rows.push({
  name: "Glowing Signet (signet, 0.25 s cast, 15 s): if the foe is Burning, the Paragon gains 13 Energy",
  beats: [
    scene({
      actors: [paragon(ME, FOE, L.clasp(ME, FOE, 0.6)), foe(FOE, { over: L.flameCue(FOE) })],
      air: castBar(ME, 0.6) + note(18, 206, "casting, 0.15 of 0.25 s"),
    }),
    scene({
      actors: [
        paragon(ME, FOE, L.clasp(ME, FOE, 1, { lit: true })),
        foe(FOE, { over: L.flameCue(FOE) + L.jaws(FOE, true) }),
      ],
      air: L.glint(ME, FOE) + float(ME, "+13", FLOAT_INFO) + note(18, 206, "Burning: Energy"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { over: L.jaws(FOE, false) })],
      air: note(18, 206, "not Burning: nothing"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { over: L.flameCue(FOE) + L.jaws(FOE, false) })],
      air: note(18, 206, "Burning, but Energy already full"),
    }),
  ],
  captions: [
    "The same clasp, a blink of it: a signet is a signet whatever its cast. The foe's flames are the renderer's.",
    "The jaws shut on the foe, gold lit, and the Warrior's Energy glint is at the hand under the renderer's own float.",
    "The jaws stand open, grey, and fade in 300 ms. The skill was used and asked its question; the player learns it wants a Burning foe.",
    "A full Paragon gains nothing, and the client is told nothing: this one failure looks like the other. It is also true, the signet paid nothing.",
  ],
});

// 7 Awe ----------------------------------------------------------------------------
rows.push({
  name: "Awe (skill, 10e, 0.75 s cast, 10 s): if the foe is knocked down, it is Dazed for 13 s",
  beats: [
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { down: true })],
      air: castBar(ME, 0.6) + note(18, 206, "casting: the generic hand glow"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { down: true, over: L.jaws(FOE, true) })],
      air: note(18, 206, "down: the jaws shut"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { over: L.dazed(FOE) })],
      air: note(18, 206, "Dazed: the renderer's sparks"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { over: L.jaws(FOE, false) })],
      air: note(18, 206, "standing: nothing"),
    }),
  ],
  captions: [
    "No clasp: Awe is a skill, not a signet, and the clasp is what says signet. The cast keeps the generic glow and bar.",
    "The same jaws as Glowing Signet, for it is the same kind of question. They shut on a foe on the floor.",
    "The payoff is the renderer's daze, there at once and for its 13 s. F adds no stars of its own.",
    "A foe on its feet: the jaws stand open, grey, and fade. No hit was made and no number floats, so this is the only sign that Awe was used.",
  ],
});

// 8 Leader's Comfort ---------------------------------------------------------------
rows.push({
  name: "Leader's Comfort (skill, 5e, 2 s cast, 8 s): heals the Paragon 66, and 18 more per ally in earshot, up to 140",
  beats: [
    scene({
      actors: [paragon(MID, add(MID, RIGHT, 60))],
      air: castBar(MID, 0.6) + note(18, 206, "casting, 1.2 of 2 s"),
    }),
    alone(L.gathering(MID, 0.15), "0.05 s"),
    scene({
      actors: [paragon(MID, add(MID, RIGHT, 60), L.gathering(MID, 0.6), { health: 0.95 })],
      air: float(MID, "+120", FLOAT_HEAL) + note(18, 206, "0.18 s, and the renderer's float"),
    }),
    alone("", "full Health: nothing lands"),
  ],
  captions: [
    "The generic glow and bar, as Awe.",
    "The gathering: Lion's Comfort's strokes, but from all round and not from the shield side, with gold down each. The comfort is the company's.",
    "Drawn in to the chest in 300 ms under the green float. Six strokes always: how many allies stood near is inside the number.",
    "At full Health no heal is sent, and nothing plays. A heal that did nothing shows nothing, as Lion's Comfort.",
  ],
});

// 9 Focused Anger ------------------------------------------------------------------
rows.push({
  name: "Focused Anger (elite, 10e, 45 s): the Paragon gains 120% more adrenaline, 45 s",
  beats: [
    alone(L.temper(MID, RIGHT, { elite: true }), "put on: no flare"),
    scene({
      Z: 1,
      actors: [
        ally([70, 104], L1.sliver([70, 104], RIGHT, { elite: true }), { bar: false }),
        ally([176, 104], L1.temper([176, 104], RIGHT, { elite: true }), { bar: false }),
      ],
      air: note(30, 144, "Rage of the Ntouka") + note(140, 144, "Focused Anger"),
    }),
    scene({
      ground: order(MID, RIGHT, 0.45),
      actors: [
        paragon(
          MID,
          add(MID, RIGHT, 60),
          L.temper(MID, RIGHT, { elite: true }) + L.command(MID, RIGHT, "strike"),
        ),
      ],
      air: chevrons([MID]) + note(18, 206, "with a shout worn"),
    }),
    alone(fading(L.temper(MID, RIGHT, { elite: true })), "45 s later"),
  ],
  captions: [
    "The temper: the Warrior's elite sliver, teeth and hairline, with the gold spine along it. A leader's fury is a fury, so it is the same shape.",
    "Beside Rage of the Ntouka at game zoom: the gold line is what tells them apart, and the icon.",
    "It keeps the sliver's place in front, the plate its own past it. A Paragon wears both most of the match.",
    "It has no recharge gap, so the fade is seldom seen: cast again in time, it is renewed in place.",
  ],
});

// 10 Natural Temper ----------------------------------------------------------------
rows.push({
  name: "Natural Temper (3 adrenaline, no recharge): the Paragon gains 33% more adrenaline while not enchanted, 12.8 s",
  beats: [
    alone(L.temper(MID, RIGHT), "working"),
    alone(L.temper(MID, RIGHT, { out: true }), "enchanted: out", { under: L.enchantRing(MID) }),
    scene({
      Z: 2.6,
      actors: [
        ally([66, 104], L2.temper([66, 104], RIGHT), { bar: false }),
        ally([184, 104], L2.temper([184, 104], RIGHT, { out: true }), { bar: false }),
      ],
      air: note(44, 170, "working") + note(172, 170, "out"),
    }),
    alone(fading(L.temper(MID, RIGHT)), "run out"),
  ],
  captions: [
    "The temper without teeth or hairline: the smaller fury.",
    "While the body wears any enchantment the skill does nothing. The gold goes out and the steel dims; the renderer's brass ring is why. It lights again the frame the last enchantment ends.",
    "At 2.6x: the gold line is there or it is not. The client holds the bearer's statuses, so this is read and never guessed.",
    "The 300 ms fade. With Focused Anger also worn, that one takes the place: one sliver a body, the first by id.",
  ],
});

// 11 Angelic Bond ------------------------------------------------------------------
{
  const saved = /** @type {Pt} */ ([125, 112]),
    left = /** @type {Pt} */ ([44, 172]),
    right = /** @type {Pt} */ ([206, 176]);
  const w = (/** @type {Pt} */ p) => ({ under: L.wings(p) });
  rows.push({
    name: "Angelic Bond (elite, 5e, 1 s cast, 15 s): the next fatal damage to an ally in earshot is negated and heals it 164; then it ends for all",
    beats: [
      scene({
        actors: [
          paragon(SH, add(SH, SHF, 60), "", w(SH)),
          ally(A1, "", w(A1)),
          ally(A2, "", w(A2)),
        ],
        air: note(18, 18, "10 s on everyone in earshot"),
      }),
      scene({
        actors: [
          paragon(left, add(left, SHF, 60), "", { under: L.lettingGo(left, 0.15) }),
          ally(right, "", { under: L.lettingGo(right, 0.15) }),
          ally(saved, "", { under: L.refusal(saved, 0.2), health: 0.03 }),
        ],
        air: note(18, 18, "0.12 s: a death refused"),
      }),
      scene({
        actors: [
          paragon(left, add(left, SHF, 60), "", { under: L.lettingGo(left, 0.8) }),
          ally(right, "", { under: L.lettingGo(right, 0.8) }),
          ally(saved, "", { under: L.refusal(saved, 0.75), health: 0.42 }),
        ],
        air: float(saved, "+164", FLOAT_HEAL) + note(18, 18, "0.45 s: the feathers"),
      }),
      bearer(fading(L.wings(MID)), "10 s and nobody fell"),
    ],
    captions: [
      "The pair of folded wings on up to eight bodies, the elite hairline on the leading pinion. The cast has the generic glow; the wings unfold in place, 200 ms. No ring: it is a skill, not a shout.",
      "The showpiece. On the one body that should have died the wings are thrown open to twice their reach in 90 ms, with real light behind them. There is no blow to show: the server drops it whole.",
      "The aftermath: five feathers come down over 270 ms while the heal floats. On everyone else the wings slip off unlit as they fade: spent, but not on them.",
      "Run out: the 300 ms fade in place, no fall and no feather. Falling wings always mean somebody was saved.",
    ],
  });
}

// 12 Angelic Protection ------------------------------------------------------------
rows.push({
  name: "Angelic Protection (skill, 5e, 30 s): for 10 s, damage over 114 in a second on one other ally is healed back",
  beats: [
    scene({
      actors: [paragon(ME, FOE), ally(FOE, "", { under: L.lowWing(FOE) })],
      air: note(18, 206, "put on another: no call"),
    }),
    scene({
      actors: [ally(ME, "", { under: L.lowWing(ME), health: 0.5 }), foe(FOE)],
      air: float(ME, "+38", FLOAT_HEAL) + note(18, 206, "over the cap: the float alone"),
    }),
    bearer(L.lowWing(MID) + L.wings(MID), "with Angelic Bond"),
    bearer(fading(L.lowWing(MID)), "run out"),
  ],
  captions: [
    "The quiet one: a single wing laid low round one ally's side, no hairline. It never opens.",
    "The heal comes in the attacker's own message and nothing in it names this skill. So the wing does not answer: a pulse here would be a guess.",
    "Both at once: the pair high, the one low, and no pinion crosses another. If the Bond is spent the low wing stays.",
    "The 300 ms fade.",
  ],
});

// 13 Burning Shield ----------------------------------------------------------------
rows.push({
  name: "Burning Shield (skill, 5e, 20 s): shield held, the next attack skill is blocked, and a melee attacker burns 5 s; 7.8 s to use it",
  beats: [
    alone(L.hotRim(MID, RIGHT), "worn, on the shield side"),
    scene({
      actors: [
        paragon(NEAR, NEARFOE, L.rimSpark(NEAR, dir(NEAR, NEARFOE))),
        foe(NEARFOE, { over: L.flameCue(NEARFOE) }),
      ],
      air:
        L.embers(NEAR, dir(NEAR, NEARFOE), NEARFOE) +
        float(NEAR, "block") +
        note(18, 206, "a melee skill: it burns"),
    }),
    scene({
      actors: [paragon(ME, FOE, L.rimSpark(ME, FACE)), foe(FOE)],
      air: float(ME, "block") + note(18, 206, "an arrow: blocked, no fire"),
    }),
    alone("", "no shield in hand: nothing"),
  ],
  captions: [
    "A buckler's edge where the shield is held, gold inside, a line of flame colour outside, three embers on it. It is the only fire on the board and it stays this small.",
    "The guard's spark on the rim, which goes cold, and four embers thrown to the striker. The flames on it are the renderer's Burning cue; F adds no fire impact.",
    "A projectile is blocked the same and answered by nothing: the spark, the rim cold, then gone in 250 ms.",
    "With no shield the skill gives no status, so nothing is drawn. The icon that never comes is the read. Never used, the rim fades in 300 ms.",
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
const HEADS = [
  "the cast, or worn",
  "it lands",
  "the answer, or the case left",
  "the end, or nothing",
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
/** The kit on a floor: the clasp and the raised line, the jaws both ways, the opened wings, the hot rim. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([58, 62]),
    q = /** @type {Pt} */ ([180, 66]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([118, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    actors: [
      ally(p, "", { under: L.refusal(p, 0.3), bar: false }),
      ally(q, L.hotRim(q, RIGHT) + L.temper(q, RIGHT), {
        under: L.wings(q),
        bar: false,
      }),
      foe(a, { over: L.jaws(a, true), bar: false }),
      foe(b, { over: L.jaws(b, false), bar: false }),
      paragon(c, add(c, RIGHT, 60), L.clasp(c, add(c, RIGHT, 60), 1), {
        under: L.lowWing(c),
        bar: false,
      }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a death refused, the wings, the hot rim and the temper, the jaws shut and open, the clasp and the low wing)",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the refusal's light is lost on cream, and the wings' iron outline carries the beat. The open jaws are the faintest mark here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the grey jaws are close to the floor's own grey. Their iron is the read, so they may not fade below 0.5 before they go.`,
      WET_SAND,
    ],
    [kitOn(), `Training Ground grass ${TRAIN.fill}: all of it reads, the light first.`, TRAIN],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the steel is brightest here, and the iron outlines do the least.`,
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
    text(c[0] - s.length * 2.5, c[1] + 32, s, 9, C.ink);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 40 + Math.floor(i / 3) * 68]);

  /** @type {Array<[string, (c: Pt) => Partial<Actor>]>} */
  const kinds = [
    ["Bond", (c) => ({ under: L1.wings(c) })],
    ["Protection", (c) => ({ under: L1.lowWing(c) })],
    ["hot rim", (c) => ({ over: L1.hotRim(c, v) })],
    ["Focused Anger", (c) => ({ over: L1.temper(c, v, { elite: true }) })],
    ["Natural Temper", (c) => ({ over: L1.temper(c, v) })],
    ["it is out", (c) => ({ over: L1.temper(c, v, { out: true }) })],
    ["Lead the Way!", (c) => ({ over: L1.command(c, v, "move") })],
    ["They're on Fire!", (c) => ({ over: L1.command(c, v, "guard") })],
    ["bare", () => ({})],
  ];
  const own = scene({
    Z: 1,
    actors: kinds.map(([, wear], i) => {
      const c = cell(i);
      return /** @type {Actor} */ ({ x: c[0], y: c[1], team: C.friend, bar: false, ...wear(c) });
    }),
    air: kinds.map(([s], i) => label(cell(i), s)).join(""),
  });

  const s1 = /** @type {Pt} */ ([66, 104]),
    s2 = /** @type {Pt} */ ([184, 104]);
  const held = (/** @type {Pt} */ c) => add(c, v, 60);
  const signets = scene({
    Z: 2.6,
    actors: [
      bare(s1, L2.weapon(s1, held(s1), "rest") + L2.held(s1, held(s1), "tip")),
      paragon(s2, held(s2), L2.clasp(s2, held(s2), 1), { bar: false }, L2),
    ],
    air: note(38, 170, "Warrior C") + note(150, 170, "Paragon F"),
  });
  const breaths = scene({
    actors: [
      bare([66, 104], L.breath([66, 104], held([66, 104]), 0.3)),
      bare([184, 104], L.gathering([184, 104], 0.3)),
    ],
    air: note(30, 160, "Lion's Comfort") + note(144, 160, "Leader's Comfort"),
  });
  const D2 = steelChantVocab(S);
  const guards = scene({
    actors: [
      bare([50, 104], L.guardMark([50, 104], "slant"), { band: true }),
      bare([125, 104], D2.refrain([125, 104], v)),
      bare([200, 104], L.hotRim([200, 104], v)),
    ],
    air: note(20, 160, "Warrior J") + note(98, 160, "D: refrain") + note(172, 160, "hot rim"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the board's own worn marks at game zoom (1 px/unit), and three of them beside the boards they come from",
    [
      [
        own,
        "At 1 px/unit the wings, the low wing and the hot rim are three outlines. The two tempers differ by the teeth. The two plates differ by a shape two pixels wide, so there the icon names the shout.",
        STUDY,
      ],
      [
        signets,
        "The Warrior's signet is a white bead on the blade and stays there while worn. The Paragon's is a gold line in an iron clasp and is gone when the cast is.",
        STUDY,
      ],
      [
        breaths,
        "Three strokes from one side against six from all round, with gold. A Monk's heal is light pouring down; neither of these has any.",
        STUDY,
      ],
      [
        guards,
        "Three marks round a band, one small blade astern, one hot arc abeam. Only the last has flame colour, and only Burning itself puts flames on top of a body.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const words = ["lead-the-way", "never-surrender", "theyre-on-fire"];
  const owner = leaderOwner(words);
  if (owner !== "lead-the-way")
    throw new Error(`the stack panel draws Lead the Way!, not ${String(owner)}`);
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
      w: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  const D26 = steelChantVocab(2.6);
  extraRow(
    rows.length + 2,
    "The stack: everything on one body, a team of eight, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [
            bare(
              big,
              L2.temper(big, v, { elite: true }) +
                L2.command(big, v, "move") +
                L2.hotRim(big, v) +
                D26.refrain(big, v),
              { under: L2.wings(big) + L2.lowWing(big) },
            ),
          ],
          air: note(12, 206, "six marks, one body"),
        }),
        "Both wings, the hot rim, Focused Anger, the refrain and one plate: Lead the Way! over Never Surrender! and They're on Fire!, the first worn id. The rim marks lie over the wings and hide part of them.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: order(self, v, 0.45, L1),
          actors: team.map((p) => bare(p, L1.command(p, v, "guard"), { under: L1.wings(p) })),
          air: chevrons(team, L1),
        }),
        "They're on Fire! shouted over a team of eight under Angelic Bond, game zoom: one ring, one bark, eight chevrons, eight plates, eight pairs of wings.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, w }) =>
            bare(c, L1.temper(c, w) + L1.command(c, w, "move") + L1.hotRim(c, w), {
              under: L1.wings(c),
            }),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The wings are the screen's and never turn. The temper, the plate and the hot rim turn with the body and slide off the top, clear of the health bar.",
        STUDY,
      ],
      [
        scene({
          actors: [
            paragon(SH, add(SH, SHF, 60), L.clasp(SH, add(SH, SHF, 60), 1), {
              under: fading(L.wings(SH)),
            }),
            foe(A1, { over: L.jaws(A1, true) }),
            ally([166, 76], "", { under: L.refusal([166, 76], 0.3) }),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the clasp stands closed through the cast. The jaws are drawn shut, or open, for 0.5 s. The refusal is the opened wings and their light, still, 0.6 s, then a fade; no feather falls, and the other wings fade in place.",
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
    "#5273 Paragon slice, Leadership board F: the signets, the skills, the shouts and Spear Swipe. The leader who does not shout",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-4; slice 2: rows 5-10; slice 3: rows 11-13. Rank 12. Ring, chevrons, bars, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} · spark ${STEEL.spark} · elite ${STEEL.eliteGold} (Angelic Bond, Focused Anger) · Paragon gold ${PARAGON.gold} · cream ${PARAGON.cream} (the refusal's light)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `flame ${L.ARROW.flame} and ${L.ARROW.flameTip} are the renderer's Burning cue, on the hot rim and its embers only · grey #8d939b is the Warrior's flick pane · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · clasp 5 u over the hand · jaws at r+2.6 shut, r+7 open · wings to r+8.5 folded, r+25 open · hot rim at r+3.4, 1.31 rad off the facing`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-leadership-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
