// Dark, the Blood Magic hexes and takes: the signature study for
// Necromancer slice 2 of #5273. Row 0 is what this board adds to the Dark
// family language of #5332: the Dark hex (a leech at the slot over a pool),
// the bite every taking hex answers with, the end that sinks, and the
// places a mark can sit. Then thirteen skills, four beats each: the cast as
// the mark forms, the mark worn (or the take), the bite or the trigger (or
// the arrival), and the end beat (or the aftermath). Then the kit on two
// pale floors and the Training Ground without and with the lit rim, the
// marks at 2.4x beside one another, a 4v4 at game zoom, the stack and the
// reduced-motion stills.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the violet hex halo over it, the cast bar at r+15..r+19.
// Nothing a mark draws goes past r+6.
//
// Run: node scripts/assets/5273-dark-statuses-study.mjs
// Writes docs/art/5273-dark-statuses-study.png and prints its byte size.

import {
  C,
  body,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { darkStatusVocab } from "./dark-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkStatusVocab(S);
const K2 = darkStatusVocab(2.4); // the close-ups
const K1 = darkStatusVocab(1); // game zoom
K.rimOn.value = true; // the study floor is dark: the lit rim is on
K2.rimOn.value = true;
K1.rimOn.value = true;

const { u, BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY, R, chest, hand, eyes, feet, fallen } =
  K;
const VIOLET = "#a77bff";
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
 * `elite` adds #5274's gold edge at r+5 (an elite status's first second).
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + fallen([x, y], o.team) + (o.over ?? "");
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
/** Over-body art as a mark. */
const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
/** Under-body art as a mark. */
const under = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: s, over: "" });
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** An enchanted friendly body at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const ench = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, enchanted: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/** The mouth: where Blood Drinker's thread ends, on the caster's face toward `t`. @param {Pt} c @param {Pt} t */
const mouth = (c, t) => {
  const e = eyes(c, t);
  return /** @type {Pt} */ ([e[0], e[1] + u(4)]);
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([150, 118]); // the hex's target
const ADJ = /** @type {Pt} */ ([192, 150]); // adjacent to the target: 38 u
const ALLY = /** @type {Pt} */ ([104, 92]); // a friend who attacks the target
const FOEALLY = /** @type {Pt} */ ([216, 88]); // the foe's own ally, whom it casts on

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const placesBody = /** @type {Pt} */ ([125, 120]);
  rows.push({
    name: "Dark, continued: the hex is a leech, the bite, the end that sinks, the places",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE))],
      }),
      scene({
        actors: [hexed(FOE, K.hex(FOE, { pulse: 1 }), over(K.bite(FOE, K.slot(FOE), rnd)))],
      }),
      scene({
        actors: [
          hexed(/** @type {Pt} */ ([100, 118]), K.sink([100, 118], 0.45)),
          hexed(/** @type {Pt} */ ([190, 118]), K.sink([190, 118], 0.9)),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            placesBody,
            K2.hex(placesBody),
            over(
              K2.siphon(placesBody, 0.3) +
                K2.collar(placesBody) +
                K2.furyRing(placesBody) +
                K2.boundHand(placesBody),
            ),
          ),
        ],
        air: limitRing(placesBody, 1.9),
      }),
    ],
    captions: [
      "the Dark hex is a leech: a smoke parasite on the right shoulder slot, a maroon bead in its head, its body down the flank, over a smoke pool. Holy's brand is a symbol, Dark's a thing attached",
      "the bite: every hex that takes answers the same way, the mark pulses once and three beads are drawn out of the chest into it; the shape says which hex. Nothing from the caster",
      "the end sinks: the leech loosens and slides down the flank into the pool, which spreads thin and goes (600 ms). Smoke never rises. Left at 0.45, right at 0.9",
      "the places (1.9x): slot (leech), chest to slot (siphon), neck (collar), chest (ring), off hand (binding), ground between pools (bond); nothing past the dashed r+6",
    ],
  });
}

// 1 Life Siphon -----------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Life Siphon",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), hexed(FOE, K.hex(FOE, { k: 0.4 }))],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.siphon(FOE, 0.15)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.95),
          hexed(FOE, K.hex(FOE, { k: 1.2 }), over(K.siphon(FOE, 0.7))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.95),
          hexed(FOE, K.sink(FOE, 0.6), over(K.siphon(FOE, 0.9, 1, 0.3))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): smoke gathers at the hand and curls down off it; the pool starts under the foe and the leech grows from the slot, 400 ms; the halo lands with the hex",
      "worn (12 to 22 s): the leech, and the siphon: three beads drawn along a short thread from the chest into the leech's head, one pass per 1.5 s. The foe is being drunk",
      "later: the pool is fuller and the beads keep coming; the caster's regeneration is the caster's own, nothing is drawn on it (it may be across the map)",
      "end beat (600 ms): the leech slides down into the pool, the last beads go with it, the pool thins. Reduced motion: the worn frame, beads still",
    ],
  });
}

// 2 Life Transfer (elite) --------------------------------------------------------------
{
  const rnd = prng(102);
  const big = { size: 1.3 };
  rows.push({
    name: "Life Transfer (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          { ...hexed(FOE, K.hex(FOE, { ...big, k: 0.4 })), elite: true },
          hexed(ADJ, K.hex(ADJ, { ...big, k: 0.4 })),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE, big), over(K.siphon(FOE, 0.2, 2))),
          hexed(ADJ, K.hex(ADJ, big), over(K.siphon(ADJ, 0.6, 2))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.98),
          hexed(FOE, K.hex(FOE, { ...big, k: 1.2 }), over(K.siphon(FOE, 0.75, 2))),
          hexed(ADJ, K.hex(ADJ, { ...big, k: 1.2 }), over(K.siphon(ADJ, 0.1, 2))),
          plain(FOEALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.98),
          hexed(FOE, K.sink(FOE, 0.6, big)),
          hexed(ADJ, K.sink(ADJ, 0.6, big)),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the same smoke; a leech grows on the target and on every adjacent foe at once, a third larger; the elite gold edge at r+5 for the first second",
      "worn (6 to 11 s): the big leech and a double siphon, two beads abreast, on each hexed body. Siphon drinks one; Transfer drinks the group, heavier",
      "later: the pools fuller, the siphons out of step with one another; the far foe was not adjacent and wears nothing",
      "end beat (600 ms): every leech slides down together. Reduced motion: the worn frame",
    ],
  });
}

// 3 Soul Leech (elite) ------------------------------------------------------------------
{
  const rnd = prng(103);
  const maw = { maw: true };
  rows.push({
    name: "Soul Leech (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          { ...hexed(FOE, K.hex(FOE, { ...maw, k: 0.4 })), elite: true },
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({ actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE, maw))] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(
              FOE,
              K.hex(FOE, { ...maw, pulse: 1 }),
              over(K.bite(FOE, K.slot(FOE), rnd, 0.7)),
            ),
            cast: 0.7,
            health: 0.65,
          },
          plain(FOEALLY),
        ],
      }),
      scene({ actors: [plain(CASTER, C.friend), hexed(FOE, K.sink(FOE, 0.6, maw))] }),
    ],
    captions: [
      "cast (1 s): the leech grows with teeth: three deep fangs on the head's lower edge and a pale glint between them",
      "worn (10 s): the mawed leech, mouth shut, nothing drawn. It waits for a spell",
      "bites: the foe casts (its cast bar) and the maw bites: the head pulses and three beads are drawn out of the chest into it, 300 ms, up to 67 life. Nothing is drawn on the caster",
      "end beat (600 ms): the leech slides down, teeth and all. Reduced motion: the worn frame; the bite is the pulse and the beads standing",
    ],
  });
}

// 4 Spoil Victor (elite) ---------------------------------------------------------------
{
  const rnd = prng(104);
  rows.push({
    name: "Spoil Victor (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          { ...hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.collar(FOE, 0, 0.4))), elite: true },
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.collar(FOE))),
          plain(ALLY, C.friend, 0.35),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE, { pulse: 0.6 }),
            over(K.collar(FOE, 1) + K.bite(FOE, [FOE[0], FOE[1] - R * 0.3], rnd, 0.5)),
          ),
          plain(ALLY, C.friend, 0.3),
        ],
        air: K.hit(ALLY),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.collar(FOE, 0, 0.35))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the leech grows and a smoke collar closes round the neck, 1.1 r wide, a maroon knot at its front",
      "worn (3 to 13 s): leech and collar. The ally at left has less health than the foe: that is the condition the collar watches",
      "bites: the foe strikes someone with less health and the collar tightens: a pulse at the knot, two beads squeezed down, three drawn from the chest. The victor loses the life",
      "end beat (600 ms): the collar loosens and fades with the leech. Reduced motion: the worn frame, the collar held tight for the bite",
    ],
  });
}

// 5 Mark of Fury -------------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Mark of Fury",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.5),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.furyRing(FOE, 0, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.furyRing(FOE))),
          plain(ALLY, C.friend),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.furyRing(FOE))),
          plain(ALLY, C.friend),
        ],
        air: K.hit(FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.sink(FOE, 0.5), over(K.furyRing(FOE, 0.6)))],
      }),
    ],
    captions: [
      "cast (0.75 s): the leech, and an open smoke ring on the chest, 4.5 u, a bead at its top: a target drawn on the foe",
      "worn (5 s): leech and ring, still. The mark is for the foe's attackers, not for the foe: it takes nothing itself",
      "an ally hits the foe: the renderer's own hit, the ring unchanged, the adrenaline is the attacker's own. No bite: the mark has no message, the hit is under the swing's id",
      "end beat (600 ms): the ring breaks into three arcs that fall as the leech slides down; the Cracked Armor cue takes the body from here. Reduced motion: the worn frame",
    ],
  });
}

// 6 Mark of Subversion ------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Mark of Subversion",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.4),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.boundHand(FOE, 0, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.boundHand(FOE))),
          plain(FOEALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(
              FOE,
              K.hex(FOE, { pulse: 0.5 }),
              over(K.boundHand(FOE, 1) + K.bite(FOE, K.offHand(FOE), rnd, 0.6)),
            ),
            cast: 0,
          },
          plain(FOEALLY, C.foe, 0.5),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.boundHand(FOE, 0, 0.3))),
        ],
      }),
    ],
    captions: [
      "cast (2 s): the leech, and three smoke loops wound round the foe's off hand, the casting hand, with a deep knot",
      "worn (6 s): leech and bound hand. The foe may still swing; the binding waits for a spell cast on its own ally (right)",
      "bites: the foe casts on its ally and the spell fails: the cast bar empties, the bound hand pulses dark and drops two beads, three more drawn from the chest into the knot",
      "end beat (600 ms): the loops slacken and fade as the leech slides down. Reduced motion: the worn frame; the bite is the pulse standing",
    ],
  });
}

// 7 Blood Bond ----------------------------------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Blood Bond",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          hexed(FOE, K.hex(FOE, { k: 0.4 })),
          hexed(ADJ, K.hex(ADJ, { k: 0.4 })),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        ground: K.bond([FOE, ADJ], rnd, 0.3),
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE)),
          hexed(ADJ, K.hex(ADJ)),
          plain(ALLY, C.friend, 0.6),
        ],
      }),
      scene({
        ground: K.bond([FOE, ADJ], rnd, 0.7) + K.gift(FOE, ALLY, rnd, 1),
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE)),
          hexed(ADJ, K.hex(ADJ)),
          plain(ALLY, C.friend, 0.65),
        ],
        air: K.hit(FOE),
      }),
      scene({
        ground: K.gift(FOE, ALLY, rnd, 0.8) + K.gift(FOE, CASTER, rnd, 0.6),
        actors: [
          plain(CASTER, C.friend, 0.9),
          { ...wear(plain(FOE), under(K.pool(FOE, 1.3, 0.5))), down: true, bar: false },
          hexed(ADJ, K.sink(ADJ, 0.5)),
          plain(ALLY, C.friend, 0.8),
        ],
      }),
    ],
    captions: [
      "cast (1 s): a leech grows on the target and on each adjacent foe",
      "worn (3 to 10 s): the leeches, and the bond: a low smoke tendril along the ground from pool to pool, a bead sliding along it. The ally at left is hurt",
      "an ally hits a bonded foe: a bead runs along the ground from the foe's pool to the ally's feet and a lit maroon pulse beats there, 250 ms: health gained. The bite in reverse",
      "a bonded foe dies: its pool empties along the ground toward every adjacent ally, healed for more; the other leech ends as hexes end. Reduced motion: beads still on the ground",
    ],
  });
}

// 8 Strip Enchantment ----------------------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Strip Enchantment",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), { ...plain(FOE), enchanted: true }],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({ actors: [plain(CASTER, C.friend), plain(FOE)], air: K.tear(FOE, 0.5, rnd) }),
      scene({
        actors: [plain(CASTER, C.friend, 0.9), plain(FOE, C.foe, 0.6)],
        air: K.tear(FOE, 1, rnd) + K.lifeThread(chest(FOE), hand(CASTER, FOE), rnd, { k: 0.75 }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE)],
        air: K.darkSmoke(hand(CASTER, FOE), 2, feet(CASTER)[1] + u(2), rnd, 1, true),
      }),
    ],
    captions: [
      "cast (1 s): the smoke at the hand; the foe wears its brass ring",
      "the tear (200 ms): the brass ring splits into two arcs that lift off the body, each wrapped in smoke, beads falling between them. Two enchantments, two arcs",
      "the take: the arcs dissolve downward and, because something was stripped, a life thread runs from the chest to the caster's hand and the pulse beats there",
      "the miss: nothing to strip. The smoke at the hand curls down and pools, no tear, no thread, 300 ms. A strip that found nothing always looks the same",
    ],
  });
}

// 9 Jaundiced Gaze ---------------------------------------------------------------------------
{
  const rnd = prng(109);
  const e = eyes(CASTER, FOE);
  rows.push({
    name: "Jaundiced Gaze",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), { ...plain(FOE), enchanted: true }],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE)],
        air: K.gazeBeam(e, chest(FOE)) + K.jaundice(FOE, e, 0.2),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE)],
        air: K.gazeBeam(e, chest(FOE), 2.2, 0.5) + K.jaundice(FOE, e, 0.85),
      }),
      scene({ actors: [ench(CASTER, over(K.jaundiceMark(CASTER))), plain(FOE)] }),
    ],
    captions: [
      "cast (1 s): the smoke at the hand; the foe wears its brass ring",
      "the gaze: the 2.2 u beam from the eyes to the chest (#5332's), and the ring is pulled off the body onto the beam, brass still, 150 ms",
      "the lift: the ring slides down the beam toward the eyes, shrinking and going green as it comes. Green is the family's sickness, Lifebane's and Wallow's",
      "worn (1 to 16 s, the caster): a green bead on the casting hand, two green wisps off it, and the caster's brass ring: the next enchantment comes cheaper. The only green on a friend",
    ],
  });
}

// 10 Vampiric Spirit (elite) ----------------------------------------------------------------
{
  const rnd = prng(110);
  const h = hand(CASTER, FOE);
  rows.push({
    name: "Vampiric Spirit (elite)",
    elite: true,
    beats: [
      scene({
        actors: [{ ...casting(CASTER, C.friend, 0.8), elite: true }, plain(FOE)],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.7), plain(FOE, C.foe, 0.6)],
        air: K.lifeThread(chest(FOE), h, rnd, { k: 0.65 }),
      }),
      scene({
        actors: [ench(CASTER, over(K.spiritBeads(CASTER, 0.05, 0.6))), plain(FOE, C.foe, 0.55)],
        air: K.lifeThread(chest(FOE), h, rnd, { k: 1, a: 0.5 }) + K.darkPulse(h, 7),
      }),
      scene({ actors: [ench(CASTER, over(K.spiritBeads(CASTER, 0.4))), plain(FOE, C.foe, 0.55)] }),
    ],
    captions: [
      "cast (1 s): the smoke at the hand; the elite gold edge at r+5 on the caster, since the enchantment lands on the caster",
      "the take: a life thread from the foe's chest to the hand, #5332's, droplets bunched at the body: 15 to 51 life",
      "arrival: the pulse beats at the hand and three of the beads do not vanish: they fall into a flat orbit round the caster's chest as the brass ring appears",
      "worn (10 s, the caster): three maroon beads on a flat orbit round the chest, each trailing a wisp, one lap per 3 s: the regeneration. At the end they sink into the chest",
    ],
  });
}

// 11 Blood Drinker ------------------------------------------------------------------------------
{
  const rnd = prng(111);
  const m = mouth(CASTER, FOE);
  rows.push({
    name: "Blood Drinker",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.5), plain(FOE)],
        air:
          K.castSmoke(CASTER, FOE, rnd) +
          K.darkSmoke(hand(CASTER, FOE), 2, feet(CASTER)[1] + u(2), rnd, 0.8, true, 0.7),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.95), plain(FOE, C.foe, 0.6)],
        air: K.lifeThread(chest(FOE), m, rnd, { k: 0.6 }),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 1), plain(FOE, C.foe, 0.55)],
        air: K.lifeThread(chest(FOE), m, rnd, { k: 1, a: 0.6 }) + K.darkPulse(m, 6),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 1), over(K.bleedCue(CASTER, rnd))),
          plain(FOE, C.foe, 0.55),
        ],
      }),
    ],
    captions: [
      "cast (2 s): the longest Blood cast, so the smoke at the hand is heavier and pools before the spell lands",
      "the take: the thread runs not to the hand but to the mouth, the face's lower edge toward the foe: a drinker, 20 to 56 life",
      "arrival: the pulse beats at the mouth and the thread goes",
      "aftermath: the caster was above 90% health, so it bleeds: the Bleeding cue's drops off its bottom edge for 6 s. The one Blood take whose cost comes after, not before",
    ],
  });
}

// 12 Oppressive Gaze -----------------------------------------------------------------------------
{
  const rnd = prng(112);
  const e = eyes(CASTER, FOE);
  rows.push({
    name: "Oppressive Gaze",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          wear(plain(FOE), over(K.bleedCue(FOE, rnd))),
          plain(ADJ),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), wear(plain(FOE), over(K.bleedCue(FOE, rnd))), plain(ADJ)],
        air: K.gazeBeam(e, chest(FOE)) + K.press(FOE, 0.35, rnd) + K.press(ADJ, 0.25, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(plain(FOE, C.foe, 0.65), over(K.bleedCue(FOE, rnd))),
          plain(ADJ, C.foe, 0.65),
        ],
        air:
          K.gazeBeam(e, chest(FOE), 2.2, 0.4) +
          K.press(FOE, 1, rnd) +
          K.press(ADJ, 1, rnd) +
          K.burst(chest(FOE), 7, rnd, 0.7) +
          K.burst(chest(ADJ), 7, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            plain(FOE, C.foe, 0.6),
            over(K.bleedCue(FOE, rnd) + K.poisonCue(FOE)),
            under(K.smokePool(feet(FOE), 7, 0.5, true)),
          ),
          wear(plain(ADJ, C.foe, 0.65), under(K.smokePool(feet(ADJ), 7, 0.5, true))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke at the hand. The target already bleeds (the condition cue's drops); the adjacent foe is clean",
      "the gaze: the beam to the target's chest, and a smoke slab forms over the target and over each adjacent foe, coming down",
      "the press: the slabs land on the shoulders and squirt smoke down the flanks; a small violet-black burst at each chest, 10 to 26 shadow damage. Not a maw, not a thread: a weight",
      "aftermath: the slabs pool at the feet. The foe that was conditioned now also carries Poison and Weakness, the cues' job (bubbles up the flanks); the clean foe took only the damage",
    ],
  });
}

// 13 Barbed Signet -------------------------------------------------------------------------------
{
  const rnd = prng(113);
  const h = hand(CASTER, FOE);
  rows.push({
    name: "Barbed Signet",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), plain(FOE), plain(ADJ)],
        air: K.darkPalm(CASTER, 0.8) + K.sacrifice(h, 5, rnd, 1),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.72), plain(FOE), plain(ADJ)],
        air: K.barbs(FOE, rnd, 0.55, h) + K.barbs(ADJ, rnd, 0.45, h, 2),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.72),
          wear(plain(FOE), over(K.barbs(FOE, rnd, 1))),
          wear(plain(ADJ), over(K.barbs(ADJ, rnd, 1, undefined, 2))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.72),
          wear(
            plain(FOE),
            over(
              K.bleedCue(FOE, rnd) +
                K.darkSmoke(K.at(FOE, -0.6, 0.9), 1, feet(FOE)[1] + u(2), rnd, 0.6, true, 0.6),
            ),
          ),
          wear(plain(ADJ), over(K.bleedCue(ADJ, rnd))),
        ],
      }),
    ],
    captions: [
      "the signet (1 s): no cast smoke, a signet is not a spell: the dark palm and the sacrifice, five of the caster's own droplets falling from the hand (8% of its health)",
      "the barbs fly: deep violet-black hooked spikes streak from the hand to the target and to each adjacent foe, arcing low, 250 ms",
      "stuck: three barbs in the target's flanks and two in the adjacent foe's, each with a lit back so it reads on the body, a drip from each wound",
      "aftermath: the barbs dissolve to smoke curling down off the wounds, 400 ms, and the Bleeding cue carries on 3 to 13 s. Not Wallow's stake: small, several, in the flanks",
    ],
  });
}

// ---- the extra rows ------------------------------------------------------------------

/** The kit on one floor: a collared leech, a bonded pair, a caster with spirit beads, a barbed foe. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const A = /** @type {Pt} */ ([62, 96]),
    B = /** @type {Pt} */ ([150, 150]),
    B2 = /** @type {Pt} */ ([205, 118]),
    Cc = /** @type {Pt} */ ([112, 62]);
  const s = scene({
    ground: K.bond([B, B2], rnd, 0.4),
    actors: [
      hexed(A, K.hex(A), over(K.collar(A) + K.siphon(A, 0.3))),
      hexed(B, K.hex(B)),
      hexed(B2, K.hex(B2, { maw: true })),
      ench(Cc, over(K.spiritBeads(Cc, 0.2))),
      wear(plain(/** @type {Pt} */ ([218, 190])), over(K.barbs([218, 190], rnd, 1))),
    ],
  });
  K.rimOn.value = was;
  return s;
};

/** The stack: Life Siphon, Spoil Victor and Mark of Fury on one body at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [hexed(b, K2.hex(b), over(K2.siphon(b, 0.3) + K2.collar(b) + K2.furyRing(b)))],
  });
};

/** A 4v4 at game zoom, 1 px per unit. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const f1 = P(70, 120),
    f2 = P(100, 150),
    f3 = P(60, 170),
    f4 = P(110, 100),
    e1 = P(200, 110),
    e2 = P(235, 140),
    e3 = P(260, 100),
    e4 = P(215, 175);
  const inner = scene({
    Z: 1,
    ground: K1.bond([e1, e2], rnd, 0.5),
    actors: [
      plain(f1, C.friend),
      ench(f2, over(K1.spiritBeads(f2, 0.3))),
      plain(f3, C.friend),
      ench(f4, over(K1.jaundiceMark(f4))),
      hexed(e1, K1.hex(e1)),
      hexed(e2, K1.hex(e2), over(K1.collar(e2))),
      hexed(e3, K1.hex(e3, { maw: true, pulse: 1 }), over(K1.bite(e3, K1.slot(e3), rnd))),
      wear(plain(e4), over(K1.barbs(e4, rnd, 1))),
    ],
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-165)} ${f(-138)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the mark forms",
  "worn / the take",
  "the bite / the trigger / arrival",
  "end beat / aftermath / the miss",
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

extraRow(
  rows.length,
  "Floors: the kit on the two pale floors, and on Training Ground grass without and with the lit rim",
  [
    [
      kitOn(prng(201), false),
      `heavenly ground ${HEAVENLY.fill}, no rim: violet-black on the palest floor is the easy case; smoke, beads and barbs all read, the pools darkest of all`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202), false),
      `wet sand ${WET_SAND.fill}, no rim: the same; the green bead and the brass ring hold their own`,
      WET_SAND,
    ],
    [
      kitOn(prng(203), false),
      `Training Ground grass ${TRAIN.fill} without the rim: the leeches and the bond sink into the floor and the barbs go; only the beads, the lit on-body marks and the halos hold`,
      TRAIN,
    ],
    [
      kitOn(prng(204), true),
      `the same with the rim ${DARK.rim} (#5289's rule, on every dark floor): a pale stroke along each ground shape's upper left; the leech, the pool, the bond and the barbs come back`,
      TRAIN,
    ],
  ],
);

{
  const rnd = prng(301);
  const t1 = /** @type {Pt} */ ([48, 125]),
    t2 = /** @type {Pt} */ ([125, 125]),
    t3 = /** @type {Pt} */ ([202, 125]);
  const triple = (/** @type {(b: Pt, i: number) => Actor} */ make) =>
    scene({ Z: 2.4, actors: [make(t1, 0), make(t2, 1), make(t3, 2)] });
  const trioA = triple((b, i) =>
    hexed(
      b,
      K2.hex(b, { maw: i === 1 }),
      over(i === 2 ? K2.collar(b) : i === 0 ? K2.siphon(b, 0.3) : ""),
    ),
  );
  const b1 = /** @type {Pt} */ ([48, 125]),
    b2 = /** @type {Pt} */ ([118, 125]),
    b3 = /** @type {Pt} */ ([205, 125]);
  const trioB = scene({
    Z: 2.4,
    ground: K2.bond([b2, b3], rnd, 0.4),
    actors: [
      hexed(b1, K2.hex(b1), over(K2.furyRing(b1))),
      hexed(b2, K2.hex(b2), over(K2.boundHand(b2))),
      hexed(b3, K2.hex(b3)),
    ],
  });
  const trioC = triple((b, i) =>
    i === 0
      ? ench(b, over(K2.spiritBeads(b, 0.25)))
      : i === 1
        ? ench(b, over(K2.jaundiceMark(b)))
        : wear(plain(b, C.friend), over(K2.bleedCue(b, rnd))),
  );
  extraRow(
    rows.length + 1,
    "Reads apart at 2.4x: the seven hexes by their second mark, the friend's marks, and a 4v4 at game zoom",
    [
      [
        trioA,
        "left to right: the siphon is Life Siphon (Transfer's leech is a third larger, two beads abreast), the maw is Soul Leech, the collar is Spoil Victor; one leech, three second marks",
        STUDY,
      ],
      [
        trioB,
        "the chest ring is Mark of Fury, the bound off hand is Mark of Subversion, the bond on the ground between two leeches is Blood Bond; the six second marks sit at six heights",
        STUDY,
      ],
      [
        trioC,
        "on a friend: Vampiric Spirit's three beads on their orbit, Jaundiced Gaze's green bead at the hand, and (right) the Bleeding cue's drops for contrast: beads orbit, drops fall",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): two leeches bonded, a collar, a maw biting, barbs, spirit beads and a green hand on the friends; pools and halos find the hexed from afar",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([125, 125]);
  const still1 = scene({
    Z: 2.4,
    actors: [
      {
        ...hexed(b, K2.hex(b, { maw: true, pulse: 1 }), over(K2.bite(b, K2.slot(b), rnd, 0.7))),
        cast: 0.7,
      },
    ],
  });
  const c = /** @type {Pt} */ ([58, 140]),
    t = /** @type {Pt} */ ([170, 110]);
  const still2 = scene({
    actors: [plain(c, C.friend), plain(t)],
    air: K.tear(t, 0.6, rnd) + K.lifeThread(chest(t), hand(c, t), rnd, { k: 0.5 }),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still3 = scene({
    Z: 2.4,
    actors: [hexed(s1, K2.sink(s1, 0.5)), hexed(s2, K2.sink(s2, 0.4), over(K2.furyRing(s2, 0.5)))],
  });
  extraRow(
    rows.length + 2,
    "The stack at 2.4x, and reduced motion: the bite, the take and the end as stills",
    [
      [
        stackClose(),
        "three hexes on one body: Life Siphon (chest to slot), Spoil Victor (neck) and Mark of Fury (chest); one leech and one pool serve all three, the bar at r+8 is clear",
        STUDY,
      ],
      [
        still1,
        "reduced motion, the bite: Soul Leech's pulse and the three beads standing between chest and maw for 300 ms, no travel",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the take: Strip Enchantment's arcs held off the body and the thread standing with its droplets in place, then all of it fades",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the end: the leech half slid and the pool half gone, as one fading frame; Mark of Fury's arcs held where they broke",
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
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Necromancer Blood Magic) hexes and takes: signature study for Necromancer slice 2 of #5273, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  text(
    LEFT,
    38,
    "taking, worn: a leech on the hexed, a pool under it, a second mark that names the hex; every bite draws beads out of the chest, and every end sinks",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (dark floors only) · maroon ${DARK.maroon} / ${DARK.maroonDeep} / ${DARK.maroonLit} · green ${DARK.green} / ${DARK.greenDeep} (Jaundiced Gaze, Poison) · pulse ${DARK.pulse}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · brass is the renderer's enchantment ring, torn by Strip Enchantment and pulled green by Jaundiced Gaze · red and blue are the body rings only",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u · hex halo over the bar, bar r+8..r+12, nothing past r+6 · the bite 300 ms, the end 600 ms · nothing drawn from a hex's caster, ever",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
