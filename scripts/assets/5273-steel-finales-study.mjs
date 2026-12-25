// Study board for #5977: the Paragon's Motivation, board H, the echoes,
// shouts, signet and skills (Finale of Restoration, Mending Refrain,
// Purifying Finale, Energizing Finale, Signet of Synergy, "The Power Is
// Yours!", "It's Just a Flesh Wound.", Leader's Zeal, Inspirational Speech).
// It takes E's echo arc, G's bead and three answers, F's clasp and gathering
// and C's barks and plate, all unchanged, and adds one thing through
// `steel-finale-vocab.mjs`: G's bead set on E's arc. Row 0 is the family
// language, rows 1-4 the echoes (slice 1), rows 5-7 the signet and the two
// shouts (slice 2), rows 8-9 the two skills (slice 3), then the floors, the
// reads apart, and the stack with reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts and statuses/paragon.ts:
//
//   skill                          cost   cast    recharge  what it does
//   Finale of Restoration          5e     1 s     10 s      ally: +63 Health at each of the next 5 word ends; 30 s
//   Mending Refrain                10e    1 s     8 s       self: +3 Health regeneration, renewed at a word's end; 15 s
//   Purifying Finale               5e     0.25 s  5 s       ally: loses 1 condition at each word's end; 30 s
//   Energizing Finale              10e    1 s     5 s       ally: +2 Energy at each word's end; 30 s
//   Signet of Synergy              0      1 s     10 s      other ally +88 Health; she too while unenchanted
//   The Power Is Yours! (elite)    4 adr  0       0 s       earshot: +1.8 Energy regeneration; 3.6 s
//   Just a Flesh Wound (elite)     5e     0       2 s       other ally: loses all conditions, then 25% faster; 8.2 s
//   Leader's Zeal                  5e     0       12 s      self: +3.6 Energy per nearby ally, at most 11.2
//   Inspirational Speech           5e     0       10 s      other ally: +6.6 adrenaline; she loses all of hers
//
// Output: docs/art/5273-steel-finales-study.png. Run from the repo root:
//   node scripts/assets/5273-steel-finales-study.mjs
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
import { arcOwner, steelFinaleVocab } from "./steel-finale-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelFinaleVocab(S);
const L2 = steelFinaleVocab(2.6); // the close-ups
const L1 = steelFinaleVocab(1); // game zoom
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
  const V = steelFinaleVocab(Z);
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

// A word to a party: the Paragon and two allies in earshot.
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

/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => ally(c, V.heldSpear(c, t) + mark, more);

/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });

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

// ---- the board's own scenes ---------------------------------------------------------

// A word to one ally: the Paragon low on the left, the ally high on the right.
const P = /** @type {Pt} */ ([62, 158]);
const Q = /** @type {Pt} */ ([184, 92]);
const PQ = dir(P, Q);
const QP = dir(Q, P);

/** An echo said to one ally: the call turned to it, no ring, and the beaded arc on it. */
const said = (mark = "", more = {}) =>
  scene({
    ground: L.callBark(P, PQ, 0.45),
    actors: [paragon(P, Q), ally(Q, L.finale(Q, QP) + mark, more)],
    air: note(18, 18, "the call, and the arc on the ally"),
  });

/** A finale's fire: a word leaves the ally at the middle, and `mark` is what it gets. @param {string} mark @param {string} s @param {string} [air] */
const fires = (mark, s, air = "") =>
  scene({
    actors: [ally(MID, fading(L.anthem(MID, RIGHT)) + L.finale(MID, RIGHT) + mark)],
    air: air + note(18, 206, s),
  });

/** The order to all in earshot, C's, with the elite hairline. @param {Pt} c @param {Pt} v */
const order = (c, v, k = 0.35, V = L) => V.shoutRing(c, k) + V.callBark(c, v, k, { elite: true });

/** The Power Is Yours!'s plate: G's cup on a shout's one spine. @param {Pt} c @param {Pt} v */
const power = (c, v, swell = 1, V = L) => V.kept(c, v, { elite: true, sung: false, swell });

/** The Flesh Wound plate: C's move plate, elite. @param {Pt} c @param {Pt} v */
const quick = (c, v, moving = false, V = L) => V.command(c, v, "move", { elite: true, moving });

/** An ally at the middle, its echo spent: `mark` over it, and what the study says of it. @param {string} mark @param {string} s @param {string} [air] */
const answers = (mark, s, air = "") =>
  scene({ actors: [ally(MID, mark)], air: air + note(18, 206, s) });

const HEALED = BAR_FILL;
const ENERGY = STEEL.energy;

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const k1 = /** @type {Pt} */ ([125, 104]);
  const b1 = /** @type {Pt} */ ([46, 112]),
    b2 = /** @type {Pt} */ ([125, 112]),
    b3 = /** @type {Pt} */ ([204, 112]);
  rows.push({
    name: "Steel, the word that stays for you: G's bead set on E's echo arc, and G's three answers when a word ends",
    beats: [
      scene({ Z: 2.6, actors: [bare(k1, L2.finale(k1, RIGHT))], air: note(18, 206, "2.6x") }),
      scene({
        actors: [
          bare(b1, L.finale(b1, RIGHT, { pulse: 0.1 })),
          bare(b2, L.finale(b2, RIGHT, { pulse: 0.5 })),
          bare(b3, L.finale(b3, RIGHT, { pulse: 0.9 })),
        ],
        air: note(32, 170, "30 ms") + note(106, 170, "150 ms") + note(184, 170, "270 ms"),
      }),
      scene({
        actors: [
          bare(b1, L.finale(b1, RIGHT) + L.sungBreath(b1, RIGHT, 0.35)),
          bare(b2, L.finale(b2, RIGHT) + L.wipe(b2, 0.6)),
          bare(b3, L.finale(b3, RIGHT) + L.zeal(b3, RIGHT)),
        ],
        air: note(28, 170, "Health") + note(90, 170, "a condition") + note(187, 170, "Energy"),
      }),
      scene({
        actors: [
          bare(b1, L.finaleTaken(b1, RIGHT, 0.1)),
          bare(b2, L.finaleTaken(b2, RIGHT, 0.5)),
          bare(b3, L.finaleTaken(b3, RIGHT, 0.9)),
        ],
        air: note(32, 170, "25 ms") + note(106, 170, "125 ms") + note(184, 170, "225 ms"),
      }),
    ],
    captions: [
      "The beaded arc: E's closed echo arc, astern on the spear side, with G's gold bead in its middle. The arc says a word that stays, the bead says Motivation. One look for all four echoes; the icon names which.",
      "The pulse, 300 ms, E's own: a bright run along the arc's gold when the echo is renewed. A word's end renews Mending Refrain alone; a recast renews any of the four.",
      "A finale's fire is one of G's answers on the bearer: the breath, the wipe or the glint. The arc does not flare and the bead stays, for more words will end. The payoff alone says it fired.",
      "The bead taken, 250 ms: Finale of Restoration's fifth and last fire. The bead leaves the arc for the chest, and the bare arc goes out behind it. The other three only run out, and fade bead and all.",
    ],
  });
}

// 1 Finale of Restoration ---------------------------------------------------------------
rows.push({
  name: "Finale of Restoration (5e, 1 s cast, 10 s): the next 5 times a chant or shout ends on that ally it gains 63 Health; 30 s",
  beats: [
    casting(1, "one arc: said to one ally", {}),
    said(),
    fires(
      L.sungBreath(MID, RIGHT, 0.4),
      "ends 1 to 4: the breath, the bead stays",
      float(MID, "+63", HEALED),
    ),
    answers(
      L.finaleTaken(MID, RIGHT, 0.4) + L.sungBreath(MID, RIGHT, 0.4),
      "the fifth: the breath, and the bead goes in",
      float(MID, "+63", HEALED),
    ),
  ],
  captions: [
    "E's held word for an echo: D's near arc alone, since the word goes to one body and not to a party. No hairline; none of the four is elite.",
    "It lands as E's gifts do: C's call turned to the ally, no ring, no chevron. The beaded arc is on the ally from that frame. Said to herself, the call keeps her facing.",
    "Any chant or shout ends on the ally, snapped, taken or run out, and the ally breathes. The message names the Paragon as its source and the art is at the healed body. At full Health nothing is sent and nothing plays.",
    "The fifth fire carries the end in the same message, so the bead goes in with the last breath. After 30 s with fires left it fades full instead. No count is drawn: the snapshot has none.",
  ],
});

// 2 Mending Refrain ---------------------------------------------------------------------
rows.push({
  name: "Mending Refrain (10e, 1 s cast, 8 s): she has +3 Health regeneration for 15 s; a chant or shout ending on her starts the time again",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", {}),
    scene({
      actors: [paragon(MID, add(MID, RIGHT, 60), L.finale(MID, RIGHT))],
      air: note(18, 206, "to herself: the arc alone, no bark"),
    }),
    scene({
      Z: 2.6,
      actors: [
        bare([66, 104], L2.finale([66, 104], RIGHT)),
        bare([184, 104], L2.finale([184, 104], RIGHT, { swell: 1.3 })),
      ],
      air: note(46, 170, "at rest") + note(152, 170, "at the swell"),
    }),
    scene({
      actors: [
        paragon(
          MID,
          add(MID, RIGHT, 60),
          fading(L.anthem(MID, RIGHT)) + L.finale(MID, RIGHT, { pulse: 0.5 }),
        ),
      ],
      air: note(18, 206, "her own song ends on her: the pulse"),
    }),
  ],
  captions: [
    "The same one arc. That it is her own does not show until it lands, as with E's two self echoes.",
    "No call leaves, E's rule for a word nobody else is told. The arc is closed, not cut: E's cut means a rhythm that leaves its singer exposed, and this one costs her nothing.",
    "It pays while worn, so its bead breathes as Song of Power's does: 1 to 1.3 and back every 2 s. Regeneration is in the tick and has no float, so the swell is the only sign of it.",
    "The one echo here that a word's end renews. The pulse runs along the arc and the swell goes on under it. With no word for 15 s the arc fades, bead and all.",
  ],
});

// 3 Purifying Finale --------------------------------------------------------------------
rows.push({
  name: "Purifying Finale (5e, 0.25 s cast, 5 s): each time a chant or shout ends on that ally it loses 1 condition; 30 s",
  beats: [
    casting(1, "a quarter second: the arc grows at once", {}),
    said(),
    fires(L.wipe(MID, 0.55), "a word ends: the wipe, the bead stays"),
    fires("", "no condition on it: nothing plays"),
  ],
  captions: [
    "The shortest cast of the nine. The arc is up in 15 frames and gone; most eyes will see the call and not the cast. Nothing is added to make up for it.",
    "The same landing, the same arc.",
    "G's wipe: one gold-lined stroke down the body, one dark chip off its foot, for the one condition lost. It has no limit of fires, so the bead never goes in.",
    "A word that ends on a clean ally sends nothing. The arc is still there, and that it did not move is right: nothing was given.",
  ],
});

// 4 Energizing Finale -------------------------------------------------------------------
rows.push({
  name: "Energizing Finale (10e, 1 s cast, 5 s): each time a chant or shout ends on that ally it gains 2 Energy; 30 s",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", {}),
    said(),
    fires(L.zeal(MID, RIGHT), "a word ends: the glint, the bead stays", float(MID, "+2", ENERGY)),
    alone(fading(L.finale(MID, RIGHT)), "30 s: the fade, bead and all"),
  ],
  captions: [
    "The same one arc.",
    "The same landing, the same arc.",
    "A's glint at the hand, two motes to the chest, for 2 Energy as for 7. On an ally the gain is another body's, not the source's; put on herself it is hers. Both draw the same star. At full Energy nothing is sent.",
    "The plain end of three of the four: C's 300 ms fade. A bead that fades is a word that ran out; a bead that goes in was the last of five.",
  ],
});

// 5 Signet of Synergy -------------------------------------------------------------------
rows.push({
  name: "Signet of Synergy (no cost, 1 s cast, 10 s): another ally gains 88 Health; if she is under no enchantment she gains 88 too",
  beats: [
    scene({
      actors: [paragon(P, Q, L.clasp(P, Q, 0.6)), ally(Q, "", { health: 0.4 })],
      air: castBar(P, 0.6) + note(18, 18, "casting, 0.6 of 1 s"),
    }),
    scene({
      actors: [paragon(P, Q, L.clasp(P, Q, 1, { lit: true })), ally(Q, "", { health: 0.4 })],
      air: note(18, 18, "the clasp lets go: no ring, no bark"),
    }),
    scene({
      actors: [
        paragon(P, Q, L.sungBreath(P, PQ, 0.35), { health: 0.7 }),
        ally(Q, L.sungBreath(Q, QP, 0.35), { health: 0.7 }),
      ],
      air: float(P, "+88", HEALED) + float(Q, "+88", HEALED),
    }),
    scene({
      actors: [
        paragon(P, Q, "", { band: true, health: 0.4 }),
        ally(Q, L.sungBreath(Q, QP, 0.35), { health: 0.7 }),
      ],
      air: float(Q, "+88", HEALED) + note(18, 206, "she is enchanted: one breath"),
    }),
  ],
  captions: [
    "F's clasp: an iron clasp on the spear's shaft with the gold line growing in it, and a steel ring that tightens onto it. The word is held, not spoken.",
    "The frame the cast ends: the clasp lights once and is gone. Nothing travels between the two bodies; the breath is the whole landing.",
    "One message, two heals, two breaths in the same 300 ms. They read as one gift because they are the same shape at the same moment. Each comes from its own body's shield side.",
    "Under an enchantment the message has one heal and she gets none. The same art with one body. Nothing marks what she missed. The pale rim on her is the study's stand-in for the enchantment.",
  ],
});

// 6 The Power Is Yours! -----------------------------------------------------------------
rows.push({
  name: "“The Power Is Yours!” (elite shout, 4 adrenaline, no cast, no recharge): every ally in earshot has +1.8 Energy regeneration for 3.6 s",
  beats: [
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), power(SH, SHF)),
        ally(A1, power(A1, dir(A1, SH))),
        ally(A2, power(A2, RIGHT)),
      ],
      air: chevrons([SH, A1, A2]),
    }),
    scene({
      Z: 2.6,
      actors: [
        bare([66, 104], power([66, 104], RIGHT, 1, L2)),
        bare([184, 104], power([184, 104], RIGHT, 1.3, L2)),
      ],
      air: note(46, 170, "at rest") + note(152, 170, "at the swell"),
    }),
    alone(power(MID, RIGHT), "shouted again: the plate stays"),
    alone(fading(power(MID, RIGHT)), "3.6 s: the fade, no bead taken"),
  ],
  captions: [
    "Instant, so no cast art. C's order: the ring, one elite bark along her facing, a chevron and a plate on everyone in earshot, herself too.",
    "G's cup on a shout's one spine, with the hairline. Energy regeneration is what Song of Power gives, so it has that song's mark: the bead swells while the plate is worn. Under 4 s, that is one swell and most of a second.",
    "It costs only adrenaline and has no recharge. A second shout on a worn plate sends the ring and the bark again and moves the end. The plate does not blink.",
    "Nothing was waiting to be taken, so nothing goes in. But its end is a shout's end: every finale its bearers wear fires on it. That is the worst second of this board (row 12).",
  ],
});

// 7 It's Just a Flesh Wound. ------------------------------------------------------------
rows.push({
  name: "“It's Just a Flesh Wound.” (elite shout, 5e, no cast, 2 s): another ally loses all conditions; if it had one it moves 25% faster for 8.2 s",
  beats: [
    scene({
      ground: L.shoutRing(P, 0.35) + L.callBark(P, PQ, 0.35, { elite: true }),
      actors: [paragon(P, Q), ally(Q, quick(Q, QP) + L.wipe(Q, 0.4))],
      air: chevrons([Q]),
    }),
    answers(quick(MID, RIGHT) + L.wipe(MID, 0.6), "one condition or five: one wipe"),
    alone(quick(MID, RIGHT, true), "running: the outer edge lit"),
    scene({
      ground: L.shoutRing(P, 0.35) + L.callBark(P, PQ, 0.35, { elite: true }),
      actors: [paragon(P, Q), ally(Q)],
      air: chevrons([Q]) + note(18, 18, "a clean ally: no wipe, no plate"),
    }),
  ],
  captions: [
    "C's call, turned to the one ally it names, with the hairline. The wipe and the plate land in the same beat.",
    "The wipe plays once however many conditions go. Five strokes in one place are one thick stroke, and the icons already empty by count.",
    "C's move plate, the chevron, with the hairline: what the ally wears now is speed, so it wears speed's shape and not the cup. The outer edge lights while it moves, as Make Haste!'s. After 8.2 s, the fade.",
    "With no condition to lose, the shout does nothing: no wipe, no plate, no speed. The ring, the call and the chevron still go, since she did shout.",
  ],
});

// 8 Leader's Zeal -----------------------------------------------------------------------
{
  const mates = /** @type {Pt[]} */ ([
    [62, 78],
    [196, 84],
    [66, 172],
  ]);
  rows.push({
    name: "Leader's Zeal (skill, 5e, no cast, 12 s): she gains 3.6 Energy for each nearby ally, at most 11.2",
    beats: [
      scene({
        actors: [
          paragon(MID, add(MID, RIGHT, 60), L.gathering(MID, 0.15)),
          ...mates.map((p) => ally(p)),
        ],
        air: note(18, 206, "0.05 s"),
      }),
      scene({
        actors: [
          paragon(MID, add(MID, RIGHT, 60), L.gathering(MID, 0.6)),
          ...mates.map((p) => ally(p)),
        ],
        air: note(18, 206, "0.18 s"),
      }),
      scene({
        actors: [
          paragon(MID, add(MID, RIGHT, 60), L.zeal(MID, RIGHT)),
          ...mates.map((p) => ally(p)),
        ],
        air: float(MID, "+10", ENERGY) + note(18, 206, "then the glint"),
      }),
      scene({
        actors: [paragon(MID, add(MID, RIGHT, 60))],
        air: note(18, 206, "no ally near: nothing"),
      }),
    ],
    captions: [
      "F's gathering, Leader's Comfort's own: six gold-lined strokes drawn in to her from all round. The same leader, the same rule (more allies near, more given), so the same picture.",
      "Always six strokes. How many allies counted is not on the event, and drawing three strokes for three would be a guess. Nothing is drawn on the allies: they lose nothing.",
      "Where Leader's Comfort ends in the chest light, this ends in A's glint at the hand. That is how the two are told: green number or blue star.",
      "With nobody near there is no gain and no event, and so no gathering. It is her Energy bar that says the 5 was wasted.",
    ],
  });
}

// 9 Inspirational Speech ----------------------------------------------------------------
rows.push({
  name: "Inspirational Speech (skill, 5e, no cast, 10 s): another ally gains 6.6 strikes of adrenaline; she loses all of hers",
  beats: [
    scene({
      ground: L.callBark(P, PQ, 0.2),
      actors: [paragon(P, Q), ally(Q)],
      air: note(18, 18, "0.06 s"),
    }),
    scene({
      ground: L.callBark(P, PQ, 0.7),
      actors: [paragon(P, Q), ally(Q)],
      air: note(18, 18, "0.21 s: the call reaches out"),
    }),
    scene({
      actors: [paragon(P, Q), ally(Q)],
      air: note(18, 18, "nothing lands on the ally"),
    }),
    scene({
      ground:
        L.callBark(/** @type {Pt} */ ([42, 112]), RIGHT, 0.45) +
        L.shoutRing(/** @type {Pt} */ ([168, 112]), 0.45) +
        L.callBark(/** @type {Pt} */ ([168, 112]), RIGHT, 0.45),
      actors: [bare([42, 112], ""), bare([168, 112], "")],
      air: note(16, 170, "a speech") + note(148, 170, "a shout"),
    }),
  ],
  captions: [
    "She speaks, so she has the voice: C's call with its gold spine, turned to the ally. It is a skill and not a shout, so there is no ring on the ground.",
    "The call at the end of its 300 ms. It points at the ally, which is all the art can honestly say.",
    "The adrenaline gained is dropped before the wire, so no client knows the amount or that it came. The ally's own skill bar shows it. A mark here would be a guess (a gap, named).",
    "Told from a shout by the ring. It is no plate, no chevron and no echo either: nothing ends later, and no finale fires on it.",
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
  "the cast",
  "the word lands",
  "a word ends, or it is worn",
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

/** The kit on a floor: the beaded arc and its three answers, the bead going in, and the elite cup under its bark. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([52, 66]),
    q = /** @type {Pt} */ ([196, 66]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([120, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    ground: order(p, RIGHT, 0.45),
    actors: [
      paragon(p, add(p, RIGHT, 60), power(p, RIGHT), { bar: false }),
      bare(q, L.finaleTaken(q, RIGHT, 0.5)),
      bare(a, L.finale(a, RIGHT) + L.sungBreath(a, RIGHT, 0.35)),
      bare(b, L.finale(b, RIGHT, { pulse: 0.5 }) + L.zeal(b, RIGHT)),
      bare(c, quick(c, RIGHT) + L.wipe(c, 0.6)),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the order and the cup on one spine, the bead going in, the arc with the breath, the glint and the pulse, the wipe) on four floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the arc is iron-edged and stands off the body, so it holds. The bead has its own iron rim and does not melt into the gold under it.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the nearest floor to the gold. The arc's iron and the bead's rim carry both; nothing here is bare gold on sand but the bead's short tail.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: steel and gold on green, each mark apart from the floor.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the iron is lost and the steel and gold are enough. The bead is the brightest thing on the arc.`,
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
  const arcs = /** @type {Array<[string, (c: Pt) => string]>} */ ([
    ["E haste", (c) => L1.echo(c, v, "haste")],
    ["E rhythm", (c) => L1.echo(c, v, "rhythm")],
    ["E brand", (c) => L1.echo(c, v, "brand")],
    ["E finale", (c) => L1.echo(c, v, "finale")],
    ["H finale", (c) => L1.finale(c, v)],
    ["H and G", (c) => L1.finale(c, v) + L1.kept(c, v)],
  ]);
  const marks = scene({
    Z: 1,
    actors: arcs.map(([, m], i) => bare(cell(i), m(cell(i)))),
    air: arcs.map(([s], i) => label(cell(i), s)).join(""),
  });
  const close = /** @type {Array<[string, Pt, (c: Pt) => string]>} */ ([
    ["Hasty Refrain", [42, 104], (c) => L2.echo(c, v, "haste")],
    ["Blazing Finale", [125, 104], (c) => L2.echo(c, v, "finale")],
    ["Motivation's", [208, 104], (c) => L2.finale(c, v)],
  ]);
  const shapes = scene({
    Z: 2.6,
    actors: close.map(([, c, m]) => bare(c, m(c))),
    air: close.map(([s, c]) => text(c[0] - s.length * 2.5, 170, s, 9, C.ink)).join(""),
  });
  const g1 = /** @type {Pt} */ ([42, 118]),
    g2 = /** @type {Pt} */ ([125, 118]),
    g3 = /** @type {Pt} */ ([208, 118]);
  const plates = scene({
    actors: [
      bare(g1, L.kept(g1, RIGHT)),
      bare(g2, power(g2, RIGHT)),
      bare(g3, L.command(g3, RIGHT, "move")),
    ],
    air:
      note(14, 178, "Song of Power") +
      note(92, 178, "Power Is Yours") +
      note(180, 178, "Make Haste"),
  });
  const holy = holyMendVocab(S);
  const spirit = spiritMendVocab(S);
  const heals = scene({
    actors: [
      bare(g1, ""),
      bare(g2, ""),
      bare(g3, L.finale(g3, RIGHT) + L.sungBreath(g3, RIGHT, 0.35)),
    ],
    air:
      holy.pour(g1, holy.widthFor(63)) +
      spirit.mend(g2, 0.8, prng(5977)) +
      note(28, 178, "Monk") +
      note(100, 178, "Ritualist") +
      note(184, 178, "Paragon"),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: H's arc against E's six (game zoom, then 2.6x), the cup on one spine and on two, the breath against two other heals",
    [
      [
        marks,
        "At 1 px/unit the arcs are one steel sliver astern, and the bead is a light in its middle. E's embers sit at the tips and are orange. The arc sits astern and the plate past the front, and they never touch.",
        STUDY,
      ],
      [
        shapes,
        "Why the arc is not left bare, as E had reserved it: Hasty Refrain standing still already is E's closed arc with nothing on it. Embers at the ends mean fire, a bead in the middle means kept for you.",
        STUDY,
      ],
      [
        plates,
        "The cup on two spines is sung, on one it is shouted; both beads swell. The Flesh Wound plate is Make Haste!'s with a hairline, and the icon tells them. Close up only: at game zoom each pair is one.",
        STUDY,
      ],
      [
        heals,
        "A finale's breath is a chant's breath: the same Paragon's gift on another cue, so the same picture. Against the Monk's falling light and the Ritualist's rising ash it stays three edged strokes from the side.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const echoes = ["finale-of-restoration", "purifying-finale", "energizing-finale"];
  if (arcOwner(echoes) !== "energizing-finale")
    throw new Error(`the stack panel draws Energizing Finale, not ${String(arcOwner(echoes))}`);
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
  /** All three finales firing on one body. @param {Pt} c @param {Pt} w */
  const three = (c, w, V = L) =>
    V.finale(c, w) + V.sungBreath(c, w, 0.35) + V.wipe(c, 0.55) + V.zeal(c, w);
  extraRow(
    rows.length + 2,
    "The stack: three finales on one body, eight bodies with three finales each, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [bare(big, L2.kept(big, RIGHT) + three(big, RIGHT, L2))],
          air: note(12, 206, "one arc, one plate, three answers"),
        }),
        "One arc a body, the first worn id sorted over E's six and H's four: Energizing Finale here. All three fire on one word's end. The breath is at the shield side, the wipe down the body, the glint at the hand: three places, and three is the most H's four can bring.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: team.map((p) => bare(p, fading(power(p, v, 1, L1)) + three(p, v, L1))),
          air: note(12, 212, "24 fires in one tick, game zoom"),
        }),
        "The worst tick: “The Power Is Yours!” runs out on eight allies who each wear three finales. 24 answers, all on the bodies, gone in 300 ms; no ring, bark or chevron among them. It takes several Paragons and 24 casts.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v: w }) => ally(c, L1.finale(c, w) + L1.kept(c, w))),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The arc turns with the body, astern on the spear side, and slides off the top as E's does. The bead reaches r+6.3, so it stays under the bar line at r+8, and clear of the plate at every facing.",
        STUDY,
      ],
      [
        scene({
          ground: L.callBark(P, PQ, 0.5),
          actors: [
            paragon(
              P,
              Q,
              L.echo(P, PQ, "haste", { lit: true }) +
                L.bead(L.on(P, L.u(L.ARC_AT), L.arcAngle(PQ))),
            ),
            ally(Q, L.finale(Q, QP) + L.sungBreath(Q, QP, 0.5)),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the held word and the call stand still. The pulse is the whole gold line lit for 300 ms, E's rule. The breath, the wipe, the glint and the gathering hold one frame. No bead swells, and a bead taken is the plain fade.",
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
    "#5273 Paragon slice, Motivation board H: the echoes, the signet, the shouts and the skills. G's bead on E's arc",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-4; slice 2: rows 5-7; slice 3: rows 8-9. Rank 12. Ring, chevrons, bar, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the arc, the plate, the cup, the chip) · spark ${STEEL.spark} (the bead's core, the pulse) · elite ${STEEL.eliteGold} (the two elites)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `Paragon gold ${PARAGON.gold} (the spines, the bead, the answers' and the gathering's line) · energy ${STEEL.energy} (A's glint) · shout ${L.SHOUT} (the renderer's ring, chevron) · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · arc r+4.8, 2.2 rad astern, half-span 0.34 rad · bead r 1.15 u · bead taken 250 ms · pulse, breath, glint, wipe, call 300 ms · swell 1 to 1.3, 2 s`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-finales-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
