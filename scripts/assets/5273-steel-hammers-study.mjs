// Study board for #5545: Hammer Mastery board F, the knockdowns and adjacent
// smashes (Warrior slice of epic #5273). Eleven hammer attacks: Hammer Bash,
// Backbreaker, Devastating Hammer, Counter Blow, Heavy Blow, Enraged Smash,
// Irresistible Blow, Magehunter's Smash, Earth Shaker, Crude Swing and Yeti
// Smash. The board sits on board A's Steel (the stamp, the fall, the
// through), board D's axe shapes and board E's crit mark and sweeps, and adds
// the smash (the hammer's blow and its head-print) and the quake (one smash
// that drops several bodies). Row 0 is the family language, rows 1-11 the
// skills four beats each (the wind-up, the smash, the close-up, the other
// case), row 12 the floors, row 13 reads apart / the stack / the 4v4 /
// reduced motion, row 14 the r+8 clamps with the foe due north.
//
//   node scripts/assets/5273-steel-hammers-study.mjs
//
// writes docs/art/5273-steel-hammers-study.png. Every caption has a line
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
import { steelHammerVocab } from "./steel-hammer-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const F = steelHammerVocab(S);
const F2 = steelHammerVocab(2.4); // the close-ups
const F1 = steelHammerVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot, add } = F;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(5545);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, stanceFade?: number, bar?: boolean, cast?: number,
 *   health?: number, down?: boolean, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or the renderer's lying pose), over-body marks, then rings,
 * bar and cast bar on top. @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelHammerVocab(Z);
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + V.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
  if (o.stance) s += V.stanceRing([x, y]);
  if (o.stanceFade !== undefined)
    s += `<g opacity="${f(o.stanceFade)}">${V.stanceRing([x, y])}</g>`;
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

/** The Warrior at `c` facing `t`, hammer posed. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest" | "low"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = F) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.hammer(c, t, pose),
  });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe on the floor: the renderer's lying pose. @param {Pt} t */
const down = (t, /** @type {Partial<Actor>} */ more = {}) => foe(t, { ...more, down: true });
/** A foe's blade at rest, lowered. @param {Pt} t @param {Pt} c */
const armed = (t, c, /** @type {Partial<Actor>} */ more = {}, V = F) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "rest", true) });
/** A foe wearing the renderer's Weakness cue: its weapon dull, a flake off it. @param {Pt} t @param {Pt} c */
const weak = (t, c, /** @type {Partial<Actor>} */ more = {}, V = F) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weakWeapon(t, c) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([70, 142]);
const FOE = /** @type {Pt} */ ([142, 116]);
const AWAY = /** @type {Pt} */ (rot(dir(CASTER, FOE), -0.9));
const C2 = /** @type {Pt} */ ([64, 156]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([150, 110]);
// The round smashes: the Warrior among three.
const RING_C = /** @type {Pt} */ ([112, 130]);
const RING = /** @type {Pt[]} */ ([
  [160, 116],
  [126, 154],
  [60, 136],
]);

// ---- the combos ------------------------------------------------------------------

/** The plain smash landing: the drop and the head-print. @param {Pt} c @param {Pt} t */
const smashOn = (c, t, V = F, o = {}, k = 1) => V.smash(c, t, o) + V.print(t, c, k);
/** Where the head landed on a body that fell: the lying pose's near side. @param {Pt} t @param {Pt} c */
const downAt = (t, c, V = F) => add(add(t, [0, 1], V.u(5)), dir(t, c), V.u(9));
/** The print on a body that fell: on the lying pose's near side. @param {Pt} t @param {Pt} c */
const printDown = (t, c, V = F, k = 1) => V.print(t, c, k, downAt(t, c, V));
/** The smash that dropped the foe: the drop, A's fall on the floor (ground) and the print on the fallen body (air). @param {Pt} c @param {Pt} t */
const smashDown = (c, t, V = F, o = {}, k = 1) =>
  V.smash(c, t, { ...o, at: downAt(t, c, V) }) + printDown(t, c, V, k);
/** The fall, ground part: A's full stamp and three iron ticks. @param {Pt} t @param {Pt} c */
const fall = (t, c, V = F) => V.slam(t, c, rnd);
/** The crit smash: the plain smash with E's mark at the print. @param {Pt} c @param {Pt} t */
const critSmash = (c, t, V = F, o = {}, k = 1) => smashOn(c, t, V, o, k) + V.crit(t, c, k);
/** The round smash's front half and prints, for the air; its back half goes under the Warrior. @param {Pt} c @param {Pt[]} foes */
const roundOn = (c, foes, V = F) => V.round(c, foes, "front");
/** The round smash's back half, drawn under the Warrior's body. @param {Pt} c @param {Pt[]} foes */
const roundUnder = (c, foes, V = F) => V.round(c, foes, "back");

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const trio = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [28, 96],
      [66, 72],
    ],
    [
      [110, 96],
      [148, 72],
    ],
    [
      [190, 96],
      [228, 72],
    ],
  ]);
  const cL = /** @type {Pt} */ ([44, 150]),
    fL = /** @type {Pt} */ ([100, 118]);
  const cR = /** @type {Pt} */ ([152, 150]),
    fR = /** @type {Pt} */ ([208, 118]);
  const qc = /** @type {Pt} */ ([60, 150]),
    qt = /** @type {Pt} */ ([120, 120]),
    qn = /** @type {Pt[]} */ ([
      [176, 150],
      [150, 70],
    ]);
  rows.push({
    name: "The smash, the head-print, the fall, the quake, the round smash. The hammer drops steep and lands flat; its payoff is the body on the floor.",
    beats: [
      scene({
        Z: 1,
        ground: trio.map(([c, t]) => F1.stamp(t, c)).join(""),
        actors: [
          {
            x: trio[0][0][0],
            y: trio[0][0][1],
            team: C.friend,
            bar: false,
            over: F1.weapon(trio[0][0], trio[0][1], "strike"),
          },
          foe(trio[0][1], { bar: false }),
          {
            x: trio[1][0][0],
            y: trio[1][0][1],
            team: C.friend,
            bar: false,
            over: F1.axe(trio[1][0], trio[1][1], "strike"),
          },
          foe(trio[1][1], { bar: false }),
          warrior(trio[2][0], trio[2][1], "strike", { bar: false }, F1),
          foe(trio[2][1], { bar: false }),
          warrior([60, 190], [120, 166], "strike", {}, F1),
          foe([120, 166]),
        ],
        air:
          F1.edge(trio[0][0], trio[0][1]) +
          F1.bite(trio[0][1], trio[0][0]) +
          F1.chop(trio[1][0], trio[1][1]) +
          F1.notch(trio[1][1], trio[1][0]) +
          smashOn(trio[2][0], trio[2][1], F1) +
          smashOn([60, 190], [120, 166], F1) +
          text(10, 118, "A: the edge", 9, C.ink) +
          text(94, 118, "D: the chop", 9, C.ink) +
          text(172, 118, "F: the smash", 9, C.ink) +
          text(150, 200, "the smash at 1 px/u", 9, C.ink),
      }),
      scene({
        ground: F.stamp(fL, cL, 1.4) + fall(fR, cR),
        actors: [warrior(cL, fL, "strike"), foe(fL), warrior(cR, fR, "strike"), down(fR)],
        air: smashOn(cL, fL) + smashDown(cR, fR),
      }),
      scene({
        ground: fall(qt, qc) + qn.map((p) => F.stamp(p, qt, 2)).join("") + F.quake(qt, qn, rnd),
        actors: [warrior(qc, qt, "strike"), down(qt), ...qn.map((p) => down(p))],
        air: smashDown(qc, qt),
      }),
      scene({
        ground: F.areaFlash(RING_C) + RING.map((t) => F.stamp(t, RING_C)).join(""),
        actors: [
          warrior(RING_C, RING[0], "strike", { under: roundUnder(RING_C, RING) }),
          ...RING.map((t) => foe(t)),
        ],
        air: roundOn(RING_C, RING),
      }),
    ],
    captions: [
      "Three Warriors at game zoom: A's edge sweeps flat past the chest and bites; D's chop comes down round the shoulder and hooks at the beard; F's smash runs level from the shoulder, whips over and drops onto the near rim, low, where the others land high. Thickest at the end, square there, no fan.",
      "The head-print beside the fall. Left, the print alone: the renderer's gold star under a flat iron slab across the near rim, low (3 u under the centre), its top edge lit, two cracks off its corners. Right, `knocked`: A's fall under the lying pose, the print on its near side.",
      "The quake (Earth Shaker): the target's fall, then one flat crack from its feet to each neighbour's that also fell, dark iron with the stamp's pale rim, jagged, lying on the floor. From the hits, never a ring: a neighbour that stayed up gets no crack. Nothing rises.",
      "The round smash (Crude Swing, Yeti Smash): E's turn round the Warrior, heavier, blunt-ended, a print on each body the arc passes. The arc runs to the last struck foe; the disc under it is the renderer's area flash, drawn for context, never by us.",
    ],
  });
}

// 1 Hammer Bash ------------------------------------------------------------------
{
  const lying = /** @type {Pt} */ ([146, 124]);
  rows.push({
    name: "Hammer Bash (6 adrenaline, 0 s): lose all adrenaline; if it hits, the target is knocked down. The smash and the fall, the board's baseline.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike", { over: F.shake(CASTER, FOE) }), down(FOE)],
        air: smashDown(CASTER, FOE) + float(FOE, "-27"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2)],
        air: smashDown(C2, T2, F2),
      }),
      scene({
        ground: F.stamp(lying, CASTER, 1.4),
        actors: [warrior(CASTER, lying, "low"), down(lying)],
        air: F.smash(CASTER, lying, { low: true }) + printDown(lying, CASTER) + float(lying, "-27"),
      }),
    ],
    captions: [
      "The wind-up is the renderer's hammer pose (weapon-pose.ts: held back and up, rot 12, dx -8); an attack's cast hook never draws. Nothing of ours yet.",
      "The smash hooks down onto the near rim; the hit carries `knocked`, so A's fall goes on the floor and the print lies on the fallen body's near side. The body is the renderer's lying pose, the ±0.7 u shake is the hammer's (weapon-pose.ts: the weapon's dy in the hold, the body still), the float the renderer's.",
      "At 2.4x: the level run under the Warrior's bar, the hook with its lit outer edge, the blunt end where the head stopped, the slab's lit top edge over the gold star, the corner cracks, the stamp closed into a ring with its ticks.",
      "On a foe already down (an ally's knockdown): `canBeKnockedDown` is false, no `knocked-down` event, `knocked` stays false. The smash comes down low onto the lying body with the print and the 1.4 stamp, no fall. The lost adrenaline has no event: cut.",
    ],
  });
}

// 2 Backbreaker ------------------------------------------------------------------
{
  rows.push({
    name: "Backbreaker (elite, 9 adrenaline, 0 s): +13 and a 4 s knockdown. The heavy elite smash; its length is the lying pose's, not ours.",
    elite: true,
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE)],
        air: smashDown(CASTER, FOE, F, { heavy: true, elite: true }, 1.25) + float(FOE, "-40"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2)],
        air: smashDown(C2, T2, F2, { heavy: true, elite: true }, 1.25),
      }),
      scene({
        ground: F.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER, { stanceFade: 0.35 })],
        air: smashOn(CASTER, FOE, F, { heavy: true, elite: true }, 1.25) + float(FOE, "-40"),
      }),
    ],
    captions: [
      "The renderer's wind-up. Nothing of ours.",
      "The elite weight: the trail thickened to 9 u with A's gold hairline inside the lit edge, the print at 1.25, the fall as Hammer Bash's. From the skill id, never from the 4 s.",
      "At 2.4x: the gold hairline runs the trail's length and stops at the blunt end; the slab is wider than Hammer Bash's. Nothing says four seconds: the lying pose lasts as long as `knockdownRemaining`, and that is the whole read.",
      "On a foe whose stance stops knockdowns: no `knocked-down`. A spent guard (Steady Stance) sends `status-removed` and its ring fades; a standing one (Balanced Stance) sends nothing, the ring stays. Either way the heavy smash and print, no fall. Nothing says why.",
    ],
  });
}

// 3 Devastating Hammer ------------------------------------------------------------------
{
  rows.push({
    name: "Devastating Hammer (elite, 7 adrenaline, 0 s): knocked down and Weakness for 17 s. The elite smash with the dulling as the foe goes down.",
    elite: true,
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER)] }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE)],
        air:
          smashDown(CASTER, FOE, F, { heavy: true, elite: true }, 1.25) +
          F.dulling(FOE, CASTER) +
          float(FOE, "-27"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2)],
        air: smashDown(C2, T2, F2, { heavy: true, elite: true }, 1.25) + F2.dulling(T2, C2),
      }),
      scene({
        ground: F.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), weak(FOE, CASTER, { stanceFade: 0.35 })],
        air:
          smashOn(CASTER, FOE, F, { heavy: true, elite: true }, 1.25) +
          F.dulling(FOE, CASTER) +
          float(FOE, "-27"),
      }),
    ],
    captions: [
      "The renderer's wind-up; the foe's blade at rest. Nothing of ours.",
      "Backbreaker's elite smash and fall, plus the dulling: three dull grey flakes thrown off the foe's weapon hand along the blow, the renderer's Weakness cue (the dull weapon) about to follow. Keyed on the hit's `applied` holding `weakness`.",
      "At 2.4x: the flakes are D's `dull` and `flake` greys, sized 1.5 u down to 1, so they read as the renderer's own cue leaving the hand, not as a new mark. No seconds: the 17 s is the catalog's.",
      "On a guarded foe: the fall is stopped by its stance (the ring fading only if the guard is spent), the Weakness still lands, so the smash, the print and the dulling, no fall. Blocked outright: no hit, nothing of ours, the renderer's word.",
    ],
  });
}

// 4 Counter Blow ------------------------------------------------------------------
{
  rows.push({
    name: "Counter Blow (4 adrenaline, 0 s): if it hits an attacking foe, that foe is knocked down. The plain smash; the fall only when `knocked` says so.",
    beats: [
      scene({
        actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER)],
        air: F.foeSwing(FOE, CASTER),
      }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE)],
        air: smashDown(CASTER, FOE) + float(FOE, "-27"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2)],
        air: smashDown(C2, T2, F2),
      }),
      scene({
        ground: F.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER)],
        air: smashOn(CASTER, FOE) + float(FOE, "-27"),
      }),
    ],
    captions: [
      "The foe mid-swing (the study's stand-in; the renderer's own weapon pose shows it). The Warrior's wind-up is the renderer's. Nothing of ours.",
      "The foe was attacking, so the server knocked it down: the hit carries `knocked`, and the plain smash lands with A's fall. The same look as Hammer Bash's; nothing marks the counter.",
      "At 2.4x: the plain trail (7 u), the print at 1, the fall. 'Was attacking' is the server's and is not on the frame; `knocked` is the whole read.",
      "The foe was not attacking: a hit with no `knocked`, so the plain smash and print on the standing body, with the 1.0 stamp. Nothing says why, as board A's Bull's Strike on a foe standing still.",
    ],
  });
}

// 5 Heavy Blow ------------------------------------------------------------------
{
  rows.push({
    name: "Heavy Blow (5 adrenaline, 0 s): lose all adrenaline; on a foe with Weakness, knocked down and +24. The plain smash; the foe's dull weapon is the cue.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), weak(FOE, CASTER)] }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE, { over: F.weakWeapon(FOE, CASTER) })],
        air: smashDown(CASTER, FOE) + float(FOE, "-51"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2, { over: F2.weakWeapon(T2, C2) })],
        air: smashDown(C2, T2, F2),
      }),
      scene({
        ground: F.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER)],
        air: smashOn(CASTER, FOE) + float(FOE, "-27"),
      }),
    ],
    captions: [
      "The foe wears the renderer's Weakness cue (body-conditions.ts: the weapon dull, a flake off it). The wind-up is the renderer's. Nothing of ours.",
      "The weak foe goes down: `knocked` on the hit, the plain smash with A's fall. The dull weapon lies with the body. The bonus is the red float's number, never ours.",
      "At 2.4x: the plain trail and print over the renderer's lying pose and its dropped, dull weapon. The weight that made this a knockdown was already on the foe before the blow.",
      "The foe was not weak: a plain hit, no `knocked`, the smash and print on the standing body. The lost adrenaline has no event (`adrenaline-gained` is dropped on the wire): cut.",
    ],
  });
}

// 6 Enraged Smash ------------------------------------------------------------------
{
  rows.push({
    name: "Enraged Smash (elite, 5e, 0 s, 10 s): gain 3 strikes of adrenaline; on a moving foe, +34 and knocked down. The elite smash; the fall from `knocked`.",
    elite: true,
    beats: [
      scene({
        actors: [warrior(CASTER, FOE, "wind"), foe(FOE)],
        air: F.motion(FOE, AWAY),
      }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE)],
        air: smashDown(CASTER, FOE, F, { elite: true }) + float(FOE, "-61"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2)],
        air: smashDown(C2, T2, F2, { elite: true }),
      }),
      scene({
        ground: F.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: smashOn(CASTER, FOE, F, { elite: true }) + float(FOE, "-27"),
      }),
    ],
    captions: [
      "The foe running (the study's motion lines; the renderer's cue is the body's own slide). The wind-up is the renderer's. Nothing of ours.",
      "The runner goes down: `knocked` on the hit, the smash with A's gold hairline (the elite, from the id, at plain weight: the bonus is the float's) and the fall.",
      "At 2.4x: the hairline inside the lit edge on a 7 u trail, the print at 1. 'Was moving' is the server's; `knocked` is the whole read.",
      "The foe stood still: no `knocked`, the elite smash and print on the standing body. The adrenaline gained has no event on the wire: cut. Nothing says why.",
    ],
  });
}

// 7 Irresistible Blow ------------------------------------------------------------------
{
  rows.push({
    name: "Irresistible Blow (5e, 0 s, 6 s): +17; if blocked, the target is knocked down and takes 17. The smash; blocked, it stops at the guard and the foe falls anyway.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })] }),
      scene({
        ground: F.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: smashOn(CASTER, FOE, F, { heavy: true }, 1.1) + float(FOE, "-44"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2, { stance: true })],
        air: F2.smash(C2, T2, { stop: 0.78 }) + F2.parry(T2, C2) + printDown(T2, C2, F2, 0.9),
      }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE, { stance: true })],
        air:
          F.smash(CASTER, FOE, { stop: 0.78 }) +
          F.parry(FOE, CASTER) +
          printDown(FOE, CASTER, F, 0.9) +
          float(FOE, "Blocked", FLOAT_INFO, S, 12) +
          float(FOE, "-17"),
      }),
    ],
    captions: [
      "The foe in a blocking stance (the renderer's pale ring). The wind-up is the renderer's. Nothing of ours.",
      "Unblocked: the heavy smash and the print at 1.1 on the standing body, the 1.4 stamp; the bonus is the float's. No knockdown: the plain weighty hit.",
      "At 2.4x, blocked: the trail stops at 0.78 of its drop against A's parry (the foe's blade crossed), and the fall still lands under the lying pose, the print at 0.9 on it. The guard took the head; the weight went through.",
      "Blocked: `attack-blocked`, then the riders' `knocked-down` and typeless `damage` (simulation.ts:10263-10268), so the hit exists with `blocked` and `knocked`. The stopped smash, A's parry, the fall, both of the renderer's floats. As board A's Griffon's Sweep.",
    ],
  });
}

// 8 Magehunter's Smash ------------------------------------------------------------------
{
  rows.push({
    name: "Magehunter's Smash (elite, 8 adrenaline, 0 s): knocked down; unblockable on an enchanted target. The elite smash with A's through.",
    elite: true,
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE, { enchanted: true })] }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE, { over: F.throughSmash(FOE, CASTER) })],
        air: smashDown(CASTER, FOE, F, { elite: true }) + float(FOE, "-27"),
      }),
      scene({
        Z: 2.4,
        ground: F2.slam(T2, C2, rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2, { over: F2.throughSmash(T2, C2) })],
        air: smashDown(C2, T2, F2, { elite: true }),
      }),
      scene({
        ground: fall(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), down(FOE)],
        air: smashDown(CASTER, FOE, F, { elite: true }) + float(FOE, "-27"),
      }),
    ],
    captions: [
      "The foe enchanted (the renderer's brass ring at r+3.25). The wind-up is the renderer's. Nothing of ours.",
      "The elite smash and the fall, plus A's through: the brass ring stays whole and two lit notches sit where the drop came through it. Keyed on the hit's `enchantments` (read from the snapshot), as board A's Magehunter Strike.",
      "At 2.4x: the notches straddle the trail's entry at ±0.42 rad, 5 u long; the ring is the renderer's, not repainted. Unblockability is not on the frame, so the through is the whole 'went through' read.",
      "An unenchanted foe: the elite smash and the fall, no ring, no notches. Unenchanted and blocked: no hit, nothing of ours.",
    ],
  });
}

// 9 Earth Shaker ------------------------------------------------------------------
{
  const q2c = /** @type {Pt} */ ([46, 170]),
    q2t = /** @type {Pt} */ ([126, 136]),
    q2n = /** @type {Pt[]} */ ([
      [196, 170],
      [168, 72],
    ]);
  const o3c = /** @type {Pt} */ ([46, 170]),
    o3t = /** @type {Pt} */ ([126, 136]),
    o3down = /** @type {Pt} */ ([196, 170]),
    o3stance = /** @type {Pt} */ ([168, 72]);
  rows.push({
    name: "Earth Shaker (elite, 8 adrenaline, 0 s): the target and all adjacent foes are knocked down; fails half the time under Hammer Mastery 5. The quake.",
    elite: true,
    beats: [
      scene({ actors: [warrior(q2c, q2t, "wind"), foe(q2t), ...q2n.map((p) => foe(p))] }),
      scene({
        ground:
          fall(q2t, q2c) + q2n.map((p) => F.stamp(p, q2t, 2)).join("") + F.quake(q2t, q2n, rnd),
        actors: [warrior(q2c, q2t, "strike"), down(q2t), ...q2n.map((p) => down(p))],
        air: smashDown(q2c, q2t, F, { heavy: true, elite: true }, 1.25) + float(q2t, "-27"),
      }),
      scene({
        Z: 2.4,
        ground:
          F2.slam(T2, C2, rnd) + F2.stamp([236, 196], T2, 2) + F2.quake(T2, [[236, 196]], rnd),
        actors: [warrior(C2, T2, "strike", {}, F2), down(T2), down([236, 196])],
        air: smashDown(C2, T2, F2, { heavy: true, elite: true }, 1.25),
      }),
      scene({
        ground: fall(o3t, o3c),
        actors: [
          warrior(o3c, o3t, "strike"),
          down(o3t),
          down(o3down),
          armed(o3stance, o3c, { stanceFade: 0.35 }),
        ],
        air: smashDown(o3c, o3t, F, { heavy: true, elite: true }, 1.25) + float(o3t, "-27"),
      }),
    ],
    captions: [
      "The target and two neighbours. The wind-up is the renderer's. Nothing of ours.",
      "The elite smash drops the target (A's fall), and each splashed hit with `knocked` gets a flat crack from the target's feet to its own and the full stamp under it. Drawn from the hits: no `area` on the skill, so no flash and no ring. The splashed hits carry no damage, so no floats on them.",
      "At 2.4x: the crack is 4 u of iron-dark with a 1.4 u pale rim on its upper side, bent four times, with two side splits off the middle bend; it starts half a body out from each pair of feet. Flat: nothing rises (rising is Earth's and Fire's).",
      "One neighbour already down (no `knocked-down`, no crack), one in a knockdown-stopping stance (no `knocked`, no crack; its ring fades only if the guard is spent): only the target fell. The failure (`spell-failed`, no hit) draws nothing; the Warrior's own client plays its sound.",
    ],
  });
}

// 10 Crude Swing ------------------------------------------------------------------
{
  const one = /** @type {Pt} */ ([160, 116]);
  rows.push({
    name: "Crude Swing (5e, 0 s, 5 s): attack all adjacent foes for +16 each. The round smash: one swing round the Warrior, a print on each body it finds.",
    beats: [
      scene({ actors: [warrior(RING_C, RING[0], "wind"), ...RING.map((t) => foe(t))] }),
      scene({
        ground: F.areaFlash(RING_C) + RING.map((t) => F.stamp(t, RING_C)).join(""),
        actors: [
          warrior(RING_C, RING[0], "strike", { under: roundUnder(RING_C, RING) }),
          ...RING.map((t) => foe(t)),
        ],
        air: roundOn(RING_C, RING) + RING.map((t) => float(t, "-43")).join(""),
      }),
      scene({
        Z: 2.4,
        ground:
          F2.areaFlash([110, 150]) +
          F2.stamp([176, 116], [110, 150]) +
          F2.stamp([150, 200], [110, 150]),
        actors: [
          warrior(
            [110, 150],
            [176, 116],
            "strike",
            {
              under: roundUnder(
                [110, 150],
                [
                  [176, 116],
                  [150, 200],
                ],
                F2,
              ),
            },
            F2,
          ),
          foe([176, 116]),
          foe([150, 200]),
        ],
        air: roundOn(
          [110, 150],
          [
            [176, 116],
            [150, 200],
          ],
          F2,
        ),
      }),
      scene({
        ground: F.areaFlash(RING_C) + F.stamp(one, RING_C),
        actors: [warrior(RING_C, one, "strike", { under: roundUnder(RING_C, [one]) }), foe(one)],
        air: roundOn(RING_C, [one]) + float(one, "-43"),
      }),
    ],
    captions: [
      "Three foes adjacent. The wind-up is the renderer's. Nothing of ours.",
      "The round smash: E's whirl geometry round the Warrior (0.45 flat, capped at r+2), heavier (5.4 u iron, 3.4 steel) and blunt-ended, a print at 0.9 on each struck body. The disc is the renderer's area flash (`area` on the frame, centred on the Warrior). Each hit its own float.",
      "At 2.4x on two: the back half of the arc is drawn under the Warrior's body, the front half and the prints over it (`casterBounds`, skill-signatures.ts:438). The arc runs to the last struck foe, never to the flash's 40 u.",
      "One foe in reach: one hit, a short arc that passes it, one print, one float. The flash is still the renderer's radius; the art is only what the hits say. A crit on any struck hit adds E's mark at that print (row 13).",
    ],
  });
}

// 11 Yeti Smash ------------------------------------------------------------------
{
  rows.push({
    name: "Yeti Smash (6 adrenaline, 0 s): lose all adrenaline; attack all adjacent foes, each with a condition knocked down; fails half the time under rank 5.",
    beats: [
      scene({
        actors: [
          warrior(RING_C, RING[0], "wind"),
          foe(RING[0], { over: F.bleedDrop(RING[0]) }),
          foe(RING[1]),
          weak(RING[2], RING_C),
        ],
      }),
      scene({
        ground:
          F.areaFlash(RING_C) +
          fall(RING[0], RING_C) +
          F.stamp(RING[1], RING_C) +
          fall(RING[2], RING_C),
        actors: [
          warrior(RING_C, RING[0], "strike", { under: roundUnder(RING_C, RING) }),
          down(RING[0], { over: F.bleedDrop(RING[0]) }),
          foe(RING[1]),
          down(RING[2], { over: F.weakWeapon(RING[2], RING_C) }),
        ],
        air:
          F.round(RING_C, [RING[1]], "front") +
          printDown(RING[0], RING_C, F, 0.9) +
          printDown(RING[2], RING_C, F, 0.9) +
          RING.map((t) => float(t, "-27")).join(""),
      }),
      scene({
        Z: 2.4,
        ground:
          F2.areaFlash([110, 150]) +
          F2.slam([176, 116], [110, 150], rnd) +
          F2.stamp([150, 200], [110, 150]),
        actors: [
          warrior(
            [110, 150],
            [176, 116],
            "strike",
            {
              under: roundUnder(
                [110, 150],
                [
                  [176, 116],
                  [150, 200],
                ],
                F2,
              ),
            },
            F2,
          ),
          down([176, 116], { over: F2.bleedDrop([176, 116]) }),
          foe([150, 200]),
        ],
        air:
          F2.round([110, 150], [[150, 200]], "front") + printDown([176, 116], [110, 150], F2, 0.9),
      }),
      scene({
        actors: [warrior(RING_C, RING[0], "strike"), ...RING.map((t) => foe(t))],
      }),
    ],
    captions: [
      "Three foes: one Bleeding (the renderer's coral drop), one clean, one Weak (the dull weapon). The wind-up is the renderer's. Nothing of ours.",
      "The round smash on three; the two with a condition carry `knocked` and get A's fall with the print on the fallen body, the clean one the print on its standing body. Each judged alone, from its own hit. The flash is the renderer's.",
      "At 2.4x on two: the fallen one's print at 0.9 on the lying pose's near side, the standing one's where the arc passes it; the arc is one piece over both. The condition check is the server's; `knocked` per hit is the whole read.",
      "Failed (Hammer Mastery 4 or less, half the time): `spell-failed` on the Warrior, no hit, no `area`: the swing pose plays, and nothing of ours draws; the Warrior's own client plays only its sound. The lost adrenaline has no event: cut.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the wind-up", "the smash", "the close-up", "the other case"];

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

/** The kit on a floor: a smash with its print, a smash with the fall, a quake on one, a round smash on two. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([42, 92]),
    t1 = /** @type {Pt} */ ([98, 66]);
  const c2 = /** @type {Pt} */ ([150, 92]),
    t2 = /** @type {Pt} */ ([206, 66]);
  const c3 = /** @type {Pt} */ ([36, 186]),
    t3 = /** @type {Pt} */ ([92, 160]),
    n3 = /** @type {Pt} */ ([136, 196]);
  const c4 = /** @type {Pt} */ ([180, 190]),
    t4 = /** @type {Pt[]} */ ([
      [228, 166],
      [214, 212],
    ]);
  return scene({
    ground:
      F.areaFlash(c4) +
      F.stamp(t1, c1) +
      fall(t2, c2) +
      fall(t3, c3) +
      F.stamp(n3, t3, 2) +
      F.quake(t3, [n3], rnd) +
      t4.map((t) => F.stamp(t, c4)).join(""),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      down(t2, { bar: false }),
      warrior(c3, t3, "strike", { bar: false }),
      down(t3, { bar: false }),
      down(n3, { bar: false }),
      warrior(c4, t4[0], "strike", { bar: false, under: roundUnder(c4, t4) }),
      ...t4.map((t) => foe(t, { bar: false })),
    ],
    air: smashOn(c1, t1) + smashDown(c2, t2) + smashDown(c3, t3) + roundOn(c4, t4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a smash and print, a smash and fall, a quake on one, a round smash on two) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      "Heavenly act tone, the palest floor. The iron-dark slab and trail outline carry the print and the smash; the stamp's dark band and the crack's dark line carry the fall and the quake; the pale rims are what pale steel on pale floor cannot be.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Coast wet sand. The slab's lit top edge sits between the two greys; the crack's pale rim reads over the dark line. The round smash's lit edge is the brightest thing in the panel, as the whirl's was.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground, dark green. The lit edges and the stamp's pale rim do the work; the iron-dark slab holds its shape against the floor by its iron stroke and lit top edge, as the dark decals QA asked for.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall, the darkest floor. The crack is read by its pale rim alone, the slab by its lit edge and the gold star under it, the fall by the rim of the ring and the lit ticks. Nothing is lost at 1 px/unit (row 13).",
      HALL,
    ],
  ],
);

// 13 Reads apart, the stack, the 4v4, reduced motion --------------------------------------
{
  const apartTrio = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [28, 100],
      [66, 76],
    ],
    [
      [110, 100],
      [148, 76],
    ],
    [
      [190, 100],
      [228, 76],
    ],
  ]);
  const apart = scene({
    Z: 1,
    ground: apartTrio.map(([c, t]) => F1.stamp(t, c)).join("") + F1.stamp([120, 178], [60, 202]),
    actors: [
      {
        x: apartTrio[0][0][0],
        y: apartTrio[0][0][1],
        team: C.friend,
        bar: false,
        over: F1.axe(apartTrio[0][0], apartTrio[0][1], "strike"),
      },
      foe(apartTrio[0][1], { bar: false }),
      {
        x: apartTrio[1][0][0],
        y: apartTrio[1][0][1],
        team: C.friend,
        bar: false,
        over: F1.axe(apartTrio[1][0], apartTrio[1][1], "strike"),
      },
      foe(apartTrio[1][1], { bar: false }),
      warrior(apartTrio[2][0], apartTrio[2][1], "strike", { bar: false }, F1),
      foe(apartTrio[2][1], { bar: false }),
      warrior([60, 202], [120, 178], "strike", {}, F1),
      foe(F1.slid([120, 178], [60, 202])),
    ],
    air:
      F1.chop(apartTrio[0][0], apartTrio[0][1]) +
      F1.notch(apartTrio[0][1], apartTrio[0][0]) +
      F1.chop(apartTrio[1][0], apartTrio[1][1]) +
      F1.notch(apartTrio[1][1], apartTrio[1][0]) +
      F1.crit(apartTrio[1][1], apartTrio[1][0]) +
      smashOn(apartTrio[2][0], apartTrio[2][1], F1) +
      critSmash([60, 202], F1.slid([120, 178], [60, 202]), F1) +
      text(10, 122, "D: the wedge", 9, C.ink) +
      text(92, 122, "E: the crit mark", 9, C.ink) +
      text(176, 122, "F: the print", 9, C.ink) +
      text(144, 210, "the crit smash", 9, C.ink),
  });

  // The stack: Earth Shaker on three. The target wears Weakness and a Deep
  // Wound and is critted; one neighbour was already down, one wears a
  // knockdown-stopping stance; the Warrior wears a Strength stance.
  const sc = /** @type {Pt} */ ([44, 172]),
    st = /** @type {Pt} */ ([124, 136]),
    sDown = /** @type {Pt} */ ([196, 170]),
    sStance = /** @type {Pt} */ ([166, 72]);
  const stack = scene({
    ground: fall(st, sc),
    actors: [
      warrior(sc, st, "strike", { stance: true }),
      down(F.slid(st, sc), { over: F.stain(F.slid(st, sc)) + F.weakWeapon(F.slid(st, sc), sc) }),
      down(sDown),
      armed(sStance, sc, { stanceFade: 0.35 }),
    ],
    air:
      smashDown(sc, F.slid(st, sc), F, { heavy: true, elite: true }, 1.25) +
      F.crit(
        F.slid(st, sc),
        sc,
        1.25,
        add(add(F.slid(st, sc), [0, 1], F.u(5)), dir(st, sc), F.u(9)),
      ) +
      float(st, "-27"),
  });

  // The 4v4 at game zoom: a smash dropping one, a round smash on two, allies about.
  const crowd = scene({
    Z: 1,
    ground:
      F1.areaFlash([150, 150]) +
      fall([92, 96], [44, 120]) +
      F1.stamp([198, 128], [150, 150]) +
      F1.stamp([178, 192], [150, 150]),
    actors: [
      warrior([44, 120], [92, 96], "strike", {}, F1),
      down([92, 96]),
      warrior(
        [150, 150],
        [198, 128],
        "strike",
        {
          under: roundUnder(
            [150, 150],
            [
              [198, 128],
              [178, 192],
            ],
            F1,
          ),
        },
        F1,
      ),
      foe([198, 128]),
      foe([178, 192]),
      { x: 30, y: 196, team: C.friend, health: 0.6 },
      { x: 110, y: 50, team: C.friend, health: 0.9, cast: 0.5 },
      foe([222, 60], { enchanted: true }),
      foe([70, 60]),
    ],
    air:
      smashDown([44, 120], [92, 96], F1) +
      roundOn(
        [150, 150],
        [
          [198, 128],
          [178, 192],
        ],
        F1,
      ),
  });

  // Reduced motion: three stills, what each shape holds when nothing moves.
  const stills = scene({
    Z: 1,
    ground:
      F1.stamp([76, 64], [30, 90]) +
      fall([180, 70], [130, 96]) +
      fall([76, 176], [30, 200]) +
      F1.stamp([150, 196], [76, 176], 2) +
      F1.quake([76, 176], [[150, 196]], rnd),
    actors: [
      warrior([30, 90], [76, 64], "strike", { bar: false }, F1),
      foe([76, 64], { bar: false }),
      warrior([130, 96], [180, 70], "strike", { bar: false }, F1),
      down([180, 70], { bar: false }),
      warrior([30, 200], [76, 176], "strike", { bar: false }, F1),
      down([76, 176], { bar: false }),
      down([150, 196], { bar: false }),
    ],
    air:
      smashOn([30, 90], [76, 64], F1) +
      smashDown([130, 96], [180, 70], F1) +
      smashDown([30, 200], [76, 176], F1) +
      text(10, 118, "the smash, held", 9, C.ink) +
      text(120, 124, "the fall, held", 9, C.ink) +
      text(130, 160, "the quake, held", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit: D's wedge is a triangle driven in, E's crit mark a six-point flash at its tip, F's print a flat slab across the rim with its lit top edge. Below, the crit smash: E's mark at the print, from the hit's `critical`, one Warrior crit mark for axe and hammer (decision 1).",
      STUDY,
    ],
    [
      stack,
      "Earth Shaker on three. The target, Weak and Deep Wounded (the renderer's cues) and critted (E's mark at its print, under the renderer's tint and slide), fell under the elite smash. One neighbour was already down, one guarded (a spent guard, its ring fading): no crack to either.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at game zoom: a smash dropping one foe at the left, a round smash on two at the right with the renderer's flash under it, allies casting and standing by. Each hammer mark stays inside its own pair; the arc never reaches an ally.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: each shape held at its last frame. The smash is a trail and a print; the fall a ring with its ticks under the lying pose; the quake a crack between two fallen bodies. None of it depends on movement to read.",
      STUDY,
    ],
  ]);
}

// 14 The r+8 clamps, the foe due north -------------------------------------------------------
{
  const nc = /** @type {Pt} */ ([124, 180]),
    nt = /** @type {Pt} */ ([124, 96]);
  const smashNorth = scene({
    ground: F.stamp(nt, nc),
    actors: [warrior(nc, nt, "strike"), foe(nt)],
    air: smashOn(nc, nt) + F.barLine(nc) + F.barLine(nt),
  });
  const rc = /** @type {Pt} */ ([124, 150]),
    rf = /** @type {Pt[]} */ ([
      [124, 86],
      [184, 136],
      [64, 136],
    ]);
  const roundNorth = scene({
    ground: F.areaFlash(rc) + rf.map((t) => F.stamp(t, rc)).join(""),
    actors: [warrior(rc, rf[0], "strike", { under: roundUnder(rc, rf) }), ...rf.map((t) => foe(t))],
    air: roundOn(rc, rf) + F.barLine(rc) + rf.map((t) => F.barLine(t)).join(""),
  });
  const qc = /** @type {Pt} */ ([124, 190]),
    qt = /** @type {Pt} */ ([124, 126]),
    qn = /** @type {Pt[]} */ ([
      [124, 60],
      [194, 140],
    ]);
  const quakeNorth = scene({
    ground: fall(qt, qc) + qn.map((p) => F.stamp(p, qt, 2)).join("") + F.quake(qt, qn, rnd),
    actors: [warrior(qc, qt, "strike"), down(qt), ...qn.map((p) => down(p))],
    air:
      smashDown(qc, qt, F, { heavy: true, elite: true }, 1.25) +
      F.barLine(qc) +
      qn.map((p) => F.barLine(p)).join(""),
  });
  const bc = /** @type {Pt} */ ([124, 180]),
    bt = /** @type {Pt} */ ([124, 96]);
  const blockedNorth = scene({
    ground: fall(bt, bc),
    actors: [warrior(bc, bt, "strike"), down(bt, { stance: true })],
    air:
      F.smash(bc, bt, { stop: 0.78 }) +
      F.parry(bt, bc) +
      printDown(bt, bc, F, 0.9) +
      F.barLine(bc) +
      F.barLine(bt),
  });
  extraRow(
    rows.length + 2,
    "The r+8 clamps with the foe due north: the smash, the round smash, the quake, the blocked smash (dashed: each body's health bar line)",
    [
      [
        smashNorth,
        "The smash north: the run leaves the Warrior's bar column to the side, the hook climbs outside it and comes back in only above the band, onto the foe's near rim. A step, not a drop, and nothing crosses either dashed line.",
        STUDY,
      ],
      [
        roundNorth,
        "The round smash north: E's cap holds (ry at most BODY+2 u above the centre), so the arc skims under the north foe and its print stays on its near rim. The arc is thicker than E's whirl and still clears every dashed line.",
        STUDY,
      ],
      [
        quakeNorth,
        "The quake north: the cracks lie on the floor between feet, half a body out from each, and never rise; a neighbour due north gets its crack under the target's lying body, not through it. The elite smash is clamped as the plain one.",
        STUDY,
      ],
      [
        blockedNorth,
        "The blocked smash north: the trail stops at 0.78 against the parry, below the foe's rim; the fall and the print at 0.9 on the lying body. The parry is A's and sits at the hand; nothing of ours reaches the foe's bar.",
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
    "#5273 Warrior slice, Hammer Mastery board F: the knockdowns and adjacent smashes. The weight is the knockdown",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, reads apart 1 px/unit. Slice 1: rows 1-6 (the single knockdowns); slice 2: rows 7-11 (block-beaters, quake, round smashes). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} · iron dark ${STEEL.ironDark} (the print, the cracks) · haft ${F.AXE.haft} · head ${F.HAMMER.head} · face ${F.HAMMER.face} · crack rim ${STEEL.stance} · flash ${F.AXE.crit} (the crit mark, E's) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · stain ${STEEL.stain}, drop ${F.AXE.drop}, dull ${F.AXE.dull}, flake ${F.AXE.flake} the renderer's cues · lying pose, the hammer's ±0.7 u shake, crit tint and slide, area flash, floats: the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · smash 7 u (9 heavy), run under r+8, hook 20 u, lands 3 u low · print 9×5.2 u · fall is A's · quake crack 4 u + 1.4 u rim · round 5.4 u, 0.45 flat, capped at r+2 · renderer's flash 40 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-hammers-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
