// The Steel bonds study board: Ranger slice of #5273, board O, the calls and
// the bonds: Call of Haste, Call of Protection, Symbiotic Bond, Otyugh's Cry
// and Predatory Bond (five shouts on the pet), Strike as One (the elite
// shout at a foe) and Run as One, Heket's Rampage, Tiger's Fury and Bestial
// Fury (four stances on the Ranger). It stacks on board N's kit and adds the
// one idea the ten share: THE RANGER CALLS AND THE BEAST ANSWERS. A shout is
// the Ranger's voice landing on the pet: the call, C2's bark in tawny on the
// renderer's shout ring, then the collar worn at the pet's neck. A stance is
// the Ranger's body taking on the beast: prints or claw rakes on the
// renderer's stance band. Everything is tawny and every shape is one the
// family already owns. Neutral: both sides see the same. Row 0 is the
// language, then a row of four per skill (the cast, the standing look or
// the payoff, the other read, then the edge), a row of the floors and the
// stack, and the reads-apart row with the reduced-motion stills. The shapes
// live in `steel-bond-vocab.mjs`;
// `node scripts/assets/5273-steel-bonds-study.mjs` writes
// docs/art/5273-steel-bonds-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12:
//   call-of-haste       10e  0 s 25 s  shout, living-companion; 30 s: move x1.25, attacks x0.75
//   call-of-protection   5e  0 s 90 s  shout, living-companion; 120 s: damage reduction 17
//   symbiotic-bond      10e  0 s 55 s  shout, living-companion; 264 s: +3 pips, half physical damage to the Ranger
//   otyughs-cry          5e  0 s 30 s  shout, living-companion; 13 s: +24 armor, unblockable
//   predatory-bond      10e  0 s 30 s  shout, living-companion; 17 s: each pet hit heals the owner 25
//   strike-as-one E     10e  0 s 20 s  shout, single-enemy; the pet steps to the foe; pet: Bleeding on its next attack; Ranger: Crippled on the next hit
//   run-as-one           5e  0 s 15 s  stance, self; 13 s both run x1.25 (one status id on both bodies)
//   hekets-rampage       5e  0 s 10 s  stance, self; attacks x0.67; ends when an attack skill starts
//   tigers-fury         10e  0 s 10 s  stance, self; attacks x0.75; non-attack skills disabled 5 s
//   bestial-fury        10e  0 s 10 s  stance, self; the same, a second id
// A pet shout is one message from the Ranger: skill-used on the pet, and
// status-applied on the pet, so the pet is a hit, targeted, marked. No pet,
// or a dead one, and the server refuses it: nothing reaches the client.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import {
  C,
  body,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelBondVocab } from "./steel-bond-vocab.mjs";
import { steelShoutVocab } from "./steel-shout-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelBondVocab>} Vocab */
/** @typedef {import("./steel-bond-vocab.mjs").Call} Call */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelBondVocab(S);
const D1 = steelBondVocab(1); // game zoom
const L = steelShoutVocab(S); // the Warrior's plate, for the reads apart
const { BODY, STEEL, POUNCE, SEASON, TRAIN, SNOW, WET_SAND, HEAVENLY, PET_R } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DIM = "#c9d1d9";
const DEAD = "#6e7681";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The pet's fur and dark, stack-beasts.ts BEAST. */
const FUR = "#8a7360";
const FUR_DARK = "#5a4a3e";
/** The renderer's stance band, body-rings.ts STANCE_COLOUR at STANCE_ALPHA. */
const STANCE = "#dfe7f1";

// ---- the bodies as the renderer draws them ---------------------------------------

/**
 * The pet as the renderer draws it, a stacked quadruped at drawn radius 10
 * (stack-beasts.ts, creature-shape.ts), in plan: legs, a long body, a tail,
 * a head forward, two team-coloured ears, holding nothing, standing (no
 * attack pose). Board N's. @param {Pt} p the feet @param {number} fx +1 facing east
 */
const petBody = (p, fx, /** @type {string} */ team, /** @type {Vocab} */ V = D) => {
  const u = V.u;
  const q = (/** @type {number} */ x, /** @type {number} */ y) =>
    /** @type {Pt} */ ([p[0] + u(fx * x), p[1] + u(y)]);
  const e = (/** @type {Pt} */ c, /** @type {number} */ rx, /** @type {number} */ ry, fill = FUR) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(u(rx))}" ry="${f(u(ry))}" fill="${fill}"/>`;
  let s = `<ellipse cx="${f(p[0] + u(1.5))}" cy="${f(p[1] + u(2.2))}" rx="${f(u(12))}" ry="${f(u(4.5))}" fill="${C.shadow}" fill-opacity="0.3"/>`;
  for (const [x, y] of /** @type {Pt[]} */ ([
    [5.5, -1.2],
    [5.5, 2.6],
    [-5.5, -1.2],
    [-5.5, 2.6],
  ]))
    s += e(q(x, y), 1.3, 1.1, FUR_DARK);
  s += `<path d="M ${f(q(-9, -3)[0])} ${f(q(-9, -3)[1])} Q ${f(q(-13, -5)[0])} ${f(q(-13, -5)[1])} ${f(q(-14.5, -2)[0])} ${f(q(-14.5, -2)[1])}" fill="none" stroke="${FUR_DARK}" stroke-width="${f(u(1.6))}" stroke-linecap="round"/>`;
  s += e(q(0, -3.2), 9.8, 4.6, FUR_DARK);
  s += e(q(0, -3.6), 9.3, 4.1);
  s += e(q(-1.6, -5.2), 6, 1.6, "#a38d78");
  s += e(q(9.6, -4.2), 3.6, 3.1, FUR_DARK);
  s += e(q(9.6, -4.5), 3.2, 2.7);
  s += e(q(13, -4), 1.5, 1.1, FUR_DARK);
  for (const y of [-6.8, -2.2]) {
    const a = q(8.6, y),
      b = q(7.4, y + (y < -4 ? -2.2 : 2.2)),
      c = q(7, y + (y < -4 ? 1 : -1));
    s += `<path d="M ${f(a[0])} ${f(a[1])} L ${f(b[0])} ${f(b[1])} L ${f(c[0])} ${f(c[1])} Z" fill="${team}"/>`;
  }
  return s;
};

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   bar?: boolean, health?: number, down?: boolean, dead?: boolean,
 *   pet?: number, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: under-body marks,
 * the body (the pet, the renderer's lying pose, its death pose, or a
 * player), over-body marks, then the bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelBondVocab(Z);
  const r = (o.pet !== undefined ? PET_R : BODY) * Z;
  let s = o.under ?? "";
  if (o.pet !== undefined) s += petBody([x, y], o.pet, o.team, V);
  else if (o.dead) s += V.fallen([x, y], DEAD);
  else s += o.down ? V.fallen([x, y], o.team) : body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if ((o.bar ?? true) && !o.dead) {
    const top = y - r - 12 * Z,
      w = (o.pet !== undefined ? 26 : 34) * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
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

/** The Ranger at `c` facing `t`, bow at rest. @param {Pt} c @param {Pt} t */
const ranger = (c, t, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: V.bow(c, t, 0) + (more.over ?? ""),
  });
/** The Ranger's pet at `p` facing `fx`. @param {Pt} p */
const pet = (p, fx = 1, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: C.friend, health: 0.7, pet: fx, ...more });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0, r = BODY) =>
  `<text x="${f(t[0])}" y="${f(t[1] - r * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The renderer's shout chevron over a body of radius `r` (shout-marks.ts), cool, 1 s. @param {Pt} c */
const chevron = (c, r = BODY, k = 0.3, /** @type {Vocab} */ V = D) => {
  const top = V.add(c, [0, -1], V.u(r + 19 + 4 * k));
  const pts = [V.add(top, [-1, 0.9], V.u(4)), top, V.add(top, [1, 0.9], V.u(4))];
  return `<polyline points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="none" stroke="${V.SHOUT}" stroke-width="${f(V.u(1.8))}" stroke-opacity="${f(0.9 - k * 0.5)}" stroke-linecap="round" stroke-linejoin="round"/>`;
};
/** The renderer's stance band round a body of radius `r` (body-rings.ts). @param {Pt} c */
const bandOf = (c, r = BODY, /** @type {Vocab} */ V = D, a = 0.85) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(r + 1.25))}" fill="none" stroke="${STANCE}" stroke-width="${f(V.u(1.5))}" stroke-opacity="${f(a)}"/>`;
/** The renderer's speed streaks behind a moving body in a stance (body-rings.ts). @param {Pt} c @param {Pt} v travel */
const streaks = (c, v, r = BODY, /** @type {Vocab} */ V = D) => {
  const back = /** @type {Pt} */ ([-v[0], -v[1]]);
  const side = V.rot(back, Math.PI / 2);
  let s = "";
  for (const off of [-5, 0, 5]) {
    const a = V.add(V.add(c, back, V.u(r + 4.25)), side, V.u(off));
    const b = V.add(a, back, V.u(off === 0 ? r * 1.2 : r * 0.8));
    s += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${STANCE}" stroke-width="${f(V.u(1))}" stroke-opacity="0.45" stroke-linecap="round"/>`;
  }
  return s;
};
/** The dashed r+8 of a body of radius `r`, the bar line, on the edge panels. @param {Pt} c */
const reachRing = (c, r = BODY, /** @type {Vocab} */ V = D) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(r + 8))}" fill="none" stroke="#ffffff" stroke-width="0.8" stroke-opacity="0.5" stroke-dasharray="3 3"/>`;
/** The lock layer's note under a panel: the skill bar is UI, off the scene. */
const uiNote = (/** @type {string} */ a, /** @type {string} */ b) =>
  ctext(PW / 2, 196, a, 8) + ctext(PW / 2, 210, b, 8);

// ---- positions ---------------------------------------------------------------------

/** The Ranger west, the pet east at earshot, facing away; a foe north-east for the elite. */
const ME = /** @type {Pt} */ ([58, 132]);
const PET = /** @type {Pt} */ ([172, 124]);
const FOE = /** @type {Pt} */ ([206, 72]);
const TO_PET = D.dir(ME, PET);
const EAST = /** @type {Pt} */ ([1, 0]);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/**
 * The cast of a pet shout: the Ranger's ring and call toward the pet, the
 * renderer's chevron over the pet, the collar fading in.
 * @param {Call} kind @param {{ k?: number, worn?: Call[], air?: string, pet?: Partial<Actor> }} [o]
 */
const shoutCast = (kind, o = {}) => {
  const k = o.k ?? 0.3;
  const worn = o.worn ?? [kind];
  return scene({
    actors: [
      ranger(ME, PET, { over: D.shoutRing(ME, k) + D.call(ME, TO_PET, k) }),
      pet(PET, 1, { ...o.pet, over: D.collar(PET, 1, worn, 0.35 + k) + chevron(PET, PET_R, k) }),
    ],
    air: o.air ?? "",
  });
};
/** The standing look: the pet wears the collar; the Ranger stands by. @param {Call[]} worn */
const shoutWorn = (
  worn,
  /** @type {{ pet?: Partial<Actor>, ranger?: Partial<Actor>, air?: string, ground?: string, fx?: number, at?: Pt }} */ o = {},
) => {
  const at = o.at ?? PET;
  const fx = o.fx ?? 1;
  return scene({
    ground: o.ground,
    actors: [
      ranger(ME, at, o.ranger ?? {}),
      pet(at, fx, { ...o.pet, over: D.collar(at, fx, worn) + (o.pet?.over ?? "") }),
    ],
    air: o.air ?? "",
  });
};
/** Refused: no message, nothing of ours; the renderer's refusal float only. */
const refused = (
  /** @type {string} */ why,
  /** @type {Actor[]} */ actors,
  /** @type {string} */ line2,
) =>
  scene({
    actors,
    air: float(ME, why, FLOAT_DIM) + uiNote("refused by the server: no message,", line2),
  });

// 0 The Ranger calls and the beast answers ----------------------------------------------
{
  const D18 = steelBondVocab(1.8);
  const m = /** @type {Pt} */ ([54, 124]),
    p = /** @type {Pt} */ ([178, 138]);
  const callAndCollar = scene({
    Z: 1.8,
    actors: [
      ranger(
        m,
        p,
        { bar: false, over: D18.shoutRing(m, 0.3) + D18.call(m, D18.dir(m, p), 0.3) },
        D18,
      ),
      pet(p, 1, {
        bar: false,
        over: D18.collar(p, 1, ["haste"], 0.9) + chevron(p, PET_R, 0.3, D18),
      }),
    ],
    air: ctext(m[0] + 10, 200, "the call, on the ring", 8) + ctext(p[0], 200, "the collar", 8),
  });
  const kinds = /** @type {Call[]} */ (["haste", "protection", "symbiotic", "otyugh", "predatory"]);
  const names = ["Haste", "Protection", "Symbiotic", "Otyugh's", "Predatory"];
  const px = [34, 80, 126, 172, 218];
  const pc = /** @type {Pt} */ ([126, 150]);
  const pendants = scene({
    Z: 1.8,
    actors: [pet(pc, 1, { bar: false, over: D18.collar(pc, 1, kinds) })],
    air:
      kinds.map((k, i) => D18.pendant([px[i], 40], k, 1, 7)).join("") +
      names.map((n, i) => ctext(px[i], 70, n, 8)).join("") +
      ctext(PW / 2, 206, "all five worn: the collar once, the pendants strung aft", 8),
  });
  const t = [
    /** @type {Pt} */ ([44, 66]),
    /** @type {Pt} */ ([126, 66]),
    /** @type {Pt} */ ([208, 66]),
    /** @type {Pt} */ ([84, 160]),
    /** @type {Pt} */ ([168, 160]),
  ];
  const stances = scene({
    actors: [
      ranger(t[0], [t[0][0] + 40, t[0][1]], { bar: false, over: D.fang(t[0], EAST) }),
      ranger(t[1], [t[1][0] + 40, t[1][1]], {
        bar: false,
        under: bandOf(t[1]),
        over: D.prints(t[1], EAST),
      }),
      ranger(t[2], [t[2][0] + 40, t[2][1]], {
        bar: false,
        under: bandOf(t[2]) + streaks(t[2], EAST),
        over: D.prints(t[2], EAST, { moving: true }),
      }),
      ranger(t[3], [t[3][0] + 40, t[3][1]], {
        bar: false,
        under: bandOf(t[3]),
        over: D.rakes(t[3], EAST),
      }),
      ranger(t[4], [t[4][0] + 40, t[4][1]], {
        bar: false,
        under: bandOf(t[4]),
        over: D.rakes(t[4], EAST, { crossed: true }),
      }),
    ],
    air:
      ctext(t[0][0], 108, "the fang", 8) +
      ctext(t[1][0], 108, "prints, standing", 8) +
      ctext(t[2][0], 108, "prints, moving", 8) +
      ctext(t[3][0], 204, "Heket's rakes", 8) +
      ctext(t[4][0], 204, "the fury, crossed", 8),
  });
  const g = [
    /** @type {Pt} */ ([30, 54]),
    /** @type {Pt} */ ([96, 50]),
    /** @type {Pt} */ ([160, 50]),
    /** @type {Pt} */ ([222, 50]),
    /** @type {Pt} */ ([40, 150]),
    /** @type {Pt} */ ([104, 150]),
    /** @type {Pt} */ ([168, 150]),
    /** @type {Pt} */ ([226, 150]),
  ];
  const zoom = scene({
    Z: 1,
    actors: [
      ranger(
        g[0],
        g[1],
        { bar: false, over: D1.shoutRing(g[0], 0.3) + D1.call(g[0], EAST, 0.3) },
        D1,
      ),
      pet(g[1], 1, {
        bar: false,
        over: D1.collar(g[1], 1, ["protection"]) + chevron(g[1], PET_R, 0.3, D1),
      }),
      pet(g[2], 1, { bar: false, over: D1.collar(g[2], 1, kinds) }),
      pet(g[3], 1, {
        bar: false,
        under: bandOf(g[3], PET_R, D1),
        over: D1.prints(g[3], EAST, { moving: true, r: PET_R }),
      }),
      ranger(
        g[4],
        [g[4][0] + 40, g[4][1]],
        {
          bar: false,
          under: bandOf(g[4], BODY, D1) + streaks(g[4], EAST, BODY, D1),
          over: D1.prints(g[4], EAST, { moving: true }),
        },
        D1,
      ),
      ranger(
        g[5],
        [g[5][0] + 40, g[5][1]],
        { bar: false, under: bandOf(g[5], BODY, D1), over: D1.rakes(g[5], EAST) },
        D1,
      ),
      ranger(
        g[6],
        [g[6][0] + 40, g[6][1]],
        {
          bar: false,
          under: bandOf(g[6], BODY, D1),
          over: D1.rakes(g[6], EAST, { crossed: true }),
        },
        D1,
      ),
      ranger(g[7], [g[7][0] + 40, g[7][1]], { bar: false, over: D1.fang(g[7], EAST) }, D1),
    ],
    air:
      ctext(60, 92, "the call and the collar", 8) +
      ctext(160, 92, "five worn", 8) +
      ctext(222, 92, "Run as One, pet", 8) +
      ["Run as One", "Heket's", "Tiger's, Bestial", "the fang"]
        .map((n, i) => ctext(g[4 + i][0], 190, n, 8))
        .join("") +
      ctext(PW / 2, 210, "the ten at 1 px/u: tawny on a rim, a call on a ring", 8),
  });
  rows.push({
    name: "The Ranger calls and the beast answers: the call on the ring, the collar at the neck, the stances on the band; game zoom",
    beats: [callAndCollar, pendants, stances, zoom],
    captions: [
      "The shouts, two beats. The CALL: C2's bark in tawny, a short lit arc riding the renderer's shout ring on its front toward the pet (hits[0].at against shoutedFrom), leaving with the ring in 300 ms. The COLLAR: a tawny band across the pet's neck, lit on top, worn for the status's length, inside the pet's r+8 and under its bar. The renderer's cool ring and chevron stay under both.",
      "The PENDANT, one per call worn, hung from the collar at the throat and strung aft: the spur (Haste), the plate (Protection), the link (Symbiotic Bond), the fang (Otyugh's Cry), the drop (Predatory Bond). Each is one of the family's shapes, 2.6 u tall, a study-zoom read: at 1 px/u the collar alone says 'under a call' and the status icon says which. The collar is drawn once per body, board L's rule.",
      "The stances, on the renderer's band. Run as One: two PRINTS at the band's back, long and lit while moving, one short print flat on the band while the body stands (L's moving read); the pet wears the same on its own band. Heket's Rampage: three parallel claw RAKES on the band's front. Tiger's Fury and Bestial Fury: two rakes crossed, one look for the twins. Strike as One: the FANG on the Ranger's rim, gold-rimmed.",
      "Game zoom, 1 px/u: what the board promises. A tawny arc on a shout ring is a Ranger calling the beast; a tawny band on a pet's neck is a pet under a call; tawny prints or rakes on a steel band are a Ranger (or pet) in a beast stance; one tawny tooth with gold on a Ranger's rim is Strike as One waiting. Against the Warrior's steel bark, plates and teeth: colour and shape both.",
    ],
  });
}

// 1 Call of Haste ----------------------------------------------------------------------
{
  const moving = shoutWorn(["haste"], {
    at: [186, 124],
    air: ctext(
      PW / 2,
      210,
      "moving: no band, no streaks (a shout is no stance); the collar alone",
      8,
    ),
  });
  const attacking = scene({
    actors: [
      pet([128, 128], 1, { over: D.collar([128, 128], 1, ["haste"]) }),
      foe([200, 118], { over: D.tear([200, 118], -1, 0.4) }),
    ],
    air:
      float([200, 118], "-12") +
      ctext(PW / 2, 210, "its blows: board M and N's, unchanged; faster is an amount", 8),
  });
  const edge = refused(
    "no companion",
    [ranger(ME, PET, { over: reachRing(ME) })],
    "no ring, no call (activation.ts:315)",
  );
  rows.push({
    name: "Call of Haste: 10e, 25 s; 30 s, the pet moves and attacks a quarter faster. The call, then the collar with the spur",
    beats: [shoutCast("haste"), moving, attacking, edge],
    captions: [
      "The cast, 300 ms: one message from the Ranger, cause skill, skill-used on the pet, status-applied call-of-haste on the pet. The pet is hits[0], targeted and marked (onBodyOf knows the status). The renderer's ring leaves the Ranger and its chevron rises over the pet; the call rides the ring's front toward hits[0].at. The collar fades in on the pet over the same 300 ms, from onBody.",
      "The standing look, onBody on the pet for the status's length, from actor.statuses (creatures ride the same playerSnapshot as players, wire.ts:780): the collar with the spur pendant. The speed is an amount and drives nothing: no streaks (those are the band's, and a shout is no stance), no trail. A moving pet looks the same as a standing one.",
      "The other read: the pet's attacks are boards M and N's, unchanged, and the faster swing is an amount: the tear opens as before. The collar is the only thing that says Haste is on, and it says it on the pet, not at the Ranger. Nothing is drawn between the two bodies: the call's direction was the thread.",
      "The edge: no pet, or a dead one, and the server refuses the shout before any message (no-companion, activation.ts:315; invalid-target-dead, :256-268): no skill-used, no ring, no call, no Energy spent. The client sees only the renderer's refusal. The dashed r+8 on the Ranger is where every mark of ours must stay.",
    ],
  });
}

// 2 Call of Protection ------------------------------------------------------------------
{
  const hit = scene({
    actors: [pet(PET, 1, { over: D.collar(PET, 1, ["protection"]) }), foe([228, 96], {})],
    air:
      D.foeSwing([228, 96], PET) +
      float(PET, "-3", FLOAT_HARM, S, 0, PET_R) +
      ctext(PW / 2, 210, "a foe's blow: the smaller float is the renderer's; no mark", 8),
  });
  const recast = shoutCast("protection", {
    air: ctext(PW / 2, 210, "worn already: applied again, the call again, the collar stays", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { over: D.shoutRing(ME, 0.3) + D.call(ME, TO_PET, 0.3) + reachRing(ME) }),
      pet(PET, 1, {
        over: D.collar(PET, 1, ["protection"]) + chevron(PET, PET_R, 0.3) + reachRing(PET, PET_R),
      }),
    ],
    air: ctext(PW / 2, 210, "the call rides out to r+42; the collar never past r+8", 8),
  });
  rows.push({
    name: "Call of Protection: 5e, 90 s; 120 s, the pet takes 17 less from each blow. The call, then the collar with the plate",
    beats: [shoutCast("protection"), hit, recast, edge],
    captions: [
      "The cast: the same message shape as every pet shout, the status call-of-protection on the pet. The call, the ring, the chevron, the collar fading in. The five pet shouts are one cast look; the pendant that appears is the one thing that differs, and it is a study-zoom read.",
      "The standing look at work: a foe's blow lands on the pet and the reduction is folded into the one damage event, an amount. The float is the renderer's and smaller; nothing of ours plays on the hit, and the collar does not flash. The plate pendant is the read: Protection is on, for whoever is close enough to see it.",
      "Recast while worn (the recharge is 90 s, the status 120 s, so this is the common case): status-applied goes out again, the call plays again, and the collar is already there: no second collar, no flash, no stacking. The status's clock restarts; the look does not say so.",
      "The edge: the call rides the ring out to r+42 and is the ring's, in the air, not a body mark: board L's bark did the same (C2's rule). The collar is the body mark and lies between the pet's shoulders and its throat, 6.6 u forward, 8 u up at most: well inside r+8 = 18 u and under the bar at r+12.",
    ],
  });
}

// 3 Symbiotic Bond ----------------------------------------------------------------------
{
  const redirect = scene({
    actors: [
      ranger(ME, PET, {}),
      pet(PET, 1, { over: D.collar(PET, 1, ["symbiotic"]) }),
      foe([230, 100], {}),
    ],
    air:
      D.foeSwing([230, 100], PET) +
      float(PET, "-8", FLOAT_HARM, S, 0, PET_R) +
      float(ME, "-8") +
      ctext(PW / 2, 210, "half to the Ranger: the renderer's float there; no thread", 8),
  });
  const regen = shoutWorn(["symbiotic"], {
    pet: { health: 0.5 },
    air: ctext(PW / 2, 210, "+3 pips: the bar climbs; no mark pulses", 8),
  });
  const edge = scene({
    actors: [ranger(ME, PET, { over: reachRing(ME) }), pet(PET, 1, { dead: true })],
    air:
      float(ME, "invalid target", FLOAT_DIM) +
      uiNote("a dead pet: refused, nothing sent;", "the collar died with the body"),
  });
  rows.push({
    name: "Symbiotic Bond: 10e, 55 s; 264 s, +3 pips on the pet and half its physical damage goes to the Ranger. The collar with the link",
    beats: [shoutCast("symbiotic"), redirect, regen, edge],
    captions: [
      "The cast: as the others, the status symbiotic-bond on the pet, the link pendant. The one shout whose effect reaches back to the Ranger, and still nothing is drawn between the bodies: a thread from pet to Ranger would run 350 u across the field, cross other bodies' bands and need the owner read on the client.",
      "The redirect: a foe's physical blow on the pet splits into two damage events in the foe's message, one on the pet and one on the Ranger. Both floats are the renderer's. No mark of ours: the Ranger's float on a body no foe is swinging at is the read, and the collar's link says why for those who look.",
      "The regeneration: three pips, an amount; the bar climbs and nothing of ours pulses or glows. The 264 s is an amount. Symbiotic Bond is the longest-lived collar on the board and the quietest: worn, it does nothing but sit at the neck.",
      "The edge: a dead pet. The server refuses the shout as invalid-target-dead before any message: no ring, no call, nothing. The collar it wore went with the statuses when the body died; the renderer's death pose carries nothing of ours. A pet revived gets no collar back: the status is gone.",
    ],
  });
}

// 4 Otyugh's Cry -------------------------------------------------------------------------
{
  const unblocked = scene({
    actors: [
      pet([126, 128], 1, { over: D.collar([126, 128], 1, ["otyugh"]) }),
      foe([200, 118], { under: bandOf([200, 118]), over: D.tear([200, 118], -1, 0.4) }),
    ],
    air:
      float([200, 118], "-14") +
      ctext(PW / 2, 210, "a guarding foe hit anyway: the tear, no block float", 8),
  });
  const armor = scene({
    actors: [pet(PET, 1, { over: D.collar(PET, 1, ["otyugh"]) }), foe([230, 100], {})],
    air:
      D.foeSwing([230, 100], PET) +
      float(PET, "-5", FLOAT_HARM, S, 0, PET_R) +
      ctext(PW / 2, 210, "+24 armor: a smaller float, the renderer's; no mark", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { over: D.shoutRing(ME, 0.3) + D.call(ME, TO_PET, 0.3) }),
      pet(PET, 1, { over: D.collar(PET, 1, ["haste", "otyugh"]) + chevron(PET, PET_R, 0.3) }),
    ],
    air: ctext(PW / 2, 210, "on a pet under Haste: one collar, two pendants", 8),
  });
  rows.push({
    name: "Otyugh's Cry: 5e, 30 s; 13 s, the pet has +24 armor and its attacks cannot be blocked. The collar with the fang",
    beats: [shoutCast("otyugh"), unblocked, armor, edge],
    captions: [
      "The cast: the status otyughs-cry on the pet, the fang pendant: the beast's own tooth, the one pendant that points. The shortest of the five calls at 13 s, so its collar comes and goes most; it fades in 300 ms with the call and out in 300 ms when the status leaves, as every onBody look does.",
      "Unblockable at work: a foe in a guard stance (its band) is hit anyway. There is no event for 'would have been blocked': the pet's message is a plain hit with damage, so board M or N's landing plays and nothing else. The block that did not happen leaves no mark; the fang on the collar is the only hint.",
      "The armor: a foe's blow on the pet does less, folded into the damage amount. The renderer's float; nothing of ours. Like Protection, Otyugh's Cry at work is invisible on purpose: the board draws what is on the frame, and a reduction never is.",
      "The edge, stacking: a pet already under Call of Haste. One collar (the first sorted call id paints it: call-of-haste), two pendants strung aft in sorted order, the spur then the fang. The call plays for this cast only. Five calls at once is the worst case, row 0's second panel: still one collar, five pendants, inside r+8.",
    ],
  });
}

// 5 Predatory Bond -----------------------------------------------------------------------
{
  const payoff = scene({
    actors: [
      ranger(ME, PET, { health: 0.6, over: D.feed(ME, 0.4) }),
      pet([138, 128], 1, { over: D.collar([138, 128], 1, ["predatory"]) }),
      foe([206, 118], { over: D.tear([206, 118], -1, 0.4) }),
    ],
    air:
      float([206, 118], "-12") +
      float(ME, "+25", FLOAT_HEAL) +
      ctext(PW / 2, 210, "the pet hits: the feed rises at the Ranger, 400 ms", 8),
  });
  const two = scene({
    actors: [
      ranger(ME, PET, { health: 0.6, over: D.feed(ME, 0.75) }),
      pet([138, 128], 1, { over: D.collar([138, 128], 1, ["predatory"]) }),
      foe([206, 118], {}),
    ],
    air:
      float(ME, "+25", FLOAT_HEAL, S, 6) +
      ctext(PW / 2, 210, "two messages: the landing (M/N) and the heal (ours, here)", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { health: 0.6, over: D.feed(ME, 0.4) + reachRing(ME) }),
      pet([138, 128], 1, { over: D.collar([138, 128], 1, ["predatory"]) }),
      foe([206, 118], {}),
    ],
    air:
      float(ME, "+25", FLOAT_HEAL) +
      uiNote("the feed climbs 4 to 11 u over the feet:", "under the float, inside r+8"),
  });
  rows.push({
    name: "Predatory Bond: 10e, 30 s; 17 s, each of the pet's hits heals the Ranger 25. The collar with the drop, and the feed",
    beats: [shoutCast("predatory"), payoff, two, edge],
    captions: [
      "The cast: the status predatory-bond on the pet, the drop pendant. In GW1 the shout also quickens the pet; here it does not (statuses/ranger.ts:562), so the collar says 'the beast feeds you' and nothing about speed. One cast look with the other four.",
      "The payoff, the one pet shout with a second beat of ours: each pet hit sends a heal on the owner under skillId ranger.predatory-bond (statuses/ranger.ts:570), a message whose hits[0] is the Ranger with healed. Impact at the Ranger: the FEED, the drop glyph rising from the chest toward the brow over 400 ms, fading. The renderer's green float above it.",
      "Two messages a frame apart: the pet's landing (board M or N's tear, the pet's message) and the heal (the Ranger's, cause skill, this skill's id). The impact hook tells them apart by the hit: healed on hits[0] is the feed; a hit with applied predatory-bond is the cast. Neither needs a timing read.",
      "The edge: the feed is drawn at the Ranger, inside r+8: it starts 4 u over the feet and ends 11 u up, under the bar at r+12, and under the renderer's float, which sits higher. The pet's landing is 350 u away at most; nothing joins the two, as board M ruled for pet attacks.",
    ],
  });
}

// 6 Strike as One (elite) ----------------------------------------------------------------
{
  const PET0 = /** @type {Pt} */ ([120, 176]);
  const toFoe = D.dir(ME, FOE);
  const cast = scene({
    actors: [
      ranger(ME, FOE, {
        over:
          D.shoutRing(ME, 0.3) + D.call(ME, toFoe, 0.3, { elite: true }) + D.fang(ME, toFoe, 0.6),
      }),
      pet(PET0, 1, {}),
      foe(FOE, {}),
    ],
    air: ctext(
      PW / 2,
      210,
      "the bark at the foe, elite; the fang appears; the pet steps (its walk)",
      8,
    ),
  });
  const worn = scene({
    actors: [ranger(ME, FOE, { over: D.fang(ME, toFoe) }), pet([150, 100], 1, {}), foe(FOE, {})],
    air:
      ctext(PW / 2, 196, "the fang on the Ranger; the pet at the foe,", 8) +
      ctext(PW / 2, 210, "unmarked: its status is skipped today (gap)", 8),
  });
  const pay = scene({
    ground: D.hobble(FOE, -1, 0.4),
    actors: [
      ranger(ME, FOE, { over: D.fang(ME, toFoe, 0.4) }),
      pet([150, 100], 1, {}),
      foe(FOE, {}),
    ],
    air:
      float(FOE, "-20") +
      ctext(PW / 2, 210, "the Ranger's hit: Crippled, A's dust at the foe; the fang fades", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, FOE, { over: D.fang(ME, toFoe) + reachRing(ME) }),
      pet([150, 100], 1, {}),
      foe(FOE, { over: D.dropCue(FOE) }),
    ],
    air:
      float(FOE, "-11") +
      uiNote(
        "the pet's bite: a plain blow, the renderer's Bleeding;",
        "nothing of ours for the pet's half",
      ),
  });
  rows.push({
    name: "Strike as One (elite): 10e, 20 s; the pet steps to the foe, bleeds on its next bite; the Ranger's next hit cripples. The call at the foe, the fang",
    beats: [cast, worn, pay, edge],
    captions: [
      "The cast, a shout at a foe: skill-used on the foe; caster-gains-status strike-as-one (casterApplied, no hit); companion-gains-status strike-as-one-pet (status-applied on the pet: a hit); companion-steps-to-target (a companion-stepped event, wire.ts:441, unread by the frame: step is the caster's shadow step). The call rides the ring toward the foe, gold hairline; the fang fades in.",
      "The standing look: the fang on the Ranger's rim, toward its facing, from onBody (caster-gains-status is in ownStatusesOf, skill-signatures.ts:818). The pet stands at the foe: the step is its position changing, the renderer's walk, nothing of ours. The pet's own status is NOT in ownStatusesOf (companion-gains-status is skipped, :815-819), so no onBody can reach it today: a gap, named.",
      "The payoff: the Ranger's next hit carries Crippled under skillId ranger.strike-as-one (statuses/ranger.ts:626): the foe is hits[0] with applied crippled, and board N's hobble, A's barb's dust with no shaft, plays behind its feet. The fang leaves with the status, the renderer's 300 ms fade. Nothing for the bonus-less hit itself: the arrow is board A's.",
      "The edge: the pet's half. Its next plain blow lands in its own weapon message and the Bleeding rides out in a second message under skillId strike-as-one (statuses/ranger.ts:641), caster the pet, hits[0] the foe with applied bleeding: the impact hook sees it and draws nothing; the renderer's drop cue follows. No mark says 'as one'. The dev card for the pet's status is the slice's first step.",
    ],
  });
}

// 7 Run as One ---------------------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, { under: bandOf(ME, BODY, D, 0.5), over: D.prints(ME, TO_PET, { a: 0.6 }) }),
      pet(PET, 1, {
        under: bandOf(PET, PET_R, D, 0.5),
        over: D.prints(PET, EAST, { r: PET_R, a: 0.6 }),
      }),
    ],
    air: ctext(
      PW / 2,
      210,
      "the stance: the band and the standing print on both, no ring, no call",
      8,
    ),
  });
  const running = scene({
    actors: [
      ranger(ME, [ME[0] + 60, ME[1]], {
        under: bandOf(ME) + streaks(ME, EAST),
        over: D.prints(ME, EAST, { moving: true }),
      }),
      pet(PET, 1, {
        under: bandOf(PET, PET_R) + streaks(PET, EAST, PET_R),
        over: D.prints(PET, EAST, { moving: true, r: PET_R }),
      }),
    ],
    air: ctext(PW / 2, 210, "both running: prints long and lit behind the streaks", 8),
  });
  const apart = scene({
    actors: [
      ranger(ME, PET, { under: bandOf(ME), over: D.prints(ME, TO_PET) }),
      pet([200, 78], -1, {
        under: bandOf([200, 78], PET_R) + streaks([200, 78], [-1, 0], PET_R),
        over: D.prints([200, 78], [-1, 0], { moving: true, r: PET_R }),
      }),
    ],
    air: ctext(PW / 2, 210, "the pet runs, the Ranger stands: each body its own moving read", 8),
  });
  const edge = scene({
    actors: [ranger(ME, PET, { under: bandOf(ME), over: D.prints(ME, TO_PET) + reachRing(ME) })],
    air: uiNote("no pet: the stance still takes on the Ranger;", "nothing waits for a beast"),
  });
  rows.push({
    name: "Run as One: 5e, 15 s; 13 s, the Ranger and the pet run a quarter faster. The prints at the band's back, on both",
    beats: [cast, running, apart, edge],
    captions: [
      "The cast, a stance: skill-used on self, apply-status run-as-one on the Ranger and companion-gains-status run-as-one on the pet: the same status id on both bodies (catalog :4496). No ring, no chevron, no call: a stance is not a shout. The renderer's steel band appears on both; the prints fade in at each band's back, one short print while each body stands.",
      "Both running: the renderer's streaks behind each moving body in a stance, and over them the prints, two long lit paw prints trailing behind the way each goes, board L's moving read (a state, never the 25%). The pet's are on its own band at its own radius: the prints helper takes r.",
      "The other read: run-as-one on the pet is the Ranger's own status id, so ON_BODY_SKILL maps it to Run as One and drawOnBody paints it on the pet from actor.statuses without any gap. Each body reads its own moving: the pet trotting ahead shows long prints while the standing Ranger shows the flat one.",
      "The edge: no pet, or a dead one. The stance is target self, so it is never refused for want of a beast: the Ranger wears the band and the prints alone, and the companion-gains-status effect finds nobody (pets-2.test.ts:278 for the pair). Nothing of ours waits for, points at or misses the pet.",
    ],
  });
}

// 8 Heket's Rampage ----------------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, { under: bandOf(ME, BODY, D, 0.5), over: D.rakes(ME, TO_PET, { a: 0.6 }) }),
    ],
    air: ctext(PW / 2, 210, "the band and three rakes fade in at the front, 300 ms", 8),
  });
  const swinging = scene({
    actors: [
      ranger(ME, FOE, { under: bandOf(ME), over: D.rakes(ME, D.dir(ME, FOE)) }),
      foe(FOE, {}),
    ],
    air:
      D.arrow(D.add(FOE, D.dir(FOE, ME), D.u(BODY + 14)), D.dir(ME, FOE), { plain: true }) +
      ctext(PW / 2, 210, "plain attacks keep it: the rakes face the foe with the body", 8),
  });
  const ends = scene({
    actors: [
      ranger(ME, FOE, {
        under: bandOf(ME, BODY, D, 0.3),
        over: D.rakes(ME, D.dir(ME, FOE), { a: 0.3 }),
      }),
      foe(FOE, {}),
    ],
    air:
      ctext(PW / 2, 196, "an attack skill starts: the status ends;", 8) +
      ctext(PW / 2, 210, "band and rakes fade together, no break", 8),
  });
  const edge = scene({
    actors: [ranger(ME, PET, { under: bandOf(ME), over: D.rakes(ME, TO_PET) + reachRing(ME) })],
    air: uiNote("the rakes run r+2.2 to r+6.8: on the band,", "clear of the bar line at r+8"),
  });
  rows.push({
    name: "Heket's Rampage: 5e, 10 s; attacks a third faster, ends when an attack skill starts. Three claw rakes on the band's front",
    beats: [cast, swinging, ends, edge],
    captions: [
      "The cast: skill-used on self, apply-status hekets-rampage on the Ranger, nothing on the pet. The renderer's band; our three parallel claw RAKES on its front, toward the facing, from r+2.2 to r+6.8, each lit on its outer half. They fade in over 300 ms with the band. Nothing moves while it is worn.",
      "Worn: the Ranger's plain attacks keep the stance (only an attack skill ends it, status.ts:4715). The rakes turn with the body's facing, OnBodyFrame.facing, so they face the foe as the arrows go out. The faster swing is an amount; nothing of ours speeds up or pulses.",
      "The end: an attack skill's activation removes the status; the client sees it gone from actor.statuses and the band and the rakes fade together over 300 ms, C2's end. No break, no splinter: board L's break for Watch Yourself! read a spent count; Heket's end is read from the attack skill the player just chose. The cast art of that skill is the read.",
      "The edge: the rakes lie on the band and reach r+6.8 at the tip, a hair inside the kit's REACH; nothing at r+8, the bar line. Three rakes 0.34 rad apart span 0.75 rad of the front, so they stay clear of F's fans and G's marks, which this stance cannot share a body with anyway: one stance at a time.",
    ],
  });
}

// 9 Tiger's Fury ------------------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, {
        under: bandOf(ME, BODY, D, 0.5),
        over: D.rakes(ME, TO_PET, { crossed: true, a: 0.6 }),
      }),
    ],
    air:
      ctext(PW / 2, 196, "the band and the crossed rakes fade in;", 8) +
      ctext(PW / 2, 210, "the skill bar's lock layer dims the non-attacks", 8),
  });
  const worn = scene({
    actors: [
      ranger(ME, FOE, { under: bandOf(ME), over: D.rakes(ME, D.dir(ME, FOE), { crossed: true }) }),
      foe(FOE, {}),
    ],
    air:
      D.arrow(D.add(FOE, D.dir(FOE, ME), D.u(BODY + 14)), D.dir(ME, FOE), { plain: true }) +
      ctext(PW / 2, 210, "worn: two rakes crossed at the front, facing with the body", 8),
  });
  const unlocked = scene({
    actors: [
      ranger(ME, FOE, { under: bandOf(ME), over: D.rakes(ME, D.dir(ME, FOE), { crossed: true }) }),
      foe(FOE, {}),
    ],
    air: uiNote(
      "5 s: the lock lifts (UI, skill-disabled events);",
      "the rakes do not change: the lock is the bar's",
    ),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, {
        under: bandOf(ME),
        over: D.rakes(ME, TO_PET, { crossed: true }) + reachRing(ME),
      }),
    ],
    air: uiNote(
      "against the Warrior's Tiger Stance: steel claw",
      "teeth off the band; ours tawny rakes on it",
    ),
  });
  rows.push({
    name: "Tiger's Fury: 10e, 10 s; attacks a quarter faster, non-attack skills disabled 5 s. Two claw rakes crossed on the band's front",
    beats: [cast, worn, unlocked, edge],
    captions: [
      "The cast: skill-used on self, apply-status tigers-fury on the Ranger, and disable-own-skills: skill-disabled events (combat-feedback.ts:84), which the skill bar's lock layer reads (:705). On the scene: the renderer's band and our two crossed RAKES, the fury's X at the front. The lock is UI, not scene art, and the study adds nothing for it on the body.",
      "Worn: the crossed rakes face with the body, r+2.2 to r+6.8, crossing at r+4.5. The faster swing is an amount. Against Heket's three parallel rakes the X is the read at 1 px/u: parallel is the rampage, crossed is the fury. Both are tawny claws on a steel band: one Ranger, one beast.",
      "The lock lifts at 5 s while the stance runs on: there is no event for the lift (the client times the lock from the events it got), and the rakes never showed it, so nothing changes on the body. The board keeps the lock and the stance apart on purpose: one is the bar's, one is the body's.",
      "The edge: the Warrior's Tiger Stance (board B) wears steel claw TEETH, points standing off the band, lit at the tip. Ours are tawny RAKES lying along the band's front, crossed. Colour and direction both differ, and the Warrior's holds no bow. Bestial Fury wears the identical X: row 10.",
    ],
  });
}

// 10 Bestial Fury -----------------------------------------------------------------------
{
  const twin = scene({
    actors: [
      ranger([70, 120], [120, 120], {
        under: bandOf([70, 120]),
        over: D.rakes([70, 120], EAST, { crossed: true }),
      }),
      ranger([180, 120], [230, 120], {
        under: bandOf([180, 120]),
        over: D.rakes([180, 120], EAST, { crossed: true }),
      }),
    ],
    air:
      ctext(70, 196, "Tiger's Fury", 8) +
      ctext(180, 196, "Bestial Fury", 8) +
      ctext(PW / 2, 210, "one look; the status icon tells them apart", 8),
  });
  const withCall = scene({
    actors: [
      ranger(ME, PET, { under: bandOf(ME), over: D.rakes(ME, TO_PET, { crossed: true }) }),
      pet(PET, 1, { over: D.collar(PET, 1, ["haste", "predatory"]) }),
    ],
    air: ctext(PW / 2, 210, "the stack: the Ranger in a fury, the pet under two calls", 8),
  });
  const swap = scene({
    actors: [
      ranger(ME, PET, {
        under: bandOf(ME),
        over: D.rakes(ME, TO_PET, { crossed: true }) + D.prints(ME, TO_PET, { a: 0.3 }),
      }),
    ],
    air: uiNote(
      "Run as One into Bestial Fury: one stance at a time;",
      "the prints fade as the rakes come",
    ),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, {
        under: bandOf(ME),
        over: D.rakes(ME, TO_PET, { crossed: true }) + D.fang(ME, TO_PET) + reachRing(ME),
      }),
    ],
    air: uiNote(
      "with Strike as One waiting: the fang stands between",
      "the crossed rakes, both inside r+8",
    ),
  });
  rows.push({
    name: "Bestial Fury: 10e, 10 s; the same as Tiger's Fury under a second id. The same crossed rakes; the stacks",
    beats: [twin, withCall, swap, edge],
    captions: [
      "Tiger's Fury (catalog :5890) and Bestial Fury (:6223) are the same skill under two ids and two statuses, as the catalog says: same cost, same recharge, same multiplier, same 5 s lock. One look: the crossed rakes. Telling them apart on the body would be a shape without a difference in play; the status icon and the skill bar do it.",
      "The stack across the bond: a Ranger in a fury with a pet under Call of Haste and Predatory Bond. Each body carries its own marks, nothing between them: the rakes on the Ranger's band, one collar with two pendants on the pet. Every mark inside its own body's r+8.",
      "Stance into stance: a stance replaces a stance on the server, so run-as-one leaves as bestial-fury arrives, in one frame: the prints fade over 300 ms as the rakes fade in, both on the one band, which stays. Nothing clashes, since the prints live at the back and the rakes at the front.",
      "The edge: a fury with Strike as One waiting (a shout, not a stance: they stack). The fang stands on the rim at r+1.5 to r+6.5 and the rakes run r+2.2 to r+6.8 on either side of the facing: the fang takes the middle, the X opens round it. The tightest stack a Ranger can wear, and still under the bar.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 11; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "the cast (the Ranger's shout or stance)",
  "the standing look, or the payoff",
  "the other read",
  "the edge",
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

/**
 * Half a panel laid over in `floor` with its own specks, from `x0`, and a
 * line down the middle. @param {{ fill: string, dark: string, light: string }} floor @param {number} seed
 */
const halfFloor = (floor, seed, x0 = PW / 2) => {
  const rnd = prng(seed);
  let s = `<rect x="${f(x0)}" y="0" width="${f(PW / 2)}" height="${f(PH)}" fill="${floor.fill}"/>`;
  for (let i = 0; i < 35; i++) {
    s += disc(
      x0 + rnd() * (PW / 2),
      rnd() * PH,
      1.5 + rnd() * 3,
      i % 2 ? floor.dark : floor.light,
      0.8,
    );
  }
  return (
    s +
    `<line x1="${f(PW / 2)}" y1="0" x2="${f(PW / 2)}" y2="${f(PH)}" stroke="#000" stroke-opacity="0.5"/>`
  );
};

/** The kit on half a floor, from `x0`: the call on its ring, a collared pet, the prints, the rakes, the fang. */
const kitHalf = (/** @type {number} */ x0) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const a = at(36, 46),
    b = at(92, 52),
    c = at(34, 120),
    d = at(92, 120),
    e = at(62, 184);
  return scene({
    actors: [
      ranger(a, b, { bar: false, over: D.shoutRing(a, 0.12) + D.call(a, D.dir(a, b), 0.12) }),
      pet(b, 1, { bar: false, over: D.collar(b, 1, ["haste", "otyugh", "predatory"]) }),
      ranger(c, [c[0] + 40, c[1]], {
        bar: false,
        under: bandOf(c),
        over: D.prints(c, EAST, { moving: true }),
      }),
      ranger(d, [d[0] + 40, d[1]], { bar: false, under: bandOf(d), over: D.rakes(d, EAST) }),
      ranger(e, [e[0] + 40, e[1]], {
        bar: false,
        under: bandOf(e),
        over: D.rakes(e, EAST, { crossed: true }) + D.fang(e, EAST),
      }),
    ],
  });
};

{
  const darkFloors = halfFloor(TRAIN, 1200) + kitHalf(0) + kitHalf(PW / 2);
  const pale = halfFloor(WET_SAND, 1202, 0) + halfFloor(SNOW, 1203) + kitHalf(0) + kitHalf(PW / 2);
  const bright =
    halfFloor(HEAVENLY, 1204, 0) + halfFloor(STUDY, 1205) + kitHalf(0) + kitHalf(PW / 2);
  // the stack: a pet under all five calls in Run as One, moving; a Ranger in Run as One with the fang and C2's I Will Survive stitches; a Crippled, Bleeding pet
  const sp = /** @type {Pt} */ ([70, 70]),
    sr = /** @type {Pt} */ ([186, 76]),
    cp = /** @type {Pt} */ ([120, 170]);
  const kinds = /** @type {Call[]} */ (["haste", "otyugh", "predatory", "protection", "symbiotic"]);
  const stack = scene({
    ground: D.dustCue(cp, [-1, 0]),
    actors: [
      pet(sp, 1, {
        bar: false,
        under: bandOf(sp, PET_R) + streaks(sp, EAST, PET_R),
        over: D.collar(sp, 1, kinds) + D.prints(sp, EAST, { moving: true, r: PET_R }),
      }),
      ranger(sr, [sr[0] + 40, sr[1]], {
        bar: false,
        under: bandOf(sr) + streaks(sr, EAST),
        over: D.prints(sr, EAST, { moving: true }) + D.fang(sr, EAST),
      }),
      pet(cp, 1, { bar: false, over: D.collar(cp, 1, ["symbiotic"]) + D.dropCue(cp) }),
    ],
    air:
      ctext(sp[0], 112, "five calls, running", 8) +
      ctext(sr[0], 112, "running, the fang", 8) +
      ctext(cp[0], 212, "a bleeding, crippled pet: the cues, the collar", 8),
  });
  extraRow(
    rows.length,
    "The floors (the Training Ground; the Isle's wet sand and the Frozen's snow; the Heavenly's marble and the study floor) and the stack",
    [
      [
        darkFloors,
        "The study floor and the Training Ground (right), the darkest: the tawny marks are bright on both and read first by their lit edges; the dark outline under each keeps them off the steel band and the pet's dull fur. The call is brighter than the renderer's cool ring it rides, so it reads as the ring's front, not a second ring.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Frozen's snow (right): the tawny holds by saturation and its dark outline, as boards M and N's did; the steel band is faint on snow but is the renderer's. The collar is the smallest mark and keeps its read because it crosses the pet's dark fur, not the floor.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the study floor again (right): every mark is darker than marble and reads by its body first, outline second; the gold hairline on the fang and the elite call is thin on cream and the tawny tooth carries the read there. The prints are the lowest-contrast mark on marble and hold by their outlines.",
        STUDY,
      ],
      [
        stack,
        "The stack: a pet under all five calls in Run as One, running (one collar, five pendants, long prints on its band); a Ranger running in Run as One with Strike as One's fang (the fang at the front, the prints at the back); a Bleeding, Crippled pet under Symbiotic Bond (the renderer's drop and dust cues; the collar sits at the neck, where no cue goes). Every mark inside its body's r+8.",
        STUDY,
      ],
    ],
  );
}

{
  // reads apart: the Warrior's bark and plate; F's wake and B's teeth; M and N's tawny on the foe; the stills
  const a1 = /** @type {Pt} */ ([56, 72]),
    a2 = /** @type {Pt} */ ([176, 72]),
    a3 = /** @type {Pt} */ ([56, 170]),
    a4 = /** @type {Pt} */ ([176, 170]);
  const apart1 = scene({
    actors: [
      ranger(a1, [a1[0] + 40, a1[1]], {
        bar: false,
        over: D.shoutRing(a1, 0.3) + D.bark(a1, EAST, 0.3),
      }),
      ranger(a2, [a2[0] + 40, a2[1]], {
        bar: false,
        over: D.shoutRing(a2, 0.3) + D.call(a2, EAST, 0.3),
      }),
      ranger(a3, [a3[0] + 40, a3[1]], {
        bar: false,
        over: L.rally(a3, EAST, "charge", { moving: true }),
      }),
      pet(a4, 1, { bar: false, over: D.collar(a4, 1, ["haste"]) }),
    ],
    air:
      ctext(a1[0], 112, "L's bark: steel", 8) +
      ctext(a2[0], 112, "the call: tawny", 8) +
      ctext(a3[0], 210, "L's plate: steel, on the rim", 8) +
      ctext(a4[0], 210, "the collar: at the neck", 8),
  });
  const apart2 = scene({
    actors: [
      ranger(a1, [a1[0] + 40, a1[1]], {
        bar: false,
        under: bandOf(a1),
        over: D.run(a1, EAST, { moving: true }),
      }),
      ranger(a2, [a2[0] + 40, a2[1]], {
        bar: false,
        under: bandOf(a2),
        over: D.prints(a2, EAST, { moving: true }),
      }),
      ranger(a3, [a3[0] + 40, a3[1]], {
        bar: false,
        under: bandOf(a3),
        over: D.teeth(a3, EAST, { kind: "claw" }),
      }),
      ranger(a4, [a4[0] + 40, a4[1]], {
        bar: false,
        under: bandOf(a4),
        over: D.rakes(a4, EAST, { crossed: true }),
      }),
    ],
    air:
      ctext(a1[0], 112, "F's run: steel vanes", 8) +
      ctext(a2[0], 112, "the prints: tawny paws", 8) +
      ctext(a3[0], 210, "B's Tiger: steel teeth off the band", 8) +
      ctext(a4[0], 210, "the fury: tawny rakes on it", 8),
  });
  const apart3 = scene({
    Z: 1,
    actors: [
      foe([40, 60], { bar: false, over: D1.tear([40, 60], -1, 0.4) }),
      foe([100, 60], { bar: false, over: D1.tear([100, 60], -1, 0.4, { heavy: true }) }),
      pet([170, 60], 1, { bar: false, over: D1.collar([170, 60], 1, ["otyugh"]) }),
      ranger([226, 60], [250, 60], { bar: false, over: D1.fang([226, 60], EAST) }, D1),
      ranger(
        [50, 150],
        [90, 150],
        {
          bar: false,
          under: bandOf([50, 150], BODY, D1),
          over: D1.prints([50, 150], EAST, { moving: true }),
        },
        D1,
      ),
      ranger(
        [120, 150],
        [160, 150],
        { bar: false, under: bandOf([120, 150], BODY, D1), over: D1.rakes([120, 150], EAST) },
        D1,
      ),
      ranger(
        [190, 150],
        [230, 150],
        { bar: false, over: D1.shoutRing([190, 150], 0.3) + D1.call([190, 150], EAST, 0.3) },
        D1,
      ),
    ],
    air:
      ctext(70, 92, "N's tears: on the foe", 8) +
      ctext(170, 92, "the collar: on the pet", 8) +
      ctext(226, 92, "the fang", 8) +
      ctext(PW / 2, 190, "1 px/u: the Ranger's own marks, on the Ranger", 8) +
      ctext(PW / 2, 206, "tawny on a foe is a blow landed; on our side, a bond", 8),
  });
  const s1 = /** @type {Pt} */ ([50, 70]),
    s2 = /** @type {Pt} */ ([170, 72]),
    s3 = /** @type {Pt} */ ([60, 168]),
    s4 = /** @type {Pt} */ ([180, 168]);
  const stills = scene({
    actors: [
      ranger(s1, s2, { bar: false, over: D.shoutRing(s1, 0.3) + D.call(s1, D.dir(s1, s2), 0.3) }),
      pet(s2, 1, { bar: false, over: D.collar(s2, 1, ["predatory"]) + chevron(s2, PET_R, 0.3) }),
      ranger(s3, [s3[0] + 40, s3[1]], { bar: false, health: 0.6, over: D.feed(s3, 0.4) }),
      ranger(s4, [s4[0] + 40, s4[1]], {
        bar: false,
        under: bandOf(s4),
        over: D.prints(s4, EAST, { moving: true }),
      }),
    ],
    air: ctext(s3[0], 210, "the feed, held", 8) + ctext(s4[0], 210, "moving prints, held", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the Warrior's bark and plate (L), the Ranger's and Warrior's stances (F, B), boards M and N's tawny; the reduced-motion stills",
    [
      [
        apart1,
        "Against board L: the Warrior's bark is steel with an iron outline and a lit edge; the call is the same arc in tawny with a lit edge. Same place on the ring, so a shout is a shout; colour says whose. L's plate is a steel block on the body's rim for the status's length; the collar is a tawny band at the pet's neck, on the pet, never on the shouter. A shouter never wears a pet shout.",
        STUDY,
      ],
      [
        apart2,
        "Against boards F and B: F's Zojun's Haste wears steel vanes at the band's back, straight and pale; the prints are tawny paws with dark outlines, round where the vanes are straight. B's Tiger Stance wears steel claw teeth, points standing off the band's front; the fury's rakes lie along the band's front, crossed, tawny. Nothing of G's is on a band's front or back: G marks the body and the ground.",
        STUDY,
      ],
      [
        apart3,
        "Against boards M and N at 1 px/u: their tawny is on the foe (the tear, the spring) and means a blow landed. Board O's tawny is on our side, on the pet's neck, the Ranger's rim or the Ranger's ring, and means a bond. Side and place keep them apart before shape does; the family colour says 'the beast' both ways.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: each beat one held frame. The call held at a third of the ring's age; the collar is still anyway; the feed held mid-rise at the chest; the prints and rakes are still marks, the moving read a state. Nothing travels, nothing opens or closes, nothing pulses, so the board loses nothing but the ring's 300 ms.",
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
    "#5273 Ranger slice, board O: the calls and the bonds. The Ranger calls and the beast answers",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the pet ${f(PET_R * S)} px); rows 0 and 12 at 1 px/unit. Pet, bodies, bars, shout ring and chevron, stance band and streaks, cues, floats, death pose: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `tawny ${POUNCE.tawny}, lit ${POUNCE.tawnyLit}, dark ${POUNCE.tawnyDark} · elite rim ${POUNCE.elite} · the renderer's ring ${D.SHOUT}, band ${STANCE} · not: the fur ${FUR}, L's paw ${SEASON.tawny}, steel ${STEEL.steel}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed whole: C2's bark (the call's shape), L's once-per-body rule and moving read, N's hobble for Strike as One's payoff; the renderer's ring, chevron, band and streaks under all`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, pet ${String(PET_R)} u · call r+2 to r+42 with the ring, 300 ms · collar at the neck, inside r+8 · fang r+1.5 to r+6.5 · prints to r+7.4 · rakes r+2.2 to r+6.8 · feed 4 to 11 u, 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-bonds-study", svg, W);
// Lossless: the board has no transparency, so the alpha channel goes and the
// rows are filtered one way; every pixel is the same, the file a fifth smaller.
execFileSync(
  "magick",
  [
    out,
    "-alpha",
    "off",
    "-strip",
    "-define",
    "png:compression-level=9",
    "-define",
    "png:compression-filter=1",
    "-define",
    "png:compression-strategy=1",
    out,
  ],
  { stdio: "ignore" },
);
const bytes = statSync(out).size;
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
