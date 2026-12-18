// The Steel blows study board: Warrior slice of #5273, Strength board A, the
// eleven blows: Power Attack, Bull's Strike, Protector's Strike, Griffon's
// Sweep, Magehunter Strike, Body Blow, Leviathan's Sweep, Disarm,
// Counterattack, Shield Bash and Headbutt. It is the first Warrior board and
// sets the family language (steel, weight, adrenaline). Row 0 is the language
// (the edge, the bite and the stamp; the fall and the wound; the parry and the
// through; the glint and the shield), then a row of four beats per skill (the
// wind-up, the blow, the payoff, the other case), then the floors, and the
// reads-apart row with the stack, a 4v4 at game zoom and the reduced-motion
// stills. The shapes live in `steel-study-vocab.mjs`;
// `node scripts/assets/5273-steel-blows-study.mjs` writes
// docs/art/5273-steel-blows-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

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
import { steelVocab } from "./steel-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelVocab(S);
const D2 = steelVocab(2.4); // the close-ups
const D1 = steelVocab(1); // game zoom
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
  const V = steelVocab(Z);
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

/** The Warrior at `c` facing `t`, weapon posed. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.weapon(c, t, pose),
  });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `c`: a dim blade out. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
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

/** The low sweep's bite: on the legs, not the chest. @param {Pt} t @param {Pt} c */
const lowBite = (t, c, V = D) => V.bite(t, c, 0.9, add(V.chest(t, c), [0, 1], V.u(8)));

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
    name: "Steel, the blow: the weapon meets the body on the line of the swing, at chest height, and the weight lands on the floor behind the foe. Nothing travels.",
    beats: [
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER),
      }),
      scene({
        ground: D.slam(fL, cL, rnd),
        actors: [
          warrior(cL, fL, "strike"),
          foe(fL, { down: true }),
          warrior(cR, fR, "strike"),
          foe(fR, { over: D.stain(fR) }),
        ],
        air: D.edge(cL, fL) + D.edge(cR, fR) + D.bite(fR, cR) + D.gash(fR, cR),
      }),
      scene({
        actors: [warrior(cL, fL, "strike"), swinging(fL, cL), warrior(cR, fR, "strike"), foe(fR)],
        air: D.parry(fL, cL) + D.through(fR, cR) + D.edge(cR, fR) + D.bite(fR, cR),
      }),
      scene({
        ground: D.stamp(fL, cL) + D.slam(fR, cR, rnd),
        actors: [
          warrior(cL, fL, "strike"),
          swinging(fL, cL),
          warrior(cR, fR, "rest", { over: D.shield(cR, fR, true) }),
          foe(fR, { down: true }),
        ],
        air:
          D.edge(cL, fL) +
          D.bite(fL, cL) +
          D.glint(cL, fL) +
          D.foeSwing(fR, cR, 0.55) +
          D.guard(cR, fR),
      }),
    ],
    captions: [
      "The blow. The edge is the swing's path, drawn once: a steel crescent lit along its spine, iron-edged, wide at the hand and thin at the tip. The bite is where it meets the body: the renderer's gold star under a lit chevron. The weight is the stamp on the floor behind the foe.",
      "The payoffs, only when real. The fall: the stamp closes into a ring and throws three iron ticks; the body is the renderer's lying pose. The wound: the cut itself, dark red down the chest, over the renderer's stain. A blow with no payoff draws neither.",
      "The parry is the interrupt: two blades crossing at the foe's hand, the foe's knocked wide, a spark at the cross. Nothing at the head: that is Arcane's snap. The through: the brass ring stays whole, notched twice where the edge crosses it.",
      "The glint: a blue star at the weapon hand and two motes into the chest, the Energy a riposte took back. The shield: a kite at the off hand, iron with a steel rim and a brass boss, never a ring (a stance's ring is pale steel); a blow caught on it sparks and its owner falls.",
    ],
  });
}

// 1 Power Attack ------------------------------------------------------------------------
{
  const c2 = /** @type {Pt} */ ([70, 150]),
    t2 = /** @type {Pt} */ ([150, 118]);
  rows.push({
    name: "Power Attack (5e, 0 s, 3 s): +34 damage. The baseline blow.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER) + float(FOE, "-34"),
      }),
      scene({
        Z: 2.4,
        ground: D2.stamp(t2, c2),
        actors: [warrior(c2, t2, "strike", {}, D2), foe(t2)],
        air: D2.edge(c2, t2) + D2.bite(t2, c2),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind"), armed(FOE, CASTER, { stance: true })],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "The wind-up is the renderer's weapon pose and nothing of ours: an attack skill's cast hook never draws (cast-beats.ts), so the family has no cast beat. 0 s activation: the swing starts at once. Every blow on this board begins here.",
      "The blow: the edge, the bite over the gold star the renderer already draws on an attack-skill hit, the stamp behind the foe. This is the baseline every other row adds to; the 34 is the red float's, never the art's.",
      "Close-up, 2.4x. The stamp is a half-ring on the floor opening toward the Warrior: an iron-dark band with a pale rim on its outside, flat and still, nothing rising off it (Earth and Fire rise). The chevron's point is the iron dot where the edge stopped.",
      "Blocked or missed: no hit, so no impact plays; the renderer floats the word. The wind-up pose is all there is, and the foe's stance ring is the renderer's. Every row's blocked case is this one, except the two sweeps.",
    ],
  });
}

// 2 Bull's Strike -----------------------------------------------------------------------
{
  const rnd = prng(21);
  rows.push({
    name: "Bull's Strike (5e, 0 s, 10 s): +25 and a 2 s knockdown on a moving foe.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)], air: D.motion(FOE, AWAY) }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.motion(FOE, AWAY) + D.edge(CASTER, FOE) + D.bite(FOE, CASTER) + float(FOE, "-25"),
      }),
      scene({
        ground: D.slam(FOE, CASTER, rnd),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { down: true })],
        air: D.edge(CASTER, FOE, { stop: 0.8 }),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER),
      }),
    ],
    captions: [
      "Wind-up at a running foe. The motion lines are the study's stand-in; in game the body slides. The strike needs the foe moving at the hit, not at the start, so the panel promises nothing yet.",
      "The blow lands: edge, bite and stamp as Power Attack's, the foe still on its feet for the first frame. The 25 is the float's.",
      "The fall, 150 ms on: the stamp closes to a ring and throws its ticks, the body goes to the renderer's lying pose for 2 s, pale and flat. `knocked` on the hit is the whole read: it is true only when the foe was moving.",
      "A standing foe: the plain blow and no fall. Nothing says 'it was not moving' beyond the absence; the blow itself never changes.",
    ],
  });
}

// 3 Protector's Strike --------------------------------------------------------------------
{
  rows.push({
    name: "Protector's Strike (5e, 1/2 s, 6 s): +34 on a moving foe. The quick blow; its payoff is cut.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind", { cast: 0.5 }), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 0.8),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air:
          D.speed(CASTER, FOE) +
          D.edge(CASTER, FOE, { short: true }) +
          D.bite(FOE, CASTER, 0.9) +
          float(FOE, "-20"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 0.8),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air:
          D.motion(FOE, AWAY) +
          D.speed(CASTER, FOE) +
          D.edge(CASTER, FOE, { short: true }) +
          D.bite(FOE, CASTER, 0.9) +
          float(FOE, "-34"),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind", { cast: 0.5 }), armed(FOE, CASTER, { stance: true })],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "Half a second: the wind-up held, the cast bar filling. Still no cast art: an attack's cast hook does not draw.",
      "The quick blow: a shorter edge with two speed lines at its heel, a lighter stamp, the bite a touch smaller. The cheap fast blow reads light on purpose.",
      "The payoff is cut. The client has no 'was moving' on a hit and no amount, and the bonus is the skill's only effect, so the blow on a runner is the blow on a stander with a bigger red number. Named here, not faked.",
      "Blocked: the wind-up only, the renderer's word. Nothing else.",
    ],
  });
}

// 4 Griffon's Sweep -----------------------------------------------------------------------
{
  const rnd = prng(41);
  rows.push({
    name: "Griffon's Sweep (5e, 0 s, 8 s): +17; if blocked, the foe is knocked down and takes 29. The diving sweep.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "rest"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE, { low: true }) + lowBite(FOE, CASTER) + float(FOE, "-17"),
      }),
      scene({
        ground: D.slam(FOE, CASTER, rnd),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { down: true, stance: true })],
        air:
          D.edge(CASTER, FOE, { low: true, stop: 0.55 }) + float(FOE, "Blocked  -29", FLOAT_INFO),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE, { low: true, stop: 0.3 }),
      }),
    ],
    captions: [
      "Wind-up with the blade low: the sweep comes in at the knees, so the pose is the lowered hold, not the raised wind-up.",
      "The sweep: the edge flattened to an ellipse arc at knee height, sloping down from heel to tip (it dives), the bite low on the body, the stamp. The 17 is the float's.",
      "Blocked: the sweep stops at the guard and takes the legs anyway. `knocked` and `damage` on the hit are the block's own after-effects (the catalog's onBlocked), so the fall and the 29 play on a hit the attack never made. Real data, not a guess.",
      "Missed: no block, no hit, nothing plays; the arc is the pose's own motion, drawn here only to show the sweep going by. As every other blow's miss.",
    ],
  });
}

// 5 Magehunter Strike ----------------------------------------------------------------------
{
  rows.push({
    name: "Magehunter Strike (elite, 5e, 1/2 s, 3 s): +21; cannot be blocked by an enchanted foe. The through.",
    elite: true,
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind", { cast: 0.5 }), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE, { elite: true }) + D.bite(FOE, CASTER) + float(FOE, "-21"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), armed(FOE, CASTER, { stance: true })],
        air:
          D.through(FOE, CASTER) +
          D.edge(CASTER, FOE, { elite: true }) +
          D.bite(FOE, CASTER) +
          float(FOE, "-21"),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "wind", { cast: 0.5 }), armed(FOE, CASTER, { stance: true })],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
    ],
    captions: [
      "Wind-up, half a second. The elite shows only in the blow: there is no sigil at the cast, because there is no cast art for an attack.",
      "The blow with the elite's gold hairline down the spine of the edge; otherwise Power Attack's. The one place on the board gold is ours rather than the renderer's star.",
      "Through: the foe is enchanted and in a blocking stance, and the blow cannot be blocked. The brass ring stays whole, notched twice where the edge crosses it. `enchantments` on the hit is real data; the through draws only when it is not empty.",
      "No enchantment and a block: nothing, the renderer's word. The through never draws on a foe with no ring to notch, and the hairline never draws without a hit.",
    ],
  });
}

// 6 Body Blow ----------------------------------------------------------------------------
{
  const rnd = prng(61);
  rows.push({
    name: "Body Blow (7 adrenaline, 0 s): +34; a foe with Cracked Armor takes a 12 s Deep Wound. The heavy blow and the wound.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER, 1.15) + float(FOE, "-34"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [
          warrior(CASTER, FOE, "strike"),
          foe(FOE, { over: D.cracked(FOE, rnd) + D.stain(FOE) }),
        ],
        air:
          D.edge(CASTER, FOE) + D.bite(FOE, CASTER, 1.15) + D.gash(FOE, CASTER) + float(FOE, "-34"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 1.4),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER, 1.15),
      }),
    ],
    captions: [
      "Seven strikes of adrenaline. The cost lives on the skill bar and nowhere on the frame (adrenaline never reaches the client's events), so the wind-up is the pose and the family's 'adrenaline' is the weight of what follows.",
      "The heavy blow: the stamp at 1.4, the bite larger; otherwise the baseline. Weight is the adrenal blows' tell across the Warrior boards: the stamp grows, the edge does not.",
      "On a foe with Cracked Armor (the renderer's pale flecks): the gash, dark red down the chest along the blow, lit on its upper lip, over the renderer's stain. `applied` holds deep-wound on the hit: real data, drawn only then.",
      "A whole foe: the heavy blow and nothing more. No gash without the status; the stain is the renderer's and comes only with it.",
    ],
  });
}

// 7 Leviathan's Sweep -----------------------------------------------------------------------
{
  const rnd = prng(71);
  const cL = /** @type {Pt} */ ([60, 150]),
    fL = /** @type {Pt} */ ([118, 122]);
  const cR = /** @type {Pt} */ ([150, 150]),
    fR = /** @type {Pt} */ ([208, 122]);
  rows.push({
    name: "Leviathan's Sweep (5e, 0 s, 8 s): Griffon's twin, +17 and the knockdown on a block. The rising sweep.",
    beats: [
      scene({ actors: [warrior(CASTER, FOE, "rest"), foe(FOE)] }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air:
          D.edge(CASTER, FOE, { low: true, rise: true }) + lowBite(FOE, CASTER) + float(FOE, "-17"),
      }),
      scene({
        ground: D.slam(FOE, CASTER, rnd),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { down: true, stance: true })],
        air:
          D.edge(CASTER, FOE, { low: true, rise: true, stop: 0.55 }) +
          float(FOE, "Blocked  -29", FLOAT_INFO),
      }),
      scene({
        ground: D.stamp(fL, cL) + D.stamp(fR, cR),
        actors: [
          warrior(cL, fL, "strike"),
          foe(fL, { bar: false }),
          warrior(cR, fR, "strike"),
          foe(fR, { bar: false }),
        ],
        air:
          D.edge(cL, fL, { low: true }) +
          lowBite(fL, cL) +
          D.edge(cR, fR, { low: true, rise: true }) +
          lowBite(fR, cR),
      }),
    ],
    captions: [
      "Wind-up low, as Griffon's. The two sweeps share their data to the digit, so the pose is the same.",
      "The sweep rising: the same flat arc at knee height, sloping up from heel to tip. The bite low, the stamp. The 17 is the float's.",
      "Blocked: the fall, as Griffon's, from the block's own `knocked` and `damage`. The slope is the only thing that says which sweep took the legs.",
      "Griffon's (left) dives, Leviathan's (right) rises. At game zoom both read as 'a sweep', and that is enough: the bar says which. The slope is for the replay and the study, not the fight.",
    ],
  });
}

// 8 Disarm --------------------------------------------------------------------------------
{
  rows.push({
    name: "Disarm (sword, 5e, 1/2 s, 20 s): interrupts; if it cut an attack short, the foe's attacks are disabled 2.4 s. The parry.",
    beats: [
      scene({
        actors: [warrior(CASTER, FOE, "wind", { cast: 0.5 }), swinging(FOE, CASTER)],
        air: D.foeSwing(FOE, CASTER, 0.6),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 0.8),
        actors: [warrior(CASTER, FOE, "strike"), swinging(FOE, CASTER)],
        air: D.parry(FOE, CASTER) + D.bite(FOE, CASTER, 0.9),
      }),
      scene({
        actors: [warrior(CASTER, FOE, "rest"), armed(FOE, CASTER)],
        air: float(FOE, "Disabled", FLOAT_INFO),
      }),
      scene({
        ground: D.stamp(FOE, CASTER, 0.8),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER, 0.9),
      }),
    ],
    captions: [
      "Wind-up at a foe mid-swing, half a second. A sword is required; the renderer's pose is the sword's. The foe's own arc is the study's grey stand-in for 'it is attacking'.",
      "The parry: the interrupt. The foe's blade knocked wide, our edge across it, the spark at the cross, the bite under it (Disarm still strikes for weapon damage, with no bonus). `interrupted` on the hit is real: the parry draws on it alone.",
      "The disable, 2.4 s: the renderer's lock layer on the foe's bar, from the `skill-disabled` events (#5373). In the world, nothing of ours: the foe's lowered blade is the pose, and the parry was the read.",
      "A foe not attacking: the interrupt finds nothing (`interrupt-missed`, no hit of its own) and the sword still lands: the baseline blow, no parry, no star bigger than any other.",
    ],
  });
}

// 9 Counterattack ---------------------------------------------------------------------------
{
  rows.push({
    name: "Counterattack (5e, 0 s, 6 s): +29; if the foe was attacking, you gain 5 Energy. The riposte and the glint.",
    beats: [
      scene({
        actors: [warrior(CASTER, FOE, "wind"), swinging(FOE, CASTER)],
        air: D.foeSwing(FOE, CASTER, 0.6),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), swinging(FOE, CASTER)],
        air:
          D.foeSwing(FOE, CASTER, 0.7) +
          D.edge(CASTER, FOE) +
          D.bite(FOE, CASTER) +
          float(FOE, "-29"),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), swinging(FOE, CASTER)],
        air: D.edge(CASTER, FOE, { stop: 0.9 }) + D.bite(FOE, CASTER) + D.glint(CASTER, FOE),
      }),
      scene({
        ground: D.stamp(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: D.edge(CASTER, FOE) + D.bite(FOE, CASTER) + float(FOE, "-29"),
      }),
    ],
    captions: [
      "Wind-up as the foe swings. 0 s: the riposte goes in under the foe's arc.",
      "The riposte: inside the foe's swing, the edge and the bite, the stamp behind. Nothing yet says it paid.",
      "The glint, the frame after: a blue star at the weapon hand and two motes into the chest. `energy` on the frame is true only when the foe was attacking, so the glint is the payoff's own read. Five Energy; the count is the art's, fixed.",
      "An idle foe: the blow, no glint. The blue never draws without `energy`, and `energy` never comes without the attack.",
    ],
  });
}

// 10 Shield Bash ---------------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Shield Bash (skill, 5e, 0 s, 20 s): with a shield, for 9.8 s the next melee blow is blocked and its attacker knocked down 2 s. The shield.",
    beats: [
      scene({
        actors: [
          warrior(CASTER, FOE, "rest", { over: D.shield(CASTER, FOE, true) }),
          armed(FOE, CASTER),
        ],
      }),
      scene({
        actors: [warrior(CASTER, FOE, "rest", { over: D.shield(CASTER, FOE) }), armed(FOE, CASTER)],
      }),
      scene({
        ground: D.slam(FOE, CASTER, rnd),
        actors: [
          warrior(CASTER, FOE, "rest", { over: D.shield(CASTER, FOE, true) }),
          foe(FOE, { down: true }),
        ],
        air:
          D.foeSwing(FOE, CASTER, 0.55) + D.guard(CASTER, FOE) + float(FOE, "Blocked", FLOAT_INFO),
      }),
      scene({
        actors: [
          warrior(CASTER, FOE, "rest", { over: `<g opacity="0.35">${D.shield(CASTER, FOE)}</g>` }),
          armed(FOE, CASTER),
        ],
      }),
    ],
    captions: [
      "The cast: a skill, not an attack, so the cast art plays. The kite raised between the bodies for a beat, iron with a steel rim and a brass boss. No shield in hand: the skill does nothing and nothing draws.",
      "Worn, 9.8 s: the kite low at the off hand (the hex board's pane sits at the slot; the shield sits on the body). It is not a ring, so a stance beside it stays a stance and an enchantment stays brass.",
      "The trigger: a melee blow comes in, stops on the shield (the six-point spark and three splinters), and the attacker falls: the slam under it, the lying pose. An impact keyed on warrior.shield-bash with the offender `knocked`; the kite goes with it.",
      "Ten seconds with no melee blow: the kite fades, nothing else. A spell or an arrow passes it untouched: the block is melee only, and the art promises nothing to anything but a blade.",
    ],
  });
}

// 11 Headbutt ---------------------------------------------------------------------------------
{
  const near = /** @type {Pt} */ ([124, 122]);
  rows.push({
    name: "Headbutt (elite skill, touch, 10e, 3/4 s, 10 s): 88 damage, then you are Dazed 10 s. The brow.",
    elite: true,
    beats: [
      scene({
        actors: [
          warrior(CASTER, near, "rest", { cast: 0.6, over: D.brow(CASTER, near, 0.8) }),
          foe(near),
        ],
      }),
      scene({
        ground: D.stamp(near, CASTER, 1.4),
        actors: [warrior(CASTER, near, "rest", { over: D.brow(CASTER, near, 1) }), foe(near)],
        air:
          D.bite(near, CASTER, 1.2, add(D.head(near), dir(near, CASTER), D.u(6))) +
          float(near, "-88"),
      }),
      scene({
        actors: [
          warrior(CASTER, near, "rest", { over: D.dazed(CASTER, 0.6) }),
          foe(near, { health: 0.45 }),
        ],
      }),
      scene({
        actors: [
          warrior(CASTER, near, "rest", {
            cast: 0.4,
            over: `<g opacity="0.4">${D.brow(CASTER, near, 0.8)}</g>`,
          }),
          swinging(near, CASTER),
        ],
        air: D.foeSwing(near, CASTER, 0.8),
      }),
    ],
    captions: [
      "The cast, 3/4 s: a skill with a touch, so the cast art plays. The brow, a gold-rimmed steel crescent over the Warrior's head, lowers toward the foe as the bar fills. No weapon in it: the head is the weapon.",
      "The butt: the brow against the foe's head and the bite at head height, the one Steel mark that goes where Arcane lives, steel and brief, no glow and no glass. The stamp heavy for 88. `damage` on the hit is the read.",
      "The price: Dazed on the Warrior for 10 s, the renderer's two sparks circling the head. The caster is not a hit on its own frame (its status makes no hit), so the impact draws nothing for it; the status cue carries it, and that is enough.",
      "Interrupted mid-cast: the brow fades, nothing lands. Out of touch range the skill does not fire at all. A touch cannot be blocked, so there is no blocked case.",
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
const HEADS = ["the wind-up", "the blow", "the payoff", "the other case"];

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

/** The kit on a floor: a blow with its stamp, a fall, a wound, a parry. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const c1 = /** @type {Pt} */ ([42, 92]),
    t1 = /** @type {Pt} */ ([98, 66]);
  const c2 = /** @type {Pt} */ ([150, 92]),
    t2 = /** @type {Pt} */ ([206, 66]);
  const c3 = /** @type {Pt} */ ([42, 190]),
    t3 = /** @type {Pt} */ ([98, 164]);
  const c4 = /** @type {Pt} */ ([150, 190]),
    t4 = /** @type {Pt} */ ([206, 164]);
  return scene({
    ground: D.stamp(t1, c1) + D.slam(t2, c2, rnd) + D.stamp(t3, c3, 1.4) + D.stamp(t4, c4, 0.8),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      foe(t2, { down: true }),
      warrior(c3, t3, "strike", { bar: false }),
      foe(t3, { bar: false, over: D.stain(t3) }),
      warrior(c4, t4, "strike", { bar: false }),
      swinging(t4, c4, { bar: false }),
    ],
    air:
      D.edge(c1, t1) +
      D.bite(t1, c1) +
      D.edge(c2, t2, { stop: 0.8 }) +
      D.edge(c3, t3) +
      D.bite(t3, c3, 1.15) +
      D.gash(t3, c3) +
      D.parry(t4, c4) +
      D.bite(t4, c4, 0.9),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a blow and its stamp, a fall, a wound, a parry) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk. The iron outline carries every blade and the stamp's dark band carries the weight; the lit rim all but vanishes and is not missed. The gash and the gold hold on their own.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the stamp's band is the mark, the rim a hint. The edge's lit spine still separates it from the sand because the iron outline sits between them. The parry's spark is the brightest thing on the panel, which is right.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the band sinks into the grass and the pale rim carries the stamp (the dark-decals rule, #5273 QA). Steel and the lit spine read at once; the gash needs its lit lip here.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the family's best floor. The rim draws the stamp whole, the ticks of the slam read as thrown stone, and the edge is the brightest line on screen for its one frame.`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  // Apart from: four impacts at game zoom, one per family, on four foes.
  const c = /** @type {Pt} */ ([30, 150]);
  const foes = /** @type {Pt[]} */ ([
    [70, 100],
    [120, 100],
    [170, 100],
    [220, 100],
  ]);
  const arcaneSnap = (/** @type {Pt} */ t) => {
    const h = D1.head(t);
    let s = disc(h[0], h[1], 7, "#f7ecff", 0.35);
    for (let i = 0; i < 3; i++) {
      const a = -1.2 + i * 0.5;
      s += line([D1.on(h, 3, a), D1.on(h, 10, a)], "#ff8fd4", 1.4, 1);
    }
    return s;
  };
  const holyStrike = (/** @type {Pt} */ t) =>
    `<rect x="${f(t[0] - 5)}" y="${f(t[1] - 46)}" width="10" height="46" fill="#fff3c4" fill-opacity="0.55"/>` +
    disc(t[0], t[1] + 8, 9, "#ffe38a", 0.6);
  const fireStrike = (/** @type {Pt} */ t) =>
    disc(t[0], t[1] + 8, 11, "#ff8a3d", 0.75) + disc(t[0], t[1] + 4, 6, "#ffe890", 0.9);
  const apart = scene({
    Z: 1,
    ground: D1.stamp(foes[0], c),
    actors: [
      { x: c[0], y: c[1], team: C.friend, bar: false, over: D1.weapon(c, foes[0], "strike") },
      ...foes.map((t) => foe(t, { bar: false })),
    ],
    air:
      D1.edge(c, foes[0]) +
      D1.bite(foes[0], c) +
      arcaneSnap(foes[1]) +
      holyStrike(foes[2]) +
      fireStrike(foes[3]) +
      text(58, 140, "Steel", 9, C.ink) +
      text(106, 140, "Arcane", 9, C.ink) +
      text(160, 140, "Holy", 9, C.ink) +
      text(212, 140, "Fire", 9, C.ink),
  });

  // The stack: Shield Bash worn beside a stance, an enchantment and a hex.
  const w = /** @type {Pt} */ ([125, 118]);
  const stack = scene({
    actors: [
      warrior(w, [200, 118], "rest", {
        stance: true,
        enchanted: true,
        hexed: true,
        health: 0.7,
        over: D.shield(w, [200, 118]),
      }),
    ],
    air: text(20, 200, "the rings are the renderer's; the kite is ours", 9, C.inkDim),
  });

  // 4v4 at game zoom: two blows landing in a crowd.
  const fr = /** @type {Pt[]} */ ([
    [40, 150],
    [70, 180],
    [60, 110],
    [100, 190],
  ]);
  const en = /** @type {Pt[]} */ ([
    [110, 120],
    [150, 150],
    [170, 100],
    [200, 170],
  ]);
  const crowd = scene({
    Z: 1,
    ground: D1.stamp(en[0], fr[2]) + D1.slam(en[1], fr[0], rnd),
    actors: [
      { x: fr[0][0], y: fr[0][1], team: C.friend, over: D1.weapon(fr[0], en[1], "strike") },
      { x: fr[1][0], y: fr[1][1], team: C.friend },
      { x: fr[2][0], y: fr[2][1], team: C.friend, over: D1.weapon(fr[2], en[0], "strike") },
      { x: fr[3][0], y: fr[3][1], team: C.friend, cast: 0.5 },
      foe(en[0]),
      foe(en[1], { down: true }),
      foe(en[2], { enchanted: true }),
      foe(en[3], { cast: 0.3 }),
    ],
    air:
      D1.edge(fr[2], en[0]) +
      D1.bite(en[0], fr[2]) +
      D1.edge(fr[0], en[1], { stop: 0.8 }) +
      float(en[0], "-34", FLOAT_HARM, 1),
  });

  // Reduced motion: three stills held.
  const stills = (() => {
    const pairs = /** @type {Array<[Pt, Pt]>} */ ([
      [
        [30, 130],
        [70, 106],
      ],
      [
        [110, 130],
        [150, 106],
      ],
      [
        [190, 130],
        [230, 106],
      ],
    ]);
    const [p0, p1, p2] = pairs;
    return scene({
      Z: 1,
      ground: D1.stamp(p0[1], p0[0]) + D1.slam(p1[1], p1[0], rnd) + D1.stamp(p2[1], p2[0], 0.8),
      actors: [
        {
          x: p0[0][0],
          y: p0[0][1],
          team: C.friend,
          bar: false,
          over: D1.weapon(p0[0], p0[1], "strike"),
        },
        foe(p0[1], { bar: false }),
        {
          x: p1[0][0],
          y: p1[0][1],
          team: C.friend,
          bar: false,
          over: D1.weapon(p1[0], p1[1], "strike"),
        },
        foe(p1[1], { down: true }),
        {
          x: p2[0][0],
          y: p2[0][1],
          team: C.friend,
          bar: false,
          over: D1.weapon(p2[0], p2[1], "strike"),
        },
        swinging(p2[1], p2[0], { bar: false }, D1),
      ],
      air:
        D1.edge(p0[0], p0[1]) +
        D1.bite(p0[1], p0[0]) +
        D1.edge(p1[0], p1[1], { stop: 0.8 }) +
        D1.parry(p2[1], p2[0]) +
        text(44, 170, "the blow", 9, C.ink) +
        text(126, 170, "the fall", 9, C.ink) +
        text(204, 170, "the parry", 9, C.ink),
    });
  })();

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "Apart from the rest, at 1 px/unit. Steel is at the chest and on the floor behind the foe: a blade and a stamp. Arcane is at the head, pink slivers over a glow. Holy comes down from above onto the feet. Fire comes up off the ground. No two share a height or a colour.",
      STUDY,
    ],
    [
      stack,
      "The stack. A Warrior in a stance (the renderer's pale steel ring), enchanted (brass), hexed (the violet halo) and wearing Shield Bash: the kite at the off hand is the only mark on the body itself, so it never fights the rings. Nothing of ours reaches r+8.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit, two blows landing. The far blow is an edge and a bite the size of a body; the near one is a fall, the ring and ticks on the floor. Both read in a frame without the floats; the floats are the renderer's and sit above.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel and no fade. The blow is edge, bite, stamp; the fall is the ring and the lying pose; the parry is the cross and its spark. The glint and the through are their marks held the same way.",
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
    "#5273 Warrior slice, Strength board A: the blows. Steel meets the body on the line of the swing, and the weight lands on the floor",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the close-up 2.4x, the reads-apart row at 1 px/unit. Numbers are the catalog's at rank 12 (catalog/warrior.ts). Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (the lit spine) · steel ${STEEL.steel} (the blade) · iron ${STEEL.iron} (every outline, the stamp's band) · spark ${STEEL.spark} · wound ${STEEL.wound} on stain ${STEEL.stain} · energy ${STEEL.energy} (the glint)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's attack star, kept under the bite · brass ${STEEL.enchantBrass} its enchantment ring · pale steel ${STEEL.stance} its stance ring and the stamp's rim · gold ${STEEL.eliteGold} the elite's hairline`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the edge 5.5 u at the heel, 0.8 at the tip · the stamp a half-ring: 1 a blow, 1.4 heavy, 2 the slam (a full ring) · the bite at the chest, a sweep's 8 u lower, Headbutt's at the head · the kite 7 by 11 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-blows-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
