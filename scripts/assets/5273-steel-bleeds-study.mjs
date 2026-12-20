// The Steel bleeds study board: Warrior slice of #5273, Axe Mastery board D,
// the wound chain: Executioner's Strike, Eviscerate, Dismember, Swift Chop,
// Decapitate, Axe Twist, Axe Rake, Agonizing Chop and Lacerating Chop. It
// opens the Axe line on top of the Strength boards A (the blows, #5441), B
// (the stances, #5448) and C (the signets and shouts, #5493), and adds the
// grammar the later Axe and Swordsmanship boards inherit: the chop (the
// axe's short heavy arc, read apart from the Strength edge), a wound opened
// (the cut held open on the near rim) and a wound cashed in (the axe worked
// into the renderer's stain, with its own payoff tell). Row 0 is the
// language, then a row of four beats per skill (the wind-up, the chop, the
// payoff, the other case), in two slices: the openers and the heavy chops
// (rows 1 to 5), then the cash-ins and the chop on the fallen (rows 6 to 9).
// Then the floors, and the reads-apart row with the stack, a 4v4 at game
// zoom and the reduced-motion stills. The shapes live in
// `steel-axe-vocab.mjs` on top of board A's `steel-study-vocab.mjs`;
// `node scripts/assets/5273-steel-bleeds-study.mjs` writes
// docs/art/5273-steel-bleeds-study.png.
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
import { steelAxeVocab } from "./steel-axe-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelAxeVocab(S);
const D2 = steelAxeVocab(2.4); // the close-ups
const D1 = steelAxeVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, rot } = D;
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
  const V = steelAxeVocab(Z);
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

/** The Warrior at `c` facing `t`, weapon posed. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest" | "low"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = D) =>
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
const armed = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "rest", true) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([70, 142]);
const FOE = /** @type {Pt} */ ([142, 116]);
const AWAY = /** @type {Pt} */ (rot(dir(CASTER, FOE), -0.9)); // the runner's direction of travel
const C2 = /** @type {Pt} */ ([64, 156]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([150, 110]);

/** A foe already wearing a Deep Wound: the renderer's stain at the centre. @param {Pt} t */
const wounded = (t, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: V.stain(t) + (more.over ?? "") });
/** A Strength Warrior, board A's sword, for the reads apart. @param {Pt} c @param {Pt} t */
const swordsman = (c, t, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    bar: false,
    over: V.weapon(c, t, "strike"),
  });
/** The chop's bite on a body on the floor. @param {Pt} t @param {Pt} c */
const lowNotch = (t, c, V = D) => V.notch(t, c, 0.9, add(t, [0, 1], V.u(6)));
/** A cash-in landing: the chop, the notch, the head lodged in the stain. @param {Pt} c @param {Pt} t */
const cashIn = (c, t, V = D) => V.chop(c, t) + V.notch(t, c) + V.lodged(t, c);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const cL = /** @type {Pt} */ ([44, 150]),
    fL = /** @type {Pt} */ ([100, 118]);
  const cR = /** @type {Pt} */ ([152, 150]),
    fR = /** @type {Pt} */ ([208, 118]);
  rows.push({
    name: "The axe: a short heavy chop that comes down and stays in the body. It opens a wound, or it works into one already there. Nothing travels.",
    beats: [
      scene({
        ground: D.stamp(fL, cL) + D.stamp(fR, cR),
        actors: [swordsman(cL, fL), foe(fL), warrior(cR, fR, "strike"), foe(fR)],
        air: D.edge(cL, fL) + D.bite(fL, cL) + D.chop(cR, fR) + D.notch(fR, cR),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER) + D.opener(FOE, CASTER),
      }),
      scene({
        actors: [warrior(cL, fL, "strike"), wounded(fL), warrior(cR, fR, "strike"), wounded(fR)],
        air: cashIn(cL, fL) + D.twist(fL, cL) + cashIn(cR, fR) + D.rake(fR, cR),
      }),
      scene({
        ground: D.slam(fR, cR, rnd),
        actors: [
          warrior(cL, fL, "strike"),
          wounded(fL, { cast: 0.6 }),
          warrior(cR, fR, "low"),
          foe(fR, { down: true }),
        ],
        air:
          cashIn(cL, fL) +
          D.wrench(fL, cL) +
          D.chop(cR, fR, { low: true }) +
          lowNotch(fR, cR) +
          D.lacerate(fR, cR),
      }),
    ],
    captions: [
      "The chop beside board A's blow. The Strength edge is a wide flat fan sweeping past the foe; the axe comes down from over the shoulder on a short steep arc, thick at the heel, and stops in the body on a hooked beard. Its bite is a wedge driven in, not a chevron.",
      "A wound opened: the cut held open on the near rim along the chop, both lips lit, three dark drops thrown on past the body. The renderer's Deep Wound stain sits at the centre, round and beating; the opener is long and on the rim, so the two never read as one.",
      "A wound cashed in: the axe head lodged in the renderer's stain, haft out to the Warrior. Then the payoff, the one thing that differs: the twist (Weakness), a three-quarter turn round the head; the rake (Crippled), three scores down to a scuff at the feet.",
      "The wrench (an interrupt): the haft levered back, two jolt ticks, a spark at the foe's hand where its skill broke; no crossed blades (board A's parry). The laceration (Bleeding): the chop low on the fallen, three short light-red nicks, a bleed, not a wound.",
    ],
  });
}

// 1 Executioner's Strike ------------------------------------------------------------------
{
  rows.push({
    name: "Executioner's Strike (7 adrenaline, 0 s): +39. The plain heavy chop, the baseline the wound chops read against.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.chop(CASTER, FOE, { heavy: true }) + D.notch(FOE, CASTER, 1.2) + float(FOE, "-39"),
      }),
      scene({
        Z: 2.4,
        ground: D2.stamp(T2, C2, 1.4),
        actors: [warrior(C2, T2, "strike", {}, D2), foe(T2)],
        air: D2.chop(C2, T2, { heavy: true }) + D2.notch(T2, C2, 1.2),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up is the renderer's axe pose (weapon-pose.ts swings the axe heavier than the sword) and nothing of ours: an attack's cast hook never draws (cast-beats.ts). Every chop here starts so; the axe drawn is the study's stand-in.",
      "The heavy chop: the arc thickened, the wedge at 1.2, and board A's heavy stamp at 1.4, because adrenaline is weight. No rider. The 39 is the red float's, never the art's.",
      "Close-up, 2.4x. The arc pivots on the raised shoulder, so it comes down; it ends where the head bit, on the beard's hook. The wedge's lit upper face points the way the chop drove. The stamp is board A's, unchanged.",
      "Blocked or missed: no hit, so no impact plays; the renderer floats the word over the wind-up. Every row's blocked case is this one except Swift Chop's.",
    ],
  });
}

// 2 Eviscerate ---------------------------------------------------------------------------------
{
  rows.push({
    elite: true,
    name: "Eviscerate (elite, 8 adrenaline, 0 s): +38 and a 17 s Deep Wound. The opener at its fullest.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air:
          D.chop(CASTER, FOE, { heavy: true, elite: true }) +
          D.notch(FOE, CASTER, 1.2) +
          D.opener(FOE, CASTER) +
          float(FOE, "-38"),
      }),
      scene({
        Z: 2.4,
        actors: [warrior(C2, T2, "strike", {}, D2), wounded(T2, {}, D2)],
        air: D2.notch(T2, C2, 1.2) + D2.opener(T2, C2),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air:
          D.chop(CASTER, FOE, { heavy: true, elite: true }) +
          D.notch(FOE, CASTER, 1.2) +
          D.opener(FOE, CASTER),
      }),
    ],
    captions: [
      "The wind-up. 0 s: the chop starts at once. The elite has no mark of its own before the hit.",
      "The chop with the elite's gold hairline inside its arc, the heavy stamp, and the opener: `applied` holds deep-wound. The renderer's stain lands the same frame at the centre; the cut is ours, on the rim. The opener holds 400 ms, then fades over 200.",
      "Close-up, 2.4x: the opener and the stain side by side. The stain is round, at the centre, beating; the cut is long, on the near rim, along the chop, its lips lit and apart. A glance tells them apart, and the stain stays after the cut has gone.",
      "A foe already wounded: the server sends status-applied on a refresh too (effects.ts), so the opener plays again over the stain. Right: the wound was reopened, and its timer reset.",
    ],
  });
}

// 3 Dismember ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Dismember (5 adrenaline, 0 s): if it hits, a 17 s Deep Wound. The opener with no bonus damage.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER) + D.opener(FOE, CASTER),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "rest"), wounded(FOE)],
        air: D.opener(FOE, CASTER, 0.45),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), foe(FOE)],
        air: float(FOE, "Missed", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up, as every chop's.",
      "The chop at plain weight (stamp 1, wedge 1), and the opener. Dismember adds no damage, so it is Eviscerate's look without the hairline and the heavy stamp: the wound is the whole skill, and the opener carries it.",
      "The end: the opener fades out over 200 ms after its 400 ms hold, and the renderer's stain stays for the 17 s, beating. Nothing of ours is worn: the condition's look is the renderer's (body-conditions.ts), never repainted.",
      "Blocked or missed: no hit, no wound, nothing; the renderer's word. 'If it hits' is the whole condition, and a hit is the only thing that draws.",
    ],
  });
}

// 4 Swift Chop ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Swift Chop (5e, 0 s, 4 s): +16; if blocked, the foe takes 16 and a 20 s Deep Wound. The quick chop that wounds on a block.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 0.8),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER)],
        air: D.chop(CASTER, FOE, { quick: true }) + D.notch(FOE, CASTER, 0.9) + float(FOE, "-16"),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE, { stance: true })],
        air:
          D.chop(CASTER, FOE, { quick: true, stop: 0.5 }) +
          D.opener(FOE, CASTER) +
          float(FOE, "Blocked  -16", FLOAT_INFO),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER)],
        air: float(FOE, "Missed", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up. The energy chop of the line, at 4 s: the one a Warrior swings most, so it reads lightest.",
      "Unblocked: the quick chop, a shorter, thinner arc, the wedge at 0.9, board A's light stamp at 0.8. Nothing else: the +16 is the float's.",
      "Blocked: the arc stops halfway, on the guard, and the opener plays anyway: the catalog's onBlocked sends damage and status-applied deep-wound, so the block makes a hit with `applied` deep-wound. 'Blocked' floats either way; the cut is the tell.",
      "Missed (or dodged): no hit, no impact, nothing beyond the word. `attack-blocked` alone makes no hit either: the blocked case above plays only because of onBlocked's own events.",
    ],
  });
}

// 5 Decapitate ---------------------------------------------------------------------------------
{
  const n1 = /** @type {Pt} */ ([212, 76]);
  const n2 = /** @type {Pt} */ ([206, 170]);
  rows.push({
    elite: true,
    name: "Decapitate (elite, 7 adrenaline, loses all): unblockable, always critical, +65, a 17 s Deep Wound, the Warrior's Energy lost; a kill Weakens foes nearby for 8 s.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike", { over: D.drain(CASTER, FOE) }), wounded(FOE)],
        air:
          D.chop(CASTER, FOE, { heavy: true, elite: true, high: true }) +
          D.notch(FOE, CASTER, 1.3) +
          D.opener(FOE, CASTER) +
          D.headsman(FOE, CASTER) +
          float(FOE, "-65"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 2),
        actors: [
          warrior(CASTER, FOE, "strike"),
          foe(FOE, { down: true }),
          armed(n1, FOE, { over: D.weakWeapon(n1, FOE) }),
          armed(n2, FOE, { over: D.weakWeapon(n2, FOE) }),
        ],
        air: D.headsman(FOE, CASTER, true) + D.bystander(FOE, n1, FOE) + D.bystander(FOE, n2, FOE),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), foe(FOE)],
        air: float(FOE, "Missed", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up. The adrenaline it costs and loses is not on the client's frame (adrenaline-gained is dropped from the wire), so nothing of ours marks the price before the hit.",
      "The execution: the arc from higher, hairline and heavy, the opener, and the headsman's line, a level lit cut across the neck under a pale flash: the crit is part of the look, as every hit is critical. Dim-blue motes off the hand: `casterLost`, only if it had Energy.",
      "The kill (the hit's `dead`): the line runs clean through, the stamp closes to a full ring. Each Weakened bystander is its own hit with `targeted` false: an iron thread from the dead foe to its weapon hand, never a ring. No foe near: the kill alone.",
      "Missed or dodged: unblockable, but not unmissable. No hit, so no impact: the Energy its onFailedToHit drains shows only on the bar. Nothing is drawn for the adrenaline either way.",
    ],
  });
}

// 6 Axe Twist ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Axe Twist (5 adrenaline, 0 s): on a foe with a Deep Wound, +21 and Weakness for 20 s. The first cash-in.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), wounded(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE, { over: D.weakWeapon(FOE, CASTER) })],
        air: cashIn(CASTER, FOE) + D.twist(FOE, CASTER) + float(FOE, "-21"),
      }),
      scene({
        Z: 2.4,
        actors: [
          warrior(C2, T2, "strike", {}, D2),
          wounded(T2, { over: D2.weakWeapon(T2, C2) }, D2),
        ],
        air: D2.notch(T2, C2) + D2.lodged(T2, C2) + D2.twist(T2, C2),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER),
      }),
    ],
    captions: [
      "The wind-up at a wounded foe: the stain on it is the renderer's. The client does not know the wound is there when the chop lands (the hit carries no 'had a Deep Wound'), so the cash-in keys on its consequence.",
      "The cash-in: the chop, the head lodged in the stain, and the twist round it, because `applied` holds weakness. The foe's weapon goes dull: that is the renderer's Weakness cue, not ours. The plain stamp: the bonus is the float's.",
      "Close-up, 2.4x. The twist is a three-quarter steel turn round the lodged head, ending in a lit arrowhead. It sits on the stain at the centre, where no opener goes. A foe already Weakened is sent status-applied again, so the twist still plays.",
      "No Deep Wound: no Weakness in `applied`, so the plain chop at weight 1, no lodged head, no twist. The board's rule for every cash-in: without its payoff field, the chop is the chop.",
    ],
  });
}

// 7 Axe Rake ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Axe Rake (5 adrenaline, 0 s): on a foe with a Deep Wound, +14 and Crippled for 15 s. The cash-in that takes the legs.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), wounded(FOE)], air: D.motion(FOE, AWAY) }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air: cashIn(CASTER, FOE) + D.rake(FOE, CASTER) + float(FOE, "-14"),
      }),
      scene({
        ground: D.crippleDust(FOE, AWAY),
        actors: [warrior(CASTER, FOE, "rest"), wounded(FOE)],
        air: D.motion(FOE, AWAY),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER),
      }),
    ],
    captions: [
      "The wind-up at a wounded runner. Rake does not care that it runs; the panel shows it so the cripple has somewhere to show.",
      "The cash-in: the lodged head, then the rake, because `applied` holds crippled: three scores dragged down the body from the stain to a scuff on the floor at its feet. The rake goes down, the twist goes round: the two cash-ins never share a direction.",
      "After: the renderer's Crippled dust behind the moving feet, its own cue, drawn only while it moves. Ours has gone with the impact. A foe already Crippled is sent status-applied again, so the rake still plays.",
      "No Deep Wound: no crippled in `applied`, the plain chop. As Axe Twist's.",
    ],
  });
}

// 8 Agonizing Chop ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Agonizing Chop (6 adrenaline, 1 s): +17; on a foe with a Deep Wound, interrupts. The cash-in that wrenches.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind", { cast: 0.6 }), wounded(FOE, { cast: 0.4 })] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air: cashIn(CASTER, FOE) + D.wrench(FOE, CASTER) + float(FOE, "-17"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), wounded(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER) + float(FOE, "-17"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { cast: 0.4 })],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER) + float(FOE, "-17"),
      }),
    ],
    captions: [
      "One second of wind-up, the cast bar filling, still no cast art: an attack's hook never draws. The foe, wounded, is casting or mid-swing: the only case where the payoff can play.",
      "The wrench, because the hit carries `interrupted`: the lodged head, the haft levered back, two jolt ticks, and the spark at the foe's hand where its skill or swing broke. The renderer's word and the cut cast bar are its own.",
      "Wounded but neither casting nor swinging: the server tries the interrupt and sends interrupt-missed, no `interrupted`, so the plain chop plays. No render-only 'wounded' field is added (decision 2): the interrupt is the rider, and nothing else shows.",
      "Casting or swinging but not wounded: no interrupt, the plain chop. The cast bar or swing runs on.",
    ],
  });
}

// 9 Lacerating Chop ---------------------------------------------------------------------------------
{
  rows.push({
    name: "Lacerating Chop (5 adrenaline, 0 s): +17; on a knocked-down foe, Bleeding for 17 s. The chop on the fallen.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "low"), foe(FOE, { down: true })] }),
      scene({
        actors: [warrior(CASTER, FOE, "low"), foe(FOE, { down: true, over: D.bleedDrop(FOE) })],
        air:
          D.chop(CASTER, FOE, { low: true }) +
          lowNotch(FOE, CASTER) +
          D.lacerate(FOE, CASTER) +
          float(FOE, "-17"),
      }),
      scene({
        Z: 2.4,
        actors: [warrior(C2, T2, "low", {}, D2), foe(T2, { down: true, over: D2.bleedDrop(T2) })],
        air: D2.notch(T2, C2, 0.9, add(T2, [0, 1], D2.u(6))) + D2.lacerate(T2, C2),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.chop(CASTER, FOE) + D.notch(FOE, CASTER) + float(FOE, "-17"),
      }),
    ],
    captions: [
      "The axe held low over a foe already on the floor: the lying pose is the renderer's (lying-pose.ts), never repainted. That it is down is the server's knowledge; the hit's `knocked` is set only when this strike knocks down, so the look never reads it.",
      "The chop brought down onto the body, the wedge low on it, and the laceration, because `applied` holds bleeding: three short light-red nicks across the chop. No stamp: the weight already landed. The coral drop beside it is the renderer's Bleeding cue.",
      "Close-up, 2.4x. The nicks are short, parallel and light red: a bleed, many shallow cuts. The opener is one long dark cut held open. The two never stand for each other, and the renderer's drop falls apart from both.",
      "A standing foe: no bleeding in `applied`, so the plain chop at chest height with its stamp. +17 either way; the float says it.",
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
const HEADS = ["the wind-up", "the chop", "the payoff", "the other case"];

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

/** The kit on a floor: a heavy chop and its stamp, an opener, a twist, a laceration. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([42, 92]),
    t1 = /** @type {Pt} */ ([98, 66]);
  const c2 = /** @type {Pt} */ ([150, 92]),
    t2 = /** @type {Pt} */ ([206, 66]);
  const c3 = /** @type {Pt} */ ([42, 190]),
    t3 = /** @type {Pt} */ ([98, 164]);
  const c4 = /** @type {Pt} */ ([150, 190]),
    t4 = /** @type {Pt} */ ([206, 164]);
  return scene({
    ground: D.stamp(t1, c1, 1.4) + D.stamp(t2, c2),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      wounded(t2, { bar: false }),
      warrior(c3, t3, "strike", { bar: false }),
      wounded(t3, { bar: false }),
      warrior(c4, t4, "low", { bar: false }),
      foe(t4, { down: true, over: D.bleedDrop(t4) }),
    ],
    air:
      D.chop(c1, t1, { heavy: true }) +
      D.notch(t1, c1, 1.2) +
      D.chop(c2, t2) +
      D.notch(t2, c2) +
      D.opener(t2, c2) +
      cashIn(c3, t3) +
      D.twist(t3, c3) +
      D.chop(c4, t4, { low: true }) +
      lowNotch(t4, c4) +
      D.lacerate(t4, c4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a heavy chop and its stamp, an opener, a twist, a laceration) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: board A's risk, pale steel on pale stone, and the iron outline answers it again: the chop's arc and the wedge hold by their iron. The wound reds and the brown haft are the darkest marks and read best here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the stamp's band is the weight, the twist's lit turn separates from the sand because its iron sits between. The light-red nicks hold on the fallen body's dark grey, not on the sand.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the dark reds sink, so the opener's two lit lips carry it, and the twist's lit arrowhead carries the cash-in (the dark-decals rule, #5273 QA). The stamp's rim, as on board A.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the chop's arc is the brightest line on screen for its frame, the lips and the twist read whole. The stain under the twist is darker than the floor, so the lodged head's steel stands on it.`,
      HALL,
    ],
  ],
);

{
  // Apart from: the Strength blow and the axe chop at game zoom, and the
  // renderer's Deep Wound beside the opener.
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
    ground: D1.stamp(b1, a1) + D1.stamp(b2, a2),
    actors: [
      swordsman(a1, b1, D1),
      foe(b1, { bar: false }),
      { x: a2[0], y: a2[1], team: C.friend, bar: false, over: D1.axe(a2, b2, "strike") },
      foe(b2, { bar: false }),
      { x: a3[0], y: a3[1], team: C.friend, bar: false, over: D1.axe(a3, b3, "rest") },
      wounded(b3, { bar: false }, D1),
      { x: a4[0], y: a4[1], team: C.friend, bar: false, over: D1.axe(a4, b4, "strike") },
      wounded(b4, { bar: false }, D1),
    ],
    air:
      D1.edge(a1, b1) +
      D1.bite(b1, a1) +
      D1.chop(a2, b2) +
      D1.notch(b2, a2) +
      D1.chop(a4, b4) +
      D1.notch(b4, a4) +
      D1.opener(b4, a4) +
      text(30, 118, "Strength blow", 9, C.ink) +
      text(150, 118, "axe chop", 9, C.ink) +
      text(14, 212, "the renderer's wound", 9, C.ink) +
      text(140, 212, "the opener on it", 9, C.ink),
  });

  // The stack: an Axe Rake on a foe wearing all four, a Warrior in a stance.
  const w = /** @type {Pt} */ ([66, 146]),
    t = /** @type {Pt} */ ([150, 112]);
  const stack = scene({
    ground: D.crippleDust(t, AWAY) + D.stamp(t, w),
    actors: [
      warrior(w, t, "strike", { stance: true }),
      wounded(t, { over: D.bleedDrop(t) + D.weakWeapon(t, w) }),
    ],
    air: cashIn(w, t) + D.rake(t, w) + D.motion(t, AWAY),
  });

  // 4v4 at game zoom: a Decapitate kill with two bystanders, an opener.
  const fr = /** @type {Pt[]} */ ([
    [50, 190],
    [24, 140],
    [60, 100],
    [24, 56],
  ]);
  const en = /** @type {Pt[]} */ ([
    [110, 120],
    [108, 172],
    [180, 140],
    [170, 205],
  ]);
  const crowd = scene({
    Z: 1,
    ground: D1.stamp(en[0], fr[2]) + D1.stamp(en[1], fr[0], 2),
    actors: [
      { x: fr[0][0], y: fr[0][1], team: C.friend, over: D1.axe(fr[0], en[1], "strike") },
      { x: fr[1][0], y: fr[1][1], team: C.friend },
      { x: fr[2][0], y: fr[2][1], team: C.friend, over: D1.axe(fr[2], en[0], "strike") },
      { x: fr[3][0], y: fr[3][1], team: C.friend, cast: 0.5 },
      wounded(en[0], {}, D1),
      foe(en[1], { down: true }),
      foe(en[2], { over: D1.weakWeapon(en[2], en[1]) }),
      foe(en[3], { over: D1.weakWeapon(en[3], en[1]) }),
    ],
    air:
      D1.chop(fr[2], en[0]) +
      D1.notch(en[0], fr[2]) +
      D1.opener(en[0], fr[2]) +
      D1.headsman(en[1], fr[0], true) +
      D1.bystander(en[1], en[2], en[1]) +
      D1.bystander(en[1], en[3], en[1]),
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
    ground:
      D1.stamp(p[0][1], p[0][0], 1.4) + D1.stamp(p[1][1], p[1][0]) + D1.stamp(p[2][1], p[2][0]),
    actors: [
      {
        x: p[0][0][0],
        y: p[0][0][1],
        team: C.friend,
        bar: false,
        over: D1.axe(p[0][0], p[0][1], "strike"),
      },
      foe(p[0][1], { bar: false }),
      {
        x: p[1][0][0],
        y: p[1][0][1],
        team: C.friend,
        bar: false,
        over: D1.axe(p[1][0], p[1][1], "strike"),
      },
      wounded(p[1][1], { bar: false }, D1),
      { x: p[2][0][0], y: p[2][0][1], team: C.friend, bar: false },
      wounded(p[2][1], { bar: false }, D1),
    ],
    air:
      D1.chop(p[0][0], p[0][1], { heavy: true }) +
      D1.notch(p[0][1], p[0][0], 1.2) +
      D1.chop(p[1][0], p[1][1]) +
      D1.notch(p[1][1], p[1][0]) +
      D1.opener(p[1][1], p[1][0]) +
      cashIn(p[2][0], p[2][1], D1) +
      D1.twist(p[2][1], p[2][0]) +
      text(30, 170, "the chop", 9, C.ink) +
      text(108, 170, "the opener", 9, C.ink) +
      text(188, 170, "the cash-in", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit. Top: board A's blow is a wide flat fan past the foe, the axe a short steep arc that stops in it, a wedge for a chevron. Bottom: the renderer's Deep Wound is a round stain at the centre; the opener a long lit cut on the near rim beside it.",
      STUDY,
    ],
    [
      stack,
      "The stack: an Axe Rake on a foe in a Deep Wound (stain), Bleeding (drop), Weakness (dull weapon) and Crippled (dust), from a Warrior in a stance (the pale ring). Each cue has its own place; the rake runs down the centre between them, gone in a frame.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit. A Decapitate kill: the line through, the full ring, two iron threads to the Weakened bystanders' dull weapons. Beside it an Eviscerate opens a wound. Both read in a frame without the floats.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel, no fade. The chop is arc, wedge and stamp; the opener is the cut held its 400 ms, then gone; the cash-in is the lodged head and its tell. The headsman's line and the threads hold the same way. Nothing shakes.",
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
    "#5273 Warrior slice, Axe Mastery board D: the wound chain. The axe stays in: it opens a wound or works one",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, reads apart 1 px/unit. Slice 1: rows 1-5 (openers, heavy chops); slice 2: rows 6-9 (cash-ins, the fallen). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} · haft ${D.AXE.haft} (the handle) · wound ${STEEL.wound} on stain ${STEEL.stain} (the opener) · nick ${D.AXE.nick} (the laceration) · drain ${D.AXE.drain} (Decapitate's Energy)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · elite ${STEEL.eliteGold} the hairline, the headsman's line · flash ${D.AXE.crit} the fixed crit · drop ${D.AXE.drop}, dull ${D.AXE.dull}, dust ${D.AXE.dust} the renderer's cues`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the chop pivots 8 u above the shoulder (18 Decapitate), 7 u heel, 4.5 u beard · the wedge 6 by 7 u · the opener 13 u on the near rim · the stamp board A's: 1, 1.4 heavy, 2 the kill`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-bleeds-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
