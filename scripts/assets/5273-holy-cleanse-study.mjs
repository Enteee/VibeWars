// Holy, the Protection Prayers cleanses, pacts and Rebirth: the signature
// study for Monk slice 4 of #5273, board C of three (A is the shields and
// the caps, B the reversals and the bonds). Row 0 is what this board adds
// to the Holy family language: the wipe (a condition lifting under the
// palm's soft stroke, grey motes drifting up, no flash: Protection wipes
// where Smiting burns), the draw (conditions crossing to the Monk on a
// grey thread), the ember (Burning's smudge lit at the heart), the gilding
// of a hex pane and the tiles it leaves on the armor band, the binding (a
// pact: a soft gold ring holding a foe's weapon hand) and its snap, and the
// recall (Rebirth's corpse fading where it lay while the rise stands by the
// Monk). Then twelve skills, four beats each: the cast, the worn or the
// target, the beat and the end or the case that tells the skill apart. Then
// the kit on four floors, the reads-apart panels with a 4v4 at game zoom,
// and the cases with reduced motion, no caster in view and after the ends.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19. Worn marks stay inside
// r+6. Which beats are events and which are intent is in the doc: every
// removal is a status-removed folded into the hit's `removed` count (the
// wipe or the lift is the skill's look, emptyTarget lands a body only
// stripped), every cleanse heal a heal under the skill's id, the draw's
// conditions arrive on the Monk as status-applied, the pacts' snap is a
// join on the worn binding ending, and Rebirth is resurrected plus
// teleported.
//
// Run: node scripts/assets/5273-holy-cleanse-study.mjs
// Writes docs/art/5273-holy-cleanse-study.png and prints its byte size.

import {
  C,
  body,
  disc,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { holyCleanseVocab } from "./holy-cleanse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyCleanseVocab(S);
const K2 = holyCleanseVocab(2.4); // the close-ups
const K19 = holyCleanseVocab(1.9); // the 1.9x panels
const K1 = holyCleanseVocab(1); // game zoom

const { u, BODY, TAU, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY, HOLY, TONE, R, castGlow, fallen } = K;

const BRASS = TONE.brass;
const VIOLET = TONE.violet;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, flat?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return fallen([x, y], o.team);
  let s = o.under ?? "";
  if (o.flat !== undefined) return s + o.flat + (o.over ?? "");
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.elite) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean, flat?: string }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** A mark placed on an actor. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

/** A friendly body at `b` with `health` wearing `marks`. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ally = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, health }, ...marks);
/** An enchanted friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ench = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** A hexed friendly body (Reverse Hex's target). @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexed = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd */
const monk = (b, t, rnd, k = 0.6, banked = 0, health = 0.9) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      health,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );
/** The Monk after the cast, no glow. @param {Pt} b */
const monkIdle = (b, banked = 0, health = 0.9) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** A hit on a body: the renderer's generic strike, a white pin and a short ring. @param {Pt} b */
const hit = (b) => disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) + K.shockRing(b, 12, 0.5);

/** The renderer's number over a head, as a Mark. @param {Pt} b @param {string} s */
const num = (b, s, fill = "#ffffff") => mark(K.figureText(b, s, fill));
/** The Monk's hand, where the cast glow and the returns end. @param {Pt} b */
const hand = (b) => /** @type {Pt} */ ([b[0] + R * 0.9, b[1] - R * 0.5]);

/** Skills disabled on a body: a hushed grey hand (the client's greyed bars, said on the body). @param {Pt} b */
const disabledHand = (b) => {
  const h = hand(b);
  return mark(
    disc(h[0], h[1], u(2.6), K.HUSH, 0.8) +
      disc(h[0], h[1], u(1.2), "#2a2f36", 0.8) +
      line(
        [
          [h[0] - u(1.8), h[1] - u(1.8)],
          [h[0] + u(1.8), h[1] + u(1.8)],
        ],
        "#2a2f36",
        u(0.7),
        0.9,
      ),
  );
};
/** A foe wearing marks. @param {Pt} b @param {number} health @param {Mark[]} marks */
const foe = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, health }, ...marks);
/** A hexed foe (the renderer's violet arc over the bar). @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexedFoe = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, health, hexed: true }, ...marks);
/** A corpse at `d`, with marks (the vigil goes in `over`). @param {Pt} d @param {Mark[]} marks */
const corpse = (d, ...marks) =>
  wear(
    /** @type {Actor} */ ({ x: d[0], y: d[1], team: C.friend, down: true, bar: false }),
    ...marks,
  );
/** The rise at `d`, `k` 0..1 up, past 1 fading, as an actor drawn flat. @param {Pt} d @param {number} k @param {Rnd} rnd @param {number} health */
const rising = (d, k, rnd, health, Z = S) => {
  const KZ = Z === S ? K : holyCleanseVocab(Z);
  return /** @type {Actor} */ ({
    x: d[0],
    y: d[1],
    team: C.friend,
    health,
    bar: k >= 1,
    flat: KZ.rise(d, C.friend, k, rnd, 10),
  });
};
/** Degeneration on a body: a red drip under the first smudge, the bar ticking. @param {Pt} b */
const bleed = (b) => {
  const c = K.smudgeSlot(b, 0);
  return mark(
    disc(c[0] + u(1.5), c[1] + R * 0.3, u(1.1), K.BLOOD, 0.9) +
      disc(c[0] + u(1.5), c[1] + R * 0.45, u(0.7), K.BLOOD, 0.7),
  );
};
/** The elite sigil on the Monk, as a Mark. @param {Pt} b */
const elite = (b) => mark(K.eliteSigil(b));

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const ALLY3 = /** @type {Pt} */ ([104, 86]);
const FOE = /** @type {Pt} */ ([212, 98]);
const CT = /** @type {Pt} */ ([100, 146]); // the Monk adjacent to the ally, for the touch
const D = /** @type {Pt} */ ([206, 172]); // the corpse
const RISE = /** @type {Pt} */ ([100, 132]); // where Rebirth stands the ally, beside the Monk
const ADJ = 40; // AREA_ADJACENT, units

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  const b = /** @type {Pt} */ ([125, 118]);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  rows.push({
    name: "The cleanse language: the wipe, the draw, the ember, the gilding and the tiles, the binding and its snap, the recall",
    beats: [
      scene({
        Z: 2.4,
        actors: [ally(b, 0.8, K2.wipe(b, 1, 0.55, rnd, { remaining: 1 }))],
        air: limitRing(b, 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ally(trio[0], 0.8, K19.conditions(trio[0], 2, rnd, { ember: 0 })),
          ally(trio[1], 0.8, K19.wipe(trio[1], 1, 1.15, rnd)),
          ally(trio[2], 0.9, K19.conditions(trio[2], 2, rnd)),
        ],
        air: K19.draw(trio[2], trio[1], 0, 0.5, rnd),
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(trio[0], 0.8, mark(K19.paneLift(trio[0], 2, 0.45, 0.8))),
          ally(trio[1], 0.8, K19.tiles(trio[1], 2)),
          hexedFoe(trio[2], 0.8, K19.binding(trio[2])),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          hexedFoe(trio[0], 0.8, K19.binding(trio[0], 1, 0.5)),
          rising([trio[1][0], trio[1][1] - 6], 0.75, rnd, 0.25, 1.9),
        ],
        air:
          K19.corpseFading(trio[2], C.friend, 0.6) +
          K19.recall(trio[2], [trio[1][0], trio[1][1] - 6], 1, rnd),
      }),
    ],
    captions: [
      "2.4x: the wipe at half. The palm's stroke, a soft 2.2 u arc at r+1 over the left shoulder; under it the smudge lifts a third of a radius, thins, and gives up grey motes that stop at r+6. The second condition waits outward. No flash, no edge: Smiting burns, Protection wipes.",
      "1.9x: two conditions worn, the first the ember, Burning's smudge lit orange at the heart; the wipe past its end, the last motes going; the draw, two smudges crossing from the right shoulder to the middle body's on a sagging grey thread, the only grey that crosses a Holy floor.",
      "1.9x: the gilding, two hex panes half lifted off the right shoulder and turning gold, no ray; the tiles they leave, deeper gold squares inside the rim, one per Necromancer hex; the binding on a foe, a soft gold ring round the hushed weapon hand.",
      "1.9x: the snap, the binding parted into two arcs flying off, a white point where the ring was, the hex arc still over the bar this frame; the recall, the corpse at right fading where it lay, gold motes arcing 1.6 r high to the rise at 25% in the middle: Rebirth's teleport.",
    ],
  });
}

// 1 Mend Condition -------------------------------------------------------------------------
{
  const rnd = prng(100);
  rows.push({
    name: "Mend Condition: 0.75 s cast, 5 energy, 2 s; one condition off another ally, and 57 if one came off",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8),
          ally(ALLY, 0.7, K.wipe(ALLY, 1, 0.1, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.7, K.wipe(ALLY, 1, 0.55, rnd)), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.85,
            K.wipe(ALLY, 1, 1.1, rnd),
            K.heal(ALLY, 57, 0.9, rnd),
            num(ALLY, "+57", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [monk(CASTER, ALLY, rnd, 1), ally(ALLY, 0.7), plain(FOE)] }),
    ],
    captions: [
      "the hand, three quarters of a second: the healing board's gathering glow toward the ally, and at the bar's last tenth the palm's stroke begins on the ally's shoulder. One smudge worn, the renderer's condition cue, where the stroke is headed.",
      "the wipe at half: the stroke two thirds across, the smudge a third of a radius up and thinning, the first grey motes off it. The one beat that is new on this board, 300 ms, and it is soft on purpose: Smite Condition's flash from below would say the ally was hit.",
      "the beat: the smudge gone, its last motes leaving at r+6, and the heal pours, 57 at the ladder's 7 u with the bloom on the chest and the settle. The pour is the mend board's, unchanged; what a cleanse adds is only the wipe before it.",
      "the case, no condition: the glow and nothing. The remove finds nothing, the 'if removed' heal does not fire, no status-removed and no heal arrive, the ally is as it was. A player who cast it on a clean ally sees the cast and the recharge, as in the game.",
    ],
  });
}

// 2 Mend Ailment ---------------------------------------------------------------------------
{
  const rnd = prng(200);
  rows.push({
    name: "Mend Ailment: 0.75 s cast, 5 energy, 5 s; one condition off an ally, and 57 for each that is still on them",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8),
          ally(ALLY, 0.55, K.conditions(ALLY, 3, rnd, { ember: 1 })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.55, K.wipe(ALLY, 1, 0.6, rnd, { remaining: 2, ember: 1 })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.8,
            K.wipe(ALLY, 1, 1.15, rnd, { remaining: 2, ember: 1 }),
            K.heal(ALLY, 114, 0.9, rnd),
            num(ALLY, "+114", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.6, K.wipe(ALLY, 1, 0.9, rnd)), plain(FOE)] }),
    ],
    captions: [
      "the hand: Mend Condition's cast on an ally wearing three, the middle one the ember. Three smudges sit outward along the left shoulder, 0.3 r apart, the third still inside r+6; the renderer's cues already stack this way.",
      "the wipe: the first smudge lifting under the stroke, the other two still beside it. What goes and what stays are in one frame, which is the skill: the heal is paid by what is left on the body, not by what came off.",
      "the beat: two remain, so 114, an 11 u pour, the bloom one size up and the ember still burning at the shoulder. The heal is one event with one amount; the renderer sizes the pour by it and never counts smudges.",
      "the case, the last condition: the wipe runs and the pour does not. Zero remaining is a heal of zero, which the game sends as nothing a renderer would draw; the ally is clean and sees no number. Mend Condition would have given 57 here.",
    ],
  });
}

// 3 Dismiss Condition ----------------------------------------------------------------------
{
  const rnd = prng(300);
  rows.push({
    name: "Dismiss Condition: 0.75 s cast, 5 energy, 3 s; one condition off an ally, and 63 if the ally is enchanted",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8),
          ench(ALLY, 0.65, K.conditions(ALLY, 1, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.65, K.wipe(ALLY, 1, 0.55, rnd)), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(
            ALLY,
            0.85,
            K.wipe(ALLY, 1, 1.1, rnd),
            K.heal(ALLY, 63, 0.9, rnd),
            num(ALLY, "+63", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.65, K.wipe(ALLY, 1, 1.0, rnd)), plain(FOE)],
      }),
    ],
    captions: [
      "the hand: the same cast, on an enchanted ally, the brass ring at r+3.25 the thing to look at. One condition worn.",
      "the wipe, unchanged from Mend Condition's: the stroke and the lift inside the brass ring, nothing of the ring lights. The three single cleanses share one wipe on purpose; their names are in what follows it.",
      "the beat: 63, a 7 u pour on the enchanted body. The ring is the condition for the heal, not the condition's removal: an enchanted ally with nothing to remove is healed 63 all the same, the wipe skipped and the pour alone.",
      "the case, not enchanted: the wipe alone, the smudge gone, no pour and no number. The ally is cleaner, not healthier, and nothing on the board says otherwise.",
    ],
  });
}

// 4 Mending Touch --------------------------------------------------------------------------
{
  const rnd = prng(400);
  rows.push({
    name: "Mending Touch: 0.75 s cast, 5 energy, 6 s, touch; two conditions off an ally, and 51 for each that came off",
    beats: [
      scene({
        actors: [monk(CT, ALLY, rnd, 0.6), ally(ALLY, 0.6, K.conditions(ALLY, 2, rnd)), plain(FOE)],
        air: K.touch(CT, ALLY, rnd, 0.5, false),
      }),
      scene({
        actors: [monkIdle(CT), ally(ALLY, 0.6, K.wipe(ALLY, 2, 0.5, rnd)), plain(FOE)],
        air: K.touch(CT, ALLY, rnd, 1, false),
      }),
      scene({
        actors: [
          monkIdle(CT),
          ally(
            ALLY,
            0.85,
            K.wipe(ALLY, 2, 1.1, rnd),
            K.heal(ALLY, 102, 0.9, rnd),
            num(ALLY, "+102", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CT),
          ally(
            ALLY,
            0.75,
            K.wipe(ALLY, 1, 1.1, rnd),
            K.heal(ALLY, 51, 0.9, rnd),
            num(ALLY, "+51", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand, adjacent: the healing board's touch, the palm flash born between the two bodies where the Monk's hand meets the ally's shoulder, no sky. Two conditions worn.",
      "the wipe, doubled: both smudges lift under one stroke, the palm flash at full behind them. Two going at once reads as two, because each keeps its own motes; nothing else on a Holy board lifts two things.",
      "the beat: 102, a 9.8 u pour, both smudges gone. Two status-removed and one heal; the pour's width is the heal's and says 'two' on its own.",
      "the case, one condition: one wipe and 51, the ladder's bottom pour. Half the picture for half the work. On a clean ally the touch plays and nothing follows.",
    ],
  });
}

// 5 Restore Condition (elite) ---------------------------------------------------------------
{
  const rnd = prng(500);
  rows.push({
    name: "Restore Condition: 0.75 s cast, 5 energy, 2 s; every condition off another ally, and 58 for each",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8),
          elite(CASTER),
          ally(ALLY, 0.45, K.conditions(ALLY, 3, rnd, { ember: 0 })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          ally(ALLY, 0.45, K.wipe(ALLY, 3, 0.5, rnd, { ember: 0 })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          ally(
            ALLY,
            0.9,
            K.wipe(ALLY, 3, 1.1, rnd, { ember: 0 }),
            K.heal(ALLY, 174, 0.9, rnd),
            num(ALLY, "+174", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          ally(
            ALLY,
            0.75,
            K.wipe(ALLY, 1, 1.1, rnd),
            K.heal(ALLY, 58, 0.9, rnd),
            num(ALLY, "+58", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand: the elite sigil on the Monk's cast, an ally at 45% wearing three, the ember first. The elite cleanse is the cheapest and fastest-recharging on the board, and its cast looks like Mend Condition's.",
      "the wipe, tripled: the whole shoulder lifts under one stroke, three smudges and their motes, the ember's orange going grey as it rises. The one frame on the board where the left shoulder is busier than the body.",
      "the beat: 174, the widest pour on the board at 14 u, the ladder's top, the bloom at its biggest; the shoulder clear. Three status-removed and one heal, and only the heal is drawn as size.",
      "the case, one condition: one wipe and 58, the ladder's bottom. The elite's picture at one condition is Mend Condition's; the sigil over the Monk is what tells the two apart, as the worn board's rule says.",
    ],
  });
}

// 6 Draw Conditions -------------------------------------------------------------------------
{
  const rnd = prng(600);
  rows.push({
    name: "Draw Conditions: 0.25 s cast, 5 energy, 4 s; every condition moves from another ally to the Monk, who gains 22 for each",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ally(ALLY, 0.55, K.conditions(ALLY, 2, rnd)),
          plain(FOE),
        ],
        air: K.draw(ALLY, CASTER, 0, 0.08, rnd),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.55), plain(FOE)],
        air: K.draw(ALLY, CASTER, 2, 0.5, rnd),
      }),
      scene({
        actors: [
          ally(ALLY, 0.55),
          plain(FOE),
          wear(
            monkIdle(CASTER, 0, 0.95),
            K.answer(CASTER, 44, 0.8, rnd),
            num(CASTER, "+44", HOLY.light),
          ),
        ],
        air: K.draw(ALLY, CASTER, 2, 1.05, rnd),
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER, 0, 0.95), K.conditions(CASTER, 2, rnd)),
          ally(ALLY, 0.55),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand, a quarter second: the glow toward the ally and no stroke. Nothing is wiped; the grey thread is just forming at the ally's shoulder. The fastest cleanse, and the only one whose cost lands on the Monk.",
      "the draw at half: two smudges crossing the floor on a sagging grey thread from the ally's shoulder to the Monk's, the ally's shoulder already clear. Air art between two bodies for 300 ms, the only grey that travels on a Holy board; the thread is as thin as Life Bond's leash.",
      "the beat: the smudges arrive and sit on the Monk's left shoulder, the thread fading, and the Monk's gain is the worn board's answer on the chest, 44 for two, no pour, because nothing came from the sky. The ally has no number.",
      "the case: the Monk wears both conditions. Nothing gold is left; two status-applied under the ally's own conditions, so the Monk's cues are the renderer's existing ones. A Monk with Mending Touch beside them is the next picture.",
    ],
  });
}

// 7 Extinguish --------------------------------------------------------------------------------
{
  const rnd = prng(700);
  const up = /** @type {Pt} */ ([CASTER[0] + 10, CASTER[1] - 60]);
  rows.push({
    name: "Extinguish: 1 s cast, 15 energy, 12 s; one condition off every party member, and 82 to each whose Burning came off",
    beats: [
      scene({
        actors: [
          monk(CASTER, up, rnd, 0.7),
          ally(ALLY, 0.6, K.conditions(ALLY, 1, rnd, { ember: 0 })),
          ally(ALLY2, 0.7, K.conditions(ALLY2, 1, rnd)),
          ally(ALLY3, 0.9),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.wipe(ALLY, 1, 0.4, rnd, { ember: 0 })),
          ally(ALLY2, 0.7, K.wipe(ALLY2, 1, 0.4, rnd)),
          ally(ALLY3, 0.9),
          plain(FOE),
        ],
        air: K.spill(CASTER, 120, 0.6, 0.9),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.85,
            K.wipe(ALLY, 1, 1.1, rnd),
            K.heal(ALLY, 82, 0.9, rnd),
            num(ALLY, "+82", HOLY.light),
          ),
          ally(ALLY2, 0.7, K.wipe(ALLY2, 1, 1.1, rnd)),
          ally(ALLY3, 0.9),
          plain(FOE),
        ],
        air: K.spill(CASTER, 120, 1.3, 0.9),
      }),
      scene({
        actors: [
          wear(
            monkIdle(CASTER, 0, 0.9),
            K.wipe(CASTER, 1, 1.1, rnd),
            K.heal(CASTER, 82, 0.9, rnd),
            num(CASTER, "+82", HOLY.light),
          ),
          ally(ALLY, 0.6, K.wipe(ALLY, 1, 1.1, rnd)),
          ally(ALLY2, 0.7),
          plain(FOE),
        ],
        air: K.spill(CASTER, 120, 1.3, 0.9),
      }),
    ],
    captions: [
      "the hand, a second, no target: the glow gathers over the Monk's own hand, as the party board's self casts do. Three allies, one burning (the ember), one with a plain condition, one clean.",
      "the land: the party board's spill runs from the Monk's feet, soft, no edge, and as it passes each ally the wipe starts on them, the Monk's stroke on every shoulder at once. The clean ally gets the wave and nothing on the body.",
      "the beat: the burning ally's smudge gone and 82 poured, 7.6 u; the other ally's smudge gone and no pour, because the heal is paid for Burning only. One picture says both halves of the skill: everyone is wiped, the burnt are healed.",
      "the case, the Monk burning too: the party is the Monk as well, so the Monk's own shoulder is wiped and the pour lands on them. A Monk who casts it on fire sees their own 82; a Monk with nothing on them sees the wave leave and nothing more.",
    ],
  });
}

// 8 Convert Hexes ------------------------------------------------------------------------------
{
  const rnd = prng(800);
  rows.push({
    name: "Convert Hexes: 1 s cast, 15 energy, 12 s; every hex off another ally, then +10 armor per Necromancer hex for 17.6 s",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.7),
          hexed(ALLY, 0.6, mark(K.paneLift(ALLY, 2, 0, 0))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          hexed(ALLY, 0.6, mark(K.paneLift(ALLY, 2, 0.5, 0.8))),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.6, K.tiles(ALLY, 2)), plain(FOE)] }),
      scene({
        actors: [monkIdle(CASTER), hexed(ALLY, 0.6, mark(K.paneLift(ALLY, 1, 0.5, 0))), plain(FOE)],
      }),
    ],
    captions: [
      "the hand, a second: the glow on an ally wearing two hexes, two violet panes in the right shoulder slot, outward, the renderer's hex arc over the bar. The slow, expensive hex cleanse.",
      "the gilding: both panes lift half a radius, no ray and no shatter, and turn gold as they rise, a gold disc with a white heart over each. Smite Hex's pane is struck from above; here it is taken up and kept.",
      "worn, 17.6 s: the tiles, two deeper-gold squares inside the rim from 25° right of the top, one per Necromancer hex turned, a white point each. The hex arc is gone, no brass ring: this is a skill-effect, not an enchantment. Board A's armor gold, so a player reads 'armor'.",
      "the case, a Mesmer hex only: the pane lifts pale and nothing stays. The status is worn with zero stacks and no armor, and the tiles are the stacks, so the body shows nothing; an ally who was hexed by a Mesmer gets the cleanse and no mark.",
    ],
  });
}

// 9 Divert Hexes (elite) ---------------------------------------------------------------------
{
  const rnd = prng(900);
  rows.push({
    name: "Divert Hexes: 0.75 s cast, 5 energy, 8 s; up to three hexes off an ally (2.6 at 12, rounded), a condition for each, and 63 for each hex",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.8),
          elite(CASTER),
          hexed(ALLY, 0.5, mark(K.paneLift(ALLY, 2, 0, 0)), K.conditions(ALLY, 2, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          hexed(ALLY, 0.5, mark(K.paneLift(ALLY, 2, 0.5, 0)), K.wipe(ALLY, 2, 0.5, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          ally(
            ALLY,
            0.85,
            K.wipe(ALLY, 2, 1.1, rnd),
            K.heal(ALLY, 126, 0.9, rnd),
            num(ALLY, "+126", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          elite(CASTER),
          ally(
            ALLY,
            0.7,
            K.wipe(ALLY, 1, 1.1, rnd, { remaining: 2 }),
            K.heal(ALLY, 63, 0.9, rnd),
            num(ALLY, "+63", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand: the elite sigil, an ally at 50% wearing two hexes and two conditions, both shoulders full. The one cleanse that works both slots.",
      "the beat, both shoulders: the panes lift pale on the right, no gilding, and the conditions wipe on the left, one per hex. Hexes and conditions leave in one frame, the panes up and the smudges up, violet and grey going together.",
      "the land: 126, an 11.9 u pour, both shoulders clear. The amount counts hexes, not conditions, and the renderer sees only the amount, so the pour says 'two hexes' and the clear shoulders say the rest.",
      "the case, one hex and three conditions: one pane lifts, one condition wipes with two left, and 63. A Mesmer's single hex on a conditioned ally is the common case in a match, and the picture is honest about how little came off.",
    ],
  });
}

// 10 Pacifism ------------------------------------------------------------------------------------
{
  const rnd = prng(1000);
  rows.push({
    name: "Pacifism: 2 s cast, 10 energy, 15 s; a hex on one foe for 7.2 s: it cannot attack, and the hex ends when a foe damages it",
    beats: [
      scene({
        actors: [monk(CASTER, FOE, rnd, 0.5), foe(FOE, 0.8, K.binding(FOE, 0.5)), ally(ALLY, 0.9)],
      }),
      scene({ actors: [monkIdle(CASTER), hexedFoe(FOE, 0.8, K.binding(FOE)), ally(ALLY, 0.9)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          foe(FOE, 0.65, K.binding(FOE, 1, 0.6), mark(hit(FOE)), num(FOE, "-40")),
          ally(ALLY, 0.9),
        ],
        air: K.blowLine(ALLY, FOE),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          hexedFoe(FOE, 0.7, K.binding(FOE), K.conditions(FOE, 1, rnd), bleed(FOE)),
          ally(ALLY, 0.9),
        ],
      }),
    ],
    captions: [
      "the hand, two seconds, the slowest cast on the board: the glow toward the foe, and the binding drawing itself closed round the foe's weapon hand as the bar fills, half a ring at half. A Monk hex, so the ring is Holy gold on a red body.",
      "worn, 7.2 s: the binding closed, a soft 0.32 r ring round the hand with the hand hushed grey inside it and a white point on top, the renderer's violet hex arc over the bar. Smiting's honor lights a hand; the pact holds one. The foe may cast; it cannot swing.",
      "the snap: the ally strikes the foe for 40 and the hex ends in the same message. The ring parts into two arcs flying off the hand with a white point where it was, 300 ms, over the renderer's own strike and number. The hand is the foe's again.",
      "the case, bleeding: the foe wears a condition and its bar ticks, the red drip, and the binding holds. Pacifism ends on damage from a foe, and degeneration is nobody's; the game keeps it on where the wiki's text would break it, so the art does too.",
    ],
  });
}

// 11 Amity (elite) -------------------------------------------------------------------------------
{
  const rnd = prng(1100);
  const M = /** @type {Pt} */ ([118, 136]);
  const F1 = /** @type {Pt} */ ([166, 120]);
  const F2 = /** @type {Pt} */ ([82, 112]);
  const F3 = /** @type {Pt} */ ([138, 184]);
  const FAR = /** @type {Pt} */ ([222, 86]);
  rows.push({
    name: "Amity: 0.25 s cast, 5 energy, 20 s; a hex on every adjacent foe for 10.4 s: they cannot attack, and any damage ends it",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(M, [M[0], M[1] - 50], rnd, 0.9),
          elite(M),
          foe(F1, 0.8, K.binding(F1, 0.4)),
          foe(F2, 0.8, K.binding(F2, 0.4)),
          foe(F3, 0.8, K.binding(F3, 0.4)),
          plain(FAR),
        ],
        air: K.pactRing(M, ADJ, 0.9),
      }),
      scene({
        actors: [
          monkIdle(M),
          elite(M),
          hexedFoe(F1, 0.8, K.binding(F1)),
          hexedFoe(F2, 0.8, K.binding(F2)),
          hexedFoe(F3, 0.8, K.binding(F3)),
          plain(FAR),
        ],
      }),
      scene({
        actors: [
          monkIdle(M),
          elite(M),
          foe(F1, 0.65, K.binding(F1, 1, 0.6), mark(hit(F1)), num(F1, "-40")),
          hexedFoe(F2, 0.8, K.binding(F2)),
          hexedFoe(F3, 0.8, K.binding(F3)),
          plain(FAR),
        ],
        air: K.blowLine(ALLY2, F1),
      }),
      scene({
        actors: [
          monkIdle(M),
          elite(M),
          hexedFoe(F1, 0.8, K.binding(F1)),
          foe(F2, 0.75, K.binding(F2, 1, 0.5), K.conditions(F2, 1, rnd), bleed(F2)),
          hexedFoe(F3, 0.8, K.binding(F3)),
          plain(FAR),
        ],
      }),
    ],
    captions: [
      "the hand, a quarter second, no target: the glow over the Monk's own hand, the elite sigil, and the adjacent ring, a soft gold ring running out to 40 u at the bar's end; every foe inside it has the binding drawing closed. The far foe has nothing.",
      "worn, 10.4 s: three bindings, one hex arc each, the Monk unhexed and unenchanted in the middle. Three red bodies with held hands round a blue one is the elite's picture, and at game zoom three white points on three hands.",
      "the snap, one of them: an ally's strike lands on the right foe and its binding parts; the other two hold. Each foe wears its own Amity, each ends alone, which is the game's shape (one status per foe) and reads as three fates.",
      "the case, bleeding: unlike Pacifism, any damage ends Amity, degeneration too. The left foe's drip and the binding snapping in the same frame, with no strike and no attacker; the frame that tells the two pacts apart.",
    ],
  });
}

// 12 Rebirth ----------------------------------------------------------------------------------------
{
  const rnd = prng(1200);
  rows.push({
    name: "Rebirth: 5 s cast, 10 energy, no recharge; a dead ally stands beside the Monk at 25% health and 0 energy, skills disabled 4.4 s, the Monk's energy gone",
    beats: [
      scene({
        actors: [
          monk(CASTER, D, rnd, 0.5),
          corpse(D, mark(K.vigil(D, 0.5, prng(1201)))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, D, rnd, 0.96),
          corpse(D, mark(K.vigil(D, 0.96, prng(1202)))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER, 0, 0.9), K.hollow(CASTER, 1)),
          rising(RISE, 0.7, rnd, 0.25),
          plain(FOE),
        ],
        air: K.corpseFading(D, C.friend, 0.7) + K.recall(D, RISE, 1, rnd),
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER, 0, 0.9), K.hollow(CASTER, 0.4)),
          ally(RISE, 0.25, disabledHand(RISE)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the vigil at 2.5 s: the party board's resurrection cast, motes falling from the sky onto the corpse across the panel and a pool gathering under it, the Monk's bar at half. Rebirth is a spell at range, so the motes fall from the sky, not from a palm.",
      "the vigil at 4.8 s, the longest in Protection and in the whole Monk set: the pool full, the motes thick. Anyone watching the corpse for five seconds saw it coming, and so did the foe beside it.",
      "the land: the corpse fades where it lay and the rise stands beside the Monk, a 10 u column with the body upright at 25%, the recall's motes arcing 1.6 r high from the one to the other. On the Monk, the party board's hollow at the heart: every point of energy spent.",
      "the case, a second on: the risen ally at a quarter bar with the hushed hand, skills disabled 4.4 s (the client's greyed bars); the hollow dimming on the Monk, whose bar is health and says nothing of the empty energy. No recharge: the hollow is the cost.",
    ],
  });
}

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "worn / the target", "the beat", "the end / the case"];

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
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, row.captions[bi]);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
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
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, cap);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

// ---- the extra rows ------------------------------------------------------------------

/** The kit: a wipe under the Monk's cast, the tiles, a bound foe, an ember under the spill, on one floor. */
const kitOn = () => {
  const rnd = prng(1300);
  return scene({
    actors: [
      monk(CASTER, ALLY, rnd, 1),
      ally(ALLY, 0.7, K.wipe(ALLY, 1, 0.55, rnd)),
      ally(ALLY2, 0.8, K.tiles(ALLY2, 2), K.conditions(ALLY2, 1, rnd, { ember: 0 })),
      hexedFoe(FOE, 0.8, K.binding(FOE)),
    ],
    air: K.spill(CASTER, 120, 0.7, 0.8),
  });
};

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(),
      "heavenly ground #e8dfc8: the hard case. The palm stroke's gold goes to the floor's value and the smudge, dark on pale, carries best of all; the binding's white point and the tiles' hearts hold, the spill is the faintest thing here, as on the party board.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "snow #7d8a8e: the grey motes of the wipe are closest to the floor here and are read against the body, not the ground, which is where they are. The ember and the binding's ring carry whole.",
      SNOW,
    ],
    [
      kitOn(),
      "wet sand #878472: the floor is nearly the stroke's hue; the white hearts do the work. The smudge's two greys separate from the sand by being colder. The spill thins and the tiles' deeper gold still reads inside the rim.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #3f6b3a: the dark floor, the easy case. Everything carries; the grey thread of a draw would be the one mark to check here, and it is on the stack row below.",
      TRAIN,
    ],
  ],
);

// Reads apart
{
  const rnd = prng(1400);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const F = /** @type {Pt[]} */ ([
    [40, 150],
    [80, 120],
    [120, 160],
    [160, 128],
  ]);
  const E = /** @type {Pt[]} */ ([
    [205, 90],
    [232, 130],
    [200, 170],
    [236, 196],
  ]);
  extraRow(
    rows.length + 1,
    "Reads apart: the burn and the wipe, the honor and the binding, the 4v4 at game zoom, the shatter and the gilding",
    [
      [
        scene({
          Z: 1.9,
          actors: [
            ally(trio[0], 0.8, mark(K19.smudgeLift(trio[0], 0.5, 0.6, rnd))),
            ally(trio[1], 0.8, K19.wipe(trio[1], 1, 0.55, rnd)),
            ally(trio[2], 0.8, K19.conditions(trio[2], 1, rnd, { ember: 0 })),
          ],
        }),
        "1.9x: Smite Condition's burn, the wipe, the ember still. A white flash eating the smudge from below against a soft stroke passing over it with grey motes off the top; and a smudge lit orange at the heart, which neither of the removals touches until it is theirs.",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            foe(trio[0], 0.8, K19.honorHand(trio[0], 1, 0, rnd)),
            hexedFoe(trio[1], 0.8, K19.binding(trio[1])),
            ally(trio[2], 0.8, K19.tiles(trio[2], 2), K19.patch(trio[2])),
          ],
        }),
        "1.9x: the statuses board's honor on a weapon hand, the binding on one, and the tiles beside Reverse Hex's patch. A lit disc throwing motes up against a ring round a hushed hand; and several deeper-gold squares inside the rim against one light square on it.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            wear(monkIdle(F[0]), K1.hollow(F[0], 0.6)),
            ally(F[1], 0.7, K1.wipe(F[1], 1, 0.55, rnd)),
            ally(F[2], 0.8, K1.tiles(F[2], 2)),
            ally(F[3], 0.3, disabledHand(F[3])),
            hexedFoe(E[0], 0.8, K1.binding(E[0])),
            plain(E[1]),
            foe(E[2], 0.7, K1.binding(E[2], 1, 0.6)),
            plain(E[3]),
          ],
          air: K1.spill(F[0], 120, 0.7, 0.8) + K1.draw(F[1], F[0], 0, 0.5, rnd),
        }),
        "the 4v4 at game zoom (1 px/u), HALL dark: a Monk with the hollow under an Extinguish wave, a wipe, the tiles, a risen ally at a quarter bar with the hushed hand; a bound foe and one whose binding snaps. At 14 px each is one bright mark.",
        HALL,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            hexed(trio[0], 0.8, mark(K19.hexLift(trio[0], 0.5, 0.6, rnd))),
            hexed(trio[1], 0.8, mark(K19.paneLift(trio[1], 1, 0.5, 0.85))),
            hexed(trio[2], 0.8, mark(K19.paneLift(trio[2], 1, 0.5, 0))),
          ],
        }),
        "1.9x: Smite Hex's shatter, the gilding, the pale lift. Violet shards and a white flash; a pane going up and turning gold with a white heart; a pane going up and simply thinning. Three ways a hex leaves a Monk's ally, each one shape.",
        STUDY,
      ],
    ],
  );
}

// The cases
{
  const rnd = prng(1500);
  const b = /** @type {Pt} */ ([125, 118]);
  const OFF = /** @type {Pt} */ ([-60, 150]); // the Monk off the left edge of the panel
  extraRow(
    rows.length + 2,
    "The cases: a body in trouble at 2.4x; the wipe on reduced motion; the draw with no caster in view; after the ends",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            hexed(
              b,
              0.4,
              mark(K2.paneLift(b, 2, 0, 0)),
              K2.conditions(b, 3, rnd, { ember: 1 }),
              K2.tiles(b, 1),
            ),
          ],
          air: limitRing(b, 2.4),
        }),
        "2.4x: two hexes, three conditions, one the ember, and one tile from an earlier Convert: the body Divert Hexes is for. Both shoulders full, the tile between them inside the rim, nothing past r+6, the bar at 40%. Every mark keeps its place when the others are there.",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkIdle(CASTER),
            ally(
              ALLY,
              0.85,
              mark(K.palmStroke(ALLY, 1)),
              K.heal(ALLY, 57, 0.9, rnd),
              num(ALLY, "+57", HOLY.light),
            ),
            plain(FOE),
          ],
        }),
        "reduced motion: the wipe as a still. The stroke stands at full over a shoulder already clear, no lift and no motes; the pour and the bloom stand at full for 0.6 s, no settle drifting. The smudge was there, then it is not; the stroke says why.",
        STUDY,
      ],
      [
        scene({
          actors: [ally(ALLY, 0.55), plain(FOE)],
          air: K.draw(ALLY, OFF, 2, 0.5, rnd),
        }),
        "no caster in view: Draw Conditions from a Monk off the left edge. The grey thread leaves the panel with the two smudges on it; the ally's shoulder is already clear. The thread is drawn to the Monk's true position, as the leash is, and clipped by nothing.",
        STUDY,
      ],
      [
        scene({
          actors: [monkIdle(CASTER), ally(ALLY, 0.85, K.heal(ALLY, 57, 1.7, rnd)), plain(FOE)],
        }),
        "after the ends: the body plain, both shoulders clear, the last settle of a cleanse heal drifting on the chest at 1.7 of its life and the pool nearly gone. No tile, no binding, no thread; a cleanse leaves nothing worn, which is its whole point.",
        STUDY,
      ],
    ],
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Holy (Monk Protection Prayers): signature study for Monk slice 4 of #5273, board C of three, the cleanses, the pacts and Rebirth, twelve skills",
    13,
  ) +
  text(
    LEFT,
    38,
    "Protection wipes where Smiting burns: the palm's soft stroke, the smudge lifts to grey motes, the heal pours by the ladder. A pact holds the weapon hand.",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (hearts, the binding's point) · light #ffe9b0 (palm stroke, binding ring) · gold #e8c060 (tiles, gilding) · mote #ffd978 (recall) · smudge #6e6a5c / #9a948a · ember #e0883a",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "palm stroke at r+1 u, 2.2 u wide, −22° to −83° off the top over the left shoulder · smudges 0.55 r out, 0.3 r apart along the shoulder · lift 0.35 r · grey motes 0.8 u, none past r+6",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "binding 0.32 r round the weapon hand (0.85 r out), 1.2 u, the hand hushed 0.17 r · tiles 1.7 u at r−1.5 from 25° right of the top · gilding 0.38 r · draw thread 0.8 u · recall arc 1.6 r high",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const { out, bytes } = render("5273-holy-cleanse-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
