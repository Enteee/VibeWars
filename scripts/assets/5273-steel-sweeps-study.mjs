// The Steel sweeps study board: Warrior slice of #5273, Axe Mastery board E,
// the crits, pierces and sweeps: Furious Axe, Keen Chop, Critical Chop,
// Penetrating Blow, Penetrating Chop, Disrupting Chop, Whirling Axe, Cleave,
// Cyclone Axe and Triple Chop. It closes the Axe line on top of board D (the
// wound chain, #5507) and the Strength boards A, B and C, reusing D's chop,
// wedge and stamp unchanged, and adds the two grammars nothing before has:
// the crit chop (the chop landing true, one pale flash at the wedge keyed
// on the hit's `critical`) and the sweep (one swing, many blows, drawn from
// the struck hits). Row 0 is the language, then a row of four beats per
// skill (the wind-up, the swing, the close-up, the other case), in two
// slices: the single-target chops (rows 1 to 6), then the breaker and the
// sweeps (rows 7 to 10). Then the floors, and the reads-apart row with the
// stack, a 4v4 at game zoom and the reduced-motion stills. The shapes live in
// `steel-sweep-vocab.mjs` on top of D's `steel-axe-vocab.mjs`;
// `node scripts/assets/5273-steel-sweeps-study.mjs` writes
// docs/art/5273-steel-sweeps-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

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
import { steelSweepVocab } from "./steel-sweep-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const E = steelSweepVocab(S);
const E2 = steelSweepVocab(2.4); // the close-ups
const E1 = steelSweepVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot } = E;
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
 *   down?: boolean, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then rings, bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelSweepVocab(Z);
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + V.fallen([x, y], o.team) + (o.over ?? "");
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
      const a = (i / 6) * E.TAU + E.TAU / 12;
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

/** The Warrior at `c` facing `t`, weapon posed. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest" | "low"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = E) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.axe(c, t, pose),
  });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe's blade at rest, lowered. @param {Pt} t @param {Pt} c */
const armed = (t, c, /** @type {Partial<Actor>} */ more = {}, V = E) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "rest", true) });
/** A foe already wearing a Deep Wound: the renderer's stain at the centre. @param {Pt} t */
const wounded = (t, /** @type {Partial<Actor>} */ more = {}, V = E) =>
  foe(t, { ...more, over: V.stain(t) + (more.over ?? "") });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([70, 142]);
const FOE = /** @type {Pt} */ ([142, 116]);
const AWAY = /** @type {Pt} */ (rot(dir(CASTER, FOE), -0.9));
const C2 = /** @type {Pt} */ ([64, 156]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([150, 110]);
// The sweeps: the target and its two neighbours, and the Warrior among three.
const NEAR = /** @type {Pt[]} */ ([
  [142, 116],
  [196, 150],
  [168, 64],
]);
const RING_C = /** @type {Pt} */ ([112, 130]);
const RING = /** @type {Pt[]} */ ([
  [160, 116],
  [126, 154],
  [60, 136],
]);

/** The plain chop landing: D's chop and wedge. @param {Pt} c @param {Pt} t */
const chopOn = (c, t, V = E, o = {}, k = 1) => V.chop(c, t, o) + V.notch(t, c, k);
/** The crit chop: the plain chop with the mark at the wedge. @param {Pt} c @param {Pt} t */
const critChop = (c, t, V = E, o = {}, k = 1) => chopOn(c, t, V, o, k) + V.crit(t, c, k);
/** The pierce: the chop and the wedge driven on. @param {Pt} c @param {Pt} t */
const pierce = (c, t, V = E) => chopOn(c, t, V) + V.drive(t, c);
/** The whirl's front half and wedges, for the air; its back half goes under the Warrior (`whirlUnder`). @param {Pt} c @param {Pt[]} foes */
const whirlOn = (c, foes, V = E) => V.whirl(c, foes, "front");
/** The whirl's back half, drawn under the Warrior's body. @param {Pt} c @param {Pt[]} foes */
const whirlUnder = (c, foes, V = E) => V.whirl(c, foes, "back");

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([44, 150]),
    fL = /** @type {Pt} */ ([100, 118]);
  const cR = /** @type {Pt} */ ([152, 150]),
    fR = /** @type {Pt} */ ([208, 118]);
  const s1c = /** @type {Pt} */ ([26, 96]),
    s1 = /** @type {Pt[]} */ ([
      [66, 70],
      [104, 92],
      [88, 36],
    ]);
  const s2c = /** @type {Pt} */ ([170, 92]),
    s2 = /** @type {Pt[]} */ ([
      [212, 72],
      [200, 128],
      [124, 110],
    ]);
  const s3c = /** @type {Pt} */ ([38, 200]),
    s3 = /** @type {Pt[]} */ ([
      [92, 178],
      [126, 194],
      [112, 150],
    ]);
  rows.push({
    name: "The crit chop, the pierce, the sweep. D's chop and wedge stay; the crit is a flash at the wedge, the pierce drives it on, the sweep is one swing on many bodies.",
    beats: [
      scene({
        ground: E.stamp(fL, cL) + E.stamp(fR, cR),
        actors: [warrior(cL, fL, "strike"), foe(fL), warrior(cR, fR, "strike"), foe(fR)],
        air: chopOn(cL, fL) + critChop(cR, fR),
      }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: pierce(CASTER, FOE),
      }),
      scene({
        Z: 1,
        ground: E1.stamp(s1[0], s1c),
        actors: [
          warrior(s1c, s1[0], "strike", { bar: false }, E1),
          ...s1.map((t) => foe(t, { bar: false })),
          warrior(s2c, s2[0], "strike", { bar: false, under: whirlUnder(s2c, s2, E1) }, E1),
          ...s2.map((t) => foe(t, { bar: false })),
          warrior(s3c, s3[0], "strike", { bar: false }, E1),
          ...s3.map((t) => foe(t, { bar: false })),
        ],
        air:
          chopOn(s1c, s1[0], E1) +
          E1.carry(s1[0], s1[1], s1c) +
          E1.carry(s1[0], s1[2], s1c) +
          whirlOn(s2c, s2, E1) +
          E1.fan(s3c, s3) +
          text(14, 126, "the carry", 9, C.ink) +
          text(150, 160, "the whirl", 9, C.ink) +
          text(170, 212, "the fan", 9, C.ink),
      }),
      scene({
        ground: E.stamp(fL, cL) + E.stamp(fR, cR),
        actors: [
          warrior(cL, fL, "strike"),
          foe(fL, { cast: 0.6 }),
          warrior(cR, fR, "strike"),
          foe(fR, { stance: true }),
        ],
        air: chopOn(cL, fL) + E.breakCast(fL, cL) + chopOn(cR, fR) + E.unstance(fR, cR),
      }),
    ],
    captions: [
      "The plain chop beside the crit chop. Same arc, same wedge, same stamp; the crit adds one pale six-point flash at the wedge's tip with a lit core, D's Decapitate flash without the headsman's line. Keyed on the hit's `critical`, one per critted body.",
      "The pierce: the wedge driven on. A second, longer dark wedge from the same base runs past the body's centre, lit along its upper face, and the rim parts either side of the base. Deeper, never a number: the two Penetrating skills draw it from their id.",
      "The sweep at game zoom, three ways. The carry (Cleave): the chop lands, then a lower thin arc runs on to each splashed foe. The whirl (Cyclone Axe): the swing turns round the Warrior. The fan (Triple Chop): one chop opened across the target's neighbours.",
      "The axe interrupt: a plain chop and the family's spark at the foe's hand, two shards falling from it; no lodged head (D's wrench), no crossed blades (A's parry). The breaker: three pieces of the foe's pale stance ring thrown along the chop.",
    ],
  });
}

// 1 Furious Axe ------------------------------------------------------------------
{
  rows.push({
    name: "Furious Axe (5e, 0 s, 6 s): +29; blocked, 3 strikes of adrenaline. The heavy plain chop, the baseline the board reads against.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: E.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: chopOn(CASTER, FOE, E, { heavy: true }, 1.2) + float(FOE, "-29"),
      }),
      scene({
        Z: 2.4,
        ground: E2.areaFlash(T2) + E2.stamp(T2, C2, 1.4),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2)],
        air: chopOn(C2, T2, E2, { heavy: true }, 1.2),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up is the renderer's axe pose; an attack's cast hook never draws. Nothing of ours yet.",
      "The heavy chop: D's arc thickened, the wedge at 1.2, the stamp at 1.4, as Executioner's Strike on board D. No rider on a hit, so nothing more. The float is the renderer's.",
      "At 2.4x: the thick heel, the lit arc hooking into the beard, the wedge's lit upper face over the gold star. This is what every other row adds to.",
      "Blocked: the renderer's word and nothing else. The 3 adrenaline are `adrenaline-gained`, dropped on the wire, and `attack-blocked` makes no hit, so no impact plays. Cut, no field asked for.",
    ],
  });
}

// 2 Keen Chop ------------------------------------------------------------------
{
  const a1 = /** @type {Pt} */ ([26, 150]),
    b1 = /** @type {Pt} */ ([80, 124]);
  const a2 = /** @type {Pt} */ ([150, 150]),
    b2 = /** @type {Pt} */ ([204, 124]);
  rows.push({
    name: "Keen Chop (3 adrenaline, 0 s): no bonus; if it hits, always a critical. The crit chop at weight 1: the general axe crit mark.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(E.slid(FOE, CASTER))],
        air: critChop(CASTER, E.slid(FOE, CASTER)) + float(FOE, "-18"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2)],
        air: critChop(C2, T2, E2),
      }),
      scene({
        ground: E.stamp(b1, a1) + E.stamp(b2, a2),
        actors: [warrior(a1, b1, "strike"), foe(b1), warrior(a2, b2, "strike"), foe(b2)],
        air:
          critChop(a1, b1) +
          chopOn(a2, b2, E, { high: true, heavy: true }, 1.2) +
          E.opener(b2, a2) +
          E.headsman(b2, a2) +
          text(16, 206, "the crit mark", 9, C.ink) +
          text(132, 206, "Decapitate's line", 9, C.ink),
      }),
    ],
    captions: [
      "The wind-up, the renderer's pose. The catalog's `criticalWhen: \"always\"` is not read: the mark waits for the hit.",
      "The crit chop: D's chop and wedge, and the mark, a pale six-point flash with a four-point lit core at the wedge's tip. Under it the renderer's own crit: the white tint at 0.8 and the 5 px slide. Keyed on `hit.critical`, as Keen Arrow's glint is.",
      "At 2.4x: the flash sits on the wedge's tip, on the chop's line, a six-point star of radius 6.5 u on an iron star of 8, its four-point core 2.8, 3 u past the wedge's tip. It does not touch the neck and carries no line, so it is never the headsman's.",
      "Apart from D's Decapitate: the same flash, but Decapitate's sits at the neck on a level gold-lit cut, over an opener; the crit mark sits lower, at the wedge, alone. Missed: no hit, no flag, nothing.",
    ],
  });
}

// 3 Critical Chop ------------------------------------------------------------------
{
  rows.push({
    name: "Critical Chop (5e, 1 s, 15 s): +17; on a critical, the foe is interrupted. The crit chop with the axe interrupt on top.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind", { cast: 0.7 }), foe(FOE, { cast: 0.4 })] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(E.slid(FOE, CASTER), { cast: 0.4 })],
        air:
          critChop(CASTER, E.slid(FOE, CASTER)) +
          E.breakCast(E.slid(FOE, CASTER), CASTER) +
          float(FOE, "-17"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2, { cast: 0.4 })],
        air: critChop(C2, T2, E2) + E2.breakCast(T2, C2),
      }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { cast: 0.5 })],
        air: chopOn(CASTER, FOE) + float(FOE, "-17"),
      }),
    ],
    captions: [
      "The 1 s is the renderer's cast bar on the Warrior; the cast hook draws nothing. The foe is mid-cast.",
      "A crit: the crit mark at the wedge and the axe interrupt, the spark at the foe's hand and two shards falling from it, where the cast broke. Both on real flags: `critical` for the mark, `interrupted` for the spark. The renderer's tint and slide under it.",
      "At 2.4x: the mark on the chop's line at the wedge, the spark at the hand, 5 u apart in height. Two tells for two flags; a crit on an idle foe shows the mark alone, as `interrupt-missed` sets no `interrupted`.",
      "No crit: the plain chop. No mark, no spark, the foe's cast runs on. The catalog's `onCritical` is never read; the look follows the hit.",
    ],
  });
}

// 4 Penetrating Blow ------------------------------------------------------------------
{
  rows.push({
    name: "Penetrating Blow (5 adrenaline, 0 s): +22, 20% armor penetration. The pierce: the wedge driven on. Shared with Penetrating Chop.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: pierce(CASTER, FOE) + float(FOE, "-22"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2)],
        air: pierce(C2, T2, E2),
      }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(E.slid(FOE, CASTER))],
        air:
          pierce(CASTER, E.slid(FOE, CASTER)) +
          E.crit(E.slid(FOE, CASTER), CASTER) +
          float(FOE, "-22"),
      }),
    ],
    captions: [
      "The wind-up, the renderer's pose.",
      "The pierce: D's chop and wedge, then the drive, a longer dark wedge from the wedge's base past the body's centre, lit on its upper face, and two lit ticks where the rim parted. From the skill id: no event carries the armor penetration.",
      "At 2.4x: the drive runs 16 u, from 4 u behind the rim point to 12 u past it, 5.6 u wide at the base, its lit face one unbroken line from rim to point. The ticks sit on the rim, not the centre, so it never reads as D's lodged head or the stain.",
      "A crit on it: the crit mark lands at the drive's base, the wedge's tip, and the drive runs on under it. Two marks on one chop, at different depths. The renderer's slide moves the body; both marks move with it.",
    ],
  });
}

// 5 Penetrating Chop ------------------------------------------------------------------
{
  const a1 = /** @type {Pt} */ ([26, 150]),
    b1 = /** @type {Pt} */ ([80, 124]);
  const a2 = /** @type {Pt} */ ([150, 150]),
    b2 = /** @type {Pt} */ ([204, 124]);
  rows.push({
    name: "Penetrating Chop (5 adrenaline, 0 s): +22, 20% armor penetration. The same skill under another name, and the same pierce.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: pierce(CASTER, FOE) + float(FOE, "-22"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), wounded(T2, {}, E2)],
        air: pierce(C2, T2, E2),
      }),
      scene({
        Z: 1,
        ground: E1.stamp(b1, a1) + E1.stamp(b2, a2),
        actors: [
          warrior(a1, b1, "strike", { bar: false }, E1),
          foe(b1, { bar: false }),
          warrior(a2, b2, "strike", { bar: false }, E1),
          foe(b2, { bar: false }),
        ],
        air:
          pierce(a1, b1, E1) +
          pierce(a2, b2, E1) +
          text(14, 190, "Penetrating Blow", 9, C.ink) +
          text(138, 190, "Penetrating Chop", 9, C.ink),
      }),
    ],
    captions: [
      "The wind-up, the renderer's pose.",
      "The pierce, identical to row 4. Same numbers, same rider, and nothing on the frame tells the two apart, so the art does not either (decision 2, architect).",
      "At 2.4x on a foe in D's Deep Wound: the drive runs over the renderer's stain and past it. It is a wedge with a point, lit, and no haft, so it is not D's lodged head, which has its haft out to the Warrior.",
      "Side by side at game zoom: one look. A difference only in art, with no data behind it, would teach the player two marks for one thing.",
    ],
  });
}

// 6 Disrupting Chop ------------------------------------------------------------------
{
  rows.push({
    name: "Disrupting Chop (5 adrenaline, 0 s): interrupts; a skill is disabled 20 s more. The axe interrupt on a plain chop.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE, { cast: 0.4 })] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { cast: 0.4 })],
        air: chopOn(CASTER, FOE) + E.breakCast(FOE, CASTER) + float(FOE, "Interrupted", FLOAT_INFO),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2, { cast: 0.4 })],
        air: chopOn(C2, T2, E2) + E2.breakCast(T2, C2),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "rest"), foe(FOE, { over: E.locked(FOE, CASTER) })],
      }),
    ],
    captions: [
      "The wind-up, the foe mid-cast. The renderer's cast bar is the only sign of what the chop will break.",
      "The chop lands and the cast breaks: the family's six-point spark at the foe's hand (D's wrench ends in the same spark) and two iron shards falling from it. Keyed on `interrupted`. A plain chop, not a cash-in: no lodged head, no lever.",
      "At 2.4x: the spark at the hand, radius 5.5 u on an iron star of 6.5, the shards 3.2 u each, falling 6 and 11 u below it. Spell or swing is not on the frame (`interrupted` and `attack-interrupted` fold into one flag), so one spark serves both.",
      "The end: the disable is `skill-disabled`, drawn by the renderer's lock layer over the foe. Nothing of ours; the 20 s is the catalog's. On an idle foe the chop plays plain, as `interrupt-missed` sets no flag.",
    ],
  });
}

// 7 Whirling Axe ------------------------------------------------------------------
{
  rows.push({
    name: "Whirling Axe (4 adrenaline, 0 s): unblockable, +17; ends one stance on the target. The stance breaker.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })] }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER)],
        air: chopOn(CASTER, FOE) + E.unstance(FOE, CASTER) + float(FOE, "-17"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2),
        actors: [warrior(C2, T2, "strike", {}, E2), armed(T2, C2, {}, E2)],
        air: chopOn(C2, T2, E2) + E2.unstance(T2, C2),
      }),
      scene({
        ground: E.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER)],
        air: chopOn(CASTER, FOE) + float(FOE, "-17"),
      }),
    ],
    captions: [
      "The wind-up: the foe in a stance, the renderer's pale ring at r+5. Unblockable, so this foe's guard will not matter.",
      "The chop lands and the ring goes: three pieces of it, each an arc of the same pale line, thrown along the chop on the far side, further and fainter. Keyed on `removedIds` holding a stance (the status catalog's category). The ring's own fade is board B's.",
      "At 2.4x: the pieces keep the ring's radius and weight, so they read as the ring broken, not as a new mark. Nothing at the centre, nothing at the neck; the chop and wedge are plain under them.",
      "No stance on the foe: no `status-removed`, so the plain chop. A miss makes no hit (`attack-missed`), so no impact plays and nothing draws. There is no blocked case: unblockable is the catalog's, and shows only in that the word never floats.",
    ],
  });
}

// 8 Cleave ------------------------------------------------------------------
{
  const C8 = /** @type {Pt} */ ([64, 150]);
  rows.push({
    name: "Cleave (4 adrenaline, 0 s): +34; up to 2 foes adjacent to the target take 34 more. The carry: the chop lands and goes on.",
    beats: [
      scene({ actors: [warrior(C8, NEAR[0], "wind"), ...NEAR.map((t) => foe(t))] }),
      scene({
        ground: E.stamp(NEAR[0], C8, 1.4),
        actors: [warrior(C8, NEAR[0], "strike"), ...NEAR.map((t) => foe(t))],
        air:
          chopOn(C8, NEAR[0], E, { heavy: true }, 1.2) +
          E.carry(NEAR[0], NEAR[1], C8) +
          E.carry(NEAR[0], NEAR[2], C8) +
          float(NEAR[0], "-34") +
          float(NEAR[1], "-34") +
          float(NEAR[2], "-34"),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2, 1.4),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2), foe([236, 190], { bar: false })],
        air: chopOn(C2, T2, E2, { heavy: true }, 1.2) + E2.carry(T2, [236, 190], C2),
      }),
      scene({
        ground: E.stamp(NEAR[0], C8, 1.4),
        actors: [
          warrior(C8, NEAR[0], "strike"),
          foe(E.slid(NEAR[0], C8)),
          foe(NEAR[1]),
          foe(NEAR[2]),
        ],
        air:
          critChop(C8, E.slid(NEAR[0], C8), E, { heavy: true }, 1.2) +
          E.carry(E.slid(NEAR[0], C8), NEAR[1], C8) +
          E.carry(E.slid(NEAR[0], C8), NEAR[2], C8) +
          float(NEAR[0], "-34") +
          float(NEAR[1], "-34") +
          float(NEAR[2], "-34"),
      }),
    ],
    captions: [
      "The wind-up: the target and two foes adjacent to it. The skill has no `area`, so the frame carries none and the renderer draws no area flash: the one sweep without one.",
      "The carry: the heavy chop lands on the target, then a lower, thinner steel arc runs on from the target's chest to each splashed foe, ending in the wedge at 0.75 over the renderer's star. One carry per `targeted: false` hit, drawn from the hit, not from a reach.",
      "At 2.4x: the carry leaves the target's wedge, bows outward, and ends in a small wedge on the next body. Its arc is 2 u wide to the chop's 3.2: a continuation, not a second chop.",
      "A crit on the target: the mark on the target alone. The splash is not a blow (nothing blocks it, nothing crits it) and its hits carry `critical` false, so the carries end plain. Blocked or missed: no hit, no carry.",
    ],
  });
}

// 9 Cyclone Axe ------------------------------------------------------------------
{
  rows.push({
    name: "Cyclone Axe (5e, 0 s, 4 s): +10 to every foe adjacent to you, each its own blow. The whirl: the swing turned round the Warrior.",
    beats: [
      scene({ actors: [warrior(RING_C, RING[0], "wind"), ...RING.map((t) => foe(t))] }),
      scene({
        ground: E.areaFlash(RING_C),
        actors: [
          warrior(RING_C, RING[2], "strike", { under: whirlUnder(RING_C, RING) }),
          ...RING.map((t) => foe(t)),
        ],
        air: whirlOn(RING_C, RING) + RING.map((t) => float(t, "-10")).join(""),
      }),
      scene({
        Z: 2.4,
        ground: E2.areaFlash([110, 150]),
        actors: [
          warrior(
            [110, 150],
            [196, 110],
            "strike",
            {
              under: whirlUnder(
                [110, 150],
                [
                  [196, 110],
                  [160, 215],
                ],
                E2,
              ),
            },
            E2,
          ),
          foe([196, 110]),
          foe([160, 215], { bar: false }),
        ],
        air: whirlOn(
          [110, 150],
          [
            [196, 110],
            [160, 215],
          ],
          E2,
        ),
      }),
      scene({
        ground: E.areaFlash(RING_C),
        actors: [
          warrior(RING_C, RING[0], "strike", {
            under: whirlUnder(RING_C, [RING[0], E.slid(RING[1], RING_C), RING[2]]),
          }),
          ...RING.map((t, i) => foe(i === 1 ? E.slid(t, RING_C) : t)),
        ],
        air:
          whirlOn(RING_C, [RING[0], E.slid(RING[1], RING_C), RING[2]]) +
          E.crit(E.slid(RING[1], RING_C), RING_C, 0.9) +
          RING.map((t) => float(t, "-10")).join(""),
      }),
    ],
    captions: [
      "The wind-up: the Warrior among three foes. The frame carries `area` (origin caster, simulation.ts:6291), so on impact the renderer flashes a disc at 40 u round the Warrior in its side's colour for 0.4 s (combat-feedback.ts:786). Ours sits on it.",
      "The whirl over the renderer's flash: one flat arc at chest height round the Warrior, in the chop's weights, from behind the first struck foe through the last, hooked at its end; a wedge at 0.9 on each body it passes. One wedge per hit; the flash alone is the radius.",
      "At 2.4x: the arc is an ellipse at 0.45, its top 3 u above the centre plus 0.45 of its reach, capped at r+2 so the stroke stays under r+8. Centred on `casterFeet` (the frame's `caster` is the hand), with `casterBounds` from the hand sized to the whirl (#5403).",
      "Each blow crits on its own: here the second foe's hit carries `critical`, so the mark lands on that wedge alone, and that body slides. One foe adjacent: the arc still turns, ending at that one wedge, and the flash still shows; none: no hit, no impact.",
    ],
  });
}

// 10 Triple Chop ------------------------------------------------------------------
{
  const C10 = /** @type {Pt} */ ([64, 150]);
  rows.push({
    name: "Triple Chop (5e, 0 s, 10 s): +34 to the target and every foe adjacent to it, each its own blow. The fan: one chop opened across them.",
    beats: [
      scene({ actors: [warrior(C10, NEAR[0], "wind"), ...NEAR.map((t) => foe(t))] }),
      scene({
        ground: E.areaFlash(NEAR[0]) + E.stamp(NEAR[0], C10, 1.4),
        actors: [warrior(C10, NEAR[0], "strike"), ...NEAR.map((t) => foe(t))],
        air: E.fan(C10, NEAR) + NEAR.map((t) => float(t, "-34")).join(""),
      }),
      scene({
        Z: 2.4,
        ground: E2.stamp(T2, C2, 1.4),
        actors: [warrior(C2, T2, "strike", {}, E2), foe(T2), foe([236, 190], { bar: false })],
        air: E2.fan(C2, [T2, [236, 190]]),
      }),
      scene({
        ground: E.areaFlash(NEAR[0]) + E.stamp(NEAR[0], C10, 1.4),
        actors: [
          warrior(C10, NEAR[0], "strike"),
          foe(E.slid(NEAR[0], C10)),
          foe(NEAR[1]),
          foe(E.slid(NEAR[2], C10)),
        ],
        air:
          E.fan(C10, [E.slid(NEAR[0], C10), NEAR[1], E.slid(NEAR[2], C10)]) +
          E.crit(E.slid(NEAR[0], C10), C10) +
          E.crit(E.slid(NEAR[2], C10), C10, 0.9) +
          NEAR.map((t) => float(t, "-34")).join(""),
      }),
    ],
    captions: [
      "The wind-up: the target and its two neighbours. The frame carries `area` (origin target), so on impact the renderer flashes its disc at 40 u round the target. The fan is drawn to the struck bodies; the flash alone is the radius.",
      "The fan over the renderer's flash: D's chop from the raised shoulder, its span opened from the first struck foe to the last, one lit arc, one beard, a wedge on each body (1 on the target, 0.9 on the rest), the heavy stamp under the target only. One swing, three blows.",
      "At 2.4x: the fan's heel is the chop's heel, and the arc stays one line across both bodies. Against Cleave: no arc leaves the target; against Cyclone: the pivot is the shoulder, not the Warrior's centre.",
      "Crits per blow: two of three hits carry `critical`: two wedges carry the mark, two bodies slide, the third stays plain. A target alone: D's chop. Target blocked or missed: the neighbours are their own blows, so the fan opens across those that hit, no heavy stamp.",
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
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the wind-up", "the swing", "the close-up", "the other case"];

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

/** The kit on a floor: a crit chop, a pierce, a whirl on two, a breaker. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([42, 92]),
    t1 = /** @type {Pt} */ ([98, 66]);
  const c2 = /** @type {Pt} */ ([150, 92]),
    t2 = /** @type {Pt} */ ([206, 66]);
  const c3 = /** @type {Pt} */ ([62, 180]),
    t3 = /** @type {Pt[]} */ ([
      [112, 160],
      [96, 206],
    ]);
  const c4 = /** @type {Pt} */ ([160, 190]),
    t4 = /** @type {Pt} */ ([216, 164]);
  return scene({
    ground: E.areaFlash(c3) + E.stamp(t1, c1) + E.stamp(t2, c2) + E.stamp(t4, c4),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      foe(t2, { bar: false }),
      warrior(c3, t3[1], "strike", { bar: false, under: whirlUnder(c3, t3) }),
      ...t3.map((t) => foe(t, { bar: false })),
      warrior(c4, t4, "strike", { bar: false }),
      armed(t4, c4, { bar: false }),
    ],
    air: critChop(c1, t1) + pierce(c2, t2) + whirlOn(c3, t3) + chopOn(c4, t4) + E.unstance(t4, c4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a crit chop, a pierce, a whirl on two, a breaker) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the risk board A named, pale steel on pale stone. The crit flash is the palest mark of all and holds only by its iron under-star; the drive's dark wedge and the whirl's iron are the board's anchors here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the flash reads as the one warm-white thing on a cool floor. The ring pieces, pale on grey, hold by their iron underline. The drive's lit face carries the pierce; its dark body sinks a little, and may.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: every lit line carries (the dark-decals rule, #5273 QA). The whirl is the brightest arc on screen for its frame; the ring pieces read as broken ring because they keep the ring's radius.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the flash and the spark are the brightest points on screen, so a crit and an interrupt are told at once. The drive's dark wedge reads by its lit face alone, which is why that face runs its full length.`,
      HALL,
    ],
  ],
);

{
  // Apart from: the crit mark, the headsman's line and the opener; the three interrupts.
  const a1 = /** @type {Pt} */ ([24, 92]),
    b1 = /** @type {Pt} */ ([74, 70]);
  const a2 = /** @type {Pt} */ ([150, 92]),
    b2 = /** @type {Pt} */ ([200, 70]);
  const a3 = /** @type {Pt} */ ([24, 186]),
    b3 = /** @type {Pt} */ ([74, 164]);
  const a4 = /** @type {Pt} */ ([150, 186]),
    b4 = /** @type {Pt} */ ([200, 164]);
  const apart = scene({
    Z: 1,
    ground: E1.stamp(b1, a1) + E1.stamp(b2, a2, 1.4) + E1.stamp(b3, a3) + E1.stamp(b4, a4),
    actors: [
      warrior(a1, b1, "strike", { bar: false }, E1),
      foe(b1, { bar: false }),
      warrior(a2, b2, "strike", { bar: false }, E1),
      foe(b2, { bar: false }),
      warrior(a3, b3, "strike", { bar: false }, E1),
      foe(b3, { bar: false, cast: 0.5 }),
      warrior(a4, b4, "strike", { bar: false }, E1),
      wounded(b4, { bar: false, cast: 0.5 }, E1),
    ],
    air:
      critChop(a1, b1, E1) +
      chopOn(a2, b2, E1, { high: true, heavy: true }, 1.2) +
      E1.opener(b2, a2) +
      E1.headsman(b2, a2) +
      chopOn(a3, b3, E1) +
      E1.breakCast(b3, a3) +
      E1.chop(a4, b4) +
      E1.notch(b4, a4) +
      E1.lodged(b4, a4) +
      E1.wrench(b4, a4) +
      text(22, 118, "the crit mark", 9, C.ink) +
      text(140, 118, "Decapitate's line", 9, C.ink) +
      text(14, 212, "the axe interrupt", 9, C.ink) +
      text(150, 212, "D's wrench", 9, C.ink),
  });

  // The stack: a crit Triple Chop on three foes, one in all of D's conditions, one in a stance,
  // from a Warrior in a Strength stance.
  const w = /** @type {Pt} */ ([56, 150]);
  const st = /** @type {Pt[]} */ ([
    [134, 118],
    [190, 150],
    [162, 66],
  ]);
  const hit0 = E.slid(st[0], w);
  const hit2 = E.slid(st[2], w);
  const stack = scene({
    ground: E.areaFlash(st[0]) + E.crippleDust(st[0], AWAY) + E.stamp(st[0], w, 1.4),
    actors: [
      warrior(w, st[0], "strike", { stance: true }),
      wounded(hit0, { over: E.bleedDrop(hit0) + E.weakWeapon(hit0, w) }),
      armed(st[1], w, { stance: true }),
      foe(hit2),
    ],
    air:
      E.fan(w, [hit0, st[1], hit2]) +
      E.crit(hit0, w) +
      E.crit(hit2, w, 0.9) +
      E.motion(hit0, AWAY) +
      E.motion(hit2, dir(w, st[2])) +
      float(st[0], "-34") +
      float(st[1], "-34") +
      float(st[2], "-34"),
  });

  // 4v4 at game zoom: a Cyclone Axe in a crowd, a Keen Chop beside it.
  const fr = /** @type {Pt[]} */ ([
    [46, 184],
    [24, 134],
    [112, 112],
    [24, 56],
  ]);
  const en = /** @type {Pt[]} */ ([
    [152, 90],
    [144, 152],
    [174, 124],
    [96, 196],
  ]);
  const crowd = scene({
    Z: 1,
    ground: E1.areaFlash(fr[2]) + E1.stamp(en[3], fr[0]),
    actors: [
      { x: fr[0][0], y: fr[0][1], team: C.friend, over: E1.axe(fr[0], en[3], "strike") },
      { x: fr[1][0], y: fr[1][1], team: C.friend },
      {
        x: fr[2][0],
        y: fr[2][1],
        team: C.friend,
        under: whirlUnder(fr[2], [en[0], en[2], en[1]], E1),
        over: E1.axe(fr[2], en[2], "strike"),
      },
      { x: fr[3][0], y: fr[3][1], team: C.friend, cast: 0.5 },
      foe(en[0]),
      foe(en[1], { stance: true }),
      foe(en[2]),
      foe(E1.slid(en[3], fr[0])),
    ],
    air: whirlOn(fr[2], [en[0], en[2], en[1]], E1) + critChop(fr[0], E1.slid(en[3], fr[0]), E1),
  });

  // Reduced motion: three stills held.
  const p = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [24, 130],
      [70, 106],
    ],
    [
      [104, 130],
      [150, 106],
    ],
    [
      [184, 130],
      [230, 106],
    ],
  ]);
  const stills = scene({
    Z: 1,
    ground: E1.stamp(p[0][1], p[0][0]) + E1.stamp(p[1][1], p[1][0]) + E1.stamp(p[2][1], p[2][0]),
    actors: [
      warrior(p[0][0], p[0][1], "strike", { bar: false }, E1),
      foe(p[0][1], { bar: false }),
      warrior(p[1][0], p[1][1], "strike", { bar: false }, E1),
      foe(p[1][1], { bar: false }),
      warrior(p[2][0], p[2][1], "strike", { bar: false }, E1),
      foe(p[2][1], { bar: false }),
      foe([214, 160], { bar: false }),
    ],
    air:
      critChop(p[0][0], p[0][1], E1) +
      pierce(p[1][0], p[1][1], E1) +
      E1.fan(p[2][0], [p[2][1], [214, 160]]) +
      text(24, 190, "the crit chop", 9, C.ink) +
      text(108, 190, "the pierce", 9, C.ink) +
      text(192, 190, "the fan", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit. Top: the crit mark is the flash at the wedge, alone; Decapitate's is the same flash at the neck on a gold-lit line over an opener. Bottom: the axe interrupt is a spark and shards on a plain chop; D's wrench is a lodged haft levered back.",
      STUDY,
    ],
    [
      stack,
      "The stack: a Triple Chop over the renderer's flash from a Warrior in a stance (pale ring). The target and the far foe crit: two marks, two slides. The target wears D's Deep Wound, Bleeding, Weakness and Crippled; the third foe is in a stance. Every cue keeps its place.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit. A Cyclone Axe among three foes: the renderer's flash, the arc round the Warrior and three wedges. Beside it a Keen Chop: the flash at the wedge on a slid body. Both read in a frame without the floats, and apart from a Strength blow.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel, no fade, as on boards A and D. The crit chop is arc, wedge, flash; the pierce is arc, wedge, drive; the fan is one arc and its wedges. The ring pieces hold where they landed. Nothing shakes.",
      STUDY,
    ],
  ]);
}

// 13 Aimed north: the clamps ------------------------------------------------------
{
  const bars = (/** @type {Pt[]} */ ps) => ps.map((q) => E.barLine(q)).join("");
  const wN = /** @type {Pt} */ ([118, 150]);
  const fN = /** @type {Pt[]} */ ([
    [118, 100],
    [170, 166],
  ]);
  const whirlNorth = scene({
    ground: E.areaFlash(wN),
    actors: [
      warrior(wN, fN[0], "strike", { bar: false, under: whirlUnder(wN, fN) }),
      ...fN.map((t) => foe(t, { bar: false })),
    ],
    air: whirlOn(wN, fN) + bars([wN, ...fN]),
  });
  const wB = /** @type {Pt} */ ([125, 168]),
    tB = /** @type {Pt} */ ([125, 116]);
  const breakNorth = scene({
    ground: E.stamp(tB, wB),
    actors: [warrior(wB, tB, "strike", { bar: false }), armed(tB, wB, { bar: false })],
    air: chopOn(wB, tB) + E.unstance(tB, wB) + bars([wB, tB]),
  });
  const wF = /** @type {Pt} */ ([125, 182]),
    tF = /** @type {Pt[]} */ ([
      [125, 130],
      [78, 112],
      [125, 78],
    ]);
  const fanNorth = scene({
    ground: E.areaFlash(tF[0]) + E.stamp(tF[0], wF, 1.4),
    actors: [
      warrior(wF, tF[0], "strike", { bar: false }),
      ...tF.map((t) => foe(t, { bar: false })),
    ],
    air: E.fan(wF, tF) + bars([wF, ...tF]),
  });
  const wC = /** @type {Pt} */ ([125, 182]),
    tC = /** @type {Pt} */ ([125, 130]),
    sC = /** @type {Pt[]} */ ([
      [172, 112],
      [125, 78],
    ]);
  const carryNorth = scene({
    ground: E.stamp(tC, wC, 1.4),
    actors: [
      warrior(wC, tC, "strike", { bar: false }),
      foe(tC, { bar: false }),
      ...sC.map((t) => foe(t, { bar: false })),
    ],
    air:
      chopOn(wC, tC, E, { heavy: true }, 1.2) +
      sC.map((t) => E.carry(tC, t, wC)).join("") +
      bars([wC, tC, ...sC]),
  });
  extraRow(
    rows.length + 2,
    "Aimed north: the clamps. The dashed amber line is each body's r+8, the health bar's; nothing of ours crosses it, in any direction",
    [
      [
        whirlNorth,
        "The whirl with a foe due north: its reach would put the arc's top through that foe and over the Warrior's line. Capped at r+2, the arc skims under the north foe, whose wedge stays where it bit. The flash is the renderer's.",
        STUDY,
      ],
      [
        breakNorth,
        "The breaker aimed north: pieces thrown along the chop would fly up over the foe's line. The throw keeps at most 0.15 of upward component, so they skid sideways along the ring instead, under it. Still three arcs of the ring, further and fainter.",
        STUDY,
      ],
      [
        fanNorth,
        "The fan aimed north with a neighbour behind the target: the arc runs at the mean reach from the shoulder, between the target and the far foe, under every line by construction; the far wedge sits on its body. The flash is at the target.",
        STUDY,
      ],
      [
        carryNorth,
        "The carry aimed north with a splashed foe behind the target: each carry leaves the target's chest and bows 5 u off the line between the chests, ending in the far wedge below that body's centre, under its line. No flash: Cleave has no `area`.",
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
    "#5273 Warrior slice, Axe Mastery board E: the crits, pierces and sweeps. The chop lands true, drives on, or finds many",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, reads apart 1 px/unit. Slice 1: rows 1-6 (the single-target chops); slice 2: rows 7-10 (the breaker and the sweeps). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} · iron dark ${STEEL.ironDark} (the drive) · haft ${E.AXE.haft} · flash ${E.AXE.crit} (the crit mark, D's) · spark ${STEEL.spark} (the interrupt) · stance ${STEEL.stance} (the ring pieces)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · stain ${STEEL.stain}, drop ${E.AXE.drop}, dull ${E.AXE.dull}, dust ${E.AXE.dust} the renderer's cues · the crit tint and 5 px slide are the renderer's (combat-feedback.ts)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · D's chop, wedge, stamp unchanged · flash r 6.5 u at the wedge's tip · drive 16 u · whirl 0.45 flat, capped at r+2 · renderer's flash 40 u · carry 2 u · ring pieces r+5`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-sweeps-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
