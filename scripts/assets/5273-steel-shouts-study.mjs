// Study board for #5613: the Warrior's Tactics, board L, the shouts (Watch
// Yourself!, "Charge!", "Retreat!", "Shields Up!", To the Limit!, "Fear Me!",
// Victory Is Mine!, "None Shall Pass!"). It sits on board K's footing
// (`5273-steel-footing-study.mjs`), C2's bark, stitches, pennant and breath,
// A's fall and glint and the boards under K, and adds, through
// `steel-shout-vocab.mjs`, the order heard: the rally mark (one plate on the
// rim for the six worn shouts, one per body, a small shape per status), the
// break (Watch Yourself! spent), the sweep ("None Shall Pass!": K's clamped
// fall under each knocked foe, ticked away from the shouter) and the take
// (Victory Is Mine!: the bark toward the named foe, then C's breath and A's
// glint). Row 0 is the family language, rows 1-8 the skills (slice 1 rows
// 1-4, slice 2 rows 5-8), then the floors, the reads apart, the stack in two
// rows with reduced motion, the r+8 clamps with the foe due north of the
// Warrior and a neighbour on every side, and the foe due south.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/warrior.ts and statuses/warrior.ts:
//
//   skill               cost   recharge  rank 12
//   Watch Yourself!     4 adr  4 s       party; +21 armor, 10 s, ends after 3 attacks
//   "Charge!" (elite)   5e     20 s      party; Crippled off, 33% faster, 11.4 s
//   "Retreat!"          5e     20 s      party, only with an ally dead in earshot; 33% faster, 9.8 s
//   "Shields Up!"       10e    30 s      party; +60 armor vs projectiles, 9.8 s
//   To the Limit!       5e     10 s      self; 1 strike per foe in earshot (max 5); +50 max Health, 18 s
//   "Fear Me!"          4 adr  4 s       self; foes in earshot lose 5.2 Energy; +25% melee crit vs still foes, 12.2 s
//   Victory Is Mine!    5e     10 s      (elite) one foe; 56.4 Health and 6.2 Energy per condition on it
//   "None Shall Pass!"  5e     45 s      every moving foe in earshot knocked down; 6.6 s faster each (max 25)
//
// Output: docs/art/5273-steel-shouts-study.png. Run from the repo root:
// node scripts/assets/5273-steel-shouts-study.mjs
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
import { steelShoutVocab } from "./steel-shout-vocab.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-shout-vocab.mjs").RallyKind} RallyKind */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelShoutVocab(S);
const L2 = steelShoutVocab(2.6); // the close-ups
const L1 = steelShoutVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = L;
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
  const V = steelShoutVocab(Z);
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
const A1 = /** @type {Pt} */ ([150, 178]);
const A2 = /** @type {Pt} */ ([190, 96]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const UPV = /** @type {Pt} */ ([0, -1]);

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

/** A's blow on the foe: the edge, the bite and the stamp. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.edge(c, t) + V.stamp(t, c, 1) + V.bite(t, c, 1);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  /** @type {RallyKind[]} */
  const kinds = ["watch", "charge", "retreat", "shields", "limit", "fear"];
  const names = ["Watch", "Charge", "Retreat", "Shields", "Limit", "Fear Me"];
  const grid = kinds.map((_, i) => /** @type {Pt} */ ([46 + (i % 3) * 80, i < 3 ? 52 : 150]));
  const a = /** @type {Pt} */ ([125, 104]);
  const all = [
    "charge",
    "fear-me",
    "i-will-avenge-you",
    "i-will-survive",
    "shields-up",
    "to-the-limit",
    "watch-yourself",
  ];
  const sw = /** @type {Pt} */ ([60, 104]);
  const st = [/** @type {Pt} */ ([186, 62]), /** @type {Pt} */ ([206, 150])];
  const tw = /** @type {Pt} */ ([64, 150]),
    tf = /** @type {Pt} */ ([192, 96]);
  rows.push({
    name: "Steel, the order heard: the rally mark on the rim for the six worn shouts, one per body, the break, the sweep and the take",
    beats: [
      scene({
        actors: grid.map((p, i) => ally(p, L.rally(p, RIGHT, kinds[i] ?? "watch"), { bar: false })),
        air: grid.map((p, i) => note(p[0] - 16, p[1] + 42, names[i] ?? "")).join(""),
      }),
      scene({
        Z: 2.6,
        actors: [
          ally(a, L2.stitches(a, RIGHT, 2) + L2.pennant(a, RIGHT) + L2.rallyFor(a, RIGHT, all), {
            bar: false,
          }),
        ],
        air: note(12, 206, "five rally shouts and C2's two: one plate, Charge's"),
      }),
      scene({
        ground:
          shout(sw, RIGHT) +
          L.sweep(sw, st[0] ?? FOE, prng(11), [st[1] ?? FOE]) +
          L.sweep(sw, st[1] ?? FOE, prng(12), [st[0] ?? FOE]),
        actors: [
          warrior(sw, add(sw, RIGHT, 60), "rest", ""),
          lying(st[0] ?? FOE, { team: C.foe }),
          lying(st[1] ?? FOE, { team: C.foe }),
        ],
      }),
      scene({
        ground: L.shoutRing(tw, 0.45) + L.takeBark(tw, tf, 0.45),
        actors: [
          warrior(tw, tf, "rest", L.take(tw, tf, { healed: true, energy: true }), { health: 0.7 }),
          foe(tf, { bleed: true, under: L.crippleDust(tf, [-1, 0]) }),
        ],
        air: float(tw, "+112", FLOAT_HEAL),
      }),
    ],
    captions: [
      "The rally mark: one iron-outlined steel plate on the body's own rim (r-4.5..r-0.5, inside any band), beside C2's stitches at the back. Six shapes at study zoom: an eye, a chevron out (Charge, gold hairline), a chevron in, a bracket, a capped bar, a sawtooth.",
      "The stacking rule, 2.6x: one plate per body however many of the six it wears, in the shape of the first in `worn` (sorted by id): Charge's here. C2's stitches and pennant keep their places; the plate sits 1.45 rad round from the stitches.",
      "The sweep: \"None Shall Pass!\" knocks every moving foe in earshot. K's clamped fall under each, its ticks thrown away from where the Warrior shouted, after the bark on the renderer's ring. Nothing struck them: no bite, no edge, no lead-in.",
      "The take: Victory Is Mine!'s bark turned to the foe it named (`emptyTarget`, `targeted`), the elite's gold hairline on it; then C's breath at the Warrior on `healed` and A's glint on `energy`. The count of conditions never scales either.",
    ],
  });
}

// 1 Watch Yourself! ----------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, a = 1) => L.rally(c, v, "watch", { a });
  const v1 = dir(A1, ME);
  const hit = /** @type {Pt} */ ([206, 112]);
  rows.push({
    name: "Watch Yourself! (4 adrenaline, 4 s): party members in earshot get +21 armor for 10 s; it ends after 3 incoming attacks. The eye",
    beats: [
      scene({
        ground: shout(SH, SHF),
        actors: [
          warrior(SH, add(SH, SHF, 60), "rest", mk(SH, SHF)),
          ally(A1, mk(A1, v1)),
          ally(A2, mk(A2, RIGHT)),
        ],
        air: chevrons([SH, A1, A2]),
      }),
      scene({
        actors: [ally(ME, mk(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "-21", FLOAT_HARM) + note(18, 206, "attack 1 or 2 of 3"),
      }),
      scene({
        actors: [ally(ME, L.rallyBreak(ME, FACE, 0.35)), swinging(FOE, ME)],
        air: float(ME, "-20", FLOAT_HARM) + note(18, 206, "the third: endedBySwing"),
      }),
      scene({
        actors: [ally(ME, fading(mk(ME, FACE))), foe(hit)],
        air: note(18, 206, "run out, 10 s"),
      }),
    ],
    captions: [
      "The shout: the renderer's cool ring and its chevrons, C2's bark along the shouter's facing, and the plate with its eye on every hearer, the shouter too. The impact paints the bark once, at `shoutedFrom`, never a mark per hit.",
      "Worn: the eye plate on the back of the rim. An attack that reaches it counts down a hidden `attacksLeft`; the wire never carries it, so nothing counts down on the plate. A dodged or blind-missed attack does not count, and shows nothing either.",
      "Spent: the third attack's `status-expired` rides the attacker's message, so `endedBySwing` (a plain swing) or `spentBy` (an attack skill) is set. The plate cracks across its middle and the halves slide apart along the rim, 250 ms. No spark, nothing thrown.",
      "Run out: C2's plain 300 ms fade. Never a break from the status leaving before `endsAt`: only `spentBy` or `endedBySwing` says it. A strip (`status-removed`) is the fade too.",
    ],
  });
}

// 2 "Charge!" ----------------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, moving = false, a = 1) =>
    L.rally(c, v, "charge", { moving, a });
  const v1 = dir(A1, ME);
  const run = /** @type {Pt} */ ([0.9, -0.44]);
  const mid = /** @type {Pt} */ ([120, 130]);
  rows.push({
    name: '"Charge!" (elite, 5e, 20 s): allies in earshot lose Crippled and move 33% faster for 11 s. The chevron out, the gold hairline, lit while moving',
    beats: [
      scene({
        ground: shout(SH, SHF, 0.35, L, true),
        actors: [
          warrior(SH, add(SH, SHF, 60), "rest", mk(SH, SHF)),
          ally(A1, mk(A1, v1), { under: fading(L.crippleDust(A1, [1, 0])) }),
          ally(A2, mk(A2, RIGHT)),
        ],
        air: chevrons([SH, A1, A2]),
      }),
      scene({
        actors: [ally(mid, mk(mid, run, true))],
        air: note(18, 206, "moving, no stance: no streaks"),
      }),
      scene({
        actors: [
          ally(mid, L.streaks(mid, run) + mk(mid, run, true) + L.drill(mid, run, "stride"), {
            band: true,
          }),
        ],
        air: note(18, 206, "a stanced bearer: the renderer's streaks"),
      }),
      scene({
        actors: [ally(mid, fading(mk(mid, run)))],
        air: note(18, 206, "standing; then run out"),
      }),
    ],
    captions: [
      "The shout, with the elite's hairline on the bark: a plate on every hearer. The Crippled ally's cue plays its own end (`removedIds` on its hit); no 'freed' mark of ours. The shouter's own Crippled lands on its hit only because the plate makes it a `marked` hit.",
      "Moving: the plate's outer edge lit spark-white while `moving`. That is a state, never the 33%. The renderer draws its speed streaks only for a stanced body (arena-scene.ts:6366), so an unstanced bearer has none, and the study draws none in their place.",
      "A bearer in a stance (here Soldier's Speed, K's stride, lit by the shout): the renderer's streaks come from the stance, not from Charge. The plate sits on the rim, the stride and streaks in and past the band: no overlap.",
      'Standing: the plate plain, the chevron and the hairline only. Run out: C2\'s 300 ms fade. "Charge!" and "Retreat!" are one fact in data (the 33%); only the status id gives the shape.',
    ],
  });
}

// 3 "Retreat!" ---------------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, moving = false) =>
    L.rally(c, v, "retreat", { moving });
  const dead = /** @type {Pt} */ ([150, 92]);
  const run = /** @type {Pt} */ ([-0.9, 0.44]);
  const mid = /** @type {Pt} */ ([120, 120]);
  rows.push({
    name: '"Retreat!" (5e, 20 s): if an ally is dead in earshot, party members in earshot move 33% faster for 10 s. The chevron in',
    beats: [
      scene({
        ground: shout(SH, SHF),
        actors: [
          warrior(SH, add(SH, SHF, 60), "rest", mk(SH, SHF)),
          ally(A1, mk(A1, dir(A1, SH))),
          lying(dead, { bar: false, fade: 0.7 }),
        ],
        air: chevrons([SH, A1]) + note(160, 130, "dead: no event"),
      }),
      scene({
        ground: shout(SH, SHF),
        actors: [warrior(SH, add(SH, SHF, 60), "rest", ""), ally(A1), ally(A2)],
        air: chevrons([SH]) + note(18, 206, "nobody dead: no status"),
      }),
      scene({
        actors: [ally(mid, mk(mid, run, true))],
        air: note(18, 206, "moving: lit"),
      }),
      scene({
        actors: [ally(mid, fading(mk(mid, run)))],
        air: note(18, 206, "standing; then run out"),
      }),
    ],
    captions: [
      "With an ally dead in earshot: the bark and a plate on each living hearer. The dead ally is no target (targeting skips the dead), gets no `status-applied` and draws nothing. Only `applied` or `casterApplied` holding `retreat` says it fired.",
      "Nobody dead: the use is spent for nothing. Only the `skill-used`: `onCaster`, no hits, so the bark plays at the caster with the renderer's ring and its own chevron. Never keyed on `fallen`, which is compass range, not the server's earshot test.",
      "Moving: Charge's look with the chevron turned in, the outer edge lit while `moving`. No streaks for an unstanced bearer, as for Charge.",
      "Standing: the plate plain. Run out: C2's 300 ms fade. No hairline: Retreat is not an elite.",
    ],
  });
}

// 4 "Shields Up!" ------------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, a = 1) => L.rally(c, v, "shields", { a });
  const archer = /** @type {Pt} */ ([206, 70]);
  const arrow = (/** @type {Pt} */ c, /** @type {Pt} */ t) => {
    const d = dir(t, c);
    const tip = add(c, d, -L.u(BODY + 2));
    const tail = add(tip, d, -L.u(14));
    return (
      `<line x1="${f(tail[0])}" y1="${f(tail[1])}" x2="${f(tip[0])}" y2="${f(tip[1])}" stroke="#8b6a3e" stroke-width="${f(L.u(1))}"/>` +
      `<circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="${f(L.u(1))}" fill="#d0d4da"/>`
    );
  };
  rows.push({
    name: '"Shields Up!" (10e, 30 s): you and party members in earshot get +60 armor against projectiles for 10 s. The bracket',
    beats: [
      scene({
        ground: shout(SH, SHF),
        actors: [
          warrior(SH, add(SH, SHF, 60), "rest", mk(SH, SHF)),
          ally(A1, mk(A1, dir(A1, SH))),
          ally(A2, mk(A2, RIGHT)),
        ],
        air: chevrons([SH, A1, A2]),
      }),
      scene({
        actors: [ally(ME, mk(ME, FACE)), foe(archer)],
        air: arrow(ME, archer) + float(ME, "-6", FLOAT_HARM),
      }),
      scene({
        actors: [ally(ME, mk(ME, FACE)), swinging(FOE, ME)],
        air: blow(FOE, ME) + float(ME, "-38", FLOAT_HARM),
      }),
      scene({ actors: [ally(ME, fading(mk(ME, FACE)))], air: note(18, 206, "run out") }),
    ],
    captions: [
      "The shout: the bark and the bracket plate on every hearer, the shouter among them. One plate per body: a hearer already under Watch Yourself! keeps a single plate, in the first id's shape (`shields-up` before `watch-yourself`).",
      "An arrow it softened: the smaller float only. The wire's `damage` carries the amount and the crit and nothing else, so no event says the shield met the arrow. Cut: an 'arrow softened' flag would be the developer's card, not this board's.",
      "A sword blow, not a projectile: the same plate, the blow's own art (here A's), a bigger float. The plate never says which attacks it covers: the status icon and the tooltip do.",
      "Run out: C2's plain 300 ms fade, the same end as every party shout but Watch Yourself!'s break.",
    ],
  });
}

// 5 To the Limit! ------------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, a = 1) => L.rally(c, v, "limit", { a });
  const f2 = /** @type {Pt} */ ([206, 166]);
  rows.push({
    name: "To the Limit! (5e, 10 s): one strike of adrenaline per foe in earshot (max 5); +50 maximum Health for 18 s. The capped bar, on the Warrior alone",
    beats: [
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, FOE, "rest", mk(ME, FACE)), foe(FOE), foe(f2)],
        air: chevrons([ME]),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mk(ME, FACE), { health: 0.72 }), foe(FOE)],
        air: note(18, 206, "the bar's maxHealth, not ours"),
      }),
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, FOE, "rest", mk(ME, FACE)), ally(A2)],
        air: chevrons([ME]) + note(18, 206, "no foe in earshot"),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mk(ME, FACE))), foe(FOE)] }),
    ],
    captions: [
      "The shout: the bark along the facing, the capped-bar plate on the Warrior alone (`casterApplied`, or the Warrior as a `marked` hit). The strikes are dropped on the wire (`adrenaline-gained`), so the foes in earshot show nothing.",
      "Worn: the plate. The +50 is the health bar's own `maxHealth` on the snapshot, an amount and the bar's to draw; the plate never grows with it.",
      "With no foe in earshot: no strike at all, and the same look. The bark, the plate: nothing says how many foes there were.",
      "Run out: C2's 300 ms fade. The bar shrinks back by itself.",
    ],
  });
}

// 6 "Fear Me!" ---------------------------------------------------------------------
{
  const mk = (/** @type {Pt} */ c, /** @type {Pt} */ v, a = 1) => L.rally(c, v, "fear", { a });
  const f2 = /** @type {Pt} */ ([206, 166]);
  const mote = (/** @type {Pt} */ t) => {
    const p = add(t, [0, -1], L.u(4));
    return `<g opacity="0.45"><circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(L.u(2))}" fill="${STEEL.energy}"/></g>`;
  };
  rows.push({
    name: '"Fear Me!" (4 adrenaline, 4 s): foes in earshot lose 5 Energy; +25% melee crit chance against foes not moving, 12 s. The sawtooth',
    beats: [
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, FOE, "rest", mk(ME, FACE)), foe(FOE), foe(f2)],
        air: chevrons([ME]),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", mk(ME, FACE)), foe(FOE)],
        air: blow(ME, FOE) + L.crit(FOE, ME) + float(FOE, "-61", FLOAT_HARM),
      }),
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, FOE, "rest", mk(ME, FACE)), foe(FOE), foe(f2)],
        air: mote(FOE) + mote(f2) + note(18, 206, "alternative, not taken"),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mk(ME, FACE))), foe(FOE)] }),
    ],
    captions: [
      "The shout: the bark, the sawtooth plate on the Warrior alone. The drained foes show nothing (decision 4): without `energyLossHits` their `energy-loss` makes no hit, and a foe at 0 Energy sends none at all. The impact stays the bark, as for every shout.",
      "A crit on a standing foe: `critical` on the Warrior's own blow, so that blow's art draws E's crit mark if it has one. The chance is an amount and never drawn; the plate does not flare.",
      "The alternative left open: `energyLossHits` (an existing render-only flag) and a faint mote off each drained foe. Not recommended: it says 'drained' only for foes with Energy to lose, and would be the one per-foe beat on a self shout.",
      "Run out: C2's 300 ms fade. No adrenaline beat, no crit-chance beat.",
    ],
  });
}

// 7 Victory Is Mine! ---------------------------------------------------------------
{
  const cond = /** @type {Partial<Actor>} */ ({ bleed: true, under: L.crippleDust(FOE, [1, 0.3]) });
  rows.push({
    name: "Victory Is Mine! (elite, 5e, 10 s): you gain 56 Health and 6 Energy for each condition on target foe. The take",
    beats: [
      scene({
        ground: L.shoutRing(ME, 0.35) + L.takeBark(ME, FOE, 0.35),
        actors: [warrior(ME, FOE, "rest", "", { health: 0.55 }), foe(FOE, cond)],
      }),
      scene({
        ground: L.shoutRing(ME, 0.8) + L.takeBark(ME, FOE, 0.8),
        actors: [
          warrior(ME, FOE, "rest", L.take(ME, FOE, { healed: true, energy: true }), {
            health: 0.85,
          }),
          foe(FOE, cond),
        ],
        air: chevrons([ME]) + float(ME, "+112", FLOAT_HEAL),
      }),
      scene({
        ground: L.shoutRing(ME, 0.35) + L.takeBark(ME, FOE, 0.35),
        actors: [warrior(ME, FOE, "rest", "", { health: 0.55 }), foe(FOE)],
        air: note(18, 206, "no condition: nothing taken"),
      }),
      scene({
        ground: L.shoutRing(ME, 0.8) + L.takeBark(ME, FOE, 0.8),
        actors: [
          warrior(ME, FOE, "rest", L.take(ME, FOE, { energy: true }), { health: 1 }),
          foe(FOE, cond),
        ],
        air: note(18, 206, "full Health: no heal event"),
      }),
    ],
    captions: [
      "The bark toward the foe it named, with the gold hairline: `emptyTarget`, as C2's You Will Die, so the foe is always a hit with `targeted` and the impact plays even when nothing is taken. The `skill-used` names the foe, so `onCaster` is false.",
      "The take: C's breath at the Warrior on its hit with `healed`, A's glint at the hand on the frame's `energy`, the renderer's chevron over the Warrior. Two conditions or five, the same breath and glint: the green float carries the size.",
      "No condition on the foe: no `heal`, no `energy-gain`. The bark alone, turned to the foe: the shout went out and took nothing. `firstCondition` is a snapshot read and never promises a heal that did not come.",
      "At full Health: no `heal` event, so no breath; the Energy came, so the glint plays. Each payoff keys on its own event. At full Health and Energy, the bark alone.",
    ],
  });
}

// 8 "None Shall Pass!" -------------------------------------------------------------
{
  const run = [/** @type {Pt} */ ([168, 62]), /** @type {Pt} */ ([150, 188])];
  const [r0, r1] = run;
  const mid = /** @type {Pt} */ ([208, 126]);
  rows.push({
    name: '"None Shall Pass!" (5e, 45 s): every moving foe in earshot is knocked down; it recharges 6.6 s faster for each (max 25). The sweep',
    beats: [
      scene({
        ground:
          shout(ME, FACE) +
          L.sweep(ME, r0 ?? FOE, prng(81), [r1 ?? FOE]) +
          L.sweep(ME, r1 ?? FOE, prng(82), [r0 ?? FOE]),
        actors: [
          warrior(ME, FOE, "rest", ""),
          lying(r0 ?? FOE, { team: C.foe }),
          lying(r1 ?? FOE, { team: C.foe }),
        ],
        air: chevrons([ME]),
      }),
      scene({
        ground: shout(ME, FACE) + L.sweep(ME, r0 ?? FOE, prng(83), [mid, r1 ?? FOE]),
        actors: [
          warrior(ME, FOE, "rest", ""),
          lying(r0 ?? FOE, { team: C.foe }),
          foe(mid),
          foe(r1 ?? FOE, { band: true, over: L.footing(r1 ?? FOE, "balanced") }),
        ],
        air: note(18, 206, "standing; and running in Balanced"),
      }),
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, FOE, "rest", ""), foe(mid), foe(r1 ?? FOE)],
        air: chevrons([ME]) + note(18, 206, "nobody moving: no hit"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), lying(mid, { team: C.foe })],
        air: note(18, 206, "already down: not counted"),
      }),
    ],
    captions: [
      "The bark along the facing, then K's clamped fall under each foe with `knocked`, its ticks thrown away from `shoutedFrom.at`. Nothing struck them, so no bite and no edge, and nothing comes from the hand. The fallen lie past `bounds`: `hitBounds` (#5486).",
      "A standing foe sends nothing: the splash's `onlyIf` skips it. A running foe in Balanced Stance sends nothing either: the stop pushes no event (effects.ts:2824-2830). Only the first foe falls; the other two show nothing of ours, and nothing guesses.",
      "Nobody moving: no hit at all; `onCaster` plays the bark at the caster with the renderer's ring. 'Moving' is not on `ImpactFrame`, and a fall is never inferred from a foe's motion.",
      "A foe already down is no knockdown (`canBeKnockedDown`) and no hit: nothing of ours. The faster recharge sends no event and shows only on the skill bar. Cut: a recharge event would be the developer's card.",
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
const EXTRA_ROWS = 7;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the shout", "worn, or the payoff", "the other case", "the end, or the case left"];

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

/** The kit on a floor: a hearer's plate, the five-shout Warrior with C2's marks, the sweep, the take. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([206, 60]),
    b = /** @type {Pt} */ ([50, 172]),
    c = /** @type {Pt} */ ([34, 70]),
    t = /** @type {Pt} */ ([112, 50]),
    d = /** @type {Pt} */ ([150, 182]),
    e = /** @type {Pt} */ ([218, 148]);
  const worn = ["charge", "i-will-avenge-you", "i-will-survive", "watch-yourself"];
  return scene({
    ground: L.sweep(c, t, prng(5)) + L.takeBark(d, e, 0.6),
    actors: [
      ally(a, L.rally(a, RIGHT, "watch"), { bar: false }),
      ally(b, L.stitches(b, RIGHT, 1) + L.pennant(b, RIGHT) + L.rallyFor(b, RIGHT, worn), {
        bar: false,
      }),
      warrior(c, t, "rest", "", { bar: false }),
      lying(t, { team: C.foe, bar: false }),
      warrior(d, e, "rest", L.take(d, e, { healed: true, energy: true }), { bar: false }),
      foe(e, { bar: false, bleed: true }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a hearer's plate, five shouts and C2's two on one Warrior, the sweep, the take) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk. The plate is iron-outlined and sits on the dark body disc, so it reads on every floor; the sweep's iron-dark ring is the strongest thing here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the plate is inside the body's own disc, so the floor never touches it. The sweep reads by its dark ring and pale rim, the bark by its iron outline; the elite gold is the only warm note.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the sweep's pale rim holds the ring on the grass (the dark-decals rule, #5273 QA). The breath's iron strokes hold on the green.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The bark is the brightest thing on the ground, the plate's lit edge the brightest on the rim.`,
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
  const top = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, 44]));
  const mid = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, 112]));
  const low = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, 180]));
  const pick = (/** @type {Pt[]} */ ps, /** @type {number} */ i) => ps[i] ?? ME;

  // The plate against C2's stitches and pennant, B's plate, J's guard and K's sole.
  const marks = scene({
    Z: 1,
    actors: [
      bare(pick(top, 0), L1.rally(pick(top, 0), v, "watch")),
      bare(pick(top, 1), L1.stitches(pick(top, 1), v, 2)),
      bare(pick(top, 2), L1.pennant(pick(top, 2), v)),
      bare(pick(mid, 0), L1.plate(pick(mid, 0)), { band: true }),
      bare(pick(mid, 1), L1.guardMark(pick(mid, 1), "stud"), { band: true }),
      bare(pick(mid, 2), L1.footing(pick(mid, 2), "balanced"), { band: true }),
      bare(pick(low, 0), L1.rally(pick(low, 0), v, "charge") + L1.stitches(pick(low, 0), v, 1)),
      bare(pick(low, 1), L1.rally(pick(low, 1), UPV, "watch") + L1.pennant(pick(low, 1), UPV)),
      bare(pick(low, 2), ""),
    ],
    air:
      label(pick(top, 0), "L plate") +
      label(pick(top, 1), "C2 stitches") +
      label(pick(top, 2), "C2 pennant") +
      label(pick(mid, 0), "B plate") +
      label(pick(mid, 1), "J guard") +
      label(pick(mid, 2), "K sole") +
      label(pick(low, 0), "L + stitches") +
      label(pick(low, 1), "L + pennant") +
      label(pick(low, 2), "bare"),
  });

  // The six shapes at game zoom, and the drill pairing.
  /** @type {RallyKind[]} */
  const kinds = ["watch", "charge", "retreat", "shields", "limit", "fear"];
  const six = [...top, ...mid];
  const shapes = scene({
    Z: 1,
    actors: [
      ...six.map((p, i) => bare(p, L1.rally(p, v, kinds[i] ?? "watch"))),
      bare(
        pick(low, 0),
        L1.drill(pick(low, 0), UPV, "teeth", { lit: true }) + L1.rally(pick(low, 0), UPV, "charge"),
        { band: true },
      ),
      bare(
        pick(low, 1),
        L1.drill(pick(low, 1), UPV, "teeth", { lit: true }) + L1.stitches(pick(low, 1), UPV, 1),
        { band: true },
      ),
      bare(pick(low, 2), L1.drill(pick(low, 2), UPV, "teeth", { lit: false }), { band: true }),
    ],
    air:
      six
        .map((p, i) =>
          label(p, ["watch", "charge", "retreat", "shields", "limit", "fear"][i] ?? ""),
        )
        .join("") +
      label(pick(low, 0), "lit + plate") +
      label(pick(low, 1), "lit + C2") +
      label(pick(low, 2), "dim, none"),
  });

  // The sweep against F's knockdown, G's smash on the fallen and K's self-fall.
  const cells = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [30, 70],
      [96, 46],
    ],
    [
      [150, 70],
      [216, 46],
    ],
    [
      [30, 174],
      [96, 150],
    ],
    [
      [150, 174],
      [216, 150],
    ],
  ]);
  const cell = (/** @type {number} */ i) => cells[i] ?? [ME, FOE];
  const [sA, tA] = cell(0);
  const [sB, tB] = cell(1);
  const [sC, tC] = cell(2);
  const [sD, tD] = cell(3);
  const falls = scene({
    Z: 1,
    ground:
      L1.bark(sA, dir(sA, tA), 0.3) +
      L1.sweep(sA, tA, prng(31)) +
      L1.slam(tB, sB, prng(32)) +
      L1.selfFall(sD, tD, prng(34)),
    actors: [
      warrior(sA, tA, "rest", "", { bar: false }, L1),
      lying(tA, { team: C.foe, bar: false }),
      warrior(sB, tB, "strike", "", { bar: false }, L1),
      lying(tB, { team: C.foe, bar: false }),
      warrior(sC, tC, "strike", "", { bar: false }, L1),
      lying(tC, { team: C.foe, bar: false }),
      lying(sD, { bar: false }),
      foe(tD, { bar: false }),
    ],
    air:
      L1.smash(sB, tB) +
      L1.print(tB, sB) +
      L1.smashFallen(sC, tC) +
      L1.stamp(tD, sD, 1.4) +
      L1.bite(tD, sD, 1.2) +
      text(14, 104, "L sweep", 9, C.ink) +
      text(134, 104, "F knockdown", 9, C.ink) +
      text(14, 208, "G on the fallen", 9, C.ink) +
      text(134, 208, "K self-fall", 9, C.ink),
  });

  // The take against C2's You Will Die and the breath against a Monk heal;
  // Watch Yourself!'s break against J's guard flare and B's spend.
  const M = holyMendVocab(1);
  const kA = /** @type {Pt} */ ([26, 40]),
    kF = /** @type {Pt} */ ([86, 28]);
  const yA = /** @type {Pt} */ ([150, 40]),
    yF = /** @type {Pt} */ ([210, 28]);
  const hb = /** @type {Pt} */ ([60, 112]),
    hm = /** @type {Pt} */ ([180, 112]);
  const monk = M.heal(hm, 154, 0.9, prng(41));
  const bk = /** @type {Pt} */ ([42, 180]),
    jg = /** @type {Pt} */ ([124, 180]),
    bs = /** @type {Pt} */ ([206, 180]);
  const tooth = L1.teeth(bs, v, { kind: "claw" });
  const takes = scene({
    Z: 1,
    ground: L1.takeBark(kA, kF, 0.4) + L1.bark(yA, dir(yA, yF), 0.4) + monk.under,
    actors: [
      warrior(kA, kF, "rest", L1.take(kA, kF, { healed: true, energy: true }), { bar: false }, L1),
      foe(kF, { bar: false }),
      warrior(yA, yF, "rest", "", { bar: false }, L1),
      foe(yF, { bar: false }),
      warrior(hb, add(hb, v, 40), "rest", L1.breath(hb, add(hb, v, 40), 0.5), { bar: false }, L1),
      ally(hm, monk.over, { bar: false }),
      bare(bk, L1.rallyBreak(bk, v, 0.35)),
      bare(jg, L1.guardMark(jg, "stud") + L1.guardFlare(jg, v), { band: true }),
      bare(bs, L1.spend(bs, v, tooth, 0.4), { band: true }),
    ],
    air:
      L1.sight(yF) +
      text(16, 72, "L take", 9, C.ink) +
      text(140, 72, "C2 You Will Die", 9, C.ink) +
      text(hb[0] - 18, 142, "C breath", 9, C.ink) +
      text(hm[0] - 22, 142, "Monk heal", 9, C.ink) +
      label(bk, "L break") +
      label(jg, "J flare") +
      label(bs, "B spend"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the plate, its six shapes and the drill, the sweep, the take and the break against their neighbours, all at game zoom, 1 px/unit",
    [
      [
        marks,
        "The plate is a 4 px steel fleck on the body's own rim, inside any band: B's plates and J's nubs and K's sole sit in the band, past the edge. Beside C2's stitches (across the back) and pennant (up off the back) it keeps its own place, 1.45 rad round.",
        STUDY,
      ],
      [
        shapes,
        "The six shapes do not hold apart at 1 px/unit: one plate, 'under a shout'; the icon names it. Bottom: a lit drill has a shout mark beside it (the plate, or C2's), a dim one never. A Paragon chant lights it with nothing of Steel's: named, not solved.",
        STUDY,
      ],
      [
        falls,
        "The sweep: the bark on the ground, a fall under the foe, nothing from the hand. F's knockdown has the smash's run and print on the foe; G's smash comes down onto a body already lying; K's self-fall lies under the Warrior that struck.",
        STUDY,
      ],
      [
        takes,
        "Top: the take is You Will Die's bark, told apart by what follows: breath and glint at the Warrior, not a sight over the foe. Middle: the breath against a Monk's gold pour. Bottom: the break splits the plate; J's flare sparks in the band; B's spend throws forward.",
        STUDY,
      ],
    ],
  );
}

// The stack -----------------------------------------------------------------------------
{
  // "Charge!" with two allies in earshot, one of them Crippled.
  const charge = scene({
    ground: shout(SH, SHF, 0.35, L, true),
    actors: [
      warrior(SH, add(SH, SHF, 60), "rest", L.rally(SH, SHF, "charge")),
      ally(A1, L.rally(A1, dir(A1, SH), "charge"), { under: fading(L.crippleDust(A1, [1, 0])) }),
      ally(A2, L.rally(A2, RIGHT, "charge")),
    ],
    air: chevrons([SH, A1, A2]),
  });

  // One Warrior under five rally shouts and C2's two, at 2 px/unit and 1 px/unit; the slots beside.
  const worn = [
    "charge",
    "fear-me",
    "i-will-avenge-you",
    "i-will-survive",
    "shields-up",
    "to-the-limit",
    "watch-yourself",
  ];
  const big = /** @type {Pt} */ ([70, 90]);
  const g1 = /** @type {Pt} */ ([166, 70]),
    g2 = /** @type {Pt} */ ([166, 150]),
    g3 = /** @type {Pt} */ ([216, 150]);
  const five =
    scene({
      actors: [
        warrior(
          big,
          add(big, RIGHT, 60),
          "rest",
          L.stitches(big, RIGHT, 2) + L.pennant(big, RIGHT) + L.rallyFor(big, RIGHT, worn),
          { bar: false },
        ),
      ],
    }) +
    scene({
      Z: 1,
      actors: [
        warrior(
          g1,
          add(g1, RIGHT, 40),
          "rest",
          L1.stitches(g1, RIGHT, 2) + L1.pennant(g1, RIGHT) + L1.rallyFor(g1, RIGHT, worn),
          {},
          L1,
        ),
        ally(g2, L1.slots(g2, RIGHT, ["charge", "fear", "shields", "limit", "watch"]), {
          bar: false,
        }),
        ally(g3, L1.guardMark(g3, "stud"), { bar: false, band: true }),
      ],
      air:
        note(132, 104, "the rule, 1 px/unit") +
        note(124, 186, "slots") +
        note(196, 186, "J guard") +
        note(12, 160, "the rule, 2 px/unit"),
    });

  // Soldier's Stance under "Charge!" against Soldier's Stance just after Victory Is Mine!.
  const up = /** @type {Pt} */ ([0.6, -0.8]);
  const sA = /** @type {Pt} */ ([62, 70]),
    sB = /** @type {Pt} */ ([186, 70]),
    sC = /** @type {Pt} */ ([62, 168]),
    sD = /** @type {Pt} */ ([186, 168]);
  const drills = scene({
    Z: 1,
    actors: [
      warrior(
        sA,
        add(sA, up, 40),
        "rest",
        L1.drill(sA, up, "teeth", { lit: true }) + L1.rally(sA, up, "charge"),
        { band: true },
        L1,
      ),
      warrior(
        sB,
        add(sB, up, 40),
        "rest",
        L1.drill(sB, up, "teeth", { lit: false }),
        { band: true },
        L1,
      ),
      warrior(
        sC,
        add(sC, up, 40),
        "rest",
        L1.drill(sC, up, "teeth", { lit: true }) + L1.stitches(sC, up, 0),
        { band: true },
        L1,
      ),
      warrior(
        sD,
        add(sD, up, 40),
        "rest",
        L1.drill(sD, up, "teeth", { lit: true }),
        { band: true },
        L1,
      ),
    ],
    air:
      note(30, 106, 'under "Charge!"') +
      note(140, 106, "after Victory Is Mine!") +
      note(18, 204, "under I Will Survive!") +
      note(140, 204, "a Paragon's chant"),
  });

  // "None Shall Pass!" on three foes: running, standing, running in Balanced Stance.
  const nW = /** @type {Pt} */ ([60, 130]);
  const n0 = /** @type {Pt} */ ([150, 60]),
    n1 = /** @type {Pt} */ ([190, 130]),
    n2 = /** @type {Pt} */ ([150, 196]);
  const nsp = scene({
    Z: 1,
    ground: L1.shoutRing(nW, 0.5) + L1.bark(nW, RIGHT, 0.5) + L1.sweep(nW, n0, prng(51), [n1, n2]),
    actors: [
      warrior(nW, add(nW, RIGHT, 40), "rest", "", {}, L1),
      lying(n0, { team: C.foe }),
      foe(n1),
      foe(n2, { band: true, over: L1.footing(n2, "balanced") }),
    ],
    air: note(172, 60, "running") + note(204, 116, "standing") + note(170, 190, "Balanced"),
  });

  extraRow(
    rows.length + 2,
    'The stack (the card\'s scene): "Charge!" on three, five shouts on one Warrior, the drill beside the plate, "None Shall Pass!" on three foes',
    [
      [
        charge,
        "A Warrior shouts \"Charge!\" with two allies in earshot, one Crippled: the bark (with the elite's hairline), a plate on all three, the Crippled cue's own end on the one ally. The hearers are hits, but the art paints only the bark; the plate is each hearer's `onBody`.",
        STUDY,
      ],
      [
        five,
        'One Warrior under Watch Yourself!, "Shields Up!", To the Limit!, "Fear Me!" and a neighbour\'s "Charge!", and C2\'s two: one plate, Charge\'s (the first id). Right, the slots alternative at 1 px/unit: five plates round the rim read as J\'s guard nubs and crowd the front.',
        STUDY,
      ],
      [
        drills,
        "Soldier's Stance under \"Charge!\": K's teeth lit, the plate beside them. Just after Victory Is Mine!: teeth dim, no plate (it leaves no status). Under I Will Survive!: lit, C2's thread. Under a Paragon's chant: lit, nothing of Steel's. Named, not solved.",
        STUDY,
      ],
      [
        nsp,
        '"None Shall Pass!" on three foes at 1 px/unit: the running foe falls (K\'s clamped fall, ticks away from the shouter); the standing foe sends nothing; the one running in Balanced Stance sends nothing (the stop pushes no event). No plate: it leaves no status.',
        STUDY,
      ],
    ],
  );
}

// The stack, continued, and reduced motion -----------------------------------------------
{
  // "Retreat!" with nobody dead.
  const retreat = scene({
    ground: shout(SH, SHF),
    actors: [warrior(SH, add(SH, SHF, 60), "rest", ""), ally(A1), ally(A2)],
    air: chevrons([SH]),
  });

  // An ally's Watch Yourself! breaking on the third blow of a plain swing.
  const brk = scene({
    actors: [ally(ME, L.rallyBreak(ME, FACE, 0.2)), swinging(FOE, ME)],
    air: float(ME, "-20", FLOAT_HARM) + note(18, 206, "third attack, a plain swing"),
  });

  // The hearers are hits: the frame's `at` may be any hearer; the bark stays at `shoutedFrom`.
  const far = /** @type {Pt} */ ([196, 76]);
  const near = /** @type {Pt} */ ([190, 178]);
  const at = scene({
    ground:
      shout(ME, FACE) + L.sweep(ME, far, prng(57), [near]) + L.sweep(ME, near, prng(58), [far]),
    actors: [
      warrior(ME, FOE, "rest", ""),
      lying(far, { team: C.foe }),
      lying(near, { team: C.foe }),
    ],
    air:
      `<circle cx="${f(far[0])}" cy="${f(far[1] + 12)}" r="${f(R + 14)}" fill="none" stroke="#ffd166" stroke-width="1" stroke-dasharray="3 2"/>` +
      note(14, 24, "dashed: frame.at, the first hit") +
      note(18, 206, "the bark: shoutedFrom"),
  });

  // Reduced motion: one frame held.
  const q0 = /** @type {Pt} */ ([40, 110]),
    q1 = /** @type {Pt} */ ([124, 110]),
    q2 = /** @type {Pt} */ ([208, 110]);
  const qt = /** @type {Pt} */ ([150, 50]);
  const stills = scene({
    Z: 1,
    ground: L1.sweep(q1, qt, prng(53)),
    actors: [
      ally(q0, L1.rally(q0, RIGHT, "charge"), { bar: false }),
      warrior(q1, qt, "rest", "", { bar: false }, L1),
      lying(qt, { team: C.foe, bar: false }),
      warrior(
        q2,
        add(q2, UPV, 40),
        "rest",
        L1.take(q2, add(q2, UPV, 40), { healed: true, energy: true }),
        { bar: false },
        L1,
      ),
    ],
    air:
      text(q0[0] - 22, 160, "the plate", 9, C.ink) +
      text(q1[0] - 20, 160, "the sweep", 9, C.ink) +
      text(q2[0] - 24, 160, "the breath", 9, C.ink),
  });

  extraRow(
    rows.length + 3,
    'The stack, continued: "Retreat!" with nobody dead, Watch Yourself! broken by a swing, the bark and the frame at; reduced motion',
    [
      [
        retreat,
        '"Retreat!" with nobody dead: the `skill-used` alone, `onCaster`, no hits. The renderer\'s ring and its chevron over the shouter, and the bark: the order still went out. No plate anywhere: no status went on.',
        STUDY,
      ],
      [
        brk,
        "An ally's Watch Yourself! on the third blow of a plain swing: the `status-expired` rides the swing's `cause: \"weapon\"` message, so `endedBySwing` is true and the plate breaks. Never from `endsAt`; a strip or a run-out is the plain fade.",
        STUDY,
      ],
      [
        at,
        "A party shout carries the message's `area` (origin caster), so its frame's `at` is the shouter's feet. \"None Shall Pass!\" has none: its `at` is the first fallen foe (dashed), the rest past `bounds`. The bark reads `shoutedFrom`, never `at`.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held, as on boards A to K. The plate is still; the bark is C2's still bark on the renderer's still ring at half earshot, 0.5 s; the sweep is the fall at once, the ticks out; the take is the breath mid-way and the glint.",
        STUDY,
      ],
    ],
  );
}

// The r+8 clamps, the hard way -------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 176]),
    nt = /** @type {Pt} */ ([124, 96]);
  const bars = (/** @type {Pt[]} */ ps, V = L) => ps.map((p) => V.barLine(p)).join("");
  const sweepN = scene({
    ground: shout(wc, UPV) + L.sweep(wc, nt, prng(61)),
    actors: [warrior(wc, nt, "rest", ""), lying(nt, { team: C.foe })],
    air: bars([wc, nt]),
  });
  // At game zoom, a running foe on every side.
  const hc = /** @type {Pt} */ ([124, 112]);
  const ring = /** @type {Pt[]} */ (
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i * Math.PI) / 4;
      return [
        hc[0] + Math.cos(a) * 46 * (i % 2 ? 1.15 : 1),
        hc[1] + Math.sin(a) * 46 * (i % 2 ? 0.95 : 1),
      ];
    })
  );
  const sweepAll = scene({
    Z: 1,
    ground:
      L1.shoutRing(hc, 0.5) +
      L1.bark(hc, UPV, 0.5) +
      ring
        .map((p, i) =>
          L1.sweep(
            hc,
            p,
            prng(70 + i),
            ring.filter((q) => q !== p),
          ),
        )
        .join(""),
    actors: [
      warrior(hc, add(hc, UPV, 40), "rest", "", {}, L1),
      ...ring.map((p) => lying(p, { team: C.foe })),
    ],
    air: bars([hc, ...ring], L1),
  });
  const worn = [
    "charge",
    "fear-me",
    "i-will-avenge-you",
    "i-will-survive",
    "shields-up",
    "to-the-limit",
    "watch-yourself",
  ];
  const rallyN = scene({
    actors: [
      warrior(
        wc,
        nt,
        "rest",
        L.stitches(wc, UPV, 3) + L.pennant(wc, UPV) + L.rallyFor(wc, UPV, worn),
      ),
      swinging(nt, wc),
    ],
    air: bars([wc, nt]),
  });
  const takeN = scene({
    ground: L.shoutRing(wc, 0.4) + L.takeBark(wc, nt, 0.4),
    actors: [
      warrior(wc, nt, "rest", L.take(wc, nt, { healed: true, energy: true }), { health: 0.7 }),
      foe(nt, { bleed: true }),
    ],
    air: bars([wc, nt]),
  });
  extraRow(
    rows.length + 4,
    "The r+8 clamps, the hard way: the foe due north, a running foe on every side, the worst-case rim, the take (dashed: each body's bar line)",
    [
      [
        sweepN,
        "\"None Shall Pass!\", the foe due north (fix #5549): the fall lies under the foe, its ticks thrown north, away from the shouter, flattened to clear the Warrior's line. The bark lies on the ground with the renderer's ring, never over a bar.",
        STUDY,
      ],
      [
        sweepAll,
        "At 1 px/unit with a running foe on every side, all eight knocked: each fall flattens, then is cut where a neighbour's band would hold it; each tick turns toward level or is left out. Much is cut, and that is K's clamp working.",
        STUDY,
      ],
      [
        rallyN,
        "The worst rim, a Warrior facing north under five rally shouts and C2's two: the plate and the stitches stay inside the body's edge, the pennant tops out at r+5. Nothing of ours reaches the dashed line. The chevron at r+14 is the renderer's.",
        STUDY,
      ],
      [
        takeN,
        "The take, the foe due north: the bark on the ground toward it; the breath drawn in from the shield side to r+9 at most, and the glint at the hand, both under the Warrior's own line.",
        STUDY,
      ],
    ],
  );
}

// The foe due south -----------------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 92]),
    st = /** @type {Pt} */ ([124, 172]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => L.barLine(p)).join("");
  const hearer = scene({
    ground: shout(wc, [0, 1]),
    actors: [
      warrior(wc, st, "rest", L.rally(wc, [0, 1], "watch")),
      ally(st, L.rally(st, UPV, "watch")),
    ],
    air: bars([wc, st]),
  });
  const sweepS = scene({
    ground: shout(wc, [0, 1]) + L.sweep(wc, st, prng(81)),
    actors: [warrior(wc, st, "rest", ""), lying(st, { team: C.foe })],
    air: bars([wc, st]),
  });
  extraRow(
    rows.length + 5,
    "The foe due south: the shouter over a body's head, at melee range (dashed: each body's health bar line)",
    [
      [
        hearer,
        "A hearer due south of the shouter: both plates sit on their own rims, the shouter's slid off the top (a south-facer's back is screen-up, Arcane's). The plate never leaves the body's disc, so it never reaches a neighbour's bar.",
        STUDY,
      ],
      [
        sweepS,
        '"None Shall Pass!" on a foe due south: the fall lies under it, its ticks thrown down, away from the Warrior. Nothing of ours crosses a dashed line.',
        STUDY,
      ],
    ],
  );
}

// The plate's place, checked at every tenth of a degree of facing: each place free
// of every keep-out, and the places moving only by sliding or fading, except at C's
// own flips (a back straight up at 90°, straight down at 270°, a front straight up
// at 281.5°), where C's marks change sides and the plate goes with them.
{
  const C_FLIPS = [90, 270.1, 281.5];
  const wrapA = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
  /** @type {{ a: number, w: number }[] | null} */
  let before = null;
  for (let i = 0; i <= 3600; i++) {
    const deg = i / 10;
    const v = /** @type {Pt} */ ([
      Math.cos((deg * Math.PI) / 180),
      Math.sin((deg * Math.PI) / 180),
    ]);
    const now = L.rallyPlaces(v);
    const free = L.rallyFree(v);
    for (const p of now)
      if (!free(p.a)) throw new Error(`the plate overlaps a mark at facing ${String(deg)}°`);
    const flip = C_FLIPS.some((d) => Math.abs(d - deg) < 0.05);
    const was = before;
    if (was !== null && !flip)
      for (const p of now) {
        const near = was.find((q) => Math.abs(wrapA(q.a - p.a)) < 0.1);
        if (Math.abs((near?.w ?? 0) - p.w) > 0.2)
          throw new Error(`the plate snaps at facing ${String(deg)}°`);
      }
    before = now;
  }
}

// The plate as the body turns ------------------------------------------------------
{
  const spots = /** @type {Pt[]} */ ([
    [64, 58],
    [186, 58],
    [64, 158],
    [186, 158],
  ]);
  /** Four Warriors at `degs` (screen degrees, y down), each wearing every mark the plate keeps clear of. @param {number[]} degs */
  const turning = (degs) => {
    let labels = "";
    const actors = degs.map((d, i) => {
      const c = spots[i] ?? ME;
      const v = /** @type {Pt} */ ([Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);
      const s = `${String(d)}°`;
      labels += text(c[0] - s.length * 3, c[1] + 44, s, 11, C.ink);
      return warrior(
        c,
        [c[0] + v[0] * 40, c[1] + v[1] * 40],
        "rest",
        L.yoke(c, v) + L.sliver(c, v) + L.pennant(c, v) + L.rally(c, v, "watch"),
        { bar: false },
      );
    });
    return scene({ actors, air: labels });
  };
  extraRow(
    rows.length + 6,
    "The plate as the body turns: a function of the facing alone, sliding, crossfading where its run closes, changing sides only with C's own marks",
    [
      [
        turning([60, 70, 75, 80]),
        "The first fade. Endure Pain's yoke, C's sliver and C2's pennant on every body (the stitches' place lies inside the yoke's). The run past the front narrows; under 0.25 rad the plate fades into the run behind the front, by width alone. No state, no flicker.",
        STUDY,
      ],
      [
        turning([89, 91, 127, 150]),
        "C's own flip. At 90° the back is straight up, and C's yoke, stitches and pennant change sides. The plate goes with them in the same frame, a run past the front again. At 127° (the old search jumped here) it slides on, clear.",
        STUDY,
      ],
      [
        turning([180, 186, 192, 200]),
        "The second fade. The run past the front closes against the top, and the plate fades into the run behind the front over the same width.",
        STUDY,
      ],
      [
        turning([268, 272, 280, 283]),
        "C's other flips. At 270° the back is straight down and the pennant changes sides; at 281.5° the front is straight up and the sliver does. The plate moves with each, and nowhere else.",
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
    "#5273 Warrior slice, Tactics board L: the shouts. The order heard: worn on every hearer, spent, swept, and taken from a foe",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-4 (party shouts); slice 2: rows 5-8 (self shouts, payoffs). Rank 12. Ring, chevrons, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the plate, its shapes, the bark) · iron dark ${STEEL.ironDark} (the fall, the crack) · spark ${STEEL.spark} (the moving edge) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${L.SHOUT} is the renderer's ring and chevron · pale steel ${STEEL.stance} the stance band and the fall's rim · energy ${STEEL.energy} A's glint · floats, condition cues, icons: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · plate r-4.5..r-0.5, ±0.24 rad, from 1.45 rad round C2's stitches · one plate per body · bar band: r+8 up 16 u, r+7 either side`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-shouts-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
