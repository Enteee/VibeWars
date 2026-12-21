// Study board for #5599: the Warrior's Tactics, board K, the stances and the
// blows (Healing Signet, Balanced Stance, Steady Stance, Soldier's Stance,
// Soldier's Speed, Thrill of Victory, Desperation Blow, Soldier's Strike,
// Drunken Blow, Shove). It sits on board J's blocks
// (`5273-steel-blocks-study.mjs`), B's stance band, C's breath and the boards
// under H, and adds, through `steel-footing-vocab.mjs`, the footing: a sole
// in B's band for the stances that keep the Warrior up, the drill's lit and
// dim for the two that run full only under a shout or chant, the self-fall
// (A's fall on the Warrior's own body, in the blow's own strike) and the
// push (Shove). Row 0 is the family language, rows 1-10 the skills (slice 1
// rows 1-5, slice 2 rows 6-10), then the floors, the reads apart, the stack
// with reduced motion, the r+8 clamps with the foe due north of the Warrior
// and a neighbour on every side, and the foe due south.
//
// Output: docs/art/5273-steel-footing-study.png. Run from the repo root:
// node scripts/assets/5273-steel-footing-study.mjs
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
import { steelFootingVocab } from "./steel-footing-vocab.mjs";
import { holyMendVocab } from "./holy-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-footing-vocab.mjs").FootKind} FootKind */

const S = 2;
const PW = 250;
const PH = 220;
const K = steelFootingVocab(S);
const K2 = steelFootingVocab(2.6); // the close-ups
const K1 = steelFootingVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = K;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const CAST = "#ffd9a0";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, enchanted?: boolean, bar?: boolean, health?: number, bleed?: boolean,
 *   fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the brass ring and the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelFootingVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.bleed) s += V.bleedDrop([x, y]);
  if (o.enchanted) s += V.enchantRing([x, y]);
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
// Shove is a touch skill: the foe stands adjacent.
const NEAR = /** @type {Pt} */ ([156, 118]);

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * `band` draws B's stance band (a stance is worn).
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = K) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    band: true,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** The Warrior lying: the renderer's knockdown pose, no weapon, no band. @param {Pt} c @param {Partial<Actor>} [more] */
const lying = (c, more = {}) =>
  /** @type {Actor} */ ({ x: c[0], y: c[1], team: C.friend, down: true, ...more });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `t`, the blade out toward `c`. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = K) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A friend at `p`, with nothing of ours. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, more = {}) => /** @type {Actor} */ ({ x: p[0], y: p[1], team: C.friend, ...more });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** B's taking beat: a pale ring leaving the band once, 150 ms. @param {Pt} c */
const taken = (c, V = K) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(BODY + 4.5))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(V.u(1))}" stroke-opacity="0.55"/>`;

/** B's plain run-out: the mark at the middle of its 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** The renderer's cast bar under a body, `k` 0..1 full. @param {Pt} c */
const castBar = (c, k, Z = S) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${CAST}"/>`
  );
};
/** The renderer's cast glow at the weapon hand. @param {Pt} c @param {Pt} t */
const castGlow = (c, t, V = K) => {
  const h = V.hand(c, t);
  return `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(V.u(4.5))}" fill="${CAST}" fill-opacity="0.35"/>`;
};

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** A's blow on the foe: the edge, the bite and the stamp at `k`. @param {Pt} c @param {Pt} t */
const blow = (c, t, k = 1, o = {}, V = K) =>
  V.edge(c, t, o) + V.stamp(t, c, k) + V.bite(t, c, k > 1 ? 1.2 : 1);

/**
 * The heavy blow's marks on the foe once the Warrior is down: the stamp at
 * 1.4 and the bite, the edge already gone with the swing. @param {Pt} c @param {Pt} t
 */
const heavy = (c, t, V = K) => V.stamp(t, c, 1.4) + V.bite(t, c, 1.2);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([66, 104]),
    b = /** @type {Pt} */ ([184, 104]);
  const l = /** @type {Pt} */ ([66, 128]),
    r = /** @type {Pt} */ ([186, 128]);
  const up = /** @type {Pt} */ ([0.6, -0.8]);
  rows.push({
    name: "Steel, the footing: a sole in B's band for the stances that keep the Warrior up, the drill lit by a shout, the self-fall and the push",
    beats: [
      scene({
        Z: 2.6,
        actors: [
          warrior(a, add(a, [-1, -0.4], 60), "rest", K2.footing(a, "balanced"), {}, K2),
          warrior(b, add(b, [1, -0.4], 60), "rest", K2.footing(b, "steady"), {}, K2),
        ],
        air: note(42, 208, "Balanced") + note(166, 208, "Steady"),
      }),
      scene({
        actors: [
          warrior(l, add(l, up, 60), "rest", K.drill(l, up, "teeth", { lit: true })),
          warrior(r, add(r, up, 60), "rest", K.drill(r, up, "teeth", { lit: false })),
        ],
        air: note(22, 206, "worn holds a shout") + note(148, 206, "no shout or chant"),
      }),
      scene({
        ground: K.selfFall(ME, FOE, prng(11)),
        actors: [lying(ME), foe(FOE)],
        air: heavy(ME, FOE),
      }),
      scene({
        ground: K.fall(NEAR, ME, prng(12), [ME]),
        actors: [warrior(ME, NEAR, "rest", ""), foe(NEAR)],
        air: K.push(ME, NEAR),
      }),
    ],
    captions: [
      "The footing mark, 2.6x: an iron-outlined steel sole along the bottom of B's band. Balanced has a cleat at each end, two feet set apart; Steady one anchor in the middle and the gold hairline. Only the bottom: the diagonals are B's plate, the flanks J's guards.",
      "The drill: B's teeth (Soldier's Stance) or B's stride (Soldier's Speed), lit with a spark-white tick at each tip while `worn` holds a shout or chant, at 40% while it does not. A state, never an amount: nothing says how much faster.",
      "The self-fall: Desperation Blow's bite on the foe and A's fall on the Warrior, in one strike. The Warrior is a hit with `knocked` in its own message; its fall lands on its own feet, ticks thrown away from the foe, with no lead-in from anywhere.",
      "The push: Shove's hit. H's faint lead-in from the hand, then a short blunt level ram ending on a flat palm pressed to the near rim, the elite's gold hairline along it; A's fall under the foe on `knocked`. No fan, no hook, no slab.",
    ],
  });
}

// 1 Healing Signet -----------------------------------------------------------------
{
  rows.push({
    name: "Healing Signet (signet, 2 s, 4 s): heal for 154; you have -40 armor while using this skill. The planted cast, then C's breath",
    beats: [
      scene({
        actors: [
          warrior(ME, FOE, "rest", "", { band: false, health: 0.55, over: castGlow(ME, FOE) }),
          foe(FOE),
        ],
        air: castBar(ME, 0.35),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", "", { band: false, health: 0.45, over: castGlow(ME, FOE) }),
          swinging(FOE, ME),
        ],
        air: castBar(ME, 0.7) + float(ME, "-52", FLOAT_HARM),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", K.breath(ME, FOE, 0.5), { band: false, health: 0.8 }),
          foe(FOE),
        ],
        air: float(ME, "+154", FLOAT_HEAL),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", "", { band: false, health: 1 }), foe(FOE)],
        air: note(18, 206, "full health: no heal event"),
      }),
    ],
    captions: [
      "The cast, 2 s: the renderer's cast bar and glow at the hand (`CastFrame.beat`), and nothing of ours. The cast beat is what says 'planted' for the whole activation; the -40 armor status has an icon but no worn look of ours.",
      "A blow during the cast: the -40 armor is in the bigger red float and nowhere else. `healing-signet-armor` is a `whileActivating` status: `ownStatusesOf` does not walk it, so no `onBody` exists. Walking it is the developer's card.",
      "The heal: C's breath at the caster, three steel strokes drawn in to the chest from the shield side, on the caster's hit with `healed`, over the green float. The 154 never scales it.",
      "At full health no `heal` event comes. The strike still plays at the caster (`onCaster`, no hit), so the art reads the caster's `healed` and paints nothing: a breath with nothing to give would lie. The cast completing carries it.",
    ],
  });
}

// 2 Balanced Stance ----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, a = 1) => K.footing(c, "balanced", { a });
  rows.push({
    name: "Balanced Stance (5e, 30 s): for 17.6 s, you cannot be knocked down and take no extra damage from critical hits. The two-cleated sole",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)],
        air: K.smash(FOE, ME) + K.print(ME, FOE) + float(ME, "-38", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)],
        air: K.crit(ME, FOE) + float(ME, "-29", FLOAT_HARM),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 }), foe(FOE)] }),
    ],
    captions: [
      "Taken: a stance has no cast, so the band and the sole appear at once with B's pale ring, 150 ms. A level steel sole along the band's bottom with a cleat at each end: two feet set apart, the Warrior planted.",
      "A foe's hammer knocks: the knockdown is stopped and no event is sent at all (effects.ts:2824-2829 pushes `status-removed` only for a status that ends on the stop). The foe's own smash plays; the Warrior stays up. The sole is the read.",
      "A critical on the bearer: the blow is still `critical` (weapon-attack.ts:766-770), so the attacker's crit mark plays, here E's, and does not lie: it was a crit, only without the extra damage. The smaller float says the rest.",
      "Run out, or a new stance taken: B's plain fade, 300 ms. A stopped knockdown never ends it, so there is no stop beat to draw. A knockdown-prevented event would be the developer's card, not this board's.",
    ],
  });
}

// 3 Steady Stance ------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, a = 1) => K.footing(c, "steady", { a });
  const fe = /** @type {Partial<Actor>} */ ({ fade: 0.75 });
  rows.push({
    name: "Steady Stance (elite, 5e, 4 s): for 10 s, the next time you would be knocked down you gain adrenaline and Energy instead. The anchor",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(mark(ME))), swinging(FOE, ME, fe)],
        air: K.glint(ME, FOE) + float(ME, "-38", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(mark(ME))), swinging(FOE, ME, fe)],
        air: float(ME, "-38", FLOAT_HARM) + note(18, 206, "full Energy: no gain, no message"),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 }), foe(FOE)] }),
    ],
    captions: [
      "Taken: the sole with one anchor driven down from its middle, A's gold hairline along it: the elite. The one-shot version of Balanced. At game zoom it is Balanced's look; the status icon names it.",
      "A foe's knockdown stopped: Steady ends in the knocker's message (a `status-removed`, a strip to the client), and its trigger's own message brings an `energy-gain` on the Warrior: A's glint at the hand (`energyOnly`), then the plain end.",
      "The same stop at full Energy: `gainEnergy` emits nothing and the strikes are dropped on the wire, so the trigger message is never sent. Only the plain end plays. Never inferred from the status leaving before `endsAt`.",
      "Run out unused: B's 300 ms fade, the same plain end. Stopped or run out, the end alone cannot tell them apart; only the glint, when it comes, says a knockdown was stopped.",
    ],
  });
}

// 4 Soldier's Stance ---------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, lit = true, a = 1) => K.drill(c, FACE, "teeth", { lit, a });
  rows.push({
    name: "Soldier's Stance (elite, 5e, 8 s): for 9 s, you attack 33% faster while under the effects of a shout or chant. B's teeth, lit by a shout",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME, false)), foe(FOE)],
        air: taken(ME) + note(18, 206, "no shout or chant"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)],
        air: K.shoutRing(ME, 0.35) + note(18, 206, 'worn holds "Charge!"'),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)],
        air: K.edge(ME, FOE) + K.bite(FOE, ME) + note(18, 206, 'worn holds "Charge!"'),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME, false)), foe(FOE)],
        air: note(18, 206, "the shout ran out"),
      }),
    ],
    captions: [
      "Taken with no shout or chant on the Warrior: B's three teeth off the band's front, the middle one gold-haired, at 40%. The stance is worn but does nothing yet, and the dim teeth say so from `worn` alone.",
      '"Charge!" lands (the renderer\'s shout ring): `worn` now holds a status whose category is shout (findStatusDefinition, already imported in skill-signatures.ts). The teeth light, a spark-white tick on each tip.',
      "A swing under the shout: the renderer's faster swing and its own bite. The 33% is in the swing's timing and nowhere in our mark: nothing says how much faster. The lit teeth only say the drill is running.",
      "The shout runs out: the teeth dim again, the stance still worn. The stance's own end is B's plain fade. Key on the status's category, not the skill's type: the two can differ.",
    ],
  });
}

// 5 Soldier's Speed ----------------------------------------------------------------
{
  const away = /** @type {Pt} */ ([1, 0]);
  const mv = /** @type {Pt} */ ([70, 120]);
  const mark = (/** @type {Pt} */ c, lit = true, moving = true, a = 1) =>
    K.drill(c, away, "stride", { lit, moving, a });
  rows.push({
    name: "Soldier's Speed (5e, 12 s): for 15 s, you move 15% faster, and another 15% faster while under a chant or shout. B's stride, lit by a shout",
    beats: [
      scene({
        actors: [warrior(mv, add(mv, away, 60), "rest", K.streaks(mv, away) + mark(mv, false))],
        air: taken(mv) + note(18, 206, "moving, no shout or chant"),
      }),
      scene({
        actors: [warrior(mv, add(mv, away, 60), "rest", K.streaks(mv, away) + mark(mv))],
        air: note(18, 206, "moving, worn holds a chant"),
      }),
      scene({
        actors: [warrior(mv, add(mv, away, 60), "rest", mark(mv, true, false))],
        air: note(18, 206, "standing, worn holds a chant"),
      }),
      scene({
        actors: [
          warrior(mv, add(mv, away, 60), "rest", fading(mark(mv, false, false)), { fade: 0.6 }),
        ],
      }),
    ],
    captions: [
      "Taken on the move with no shout or chant: B's stride, two spurs at the band's back, over the renderer's speed streaks, at 40%. The first 15% does not need a shout, so the stride always shows; only the lit and dim change.",
      "Under a chant: the stride lights, a spark-white tick on the lead spur. Lit means the drill runs full; 15% against 30% is an amount and is never drawn. The streaks are the renderer's and say 'moving'.",
      "Standing: B's stride folds to one short spur on the band (`moving` unset), still lit while a chant or shout is worn. No streaks: the renderer draws them only on the move.",
      "The end: B's plain fade, 300 ms. Soldier's Speed is not elite: no hairline. The 15 s is never drawn, and `endsAt` only places the end.",
    ],
  });
}

// 6 Thrill of Victory --------------------------------------------------------------
{
  rows.push({
    name: "Thrill of Victory (5e, 8 s): melee attack, +36 damage; if you have more Health than the target, you gain 1...2 strikes of adrenaline. A's blow",
    beats: [
      scene({ actors: [warrior(ME, FOE, "wind", "", { band: false }), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "strike", "", { band: false }), foe(FOE)],
        air: blow(ME, FOE) + float(FOE, "-71", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", "", { band: false }), foe(FOE)],
        air: blow(ME, FOE) + K.crit(FOE, ME) + float(FOE, "-98", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", "", { band: false }), foe(FOE)],
        air: float(FOE, "block"),
      }),
    ],
    captions: [
      "The take: an instant attack has no cast, so the take is the renderer's wind-up pose (weapon-pose.ts), and nothing of ours. As on B, the cast is the take.",
      "A hit: A's edge, bite and stamp at 1 on the foe, the skill id's plain weight. The strikes' `adrenaline-gained` event is dropped on the wire (wire.ts:481-483), and 'more Health' compares two amounts: both cut.",
      "`critical`: E's crit mark at the bite, one per critted body, over the renderer's crit tint and slide. The +36 never scales any of it.",
      "Blocked: `attack-blocked` counts only on a body the strike touched and makes no hit of its own, so no hit, nothing of ours; the 'block' float and sound carry it. No edge either: the art plays on hits only.",
    ],
  });
}

// 7 Desperation Blow ---------------------------------------------------------------
{
  rows.push({
    name: "Desperation Blow (5e, 7 s): melee attack, +34 damage and a random condition (Deep Wound, Weakness, Bleeding, Crippled); you are knocked down",
    beats: [
      scene({
        ground: K.selfFall(ME, FOE, prng(71)),
        actors: [lying(ME), foe(FOE)],
        air: heavy(ME, FOE) + K.gash(FOE, ME) + float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        ground: K.selfFall(ME, FOE, prng(72)),
        actors: [lying(ME), foe(FOE, { bleed: true })],
        air: heavy(ME, FOE) + K.vein(ME, FOE) + float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        ground: K.selfFall(ME, FOE, prng(73)),
        actors: [lying(ME), foe(FOE, { over: K.weakWeapon(FOE, ME) })],
        air: heavy(ME, FOE) + K.crit(FOE, ME) + float(FOE, "-96", FLOAT_HARM),
      }),
      scene({
        ground: K.selfFall(ME, FOE, prng(74)),
        actors: [lying(ME), foe(FOE)],
        air: float(FOE, "block"),
      }),
    ],
    captions: [
      "A hit with Deep Wound: A's heavy blow on the foe (stamp at 1.4, the skill id's weight) and A's fall on the Warrior, one strike. The condition is the renderer's cue; A's wound rides on `applied` holding `deep-wound` only if K2 ships with it.",
      "Bleeding: H's vein along the chest on `applied` holding `bleeding`, the renderer's drop after it, if H1 (#5588) is on main; else the cue alone. Crippled would be H's hamstring. One mark per condition at most, never a new one.",
      "Weakness, critted: no Steel mark for Weakness, the renderer's dull weapon cue alone; E's crit mark on `critical`. Which condition rolled is `applied`, a real field, but the look is the condition cue's.",
      "Blocked or missed: the foe is no hit (`blocked` counts only on a touched body), so the Warrior's fall is the only hit and the frame's `at` is the Warrior. Only the self-fall plays, over the 'block' float. Needs `hitBounds` or a two-body bounds.",
    ],
  });
}

// 8 Soldier's Strike ---------------------------------------------------------------
{
  const guard = K.guardMark(FOE, "stud");
  rows.push({
    name: "Soldier's Strike (5e, 4 s): melee attack, +34 damage; it cannot be blocked while you are under the effects of a chant or shout. A's quick blow",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "wind", "", { band: false }), foe(FOE)],
        air: note(18, 206, 'worn holds "Charge!"'),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", "", { band: false }), foe(FOE)],
        air:
          K.edge(ME, FOE, { short: true }) +
          K.stamp(FOE, ME, 0.8) +
          K.bite(FOE, ME) +
          float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", "", { band: false }),
          foe(FOE, { band: true, over: guard }),
        ],
        air:
          K.edge(ME, FOE, { short: true }) +
          K.stamp(FOE, ME, 0.8) +
          K.bite(FOE, ME) +
          float(FOE, "-69", FLOAT_HARM) +
          note(18, 206, "under a shout, foe in a block stance"),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", "", { band: false }),
          foe(FOE, { band: true, over: guard + K.guardFlare(FOE, dir(FOE, ME), [ME]) }),
        ],
        air: float(FOE, "block") + note(18, 206, "no shout or chant"),
      }),
    ],
    captions: [
      "The take: the renderer's wind-up, nothing of ours. Whether the Warrior is under a shout lives in its statuses, which `ImpactFrame` does not carry.",
      "A hit: A's quick blow, the short edge, the stamp at 0.8, the bite at 1: the skill id's lighter weight, a body-scale read. `critical` adds E's crit mark, as on Thrill.",
      "Under a shout, into a foe in a J block stance: the blow lands like any hit. 'Unblockable' is on no frame field, so nothing says it went through the guard. Cut; the caster's statuses on `ImpactFrame` would be the developer's card.",
      "No shout or chant: the guard blocks it like any blow, the 'block' float, no hit, nothing of ours. A blocked Soldier's Strike and a blocked Thrill look the same, as they should.",
    ],
  });
}

// 9 Drunken Blow -------------------------------------------------------------------
{
  const bal = K.footing(ME, "balanced");
  rows.push({
    name: "Drunken Blow (5e, 7 s): melee attack, +34 damage and a random condition; you are knocked down. Desperation Blow's look, Balanced and Steady",
    beats: [
      scene({
        ground: K.selfFall(ME, FOE, prng(91)),
        actors: [lying(ME), foe(FOE, { over: K.crippleDust(FOE, [1, 0]) })],
        air: heavy(ME, FOE) + float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", bal), foe(FOE)],
        air: blow(ME, FOE, 1.4) + K.gash(FOE, ME) + float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", fading(K.footing(ME, "steady"))), foe(FOE)],
        air: blow(ME, FOE, 1.4) + K.glint(ME, FOE) + float(FOE, "-69", FLOAT_HARM),
      }),
      scene({
        ground:
          K1.selfFall([60, 120], [100, 100], prng(94)) +
          K1.selfFall([170, 120], [210, 100], prng(95)),
        actors: [lying([60, 120]), foe([100, 100]), lying([170, 120]), foe([210, 100])],
        air:
          heavy([60, 120], [100, 100], K1) +
          heavy([170, 120], [210, 100], K1) +
          note(30, 170, "Desperation") +
          note(146, 170, "Drunken"),
        Z: 1,
      }),
    ],
    captions: [
      "A hit, Crippled: the same look as Desperation Blow, A's heavy blow on the foe and the self-fall on the Warrior, the renderer's cripple cue on the foe (H's hamstring only if K2 ships with it). Only the skill id tells the two apart.",
      "Balanced worn: the Warrior's own fall is stopped too (`byFoe` false still stops it, effects.ts:2824-2829), so no `knocked` reaches the Warrior and no Warrior hit exists: the foe's blow and A's wound, the Warrior standing in its sole.",
      "Steady worn: the self-fall is stopped and Steady ends in the Warrior's own message; its trigger's message brings the glint at the hand (`energyOnly`), the sole's plain end. The GW1 pairing, drawn from what the server sends.",
      "At game zoom, Desperation Blow beside Drunken Blow: one look, identical in data, weighted alike from the skill id. They read the same at 1 px/unit, and the board says so.",
    ],
  });
}

// 10 Shove -------------------------------------------------------------------------
{
  const tiger = K.teeth(NEAR, dir(NEAR, ME), { kind: "claw" });
  rows.push({
    name: "Shove (elite, 5e, 0.75 s, 10 s): touch skill; the foe takes 63 damage, its stance ends, and it is knocked down. The push and A's fall",
    beats: [
      scene({
        actors: [
          warrior(ME, NEAR, "wind", "", { band: false, over: castGlow(ME, NEAR) }),
          foe(NEAR),
        ],
        air: castBar(ME, 0.6),
      }),
      scene({
        ground: K.fall(NEAR, ME, prng(101), [ME]),
        actors: [warrior(ME, NEAR, "rest", "", { band: false }), foe(NEAR)],
        air: K.push(ME, NEAR) + float(NEAR, "-63", FLOAT_HARM),
      }),
      scene({
        ground: K.fall(NEAR, ME, prng(102), [ME]),
        actors: [
          warrior(ME, NEAR, "rest", "", { band: false }),
          foe(NEAR, { band: true, over: fading(tiger) }),
        ],
        air: K.push(ME, NEAR) + float(NEAR, "-63", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, NEAR, "rest", "", { band: false }), foe(NEAR)],
        air: K.push(ME, NEAR) + float(NEAR, "-63", FLOAT_HARM) + note(18, 206, "knocked false"),
      }),
    ],
    captions: [
      "The cast, 0.75 s: a real cast bar and the renderer's cast glow at the hand (`CastFrame.beat`), nothing of ours. Shove is a skill, not an attack: no edge, never `critical`.",
      "The hit: the push from the hand (`casterBounds`) onto the near rim, then A's fall under the foe on `knocked`. The damage is an amount and never scales it. No stance on the foe: empty `removedIds`, the push and the fall only.",
      "Into a foe in B's Tiger Stance: `removedIds` holds the stance on the foe's hit, and Tiger's own look plays its plain end (a strip, `spentBy` null), here at the middle of its fade. No second 'stance broken' mark over it, and not E's breaker.",
      "A foe that cannot be knocked down: `knocked` is false, so the push alone, no fall. A dead or invulnerable foe takes no hit (`struck`, steel-blows.ts:148-150): nothing draws.",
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
const EXTRA_ROWS = 5;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "taken, or the cast",
  "worn, or the blow",
  "the payoff, or the stop",
  "the end, or the other case",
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

/** The kit on a floor: Balanced worn, Soldier's Stance lit, the self-fall, the shove. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([56, 60]),
    b = /** @type {Pt} */ ([186, 60]),
    c = /** @type {Pt} */ ([46, 166]),
    t = /** @type {Pt} */ ([102, 140]),
    d = /** @type {Pt} */ ([160, 172]),
    e = /** @type {Pt} */ ([216, 148]);
  const up = /** @type {Pt} */ ([1, 0]);
  return scene({
    ground: K.selfFall(c, t, prng(5)),
    actors: [
      warrior(a, add(a, up, 60), "rest", K.footing(a, "balanced"), { bar: false }),
      warrior(b, add(b, up, 60), "rest", K.drill(b, up, "teeth"), { bar: false }),
      lying(c, { bar: false }),
      foe(t, { bar: false }),
      warrior(d, e, "rest", "", { band: false, bar: false }),
      foe(e, { bar: false }),
    ],
    air: heavy(c, t) + K.push(d, e, { others: [t] }),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (Balanced worn, Soldier's Stance lit, Desperation Blow's self-fall, Shove) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk; the band all but vanishes. The sole and the ram are iron-outlined, so they read by their outline; the self-fall's iron-dark ring is the strongest thing here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the iron outline is the mark, the steel a fill. The self-fall reads by its dark ring and pale rim, the drill by its spark ticks; the elite gold is the only warm note.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the self-fall's pale rim holds the ring on the grass (the dark-decals rule, #5273 QA).`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The sole is the brightest thing at the feet, the push's palm the brightest at the foe.`,
      HALL,
    ],
  ],
);

// Reads apart ------------------------------------------------------------------------
{
  // The footing against B's plate, J's guard and the bare ring, and Balanced
  // against Steady, at game zoom.
  const v = /** @type {Pt} */ ([1, 0]);
  const top = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, 44]));
  const mid = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, 112]));
  const bare = (/** @type {Pt} */ c, /** @type {string} */ mark, more = {}) =>
    warrior(c, add(c, v, 40), "rest", mark, { bar: false, ...more }, K1);
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 28, s, 9, C.ink);
  const big = [62, 186].map((x) => /** @type {Pt} */ ([x, 178]));
  const feet = scene({
    Z: 1,
    actors: [
      bare(top[0], K1.footing(top[0], "balanced")),
      bare(top[1], K1.plate(top[1])),
      bare(top[2], K1.guardMark(top[2], "stud")),
      bare(mid[0], K1.footing(mid[0], "balanced")),
      bare(mid[1], K1.footing(mid[1], "steady")),
      bare(mid[2], ""),
    ],
    air:
      label(top[0], "K footing") +
      label(top[1], "B plate") +
      label(top[2], "J guard") +
      label(mid[0], "Balanced") +
      label(mid[1], "Steady") +
      label(mid[2], "bare ring") +
      text(big[0][0] - 40, big[0][1], "1 px/unit: the band", 9, C.ink) +
      text(big[0][0] - 40, big[0][1] + 12, "weighted at its bottom", 9, C.ink),
  });

  // The drill against B's own stride and teeth.
  const dr = [42, 124, 206];
  const drills = scene({
    Z: 1,
    actors: [
      bare([dr[0], 44], K1.drill([dr[0], 44], v, "teeth", { lit: true })),
      bare([dr[1], 44], K1.drill([dr[1], 44], v, "teeth", { lit: false })),
      bare([dr[2], 44], K1.teeth([dr[2], 44], v, { kind: "claw" })),
      bare(
        [dr[0], 126],
        K1.streaks([dr[0], 126], v) + K1.drill([dr[0], 126], v, "stride", { lit: true }),
      ),
      bare(
        [dr[1], 126],
        K1.streaks([dr[1], 126], v) + K1.drill([dr[1], 126], v, "stride", { lit: false }),
      ),
      bare([dr[2], 126], K1.streaks([dr[2], 126], v) + K1.stride([dr[2], 126], v, { elite: true })),
    ],
    air:
      label([dr[0], 44], "K lit") +
      label([dr[1], 44], "K dim") +
      label([dr[2], 44], "B Tiger") +
      label([dr[0], 126], "K lit") +
      label([dr[1], 126], "K dim") +
      label([dr[2], 126], "B Sprint"),
  });

  // The self-fall against F's knockdown and G's smash on the fallen.
  const sA = /** @type {Pt} */ ([40, 50]),
    tA = /** @type {Pt} */ ([110, 34]);
  const sB = /** @type {Pt} */ ([40, 120]),
    tB = /** @type {Pt} */ ([110, 104]);
  const sC = /** @type {Pt} */ ([40, 186]),
    tC = /** @type {Pt} */ ([110, 172]);
  const falls = scene({
    Z: 1,
    ground:
      K1.selfFall(sA, tA, prng(31)) +
      K1.fall(tB, sB, prng(32), [sB]) +
      K1.fall(tC, sC, prng(33), [sC]),
    actors: [
      lying(sA, { bar: false }),
      foe(tA, { bar: false }),
      warrior(sB, tB, "strike", "", { band: false, bar: false }, K1),
      foe(tB, { bar: false }),
      warrior(sC, tC, "strike", "", { band: false, bar: false }, K1),
      foe(tC, { bar: false, down: true }),
    ],
    air:
      heavy(sA, tA, K1) +
      K1.smash(sB, tB) +
      K1.print(tB, sB) +
      K1.smashFallen(sC, tC) +
      text(150, 54, "K self-fall", 9, C.ink) +
      text(150, 124, "F knockdown", 9, C.ink) +
      text(150, 190, "G on the fallen", 9, C.ink),
  });

  // The shove against A's parry and F's smash; the breath against a Monk heal.
  const M = holyMendVocab(1);
  const pA = /** @type {Pt} */ ([36, 44]),
    qA = /** @type {Pt} */ ([78, 36]);
  const pB = /** @type {Pt} */ ([36, 104]),
    qB = /** @type {Pt} */ ([96, 96]);
  const pC = /** @type {Pt} */ ([150, 44]),
    qC = /** @type {Pt} */ ([210, 36]);
  const hb = /** @type {Pt} */ ([60, 176]),
    hm = /** @type {Pt} */ ([180, 176]);
  const monk = M.heal(hm, 154, 0.9, prng(41));
  const pushes = scene({
    Z: 1,
    ground: K1.fall(qA, pA, prng(42), [pA]) + monk.under,
    actors: [
      warrior(pA, qA, "rest", "", { band: false, bar: false }, K1),
      foe(qA, { bar: false }),
      warrior(pB, qB, "strike", "", { band: false, bar: false }, K1),
      foe(qB, { bar: false }),
      warrior(pC, qC, "strike", "", { band: false, bar: false }, K1),
      foe(qC, { bar: false }),
      warrior(
        hb,
        add(hb, v, 40),
        "rest",
        K1.breath(hb, add(hb, v, 40), 0.5),
        { band: false, bar: false },
        K1,
      ),
      ally(hm, { bar: false, over: monk.over }),
    ],
    air:
      K1.push(pA, qA) +
      K1.parry(qB, pB) +
      K1.smash(pC, qC) +
      K1.print(qC, pC) +
      text(28, 72, "K push", 9, C.ink) +
      text(116, 106, "A parry", 9, C.ink) +
      text(150, 72, "F smash", 9, C.ink) +
      text(hb[0] - 18, 210, "C breath", 9, C.ink) +
      text(hm[0] - 22, 210, "Monk heal", 9, C.ink),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the footing, the drill, the self-fall and the push against their neighbours, all at game zoom, 1 px/unit",
    [
      [
        feet,
        "Top: the K footing reads as 'the band weighted at its bottom', apart from B's four diagonal plates and J's three nubs. Middle: Balanced and Steady do not hold apart at this zoom (two cleats, one anchor, 2-3 px); the status icon names the stance.",
        STUDY,
      ],
      [
        drills,
        "The drill is B's teeth and stride, so it reads as B does: front teeth, back spurs. What K adds is lit against dim, a state at body scale: full with spark ticks, or at 40%. B's own stances (Tiger, Sprint) are always full.",
        STUDY,
      ],
      [
        falls,
        "The self-fall lands under the Warrior that struck, a heavy blow on the foe beside it and no lead-in toward the fallen body; F's knockdown has the smash's run and print on the foe, its fall under the foe; G's smash comes down onto a body already lying.",
        STUDY,
      ],
      [
        pushes,
        "The push is a short level ram and a flat palm on the near rim, the fall under the foe; A's parry is two blades crossing at the foe's hand; F's smash a thick run hooking onto a slab. Below: C's steel breath drawn in against a Monk's gold pour from above.",
        STUDY,
      ],
    ],
  );
}

// The stack and reduced motion ----------------------------------------------------------
{
  // The Warrior due south of a foe, in Steady Stance, takes the foe's knockdown.
  const sc = /** @type {Pt} */ ([110, 176]),
    st = /** @type {Pt} */ ([110, 94]);
  const stack = scene({
    actors: [warrior(sc, st, "rest", fading(K.footing(sc, "steady"))), swinging(st, sc)],
    air: K.print(sc, st) + K.glint(sc, st),
  });

  // Beside it at game zoom: Balanced lands Desperation Blow (no fall), a
  // stanceless Warrior lands Drunken Blow on a blocking foe and falls alone.
  const bW = /** @type {Pt} */ ([56, 150]),
    bF = /** @type {Pt} */ ([82, 112]);
  const dW = /** @type {Pt} */ ([176, 150]),
    dF = /** @type {Pt} */ ([202, 112]);
  const beside = scene({
    Z: 1,
    ground: K1.selfFall(dW, dF, prng(51), [bW, bF]),
    actors: [
      warrior(bW, bF, "strike", K1.footing(bW, "balanced"), {}, K1),
      foe(bF),
      lying(dW),
      foe(dF, {
        band: true,
        over: K1.guardMark(dF, "stud") + K1.guardFlare(dF, dir(dF, dW), [dW]),
      }),
    ],
    air:
      blow(bW, bF, 1.4, {}, K1) +
      note(22, 200, "Balanced: no fall") +
      note(140, 200, "Drunken, blocked"),
  });

  // Then a Shove into Tiger Stance, and Soldier's Stance under "Charge!"
  // against none.
  const hW = /** @type {Pt} */ ([44, 72]),
    hF = /** @type {Pt} */ ([86, 60]);
  const lW = /** @type {Pt} */ ([70, 170]),
    nW = /** @type {Pt} */ ([180, 170]);
  const up = /** @type {Pt} */ ([0.6, -0.8]);
  const more = scene({
    Z: 1,
    ground: K1.fall(hF, hW, prng(52), [hW]),
    actors: [
      warrior(hW, hF, "rest", "", { band: false }, K1),
      foe(hF, { band: true, over: fading(K1.teeth(hF, dir(hF, hW), { kind: "claw" })) }),
      warrior(lW, add(lW, up, 40), "rest", K1.drill(lW, up, "teeth", { lit: true }), {}, K1),
      warrior(nW, add(nW, up, 40), "rest", K1.drill(nW, up, "teeth", { lit: false }), {}, K1),
    ],
    air:
      K1.push(hW, hF) +
      note(126, 70, "Shove into Tiger") +
      note(38, 204, '"Charge!"') +
      note(152, 204, "no shout"),
  });

  const q = /** @type {Pt[]} */ ([
    [40, 110],
    [124, 110],
    [210, 110],
  ]);
  const [q0, q1, q2] = q;
  const qt = /** @type {Pt} */ ([150, 70]);
  const stills = scene({
    Z: 1,
    ground: K1.selfFall(q1, qt, prng(53)),
    actors: [
      warrior(q0, add(q0, [1, 0], 40), "rest", K1.footing(q0, "steady"), { bar: false }, K1),
      lying(q1, { bar: false }),
      foe(qt, { bar: false }),
      warrior(
        q2,
        add(q2, [0, -1], 40),
        "rest",
        K1.drill(q2, [0, -1], "teeth", { lit: false }),
        { bar: false },
        K1,
      ),
    ],
    air:
      heavy(q1, qt, K1) +
      text(q0[0] - 22, 160, "the sole", 9, C.ink) +
      text(q1[0] - 24, 160, "the self-fall", 9, C.ink) +
      text(q2[0] - 30, 160, "dim, a state", 9, C.ink),
  });

  extraRow(
    rows.length + 2,
    "The stack (the card's scene): Steady stops a knockdown, Balanced stops the self-fall, a blocked Drunken Blow, a Shove, the drill; reduced motion",
    [
      [
        stack,
        "The Warrior due south of a foe, in Steady Stance, takes the foe's hammer knockdown: no fall; Steady ends in the knocker's message (the sole fading) and its trigger's message glints at the hand. The print is the foe's own hammer art (F's), not ours.",
        STUDY,
      ],
      [
        beside,
        "Beside it at 1 px/unit: a Warrior in Balanced lands Desperation Blow and stays up, no `knocked` reaches it (`byFoe` false still stops it). Right, a stanceless Warrior's Drunken Blow is blocked: no foe hit, it falls alone.",
        STUDY,
      ],
      [
        more,
        "Then a Warrior Shoves a foe in Tiger Stance: the push, the fall, Tiger's own plain end. Below: Soldier's Stance with \"Charge!\" worn (teeth lit) beside Soldier's Stance with no shout (teeth at 40%).",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held 300 ms, as on boards A to J. The sole is still; the self-fall is the bite and the fall at once, the ticks out; the dim teeth are a state, not a motion. B's taking ring is cut.",
        STUDY,
      ],
    ],
  );
}

// The r+8 clamps, the hard way -------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 176]),
    at = /** @type {Pt} */ ([124, 96]);
  const bars = (/** @type {Pt[]} */ ps, V = K) => ps.map((p) => V.barLine(p)).join("");
  const shoveN = scene({
    ground: K.fall(at, wc, prng(61), [wc]),
    actors: [warrior(wc, at, "rest", "", { band: false }), foe(at)],
    air: K.push(wc, at) + bars([wc, at]),
  });
  const selfN = scene({
    ground: K.selfFall(wc, at, prng(62)),
    actors: [lying(wc), foe(at)],
    air: heavy(wc, at) + bars([wc, at]),
  });
  // At game zoom, a neighbour on every side.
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
  const north = ring[6];
  const selfAll = scene({
    Z: 1,
    ground: K1.selfFall(
      hc,
      north,
      prng(63),
      ring.filter((p) => p !== north),
    ),
    actors: [lying(hc), ...ring.map((p) => foe(p))],
    air: heavy(hc, north, K1) + bars([hc, ...ring], K1),
  });
  const shoveAll = scene({
    Z: 1,
    ground: K1.fall(north, hc, prng(64), [hc, ...ring.filter((p) => p !== north)]),
    actors: [warrior(hc, north, "rest", "", { band: false }, K1), ...ring.map((p) => foe(p))],
    air: K1.push(hc, north, { others: ring.filter((p) => p !== north) }) + bars([hc, ...ring], K1),
  });
  extraRow(
    rows.length + 3,
    "The r+8 clamps, the hard way: the foe due north, the self-fall on the Warrior's own body, a neighbour on every side (dashed: each body's bar line)",
    [
      [
        shoveN,
        "Shove, the foe due north: the push rides H's slash line at the foe's chest, which sits above the Warrior's bar band, coming in level from the weapon hand's side; H's lead-in steps round the Warrior's band. The fall's ring is flattened to clear the Warrior's line.",
        STUDY,
      ],
      [
        selfN,
        "Desperation Blow, the foe due north: the self-fall lands on the Warrior's own feet, ticks thrown down, away from the foe; the Warrior's own line is above it and the foe's far above. Nothing crosses a dashed line.",
        STUDY,
      ],
      [
        selfAll,
        "The self-fall at 1 px/unit with a foe on every side: the ring is flattened, then cut where a southern neighbour's band would hold it; a tick in a band is cut too. The blow on the north foe is A's, at its chest.",
        STUDY,
      ],
      [
        shoveAll,
        "Shove at 1 px/unit into the north foe, a neighbour on every side: the push steps from the chest to the waist or the knee until it clears every band, the lead-in steps round them; the fall flattens or cuts. Nothing crosses a dashed line.",
        STUDY,
      ],
    ],
  );
}

// The foe due south -----------------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 92]),
    at = /** @type {Pt} */ ([124, 172]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => K.barLine(p)).join("");
  const bal = scene({
    actors: [warrior(wc, at, "rest", K.footing(wc, "balanced")), swinging(at, wc)],
    air: bars([wc, at]),
  });
  const shoveS = scene({
    ground: K.fall(at, wc, prng(81), [wc]),
    actors: [warrior(wc, at, "rest", "", { band: false }), foe(at)],
    air: K.push(wc, at) + bars([wc, at]),
  });
  extraRow(
    rows.length + 4,
    "The foe due south: the Warrior's band over the foe's head, at melee range (dashed: each body's health bar line)",
    [
      [
        bal,
        "Balanced, the foe due south at melee range: the sole and its cleats stop at r+3.6, under the foe's line at 18 u below the Warrior's centre. The footing never leaves the band, so it never reaches a neighbour's bar.",
        STUDY,
      ],
      [
        shoveS,
        "Shove, the foe due south: the push comes in level at the foe's chest from the weapon hand's side, H's lead-in round the foe's bar band; the fall's ticks go down, away from the Warrior. Nothing of ours crosses a dashed line.",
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
    "#5273 Warrior slice, Tactics board K: the stances and the blows. The footing: kept, spent, drilled, and taken from a foe",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-5 (the worn); slice 2: rows 6-10 (the blows). Rank 12. Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the sole, the ram) · iron dark ${STEEL.ironDark} (the fall) · spark ${STEEL.spark} (the drill's tick, the palm) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `pale steel ${STEEL.stance} is the renderer's stance band and the fall's rim · energy ${STEEL.energy} A's glint · cast bar, floats, condition cues, crit tint, icons: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · sole r+0.2..r+2.4, cleats to r+3.6, ±0.38 rad round the bottom · push: 12 u ram, palm on the near rim · bar band: r+8 up 16 u, r+7 either side`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-footing-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
