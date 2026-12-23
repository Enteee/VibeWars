// The Steel companions study board: Ranger slice of #5273, board P, the care
// and the as One: Charm Animal (never cast), Comfort Animal, Revive Animal,
// Companionship and Heal as One (the heals and the raises), Rampage as One
// (the elite on both bodies) and Feral Aggression (the fury on the pet). The
// seven Beast Mastery skills of `type: "skill"`, the last Ranger board. It
// stacks on board O's kit and adds the one idea the seven share: THE RANGER
// TENDS THE BEAST, AND THE BEAST RUNS WITH THE RANGER. A heal is the tend,
// the Ranger's hand passing across the healed body, sideways: the Monk's
// heal falls, the Ritualist's rises, the Ranger's goes across. A raise is
// the rouse, the beast shaking itself up. The as One is the hackles, a
// ridge of raised fur along both spines. Feral Aggression is board O's fury
// rakes worn by the pet. Neutral: both sides see the same. Row 0 is the
// language, then a row per skill (the cast, the landing or the standing
// look, the other read, the edge), then the floors and the stack, then the
// reads apart and the reduced-motion stills.
//
// `node scripts/assets/5273-steel-companions-study.mjs` writes
// docs/art/5273-steel-companions-study.png.
//
// Nothing here is game code. The pet, the bodies, their bars, the floats,
// the death pose, the speed streaks and the refusal float are the
// renderer's and are drawn as it draws them, for scale.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { holyMendVocab } from "./holy-mend-vocab.mjs";
import { holyPartyVocab } from "./holy-party-vocab.mjs";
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
import { spiritMendVocab } from "./spirit-mend-vocab.mjs";
import { steelCompanionVocab } from "./steel-companion-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelCompanionVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelCompanionVocab(S);
const { BODY, STEEL, POUNCE, SEASON, TRAIN, SNOW, WET_SAND, HEAVENLY, PET_R } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HEAL = "#7ee787";
const DEAD = "#6e7681";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The pet's fur and dark, stack-beasts.ts BEAST. */
const FUR = "#8a7360";
const FUR_DARK = "#5a4a3e";
/** The renderer's stance band, body-rings.ts STANCE_COLOUR at STANCE_ALPHA. */
const STANCE = "#dfe7f1";
const UP = /** @type {Pt} */ ([0, -1]);
const EAST = /** @type {Pt} */ ([1, 0]);
const WEST = /** @type {Pt} */ ([-1, 0]);

// ---- the bodies as the renderer draws them ---------------------------------------

/**
 * The pet as the renderer draws it, a stacked quadruped at drawn radius 10
 * (stack-beasts.ts, creature-shape.ts), in plan: legs, a long body, a tail,
 * a head forward, two team-coloured ears, standing. Board N's.
 * @param {Pt} p the feet @param {number} fx +1 facing east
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
/** The pet's death pose as the renderer lays it: a flat dull ellipse, the team rim dimmed. @param {Pt} p */
const petFallen = (p, /** @type {string} */ team, /** @type {Vocab} */ V = D) =>
  `<ellipse cx="${f(p[0])}" cy="${f(p[1] + V.u(3))}" rx="${f(V.u(PET_R) * 1.3)}" ry="${f(V.u(PET_R) * 0.5)}" fill="#3b3f47" fill-opacity="0.95" stroke="${team}" stroke-width="${f(V.u(1.6))}" stroke-opacity="0.6"/>`;
/** The pet's spine, 3.6 u up the screen from its feet, where the tend and the hackles sit. @param {Pt} p */
const spine = (p, /** @type {Vocab} */ V = D) => /** @type {Pt} */ ([p[0], p[1] - V.u(3.6)]);
/** The Ranger's chest, where her tend sits. @param {Pt} c */
const chestOf = (c, /** @type {Vocab} */ V = D) =>
  /** @type {Pt} */ ([c[0], c[1] - V.u(BODY * 0.35)]);
/** The Ranger's casting hand: forward along `v`, a little up. @param {Pt} c @param {Pt} v */
const handOf = (c, v, /** @type {Vocab} */ V = D) =>
  V.add(V.add(c, v, V.u(BODY * 0.8)), UP, V.u(2.5));

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   bar?: boolean, health?: number, down?: boolean, dead?: boolean,
 *   pet?: number, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: under-body marks,
 * the body (the pet, its death pose, the renderer's lying pose, or a
 * player), over-body marks, then the bar on top (none on a dead body).
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelCompanionVocab(Z);
  const r = (o.pet !== undefined ? PET_R : BODY) * Z;
  let s = o.under ?? "";
  if (o.pet !== undefined)
    s += o.dead ? petFallen([x, y], DEAD, V) : petBody([x, y], o.pet, o.team, V);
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
/**
 * A pet rousing at `p`: the death pose fading out under the standing pet
 * fading in, with the rouse round its feet; `k` the beat's age, `elite` the gold arc.
 * @param {Pt} p @param {number} fx @param {number} k
 */
const rousing = (p, fx, k, /** @type {Vocab} */ V = D, more = {}, elite = false) => [
  pet(p, fx, { dead: true, fade: Math.max(0, 1 - k * 1.4), bar: false, ...more }),
  pet(p, fx, { fade: Math.min(1, k * 1.2), health: 0.5, over: V.rouse(p, k, { elite }), ...more }),
];

/** A label centred on `x`, by the string's rough width, clamped inside the panel. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) => {
  const w = s.length * size * 0.58;
  const x0 = Math.max(4, Math.min(PW - 4 - w, x - w / 2));
  return text(x0, y, s, size, fill);
};
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HEAL, Z = S, lift = 0, r = BODY) =>
  `<text x="${f(t[0])}" y="${f(t[1] - r * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** The renderer's stance band round a body of radius `r` (body-rings.ts). @param {Pt} c */
const bandOf = (c, r = BODY, /** @type {Vocab} */ V = D, a = 0.85) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(r + 1.25))}" fill="none" stroke="${STANCE}" stroke-width="${f(V.u(1.5))}" stroke-opacity="${f(a)}"/>`;
/** The dashed r+8 of a body of radius `r`, the bar line, on the edge panels. @param {Pt} c */
const reachRing = (c, r = BODY, /** @type {Vocab} */ V = D) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(r + 8))}" fill="none" stroke="#ffffff" stroke-width="0.8" stroke-opacity="0.5" stroke-dasharray="3 3"/>`;
/** Two lines of note at the panel's foot, 8 px, wrapped to the panel. */
const note = (/** @type {string} */ a, /** @type {string} */ b = "") =>
  ctext(PW / 2, 196, a, 8) + (b ? ctext(PW / 2, 208, b, 8) : "");
/** The pet's hackles: Rampage's mark at the pet's spine, its radius. @param {Pt} p @param {number} fx */
const petHackles = (
  p,
  fx,
  /** @type {{ k?: number, moving?: boolean, a?: number }} */ o = {},
  V = D,
) => V.hackles(spine(p, V), [fx, 0], { r: PET_R, ...o });
/** The pet's tend: along the spine, head to tail. @param {Pt} p @param {number} fx @param {number} k */
const petTend = (p, fx, k, /** @type {Vocab} */ V = D, /** @type {{ elite?: boolean }} */ o = {}) =>
  V.tend(spine(p, V), [-fx, 0], V.TEND_LEN(PET_R) - 2, k, o);
/** The Ranger's tend: across the chest along her facing. @param {Pt} c @param {Pt} v @param {number} k */
const myTend = (c, v, k, /** @type {Vocab} */ V = D, /** @type {{ elite?: boolean }} */ o = {}) =>
  V.tend(chestOf(c, V), v, V.TEND_LEN(BODY), k, o);

// ---- positions ---------------------------------------------------------------------

/** The Ranger west, the pet east, both inside the panel with room for a float. */
const ME = /** @type {Pt} */ ([62, 134]);
const PET = /** @type {Pt} */ ([176, 126]);
const TO_PET = D.dir(ME, PET);
const PET_FX = -1; // the pet faces its Ranger

/** @typedef {{ name: string, beats: string[], captions: string[] }} Row */
/** @type {Row[]} */
const rows = [];
const D18 = steelCompanionVocab(1.8);
const D1 = steelCompanionVocab(1); // game zoom
/** The elites' gold hairline on their landing and worn marks. */
const ELITE = { elite: true };
/** The fury's crossed rakes worn by the pet at `p`, facing `fx`: board O's shape at the pet's radius. @param {Pt} p @param {number} fx */
const petRakes = (p, fx, a = 1, /** @type {Vocab} */ V = D) =>
  V.rakes(p, [fx, 0], { crossed: true, r: PET_R, a });
const pt = (/** @type {number[][]} */ qs) => qs.map((q) => /** @type {Pt} */ (q));
const east = (/** @type {Pt} */ c) => /** @type {Pt} */ ([c[0] + 40, c[1]]);

// 0 The Ranger tends the beast, and the beast runs with the Ranger -----------------------
{
  const m = /** @type {Pt} */ ([54, 124]),
    p = /** @type {Pt} */ ([178, 138]);
  const tends = scene({
    Z: 1.8,
    actors: [
      ranger(m, p, { bar: false, over: myTend(m, D18.dir(m, p), 0.8, D18) }, D18),
      pet(p, -1, { bar: false, over: petTend(p, -1, 0.8, D18) }),
    ],
    air:
      ctext(m[0] + 14, 200, "the tend, across the chest", 8) +
      ctext(p[0], 210, "the tend, along the spine", 8),
  });
  const rc = /** @type {Pt} */ ([78, 140]),
    hc = /** @type {Pt} */ ([188, 124]);
  const rouseAndCast = scene({
    Z: 1.8,
    actors: [
      ...rousing(rc, 1, 0.6, D18, { bar: false }),
      ranger(
        hc,
        [hc[0] - 40, hc[1]],
        { bar: false, over: D18.tendCast(handOf(hc, WEST, D18), WEST, 0.7) },
        D18,
      ),
    ],
    air:
      ctext(rc[0], 204, "the rouse, at the feet", 8) +
      ctext(hc[0], 204, "the cast, at the hand", 8),
  });
  const a = pt([
    [50, 66],
    [160, 66],
    [70, 166],
    [180, 166],
  ]);
  const asOne = scene({
    actors: [
      ranger(a[0], east(a[0]), { bar: false, over: D.hackles(a[0], EAST, ELITE) }),
      pet(a[1], 1, { bar: false, over: petHackles(a[1], 1, { moving: true, ...ELITE }) }),
      pet(a[2], 1, { bar: false, over: petRakes(a[2], 1) }),
      pet(a[3], 1, { bar: false, over: D.collar(a[3], 1, ["haste"]) + petRakes(a[3], 1) }),
    ],
    air:
      ctext(a[0][0], 108, "the hackles, gold-ridged", 8) +
      ctext(a[1][0], 108, "the hackles, running", 8) +
      ctext(a[2][0], 204, "the fury, worn by the pet", 8) +
      ctext(a[3][0], 204, "with O's collar", 8),
  });
  const g = pt([
    [30, 54],
    [96, 50],
    [160, 50],
    [222, 50],
    [40, 150],
    [104, 150],
    [168, 150],
    [226, 150],
  ]);
  const zoom = scene({
    Z: 1,
    actors: [
      ranger(g[0], g[1], { bar: false, over: myTend(g[0], EAST, 0.8, D1) }, D1),
      pet(g[1], -1, { bar: false, over: petTend(g[1], -1, 0.8, D1) }),
      ...rousing(g[2], 1, 0.6, D1, { bar: false }),
      pet(g[3], 1, { bar: false, over: petHackles(g[3], 1, { moving: true, ...ELITE }, D1) }),
      ranger(g[4], east(g[4]), { bar: false, over: D1.hackles(g[4], EAST, ELITE) }, D1),
      pet(g[5], 1, { bar: false, over: petRakes(g[5], 1, 1, D1) }),
      pet(g[6], 1, { bar: false, over: D1.collar(g[6], 1, ["otyugh"]) }),
      ranger(
        g[7],
        east(g[7]),
        {
          bar: false,
          under: bandOf(g[7], BODY, D1),
          over: D1.prints(g[7], EAST, { moving: true }),
        },
        D1,
      ),
    ],
    air:
      ctext(PW / 2, 100, "tend · tend · rouse · hackles", 8) +
      ctext(PW / 2, 200, "hackles · the fury · O's collar · O's prints", 8),
  });
  rows.push({
    name: "The Ranger tends the beast, and the beast runs with the Ranger: the tend, the rouse, the hackles, the fury; game zoom",
    beats: [tends, rouseAndCast, asOne, zoom],
    captions: [
      "The TEND: a heal landed. The Ranger's hand passes across the healed body, sideways, in 400 ms: a tawny band with a dark outline, bulging a hair up the screen, the hand a lit point at its leading end, fur ticks left behind it leaning back. On the pet it runs along the spine, head to tail; on the Ranger across the chest, along her facing. The Monk's heal falls, the Ritualist's rises, the Ranger's goes across.",
      "The ROUSE: a raise landed. The beast shakes itself up: a low tawny ring flung out from the rim, r+1 to r+7 in 500 ms, lit on top, six fur flecks thrown with it, flat at the feet. Nothing on the body: the renderer stands it up. The CAST, at the hand for the activation: three fur ticks gathering into the hand from 5 u out, the hand point forming. The same cast for every tend, 0.25 s to 2 s.",
      "The HACKLES: Rampage as One's worn mark on both bodies. A ridge of raised fur on the spine, along the pet's, across the Ranger's shoulders; four lit teeth 2.2 u up off it, a gold hairline for the elite. No band: a skill, not a stance. The FURY: Feral Aggression's worn mark, board O's rakes at the pet's rim, no band. The pet's marks sit inside r; the Ranger's ridge rises past r+8, under the crown.",
      "Game zoom, 1 px/u. A tawny band passing sideways over a body is the Ranger's heal landing; a flat tawny ring at a pet's feet is a pet standing up; a tawny ridge with teeth on a spine is Rampage as One; crossed rakes on a pet with no band is Feral Aggression. Against board O: the collar is a band across the neck, not along the spine; the stances' prints and rakes ride a steel band this board never draws.",
    ],
  });
}

// 1 Charm Animal -----------------------------------------------------------------------
{
  const bar = scene({
    actors: [ranger(ME, PET), pet(PET, PET_FX)],
    air: note(
      "never cast: effects [], companion: WOLF",
      "the wolf is here at match start: the renderer's",
    ),
  });
  rows.push({
    name: "Charm Animal: on the bar, never cast; nothing to draw",
    beats: [bar],
    captions: [
      "NOTHING. Charm Animal has `effects: []` and `companion: WOLF` (`ranger.ts:879-881`): on the bar it brings the wolf at match start and is never cast (`pets.test.ts:149`). No `skill-used` ever carries its id, so no frame, no cast, no impact, no onBody: a signature for it would never run. The pet's arrival and its figure are the renderer's (`stack-beasts.ts`). The row is one panel so the count stays seven.",
    ],
  });
}

// 2 Comfort Animal ---------------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, { over: D.tendCast(handOf(ME, TO_PET), TO_PET, 0.6) }),
      pet(PET, PET_FX, { health: 0.35 }),
    ],
    air: ctext(ME[0] + 24, 200, "1 s: three ticks gather into the hand", 8),
  });
  const healed = scene({
    actors: [ranger(ME, PET), pet(PET, PET_FX, { health: 0.8, over: petTend(PET, PET_FX, 0.7) })],
    air:
      float(PET, "+104", FLOAT_HEAL, S, 0, PET_R) +
      ctext(PET[0] - 10, 200, "healed: the tend along the spine", 8),
  });
  const raised = scene({
    actors: [ranger(ME, PET), ...rousing(PET, PET_FX, 0.6)],
    air: ctext(PET[0] - 20, 200, "raised: the rouse at the feet, nothing on the body", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { under: reachRing(ME) }),
      pet(PET, PET_FX, { under: reachRing(PET, PET_R), over: petTend(PET, PET_FX, 1) }),
    ],
    air: note(
      "ticks 8.5 u over the feet; the bar line r+8 is 18",
      "one cast heals or raises, never both",
    ),
  });
  rows.push({
    name: "Comfort Animal: the hand on the pet; a heal on a living pet, a raise on a dead one",
    beats: [cast, healed, raised, edge],
    captions: [
      "The cast, 1 s: the Ranger faces the pet and the cast gathers at her hand (`casterBounds`; the hand is 0.8 r forward of her centre, 2.5 u up). Nothing on the pet yet. The frame is `skill-used` on the pet, the pet `hits[0]` and `targeted`; the message's events say which branch landed.",
      "A living pet: `heal` on it (`ranger.ts:912`), so its hit is `healed` and the TEND passes along its spine, head to tail, 400 ms, fading by 1.6 s. The renderer's float says the amount; the tend says only that the Ranger's hand landed. Neutral: the foe sees the same band.",
      "A dead pet: `resurrect` at the corpse (`:919`), `resurrected` on the wire, so the hit is `raised` and never `healed` (`pets.test.ts:323`). The ROUSE flings out from the rim as the renderer stands the body up; nothing is drawn on the body, nothing between the Ranger and the pet. One cast is one of the two, so the look keys on `healed` against `raised` and never shows both.",
      "The edge: the band at the spine (3.6 u up the feet) bulges 1.6 u and its ticks stand 3.1 u over it, 8.5 u above the feet against the bar line at r+8 = 18 u on the pet; on the Ranger the band crosses the chest (0.35 r up) with its ticks at 9.6 u, r+8 = 22. The rouse is flat at the feet, r+7 at most. Nothing of this board reaches a bar line.",
    ],
  });
}

// 3 Revive Animal ----------------------------------------------------------------------
{
  const AP = /** @type {Pt} */ ([128, 62]);
  const cast = scene({
    actors: [
      ranger(ME, PET, { over: D.tendCast(handOf(ME, TO_PET), TO_PET, 0.9) }),
      pet(PET, PET_FX, { dead: true }),
      pet(AP, 1, { dead: true }),
    ],
    air:
      ctext(AP[0], 30, "an ally's pet", 8) +
      ctext(ME[0] + 30, 200, "0.25 s: the ticks are nearly in the hand", 8),
  });
  const land = scene({
    actors: [ranger(ME, PET), ...rousing(PET, PET_FX, 0.5), ...rousing(AP, 1, 0.5)],
    air:
      ctext(AP[0], 30, "an ally's pet", 8) +
      ctext(PET[0] - 30, 200, "one rouse per raised pet, nothing between", 8),
  });
  const living = scene({
    actors: [ranger(ME, PET), pet(PET, PET_FX, { health: 0.5 }), ...rousing(AP, 1, 0.5)],
    air: ctext(PET[0] - 10, 200, "a living pet in the area: no hit, nothing", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { under: reachRing(ME) }),
      ...rousing(PET, PET_FX, 1, D, { under: reachRing(PET, PET_R) }),
      ...rousing(AP, 1, 1, D, { under: reachRing(AP, PET_R) }),
    ],
    air: note(
      "the ring r+1 to r+7, the flecks to r+7, flat",
      "no area drawn: the frame carries raises, no radius",
    ),
  });
  rows.push({
    name: "Revive Animal: every nearby allied pet stands up, each on its own feet",
    beats: [cast, land, living, edge],
    captions: [
      "The cast, 0.25 s, `target: self`: the same cast at the hand, nearly done as soon as it starts. The frame is `skill-used` on the Ranger with no target hit; `resurrect-companions` within `AREA_NEARBY` (`ranger.ts:1202`) raises every dead allied pet, an ally's too (`pet-calls.test.ts:236-257`).",
      "The land: one `resurrected` per pet raised, so one `raised` hit per pet and one ROUSE at each pet's own feet. Nothing between the Ranger and any pet, and nothing between the pets: each stands up where it fell. The ally's pet gets the same rouse as the Ranger's own; the frame does not say whose it is and the look does not ask.",
      "The other read: a living pet inside the area is not in the frame at all (the effect raises; it does not heal), so nothing lands on it. A cast with every pet alive is `skill-used` with no hits and nothing of ours plays; the cast at the hand is all that was seen. The study draws no area ring: the frame carries the raises, never the radius.",
      "The edge: the rouse's ring runs r+1 to r+7 and its flecks are capped at r+7, so at the pet's r+8 bar line nothing of it arrives even sideways; and the ring is flat at the feet, 2 u below them, so straight up it is nowhere near the bar. Two pets raised side by side keep their rings apart by their own bodies.",
    ],
  });
}

// 4 Companionship ----------------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, { health: 0.45, over: D.tendCast(handOf(ME, TO_PET), TO_PET, 0.5) }),
      pet(PET, PET_FX, { health: 0.8 }),
    ],
    air: ctext(ME[0] + 30, 200, "2 s: the ticks gather; nothing says who is lower", 8),
  });
  const onMe = scene({
    actors: [
      ranger(ME, PET, { health: 0.6, over: myTend(ME, TO_PET, 0.7) }),
      pet(PET, PET_FX, { health: 0.8 }),
    ],
    air:
      float(ME, "+102") +
      ctext(ME[0] + 20, 200, "the Ranger was lower: the tend across her chest", 8),
  });
  const onPet = scene({
    actors: [
      ranger(ME, PET, { health: 0.9 }),
      pet(PET, PET_FX, { health: 0.6, over: petTend(PET, PET_FX, 0.7) }),
    ],
    air:
      float(PET, "+102", FLOAT_HEAL, S, 0, PET_R) +
      ctext(PET[0] - 20, 200, "the pet was lower: the tend along its spine", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { health: 0.7, under: reachRing(ME), over: myTend(ME, TO_PET, 1) }),
      pet(PET, PET_FX, {
        health: 0.7,
        under: reachRing(PET, PET_R),
        over: petTend(PET, PET_FX, 1),
      }),
    ],
    air: note(
      "equal Health: skill-used, no hit; nothing plays",
      "both bands for the measure: 2r+4, inside r+8 by 4 u",
    ),
  });
  rows.push({
    name: "Companionship: the hand lands on whichever of the two had less; the frame says where, never why",
    beats: [cast, onMe, onPet, edge],
    captions: [
      "The cast, 2 s, `target: self`: the cast at the hand, the Ranger facing the pet. Two `if`s in the catalog (`ranger.ts:4435-4456`): the Ranger below the pet heals the Ranger, the pet below the Ranger heals the pet. Nothing in the frame says which Health was lower, and the cast must not guess.",
      "The Ranger was lower: `heal` on the caster (`:4438`), so the hit is her own body, `healed`, and the TEND passes across her chest along her facing, 400 ms. It lands on the hit's body, not at `casterBounds`: the two happen to coincide here, and the look keys on the healed hit alone (`pets-2.test.ts:215`).",
      "The pet was lower: `heal` on the companion (`:4450`), the pet's hit `healed`, and the TEND runs along its spine (`pets-2.test.ts:221-227`). The same mark as Comfort Animal's heal: the frame tells the two casts apart by skill id, the eye by the cast before it. No line between the bodies, even though the heal went the other way this time.",
      "The edge: equal Health heals nobody (`:4432-4456`): `skill-used` on the Ranger with no `heal`, no hit `healed`, and nothing of ours plays after the cast. Both bands are drawn here for the measure only, in play one or none: the Ranger's is 2r+4 = 32 u across her chest, the pet's 22 u along its spine, each inside its own r+8 by 4 u on the sides.",
    ],
  });
}

// 5 Rampage as One (elite) -------------------------------------------------------------
{
  const land = scene({
    actors: [
      ranger(ME, PET, { over: D.hackles(ME, TO_PET, { k: 0.5, ...ELITE }) }),
      pet(PET, PET_FX, { over: petHackles(PET, PET_FX, { k: 0.5, ...ELITE }) }),
    ],
    air: ctext(PET[0] - 46, 200, "0 s: the ridge rises on both spines at once", 8),
  });
  const worn = scene({
    actors: [
      ranger(ME, PET, { over: D.hackles(ME, TO_PET, ELITE) }),
      pet(PET, 1, { over: petHackles(PET, 1, { moving: true, ...ELITE }) }),
    ],
    air: ctext(PET[0] - 40, 200, "worn: the pet runs, the teeth lean back; no band", 8),
  });
  const a = pt([
    [44, 66],
    [126, 66],
    [208, 66],
    [70, 166],
    [180, 166],
  ]);
  const apart = scene({
    actors: [
      ranger(a[0], east(a[0]), { bar: false, over: D.hackles(a[0], EAST, ELITE) }),
      ranger(a[1], east(a[1]), {
        bar: false,
        under: bandOf(a[1]),
        over: D.prints(a[1], EAST, { moving: true }),
      }),
      ranger(a[2], east(a[2]), {
        bar: false,
        under: bandOf(a[2]),
        over: D.rakes(a[2], EAST, { crossed: true }),
      }),
      pet(a[3], 1, { bar: false, over: petHackles(a[3], 1, { moving: true, ...ELITE }) }),
      pet(a[4], 1, {
        bar: false,
        under: bandOf(a[4], PET_R),
        over: D.prints(a[4], EAST, { moving: true, r: PET_R }),
      }),
    ],
    air:
      ctext(a[0][0], 108, "Rampage", 8) +
      ctext(a[1][0], 108, "Run as One: prints", 8) +
      ctext(a[2][0], 108, "the furies: rakes", 8) +
      ctext(a[3][0], 204, "the pet in Rampage", 8) +
      ctext(a[4][0], 204, "the pet in Run as One", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { under: reachRing(ME), over: D.hackles(ME, TO_PET, ELITE) }),
      pet(PET, PET_FX, { under: reachRing(PET, PET_R), over: petHackles(PET, PET_FX, ELITE) }),
    ],
    air: note(
      "pet ridge in r · Ranger 1.7 r up, teeth past r+8",
      "one id on both bodies; the Ranger's id reaches both",
    ),
  });
  rows.push({
    name: "Rampage as One (elite): the beast's fury on both spines, one status on two bodies",
    beats: [land, worn, apart, edge],
    captions: [
      "The land, 0 s: `apply-status rampage-as-one` on the pet and `caster-gains-status` on the Ranger (`ranger.ts:4486-4492`), one id, 12.6 s on the pet, 13 s on her. The frame: `skill-used` on the pet, `hits[0]` `marked`, the Ranger's `casterApplied`. The HACKLES rise on both spines over 300 ms, gold-ridged. Refused without a living pet (`pets-2.test.ts:234-241`): nothing of ours.",
      "Worn: the ridge on each spine, along the pet's and across the Ranger's shoulders, for the status's length, the teeth leaning back while that body moves (the pet runs, the Ranger stands here), from each body's velocity as board L's moving read. No stance band and no streaks: the status quickens attacks and the run (`statuses/ranger.ts:575`) but it is a skill, and the renderer's band is a stance's. Neutral.",
      "Apart from board O: Run as One is prints at the back of a steel band; the three furies are rakes at its front; Rampage as One is a ridge on the spine with no band under it, and the only gold-ridged mark on a Ranger's body. On the pet the same: prints on a band against a ridge through the fur. At game zoom the band is the first read, the ridge the second.",
      "Top-down here; the renderer lifts the Ranger's ridge to her shoulders. The pet's ridge runs 0.25 r ahead to 0.85 r behind, teeth 2.2 u up, inside r = 10. The Ranger's runs 0.55 r either side at 1.7 r up, teeth to 26 u: past r+8 = 22 upward, under the crown and the bar line. `ownStatusesOf` walks both apply events (`skill-signatures.ts:852`): the Ranger's id reaches the pet's body today.",
    ],
  });
}

// 6 Heal as One (elite) ----------------------------------------------------------------
{
  const cast = scene({
    actors: [
      ranger(ME, PET, { health: 0.5, over: D.tendCast(handOf(ME, TO_PET), TO_PET, 0.6) }),
      pet(PET, PET_FX, { health: 0.6 }),
    ],
    air: ctext(ME[0] + 30, 200, "1 s: the same cast as Comfort Animal's", 8),
  });
  const both = scene({
    actors: [
      ranger(ME, PET, { health: 0.7, over: myTend(ME, TO_PET, 0.7, D, ELITE) }),
      pet(PET, PET_FX, { health: 0.8, over: petTend(PET, PET_FX, 0.7, D, ELITE) }),
    ],
    air:
      float(ME, "+121") +
      float(PET, "+121", FLOAT_HEAL, S, 0, PET_R) +
      ctext(PET[0] - 50, 200, "two hits, two tends, gold along each band", 8),
  });
  const raise = scene({
    actors: [ranger(ME, PET, { health: 0.5 }), ...rousing(PET, PET_FX, 0.6, D, {}, true)],
    air: ctext(PET[0] - 30, 200, "a dead pet: the gold rouse alone, no heal on her", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { health: 0.9, under: reachRing(ME) }),
      pet(PET, PET_FX, { health: 0.9, under: reachRing(PET, PET_R) }),
    ],
    air: note(
      "both over 75%: skill-used, no heal or raise; nothing",
      "Comfort Animal's marks, with the gold hairline",
    ),
  });
  rows.push({
    name: "Heal as One (elite): the hand on both, or the beast up; nothing while both are well",
    beats: [cast, both, raise, edge],
    captions: [
      "The cast, 1 s, `target: companion`: the same cast at the hand as Comfort Animal's and Companionship's. The catalog (`ranger.ts:5355-5378`) has an `if` on either body under 75% with two `heal`s inside, and a `resurrect` at the corpse after it; the comment says a dead pet skips the heals and a living one the raise.",
      "Either body under 75%: two `heal` events, one on the pet, one on the caster (`:5365`, `:5370`), so two hits `healed` and two TENDS at once, the pet's along its spine, the Ranger's across her chest, with the gold hairline along each band for the elite (`mechanics-pets-3.test.ts:243-255`). No line between them: two hands landing, not one thread.",
      "A dead pet: the `resurrect` branch alone (`:5378`), the pet's hit `raised`, the ROUSE at its feet with the gold arc on top, and nothing on the Ranger because the heals did not run. Against Comfort Animal's raise the eye has the gold and the cast's skill id; the frame has `raised` against `healed`, as there.",
      "The edge: both bodies at or over 75% (`mechanics-pets-3.test.ts:277`) is `skill-used` on the pet with no `heal` and no `resurrected`: no impact ran, so `hits` is empty, and nothing of ours plays after the cast. The study adds no 'wasted' mark: the frame says a skill was used and nothing landed, which is what the player saw.",
    ],
  });
}

// 7 Feral Aggression -------------------------------------------------------------------
{
  const FOE = /** @type {Pt} */ ([216, 78]);
  const land = scene({
    actors: [ranger(ME, PET), pet(PET, 1, { over: petRakes(PET, 1, 0.55) }), foe(FOE)],
    air: ctext(PET[0] - 40, 200, "0 s, aftercast: the rakes come on; nothing on her", 8),
  });
  const worn = scene({
    actors: [ranger(ME, PET), pet(PET, 1, { over: petRakes(PET, 1) }), foe(FOE, { health: 0.6 })],
    air: ctext(PET[0] - 40, 200, "worn 17 s: the fury's rakes at the rim, no band", 8),
  });
  const a = pt([
    [46, 70],
    [150, 70],
    [70, 166],
    [180, 166],
  ]);
  const apart = scene({
    actors: [
      pet(a[0], 1, { bar: false, over: petRakes(a[0], 1) }),
      pet(a[1], 1, { bar: false, over: petHackles(a[1], 1, ELITE) }),
      pet(a[2], 1, { bar: false, over: D.collar(a[2], 1, ["otyugh", "predatory"]) }),
      pet(a[3], 1, { bar: false, over: D.collar(a[3], 1, ["haste"]) + petRakes(a[3], 1) }),
    ],
    air:
      ctext(a[0][0], 112, "Feral: the rakes", 8) +
      ctext(a[1][0], 112, "Rampage: the ridge", 8) +
      ctext(a[2][0], 208, "O's collar, two pendants", 8) +
      ctext(a[3][0], 208, "collar and rakes together", 8),
  });
  const edge = scene({
    actors: [
      ranger(ME, PET, { under: reachRing(ME) }),
      pet(PET, 1, { under: reachRing(PET, PET_R), over: petRakes(PET, 1) }),
    ],
    air: note(
      "the rakes r+2.2 to r+6.8 on the front, inside r+8",
      "status-applied on the pet, not marked; onBody: #5666",
    ),
  });
  rows.push({
    name: "Feral Aggression: the fury given to the pet alone; the gap board O named",
    beats: [land, worn, apart, edge],
    captions: [
      "The land, 0 s with `aftercast` (`ranger.ts:6382`): `companion-gains-status feral-aggression` on the pet (`:6397`). The frame: `skill-used` on the Ranger, `status-applied` on the pet, a hit not `marked` (`ownStatusesOf` skips the kind). The FURY comes on at the pet's rim at once, nothing on the Ranger. No living pet, nothing (`:6393`, `staples-ranger-a.test.ts:486`).",
      "Worn: board O's crossed rakes, the furies' shape, at the pet's own rim for the status's length, faster and harder blows (`statuses/ranger.ts:854`). No band under them: the pet is in no stance, and the rakes on a bare rim are this board's read against the furies' rakes on a steel band. Neutral: the foe sees the beast's fury coming.",
      "Apart on the pet's body: the ridge through the fur is Rampage as One, the rakes at the rim are Feral Aggression, and both can be worn at once; board O's collar sits across the neck with its pendants strung aft, where neither of this board's marks goes. At game zoom the question 'is the pet under a call?' is the collar's, 'is it in a fury?' the rim's.",
      "The edge: the rakes run r+2.2 to r+6.8 on the pet's front, inside r+8 = 18 u by over 1 u, under the bar line. The gap: `ON_BODY_SKILL` (`skill-signatures.ts:876`) never maps `feral-aggression` because `companion-gains-status` is not walked (`:852-854`), so no `onBody` reaches the pet today. #5666 adds the kind, for Strike as One and this one; the as-One slice waits on it.",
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
  "the cast (at the Ranger's hand), or the land",
  "the landing, or the worn look",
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

/** The kit on half a floor, from `x0`: the Ranger tended, the pet tended, a pet rousing, the gold ridge on both, the fury on a pet. */
const kitHalf = (/** @type {number} */ x0) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const a = at(34, 46),
    b = at(92, 48),
    c = at(36, 120),
    d = at(92, 120),
    e = at(62, 186);
  return scene({
    actors: [
      ranger(a, east(a), { bar: false, over: myTend(a, EAST, 0.8) }),
      pet(b, -1, { bar: false, over: petTend(b, -1, 0.8) }),
      ...rousing(c, 1, 0.6, D, { bar: false }),
      ranger(d, east(d), { bar: false, over: D.hackles(d, EAST, ELITE) }),
      pet(e, 1, {
        bar: false,
        over: petHackles(e, 1, { moving: true, ...ELITE }) + petRakes(e, 1),
      }),
    ],
  });
};

{
  const darkFloors = halfFloor(TRAIN, 1200) + kitHalf(0) + kitHalf(PW / 2);
  const pale = halfFloor(WET_SAND, 1202, 0) + halfFloor(SNOW, 1203) + kitHalf(0) + kitHalf(PW / 2);
  const bright =
    halfFloor(HEAVENLY, 1204, 0) + halfFloor(STUDY, 1205) + kitHalf(0) + kitHalf(PW / 2);
  // the stack: a pet under all five calls, both furies and Run as One, running; a Ranger in Run as One
  // with the fang, the ridge and a tend landing; a Bleeding, Crippled pet under Symbiotic Bond being tended
  const sp = /** @type {Pt} */ ([70, 70]),
    sr = /** @type {Pt} */ ([186, 76]),
    cp = /** @type {Pt} */ ([120, 170]);
  const kinds = ["haste", "otyugh", "predatory", "protection", "symbiotic"];
  const stack = scene({
    ground: D.dustCue(cp, [-1, 0]),
    actors: [
      pet(sp, 1, {
        bar: false,
        under: bandOf(sp, PET_R),
        over:
          D.collar(sp, 1, kinds) +
          D.prints(sp, EAST, { moving: true, r: PET_R }) +
          petHackles(sp, 1, { moving: true, ...ELITE }) +
          petRakes(sp, 1),
      }),
      ranger(sr, east(sr), {
        bar: false,
        under: bandOf(sr),
        over:
          D.prints(sr, EAST, { moving: true }) +
          D.fang(sr, EAST) +
          D.hackles(sr, EAST, ELITE) +
          myTend(sr, EAST, 0.7),
      }),
      pet(cp, 1, {
        bar: false,
        over: D.collar(cp, 1, ["symbiotic"]) + D.dropCue(cp) + petTend(cp, 1, 0.7),
      }),
    ],
    air:
      ctext(sp[0], 112, "five calls, both furies", 8) +
      ctext(sr[0], 112, "the fang, the ridge, tended", 8) +
      ctext(cp[0], 212, "a bleeding, crippled pet under a call, tended", 8),
  });
  extraRow(
    rows.length,
    "The floors (the Training Ground; the Isle's wet sand and the Frozen's snow; the Heavenly's marble and the study floor) and the stack",
    [
      [
        darkFloors,
        "The study floor and the Training Ground (right), the darkest: the tawny bands and the ridge are bright on both and read first by their lit edges and the hand point; the dark outline under each keeps them off the pet's dull fur. The rouse's lit upper arc carries it on the dark floor, the dark half of its ring on the pale ones. The gold hairline is thin here and the tawny carries the elite's read.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Frozen's snow (right): the tawny holds by saturation and its dark outline, as boards M to O's did. The rouse is the one mark that lies on the floor and the only one at risk on snow: its dark outer ring is what reads there, and the flecks are outlined for the same reason. The tend and the ridge cross a body, not the floor, and keep their read.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the study floor again (right): every mark is darker than marble and reads by its body first, outline second. The gold hairline is the lowest-contrast line on cream and is never the only read: the band, the ridge and the arc it rides are tawny under it. The rouse's ring on marble reads by its dark outer stroke.",
        STUDY,
      ],
      [
        stack,
        "The stack: a pet running under all five calls, Rampage as One and Feral Aggression (collar at the neck, prints on the band, ridge on the spine, rakes at the rim: four places, no overlap); a Ranger running in Run as One with the fang, the ridge and a tend landing; a Bleeding, Crippled pet under Symbiotic Bond, tended (the cues, the collar, the band). Every mark inside its body's r+8 but the Ranger's ridge, up past it.",
        STUDY,
      ],
    ],
  );
}

{
  // reads apart: the Monk's heal and the Ritualist's mend against the tend; the Monk's rise against the
  // the rouse; board O's feed against the tend on the Ranger; the stills
  const HM = holyMendVocab(S),
    HP = holyPartyVocab(S),
    SM = spiritMendVocab(S);
  const a1 = /** @type {Pt} */ ([56, 72]),
    a2 = /** @type {Pt} */ ([176, 72]),
    a3 = /** @type {Pt} */ ([56, 170]),
    a4 = /** @type {Pt} */ ([176, 170]);
  const monkHeal = HM.heal(a1, 100, 0.8, prng(31));
  const heals = scene({
    actors: [
      {
        x: a1[0],
        y: a1[1],
        team: C.friend,
        bar: false,
        under: monkHeal.under,
        over: monkHeal.over,
      },
      ranger(a2, east(a2), { bar: false, over: myTend(a2, EAST, 0.8) }),
      { x: a3[0], y: a3[1], team: C.friend, bar: false, over: SM.mend(a3, 0.8, prng(32)) },
      pet(a4, -1, { bar: false, over: petTend(a4, -1, 0.8) }),
    ],
    air:
      ctext(a1[0], 118, "3A: the heal, falls", 8) +
      ctext(a2[0], 118, "P: the tend, goes across", 8) +
      ctext(a3[0], 214, "E: the mend, rises", 8) +
      ctext(a4[0], 214, "P: the tend on the pet", 8),
  });
  const r1 = /** @type {Pt} */ ([64, 150]),
    r2 = /** @type {Pt} */ ([180, 136]);
  const raises = scene({
    ground: HP.rise(r1, C.friend, 0.7, prng(33)),
    actors: [...rousing(r2, 1, 0.6)],
    air:
      ctext(r1[0], 204, "3C: the rise, a column", 8) +
      ctext(r2[0], 204, "P: the rouse, a flat ring", 8),
  });
  const b1 = /** @type {Pt} */ ([56, 72]),
    b2 = /** @type {Pt} */ ([176, 72]),
    b3 = /** @type {Pt} */ ([56, 170]),
    b4 = /** @type {Pt} */ ([176, 170]);
  const feeds = scene({
    actors: [
      ranger(b1, east(b1), { bar: false, over: D.feed(b1, 0.5) }),
      ranger(b2, east(b2), { bar: false, over: myTend(b2, EAST, 0.7) }),
      pet(b3, 1, { bar: false, over: D.collar(b3, 1, ["predatory"]) }),
      pet(b4, -1, { bar: false, over: petTend(b4, -1, 0.7) }),
    ],
    air:
      ctext(b1[0], 118, "O: the feed, climbs", 8) +
      ctext(b2[0], 118, "P: the tend, crosses", 8) +
      ctext(b3[0], 214, "O: the collar, worn", 8) +
      ctext(b4[0], 214, "P: the tend, a beat", 8),
  });
  const s1 = /** @type {Pt} */ ([50, 70]),
    s2 = /** @type {Pt} */ ([160, 70]),
    s3 = /** @type {Pt} */ ([66, 168]),
    s4 = /** @type {Pt} */ ([180, 168]);
  const stills = scene({
    actors: [
      ranger(s1, east(s1), { bar: false, over: myTend(s1, EAST, 1) }),
      pet(s2, -1, { bar: false, over: petTend(s2, -1, 1) }),
      ...rousing(s3, 1, 1, D, { bar: false }),
      pet(s4, 1, { bar: false, over: petHackles(s4, 1, ELITE) }),
    ],
    air:
      ctext(s1[0], 112, "the tend, held whole", 8) +
      ctext(s2[0], 112, "the tend on the pet", 8) +
      ctext(s3[0], 212, "the rouse at r+7, held", 8) +
      ctext(s4[0], 212, "the ridge, teeth up", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the holy and spirit heals, the Monk's rise, board O's feed; and the reduced-motion stills",
    [
      [
        heals,
        "Three heals, three directions. The Monk's (board 3A) pours from above and settles up the body in gold and white; the Ritualist's (board E) climbs from the ground in ash and the spirit core; the Ranger's TEND passes sideways across the body in tawny, a hand and its ticks. Direction first, palette second: at game zoom a band crossing a body is this family's and nothing else's.",
        STUDY,
      ],
      [
        raises,
        "Two raises. The Monk's rise (board 3C) stands a soft white column on the corpse and opens a bloom on the chest as the body appears; the Ranger's ROUSE is a flat tawny ring flung out at the feet with fur thrown off it, and nothing on the body. Tall and white against flat and tawny; the body standing up is the renderer's in both, and both leave the rest to it.",
        STUDY,
      ],
      [
        feeds,
        "The two tawny heals on the Ranger. Board O's FEED (Predatory Bond) is a drop climbing from the feet, 4 to 11 u, per pet hit, under the bond's skill id; this board's TEND is a hand crossing the chest, once per cast. A climb against a pass, a point against a band. On the pet, board O's collar is worn and across the neck; the tend is a beat along the spine. Neither family draws a thread between the two bodies.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: every beat is its end state, held for its length and gone. The tend is the whole band with the hand at its leading end and all its ticks, no travel; the rouse is the ring at r+7 with its flecks out, no fling; the ridge stands with its teeth up, no rise, no lean; the cast is the three ticks at 1.5 u from the hand. Nothing moves, nothing is lost: the read is the shape and its place.",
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
    "#5273 Ranger slice, board P: the care and the as One. The Ranger tends the beast, and the beast runs with the Ranger",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the pet ${f(PET_R * S)} px); row 0's zoom panel at 1 px/unit. Pet, bodies, bars, stance band, cues, floats, death pose: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `tawny ${POUNCE.tawny}, lit ${POUNCE.tawnyLit}, dark ${POUNCE.tawnyDark} · elite hairline ${POUNCE.elite} · the renderer's band ${STANCE} · not: the fur ${FUR}, L's paw ${SEASON.tawny}, steel ${STEEL.steel}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed whole: O's collar, prints, rakes, fang and feed for the reads apart; 3A's heal, 3C's rise and E's mend by name; the renderer's band, cues and floats under all`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, pet ${String(PET_R)} u · tend 2r+4 at chest or spine, 400 ms · cast at the hand, 5 u to 1.5 u · rouse r+1 to r+7, flat, 500 ms · hackles pet 0.25 r to 0.85 r back, Ranger ±0.55 r at 1.7 r up · rakes r+2.2 to r+6.8`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-companions-study", svg, W);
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
