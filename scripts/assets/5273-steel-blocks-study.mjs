// Study board for #5594: the Warrior's Tactics, board J, the blocks
// (Disciplined Stance, Defensive Stance, Shield Stance, Soldier's Defense,
// Bonetti's Defense, Wary Stance, Gladiator's Defense, Deflect Arrows,
// Auspicious Parry, Riposte, Deadly Riposte, Protector's Defense). It sits
// on board B's stance band (`5273-steel-stances-study.mjs`), A's guard and
// the boards under H, and adds, through `steel-block-vocab.mjs`, the held
// guard: a guard mark in the band whose shape alone names the stance, A's
// guard flaring on it on `guardBeat`, the held point (the Ripostes), the
// shared guard (Protector's Defense), the counter and the deflection cut.
// Row 0 is the family language, rows 1-12 the skills (slice 1 rows 1-6,
// slice 2 rows 7-12), then the floors, the reads apart, the stack with the
// 4v4 and reduced motion, the r+8 clamps with the attacker due north of the
// Warrior and the bled foes and allies on every side, and the attacker due
// south.
//
// Output: docs/art/5273-steel-blocks-study.png (and the .svg it is rendered
// from). Run from the repo root: node scripts/assets/5273-steel-blocks-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelBlockVocab } from "./steel-block-vocab.mjs";
import { steelSlashVocab } from "./steel-slash-vocab.mjs";
import { holyGuardVocab } from "./holy-guard-vocab.mjs";
import { steelFootworkVocab } from "./steel-footwork-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelBlockVocab>} Vocab */
/** @typedef {import("./steel-block-vocab.mjs").GuardKind} GuardKind */

const S = 2;
const PW = 250;
const PH = 220;
const J = steelBlockVocab(S);
const J2 = steelBlockVocab(2.6); // the close-ups
const J1 = steelBlockVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = J;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
// The renderer's shield in hand (arena-snapshot.ts offhandMarkLayout): an arc
// at r+3.5 on the facing's left, 45° to 105° off it, a dark casing under a
// pale core (body-painter.ts SELF_RIM, arena-snapshot.ts BODY_EDGE).
const SHIELD_CORE = "#d7dee8";
const SHIELD_CASING = "#0b0f14";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   facing?: Pt, shieldArm?: boolean, enchanted?: boolean, bar?: boolean, health?: number,
 *   bleed?: boolean, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body, the shield in hand, the stance band, the marks over it, the
 * brass ring and the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelBlockVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  if (o.band) s += V.band([x, y]);
  if (o.shieldArm && o.facing) {
    const a0 = Math.atan2(o.facing[1], o.facing[0]);
    const rr = r + 3.5 * Z;
    const p0 = [x + Math.cos(a0 - 1.833) * rr, y + Math.sin(a0 - 1.833) * rr];
    const p1 = [x + Math.cos(a0 - 0.785) * rr, y + Math.sin(a0 - 0.785) * rr];
    const d = `M${f(p0[0])},${f(p0[1])} A${f(rr)},${f(rr)} 0 0 1 ${f(p1[0])},${f(p1[1])}`;
    s += `<path d="${d}" fill="none" stroke="${SHIELD_CASING}" stroke-width="${f(5 * Z * 0.7)}"/>`;
    s += `<path d="${d}" fill="none" stroke="${SHIELD_CORE}" stroke-width="${f(3 * Z * 0.7)}"/>`;
  }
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
// The archer stands off the panel, up and to the right: only its arrow shows.
const ARCHER = /** @type {Pt} */ ([320, -40]);

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * `band` draws B's stance band (a stance is worn).
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = J) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    facing: dir(c, t),
    band: true,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `c`, the blade out and its grey arc stopped short. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = J) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** An ally at `p`. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, more = {}) => /** @type {Actor} */ ({ x: p[0], y: p[1], team: C.friend, ...more });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** B's taking beat: a pale ring leaving the band once, 150 ms. @param {Pt} c */
const taken = (c, V = J) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(BODY + 4.5))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(V.u(1))}" stroke-opacity="0.55"/>`;

/** B's plain run-out: the mark at the middle of its 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/**
 * The renderer's arrow, for context: a haft and a steel head from `from`
 * toward `to`, stopped `stop` u short of `to`'s centre, with two fletch ticks.
 * @param {Pt} from @param {Pt} to
 */
const arrowIn = (from, to, stop = BODY + 7, V = J) => {
  const d = dir(from, to);
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]) - V.u(stop);
  const head = add(from, d, L);
  const tail = add(head, d, -V.u(16));
  const side = V.rot(d, Math.PI / 2);
  return (
    `<line x1="${f(tail[0])}" y1="${f(tail[1])}" x2="${f(head[0])}" y2="${f(head[1])}" stroke="${V.AXE.haft}" stroke-width="${f(V.u(1.4))}"/>` +
    `<polygon points="${[add(head, d, V.u(3)), add(head, side, V.u(1.4)), add(head, side, -V.u(1.4))].map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}" fill="${STEEL.steel}" stroke="${STEEL.iron}" stroke-width="${f(V.u(0.5))}"/>` +
    [1, -1]
      .map(
        (k) =>
          `<line x1="${f(tail[0])}" y1="${f(tail[1])}" x2="${f(add(add(tail, d, -V.u(2)), side, k * V.u(2))[0])}" y2="${f(add(add(tail, d, -V.u(2)), side, k * V.u(2))[1])}" stroke="${STEEL.iron}" stroke-width="${f(V.u(0.9))}"/>`,
      )
      .join("")
  );
};

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([70, 120]),
    cR = /** @type {Pt} */ ([180, 120]);
  rows.push({
    name: "Steel, the held guard: a guard mark in B's stance band whose shape alone names the stance, and A's guard flaring on it when a block lands",
    beats: [
      scene({
        Z: 2.6,
        actors: [warrior([110, 118], [210, 80], "rest", J2.guardMark([110, 118], "stud"), {}, J2)],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", J.guardMark(ME, "stud") + J.guardFlare(ME, FACE)),
          swinging(FOE, ME),
        ],
        air: float(ME, "block"),
      }),
      scene({
        actors: [
          warrior(cL, add(cL, FACE, 60), "rest", J.guardMark(cL, "stud") + J.heldPoint(cL, FACE)),
          warrior(cR, add(cR, FACE, 60), "rest", J.bracket(cR), { band: false }),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", J.guardMark(ME, "lozenge")), foe(FOE)],
        air: J.counter(ME, FOE),
      }),
    ],
    captions: [
      "The guard mark, 2.6x: one small iron-outlined steel shape in B's band, the same shape at three places, the two flanks and the bottom. The top is Arcane's and the Monk's; the diagonals are B's plate. Only the shape tells the nine stances apart.",
      "The guard flare on `guardBeat`: A's guard, its six-point spark and three splinters, on the place nearest the facing whose flare clears every bar band, splinters outward. It says a block landed here, never which status took it.",
      "Beside a stance, never in the band: the held point (Riposte) lies level on the weapon hand's flank, point out; the shared guard (Protector's Defense) is a bracket under the feet, past the band and the brass ring.",
      "The answer, from the trigger's own message: the counter is H's lead-in from the Warrior's hand and a short thrust stopping on A's bite. The Ripostes are H's slash through; Deflect Arrows' bled foes take a short kinked cut.",
    ],
  });
}

// 1 Disciplined Stance -------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "stud");
  rows.push({
    name: "Disciplined Stance (5e, 15 s): for 4 s, 75% block and +10 armor; ends if you use an adrenal skill. The plain guard: the stud",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)],
        air: float(ME, "-31", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", J.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: J.edge(ME, FOE) + J.bite(FOE, ME),
      }),
    ],
    captions: [
      "Taken: a stance has no cast, so the band and the stud appear at once with B's pale ring, 150 ms. A square steel stud at each flank and at the bottom, iron-outlined, lit on its outer edge. The 75% and the +10 armor are not drawn.",
      "A block: the foe's swing stops short and `guardBeat` is set on the Warrior, so A's guard flares on the stud nearest the facing, 250 ms, over the renderer's \"block\" float and sound. The event names no attacker; the flare never aims.",
      "The 25%: the swing lands, the red float, nothing of ours. The armor is in the number and nowhere else.",
      "Ended by an adrenal skill: B's spend, the stud thrown forward off the band with a spark, keyed on `spentBy`, under the skill's own look. Run out instead: B's 300 ms fade.",
    ],
  });
}

// 2 Defensive Stance -----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "wedge");
  rows.push({
    name: "Defensive Stance (5 adrenaline, 8 s): for 6 s, 75% block; when it ends you gain adrenaline. The wedge",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block"),
      }),
      scene({
        actors: [warrior(ME, ARCHER, "rest", mark(ME) + J.guardFlare(ME, dir(ME, ARCHER)))],
        air: arrowIn(ARCHER, ME) + float(ME, "block"),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 }), foe(FOE)] }),
    ],
    captions: [
      "Taken: the wedge, a steel point standing out of the band at each place. Paid in adrenaline, which the client never sees: nothing says how it was paid.",
      "A melee block: A's guard on the wedge nearest the facing. Every block stance flares the same way; the wedge under the spark is what says which stance is worn.",
      "A blocked arrow from the archer up-right: the same flare, on the right flank, the place nearest the facing. Melee or arrow, one beat: `attack-blocked` does not say which.",
      "The end: B's plain fade. Its adrenaline on ending is an `adrenaline-gain` only, dropped on the wire (wire.ts:481-483), so that message is never sent. Cut.",
    ],
  });
}

// 3 Shield Stance --------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "buckler");
  const arm = { shieldArm: true };
  rows.push({
    name: "Shield Stance (5e, 15 s): only with a shield on use; for 8 s, 75% block and damage cut by Strength. The buckler",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME), arm), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE), arm),
          swinging(FOE, ME),
        ],
        air: float(ME, "block"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.shield(ME, FOE), arm), foe(FOE)],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", "", { band: false }), foe(FOE)],
      }),
    ],
    captions: [
      "Taken, a shield in hand: the buckler, a small round steel targe with A's brass boss, at each place. The pale arc at the facing's left is the renderer's shield in hand; one mark at most sits under it, the other two read.",
      "A block: A's guard on the buckler nearest the facing, over the shield arc, which is the renderer's and stays. The damage cut per Strength rank is a status field with no event: it is in the smaller float, never in the mark.",
      "Shield Bash worn too: A's kite at the off hand over the buckler. Round against pointed, the band against the hand: the kite is the bash, the buckler the stance. Each flares on its own: the kite by A's break, the buckler by this flare.",
      "Used with no shield: `caster-holds-shield` fails, no status, no band, no mark. The use itself is the renderer's and nothing of ours draws.",
    ],
  });
}

// 4 Soldier's Defense ----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, lit = true) => J.guardMark(c, "bars", { a: lit ? 1 : 0.4 });
  rows.push({
    name: "Soldier's Defense (5e, 15 s): for 8 s, 75% block while under a shout or chant; a block gives a strike of adrenaline. The bars, dim without a shout",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME, false)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)],
        air: note(18, 206, "worn holds a shout"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block") + note(18, 206, "worn holds a shout"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME, false)), swinging(FOE, ME)],
        air: float(ME, "-31", FLOAT_HARM) + note(18, 206, "no shout or chant"),
      }),
    ],
    captions: [
      "Taken with no shout or chant on the Warrior: the bars, two short radial bars at each place, at 40%. The stance is worn but cannot block yet, and the dim mark says so from `worn` alone.",
      "Under a shout or chant: `worn` holds a status whose category is shout or chant (findStatusDefinition, already imported in skill-signatures.ts), so the bars light. A real frame field, no amount.",
      "A block under a shout: the flare on the bars. Its strike of adrenaline is dropped on the wire, so the trigger's message has no event left and is never sent. Cut: the flare carries it.",
      "No shout or chant: the swing lands whatever the stance; the bars stay dim and nothing flares. The dim mark is the warning a player needs: this guard is down.",
    ],
  });
}

// 5 Bonetti's Defense ----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "bell");
  rows.push({
    name: "Bonetti's Defense (8 adrenaline): 75% block of melee and arrows; a blocked melee attack gives 5 Energy; ends on any skill. The bell, and A's glint",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block") + J.glint(ME, FOE),
      }),
      scene({
        actors: [warrior(ME, ARCHER, "rest", mark(ME) + J.guardFlare(ME, dir(ME, ARCHER)))],
        air: arrowIn(ARCHER, ME) + float(ME, "block"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", J.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: J.edge(ME, FOE) + J.bite(FOE, ME),
      }),
    ],
    captions: [
      "Taken: the bell, a fencer's bell guard, a steel dome standing on the band at each place, lit along its crown.",
      "A melee block: the flare, and the trigger's own message, an `energy-gain` on the Warrior with no hit: A's glint at the weapon hand, `energyOnly`. At full Energy no gain comes, no message, no glint.",
      "A blocked arrow: the flare and nothing else. The gain is `bearer-blocks-melee` only, so an arrow sends no message and no glint plays.",
      "Ended by any skill the Warrior uses: B's spend, keyed on `spentBy`, under that skill's own look.",
    ],
  });
}

// 6 Wary Stance ----------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "lens");
  rows.push({
    name: "Wary Stance (10e, 10 s): for 5 s, block every attack skill, never a plain swing; each block gives a strike and 5 Energy; ends on any skill. The lens",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block") + J.glint(ME, FOE),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)],
        air: float(ME, "-31", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", J.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: J.edge(ME, FOE) + J.bite(FOE, ME),
      }),
    ],
    captions: [
      "Taken: the lens, a steel almond lying along the band with an iron pupil, at each place: the watchful guard.",
      "A foe's attack skill blocked (its own look plays on the Warrior's side, the foe's): the flare, and the trigger's `energy-gain`, A's glint at the hand. Its strike of adrenaline is dropped. Full Energy: the flare alone.",
      "A plain swing: Wary never blocks it (`attackSkillsOnly`), so it lands, the red float, no flare. Which swings are attack skills is the server's; the client draws only what blocked.",
      "Ended by any skill the Warrior uses: B's spend on `spentBy`. Run out: the fade.",
    ],
  });
}

// 7 Gladiator's Defense ------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, V = J) => V.guardMark(c, "lozenge");
  const c2 = /** @type {Pt} */ ([44, 170]),
    t2 = /** @type {Pt} */ ([150, 104]);
  rows.push({
    name: "Gladiator's Defense (elite, 5e, 20 s): for 10 s, 75% block; a blocked melee attack deals the attacker 29. The lozenge, and the counter",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME) + J.guardFlare(ME, FACE)), swinging(FOE, ME)],
        air: float(ME, "block") + J.counter(ME, FOE),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(c2, t2, "strike", mark(c2, J2), {}, J2), foe(t2)],
        air: J2.counter(c2, t2),
      }),
      scene({
        actors: [warrior(ME, ARCHER, "rest", mark(ME) + J.guardFlare(ME, dir(ME, ARCHER)))],
        air: arrowIn(ARCHER, ME) + float(ME, "block"),
      }),
    ],
    captions: [
      "Taken: the lozenge, a long steel diamond standing out of the band, A's gold hairline down its length: the elite's only tell.",
      "A melee block: the flare on the Warrior, and the trigger's own message (`warrior.gladiators-defense`, the Warrior as caster, the attacker its hit): the counter, H's lead-in from the hand, a short thrust and A's bite at 1, gold-haired.",
      "Close-up, 2.6x: the thrust runs level at chest height from the lead-in's end to the bite on the near rim and stops there: no run-out past the body, where a Riposte runs H's slash through. The 29 never scales it.",
      "A blocked arrow: the flare alone. The trigger is `bearer-blocks-melee`, so no message, no counter. A dead or invulnerable attacker takes no hit: nothing draws on it.",
    ],
  });
}

// 8 Deflect Arrows -----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "slant");
  const W = /** @type {Pt} */ ([118, 128]);
  const n1 = /** @type {Pt} */ ([50, 100]),
    n2 = /** @type {Pt} */ ([190, 160]);
  const A2 = ARCHER;
  const all = [W, n1, n2];
  rows.push({
    name: "Deflect Arrows (5 adrenaline, 12 s): 75% block; a blocked arrow makes adjacent foes Bleed 13 s. The slant, and the deflection cut",
    beats: [
      scene({ actors: [warrior(W, A2, "rest", mark(W))], air: taken(W) }),
      scene({
        actors: [
          warrior(W, A2, "rest", mark(W) + J.guardFlare(W, dir(W, A2), [n1, n2])),
          foe(n1, { bleed: true }),
          foe(n2, { bleed: true }),
        ],
        air:
          arrowIn(A2, W) +
          float(W, "block") +
          J.deflectCut(W, n1, { others: all.filter((p) => p !== n1 && p !== W) }) +
          J.deflectCut(W, n2, { others: all.filter((p) => p !== n2 && p !== W) }),
      }),
      scene({
        actors: [warrior(W, A2, "rest", mark(W) + J.guardFlare(W, dir(W, A2)))],
        air: arrowIn(A2, W) + float(W, "block"),
      }),
      scene({
        actors: [
          warrior(W, n2, "rest", mark(W) + J.guardFlare(W, dir(W, n2), [n1, n2])),
          foe(n1),
          swinging(n2, W),
        ],
        air: float(W, "block"),
      }),
    ],
    captions: [
      "Taken: the slant, a steel bar laid across the band at a lean at each place: the arrow turned aside.",
      "A blocked arrow, two foes adjacent: the flare, and the trigger's own message, one hit per foe with `applied` bleeding: a short kinked cut on each near rim, aimed from the Warrior, red on its glance. The drops are the renderer's Bleeding cue.",
      "A blocked arrow with no foe adjacent: the splash hits nobody, the trigger's events are empty and no message comes. The flare alone.",
      "A blocked melee swing: the flare alone. Only `bearer-blocks-projectile` splashes. The splash has no `logsArea`, so the message has no `area`: no ring on the floor.",
    ],
  });
}

// 9 Auspicious Parry ---------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => J.guardMark(c, "hook");
  rows.push({
    name: "Auspicious Parry (elite, 1 adrenaline, 2 s): blocks the next attack; an unblockable one still spends it; strikes of adrenaline on its end. The hook",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)] }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", J.going(mark(ME)) + J.guardFlare(ME, FACE)),
          swinging(FOE, ME),
        ],
        air: float(ME, "block"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 }), swinging(FOE, ME)],
        air: float(ME, "-58", FLOAT_HARM),
      }),
    ],
    captions: [
      "Taken: the hook, a thin steel crescent wrapping the band from outside at each place, gold-haired on its inner arc for the elite.",
      "Worn, a foe winding up: the hook holds. It blocks whatever comes next, so the read is simply 'the next one is turned'.",
      "The break: the frame with `attack-blocked` already has the status in `OnBodyEnd` (the Shield Guardian trap), so the end reads `brokeOn`: the flare on the hook, the hook at half and gone with it, no fade after.",
      "An unblockable attack spends it with no `attack-blocked`: `brokeOn` is false, the plain fade under the red float. The end's strikes are dropped on the wire: cut.",
    ],
  });
}

// 10 Riposte -----------------------------------------------------------------------
{
  const stud = (/** @type {Pt} */ c) => J.guardMark(c, "stud");
  const point = (/** @type {Pt} */ c) => J.heldPoint(c, FACE);
  rows.push({
    name: "Riposte (4 adrenaline): only with a sword; blocks the next melee attack and strikes the attacker for 68. The held point, and H's slash back",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", point(ME), { band: false }), foe(FOE)],
        air: J.lit(add(J.pointAt(ME, FACE), [J.handSide(ME, FACE), 0], J.u(3))),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", stud(ME) + point(ME)), foe(FOE)] }),
      scene({
        actors: [
          warrior(
            ME,
            FOE,
            "strike",
            stud(ME) + J.going(point(ME)) + J.guardFlare(ME, FACE) + J.pointFlare(ME, FACE),
          ),
          swinging(FOE, ME),
        ],
        air: float(ME, "block") + J.riposteOn(ME, FOE),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", J.going(point(ME), 0.35)), swinging(FOE, ME)],
        air: J.riposteOn(ME, FOE) + J.critOn(ME, FOE),
      }),
    ],
    captions: [
      "The use (`onCaster`), a sword in hand: the held point arrives with a small lit spark, a short level steel blade on the weapon hand's flank, point out, an iron cross-guard at its root. A skill-effect, not a stance: no band of its own.",
      "Worn beside Disciplined Stance: the stud in the band, the point outside it on the weapon hand's side, A's kite's off-hand side left free. Both are guards; both flare on the next block.",
      "The break: every guard flares together (the stud and the point), the point at half and going, no fade after (`brokeOn`). The trigger's own message lands: H's slash through the attacker and A's bite on it.",
      "A crit on the counter: E's mark at the slash's bite, under the renderer's crit tint and slide. No sword on use: no status, nothing worn; the 68 never scales the slash.",
    ],
  });
}

// 11 Deadly Riposte ----------------------------------------------------------------
{
  const point = (/** @type {Pt} */ c) => J.heldPoint(c, FACE, { deadly: true });
  rows.push({
    name: "Deadly Riposte (5e, 10 s): as Riposte, the attacker struck for 75 and Bleeding 21 s. The held point with a red bead, and H's vein",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", point(ME), { band: false }), foe(FOE)] }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", J.going(point(ME)) + J.pointFlare(ME, FACE), { band: false }),
          swinging(FOE, ME, { bleed: true }),
        ],
        air: float(ME, "block") + J.riposteOn(ME, FOE, { vein: true }),
      }),
      scene({
        Z: 2.6,
        actors: [
          warrior([44, 170], [150, 104], "strike", "", { band: false }, J2),
          foe([150, 104], { bleed: true }),
        ],
        air: J2.riposteOn([44, 170], [150, 104], { vein: true }),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(point(ME)), { band: false, fade: 0.6 }), foe(FOE)],
      }),
    ],
    captions: [
      "Worn: Riposte's held point with a red bead at its tip, A's wound red: the counter carries a bleed. Same place, same blade; the bead is the only difference, as the vein is in the answer.",
      "The break: the point flares and goes; the trigger's hit has `applied` bleeding, so H's slash, H's vein on the body and A's bite. The drop under the foe is the renderer's Bleeding cue, not repainted.",
      "Close-up, 2.6x: the vein along the slash's line from the near rim to past the centre, two drops letting go. The 75 and the 21 s are the float's and the icon's.",
      "Run out with no melee attack: B's plain fade, the point dimming where it lay.",
    ],
  });
}

// 12 Protector's Defense -----------------------------------------------------------
{
  const W = /** @type {Pt} */ ([96, 100]);
  const a1 = /** @type {Pt} */ ([40, 160]),
    a2 = /** @type {Pt} */ ([152, 152]);
  const E = /** @type {Pt} */ ([220, 144]);
  const near = [W, a1, a2];
  const oth = (/** @type {Pt} */ p) => near.filter((q) => q !== p);
  const brackets = (k = 1) =>
    J.bracket(W, { others: oth(W) }) +
    (k > 0 ? J.bracket(a1, { ally: true, others: oth(a1) }) : "") +
    (k > 0 ? J.bracket(a2, { ally: true, others: oth(a2) }) : "");
  rows.push({
    name: "Protector's Defense (5e, 30 s): adjacent allies get 75% block; it ends if you move. The shared guard: a bracket under the feet",
    beats: [
      scene({
        ground: brackets(),
        actors: [warrior(W, E, "rest", "", { band: false }), ally(a1), ally(a2)],
        air: J.lit(J.on(W, J.u(BODY + 5.8), Math.PI / 2)),
      }),
      scene({
        ground: J.bracket(W) + J.bracket(a1, { ally: true }) + J.bracket(a2, { ally: true }),
        actors: [warrior(W, E, "rest", "", { band: false }), ally(a1), ally(a2), swinging(E, a2)],
        air: J.bracketFlare(a2, dir(a2, E), oth(a2)) + float(a2, "block"),
      }),
      scene({
        ground: J.bracket(W),
        actors: [warrior(W, E, "rest", "", { band: false }), ally(a1), ally(a2)],
        air: note(14, 206, "allies' mark cut (no render-only walk)"),
      }),
      scene({
        ground: fading(brackets()),
        actors: [warrior(W, E, "rest", "", { band: false }), ally(a1), ally(a2)],
        air: J.motion(W, [1, 0]),
      }),
    ],
    captions: [
      "The use: the bracket under the Warrior's feet, a steel arc past the band and the brass ring, ends turned up; each adjacent ally wears it thinner and paler. The allies' bracket is `protectors-defense-block`, on their snapshot statuses.",
      "An ally's block: `guardBeat` on that ally, A's guard on its own bracket, splinters down or to the side when down would enter a neighbour's bar band. The Warrior's bracket stays still: the block was the ally's.",
      "Without the render-only walk: `ownStatusesOf` never follows a status's `projectsAura`, so the allies' status has no `onBody` and only the Warrior's bracket draws. The slice adds the walk; no wire field.",
      "The Warrior moves (`endsWhenBearerMoves`): its status ends, the aura with it, every bracket on B's plain fade. Motion lines are the study's stand-in.",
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
  "taken",
  "worn, or the block",
  "the block or the answer",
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

/** The kit on a floor: the stud flaring, the bell with the held point, the lozenge's counter, the bracket. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([60, 70]),
    b = /** @type {Pt} */ ([180, 70]),
    c = /** @type {Pt} */ ([50, 176]),
    t = /** @type {Pt} */ ([126, 150]),
    d = /** @type {Pt} */ ([200, 168]);
  return scene({
    ground: J.bracket(d),
    actors: [
      warrior(a, add(a, [1, 0], 60), "rest", J.guardMark(a, "stud") + J.guardFlare(a, [1, 0]), {
        bar: false,
      }),
      warrior(b, add(b, [1, 0], 60), "rest", J.guardMark(b, "bell") + J.heldPoint(b, [-1, 0]), {
        bar: false,
      }),
      warrior(c, t, "strike", J.guardMark(c, "lozenge"), { bar: false }),
      foe(t, { bar: false }),
      warrior(d, add(d, [1, 0], 60), "rest", "", { band: false, bar: false }),
    ],
    air: J.counter(c, t, { others: [d] }),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the stud flaring, the bell with the held point, Gladiator's counter, the bracket) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk; the band all but vanishes. Every guard is iron-outlined, so the shapes read by their outline; the spark is the faintest thing here and its splinters carry it.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the iron outline is the mark, the steel a fill. The held point and the bracket read by their dark casing; the buckler's brass and the bead's red are the only warm notes.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the bracket's edge line holds it on the grass (the dark-decals rule, #5273 QA).`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The guard shapes are the brightest things at the feet, the spark the brightest on the body.`,
      HALL,
    ],
  ],
);

// Reads apart ------------------------------------------------------------------------
{
  // The nine shapes, a key at 2.6x.
  /** @type {Array<[GuardKind, string]>} */
  const nine = [
    ["stud", "Disciplined"],
    ["wedge", "Defensive"],
    ["buckler", "Shield"],
    ["bars", "Soldier's"],
    ["bell", "Bonetti's"],
    ["lens", "Wary"],
    ["lozenge", "Gladiator's"],
    ["slant", "Deflect"],
    ["hook", "Auspicious"],
  ];
  let key = "";
  nine.forEach(([k, name], i) => {
    const x = 42 + (i % 3) * 83,
      gy = 32 + Math.floor(i / 3) * 68;
    // A piece of the band round the glyph's place, the body's centre above it.
    const c = /** @type {Pt} */ ([x, gy - J2.u(BODY + 1.85)]);
    /** @type {Pt[]} */
    const arcPts = [];
    for (let j = 0; j <= 10; j++)
      arcPts.push(J2.on(c, J2.u(BODY + 1.25), Math.PI / 2 - 0.42 + j * 0.084));
    key += `<polyline points="${arcPts.map((q) => `${f(q[0])},${f(q[1])}`).join(" ")}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(J2.u(1.5))}" stroke-opacity="0.6"/>`;
    key += J2.guardGlyph([x, gy], k);
    key += text(x - 26, gy + 26, name, 9, C.ink);
  });

  // Apart at game zoom, 1 px/unit, honestly. Top: a J guard against B's
  // plate (Defy Pain) and the bare renderer stance ring. Middle: four J
  // shapes side by side, which do not hold apart at this zoom. Bottom: the
  // J flare against A's kite, a Monk's crescent and Ranger F's fan.
  const G = holyGuardVocab(1);
  const F = steelFootworkVocab(1);
  const v = /** @type {Pt} */ ([1, 0]);
  const y1 = 34,
    y2 = 102,
    y3 = 170;
  const three = [42, 124, 206].map((x) => /** @type {Pt} */ ([x, y1]));
  const four = [32, 94, 156, 218].map((x) => /** @type {Pt} */ ([x, y2]));
  const last = [32, 94, 156, 218].map((x) => /** @type {Pt} */ ([x, y3]));
  /** @type {GuardKind[]} */
  const alike = ["stud", "lens", "bell", "lozenge"];
  const bare = (/** @type {Pt} */ c, /** @type {string} */ mark, more = {}) =>
    warrior(c, add(c, v, 40), "rest", mark, { bar: false, ...more }, J1);
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 26, s, 9, C.ink);
  const apart = scene({
    Z: 1,
    actors: [
      bare(three[0], J1.guardMark(three[0], "stud")),
      bare(three[1], J1.plate(three[1])),
      bare(three[2], ""),
      ...four.map((c, i) => bare(c, J1.guardMark(c, alike[i] ?? "stud"))),
      bare(last[0], J1.guardMark(last[0], "stud")),
      bare(last[1], J1.shield(last[1], add(last[1], v, 40)), { band: false }),
      { x: last[2][0], y: y3, team: C.friend, bar: false, over: G.guard(last[2], 0.75).over },
      { x: last[3][0], y: y3, team: C.foe, band: true, bar: false, over: F.fan(last[3], [0, 1]) },
    ],
    air:
      label(three[0], "J guard") +
      label(three[1], "B plate") +
      label(three[2], "bare ring") +
      four.map((c, i) => label(c, alike[i] ?? "")).join("") +
      J1.guardFlare(last[0], v) +
      label(last[0], "J flare") +
      label(last[1], "A kite") +
      label(last[2], "Monk") +
      label(last[3], "Ranger F"),
  });

  // The counter against A's parry and H's turned blade.
  const cA = /** @type {Pt} */ ([36, 46]),
    tA = /** @type {Pt} */ ([150, 40]);
  const cB = /** @type {Pt} */ ([36, 116]),
    tB = /** @type {Pt} */ ([150, 110]);
  const cC = /** @type {Pt} */ ([36, 186]),
    tC = /** @type {Pt} */ ([150, 180]);
  const answers = scene({
    Z: 1,
    actors: [
      warrior(cA, tA, "strike", "", { band: false, bar: false }, J1),
      foe(tA, { bar: false }),
      warrior(cB, tB, "strike", "", { band: false, bar: false }, J1),
      foe(tB, { bar: false }),
      warrior(cC, tC, "strike", "", { band: false, bar: false }, J1),
      foe(tC, { bar: false }),
    ],
    air:
      J1.counter(cA, tA) +
      J1.parry(tB, cB) +
      J1.turned(cC, tC) +
      text(176, 44, "J counter", 9, C.ink) +
      text(176, 114, "A parry", 9, C.ink) +
      text(176, 184, "H turned", 9, C.ink),
  });

  // The deflection cut against I's splash cut and blade ring.
  const I1 = steelSlashVocab(1);
  const dW = /** @type {Pt} */ ([62, 70]),
    dN = /** @type {Pt} */ ([104, 44]);
  const iW = /** @type {Pt} */ ([62, 164]),
    iN = /** @type {Pt} */ ([104, 138]);
  const cuts = scene({
    Z: 1,
    actors: [
      warrior(dW, dN, "rest", J1.guardMark(dW, "slant"), { bar: false }, J1),
      foe(dN, { bar: false, bleed: true }),
      {
        x: iW[0],
        y: iW[1],
        team: C.friend,
        bar: false,
        over: I1.weapon(iW, iN, "strike") + I1.bladeRing(iW),
      },
      foe(iN, { bar: false }),
    ],
    air:
      J1.deflectCut(dW, dN) +
      I1.splashCut(iW, iN) +
      text(140, 70, "J deflection", 9, C.ink) +
      text(140, 164, "I splash cut", 9, C.ink),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the nine shapes, the guard against its neighbours, the counter, and the deflection cut",
    [
      [
        key,
        "The nine shapes, 2.6x, on the bottom place: stud, wedge, buckler, bars, bell, lens, lozenge, slant, hook. Each a different outline, but a study-zoom read only: at game zoom (next panel) they blur to specks.",
        STUDY,
      ],
      [
        apart,
        "At 1 px/unit. Top: a J guard reads as 'a guard' (three nubs), apart from B's plates and the bare ring, only just. Middle: stud, lens, bell, lozenge do not hold apart; the status icon names the stance. Bottom: the flare, A's kite, Monk, Ranger F.",
        STUDY,
      ],
      [
        answers,
        "The counter against its neighbours at 1 px/unit: a lead-in and a short thrust ending on the bite (J), two blades crossing at the foe's hand with a spark (A's parry, the interrupt), a slash stopped on the spark and glancing off (H's turned blade).",
        STUDY,
      ],
      [
        cuts,
        "The deflection cut against I's splash cut: a short kinked cut with a red glance on a bled foe, the Warrior in its slant (top); a straight steel blade flattened to level, Hundred Blades' teeth on the Warrior's rim (below).",
        STUDY,
      ],
    ],
  );
}

// The stack, the 4v4, reduced motion -------------------------------------------------
{
  const G = holyGuardVocab(S);
  const sc = /** @type {Pt} */ ([110, 176]),
    st = /** @type {Pt} */ ([110, 94]);
  const stack = scene({
    actors: [
      warrior(
        sc,
        st,
        "strike",
        J.guardMark(sc, "stud") +
          J.going(J.heldPoint(sc, dir(sc, st))) +
          J.guardFlare(sc, dir(sc, st), [st]) +
          J.pointFlare(sc, dir(sc, st)) +
          G.guard(sc, 0.75, { flare: 1 }).over,
        { enchanted: true },
      ),
      swinging(st, sc),
    ],
    air: J.riposteOn(sc, st),
  });

  // Beside it: Deflect Arrows with two foes adjacent, and an ally in Protector's aura blocking.
  const dW = /** @type {Pt} */ ([70, 84]),
    d1 = /** @type {Pt} */ ([34, 56]),
    d2 = /** @type {Pt} */ ([112, 60]),
    arc = /** @type {Pt} */ ([20, 200]);
  const pW = /** @type {Pt} */ ([170, 150]),
    pA = /** @type {Pt} */ ([214, 120]),
    pE = /** @type {Pt} */ ([226, 194]);
  const beside = scene({
    Z: 1,
    ground: J1.bracket(pW) + J1.bracket(pA, { ally: true }),
    actors: [
      warrior(
        dW,
        arc,
        "rest",
        J1.guardMark(dW, "slant") + J1.guardFlare(dW, dir(dW, arc), [d1, d2]),
        {},
        J1,
      ),
      foe(d1, { bleed: true }),
      foe(d2, { bleed: true }),
      foe(arc),
      warrior(pW, pE, "rest", "", { band: false }, J1),
      ally(pA),
      swinging(pE, pA, {}, J1),
    ],
    air:
      arrowIn(arc, dW, BODY + 7, J1) +
      J1.deflectCut(dW, d1, { others: [d2] }) +
      J1.deflectCut(dW, d2, { others: [d1] }) +
      J1.bracketFlare(pA, dir(pA, pE), [pW, pE]),
  });

  // The 4v4 at game zoom.
  const fr = /** @type {Pt[]} */ ([
    [44, 168],
    [92, 186],
    [140, 168],
    [64, 124],
  ]);
  const en = /** @type {Pt[]} */ ([
    [126, 70],
    [176, 58],
    [214, 96],
    [104, 112],
  ]);
  const [f0, f1, f2, f3] = fr;
  const [e0, e1, e2, e3] = en;
  const crowd = scene({
    Z: 1,
    ground:
      J1.bracket(f2, { others: [f1, f3, e3] }) + J1.bracket(f1, { ally: true, others: [f0, f2] }),
    actors: [
      warrior(f0, e3, "rest", J1.guardMark(f0, "bell"), {}, J1),
      ally(f1),
      warrior(f2, e2, "rest", "", { band: false }, J1),
      warrior(
        f3,
        e3,
        "strike",
        J1.guardMark(f3, "lozenge") + J1.guardFlare(f3, dir(f3, e3), [e3, f0]),
        {},
        J1,
      ),
      foe(e0),
      foe(e1),
      foe(e2, { enchanted: true }),
      swinging(e3, f3, {}, J1),
    ],
    air: J1.counter(f3, e3, { others: [f0, e0] }) + J1.glint(f0, e3),
  });

  const q = /** @type {Pt[]} */ ([
    [44, 104],
    [126, 104],
    [208, 104],
  ]);
  const [q0, q1, q2] = q;
  const qt = /** @type {Pt} */ ([126, 50]);
  const stills = scene({
    Z: 1,
    actors: [
      warrior(
        q0,
        add(q0, [1, 0], 40),
        "rest",
        J1.guardMark(q0, "stud") + J1.guardFlare(q0, [1, 0]),
        { bar: false },
        J1,
      ),
      warrior(
        q1,
        qt,
        "strike",
        J1.heldPoint(q1, [1, 0], { a: 0.5 }),
        { band: false, bar: false },
        J1,
      ),
      foe(qt, { bar: false }),
      warrior(
        q2,
        add(q2, [1, 0], 40),
        "rest",
        J1.guardMark(q2, "bars", { a: 0.4 }),
        { bar: false },
        J1,
      ),
    ],
    air:
      J1.counter(q1, qt) +
      text(q0[0] - 22, 150, "the flare", 9, C.ink) +
      text(q1[0] - 24, 150, "the answer", 9, C.ink) +
      text(q2[0] - 26, 150, "dim, a state", 9, C.ink),
  });

  extraRow(
    rows.length + 2,
    "The stack (the card's scene), beside it Deflect Arrows and Protector's aura, the 4v4 at game zoom, and reduced motion",
    [
      [
        stack,
        "The Warrior due south of a foe, in Disciplined Stance, Riposte worn, under a Monk's Guardian, blocking a sword: the stud's flare, the point's flare and the Guardian's gold arc together; the point goes; the counter's slash lands on the foe. None names the blocker.",
        STUDY,
      ],
      [
        beside,
        "Beside it at 1 px/unit: a Warrior in Deflect Arrows blocks an arrow from below, two foes adjacent each take a deflection cut; right, an ally in Protector's aura blocks a swing, its own bracket flaring sideways, the Warrior's bracket still.",
        STUDY,
      ],
      [
        crowd,
        "The 4v4 at game zoom: Bonetti's gaining Energy, Protector's on one ally, Gladiator's blocking and countering. Each guard is a 2-3 px nub: it reads as 'a guard', barely, never which one; the counter's thrust stops at its foe's rim, its lead-in clear of every bar.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held 300 ms. The flare is the spark and splinters still; the answer the thrust and the bite; the dim bars a state, not a motion. The taking ring is cut; a one-shot's break is one frame, flare and mark at half.",
        STUDY,
      ],
    ],
  );
}

// The r+8 clamps, the hard way -------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 176]),
    at = /** @type {Pt} */ ([124, 96]);
  const bars = (/** @type {Pt[]} */ ps, V = J) => ps.map((p) => V.barLine(p)).join("");
  const glad = scene({
    actors: [
      warrior(wc, at, "strike", J.guardMark(wc, "lozenge") + J.guardFlare(wc, dir(wc, at), [at])),
      swinging(at, wc),
    ],
    air: J.counter(wc, at) + bars([wc, at]),
  });
  const dead = scene({
    actors: [
      warrior(
        wc,
        at,
        "strike",
        J.going(J.heldPoint(wc, dir(wc, at), { deadly: true })) + J.pointFlare(wc, dir(wc, at)),
        { band: false },
      ),
      swinging(at, wc, { bleed: true }),
    ],
    air: J.riposteOn(wc, at, { vein: true }) + bars([wc, at]),
  });
  // Deflect Arrows with a bled foe on every side, at game zoom.
  const hc = /** @type {Pt} */ ([124, 118]);
  const ring = /** @type {Pt[]} */ (
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i * Math.PI) / 4;
      return [
        hc[0] + Math.cos(a) * 42 * (i % 2 ? 1.25 : 1),
        hc[1] + Math.sin(a) * 42 * (i % 2 ? 0.95 : 1),
      ];
    })
  );
  const deflectAll = scene({
    Z: 1,
    actors: [
      warrior(
        hc,
        ring[7],
        "rest",
        J1.guardMark(hc, "slant") + J1.guardFlare(hc, dir(hc, ring[7]), ring),
        {},
        J1,
      ),
      ...ring.map((p) => foe(p, { bleed: true })),
    ],
    air:
      ring.map((p) => J1.deflectCut(hc, p, { others: ring.filter((q) => q !== p) })).join("") +
      bars([hc, ...ring], J1),
  });
  // Protector's Defense with an ally on every side, the north and east ones blocking.
  const pr = /** @type {Pt[]} */ (
    [0, 1, 2, 3, 4, 5].map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      return [hc[0] + Math.cos(a) * 46, hc[1] + Math.sin(a) * 42];
    })
  );
  const everyone = [hc, ...pr];
  const others = (/** @type {Pt} */ p) => everyone.filter((q) => q !== p);
  const protectAll = scene({
    Z: 1,
    ground:
      J1.bracket(hc, { others: others(hc) }) +
      pr.map((p) => J1.bracket(p, { ally: true, others: others(p) })).join(""),
    actors: [warrior(hc, pr[0], "rest", "", { band: false }, J1), ...pr.map((p) => ally(p))],
    air:
      J1.bracketFlare(pr[0], [0, -1], others(pr[0])) +
      J1.bracketFlare(pr[2], [1, 0], others(pr[2])) +
      J1.bracketFlare(pr[3], [0, 1], others(pr[3])) +
      bars(everyone, J1),
  });
  extraRow(
    rows.length + 3,
    "The r+8 clamps, the hard way: the attacker due north of the Warrior, and the bled foes and the allies on every side (dashed: each body's health bar line)",
    [
      [
        glad,
        "Gladiator's, the attacker due north: the flare goes to a flank (the top is never a place), splinters outward; the counter's lead-in steps round the Warrior's own bar band and comes in level at the attacker's chest. Nothing crosses a dashed line.",
        STUDY,
      ],
      [
        dead,
        "Deadly Riposte, the attacker due north: the held point lies on the weapon hand's flank and flares outward; H's slash comes in from the weapon hand's side under both bars, the vein inside the disc.",
        STUDY,
      ],
      [
        deflectAll,
        "Deflect Arrows at 1 px/unit with a bled foe on every side: each cut is aimed from the Warrior, flattened toward level and stepped down to the waist or knee until it clears every band; the north foe's lies beside its chest, not across the Warrior's bar.",
        STUDY,
      ],
      [
        protectAll,
        "Protector's Defense at 1 px/unit, six allies round: a bracket under feet standing in another body's bar band is left out (the Warrior's, the top three). The north, south-east and south allies block; the north one has no clear place, so its flare is left out.",
        STUDY,
      ],
    ],
  );
}

// The attacker due south -------------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 92]),
    at = /** @type {Pt} */ ([124, 172]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => J.barLine(p)).join("");
  const glad = scene({
    actors: [
      warrior(wc, at, "strike", J.guardMark(wc, "lozenge") + J.guardFlare(wc, dir(wc, at), [at])),
      swinging(at, wc),
    ],
    air: J.counter(wc, at) + bars([wc, at]),
  });
  const rip = scene({
    actors: [
      warrior(
        wc,
        at,
        "strike",
        J.guardMark(wc, "stud") +
          J.going(J.heldPoint(wc, dir(wc, at))) +
          J.guardFlare(wc, dir(wc, at), [at]) +
          J.pointFlare(wc, dir(wc, at)),
      ),
      swinging(at, wc),
    ],
    air: J.riposteOn(wc, at) + bars([wc, at]),
  });
  extraRow(
    rows.length + 4,
    "The attacker due south: the Warrior's band over the attacker's head, at melee range (dashed: each body's health bar line)",
    [
      [
        glad,
        "Gladiator's, the attacker due south: the bottom place lies in the attacker's bar band, so the flare takes a flank, 0.3 rad above level, which clears it; the counter's lead-in steps round that band to the side and comes in level.",
        STUDY,
      ],
      [
        rip,
        "Riposte beside Disciplined, the attacker due south: the stud and the point flare together, the point level on the flank; H's slash runs at the attacker's chest, its lead-in round the attacker's bar. Nothing of ours crosses a dashed line.",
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
    "#5273 Warrior slice, Tactics board J: the blocks. The held guard: a shape in the band, A's guard flaring on it, and what a block does",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-6 (the worn guards); slice 2: rows 7-12 (the guards that answer). Rank 12. Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (every J shape) · spark ${STEEL.spark} (A's guard) · elite ${STEEL.eliteGold} · brass ${STEEL.brass} (the boss) · wound ${STEEL.wound} (the bead, the cut's lip)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `pale steel ${STEEL.stance} is the renderer's stance band · energy ${STEEL.energy} A's glint · shield arc, block float, Bleeding drop, crit tint, icons: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · guards r-1..r+4.8, flanks and bottom · held point r+5.6..r+11.6, level, 4.5 u up · bracket r+5.8, ±0.55 rad · flare: A's guard on a clear place`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-blocks-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
