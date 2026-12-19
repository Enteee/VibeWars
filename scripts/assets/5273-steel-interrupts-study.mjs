// The Steel interrupts study board: Ranger slice of #5273, Marksmanship board
// B, the eight interrupting shots: Broad Head Arrow, Punishing Shot, Savage
// Shot, Concussion Shot, Disrupting Shot, Disrupting Accuracy, Distracting
// Shot and Magebane Shot. It extends board A's family language (#5464, the
// point, the smear, the strike, the push and the handovers) with the one beat
// board A cut: the interrupt, THE PIN, keyed on `interrupted` alone. Row 0
// is the beat, then a row of four per skill (the draw, the flight, the land
// on a foe whose cast or swing it cut, and the other case), then the floors,
// and the reads-apart row with the stack, a 4v4 at game zoom and the
// reduced-motion stills. The shapes live in `steel-interrupt-vocab.mjs`;
// `node scripts/assets/5273-steel-interrupts-study.mjs` writes
// docs/art/5273-steel-interrupts-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12 (atTwelve):
//   broad-head-arrow    E 10e 0s   10s  dazed 17 s on every hit (cuts a spell as it lands)
//   punishing-shot      E 10e 1/2s  5s  +18, interrupts
//   savage-shot           10e 1/2s  5s  interrupts; +25 if the foe was casting a spell
//   concussion-shot       25e 1/2s  5s  no weapon damage, 13; interrupts a spell, then dazed 17 s
//   disrupting-shot       10e 1/2s 15s  interrupts; if it did, 34 piercing damage
//   disrupting-accuracy    5e 2s   12s  preparation 36 s: a bow critical interrupts
//   distracting-shot       5e 1/2s 10s  no weapon damage, 13 (Expertise); interrupts, the cut skill disabled 20 s
//   magebane-shot       E 10e 1/2s  5s  unblockable, no attribute; interrupts, a cut spell disabled 10 s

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
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelInterruptVocab(S);
const D1 = steelInterruptVocab(1); // game zoom
const { BODY, STEEL, ARROW, SNAP, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = D;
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
  const V = steelInterruptVocab(Z);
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

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The draw and the flight every shot on this board shares; the foe is casting through both. */
const baseline = {
  draw: (/** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}, foeCast = 0.4) =>
    scene({
      actors: [
        ranger(CASTER, FOE, { draw: 1, point: 1, cast: 0.5, ...o }),
        foe(FOE, { cast: foeCast }),
      ],
    }),
  flight: (/** @type {{ elite?: boolean }} */ o = {}, foeCast = 0.6) =>
    scene({
      actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { cast: foeCast })],
      air: D.shot(mid(), D_FLIGHT, o),
    }),
};

/** The land on a foe whose cast the arrow cut: its cast bar gone, the pin, and `more` on top. */
const pinned = (/** @type {{ ground?: string, air?: string, foe?: Partial<Actor> }} */ o = {}) =>
  scene({
    ground: o.ground,
    actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, o.foe)],
    air: D.pin(FOE, CASTER) + (o.air ?? "") + float(FOE, "Interrupted", FLOAT_INFO),
  });

/** The land on a foe that was not casting: board A's plain strike, `more` on top. */
const plain = (/** @type {{ ground?: string, air?: string, foe?: Partial<Actor> }} */ o = {}) =>
  scene({
    ground: o.ground,
    actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, o.foe)],
    air: D.strike(FOE, CASTER) + (o.air ?? ""),
  });

// 0 The interrupt -------------------------------------------------------------------
{
  const c0 = /** @type {Pt} */ ([30, 170]);
  const t0 = /** @type {Pt} */ ([110, 96]);
  const c1 = /** @type {Pt} */ ([130, 196]);
  const t1 = /** @type {Pt} */ ([208, 120]);
  // a foe not casting, and one casting: the same arrow, two lands
  const two = scene({
    actors: [
      ranger(c0, t0, { draw: 0, bar: false }),
      foe(t0, { bar: false }),
      ranger(c1, t1, { draw: 0, bar: false }),
      foe(t1, { bar: false }),
    ],
    air:
      D.strike(t0, c0) +
      D.pin(t1, c1) +
      text(14, 36, "not casting: board A's strike", 9, C.inkDim) +
      text(130, 66, "casting: THE PIN", 9, C.ink),
  });
  // the pin on a cast
  const cast = scene({
    actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
    air:
      D.pin(FOE, CASTER) +
      float(FOE, "Interrupted", FLOAT_INFO) +
      text(14, 36, "a spell cut: the cast bar gone", 9, C.inkDim),
  });
  // the pin on a swing
  const swing = scene({
    actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
    air:
      D.foeSwing(FOE, CASTER, 0.45) +
      D.pin(FOE, CASTER) +
      text(14, 36, "a swing cut: the same pin", 9, C.inkDim),
  });
  // the parry, the pin, the snap
  const ts = /** @type {Pt[]} */ ([
    [46, 110],
    [126, 110],
    [206, 110],
  ]);
  const cs = ts.map((t) => /** @type {Pt} */ ([t[0] - 52, t[1] + 70]));
  const [tp, tn, ta] = ts;
  const [cp, cn, ca] = cs;
  const three =
    tp && tn && ta && cp && cn && ca
      ? scene({
          actors: ts.map((t) => foe(t, { bar: false })),
          air:
            D.parry(tp, cp) +
            D.pin(tn, cn, { noStar: true }) +
            D.snap(ta, ca) +
            text(18, 190, "Warrior: parry", 9, C.ink) +
            text(104, 190, "Ranger: pin", 9, C.ink) +
            text(176, 190, "Mesmer: snap", 9, C.ink),
        })
      : "";
  rows.push({
    name: "The interrupt: THE PIN, board A's strike moved to the hand. Only on `interrupted`; an arrow that cut nothing is board A's strike",
    beats: [two, cast, swing, three],
    captions: [
      "The same skill arrow on two foes. Not casting: the interrupt finds nothing (interrupt-missed, no hit of its own) and the land is board A's strike at the chest. Casting: THE PIN, the strike moved to the near hand. The hit's `interrupted` is the only key.",
      "THE PIN: the shaft through the near hand, the hand that casts, the parry's six-point spark at the entry and two steel ticks behind it where the hand was thrown back. The renderer's gold star stays at the chest, its cast bar goes and it floats the word.",
      "A swing cut short is the same pin: `interrupted` and `attack-interrupted` both fold into the one boolean (combat-feedback.ts), and the cut skill's id is not on the hit. The renderer's swing stops; nothing of ours says which kind was cut.",
      "Steel interrupts at the hand: the Warrior's parry is two blades crossing there, the pin is the parry at a distance. Arcane's snap sits at the hand too (the renderer's): lilac glass, a pink cross, no steel. Shape and colour tell them apart.",
    ],
  });
}

// 1 Broad Head Arrow -------------------------------------------------------------------
{
  rows.push({
    name: "Broad Head Arrow (elite, 10e, 0 s, 10 s): the foe is Dazed 17 s on every hit. Dazed cuts a spell as it lands.",
    beats: [
      baseline.draw({ elite: true }),
      baseline.flight({ elite: true }),
      pinned({ air: D.daze(FOE, CASTER) }),
      plain({ air: D.daze(FOE, CASTER, D.chest(FOE, CASTER)) }),
    ],
    captions: [
      "The draw: the elite point, rimmed gold, through half a longbow swing. Broad Head has no interrupt effect of its own and no bonus: the arrow is a daze.",
      "The flight: the elite smear. The foe's cast bar is still running; nothing of ours reads it, and aiming at a caster ('intent') is out of scope.",
      "On a spellcaster: applying Dazed cuts the spell (#546), which logs `interrupted` in the same shot entry. The pin, and THE DAZE: three dazed stars thrown from the hand to the head over 400 ms, then the renderer's Dazed sparks alone. No push: no bonus.",
      "On a foe not casting a spell (a swing, or nothing): Dazed interrupts spells only, so no `interrupted`. Board A's strike, and the daze leaving from the chest. Dazed in `applied` is the key for the stars, every hit.",
    ],
  });
}

// 2 Punishing Shot ---------------------------------------------------------------------
{
  rows.push({
    name: "Punishing Shot (elite, 10e, 1/2 s, 5 s): +18 and interrupts. The pin with board A's heavy push.",
    beats: [
      baseline.draw({ elite: true, cast: 0.6 }),
      baseline.flight({ elite: true }),
      pinned({ ground: D.push(FOE, CASTER, 1), air: float(FOE, "-18") }),
      plain({ ground: D.push(FOE, CASTER, 1) }),
    ],
    captions: [
      "The draw over 1/2 s: the elite point. A half-second activation is the bow's own wind-up for an attack skill (attackHitSeconds); the client sees castingSkillId, and whether our cast art may draw there is board A's open renderer call.",
      "The flight: the elite smear at the bow's speed. No speed of its own; the smear is board A's plain length.",
      "Cut: the pin and the push at 1 behind the foe for the bonus, which is always on, interrupt or not. The push keys on `damage` on the hit, as board A's; the pin on `interrupted`. They sit in two places, the floor and the hand, and stack without touching.",
      "Not casting: the interrupt finds nothing (interrupt-missed). Board A's strike and the push at 1: a Power Shot that came early. This is the other case for every interrupting row below.",
    ],
  });
}

// 3 Savage Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Savage Shot (10e, 1/2 s, 5 s): interrupts; +25 if the foe was casting a spell. The plain pin.",
    beats: [
      baseline.draw({ cast: 0.6 }),
      baseline.flight(),
      pinned(),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air:
          D.foeSwing(FOE, CASTER, 0.45) +
          D.pin(FOE, CASTER) +
          float(FOE, "Interrupted", FLOAT_INFO),
      }),
    ],
    captions: [
      "The draw over 1/2 s, the plain point. Savage Shot is the board's baseline: an interrupt and nothing else the client can see.",
      "The flight: the plain smear. Board A's twelve and this one are the same arrow in the air; the bar says which.",
      "A spell cut: the pin, and no push. The +25 is a conditional bonus folded into the arrow's one damage event (weapon-attack.ts), so `damage` counts one either way and nothing says it fired. Cut; the float carries the number.",
      "A swing cut: the same pin, by the same boolean. The spell bonus did not apply, and the two cases look alike, honestly: the frame cannot tell a cut spell from a cut swing.",
    ],
  });
}

// 4 Concussion Shot --------------------------------------------------------------------
{
  rows.push({
    name: "Concussion Shot (25e, 1/2 s, 5 s): 13, no weapon damage; interrupts a spell, and if it did, Dazed 17 s.",
    beats: [
      baseline.draw({ cast: 0.6 }),
      baseline.flight(),
      pinned({ air: D.daze(FOE, CASTER) }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.foeSwing(FOE, CASTER, 1) + D.strike(FOE, CASTER, { k: 0.85 }),
      }),
    ],
    captions: [
      "The draw over 1/2 s, the plain point. The 25 Energy is the bar's.",
      "The flight: the plain smear. The arrow carries no weapon damage, which the frame does not know: the strike is the same size, and the float says 13.",
      "A spell cut: the pin and the daze from the hand, Broad Head's land on a caster. Dazed is applied only if a spell was cut, so `interrupted` and dazed in `applied` come together. On a foe already Dazed the arrow's own hit cuts the spell first (#817): the same land.",
      "A swing, or nothing to cut: it interrupts spells only, so no `interrupted` and no daze. A smaller strike (0.85), as board A's Needling Shot: the arrow had no weapon roll. No push.",
    ],
  });
}

// 5 Disrupting Shot --------------------------------------------------------------------
{
  rows.push({
    name: "Disrupting Shot (10e, 1/2 s, 15 s): interrupts; if it did, 34 piercing damage. The pin and THE SECOND BITE.",
    beats: [
      baseline.draw({ cast: 0.6 }),
      baseline.flight(),
      pinned({ air: D.secondBite(FOE, CASTER) + float(add(FOE, [0, -1], 14), "-34") }),
      plain(),
    ],
    captions: [
      "The draw over 1/2 s, the plain point. The 15 s recharge is the bar's.",
      "The flight: the plain smear. Nothing in the air says it will cut; its payoff is all on the land.",
      "Cut: the pin and THE SECOND BITE, a steel star and two sparks out the far side. The bonus is its own damage event, so the hit's `damage` counts two (a count, never the 34). It comes only after a cut, cast or swing; no shaft, it is not a second arrow.",
      "Not casting: interrupt-missed, `damage` counts one, board A's strike alone. No push: the arrow has no bonus of its own.",
    ],
  });
}

// 6 Disrupting Accuracy ----------------------------------------------------------------
{
  const plainArrow = (/** @type {number} */ k) =>
    D.arrow(D.flightAt(CASTER, FOE, k), D_FLIGHT, { plain: true });
  rows.push({
    name: "Disrupting Accuracy (5e, 2 s, 12 s): a preparation, 36 s on the Ranger; a bow critical interrupts.",
    beats: [
      scene({
        actors: [
          ranger(CASTER, FOE, { draw: 0, cast: 0.7, over: D.readied(CASTER, FOE, 0.7) }),
          foe(FOE),
        ],
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { cast: 0.6 })],
        air: plainArrow(0.55),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air:
          D.pin(FOE, CASTER, { noStar: true }) +
          float(FOE, "Interrupted", FLOAT_INFO) +
          float(add(FOE, [0, -1], 14), "-12!"),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air:
          plainArrow(0.97) +
          float(FOE, "-12!") +
          text(14, 204, "a critical, nothing cut", 9, C.inkDim),
      }),
    ],
    captions: [
      "THE READIED SPARK, the cast: a six-point steel spark at the empty bow hand, green at its heart, growing over the 2 s. A self cast, no attack, so the renderer's halo plays beside it. Worn 36 s, it is the status icon alone: nothing of ours loops.",
      "The trigger rides a plain bow shot: no skill on the arrow, so no point, no smear, no vanes, only the renderer's sprite. Board A's family language belongs to the attack skills, and this arrow is not one.",
      "A critical on a caster: the rider logs its own entry under ranger.disrupting-accuracy, the archer as caster, `interrupted` on the foe, no projectile. The pin without the gold star: that entry has no damage; the arrow's own has it.",
      "A critical on a foe not casting: interrupt-missed, nothing of ours. The critical is `critical` on the arrow's damage event only; no hit field carries it, and the renderer's float is the only read. A non-critical hit fires nothing at all.",
    ],
  });
}

// 7 Distracting Shot -------------------------------------------------------------------
{
  rows.push({
    name: "Distracting Shot (5e, 1/2 s, 10 s, Expertise): 13, no weapon damage; interrupts, the cut skill disabled 20 s.",
    beats: [
      baseline.draw({ cast: 0.6 }),
      baseline.flight(),
      pinned({ air: D.pane(FOE) }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.pane(FOE) + text(14, 204, "after the pin: the lock layer's pane", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw over 1/2 s, the plain point. Expertise in the catalog, here because the interrupt is one look across the eight.",
      "The flight: the plain smear. Savage Shot's twin in the air.",
      "Cut: the pin, and the lock layer's pane at the hand slot on the body's left, from the `skill-disabled` the cut sends on the foe (skill-locks.ts, #5373). Every viewer sees it. The pane is the renderer's; the board draws nothing new for the disable.",
      "After the pin's half second, the pane stays its 20 s. The lock layer also freezes Arcane's pink snap in the pane when the same message interrupted: a Mesmer look on a Ranger's disable. The renderer's call; the doc asks for it plain for Steel.",
    ],
  });
}

// 8 Magebane Shot ----------------------------------------------------------------------
{
  rows.push({
    name: "Magebane Shot (elite, 10e, 1/2 s, 5 s, no attribute): unblockable; interrupts, a cut spell disabled 10 s.",
    beats: [
      baseline.draw({ elite: true, cast: 0.6 }),
      baseline.flight({ elite: true }),
      pinned({ foe: { stance: true }, air: D.pane(FOE) }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { stance: true })],
        air:
          D.foeSwing(FOE, CASTER, 0.45) +
          D.pin(FOE, CASTER) +
          float(FOE, "Interrupted", FLOAT_INFO),
      }),
    ],
    captions: [
      "The draw over 1/2 s: the elite point. No attribute, so nothing scales; the look does not either.",
      "The flight: the elite smear, Punishing Shot's in the air.",
      "A spell cut, through a stance: unblockable, so the pin plays through the renderer's ring with no tell of ours (board A's rule). The spell's disable is the lock layer's pane; nothing new.",
      "A swing cut: the pin, no pane. The disable comes only on a spell (ranger.ts), and the lock layer draws only what was sent. That is the one difference the frame shows, and it is the renderer's.",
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
const HEADS = ["the draw", "the flight", "the land: a cast cut", "the other case"];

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

/** The kit on a floor: a pin, a pin with the daze, the second bite, a shot in flight. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([30, 100]),
    t1 = /** @type {Pt} */ ([96, 62]);
  const c2 = /** @type {Pt} */ ([138, 100]),
    t2 = /** @type {Pt} */ ([206, 62]);
  const c3 = /** @type {Pt} */ ([30, 198]),
    t3 = /** @type {Pt} */ ([96, 160]);
  const c4 = /** @type {Pt} */ ([138, 198]),
    t4 = /** @type {Pt} */ ([236, 150]);
  return scene({
    actors: [
      { x: c1[0], y: c1[1], team: C.friend, bar: false, over: D.bow(c1, t1, 0) },
      foe(t1, { bar: false }),
      { x: c2[0], y: c2[1], team: C.friend, bar: false, over: D.bow(c2, t2, 0) },
      foe(t2, { bar: false }),
      { x: c3[0], y: c3[1], team: C.friend, bar: false, over: D.bow(c3, t3, 0) },
      foe(t3, { bar: false }),
      {
        x: c4[0],
        y: c4[1],
        team: C.friend,
        bar: false,
        over: D.bow(c4, t4, 1) + D.point(c4, t4, 1, 1),
      },
    ],
    air:
      D.pin(t1, c1) +
      D.pin(t2, c2) +
      D.daze(t2, c2) +
      D.pin(t3, c3) +
      D.secondBite(t3, c3) +
      D.shot(D.flightAt(c4, t4, 0.6), dir(c4, t4)),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a pin, a pin with the daze, the second bite, a shot in flight) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the risk, as for every steel mark. The spark is the palest thing on the board and leans on the iron dot at its heart and the shaft's iron outline; the ticks keep their iron hairline. The daze stars are near the stone and lean on the cue.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the spark and the ticks hold on their iron. The second bite's iron rim is what keeps it off the sand; its steel face is the sand's value.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the spark is at its brightest. The vanes standing in the hand keep their dark fletch outline against the grass, as board A's do in the chest.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The pin's spark reads as a flash at the hand from across the arena, and the daze stars carry their warm white on their own.`,
      HALL,
    ],
  ],
);

{
  // Apart from: at game zoom, the board A strike, the pin, the parry, the snap.
  const foes = /** @type {Pt[]} */ ([
    [40, 96],
    [100, 96],
    [160, 96],
    [220, 96],
  ]);
  const from = foes.map((t) => /** @type {Pt} */ ([t[0] - 34, t[1] + 64]));
  const pairs = foes.map((t, i) => /** @type {[Pt, Pt]} */ ([t, from[i] ?? t]));
  const [a0, a1, a2, a3] = pairs;
  const apart =
    a0 && a1 && a2 && a3
      ? scene({
          Z: 1,
          actors: [
            ...foes.map((t) => foe(t, { bar: false })),
            { x: a0[1][0], y: a0[1][1], team: C.friend, bar: false, over: D1.bow(a0[1], a0[0], 0) },
            { x: a1[1][0], y: a1[1][1], team: C.friend, bar: false, over: D1.bow(a1[1], a1[0], 0) },
            {
              x: a2[1][0],
              y: a2[1][1],
              team: C.friend,
              bar: false,
              over: D1.weapon(a2[1], a2[0], "strike"),
            },
          ],
          air:
            D1.strike(a0[0], a0[1]) +
            D1.pin(a1[0], a1[1]) +
            D1.parry(a2[0], a2[1]) +
            D1.snap(a3[0], a3[1]) +
            text(24, 136, "strike", 9, C.ink) +
            text(90, 136, "pin", 9, C.ink) +
            text(144, 136, "parry", 9, C.ink) +
            text(206, 136, "snap", 9, C.ink),
        })
      : "";

  // The stack: a foe pinned, Dazed, hexed, in a stance, with a lock pane.
  const t = /** @type {Pt} */ ([140, 110]);
  const c = /** @type {Pt} */ ([30, 190]);
  const stack = scene({
    actors: [
      ranger(c, t, { draw: 0, bar: false }),
      foe(t, { stance: true, enchanted: true, hexed: true, health: 0.6 }),
    ],
    air:
      D.pin(t, c) +
      D.dazed(t) +
      D.pane(t) +
      text(14, 210, "the rings, halo, sparks and pane are the renderer's", 9, C.inkDim),
  });

  // 4v4 at game zoom: a pin landing, a strike, a skill shot in flight, a caster.
  const fr = /** @type {Pt[]} */ ([
    [30, 150],
    [56, 186],
    [46, 104],
    [84, 196],
  ]);
  const en = /** @type {Pt[]} */ ([
    [170, 96],
    [206, 130],
    [224, 70],
    [196, 180],
  ]);
  const [f0, f1, f2, f3] = fr;
  const [e0, e1, e2, e3] = en;
  const crowd =
    f0 && f1 && f2 && f3 && e0 && e1 && e2 && e3
      ? scene({
          Z: 1,
          actors: [
            { x: f0[0], y: f0[1], team: C.friend, over: D1.bow(f0, e1, 0) },
            { x: f1[0], y: f1[1], team: C.friend, over: D1.bow(f1, e3, 0) },
            {
              x: f2[0],
              y: f2[1],
              team: C.friend,
              over: D1.bow(f2, e0, 1) + D1.point(f2, e0, 1, 1),
            },
            { x: f3[0], y: f3[1], team: C.friend, cast: 0.5 },
            foe(e0, { cast: 0.5 }),
            foe(e1),
            foe(e2, { enchanted: true }),
            foe(e3),
          ],
          air:
            D1.pin(e1, f0) +
            D1.dazed(e1) +
            float(e1, "Interrupted", FLOAT_INFO, 1) +
            D1.strike(e3, f1) +
            D1.shot(D1.flightAt(f2, e0, 0.45), dir(f2, e0)),
        })
      : "";

  // Reduced motion: three stills held.
  const ps = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [26, 150],
      [76, 112],
    ],
    [
      [106, 150],
      [156, 112],
    ],
    [
      [186, 150],
      [236, 112],
    ],
  ]);
  const [p0, p1, p2] = ps;
  const stills =
    p0 && p1 && p2
      ? scene({
          actors: [
            { x: p0[0][0], y: p0[0][1], team: C.friend, bar: false, over: D.bow(p0[0], p0[1], 0) },
            { x: p1[0][0], y: p1[0][1], team: C.friend, bar: false, over: D.bow(p1[0], p1[1], 0) },
            { x: p2[0][0], y: p2[0][1], team: C.friend, bar: false, over: D.bow(p2[0], p2[1], 0) },
            foe(p0[1], { bar: false }),
            foe(p1[1], { bar: false }),
            foe(p2[1], { bar: false }),
          ],
          air:
            D.pin(p0[1], p0[0]) +
            D.pin(p1[1], p1[0]) +
            D.daze(p1[1], p1[0]) +
            D.pin(p2[1], p2[0]) +
            D.secondBite(p2[1], p2[0]) +
            text(14, 200, "pin", 9, C.inkDim) +
            text(94, 200, "daze", 9, C.inkDim) +
            text(170, 200, "second bite", 9, C.inkDim),
        })
      : "";

  extraRow(rows.length + 1, "Reads apart, the stack, a 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit: board A's strike at the chest, the pin at the hand, the Warrior's parry (two blades crossing at the hand), Arcane's snap (lilac glass, pink cross). The pin and the parry share the six-point spark; the shaft standing in the hand is the arrow's alone.",
      STUDY,
    ],
    [
      stack,
      "A foe pinned in a stance, enchanted, hexed, Dazed, its cut skill locked: the pin on the near hand inside the rings, the Dazed cue at the head, the pane on the left. With the caster on the left they meet; the pin goes in half a second, the pane stays.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit: a pin landing with the renderer's Dazed sparks and word, a plain strike beside it, a skill shot leaving a drawn bow at a caster. The pin reads as a white flash at the hand; the word does the rest.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel of ours. The pin and the second bite are stills already; the daze stars stand where they are drawn and do not rise. The renderer's Dazed sparks are its own. Nothing shakes the camera or the body.",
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
    "#5273 Ranger slice, Marksmanship board B: the interrupting shots. The pin: the strike moved to the hand",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row and the 4v4 at 1 px/unit. Numbers: catalog/ranger.ts at rank 12. Floats, rings, Dazed cue, lock pane: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `spark ${STEEL.spark} (the pin, the parry's) · edge ${STEEL.edge} · steel ${STEEL.steel} (the ticks, the second bite) · iron ${STEEL.iron} (outlines) · fletch ${ARROW.fletch} (the vanes, the readied heart)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `dazed ${STEEL.dazed} the renderer's cue colour, borrowed for the daze · gold ${STEEL.gold} the renderer's attack star, kept at the chest · snap ${SNAP.glass} / ${SNAP.pink} Arcane's, for comparison only`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the pin at the near hand, the spark 6 u, six points · the ticks 6 u · the shaft stands 18 u, 0.5 s · the daze 400 ms · the second bite 5 u at the far rim · the readied spark 3-7 u over the 2 s cast`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-interrupts-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
