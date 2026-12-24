// Study board for #5858: the Paragon's Command, board C, the shouts (Fall
// Back!, Stand Your Ground!, Incoming!, Godspeed!, We Shall Return!, Never
// Surrender!, Go for the Eyes!, Never Give Up!, Make Haste!, Help!, Brace
// Yourself!, Find Their Weakness!, Can't Touch This!). It sits on Warrior L's
// shouts (`5273-steel-shouts-study.mjs`), whose plate, place, break and bark
// it takes unchanged, and holds Paragon A's gold; it adds, through
// `steel-command-vocab.mjs`, the gold spine on the bark and the plate, four
// shapes by deed and the three calls (order, call, taunt). Row 0 is the
// family language, rows 1-5 the earshot orders (slice 1), 6-8 the
// conditional and the adrenal ones (slice 2), 9-13 the directed four and the
// self shout (slice 3), then the floors, the reads apart, the stack and
// reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts:
//
//   skill                 cost   recharge  rank 12
//   Fall Back!            10e    25 s      earshot; 33% faster, Health while moving, 8.8 s; ends on a hit
//   Stand Your Ground!    15e    30 s      earshot; +24 armor while still, 17 s; ends if the bearer attacks
//   Incoming! (elite)     10e    25 s      earshot; 33% faster, Health while moving, 8.8 s
//   Godspeed!             10e    30 s      earshot; 25% faster while enchanted, 17 s
//   We Shall Return!      5e     15 s      earshot; resurrection skills restore more, 10 s
//   Never Surrender!      5e     20 s      earshot, below 75% Health; +4 regeneration, 10 s
//   Go for the Eyes!      4 adr  4 s       earshot; next attack +66% critical chance, 10 s
//   Never Give Up!        5e     20 s      earshot, below 75% Health; about 8 Energy, no status
//   Make Haste!           5e     10 s      one other ally; 33% faster, 17 s; ends if that ally hits
//   Help!                 5e     15 s      one ally; 41 Health; spells on it cast 50% faster, 8.2 s
//   Brace Yourself!       5e     8 s       one other ally; its next knockdown is 75 damage to a near foe, 13 s
//   Find Their Weakness!  10e    15 s      one ally; its next critical adds Deep Wound, 17 s
//   Can't Touch This!     5e     10 s      self; the next 4 touch skills on it fail, 20 s
//
// Output: docs/art/5273-steel-commands-study.png. Run from the repo root:
// node scripts/assets/5273-steel-commands-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { plateOwner, steelCommandVocab } from "./steel-command-vocab.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-command-vocab.mjs").CommandKind} CommandKind */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelCommandVocab(S);
const L2 = steelCommandVocab(2.6); // the close-ups
const L1 = steelCommandVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, dir, add } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, bleed?: boolean, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelCommandVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.bleed) s += V.bleedDrop([x, y]);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([70, 140]);
const FOE = /** @type {Pt} */ ([190, 108]);
const FACE = dir(ME, FOE);
// A party shout: the shouter and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = L) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A body lying: the renderer's knockdown pose, no weapon, no band. @param {Pt} c @param {Partial<Actor>} [more] */
const lying = (c, more = {}) =>
  /** @type {Actor} */ ({ x: c[0], y: c[1], team: C.friend, down: true, ...more });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `t`, the blade out toward `c`. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = L) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    ...more,
    over: mark + (more.over ?? ""),
  });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The shout going out: the renderer's ring and Steel's bark on it, toward `v`. @param {Pt} c @param {Pt} v */
const shout = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.bark(c, v, k, { elite });

/** The renderer's chevrons over each body of the shouter's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");

/** A plain blow on the foe: the bite and the stamp, no weapon's edge. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.stamp(t, c, 1) + V.bite(t, c, 1);

/** The Paragon's order going out: the renderer's ring and the gold-spined bark on it, toward `v`. @param {Pt} c @param {Pt} v */
const order = (c, v, k = 0.35, V = L, elite = false) =>
  V.shoutRing(c, k) + V.callBark(c, v, k, { elite });

/** An earshot cast: the shouter and two hearers, each with `kind`'s plate. @param {CommandKind} kind */
const cast = (kind, elite = false) =>
  scene({
    ground: order(SH, SHF, 0.35, L, elite),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.command(SH, SHF, kind, { elite })),
      ally(A1, L.command(A1, dir(A1, SH), kind, { elite })),
      ally(A2, L.command(A2, RIGHT, kind, { elite })),
    ],
    air: chevrons([SH, A1, A2]),
  });

/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => warrior(c, t, "rest", mark, more, V);

/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });
const MID = /** @type {Pt} */ ([125, 120]);
const RUN = /** @type {Pt} */ ([0.9, -0.44]);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  /** @type {CommandKind[]} */
  const kinds = ["move", "guard", "strike", "life"];
  const names = ["move", "guard", "strike", "life"];
  const grid = kinds.map((_, i) => /** @type {Pt} */ ([75 + (i % 2) * 100, i < 2 ? 56 : 154]));
  const w = /** @type {Pt} */ ([66, 104]),
    p = /** @type {Pt} */ ([184, 104]);
  const b1 = /** @type {Pt} */ ([58, 62]),
    b2 = /** @type {Pt} */ ([58, 164]);
  const c1 = /** @type {Pt} */ ([44, 60]),
    n1 = /** @type {Pt} */ ([186, 84]),
    t1 = /** @type {Pt} */ ([60, 170]);
  rows.push({
    name: "Steel, the Paragon's voice: Warrior L's plate and bark with one gold line down the middle, four shapes by deed, three calls",
    beats: [
      scene({
        actors: grid.map((q, i) =>
          ally(q, L.command(q, RIGHT, kinds[i] ?? "move"), { bar: false }),
        ),
        air: grid.map((q, i) => note(q[0] - 14, q[1] + 44, names[i] ?? "")).join(""),
      }),
      scene({
        Z: 2.6,
        actors: [
          ally(w, L2.rally(w, RIGHT, "shields"), { bar: false }),
          ally(p, L2.command(p, RIGHT, "guard"), { bar: false }),
        ],
        air: note(34, 170, "Warrior L") + note(156, 170, "Paragon C"),
      }),
      scene({
        ground: shout(b1, RIGHT, 0.45) + order(b2, RIGHT, 0.45),
        actors: [
          warrior(b1, add(b1, RIGHT, 60), "rest", "", { bar: false }),
          paragon(b2, add(b2, RIGHT, 60), "", { bar: false }),
        ],
        air: note(176, 40, "Warrior's") + note(176, 206, "Paragon's"),
      }),
      scene({
        ground: order(c1, dir(c1, n1), 0.45),
        actors: [
          paragon(c1, n1, "", { bar: false }),
          ally(n1, L.command(n1, RIGHT, "move"), { bar: false }),
          paragon(t1, add(t1, RIGHT, 60), L.command(t1, RIGHT, "guard"), { bar: false }),
        ],
        air: note(150, 130, "the call: one ally") + note(90, 196, "the taunt: no bark"),
      }),
    ],
    captions: [
      "The command plate: Warrior L's plate at L's place, with one gold line along its middle and one of L's own shapes cut over it. Twelve worn shouts share four, by what they do: move, guard, strike, life. The status icon names the shout.",
      "The gold's one place, 2.6x: the spine, as A runs it down the javelin's head and its smear. A Warrior's plate has none. One plate per body for both professions, the first worn status by id.",
      "The bark: the Warrior's above, the Paragon's below, both on the renderer's ring. The same iron-outlined arc, with the spine along its middle. It leaves with the ring, 300 ms.",
      "The call: a directed shout turns the bark to the ally it names, and that ally alone wears the plate. The taunt (Can't Touch This!) reaches nobody: the plate on the shouter and no bark.",
    ],
  });
}

// 1 Fall Back! ---------------------------------------------------------------------
rows.push({
  name: "Fall Back! (10e, 25 s): allies in earshot move 33% faster and gain Health while moving, 8.8 s; it ends when its bearer hits. Move",
  beats: [
    cast("move"),
    alone(L.command(MID, RUN, "move", { moving: true }), "moving: the outer edge lit"),
    scene({
      actors: [warrior(ME, FOE, "strike", L.commandBreak(ME, FACE, 0.35)), foe(FOE)],
      air: blow(ME, FOE) + note(18, 206, "the bearer hits: endedBySwing"),
    }),
    alone(fading(L.command(MID, RUN, "move")), "run out, 8.8 s"),
  ],
  captions: [
    "The order: the renderer's ring and chevrons, the gold-spined bark along the facing, and the move plate on every hearer, the shouter too. Painted once, at the cast.",
    "Moving: the outer edge lit, L's rule for Charge. The Health while moving is regeneration inside the tick: no event reaches the client, so nothing pulses. The bar rises.",
    "The bearer lands a hit: the status expires in its own attack's message (`endedBySwing`, or `spentBy` for a skill). L's break, the spine snapped with it, 250 ms. A blow taken, or a miss, ends nothing.",
    "Run out, or stripped: the 300 ms fade. Never a break: only `endedBySwing` or `spentBy` says one.",
  ],
});

// 2 Stand Your Ground! -------------------------------------------------------------
rows.push({
  name: "Stand Your Ground! (15e, 30 s): allies in earshot have +24 armor while still, 17 s; it ends if its bearer attacks. Guard",
  beats: [
    cast("guard"),
    scene({
      actors: [ally(ME, L.command(ME, FACE, "guard")), swinging(FOE, ME)],
      air: float(ME, "-15", FLOAT_HARM) + note(18, 206, "still, or walking: one look"),
    }),
    scene({
      actors: [warrior(ME, FOE, "strike", L.commandBreak(ME, FACE, 0.35)), foe(FOE)],
      air: L.stamp(FOE, ME, 1) + note(18, 206, "the bearer attacks"),
    }),
    alone(fading(L.command(MID, RIGHT, "guard")), "run out, 17 s"),
  ],
  captions: [
    "The order, with the guard plate: L's bracket over the spine. The dearest shout of the thirteen, and no louder for it: cost sizes nothing.",
    "Worn: the plate is the same standing or walking. 'While still' is the server's test, and the icon carries it. A hit on the bearer does not end it.",
    "The bearer's own attack ends it, in that attack's message: the break on the attacker. Nothing on the foe but the blow's own marks.",
    "Run out: the fade. The Warrior's Shields Up! is the same bracket with no spine; the two are the same promise from two voices.",
  ],
});

// 3 Incoming! ----------------------------------------------------------------------
rows.push({
  name: "Incoming! (elite, 10e, 25 s): Fall Back! that its bearer's hits do not end, 8.8 s. Move, with the elite hairline",
  beats: [
    cast("move", true),
    alone(L.command(MID, RUN, "move", { moving: true, elite: true }), "moving"),
    scene({
      actors: [warrior(ME, FOE, "strike", L.command(ME, FACE, "move", { elite: true })), foe(FOE)],
      air: blow(ME, FOE) + note(18, 206, "the bearer hits: it stays"),
    }),
    scene({
      Z: 2.6,
      actors: [
        ally([66, 104], L2.command([66, 104], RIGHT, "move"), { bar: false }),
        ally([184, 104], L2.command([184, 104], RIGHT, "move", { elite: true }), { bar: false }),
      ],
      air: note(38, 170, "Fall Back!") + note(158, 170, "Incoming!"),
    }),
  ],
  captions: [
    "The order, with A's elite hairline on the bark and along the plate's inner edge. The only elite of the thirteen, so the only one with two gold lines.",
    "Moving: the outer edge lit, as on Fall Back! and Charge.",
    "The bearer hits and nothing ends: the plate stays whole. On Fall Back! the same blow breaks it.",
    "Beside Fall Back!, 2.6x: one hairline apart. At game zoom the hairline is under a pixel, so the icon and the bark tell them apart, and the break when it comes.",
  ],
});

// 4 Godspeed! ----------------------------------------------------------------------
rows.push({
  name: "Godspeed! (10e, 30 s): allies in earshot move 25% faster while enchanted, 17 s. Move",
  beats: [
    cast("move"),
    alone(L.command(MID, RUN, "move", { moving: true }), "enchanted, moving", {
      under: L.enchantRing(MID),
    }),
    alone(L.command(MID, RUN, "move", { moving: true }), "not enchanted, moving: the same plate"),
    alone(fading(L.command(MID, RUN, "move")), "run out, 17 s"),
  ],
  captions: [
    "The order: the move plate on every hearer, enchanted or not. The status lands on all of them.",
    "An enchanted hearer: the enchantment's own ring outside the rim, the plate inside it. No contact.",
    "Without an enchantment the 25% is off, and the plate does not say so. The renderer reads no gate: the missing enchant ring is the tell.",
    "Run out: the fade. A lost enchantment leaves the plate alone.",
  ],
});

// 5 We Shall Return! ---------------------------------------------------------------
{
  const dead = /** @type {Pt} */ ([188, 112]);
  rows.push({
    name: "We Shall Return! (5e, 15 s): allies' resurrection skills restore more, 10 s. Life",
    beats: [
      cast("life"),
      scene({
        actors: [ally(ME, L.command(ME, dir(ME, dead), "life")), lying(dead, { health: 0 })],
        air: note(18, 206, "resurrecting: the plate unlit"),
      }),
      scene({
        actors: [ally(ME, L.command(ME, dir(ME, dead), "life")), ally(dead, "", { health: 0.75 })],
        air: note(18, 206, "raised: the resurrection's own look"),
      }),
      alone(fading(L.command(MID, RIGHT, "life")), "run out, 10 s"),
    ],
    captions: [
      "The order: the life plate, L's capped bar, on every hearer. The plainest of the thirteen.",
      "Worn while its bearer resurrects: the plate says 'under a shout', nothing more. No light and no thread toward the fallen.",
      "The raise is the resurrection skill's. The extra Health is in the bar; no event names this shout, so nothing of ours plays.",
      "Run out: the fade. A resurrection does not spend it.",
    ],
  });
}

// 6 Never Surrender! ---------------------------------------------------------------
rows.push({
  name: "Never Surrender! (5e, 20 s): allies in earshot below 75% Health gain +4 regeneration, 10 s. Life, only on who got it",
  beats: [
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), "", { health: 0.95 }),
        ally(A1, L.command(A1, dir(A1, SH), "life"), { health: 0.4 }),
        ally(A2, "", { health: 0.9 }),
      ],
      air: chevrons([SH, A1]),
    }),
    alone(L.command(MID, RIGHT, "life"), "above 75% again: it stays", { health: 0.85 }),
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), "", { health: 0.95 }),
        ally(A1, "", { health: 0.9 }),
        ally(A2, "", { health: 0.8 }),
      ],
      air: chevrons([SH]) + note(120, 18, "nobody below 75%"),
    }),
    alone(fading(L.command(MID, RIGHT, "life")), "run out, 10 s"),
  ],
  captions: [
    "The order goes out to all; the gift lands on some. The hurt ally wears the plate, the healthy one nothing: no 'refused' mark. The renderer's chevron sits on the hurt ally, and on the shouter, hurt or not.",
    "The 75% is tested once, at the cast. Healed past it, the bearer keeps the plate to the end.",
    "Nobody qualified: the ring, the bark and the shouter's own chevron, and no plate. The shout was still spent, so the bark is still true.",
    "Run out: the fade. The regeneration is the bar filling; its amount never scales the plate.",
  ],
});

// 7 Go for the Eyes! ---------------------------------------------------------------
rows.push({
  name: "Go for the Eyes! (4 adrenaline, 4 s): allies' next attack has +66% critical chance, 10 s; the attack ends it. Strike",
  beats: [
    cast("strike"),
    scene({
      actors: [warrior(ME, FOE, "strike", L.commandBreak(ME, FACE, 0.35)), foe(FOE)],
      air: L.stamp(FOE, ME, 1) + note(18, 206, "the next attack: spent"),
    }),
    scene({
      actors: [warrior(ME, FOE, "strike", L.command(ME, FACE, "guard")), foe(FOE)],
      air: L.stamp(FOE, ME, 1) + note(18, 206, "Brace Yourself! owns the plate"),
    }),
    alone(fading(L.command(MID, RIGHT, "strike")), "10 s with no attack"),
  ],
  captions: [
    "The order: the strike plate, L's sawtooth. The only adrenal shout here, back every 4 s, so the bark is the one most often seen: 300 ms, once a cast.",
    "Spent by the bearer's next attack, critical or not: the break on the attacker. The critical itself is the blow's own look; nothing marks the 66%.",
    "Another shout owns the plate: the end is silent. The break plays only for the status whose shape is showing, or a team of eight would crack a plate at every swing.",
    "No attack in 10 s: the fade. A new cast refreshes the plate in place; it does not flash again.",
  ],
});

// 8 Never Give Up! -----------------------------------------------------------------
rows.push({
  name: "Never Give Up! (5e, 20 s): allies in earshot below 75% Health gain about 8 Energy. No status, no plate",
  beats: [
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), "", { health: 0.95 }),
        ally(A1, L.glint(A1, add(A1, dir(A1, SH), 60)), { health: 0.4 }),
        ally(A2, "", { health: 0.9 }),
      ],
      air: chevrons([SH, A1]),
    }),
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), L.glint(SH, add(SH, SHF, 60)), { health: 0.5 }),
        ally(A1, "", { health: 0.9 }),
        ally(A2, L.glint(A2, add(A2, RIGHT, 60)), { health: 0.6 }),
      ],
      air: chevrons([SH, A2]),
    }),
    scene({
      ground: order(SH, SHF),
      actors: [
        paragon(SH, add(SH, SHF, 60), "", { health: 0.95 }),
        ally(A1, "", { health: 0.9 }),
        ally(A2, "", { health: 0.8 }),
      ],
      air: chevrons([SH]) + note(120, 18, "nobody below 75%"),
    }),
    scene({
      actors: [
        paragon(SH, add(SH, SHF, 60), "", { health: 0.95 }),
        ally(A1, "", { health: 0.4 }),
        ally(A2, "", { health: 0.9 }),
      ],
      air: chevrons([SH, A1]) + note(110, 18, "400 ms on: nothing is worn"),
    }),
  ],
  captions: [
    "The bark, and A's energy glint in the hand of each ally that got Energy. An ally's `energy-gain` makes no hit today: the slice adds one flag, `energyGainHits`, beside `energyLossHits`. The shouter's chevron is the renderer's, hurt or not.",
    "The shouter counts too, below 75%: its own gain is on the frame already (`energy`). The glint is one size at every amount.",
    "Nobody below 75%: the bark, and the renderer's ring and chevron on the shouter, as Never Surrender!. No glint.",
    "Then nothing of ours; the renderer's chevrons run out at 1 s. No status, so no plate: the one shout of the thirteen with nothing worn after it.",
  ],
});

// 9 Make Haste! --------------------------------------------------------------------
const N = /** @type {Pt} */ ([186, 100]);
const O = /** @type {Pt} */ ([178, 190]);
/** A call: the bark turned to the ally at `N`, `mark` on that ally, another at `O` left alone. @param {string} mark @param {string} [air] @param {Partial<Actor>} [more] */
const call = (mark, air = "", more = {}) =>
  scene({
    ground: order(SH, dir(SH, N), 0.45),
    actors: [paragon(SH, N), ally(N, mark, more), ally(O)],
    air: chevrons([N]) + air,
  });
rows.push({
  name: "Make Haste! (5e, 10 s): one other ally moves 33% faster, 17 s; it ends if that ally hits. Move, on the one named",
  beats: [
    call(L.command(N, RIGHT, "move")),
    alone(L.command(MID, RUN, "move", { moving: true }), "moving"),
    scene({
      actors: [warrior(ME, FOE, "strike", L.commandBreak(ME, FACE, 0.35)), foe(FOE)],
      air: blow(ME, FOE) + note(18, 206, "the bearer hits"),
    }),
    alone(fading(L.command(MID, RUN, "move")), "run out, 17 s"),
  ],
  captions: [
    "The call: the bark turns to the ally it names, and that ally alone wears the plate and the chevron. The ring is still the renderer's, to earshot.",
    "Moving: the outer edge lit. Fall Back!'s plate, on one body.",
    "The end is Fall Back!'s (`endsWhenBearerHits`): the bearer lands a hit and the plate breaks. Told to run, it stopped to fight.",
    "Run out: the fade.",
  ],
});

// 10 Help! -------------------------------------------------------------------------
{
  const healer = add(N, RIGHT, 40);
  rows.push({
    name: "Help! (5e, 15 s): one ally gains 41 Health, and spells on it cast 50% faster for 8.2 s. Life, on the one named",
    beats: [
      call(L.breath(N, healer, 0.5) + L.command(N, RIGHT, "life"), float(N, "+41", FLOAT_HEAL), {
        health: 0.5,
      }),
      scene({
        ground: order(MID, RIGHT),
        actors: [
          paragon(
            MID,
            add(MID, RIGHT, 60),
            L.breath(MID, add(MID, RIGHT, 60), 0.5) + L.command(MID, RIGHT, "life"),
            { health: 0.5 },
          ),
        ],
        air: chevrons([MID]) + float(MID, "+41", FLOAT_HEAL),
      }),
      alone(L.command(MID, RIGHT, "life"), "worn: a spell on it casts faster"),
      alone(fading(L.command(MID, RIGHT, "life")), "run out, 8.2 s"),
    ],
    captions: [
      "The call, and at the ally C2's breath under the renderer's green float: three steel strokes to the chest, on `healed`. No gold pours: a Paragon's heal is a second wind, never Smiting's or Healing's light.",
      "On the Paragon itself: the ally named is the shouter, so the bark keeps the facing. Bark, breath and plate on one body.",
      "Worn: the life plate. The faster cast is on the healer's own cast bar; nothing of ours reaches the healer.",
      "Run out: the fade.",
    ],
  });
}

// 11 Brace Yourself! ---------------------------------------------------------------
{
  const near = /** @type {Pt} */ ([160, 188]);
  const knocker = /** @type {Pt} */ ([200, 66]);
  rows.push({
    name: "Brace Yourself! (5e, 8 s): one other ally's next knockdown becomes 75 damage to a foe near it, 13 s. Guard, on the one named",
    beats: [
      call(L.command(N, RIGHT, "guard")),
      scene({
        actors: [
          ally(ME, fading(L.command(ME, FACE, "guard"))),
          swinging(knocker, ME),
          foe(near, { health: 0.6 }),
        ],
        air: float(near, "-75", FLOAT_HARM) + note(18, 18, "the knockdown saved"),
      }),
      alone(L.command(MID, RIGHT, "guard"), "worn: waiting"),
      alone(fading(L.command(MID, RIGHT, "guard")), "13 s with no knockdown"),
    ],
    captions: [
      "The call: the guard plate on the ally named. The bark is painted for the cast alone, on the hit marked `targeted`.",
      "Saved: the bearer stays up, which is the read, and a near foe takes the float. C draws no thread to that foe. The renderer's ring replays at the Paragon, off this panel. The status is removed, not expired, so the plate fades: a gap, named.",
      "Worn: Stand Your Ground!'s plate, on one body. The icon tells the two apart.",
      "Run out: the same fade as saved. The body still standing beside a hurt foe is the whole difference.",
    ],
  });
}

// 12 Find Their Weakness! ----------------------------------------------------------
rows.push({
  name: "Find Their Weakness! (10e, 15 s): one ally's next critical hit adds Deep Wound, 17 s. Strike, on the one named",
  beats: [
    call(L.command(N, RIGHT, "strike")),
    scene({
      ground: L.shoutRing(ME, 0.35),
      actors: [
        warrior(ME, FOE, "strike", L.commandBreak(ME, FACE, 0.35)),
        foe(FOE, { over: L.gash(FOE, ME), health: 0.55 }),
      ],
      air: chevrons([ME]) + blow(ME, FOE) + note(18, 18, "the critical: spent"),
    }),
    scene({
      actors: [warrior(ME, FOE, "strike", L.command(ME, FACE, "strike")), foe(FOE)],
      air: blow(ME, FOE) + note(18, 206, "a plain hit: it stays"),
    }),
    alone(fading(L.command(MID, RIGHT, "strike")), "17 s with no critical"),
  ],
  captions: [
    "The call: the strike plate on the ally named. The Paragon may name itself; then the bark keeps the facing.",
    "The critical spends it: the break on the bearer. The Deep Wound is the condition's own cue on the foe. The rider's message carries the shout's id, so the renderer's ring and a chevron play again on the bearer; the bark does not.",
    "A hit that is not critical leaves the plate whole. On Go for the Eyes! any attack breaks it: same plate, other price.",
    "Run out: the fade.",
  ],
});

// 13 Can't Touch This! -------------------------------------------------------------
{
  const near = /** @type {Pt} */ ([166, 108]);
  rows.push({
    name: "Can't Touch This! (5e, 10 s): the next 4 touch skills on the Paragon fail, 20 s. Guard, on itself",
    beats: [
      scene({
        ground: L.shoutRing(MID, 0.35),
        actors: [paragon(MID, add(MID, RIGHT, 60), L.command(MID, RIGHT, "guard"))],
        air: chevrons([MID]),
      }),
      scene({
        ground: L.shoutRing(ME, 0.35),
        actors: [paragon(ME, near, L.command(ME, dir(ME, near), "guard")), foe(near)],
        air: note(18, 18, "touch 1, 2 or 3 of 4 fails"),
      }),
      scene({
        ground: L.shoutRing(ME, 0.35),
        actors: [paragon(ME, near, fading(L.command(ME, dir(ME, near), "guard"))), foe(near)],
        air: note(18, 18, "the fourth: the plate leaves"),
      }),
      alone(fading(L.command(MID, RIGHT, "guard")), "run out, 20 s"),
    ],
    captions: [
      "The taunt: the guard plate on the shouter and no bark, for the word reaches no ally. The renderer's ring and its one chevron stay under it.",
      "A failed touch makes no hit, so nothing of ours plays; the renderer's ring does, at every failed touch. The plate standing and the foe's touch doing nothing is the read. The count left is on no frame field and is not drawn.",
      "The fourth failed touch takes the status. No use of the bearer's own ended it, so it is the fade, not the break.",
      "Run out: the same fade.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the shout",
  "worn, or the other case",
  "the end by use, or the case left",
  "the end",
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
/** The kit on a floor: the four shapes, a call with its bark and breath, a break, a glint. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([46, 66]),
    q = /** @type {Pt} */ ([190, 60]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([112, 172]),
    c = /** @type {Pt} */ ([180, 172]);
  return scene({
    ground: order(p, dir(p, q), 0.45),
    actors: [
      paragon(p, q, L.command(p, dir(p, q), "move", { elite: true }), { bar: false }),
      ally(q, L.breath(q, add(q, RIGHT, 40), 0.5) + L.command(q, RIGHT, "life"), { bar: false }),
      ally(a, L.command(a, RIGHT, "guard"), { bar: false }),
      ally(b, L.commandBreak(b, RIGHT, 0.35), { bar: false }),
      ally(c, L.command(c, RIGHT, "strike") + L.glint(c, add(c, RIGHT, 60)), { bar: false }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a call and its bark, the four shapes, the break, the breath, the glint) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: gold on cream is the risk, and the spine never meets the floor. It lies inside the bark's steel and the plate's, both iron-outlined.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the bark reads by its iron outline, the spine by hue. The plates sit on the body's own disc and never touch the sand.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the bark is the brightest thing on the ground, and its gold line the one warm note.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the steel and the spine both read at once, the family's best.`,
      HALL,
    ],
  ],
);

// Reads apart ------------------------------------------------------------------------
{
  const v = RIGHT;
  const bare = (/** @type {Pt} */ c, /** @type {string} */ mark, more = {}) =>
    ally(c, mark, { bar: false, ...more });
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 28, s, 9, C.ink);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 44 + Math.floor(i / 3) * 68]);

  /** @type {Array<[string, string]>} */
  const plates = [
    ["L shields", L1.rally(cell(0), v, "shields")],
    ["C guard", L1.command(cell(1), v, "guard")],
    ["C move", L1.command(cell(2), v, "move")],
    ["L charge", L1.rally(cell(3), v, "charge")],
    ["C Incoming", L1.command(cell(4), v, "move", { elite: true })],
    ["C strike", L1.command(cell(5), v, "strike")],
    ["L limit", L1.rally(cell(6), v, "limit")],
    ["C life", L1.command(cell(7), v, "life")],
    ["bare", ""],
  ];
  const marks = scene({
    Z: 1,
    actors: plates.map(([, mark], i) => bare(cell(i), mark)),
    air: plates.map(([s], i) => label(cell(i), s)).join(""),
  });

  const from = [40, 92, 144, 196].map((y) => /** @type {Pt} */ ([40, y - 6]));
  const at = (/** @type {number} */ i) => from[i] ?? ME;
  const to = (/** @type {number} */ i) => /** @type {Pt} */ ([at(i)[0] + 110, at(i)[1]]);
  const barks = scene({
    Z: 1,
    ground:
      L1.bark(at(0), v, 0.4) +
      L1.callBark(at(1), v, 0.4) +
      L1.callBark(at(2), dir(at(2), to(2)), 0.4) +
      L1.takeBark(at(3), to(3), 0.4),
    actors: [
      ...from.map((p, i) => warrior(p, to(i), "rest", "", { bar: false }, L1)),
      bare(to(2), L1.command(to(2), v, "move")),
      foe(to(3), { bar: false }),
    ],
    air: ["L shout", "C order", "C call", "L take"]
      .map((s, i) => text(182, at(i)[1] + 3, s, 9, C.ink))
      .join(""),
  });

  const M = holyMendVocab(1);
  const h = [44, 124, 204].map((x) => /** @type {Pt} */ ([x, 110]));
  const hb = h[0] ?? ME,
    hc = h[1] ?? ME,
    hm = h[2] ?? ME;
  const monk = M.heal(hm, 41, 0.9, prng(41));
  const heals = scene({
    Z: 1,
    ground: monk.under,
    actors: [
      warrior(hb, add(hb, v, 40), "rest", L1.breath(hb, add(hb, v, 40), 0.5), { bar: false }, L1),
      bare(hc, L1.breath(hc, add(hc, v, 40), 0.5) + L1.command(hc, v, "life")),
      bare(hm, monk.over),
    ],
    air: label(hb, "Lion's Comfort") + label(hc, "Help!") + label(hm, "Monk heal"),
  });

  const d = /** @type {Pt} */ ([56, 62]),
    e = /** @type {Pt} */ ([56, 164]);
  const chant = scene({
    ground:
      order(d, v, 0.45) + L.shoutRing(e, 0.45) + L.callBark(e, v, 0.2) + L.callBark(e, v, 0.5),
    actors: [
      paragon(d, add(d, v, 60), "", { bar: false }),
      paragon(e, add(e, v, 60), "", { bar: false }),
    ],
    air: note(160, 40, "C: one bark") + note(160, 210, "D: two, reserved"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the plates and barks against Warrior L's, Help! against the other heals (game zoom, 1 px/unit), and what is kept for the chants",
    [
      [
        marks,
        "At 1 px/unit the four shapes collapse, as L's six did: a steel fleck, 'under a shout'. The gold line is 1.1 px and warms it; it is a hint, not a name. The icon names the shout and its profession.",
        STUDY,
      ],
      [
        barks,
        "The bark carries the profession: a 20 u gold line at the cast against none. The take's elite hairline is on the edge, not the middle, and points at a foe.",
        STUDY,
      ],
      [
        heals,
        "Help! is Lion's Comfort's breath with a plate: steel strokes in, green float. The Monk's heal pours light from above. The spine is the only gold on Help!, and it is on the rim.",
        STUDY,
      ],
      [
        chant,
        "Kept for board D: the doubled mark, one bark behind the other, for a chant that is sung on. C never doubles a bark or a spine. A sketch to hold the place; D settles it.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const worn = [
    "fall-back",
    "go-for-the-eyes",
    "shields-up",
    "stand-your-ground",
    "watch-yourself",
  ];
  const owner = plateOwner(worn);
  if (owner !== "fall-back")
    throw new Error(`the stack panel draws Fall Back!, not ${String(owner)}`);
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const three = /** @type {Pt[]} */ ([
    [50, 60],
    [50, 170],
    [186, 116],
  ]);
  const [w1 = ME, w2 = ME, w3 = ME] = three;
  extraRow(
    rows.length + 2,
    "The stack: five shouts of two professions on one body, a team of eight, three shouters at once; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [
            ally(big, L2.stitches(big, v, 2) + L2.pennant(big, v) + L2.command(big, v, "move"), {
              bar: false,
            }),
          ],
          air: note(12, 206, "Fall Back! and four more: one plate"),
        }),
        "One plate per body across both professions: the first worn id, sorted, Fall Back! here over Go for the Eyes!, Shields Up!, Stand Your Ground! and Watch Yourself!. The Warrior's stitches and pennant keep their places.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: L1.shoutRing(self, 0.35) + L1.callBark(self, v, 0.35),
          actors: team.map((p) => bare(p, L1.command(p, v, "strike"))),
          air: chevrons(team, L1),
        }),
        "Go for the Eyes! over a team of eight, game zoom: one ring, one bark, eight chevrons, eight plates. The plates are worn, so the next cast 4 s later adds only the ring, the bark and the chevrons.",
        STUDY,
      ],
      [
        scene({
          ground: order(w1, v, 0.35) + shout(w2, v, 0.35) + order(w3, [-1, 0], 0.35),
          actors: [
            paragon(w1, add(w1, v, 60), L.command(w1, v, "move"), { bar: false }),
            warrior(w2, add(w2, v, 60), "rest", L.command(w2, v, "move"), { bar: false }),
            paragon(w3, add(w3, [-1, 0], 60), L.command(w3, [-1, 0], "move"), { bar: false }),
          ],
        }),
        "Two Paragons and a Warrior shouting at once: three rings, three barks, each at its own shouter, and still one plate a body, whoever's word came first by id.",
        STUDY,
      ],
      [
        scene({
          ground: order(SH, SHF, 0.5),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.command(SH, SHF, "move")),
            ally(A1, L.command(A1, dir(A1, SH), "life") + L.breath(A1, add(A1, RIGHT, 40), 0.5)),
            ally(A2, fading(L.command(A2, RIGHT, "strike"))),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the plate is still already. The bark is held at half earshot on the renderer's still ring, 0.5 s; the breath and the glint one frame each; a break is the plain fade, no slide.",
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
    "#5273 Paragon slice, Command board C: the shouts. The Warrior's plate and bark with the Paragon's gold line down the middle",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-5 (orders); slice 2: rows 6-8; slice 3: rows 9-13 (calls, taunt). Rank 12. Ring, chevrons: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the plate, its shapes, the bark) · spark ${STEEL.spark} (the moving edge) · elite ${STEEL.eliteGold} (Incoming!) · Paragon gold ${PARAGON.gold} (the spine)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${L.SHOUT} is the renderer's ring and chevron · energy ${STEEL.energy} A's glint · floats, condition cues, icons: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · plate r-4.5..r-0.5, ±0.24 rad, at Warrior L's place · spine 1.1 u · one plate per body, both professions`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-commands-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
