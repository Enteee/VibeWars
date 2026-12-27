// Ether, the glyphs board: the second and last Elementalist board of #5273,
// the thirteen skills whose effect is Energy or the next spell and not an
// element's art: the five glyphs (Concentration, Sacrifice, Renewal, Essence,
// Elemental Power), the four attunements, the three conjures and Second Wind.
// Row 0 is the family language: Ether laid down (the glyph on the feet), worn
// (the one sash, with the element in one place, its light), tied (the
// conjure's ribbon at the weapon hand, the element on its hem) and picked up
// (the glyph flashing out when spent, Second Wind pulling the sash off).
// Then the five glyphs, four beats each; the reads-apart row for the glyphs
// at 1.9x and 1x against the storage three and the two element glyphs; the
// attunements; the conjures; Second Wind; the stack and the edges; the kit on
// four floors.
//
// The five glyphs are told apart by the STRUCTURE of the rings, not by a
// 2-3 px mark: sealed, notched, triple, poured, ticked.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19, the gold elite edge at r+5.
// Worn marks stay inside r+6; the glyph sits on the feet ellipse.
//
// Run: node scripts/assets/5273-ether-glyphs-study.mjs
// Writes docs/art/5273-ether-glyphs-study.png and prints its byte size.

import {
  C,
  body,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { etherGlyphVocab } from "./ether-glyph-vocab.mjs";
import { spiritWeaponVocab } from "./spirit-weapon-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./ether-study-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = etherGlyphVocab(S);
const K24 = etherGlyphVocab(2.4); // the close-ups
const K19 = etherGlyphVocab(1.9); // the glyphs side by side
const K1 = etherGlyphVocab(1); // game zoom

const { u, BODY, TRAIN, SNOW, WET_SAND, HEAVENLY, ETHER, R, castGlow, fallen } = K;

const BRASS = "#e8c27a";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar and cast bar on top.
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
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Actor */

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

/** The study's dashed limit round a body (not drawn in game): r+6 by default, r+8 for the north check. @param {Pt} b */
const limitRing = (b, Z = S, band = 6) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + band * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** The renderer's generic strike on a body: a white pin. @param {Pt} b */
const pin = (b) => disc(b[0], b[1] - R * 0.2, u(2.6), "#ffffff", 0.9);

/** A small red number's stand-in: the renderer's floating damage cue, as a short red bar over the head. @param {Pt} b @param {number} w */
const redCue = (b, w) =>
  `<rect x="${f(b[0] - u(w) / 2)}" y="${f(b[1] - R - u(16))}" width="${f(u(w))}" height="${f(u(2))}" fill="${ETHER.harm}" fill-opacity="0.9"/>`;

/** A small label under a body, the study's and not the game's. @param {Pt} b @param {string} s @param {number} [dy] */
const label = (b, s, dy = 36) => text(b[0] - s.length * 2.6, b[1] + dy, s, 9, C.inkDim);

// ---- positions ---------------------------------------------------------------------

const E = /** @type {Pt} */ ([62, 150]);
const A = /** @type {Pt} */ ([150, 118]);
const FOE = /** @type {Pt} */ ([205, 96]);
const FOE2 = /** @type {Pt} */ ([215, 170]);
const NEAR = /** @type {Pt} */ ([124, 132]); // a foe at melee reach of E

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 the language -----------------------------------------------------------------------
{
  const rnd = prng(1);
  const L = /** @type {Pt} */ ([70, 140]);
  const Rr = /** @type {Pt} */ ([180, 140]);
  const trio = /** @type {Pt[]} */ ([
    [45, 140],
    [125, 140],
    [205, 140],
  ]);
  rows.push({
    name: "The Ether language, second board: laid (the glyph by its ring structure), worn (the light), tied (the hem), picked up (the flash, the release)",
    beats: [
      scene({
        actors: [
          ally(L, 0.85, under(K.glyph5(L, "notched", 0.2))),
          ench(Rr, 0.85, mark(K.attuneSash(Rr, [{ el: "fire", t: 0.4 }]) + limitRing(Rr))),
        ],
      }),
      scene({
        actors: [
          ench(L, 0.85, mark(K.tied(L, Rr, "water"))),
          ally(Rr, 0.7, mark(K.release(Rr, 0.5, rnd))),
        ],
      }),
      scene({
        actors: [
          wear(
            ele(trio[0] ?? L, [200, 60], rnd, 0.6),
            under(K.glyph5(trio[0] ?? L, "sealed", 0, 0.5)),
          ),
          ally(trio[1] ?? L, 0.9, under(K.glyph5(trio[1] ?? L, "sealed"))),
          wear(
            ele(trio[2] ?? L, [120, 40], rnd, 0.3),
            mark(K.pickUp(trio[2] ?? L, 0.5), K.glyph5(trio[2] ?? L, "sealed", 0, 1, 0.5)),
          ),
        ],
      }),
      scene({
        actors: [
          ench(
            L,
            0.85,
            mark(
              K.attuneSash(L, [
                { el: "fire", t: 0.12 },
                { el: "water", t: 0.38 },
                { el: "air", t: 0.64 },
                { el: "earth", t: 0.9 },
              ]),
            ),
          ),
          ench(Rr, 0.85, mark(K.tied(Rr, [250, 140], "fire"))),
        ],
      }),
    ],
    captions: [
      "laid: the glyph is the storage ribbon on the feet ellipse, and the five new glyphs are told apart by the STRUCTURE of the rings (here Sacrifice's notch), not by a 2-3 px mark. Worn: the storage sash with a light in the element's colour",
      "tied: a conjure is the ribbon knotted at the weapon hand, two short tails, the hem in the element's colour (Frost's teal). Picked up: Second Wind pulls the sash off; it rises off the chest under a gold hem, beads fall in, the bloom opens",
      "the three real moments of a glyph: laid (the 1 s ETHER_CAST, rings drawing in), lying (onBody on the status clock), picked up (spentBy non-null: a ring's front arc flashes out before the feet, 22 u, 250 ms). A run-out is the 400 ms fade",
      "the tint rule: the element goes in ONE place per worn mark and nowhere else. The attunement's light (fire, water, air, earth on one sash), the conjure's hem. Ribbon, beads, rings and bloom stay Ether silver; help is a gold hem, harm a red one",
    ],
  });
}

// 1 Glyph of Concentration -----------------------------------------------------------------
{
  const rnd = prng(100);
  rows.push({
    name: "Glyph of Concentration: 1 s cast, 5 energy, 10 s; 15 s: your next spell cannot be interrupted",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph5(E, "sealed", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "sealed"))), plain(FOE)] }),
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.25), mark(K.pickUp(E, 0.45), K.glyph5(E, "sealed", 0, 1, 0.5))),
          plain(FOE),
        ],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "sealed", 0, 1, 0.35))), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the Ether cast on the hand, and under the feet the rings draw themselves in from the centre over the first 0.6 s. Five Energy. Nothing on the foe, no sky",
      "worn: SEALED. The outer ring is one thick closed band, 2.4 u where the other glyphs' are 1.3, with a thin inner ring and no marks at all: nothing gets through it. It has nothing to turn, so it is the one glyph that is still",
      "picked up: the protected spell starts and the glyph is spent at once (simulation spends every glyph as the spell starts). spentBy is its own id: the band thins and a ring's front arc flashes out from the feet, 22 u, 250 ms, while the spell casts on",
      "the end: at 15 s with no spell cast, spentBy null: the band thins to 0.35 and fades over 400 ms, no flash. A glyph replaced by another glyph sends no message and looks the same. The interrupt it refuses shows nothing: cut",
    ],
  });
}

// 2 Glyph of Sacrifice ---------------------------------------------------------------------
{
  const rnd = prng(200);
  rows.push({
    name: "Glyph of Sacrifice: 1 s cast, 5 energy, 15 s; 15 s: your next spell casts instantly and takes 30 s more to recharge; ends if a non-spell skill is used",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph5(E, "notched", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "notched", 0.15))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 1, { cast: undefined }),
            mark(K.pickUp(E, 0.6), K.glyph5(E, "notched", 0.3, 1, 0.5)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(ally(E, 0.9), mark(K.pickUp(E, 0.8), K.glyph5(E, "notched", 0.5, 1, 0.4))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: as every glyph, the rings drawing in. The opening is left in the outer ring from the first moment, at the front, toward the viewer",
      "worn: NOTCHED. The outer ring is opened at the front, 50 degrees, and the two ends are capped with beads: the way out the next spell takes at once. The notch turns with the glyph, a sixth of a turn in 8 s",
      "picked up: a spell cast on it. The spell has no cast bar (the bar's business, the instant cast is the bar's): the glyph flashes out under its own id. The 30 s added to the recharge is a cast rule, no message: cut",
      "the other end: a non-spell skill used (a signet, a stance). The status expires under its own id, so spentBy is set and the flash is the same. There is no third look; the run-out at 15 s is the 400 ms fade",
    ],
  });
}

// 3 Glyph of Renewal -----------------------------------------------------------------------
{
  const rnd = prng(300);
  rows.push({
    name: "Glyph of Renewal: 1 s cast, 5 energy, 10 s; 15 s: your next spell recharges instantly",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.7, { elite: true }), under(K.glyph5(E, "triple", 0, 0.5))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [wear(ally(E, 0.9), { under: K.glyph5(E, "triple"), over: "" }), plain(FOE)],
      }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 0.35, { elite: true }),
            mark(K.pickUp(E, 0.5), K.glyph5(E, "triple", 0, 1, 0.5)),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "triple", 0, 1, 0.35))), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the elite edge on the body, the three rings drawing in together from the centre",
      "worn: TRIPLE. Three rings at 1.08, 0.82 and 0.56 of the feet ellipse, the inner thinner each step, two units apart at the front: the renewing glyph, more ring than any other. No marks, nothing turning; at 1x it is the striped band (row 6)",
      "picked up: a spell cast on it, spent as the spell starts; spentBy its own id, the three rings thin and the flash leaves the feet. The spell's instant recharge is the bar's: cut",
      "the end: at 15 s, the fade. Renewal and Essence are the two quiet glyphs (no notch, no ticks, nothing moving); they read apart by what fills the ellipse: more rings here, a silver floor for Essence",
    ],
  });
}

// 4 Glyph of Essence -----------------------------------------------------------------------
{
  const rnd = prng(400);
  rows.push({
    name: "Glyph of Essence: 1 s cast, 5 energy, 20 s; 15 s: your next spell casts instantly and you lose all Energy",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph5(E, "poured", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "poured"))), plain(FOE)] }),
      scene({
        actors: [
          wear(
            ele(E, FOE, rnd, 1, { cast: undefined }),
            mark(K.pickUp(E, 0.6), K.glyph5(E, "poured", 0, 1, 0.5)),
          ),
          plain(FOE),
        ],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "poured", 0, 1, 0.35))), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the rings drawing in, and the floor inside them filling silver as they grow",
      "worn: POURED. The two rings as storage draws them, and the floor inside them a silver puddle (#98a4b2, the storage spill's grey): the reserve poured out on the ground. The one filled Ether glyph; nothing turns. At 1x the fill reads before any ring does",
      "picked up: the spell casts at once and the glyph flashes out under its own id. The Energy lost is set to zero with no event, so no beads rise out of the head: the Energy bar shows it, the art does not. The amount: cut",
      "the end: at 15 s the fade. Essence spent and Sacrifice spent are the same flash on a different ring: the notch and bead caps were Sacrifice's tell, the filled floor is Essence's, both read before the flash",
    ],
  });
}

// 5 Glyph of Elemental Power ---------------------------------------------------------------
{
  const rnd = prng(500);
  rows.push({
    name: "Glyph of Elemental Power: 1 s cast, 5 energy, 5 s; 25 s: elemental attributes +2 for your next 10 spells",
    beats: [
      scene({
        actors: [wear(ele(E, FOE, rnd, 0.7), under(K.glyph5(E, "ticked", 0, 0.5))), plain(FOE)],
      }),
      scene({ actors: [ally(E, 0.9, under(K.glyph5(E, "ticked", 0.1))), plain(FOE)] }),
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.6), under(K.glyph5(E, "ticked", 0.25))),
          wear(plain(FOE), mark(pin(FOE) + redCue(FOE, 8))),
        ],
      }),
      scene({
        actors: [
          wear(ele(E, FOE, rnd, 0.3), mark(K.pickUp(E, 0.5), K.glyph5(E, "ticked", 0.4, 1, 0.5))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the rings drawing in, the ticks coming after the rings as the marks do on the storage glyphs",
      "worn: TICKED. Ten ticks from the outer ring in past the inner, a cog of ten, never counting down: charges are not in the wire status, so the tenth spell and the first look the same. The ticks turn with the glyph, a sixth of a turn in 8 s",
      "a spell cast on it: a Fire spell lands on the foe, the +2 is the spell's. The glyph does not change: nothing is spent until the tenth, and the first nine spends send nothing of their own",
      "picked up, the tenth: the status expires under the CAST SPELL's id, any spell's (countSpellStarted counts every spell), never its own; any non-null spentBy is the pick-up, the same flash. The run-out at 25 s is the fade",
    ],
  });
}

// ---- layout ----------------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 8;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "worn / the land", "the beat / picked up", "the end / the case"];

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

// ---- 6 the glyphs read apart --------------------------------------------------------------
{
  const trio = /** @type {Pt[]} */ ([
    [45, 118],
    [125, 118],
    [205, 118],
  ]);
  /** @type {import("./ether-glyph-vocab.mjs").GlyphKind[]} */
  const five = ["sealed", "notched", "triple", "poured", "ticked"];
  /** @type {Array<"hollow" | "bead" | "drop">} */
  const three = ["hollow", "bead", "drop"];
  const topY = 62;
  const botY = 160;
  /** @type {Actor[]} */
  const oneX = [];
  five.forEach((kind, i) => {
    const b = /** @type {Pt} */ ([30 + i * 48, topY]);
    oneX.push(wear(ally(b, 0.85), under(K1.glyph5(b, kind, 0.2))));
  });
  three.forEach((kind, i) => {
    const b = /** @type {Pt} */ ([30 + i * 48, botY]);
    oneX.push(wear(ally(b, 0.85), under(K1.glyph(b, kind, 0.2))));
  });
  oneX.push(wear(ally([174, botY], 0.85), under(K1.immolation([174, botY], 0.3))));
  oneX.push(wear(ally([222, botY], 0.85), under(K1.swiftness([222, botY], 1.1))));
  extraRow(
    rows.length,
    "Reads apart, the glyphs: the five at 1.9x, the five and the storage three with Immolation and Swiftness at game zoom, the two element glyphs at 1.4x",
    [
      [
        scene({
          Z: 1.9,
          actors: [
            wear(ally(trio[0] ?? E, 0.85), under(K19.glyph5(trio[0] ?? E, "sealed"))),
            wear(ally(trio[1] ?? E, 0.85), under(K19.glyph5(trio[1] ?? E, "notched", 0.2))),
            wear(ally(trio[2] ?? E, 0.85), under(K19.glyph5(trio[2] ?? E, "triple"))),
          ],
        }) +
          label(trio[0] ?? E, "sealed", 66) +
          label(trio[1] ?? E, "notched", 66) +
          label(trio[2] ?? E, "triple", 66),
        "1.9x: Concentration SEALED (one thick closed band), Sacrifice NOTCHED (the front opened, bead caps), Renewal TRIPLE (three rings). Three structures a glance tells apart before any mark is read",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            wear(ally(trio[0] ?? E, 0.85), under(K19.glyph5(trio[0] ?? E, "poured"))),
            wear(ally(trio[1] ?? E, 0.85), under(K19.glyph5(trio[1] ?? E, "ticked", 0.2))),
            wear(ally(trio[2] ?? E, 0.85), under(K19.glyph(trio[2] ?? E, "bead", 0.2))),
          ],
        }) +
          label(trio[0] ?? E, "poured", 66) +
          label(trio[1] ?? E, "ticked", 66) +
          label(trio[2] ?? E, "storage: bead", 66),
        "1.9x: Essence POURED (the floor inside the rings a silver puddle), Elemental Power TICKED (ten inward ticks), and storage's Glyph of Energy (two rings, six beads) for scale. Storage's three keep their marks; the five have none",
        STUDY,
      ],
      [
        scene({ Z: 1, actors: oneX }) +
          text(8, 108, "sealed  notched  triple  poured  ticked", 9, C.inkDim) +
          text(8, 208, "hollow  bead  drop  Immolation  Swiftness", 9, C.inkDim),
        "1x, game zoom: the five (top) and storage's three with the two element glyphs (bottom). Band, notch, striped band, filled floor and cog all survive at 1 px per unit; the storage marks need the bar. This is the proof the structure rule was for",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(ally(trio[0] ?? E, 0.85), under(K.immolation(trio[0] ?? E, 0.3))),
            wear(ally(trio[1] ?? E, 0.85), under(K.swiftness(trio[1] ?? E, 1.1))),
            wear(ally(trio[2] ?? E, 0.85), under(K.glyph5(trio[2] ?? E, "notched", 0.2))),
          ],
        }) +
          label(trio[0] ?? E, "Immolation", 50) +
          label(trio[1] ?? E, "Swiftness", 50) +
          label(trio[2] ?? E, "Sacrifice", 50),
        "1.4x: Glyph of Immolation (orange, filled, six spokes, turning slowly) and Glyph of Swiftness (pale violet, filled, six commas, spinning fast) beside an Ether glyph: silver rings, a gold hem, and only Essence filled, in grey. Hue keeps the families apart",
        STUDY,
      ],
    ],
  );
}

// ---- 7 the four attunements ----------------------------------------------------------------
{
  const rnd = prng(700);
  const four = /** @type {Pt[]} */ ([
    [40, 130],
    [100, 130],
    [160, 130],
    [220, 130],
  ]);
  /** @type {import("./ether-glyph-vocab.mjs").Element[]} */
  const els = ["fire", "water", "air", "earth"];
  const Cc = /** @type {Pt} */ ([125, 112]);
  extraRow(
    rows.length + 1,
    "Fire, Water, Air, Earth Attunement: 1 s cast, 10 energy, 30 s; 55 s: each spell of that line gives back 1 Energy + 30% of its cost",
    [
      [
        scene({
          actors: four.map((b, i) =>
            ench(b, 0.85, mark(K.attuneSash(b, [{ el: els[i] ?? "fire", t: 0.2 + i * 0.2 }]))),
          ),
        }) +
          label(four[0] ?? E, "fire", 40) +
          label(four[1] ?? E, "water", 40) +
          label(four[2] ?? E, "air", 40) +
          label(four[3] ?? E, "earth", 40),
        "worn: the one sash, each with its travelling light a fifth of the sash long, shoulder to hip and back in 4 s, in the element's colour: ember, teal with a pale core, violet, ochre. The ribbon itself stays silver. skillId names the element",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              ele(E, FOE, rnd, 0.6, { enchanted: true }),
              mark(K.attuneBeat(E, "fire", 0.6, 0.5, rnd)),
            ),
            wear(
              ele(A, FOE, rnd, 0.6, { enchanted: true, elite: true }),
              mark(
                K.pulse(A, 0.5) + K.sash(A, { lit: 0.75, flare: 0.8 }) + K.inMotes(A, 3, rnd, 0.6),
              ),
            ),
            plain(FOE),
          ],
        }),
        "the beat: a Fire spell under Fire Attunement (left): impact under its id, energy and no hit: energyOnly. The chest pulses, the light flares wide, four beads fall into the head. Right, Elemental Attunement's (storage): same sash, white light",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [
            ench(
              Cc,
              0.85,
              mark(
                K24.attuneSash(
                  Cc,
                  [
                    { el: "fire", t: 0.1 },
                    { el: "water", t: 0.35 },
                    { el: "air", t: 0.6 },
                    { el: "earth", t: 0.85 },
                  ],
                  { w: 3.4, beads: 1 },
                ) + limitRing(Cc, 2.4),
              ),
            ),
          ],
        }),
        "2.4x: all four attunements with Aura of Restoration and Energy Boon on one body. One sash, Boon's width, Aura's ribbon, four lights at their own places. Everything inside r+6 (dashed): the lights sit on the ribbon, they add no width",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              ele(E, FOE, rnd, 0.6, { enchanted: true }),
              mark(K.attuneSash(E, [{ el: "earth", t: 0.5 }])),
            ),
            plain(FOE),
          ],
        }),
        "the case: an Earth spell cast at full Energy. gainEnergy emits nothing when the bar is full, so there is no beat: the light goes on travelling, no pulse, no beads. The end at 55 s is the sash fading 400 ms. The amount: cut",
        STUDY,
      ],
    ],
  );
}

// ---- 8 attunement cases --------------------------------------------------------------------
{
  const rnd = prng(800);
  extraRow(
    rows.length + 2,
    "The attunements: the cast, a foe wearing one, reduced motion, several Elementalists",
    [
      [
        scene({ actors: [ele(E, FOE, rnd, 0.7), plain(FOE)] }),
        "the cast, 1 s: ETHER_CAST, the silver on the hand, 10 Energy. The sash appears when the status does, with its light at the shoulder; the cast draws nothing of the element",
        STUDY,
      ],
      [
        scene({
          actors: [
            ally(E, 0.9),
            wear(
              /** @type {Actor} */ ({
                x: FOE[0],
                y: FOE[1],
                team: C.foe,
                health: 0.8,
                enchanted: true,
              }),
              mark(K.attuneSash(FOE, [{ el: "water", t: 0.55 }])),
            ),
          ],
        }),
        "a foe wearing Water Attunement: the same sash and teal light on the foe's body. A foe has no Energy bar on the wire, so its beats are the only sign it is paying less; the art is per body, not per team",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(
              E,
              0.85,
              mark(K.attuneSash(E, [{ el: "air", t: 0.08 }]) + K.inMotes(E, 3, rnd, 0.3)),
            ),
            plain(FOE),
          ],
        }),
        "reduced motion: the light is held at the shoulder in its colour and does not travel; on the beat the beads hang over the head and the pulse is a still that appears and goes",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              ele(E, FOE, rnd, 0.6, { enchanted: true }),
              mark(K.attuneBeat(E, "fire", 0.5, 0.6, rnd)),
            ),
            ench(A, 0.85, mark(K.attuneSash(A, [{ el: "air", t: 0.7 }]))),
            plain(FOE),
          ],
        }),
        "two Elementalists: each attunement is one body's, each beat one message's. Fire's beat on the left never touches Air's sash on the right. Elemental Attunement on the same body would add its white light to the same ribbon",
        STUDY,
      ],
    ],
  );
}

// ---- 9 the three conjures -------------------------------------------------------------------
{
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const far = /** @type {Pt} */ ([300, 135]);
  extraRow(
    rows.length + 3,
    "Conjure Flame, Frost, Lightning: 1 s cast, 10 energy, 30 s; 60 s: +17 fire, cold or lightning on every blow of a weapon of that element",
    [
      [
        scene({
          actors: [
            ench(trio[0] ?? E, 0.85, mark(K.tied(trio[0] ?? E, far, "fire"))),
            ench(trio[1] ?? E, 0.85, mark(K.tied(trio[1] ?? E, far, "water"))),
            ench(trio[2] ?? E, 0.85, mark(K.tied(trio[2] ?? E, far, "air"))),
          ],
        }) +
          label(trio[0] ?? E, "Flame", 44) +
          label(trio[1] ?? E, "Frost", 44) +
          label(trio[2] ?? E, "Lightning", 44),
        "worn: the ribbon tied at the weapon hand (casterBounds' hand point), a knot bead and two tails 10 u long, the hem in the element's colour: ember, teal, violet. The same mark on every bearer; the weapon's type is not on the wire",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(E, 0.85, mark(K.tied(E, NEAR, "fire", { flare: 0.8 }))),
            wear(plain(NEAR), mark(K.conjureHit(NEAR, "fire", 0.5) + pin(NEAR) + redCue(NEAR, 8))),
          ],
        }),
        "the blow, melee: the conjure's own message, damage 1 under its id at the victim. The knot flares (firedAt), a tinted ring leaves the hand; at the victim a ring with the ember hem leaves the body, two silver beads thrown off, the white pin",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(plain(FOE2), mark(K.conjureHit(FOE2, "water", 0.6) + pin(FOE2) + redCue(FOE2, 8))),
          ],
        }),
        "no caster in view, a wand blow from off screen: the hit draws at the victim's at alone (hitBounds), the teal-hemmed ring and the pin. Nothing joins hand and victim; a victim on another layer gets the same",
        STUDY,
      ],
      [
        scene({
          actors: [ench(E, 0.85, mark(K.tied(E, FOE, "air"))), plain(FOE)],
        }),
        "a conjure that never fires: Lightning tied on a body swinging a fire sword. The mark lies worn for 60 s, identical, and no message comes; the client cannot say why and does not guess. A wire field is out of scope",
        STUDY,
      ],
    ],
  );
}

// ---- 10 conjure cases -------------------------------------------------------------------------
{
  const rnd = prng(1000);
  const SW = spiritWeaponVocab(2.4);
  const L = /** @type {Pt} */ ([70, 125]);
  const Rr = /** @type {Pt} */ ([180, 125]);
  const far = /** @type {Pt} */ ([400, 125]);
  const other = /** @type {Pt} */ ([225, 80]);
  extraRow(
    rows.length + 4,
    "The conjures: against Spirit's weapon spells, the cast, a victim on another layer, the end",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(L, 0.85, mark(K24.tied(L, far, "fire"))),
            wear(
              /** @type {Actor} */ ({
                x: Rr[0],
                y: Rr[1],
                team: C.friend,
                health: 0.85,
                enchanted: true,
              }),
              mark(SW.wornWeapon(Rr, far, "brutal", rnd)),
            ),
          ],
        }),
        "2.4x: Conjure Flame's tied ribbon (left) against Brutal Weapon (right, Spirit board B): an iron cuff with a tag, an ash band on the blade. Silver cloth with a coloured hem against iron and ash; both at the hand, inside r+6",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(ele(E, FOE, rnd, 0.6), mark(K.tied(E, FOE, "water", { k: 0.5 }))),
            plain(FOE),
          ],
        }),
        "the cast, 1 s: ETHER_CAST on the hand; the knot ties as the status lands and the tails grow to their 10 u over the first 0.4 s",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(E, 0.85, mark(K.tied(E, other, "air", { flare: 0.6 }))),
            wear(plain(other, C.foe, 0.6), mark(K.conjureHit(other, "air", 0.4) + pin(other))),
          ],
        }),
        "a victim on another layer, up a ramp: the knot flares on the caster's layer, the ring and pin draw on the victim's. Each half needs only its own point; nothing is drawn between",
        STUDY,
      ],
      [
        scene({
          actors: [ally(E, 0.85, mark(K.tied(E, FOE, "fire", { a: 0.35 }))), plain(FOE)],
        }),
        "the end: 60 s, or stripped by a foe. The knot and tails thin to 0.35 and fade over 400 ms, no flash: a conjure is never picked up, it runs out",
        STUDY,
      ],
    ],
  );
}

// ---- 11 Second Wind -------------------------------------------------------------------------------
{
  const rnd = prng(1100);
  const L = /** @type {Pt} */ ([70, 135]);
  const Rr = /** @type {Pt} */ ([180, 135]);
  extraRow(
    rows.length + 5,
    "Second Wind (elite): 1 s cast, 5 energy + 5 Overcast, 5 s; +1 Energy and +5 Health per point of Overcast; you lose all enchantments",
    [
      [
        scene({
          actors: [
            wear(
              ele(E, FOE, rnd, 0.7, { enchanted: true, elite: true }),
              mark(
                K.attuneSash(E, [{ el: "fire", t: 0.5 }], { beads: 2 }) + K.tied(E, FOE, "fire"),
              ),
            ),
            plain(FOE),
          ],
        }),
        "the cast, 1 s: the elite edge, ETHER_CAST on the hand, the body still wearing what it is about to shed: here Fire Attunement, Ether Renewal's beads and Conjure Flame. The Overcast is never on the wire for others: cut",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              /** @type {Actor} */ ({ x: E[0], y: E[1], team: C.friend, health: 0.7, elite: true }),
              mark(K.release(E, 0.5, rnd, 2) + K.tied(E, FOE, "fire", { a: 0.4 })),
            ),
            plain(FOE),
          ],
        }),
        "the release: impact at the caster, energyOnly: beads on energy, bloom on a healed hit (none at full Health), lift on releasedBy, one per body. The sash rises off under a gold hem and fades, beads fall into the head, the bloom opens on the chest",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              /** @type {Actor} */ ({ x: L[0], y: L[1], team: C.friend, health: 0.7, elite: true }),
              mark(K.release(L, 0.65, rnd, 2)),
            ),
            wear(ally(Rr, 0.35), mark(K.spill(Rr, 0.8, rnd) + redCue(Rr, 10))),
          ],
        }) +
          label(L, "Second Wind", 46) +
          label(Rr, "Ether Prodigy's end", 46),
        "reads apart: Second Wind (left) against Ether Prodigy's end (right, storage): gold hem rising with beads falling in and a bloom, against red hem falling to a silver puddle with a red number. Up and gold is help; down and red is harm",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(
              /** @type {Actor} */ ({ x: E[0], y: E[1], team: C.friend, health: 0.8, elite: true }),
              mark(K.bloom(E, 40, 1) + K.inMotes(E, 4, rnd, 0.3)),
            ),
            plain(FOE),
          ],
        }),
        "reduced motion, and after: the release is a still (sash half off, bloom open) that appears and goes in 400 ms; the beads hang. Then the body is bare: no sash, no ribbon, the brass ring gone. A caster with nothing worn still gets the bloom and beads",
        STUDY,
      ],
    ],
  );
}

// ---- 12 the stack and the edges ----------------------------------------------------------------
{
  const Cc = /** @type {Pt} */ ([125, 112]);
  const N = /** @type {Pt} */ ([62, 150]);
  const NORTH = /** @type {Pt} */ ([62, 62]);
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
  /** @type {import("./ether-glyph-vocab.mjs").GlyphKind[]} */
  const kinds = ["ticked", "notched", "sealed", "poured"];
  /** @type {import("./ether-glyph-vocab.mjs").Element[]} */
  const els = ["fire", "air", "water", "earth"];
  extraRow(
    rows.length + 6,
    "The stack and the edges: glyph, attunement and conjure on one body, a dead caster, a foe due north, the 4v4 at game zoom",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(
              Cc,
              0.85,
              under(K24.glyph5(Cc, "ticked", 0.2)),
              mark(
                K24.attuneSash(Cc, [{ el: "air", t: 0.3 }]) +
                  K24.tied(Cc, [300, 112], "fire") +
                  limitRing(Cc, 2.4),
              ),
            ),
          ],
        }),
        "2.4x: Glyph of Elemental Power laid, Air Attunement worn, Conjure Flame tied: feet, chest, hand. The three places never share a pixel, so three skills on one body read as three. The sash and knot inside r+6, the glyph on the feet ellipse",
        STUDY,
      ],
      [
        scene({ actors: [{ x: N[0], y: N[1], team: C.friend, down: true }, plain(FOE)] }),
        "a dead caster: the glyph went with the body, the sash and the knot with it; no end beat is drawn on a corpse, whatever spentBy or releasedBy says. The storage rule, held",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(
              N,
              0.85,
              under(K.glyph5(N, "sealed")),
              mark(
                K.attuneSash(N, [{ el: "fire", t: 0.45 }]) +
                  K.tied(N, NORTH, "water") +
                  limitRing(N, S, 8),
              ),
            ),
            wear(plain(NORTH), mark(limitRing(NORTH, S, 8))),
          ],
        }),
        "a foe due north (#5549), both r+8 lines dashed: the sash stops at r+6, the knot and tails hang at the hand toward the foe and stay under r+8, the glyph lies on the feet ellipse below. Nothing of the caster's reaches the foe's bar",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...friends.map((b, i) =>
              wear(
                /** @type {Actor} */ ({
                  x: b[0],
                  y: b[1],
                  team: C.friend,
                  health: 0.8,
                  enchanted: true,
                }),
                under(K1.glyph5(b, kinds[i] ?? "sealed", 0.2)),
                mark(
                  K1.attuneSash(b, [{ el: els[i] ?? "fire", t: 0.2 + i * 0.2 }]) +
                    (i % 2 === 0 ? K1.tied(b, foes[i] ?? b, "fire") : ""),
                ),
              ),
            ),
            ...foes.map((b, i) =>
              i === 0
                ? wear(plain(b), mark(K1.conjureHit(b, "fire", 0.5) + K1.pulse(b, 0)))
                : plain(b),
            ),
          ],
          air: K1.pickUp(friends[1] ?? N, 0.4),
        }),
        "1x, 4v4 at game zoom: four Elementalists each with a glyph, an attunement, two with a conjure; a glyph being picked up, a blow landing. The five structures, the four lights and the knots all read; the bar names the skill",
        STUDY,
      ],
    ],
  );
}

// ---- 13 floors ----------------------------------------------------------------------------------------
{
  /** The kit on a floor: a caster with a notched glyph, Fire Attunement's light and Conjure Flame; an ally mid-release; a foe taking the blow. */
  const kitOn = (/** @type {Rnd} */ rnd) => {
    const c = /** @type {Pt} */ ([62, 150]),
      a = /** @type {Pt} */ ([150, 112]),
      v = /** @type {Pt} */ ([205, 170]);
    return scene({
      actors: [
        ench(
          c,
          0.85,
          under(K.glyph5(c, "notched", 0.2)),
          mark(K.attuneSash(c, [{ el: "fire", t: 0.6 }]) + K.tied(c, v, "fire", { flare: 0.5 })),
        ),
        wear(
          /** @type {Actor} */ ({ x: a[0], y: a[1], team: C.friend, health: 0.7, elite: true }),
          mark(K.release(a, 0.5, rnd, 2)),
        ),
        wear(plain(v), mark(K.conjureHit(v, "fire", 0.5) + pin(v))),
      ],
    });
  };
  const floors = /** @type {Array<[string, { fill: string, dark: string, light: string }]>} */ ([
    [
      "heavenly ground #e8dfc8: silver on cream. The rings carry on their dark step (#56626f) and gold hem; the notch reads as a break in the step line. The tinted light and hem are the loudest things here, as they should be",
      HEAVENLY,
    ],
    [
      "snow #7d8a8e: the floor nearest the silver. The step is the ring; the sealed band would be the step twice as wide. The ember light and the ember hem read first; the gold hem of the release is a warm thread",
      SNOW,
    ],
    [
      "wet sand #878472: the hem's gold nearly the floor's hue; the ring structure reads as shape on the feet ellipse before it reads as silver. Earth's ochre light would be the one tint to watch here: it is kept brighter than the hem",
      WET_SAND,
    ],
    [
      "Training Ground grass #353926: light on dark, the easy case. Rings, notch, light, knot, release and burst all read; the hall #3a3834 is the same case. The teal light of Water needs its pale core on every floor",
      TRAIN,
    ],
  ]);
  extraRow(
    rows.length + 7,
    "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
    floors.map(([cap, floor], i) => [kitOn(prng(2001 + i)), cap, floor]),
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Ether (Elementalist, the glyphs): signature study for the second Ether board of #5273, thirteen skills, 1.4 px/unit, Elementalist left",
    13,
  ) +
  text(
    LEFT,
    38,
    "Ether laid down (the glyph, told by ring structure), worn (the sash, the element in its light), tied (the conjure, the element in its hem), picked up",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #ffffff · silver #dde5ee · step #56626f · hem #c9a24a (help) · harm #ff7b72 · tints, one place each: fire #ff8a3d, water #3f8a94 (core #c4e3e6), air #a77bff, earth #c98d3c",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "glyph rings 1.08 and 0.74 of the feet ellipse, 1.3 u; sealed band 2.4 u · notch 50 deg at the front, bead caps 1.9 u · triple 1.08, 0.82, 0.56 · poured: puddle #98a4b2 fill at 0.5 · ticks 10, 1.08 in to 0.62",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "pick-up front arc 8 to 22 u in 250 ms · light a fifth of the sash, 4 s there and back · knot 2.8 u, tails 10 u, hem tinted · blow ring 5 to 14 u · release: sash lifts 6 u, bloom 40, four beads in · run-out fade 400 ms",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const { out, bytes } = render("5273-ether-glyphs-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
