// The Steel volleys study board: Ranger slice of #5273, Marksmanship board
// C, the volleys and flights: Barrage, Volley, Splinter Shot, Arcing Shot,
// Crossfire, Precision Shot, Dual Shot, Forked Arrow, Called Shot and Quick
// Shot. It extends board A's family language (#5464, the point, the smear,
// the strike, the push) and board B's pin (#5474) with the one idea the ten
// share: THE ARROW ITSELF CHANGES. How many fly, how fast, on what path, and
// what happens when one is blocked. Row 0 is the idea, then a row of four per
// skill (the draw, the flight, the land, the payoff or the other case), then
// the floors, and the reads-apart row with the 8v8 stack, the land stack and
// the reduced-motion stills. The shapes live in `steel-volley-vocab.mjs`;
// `node scripts/assets/5273-steel-volleys-study.mjs` writes
// docs/art/5273-steel-volleys-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12 (atTwelve):
//   barrage         E  5e 0s    1s  area adjacent, up to 6 foes, one arrow each; removes preparations; +5..17
//   volley             5e 0s    2s  area adjacent, up to 4 foes; removes preparations; +1..8
//   splinter-shot     10e 0s    5s  +3..13; if blocked: 5..53 typeless on the target and on foes in the area
//   arcing-shot        5e 0s    3s  unblockable; flies at x0.5; +10..30
//   crossfire          5e 0s    4s  unblockable while the target is near an ally of the Ranger; +5..17
//   precision-shot    10e 1s    6s  easily interrupted; unblockable; +3..9
//   dual-shot         10e 0s   10s  no attribute; two blows at 0.75 weapon damage, one arrow
//   forked-arrow      10e 0s    5s  no attribute; two blows, one while the Ranger is enchanted or hexed
//   called-shot        5e 0s    3s  no attribute; unblockable; flies at x3
//   quick-shot      E  5e 1/2s  1s  no attribute; flies at x2

import {
  C,
  body,
  f,
  line,
  panel,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelVolleyVocab } from "./steel-volley-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelVolleyVocab(S);
const D1 = steelVolleyVocab(1); // game zoom
const { BODY, STEEL, ARROW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, u } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const VIOLET = "#a77bff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number,
 *   fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then rings, bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelVolleyVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
  if (o.stance) s += V.stanceRing([x, y]);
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
      const a = (i / 6) * D.TAU + D.TAU / 12;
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
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** @typedef {Omit<Figure, "S">} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/**
 * The Ranger at `c` facing `t`, bow posed: `draw` 1 is the full draw the
 * renderer holds through an attack skill's wind-up, 0 the bow released.
 * `point` draws the skill tell on the nocked arrow at that size.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, point?: number, elite?: boolean } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 1, point = 0, elite = false, ...more } = o;
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over:
      (more.over ?? "") +
      V.bow(c, t, draw) +
      (draw > 0 && point > 0 ? V.point(c, t, draw, point, elite) : ""),
  });
};
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([44, 152]);
const FOE = /** @type {Pt} */ ([204, 92]);
const D_FLIGHT = dir(CASTER, FOE);
/** The arrow mid-flight, `k` of the way. */
const mid = (k = 0.55) => D.flightAt(CASTER, FOE, k);
/** Foes adjacent to FOE, for the fans and the burst. */
const NEAR = /** @type {Pt[]} */ ([
  [234, 128],
  [178, 54],
  [236, 68],
]);
const [NEAR0, NEAR1, NEAR2] = /** @type {[Pt, Pt, Pt]} */ (NEAR);
const FOES3 = [FOE, NEAR0, NEAR1];
const FOES4 = [FOE, NEAR0, NEAR1, NEAR2];

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The draw every shot shares: the bow at full draw, the point on the nocked arrow. */
const draw = (
  /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {},
  /** @type {Pt[]} */ foes = [FOE],
) =>
  scene({ actors: [ranger(CASTER, FOE, { draw: 1, point: 1, ...o }), ...foes.map((t) => foe(t))] });

/** The bow released, `air` over the scene. */
const loosed = (
  /** @type {string} */ air,
  /** @type {Pt[]} */ foes = [FOE],
  /** @type {Partial<Actor>[]} */ more = [],
  ground = "",
) =>
  scene({
    ground,
    actors: [ranger(CASTER, FOE, { draw: 0 }), ...foes.map((t, i) => foe(t, more[i] ?? {}))],
    air,
  });

/** Board A's land: the strike, and the push at 0.8 for a shot with a damage bonus. */
const landed = (
  /** @type {{ push?: boolean, air?: string, foe?: Partial<Actor>, dmg?: string }} */ o = {},
) =>
  loosed(
    D.strike(FOE, CASTER) + (o.air ?? "") + float(FOE, o.dmg ?? "-31"),
    [FOE],
    [o.foe ?? {}],
    o.push ? D.push(FOE, CASTER, 0.8) : "",
  );

// 0 The arrow itself changes ------------------------------------------------------------
{
  // count: the fan, and the twin
  const c0 = /** @type {Pt} */ ([38, 96]);
  const f0 = /** @type {Pt[]} */ ([
    [150, 40],
    [208, 82],
    [172, 140],
  ]);
  const c1 = /** @type {Pt} */ ([38, 196]);
  const t1 = /** @type {Pt} */ ([228, 196]);
  const count = scene({
    actors: [
      { x: c0[0], y: c0[1], team: C.friend, bar: false, over: D.bow(c0, f0[1] ?? c0, 0) },
      ...f0.map((t) => foe(t, { bar: false })),
      { x: c1[0], y: c1[1], team: C.friend, bar: false, over: D.bow(c1, t1, 0) },
      foe(t1, { bar: false }),
    ],
    air:
      D.fan(c0, f0, 0.5) +
      D.twinShot(D.flightAt(c1, t1, 0.5), dir(c1, t1)) +
      text(96, 170, "one arrow per foe: the fan", 9, C.inkDim) +
      text(96, 212, "two shafts, one arrow: the twin", 9, C.inkDim),
  });

  // speed: four lengths
  const dx = /** @type {Pt} */ ([1, 0]);
  const speeds = [
    [50, "x0.5 Arcing", D.smear([200, 50], dx, { fast: 0.5 }) + D.arrow([200, 50], dx)],
    [95, "x1 the bow's", D.shot([200, 95], dx)],
    [140, "x2 Quick", D.quickShot([200, 140], dx)],
    [185, "x3 Called", D.calledShot([200, 185], dx, [238, 185])],
  ];
  const speed = scene({
    actors: [],
    air: speeds
      .map(([y, label, art]) => String(art) + text(12, Number(y) + 16, String(label), 9, C.inkDim))
      .join(""),
  });

  // path: the lob over the straight line
  const c2 = /** @type {Pt} */ ([40, 176]);
  const t2 = /** @type {Pt} */ ([212, 104]);
  const { line0 } = D.lobAt(c2, t2, 0.5);
  const path = scene({
    actors: [
      { x: c2[0], y: c2[1], team: C.friend, bar: false, over: D.bow(c2, t2, 0) },
      foe(t2, { bar: false }),
    ],
    air:
      D.arcPath(c2, t2) +
      D.arrow(line0, dir(c2, t2), { plain: true, a: 0.9 }) +
      D.lob(c2, t2, 0.5) +
      text(14, 36, "the arc over the sprite's line", 9, C.inkDim),
  });

  // the block: the burst
  const block = loosed(
    D.burst(FOE, CASTER) +
      D.sliver(NEAR0, D.guardOf(FOE, CASTER)) +
      D.sliver(NEAR1, D.guardOf(FOE, CASTER)) +
      float(FOE, "Blocked", FLOAT_INFO) +
      text(14, 36, "blocked: the burst", 9, C.inkDim),
    FOES3,
    [{ stance: true }, {}, {}],
  );

  rows.push({
    name: "The idea: the arrow itself changes. Count, speed, path, and what a block does to it.",
    beats: [count, speed, path, block],
    captions: [
      "Count. Barrage and Volley loose one arrow per foe, each its own projectile with the same skill id: the fan is real arrows, none heavier than the rest (the primary is not on the frame). Dual Shot's two shafts under one smear are the skill's constant.",
      "Speed. Board A's smear is 38 u times the shot's speed: x0.5 for Arcing Shot, the bow's own for most, x2 for Quick Shot with the ghost behind it, x3 for Called Shot with the call ahead of it. The speed is real: it is folded into flightSeconds.",
      "Path. The renderer's sprite flies a straight line (projectiles.ts). Arcing Shot's lob lifts our arrow on a parabola 0.18 of the distance high, from the frame's from, to and t, with a soft shadow on the line where the sprite is. The sprite stays.",
      "The block. A blocked arrow is nothing of ours (board A), except Splinter Shot's: the shaft bursts at the foe's guard, slivers fly, and a sliver stands in each foe in the area that took the splash. It keys on a render-only blocked, or it is cut.",
    ],
  });
}

// 1 Barrage ----------------------------------------------------------------------------
{
  rows.push({
    name: "Barrage (elite, 5e, 0 s, 1 s): one arrow at every foe adjacent to the target, up to six; the Ranger's preparations are removed.",
    beats: [
      draw({ elite: true }, FOES4),
      loosed(D.fan(CASTER, FOES4, 0.5, true), FOES4),
      loosed(
        FOES4.map((t) => D.strike(t, CASTER)).join("") + FOES4.map((t) => float(t, "-22")).join(""),
        FOES4,
        [],
        FOES4.map((t) => D.push(t, CASTER, 0.8)).join(""),
      ),
      loosed(D.strike(FOE, CASTER) + float(FOE, "-22"), [FOE], [], D.push(FOE, CASTER, 0.8)),
    ],
    captions: [
      "The draw over half a bow swing: the elite point on one nocked arrow. Nothing at the draw says how many will fly; the count is in the air. Whether our cast art may draw here is board A's open renderer call.",
      "The flight: one fanned smear per foe, each with the elite gold hairline, each a WireProjectile of its own with the same attackSkillId and launchedAt. No arrow is the primary: the landing entries carry no skill-used, so targeted is false on all.",
      "The land: board A's strike on every foe hit, the push at 0.8 under each for the bonus. Each landing is its own entry (#logShot), so each hit draws on its own. Six at once is the stack row's cost.",
      "A lone foe: one elite arrow, one strike, one push: board A's heavy shot. The preparation shed at the bow (status-removed on the Ranger in the release entry) is cut: the caster is never a hit, and the mark would need casterBounds (#5403).",
    ],
  });
}

// 2 Volley -----------------------------------------------------------------------------
{
  rows.push({
    name: "Volley (5e, 0 s, 2 s): one arrow at every foe adjacent to the target, up to four; the Ranger's preparations are removed.",
    beats: [
      draw({}, FOES3),
      loosed(D.fan(CASTER, FOES3, 0.5), FOES3),
      loosed(
        FOES3.map((t) => D.strike(t, CASTER)).join("") + FOES3.map((t) => float(t, "-18")).join(""),
        FOES3,
        [],
        FOES3.map((t) => D.push(t, CASTER, 0.8)).join(""),
      ),
      loosed(
        D.strike(NEAR0, CASTER) +
          D.strike(NEAR1, CASTER) +
          D.arrow(add(D.guardOf(FOE, CASTER), D_FLIGHT, -u(2)), D_FLIGHT, { plain: true, a: 0.5 }) +
          float(FOE, "Blocked", FLOAT_INFO) +
          float(NEAR0, "-18") +
          float(NEAR1, "-18"),
        FOES3,
        [{ stance: true }, {}, {}],
        D.push(NEAR0, CASTER, 0.8) + D.push(NEAR1, CASTER, 0.8),
      ),
    ],
    captions: [
      "The draw: the plain point on one nocked arrow. Barrage's draw without the gold.",
      "The flight: a fanned smear per foe, no gold. Beside Barrage the fan is smaller and plain; beside a Power Shot the frayed tail says this arrow is one of a spread.",
      "The land: a strike and a push at 0.8 on each foe hit. Each arrow lands in its own entry and may land at a different moment: the fan does not land as one.",
      "One of the three blocked by a stance: attack-blocked floats the word, the sprite stops at the ring and fades in 0.12 s, and nothing of ours draws there. The other two strike as before. The preparation shed is cut, as Barrage's.",
    ],
  });
}

// 3 Splinter Shot ----------------------------------------------------------------------
{
  const g = D.guardOf(FOE, CASTER);
  rows.push({
    name: "Splinter Shot (10e, 0 s, 5 s): +3..13; if it is blocked, 5..53 typeless damage to the target and to foes in the area.",
    beats: [
      draw({}, FOES3),
      loosed(D.shot(mid(), D_FLIGHT), FOES3),
      loosed(D.strike(FOE, CASTER) + float(FOE, "-25"), FOES3, [], D.push(FOE, CASTER, 0.8)),
      loosed(
        D.burst(FOE, CASTER) +
          D.sliver(NEAR0, g) +
          D.sliver(NEAR1, g) +
          float(FOE, "Blocked", FLOAT_INFO) +
          float(NEAR0, "-30") +
          float(NEAR1, "-30"),
        FOES3,
        [{ stance: true }, {}, {}],
      ),
    ],
    captions: [
      "The draw: board A's point. Nothing says what the arrow will do if it is turned.",
      "The flight: board A's plain shot at the bow's speed. In the air it is any skill arrow; the skill shows only when it is blocked.",
      "Not blocked: board A's strike and the push at 0.8 for the bonus. The splinter never fires, and nothing says it could have.",
      "Blocked: the burst at the guard, the snapped rear flung back, slivers in a fan, no shaft standing and no gold. A sliver stands in each foe in the area that took the splash (a hit with damage). The target's own damage is the onBlocked packet.",
    ],
  });
}

// 4 Arcing Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Arcing Shot (5e, 0 s, 3 s): unblockable, flies at half speed, +10..30.",
    beats: [
      draw(),
      loosed(
        D.arrow(D.lobAt(CASTER, FOE, 0.5).line0, D_FLIGHT, { plain: true, a: 0.9 }) +
          D.lob(CASTER, FOE, 0.5),
      ),
      landed({ push: true, dmg: "-36" }),
      loosed(
        D.arrow(D.lobAt(CASTER, FOE, 0.82).line0, D_FLIGHT, { plain: true, a: 0.9 }) +
          D.lob(CASTER, FOE, 0.82),
        [FOE],
        [{ stance: true }],
      ),
    ],
    captions: [
      "The draw: board A's point. The arc is not drawn until the arrow leaves.",
      "The flight at half speed, 1.2 s over a longbow's full range: the lob. Our arrow lifted on the arc from the frame's from, to and t, with the short x0.5 smear along the tangent, a soft shadow on the straight line where the sprite flies.",
      "The land: the lob comes down into board A's strike at the chest, the push at 0.8 for the bonus. The land is board A's; the arc was the whole tell.",
      "Coming down at a foe in a stance: unblockable, so the block never happens and the strike plays through the ring from real events, with no tell of ours (board A's rule). Late in the flight the arrow is low and steep, the smear short.",
    ],
  });
}

// 5 Crossfire --------------------------------------------------------------------------
{
  const ally = /** @type {Pt} */ ([236, 130]);
  rows.push({
    name: "Crossfire (5e, 0 s, 4 s): +5..17; unblockable while the target is near an ally of the Ranger.",
    beats: [
      draw(),
      loosed(D.crossShot(mid(), D_FLIGHT)),
      landed({ push: true, dmg: "-25" }),
      scene({
        actors: [
          ranger(CASTER, FOE, { draw: 0 }),
          foe(FOE, { stance: true }),
          { x: ally[0], y: ally[1], team: C.friend, health: 0.7 },
        ],
        air:
          D.arrow(add(D.guardOf(FOE, CASTER), D_FLIGHT, -u(2)), D_FLIGHT, { plain: true, a: 0.5 }) +
          float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "The draw: board A's point.",
      "The flight: the cross, a second short streak crossing the smear behind the head. It names the skill and says nothing about the ally: whether the condition holds is not on the frame (unblockableNow is the server's).",
      "The land: board A's strike and the push at 0.8. When the ally was near, the block never happened, and the strike plays through a stance ring with no tell of ours.",
      "No ally near, and the foe in a stance: blocked. The word, the sprite stopped and fading, nothing of ours. The ally shown here is the one case the frame does not know; the look is the same with or without.",
    ],
  });
}

// 6 Precision Shot ---------------------------------------------------------------------
{
  rows.push({
    name: "Precision Shot (10e, 1 s, 6 s): +3..9; unblockable; easily interrupted.",
    beats: [
      draw({ cast: 0.5, point: 0 }),
      loosed(D.shot(mid(), D_FLIGHT)),
      loosed(
        D.bullseye(FOE, CASTER) + D.strike(FOE, CASTER) + float(FOE, "-26"),
        [FOE],
        [{ stance: true }],
        D.push(FOE, CASTER, 0.8),
      ),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0.4 }), foe(FOE)],
        air: float(CASTER, "Interrupted", FLOAT_INFO),
      }),
    ],
    captions: [
      "The draw over 1 s, the longest on the board: the renderer's bow pose under the cast bar, nothing of ours. castGlow is silent for an attack skill, so the draw is cut, as board A cut it; a 1 s bow pose is a renderer card.",
      "The flight: board A's plain shot at the bow's speed. The precision is at the land.",
      "The land: the bullseye, two thin rings round the entry under board A's strike, the push at 0.8 for the bonus. Unblockable: through a stance ring from real events, no tell. The rings stay inside r+5.",
      "Easily interrupted, and cut: the draw is stopped by the foe's hit, the bow eases, and the word floats over the Ranger from the foe's own message. Nothing of ours plays, as a cut cast never does.",
    ],
  });
}

// 7 Dual Shot --------------------------------------------------------------------------
{
  rows.push({
    name: "Dual Shot (10e, 0 s, 10 s, no attribute): one arrow, two blows at 0.75 weapon damage.",
    beats: [
      draw(),
      loosed(D.twinShot(mid(), D_FLIGHT)),
      loosed(D.twinStrike(FOE, CASTER) + float(FOE, "-17 -17")),
      loosed(
        D.strike(FOE, CASTER) + float(FOE, "Blocked -17", FLOAT_INFO),
        [FOE],
        [{ stance: true }],
      ),
    ],
    captions: [
      "The draw: board A's point on one nocked arrow. The sprite is one arrow too; the twin is ours.",
      "The flight: the twin, two shafts side by side under one smear. Two is the skill's own constant, so the flight may say it. No push on this board's no-attribute shots: they have no bonus.",
      "Both blows land: the twin strike, two shafts standing at two points, board A's star and sparks once. It keys on damage counting two, never on the 0.75.",
      "One blow blocked or missed (damage counts one): board A's strike, one shaft standing, and the renderer's word for the other. Both blocked: no hit, nothing of ours, the sprite fades at the guard.",
    ],
  });
}

// 8 Forked Arrow -----------------------------------------------------------------------
{
  rows.push({
    name: "Forked Arrow (10e, 0 s, 5 s, no attribute): two blows, one while the Ranger is enchanted or hexed.",
    beats: [
      draw(),
      loosed(D.forkedShot(mid(), D_FLIGHT)),
      loosed(D.forkStrike(FOE, CASTER) + float(FOE, "-23 -23")),
      landed({ dmg: "-23" }),
    ],
    captions: [
      "The draw: board A's point on a clean Ranger, so two blows will fly; an enchantment or hex ring on the Ranger would make it one. The rings are the renderer's and our art reads none of them.",
      "The flight: the forked tail, one shaft and the smear split in a V behind it. It names the skill and promises no count: the count is read at release (strikeCount) and the wire does not carry it (architect's decision: no new field).",
      "Both blows land (damage counts two): the fork, two shafts standing from one entry in a V. This is the one place the count shows, from a real field.",
      "One blow (the Ranger enchanted or hexed at the release, or one blow blocked): board A's strike and one shaft. The flight looked the same; the land tells.",
    ],
  });
}

// 9 Called Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Called Shot (5e, 0 s, 3 s, no attribute): unblockable, flies three times as fast.",
    beats: [
      draw(),
      loosed(D.calledShot(mid(0.35), D_FLIGHT, D.chest(FOE, CASTER))),
      landed({ dmg: "-21" }),
      loosed(D.calledShot(mid(0.5), D_FLIGHT, D.chest(FOE, CASTER)), [FOE], [{ stance: true }]),
    ],
    captions: [
      "The draw: board A's point.",
      "The flight at x3, 0.2 s over a longbow's range: board A's longest smear, Focused Shot's length, with the call ahead of it: a hairline from the head to the frame's to and a ring at the mark. Focused Shot has the length and no call.",
      "The land: board A's strike, no push (no bonus). The call is gone with the arrow; the ring at the mark was where the strike now is.",
      "At a foe in a stance: unblockable, the call runs through the ring to the mark, and the strike plays through from real events. The call is the skill's constant, not a tell of the condition: it is drawn on every Called Shot.",
    ],
  });
}

// 10 Quick Shot ------------------------------------------------------------------------
{
  const ys = [60, 118, 176];
  const [y0, y1, y2] = /** @type {[number, number, number]} */ (ys);
  const dx = /** @type {Pt} */ ([1, 0]);
  const three = scene({
    actors: [],
    air:
      D.shot([206, y0], dx, { fast: 1.5, needle: true }) +
      text(12, y0 + 16, "Needling x1.5, the needle", 9, C.inkDim) +
      D.quickShot([206, y1], dx) +
      text(12, y1 + 16, "Quick x2, the ghost, gold", 9, C.inkDim) +
      D.shot([206, y2], dx, { fast: 3 }) +
      text(12, y2 + 16, "Focused x3, no call", 9, C.inkDim),
  });
  rows.push({
    name: "Quick Shot (elite, 5e, 1/2 s, 1 s, no attribute): flies twice as fast.",
    beats: [
      draw({ elite: true, cast: 0.5 }),
      loosed(D.quickShot(mid(0.45), D_FLIGHT)),
      landed({ dmg: "-21" }),
      three,
    ],
    captions: [
      "The draw over 1/2 s: the elite point, the cast bar over the Ranger. The quickness is the recharge and the flight; the draw is a plain half second.",
      "The flight at x2: board A's smear at that length with the elite gold hairline, and the ghost, a fainter arrow a head behind the real one, loosed too fast for the eye.",
      "The land: board A's strike, no push. Elites keep the rim on the point and the smear and nothing else, as board A's.",
      "Beside board A's fast shots: Needling Shot's needle at x1.5, Quick Shot's ghost and gold at x2, Focused Shot's long plain smear at x3. The lengths are close at x2 and x3; the ghost and the gold tell Quick apart, the call tells Called from Focused.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the draw", "the flight", "the land", "the payoff, or the other case"];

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

/** The kit on a floor: a fanned shot, the twin, the lob, the burst with a sliver. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([30, 100]),
    t1 = /** @type {Pt} */ ([110, 54]);
  const c2 = /** @type {Pt} */ ([138, 100]),
    t2 = /** @type {Pt} */ ([222, 54]);
  const c3 = /** @type {Pt} */ ([30, 204]),
    t3 = /** @type {Pt} */ ([118, 150]);
  const c4 = /** @type {Pt} */ ([138, 204]),
    t4 = /** @type {Pt} */ ([206, 160]);
  const n4 = /** @type {Pt} */ ([236, 196]);
  return scene({
    actors: [
      { x: c1[0], y: c1[1], team: C.friend, bar: false, over: D.bow(c1, t1, 0) },
      foe(t1, { bar: false }),
      { x: c2[0], y: c2[1], team: C.friend, bar: false, over: D.bow(c2, t2, 0) },
      foe(t2, { bar: false }),
      { x: c3[0], y: c3[1], team: C.friend, bar: false, over: D.bow(c3, t3, 0) },
      foe(t3, { bar: false }),
      { x: c4[0], y: c4[1], team: C.friend, bar: false, over: D.bow(c4, t4, 0) },
      foe(t4, { bar: false, stance: true }),
      foe(n4, { bar: false }),
    ],
    air:
      D.fannedShot(D.flightAt(c1, t1, 0.55), dir(c1, t1)) +
      D.twinShot(D.flightAt(c2, t2, 0.55), dir(c2, t2)) +
      D.lob(c3, t3, 0.5) +
      D.burst(t4, c4) +
      D.sliver(n4, D.guardOf(t4, c4)),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a fanned shot, the twin, the lob, the burst with a sliver) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the risk, as for every steel mark. The tines and the call lean on their iron hairlines; the lob's shadow is the one mark that gains here. The slivers keep the iron under their edge.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the steel faces share the sand's value, so every tine, sliver and ghost holds on its iron. The twin's two shafts read by their dark outlines.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the lit spines carry the smears. The burst's spark is bright, the slivers read as steel flecks, and the vanes keep their dark fletch outline.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The fan's tines and the ghost read from across the arena; the shadow under the lob is the one mark that nearly goes, and the lifted arrow carries the read alone.`,
      HALL,
    ],
  ],
);

{
  // Apart from each other, at game zoom: the seven arrows in the air.
  const dx = /** @type {Pt} */ ([1, 0]);
  const air7 = [
    ["plain skill shot (board A)", D1.shot([150, 24], dx)],
    ["fanned (Barrage, Volley)", D1.fannedShot([150, 52], dx)],
    ["twin (Dual Shot)", D1.twinShot([150, 80], dx)],
    ["forked tail (Forked Arrow)", D1.forkedShot([150, 108], dx)],
    ["cross (Crossfire)", D1.crossShot([150, 136], dx)],
    ["ghost x2 (Quick Shot)", D1.quickShot([150, 164], dx)],
    ["call x3 (Called Shot)", D1.calledShot([150, 192], dx, [232, 192])],
  ];
  const apart = scene({
    Z: 1,
    actors: [],
    air: air7
      .map(
        ([label, art], i) => String(art) + text(10, 24 + i * 28 + 14, String(label), 8, C.inkDim),
      )
      .join(""),
  });

  // The 8v8 stack at game zoom: one Barrage of six smears in the air.
  const fr = /** @type {Pt[]} */ ([
    [26, 120],
    [40, 160],
    [30, 80],
    [56, 196],
    [62, 44],
    [70, 140],
    [48, 110],
    [84, 184],
  ]);
  const en = /** @type {Pt[]} */ ([
    [196, 70],
    [214, 96],
    [182, 110],
    [228, 128],
    [200, 140],
    [220, 60],
    [238, 180],
    [174, 186],
  ]);
  const archer = /** @type {Pt} */ ([70, 140]);
  const six = en.slice(0, 6);
  const crowd = scene({
    Z: 1,
    actors: [
      ...fr.map((p) =>
        p === archer
          ? { x: p[0], y: p[1], team: C.friend, over: D1.bow(p, en[1] ?? p, 0) }
          : { x: p[0], y: p[1], team: C.friend },
      ),
      ...en.map((t, i) => foe(t, { stance: i === 3, enchanted: i === 5 })),
    ],
    air:
      D1.fan(archer, six, 0.55, true) +
      D1.strike(en[7] ?? archer, fr[3] ?? archer) +
      text(90, 212, "six fanned smears, one release", 8, C.inkDim),
  });

  // The land stack: the twin strike in a stance, enchanted, hexed, with the bullseye's reach shown.
  const t = /** @type {Pt} */ ([140, 110]);
  const c = /** @type {Pt} */ ([30, 190]);
  const stack = scene({
    ground: D.push(t, c, 0.8),
    actors: [
      ranger(c, t, { draw: 0, bar: false }),
      foe(t, { stance: true, enchanted: true, hexed: true, health: 0.6 }),
    ],
    air:
      D.bullseye(t, c) +
      D.twinStrike(t, c) +
      text(14, 16, "the rings and the halo are the renderer's", 9, C.inkDim),
  });

  // Reduced motion: three stills held.
  const p0 = /** @type {[Pt, Pt]} */ ([
    [26, 150],
    [80, 100],
  ]);
  const p1 = /** @type {[Pt, Pt]} */ ([
    [106, 150],
    [160, 100],
  ]);
  const p2 = /** @type {[Pt, Pt]} */ ([
    [186, 150],
    [240, 100],
  ]);
  const stills = scene({
    actors: [
      { x: p0[0][0], y: p0[0][1], team: C.friend, bar: false, over: D.bow(p0[0], p0[1], 0) },
      { x: p1[0][0], y: p1[0][1], team: C.friend, bar: false, over: D.bow(p1[0], p1[1], 0) },
      { x: p2[0][0], y: p2[0][1], team: C.friend, bar: false, over: D.bow(p2[0], p2[1], 0) },
      foe(p0[1], { bar: false }),
      foe(p1[1], { bar: false }),
      foe(p2[1], { bar: false }),
    ],
    air:
      D.lob(p0[0], p0[1], 0.5) +
      D.quickShot(D.flightAt(p1[0], p1[1], 0.5), dir(p1[0], p1[1])) +
      D.calledShot(D.flightAt(p2[0], p2[1], 0.4), dir(p2[0], p2[1]), D.chest(p2[1], p2[0])) +
      text(14, 200, "lob", 9, C.inkDim) +
      text(94, 200, "ghost", 9, C.inkDim) +
      text(174, 200, "call", 9, C.inkDim),
  });

  extraRow(rows.length + 1, "Reads apart, the 8v8 stack, the land stack, and reduced motion", [
    [
      apart,
      "At 1 px/unit, the seven arrows in the air: board A's plain skill shot, the fanned tail, the twin, the forked tail, the cross, the ghost at x2, the call at x3. Each differs from the plain shot in one place: the tail, the shaft, the head or ahead of it.",
      STUDY,
    ],
    [
      crowd,
      "The 8v8 at 1 px/unit: a Barrage in the air, six fanned smears from one bow, beside a plain strike. The cost is six smears of about a dozen strokes each for 0.6 s, under the projectile cap of 256 by two orders. The fan reads as one fan.",
      STUDY,
    ],
    [
      stack,
      "A foe twin-struck in a stance, enchanted, hexed, with the push under it and the bullseye's rings for reach: the rings stay inside r+5, the shafts stand through the brass ring as board A's do. Nothing reaches r+8: the bar and the halo stay clear.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel of ours. The lob is a still at mid-arc with its shadow; the ghost and the call are stills already. The smear follows the sprite in every case, as board A's. Nothing shakes the camera or the body.",
      STUDY,
    ],
  ]);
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
    "#5273 Ranger slice, Marksmanship board C: the volleys and flights. The arrow itself changes",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row and the 8v8 at 1 px/unit. Numbers: catalog/ranger.ts at rank 12. Floats, rings, the sprite, the gold star: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (spines, the call, slivers) · steel ${STEEL.steel} (smears, tines, the cross) · iron ${STEEL.iron} (outlines) · fletch ${ARROW.fletch} (vanes) · spark ${STEEL.spark} (the break)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.eliteGold} the elite hairline on the smear (Barrage, Quick Shot) · ${STEEL.gold} the renderer's attack star, kept · shadow ${STEEL.ironDark} at 0.4 under the lob`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · smear 38 u x speed · tines 5.5 u · twin 2.1 u off the line · fork 13 deg · lob 0.18 of the distance high · slivers 7-12 u · bullseye 4.5, 7.5 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-volleys-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
