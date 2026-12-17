// The Arcane statuses study board: Mesmer slice 2 of #5273, the sixteen
// Domination Magic hexes, each worn as a pane of glass beside the head.
// Row 0 is the language (the pane, its three silhouettes, the trigger, the
// places), then a row of four beats per hex (the cast / the mark forms,
// worn, the trigger or the arrival, the end beat or the other case), then
// the floors, the glyphs at 3.6x with a 4v4 at game zoom, and the stack
// with the reduced-motion stills. The shapes live in
// `arcane-status-vocab.mjs`; `node scripts/assets/5273-arcane-statuses-study.mjs`
// writes docs/art/5273-arcane-statuses-study.png.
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
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-status-vocab.mjs").Glyph} Glyph */
/** @typedef {import("./arcane-status-vocab.mjs").MarkOpts} MarkOpts */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = arcaneStatusVocab(S);
const K2 = arcaneStatusVocab(2.4); // the close-ups
const K1 = arcaneStatusVocab(1); // game zoom
const K36 = arcaneStatusVocab(3.6); // the glyph sheet
const { u, BODY, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, R, hand, head } = K;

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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, bar?: boolean }} Actor */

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
/** A hexed foe at `b` wearing the Arcane hex `glyph`. @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o] @param {Partial<Actor>} [more] */
const hx = (b, glyph, o = {}, more = {}) => ({ ...hexed(b, K.mark(b, glyph, o)), ...more });
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const ALLY = /** @type {Pt} */ ([112, 92]); // ours, blue
const FOE = /** @type {Pt} */ ([168, 116]);
const ADJ = /** @type {Pt} */ ([212, 152]); // adjacent to the foe (41 u)
const NEAR = /** @type {Pt} */ ([226, 78]); // nearby, not adjacent (49 u)
const NEAR2 = /** @type {Pt} */ ([134, 176]); // nearby on the other side (49 u)

/** The cast beat: the caster's hand ring, the thread, the pane forming. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const castBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [casting(CASTER), hx(FOE, g, { k: 0.5, rnd, ...o }), ...others],
    air: K.castHex(CASTER, FOE, rnd),
  });
/** The end beat: the pane fading, dust falling to the feet. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const leaveBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [plain(CASTER, C.friend), hx(FOE, g, { a: 0.4, rnd, ...o }), ...others],
    air: K.leave(FOE, rnd, 0.6),
  });

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const t1 = /** @type {Pt} */ ([48, 128]),
    t2 = /** @type {Pt} */ ([125, 128]),
    t3 = /** @type {Pt} */ ([202, 128]);
  const pb = /** @type {Pt} */ ([118, 125]);
  rows.push({
    name: "Arcane, worn: the hex is a pane of glass hung beside the head; three silhouettes, one trigger, nothing on the ground",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(FOE), over: K.pane(head(FOE), 11, 9, 1, 0.9) },
          hx(ADJ, "backfire", { rnd }),
        ],
        air: K.thread(hand(CASTER, FOE), head(FOE)),
      }),
      scene({
        Z: 2.4,
        actors: [
          hexed(t1, K2.mark(t1, "backfire", { rnd })),
          hexed(t2, K2.mark(t2, "diversion", { kind: "cocked", rnd })),
          hexed(t3, K2.mark(t3, "ignorance", { kind: "frosted", rnd })),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "backfire", { k: 0.6, rnd }, { health: 0.55 }),
          hx(ADJ, "diversion", { kind: "cocked", a: 0, rnd }, { cast: 0.5 }),
        ],
        air: K.shatter(FOE, rnd, 1.0) + K.shatter(ADJ, rnd, 1.3, 1, false) + K.bind(ADJ, 0.6),
      }),
      scene({
        Z: 2.4,
        actors: [hx(pb, "backfire", { rnd }, { health: 0.6 })],
        air:
          K2.spark(head(pb), 3.6) +
          K2.snap(pb, [pb[0] + 60, pb[1] + 20]) +
          K2.drain(pb, 2, rnd, 0.6) +
          limitRing(pb, 2.4),
      }),
    ],
    captions: [
      "the strike's pane (left foe) forms round the head point and is gone in a beat; the hex's pane (right) hangs at the right shoulder slot, half the size, plum-edged, and stays. The violet halo above says hexed; the pane says Arcane",
      "the three silhouettes (2.4x): whole, a recurring hex, it shatters and forms again (Backfire); cocked, leaning hard with a hairline in it, a one-shot that shatters once (Diversion); frosted, matte glass, passive (Ignorance)",
      "one trigger for all: the pane flashes and shatters toward the head; what the hex does is drawn where it happens. Left, damage is a pink spark at the head and the bar drops; right, the one-shot is gone and the coil becomes a ring",
      "the places (2.4x): the pane at the slot, damage at the head point, the snap at the casting hand (a spell fails), energy as motes off the head. Nothing under the feet but the dust of an end; nothing past the dashed r+6",
    ],
  });
}

// 1 Backfire --------------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Backfire: whenever the foe casts a spell, it takes damage; the cast turned back",
    beats: [
      castBeat("backfire", rnd),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "backfire", { rnd }), plain(ALLY, C.friend)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "backfire", { k: 0.4, rnd }, { cast: 0.5, health: 0.5 }),
          plain(ALLY, C.friend),
        ],
        air: K.turnedBack(FOE, ALLY) + K.shatter(FOE, rnd, 1.0),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "backfire", { k: 0.7, rnd }, { health: 0.5 }),
          plain(ALLY, C.friend, 0.65),
        ],
        air: K.shatter(FOE, rnd, 1.6, 0.5),
      }),
    ],
    captions: [
      "the cast: the glyph ring at the hand, the thread of thought to the slot, the pane forming there with the hook glyph (the cast turned back). Nothing travels",
      "worn 10 s: the whole pane, hook up. At rest it does nothing; the foe has to cast",
      "the foe casts on our ally: its own hand's glow runs back up a pink thread into its head, the pane shatters toward the head and the spark is the damage (119). The cast is not interrupted: the bar keeps filling",
      "a beat later the spell has landed on the ally anyway, the shards are falling, and the pane is forming again: recurring. Each cast repeats the beat; the hex ends on time, never by triggering",
    ],
  });
}

// 2 Empathy ---------------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Empathy: whenever the foe attacks, it takes damage; the blow turned back",
    beats: [
      castBeat("empathy", rnd),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "empathy", { rnd }), plain(ALLY, C.friend)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "empathy", { k: 0.4, rnd }, { health: 0.6 }),
          plain(ALLY, C.friend, 0.7),
        ],
        air: K.blowBack(FOE, ALLY) + K.shatter(FOE, rnd, 1.0),
      }),
      leaveBeat("empathy", rnd, {}, [plain(ALLY, C.friend, 0.7)]),
    ],
    captions: [
      "the cast as every Arcane hex: hand ring, thread, the pane forming at the slot. The glyph is a sword, blade and guard",
      "worn 5..13 s: whole pane, sword up; the foe is a melee fighter, so it will swing",
      "the swing: a steel-white arc at the foe's hand (the attack, #3191's) and the same arc mirrored as a pink slash across its own head; the pane shatters, the spark is the damage (39). The swing itself lands",
      "the end: the hex runs out; the pane goes thin and dissolves into three dust motes that fall to the feet, where a lilac dust ellipse settles for a moment (the strike boards' aftermath)",
    ],
  });
}

// 3 Wastrel's Worry -------------------------------------------------------------------
{
  const rnd = prng(103);
  rows.push({
    name: "Wastrel's Worry: after 3 s the foe takes damage, unless it used a skill; sand running in a cocked pane",
    beats: [
      castBeat("worry", rnd, { kind: "cocked" }),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "worry", { kind: "cocked", fill: 0.5, rnd })],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "worry", { kind: "cocked", fill: 1, k: 0.3, rnd }, { health: 0.55 }),
        ],
        air: K.shatter(FOE, rnd, 1.0),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "worry", { kind: "cocked", fill: 0.6, a: 0.4, rnd }, { cast: 0.4 }),
          plain(ALLY, C.friend),
        ],
        air: K.casting(FOE, ALLY) + K.leave(FOE, rnd, 0.5),
      }),
    ],
    captions: [
      "the cast; the pane is cocked (leaning hard, a hairline in it): it will shatter once. The glyph is an hourglass",
      "worn, 1.5 s in: the lower half of the pane has filled with lilac, the sand running. The fill is the only Arcane mark that moves while worn",
      "3 s: the pane is full and shatters; the spark is the damage (20..84, the same to adjacent foes: none here), and the hex is over. No reform: the cocked pane is gone",
      "the other case: the foe uses a skill (the hand glow) before the sand runs out. The pane dissolves to dust at once, no damage, no shatter: a quiet end tells the player it was wasted",
    ],
  });
}

// 4 Wastrel's Demise ------------------------------------------------------------------
{
  const rnd = prng(104);
  rows.push({
    name: "Wastrel's Demise: 8 damage a second for 5 s, to it and adjacent, ending early if the foe uses a skill",
    beats: [
      castBeat("demise", rnd),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "demise", { lit: true, rnd }, { health: 0.7 })],
        air: K.spark(head(FOE), 2.4, 0.9),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "demise", { lit: true, crack: 1, rnd }, { health: 0.45 }),
        ],
        air: K.spark(head(FOE), 3.0, 0.9),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "demise", { a: 0.4, crack: 1, rnd }, { cast: 0.4, health: 0.45 }),
          plain(ALLY, C.friend),
        ],
        air: K.casting(FOE, ALLY) + K.leave(FOE, rnd, 0.5),
      }),
    ],
    captions: [
      "the cast; the glyph is the hourglass with the lower bulb filled: the sand already ran. Whole pane: it pulses, it does not shatter",
      "the pulse, once a second: the pane flashes (glass white in a pink ring) and a small spark at the head takes the damage; the bar drops a step. No shards: the pane holds",
      "the fourth pulse: the pane has cracked with the beats, the spark a touch larger. Five pulses, then it ends on time",
      "the other case: the foe uses a skill; the hex ends early. The pane dissolves to dust mid-pulse, no final damage. Worry and Demise are the two Arcane marks that reward a foe for acting",
    ],
  });
}

// 5 Mind Wrack ------------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Mind Wrack: each of the caster's other Mesmer skills on the foe costs it energy; at zero, damage and the end",
    beats: [
      castBeat("wrack", rnd),
      scene({ actors: [plain(CASTER, C.friend), hx(FOE, "wrack", { rnd })] }),
      scene({
        actors: [casting(CASTER, C.friend, 0.9), hx(FOE, "wrack", { crack: 1.5, lit: true, rnd })],
        air:
          K.handRing(CASTER, FOE, rnd) +
          K.thread(hand(CASTER, FOE), head(FOE)) +
          K.glyphRing(head(FOE), 9, 1, 0.9) +
          K.drain(FOE, 1, rnd, 0.5),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "wrack", { k: 0.2, crack: 3, rnd }, { health: 0.5 }),
        ],
        air: K.shatter(FOE, rnd, 1.1) + K.leave(FOE, rnd, 0.3),
      }),
    ],
    captions: [
      "the cast; the glyph is a web, three hairlines from the centre: a mind starting to crack",
      "worn 5..33 s: the whole pane, web up. On its own it does nothing",
      "the caster's Energy Burn lands (the strike board's glyph ring at the head): the pane flashes, one mote leaves the head (1 energy), and a crack grows in the pane. Each Mesmer skill adds a crack",
      "the foe reaches zero energy: the pane shatters for real, the spark is the damage (15..83), and the hex ends: the last shards fall as dust. A hex that ends by triggering, like the cocked ones, but it took many beats",
    ],
  });
}

// 6 Overload --------------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Overload: if the foe is using a skill as the hex lands, damage to it and adjacent foes; worn, -3 health degeneration",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          hx(FOE, "overload", { k: 0.6, crack: 2, rnd }, { cast: 0.5 }),
          plain(ADJ),
          plain(ALLY, C.friend),
        ],
        air: K.castHex(CASTER, FOE, rnd) + K.casting(FOE, ALLY),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "overload", { k: 0.3, rnd }, { cast: 0.7, health: 0.5 }),
          plain(ADJ, C.foe, 0.6),
          plain(ALLY, C.friend),
        ],
        air: K.shatter(FOE, rnd, 1.0) + K.echo(FOE, [ADJ], 0.7),
      }),
      scene({
        actors: [casting(CASTER), hx(FOE, "overload", { k: 0.6, rnd }), plain(ADJ)],
        air: K.castHex(CASTER, FOE, rnd),
      }),
      leaveBeat("overload", rnd, {}, [plain(ADJ)]),
    ],
    captions: [
      "the cast on a foe mid-skill: the pane forms already cracked, the burst glyph on it. The thread reaches the slot while the foe's hand still glows",
      "the land: the pane shatters at once, the spark is the damage, and the strike board's echo carries 11..47 to the adjacent foe (15..63 to it). The pane stays: the hex is more than the delivery",
      "the other case: the foe is idle; no damage. The pane forms whole and sits its 5 s while the foe bleeds -3 health pips: the bar's own degeneration tick, nothing drawn by the mark",
      "the end: the pane dissolves to dust after 5 s. The player reads the difference at the first frame: cracked means it hit",
    ],
  });
}

// 7 Diversion -------------------------------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Diversion: the next skill the foe uses takes 47 s longer to recharge; the coil becomes a ring",
    beats: [
      castBeat("diversion", rnd, { kind: "cocked" }),
      scene({ actors: [plain(CASTER, C.friend), hx(FOE, "diversion", { kind: "cocked", rnd })] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "diversion", { kind: "cocked", k: 0.3, rnd }, { cast: 0.6 }),
          plain(ALLY, C.friend),
        ],
        air: K.casting(FOE, ALLY) + K.shatter(FOE, rnd, 1.0, 1, false) + K.bind(FOE, 0.5),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(ALLY, C.friend)],
        air: K.bind(FOE, 1.0, 0.7) + K.leave(FOE, rnd, 0.8),
      }),
    ],
    captions: [
      "the cast; cocked pane, the glyph an open coil with a barb: the recharge",
      "worn 6 s: cocked, waiting for the next skill. No fill: Diversion does not run out on its own in a way the player needs to watch",
      "the foe uses a skill: the pane shatters with no spark (no damage) and the coil grows into a glyph ring round the head, the mind being bound. The skill itself goes off",
      "the ring sinks into the head and is gone with the dust: the skill is recharging the long way. The health bar never moves in this row: Diversion costs time, not health",
    ],
  });
}

// 8 Shame -----------------------------------------------------------------------------
{
  const rnd = prng(108);
  const FOE_ALLY = NEAR;
  rows.push({
    name: "Shame: the next spell the foe casts on its own side fails, and the caster steals energy",
    beats: [
      castBeat("shame", rnd, { kind: "cocked" }, [plain(FOE_ALLY)]),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "shame", { kind: "cocked", rnd }),
          plain(FOE_ALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "shame", { kind: "cocked", k: 0.3, rnd }, { cast: 0.5 }),
          plain(FOE_ALLY, C.foe, 0.5),
        ],
        air:
          K.fail(FOE, FOE_ALLY) +
          K.shatter(FOE, rnd, 1.0, 1, false) +
          K.steal(FOE, CASTER, rnd, 0.3),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(FOE_ALLY, C.foe, 0.5)],
        air: K.steal(FOE, CASTER, rnd, 0.95) + K.leave(FOE, rnd, 0.8),
      }),
    ],
    captions: [
      "the cast; cocked pane, the glyph a bar over a small red dot: the foe's spell on its own side (red is the foe's side, kept to a dot)",
      "worn 6 s: cocked; the foe's wounded ally stands by. The player can guess what it will cast",
      "the foe casts a heal on its ally: the snap at its hand (the strike board's interrupt mark, the spell fails), the pane shatters with no spark, and three motes leave its head on a thread toward the caster",
      "the motes arrive at the caster's hand: the stolen energy, drawn to the caster only because the caster receives it. The ally was never healed; the hex is gone",
    ],
  });
}

// 9 Guilt -----------------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Guilt: the next spell the foe casts on our side fails, and the caster steals energy",
    beats: [
      castBeat("guilt", rnd, { kind: "cocked" }, [plain(ALLY, C.friend)]),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "guilt", { kind: "cocked", rnd }),
          plain(ALLY, C.friend),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "guilt", { kind: "cocked", k: 0.3, rnd }, { cast: 0.5 }),
          plain(ALLY, C.friend),
        ],
        air:
          K.fail(FOE, ALLY) + K.shatter(FOE, rnd, 1.0, 1, false) + K.steal(FOE, CASTER, rnd, 0.3),
      }),
      scene({
        Z: 2.4,
        actors: [
          hexed([70, 125], K2.mark([70, 125], "shame", { kind: "cocked", rnd })),
          hexed([180, 125], K2.mark([180, 125], "guilt", { kind: "cocked", rnd })),
        ],
      }),
    ],
    captions: [
      "the cast; the glyph is the same bar over a small blue dot: the foe's spell on our side. Shame and Guilt are twins, told apart by the dot",
      "worn 6 s: cocked, our ally in range",
      "the foe casts a spell on our ally: the same beat as Shame, snap, shatter without a spark, motes to the caster. The spell fails before it reaches the ally",
      "the twins at 2.4x: Shame (left, red dot) and Guilt (right, blue dot). The dots are 1.3 u, the only red and blue on any Arcane mark, and never on the ground",
    ],
  });
}

// 10 Mistrust -------------------------------------------------------------------------
{
  const rnd = prng(110);
  rows.push({
    name: "Mistrust: the next spell on one of our allies fails and deals 50 damage to the foe and 38 to nearby foes",
    beats: [
      castBeat("mistrust", rnd, { kind: "cocked" }, [
        plain(ALLY, C.friend),
        plain(NEAR),
        plain(NEAR2),
      ]),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "mistrust", { kind: "cocked", rnd }),
          plain(ALLY, C.friend),
          plain(NEAR),
          plain(NEAR2),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "mistrust", { kind: "cocked", k: 0.3, rnd }, { cast: 0.5, health: 0.6 }),
          plain(ALLY, C.friend),
          plain(NEAR, C.foe, 0.65),
          plain(NEAR2, C.foe, 0.65),
        ],
        air: K.fail(FOE, ALLY) + K.shatter(FOE, rnd, 1.0) + K.echo(FOE, [NEAR, NEAR2], 0.7),
      }),
      leaveBeat("mistrust", rnd, { kind: "cocked" }, [
        plain(ALLY, C.friend),
        plain(NEAR),
        plain(NEAR2),
      ]),
    ],
    captions: [
      "the cast; cocked pane, the glyph a bar with a pink spark under it: the spell fails and it hurts",
      "worn 6 s: cocked; two more foes within nearby range (81 u), our ally in the foe's reach",
      "the foe casts on our ally: snap at the hand, the pane shatters with a spark (the damage), and the echo steps toward both nearby foes for their 38. One beat holds all three reads",
      "the other end: 6 s pass with no spell on our side; the pane dissolves to dust. A cocked pane that was never sprung",
    ],
  });
}

// 11 Ignorance ------------------------------------------------------------------------
{
  const rnd = prng(111);
  rows.push({
    name: "Ignorance: the foe cannot use signets; a frosted pane",
    beats: [
      castBeat("ignorance", rnd, { kind: "frosted" }),
      scene({ actors: [plain(CASTER, C.friend), hx(FOE, "ignorance", { kind: "frosted", rnd })] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "ignorance", { kind: "frosted", lit: true, rnd }),
        ],
        air: K.signetBarred(FOE),
      }),
      leaveBeat("ignorance", rnd, { kind: "frosted" }),
    ],
    captions: [
      "the cast; the pane frosted (matte lilac over the glass, the highlight dull): a passive hex, nothing will trigger. The glyph is a signet's seal, grey, barred",
      "worn 8..18 s: frosted, still. Its whole job is to be seen on the foe's status row",
      "the other case: the foe tries a signet; the renderer refuses it, and the study shows why: the grey seal at its chest, barred pink, and the pane flashes once. No shatter: the pane is not spent",
      "the end: the frost dissolves to dust like any pane. Ignorance, the Conundrum's slowing and Power Flux's degeneration are the three frosted marks",
    ],
  });
}

// 12 Panic (elite) --------------------------------------------------------------------
{
  const rnd = prng(112);
  const grp = [FOE, ADJ, NEAR];
  rows.push({
    name: "Panic (elite): the foe and all nearby foes are hexed; whenever one uses a skill, the others are interrupted",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          ...grp.map((b) => hx(b, "panic", { k: 0.5, elite: true, rnd }, { elite: true })),
        ],
        air: K.castHex(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), ...grp.map((b) => hx(b, "panic", { rnd }))],
        air: K.link(grp, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "panic", { lit: true, rnd }, { cast: 0.7 }),
          hx(ADJ, "panic", { lit: true, rnd }, { cast: 0.4 }),
          hx(NEAR, "panic", { lit: true, rnd }, { cast: 0.5 }),
          plain(ALLY, C.friend),
        ],
        air: K.link(grp, 1, true) + K.casting(FOE, ALLY) + K.snap(ADJ, ALLY) + K.snap(NEAR, ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), ...grp.map((b) => hx(b, "panic", { crack: 1, rnd }))],
        air: K.link(grp, 0.8),
      }),
    ],
    captions: [
      "the cast: one thread to the target, and a pane forms on it and on every nearby foe at once, each with the gold edge of an elite's first second. The glyph is three linked dots: minds sharing one panic",
      "worn 1..8 s: the panes are linked by a dashed violet hairline from slot to slot, the shared mind. The link is the only Arcane shape that spans bodies while worn",
      "one foe casts: the link flashes pink, every pane flashes, and the snap lands at the hand of each OTHER foe that was casting. The one who acted is not interrupted; the panes hold (recurring)",
      "after: the panes stay, cracked a step, the link back to violet; the next skill any of them uses does it again. The whole group ends on time, each pane to dust",
    ],
  });
}

// 13 Enchanter's Conundrum (elite) ----------------------------------------------------
{
  const rnd = prng(113);
  rows.push({
    name: "Enchanter's Conundrum (elite): the foe casts enchantments slower; if unenchanted when hexed, damage to it and adjacent",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          {
            ...hx(FOE, "conundrum", { kind: "frosted", k: 0.5, elite: true, rnd }),
            enchanted: true,
            elite: true,
          },
          plain(ADJ),
        ],
        air: K.castHex(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...hx(FOE, "conundrum", { kind: "frosted", rnd }, { cast: 0.3 }), enchanted: true },
          plain(ADJ),
        ],
        air: K.slowed(FOE, FOE),
      }),
      scene({
        actors: [
          casting(CASTER, C.friend, 0.95),
          hx(
            FOE,
            "conundrum",
            { kind: "frosted", k: 0.4, elite: true, rnd },
            { elite: true, health: 0.5 },
          ),
          plain(ADJ, C.foe, 0.6),
        ],
        air: K.castHex(CASTER, FOE, rnd, 0.6) + K.shatter(FOE, rnd, 1.0) + K.echo(FOE, [ADJ], 0.7),
      }),
      leaveBeat("conundrum", rnd, { kind: "frosted" }, [plain(ADJ)]),
    ],
    captions: [
      "the cast on an enchanted foe (brass ring): a frosted pane with a brass glyph, the enchantment ring in miniature with a knot through it, and the gold edge. No damage here",
      "worn 10 s: the foe casts an enchantment on itself and it drags: the cast glow frosted grey and a second, lagging progress arc under the first. The cast bar fills at half speed",
      "the other case: the foe wore no enchantment as the hex landed: the pane forms and shatters in the same beat, the spark is the damage (10..82) and the echo carries 7..61 to the adjacent foe. Then it is worn as on the left",
      "the end: the frost dissolves to dust after 10 s. The brass knot is the one brass on an Arcane mark; it says enchantment and nothing else",
    ],
  });
}

// 14 Price of Pride -------------------------------------------------------------------
{
  const rnd = prng(114);
  rows.push({
    name: "Price of Pride: the next elite skill the foe uses costs it energy; a cocked, gold-edged pane",
    beats: [
      castBeat("pride", rnd, { kind: "cocked", elite: true }),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "pride", { kind: "cocked", elite: true, rnd })],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "pride", { kind: "cocked", elite: true, k: 0.4, lit: true, rnd }, { cast: 0.8 }),
          plain(ALLY, C.friend),
        ],
        air:
          K.eliteUsed(FOE) +
          K.casting(FOE, ALLY) +
          K.shatter(FOE, rnd, 1.0) +
          K.drain(FOE, 3, rnd, 0.6),
      }),
      leaveBeat("pride", rnd, { kind: "cocked", elite: true }),
    ],
    captions: [
      "the cast; a cocked pane with a thin gold edge (not an elite itself: the gold says it watches for one) and a crown glyph in gold",
      "worn 5 s: cocked and gold-edged. Gold is #5274's elite edge, so the player already reads it as elite; cocked says it fires once",
      "the foe uses its elite: #5274's gold edge flashes round the foe, the pane shatters with no spark, and three motes rise off the head: the energy (3..13). No damage; the elite goes off",
      "the end: one shot, so the dust falls at once; no reform. The player reads the gold pane on a foe as a tax on its elite, and the foe's player reads it the same way",
    ],
  });
}

// 15 Power Flux (elite) ---------------------------------------------------------------
{
  const rnd = prng(115);
  rows.push({
    name: "Power Flux (elite): interrupts a spell or chant and the foe suffers -2 energy degeneration for 4..9 s, if it was casting",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          hx(
            FOE,
            "flux",
            { kind: "frosted", k: 0.5, elite: true, rnd },
            { elite: true, cast: 0.6 },
          ),
          plain(ALLY, C.friend),
        ],
        air: K.castHex(CASTER, FOE, rnd) + K.snap(FOE, ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hx(FOE, "flux", { kind: "frosted", rnd })],
        air: K.drain(FOE, 1, rnd, 0.5, 0.9),
      }),
      scene({
        actors: [casting(CASTER), hx(FOE, "flux", { kind: "frosted", k: 0.3, a: 0.35, rnd })],
        air: K.castHex(CASTER, FOE, rnd),
      }),
      leaveBeat("flux", rnd, { kind: "frosted" }),
    ],
    captions: [
      "the cast on a casting foe: the snap at its hand (interrupted) and the frosted pane forming, gold-edged for the elite's first second. The glyph is a drip: three motes, one under the other",
      "worn 9 s: frosted, and one mote at a time rises off the head, slowly: the degeneration, about a mote every two seconds. Nothing flashes; nothing to trigger",
      "the other case: the foe was not casting: the thread arrives, the pane never finishes forming, and nothing is worn. No snap, no hex, no degeneration: without an interrupt Power Flux is a miss",
      "the end: the frost dissolves to dust; the last mote has risen. No spark anywhere in this row: Power Flux never deals damage",
    ],
  });
}

// 16 Visions of Regret (elite) --------------------------------------------------------
{
  const rnd = prng(116);
  rows.push({
    name: "Visions of Regret (elite): the foe and adjacent foes are hexed; each takes damage whenever it uses a skill",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          hx(FOE, "visions", { k: 0.5, elite: true, rnd }, { elite: true }),
          hx(ADJ, "visions", { k: 0.5, elite: true, rnd }, { elite: true }),
          plain(NEAR),
        ],
        air: K.castHex(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "visions", { rnd }),
          hx(ADJ, "visions", { rnd }),
          plain(NEAR),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "visions", { rnd }),
          hx(ADJ, "visions", { k: 0.4, rnd }, { cast: 0.6, health: 0.55 }),
          plain(NEAR),
          plain(ALLY, C.friend),
        ],
        air: K.casting(ADJ, ALLY) + K.regret(ADJ, 0.8) + K.shatter(ADJ, rnd, 1.0),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hx(FOE, "visions", { rnd }),
          hx(ADJ, "visions", { k: 0.7, rnd }, { health: 0.55 }),
          plain(NEAR),
        ],
        air: K.shatter(ADJ, rnd, 1.6, 0.5),
      }),
    ],
    captions: [
      "the cast: a thread to the target; a pane forms on it and on each adjacent foe (not the nearby one), each its own hex. The glyph is an eye: the mind watching its own regret",
      "worn 10 s: whole panes, no link between them. Unlike Panic each foe is hexed on its own; what one does, only it pays for",
      "the adjacent foe uses a skill: a violet ghost of its body steps back out of it (the vision), its pane shatters and the spark is the damage. The target's pane is untouched",
      "its pane forms again; the other's never moved. Recurring, each on its own clock. Visions and Panic are the two Arcane hexes that land on several bodies from one thread",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: three hexes of three kinds on three foes, one triggering. @param {Rnd} rnd */
const kitOn = (rnd) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(ALLY, C.friend),
      hx(FOE, "backfire", { k: 0.5, rnd }, { cast: 0.5, health: 0.6 }),
      hx(ADJ, "shame", { kind: "cocked", rnd }),
      hx(NEAR, "ignorance", { kind: "frosted", rnd }),
    ],
    air: K.turnedBack(FOE, ALLY) + K.shatter(FOE, rnd, 1.0),
  });

/** Eight glyphs on panes at 3.6x, named. @param {Array<[Glyph, string, import("./arcane-status-vocab.mjs").Kind]>} list @param {Rnd} rnd */
const glyphSheet = (list, rnd) => {
  let s = "";
  const cols = list.length > 8 ? 5 : 4; // five across when a silhouette has nine
  const step = cols === 5 ? 50 : 60;
  list.forEach(([g, name, kind], i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const cx = (cols === 5 ? 26 : 36) + col * step,
      cy = 46 + row * 100;
    const sl = K36.slot([0, 0]);
    const b = /** @type {Pt} */ ([cx - sl[0], cy - sl[1]]);
    s += K36.mark(b, g, { kind, rnd, elite: g === "pride" }).over;
    s += text(cx - 24, cy + 40, name, cols === 5 ? 8 : 9, C.inkDim);
  });
  return s;
};

/** The stack: three Arcane hexes on one body at 2.4x, fanned behind each other. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([118, 125]);
  const rnd = prng(500);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, health: 0.6 },
        K2.mark(b, "ignorance", { kind: "frosted", fan: 2, rnd }),
        K2.mark(b, "diversion", { kind: "cocked", fan: 1, rnd }),
        K2.mark(b, "backfire", { rnd }),
      ),
    ],
    air: limitRing(b, 2.4),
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
  const M = (/** @type {Pt} */ b, /** @type {Glyph} */ g, /** @type {MarkOpts} */ o = {}) =>
    hexed(b, K1.mark(b, g, { rnd, ...o }));
  const inner = scene({
    Z: 1,
    actors: [
      casting(f1),
      plain(f2, C.friend),
      plain(f3, C.friend, 0.7),
      plain(f4, C.friend),
      { ...M(e1, "backfire", { k: 0.4 }), cast: 0.5, health: 0.55 },
      M(e2, "panic"),
      { ...M(e3, "panic"), cast: 0.4 },
      M(e4, "shame", { kind: "cocked" }),
    ],
    air:
      K1.castHex(f1, e4, rnd) +
      K1.turnedBack(e1, f4) +
      K1.shatter(e1, rnd, 1.0) +
      K1.link([e2, e3], 0.8),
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
  "worn",
  "the trigger / arrival",
  "end beat / the other case",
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
  "Floors: the kit (a whole, a cocked and a frosted pane, Backfire triggering) on the two palest and the two darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the plum edge holds every pane against the pale stone, as it did the strikes; the glass highlight and the glyphs read as dark marks here`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the same; the frosted pane is the one to watch on sand, its matte lilac close to the floor, and the plum edge is what keeps it`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the plum edge sinks, the glass highlight and the lilac carry the panes. Nothing is on the ground, so #5289's rim rule has nothing to do here`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the panes read by their glass; the pink of a trigger is the brightest thing in the panel on every floor, which is the point`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  /** @type {Array<[Glyph, string, import("./arcane-status-vocab.mjs").Kind]>} */
  const sheetA = [
    ["backfire", "Backfire", "whole"],
    ["empathy", "Empathy", "whole"],
    ["demise", "W. Demise", "whole"],
    ["wrack", "Mind Wrack", "whole"],
    ["overload", "Overload", "whole"],
    ["panic", "Panic", "whole"],
    ["visions", "Visions", "whole"],
  ];
  /** @type {Array<[Glyph, string, import("./arcane-status-vocab.mjs").Kind]>} */
  const sheetB = [
    ["worry", "W. Worry", "cocked"],
    ["diversion", "Diversion", "cocked"],
    ["shame", "Shame", "cocked"],
    ["guilt", "Guilt", "cocked"],
    ["mistrust", "Mistrust", "cocked"],
    ["pride", "Pride", "cocked"],
    ["ignorance", "Ignorance", "frosted"],
    ["conundrum", "Conundrum", "frosted"],
    ["flux", "Power Flux", "frosted"],
  ];
  extraRow(
    rows.length + 1,
    "Reads apart: the sixteen glyphs at 3.6x by silhouette, the stack at 2.4x, and a 4v4 at game zoom",
    [
      [
        glyphSheet(sheetA, rnd),
        "the whole panes, recurring: the hook (Backfire), the sword (Empathy), the ran hourglass (Demise), the web (Mind Wrack), the burst (Overload), three linked dots (Panic), the eye (Visions); seven, so one cell is empty",
        STUDY,
      ],
      [
        glyphSheet(sheetB, rnd),
        "cocked, one-shot: hourglass (Worry), coil (Diversion), bar over red (Shame), over blue (Guilt), over a spark (Mistrust), gold crown (Pride); frosted, passive: barred seal (Ignorance), brass knot (Conundrum), drip (Flux)",
        STUDY,
      ],
      [
        stackClose(),
        "three Arcane hexes on one body (2.4x): one slot, the panes fanned up and left behind the first: Backfire in front, Diversion cocked behind it, Ignorance frosted at the back. Nothing past the dashed r+6, the bar clear",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): a Backfire triggering on a casting foe, two foes linked by Panic, a cocked Shame on the fourth as a new cast arrives. The pink of the trigger finds the eye first; the glyphs are a second read",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([118, 125]);
  const still1 = scene({
    Z: 2.4,
    actors: [hexed(b, K2.mark(b, "backfire", { k: 0.5, rnd }))],
    air: K2.thread([b[0] - 140, b[1] + 30], K2.slot(b)),
  });
  const still2 = scene({
    actors: [
      plain(CASTER, C.friend),
      hx(FOE, "empathy", { k: 0.4, rnd }, { health: 0.6 }),
      plain(ALLY, C.friend, 0.7),
    ],
    air: K.blowBack(FOE, ALLY) + K.shatter(FOE, rnd, 1.0),
  });
  const still3 = scene({
    actors: [plain(CASTER, C.friend), plain(FOE), plain(NEAR, C.foe, 0.5)],
    air: K.steal(FOE, CASTER, rnd, 0.6),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still4 = scene({
    Z: 2.4,
    actors: [
      hexed(s1, K2.mark(s1, "ignorance", { kind: "frosted", a: 0.45, rnd })),
      hexed(s2, K2.mark(s2, "worry", { kind: "cocked", fill: 0.7, rnd })),
    ],
    air: K2.leave(s1, rnd, 0.5),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: the cast, the trigger, the steal and the ends as stills",
    [
      [
        still1,
        "reduced motion, the cast (2.4x): the pane standing half-formed at the end of the thread for the cast's first 300 ms, then the worn frame. No glyph ring spins, no mote rises",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the trigger: the mirrored slash and the shards standing round the slot for 300 ms, the spark held at the head; then the worn frame again, the pane whole",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the steal: the three motes standing on the thread between the foe's head and the caster's hand for 300 ms, no travel; then gone",
        STUDY,
      ],
      [
        still4,
        "reduced motion, the ends (2.4x): left, a frosted pane half gone and its dust already at the feet as one frame; right, Wastrel's sand held at the level it would have reached, still",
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
    "Arcane (Mesmer Domination Magic) hexes: study for Mesmer slice 2 of #5273, 1.4 px/unit, caster left, the hexed foe right",
    13,
  ) +
  text(
    LEFT,
    38,
    "a shard of mirror in the mind: a pane beside the head, whole when it recurs, cocked when it fires once, frosted when it only sits; the trigger shatters it",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · violet ${ARCANE.violet} · pink ${ARCANE.pink} (triggers, sparks) · plum ${ARCANE.plum} (every edge) · mote ${ARCANE.mote} is energy · weary ${ARCANE.weary} is frost · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · brass is the renderer's enchantment ring; the Conundrum's knot borrows it · red and blue are a 1.3 u dot on two glyphs and nowhere else",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, adjacent 40 u, nearby 81 u · pane 5.2×7.2 u at the slot (0.82 r, -0.8 r), bar r+8..r+12, nothing past r+6 · ${f(u(1))} px per unit · a trigger is drawn at the foe, never from the caster`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-statuses-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
