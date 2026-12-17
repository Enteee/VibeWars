// Holy, the Protection Prayers shields: the signature study for Monk
// slice 4 of #5273, board A of three (B is the reversals and the bonds,
// C the cleanses, the pacts and Rebirth). Row 0 is what this board adds
// to the Holy family language: the guard (a soft gold-white arc on the
// body's top rim, between the edge and the brass ring, whose arc length
// is the block chance), the lintel (the per-hit cap as a bar across the
// top of the head), the stake ring (footing, on the ground) and the palms
// (Shielding Hands, outside the shoulders where Healing Hands' lamps are
// inside them), and the three beats: a block, a cap, an end heal. Then
// twelve shields, four beats each: the cast, the worn look, the beat and
// the end or the case that tells the skill apart. Then the kit on four
// floors, the reads-apart panels with a 4v4 at game zoom, and the stack
// with reduced motion, no caster in view, and after the ends.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19. Worn marks stay inside
// r+6. A block arrives as the attack-blocked event (Aegis: attack-missed)
// at the body, with no status id: the flare is the client joining it to
// the guard that body wears; the cap, the reduction and the refused
// knockdown send nothing and their flares are intent. The doc says which.
//
// Run: node scripts/assets/5273-holy-guard-study.mjs
// Writes docs/art/5273-holy-guard-study.png and prints its byte size.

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
import { holyGuardVocab } from "./holy-guard-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyGuardVocab(S);
const K2 = holyGuardVocab(2.4); // the close-ups
const K19 = holyGuardVocab(1.9); // the 1.9x panels
const K16 = holyGuardVocab(1.6); // the four-abreast panel
const K1 = holyGuardVocab(1); // game zoom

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
const FOE = /** @type {Pt} */ ([212, 98]);

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// ---- this board's helpers ------------------------------------------------------------

const ATT = /** @type {Pt} */ ([176, 104]); // a foe adjacent to the ally, swinging
/** An enchanted foe (Pensive Guardian's case). @param {Pt} b */
const enchFoe = (b) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.foe, health: 0.8, enchanted: true });
/** The renderer's upkeep mote for a maintained enchantment. @param {Pt} b */
const kept = (b, Z = S) => mark((Z === S ? K : Z === 2.4 ? K2 : K19).upkeep(b));
/** The renderer's number over a head, as a Mark. @param {Pt} b @param {string} s */
const num = (b, s, fill = "#ffffff") => mark(K.figureText(b, s, fill));

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  const b = /** @type {Pt} */ ([125, 118]);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const a = /** @type {Pt} */ ([48, 146]);
  const att = /** @type {Pt} */ ([88, 98]);
  const c = /** @type {Pt} */ ([130, 150]);
  const e = /** @type {Pt} */ ([208, 130]);
  rows.push({
    name: "The guard language: the guard on the top rim, its arc the block chance; the lintel, the stake ring, the palms; the three beats",
    beats: [
      scene({
        Z: 2.4,
        actors: [ench(b, 0.9, K2.guard(b, 0.5), K2.lamp(b, "fill"), K2.hands(b))],
        air: limitRing(b, 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, K19.guard(trio[0], 0.5)),
          ench(trio[1], 0.9, K19.guard(trio[1], 0.75, { armor: true })),
          ench(trio[2], 0.9, K19.guard(trio[2], 1, { closed: true })),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, K19.lintel(trio[0])),
          ench(trio[1], 0.9, K19.stakeRing(trio[1])),
          ench(trio[2], 0.9, K19.palms(trio[2])),
        ],
      }),
      scene({
        actors: [
          ench(a, 0.9, K.guard(a, 0.5, { flare: 1 }), K.block(a, att, 0.5)),
          plain(att),
          ench(c, 0.8, K.lintel(c, { flare: 1 }), num(c, "-48")),
          ally(e, 0.9, mark(K.endHeal(e, 41, 1, rnd)), num(e, "+41", HOLY.light)),
        ],
        air: K.blowLine(att, a),
      }),
    ],
    captions: [
      "2.4x: a Protection enchantment is a guard, a soft gold-white arc on the body's top rim between the edge and the brass ring, white heart, no edge. The lamp keeps the heart side, the hands the shoulders, all inside r+6",
      "1.9x: the arc is the block chance. Guardian's 50% is ±45°, Shield of Deflection's 75% is ±67.5° with the armor band just inside the rim; Aegis closes the ring and sheens the body: the veil. One rule, three skills",
      "1.9x: the lintel, a short bar across the top of the head with a tick at each end: the per-hit cap. The stake ring, a thin ground ring with four pegs: the body cannot be moved. The palms: two short guards outside the shoulders",
      "the three beats: a block (the guard flares whole, a white point with two rays where the blow met it, on the attack-blocked event), a cap (the lintel flares, the number is small; intent), an end heal (board B's bloom)",
    ],
  });
}

// 1 Guardian -------------------------------------------------------------------------
{
  const rnd = prng(100);
  rows.push({
    name: "Guardian: 1 s cast, 5 energy, 6 s; 6 s: 50% chance to block",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.7),
          ench(ALLY, 0.9, K.forming(ALLY, 0.5, 0.45)),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.guard(ALLY, 0.5)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 0.5, { flare: 1 }), K.block(ALLY, ATT, 0.5)),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.fading(ALLY, 0.5, 0.6)), plain(FOE)] }),
    ],
    captions: [
      "the cast, 1 s: the Monk's glow toward the ally, and on the ally the guard draws itself from the top outward over the last 0.4 s of the bar, from 0.6 lit to full. Nothing in the sky, nothing on the ground",
      "worn: the guard at 50%, ±45° on the top rim, 2 u, with the brass ring the renderer draws. The plainest Protection mark and the one the line is named after; every other guard is this one wider, closed, or decorated",
      "the block: an adjacent foe swings and the guard flares whole for 250 ms, a white point and two rays at the arc's end nearest the blow: the attack-blocked event at a body wearing a guard. Today it floats 'block' with a sound",
      "the end, 6 s: the guard thins to 1 u and fades over 400 ms, no end impact. A blocked hit does not end Guardian, so there is nothing to count; the status clock is the whole story",
    ],
  });
}

// 2 Pensive Guardian ---------------------------------------------------------------------
{
  const rnd = prng(200);
  rows.push({
    name: "Pensive Guardian: 1 s cast, 5 energy, 5 s; 9.8 s: 50% chance to block attacks from enchanted foes",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.7),
          ench(ALLY, 0.9, K.forming(ALLY, 0.5, 0.5)),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.pensive(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.pensive(ALLY, 1, 1), K.block(ALLY, ATT, 0.5)),
          enchFoe(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.7, K.pensive(ALLY), mark(hit(ALLY)), num(ALLY, "-31")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
    ],
    captions: [
      "the cast, 1 s: Guardian's cast, the same arc forming. The two are cast alike and worn almost alike; the tell comes with the beads",
      "worn: the 50% guard with three brass beads on it, at the top and ±30°: the brass of the brass ring, the attackers' enchantments, carried on the shield. 9.8 s, the longest timed guard",
      "the case: an enchanted foe (brass ring) swings, and the guard flares and blocks like Guardian's, on the same attack-blocked event. The beads stay lit through the flare: the flare says blocked, the beads say by whom",
      "the miss: an unenchanted foe swings and the blow lands, the renderer's white strike and its number, the guard unmoved. A guard that does not flare at a hit is this one or a failed roll; the beads say which",
    ],
  });
}

// 3 Shield of Deflection (elite) ---------------------------------------------------------
{
  const rnd = prng(300);
  const pair = /** @type {Pt[]} */ ([
    [80, 135],
    [170, 135],
  ]);
  rows.push({
    name: "Shield of Deflection: 0.25 s cast, 10 energy, 5 s; 8.6 s: 75% chance to block, +27 armor",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.9, K.forming(ALLY, 0.75, 0.3)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 0.75, { armor: true })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 0.75, { armor: true, flare: 1 }), K.block(ALLY, ATT, 0.75)),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(pair[0], 0.9, K19.guard(pair[0], 0.5)),
          ench(pair[1], 0.9, K19.guard(pair[1], 0.75, { armor: true })),
        ],
      }),
    ],
    captions: [
      "the quarter-second hand: the glow barely forms before the bar is full, and the guard is already a third drawn. The elite edge at r+5 is the renderer's and comes with the status",
      "worn: the 75% guard, ±67.5°, and the armor band: a 1.3 u arc of the deeper gold (#e8c060) just inside the rim under the same span. Wider shield, more block; a band inside, armor. The two readings of the one rule",
      "the block: the wide guard flares, the point sits where the blow came in, two rays out. Three in four swings do this (attack-blocked); the fourth lands on the armor band instead and the number is smaller, the band unlit",
      "1.9x, apart from Guardian: the 50% crescent plain on the left, the 75% with the band on the right. At game zoom the width is the tell first, the band second",
    ],
  });
}

// 4 Aegis ----------------------------------------------------------------------------------
{
  const rnd = prng(400);
  rows.push({
    name: "Aegis: 0.25 s cast, 10 energy, 30 s, one ally; 2.6 s: attacks miss, foes' spells cannot target",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.9, K.forming(ALLY, 1, 0.35)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.guard(ALLY, 1, { closed: true })), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 1, { closed: true, flare: 0.8 }), K.block(ALLY, ATT, 2)),
          plain(ATT),
          wear(plain(FOE), mark(K.castGlow(FOE, ALLY, rnd))),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 1, { closed: true, k: 0.4 })),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, a quarter second: the arc forming, but this one keeps going past the shoulders. The 30 s recharge is the price of a shield that closes",
      "worn: the veil. The guard closed into a ring at the rim, the body under a faint gold-white sheen with one gloss at the upper left: glass over the ally. The one Protection mark that covers the whole body, so the one that may",
      "the beat: a swing meets the glass and flares the whole ring, on the attack-missed event that floats 'miss' today; a foe's cast toward the ally has nothing to land on. The fizzle is intent: the cast has no target",
      "the end, 2.6 s: the shortest wear in the line. The veil thins to 0.4 and goes in 400 ms, no end impact; the status clock is the only timing the renderer needs",
    ],
  });
}

// 5 Shield Guardian --------------------------------------------------------------------------
{
  const rnd = prng(500);
  const bloom30 = 4 + 30 / 18;
  rows.push({
    name: "Shield Guardian: 1.5 s cast, 5 energy, 25 s; 3 s on allies in earshot: 75% block; a block heals allies in earshot 30 and ends it on the blocker",
    beats: [
      scene({
        actors: [
          wear(monk(CASTER, CASTER, rnd, 0.6), K.forming(CASTER, 0.75, 0.4)),
          ench(ALLY, 0.9, K.forming(ALLY, 0.75, 0.4)),
          ench(ALLY2, 0.8, K.forming(ALLY2, 0.75, 0.4)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          ench(CASTER, 0.9, K.guard(CASTER, 0.75)),
          ench(ALLY, 0.9, K.guard(ALLY, 0.75)),
          ench(ALLY2, 0.8, K.guard(ALLY2, 0.75)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          ench(
            CASTER,
            0.9,
            K.guard(CASTER, 0.75),
            mark(K.bloom(CASTER, 1, 1, bloom30)),
            num(CASTER, "+30", HOLY.light),
          ),
          ench(
            ALLY,
            0.9,
            K.guard(ALLY, 0.75, { flare: 1 }),
            K.block(ALLY, ATT, 0.75),
            mark(K.bloom(ALLY, 1, 1, bloom30) + K.shockRing(ALLY, 20, 0.5)),
          ),
          ench(
            ALLY2,
            0.8,
            K.guard(ALLY2, 0.75),
            mark(K.bloom(ALLY2, 1, 1, bloom30)),
            num(ALLY2, "+30", HOLY.light),
          ),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          ench(CASTER, 0.9, K.guard(CASTER, 0.75)),
          ally(ALLY, 0.9),
          ench(ALLY2, 0.8, K.guard(ALLY2, 0.75)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the cast, 1.5 s: no target; the Monk casts on the air and the 75% guard forms on every ally in earshot, the Monk included, all at the same pace. The longest Protection cast, with a visible reach",
      "worn: three 75% guards, one per body, no armor band: Shield Guardian blocks like Deflection and armors like nothing. 3 s, so it is a held breath: everyone shielded, waiting for the one swing",
      "the beat: one ally blocks. Their guard flares and a 20 u ring leaves them; the bloom opens on every ally in earshot, 30 is 5.7 u, the blocker too. The flare is the attack-blocked event; the blooms are the heal impact under the skill's own id",
      "after: the blocker is bare, the guard spent on the one block; the other two keep theirs until a swing or 3 s. One shield gone from a row of three is the read at game zoom",
    ],
  });
}

// 6 Protective Spirit --------------------------------------------------------------------
{
  const rnd = prng(600);
  const trio = /** @type {Pt[]} */ ([
    [60, 128],
    [125, 128],
    [190, 128],
  ]);
  rows.push({
    name: "Protective Spirit: 0.25 s cast, 10 energy, 5 s; 19.4 s: no hit takes more than 10% of maximum health",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.9, K.lintel(ALLY, { k: 0.5 })),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.lintel(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.8, K.lintel(ALLY, { flare: 1 }), mark(hit(ALLY)), num(ALLY, "-48")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        Z: 1,
        actors: [
          ench(trio[0], 0.9, K1.lintel(trio[0])),
          ench(trio[1], 0.9, K1.guard(trio[1], 0.5)),
          ench(trio[2], 0.9, K1.guard(trio[2], 1, { closed: true })),
        ],
      }),
    ],
    captions: [
      "the cast, a quarter second: the lintel appears half lit over the head and brightens with the bar. No arc: this is not a block, and it does not sit on the rim",
      "worn: the lintel, a 1.8 u bar lying across the top of the head, ±0.42 r, a tick down at each end: a lid, no more than this. 19.4 s, the longest timed wear in the line, so it is quiet",
      "the cap: a heavy blow lands and the lintel flares, a white tick drops onto it, and the number is 48, a tenth of 480. The cap is a status field, not an event: the flare is intent, the small number is what the renderer shows",
      "at game zoom (1 px/u): lintel, Guardian's crescent, Aegis's veil on three 14 px bodies. A bar, an arc, a ring: three shapes at the top of the head, read apart before any colour",
    ],
  });
}

// 7 Protective Bond --------------------------------------------------------------------------
{
  const rnd = prng(700);
  const pair = /** @type {Pt[]} */ ([
    [80, 135],
    [170, 135],
  ]);
  rows.push({
    name: "Protective Bond: 2 s cast, 10 energy, maintained; no hit takes more than 5% of maximum health; the Monk pays 3.6 energy per hit",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.35), ally(ALLY, 0.9), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.lintel(ALLY, { thin: true }), kept(ALLY)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(
            ALLY,
            0.85,
            K.lintel(ALLY, { thin: true, flare: 1 }),
            kept(ALLY),
            mark(hit(ALLY)),
            num(ALLY, "-24"),
          ),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(pair[0], 0.9, K19.lintel(pair[0])),
          ench(pair[1], 0.9, K19.lintel(pair[1], { thin: true }), kept(pair[1], 1.9)),
        ],
      }),
    ],
    captions: [
      "the cast, 2 s: a long glow toward the ally and nothing on them until the bar fills. The maintained Protection spells all cast in 2 s; the slow hand is the tell that something is about to be kept",
      "worn: the thin lintel, 1.2 u, and the renderer's upkeep mote riding the brass ring. Spirit's lid, kept: thinner because it is a half of Spirit's cap and because it stays as long as the Monk pays",
      "the beat: the cap, as Spirit's, and the Monk's energy bar drops 3.6 for it. Nothing is drawn for the price: the energy bar is the renderer's, and a bead from the Monk would be Ether's language, not Holy's",
      "1.9x, the two lintels: Spirit's 1.8 u on the left, the Bond's 1.2 u with the upkeep mote on the right. Thickness and the mote; at game zoom the mote alone is enough",
    ],
  });
}

// 8 Shield of Absorption ----------------------------------------------------------------------
{
  const rnd = prng(800);
  const four = /** @type {Pt[]} */ ([
    [36, 135],
    [95, 135],
    [154, 135],
    [213, 135],
  ]);
  rows.push({
    name: "Shield of Absorption: 1 s cast, 5 energy, 10 s; 6.2 s: each hit taken is reduced by 5 more than the last (5, 10, 15, ...)",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.7),
          ench(ALLY, 0.9, K.forming(ALLY, 0.5, 0.5)),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.absorb(ALLY, 0)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.75, K.absorb(ALLY, 3, 1, 0.8), mark(hit(ALLY)), num(ALLY, "-9")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        Z: 1.6,
        actors: four.map((p, i) => ench(p, 0.9, K16.absorb(p, i))),
      }),
    ],
    captions: [
      "the cast, 1 s: a guard forming at 50% span; nothing yet says which. The span is Guardian's because this shield does not block at all: the arc is only its place and its being a shield",
      "worn, fresh: the thinnest guard in the line, 1.5 u. It has absorbed nothing yet. A fresh Absorption and a Guardian differ by half a unit of stroke, which is the point: it starts as nothing",
      "after three hits: 3.9 u thick and lit from within, each blow landing softer (the fourth loses 20). The thickening is intent: hits taken are a status field, not in the snapshot, so the renderer draws it at 1.5 u",
      "1.6x: the guard at 0, 1, 2 and 3 hits taken, 1.5 u and 0.8 u more each. If a hits-taken count ever reaches the renderer this is what it buys; until then the shape is the first one",
    ],
  });
}

// 9 Shielding Hands ----------------------------------------------------------------------------
{
  const rnd = prng(900);
  rows.push({
    name: "Shielding Hands: 0.25 s cast, 5 energy, 15 s; 8 s: damage and life steal reduced by 15; heals 41 when it ends",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), ench(ALLY, 0.9, K.palms(ALLY, 0.5)), plain(FOE)],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.palms(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.85, K.palms(ALLY, 1, 1), mark(hit(ALLY)), num(ALLY, "-6")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.9, mark(K.endHeal(ALLY, 41, 1, rnd)), num(ALLY, "+41", HOLY.light)),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand, a quarter second: the palms appear half lit at the shoulders. Healing Hands lit lamps inside the shoulders on board B; Shielding Hands holds two short guards outside them. Same place, the other side of the skin",
      "worn: the palms, two ±14° guards at ±61° from the top, a white heart in each, 2 u. Hands held up in front, not a lid, not a crescent. They leave the 50% guard's ±45° clear, so Guardian and the Hands stack without touching",
      "the beat: a blow lands softer, 21 becomes 6, and the palms flare. No block, so no point and no rays: the flare alone. Intent again: the reduction is a status field; the renderer shows the small number and the still palms",
      "the end, 8 s: the palms go and board B's end bloom opens on the chest, 41 is 6.3 u, white heart, 0.6 s. The one guard in this board whose end heals: the on-end trigger sends a heal under the skill's own id",
    ],
  });
}

// 10 Shield of Regeneration (elite) --------------------------------------------------------------
{
  const rnd = prng(1000);
  const pair = /** @type {Pt[]} */ ([
    [80, 135],
    [170, 135],
  ]);
  rows.push({
    name: "Shield of Regeneration: 0.25 s cast, 10 energy, 8 s; 11.4 s: +9 health regeneration, +40 armor",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.9, K.guard(ALLY, 0.75, { armor: true, bare: true, k: 0.5 })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.9, K.guard(ALLY, 0.75, { armor: true, bare: true }), K.breath(ALLY, 9, rnd)),
          plain(FOE),
        ],
      }),
      scene({
        Z: 2.4,
        actors: [
          ench(
            pair[1],
            0.9,
            K2.guard(pair[1], 0.75, { armor: true, bare: true }),
            K2.breath(pair[1], 9, rnd, 1, true),
          ),
        ],
        air: limitRing(pair[1], 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(pair[0], 0.9, K19.breath(pair[0], 8, rnd)),
          ench(
            pair[1],
            0.9,
            K19.guard(pair[1], 0.75, { armor: true, bare: true }),
            K19.breath(pair[1], 9, rnd),
          ),
        ],
      }),
    ],
    captions: [
      "the cast, a quarter second: the armor band alone brightens in under the rim, no crescent on it. A shield that does not block has no arc; the band is the whole guard",
      "worn: the armor band, ±67.5° of the deeper gold inside the rim, and board B's breath, half of nine pips in motes rising along the skin, parked. Armor is the band, regeneration is the breath; the elite edge is the renderer's",
      "2.4x, reduced motion: the band and the motes still, four or five of them along the skin. Nothing on this mark moves but the breath, and on reduced motion that does not either",
      "1.9x, apart from Healing Breeze: Breeze's four motes alone on the left, Regeneration's five under the armor band on the right. The band is the tell; the mote count is the second",
    ],
  });
}

// 11 Aura of Stability ---------------------------------------------------------------------------
{
  const rnd = prng(1100);
  const pair = /** @type {Pt[]} */ ([
    [80, 128],
    [170, 128],
  ]);
  rows.push({
    name: "Aura of Stability: 0.25 s cast, 5 energy, 12 s, one ally; 7 s: cannot be knocked down",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), ench(ALLY, 0.9, K.stakeRing(ALLY, 0.5)), plain(FOE)],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.stakeRing(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.8, K.stakeRing(ALLY, 1.3), mark(hit(ALLY)), num(ALLY, "-27")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(pair[0], 0.9, K19.cradle(pair[0])),
          ench(pair[1], 0.9, K19.stakeRing(pair[1])),
        ],
      }),
    ],
    captions: [
      "the cast, a quarter second: the ring rises on the ground round the feet, half lit. The one Protection mark on the ground, because what it protects is the footing",
      "worn: the stake ring, a thin gold-white ellipse round the feet at 1.2 r by 0.5 r with four pegs out, under the body, inside r+6 at its farthest. Staked: the body cannot be moved",
      "the beat: a knockdown blow lands, the damage is taken and the number shows, and the body stays up; the ring brightens. The brightening is intent: the refused knockdown is a status field. The renderer shows a body still up",
      "1.9x, apart from the cradle: Supportive Spirit's soft arc under the front third of the feet on the left, the full pegged ring on the right. An arc holds up; a ring with pegs holds down",
    ],
  });
}

// 12 Aura of Faith (elite) ---------------------------------------------------------------------
{
  const rnd = prng(1200);
  rows.push({
    name: "Aura of Faith: 0.25 s cast, 5 energy, 8 s; 3 s: heals on you +90%, damage taken −41%",
    elite: true,
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), ench(ALLY, 0.7, K.faith(ALLY, 0.5)), plain(FOE)],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.7, K.faith(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(
            ALLY,
            0.9,
            K.faith(ALLY),
            mark(K.bloom(ALLY, 1, 1, 4 + 171 / 18)),
            num(ALLY, "+171", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.9, K.guard(ALLY, 0.6, { k: 0.35 })), plain(FOE)],
      }),
    ],
    captions: [
      "the cast, a quarter second, on an ally at 70%: the doubled guard forming, the heart-side lamp already lit. Three seconds of wear, so the cast and the wear are nearly one picture",
      "worn: the 60% guard doubled: the soft arc on the rim and a mote-gold inner arc under it for the healing it raises, with the heart-side lamp flared. A shield with a lamp: damage down, heals up, both at once",
      "the beat: a 90 heal arrives and opens at 171, a 13.5 u bloom, as big as a Heal Other's. The raise is the hit's `healed` and needs nothing from this mark; the mark is what explains the size",
      "the end, 3 s: the arc thins to 0.35 and goes, the lamp with it. An elite worn for three seconds is a flash more than a wear; its tell in a fight is a bloom that was too big for the spell",
    ],
  });
}
// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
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

// ---- the extra rows ------------------------------------------------------------------

/** The kit: a Deflection, a Spirit with Hands, an Aegis, a Stability, on one floor. */
const kitOn = () =>
  scene({
    actors: [
      ench(CASTER, 0.9, K.guard(CASTER, 0.75, { armor: true }), K.stakeRing(CASTER)),
      ench(ALLY, 0.9, K.lintel(ALLY), K.palms(ALLY)),
      ench(ALLY2, 0.8, K.guard(ALLY2, 1, { closed: true })),
      plain(FOE),
    ],
    air: K.blowLine(FOE, ALLY2),
  });

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(),
      "heavenly ground #e8dfc8: the hard case. The light halos go to the floor's value; the white cores of the guard, the lintel and the palms carry, and the armor band's deeper gold carries best. The veil's sheen is lost and its ring is not",
      HEAVENLY,
    ],
    [
      kitOn(),
      "snow #7d8a8e: the gold-white reads warm against the cold grey; every mark carries whole. The stake ring on snow is the one ground mark here and it is the clearest it gets",
      SNOW,
    ],
    [
      kitOn(),
      "wet sand #878472: the floor is nearly the light's hue. The white cores do the work and the armor band's deeper gold still separates from the sand; the sheen is lost, as on the heavenly ground",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #353926: light on dark, the easy case. Everything reads, halos too; the only care is that the stake ring's pegs are not taken for the brass ring, and the ring sits on the ground where brass never does",
      TRAIN,
    ],
  ],
);

{
  const rnd = prng(3001);
  const pair = /** @type {Pt[]} */ ([
    [70, 128],
    [180, 128],
  ]);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const F = /** @type {Pt[]} */ ([
    [62, 118],
    [92, 158],
    [130, 112],
    [162, 152],
  ]);
  const E = /** @type {Pt[]} */ ([
    [128, 62],
    [172, 78],
    [212, 112],
    [228, 160],
  ]);
  extraRow(
    rows.length + 1,
    "Reads apart: the guard against Shield of Judgment, the three shields, the 4v4 at game zoom, the three marks at the top of the head",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(pair[0], 0.9, K2.guard(pair[0], 0.5)),
            ench(pair[1], 0.9, mark(K2.shieldArc(pair[1]))),
          ],
        }),
        "2.4x: Guardian's guard (left) against Smiting's Shield of Judgment (right, the statuses board): a soft edgeless arc outside the rim against five edged gold panes inside it. Soft is help, edged is harm; outside shields, inside brands",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.9, K19.guard(trio[0], 0.5)),
            ench(trio[1], 0.9, K19.guard(trio[1], 0.75, { armor: true })),
            ench(trio[2], 0.9, K19.guard(trio[2], 0.75, { armor: true, bare: true })),
          ],
        }),
        "1.9x: Guardian, Shield of Deflection, Shield of Regeneration. Arc alone, arc and band, band alone: block, block and armor, armor. The one rim and three shields that cannot be mistaken, at any zoom",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ench(F[0], 0.9, K1.guard(F[0], 0.75, { armor: true })),
            ench(F[1], 0.9, K1.lintel(F[1])),
            ench(F[2], 0.8, K1.guard(F[2], 1, { closed: true })),
            ench(F[3], 0.9, K1.palms(F[3]), K1.stakeRing(F[3])),
            plain(E[0]),
            plain(E[1]),
            wear(plain(E[2]), mark(K1.castGlow(E[2], F[2], rnd))),
            plain(E[3]),
          ],
          air: K1.blowLine(E[1], F[2]),
        }),
        "the 4v4 at game zoom (1 px/u), HALL dark: a Deflection, a Spirit, an Aegis under a swing and a cast, a Stability with Hands. At 14 px the arc, the bar, the ring and the ground ellipse are each one bright stroke, each different",
        HALL,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.9, K19.lintel(trio[0])),
            ench(trio[1], 0.9, K19.hands(trio[1])),
            ench(trio[2], 0.9, K19.palms(trio[2])),
          ],
        }),
        "1.9x: the lintel, Healing Hands' lamps, Shielding Hands' palms. A bar over the head, two points inside the shoulders, two short arcs outside them: three marks in the same quarter of the body, none shaped like another",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(4001);
  const b = /** @type {Pt} */ ([125, 118]);
  const bloom30 = 4 + 30 / 18;
  extraRow(
    rows.length + 2,
    "The stack: five guards on one body, Shield Guardian's block on reduced motion and with no caster in view, after the ends",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(
              b,
              0.9,
              K2.guard(b, 0.5),
              K2.lintel(b),
              K2.palms(b),
              K2.guard(b, 0.75, { armor: true, bare: true }),
              K2.breath(b, 9, rnd),
              K2.stakeRing(b),
            ),
          ],
          air: limitRing(b, 2.4),
        }),
        "2.4x: Guardian, Protective Spirit, Shielding Hands, Shield of Regeneration and Aura of Stability on one body. Crescent, lid, palms, band, breath, stake ring: six marks, nothing past r+6, none on another",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(CASTER, 0.9, K.guard(CASTER, 0.75), mark(K.bloom(CASTER, 1, 1, bloom30))),
            ench(
              ALLY,
              0.9,
              K.guard(ALLY, 0.75, { flare: 1 }),
              K.block(ALLY, ATT, 0.75),
              mark(K.bloom(ALLY, 1, 1, bloom30)),
            ),
            ench(ALLY2, 0.8, K.guard(ALLY2, 0.75), mark(K.bloom(ALLY2, 1, 1, bloom30))),
            plain(ATT),
          ],
          air: K.blowLine(ATT, ALLY),
        }),
        "reduced motion: Shield Guardian's block as a still. The blooms stand at full size on all three for 0.6 s, the blocker's guard lit, no ring leaving. The guards do not form or fade: they are there, then not",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(
              ALLY,
              0.9,
              K.guard(ALLY, 0.75, { flare: 1 }),
              K.block(ALLY, ATT, 0.75),
              mark(K.bloom(ALLY, 1, 1, bloom30) + K.shockRing(ALLY, 20, 0.5)),
            ),
            ench(ALLY2, 0.8, K.guard(ALLY2, 0.75), mark(K.bloom(ALLY2, 1, 1, bloom30))),
            ench(CASTER, 0.9, K.guard(CASTER, 1, { closed: true })),
            plain(ATT),
          ],
          air: K.blowLine(ATT, ALLY),
        }),
        "no caster in view: a Shield Guardian block and its blooms, and an Aegis veil, the Monk off screen. Every guard is on the wearer and every bloom at the hit; nothing is drawn from the caster",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [ench(b, 0.9, K2.lintel(b))],
          air: limitRing(b, 2.4),
        }),
        "2.4x: the same body twelve seconds on. Guardian went at 6 s, the Hands at 8 with their bloom, Regeneration at 11.4, Stability at 7; what is left is Protective Spirit's lid until 19.4. The longest wear is the quietest mark",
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
    "Holy (Monk Protection Prayers): signature study for Monk slice 4 of #5273, board A of three, the shields and the caps, twelve skills, 1.4 px/unit",
    13,
  ) +
  text(
    LEFT,
    38,
    "a worn protection is a guard: a soft gold-white arc on the body's top rim, its arc the block chance; a lid for a cap, a stake ring for footing, palms for hands",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (every heart and core line) · light #ffe9b0 (the guard, lintel, palms, stake ring) · armor band #e8c060 · mote #ffd978 (the breath, Faith's inner arc) · brass beads: the renderer's brass",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "guard at r+1 u, 2 u thick, ±45° for 50%, ±67.5° for 75%, closed for Aegis; armor band 1.3 u at r−1.3 u · lintel 1.8 u (Bond 1.2) at r+0.5 u over the head, ±0.42 r · palms ±14° at ±61°",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "stake ring 1.2 r by 0.5 r round the feet, four 2.2 u pegs · Absorption 1.5 u + 0.8 per hit · end bloom 4 u + 1 per 18 health · nothing past r+6, no ray, no red, no blue, no edge",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const { out, bytes } = render("5273-holy-guard-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
