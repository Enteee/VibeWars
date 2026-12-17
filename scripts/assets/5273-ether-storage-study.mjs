// Ether, the Energy Storage line: the signature study for the Elementalist's
// fifth attribute in #5273, one board. Row 0 is the family language: the
// ribbon (silver-white, a white core, a faint gold hem), worn as the sash
// across the chest, laid as the glyph's rings at the feet, folded into the
// prism round the body, thrown as Energy Blast's surge, strung as Energy
// Boon's thread; Energy as beads falling into the head (gained) or rising
// out of it (paid), the reading Arcane already uses; the silver bloom for a
// heal the reserve pays for; gold hem for help, red hem for harm. Then the
// eleven skills, four beats each: the cast or the hand, the worn look or the
// land, the beat or the trigger, the end or the case that tells the skill
// apart. Then the kit on four floors, the reads-apart panels with a 4v4 at
// game zoom, and the stack with reduced motion and no caster in view.
//
// One sash per body: every Ether enchantment a body wears adds its feature
// to the same sash (Aura of Restoration is the sash itself, Ether Renewal
// its beads, Master of Magic its cross, Elemental Attunement its travelling
// light, Energy Boon its width, Ether Prodigy its falling motes), so five of
// them on one chest are still one ribbon and read.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19, the gold elite edge at r+5.
// Worn marks stay inside r+6; the motes are on the body, over the head.
//
// Run: node scripts/assets/5273-ether-storage-study.mjs
// Writes docs/art/5273-ether-storage-study.png and prints its byte size.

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
import { etherVocab } from "./ether-study-vocab.mjs";
import { holyWornVocab } from "./holy-worn-vocab.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./ether-study-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = etherVocab(S);
const K24 = etherVocab(2.4); // the close-ups
const K19 = etherVocab(1.9); // the three glyphs side by side
const K1 = etherVocab(1); // game zoom

const { u, BODY, TAU, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY, ETHER, R, castGlow, fallen } = K;

const BRASS = "#e8c27a";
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Actor */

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

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });
/** A feet mark, under the body. @param {string} under */
const under = (under) => mark("", under);

/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A friendly body at `b` with `health` wearing `marks`. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ally = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, health }, ...marks);
/** An enchanted friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ench = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** An enchanted elite-edged friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const enchElite = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true, elite: true }, ...marks);
/** The Elementalist mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd */
const ele = (b, t, rnd, k = 0.6, o = /** @type {Partial<Actor>} */ ({})) =>
  /** @type {Actor} */ ({
    x: b[0],
    y: b[1],
    team: C.friend,
    cast: k,
    health: 0.9,
    over: k > 0 ? castGlow(b, t, rnd) : "",
    ...o,
  });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** The renderer's generic strike on a body: a white pin. @param {Pt} b */
const pin = (b) => disc(b[0], b[1] - R * 0.2, u(2.6), "#ffffff", 0.9);

/** A small red number's stand-in: the renderer's floating damage cue, as a short red bar over the head. @param {Pt} b @param {number} w */
const redCue = (b, w) =>
  `<rect x="${f(b[0] - u(w) / 2)}" y="${f(b[1] - R - u(16))}" width="${f(u(w))}" height="${f(u(2))}" fill="${ETHER.harm}" fill-opacity="0.9"/>`;

// ---- positions ---------------------------------------------------------------------

const E = /** @type {Pt} */ ([62, 150]);
const A = /** @type {Pt} */ ([150, 118]);
const FOE = /** @type {Pt} */ ([205, 96]);
const FOE2 = /** @type {Pt} */ ([215, 170]);

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 the language -----------------------------------------------------------------------
{
  const rnd = prng(1);
  const L = /** @type {Pt} */ ([70, 140]);
  const Rr = /** @type {Pt} */ ([180, 140]);
  rows.push({
    name: "The Ether language: the ribbon as the sash, Energy as beads in and out, the glyph and the bloom, the two hems",
    beats: [
      scene({
        actors: [
          ench(L, 0.85, mark(K.sash(L) + limitRing(L))),
          ench(Rr, 0.85, mark(K.pulse(Rr, 0.5) + K.sash(Rr, { lit: 0.55, flare: 0.8 }))),
        ],
      }),
      scene({
        actors: [
          ally(L, 0.85, mark(K.inMotes(L, 5, rnd, 0.7))),
          ally(Rr, 0.85, mark(K.outMotes(Rr, 5, rnd, 0.7))),
        ],
      }),
      scene({
        actors: [
          ally(L, 0.85, under(K.glyph(L, "bead", 0.3))),
          ally(Rr, 0.6, mark(K.bloom(Rr, 90, 1))),
        ],
      }),
      scene({
        actors: [
          ally(L, 0.85, mark(K.prism(L))),
          wear(plain(Rr), mark(K.surgeHit(Rr, 5, 0.8) + pin(Rr))),
        ],
      }),
    ],
    captions: [
      "the sash: Ether's worn mark, a 2.2 u silver ribbon with a white core and a faint gold hem across the chest, shoulder to hip, inside r+6 (dashed). Right, its beat: the highlight runs it and the chest lights",
      "Energy as the game already reads it (Arcane): beads falling into the head are Energy gained, beads rising out of it Energy paid. Ether's are round silver beads with a white heart, 1.1 to 1.6 u, in a 22 u column over the head",
      "the glyph: two ribbon rings on the feet ellipse and six marks (hollow rings, beads or inward drops, one kind per glyph); charges not shown. The bloom: a heal the reserve pays for, on the chest, Holy's ladder in silver, no sky",
      "gold hem is help and the family's own: sash, glyph, prism, thread. Red hem, the renderer's damage red, is harm: the surge bursting on a foe, Prodigy's price falling off its caster. Nothing in Ether is jagged (Air) or warm (Holy)",
    ],
  });
}

// 1 Glyph of Lesser Energy ---------------------------------------------------------------
{
  const rnd = prng(100);
  rows.push({
    name: "Glyph of Lesser Energy: 1 s cast, 5 energy, 30 s; the next two spells cost 16 less; 15 s",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph(E, "hollow", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph(E, "hollow", 0.15))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.5),
            under(K.glyph(E, "hollow", 0.3) + K.ringOut(K.feet(E), 22, 0.7)),
            mark(K.outMotes(E, 2, rnd, 0.6)),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph(E, "hollow", 0.6, 1, 0.35))), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the silver on the hand, and under the feet the two rings draw themselves in from the centre over the first 0.6 s, the marks coming after. No sky, nothing on the foe",
      "worn: the glyph, two silver ribbon rings on the feet ellipse with the gold hem, six hollow rings as its marks (the cost cut: a bead with nothing in it), a sixth of a turn in 8 s. Charges are not in the snapshot and are not shown",
      "the beat: a spell cast on the glyph. A ring flashes out from the feet, 22 u, 250 ms, and only two beads rise out of the head for what the spell still cost. The glyph does not change: two charges or one look the same",
      "the end: after the second spell or at 15 s the glyph thins to 0.35 and fades over 400 ms, no end impact. The one glyph a mesmer sees most: its hollow marks are the tell at any size",
    ],
  });
}

// 2 Glyph of Energy ------------------------------------------------------------------
{
  const rnd = prng(200);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  rows.push({
    name: "Glyph of Energy: 1 s cast, 5 energy, 25 s; the next three spells cost 22 less, cause no Overcast, elemental attributes +2",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.7, { elite: true }), under(K.glyph(E, "bead", 0, 0.5))),
          plain(FOE),
        ],
      }),
      scene({ actors: [wear(ally(E, 0.9), under(K.glyph(E, "bead", 0.15)), mark(""))], air: "" }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.5, { elite: true }),
            under(K.glyph(E, "bead", 0.3) + K.ringOut(K.feet(E), 22, 0.7)),
            mark(K.outMotes(E, 1, rnd, 0.6)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        Z: 1,
        actors: [
          ally(trio[0] ?? E, 0.9, under(K1.glyph(trio[0] ?? E, "hollow", 0.2))),
          ally(trio[1] ?? E, 0.9, under(K1.glyph(trio[1] ?? E, "bead", 0.2))),
          ally(trio[2] ?? E, 0.9, under(K1.glyph(trio[2] ?? E, "drop", 0.2))),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the gold elite edge on the body, the rings drawing in under the feet as Lesser Energy's did. The three Ether glyphs share one cast",
      "worn: the same two rings, and six full silver beads for marks: the reserve kept whole. The elite edge is the renderer's and goes with the cast; the glyph is what stays. Until the three spells are used, no clock",
      "the beat: a spell cast on it. The same 22 u ring from the feet; a single bead rises for what it still cost, and no Overcast means no price past it. The beads stay six: charges are not shown",
      "the set at game zoom (1 px/u): hollow rings, beads, drops. Three glyphs on three bodies at 40 u apart read apart by their marks alone; the rings are one shape so the three read as a family",
    ],
  });
}

// 3 Glyph of Restoration -------------------------------------------------------------------
{
  const rnd = prng(300);
  rows.push({
    name: "Glyph of Restoration: 1 s cast, 5 energy, 8 s; the next two spells heal you 90 + 3.5 x their cost; 15 s",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph(E, "drop", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.55, under(K.glyph(E, "drop", 0.15))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.6),
            under(K.glyph(E, "drop", 0.3) + K.ringOut(K.feet(E), 22, 0.7)),
            mark(K.bloom(E, 125, 0.9)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          ally(E, 0.85, under(K.glyph(E, "drop", 0.6, 1, 0.35)), mark(K.bloom(E, 125, 1.5))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast and the rings drawing in. The caster is at half health; this glyph is cast to be healed by the next spell, not to save Energy",
      "worn: the rings, and six silver drops for marks, each pointing in at the body: what the next spell pours back. The one glyph whose marks point somewhere",
      "the beat: a 10-energy spell cast on it, the feet ring flashes, and the silver bloom opens on the chest: 90 + 35 is 125, 10.9 u on Holy's ladder, white heart, silver, gold hem. No sky, no pour: the light is the body's own",
      "the end: the bloom's settle, 0.6 s, and after the second spell the glyph thins and fades. Between beats the drops do not move; the glyph turns a sixth in 8 s like every glyph",
    ],
  });
}

// 4 Aura of Restoration -------------------------------------------------------------------
{
  const rnd = prng(400);
  rows.push({
    name: "Aura of Restoration: 0.25 s cast, 5 energy, 20 s; 60 s: each spell you cast gives 1 Energy and heals 3.6 x its cost",
    beats: [
      scene({ actors: [ele(E, FOE, rnd, 0.9), plain(FOE)] }),
      scene({ actors: [ench(E, 0.8, mark(K.sash(E))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.55, { enchanted: true }),
            mark(
              K.pulse(E, 0.4) +
                K.sash(E, { lit: 0.5, flare: 0.9 }) +
                K.inMotes(E, 1, rnd, 0.85) +
                K.bloom(E, 54, 0.9),
            ),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [ench(E, 0.9, mark(K.sash(E, { a: 0.35 }))), plain(FOE)] }),
    ],
    captions: [
      "the hand, a quarter second: the silver barely forms on the hand and the bar is nearly full before it shows. The fastest Ether cast, almost nothing to draw",
      "worn: the sash, plain. The brass ring is the renderer's; the sash is Ether's: 2.2 u silver, white core, gold hem, shoulder to hip. 60 s is the longest Ether wear, so this is the quietest mark on the board",
      "the beat: a 15-energy spell cast. The highlight runs the sash in 300 ms, the chest lights, one bead falls into the head (1 Energy) and the silver bloom opens: 54 is 7 u. Three things, one instant, every spell",
      "the end: at 60 s the sash thins to 0.35 and fades over 400 ms, no end impact. In between, nothing moves on it: the sash is still, the beat is the only motion",
    ],
  });
}

// 5 Ether Renewal --------------------------------------------------------------------------
{
  const rnd = prng(500);
  rows.push({
    name: "Ether Renewal: 1 s cast, 10 energy, 30 s; 10 s: each spell you cast gives 3 Energy and heals 17 per enchantment you wear",
    elite: true,
    beats: [
      scene({ actors: [ele(E, FOE, rnd, 0.7, { elite: true, enchanted: true }), plain(FOE)] }),
      scene({ actors: [ench(E, 0.75, mark(K.sash(E, { beads: 3 }))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.5, { enchanted: true }),
            mark(
              K.pulse(E, 0.4) +
                K.sash(E, { beads: 3, lit: 0.5, flare: 1 }) +
                K.inMotes(E, 3, rnd, 0.85) +
                K.bloom(E, 51, 0.9),
            ),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.5, { enchanted: true }),
            mark(
              K.pulse(E, 0.4) +
                K.sash(E, { beads: 5, lit: 0.5, flare: 1 }) +
                K.inMotes(E, 5, rnd, 0.85) +
                K.bloom(E, 85, 0.9),
            ),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast with the gold elite edge. The caster already wears two enchantments (the brass ring); Renewal will be the third",
      "worn: the sash with beads, one per enchantment the body wears, Renewal itself counted: three here. Count the beads, count the enchantments. The beads are 1.7 u silver on the sash's line, inside r+6",
      "the beat: a spell cast. Every bead flares, the highlight runs, three beads fall into the head (3 Energy) and the bloom opens for 3 x 17: 51 is 6.8 u. The bloom grows with the beads",
      "the case: five enchantments. Five beads on the sash, five falling, the bloom 85 is 8.7 u. Ten seconds of this is the whole skill; the renderer reads the body's enchantment count at the beat and nothing more",
    ],
  });
}

// 6 Master of Magic -------------------------------------------------------------------------
{
  const rnd = prng(600);
  rows.push({
    name: "Master of Magic: 1 s cast, 5 energy, 10 s; 49 s: elemental attributes set to 13; each elemental skill gives 1 Energy + 0.3 x its cost",
    elite: true,
    beats: [
      scene({ actors: [ele(E, FOE, rnd, 0.7, { elite: true }), plain(FOE)] }),
      scene({ actors: [ench(E, 0.85, mark(K.sash(E, { crossed: true }))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.6, { enchanted: true }),
            mark(
              K.pulse(E, 0.5) +
                K.sash(E, { crossed: true, lit: 0.5, flare: 0.8 }) +
                K.elementMote(E, "fire", 0.8, rnd),
            ),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.6, { enchanted: true }),
            mark(
              K.pulse(E, 0.5) +
                K.sash(E, { crossed: true, lit: 0.5, flare: 0.8 }) +
                K.elementMote(E, "water", 0.8, rnd),
            ),
          ),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast, the elite edge. Nothing on the foe, nothing on the ground: every Ether cast but the glyphs' is the hand alone",
      "worn: the crossed sash, the second ribbon mirrored over the first: the master of all four lines. The cross is the one sash feature that adds a whole ribbon, and it stays inside the chest",
      "the beat: a Fire skill cast (its own art elsewhere). The sash beats and two beads fall into the head tinted Fire orange: the one time Ether borrows a family's colour, and only for a bead",
      "the case: a Water skill. The same beat, the beads Water blue. The tint names the line that paid; the sash says it was Master of Magic that was paid. No bloom: this one heals nothing",
    ],
  });
}

// 7 Elemental Attunement ---------------------------------------------------------------------
{
  const rnd = prng(700);
  rows.push({
    name: "Elemental Attunement: 1 s cast, 10 energy, 20 s; 53 s: elemental attributes +2; each elemental skill gives back 1 Energy + half its cost",
    elite: true,
    beats: [
      scene({ actors: [ele(E, FOE, rnd, 0.7, { elite: true }), plain(FOE)] }),
      scene({ actors: [ench(E, 0.85, mark(K.sash(E, { lit: 0.3 }))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.6, { enchanted: true }),
            mark(
              K.pulse(E, 0.5) +
                K.sash(E, { lit: 0.75, flare: 0.8 }) +
                K.elementMote(E, "air", 0.8, rnd) +
                K.inMotes(E, 3, rnd, 0.6, 0.9, ETHER.air),
            ),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [ench(E, 0.85, mark(K.sash(E, { lit: 0.8 }))), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast, the elite edge, 10 energy's worth of beads into the hand. Fifty-three seconds of wear follow",
      "worn: the sash with the travelling light, a white run a fifth of the sash long going shoulder to hip and back in 4 s: the reserve circling, always coming back. The tell against Aura's still sash",
      "the beat: an Air skill cast, 10 energy. The sash beats and six beads fall into the head, Air violet-white: 1 + half the cost. More beads than Master's, the same tint rule",
      "the end, or rather the long middle: the light has run to the hip. On reduced motion it stops at the shoulder. Attunement and Master together are one sash, crossed and lit (stack row)",
    ],
  });
}

// 8 Ether Prodigy -------------------------------------------------------------------------------
{
  const rnd = prng(800);
  rows.push({
    name: "Ether Prodigy: 1 s cast, 5 energy + 10 Overcast, 5 s; 17.6 s: removes your enchantments, +6 Energy regeneration; ends: lose 2 health per Energy",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.75, { elite: true }), mark(K.eatRing(E, 0.6, rnd))),
          plain(FOE),
        ],
      }),
      scene({ actors: [ench(E, 0.9, mark(K.sash(E) + K.inMotes(E, 6, rnd, 0.45))), plain(FOE)] }),
      scene({ actors: [ench(E, 0.9, mark(K.sash(E) + K.inMotes(E, 6, rnd, 0.9))), plain(FOE)] }),
      scene({
        actors: [wear(ally(E, 0.35), mark(K.spill(E, 0.8, rnd) + redCue(E, 10))), plain(FOE)],
      }),
    ],
    captions: [
      "the cast, 1 s: the price first. The brass ring breaks into six arcs that shrink into the chest and go dark, four beads where they went: Prodigy eats the enchantments you wore. The elite edge over it",
      "worn: the sash, and six beads always falling into the head, one per pip of regeneration, a 1.5 s loop: the only sash that moves without a spell. Nothing else on the body; it is the one enchantment left",
      "the beat is the wear: the column keeps falling for 17.6 s, the bar fills, the Energy bar fills faster. The renderer's number for the Overcast is the renderer's; the art does not show a lowered maximum",
      "the end: 2 health per Energy, 120 at 60. The sash comes undone and its two halves fall red-hemmed from the chest to the feet, a silver puddle spreading there, the red number over the head. The one Ether end that hurts",
    ],
  });
}

// 9 Ether Prism ---------------------------------------------------------------------------------
{
  const rnd = prng(900);
  rows.push({
    name: "Ether Prism: instant skill, 5 energy, 20 s; 3 s: you take a quarter of the damage; when it ends you gain 17 Energy",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(ally(E, 0.6), mark(K.ringOut(E, 20, 0.9) + K.prism(E, 0.6)), {
            ...plain(E, C.friend, 0.6),
            elite: true,
          }),
          plain(FOE),
        ],
      }),
      scene({
        actors: [wear({ ...plain(E, C.friend, 0.6), elite: false }, mark(K.prism(E))), plain(FOE)],
      }),
      scene({
        actors: [
          wear(
            { ...plain(E, C.friend, 0.55), elite: false },
            mark(K.prism(E, 1, 1, 1) + redCue(E, 3)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear({ ...plain(E, C.friend, 0.55) }, mark(K.prismBreak(E, 0.6, rnd))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the snap, instant: no cast bar. A 20 u ring leaves the body and the prism folds up round it in 200 ms, the elite edge flashing once with the skill. No hand: a skill, not a spell",
      "worn: the prism, the ribbon folded into six facets round the body at r+3.5, a white point at each corner, the inside a tenth silver. Not an enchantment: no brass ring, nothing to strip",
      "the beat: a blow taken. The facet it came through lights white and the damage number is small: a quarter of it, the renderer's red. The prism does not crack and does not count hits",
      "the end, 3 s: the facets lift toward the head, shrink, and become six beads falling in: the 17 Energy. The one Ether end that gives. Reads apart from a hex ending (nothing rises)",
    ],
  });
}

// 10 Energy Boon ----------------------------------------------------------------------------------
{
  const rnd = prng(1000);
  rows.push({
    name: "Energy Boon: 1 s cast, 10 energy, 12 s, one ally; both gain 9.8 Energy, the caster 6 more; 55 s: +2.6 max health per max Energy",
    elite: true,
    beats: [
      scene({
        actors: [ele(E, A, rnd, 0.6, { elite: true }), plain(A, C.friend, 0.7), plain(FOE)],
        air: K.thread(E, A, 0.45),
      }),
      scene({
        actors: [
          ally(E, 0.9, mark(K.inMotes(E, 6, rnd, 0.8))),
          ally(A, 0.7, mark(K.inMotes(A, 4, rnd, 0.8))),
          plain(FOE),
        ],
        air: K.thread(E, A, 1, 0.8),
      }),
      scene({
        actors: [
          ench(E, 0.9, mark(K.sash(E, { w: 3.4 }))),
          ench(A, 0.75, mark(K.sash(A, { w: 3.4 }))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          enchElite(E, 0.9, mark(K.sash(E, { w: 3.4 }) + K.inMotes(E, 7, rnd, 0.8))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast and the thread already on its way, a 1.2 u ribbon from the hand along a shallow arc to the ally's chest, head at the midpoint as the bar passes it",
      "the land: the thread arrives and beads fall into both heads, four on the ally (9.8 Energy), six on the caster (9.8 and 6 more). The thread holds 300 ms and fades from the hand end",
      "worn: the broad sash, 3.4 u, on both, the brass ring the renderer's on each. Width is the sash's feature for a bigger vessel: +2.6 max health per max Energy, 55 s. On an ally it is the only Ether mark they can wear",
      "the case: cast on themselves. No thread, seven beads into one head, the broad sash. The elite edge and the brass ring are the renderer's; Boon on a Monk and Boon on the caster are the same sash",
    ],
  });
}

// 11 Energy Blast ------------------------------------------------------------------------------------
{
  const rnd = prng(1100);
  const w = K.surgeWidth(50);
  const thinA = /** @type {Pt} */ ([42, 178]),
    thinB = /** @type {Pt} */ ([118, 70]),
    thickA = /** @type {Pt} */ ([140, 190]),
    thickB = /** @type {Pt} */ ([228, 82]);
  rows.push({
    name: "Energy Blast: 1.5 s cast, 5 energy, 20 s, one foe; 1.8 damage per Energy you hold, up to 130",
    beats: [
      scene({ actors: [ele(E, FOE, rnd, 0.5), plain(FOE)] }),
      scene({ actors: [ele(E, FOE, rnd, 0), plain(FOE)], air: K.surge(E, FOE, w, 0.62) }),
      scene({
        actors: [ally(E, 0.9), wear(plain(FOE), mark(K.surgeHit(FOE, w, 0.85) + pin(FOE)))],
        air: K.surge(E, FOE, w, 1),
      }),
      scene({
        actors: [
          ally(thinA, 0.9),
          wear(plain(thinB), mark(K.surgeHit(thinB, K.surgeWidth(20), 0.9))),
          ally(thickA, 0.9),
          wear(plain(thickB), mark(K.surgeHit(thickB, K.surgeWidth(72), 0.9))),
        ],
        air:
          K.surge(thinA, thinB, K.surgeWidth(20), 1) + K.surge(thickA, thickB, K.surgeWidth(72), 1),
      }),
    ],
    captions: [
      "the cast, 1.5 s: the longest Ether cast; the beads gather into the hand through it, three at a time. The foe is the target: the one Ether skill with a foe",
      "the flight: the surge, the ribbon thrown from the caster's chest to the foe's, undulating and settling as it goes, a white bead at its head, 350 u/s. 50 Energy held is a 5.6 u ribbon",
      "the land: the ribbon's head bursts on the chest, silver on a red hem with six red-hemmed slivers out, 12 u, 300 ms; the tail snaps home behind it. 90 damage at 50 Energy: the renderer's number",
      "the case: the width is the reserve. 20 Energy is a 3.4 u ribbon and a small burst (36 damage); 72 Energy is 7 u, the cap, and the full 130. Read the caster's pool off the ribbon in flight",
    ],
  });
}

// ---- the board --------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the hand",
  "worn / the land",
  "the beat / the trigger",
  "the end / the case",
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
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, row.captions[bi] ?? "");
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi] ?? "", ri * 10 + bi + 1)}</g>`;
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

/** The kit on a floor: a caster with a beaded lit sash and a glyph, in-motes, a prism on an ally, a thread between them, a surge bursting on a foe. */
const kitOn = (/** @type {Rnd} */ rnd) => {
  const c = /** @type {Pt} */ ([62, 150]),
    a = /** @type {Pt} */ ([150, 112]),
    fo = /** @type {Pt} */ ([218, 165]);
  return scene({
    actors: [
      ench(
        c,
        0.85,
        under(K.glyph(c, "bead", 0.2)),
        mark(K.sash(c, { beads: 3, lit: 0.5 }) + K.inMotes(c, 4, rnd, 0.7)),
      ),
      ally(a, 0.7, mark(K.prism(a, 1, 1, 2))),
      wear(plain(fo), mark(K.surgeHit(fo, 5, 0.85))),
    ],
    air: K.thread(c, a, 1, 0.8) + K.surge([110, 205], fo, 5, 1),
  });
};

{
  const floors = /** @type {Array<[string, { fill: string, dark: string, light: string }]>} */ ([
    [
      "heavenly ground #e8dfc8: silver on cream is the hard case. The ribbon's dark step and gold hem carry it, the white core goes to the floor; the beads read by their hem, the prism by its corners. Never drop the step",
      HEAVENLY,
    ],
    [
      "snow #7d8a8e: the floor nearest the silver itself. The step line (#56626f) is the whole ribbon here, the hem a warm thread beside it; the red-hemmed burst reads first, as harm should",
      SNOW,
    ],
    [
      "wet sand #878472: the hem's gold nearly the floor's hue; the silver and the step do the work. The glyph's rings read as a shape on the feet ellipse before they read as silver",
      WET_SAND,
    ],
    [
      "Training Ground grass #353926: light on dark, the easy case. Sash, beads, motes, prism, thread and surge all read; the only care is the surge's red hem against the floor's warm dark, which is why it is wide",
      TRAIN,
    ],
  ]);
  extraRow(
    rows.length,
    "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
    floors.map(([cap, floor], i) => [kitOn(prng(2001 + i)), cap, floor]),
  );
}

{
  const rnd = prng(3000);
  const HW = holyWornVocab(2.4);
  const AR = arcaneVocab(2.4);
  const L = /** @type {Pt} */ ([70, 125]);
  const Rr = /** @type {Pt} */ ([180, 125]);
  const trio = /** @type {Pt[]} */ ([
    [45, 128],
    [125, 128],
    [205, 128],
  ]);
  const friends = /** @type {Pt[]} */ ([
    [45, 140],
    [85, 95],
    [120, 160],
    [160, 110],
  ]);
  const foes = /** @type {Pt[]} */ ([
    [190, 170],
    [215, 85],
    [235, 135],
    [200, 40],
  ]);
  extraRow(
    rows.length + 1,
    "Reads apart: the sash against Holy's lamp, Ether's beads against Arcane's motes, the three glyphs at 1.9x, the 4v4 at game zoom",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(L, 0.85, mark(K24.sash(L, { beads: 2 }))),
            ench(Rr, 0.85, mark(HW.lamp(Rr, "fill"))),
          ],
        }),
        "2.4x: Ether's sash (left) against Holy's lamp (right, board B). A silver ribbon across the chest against a warm point at the heart side: different shape, different place, different temperature. Both inside r+6",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [
            ally(L, 0.85, mark(K24.inMotes(L, 5, rnd, 0.8))),
            ally(Rr, 0.85, mark(AR.motes(K24.head(Rr), 5, rnd, 1, -1))),
          ],
        }),
        "2.4x: Ether's beads falling in (left) against Arcane's motes falling in (right). Same reading, same column, same direction: round silver beads against violet glass squares. Energy is Energy; the family is the shape",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ally(trio[0] ?? L, 0.9, under(K19.glyph(trio[0] ?? L, "hollow", 0.2))),
            ally(trio[1] ?? L, 0.9, under(K19.glyph(trio[1] ?? L, "bead", 0.2))),
            ally(trio[2] ?? L, 0.9, under(K19.glyph(trio[2] ?? L, "drop", 0.2))),
          ],
        }),
        "1.9x: hollow rings, beads, drops. Lesser Energy's marks are empty, Energy's are full, Restoration's point in. Fire's glyph is hot ticks, Air's cold commas; Ether's are beads on the same two rings",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...friends.map((b, i) =>
              i === 0
                ? ench(
                    b,
                    0.8,
                    under(K1.glyph(b, "bead", 0.2)),
                    mark(K1.sash(b, { beads: 2, lit: 0.4 }) + K1.inMotes(b, 3, rnd, 0.7)),
                  )
                : i === 1
                  ? ally(b, 0.7, mark(K1.prism(b)))
                  : plain(b, C.friend, 0.75),
            ),
            ...foes.map((b, i) =>
              i === 0 ? wear(plain(b), mark(K1.surgeHit(b, 5, 0.85))) : plain(b),
            ),
          ],
          air: K1.surge(friends[0] ?? L, foes[0] ?? Rr, 5, 1),
        }),
        "the 4v4 at game zoom (1 px/u), HALL dark: one Elementalist with the sash, the glyph and beads falling, a prism on a friend, a surge bursting on a foe. The sash is a bright stroke on the body; the prism and the burst are the loud ones",
        HALL,
      ],
    ],
  );
}

{
  const rnd = prng(4000);
  const Cc = /** @type {Pt} */ ([125, 125]);
  extraRow(
    rows.length + 2,
    "The stack: five Ether enchantments as one sash, reduced motion, no caster in view, after Prodigy",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            enchElite(
              Cc,
              0.85,
              mark(
                K24.sash(Cc, { w: 3.4, beads: 5, crossed: true, lit: 0.3 }) +
                  K24.inMotes(Cc, 6, rnd, 0.5),
              ),
            ),
          ],
        }),
        "2.4x: Aura, Renewal, Master, Attunement and Boon on one body. One sash: Boon's width, Master's cross, Renewal's five beads, Attunement's light. Five enchantments, one ribbon, still inside r+6",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(
              E,
              0.85,
              under(K.glyph(E, "bead", 0)),
              mark(K.sash(E, { beads: 3, lit: 0 }) + K.inMotes(E, 3, rnd, 0.3)),
            ),
            ally(A, 0.7, mark(K.prism(A))),
            plain(FOE),
          ],
        }),
        "reduced motion: the glyph does not turn, the light sits at the shoulder, the beads hang over the head at rest and do not fall, the prism is still. Beats are stills: the flare and the bloom appear and go without running",
        STUDY,
      ],
      [
        scene({
          actors: [
            ally(A, 0.7, mark(K.inMotes(A, 4, rnd, 0.8))),
            wear(plain(FOE2), mark(K.surgeHit(FOE2, 5, 0.85) + pin(FOE2))),
          ],
          air: K.thread([-30, 200], A, 1, 0.8) + K.surge([-20, 215], FOE2, 5, 1),
        }),
        "no caster in view: a Boon's thread and a Blast's surge from an Elementalist off screen. Thread and ribbon are drawn from the hit's `caster` when it is in the frame, from the view's edge when not; the burst and the beads need only the hit",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [
            enchElite(
              Cc,
              0.85,
              mark(K24.sash(Cc) + K24.inMotes(Cc, 6, rnd, 0.6) + K24.eatRing(Cc, 0.9, rnd)),
            ),
          ],
        }),
        "2.4x: the same body a second after Ether Prodigy. The five features went with their enchantments; what is left is the plain sash and the falling column, the brass ring back for Prodigy alone. Prodigy strips the stack to one",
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
    "Ether (Elementalist Energy Storage): signature study for the Energy Storage slice of #5273, eleven skills, 1.4 px/unit, Elementalist left",
    13,
  ) +
  text(
    LEFT,
    38,
    "the ribbon: worn as the sash, laid as the glyph, folded as the prism, thrown as the surge, strung as the thread; Energy as beads in and out; gold hem helps, red hem hurts",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #ffffff (ribbon line, bead hearts) · silver #dde5ee (ribbon, beads, bloom) · steel #aab6c4 · step #56626f (the line on pale floors) · hem #c9a24a (help) · harm #ff7b72 (the renderer's red) · puddle #98a4b2",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "sash 2.2 u (Boon 3.4) shoulder to hip inside r+6; beads 1.7 u one per enchantment; light a fifth long, 4 s there and back · beads in/out 1.1-1.6 u in a 22 u column · bloom 4 u + 1 per 18 health, cap 14",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "glyph: rings at 1.08 and 0.74 of the feet ellipse, six marks, a sixth turn in 8 s · prism six facets at r+3.5 · surge 2 u + 1 per 14 Energy, cap 7, 350 u/s · burst 5 u + 1.4 per width u · thread 1.2 u",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const { out, bytes } = render("5273-ether-storage-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
