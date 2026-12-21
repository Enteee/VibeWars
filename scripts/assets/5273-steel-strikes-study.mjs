// The Steel strikes study board: Ranger slice of #5273, board N, the
// strikes: Brutal Strike, Maiming Strike, Poisonous Bite, Bestial Mauling,
// Scavenger Strike, Ferocious Strike and Melandru's Assault, the seven Beast
// Mastery pet attacks that are not a Pounce or a Lunge. Board M's second
// half: the same delivery (the Ranger arms, which sends nothing; the pet
// lands, in its own message), so the arming is M's and is not drawn again.
// It stacks on board M's kit and adds the one idea the seven share: THE
// BEAST TEARS. One tear, no way in: a short ragged tawny rent already on
// the foe's near rim on the first frame, opening and closing in 300 ms,
// where M's spring arrives from above or from the side. Each rider is one
// bold thing at the tear, borrowed whole from boards A, B and H. It is
// drawn entirely at the foe and is neutral: both sides see the same. Row 0
// is the language, then a row of four per skill (the landing, the rider on
// its own field, the other read, then the edge), a row of the floors and
// the stack, and the reads-apart row with the reduced-motion stills. The
// shapes live in `steel-strike-vocab.mjs`;
// `node scripts/assets/5273-steel-strikes-study.mjs` writes
// docs/art/5273-steel-strikes-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12. Every one: type pet-attack,
// target companion, no activation, range AREA_EARSHOT (350), a petAttack
// block of weaponDamage 1, strikes 1, the Wolf's slashing:
//   brutal-strike      10e  5 s  +29; +29 more on a foe below half Health; no effects
//   maiming-strike     10e  5 s  +17; Crippled 12.6 s
//   poisonous-bite      5e  7 s  no bonus; Poison 17 s
//   bestial-mauling     5e 10 s  +17; a knocked-down foe: Dazed 8.8 s
//   scavenger-strike    5e 10 s  +22; a foe with a condition: the owner gains 12.6 Energy
//   ferocious-strike E  5e  8 s  +25; the owner gains 8.6 Energy and 1 strike of adrenaline
//   melandrus-assault  10e  5 s  +17; an enchanted foe: +29, and 29 to each adjacent foe
// The landing is one message from the pet, cause skill, the skillId, no
// skill-used, no area. The owner's Energy is an event on a body the strike
// never touched, and the adrenaline is never sent: neither is on the frame.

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
import { steelStrikeVocab } from "./steel-strike-vocab.mjs";
import { steelSweepVocab } from "./steel-sweep-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelStrikeVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelStrikeVocab(S);
const D1 = steelStrikeVocab(1); // game zoom
const W1 = steelSweepVocab(1); // the Warrior's fan, for the reads apart
const { BODY, STEEL, POUNCE, SEASON, VENOM, ARROW, TRAIN, SNOW, WET_SAND, HEAVENLY, PET_R } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_DIM = "#c9d1d9";
const DEAD = "#6e7681";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The pet's fur and dark, stack-beasts.ts BEAST. */
const FUR = "#8a7360";
const FUR_DARK = "#5a4a3e";

// ---- the bodies as the renderer draws them ---------------------------------------

/**
 * The pet as the renderer draws it, a stacked quadruped at drawn radius 10
 * (stack-beasts.ts, creature-shape.ts), in plan: legs, a long body, a tail,
 * a head forward, two team-coloured ears, holding nothing, standing (no
 * attack pose). @param {Pt} p the feet @param {number} fx +1 facing east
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
  const V = steelStrikeVocab(Z);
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

/** The renderer's swing arc of the pet's plain blow (cause weapon), team colour, at the pet. @param {Pt} p @param {Pt} t */
const swingArc = (p, t, team = C.friend, /** @type {Vocab} */ V = D) => {
  const a0 = Math.atan2(t[1] - p[1], t[0] - p[0]);
  const rr = V.u(PET_R + 9);
  const pts = Array.from({ length: 11 }, (_, i) => {
    const a = a0 - 0.75 + (1.5 * i) / 10;
    return `${f(p[0] + Math.cos(a) * rr)} ${f(p[1] - V.u(4) + Math.sin(a) * rr * 0.8)}`;
  });
  return `<path d="M ${pts.join(" L ")}" fill="none" stroke="${team}" stroke-width="${f(V.u(2.4))}" stroke-linecap="round" stroke-opacity="0.9"/>`;
};

/** The renderer's generic impact burst (body-impacts.ts), round and type-coloured, at the chest. @param {Pt} t */
const genericBurst = (t, fill = "#d2a8ff", /** @type {Vocab} */ V = D) => {
  const c = /** @type {Pt} */ ([t[0], t[1] - V.u(3)]);
  let s = disc(c[0], c[1], V.u(5.5), fill, 0.35) + disc(c[0], c[1], V.u(3), fill, 0.9);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p0 = V.add(c, [Math.cos(a), Math.sin(a)], V.u(4));
    const p1 = V.add(c, [Math.cos(a), Math.sin(a)], V.u(8));
    s += `<line x1="${f(p0[0])}" y1="${f(p0[1])}" x2="${f(p1[0])}" y2="${f(p1[1])}" stroke="${fill}" stroke-width="${f(V.u(1.4))}" stroke-linecap="round"/>`;
  }
  return s;
};

/** The renderer's poisoned cue: three green bubbles on the upper flanks (body-conditions.ts). @param {Pt} t */
const bubbleCue = (t, /** @type {Vocab} */ V = D) => {
  let s = "";
  for (const [a, r] of /** @type {Array<[number, number]>} */ ([
    [-Math.PI / 2 - 1, 1.6],
    [-Math.PI / 2 + 1, 1.3],
    [-Math.PI / 2 + 0.75, 1],
  ])) {
    const p = V.add(t, [Math.cos(a), Math.sin(a)], V.u(BODY + 1.5 - r));
    s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(V.u(r))}" fill="${VENOM.venom}" fill-opacity="0.8" stroke="${VENOM.venomDark}" stroke-width="${f(V.u(0.5))}"/>`;
  }
  return s;
};

// ---- positions ---------------------------------------------------------------------

/** The foe, the pet at melee on its west side, the Ranger far off. */
const FOE = /** @type {Pt} */ ([156, 132]);
const PET = /** @type {Pt} */ ([FOE[0] - 38 * S, FOE[1] + 6]);
const ME = /** @type {Pt} */ ([30, 52]);
/** The pet's side of the foe, read once from hits[0].at against casterFeet, the pet's feet. */
const sideFrom = (/** @type {Pt} */ t, /** @type {Pt} */ p, /** @type {Vocab} */ V = D) =>
  V.sideOf(t, p);
const W_SIDE = sideFrom(FOE, PET);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The landing: the pet at melee, the foe hit, the tear at `k`, with `more` art on the foe. */
const landing = (
  /** @type {{ k?: number, heavy?: boolean, low?: boolean, foe?: Partial<Actor>, over?: string, ground?: string, fl?: string, air?: string }} */ o = {},
) => {
  const fm = o.foe ?? {};
  const tear = D.tear(FOE, W_SIDE, o.k ?? 0.4, { heavy: o.heavy, low: o.low });
  return scene({
    ground: o.ground,
    actors: [pet(PET, 1), foe(FOE, { ...fm, over: (fm.over ?? "") + tear + (o.over ?? "") })],
    air: (o.fl === "" ? "" : float(FOE, o.fl ?? "-29")) + (o.air ?? ""),
  });
};

/** A miss or a block: no hit, nothing of ours. */
const nothing = (/** @type {string} */ what, /** @type {string} */ line2) =>
  scene({
    actors: [pet(PET, 1), foe(FOE)],
    air:
      float(FOE, what, FLOAT_DIM) +
      ctext(PW / 2, 196, "no hit with damage: nothing of ours", 8) +
      ctext(PW / 2, 210, line2, 8),
  });

// 0 The beast tears -------------------------------------------------------------------
{
  const D18 = steelStrikeVocab(1.8);
  const a = /** @type {Pt} */ ([62, 84]),
    b = /** @type {Pt} */ ([190, 84]),
    c = /** @type {Pt} */ ([126, 178]);
  const tears = scene({
    Z: 1.8,
    actors: [
      foe(a, { bar: false, over: D18.tear(a, -1, 0.4) }),
      foe(b, { bar: false, over: D18.tear(b, -1, 0.4, { heavy: true }) }),
      foe(c, { bar: false, down: true, over: D18.tear(c, -1, 0.4, { low: true }) }),
    ],
    air:
      ctext(a[0], a[1] + 46, "the tear: one rent, still", 8) +
      ctext(b[0], b[1] + 46, "Ferocious: heavier, gold", 8) +
      ctext(c[0] + 6, 214, "a lying foe: lower, shorter", 8),
  });
  const pw = /** @type {Pt} */ ([52, 70]),
    tw = /** @type {Pt} */ ([110, 64]),
    te = /** @type {Pt} */ ([140, 160]),
    pe = /** @type {Pt} */ ([198, 166]);
  const sides = scene({
    actors: [
      pet(pw, 1),
      foe(tw, { over: D.tear(tw, sideFrom(tw, pw), 0.4) }),
      pet(pe, -1),
      foe(te, { over: D.tear(te, sideFrom(te, pe), 0.4) }),
    ],
    air:
      ctext(PW / 2 + 10, 110, "pet west: the west rim", 8) +
      ctext(PW / 2 - 40, 206, "pet east: the mirror", 8),
  });
  const k1 = /** @type {Pt} */ ([62, 66]),
    k2 = /** @type {Pt} */ ([190, 66]),
    k3 = /** @type {Pt} */ ([52, 168]),
    k4 = /** @type {Pt} */ ([150, 172]),
    k5 = /** @type {Pt} */ ([212, 160]);
  const riders = scene({
    ground: D.hobble(k1, -1, 0.4),
    actors: [
      foe(k1, { bar: false, over: D.tear(k1, -1, 0.4) }),
      foe(k2, { bar: false, over: D.tear(k2, -1, 0.4) + D.venom(k2, -1, 0.6) }),
      foe(k3, {
        bar: false,
        down: true,
        over: D.tear(k3, -1, 0.4, { low: true }) + D.mauled(k3, -1, 0.4),
      }),
      foe(k4, { bar: false, over: D.tear(k4, -1, 0.4) }),
      foe(k5, { bar: false, over: D.spread(k5, k4, 0.4) }),
    ],
    air:
      ctext(k1[0], 108, "crippled: A's dust", 8) +
      ctext(k2[0], 108, "poison: H's venom", 8) +
      ctext(k3[0], 210, "dazed: B's stars", 8) +
      ctext((k4[0] + k5[0]) / 2, 210, "the spread: a small tear", 8),
  });
  const gx = [32, 94, 156, 218];
  const zoom = scene({
    Z: 1,
    ground: D1.hobble([gx[3], 50], -1, 0.4),
    actors: [
      foe([gx[0], 50], { bar: false, over: D1.tear([gx[0], 50], -1, 0.4) }),
      foe([gx[1], 50], { bar: false, over: D1.tear([gx[1], 50], -1, 0.4) }),
      foe([gx[2], 50], { bar: false, over: D1.tear([gx[2], 50], -1, 0.4, { heavy: true }) }),
      foe([gx[3], 50], { bar: false, over: D1.tear([gx[3], 50], -1, 0.4) }),
      foe([40, 146], {
        bar: false,
        over: D1.tear([40, 146], -1, 0.4) + D1.venom([40, 146], -1, 0.6),
      }),
      foe([108, 146], {
        bar: false,
        down: true,
        over: D1.tear([108, 146], -1, 0.4, { low: true }) + D1.mauled([108, 146], -1, 0.4),
      }),
      foe([178, 146], { bar: false, over: D1.tear([178, 146], -1, 0.4) }),
      foe([222, 140], { bar: false, over: D1.spread([222, 140], [178, 146], 0.4) }),
    ],
    air:
      ["Brutal", "Scavenger", "Ferocious", "Maiming"]
        .map((n, i) => ctext(gx[i], 80, n, 8))
        .join("") +
      ["Poisonous", "Mauling", "Melandru's"]
        .map((n, i) => ctext([40, 108, 196][i], 176, n, 8))
        .join("") +
      ctext(PW / 2, 206, "the seven at 1 px/u: one still rent each", 8),
  });
  rows.push({
    name: "The beast tears: one tear, no way in, drawn at the foe; the side, the riders, game zoom",
    beats: [tears, sides, riders, zoom],
    captions: [
      "One tear, no way in, ONE bold tawny silhouette: a short ragged rent, tawny lips round a dark split, two torn flaps flaring off each lip, upright and leaning a little toward the pet, on the foe's near rim at chest height. It opens, holds and closes in 300 ms; nothing travels. Ferocious Strike's is longer, broader and gold-rimmed. On a lying foe it lies lower and shorter.",
      "The near side, board M's, read once on the first frame from hits[0].at against casterFeet, x only: pet west, the west rim; pet east, the mirror. The tear does not travel, but it has a lean and a rim: the side keeps it off the foe's middle, where the cues sit, and says which side the blow came from. North or south fold to west or east; a pet gone counts as west.",
      "The riders, one bold thing each at the tear, each on its own field, each borrowed whole: applied crippled, board A's barb's three dust puffs behind the feet, no shaft; applied poison, board H's three venom drops out of the rent, no gold ring; applied dazed, board B's three stars from the rent to the head; each later hit with damage, a smaller tear on that foe's rim facing hits[0].",
      "Game zoom, 1 px/u: what the board promises. At range one read for the seven, shared with board M: the pet's skill landed, tawny on the near rim; strike against spring by the still upright rent against M's arch and flat wedge. Up close the rider: the dust, the drops, the stars, the spread, the gold rim. Brutal and Scavenger are not told apart at all, and need not be.",
    ],
  });
}

// 1 Brutal Strike ------------------------------------------------------------------------
{
  const low = landing({
    foe: { health: 0.3 },
    fl: "-58",
    air: ctext(PW / 2, 210, "below half: the same tear", 8),
  });
  const kill = scene({
    actors: [pet(PET, 1), foe(FOE, { dead: true, over: D.tear(FOE, W_SIDE, 0.4) })],
    air:
      float(FOE, "-58") + ctext(PW / 2, 206, "dead: the renderer's death pose, the tear on it", 8),
  });
  rows.push({
    name: "Brutal Strike: 10e, 5 s; +29, and +29 more on a foe below half Health; no effects. The tear alone",
    beats: [landing(), low, kill, nothing("miss", "the renderer's guard beat and float")],
    captions: [
      "The landing, 300 ms, on the pet's message (caster the pet, no skill-used) at hits[0], a hit with damage: the tear opens on the near rim in 90 ms, holds, and closes; the renderer's float. The signature replaces the generic burst and keeps nothing under it: no gold star, no swing arc (neither plays on a pet attack today). The arming is board M's: nothing sent, nothing drawn.",
      "On a foe below half Health the blow carries the bonus, folded into its one damage event: an amount. The foe's Health is not on the hit; the bar is the renderer's. So the same tear: no bigger rent for a bigger hit, no second mark for the threshold, and nothing reads the bar to choose a look.",
      "A kill: dead and death on the hit; the renderer's death pose and float, the tear plays its 300 ms on the body as it falls and is gone. No mark of ours for the death, and nothing at the Ranger, who is in no hit.",
      "A miss (Blind) or a block: attack-missed or attack-blocked and no hit, so nothing of ours plays; the renderer's guard beat and float carry it. An invulnerable foe takes no damage event either (invulnerable only): no hit, nothing of ours. A damage of 0 that the flat cuts left is still a hit: the tear plays.",
    ],
  });
}

// 2 Maiming Strike -----------------------------------------------------------------------
{
  const away = /** @type {Pt} */ ([1, 0]);
  const rider = landing({ ground: D.hobble(FOE, W_SIDE, 0.4), fl: "-17" });
  const handover = scene({
    ground: D.hobble(FOE, W_SIDE, 0.9) + D.dustCue(FOE, away),
    actors: [pet(PET, 1), foe(FOE)],
    air:
      ctext(PW / 2, 196, "the tear closed; the dust fading;", 8) +
      ctext(PW / 2, 210, "the renderer's Crippled dust on", 8),
  });
  const again = landing({
    ground: D.hobble(FOE, W_SIDE, 0.4) + D.dustCue(FOE, away),
    fl: "-17",
    air: ctext(PW / 2, 210, "Crippled already: applied all the same", 8),
  });
  rows.push({
    name: "Maiming Strike: 10e, 5 s; +17; Crippled 12.6 s. The tear; board A's barb's dust, no shaft, on applied crippled",
    beats: [rider, handover, again, nothing("invulnerable", "invulnerable: no damage, no applied")],
    captions: [
      "The landing with its rider: the tear on the near rim and, on applied including crippled (every landed hit carries it), board A's barb's three dust puffs at the feet behind the foe, away from the pet, 400 ms. No shaft, no barbs (no arrow flew), never board I's jaw. A plain applied: Crippled is no skill's own status, so never marked.",
      "The handover, board A's rule: after 400 ms the puffs are gone and the renderer's Crippled dust behind a moving body's feet is the whole read. The 12.6 s is an amount and drives nothing; the tear closed at 300 ms, before the puffs fade.",
      "A foe already Crippled by another's skill: the server still sends status-applied (a refused apply returns 0, not undefined, and the event goes out), so applied includes crippled and the dust plays again beside the renderer's. The rider keys on applied whatever the cause.",
      "An invulnerable foe: the blow sends invulnerable instead of damage and the condition is refused with invulnerable too: no hit, nothing of ours, the renderer's float. Board N has no case where the tear lands and a condition does not: both are refused together.",
    ],
  });
}

// 3 Poisonous Bite -----------------------------------------------------------------------
{
  const rider = landing({ over: D.venom(FOE, W_SIDE, 0.6), fl: "-12" });
  const handover = scene({
    actors: [pet(PET, 1), foe(FOE, { over: bubbleCue(FOE) + D.venom(FOE, W_SIDE, 0.95) })],
    air:
      ctext(PW / 2, 196, "the drops gone at 500 ms;", 8) +
      ctext(PW / 2, 210, "the renderer's bubbles on", 8),
  });
  const already = landing({
    foe: { over: bubbleCue(FOE) },
    over: D.venom(FOE, W_SIDE, 0.6),
    fl: "-12",
    air: ctext(PW / 2, 210, "Poisoned by H's arrow: the venom again", 8),
  });
  const l = /** @type {Pt} */ ([76, 100]),
    r = /** @type {Pt} */ ([196, 100]);
  const apart = scene({
    actors: [
      pet([r[0] - 52, r[1] + 6], 1, { bar: false }),
      foe(l, {
        bar: false,
        over: D.strike(l, [l[0] - 80, l[1]]) + D.burst(l, [l[0] - 80, l[1]], 0.6),
      }),
      foe(r, { bar: false, over: D.tear(r, -1, 0.4) + D.venom(r, -1, 0.6) }),
    ],
    air:
      ctext(l[0], 150, "H: arrow, star, gold ring", 8) +
      ctext(r[0] - 10, 150, "N: the rent, three drops", 8) +
      ctext(PW / 2, 190, "no fangs, no jaw, no gold", 8),
  });
  rows.push({
    name: "Poisonous Bite: 5e, 7 s; no bonus; Poison 17 s. The tear; board H's venom burst, no gold ring, on applied poison",
    beats: [rider, handover, already, apart],
    captions: [
      "The landing with its rider: the tear and, on applied including poison (every landed hit), board H's venom burst at the rent: a green bead in the split and three drops thrown out toward the pet's side, the middle one farthest, 500 ms, in the poisoned cue's green #b4d62c. The Bite is a tear like the others: no fangs, no jaw, no teeth.",
      "The handover: the drops fade by 500 ms and the renderer's poisoned bubbles on the upper flanks are the whole read for the 17 s, an amount that drives nothing. The drops are thrown sideways, off the flanks, so they never sit where the bubbles will be.",
      "A foe already Poisoned by board H's Poison Arrow: status-applied goes out again, so the venom plays again beside the bubbles. Two messages, two marks; never joined, and nothing asks how the foe came to be Poisoned.",
      "Against board H in its own board: Poison Arrow's burst is a gold attack star, a stuck shaft and a gold elite ring with four drops. Board N's is a tawny rent with three drops, no star, no shaft and no gold: the burst's ring was Poison Arrow's elite, and gold on board N is Ferocious Strike's alone.",
    ],
  });
}

// 4 Bestial Mauling ----------------------------------------------------------------------
{
  const dazed = landing({
    low: true,
    foe: { down: true },
    over: D.mauled(FOE, W_SIDE, 0.4),
    fl: "-17",
  });
  const first = scene({
    ground: D.knockRing(FOE, 0.45) + D.splash(FOE, W_SIDE, 0.5),
    actors: [pet(PET, 1), foe(FOE, { down: true, over: D.pounceArc(FOE, W_SIDE, 0.45) })],
    air: float(FOE, "-29") + ctext(PW / 2, 210, "message 1: M's pounce, knocked", 8),
  });
  const second = scene({
    actors: [
      pet(PET, 1),
      foe(FOE, {
        down: true,
        over: D.tear(FOE, W_SIDE, 0.4, { low: true }) + D.mauled(FOE, W_SIDE, 0.4),
      }),
    ],
    air: float(FOE, "-17") + ctext(PW / 2, 210, "message 2: N's tear, dazed", 8),
  });
  rows.push({
    name: "Bestial Mauling: 5e, 10 s; +17; a knocked-down foe is Dazed 8.8 s. The tear; board B's daze stars on applied dazed; after M's pounce",
    beats: [landing({ fl: "-17" }), dazed, first, second],
    captions: [
      "On a standing foe: damage alone, so the tear alone. Knocked down is not on the hit, and the bonus is an amount: nothing on the frame says the Mauling was wasted, and nothing should.",
      "On a lying foe: applied includes dazed. The tear lies lower and shorter, placed from the hit's tall read once on the first frame (a lying figure is shorter), under its bar, never re-timed to the pose. Board B's three daze stars are thrown from the rent up to the head, 400 ms, then the renderer's two Dazed sparks. No interrupted: the knockdown already cut the cast.",
      "Message 1, board M's: a knockdown pounce, its arc, its dust and the knock ring under the lying pose, 500 ms. The fall is the renderer's pose. Nothing in it waits for a Mauling.",
      "Message 2, board N's, when the pet's next blow lands with the Mauling: the low tear and the daze stars over the same lying body. M's ring is spent by then. Two messages, two marks, never joined: the daze keys on applied dazed alone, never on the knockdown that made it possible, M's or anyone's.",
    ],
  });
}

// 5 Scavenger Strike ---------------------------------------------------------------------
{
  const fed = landing({ foe: { over: D.dropCue(FOE) }, fl: "-22" });
  const pay = scene({
    actors: [
      ranger(ME, PET),
      pet(PET, 1),
      foe(FOE, { over: D.dropCue(FOE) + D.tear(FOE, W_SIDE, 0.4) }),
    ],
    air:
      float(FOE, "-22") +
      ctext(PW / 2, 196, "the Ranger: +13 Energy, not on", 8) +
      ctext(PW / 2, 210, "the frame: the Energy bar's", 8),
  });
  const proxy = landing({
    foe: { over: D.dropCue(FOE) + bubbleCue(FOE) },
    fl: "-22",
    air:
      ctext(PW / 2, 196, "firstCondition set after the blow:", 8) +
      ctext(PW / 2, 210, "no 'fed' look keys on it", 8),
  });
  const t1 = /** @type {Pt} */ ([82, 92]),
    t2 = /** @type {Pt} */ ([200, 92]);
  const twins = scene({
    actors: [
      pet([t1[0] - 50, t1[1] + 6], 1, { bar: false }),
      pet([t2[0] - 50, t2[1] + 6], 1, { bar: false }),
      foe(t1, { bar: false, over: D.tear(t1, -1, 0.4) }),
      foe(t2, { bar: false, over: D.tear(t2, -1, 0.4) }),
    ],
    air:
      ctext(t1[0] - 20, 150, "Brutal Strike", 9) +
      ctext(t2[0] - 20, 150, "Scavenger Strike", 9) +
      ctext(PW / 2, 184, "one look: only skillId differs", 8) +
      ctext(PW / 2, 200, "the icon and the bar say which", 8),
  });
  rows.push({
    name: "Scavenger Strike: 5e, 10 s; +22; on a foe with a condition the Ranger gains 12.6 Energy. The tear alone; the pay off the frame",
    beats: [fed, pay, proxy, twins],
    captions: [
      "The landing on a foe with a condition (Bleeding here, the renderer's drops): damage on the foe and nothing else of ours, so the tear alone. The condition the server tested is not on the frame and the bonus is an amount.",
      "The Ranger's pay is off the frame: the energy-gain goes to the owner, a body the strike never touched, and the client counts another body's gain only on a body already hit, never making a hit of it. Cut, named: the Ranger's Energy bar is the renderer's, and any art there would sit up to 350 away, the thread board M cut. Never paired with the bar rising.",
      "No proxy: hits[0].firstCondition and enchantments are read from the snapshot once, after the blow, and are not the condition the server tested. No 'fed' look keys on firstCondition being set; what matters, the Energy, is not on the frame at all.",
      "The twins: on the frame Scavenger Strike is Brutal Strike's, one hit with damage and nothing else, so one look, as board M's Bestial and Savage Pounce; only skillId tells them apart, and the board spends no difference on it. The icon and the owner's bar say which.",
    ],
  });
}

// 6 Ferocious Strike ---------------------------------------------------------------------
{
  const l = /** @type {Pt} */ ([90, 92]),
    r = /** @type {Pt} */ ([206, 92]);
  const side = scene({
    actors: [
      pet([l[0] - 50, l[1] + 6], 1, { bar: false }),
      pet([r[0] - 50, r[1] + 6], 1, { bar: false }),
      foe(l, { bar: false, over: D.tear(l, -1, 0.4) }),
      foe(r, { bar: false, over: D.tear(r, -1, 0.4, { heavy: true }) }),
    ],
    air:
      ctext(l[0] - 18, 140, "the other six", 9) +
      ctext(r[0] - 22, 140, "Ferocious (elite)", 9) +
      ctext(PW / 2, 184, "no elite sigil: no skill-used", 8) +
      ctext(PW / 2, 200, "the gold rim is the only elite read", 8),
  });
  const pay = scene({
    actors: [
      ranger(ME, PET),
      pet(PET, 1),
      foe(FOE, { over: D.tear(FOE, W_SIDE, 0.4, { heavy: true }) }),
    ],
    air:
      float(FOE, "-25") +
      ctext(PW / 2, 196, "the Ranger: +8.6 Energy off the frame;", 8) +
      ctext(PW / 2, 210, "the adrenaline never sent", 8),
  });
  rows.push({
    name: "Ferocious Strike (elite): 5e, 8 s; +25; the Ranger gains 8.6 Energy and 1 strike of adrenaline. The heavy tear, gold-rimmed",
    beats: [
      landing({ heavy: true, fl: "-25" }),
      side,
      pay,
      nothing("block", "a block: neither gain, nothing of ours"),
    ],
    captions: [
      "The landing: the tear alone, heavier, a sixth longer and a third broader with longer flaps, gold-rimmed, 300 ms: damage on the foe and nothing else of ours. The bonus never drives the look.",
      "Beside a plain tear: the same silhouette, broader, under gold. No elite sigil plays: eliteCastsIn reads only skill-used, which a pet attack never sends, so the gold rim on its own mark is the elite's only read, and stays so. Gold is board N's only on this one mark.",
      "The Ranger's pay: the owner's Energy is an energy-gain on a body the strike never touched, off the frame as Scavenger's is; the adrenaline-gained event is never sent at all. Cut, named: showing it would need a client card for the Energy and a wire field for the adrenaline, which a study never adds.",
      "A block or a miss: attack-blocked or attack-missed, no hit, and the server gives neither gain: nothing of ours, the renderer's guard beat. A Ferocious Strike that lands always pays the Ranger, so the pay could only ever repeat the tear: a second reason it is not drawn.",
    ],
  });
}

// 7 Melandru's Assault -------------------------------------------------------------------
{
  const n1 = /** @type {Pt} */ ([FOE[0] + 50, FOE[1] - 26]),
    n2 = /** @type {Pt} */ ([FOE[0] + 44, FOE[1] + 40]);
  const plain = scene({
    actors: [pet(PET, 1), foe(FOE, { over: D.tear(FOE, W_SIDE, 0.4) }), foe(n1, { bar: false })],
    air: float(FOE, "-17") + ctext(PW / 2 - 30, 210, "not enchanted: no splash", 8),
  });
  const splashed = scene({
    actors: [
      pet(PET, 1),
      foe(FOE, { under: D.enchantRing(FOE), over: D.tear(FOE, W_SIDE, 0.4) }),
      foe(n1, { bar: false, over: D.spread(n1, FOE, 0.4) }),
      foe(n2, { bar: false, over: D.spread(n2, FOE, 0.4) }),
    ],
    air:
      float(FOE, "-46") +
      float(n1, "-29", FLOAT_HARM, S, -8) +
      ctext(70, 210, "enchanted: a spread each", 8),
  });
  const c0 = /** @type {Pt} */ ([112, 112]);
  const knot = [
    /** @type {Pt} */ ([c0[0] + 50, c0[1] - 20]),
    /** @type {Pt} */ ([c0[0] + 46, c0[1] + 38]),
    /** @type {Pt} */ ([c0[0] - 8, c0[1] + 54]),
  ];
  const knotScene = scene({
    actors: [
      pet([c0[0] - 52, c0[1] + 2], 1, { bar: false }),
      foe(c0, { bar: false, under: D.enchantRing(c0), over: D.tear(c0, -1, 0.4) }),
      ...knot.map((t) => foe(t, { bar: false, over: D.spread(t, c0, 0.4) })),
    ],
    air: ctext(PW / 2, 210, "a knot of three: three small tears", 8),
  });
  const wc = /** @type {Pt} */ ([30, 70]),
    wf = /** @type {Array<Pt>} */ ([
      [70, 50],
      [80, 82],
    ]);
  const mf = /** @type {Pt} */ ([150, 150]),
    mn = /** @type {Pt} */ ([196, 136]);
  const apart = scene({
    Z: 1,
    actors: [
      foe(wf[0], { bar: false }),
      foe(wf[1], { bar: false }),
      pet([mf[0] - 38, mf[1] + 4], 1, { bar: false }),
      foe(mf, { bar: false, over: D1.tear(mf, -1, 0.4) }),
      foe(mn, { bar: false, over: D1.spread(mn, mf, 0.4) }),
    ],
    air:
      W1.fan(wc, wf) +
      ctext(180, 60, "a Warrior's fan: one swing", 8) +
      ctext(180, 72, "across the bodies, steel", 8) +
      ctext(PW / 2, 196, "the spread: a tear on each, nothing", 8) +
      ctext(PW / 2, 208, "between them, tawny", 8),
  });
  rows.push({
    name: "Melandru's Assault: 10e, 5 s; +17; an enchanted foe takes +29 and splashes 29 on each adjacent foe. The tear; the spread on each later hit",
    beats: [plain, splashed, knotScene, apart],
    captions: [
      "On a foe wearing no enchantment, or with nobody adjacent: the frame is the foe's hit alone, so the tear alone. The enchantment is not on the frame (the snapshot's enchantments are read after the blow, a proxy no look keys on), and the +29 is folded into the one blow: an amount.",
      "On an enchanted foe, each foe adjacent to it takes a splash: one more hit with damage per foe, after hits[0], nearest first, the foe itself excluded. Each gets the spread, a tear at three fifths on its rim facing hits[0], its side read once from its own at against hits[0].at. No thread, no ring: each mark inside its own body's r+8.",
      "A knot of three: three small tears, each on its own body, each closing in 300 ms; at most the foes inside 40 u of the first, so a handful at the very worst. It stays readable: the big tear is on hits[0], the small ones face it, and nothing is drawn in the gaps for the bodies to crowd.",
      "Against the Warrior's cleaves and sweeps, 1 px/u: Triple Chop's fan is one steel swing opened across the bodies from the Warrior's shoulder. The spread is tawny, a tear on each body and nothing between them: no arc, no carry, no thread back to the first foe.",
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
  "the landing (the pet's hit with damage)",
  "the rider, on its own field",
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

/** The kit on half a floor, from `x0`: the tear, the heavy tear, the hobble, the venom, the daze and the spread. */
const kitHalf = (/** @type {number} */ x0) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const a = at(34, 40),
    b = at(92, 40),
    c = at(34, 110),
    d = at(92, 110),
    e = at(34, 180),
    g = at(92, 180);
  return scene({
    ground: D.hobble(c, -1, 0.4),
    actors: [
      foe(a, { bar: false, over: D.tear(a, -1, 0.4) }),
      foe(b, { bar: false, over: D.tear(b, -1, 0.4, { heavy: true }) }),
      foe(c, { bar: false, over: D.tear(c, -1, 0.4) }),
      foe(d, { bar: false, over: D.tear(d, -1, 0.4) + D.venom(d, -1, 0.6) }),
      foe(e, {
        bar: false,
        down: true,
        over: D.tear(e, -1, 0.4, { low: true }) + D.mauled(e, -1, 0.4),
      }),
      foe(g, { bar: false, over: D.spread(g, [g[0] - 60, g[1]], 0.4) }),
    ],
  });
};

{
  const darkFloors = halfFloor(TRAIN, 1200) + kitHalf(0) + kitHalf(PW / 2);
  const pale = halfFloor(WET_SAND, 1202, 0) + halfFloor(SNOW, 1203) + kitHalf(0) + kitHalf(PW / 2);
  const bright =
    halfFloor(HEAVENLY, 1204, 0) + halfFloor(STUDY, 1205) + kitHalf(0) + kitHalf(PW / 2);
  // the stack: Maiming on a lying, Crippled, Bleeding foe; a Bite on a Poisoned one; Melandru's into a knot
  const m = /** @type {Pt} */ ([64, 46]),
    bt = /** @type {Pt} */ ([190, 46]),
    k0 = /** @type {Pt} */ ([70, 160]),
    kn = [
      /** @type {Pt} */ ([124, 140]),
      /** @type {Pt} */ ([122, 194]),
      /** @type {Pt} */ ([178, 170]),
    ];
  const stack = scene({
    ground: D.hobble(m, -1, 0.4) + D.dustCue(m, [1, 0]) + D.rake(kn[2], 0.5),
    actors: [
      foe(m, {
        bar: false,
        down: true,
        over: D.dropCue(m) + D.tear(m, -1, 0.4, { low: true }),
      }),
      foe(bt, { bar: false, over: bubbleCue(bt) + D.tear(bt, -1, 0.4) + D.venom(bt, -1, 0.6) }),
      foe(k0, { bar: false, under: D.enchantRing(k0), over: D.tear(k0, -1, 0.4) }),
      ...kn.map((t) => foe(t, { bar: false, over: D.spread(t, k0, 0.4) })),
    ],
    air:
      ctext(m[0] + 4, 88, "Maiming: lying, bleeding", 8) +
      ctext(bt[0], 88, "a Bite on H's poison", 8) +
      ctext(206, 126, "a knot;", 8) +
      ctext(206, 138, "L's rakes", 8),
  });
  extraRow(
    rows.length,
    "The floors (the Training Ground; the Isle's wet sand and the Frozen's snow; the Heavenly's marble and the study floor) and the stack",
    [
      [
        darkFloors,
        "The study floor and the Training Ground (right), the darkest: the tawny lips are bright on both, the dark split and outline a second edge, the lit flaps the brightest thing in the mark. The dust is the renderer's dust colour and reads by value; the drops by their dark edge. The pet's fur is the renderer's dull brown: the tear is clearly not the pet repainted.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Frozen's snow (right): the hobble's dust loses value against pale ground, as board A's did; the tear holds by its dark split and outline and its saturation, and the venom by its dark edge. The daze stars are pale on snow and hold by their iron rims.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the study floor again (right): the tear is darker than marble and reads on its split first; the gold rim on Ferocious Strike is thin on cream and the broader rent carries the elite read there. The spread is small and holds by the same split.",
        STUDY,
      ],
      [
        stack,
        "The stack. Top left: a Maiming Strike on a foe already Crippled, Bleeding and lying from another's skill: the low tear and the dust again, over the renderer's pose, drops and dust. Top right: a Bite on a foe H's arrow Poisoned: the venom again beside the bubbles. Below: Melandru's into a knot, one foe on L's rakes: the rakes stay on the ground, the small tear in the air.",
        STUDY,
      ],
    ],
  );
}

{
  // 1 px/u: the seven against each other, board M's spring, the pet's plain blow, the generic burst
  const x4 = [32, 94, 156, 218];
  const plainP = /** @type {Pt} */ ([150, 172]),
    plainT = /** @type {Pt} */ ([190, 168]);
  const apart1 = scene({
    Z: 1,
    ground: D1.splash([x4[0], 46], -1, 0.55),
    actors: [
      foe([x4[0], 46], { bar: false, over: D1.pounceArc([x4[0], 46], -1, 0.4) }),
      foe([x4[1], 46], { bar: false, over: D1.lunge([x4[1], 46], -1, 0.4) }),
      foe([x4[2], 46], { bar: false, over: D1.tear([x4[2], 46], -1, 0.4) }),
      foe([x4[3], 46], { bar: false, over: D1.tear([x4[3], 46], -1, 0.4, { heavy: true }) }),
      foe([40, 118], {
        bar: false,
        over: D1.tear([40, 118], -1, 0.4) + D1.venom([40, 118], -1, 0.6),
      }),
      foe([110, 118], { bar: false, over: genericBurst([110, 118], "#d2a8ff", D1) }),
      foe([190, 118], {
        bar: false,
        over: D1.star(D1.chest([190, 118], [160, 118]), D1.u(4.5), STEEL.gold, 0.9),
      }),
      pet(plainP, 1, { bar: false }),
      foe(plainT, { bar: false }),
    ],
    air:
      swingArc(plainP, plainT, C.friend, D1) +
      ctext(63, 78, "M: arc; wedge", 8) +
      ctext(187, 78, "N: the rent; heavy", 8) +
      ctext(40, 148, "N: venom", 8) +
      ctext(110, 148, "generic burst", 8) +
      ctext(190, 148, "an attack's star", 8) +
      ctext(110, 212, "the pet's plain blow: team arc", 8),
  });
  // board L's beast's marks, K's and I's jaws, against board N's tear
  const y1 = 50,
    y2 = 150;
  const xs = [44, 124, 204];
  const lp = /** @type {Pt} */ ([xs[0], y1]);
  const apart2 = scene({
    Z: 1,
    ground:
      D1.feed([lp[0], lp[1] - 4], 0.4) +
      D1.rake([xs[1], y1], 0.5) +
      D1.cull([xs[2], y1], 0.45) +
      D1.famineBite([xs[0], y2], 0.3),
    actors: [
      pet(lp, 1, { bar: false }),
      foe([xs[1], y1], { bar: false }),
      foe([xs[2], y1], { bar: false }),
      foe([xs[0], y2], { bar: false }),
      foe([xs[1], y2], { bar: false, over: D1.jaw([xs[1], y2]) }),
      foe([xs[2], y2], { bar: false, over: D1.tear([xs[2], y2], -1, 0.4) }),
    ],
    air:
      ["L's paw", "L's rakes", "L's bones"].map((n, i) => ctext(xs[i], y1 + 32, n, 8)).join("") +
      ["K's jaws", "I's trap jaw", "N's tear"].map((n, i) => ctext(xs[i], y2 + 34, n, 8)).join(""),
  });
  // the Warrior, board A's barb, board B's daze, a minion's feed, against N's riders
  const rnd = prng(77);
  const wT = /** @type {Pt} */ ([44, 50]),
    aT = /** @type {Pt} */ ([124, 50]),
    bT = /** @type {Pt} */ ([204, 50]);
  const mT = /** @type {Pt} */ ([44, 150]),
    nT = /** @type {Pt} */ ([124, 150]),
    dT = /** @type {Pt} */ ([204, 150]);
  const mm = /** @type {Pt} */ ([mT[0] + 30, mT[1] + 26]);
  const apart3 = scene({
    Z: 1,
    ground: D1.dustPuff(aT, [aT[0] - 60, aT[1]], rnd) + D1.hobble(nT, -1, 0.4),
    actors: [
      foe(wT, {
        bar: false,
        over:
          D1.edge([wT[0] - 30, wT[1]], wT) +
          D1.star(D1.chest(wT, [wT[0] - 30, wT[1]]), D1.u(4.5), STEEL.gold, 0.9),
      }),
      foe(aT, { bar: false, over: D1.strike(aT, [aT[0] - 60, aT[1]], { low: true, barbs: true }) }),
      foe(bT, {
        bar: false,
        over: D1.pin(bT, [bT[0] - 60, bT[1]]) + D1.daze(bT, [bT[0] - 60, bT[1]]),
      }),
      foe(mT, {
        bar: false,
        over: `<path d="M ${f(mT[0] + 6)} ${f(mT[1])} Q ${f(mT[0] + 24)} ${f(mT[1] - 6)} ${f(mm[0])} ${f(mm[1] - 8)}" fill="none" stroke="#6e1423" stroke-width="2.6" stroke-linecap="round"/>${disc(mT[0] + 6, mT[1], 2.4, "#8a1c2c", 1)}`,
      }),
      foe(nT, { bar: false, over: D1.tear(nT, -1, 0.4) }),
      foe(dT, {
        bar: false,
        down: true,
        over: D1.tear(dT, -1, 0.4, { low: true }) + D1.mauled(dT, -1, 0.4),
      }),
    ],
    air:
      ["slash and star", "A's barb", "B's pin, daze"]
        .map((n, i) => ctext([44, 124, 204][i], 84, n, 8))
        .join("") +
      ["minion feed", "N: rent, dust", "N: rent, daze"]
        .map((n, i) => ctext([44, 124, 204][i], 186, n, 8))
        .join(""),
  });
  const st = [
    /** @type {Pt} */ ([62, 60]),
    /** @type {Pt} */ ([190, 60]),
    /** @type {Pt} */ ([62, 162]),
    /** @type {Pt} */ ([190, 162]),
  ];
  const stills = scene({
    ground: D.hobble(st[0], -1, 0.4),
    actors: [
      foe(st[0], { bar: false, over: D.tear(st[0], -1, 0.4) }),
      foe(st[1], {
        bar: false,
        over: D.tear(st[1], -1, 0.4, { heavy: true }) + D.venom(st[1], -1, 0.6),
      }),
      foe(st[2], {
        bar: false,
        down: true,
        over: D.tear(st[2], -1, 0.4, { low: true }) + D.mauled(st[2], -1, 0.4),
      }),
      foe([st[3][0] - 26, st[3][1]], {
        bar: false,
        over: D.tear([st[3][0] - 26, st[3][1]], -1, 0.4),
      }),
      foe([st[3][0] + 30, st[3][1] - 10], {
        bar: false,
        over: D.spread([st[3][0] + 30, st[3][1] - 10], [st[3][0] - 26, st[3][1]], 0.4),
      }),
    ],
    air:
      ctext(st[0][0], 102, "the tear, the dust", 8) +
      ctext(st[1][0], 102, "heavy; the venom", 8) +
      ctext(st[2][0], 206, "low, the stars", 8) +
      ctext(st[3][0], 206, "the spread", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart at 1 px/unit: board M's spring, the burst, the star, the plain blow; L's marks, the jaws; the Warrior, A, B, a minion; reduced motion",
    [
      [
        apart1,
        "Strike against spring by silhouette before colour: M's pounce is a tall arc onto the rim with dust under it, M's lunge a flat wedge driven in sideways; N's tear is a still upright rent on the rim, no arc, no wedge, no dust. The generic burst it replaces is round and type-coloured; an attack's star gold; the pet's plain blow the renderer's team arc at the pet. The tear is none of them.",
        STUDY,
      ],
      [
        apart2,
        "Board L's beast's marks lie on the ground: the paw at the attacker's lower rim, three red rakes, two crossed bones; the tear stands in the air on the rim, one rent, never three, never clawed. K's Famine is two grey jaws at the feet, I's trap jaw two steel jaws on the legs: board N has no jaws and no teeth, the Bite included.",
        STUDY,
      ],
      [
        apart3,
        "The Warrior's slash is a steel arc with the gold star. In their own boards: A's barb is a low strike with its shaft, barbs and star before the dust; B's daze leaves a pin with its shaft. Board N keeps only the dust and the stars, beside a tawny rent. A minion's feed is a maroon thread from the wound; the Dark bite a hex mark: neither tawny, neither a rent.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: each landing one held frame. The tear open on the near rim, the rider beside it: the dust behind the feet; the heavy gold-rimmed rent with its three drops; the low tear on a lying foe with the stars up to the head; the big tear and the small one facing it. Nothing travels, nothing opens or closes, nothing pulses.",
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
    "#5273 Ranger slice, board N: the strikes. The beast tears: one tear, no way in, drawn at the foe",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the pet ${f(PET_R * S)} px); rows 0 and 9 at 1 px/unit. Pet, bodies, bars, lying and death poses, cues, floats, guard beats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `tawny ${POUNCE.tawny}, lit ${POUNCE.tawnyLit}, dark ${POUNCE.tawnyDark} · elite rim ${POUNCE.elite} · venom ${VENOM.venom}, dark ${VENOM.venomDark} · dust ${ARROW.dust} · daze ${STEEL.dazed} · not: the pet's fur ${FUR}, L's paw ${SEASON.tawny}, the attack star ${STEEL.gold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `cues: harm float ${FLOAT_HARM}; borrowed whole: board A's barb's dust (no shaft), board H's venom burst (no gold ring), board B's daze stars (from the rent); board M's spring for the reads apart`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, pet ${String(PET_R)} u · tear 22 u long, r-4 on the near rim at chest height, top 13 u up, 300 ms, inside r+8 · spread at 0.62 · hobble 400 ms, venom 500 ms, daze 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-strikes-study", svg, W);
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
