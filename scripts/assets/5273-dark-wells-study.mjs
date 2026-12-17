// Signature study: Dark (Curses), the wells and the strips, Necromancer
// slice 3 of #5273, board D of four. Writes docs/art/5273-dark-wells-study.png.
//
//   node scripts/assets/5273-dark-wells-study.mjs
//
// Twelve skills in eleven rows (Desecrate and Defile Enchantments are one
// skill twice in the catalog), four beats each: the cast as the well or the
// tear forms, worn or inside the well, the trigger, the drain or the price,
// and the end beat or the mark at 1.9x. Then the kit on floors, the hearts,
// the worn marks and the tears at 1.9x, a 4v4 at game zoom, the stack, the
// Curses heart beside Blood's, reduced motion and the no-caster case. The
// vocabulary is dark-wells-vocab.mjs: the four hearts, the drain, the veil,
// the pall, the shatter, the shard and the count, on boards A to C's kits.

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
import { darkWellsVocab, CUE } from "./dark-wells-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkWellsVocab(S);
const K19 = darkWellsVocab(1.9); // the places and the close-ups
const K2 = darkWellsVocab(2.4); // the stack
const K1 = darkWellsVocab(1); // game zoom
K.rimOn.value = true; // the study floor is dark: the lit rim is on
K19.rimOn.value = true;
K2.rimOn.value = true;
K1.rimOn.value = true;

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY } = K;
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
/** A hexed foe wearing an elite's gold edge too. @param {Pt} b @param {Mark[]} marks */
const hexedElite = (b, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, hexed: true, elite: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A plain foe wearing `marks` (a condition is no hex: no halo, no leech, no pool). @param {Pt} b @param {Mark[]} marks */
const foe = (b, ...marks) => wear(plain(b), ...marks);
/** A friend wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const friend = (b, ...marks) => wear(plain(b, C.friend), ...marks);
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([150, 118]); // the target, facing left
const ADJ = /** @type {Pt} */ ([192, 150]); // a foe near the target: 38 u
const NEAR2 = /** @type {Pt} */ ([186, 82]); // a second foe near the target

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

const K08 = darkWellsVocab(0.8); // the wells: 109 u across
K08.rimOn.value = true;
for (const k of [K, K19, K2, K1, K08]) k.Kc.rimOn.value = true;

// ---- the wells' stage (0.8 px/unit) ----------------------------------------------------

const WC = /** @type {Pt} */ ([130, 122]); // the corpse, the well's centre
const W1 = /** @type {Pt} */ ([96, 100]), // foes inside
  W2 = /** @type {Pt} */ ([166, 146]),
  W3 = /** @type {Pt} */ ([136, 162]);
const WCASTER = /** @type {Pt} */ ([30, 150]);
const WFR = /** @type {Pt} */ ([222, 62]); // a friend outside
const WOUT = /** @type {Pt} */ ([228, 150]); // a foe that stepped out
// the fallen body lies 6 u below its point; the mouth opens on the body, not at the point
const WC_LIE = /** @type {Pt} */ ([WC[0], WC[1] + 6 * 0.8]);
/** The corpse at the well's centre with the heart opening on it: the mouth is drawn over the fallen body, never under it. @param {import("./dark-wells-vocab.mjs").Well} kind @param {{ k?: number, t?: number }} [o] */
const corpse = (kind, o = {}) =>
  /** @type {Actor} */ ({ ...plain(WC), down: true, bar: false, over: K08.heart(WC_LIE, kind, o) });

/**
 * A well's cast beat: the caster on the smoke, the pool rising on the corpse with the heart growing in.
 * @param {import("./dark-wells-vocab.mjs").Well} kind @param {Rnd} rnd
 */
const wellCast = (kind, rnd) =>
  scene({
    Z: 0.8,
    ground: K08.wellPool(WC, 109, { k: 0.4, a: 0.7, wisp: 0.1, heart: 0 }),
    actors: [
      casting(WCASTER, C.friend, 0.6),
      corpse(kind, { k: 0.4 }),
      plain(W1),
      plain(W2, C.foe, 0.7),
      plain(W3),
      plain(WFR, C.friend),
    ],
    air: K08.castSmoke(WCASTER, WC, rnd),
  });

/** The no-corpse case: the well under the caster, 66% of the caster's health as the price. @param {import("./dark-wells-vocab.mjs").Well} kind @param {Rnd} rnd */
const wellNoCorpse = (kind, rnd) => {
  const c = /** @type {Pt} */ ([70, 140]);
  return scene({
    Z: 0.8,
    ground: K08.wellPool(c, 109, { k: 0.8, a: 0.8, wisp: 0.2, heart: 0 }) + K08.pool(c, 1, 0.9),
    // with no corpse the mouth opens at the caster's feet, in front of the body
    air: K08.heart(K08.poolAt(c), kind, { k: 0.8 }),
    actors: [
      wear(
        { ...casting(c, C.friend, 0.7), health: 0.34 },
        over(K08.sacrifice(K08.offHand(c), 8, rnd, 1)),
      ),
      plain([40, 92], C.friend),
      plain([200, 90]),
      plain([150, 170]),
    ],
  });
};

// ---- the rows ------------------------------------------------------------------------------

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const pb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Dark, continued: a well is a mouth, a strip is a tear (one arc per enchantment), the Curses take along the ground",
    beats: [
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { wisp: 0.4, heart: 0 }) +
          K08.wellDrain(WC, W1, rnd, 0.2) +
          K08.wellDrain(WC, W2, rnd, 0.6) +
          K08.wellDrain(WC, W3, rnd, 0.9),
        actors: [
          plain(WCASTER, C.friend),
          corpse("silence", { t: 0.3 }),
          foe(W1, over(K08.gag(W1))),
          foe(W2, over(K08.gag(W2))),
          foe(W3, over(K08.gag(W3))),
          plain(WFR, C.friend),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), wear(plain(FOE), over(K.shatter(FOE, 3, 0.45, rnd)))],
      }),
      scene({
        actors: [plain(CASTER, C.friend), wear(plain(FOE), over(K.shatter(FOE, 8, 0.4, rnd)))],
      }),
      scene({
        Z: 1.9,
        ground: K19.heart([pb[0], pb[1] + 62], "ruin", { r: 5 }),
        actors: [
          hexed(
            pb,
            K19.hex(pb),
            over(K19.pall(pb) + K19.veil(pb) + K19.gag(pb) + K19.corruptShard(pb)),
          ),
        ],
        air: limitRing(pb, 1.9),
      }),
    ],
    captions: [
      "a well is a mouth: the renderer's violet pool on the corpse, a heart at its centre that says which well, and the drain: beads along the ground from each foe inside to the heart. Blood gave along the ground; the Curses take. No hex: the mark is worn inside, gone after",
      "a strip is a tear, one arc per enchantment: Blood's tear split the brass ring in two for one enchantment; three come off here (Pain of Disenchantment), each arc wrapped in smoke, lifting and dissolving. The ring is the renderer's; the tear is Dark's",
      "the shatter: Rend Enchantments takes eight, the ring in eight arcs. Count the arcs, count the enchantments. Desecrate and Defile tear nothing and count instead (row 10)",
      "the places (1.9x): the pall along the upper rim (Lingering Curse), the veil over the eyes (Well of Darkness), the gag at the mouth (Well of Silence, board B's), the shard on the chest (Corrupt Enchantment); below, a heart at the kit's size. Nothing past the dashed r+6",
    ],
  });
}

// 1 Well of Silence --------------------------------------------------------------------------
{
  const rnd = prng(101);
  const hc = /** @type {Pt} */ ([80, 150]);
  const pb = /** @type {Pt} */ ([180, 110]);
  rows.push({
    name: "Well of Silence (0.8 px/unit: the well is 109 u across)",
    beats: [
      wellCast("silence", rnd),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { wisp: 0.4, heart: 0 }) +
          K08.wellDrain(WC, W1, rnd, 0.2) +
          K08.wellDrain(WC, W2, rnd, 0.6) +
          K08.wellDrain(WC, W3, rnd, 0.9),
        actors: [
          plain(WCASTER, C.friend),
          corpse("silence", { t: 0.4 }),
          foe(W1, over(K08.gag(W1))),
          foe(W2, over(K08.gag(W2))),
          foe(W3, over(K08.gag(W3))),
          plain(WFR, C.friend),
        ],
      }),
      wellNoCorpse("silence", rnd),
      scene({
        Z: 1.9,
        ground: K19.wellDrain(hc, pb, rnd, 0.4) + K19.heart(hc, "silence", { t: 0.5 }),
        actors: [foe(pb, over(K19.gag(pb)))],
      }),
    ],
    captions: [
      "cast (1 s): on the nearest corpse within spell range (420 u); the renderer's pool rises there with its wisps and the heart grows in at its centre: a deep dome, lit upper left as Blood's was, with a lit slit across it. 10 to 26 s",
      "inside (10 to 26 s): -3 health degeneration and no shouts or chants. Every foe inside wears board B's gag (the same forbidding, the same mark) and the drain runs maroon beads from their feet to the heart, one a second. The pips are the renderer's",
      "no corpse in range: the well rises under the caster and the price is 66% of the caster's health, droplets off the hand into the caster's own pool. The well is the same well; the friends inside are not touched",
      "1.9x: the heart, the closed mouth: the slit lit above and dark below, two ripples running inward (what falls into silence does not come back out), and the drain arriving. The gag is board B's, grown in as a foe steps in and gone as they step out",
    ],
  });
}

// 2 Well of Darkness -------------------------------------------------------------------------
{
  const rnd = prng(102);
  const hc = /** @type {Pt} */ ([80, 150]);
  const pb = /** @type {Pt} */ ([180, 110]);
  rows.push({
    name: "Well of Darkness",
    beats: [
      wellCast("darkness", rnd),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.4, heart: 0 }),
        actors: [
          plain(WCASTER, C.friend),
          corpse("darkness"),
          hexed(W1, K08.hex(W1), over(K08.veil(W1))),
          plain(W2, C.foe, 0.7),
          hexed(W3, K08.hex(W3), over(K08.veil(W3))),
          plain(WFR, C.friend),
        ],
      }),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.6, heart: 0 }),
        actors: [
          casting(WCASTER, C.friend, 0.5),
          corpse("darkness"),
          hexed(W1, K08.hex(W1), over(K08.veil(W1))),
          hexed(W2, K08.hex(W2, { k: 0.5 }), over(K08.veil(W2, 0.5))),
          hexed(W3, K08.hex(W3), over(K08.veil(W3))),
          plain(WFR, C.friend),
        ],
        air: K08.castSmoke(WCASTER, W2, rnd),
      }),
      scene({
        Z: 1.9,
        ground: K19.heart(hc, "darkness"),
        actors: [hexed(pb, K19.hex(pb), over(K19.veil(pb)))],
      }),
    ],
    captions: [
      "cast (1 s): the pool, and a heart with no lit edge: a deep lens round a darker core, a soft smoke halo. The one unlit Dark mark on any board; it reads by what it lacks. 5 to 41 s",
      "inside (5 to 41 s): hexed foes miss half their attacks. The veil, a smoke band across the eyes trailing back into smoke, comes up on the hexed bodies only; the plain foe between them stands in the well unveiled. The hex halo and the leech are the hex's, not the well's",
      "a hex lands on a foe already inside: the veil grows in with it (here half-way), from the well's own rule, no new message. The miss itself is the renderer's miss; the veil does not flinch at it",
      "1.9x: the veil, higher and wider than the gag and straight, its lit top the only light on the face; the eyes are gone under it. The heart beside it: unlit, so that anything lit on the same floor reads as not-darkness",
    ],
  });
}

// 3 Well of Ruin -----------------------------------------------------------------------------
{
  const rnd = prng(103);
  const hc = /** @type {Pt} */ ([80, 150]);
  const pb = /** @type {Pt} */ ([180, 110]);
  rows.push({
    name: "Well of Ruin",
    beats: [
      wellCast("ruin", rnd),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.4, heart: 0 }),
        actors: [
          plain(WCASTER, C.friend),
          corpse("ruin"),
          plain(W1),
          plain(W2, C.foe, 0.7),
          plain(W3),
          plain(WFR, C.friend),
        ],
      }),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.6, heart: 0 }),
        actors: [
          plain(WCASTER, C.friend),
          corpse("ruin"),
          foe(W1, over(K08.hit(W1) + K08.clot(K08.breast(W1), CUE.crack, 0.9))),
          plain(W2, C.foe, 0.7),
          foe(W3, over(K08.crackCue(W3))),
          plain([112, 78], C.friend),
        ],
      }),
      scene({
        Z: 1.9,
        ground: K19.heart(hc, "ruin"),
        actors: [foe(pb, over(K19.clot(K19.breast(pb), CUE.crack, 1) + K19.crackCue(pb, 0.5)))],
      }),
    ],
    captions: [
      "cast (1 s): the pool, and the cracked heart: the deep dome with three cracks in the renderer's Cracked Armor white driving out from its centre. 5 to 25 s",
      "inside (5 to 25 s): nothing, until a hit. Three foes stand in the well unmarked; the well waits. No drain: Ruin takes nothing by itself",
      "a physical hit lands on a foe inside (the white pin is the ally's hit): board C's clot at the breast in the crack colour, 400 ms, then Cracked Armor 17 s flat, the renderer's. Every hit renews it; the rear foe wears the crack already",
      "1.9x: the heart's cracks and the breast clot are the same white: the well says what it will do and the clot says it did. After the clot, nothing of the well is on the body: a condition looks the same whoever put it on",
    ],
  });
}

// 4 Well of Weariness ------------------------------------------------------------------------
{
  const rnd = prng(104);
  const hc = /** @type {Pt} */ ([80, 150]);
  const pb = /** @type {Pt} */ ([180, 110]);
  rows.push({
    name: "Well of Weariness",
    beats: [
      wellCast("weariness", rnd),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { wisp: 0.4, heart: 0 }) +
          K08.wellDrain(WC, W1, rnd, 0.2, true) +
          K08.wellDrain(WC, W2, rnd, 0.6, true) +
          K08.wellDrain(WC, W3, rnd, 0.9, true),
        actors: [
          plain(WCASTER, C.friend),
          corpse("weariness", { t: 0.3 }),
          plain(W1),
          plain(W2, C.foe, 0.7),
          plain(W3),
          plain(WFR, C.friend),
        ],
      }),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { wisp: 0.7, heart: 0 }) +
          K08.wellDrain(WC, W1, rnd, 0.5, true) +
          K08.wellDrain(WC, W3, rnd, 0.1, true) +
          K08.wellDrain(WC, [196, 142], rnd, 0.95, true, 0.35),
        actors: [
          plain(WCASTER, C.friend),
          corpse("weariness", { t: 0.7 }),
          plain(W1),
          plain(WOUT, C.foe, 0.7),
          plain(W3),
          plain(WFR, C.friend),
        ],
      }),
      scene({
        Z: 1.9,
        ground: K19.wellDrain(hc, pb, rnd, 0.4, true) + K19.heart(hc, "weariness", { t: 0.6 }),
        actors: [plain(pb)],
      }),
    ],
    captions: [
      "cast (1 s): the pool, and the pale pit: a pale rim round a deep throat with a darker core, pale beads sinking into it. Energy is pale, never blue (board B); the one pale heart. 10 to 46 s, 5 energy, 5 s recharge: the cheapest well",
      "inside (10 to 46 s): -1 energy degeneration. The drain runs pale beads from every foe's feet to the pit; nothing is worn on the body, the energy bar is the player's own. The well that marks the ground and not the body",
      "a foe steps out: their drain lets go, the tendril fading from the feet back to the pit, the last bead still sinking. Stepping back in starts it again; the well does not remember them",
      "1.9x: the pit. The pale rim is the only pale ring on the ground on any Dark board; the beads sink along three spokes and vanish in the core. Beside it the drain's pale beads, the gift reversed",
    ],
  });
}

// 5 Lingering Curse (elite) ------------------------------------------------------------------
{
  const rnd = prng(105);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Lingering Curse (elite)",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.6), { under: "", over: "" }),
          hexedElite(FOE, K.hex(FOE, { k: 0.4 }), over(K.pall(FOE, 0.4))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.pall(ADJ, 0.3))),
          hexed(NEAR2, K.hex(NEAR2, { k: 0.3 }), over(K.pall(NEAR2, 0.3))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.pall(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.pall(ADJ))),
          hexed(NEAR2, K.hex(NEAR2), over(K.pall(NEAR2))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.pall(FOE) + K.healPin(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.pall(ADJ))),
          plain(NEAR2, C.foe, 0.6),
          plain([222, 60]),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.pall(cb)))],
      }),
    ],
    captions: [
      "cast (1 s): the elite's gold edge on the first second (#5274); a hex, so the leech grows in at the slot and the pool forms, on the target and every nearby foe (81 u); the pall draws across each upper rim from shoulder to shoulder as it lands, 400 ms",
      "worn (6 to 25 s): -3 health degeneration and heals on the body at three quarters. The pall: a deep crescent along the upper rim under the bar, lit along its top, three tatters hanging, a bead of maroon at each shoulder. The one Dark mark that spans the body",
      "a heal lands (the foe's Monk, the pin): it heals three quarters. The number is the renderer's and smaller; the pall does not change and nothing is sent under necromancer.lingering-curse: a worn mark, no snap, as Defile Flesh's crust",
      "1.9x: the pall. It reads apart from board A's spirit (one shoulder, pale) by spanning both and being deep; apart from the crust (chest, plates) by being on the rim; its tatters are the rot's, its seep the body's hurt",
    ],
  });
}

// 6 Rip Enchantment --------------------------------------------------------------------------
{
  const rnd = prng(106);
  const cb = /** @type {Pt} */ ([125, 122]);
  const hem = (/** @type {Pt} */ b) => /** @type {Pt} */ ([b[0], b[1] + K.R * 0.72]);
  const hem19 = (/** @type {Pt} */ b) => /** @type {Pt} */ ([b[0], b[1] + K19.R * 0.72]);
  rows.push({
    name: "Rip Enchantment",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), { ...plain(FOE), enchanted: true }],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(FOE, over(K.tear(FOE, 0.5, rnd) + K.clot(hem(FOE), CUE.bleed, 0.5))),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), foe(FOE, over(K.bleedCue(FOE, rnd)))],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.tear(cb, 0.55, rnd) + K19.clot(hem19(cb), CUE.bleed, 0.9)))],
      }),
    ],
    captions: [
      "cast (1 s): the smoke crosses to an enchanted foe (the brass ring is the renderer's). 5 energy, 15 s recharge",
      "the tear (400 ms): Blood's tear, the ring split in two arcs lifting off in smoke, one enchantment; and because one came off, the clot at the hem in the renderer's Bleeding red, board C's smothering: the tear's edge cuts. Bleeding 5 to 21 s",
      "after: the ring gone, the foe bleeding, the renderer's drops off the bottom edge. Nothing of the Necromancer's remains. Removed none (no enchantment to rip), nothing plays at all: no tear, no clot",
      "1.9x: the tear with the clot under it. The clot sits at the hem because that is where the Bleeding drops live; red motes, the cue's own, so the hand-over is seamless as on board C",
    ],
  });
}

// 7 Corrupt Enchantment (elite) --------------------------------------------------------------
{
  const rnd = prng(107);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Corrupt Enchantment (elite)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.7), { ...plain(FOE), enchanted: true, elite: true }],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE, { k: 0.5 }),
            over(K.tear(FOE, 0.6, rnd) + K.corruptShard(FOE, 0.4)),
          ),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.corruptShard(FOE)))],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.corruptShard(cb)))],
      }),
    ],
    captions: [
      "cast (0.75 s): the elite's gold edge on the first second (#5274), the smoke to an enchanted foe. 5 energy, 5 s recharge",
      "the tear (400 ms): one enchantment comes off, and because it did, the hex: the leech grows in at the slot, the pool forms, and one of the two torn arcs does not dissolve: it settles onto the chest, tarnishing as it falls",
      "worn (10 s flat): -7 health degeneration, the heaviest on any board. The shard: the arc lying across the chest, deep with a thin brass edge and a lit rim, maroon seeping from under it. The enchantment gone bad is the hex",
      "1.9x: the shard. The only brass on a worn Dark mark (board A's Apostasy token is on the caster): a strip that stayed. Reads apart from the crust (plates, seams, no brass) and the sigil (a ring with spokes, maroon core) by the brass edge",
    ],
  });
}

// 8 Pain of Disenchantment (elite) -----------------------------------------------------------
{
  const rnd = prng(108);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Pain of Disenchantment (elite)",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          { ...plain(FOE), enchanted: true, elite: true },
          plain(ADJ, C.foe, 0.7),
          plain(NEAR2),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(FOE, over(K.shatter(FOE, 3, 0.45, rnd, { pale: true }))),
          plain(ADJ, C.foe, 0.7),
          plain(NEAR2),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(
            FOE,
            over(
              K.shatter(FOE, 3, 0.9, rnd, { pale: true, a: 0.5 }) + K.snap(FOE, K.chest(FOE), 0.6),
            ),
          ),
          foe(ADJ, over(K.snap(ADJ, K.chest(ADJ), 0.3))),
          foe(NEAR2, over(K.snap(NEAR2, K.chest(NEAR2), 0.3))),
        ],
        air: K.painShard(FOE, ADJ, 0.8) + K.painShard(FOE, NEAR2, 0.8),
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K.shatter(cb, 3, 0.5, rnd, { pale: true })))],
      }),
    ],
    captions: [
      "cast (1 s): the elite's gold edge, the smoke to an enchanted foe with two adjacent. 10 energy, 15 s recharge",
      "the shatter (400 ms): three enchantments, three arcs, and these are pale, not brass: the ring's pieces turned to Dark's pale pulse and flying outward instead of lifting and dissolving. The number of arcs is the number removed",
      "the shards land: if any came off, the target loses 10 to 82 health and every adjacent foe the same. A pale shard flies from the ring to each neighbour and board A's snap strikes inward on all three. A loss, not damage: the renderer's number",
      "1.9x: the pale shatter. Reads apart from the brass tear by colour and direction (out, not up), apart from Feast's burst by being arcs of a ring, not shards of a blob. Pale is energy and the pulse; here it is the enchantment's light leaving",
    ],
  });
}

// 9 Rend Enchantments ------------------------------------------------------------------------
{
  const rnd = prng(109);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Rend Enchantments",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.3), { ...plain(FOE), enchanted: true }],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), foe(FOE, over(K.shatter(FOE, 8, 0.4, rnd)))],
      }),
      scene({
        ground: K.pool(CASTER, 0.8, 0.8),
        actors: [
          wear(plain(CASTER, C.friend, 0.7), over(K.sacrifice(K.offHand(CASTER), 4, rnd, 1))),
          foe(FOE, over(K.shatter(FOE, 8, 0.95, rnd, { a: 0.5 }))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.shatter(cb, 8, 0.5, rnd)))],
      }),
    ],
    captions: [
      "cast (2 s): the long cast, the smoke to an enchanted foe. 5 energy, 20 s recharge. The study's cast bar at a third",
      "the shatter (400 ms): up to eight enchantments, the ring in eight arcs lifting off in smoke. One tear per enchantment: a ring in eight pieces is a body stripped bare, and reads so at any size",
      "the price returns (late, 600 ms): for every Monk enchantment that came off the caster loses 55 to 31 health, droplets off the hand into the caster's own pool, two enchantments here. Board A's Apostasy pays the same way; the foe's arcs are dissolving",
      "1.9x: the shatter at eight. The arcs keep the ring's radius so the brass still reads as the enchantment ring broken, not as new art; the smoke on each arc is the Dark kit's",
    ],
  });
}

// 10 Desecrate and Defile Enchantments --------------------------------------------------------
{
  const rnd = prng(110);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Desecrate Enchantments and Defile Enchantments (one skill twice in the catalog: one look)",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...plain(FOE), enchanted: true },
          { ...plain(ADJ, C.foe, 0.7), enchanted: true },
          plain(NEAR2),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...foe(FOE, over(K.countBurst(FOE, 3, 0.6, rnd))), enchanted: true },
          { ...foe(ADJ, over(K.countBurst(ADJ, 1, 0.6, rnd))), enchanted: true },
          foe(NEAR2, over(K.countBurst(NEAR2, 0, 0.6, rnd))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(FOE, C.foe, 0.6), enchanted: true },
          { ...plain(ADJ, C.foe, 0.55), enchanted: true },
          plain(NEAR2, C.foe, 0.7),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [{ ...foe(cb, over(K19.countBurst(cb, 3, 0.7, rnd))), enchanted: true }],
      }),
    ],
    captions: [
      "cast (2 s): the smoke to the target; the hit is the target and every nearby foe (81 u). 10 energy, 15 s recharge. Both skills are this row: same cost, same numbers, same ids apart",
      "the count (400 ms): 6 to 49 shadow damage plus 4 to 17 per enchantment on each foe, nothing removed. #5332's burst on the chest and one thin deep ring per enchantment counted stepping out from the rim toward r+6: three on the target, one on the second, none on the bare foe",
      "after: the rings are still on. The only Curses strip that leaves the enchantments where they are; the bodies carry the damage and nothing of the Necromancer's. Two skills, one beat, keyed on either id",
      "1.9x: the count at three. The rings are lit on their upper arc like every Dark mark and stop at r+6; the burst is the kit's. Reads apart from Feast (a burst with a bite) by the rings, apart from the shatter by the brass ring staying whole",
    ],
  });
}

// 11 Chilblains --------------------------------------------------------------------------------
{
  const rnd = prng(111);
  const cb = /** @type {Pt} */ ([125, 122]);
  const F1 = /** @type {Pt} */ ([150, 112]),
    F2 = /** @type {Pt} */ ([205, 150]),
    F3 = /** @type {Pt} */ ([198, 66]);
  rows.push({
    name: "Chilblains",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.3), over(K.clot(K.flank(CASTER), CUE.poison, 0.7))),
          { ...plain(F1), enchanted: true },
          { ...plain(F2, C.foe, 0.7), enchanted: true },
          { ...plain(F3), enchanted: true },
        ],
        air: K.castSmoke(CASTER, F1, rnd),
      }),
      scene({
        actors: [
          friend(CASTER, over(K.poisonCue(CASTER))),
          foe(F1, over(K.shatter(F1, 2, 0.45, rnd, { rime: true }))),
          foe(F2, over(K.shatter(F2, 2, 0.4, rnd, { rime: true }))),
          foe(F3, over(K.shatter(F3, 2, 0.5, rnd, { rime: true }))),
        ],
      }),
      scene({
        actors: [
          friend(CASTER, over(K.poisonCue(CASTER))),
          foe(F1, over(K.shatter(F1, 2, 0.95, rnd, { rime: true, a: 0.4 }))),
          plain(F2, C.foe, 0.55),
          plain(F3, C.foe, 0.6),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.shatter(cb, 2, 0.5, rnd, { rime: true })))],
      }),
    ],
    captions: [
      "cast (2 s): the price is a condition: the caster is Poisoned 10 s, so board C's clot forms on the caster's own flank with green motes as the cast begins (Poisoned Heart's rule). 25 energy, 8 s recharge, the dearest Curse",
      "the rimed tear (400 ms): the target and every foe in the area (109 u, the widest strip) take 10 to 37 cold damage and lose two enchantments each: two arcs off every ring, beaded with frost (board B's rime). Dark's smoke and Shivers' frost together",
      "after: the caster bubbling green, the rings gone, the frost melting off the last arcs. The damage is a hit: the kit's dark pulse plays under it on each body (not drawn here, the beads are enough at 400 ms)",
      "1.9x: the rimed tear. The frost beads sit on the arcs' outer edge so the brass still reads; three beads an arc. Reads apart from Pain's pale arcs (whole arcs pale, flying out) by the arcs staying brass and lifting",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------------

/** The kit on a floor, at the wells' 0.8 px/unit: a well of silence with two foes in it, a pall, a shard, a tear mid-air. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K08.rimOn.value;
  K08.rimOn.value = rim;
  K08.Kc.rimOn.value = rim;
  const wc = /** @type {Pt} */ ([92, 128]);
  const A = /** @type {Pt} */ ([70, 104]),
    B = /** @type {Pt} */ ([120, 150]),
    P = /** @type {Pt} */ ([200, 78]),
    Q = /** @type {Pt} */ ([222, 150]),
    T = /** @type {Pt} */ ([190, 200]);
  const s = scene({
    Z: 0.8,
    ground:
      K08.wellPool(wc, 80, { wisp: 0.4, heart: 0 }) +
      K08.wellDrain(wc, A, rnd, 0.3) +
      K08.wellDrain(wc, B, rnd, 0.7) +
      K08.heart(wc, "silence", { t: 0.4 }),
    actors: [
      foe(A, over(K08.gag(A))),
      foe(B, over(K08.gag(B))),
      hexed(P, K08.hex(P), over(K08.pall(P))),
      hexed(Q, K08.hex(Q), over(K08.corruptShard(Q))),
      foe(T, over(K08.shatter(T, 3, 0.5, rnd, { pale: true }))),
    ],
  });
  K08.rimOn.value = was;
  K08.Kc.rimOn.value = was;
  return s;
};

/** Four bodies at 1.9x, one mark each. @param {Array<(b: Pt) => string>} marks */
const closeUps = (marks, kind = "hexed") => {
  const pts = /** @type {Pt[]} */ ([
    [68, 74],
    [182, 74],
    [68, 164],
    [182, 164],
  ]);
  return scene({
    Z: 1.9,
    actors: marks.map((m, i) => {
      const b = pts[i];
      if (kind === "hexed") return hexed(b, K19.hex(b), over(m(b)));
      if (kind === "enchanted")
        return /** @type {Actor} */ ({ ...foe(b, over(m(b))), enchanted: true });
      return foe(b, over(m(b)));
    }),
  });
};

/** The four hearts at 1.9x, on the ground, with a piece of the pool's rim each. */
const hearts = () => {
  const pts = /** @type {Pt[]} */ ([
    [68, 70],
    [182, 70],
    [68, 160],
    [182, 160],
  ]);
  const kinds = /** @type {import("./dark-wells-vocab.mjs").Well[]} */ ([
    "silence",
    "darkness",
    "ruin",
    "weariness",
  ]);
  let g = "";
  kinds.forEach((k, i) => {
    const c = pts[i];
    g +=
      K19.wellPool(c, 24, { wisp: 0.3 + i * 0.2, heart: 0, a: 0.8 }) + K19.heart(c, k, { t: 0.4 });
  });
  return scene({ Z: 1.9, ground: g, actors: [] });
};

/** The stack: the pall, the shard, the gag and the veil on one hexed body at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [hexed(b, K2.hex(b), over(K2.pall(b) + K2.corruptShard(b) + K2.veil(b) + K2.gag(b)))],
  });
};

/** The Curses heart beside Blood's, both at 1.9x on a piece of pool. */
const heartsBeside = () => {
  const L = /** @type {Pt} */ ([72, 124]);
  const Rr = /** @type {Pt} */ ([178, 124]);
  return scene({
    Z: 1.9,
    ground:
      K19.wellPool(L, 30, { wisp: 0.4 }) +
      K19.wellPool(Rr, 30, { wisp: 0.6, heart: 0 }) +
      K19.heart(Rr, "silence", { t: 0.5 }),
    actors: [],
  });
};

/** A 4v4 at game zoom, 1 px per unit: a well of silence under the melee, a shatter, a pall. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const wc = P(205, 135);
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
    ground:
      K1.wellPool(wc, 109, { wisp: 0.4, heart: 0 }) +
      K1.wellDrain(wc, e1, rnd, 0.2) +
      K1.wellDrain(wc, e2, rnd, 0.6) +
      K1.wellDrain(wc, e4, rnd, 0.9) +
      K1.heart(wc, "silence", { t: 0.3 }),
    actors: [
      plain(f1, C.friend),
      plain(f2, C.friend),
      plain(f3, C.friend),
      plain(f4, C.friend, 0.9),
      hexed(e1, K1.hex(e1), over(K1.gag(e1) + K1.pall(e1))),
      foe(e2, over(K1.gag(e2) + K1.shatter(e2, 8, 0.5, rnd))),
      hexed(e3, K1.hex(e3), over(K1.corruptShard(e3))),
      foe(e4, over(K1.gag(e4))),
    ],
    air: K1.castSmoke(f4, e2, rnd),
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
  "cast / the well forms / the tear",
  "worn / inside the well",
  "the trigger / the drain / the price",
  "end beat / 1.9x",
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
    "Floors: the kit at 0.8 px/unit on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd),
        "Heavenly Court marble: the renderer's violet pool reads on its own; the heart is deep on pale, the drain's tendril a shadow, the beads maroon. Marks on the body (pall, shard, gag) are lit along their upper edge on every floor, since the body is dark everywhere",
        HEAVENLY,
      ],
      [
        kitOn(rnd),
        "Isle wet sand: the same. The pale arcs of Pain's shatter are the one thing that nears the floor's value; their deep shadow arc under each keeps them. Weariness's pale rim would do the same (not shown)",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: the pool's violet still carries (it is the renderer's) but the heart sinks into the grass, the tendril vanishes and the leeches' tails go. What #5289 found for soot",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule): the pool's upper arc, the tendrils and the leeches edged in the pale violet, and the heart reads again. Dark floors flip `rimOn`; nothing else changes. Darkness's heart stays unlit even here: it is the one exception",
        TRAIN,
      ],
    ],
  );
}
{
  const rnd = prng(901);
  extraRow(
    rows.length + 1,
    "Reads apart: the hearts, the worn marks and the tears at 1.9x, and the kit at game zoom",
    [
      [
        hearts(),
        "the four hearts at 1.9x on a piece of their pool: Silence, the deep dome with the lit slit and inward ripples; Darkness, the unlit lens; Ruin, the dome with three white cracks; Weariness, the pale rim round a pit. Tells: slit, no light, cracks, pale ring",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.pall(b),
          (b) => K19.corruptShard(b),
          (b) => K19.gag(b),
          (b) => K19.veil(b),
        ]),
        "the worn marks: the pall (upper rim, tattered, two beads), the shard (chest, brass edge, seeping), the gag (mouth, ends curled round the jaw), the veil (eyes, straight, trailing back). The gag and the veil are worn by plain bodies in game; hexed here for the comparison only",
        STUDY,
      ],
      [
        closeUps(
          [
            (b) => K19.tear(b, 0.5, rnd),
            (b) => K19.shatter(b, 3, 0.5, rnd, { pale: true }),
            (b) => K19.shatter(b, 2, 0.5, rnd, { rime: true }),
            (b) => K19.shatter(b, 8, 0.5, rnd),
          ],
          "enchanted",
        ),
        "the tears: one enchantment (Rip, Corrupt: two brass arcs up in smoke), Pain's three pale arcs flying out, Chilblains' two rimed arcs, Rend's eight. The arc count is the enchantment count; the colour is what happens next (brass: gone, pale: pain, frost: cold)",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom (1 px per unit): a Well of Silence under the right half, three foes gagged and draining, a Lingering pall and a Corrupt shard on two of them, a Rend shattering the ring of a third. At this size the pool says well, the gag says which, the arcs say stripped",
        STUDY,
      ],
    ],
  );
}
{
  const rnd = prng(902);
  const cs = /** @type {Pt} */ ([80, 110]);
  const t1 = /** @type {Pt} */ ([172, 96]);
  const t2 = /** @type {Pt} */ ([214, 150]);
  extraRow(
    rows.length + 2,
    "The stack, the Curses heart beside Blood's at 1.9x, reduced motion, and no caster in view",
    [
      [
        stackClose(),
        "the stack (2.4x): Lingering Curse, Corrupt Enchantment, and a body standing in Silence and Darkness at once, on one hexed body. One leech, one pool; the pall on the rim, the veil at the eyes, the gag at the mouth, the shard on the chest. No two marks share a height",
        STUDY,
      ],
      [
        heartsBeside(),
        "Blood's heart beside the Curses' (1.9x, Blood left, Silence right): the same dome and lit upper left, a size up (9 u to Blood's 7: it carries a tell, Blood's only a colour). Maroon gives, deep takes: the heart's colour tells the two apart before any bead moves",
        STUDY,
      ],
      [
        scene({
          actors: [
            hexed(cs, K.hex(cs), over(K.pall(cs))),
            foe(t1, over(K.shatter(t1, 3, 0.5, rnd, { pale: true }))),
            { ...foe(t2, over(K.countBurst(t2, 3, 0.7, rnd))), enchanted: true },
          ],
          air: K.painShard(t1, t2, 0.5),
        }),
        "reduced motion: the heart's ripples and beads stand still at their mid frame, the drain's tendril is drawn with its beads fixed, a tear is its half-lifted frame held, Pain's shard stands mid-flight, the count's rings all on. Nothing here needs motion to be read",
        STUDY,
      ],
      [
        scene({
          Z: 0.8,
          ground:
            K08.wellPool([120, 130], 109, { wisp: 0.5, heart: 0 }) +
            K08.wellDrain([120, 130], [86, 104], rnd, 0.3, true) +
            K08.wellDrain([120, 130], [160, 156], rnd, 0.7, true),
          actors: [
            {
              ...plain([120, 130]),
              down: true,
              bar: false,
              over: K08.heart([120, 130 + 6 * 0.8], "weariness", { t: 0.4 }),
            },
            plain([86, 104]),
            plain([160, 156]),
            foe([226, 80], over(K08.shatter([226, 80], 8, 0.5, rnd))),
          ],
        }),
        "no caster in view: a well needs none, it is the ground's; the drain runs to the heart whoever dug it. A shatter plays whole on the body it strips; Rend's price falls off-screen on its caster. Only Pain's shards and the plague need two bodies, and those are foe to foe",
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
    "Dark (Curses), the wells and the strips: Necromancer slice 3, board D, of #5273 · 1.4 px/unit, wells at 0.8 · caster left (friend), target right (foe, facing left)",
    13,
  ) +
  text(
    LEFT,
    38,
    "a well is a mouth (the renderer's pool, a heart that says which, the drain from the feet of foes inside); a strip is a tear, one arc per enchantment. None past r+6",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · unlit ${K.UNLIT} (Darkness only) · rim ${DARK.rim} (body; ground on dark floors) · maroon ${DARK.maroonLit} · pale ${K.PALE} (energy, Pain's arcs) · brass ${BRASS} the renderer's ring`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `pool ${K.VIOLET_POOL} and wisps are the renderer's (#4054) · gag board B's, clot board C's, tear Blood's · cues: white ${CUE.crack} Cracked Armor, red ${CUE.bleed} Bleeding, green ${CUE.poison} Poison`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, foes 38 u apart (nearby 81 u, in the area 109 u) · a well is 109 u across on the nearest corpse within 420 u, else under the caster at 66% health · tear 400 ms, count 400 ms, price late at 600 ms",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-wells-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
