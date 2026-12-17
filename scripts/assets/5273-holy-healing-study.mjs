// Holy, the Healing Prayers direct heals: the signature study for Monk
// slice 3 of #5273 (board A of three; B is the worn enchantments, C the
// party, area, signet and resurrection skills). Row 0 is what this board
// adds to the Holy family language of #5331 and the statuses board: the
// pour (light that is poured onto the chest, soft, against the ray that
// strikes the feet), the ladder (the pour's width is the heal's size),
// where the light goes (bloom at the heart, motes up the skin, a pool
// under the feet) and the two hands (the cast glow, the banked hand of a
// self-disable). Then thirteen heals, four beats each: the cast, the
// land, the settle, and the case that tells the skill apart (or its
// miss). Then the kit on the palest floors, the darkest floors with the
// close-up and a 4v4 at game zoom, and a row that proves the pour, the
// ray, the gaze and the glint read apart, with the reduced-motion stills.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19. Worn marks stay inside
// r+6; the pour, like the ray, is sky and may stand above the bar.
//
// Run: node scripts/assets/5273-holy-healing-study.mjs
// Writes docs/art/5273-holy-healing-study.png and prints its byte size.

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
import { holyMendVocab } from "./holy-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyMendVocab(S);
const K2 = holyMendVocab(2.4); // the close-ups

const {
  u,
  BODY,
  TAU,
  TRAIN,
  HALL,
  SNOW,
  WET_SAND,
  HEAVENLY,
  TONE,
  R,
  feet,
  holyRay,
  flashRing,
  castGlow,
  fallen,
} = K;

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
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Figure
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean }} Actor */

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
/** A hexed friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexedAlly = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd */
const monk = (b, t, rnd, k = 0.6, banked = 0) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );
/** The Monk after the cast, no glow. @param {Pt} b */
const monkIdle = (b, banked = 0) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.9 }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** A hit on a body: the renderer's generic strike, a white pin and a short ring. @param {Pt} b */
const hit = (b) => disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) + K.shockRing(b, 12, 0.5);

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const NEAR = /** @type {Pt} */ ([96, 140]); // adjacent to the caster: 38 u, for a touch
const FOE = /** @type {Pt} */ ([212, 98]);

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(100);
  const smiteFoe = /** @type {Pt} */ ([70, 140]);
  const healAlly = /** @type {Pt} */ ([180, 140]);
  const ladder = /** @type {Pt[]} */ ([
    [40, 150],
    [95, 150],
    [150, 150],
    [205, 150],
  ]);
  const close = /** @type {Pt} */ ([125, 130]);
  const handsA = /** @type {Pt} */ ([70, 128]);
  const handsB = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Holy, continued: the pour against the ray, the ladder, where the light goes, the two hands",
    beats: [
      scene({
        actors: [plain(smiteFoe), ally(healAlly, 0.5, K.heal(healAlly, 100, 0.9, rnd))],
        air: holyRay(feet(smiteFoe), 6, 60) + flashRing(feet(smiteFoe), 10),
      }),
      scene({
        Z: 1,
        actors: ladder.map((p, i) =>
          ally(
            p,
            0.4 + i * 0.1,
            holyMendVocab(1).heal(p, [70, 88, 104, 151][i], 0.95, prng(300 + i)),
          ),
        ),
      }),
      scene({
        Z: 1.9,
        actors: [ally(close, 0.6, K2.heal(close, 104, 1.1, prng(301)))],
        air: limitRing(close, 1.9),
      }),
      scene({
        Z: 1.9,
        actors: [
          { ...monk(handsA, [handsA[0] + 40, handsA[1]], prng(302), 0.5), over: "" },
          monkIdle(handsB, 0.8),
        ],
        air: holyMendVocab(1.9).castGlow(handsA, [handsA[0] + 40, handsA[1]], prng(302)),
      }),
    ],
    captions: [
      "the ray strikes (left): hard steps, a warm edge, it lands on the feet and rings the ground. The pour (right): soft bands, no edge, it lands on the chest and pools under the feet",
      "the ladder at 1 px/u: Orison 70, Whisper 88, Healing Light 104, Heal Other 151 are 7, 8.6, 10 and 14 u wide; only the width changes, so a bigger heal is a wider light at any zoom",
      "where it goes (1.9x): the bloom at the heart, gold motes rising along the skin (the renderer's heal-rise, in this family's colour), the pool under the feet; nothing worn past r+6",
      "the two hands (1.9x): the cast glow on the weapon hand (left) is every cast's start; the banked hand (right) is a Monk whose own skills a heal disabled, dark with a gold rim that thins",
    ],
  });
}

// 1 Orison of Healing ----------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Orison of Healing: the plain pour, 70, 1 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.35)] }),
      scene({
        actors: [monk(CASTER, ALLY, rnd, 1), ally(ALLY, 0.35, K.heal(ALLY, 70, 0.6, prng(111)))],
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.5, K.heal(ALLY, 70, 1.2, prng(111)))] }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.5, K.heal(ALLY, 70, 1.8, prng(111)))] }),
    ],
    captions: [
      "cast, 1 s: the Monk's hand glows toward the ally; the ally shows nothing yet. The cast bar is the foe's warning, as for every heal",
      "the land: a 7 u pour from the sky onto the ally's chest, soft, no edge; the pool forms under the feet as it comes down. 0.2 s",
      "the settle: the pour thins, the bloom opens at the heart, the first motes rise; the renderer's green +70 floats off the bar. 0.3 s",
      "the aftermath: pour and pool gone, the last motes at the shoulders. Whole heal 0.6 s on the target, nothing left on the ground. Every heal below varies this",
    ],
  });
}

// 2 Word of Healing ------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Word of Healing: the word spoken, 81, and 98 more under half health",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.7), ally(ALLY, 0.7)], air: K.word(CASTER, 0.7) }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.7, K.heal(ALLY, 81, 0.7, prng(121)))],
        air: K.word(CASTER, 1),
      }),
      scene({
        actors: [monk(CASTER, ALLY2, rnd, 1), ally(ALLY2, 0.3, K.heal(ALLY2, 179, 0.7, prng(122)))],
        air: K.word(CASTER, 1, true),
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY2, 0.62, K.heal(ALLY2, 179, 1.3, prng(122)))] }),
    ],
    captions: [
      "cast, 0.75 s: two soft arcs ripple from the Monk's mouth, the word being spoken; the hand glows as always",
      "the land on an ally above half health: an 8 u pour, the word's two arcs at full. Plain Orison with a voice",
      "under half health the word goes to three arcs with a white outer ring, and the pour is the ladder's top, 14 u: 179 is the biggest single heal on this board",
      "the settle: a wide bloom, twice the motes. The word is on the caster, the size on the target: a foe reads who said it and how much it was worth",
    ],
  });
}

// 3 Dwayna's Kiss --------------------------------------------------------------------
{
  const rnd = prng(103);
  const marks = /** @type {Pt[]} */ ([K.slot(ALLY), [ALLY[0] - R * 1.05, ALLY[1] + R * 0.2]]);
  rows.push({
    name: "Dwayna's Kiss: 56, and 35 more for each enchantment and hex the ally wears",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), hexedAlly(ALLY, 0.45, K.scourge(ALLY, "healing"))],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 1),
          { ...hexedAlly(ALLY, 0.45, K.scourge(ALLY, "healing")), enchanted: true },
        ],
        air: K.kiss(ALLY, marks, prng(131), 0.4),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          {
            ...hexedAlly(ALLY, 0.45, K.scourge(ALLY, "healing"), K.heal(ALLY, 126, 0.7, prng(132))),
            enchanted: true,
          },
        ],
        air: K.kiss(ALLY, marks, prng(131), 1),
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY2, 0.45, K.heal(ALLY2, 56, 0.7, prng(133)))] }),
    ],
    captions: [
      "cast, 1 s: the ally wears a Scourge brand (hexed, violet halo) and is enchanted (brass ring); the Monk's hand glows",
      "the kiss: each mark the ally wears lights white, the brand in its slot and a point on the brass ring, and sends three motes to the chest. The count is the bonus",
      "the land: the motes arrive and the pour comes down at the ladder's size for 56 + 2 × 35 = 126, 12 u. The marks stay: nothing is removed",
      "on a clean ally the kiss has nothing to light: a plain 7 u pour for 56, no motes but the settle. The lit marks are the whole difference",
    ],
  });
}

// 4 Heal Other -----------------------------------------------------------------------
{
  const rnd = prng(104);
  rows.push({
    name: "Heal Other: the big pour, 151, other ally only",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.75), ally(ALLY, 0.25)] }),
      scene({
        actors: [monk(CASTER, ALLY, rnd, 1), ally(ALLY, 0.25, K.heal(ALLY, 151, 0.6, prng(141)))],
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.6, K.heal(ALLY, 151, 1.2, prng(141)))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.heal(ALLY, 151, 0.9, prng(142))),
          ally(ALLY2, 0.6, K.heal(ALLY2, 70, 0.9, prng(143))),
        ],
      }),
    ],
    captions: [
      "cast, 0.75 s: the hand glows toward an ally at a quarter health; Heal Other cannot target the Monk, so the glow always points away",
      "the land: the ladder's top, a 14 u pour, twice Orison's width, and a pool to match",
      "the settle: the biggest bloom and ten motes; the +151 floats. At 10 energy this is the Monk's answer to a spike, and it looks like one",
      "beside an Orison on the next ally: 14 u against 7 u. The width is the only difference, and it is enough at game zoom (the crowd row proves it)",
    ],
  });
}

// 5 Cure Hex -------------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Cure Hex: the hex lifts, then 86 if one was lifted",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), hexedAlly(ALLY, 0.5, K.scourge(ALLY, "healing"))],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 1),
          ally(ALLY, 0.5, mark(K.hexLift(ALLY, 0.6, 0, prng(151)))),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.5,
            mark(K.hexLift(ALLY, 1.1, 1, prng(151))),
            K.heal(ALLY, 86, 0.7, prng(152)),
          ),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.5)], air: K.nothing(ALLY) }),
    ],
    captions: [
      "cast, 1 s: the ally wears a hex (the violet halo over the bar, a brand in the slot); the hand glows",
      "the lift: the hex's mark rises out of its slot as Smite Hex's does, the violet pane going up; the halo is already gone",
      "the pane shatters upward and the pour comes down through the shards, 8.6 u for 86. Removal first, heal second: the order is the skill",
      "the miss: no hex to lift, so nothing is healed. The sky brightens a touch over the ally and nothing comes down: 12 s of recharge spent on a clean target",
    ],
  });
}

// 6 Words of Comfort -----------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Words of Comfort: the shawl, 56, and 44 more on a conditioned ally",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.5)], air: K.word(CASTER, 0.6) }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.5, mark(K.shawl(ALLY, 1), K.pool(ALLY, 7)))],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY2,
            0.4,
            mark(K.shawl(ALLY2, 1, true), K.pool(ALLY2, 10)),
            mark(K.smudgeLift(ALLY2, 0, 0, prng(161))),
          ),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY2, 0.62, mark(K.shawl(ALLY2, 1.6, true)), K.heal(ALLY2, 100, 1.3, prng(162))),
        ],
      }),
    ],
    captions: [
      "cast, 1 s: words again, the arcs at the mouth, but these are spoken to the ally: the shawl that follows is theirs",
      "the land: no column. The light wraps the ally's shoulders as one soft arc, a shawl laid on, with the pool under the feet. 56",
      "on a conditioned ally (the grey smudge the statuses board gave conditions) a second, white arc lies inside the first: 56 + 44",
      "the settle: the shawl fades upward off the shoulders, the bloom and motes as for every heal. The condition stays: comfort, not cure",
    ],
  });
}

// 7 Healing Whisper ------------------------------------------------------------------
{
  const rnd = prng(107);
  const far = /** @type {Pt} */ ([215, 112]);
  rows.push({
    name: "Healing Whisper: a thread to the ear, 88, half range, 1 s recharge",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.5), plain(far, C.friend, 0.5)],
        air: K.reachRing(CASTER, 60, 0.4),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.5)],
        air: K.whisper(CASTER, ALLY, prng(171), 1),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.62, mark(K.bloom(ALLY, 1, 1, 5)), mark(K.settle(ALLY, 5, prng(172), 0.6))),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY2, rnd, 0.5),
          ally(ALLY, 0.62, mark(K.settle(ALLY, 4, prng(173), 1))),
          ally(ALLY2, 0.4),
        ],
        air: K.whisper(CASTER, ALLY2, prng(174), 0.5),
      }),
    ],
    captions: [
      "cast, 1 s: the reach ring is half a spell's range (the dashed ring is the study's; the game shows none); the far ally is out of it",
      "the whisper: no sky. Seven motes on a thread from the Monk's hand to the ally's ear, and a white point where they arrive. Quiet is the signature",
      "the settle: a 5 u bloom, the smallest on the board, five motes. 88 at 5 energy and no column: a foe sees the thread or misses it",
      "1 s recharge: the next whisper is already on its way to the second ally while the first's motes finish. Threads, not columns, so two in flight never read as a spike",
    ],
  });
}

// 8 Jamei's Gaze ---------------------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Jamei's Gaze: the light comes down at a slant from over the Monk's head, 151",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.75), ally(ALLY, 0.3)],
        air: K.gaze(CASTER, ALLY, 14, 0.2),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.3, mark("", K.pool(ALLY, 14)))],
        air: K.gaze(CASTER, ALLY, 14, 1),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.65,
            mark(K.bloom(ALLY, 1), K.pool(ALLY, 14, 0.5)),
            mark(K.settle(ALLY, 10, prng(181), 0.7)),
          ),
        ],
        air: K.gaze(CASTER, ALLY, 14, 1.6),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.65, K.heal(ALLY, 151, 0.9, prng(182))),
          ally(ALLY2, 0.5, mark("", K.pool(ALLY2, 14))),
        ],
        air: K.gaze(CASTER, ALLY2, 14, 1),
      }),
    ],
    captions: [
      "cast, 0.75 s: a bright point forms over the Monk's head, the eye of the gaze; the hand glows as always",
      "the land: the same 14 u light as Heal Other, but it comes down at a slant from the eye to the ally's chest, not from the sky overhead. The pool is the same",
      "the settle: the slant fades, the bloom and ten motes are Heal Other's. The eye goes last",
      "Heal Other (left) and Jamei's Gaze (right) on two allies: vertical against slanted. Same size, same cost, the only difference between the two 151s is where the light comes from",
    ],
  });
}

// 9 Glimmer of Light -----------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Glimmer of Light: a glint and gone, 94, 0.25 s cast, 1 s recharge",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.9), ally(ALLY, 0.4)] }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.4, mark(K.glint(ALLY, 1)))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.58,
            mark(K.glint(ALLY, 1.6)),
            mark(K.bloom(ALLY, 1, 0.6, 5)),
            mark(K.settle(ALLY, 4, prng(191), 0.5)),
          ),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY2, rnd, 0.9),
          ally(ALLY, 0.58, mark(K.settle(ALLY, 3, prng(192), 1))),
          ally(ALLY2, 0.4, mark(K.glint(ALLY2, 0.8))),
        ],
      }),
    ],
    captions: [
      "cast, 0.25 s: the glow is barely on the hand before it is over; the cast bar is nearly full the frame it appears",
      "the glint: a four-point star at the ally's chest, white heart, gold arms, 9 u. No pour, no pool: 94 health in one frame of light",
      "0.15 s later the star is fading, a small bloom and four motes are all that follow. A glimmer, not a pour",
      "1 s recharge: the Monk is already glinting the next ally. Two glints in two seconds is how this elite is played, and two stars read as two heals, never as one big one",
    ],
  });
}

// 10 Healing Light -------------------------------------------------------------------
{
  const rnd = prng(110);
  rows.push({
    name: "Healing Light: the pour, 104, and three motes back if the ally was enchanted",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.75), ench(ALLY, 0.4)] }),
      scene({
        actors: [monk(CASTER, ALLY, rnd, 1), ench(ALLY, 0.4, K.heal(ALLY, 104, 0.6, prng(201)))],
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.6, K.heal(ALLY, 104, 1.3, prng(201)))],
        air: K.returnMotes(ALLY, CASTER, prng(202), 0.7),
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY2, 0.6, K.heal(ALLY2, 104, 1.3, prng(203)))] }),
    ],
    captions: [
      "cast, 0.75 s: the ally wears an enchantment (the brass ring); the hand glows",
      "the land: a 10 u pour, the ladder's middle. Nothing says 'elite' on the target: the elite is in what comes back",
      "the settle, and the return: three motes leave the ally's chest on a thread back to the Monk's hand, the 3 energy. The Smiting board's energy thread, same motes, same count",
      "on an unenchanted ally: the same pour, no return. The thread is the whole tell, and it points at the Monk, which is what the foe wants to know",
    ],
  });
}

// 11 Ethereal Light ------------------------------------------------------------------
{
  const rnd = prng(111);
  rows.push({
    name: "Ethereal Light: a column with no body, 85, easily interrupted",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.45)] }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 1),
          ally(ALLY, 0.45, mark(K.etherealPour(ALLY, 8.5, prng(211), 0.8), K.pool(ALLY, 8.5, 0.6))),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(
            ALLY,
            0.6,
            mark(K.etherealPour(ALLY, 8.5, prng(211), 1.5)),
            K.heal(ALLY, 85, 1.3, prng(212)),
          ),
        ],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.5),
          ally(ALLY, 0.45, mark(K.dissolve(ALLY, 8.5, prng(213), 0.6))),
          plain(FOE),
        ],
        air: hit(CASTER),
      }),
    ],
    captions: [
      "cast, 1 s: the plain hand glow. The skill's weakness is in the rules, so its look has to carry it",
      "the land: the pour at a third of its light, with a wavering dashed outline either side and motes drifting inside it: a column you can see through",
      "the settle: the outline fades, the bloom and motes are Orison's. 85 for 5 energy when it gets through",
      "interrupted (the strikes board's snap on the Monk): the column never reaches the chest, it comes apart into motes drifting sideways and down. Nothing healed, no pool",
    ],
  });
}

// 12 Gift of Health ------------------------------------------------------------------
{
  const rnd = prng(112);
  const close = /** @type {Pt} */ ([125, 130]);
  rows.push({
    name: "Gift of Health: the light gathered in the hand first, 123, then the Monk's other heals disabled 6 s",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.75), ally(ALLY, 0.35)],
        air: K.bundle(CASTER, ALLY, prng(221), 1),
      }),
      scene({ actors: [monkIdle(CASTER), ally(ALLY, 0.35, K.heal(ALLY, 123, 0.6, prng(222)))] }),
      scene({ actors: [monkIdle(CASTER, 1), ally(ALLY, 0.62, K.heal(ALLY, 123, 1.3, prng(222)))] }),
      scene({
        Z: 1.9,
        actors: [monkIdle(close, 0.4)],
        air: limitRing(close, 1.9),
      }),
    ],
    captions: [
      "cast, 0.75 s: not the plain glow. The light gathers into a bright bundle on the Monk's palm, with its own motes: a gift being made before it is given",
      "the land: the bundle is gone from the hand and a 12 u pour is on the ally. Given",
      "the settle on the ally, and the price on the Monk: the banked hand, a dark disc with a gold rim where the cast glow was. Other Healing Prayers are disabled 6 s",
      "the banked hand at 1.9x with 2 s left: the rim has thinned. It sits in the weapon-hand place inside r+6, and it is the same mark for Light of Deliverance and Healing Burst (board C)",
    ],
  });
}

// 13 Healing Touch -------------------------------------------------------------------
{
  const rnd = prng(113);
  const far = /** @type {Pt} */ ([200, 110]);
  rows.push({
    name: "Healing Touch: palm to shoulder, 68 with the Divine Favor bonus doubled, touch range",
    beats: [
      scene({
        actors: [monk(CASTER, NEAR, rnd, 0.75), ally(NEAR, 0.4)],
        air: K.reachRing(CASTER, 40, 0.4),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(NEAR, 0.4, mark("", K.pool(NEAR, 7, 0.6)))],
        air: K.touch(CASTER, NEAR, prng(231), 1),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(NEAR, 0.6, mark(K.bloom(NEAR, 1, 1, 8)), mark(K.settle(NEAR, 8, prng(232), 0.7))),
        ],
        air: K.touch(CASTER, NEAR, prng(231), 1.6),
      }),
      scene({
        actors: [monk(CASTER, far, rnd, 0.3), plain(far, C.friend, 0.4)],
        air: K.reachRing(CASTER, 40, 0.4),
      }),
    ],
    captions: [
      "cast, 0.75 s: the ally is adjacent, inside touch range (the 40 u dashed ring is the study's). The hand glows toward them",
      "the touch: no sky, no thread. The light is born where the palm meets the shoulder, a flash between the two bodies with motes thrown off it",
      "the settle on the ally: the bloom is 8 u, a size up from Orison's for a 68, because the doubled Divine Favor is in it. The flash on the hand goes last",
      "out of reach: the cast bar starts and the Monk closes the distance; the skill fires only on contact. Until then there is nothing to draw but the walk",
    ],
  });
}

// ---- the extra rows ------------------------------------------------------------------

/** The kit on a floor: a 104 pour landing, an Orison settling, a glint, a banked hand. */
const kitOn = (/** @type {Rnd} */ rnd) => {
  const A = /** @type {Pt} */ ([70, 120]),
    B = /** @type {Pt} */ ([150, 150]),
    G = /** @type {Pt} */ ([205, 95]),
    M = /** @type {Pt} */ ([215, 175]);
  return scene({
    actors: [
      ally(A, 0.5, K.heal(A, 104, 0.8, rnd)),
      ally(B, 0.6, K.heal(B, 70, 1.3, rnd)),
      ally(G, 0.5, mark(K.glint(G, 1))),
      monkIdle(M, 0.7),
    ],
  });
};

/** The settle and the banked hand at 2.4x with the bands in. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([80, 128]),
    m = /** @type {Pt} */ ([185, 128]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { x: b[0], y: b[1], team: C.friend, health: 0.6, enchanted: true },
        K2.heal(b, 104, 1.2, prng(1201)),
      ),
      wear({ x: m[0], y: m[1], team: C.friend, health: 0.9 }, K2.bankedHand(m, 0.6)),
    ],
  });
};

/** A 4v4 at game zoom (1 px per unit): a Heal Other landing, an Orison settling, a glint, a whisper, and a smite ray on a foe for contrast. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const K1 = holyMendVocab(1);
  const Mk = /** @type {Pt} */ ([90, 250]),
    W1 = /** @type {Pt} */ ([150, 200]),
    A3 = /** @type {Pt} */ ([70, 170]),
    A4 = /** @type {Pt} */ ([130, 290]);
  const F1 = /** @type {Pt} */ ([205, 185]),
    F2 = /** @type {Pt} */ ([260, 240]),
    F3 = /** @type {Pt} */ ([300, 170]),
    F4 = /** @type {Pt} */ ([250, 310]);
  const inner = scene({
    actors: [
      { x: Mk[0], y: Mk[1], team: C.friend, cast: 0.8, over: K1.castGlow(Mk, W1, rnd) },
      ally(W1, 0.3, K1.heal(W1, 151, 0.7, rnd)),
      ally(A3, 0.6, K1.heal(A3, 70, 1.3, rnd)),
      ally(A4, 0.5, mark(K1.glint(A4, 1))),
      plain(F1),
      plain(F2),
      plain(F3),
      plain(F4),
    ],
    air: K1.holyRay(K1.feet(F2), 6, 60) + K1.flashRing(K1.feet(F2), 10),
  });
  return `<g transform="translate(${f(PW / 2 - 185 * Z)} ${f(PH / 2 - 240 * Z)}) scale(${f(Z)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "the land", "the settle", "the case / the miss"];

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

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(prng(2001)),
      "heavenly ground #e8dfc8: the pour has no edge by design, and here it is the floor's value; the white heart of the shaft, the bloom and the glint's star carry, the pool vanishes",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001)),
      "snow #7d8a8e: the grey-blue floor warms the gold; the pour reads at full, the pool is faint but there. The banked hand's dark disc holds on every floor",
      SNOW,
    ],
    [
      kitOn(prng(2001)),
      "wet sand #878472: the closest floor to the gold's own value; the pour's bands still step against it, the pool is the first to go",
      WET_SAND,
    ],
    [
      kitOn(prng(2001)),
      "Training Ground grass #353926: light on dark is this family's easy case; every band of the pour and the whole pool read",
      TRAIN,
    ],
  ],
);

extraRow(
  rows.length + 1,
  "The hall flagstone; the settle and the banked hand at 2.4x; a 4v4 at game zoom; the reduced-motion stills",
  [
    [kitOn(prng(2002)), "the hall flagstone #3a3834: the same as the grass", HALL],
    [
      stackClose(),
      "at 2.4x: a 104 settling on an enchanted ally (bloom at the heart, motes up the skin, the pool fading under the brass ring) and the banked hand with 3.6 s left; the bar at r+8 is clear",
      TRAIN,
    ],
    [
      crowd(prng(2004)),
      "a 4v4 at game zoom (1 px/unit): a Heal Other landing on the warrior, an Orison settling, a glint on the fourth, the Monk's hand lit, and a smite ray on a foe: soft against hard, at a glance",
      TRAIN,
    ],
    [
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ally(ALLY, 0.5, mark(K.pour(ALLY, 10, 1), K.pool(ALLY, 10)), mark(K.bloom(ALLY, 1))),
        ],
      }),
      "reduced motion: a heal is its land frame as a still, the full pour standing on the chest with the bloom and the pool, no motes and no fade; it stays for the heal's 0.6 s, then cuts",
      STUDY,
    ],
  ],
);

{
  const a1 = /** @type {Pt} */ ([48, 128]),
    a2 = /** @type {Pt} */ ([125, 128]),
    a3 = /** @type {Pt} */ ([202, 128]);
  const c1 = /** @type {Pt} */ ([50, 150]),
    t1 = /** @type {Pt} */ ([125, 115]),
    t2 = /** @type {Pt} */ ([205, 150]);
  extraRow(
    rows.length + 2,
    "Reads apart: the four lights at 2.4x, the two threads, the three mouths and hands, the hex board's brands beside the kiss",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ally(a1, 0.5, mark(K2.pour(a1, 8, 1, 1, 30), K2.pool(a1, 8))),
            ally(a2, 0.5, mark(K2.glint(a2, 1))),
            plain(a3),
          ],
          air: K2.holyRay(K2.feet(a3), 6, 36) + K2.flashRing(K2.feet(a3), 10),
        }),
        "at 2.4x: the pour (soft bands, chest), the glint (a star, chest) and the ray (hard steps, feet). Soft is help, a star is a fast help, edged is harm",
        STUDY,
      ],
      [
        scene({
          actors: [monkIdle(c1), ally(t1, 0.5), ench(t2, 0.6, K.heal(t2, 104, 1.3, prng(3001)))],
          air: K.whisper(c1, t1, prng(3002), 1) + K.returnMotes(t2, c1, prng(3003), 0.7),
        }),
        "the two threads: a whisper goes hand to ear, seven motes toward the ally; Healing Light's return goes chest to hand, three motes toward the Monk. Direction and count tell them apart",
        STUDY,
      ],
      [
        scene({
          actors: [monkIdle(c1), monkIdle(t1, 0.8), monkIdle(t2)],
          air:
            K.word(c1, 1, true) + K.word(t1, 1) + K.bundle(t2, [t2[0] + 40, t2[1]], prng(3004), 1),
        }),
        "the mouths and hands: Word of Healing's three arcs (left), Words of Comfort's two (middle, with a banked hand from an earlier Gift), Gift of Health's bundle on the palm (right)",
        STUDY,
      ],
      [
        scene({
          actors: [
            { ...hexedAlly(t1, 0.5, K.scourge(t1, "healing")), enchanted: true },
            hexedAlly(t2, 0.5, K.scourge(t2, "enchantment")),
          ],
          air: K.kiss(t1, [K.slot(t1), [t1[0] - R * 1.05, t1[1] + R * 0.2]], prng(3005), 0.6),
        }),
        "the kiss lights a brand white and takes motes from it; the statuses board's Scourge beside it (right) is the same brand unlit and still. The kiss adds to a mark, it never changes one",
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
    "Holy (Monk Healing Prayers) direct heals: signature study for Monk slice 3 of #5273, board A, 1.4 px/unit, Monk left, ally right (both friends)",
    13,
  ) +
  text(
    LEFT,
    38,
    "light poured onto the chest, not struck onto the feet: soft, edgeless, as wide as the heal is big; a bloom at the heart, motes up the skin, a pool under the feet",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 · light #ffe9b0 (the pour's bands, the shawl, the arcs) · gold #e8c060 (the banked hand's rim) · edge #a87a2a (the cast glow only; never on a pour) · mote #ffd978 · pool #f0d890",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "the ladder: pour width 7 u at 70 health, 14 u at 150 and over, straight between (Whisper 88 → 8.6, Light 104 → 10, Gift 123 → 11.6) · bloom 7 u (5 for a glint or a whisper, 8 for a touch) · pour 44 u tall",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u, half range 60 u · brass ring r+2.5..r+4, bar r+8..r+12, worn marks inside r+6, the pour is sky · a heal is 0.6 s on the target · no red, no blue, no shake, no ring on the ground",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const { out, bytes } = render("5273-holy-healing-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
