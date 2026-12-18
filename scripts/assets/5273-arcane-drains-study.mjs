// The Arcane drains study board: Mesmer slice 5 of #5273, Inspiration Magic
// board A, the nine energy drains: Power Drain, Power Leech, Energy Tap,
// Energy Drain, Ether Feast, Leech Signet, Waste Not Want Not, Tease and
// Feedback. Row 0 is the language (the siphon, the two sources, the split
// and the flood, the feast and the still), then a row of four beats per
// skill (the cast, the beat or the test, the gain, the other case), then the
// floors, the reads-apart row with the stack and a 4v4 at game zoom, and the
// reduced-motion stills. The shapes live in `arcane-drain-vocab.mjs` on top
// of the hex board's `arcane-status-vocab.mjs`;
// `node scripts/assets/5273-arcane-drains-study.mjs` writes
// docs/art/5273-arcane-drains-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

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
import { arcaneDrainVocab } from "./arcane-drain-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneDrainVocab(S);
const D2 = arcaneDrainVocab(2.4); // the close-ups
const D16 = arcaneDrainVocab(1.6); // row 0, the two sources in one panel
const D1 = arcaneDrainVocab(1); // game zoom
const D08 = arcaneDrainVocab(0.8); // Tease's area, which needs the room
const { BODY, R, TAU, ARCANE, GOLD, HEAL, TRAIN, HALL, WET_SAND, HEAVENLY, chest, hand } = D;
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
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
  if (o.down) return (o.under ?? "") + D.fallen([x, y], o.team) + (o.over ?? "");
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
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 140]);
const FOE = /** @type {Pt} */ ([128, 120]);
const F2 = /** @type {Pt} */ ([176, 150]); // a second foe, in the area
const F3 = /** @type {Pt} */ ([186, 82]); // a third
const ALLY = /** @type {Pt} */ ([206, 104]); // ours, blue: who the foe casts at

/** The cast: the hand ring at the caster and the thread to the source. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {import("./arcane-drain-vocab.mjs").Source} [from] @param {ReturnType<typeof arcaneDrainVocab>} [V] */
const castTo = (c, t, rnd, from = "head", V = D) =>
  V.handRing(c, t, rnd) + V.thread(V.hand(c, t), V.source(t, c, from));

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const m = /** @type {Pt} */ ([125, 128]);
  const s1 = /** @type {Pt} */ ([62, 128]),
    s2 = /** @type {Pt} */ ([190, 128]);
  rows.push({
    name: "Arcane, the siphon: Energy leaves the foe as motes, rides the thread to the Mesmer's hand and falls into the Mesmer's head. Where it leaves says which drain",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          castTo(CASTER, FOE, rnd) +
          D.take(FOE, CASTER, rnd, 6, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.55, n: 6 }) +
          D.arrive(CASTER, FOE, 6, rnd, 0.3),
      }),
      scene({
        Z: 1.6,
        actors: [
          { ...plain(s1), health: 0.7 },
          { ...plain(s2), health: 0.7 },
        ],
        air:
          D16.take(s1, /** @type {Pt} */ ([s1[0] - 200, s1[1] + 40]), rnd, 6, "head", 0.7) +
          D16.casting(s2, /** @type {Pt} */ ([s2[0] - 200, s2[1] + 40]), 0.5) +
          D16.take(s2, /** @type {Pt} */ ([s2[0] - 200, s2[1] + 40]), rnd, 6, "hand"),
      }),
      scene({
        Z: 2.4,
        actors: [plain(m, C.friend)],
        air:
          D2.siphon(/** @type {Pt} */ ([m[0] + 120, m[1] - 30]), m, rnd, {
            k: 0.95,
            n: 8,
            split: 3,
          }) + D2.arrive(m, /** @type {Pt} */ ([m[0] + 120, m[1] - 30]), 24, rnd, 0.55),
      }),
      scene({
        Z: 1.6,
        actors: [
          { ...plain(s1, C.friend), health: 0.45 },
          { ...plain(s2), health: 0.7 },
        ],
        air: D16.feast(s1, s2, 3, rnd, 0.75) + D16.still(s2, s1),
      }),
    ],
    captions: [
      "The siphon, whole: six motes off the foe's head (Energy Burn's column), the thread from the Mesmer's hand, six motes riding it back, and the first climbing from the hand into the Mesmer's head (Aneurysm's reading, motes into the head). One shape for the whole family.",
      "The two sources at 1.6x. Left, a plain drain: motes rise off the HEAD, Energy taken from the mind. Right, an interrupt drain: the snap at the HAND and the cast glow torn off into glass slivers; the motes start there. Head or hand is the first read.",
      "The split and the flood at 2.4x: past the thread's midpoint every mote is three sheets side by side (Energy Drain's 3 for 1); more than ten arriving come as two streams. What leaves is what the foe lost, what arrives is what the Mesmer gained.",
      "The feast and the still at 1.6x. Left, Energy become Health: the motes turn the health bar's green on the way from the hand and go into the CHEST, not the head. Right, the still: an empty grey ring at an idle foe's hand, no glow, no arc.",
    ],
  });
}

// 1 Power Drain ------------------------------------------------------------------------
{
  const rnd = prng(11);
  rows.push({
    name: "Power Drain: interrupt a spell or chant, gain 25 Energy (5e, 1/4 s, 20 s)",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...plain(FOE), health: 0.7 },
          plain(ALLY, C.friend),
        ],
        air: D.casting(FOE, ALLY) + castTo(CASTER, FOE, rnd, "hand"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
        air:
          D.take(FOE, CASTER, rnd, 25, "hand") +
          D.siphon(FOE, CASTER, rnd, { k: 0.4, n: 25, from: "hand" }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
        air:
          D.snap(FOE, ALLY, 0.5) +
          D.siphon(FOE, CASTER, rnd, { k: 1.3, n: 25, from: "hand", a: 0.8 }) +
          D.arrive(CASTER, FOE, 25, rnd, 0.7),
      }),
      scene({
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...plain(FOE), health: 0.7 },
          plain(ALLY, C.friend),
        ],
        air: D.swing(FOE, ALLY) + castTo(CASTER, FOE, rnd, "hand"),
      }),
    ],
    captions: [
      "Cast, 1/4 s: the hand ring and the thread to the foe's HAND, where the cast glow is. The foe is casting at our ally. No glyph ring: an instant never forms one.",
      "The beat: the snap over the glow (slice 3's interrupt mark) and the glow torn off into glass slivers; 25 motes start at the hand and ride the thread back, a dense stream, one a point.",
      "The gain, 300 ms on: the snap gone grey at the foe, the tail of the stream still on the thread, and the flood: 25 motes rising from the hand into the Mesmer's head as two streams.",
      "The other case: the foe was swinging, not casting. No interrupt, no Energy, no event: only the cast plays, the thread touching the hand and fading. Nothing else is drawn.",
    ],
  });
}

// 2 Power Leech (elite) -----------------------------------------------------------------
{
  const rnd = prng(17);
  rows.push({
    name: "Power Leech (elite hex): interrupt a spell or chant; for 10 s each spell the foe casts steals 13 Energy (5e, 1/4 s, 20 s)",
    elite: true,
    beats: [
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...hexed(FOE, D.leechMark(FOE, { k: 0.5, rnd })), health: 0.7, elite: true },
          plain(ALLY, C.friend),
        ],
        air: D.casting(FOE, ALLY) + castTo(CASTER, FOE, rnd, "hand") + D.snap(FOE, ALLY),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...hexed(FOE, D.leechMark(FOE, { rnd })), health: 0.7 },
          plain(ALLY, C.friend),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...hexed(FOE, D.leechMark(FOE, { rnd, lit: true })), health: 0.7 },
          plain(ALLY, C.friend),
        ],
        air:
          D.casting(FOE, ALLY) +
          D.take(FOE, CASTER, rnd, 10, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.5, n: 13 }) +
          D.arrive(CASTER, FOE, 13, rnd, 0.25),
      }),
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...hexed(FOE, D.leechMark(FOE, { k: 0.5, rnd })), health: 0.7, elite: true },
          plain(ALLY, C.friend),
        ],
        air: D.casting(FOE, ALLY) + castTo(CASTER, FOE, rnd, "hand"),
      }),
    ],
    captions: [
      "Cast, 1/4 s: the elite sigil, the thread to the foe's hand, the snap, and the hex board's pane forming at the slot with the leech glyph (a cup, two motes rising out of it), gold-edged. The gold edge on the body is the elite's first second.",
      "Worn, 10 s: the pane with the leech, upright and whole (a leaning pane is a misstep, a frosted one is passive). Nothing is taken until the foe casts. The renderer's broken-hexagon halo stays above it.",
      "The trigger: the foe casts and the spell goes through (the glow stays, no snap). The pane flashes and the leech feeds: ten motes off the HEAD and 13 on the thread to the Mesmer's hand, the first falling into the head. Every spell, for 10 s.",
      "The other case: the interrupt was prevented (Mantra of Resolve, Glyph of Concentration) but the foe was casting, so the hex goes on: pane forming, glow unbroken, no snap. A foe not casting at all gets neither: the cast alone.",
    ],
  });
}

// 3 Energy Tap --------------------------------------------------------------------------
{
  const rnd = prng(23);
  rows.push({
    name: "Energy Tap: the foe loses 6 Energy, you gain 2 for each (5e, 2 s, 30 s)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 1),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.target(FOE, 1, 0.6) +
          D.take(FOE, CASTER, rnd, 6, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.35, n: 6 }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.siphon(FOE, CASTER, rnd, { k: 0.9, n: 6, split: 2 }) +
          D.arrive(CASTER, FOE, 12, rnd, 0.5),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 1, 0.5),
      }),
    ],
    captions: [
      "Cast, 2 s: the hand ring, the thread to the foe's HEAD, and the glyph ring (the mind targeted) forming round the head over the whole cast: the one drain slow enough to show it whole. Nothing leaves yet.",
      "The beat: six motes rise off the head, one a point (6.4 at rank 12, the catalog's), and ride the thread back toward the Mesmer, single, under the midpoint.",
      "The gain: past the midpoint every mote is a pair, 2 for 1; twelve rise from the hand into the Mesmer's head as two streams. The split is the whole difference from Energy Drain's triple.",
      "The other case: the foe had no Energy. The thread finds the head, the glyph ring fades, and nothing leaves: no energy-loss, so no energy-gain and no event at all. Only the cast plays.",
    ],
  });
}

// 4 Energy Drain (elite) ----------------------------------------------------------------
{
  const rnd = prng(29);
  rows.push({
    name: "Energy Drain (elite): the foe loses 8 Energy, you gain 3 for each (5e, 1 s, 20 s)",
    elite: true,
    beats: [
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [casting(CASTER, C.friend, 0.6), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 0.7),
      }),
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.target(FOE, 1, 0.6) +
          D.take(FOE, CASTER, rnd, 8, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.35, n: 8 }),
      }),
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.siphon(FOE, CASTER, rnd, { k: 0.9, n: 8, split: 3 }) +
          D.arrive(CASTER, FOE, 24, rnd, 0.5),
      }),
      scene({
        ground: D.eliteSigil(CASTER),
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.take(FOE, CASTER, rnd, 2, "head", 0.7) +
          D.siphon(FOE, CASTER, rnd, { k: 0.8, n: 2, split: 3 }) +
          D.arrive(CASTER, FOE, 6, rnd, 0.4),
      }),
    ],
    captions: [
      "Cast, 1 s: the elite sigil at the Mesmer's feet, the hand ring, the thread to the HEAD and the glyph ring two-thirds formed (a 1 s cast). Energy Tap's cast, faster, with the sigil.",
      "The beat: eight motes off the head (7.6 at rank 12), single on the first half of the thread. The same column as Energy Tap's, two taller.",
      "The gain: past the midpoint every mote is a triple, 3 for 1, and 24 climb from the hand into the Mesmer's head as the flood. Elite reads as more: the sigil, the triple, the two streams.",
      "The other case: the foe had 2 Energy. Two motes leave, two triples arrive, six go in. The count is the event's amount, never the catalog's: a dry foe gives a thin stream, not a lie.",
    ],
  });
}

// 5 Ether Feast -------------------------------------------------------------------------
{
  const rnd = prng(31);
  rows.push({
    name: "Ether Feast: the foe loses 3 Energy, you are healed 56 for each (5e, 1 s, 8 s)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6, 0.35), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 0.7),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), health: 0.35 },
          { ...plain(FOE), health: 0.7 },
        ],
        air:
          D.target(FOE, 1, 0.6) +
          D.take(FOE, CASTER, rnd, 3, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.4, n: 3 }),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), health: 0.65 },
          { ...plain(FOE), health: 0.7 },
        ],
        air:
          D.siphon(FOE, CASTER, rnd, { k: 1.2, n: 3, a: 0.6 }) + D.feast(CASTER, FOE, 3, rnd, 0.75),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1, 0.35), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 1, 0.5),
      }),
    ],
    captions: [
      "Cast, 1 s: Energy Drain's cast without the sigil; the Mesmer is low. The thread to the HEAD, the glyph ring two-thirds formed.",
      "The beat: three motes off the head (a flat 3, the one count on this board that does not scale) and on the thread back, single: nothing splits, because what arrives is not Energy.",
      "The gain is a heal, 168: the three motes rise from the hand under the body's rim into the Mesmer's CHEST, turning the health bar's green on the way, a soft green flash where they land, the bar filling. The one drain that lands below the head.",
      "The other case: the foe had no Energy. No loss, so no heal and no event: the cast alone, the Mesmer still low. The renderer plays nothing at the caster.",
    ],
  });
}

// 6 Leech Signet ------------------------------------------------------------------------
{
  const rnd = prng(37);
  const sealThread = (/** @type {Pt} */ t, /** @type {number} */ a = 1) =>
    D.seal(CASTER, a) + D.thread(chest(CASTER), hand(t, CASTER), 0.45 * a);
  rows.push({
    name: "Leech Signet: interrupt any action; if it was a spell, gain 13 Energy (signet, 1/4 s, 30 s)",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...plain(FOE), health: 0.7 },
          plain(ALLY, C.friend),
        ],
        air: D.casting(FOE, ALLY) + sealThread(FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
        air:
          D.seal(CASTER, 0.8) +
          D.take(FOE, CASTER, rnd, 13, "hand") +
          D.siphon(FOE, CASTER, rnd, { k: 0.4, n: 13, from: "hand" }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
        air:
          D.seal(CASTER, 0.4) +
          D.snap(FOE, ALLY, 0.5) +
          D.siphon(FOE, CASTER, rnd, { k: 1.2, n: 13, from: "hand", a: 0.8 }) +
          D.arrive(CASTER, FOE, 13, rnd, 0.65),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
        air: D.seal(CASTER, 0.8) + D.swing(FOE, ALLY) + D.snap(FOE, ALLY),
      }),
    ],
    captions: [
      "Cast, 1/4 s: the seal at the Mesmer's chest and no hand ring (a signet costs no Energy), the thread from the seal to the foe's HAND. The foe is casting.",
      "The beat on a spell: the snap, the glow torn, 13 motes from the hand on the thread back to the seal's side. Power Drain's beat at half the count, from a seal.",
      "The gain: 13 rise from the hand into the Mesmer's head as two streams while the seal fades. Any mote count over ten is the flood, even from a signet.",
      "The other case: the foe was attacking. The signet interrupts any action, so the snap sits over the swing's steel arc, but an attack has no Energy to give: no motes, no thread back, no gain.",
    ],
  });
}

// 7 Waste Not, Want Not -----------------------------------------------------------------
{
  const rnd = prng(41);
  rows.push({
    name: "Waste Not, Want Not: if the foe is not casting a spell or attacking, gain 12 Energy (5e, 1/4 s, 15 s)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.3), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.still(FOE, CASTER),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air: D.still(FOE, CASTER) + D.siphon(FOE, CASTER, rnd, { k: 0.25, n: 12, loose: true }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air:
          D.still(FOE, CASTER, 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 1.0, n: 12, loose: true }) +
          D.arrive(CASTER, FOE, 12, rnd, 0.6),
      }),
      scene({
        actors: [
          casting(CASTER, C.friend, 0.3),
          { ...plain(FOE), health: 0.7 },
          plain(ALLY, C.friend),
        ],
        air: D.casting(FOE, ALLY) + castTo(CASTER, FOE, rnd),
      }),
    ],
    captions: [
      "Cast, 1/4 s: the hand ring and the thread to the foe's HEAD. The foe is doing nothing: the still, an empty grey ring at the hand where a glow or a steel arc would be.",
      "The test passes: the foe stands idle and twelve motes form in the air round its head, faint and scattered, and gather onto the thread. None rises off the head: the foe loses nothing, the Mesmer takes the waste.",
      "The gain: twelve climb from the hand into the Mesmer's head as two streams, the thread emptying behind them, the still fading at the foe. No loss column anywhere on this row.",
      "The other case: the foe was casting (or swinging). The thread meets the glow and that is all: no Energy, no event, only the cast. The still is what tells the two apart before the result.",
    ],
  });
}

// 8 Tease (elite) -----------------------------------------------------------------------
{
  const rnd = prng(43);
  const Z = 0.8;
  const V = D08;
  const c = /** @type {Pt} */ ([70, 190]);
  const t = /** @type {Pt} */ ([180, 140]);
  const n2 = /** @type {Pt} */ ([240, 190]);
  const n3 = /** @type {Pt} */ ([225, 80]);
  const al = /** @type {Pt} */ ([280, 150]);
  const foesAll = [t, n2, n3];
  const tease = (/** @type {number} */ k, /** @type {number} */ a = 1) =>
    V.take(t, c, rnd, 4, "hand", k, a) +
    V.siphon(t, c, rnd, { k, n: 4, from: "hand", a }) +
    V.take(n2, c, rnd, 4, "hand", k, a) +
    V.siphon(n2, c, rnd, { k, n: 4, from: "hand", a }) +
    V.take(n3, c, rnd, 4, "head", 0.6, a) +
    V.siphon(n3, c, rnd, { k, n: 4, a });
  rows.push({
    name: "Tease (elite): if the foe is using a skill, it and every foe in the area are interrupted and you steal 4 Energy from each (5e, 1/4 s, 20 s)",
    elite: true,
    beats: [
      scene({
        Z,
        ground: V.eliteSigil(c),
        actors: [
          casting(c, C.friend, 0.3),
          ...foesAll.map((b) => ({ ...plain(b), health: 0.7 })),
          plain(al, C.friend),
        ],
        air: V.casting(t, al) + V.swing(n2, al) + castTo(c, t, rnd, "hand", V),
      }),
      scene({
        Z,
        ground: V.eliteSigil(c) + V.area(t, 109, 0.8),
        actors: [
          plain(c, C.friend),
          ...foesAll.map((b) => ({ ...plain(b), health: 0.7 })),
          plain(al, C.friend),
        ],
        air: tease(0.35),
      }),
      scene({
        Z,
        ground: V.eliteSigil(c) + V.area(t, 109, 0.4),
        actors: [
          plain(c, C.friend),
          ...foesAll.map((b) => ({ ...plain(b), health: 0.7 })),
          plain(al, C.friend),
        ],
        air:
          V.snap(t, al, 0.5) + V.snap(n2, al, 0.5) + tease(1.3, 0.8) + V.arrive(c, t, 12, rnd, 0.6),
      }),
      scene({
        Z,
        ground: V.eliteSigil(c),
        actors: [
          casting(c, C.friend, 0.3),
          ...foesAll.map((b) => ({ ...plain(b), health: 0.7 })),
          plain(al, C.friend),
        ],
        air: V.still(t, c) + V.swing(n2, al) + castTo(c, t, rnd, "hand", V),
      }),
    ],
    captions: [
      "Cast, 1/4 s, at 0.8x for the room: the elite sigil and the thread to the target's HAND. The target casts at our ally; a second foe swings; a third stands idle, all three in the area.",
      "The beat: the area, 109 u, flashes once round the target, and every foe in it is snapped where it was doing something (the caster's hand, the swinger's hand); the idle one has nothing to snap, so its four motes leave the HEAD. Three threads, four motes each.",
      "The gain: twelve motes converging on one hand and climbing into the head as two streams (Arcane Conundrum's payback, inverted: this one is the Mesmer's). The snaps grey, the area fading.",
      "The other case: the target was using nothing (the still). Then nothing happens to anyone, not even the swinging foe beside it: no interrupt, no steal, no event. The cast alone.",
    ],
  });
}

// 9 Feedback ----------------------------------------------------------------------------
{
  const rnd = prng(47);
  rows.push({
    name: "Feedback: the foe loses one enchantment; if one was removed, it loses 9 Energy (10e, 1 s, 30 s)",
    beats: [
      scene({
        ground: D.enchRing(FOE),
        actors: [casting(CASTER, C.friend, 0.6), { ...plain(FOE), health: 0.7, enchanted: true }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 0.7),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air: D.target(FOE, 1, 0.5) + D.strip(FOE, rnd, 1.4),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
        air: D.strip(FOE, rnd, 1.6, 0.5) + D.take(FOE, CASTER, rnd, 9, "head", 0.8),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), { ...plain(FOE), health: 0.7 }],
        air: castTo(CASTER, FOE, rnd) + D.target(FOE, 1, 0.5),
      }),
    ],
    captions: [
      "Cast, 1 s: the hand ring, the thread to the HEAD, the glyph ring two-thirds formed; the foe wears the renderer's brass enchantment ring at the feet and its brass body ring.",
      "The strip: the brass ring lifts, cracks and flies as shards round the body (Shatter Enchantment's beat without the spark: nothing is hurt). The body ring is gone.",
      "The loss: nine motes rise off the head and go nowhere. No thread back, no arrival, nothing at the Mesmer: Feedback is the one drain on this board that takes nothing for itself. Lost, not stolen.",
      "The other case: the foe had no enchantment. Nothing is removed, so nothing is lost: no status-removed, no energy-loss, no event. The cast plays alone, 10 Energy spent.",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: a head drain splitting, an interrupt drain, a leech worn, a feast. @param {Rnd} rnd */
const kitOn = (rnd) =>
  scene({
    actors: [
      { ...plain(CASTER, C.friend), health: 0.5 },
      { ...hexed(FOE, D.leechMark(FOE, { rnd })), health: 0.7 },
      { ...plain(F2), health: 0.65 },
      { ...plain(F3), health: 0.7 },
    ],
    air:
      D.take(FOE, CASTER, rnd, 6, "head", 0.6) +
      D.siphon(FOE, CASTER, rnd, { k: 0.7, n: 6, split: 2 }) +
      D.casting(F2, CASTER, 0.5) +
      D.take(F2, CASTER, rnd, 4, "hand") +
      D.siphon(F2, CASTER, rnd, { k: 0.3, n: 4, from: "hand" }) +
      D.still(F3, CASTER) +
      D.feast(CASTER, FOE, 3, rnd, 0.7),
  });

/** The four endings side by side at 2.4x: head loss, hand tear, the gain, the feast. */
const endings = () => {
  const rnd = prng(500);
  const y = 150;
  const xs = [32, 94, 156, 218];
  const far = /** @type {Pt} */ ([-200, 60]);
  const b = xs.map((x) => /** @type {Pt} */ ([x, y]));
  return scene({
    Z: 1.5,
    actors: [
      { ...plain(b[0]), health: 0.7, bar: false },
      { ...plain(b[1]), health: 0.7, bar: false },
      { ...plain(b[2], C.friend), bar: false },
      { ...plain(b[3], C.friend), health: 0.5, bar: false },
    ],
    air:
      arcaneDrainVocab(1.5).take(b[0], far, rnd, 8, "head", 0.7) +
      arcaneDrainVocab(1.5).casting(b[1], far, 0.5) +
      arcaneDrainVocab(1.5).take(b[1], far, rnd, 8, "hand") +
      arcaneDrainVocab(1.5).arrive(b[2], far, 13, rnd, 0.6) +
      arcaneDrainVocab(1.5).feast(b[3], far, 3, rnd, 0.75),
  });
};

/** The stack: the leech pane in a fan with Domination's and the hex board's panes, at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([110, 128]);
  const rnd = prng(501);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, health: 0.5 },
        { under: "", over: D2.mark(b, "backfire", { fan: 2, rnd }).over },
        { under: "", over: D2.mark(b, "worry", { fan: 1, rnd }).over },
        D2.leechMark(b, { rnd, lit: true }),
      ),
    ],
    ground: D2.enchRing(b),
    air:
      D2.casting(b, /** @type {Pt} */ ([b[0] - 200, b[1] + 60]), 0.6) +
      D2.take(b, /** @type {Pt} */ ([b[0] - 200, b[1] + 60]), rnd, 10, "head", 0.6),
  });
};

/** A 4v4 at game zoom, 1 px per unit. @param {Rnd} rnd */
const crowd = (rnd) => {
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
    ground: D1.enchRing(e3, 0.6, 1.4, rnd),
    actors: [
      casting(f1),
      { ...plain(f2, C.friend), health: 0.5 },
      { ...plain(f3, C.friend, 0.7) },
      { ...plain(f4, C.friend) },
      { ...hexed(e1, D1.leechMark(e1, { rnd, lit: true })), health: 0.6 },
      { ...plain(e2), health: 0.55 },
      { ...plain(e3), health: 0.7 },
      { ...plain(e4), health: 0.65 },
    ],
    air:
      D1.casting(e1, f4, 0.6) +
      D1.take(e1, f1, rnd, 10, "head", 0.6) +
      D1.siphon(e1, f1, rnd, { k: 0.5, n: 13 }) +
      D1.casting(e2, f2, 0.4) +
      D1.take(e2, f3, rnd, 13, "hand") +
      D1.siphon(e2, f3, rnd, { k: 0.4, n: 13, from: "hand" }) +
      D1.take(e3, f4, rnd, 9, "head", 0.8) +
      D1.take(e4, f2, rnd, 3, "head", 0.6) +
      D1.siphon(e4, f2, rnd, { k: 0.6, n: 3 }) +
      D1.feast(f2, e4, 3, rnd, 0.7) +
      D1.arrive(f1, e1, 13, rnd, 0.3),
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
const HEADS = ["cast", "the beat / the test", "the gain", "the other case"];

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
  "Floors: the kit (a head drain splitting, an interrupt drain torn from the hand, a leech worn, a still, a feast) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the plum edges hold the thread and every mote; the snap's pink and the cast glow's grey carry the hand. The green of the feast is the health bar's and reads as it does.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: lilac motes on sand lean on their plum edge; the thread's three violet squares mark it where the hairline thins. The still's grey ring needs its plum ring under it here.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the plum sinks and the glass carries: motes, thread highlight, pane. The torn glow's warm slivers are the brightest thing at the hand.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the family's best floor, lilac and glass on near-black; the columns off the heads and into them are the brightest marks on the board.`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: the four endings at 1.5x, the leech pane at 3.6x, the stack with Domination and the hex board at 2.4x, and a 4v4 at game zoom",
    [
      [
        endings(),
        "left to right at 1.5x: a plain drain (motes rising off the head), an interrupt drain (the snap, the glow torn, the slivers leaving the hand), the gain (13 climbing from the hand into the head as two streams), the feast (green into the chest).",
        STUDY,
      ],
      [
        (() => {
          const V = arcaneDrainVocab(3.6);
          const sl = V.slot([0, 0]);
          const b = /** @type {Pt} */ ([125 - sl[0], 120 - sl[1]]);
          return (
            V.leechMark(b, { rnd }).over +
            V.mark(/** @type {Pt} */ ([40 - sl[0], 120 - sl[1]]), "flux", { rnd }).over +
            V.mark(/** @type {Pt} */ ([210 - sl[0], 120 - sl[1]]), "worry", { rnd }).over +
            text(18, 200, "Power Flux", 8, C.inkDim) +
            text(103, 200, "Power Leech", 8, C.inkDim) +
            text(190, 200, "Wastrel's", 8, C.inkDim)
          );
        })(),
        "the leech pane at 3.6x between two hex-board panes: a cup with two motes rising out of it, gold-edged (the elite). Power Flux beside it is the other Inspiration-adjacent pane the hex board drew; the cup is the only glyph on a pane that pours upward.",
        STUDY,
      ],
      [
        stackClose(),
        "the stack at 2.4x: Backfire and Wastrel's Worry fanned up and left, Power Leech in front, lit, as the foe casts; ten motes off the head and the brass enchantment ring untouched at the feet. Three panes in one slot; the gold edge finds the leech.",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): a leech triggering on one foe with its thread to our caster, a Leech Signet tearing a second foe's cast toward our third, Feedback's ring flying and motes rising on the third, our second feasting on the fourth.",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const still1 = scene({
    actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }],
    air:
      D.target(FOE, 1, 0.7) +
      D.take(FOE, CASTER, rnd, 8, "head", 0.5) +
      D.siphon(FOE, CASTER, rnd, { k: 0.75, n: 8, split: 3 }) +
      D.arrive(CASTER, FOE, 24, rnd, 0.5),
  });
  const still2 = scene({
    actors: [plain(CASTER, C.friend), { ...plain(FOE), health: 0.7 }, plain(ALLY, C.friend)],
    air:
      D.take(FOE, CASTER, rnd, 25, "hand") +
      D.siphon(FOE, CASTER, rnd, { k: 0.7, n: 25, from: "hand" }) +
      D.arrive(CASTER, FOE, 25, rnd, 0.5),
  });
  const still3 = scene({
    actors: [
      { ...plain(CASTER, C.friend), health: 0.5 },
      { ...plain(FOE), health: 0.7 },
    ],
    air:
      D.take(FOE, CASTER, rnd, 3, "head", 0.5) +
      D.siphon(FOE, CASTER, rnd, { k: 0.7, n: 3 }) +
      D.feast(CASTER, FOE, 3, rnd, 0.75),
  });
  const still4 = scene({
    actors: [
      plain(CASTER, C.friend),
      { ...hexed(FOE, D.leechMark(FOE, { rnd, lit: true })), health: 0.7 },
      plain(ALLY, C.friend),
    ],
    air:
      D.casting(FOE, ALLY) +
      D.take(FOE, CASTER, rnd, 10, "head", 0.5) +
      D.siphon(FOE, CASTER, rnd, { k: 0.6, n: 13 }) +
      D.arrive(CASTER, FOE, 13, rnd, 0.5),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: a plain drain, an interrupt drain, the feast and a leech trigger as single frames",
    [
      [
        still1,
        "reduced motion, Energy Drain as one frame, 300 ms: the glyph ring whole, the loss column held at mid-height, the thread with singles on the near half and triples on the far, the flood held half-way from hand to head. Then the worn frame: nothing.",
        STUDY,
      ],
      [
        still2,
        "reduced motion, Power Drain as one frame: the snap, the torn slivers, the stream the whole length of the thread and the two streams half-way in, 300 ms, then nothing. The count is still one a point.",
        STUDY,
      ],
      [
        still3,
        "reduced motion, Ether Feast as one frame: three motes off the head, three on the thread, three green at the chest with the flash, the bar already full. 300 ms.",
        STUDY,
      ],
      [
        still4,
        "reduced motion, a Power Leech trigger as one frame: the pane lit, the glow whole (the spell went through), the loss column and the thread held, the first motes half-way from hand to head. 300 ms, then the worn pane again.",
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
    "#5273 Mesmer slice 5, board A: Inspiration Magic, the energy drains. Energy leaves the foe and falls into the Mesmer",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, endings 1.5x, the leech pane 3.6x, Tease 0.8x, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12, rounded`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · pink ${ARCANE.pink} (the snap) · plum ${ARCANE.plum} (every edge) · mote ${ARCANE.mote} (Energy) · heal ${HEAL} (the feast) · cast glow ${ARCANE.castGlow} (the torn slivers) · weary ${ARCANE.weary} (the still)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · brass #e8c27a its enchantment ring · gold #d4a72c the elite sigil and the leech pane's edge · nothing shakes, nothing is red or blue",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, in the area 109 u · mote 2.8 u, one a point; split past the midpoint; the flood past ten · loss 14 u off the head, gain hand to head · feast into the chest · still ring 3.4 u · pane 5.2×7.2 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-drains-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
