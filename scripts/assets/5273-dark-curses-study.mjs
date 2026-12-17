// Dark, the Curses that punish attacking: the signature study for
// Necromancer slice 3 (board A) of #5273. Row 0 is what this board adds to
// the Dark language of #5332 and the Blood hex of slice 2: a curse waits on
// the limb of the deed it punishes, and answers with the snap (inward) where
// Blood's bite drew out. Then twelve skills, four beats each: the cast as
// the mark forms, the mark worn, the trigger (or the deed it slows), and the
// end beat or the aftermath. Then the kit on two pale floors and the
// Training Ground without and with the lit rim, every mark at 1.9x, a 4v4 at
// game zoom, the stack, the snap next to the bite, reduced motion and the
// no-caster case.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the violet hex halo over it, the cast bar at r+15..r+19.
// Nothing a mark draws goes past r+6. The study's foes face left, so the
// striking hand is the left hand and the shield hand the right.
//
// Run: node scripts/assets/5273-dark-curses-study.mjs
// Writes docs/art/5273-dark-curses-study.png and prints its byte size.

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
import { darkCurseVocab } from "./dark-curse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkCurseVocab(S);
const K19 = darkCurseVocab(1.9); // the places and the close-ups
const K2 = darkCurseVocab(2.4); // the stack
const K1 = darkCurseVocab(1); // game zoom
K.rimOn.value = true; // the study floor is dark: the lit rim is on
K19.rimOn.value = true;
K2.rimOn.value = true;
K1.rimOn.value = true;

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY, R } = K;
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
  if (o.down) return (o.under ?? "") + K.fallen([x, y], o.team) + (o.over ?? "");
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
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A hexed foe that is also enchanted (wears the brass ring). @param {Pt} b @param {Mark[]} marks */
const hexedEnch = (b, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, hexed: true, enchanted: true }, ...marks);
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
/** A hollow white ring where a swing went: the miss, which the renderer does not get told about. @param {Pt} p */
const missRing = (p, a = 0.6) =>
  `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(5 * S)}" fill="none" stroke="#ffffff" stroke-width="${f(0.9 * S)}" stroke-opacity="${f(a)}" stroke-dasharray="2 2"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([150, 118]); // the curse's target, facing left
const ADJ = /** @type {Pt} */ ([192, 150]); // adjacent to the target: 38 u
const ALLY = /** @type {Pt} */ ([104, 92]); // a friend who attacks the target
const FOEALLY = /** @type {Pt} */ ([216, 88]); // the foe's own ally, adjacent on the other side

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const L = /** @type {Pt} */ ([78, 122]);
  const Rr = /** @type {Pt} */ ([178, 122]);
  const pb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Dark, continued: a curse waits on the limb of the deed, and answers with the snap",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.hook(FOE)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.hook(FOE, 1, 1) + K.snap(FOE, K.strikeHand(FOE), 0.5))),
        ],
        air: missRing([FOE[0] - R * 1.9, FOE[1] - R * 0.1]),
      }),
      scene({
        actors: [
          hexed(L, K.hex(L, { pulse: 1 }), over(K.bite(L, K.slot(L), rnd))),
          hexed(Rr, K.hex(Rr), over(K.hook(Rr, 1, 1) + K.snap(Rr, K.strikeHand(Rr), 0.5))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            pb,
            K19.hex(pb),
            over(
              K19.hook(pb) + K19.spirit(pb) + K19.sigil(pb) + K19.rigor(pb) + K19.barbs(pb, rnd, 1),
            ),
          ),
        ],
        air: limitRing(pb, 1.9),
      }),
    ],
    captions: [
      "a curse waits: the leech at the slot says Dark hex, as on every Blood hex; the curse's own mark sits on the limb of the deed it punishes. Here Price of Failure's hook over the striking hand (the hand toward the body's facing)",
      "the snap: when the deed is done the mark flashes lit, three deep cracks drive from it into the body and a dark pulse runs inside the rim, 300 ms. The swing that missed is the dashed ring; the renderer never sees it, only the damage",
      "bite against snap: Blood (left) draws beads out of the chest into the leech, the hex takes. Curses (right) strike inward, the deed turned on its doer. Both stay on the hexed body; nothing is drawn from the caster, ever",
      "the places (1.9x): slot (leech), striking hand (the attack curses), other shoulder (the spirit), chest (the sigil), shield hand (rigor, the pane), rim (barbs). Nothing past the dashed r+6",
    ],
  });
}

// 1 Faintheartedness ------------------------------------------------------------------
{
  const rnd = prng(101);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Faintheartedness",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.weight(FOE, 0.4, 0.2))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.weight(FOE, 1, 1)))],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.weight(cb, 1, 1)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.weight(FOE, 0.5, 0.6, 0.45))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): smoke gathers at the hand and curls down off it; the pool starts under the foe, the leech grows from the slot, and a lump of smoke swells under the striking hand, 400 ms. The halo lands with the hex",
      "worn (4 to 15 s): the weight: a smoke lump on a short cord drags the striking hand to the hip. The slow swing is the weight's doing; the degeneration pips are the renderer's. No trigger, no message, the mark only",
      "1.9x: the cord is lit along its top, the lump lit along its upper edge, deep below. The hand itself greys to a lit smoke disc. Everything hangs; nothing of it rises",
      "end beat (600 ms): the leech slides down into the pool, the weight drops off the hand and goes with it, the hand comes back up as it fades. Reduced motion: the worn frame",
    ],
  });
}

// 2 Shadow of Fear ---------------------------------------------------------------------
{
  const rnd = prng(102);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Shadow of Fear",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.shadowHand(FOE, 0.3))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.shadowHand(ADJ, 0.1))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd) + K.darkSmoke([171, 134], 3, 160, rnd, 0.6, true, 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.shadowHand(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.shadowHand(ADJ))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.shadowHand(cb)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.5), over(K.shadowHand(FOE, 0.2, 0.5))),
          hexed(ADJ, K.sink(ADJ, 0.5), over(K.shadowHand(ADJ, 0.2, 0.5))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target and spills to every adjacent foe (its own hit each, the catalog's adjacent reach); each gets a pool, a leech and a shadow hand descending on the striking hand",
      "worn (5 to 25 s): the shadow hand: four deep fingers closed over the striking hand from above, a smoke palm behind. Something else is holding the weapon arm. Slow swing, no trigger, no message",
      "1.9x: palm lit on its upper edge, fingers deep with a lit root and a lit tip where they close. Reads apart from the weight (hangs below) and the hook (one barb, above)",
      "end beat (600 ms): on each body its own end, as the hex leaves it: the fingers loosen and lift, the leech sinks, the pool thins. Reduced motion: the worn frame",
    ],
  });
}

// 3 Meekness -----------------------------------------------------------------------------
{
  const rnd = prng(103);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Meekness",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.8), K.price(CASTER, 3, rnd, 0.9)),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.tether(FOE, 0.4, 0.2))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.65),
          hexed(FOE, K.hex(FOE), over(K.tether(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.tether(ADJ))),
          hexed(FOEALLY, K.hex(FOEALLY), over(K.tether(FOEALLY))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.tether(cb)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.65),
          hexed(FOE, K.sink(FOE, 0.6), over(K.tether(FOE, 0.4, 0.9, 0.5))),
          hexed(ADJ, K.sink(ADJ, 0.6), over(K.tether(ADJ, 0.4, 0.9, 0.5))),
          hexed(FOEALLY, K.sink(FOEALLY, 0.6), over(K.tether(FOEALLY, 0.4, 0.9, 0.5))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the price first, board B's rule: three droplets fall from the casting hand (17% of max Health), then the smoke goes out. On the target the stake drives in before the body, 400 ms",
      "worn (5 to 25 s): the tether: a sagging smoke cord from the striking hand down to a stake in the ground before the body. Every foe in the area wears its own (one hit each). The hand cannot be raised: the slow swing",
      "1.9x: the stake is a deep wedge lit along one side on a small ground disc (rim only on dark floors); the cord is deep under smoke, lit along its upper half near the hand",
      "end beat (600 ms): the stake comes loose and sinks, the cord slackens and goes down with the leech, the pool thins. Reduced motion: the worn frame",
    ],
  });
}

// 4 Reckless Haste ----------------------------------------------------------------------
{
  const rnd = prng(104);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Reckless Haste",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.smear(FOE, 0.1, 0.5))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.smear(ADJ, 0.1, 0.3))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.smear(FOE, 0.3))),
          hexed(ADJ, K.hex(ADJ), over(K.smear(ADJ, 0.7))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.smear(FOE, 0.9))),
          hexed(ADJ, K.hex(ADJ), over(K.smear(ADJ, 0.2))),
        ],
        air:
          missRing([CASTER[0] + R * 1.6, CASTER[1] - R * 0.5]) +
          missRing([CASTER[0] + R * 1.3, CASTER[1] + R * 0.9], 0.4),
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.smear(cb, 0.4)))],
        air: limitRing(cb, 1.9),
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target and its adjacent foes; on each the pool, the leech, and the striking hand already blurring, 400 ms",
      "worn (6 to 10 s): the smear: three pale ghosts of the striking hand trail it along a short arc, forward and up, each with a deep core, cycling once per 0.8 s. Fast, and not where it means to be. Pale is energy's colour and the spirit's; here it is speed",
      "the misses: half the swings go wide. The renderer is told nothing of a miss (no message), so the dashed rings are the study's; in game the smear alone carries it. No trigger beat",
      "1.9x: ghosts at 0.42, 0.32, 0.22 alpha, deep cores fading with them, a lit arc behind. End beat: the ghosts catch up with the hand and go, the leech sinks (600 ms). Reduced motion: the worn frame, ghosts still",
    ],
  });
}

// 5 Price of Failure ---------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Price of Failure",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.hook(FOE, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.hook(FOE)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.hook(FOE, 1, 1) + K.snap(FOE, K.strikeHand(FOE), 0.45))),
        ],
        air: missRing([FOE[0] - R * 1.9, FOE[1] - R * 0.1]),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE, { k: 1.15 }),
            over(
              K.hook(FOE, 1, 0.2) +
                K.snap(FOE, K.strikeHand(FOE), 1, 0.5) +
                K.settle(FOE, rnd, 0.6),
            ),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech, and the hook lowering from the forearm over the striking hand, 400 ms",
      "worn (30 s): the hook: a J of smoke hanging above the striking hand, its one barb pointing down at the hand, waiting. A quarter of the swings will miss; the hook says what that costs",
      "the snap (300 ms): the swing goes wide (the dashed ring, which the renderer never sees) and the hook shuts on the hand: lit flash, three cracks into the body, the dark pulse inside the rim. 37 damage, the number is the renderer's",
      "aftermath: the hook opens again over the hand, the cracks fade, the pool is a little fuller and a curl of smoke settles on it. Thirty seconds of this. End: the hook and the leech sink together",
    ],
  });
}

// 6 Insidious Parasite ---------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Insidious Parasite",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.handLeech(FOE, { k: 0.4 }))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.handLeech(FOE))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.85),
          wear(plain(ALLY, C.friend, 0.7), over(K.hit(ALLY))),
          hexed(
            FOE,
            K.hex(FOE, { pulse: 0.6 }),
            over(K.handLeech(FOE, { pulse: 1 }) + K.bite(FOE, K.strikeHand(FOE), rnd)),
          ),
        ],
        air: K.lifeThread(K.strikeHand(FOE), K.hand(CASTER, FOE), rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.85),
          plain(ALLY, C.friend, 0.7),
          hexed(FOE, K.sink(FOE, 0.6), over(K.handLeech(FOE, { k: 0.7, a: 0.45 }))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech at the slot, and a second, smaller leech taking hold of the striking hand, its segments up the forearm, 400 ms",
      "worn (5 to 13 s): the hand leech: a small smoke head on the striking hand with a maroon bead, three segments up the arm toward the chest, lit on the body. The one curse that takes: it feeds on every hit",
      "the bite (300 ms): the foe hits (the ally's pin) and Blood's bite answers: both leeches pulse, three beads leave the chest for the hand leech. 39 stolen: a life thread to the caster's hand only when the caster is a hit in view",
      "end beat (600 ms): both leeches slide down into the pool; the hand leech lets go last. The hex also ends if the caster dies, which is the same end beat. Reduced motion: the worn frame",
    ],
  });
}

// 7 Spiteful Spirit (elite) ------------------------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Spiteful Spirit (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          wear(hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.spirit(FOE, 0.4))), {
            under: "",
            over: "",
          }),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...hexed(FOE, K.hex(FOE), over(K.spirit(FOE))), elite: true },
          plain(ADJ),
          plain(FOEALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.spirit(FOE, 1, 0.6) + K.snap(FOE, K.perch(FOE), 0.5))),
          wear(plain(ADJ, C.foe, 0.7), over(K.hit(ADJ))),
          wear(plain(FOEALLY, C.foe, 0.7), over(K.hit(FOEALLY))),
        ],
        air: K.shard(K.perch(FOE), ADJ, 0.75) + K.shard(K.perch(FOE), FOEALLY, 0.75),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE, { k: 1.15 }),
            over(K.spirit(FOE, 1, 0.1) + K.settle(FOE, rnd, 0.6)),
          ),
          wear(
            plain(ADJ, C.foe, 0.6),
            over(K.darkPulse(K.chest(ADJ), 9, 0.5) + K.settle(ADJ, rnd, 0.3)),
          ),
          wear(
            plain(FOEALLY, C.foe, 0.6),
            over(K.darkPulse(K.chest(FOEALLY), 9, 0.5) + K.settle(FOEALLY, rnd, 0.3)),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech, and on the OTHER shoulder a pale wisp gathering under a deep hood, 400 ms. The gold elite edge rides the body for the first second",
      "worn (10 to 22 s): the spirit: a hunched pale wisp on the other shoulder, deep-hooded, two maroon beads for eyes, a thin tail curling down to the rim. It is the only pale mark worn by a foe: spite is not blood",
      "the trigger (300 ms): the foe attacks or uses a skill and the spirit lets go: it flares lit, the snap drives into the bearer from the perch, and a shard flies to each adjacent ally of the foe (its own hit, 39 shadow each). Pins where they land",
      "aftermath: the shards gone, a dark pulse fading in each struck body and smoke settling on their pools; the spirit hunches back. An attack skill is attack and skill both: two triggers, the beat plays twice, 150 ms apart",
    ],
  });
}

// 8 Mark of Pain --------------------------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Mark of Pain",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.sigil(FOE, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.sigil(FOE))),
          plain(ADJ),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.sigil(FOE, 1, 0.8) + K.hit(FOE))),
          wear(plain(ADJ, C.foe, 0.7), over(K.hit(ADJ))),
        ],
        air:
          K.shard(K.chest(FOE), ADJ, 0.7) + K.shard(K.chest(FOE), [ADJ[0] + 6, ADJ[1] - 8], 0.45),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.sigil(FOE, 1, 0.15))),
          wear(
            plain(ADJ, C.foe, 0.6),
            over(K.darkPulse(K.chest(ADJ), 9, 0.5) + K.settle(ADJ, rnd, 0.4)),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech, and a ring burnt on the chest with five spokes growing out of it, 400 ms",
      "worn (30 s): the sigil: a deep ring on the chest, five spokes out to 0.62 r, each lit along its upper edge. A mark, not a thing: it does nothing to the wearer and everything to whoever stands beside it",
      "the trigger (300 ms): physical damage lands on the bearer (the ally's white pin) and the spokes shoot out to the rim, lit, and two shards fly to each adjacent foe (34 shadow, its own hit). The bearer takes none from the mark: no snap on it",
      "aftermath: the spokes draw back in, the shards gone, a dark pulse and settling smoke on each adjacent. Thirty seconds of it under a melee. End: the sigil fades as the leech sinks",
    ],
  });
}

// 9 Barbs ----------------------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Barbs",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.barbs(FOE, rnd, 0.5, K.hand(CASTER, FOE)))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.barbs(FOE, rnd, 1))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.barbs(FOE, rnd, 1) + K.hit(FOE) + K.barbFlare(FOE, 0.5))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.barbs(FOE, rnd, 1) + K.barbFlare(FOE, 1, 0.3))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke goes out and three barbs fly with it from the caster's hand (Barbed Signet's arc, #5332) and set into the body's rim as the pool and leech form, 400 ms",
      "worn (30 s): the barbs: three deep hooks set into the rim, lit along their shafts, a drop under each. The body is pierced; every blow goes deeper. No numbers until a hit",
      "the trigger (300 ms): physical damage lands (the ally's pin) and the barbs drive in: each tip flashes lit and sheds a drop. The extra 4 to 14 is the renderer's number on the same hit; this is the only Curse whose answer rides another skill's impact",
      "end beat (600 ms): the barbs loosen and fall with the leech into the pool, the drops last. Reduced motion: the worn frame, drops still",
    ],
  });
}

// 10 Rigor Mortis -----------------------------------------------------------------------------
{
  const rnd = prng(110);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Rigor Mortis",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.rigor(FOE, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.rigor(FOE))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.rigor(cb)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.rigor(FOE) + K.hit([FOE[0] + R * 0.55, FOE[1] + R * 0.1]))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech, and straight bars laying themselves across the shield arm, one after another, 400 ms",
      "worn (8 to 17 s): rigor: three straight deep bars across the shield arm from shoulder to hand, lit along their tops, the hand a stiff lit ring. Everything else in Dark curls; rigor is the one straight thing. The arm will not come up",
      "1.9x: the bars are deep under smoke, each with a lit line a hair above it; the hand is smoke with a lit ring. Under the leech's flank and apart from it: the leech is round and the bars are not",
      "no trigger: a blow that would have been blocked lands (the pin at the shield side, another skill's hit). Nothing of the mark changes. End beat: the bars slide down one by one and sink with the leech (600 ms)",
    ],
  });
}

// 11 Defile Defenses -------------------------------------------------------------------------
{
  const rnd = prng(111);
  rows.push({
    name: "Defile Defenses",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.pane(FOE, rnd, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.pane(FOE, rnd))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.hex(FOE), over(K.pane(FOE, rnd, 1, 0.55))),
        ],
        air: missRing([FOE[0] + R * 1.7, FOE[1] + R * 0.1], 0.5),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          hexed(FOE, K.sink(FOE, 0.7), over(K.pane(FOE, rnd, 1, 1, 0.6))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke reaches the target; the pool, the leech, and a pane of smoke rising at the shield hand, a crack already across it, 400 ms",
      "worn (5 to 17 s): the pane: a dark slab held up at the shield hand, lit along its top, a lit crack across it. It waits for the one block. Apart from rigor (bars, nothing held) by being the one flat thing",
      "the snap (300 ms): the foe blocks (the dashed ring at the shield side) and the pane shatters INWARD: five shards fly to the chest, the snap drives in after them, the biggest number on the board, 102",
      "end at once: the hex ends when it triggers, so the shatter and the sink are one beat: the last shards land as the leech slides down and the pool thins (600 ms). Reduced motion: the worn frame",
    ],
  });
}

// 12 Order of Apostasy (elite) ------------------------------------------------------------------
{
  const rnd = prng(112);
  rows.push({
    name: "Order of Apostasy (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.8), over(K.apostasy(CASTER, 0.5))),
          plain(ALLY, C.friend),
          hexedEnch(FOE),
        ],
        air: K.castSmoke(CASTER, [CASTER[0], CASTER[1] + 40], rnd),
      }),
      scene({
        actors: [
          { ...ench(CASTER, over(K.apostasy(CASTER))), elite: true },
          plain(ALLY, C.friend),
          wear({ x: FOE[0], y: FOE[1], team: C.foe, enchanted: true }),
        ],
      }),
      scene({
        actors: [
          ench(CASTER, over(K.apostasy(CASTER))),
          plain(ALLY, C.friend),
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, enchanted: true },
            over(K.unbind(FOE, 0.5, rnd)),
          ),
        ],
      }),
      scene({
        actors: [
          ench(CASTER, over(K.apostasy(CASTER)), K.price(CASTER, 1, rnd, 1)),
          plain(ALLY, C.friend),
          wear(plain(FOE, C.foe, 0.75), over(K.settle(FOE, rnd, 0.4))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): a self enchantment, so the smoke curls down off the casting hand to the caster's own feet; the pennant lets down from the hand, board B's order shape, 400 ms. No foe is touched by the cast",
      "worn (5 s): the pennant with Apostasy's token at its tip: a torn brass arc round a pale pulse, the enchantment ring broken. The brass ring and the gold elite edge are the caster's. Nothing on the party: an order is called, not worn",
      "the beat (400 ms): a party member hits a foe with physical damage (the pin) and the foe's brass ring tears in two over the hit and sinks in smoke, Strip Enchantment's tear reused. One enchantment, one tear, whoever hit",
      "aftermath: the foe's ring is gone. If a Monk enchantment went, the caster pays: one droplet from the casting hand per Monk enchantment (4% of max Health each), the price returning late. Five seconds; it ends with the pennant simply gone",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------------

/** The kit on a floor: five bodies wearing one attack curse each. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const A = /** @type {Pt} */ ([62, 96]),
    B = /** @type {Pt} */ ([150, 150]),
    B2 = /** @type {Pt} */ ([205, 118]),
    Cc = /** @type {Pt} */ ([112, 62]),
    E = /** @type {Pt} */ ([218, 190]);
  const s = scene({
    actors: [
      hexed(A, K.hex(A), over(K.hook(A))),
      hexed(B, K.hex(B), over(K.tether(B))),
      hexed(B2, K.hex(B2), over(K.spirit(B2))),
      hexed(Cc, K.hex(Cc), over(K.sigil(Cc) + K.barbs(Cc, rnd, 1))),
      hexed(E, K.hex(E), over(K.pane(E, rnd))),
    ],
  });
  K.rimOn.value = was;
  return s;
};

/** Four bodies at 1.9x, one mark each. @param {Array<(b: Pt) => string>} marks */
const closeUps = (marks) => {
  const pts = /** @type {Pt[]} */ ([
    [68, 74],
    [182, 74],
    [68, 164],
    [182, 164],
  ]);
  return scene({
    Z: 1.9,
    actors: marks.map((m, i) => hexed(pts[i], K19.hex(pts[i]), over(m(pts[i])))),
  });
};

/** The stack: Price of Failure, Barbs, Mark of Pain and Spiteful Spirit on one body at 2.4x. */
const stackClose = (/** @type {Rnd} */ rnd) => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      hexed(b, K2.hex(b), over(K2.hook(b) + K2.barbs(b, rnd, 1) + K2.sigil(b) + K2.spirit(b))),
    ],
  });
};

/** A 4v4 at game zoom, 1 px per unit: Spiteful Spirit's trigger in a melee. */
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
    actors: [
      plain(f1, C.friend),
      plain(f2, C.friend),
      plain(f3, C.friend),
      ench(f4, over(K1.apostasy(f4))),
      hexed(e1, K1.hex(e1), over(K1.spirit(e1, 1, 0.6) + K1.snap(e1, K1.perch(e1), 0.5))),
      wear(plain(e2, C.foe, 0.7), over(K1.hit(e2))),
      hexed(e3, K1.hex(e3), over(K1.hook(e3))),
      hexed(e4, K1.hex(e4), over(K1.sigil(e4) + K1.barbs(e4, rnd, 1))),
    ],
    air: K1.shard(K1.perch(e1), e2, 0.7) + K1.shard(K1.perch(e1), e4, 0.6),
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-165)} ${f(-138)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the mark forms",
  "worn",
  "the snap / the trigger / the deed",
  "end beat / aftermath / 1.9x",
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

{
  const rnd = prng(900);
  extraRow(
    rows.length,
    "Floors: the kit on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd, false),
        "Heavenly Court marble: deep and smoke carry on the pale floor without a rim; the pools and the stake's ground disc read as shadow. The pale spirit is the one mark that fights a pale floor: its deep hood is why it has one",
        HEAVENLY,
      ],
      [
        kitOn(rnd, false),
        "Isle wet sand: the same. Marks on the body (hook, bars, sigil, barbs, pane) are lit along their upper edge on every floor, since the body is dark everywhere",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: the pools and the stake's disc merge with the ground, the leeches' tails vanish past the rim. What #5289 found for soot",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule): pools, leeches and the stake edged in the pale violet, the kit reads. Dark floors flip `rimOn`; nothing else changes",
        TRAIN,
      ],
    ],
  );
}

{
  const rnd = prng(901);
  extraRow(
    rows.length + 1,
    "Reads apart: every mark at 1.9x, four to a panel, and the kit at game zoom",
    [
      [
        closeUps([
          (b) => K19.weight(b),
          (b) => K19.shadowHand(b),
          (b) => K19.tether(b),
          (b) => K19.smear(b, 0.4),
        ]),
        "the striking-hand marks that slow or spoil the swing: the weight (hangs below the hand), the shadow hand (closes from above), the tether (cord to the ground), the smear (pale ghosts). Same place, four silhouettes",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.hook(b),
          (b) => K19.handLeech(b),
          (b) => K19.spirit(b),
          (b) => K19.sigil(b),
        ]),
        "the hook (one barb over the hand), the hand leech (a head on the hand, segments up the arm), the spirit (the other shoulder, pale and hooded), the sigil (the chest). The hook and the hand leech share the hand and differ by what the hand holds",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.barbs(b, rnd, 1),
          (b) => K19.rigor(b),
          (b) => K19.pane(b, rnd),
          (b) => K19.apostasy(b),
        ]),
        "the barbs (the rim), rigor (bars across the shield arm), the pane (the slab at the shield hand), and Apostasy's pennant with its torn brass token, on a hexed body only for the comparison; in game it hangs from the caster",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom (1 px per unit): Spiteful Spirit goes off on the front foe, shards reaching two neighbours; a hook, a sigil with barbs, the Apostasy pennant on a friend. The leech says Dark hex at this size; snap and shards carry the trigger",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(902);
  const L = /** @type {Pt} */ ([78, 122]);
  const Rr = /** @type {Pt} */ ([178, 122]);
  const still = /** @type {Pt} */ ([125, 122]);
  extraRow(
    rows.length + 2,
    "The stack, the snap beside the bite at 2.4x, reduced motion, and no caster in view",
    [
      [
        stackClose(rnd),
        "the stack (2.4x): Price of Failure, Barbs, Mark of Pain and Spiteful Spirit on one body. One leech, one pool (the hex slot is shared), each curse at its own place; the cheapest second mark is the one that moved to a new limb",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            hexed(L, K19.hex(L, { pulse: 1 }), over(K19.bite(L, K19.slot(L), rnd))),
            hexed(
              Rr,
              K19.hex(Rr),
              over(K19.hook(Rr, 1, 1) + K19.snap(Rr, K19.strikeHand(Rr), 0.5)),
            ),
          ],
        }),
        "bite beside snap (1.9x): both 300 ms, both from the mark. The bite's beads leave the chest outward; the snap's cracks arrive at the chest inward and the pulse runs inside the rim. A spectator tells taking from punishing by direction",
        STUDY,
      ],
      [
        scene({
          actors: [
            hexed(
              /** @type {Pt} */ ([70, 122]),
              K.hex([70, 122]),
              over(K.hook([70, 122], 1, 1) + K.snap([70, 122], K.strikeHand([70, 122]), 0.5)),
            ),
            hexed(
              /** @type {Pt} */ ([150, 122]),
              K.hex([150, 122]),
              over(K.spirit([150, 122], 1, 0.6)),
            ),
            hexed(
              /** @type {Pt} */ ([225, 122]),
              K.hex([225, 122]),
              over(K.pane([225, 122], rnd, 1, 0.55)),
            ),
          ],
        }),
        "reduced motion: the worn marks hold as stills, and every snap or shatter is its mid frame held for the 300 ms, no cracks growing, no shards flying, no pulse running. The smear's ghosts stand still",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(plain(ALLY, C.friend, 0.7), over(K.hit(ALLY))),
            hexed(
              still,
              K.hex(still, { pulse: 0.6 }),
              over(K.handLeech(still, { pulse: 1 }) + K.bite(still, K.strikeHand(still), rnd)),
            ),
          ],
        }),
        "no caster in view: Insidious Parasite's bite plays whole on the hexed body (the beads into the hand leech) and the life thread is simply not drawn, since there is no hit to draw it to. Every other curse on this board never drew from the caster to begin with",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length) {
  console.error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
  process.exit(1);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Necromancer Curses) the attack curses: signature study for Necromancer slice 3, board A, of #5273, 1.4 px/unit, caster left (friend), target right (foe, facing left)",
    13,
  ) +
  text(
    LEFT,
    38,
    "a curse waits: the leech at the slot says Dark hex, the curse's mark sits on the limb of the deed; when the deed is done the mark snaps inward. Nothing from the caster, nothing past r+6",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (on the body always, on the ground only on dark floors) · maroon ${DARK.maroon} (the leech's bead, the drops) · pale ${DARK.pulse} (the spirit, the smear's ghosts)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · brass is the renderer's enchantment ring, torn by Apostasy · white pins are other skills' hits · the dashed miss rings are the study's, the renderer is never told of a miss",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u · hex halo over the bar, bar r+8..r+12, nothing past r+6 · the snap 300 ms, the end 600 ms · a trigger is a message under the curse's own skill id with the Necromancer as caster",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-curses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
