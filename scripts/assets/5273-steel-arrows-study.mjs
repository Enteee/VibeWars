// The Steel arrows study board: Ranger slice of #5273, Marksmanship board A,
// the twelve arrows: Power Shot, Pin Down, Crippling Shot, Hunter's Shot,
// Screaming Shot, Melandru's Shot, Burning Arrow, Debilitating Shot,
// Penetrating Attack, Sundering Attack, Focused Shot and Needling Shot. It is
// the first Ranger board and sets the family language a shot has (the point,
// the smear, the strike, the push, and the handovers to the renderer's
// condition cues), extending the Warrior's Steel (#5441). Row 0 is the
// language, then a row of four beats per skill (the draw, the flight, the
// land, the payoff or the other case), then the floors, and the reads-apart
// row with the stack, a 4v4 at game zoom and the reduced-motion stills. The
// shapes live in `steel-arrow-vocab.mjs`;
// `node scripts/assets/5273-steel-arrows-study.mjs` writes
// docs/art/5273-steel-arrows-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12 (atTwelve):
//   power-shot         10e 0s  3s   +45
//   pin-down           15e 0s  8s   crippled 12.6 s
//   crippling-shot  E  10e 0s  2s   crippled 12 s, unblockable
//   hunters-shot        5e 1s 10s   bleeding 20.6 s (on every hit)
//   screaming-shot     10e 0s  8s   +22; bleeding 17 s if the foe is within earshot
//   melandrus-shot  E   5e 1s 12s   bleeding 21 s; +22 and crippled 13 s vs moving/knocked
//   burning-arrow   E  10e 0s  5s   +26, burning 6.8 s
//   debilitating-shot  10e 0s 10s   foe loses 8 Energy
//   penetrating-attack 10e 1s  4s   +13, 10% armor penetration
//   sundering-attack   10e 1s  4s   +13, 10% armor penetration
//   focused-shot        5e 0s  8s   +34, unblockable, arrow 3x, own attack skills disabled 4.8 s
//   needling-shot       5e 3/4s 4s  26 (no weapon damage), arrow 1.5x, recharges on a foe
//                                   below half health, own attack skills disabled 2 s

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
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelArrowVocab(S);
const D1 = steelArrowVocab(1); // game zoom
const { BODY, STEEL, ARROW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, rot } = D;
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
  const V = steelArrowVocab(Z);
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

/**
 * The study's stand-in for the skill bar's lock layer (#5373): eight slots
 * at the panel's foot, the `locked` ones shuttered grey, the `ready` one
 * lit. It is the renderer's, drawn only to say where a disable shows.
 * @param {number} x @param {number} y @param {number[]} locked
 */
const barStrip = (x, y, locked, ready = -1) => {
  let s = "";
  for (let i = 0; i < 8; i++) {
    const sx = x + i * 16;
    s += `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="#1a2028" stroke="#3a434f" stroke-width="1"/>`;
    if (locked.includes(i))
      s +=
        `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="${STEEL.iron}" fill-opacity="0.85"/>` +
        line(
          [
            [sx + 2, y + 11],
            [sx + 11, y + 2],
          ],
          STEEL.steel,
          1.2,
          0.9,
        );
    if (i === ready)
      s += `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="none" stroke="${BAR_FILL}" stroke-width="1.6"/>`;
  }
  return s;
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([44, 152]);
const FOE = /** @type {Pt} */ ([204, 92]);
const AWAY = /** @type {Pt} */ (rot(dir(CASTER, FOE), -0.9)); // the runner's direction of travel
const D_FLIGHT = dir(CASTER, FOE);
/** The arrow mid-flight, `k` of the way. */
const mid = (k = 0.55) => D.flightAt(CASTER, FOE, k);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  // the draw: a plain shot above, a skill shot below
  const c0 = /** @type {Pt} */ ([56, 62]);
  const c1 = /** @type {Pt} */ ([56, 150]);
  const aim0 = /** @type {Pt} */ ([250, 40]);
  const aim1 = /** @type {Pt} */ ([250, 128]);
  const draws = scene({
    actors: [
      ranger(c0, aim0, { draw: 1, bar: false }),
      ranger(c1, aim1, { draw: 1, point: 1, cast: 0.6, bar: false }),
    ],
    air:
      text(118, 44, "the renderer's draw:", 9, C.inkDim) +
      text(118, 56, "a plain shot", 9, C.inkDim) +
      text(118, 170, "the same draw with", 9, C.inkDim) +
      text(118, 182, "THE POINT: a skill", 9, C.inkDim),
  });
  // the flight: three arrows
  const dr = /** @type {Pt} */ ([1, 0]);
  const flights = scene({
    actors: [],
    air:
      D.arrow([150, 46], dr, { plain: true }) +
      text(160, 50, "the sprite", 9, C.inkDim) +
      D.shot([150, 100], dr) +
      text(160, 104, "THE SMEAR", 9, C.ink) +
      D.shot([190, 158], dr, { fast: 3, elite: true }) +
      text(196, 176, "fast, elite", 9, C.inkDim),
  });
  // the strike and the push; the pierce
  const s1 = /** @type {Pt} */ ([20, 160]);
  const t1 = /** @type {Pt} */ ([92, 96]);
  const s2 = /** @type {Pt} */ ([120, 190]);
  const t2 = /** @type {Pt} */ ([196, 112]);
  const strikes = scene({
    ground: D.push(t1, s1, 1),
    actors: [foe(t1), foe(t2)],
    air:
      D.strike(t1, s1) +
      float(t1, "-45") +
      D.strike(t2, s2, { through: true }) +
      text(14, 36, "THE STRIKE and THE PUSH", 9, C.ink) +
      text(150, 190, "THE PIERCE", 9, C.ink),
  });
  // the handovers: barb, cut, brand
  const ts = /** @type {Pt[]} */ ([
    [46, 96],
    [126, 96],
    [206, 96],
  ]);
  const cs = ts.map((t) => /** @type {Pt} */ ([t[0] - 52, t[1] + 70]));
  const hands = scene({
    actors: ts.map((t) => foe(t, { bar: false })),
    air:
      D.strike(ts[0], cs[0], { low: true, barbs: true, k: 0.9 }) +
      D.dustPuff(ts[0], cs[0], rnd) +
      D.strike(ts[1], cs[1], { k: 0.9 }) +
      D.cutDrops(ts[1], cs[1]) +
      D.strike(ts[2], cs[2], { hot: true, k: 0.9 }) +
      D.brandFlames(ts[2], cs[2]) +
      text(24, 176, "THE BARB", 9, C.ink) +
      text(108, 176, "THE CUT", 9, C.ink) +
      text(182, 176, "THE BRAND", 9, C.ink),
  });
  rows.push({
    name: "Steel, the arrow: the edge stretched over the distance. Four beats: the draw, the flight, the land, the payoff. Green vanes are the Ranger's",
    beats: [draws, flights, strikes, hands],
    captions: [
      "THE DRAW is the renderer's: the bow bent and the arrow nocked for the wind-up (half the activation, or half a swing). THE POINT is ours: on a skill shot the arrowhead lit, a steel star growing at it through the draw, green vanes at the nock.",
      "THE FLIGHT: the renderer's arrow sprite (wood, steel head, no vanes) against the skill arrow: the vanes and THE SMEAR, a steel streak trailing the head, lit along its spine. It is as long as the arrow is fast; Focused Shot's runs three times.",
      "THE STRIKE: the renderer's gold star where the arrow meets the body, four sparks thrown back, the shaft standing half a second. THE PUSH: the Warrior's stamp at 0.8 behind a foe a damage shot drove back. THE PIERCE: the head out the far side.",
      "THE HANDOVERS, 400 ms each, then the renderer's cue: THE BARB, the strike low on the legs, iron barbs, dust at the feet (crippled). THE CUT, three drops off the entry (bleeding). THE BRAND, the shaft hot and three tongues (burning). Each in its cue's own colour.",
    ],
  });
}

/** The four beats of a damage shot, shared by rows 1, 5, 9 and 10. */
const baseline = {
  draw: (/** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}) =>
    scene({ actors: [ranger(CASTER, FOE, { draw: 1, point: 1, cast: 0.5, ...o }), foe(FOE)] }),
  flight: (
    /** @type {{ fast?: number, elite?: boolean, shriek?: boolean, needle?: boolean }} */ o = {},
    k = 0.55,
  ) =>
    scene({
      actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
      air: D.shot(mid(k), D_FLIGHT, o),
    }),
};

// 1 Power Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Power Shot (10e, 0 s, 3 s): +45 damage. The baseline shot.",
    beats: [
      baseline.draw(),
      baseline.flight(),
      scene({
        ground: D.push(FOE, CASTER, 1),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER) + float(FOE, "-45"),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { stance: true })],
        air:
          D.arrow(add(D.chest(FOE, CASTER), D_FLIGHT, -D.u(2)), D_FLIGHT, { a: 0.45 }) +
          float(FOE, "Block", FLOAT_INFO),
      }),
    ],
    captions: [
      "The draw: the renderer's bow at full draw for half a longbow swing (1.2 s), the cast bar running, and the point on the nocked arrow. The client knows the skill from castingSkillId; whether its art may draw here is the renderer's call (see the doc).",
      "The flight: the arrow at the bow's own speed (flightSeconds = distance / speed), the smear behind it. Today the shot carries no skill id on the wire and flies as the plain sprite; the smear needs that one field.",
      "The land: the strike at the chest on the line of flight, the shaft standing, the push at 1 behind the foe (the heavy shot). The 45 is the float's. Everything here is the landing entry's impact under the skill id.",
      "Blocked: no hit, no impact, nothing of ours. The sprite stops at the foe and fades in 0.12 s; the renderer floats the word and plays the block. Missed, dodged and obstructed are the same for every row: the arrow flies to its aim point or stops at the wall.",
    ],
  });
}

// 2 Pin Down ----------------------------------------------------------------------------
{
  const rnd = prng(31);
  const moved = add(FOE, AWAY, D.u(10));
  rows.push({
    name: "Pin Down (15e, 0 s, 8 s): the foe is Crippled 12.6 s. The barb.",
    beats: [
      baseline.draw(),
      baseline.flight(),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { low: true, barbs: true }) + D.dustPuff(FOE, CASTER, rnd),
      }),
      scene({
        actors: [
          ranger(CASTER, FOE, { draw: 0 }),
          foe(moved, {
            under: D.dustCue(moved, AWAY),
            over: D.stuck(D.entryOf(moved, CASTER, true), D_FLIGHT, { barbs: true }),
          }),
        ],
        air: D.motion(moved, AWAY),
      }),
    ],
    captions: [
      "The draw, as every shot's: the point grows through the wind-up. Nothing yet says what kind of arrow it is; the bar does.",
      "The flight: the plain smear. Pin Down costs 15 Energy and nothing in the flight says so; the family has no mark for cost.",
      "The land: the strike LOW, on the legs, the barbs on the shaft and three dust puffs behind the feet in the renderer's dust colour: `applied` holds crippled. No push: a condition shot leaves its weight in the condition.",
      "400 ms on: the puffs are gone and the renderer's crippled cue has the body: dust trailing the feet while it moves (body-conditions.ts). The shaft stays its half second, then goes. Nothing of ours loops for the 12.6 s.",
    ],
  });
}

// 3 Crippling Shot -----------------------------------------------------------------------
{
  const rnd = prng(41);
  rows.push({
    name: "Crippling Shot (elite, 10e, 0 s, 2 s): Crippled 12 s, unblockable. The elite barb.",
    beats: [
      baseline.draw({ elite: true }),
      baseline.flight({ elite: true }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { low: true, barbs: true }) + D.dustPuff(FOE, CASTER, rnd),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { stance: true })],
        air: D.strike(FOE, CASTER, { low: true, barbs: true }) + D.dustPuff(FOE, CASTER, rnd),
      }),
    ],
    captions: [
      "The draw with the elite's gold rim on the point: the only thing that tells Crippling Shot from Pin Down before it flies, and the recharge is two seconds, so it flies often.",
      "The flight: the smear with the elite's gold hairline along its top, as the Warrior's edge carries its hairline just inside.",
      "The land: Pin Down's barb, no more. Twelve seconds of Crippled from a 2 s recharge: the barb will be the most seen Ranger mark, and it stays plain so it never tires.",
      "The other case, a foe in a stance: the arrow cannot be blocked, so the strike plays through the renderer's stance ring as if it were not there. There is no 'unblockable' tell: the block simply never happens.",
    ],
  });
}

// 4 Hunter's Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Hunter's Shot (5e, 1 s, 10 s): Bleeding 20.6 s. The cut. It applies on every hit, standing foe or not.",
    beats: [
      baseline.draw({ cast: 0.7 }),
      baseline.flight(),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER) + D.cutDrops(FOE, CASTER),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { over: D.dropCue(FOE, 0.4) })],
      }),
    ],
    captions: [
      "The draw over a one-second activation: the cast bar is longer than Power Shot's half swing, the point the same.",
      "The flight: the plain smear. Hunter's Shot is the cheapest arrow on the board and looks like it: nothing on the smear.",
      "The land: the strike at the chest and THE CUT, three drops falling off the entry in the renderer's drop colour, 400 ms: `applied` holds bleeding. It holds on a standing foe too: neither the catalog nor the wiki asks for a mover.",
      "Then the renderer's bleeding cue, drops off the body's side for the 20.6 s. Ours is over at the handover; a Bleeding put on by an arrow looks like one put on by a sword.",
    ],
  });
}

// 5 Screaming Shot -----------------------------------------------------------------------
{
  const FAR = /** @type {Pt} */ ([222, 60]);
  rows.push({
    name: "Screaming Shot (10e, 0 s, 8 s): +22; Bleeding 17 s if the foe is within earshot when it lands. The shriek.",
    beats: [
      baseline.draw(),
      baseline.flight({ shriek: true }),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER) + D.cutDrops(FOE, CASTER) + float(FOE, "-22"),
      }),
      scene({
        ground: D.push(FAR, CASTER),
        actors: [ranger(CASTER, FAR, { draw: 0 }), foe(FAR)],
        air:
          D.strike(FAR, CASTER) +
          float(FAR, "-22") +
          text(150, 196, "beyond earshot (350 u)", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw, plain. The name is a sound and the board has no sound; the shriek is in the flight.",
      "The flight: THE SHRIEK, two pairs of thin speed lines beside the smear. It is the one flight that differs at the same speed, and it is per skill, not per data: it screams whether or not the foe is near.",
      "The land within earshot: the strike, the push (the bonus) and the cut: `applied` holds bleeding. Two payoffs in one hit, the push on the floor and the drops at the chest, no overlap.",
      "The land beyond earshot: the strike and the push, no drops. Nothing says why: the condition is checked on the server at the landing and the client sees only what was applied. The panel is not to scale; earshot is 350 u.",
    ],
  });
}

// 6 Melandru's Shot ----------------------------------------------------------------------
{
  const rnd = prng(61);
  rows.push({
    name: "Melandru's Shot (elite, 5e, 1 s, 12 s): Bleeding 21 s; +22 and Crippled 13 s on a moving or knocked-down foe.",
    beats: [
      scene({
        actors: [ranger(CASTER, FOE, { draw: 1, point: 1, elite: true, cast: 0.7 }), foe(FOE)],
        air: D.motion(FOE, AWAY),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.motion(FOE, AWAY) + D.shot(mid(), D_FLIGHT, { elite: true }),
      }),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air:
          D.strike(FOE, CASTER, { barbs: true }) +
          D.cutDrops(FOE, CASTER) +
          D.dustPuff(FOE, CASTER, rnd) +
          float(FOE, "-22"),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER) + D.cutDrops(FOE, CASTER),
      }),
    ],
    captions: [
      "The draw at a running foe, the elite point. The motion lines are the study's stand-in; in game the body slides. The runner must be running when the arrow lands, not when it leaves.",
      "The flight at the runner: the elite smear. The arrow leads the target (the simulation aims at a lead point) and the smear follows the arrow, so it points where the foe will be.",
      "The land on the runner: the cut (always), the barb's barbs and dust, and the push. Three payoffs, three places: chest, feet, floor. Crippled in `applied` is the read for the barb AND the push: the +22 is folded into the one damage packet, unseen by the client.",
      "A standing foe: the strike and the cut, no barbs, no dust, no push. The client has no 'was moving' on a hit; crippled in `applied` is the proxy for the condition, true only when the foe was moving or down. It fails if the bonus hit but crippled was not applied.",
    ],
  });
}

// 7 Burning Arrow ------------------------------------------------------------------------
{
  rows.push({
    name: "Burning Arrow (elite, 10e, 0 s, 5 s): +26 and Burning 6.8 s. The brand.",
    beats: [
      baseline.draw({ elite: true }),
      baseline.flight({ elite: true }),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { hot: true }) + D.brandFlames(FOE, CASTER) + float(FOE, "-26"),
      }),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { over: D.flameCue(FOE) })],
        air: D.stuck(D.entryOf(FOE, CASTER), D_FLIGHT, { hot: true }),
      }),
    ],
    captions: [
      "The draw: the elite point, and no fire. The arrow is not alight in the hand or in the air: Burning Arrow is a Marksmanship skill, not a Fire one, and the board keeps fire off the flight so a Ranger never reads as an Elementalist.",
      "The flight: the elite smear, steel. Fire's own shots glow and trail (projectiles.ts); this one does not, by design.",
      "The land: the strike with THE BRAND: the shaft's end hot in the renderer's flame colour and three tongues at the entry, 400 ms, with the push for the bonus: `applied` holds burning.",
      "Then the renderer's burning cue, flames on the rim for 6.8 s, while the hot shaft finishes its half second. The brand is the only warm mark of ours on the board, and it is borrowed from the cue it hands to.",
    ],
  });
}

// 8 Debilitating Shot --------------------------------------------------------------------
{
  rows.push({
    name: "Debilitating Shot (10e, 0 s, 10 s): the foe loses 8 Energy. The drain.",
    beats: [
      baseline.draw(),
      baseline.flight(),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER) + D.drain(FOE, CASTER) + float(FOE, "-8", STEEL.energy),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER),
      }),
    ],
    captions: [
      "The draw, plain: the point says skill, nothing says Energy. The family has one blue and spends it only on the payoff.",
      "The flight: the plain smear. Weapon damage only, no bonus, so the land will carry no push.",
      "The land: the strike with THE DRAIN: a blue four-point star at the entry and two blue motes rising off the foe's head, Arcane's loss in Steel's blue. `energyLost` on the hit is the read. The blue 8 is the renderer's float.",
      "A foe with no Energy to lose: `energyLost` is 0, no star, no motes, the strike alone. Nothing of ours keys on the amount: two motes whether it took 8 or 1.",
    ],
  });
}

// 9 Penetrating Attack -------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([60, 150]);
  const t = /** @type {Pt} */ ([160, 100]);
  rows.push({
    name: "Penetrating Attack (10e, 1 s, 4 s): +13, 10% armor penetration. The pierce.",
    beats: [
      baseline.draw({ cast: 0.7 }),
      baseline.flight(),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { through: true }) + float(FOE, "-13"),
      }),
      scene({
        Z: 1,
        ground: D1.push(t, c),
        actors: [{ x: c[0], y: c[1], team: C.friend, over: D1.bow(c, t, 0) }, foe(t)],
        air:
          D1.strike(t, c, { through: true }) +
          float(t, "-13", FLOAT_HARM, 1) +
          text(20, 200, "the pierce at 1 px/unit", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw over a one-second activation, the point. Armor penetration is not on any frame and has no event; it is the skill's constant, so the look is fixed per skill, not read from data.",
      "The flight: the plain smear. A heavier head would say 'penetrating' in the air, but at game zoom an arrowhead is three pixels; the board does not pretend.",
      "The land: THE PIERCE, the strike with the arrowhead out the far side of the body, and the push for the bonus. The head is drawn 7 u past the far rim so it clears the body's outline on every floor.",
      "The pierce at game zoom: the near shaft and the far head bracket the body, which is the whole read; the sparks and the star are a glint. It is the one strike that puts a mark on the foe's far side.",
    ],
  });
}

// 10 Sundering Attack --------------------------------------------------------------------
{
  const ta = /** @type {Pt} */ ([92, 96]);
  const tb = /** @type {Pt} */ ([196, 96]);
  const ca = /** @type {Pt} */ ([20, 160]);
  const cb = /** @type {Pt} */ ([124, 160]);
  rows.push({
    name: "Sundering Attack (10e, 1 s, 4 s): +13, 10% armor penetration. Penetrating's twin to the digit.",
    beats: [
      baseline.draw({ cast: 0.7 }),
      baseline.flight(),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { through: true }) + float(FOE, "-13"),
      }),
      scene({
        ground: D.push(ta, ca) + D.push(tb, cb),
        actors: [foe(ta, { bar: false }), foe(tb, { bar: false })],
        air:
          D.strike(ta, ca, { through: true }) +
          D.strike(tb, cb, { through: true }) +
          text(60, 190, "Penetrating", 9, C.inkDim) +
          text(166, 190, "Sundering", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw: Penetrating Attack's. The catalog gives the two skills the same cost, activation, recharge, bonus and penetration (ranger.ts), and the family does not invent a difference the game does not have.",
      "The flight: the same smear. The two are Griffon's and Leviathan's Sweep without the slope: the bar says which.",
      "The land: the pierce and the push, Penetrating's exactly. Two skills, one look, on purpose; the doc says how a later balance pass could split them (a second head, if Sundering ever outdoes its twin).",
      "Side by side: no difference, and none is missing. A player who has to tell them apart reads the skill bar, as with the sweeps.",
    ],
  });
}

// 11 Focused Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Focused Shot (5e, 0 s, 8 s): +34, unblockable, the arrow three times as fast; your attack skills are disabled 4.8 s.",
    beats: [
      baseline.draw(),
      baseline.flight({ fast: 3 }, 0.62),
      scene({
        ground: D.push(FOE, CASTER, 1),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { stance: true })],
        air: D.strike(FOE, CASTER) + float(FOE, "-34"),
      }),
      scene({
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: barStrip(20, 196, [1, 2, 3]) + text(150, 206, "your bar: the lock layer", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw, plain. The point is the same size on every shot: a bigger point for a bigger shot would be a number, and the client is given none.",
      "The flight: the long smear. flightSpeed x3 is real (the shot's flightSeconds is a third), and the smear is as long as the arrow is fast: the one flight that reads apart at a glance, and it does so honestly.",
      "The land: the strike and the push at 1 (the +34), through a stance's ring: unblockable, like Crippling Shot. The arrow was in the air a third of the time, so the strike arrives almost on the draw's release.",
      "The price: your own attack skills disabled 4.8 s. That is `skill-disabled` per lengthened skill and the renderer's lock layer on your bar (#5373); nothing in the world, nothing on the Ranger. The strip is the study's stand-in for the bar.",
    ],
  });
}

// 12 Needling Shot ------------------------------------------------------------------------
{
  rows.push({
    name: "Needling Shot (5e, 3/4 s, 4 s): 26 damage, no weapon damage; the arrow 1.5x; recharges at once on a foe below half health; attacks disabled 2 s.",
    beats: [
      baseline.draw({ cast: 0.6 }),
      baseline.flight({ fast: 1.5, needle: true }, 0.58),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
        air: D.strike(FOE, CASTER, { needle: true, k: 0.85 }) + float(FOE, "-26"),
      }),
      scene({
        ground: D.push(FOE, CASTER),
        actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE, { health: 0.35 })],
        air:
          D.strike(FOE, CASTER, { needle: true, k: 0.85 }) +
          float(FOE, "-26") +
          barStrip(20, 196, [1, 3], 2) +
          text(150, 206, "your bar: the slot ready", 9, C.inkDim),
      }),
    ],
    captions: [
      "The draw over 3/4 s: the point on a nocked arrow the renderer draws as every other; the needle is only seen in flight. The 26 is the whole damage: no weapon roll, so no bow does it better.",
      "The flight: THE NEEDLE, a thin shaft and a small head under a smear at 1.5, the vanes still green. Between Pin Down's plain smear and Focused Shot's long one; the three speeds are the three lengths.",
      "The land: a smaller strike (0.85) with the needle standing in the body, and the push at 0.8 for its bonus. Nothing says the weapon roll was zero; the float does.",
      "A foe below half health: the skill recharges at once. That is recharge-reset on the server with no event; your bar reads its own recharge from the snapshot and shows the slot ready. Nothing of ours, and the 2 s disable is the lock layer again.",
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

/** The kit on a floor: a strike with its push, a barb, a brand, a shot in flight. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const c1 = /** @type {Pt} */ ([30, 100]),
    t1 = /** @type {Pt} */ ([96, 62]);
  const c2 = /** @type {Pt} */ ([138, 100]),
    t2 = /** @type {Pt} */ ([206, 62]);
  const c3 = /** @type {Pt} */ ([30, 198]),
    t3 = /** @type {Pt} */ ([96, 160]);
  const c4 = /** @type {Pt} */ ([138, 198]),
    t4 = /** @type {Pt} */ ([236, 150]);
  return scene({
    ground: D.push(t1, c1, 1),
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
      D.strike(t1, c1) +
      D.strike(t2, c2, { low: true, barbs: true }) +
      D.dustPuff(t2, c2, rnd) +
      D.strike(t3, c3, { hot: true }) +
      D.brandFlames(t3, c3) +
      D.shot(D.flightAt(c4, t4, 0.6), dir(c4, t4)),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a strike and its push, a barb, a brand, a shot in flight) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone, the family's risk. The iron outline carries the shaft and the head, the smear's iron hairline keeps it on the stone, the push's dark band carries the weight. The vanes and the gold hold on their own.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the weak floor for the dust. The barb's puffs are the sand's own colour and all but vanish; the barbs on the shaft and the low entry carry the read, which is why they are there.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the vanes' green is near the grass; the dark fletch outline keeps them. The push's pale rim carries the stamp (the dark-decals rule, #5273 QA). The smear is bright here.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The smear is the brightest line on screen for its flight, the sparks read as struck steel, and the brand's tongues light the chest.`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  // Apart from: five impacts at game zoom, the Warrior's blow, the arrow, then Arcane, Holy, Fire.
  const c = /** @type {Pt} */ ([24, 150]);
  const foes = /** @type {Pt[]} */ ([
    [52, 96],
    [100, 96],
    [146, 96],
    [192, 96],
    [236, 96],
  ]);
  const archer = /** @type {Pt} */ ([60, 190]);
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
    ground: D1.stamp(foes[0], c) + D1.push(foes[1], archer),
    actors: [
      { x: c[0], y: c[1], team: C.friend, bar: false, over: D1.weapon(c, foes[0], "strike") },
      { x: archer[0], y: archer[1], team: C.friend, bar: false, over: D1.bow(archer, foes[1], 0) },
      ...foes.map((t) => foe(t, { bar: false })),
    ],
    air:
      D1.edge(c, foes[0]) +
      D1.bite(foes[0], c) +
      D1.strike(foes[1], archer) +
      arcaneSnap(foes[2]) +
      holyStrike(foes[3]) +
      fireStrike(foes[4]) +
      text(40, 136, "blow", 9, C.ink) +
      text(88, 136, "arrow", 9, C.ink) +
      text(130, 136, "Arcane", 9, C.ink) +
      text(180, 136, "Holy", 9, C.ink) +
      text(226, 136, "Fire", 9, C.ink),
  });

  // The stack: a Ranger drawing, in a stance, enchanted and hexed.
  const w = /** @type {Pt} */ ([110, 118]);
  const aim = /** @type {Pt} */ ([240, 90]);
  const stack = scene({
    actors: [
      ranger(w, aim, {
        draw: 1,
        point: 1,
        elite: true,
        stance: true,
        enchanted: true,
        hexed: true,
        health: 0.7,
        cast: 0.5,
      }),
    ],
    air: text(16, 204, "the rings and the bow are the renderer's; the point is ours", 9, C.inkDim),
  });

  // 4v4 at game zoom: two skill shots in the air, one landing, a plain shot beside them.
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
  const crowd = scene({
    Z: 1,
    ground: D1.push(en[1], fr[0]),
    actors: [
      { x: fr[0][0], y: fr[0][1], team: C.friend, over: D1.bow(fr[0], en[1], 0) },
      { x: fr[1][0], y: fr[1][1], team: C.friend, over: D1.bow(fr[1], en[3], 0) },
      {
        x: fr[2][0],
        y: fr[2][1],
        team: C.friend,
        over: D1.bow(fr[2], en[0], 1) + D1.point(fr[2], en[0], 1, 1),
      },
      { x: fr[3][0], y: fr[3][1], team: C.friend, cast: 0.5 },
      foe(en[0]),
      foe(en[1]),
      foe(en[2], { enchanted: true }),
      foe(en[3], { cast: 0.3 }),
    ],
    air:
      D1.strike(en[1], fr[0]) +
      float(en[1], "-45", FLOAT_HARM, 1) +
      D1.shot(D1.flightAt(fr[1], en[3], 0.5), dir(fr[1], en[3]), { fast: 3 }) +
      D1.arrow(D1.flightAt(fr[3], en[2], 0.4), dir(fr[3], en[2]), { plain: true }) +
      D1.shot(D1.flightAt(fr[2], en[0], 0.45), dir(fr[2], en[0])),
  });

  // Reduced motion: three stills held.
  const stills = (() => {
    const pairs = /** @type {Array<[Pt, Pt]>} */ ([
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
    const [p0, p1, p2] = pairs;
    if (p0 === undefined || p1 === undefined || p2 === undefined) return "";
    return scene({
      ground: D.push(p1[1], p1[0]),
      actors: [
        { x: p0[0][0], y: p0[0][1], team: C.friend, bar: false, over: D.bow(p0[0], p0[1], 0) },
        { x: p1[0][0], y: p1[0][1], team: C.friend, bar: false, over: D.bow(p1[0], p1[1], 0) },
        { x: p2[0][0], y: p2[0][1], team: C.friend, bar: false, over: D.bow(p2[0], p2[1], 0) },
        foe(p1[1], { bar: false }),
        foe(p2[1], { bar: false }),
      ],
      air:
        D.shot(D.flightAt(p0[0], p0[1], 0.75), dir(p0[0], p0[1])) +
        D.strike(p1[1], p1[0]) +
        D.strike(p2[1], p2[0], { low: true, barbs: true }) +
        D.dustPuff(p2[1], p2[0], rnd) +
        text(14, 200, "smear", 9, C.inkDim) +
        text(94, 200, "strike", 9, C.inkDim) +
        text(174, 200, "barb", 9, C.inkDim),
    });
  })();

  extraRow(rows.length + 1, "Reads apart, the stack, a 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "At 1 px/unit: the Warrior's blow (edge, bite, stamp), the arrow's strike (shaft, sparks, push), Arcane's snap at the head, Holy's light from above, Fire's pool. The strike shares the blow's gold and floor and adds the one thing a blow never has: a shaft standing at an angle.",
      STUDY,
    ],
    [
      stack,
      "A Ranger in a stance (pale steel ring, r+5), enchanted (brass, r+3.25), hexed (the halo), drawing an elite shot: the point sits on the nocked arrow, ahead of the body, and never meets a ring. Nothing of ours is on the body itself.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit: a strike landing with its push, a fast shot and a plain shot in the air, a skill shot leaving a drawn bow. The smear is what reads: a plain arrow is three pixels of wood, a skill arrow a streak. The point is a glint here; the bar does the rest.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms, no travel of ours. The smear is a still drawn at the arrow's position each frame (the arrow itself still flies: it is the renderer's), the strike and the barb are stills already; the dust, the drops and the tongues do not animate.",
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
    "#5273 Ranger slice, Marksmanship board A: the arrows. Steel that travels: point, smear, strike, push, handovers",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row and the pierce close-up at 1 px/unit. Numbers are the catalog's at rank 12 (catalog/ranger.ts). Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (the spine, the sparks) · steel ${STEEL.steel} (the smear, the head) · iron ${STEEL.iron} (outlines) · fletch ${ARROW.fletch} (the Ranger's accent) · energy ${STEEL.energy} (the drain)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} the renderer's attack star, kept · dust ${ARROW.dust}, drop ${ARROW.drop}, flame ${ARROW.flame} the renderer's cue colours, borrowed for the handovers · gold ${STEEL.eliteGold} the elite's rim`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the arrow 24 u, the head 8 · the smear 38 u times the speed · the strike at the chest, the barb 8 u lower · the shaft stands 18 u, 0.5 s · the push 0.8, 1 heavy · handovers 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-arrows-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
