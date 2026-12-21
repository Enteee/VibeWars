// The Steel pounces study board: Ranger slice of #5273, board M, the
// pounces: Pounce, Bestial Pounce, Savage Pounce, Predator's Pounce, Feral
// Lunge, Disrupting Lunge and Enraged Lunge, the seven Beast Mastery pet
// attacks named a Pounce or a Lunge. The first Ranger board whose art is
// made by a body that is not the Ranger: the Ranger arms the attack, which
// sends nothing, and the pet lands it, in its own message. It stacks on
// board L's kit and adds the one idea the seven share: THE BEAST SPRINGS.
// One spring, two ways in: a Pounce comes down from above in a short arched
// swoosh onto the foe's near rim, ending in a flat dust splash; a Lunge
// drives in low and straight, a long flat wedge into the near rim at belly
// height. Each rider is one bold thing at the landing. It is drawn entirely
// at the foe and is neutral: both sides see the same. Row 0 is the
// language, then a row of four per skill (the arming, the landing, the
// rider on its own field, then the other read), a row of the floors and the
// stack, and the reads-apart row with the reduced-motion stills. The shapes
// live in `steel-pounce-vocab.mjs`;
// `node scripts/assets/5273-steel-pounces-study.mjs` writes
// docs/art/5273-steel-pounces-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12. Every one: type pet-attack,
// target companion, 5 Energy, no activation, range AREA_EARSHOT (350), a
// petAttack block of weaponDamage 1, strikes 1, the Wolf's slashing; the
// pet's armedAttack lasts PET_ATTACK_SECONDS (10 s):
//   pounce              10 s  +17; target-moving: knockdown
//   bestial-pounce      10 s  +17; target-casting a spell: knockdown
//   savage-pounce       10 s  +17; target-casting a spell: knockdown (Bestial's twin)
//   predators-pounce     5 s  +29; heal 41 on the caster (the pet)
//   feral-lunge         10 s  +29; target-attacking: bleeding 21 s
//   disrupting-lunge    10 s  +9.8; interrupt a skill, disable it 20 s
//   enraged-lunge     E  5 s  +19 per recharging Beast Mastery skill, at most 60; no effects
// The arming sends nothing; the landing is one message from the pet, cause
// skill, the pet attack's skillId, no skill-used, no area.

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
import { steelPounceVocab } from "./steel-pounce-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelPounceVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelPounceVocab(S);
const D1 = steelPounceVocab(1); // game zoom
const { BODY, STEEL, POUNCE, SEASON, TRAIN, SNOW, WET_SAND, HEAVENLY, PET_R } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#8be28b";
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
 * attack pose, no leap). @param {Pt} p the feet @param {number} fx +1 facing east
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
 *   bar?: boolean, cast?: number, health?: number, down?: boolean, dead?: boolean,
 *   pet?: number, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: under-body marks,
 * the body (the pet, the renderer's lying pose, its death pose, or a
 * player), over-body marks, then the bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelPounceVocab(Z);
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
/** An ally at `t`. @param {Pt} t */
const ally = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.friend, health: 0.6, ...more });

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

// ---- positions ---------------------------------------------------------------------

/** The foe, the pet at melee on its west side, the Ranger far off. */
const FOE = /** @type {Pt} */ ([156, 132]);
const PET = /** @type {Pt} */ ([FOE[0] - 38 * S, FOE[1] + 6]);
const PET_E = /** @type {Pt} */ ([FOE[0] - 18 + 38 * S, FOE[1] + 6]);
const FOE_W = /** @type {Pt} */ ([FOE[0] - 18, FOE[1]]);
const ME = /** @type {Pt} */ ([34, 60]);
/** The pet's side of the foe, read once from hits[0].at against casterFeet, the pet's feet. */
const sideFrom = (/** @type {Pt} */ t, /** @type {Pt} */ p, /** @type {Vocab} */ V = D) =>
  V.sideOf(t, p);
const W_SIDE = sideFrom(FOE, PET);
const E_SIDE = sideFrom(FOE_W, PET_E);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The arming: the Ranger presses, the pet runs on beside the foe; nothing on any message, nothing drawn. */
const arming = () =>
  scene({
    actors: [ranger(ME, PET), pet(PET, 1), foe(FOE)],
    air:
      ctext(176, 34, "the press: nothing sent", 8) +
      ctext(PET[0] + 30, PET[1] + 40, "armedAttack: a snapshot field only", 8),
  });
const ARM_CAP = (/** @type {string} */ what) =>
  `The arming, ${what}: the Ranger pays and the recharge starts; no cast, no cast bar, a log entry with no events, left off the wire. The pet's armedAttack is a snapshot field for 10 s, read only by the party window's icon; the arena never receives it. Nothing drawn, cut: a readied look would tell the foe too.`;

/** The landing: the pet at melee, the foe hit, the spring at `k`. */
const landing = (
  /** @type {"pounce" | "lunge" | "heavy"} */ kind,
  k = 0.4,
  /** @type {Partial<Actor>} */ foeMore = {},
  /** @type {string} */ fl = "-29",
) => {
  const ground = kind === "pounce" ? D.splash(FOE, W_SIDE, k + 0.15) : "";
  const over =
    kind === "pounce" ? D.pounceArc(FOE, W_SIDE, k) : D.lunge(FOE, W_SIDE, k, kind === "heavy");
  return scene({
    ground,
    actors: [pet(PET, 1), foe(FOE, { ...foeMore, over: (foeMore.over ?? "") + over })],
    air: fl ? float(FOE, fl) : "",
  });
};

// 0 The beast springs -------------------------------------------------------------------
{
  const D18 = steelPounceVocab(1.8);
  const a = /** @type {Pt} */ ([62, 84]),
    b = /** @type {Pt} */ ([190, 84]),
    c = /** @type {Pt} */ ([126, 176]);
  const springs = scene({
    Z: 1.8,
    ground: D18.splash(a, -1, 0.5),
    actors: [
      foe(a, { bar: false, over: D18.pounceArc(a, -1, 0.4) }),
      foe(b, { bar: false, over: D18.lunge(b, -1, 0.4) }),
      foe(c, { bar: false, over: D18.lunge(c, -1, 0.4, true) }),
    ],
    air:
      ctext(a[0], a[1] + 46, "the pounce: arc, then dust", 8) +
      ctext(b[0], b[1] + 46, "the lunge: one flat wedge", 8) +
      ctext(c[0] + 6, 214, "Enraged: heavier, gold rim", 8),
  });
  const pw = /** @type {Pt} */ ([52, 70]),
    tw = /** @type {Pt} */ ([110, 64]),
    te = /** @type {Pt} */ ([140, 160]),
    pe = /** @type {Pt} */ ([198, 166]);
  const sides = scene({
    ground: D.splash(tw, sideFrom(tw, pw), 0.55),
    actors: [
      pet(pw, 1),
      foe(tw, { over: D.pounceArc(tw, sideFrom(tw, pw), 0.4) }),
      pet(pe, -1),
      foe(te, { over: D.lunge(te, sideFrom(te, pe), 0.4) }),
    ],
    air:
      ctext(PW / 2 - 20, 110, "pet west: from the west", 8) +
      ctext(PW / 2 - 30, 206, "pet east: the mirror", 8),
  });
  const k1 = /** @type {Pt} */ ([62, 70]),
    k2 = /** @type {Pt} */ ([192, 70]),
    k3p = /** @type {Pt} */ ([44, 176]),
    k4 = /** @type {Pt} */ ([190, 170]);
  const riders = scene({
    ground: D.knockRing(k1, 0.45),
    actors: [
      foe(k1, { down: true, bar: false }),
      foe(k2, { bar: false, over: D.bleed(k2, 1) + D.lunge(k2, -1, 0.4) }),
      pet(k3p, 1, { bar: false, over: D.lick(k3p, 1, 0.35) }),
      foe(k4, {
        bar: false,
        over: D.lunge(k4, -1, 0.4) + D.pin(k4, [120, 176], { noShaft: true, noStar: true }),
      }),
    ],
    air:
      ctext(k1[0], 112, "knocked: the ring", 8) +
      ctext(k2[0], 112, "bleeding: I's bleed", 8) +
      ctext(k3p[0] + 10, 212, "healed: the lick", 8) +
      ctext(k4[0], 212, "interrupted: B's pin", 8),
  });
  const gx = [32, 94, 156, 218];
  const zoom = scene({
    Z: 1,
    ground:
      D1.knockRing([gx[0], 52], 0.45) +
      D1.splash([gx[1], 52], -1, 0.55) +
      D1.splash([gx[2], 52], -1, 0.55) +
      D1.splash([gx[3], 52], -1, 0.55),
    actors: [
      foe([gx[0], 52], { down: true, bar: false, over: D1.pounceArc([gx[0], 52], -1, 0.4) }),
      foe([gx[1], 52], { bar: false, over: D1.pounceArc([gx[1], 52], -1, 0.4) }),
      foe([gx[2], 52], { bar: false, over: D1.pounceArc([gx[2], 52], -1, 0.4) }),
      foe([gx[3], 52], { bar: false, over: D1.pounceArc([gx[3], 52], -1, 0.4) }),
      pet([gx[3] - 34, 152], 1, { bar: false, over: D1.lick([gx[3] - 34, 152], 1, 0.35) }),
      foe([48, 150], { bar: false, over: D1.bleed([48, 150], 1) + D1.lunge([48, 150], -1, 0.4) }),
      foe([118, 150], {
        bar: false,
        over:
          D1.lunge([118, 150], -1, 0.4) +
          D1.pin([118, 150], [90, 156], { noShaft: true, noStar: true }),
      }),
      foe([222, 150], { bar: false, over: D1.lunge([222, 150], -1, 0.4, true) }),
    ],
    air:
      ["knocked", "Bestial", "Savage", "Predator's"]
        .map((n, i) => ctext(gx[i], 84, n, 8))
        .join("") +
      ["Feral", "Disrupting", "its pet: lick", "Enraged"]
        .map((n, i) => ctext([48, 118, 184, 222][i], 182, n, 8))
        .join("") +
      ctext(PW / 2, 210, "the seven at 1 px/u: arc against wedge first", 8),
  });
  rows.push({
    name: "The beast springs: one spring, two ways in, drawn at the foe; the pounce and the lunge, the side, the riders, game zoom",
    beats: [springs, sides, riders, zoom],
    captions: [
      "One spring, two ways in, ONE bold tawny silhouette each: the POUNCE, a short arched swoosh, the beast's back in flight, rising off the foe's near side and coming down on its near rim into a flat splash of dust; the LUNGE, one long flat wedge driven straight into the near rim at belly height, no arc. Enraged Lunge's is a third broader and gold-rimmed, the one elite.",
      "The near side, read once on the first frame from hits[0].at against casterFeet, x only (north or south would lift the arch into the bar band or bury it under the body): pet west, the spring comes from the west; pet east, the mirror. Never north or south, so the mark is one fixed shape and its mirror, and the pet may walk on: nothing follows it, nothing is drawn at it.",
      "The riders, one bold thing each at the landing, each on its own field: knocked, the dust widened into a flat ring under the renderer's lying pose; bleeding, board I's two drops; healed on the pet's own hit, a tawny lick of light off its back; interrupted, board B's pin spark at the near hand, no shaft. Enraged Lunge has none: the drive alone.",
      "Game zoom, 1 px/u: what the board promises. At range one read for the seven, the pet's skill landed, a tawny spring on the near rim; pounce against lunge by the tall arc against the flat wedge, silhouette before colour. Up close the rider: the ring, the drops, the lick, the spark. The four pounce looks and the three drives are not told apart at range, and need not be.",
    ],
  });
}

// 1 Pounce -------------------------------------------------------------------------------
{
  const k1 = landing("pounce", 0.3, { health: 0.55 });
  const knocked = scene({
    ground: D.knockRing(FOE, 0.45) + D.splash(FOE, W_SIDE, 0.5),
    actors: [pet(PET, 1), foe(FOE, { down: true, over: D.pounceArc(FOE, W_SIDE, 0.45) })],
    air: float(FOE, "-29") + ctext(FOE[0] - 10, 210, "knocked: a running foe", 8),
  });
  const missed = scene({
    actors: [pet(PET, 1), foe(FOE)],
    air:
      float(FOE, "miss", FLOAT_DIM) +
      ctext(PW / 2, 196, "attack-missed or -blocked: no hit, nothing of ours", 8) +
      ctext(PW / 2, 210, "the renderer's guard beat and float", 8),
  });
  rows.push({
    name: "Pounce: 5e, 10 s; +17; a moving foe is knocked down. The pounce; the knock ring on knocked; a miss or block shows nothing of ours",
    beats: [arming(), k1, knocked, missed],
    captions: [
      ARM_CAP("Pounce"),
      "The landing, 400 ms, on the pet's message (caster the pet, no skill-used) at a hit with damage: the swoosh's head runs the arc in 140 ms and lands on the near rim; the dust splash opens under the near feet; the renderer's float. The signature replaces the generic burst and keeps nothing under it: no gold star, no swing arc (neither plays on a pet attack today).",
      "On knocked, only when the foe was moving: the splash widens into one flat dust ring under the fallen body, 500 ms, inside r+8, the renderer's lying pose in it. The slam's weight in dust: no iron band, no ticks, the Warrior's. Moving is not on the frame and the bonus is an amount: the ring keys on knocked alone. The three knockdown pounces share it.",
      "A miss (Blind) or a block: attack-missed or attack-blocked and no hit, so nothing of ours plays; the renderer's guard beat and float carry it, and the arming is spent all the same. A blow cancelled as it began sends no message at all. Blocked is counted only on a body already touched: our spring never keys on it.",
    ],
  });
}

// 2 Bestial Pounce -------------------------------------------------------------------------
{
  const caster = scene({
    ground: D.knockRing(FOE, 0.45) + D.splash(FOE, W_SIDE, 0.5),
    actors: [pet(PET, 1), foe(FOE, { down: true, over: D.pounceArc(FOE, W_SIDE, 0.45) })],
    air:
      float(FOE, "-29") +
      ctext(FOE[0] - 16, 196, "the cast bar gone: the renderer's", 8) +
      ctext(FOE[0] - 16, 210, "no interrupted, no pin", 8),
  });
  const plainFoe = landing("pounce", 0.4);
  const notSpell = scene({
    ground: D.splash(FOE, W_SIDE, 0.55),
    actors: [
      pet(PET, 1),
      foe(FOE, {
        over:
          D.pounceArc(FOE, W_SIDE, 0.4) + D.star(D.nearHand(FOE, PET), D.u(2.6), STEEL.energy, 0.7),
      }),
    ],
    air: float(FOE, "-29") + ctext(PW / 2, 206, "a foe using a non-spell: the spring alone", 8),
  });
  rows.push({
    name: "Bestial Pounce: 5e, 10 s; +17; a foe casting a spell is knocked down. The same pounce; the same ring; no interrupted",
    beats: [arming(), plainFoe, caster, notSpell],
    captions: [
      ARM_CAP("Bestial Pounce"),
      "The landing on a foe casting nothing: the same pounce as Pounce, the same splash, 400 ms. The three knockdown pounces share one look, the board B twins' rule: the icon and the owner's bar say which, the arena says the beast sprang. A bold difference each would be per-skill detail that does not read at 1 px/u.",
      "On knocked, only on a foe casting a spell: the same knock ring under the lying pose. A knockdown cancels the cast but is not an interrupt: no interrupted on the hit (knockDown, effects.ts), so no pin plays, and the cast bar vanishing is the renderer's. The spring and the ring are all of ours.",
      "A foe using a skill that is not a spell (an attack, a shout): no knocked, so the spring and splash alone, and nothing for the stopped intent. The condition is not on the frame; the ring keys on knocked, never on a cast bar being up when the message arrived: that would be a timing join.",
    ],
  });
}

// 3 Savage Pounce -------------------------------------------------------------------------
{
  const east = scene({
    ground: D.splash(FOE_W, E_SIDE, 0.55),
    actors: [pet(PET_E, -1), foe(FOE_W, { over: D.pounceArc(FOE_W, E_SIDE, 0.4) })],
    air: float(FOE_W, "-29"),
  });
  const eastDown = scene({
    ground: D.knockRing(FOE_W, 0.45) + D.splash(FOE_W, E_SIDE, 0.5),
    actors: [pet(PET_E, -1), foe(FOE_W, { down: true, over: D.pounceArc(FOE_W, E_SIDE, 0.45) })],
    air: float(FOE_W, "-29"),
  });
  const t1 = /** @type {Pt} */ ([82, 92]),
    t2 = /** @type {Pt} */ ([200, 92]);
  const twins = scene({
    ground:
      D.knockRing(t1, 0.45) + D.knockRing(t2, 0.45) + D.splash(t1, -1, 0.5) + D.splash(t2, -1, 0.5),
    actors: [
      pet([t1[0] - 50, t1[1] + 6], 1, { bar: false }),
      pet([t2[0] - 50, t2[1] + 6], 1, { bar: false }),
      foe(t1, { down: true, bar: false, over: D.pounceArc(t1, -1, 0.45) }),
      foe(t2, { down: true, bar: false, over: D.pounceArc(t2, -1, 0.45) }),
    ],
    air:
      ctext(t1[0] - 20, 150, "Bestial Pounce", 9) +
      ctext(t2[0] - 20, 150, "Savage Pounce", 9) +
      ctext(PW / 2, 184, "one look: only skillId differs", 8) +
      ctext(PW / 2, 200, "the icon and the bar say which", 8),
  });
  rows.push({
    name: "Savage Pounce: 5e, 10 s; +17; a foe casting a spell is knocked down. Bestial Pounce's twin in data and on the frame",
    beats: [arming(), east, eastDown, twins],
    captions: [
      ARM_CAP("Savage Pounce"),
      "The landing with the pet on the foe's east side: the same pounce mirrored, read once on the first frame. The data is Bestial Pounce's to the number (pets-2.test.ts), so the frame is too: one hit with damage, knocked on a spell caster, nothing else.",
      "On knocked, from the east: the same ring under the lying pose. The pet may trot on during the 400 ms: the mark stays where it was drawn, at the foe, because nothing in it is measured from the pet after the first frame.",
      "The twins side by side: Bestial and Savage Pounce are one look, as board B's Savage and Distracting Shot are; only skillId tells them apart, and the board spends no difference on it. Pounce joins them: its knocked comes from a condition the frame does not carry either.",
    ],
  });
}

// 4 Predator's Pounce ----------------------------------------------------------------------
{
  const fed = scene({
    ground: D.splash(FOE, W_SIDE, 0.55),
    actors: [
      pet(PET, 1, { health: 0.5, over: D.lick(PET, 1, 0.35) }),
      foe(FOE, { over: D.pounceArc(FOE, W_SIDE, 0.4) }),
    ],
    air: float(FOE, "-41") + float(PET, "+41", FLOAT_HEAL, S, 0, PET_R),
  });
  const season = scene({
    ground: D.splash(FOE, W_SIDE, 0.55) + D.feed([PET[0], PET[1] - D.u(4)], 0.4),
    actors: [
      pet(PET, 1, { health: 0.5, over: D.lick(PET, 1, 0.35) }),
      foe(FOE, { over: D.pounceArc(FOE, W_SIDE, 0.4) }),
    ],
    air:
      float(FOE, "-41") +
      float(PET, "+41", FLOAT_HEAL, S, 0, PET_R) +
      float(PET, "+5", FLOAT_HEAL, S, 12, PET_R) +
      ctext(PW / 2 + 30, 210, "L's paw under, the lick over: two messages", 8),
  });
  rows.push({
    name: "Predator's Pounce: 5e, 5 s; +29; heals the pet 41. The pounce on the foe; the lick on the pet's hit with healed; under Predatory Season",
    beats: [arming(), landing("pounce", 0.4, {}, "-41"), fed, season],
    captions: [
      ARM_CAP("Predator's Pounce"),
      "The landing: the same pounce and splash on the foe, hits[0], 400 ms. At full Health the heal sends no event and the pet makes no hit, so this is all of it; a miss or block heals nothing, as effects land only on a hit.",
      "The feed, 400 ms, on the pet's own hit: the one with healed and no damage that is not hits[0]. A short tawny lick of light rises off its back, flicked forward, under its bar, inside r+8, with the renderer's heal float. Not a paw (board L), not a Monk's drop or hands. healedFor is an amount. Never keyed on the body being a pet.",
      "Under board L's Predatory Season the pet's landed blow is a second heal in a second message (ranger.predatory-season, source the pet): L's paw presses at its lower rim, ground, under it; the lick rises off its back, over it. Two places, two messages, never joined, never timed against each other; both floats are the renderer's.",
    ],
  });
}

// 5 Feral Lunge ------------------------------------------------------------------------------
{
  const bled = scene({
    actors: [
      pet(PET, 1),
      foe(FOE, { over: D.lunge(FOE, W_SIDE, 0.4) + D.bleed(FOE, 1) + D.dropCue(FOE) }),
    ],
    air: float(FOE, "-41"),
  });
  const already = scene({
    actors: [pet(PET, 1), foe(FOE, { over: D.lunge(FOE, W_SIDE, 0.4) + D.dropCue(FOE, 0.5) })],
    air:
      float(FOE, "-41") +
      ctext(PW / 2, 196, "not attacking, or bleeding already:", 8) +
      ctext(PW / 2, 210, "no applied bleeding, the drive alone", 8),
  });
  rows.push({
    name: "Feral Lunge: 5e, 10 s; +29; a foe that was attacking bleeds 21 s. The lunge; board I's bleed on applied bleeding",
    beats: [arming(), landing("lunge", 0.4, {}, "-41"), bled, already],
    captions: [
      ARM_CAP("Feral Lunge"),
      "The landing, 350 ms, at a hit with damage: one flat wedge driven straight into the foe's near rim at belly height, its point in over 90 ms, three short lit ticks off it. No arc, no dust: the drive, not the drop. The renderer's float; no star, no swing arc.",
      "On applied including bleeding, only on a foe that was attacking: board I's bleed, two drops falling off the jaw, 500 ms, beside the drive, and the renderer's bleeding cue after. Not board L's rakes on the ground, no claw shape anywhere on board M. The 21 s is an amount.",
      "A foe not attacking, or one already Bleeding by another's skill (re-applying is not a new applied): the drive alone, and the renderer's drops carry the condition. Attacking is not on the frame; the bleed keys on applied alone.",
    ],
  });
}

// 6 Disrupting Lunge -----------------------------------------------------------------------
{
  const missed = scene({
    actors: [pet(PET, 1), foe(FOE, { over: D.lunge(FOE, W_SIDE, 0.4) })],
    air:
      float(FOE, "-10") +
      ctext(PW / 2, 196, "interrupt-missed: the renderer's guard beat", 8) +
      ctext(PW / 2, 210, "the drive alone, no pin", 8),
  });
  const pinned = scene({
    actors: [
      pet(PET, 1),
      foe(FOE, {
        cast: 0.55,
        over: D.lunge(FOE, W_SIDE, 0.4) + D.pin(FOE, PET, { noShaft: true, noStar: true }),
      }),
    ],
    air: float(FOE, "-10"),
  });
  const ap = /** @type {Pt} */ ([206, 132]),
    at = /** @type {Pt} */ ([110, 126]);
  const foeView = scene({
    actors: [
      /** @type {Actor} */ ({ x: ap[0], y: ap[1] + 6, team: C.foe, health: 0.7, pet: -1 }),
      ally(at, {
        over:
          D.lunge(at, sideFrom(at, ap), 0.4) +
          D.pin(at, ap, { noShaft: true, noStar: true }) +
          D.pane(at),
      }),
    ],
    air: float(at, "-10") + ctext(PW / 2, 206, "a foe's pet on our caster: the same", 8),
  });
  rows.push({
    name: "Disrupting Lunge: 5e, 10 s; +9.8; interrupts a skill and disables it 20 s. The lunge; board B's pin, no shaft, on interrupted",
    beats: [arming(), missed, pinned, foeView],
    captions: [
      ARM_CAP("Disrupting Lunge"),
      "On a foe using nothing: a hit with damage and no interrupted, plus interrupt-missed, which the attack-skill path does not filter (unlike a spirit's or a weapon's on-hit). The drive plays alone; the renderer's guard beat plays for the miss.",
      "On interrupted, only on a foe using a skill: the drive and board B's pin spark at the near hand facing the pet, the six-point spark and the two thrown-back ticks, no arrow shaft (no arrow flew), no gold star (B's star was the attack's). The cast bar going is the renderer's; then skill-disabled, which no hit counts.",
      "The foe's view, both sides alike: a foe's pet lunges on our caster, the same drive and spark, and the lock pane at the hand slot is the renderer's skill-locks layer, plain, opening on skill-disabled in the same message. Never re-timed to the pin; the 20 s is an amount.",
    ],
  });
}

// 7 Enraged Lunge -------------------------------------------------------------------------
{
  const l = /** @type {Pt} */ ([90, 92]),
    r = /** @type {Pt} */ ([206, 92]);
  const side = scene({
    actors: [
      pet([l[0] - 50, l[1] + 6], 1, { bar: false }),
      pet([r[0] - 50, r[1] + 6], 1, { bar: false }),
      foe(l, { bar: false, over: D.lunge(l, -1, 0.4) }),
      foe(r, { bar: false, over: D.lunge(r, -1, 0.4, true) }),
    ],
    air:
      ctext(l[0] - 22, 140, "Feral, Disrupting", 9) +
      ctext(r[0] - 22, 140, "Enraged (elite)", 9) +
      ctext(PW / 2, 184, "no elite sigil: no skill-used", 8) +
      ctext(PW / 2, 200, "the gold rim is the only elite read", 8),
  });
  const kill = scene({
    actors: [pet(PET, 1), foe(FOE, { dead: true, over: D.lunge(FOE, W_SIDE, 0.4, true) })],
    air:
      float(FOE, "-79") + ctext(PW / 2, 206, "dead: the renderer's death pose, our drive on it", 8),
  });
  rows.push({
    name: "Enraged Lunge (elite): 5e, 5 s; +19 per recharging Beast Mastery skill, at most 60; no effects. The heavy lunge, gold-rimmed",
    beats: [arming(), landing("heavy", 0.4, {}, "-79"), side, kill],
    captions: [
      ARM_CAP("Enraged Lunge"),
      "The landing: the drive alone, heavier, a third broader with longer ticks, gold-rimmed, 350 ms: damage on the foe and nothing else (effects: []). The bonus and the count of recharging skills it reads are amounts and never drive the look: no bigger wedge for a bigger hit.",
      "Beside a plain lunge: the same silhouette, broader, under gold. No elite sigil plays: eliteCastsIn reads only skill-used, which a pet attack never sends, so the gold rim on its own mark is the elite's only read, and stays so. Gold is board M's only on this one mark.",
      "A kill: dead and death on the hit; the renderer's death pose and float, the drive plays its 350 ms over the body as it falls and is gone. No mark of ours for the death itself, and nothing at the Ranger, who is in neither message.",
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
  "the arming (nothing sent, nothing drawn)",
  "the landing (the pet's hit with damage)",
  "the rider, on its own field",
  "the other read",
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

/** The kit on half a floor, from `x0`: the pounce with its splash, the knock ring, the lunge, the heavy lunge and the lick. */
const kitHalf = (/** @type {number} */ x0) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const a = at(80, 46),
    b = at(80, 112),
    c = at(36, 176),
    d = at(96, 176),
    p = at(30, 92);
  return scene({
    ground: D.splash(a, -1, 0.55) + D.knockRing(b, 0.45),
    actors: [
      foe(a, { bar: false, over: D.pounceArc(a, -1, 0.4) }),
      foe(b, { bar: false, down: true }),
      foe(c, { bar: false, over: D.lunge(c, -1, 0.4) }),
      foe(d, { bar: false, over: D.lunge(d, -1, 0.4, true) }),
      pet(p, 1, { bar: false, over: D.lick(p, 1, 0.35) }),
    ],
  });
};

{
  const darkFloors = halfFloor(TRAIN, 1200) + kitHalf(0) + kitHalf(PW / 2);
  const pale = halfFloor(WET_SAND, 1202, 0) + halfFloor(SNOW, 1203) + kitHalf(0) + kitHalf(PW / 2);
  const bright =
    halfFloor(HEAVENLY, 1204, 0) + halfFloor(STUDY, 1205) + kitHalf(0) + kitHalf(PW / 2);
  // the stack: a pounce on a body already Bleeding, Crippled and knocked by another's skill
  const v = /** @type {Pt} */ ([150, 76]),
    vp = /** @type {Pt} */ ([v[0] - 52, v[1] + 6]);
  const f2 = /** @type {Pt} */ ([150, 172]),
    fp = /** @type {Pt} */ ([f2[0] - 52, f2[1] + 6]);
  const stack = scene({
    ground: D.splash(v, -1, 0.55) + D.patch("fertile-season", [42, 172]),
    actors: [
      pet(vp, 1, { bar: false }),
      foe(v, { down: true, bar: false, over: D.dropCue(v) + D.pounceArc(v, -1, 0.4) }),
      pet([42, 168], 1, { bar: false, health: 0.4, over: D.lick([42, 168], 1, 0.35) }),
      pet(fp, 1, { bar: false }),
      foe(f2, {
        bar: false,
        over:
          D.lunge(f2, -1, 0.4) +
          D.pin(f2, fp, { noShaft: true, noStar: true }) +
          D.pane(f2) +
          D.pane([f2[0], f2[1] + D.u(9)]),
      }),
    ],
    air:
      ctext(v[0] + 40, 30, "knocked by another, Bleeding,", 8) +
      ctext(v[0] + 40, 42, "Crippled: the spring and dust only", 8) +
      ctext(60, 206, "the lick on Fertile turf", 8) +
      ctext(f2[0] + 10, 212, "two panes: B's lock and ours", 8),
  });
  extraRow(
    rows.length,
    "The floors (the Training Ground; the Isle's wet sand and the Frozen's snow; the Heavenly's marble and the study floor) and the stack",
    [
      [
        darkFloors,
        "The study floor and the Training Ground (right), the darkest: the tawny is bright on both and its dark outline is a second edge; the dust is the palest thing on the board and reads by value. The pet's own fur is the renderer's dull brown: the spring is clearly not the pet repainted.",
        STUDY,
      ],
      [
        pale,
        "The Isle's wet sand (left) and the Frozen's snow (right): the dust splash and knock ring lose value against pale ground and hold by their dark under-ring; the tawny spring holds by its dark outline and its saturation. On sand the dust is a value off the floor, kept for the ring's outline, not its fill.",
        STUDY,
      ],
      [
        bright,
        "The Heavenly marble (left), the brightest floor, and the study floor again (right): the spring is darker than marble and reads on its outline first; the gold rim on Enraged Lunge is thin on cream and the wedge's breadth carries the elite read there. The lick is lightest at its core and holds by its dark rim.",
        STUDY,
      ],
      [
        stack,
        "The stack. Top: a pounce on a foe already knocked down by another's skill, Bleeding and Crippled: no knocked of ours, so the spring and dust only, over the renderer's lying pose and cues. Lower left: the pet licked while standing on board L's Fertile turf. Lower right: a Disrupting Lunge's pane opening beside board B's, both the lock layer's.",
        STUDY,
      ],
    ],
  );
}

{
  // 1 px/u: the seven against each other and the pet's plain blow
  const x4 = [32, 94, 156, 218];
  const plainP = /** @type {Pt} */ ([150, 172]),
    plainT = /** @type {Pt} */ ([190, 168]);
  const apart1 = scene({
    Z: 1,
    ground:
      D1.knockRing([x4[0], 46], 0.45) +
      x4
        .slice(1)
        .map((x) => D1.splash([x, 46], -1, 0.55))
        .join(""),
    actors: [
      foe([x4[0], 46], { bar: false, down: true, over: D1.pounceArc([x4[0], 46], -1, 0.4) }),
      ...x4.slice(1).map((x) => foe([x, 46], { bar: false, over: D1.pounceArc([x, 46], -1, 0.4) })),
      foe([40, 118], { bar: false, over: D1.lunge([40, 118], -1, 0.4) + D1.bleed([40, 118], 1) }),
      foe([110, 118], {
        bar: false,
        over:
          D1.lunge([110, 118], -1, 0.4) +
          D1.pin([110, 118], [80, 122], { noShaft: true, noStar: true }),
      }),
      foe([190, 118], { bar: false, over: D1.lunge([190, 118], -1, 0.4, true) }),
      pet(plainP, 1, { bar: false }),
      foe(plainT, { bar: false }),
      foe([48, 176], {
        bar: false,
        over: D1.star(D1.chest([48, 176], [20, 176]), D1.u(4.5), STEEL.gold, 0.9),
      }),
    ],
    air:
      swingArc(plainP, plainT, C.friend, D1) +
      ctext(PW / 2, 78, "the four pounces: arc on the near rim", 8) +
      ctext(PW / 2, 146, "the three lunges: flat wedge", 8) +
      ctext(176, 206, "the pet's plain blow: team arc", 8) +
      ctext(48, 206, "an attack's star", 8),
  });
  // board L's beast's marks and K's jaws, against board M's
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
      D1.famineBite([xs[0], y2], 0.3) +
      D1.knockRing([xs[2], y2], 0.45) +
      D1.splash([xs[0], y2], -1, 0.55),
    actors: [
      pet(lp, 1, { bar: false, over: D1.lick(lp, 1, 0.35) }),
      foe([xs[1], y1], { bar: false, over: D1.dropCue([xs[1], y1]) }),
      foe([xs[2], y1], { bar: false }),
      foe([xs[0], y2], { bar: false, over: D1.pounceArc([xs[0], y2], -1, 0.4) }),
      foe([xs[1], y2], {
        bar: false,
        over: D1.lunge([xs[1], y2], -1, 0.4) + D1.bleed([xs[1], y2], 1),
      }),
      foe([xs[2], y2], { bar: false, down: true }),
    ],
    air:
      ["L's paw; the lick", "L's rakes", "L's bones"]
        .map((n, i) => ctext(xs[i], y1 + 32, n, 8))
        .join("") +
      ["K's jaws; pounce", "I's bleed; drive", "the knock ring"]
        .map((n, i) => ctext(xs[i], y2 + 34, n, 8))
        .join(""),
  });
  // the Warrior, board A's strike, board B's pin, the slam, the minion feed
  const rnd = prng(77);
  const wT = /** @type {Pt} */ ([44, 50]),
    aT = /** @type {Pt} */ ([124, 50]),
    bT = /** @type {Pt} */ ([204, 50]);
  const sT = /** @type {Pt} */ ([44, 150]),
    mT = /** @type {Pt} */ ([124, 150]),
    dT = /** @type {Pt} */ ([204, 150]);
  const mm = /** @type {Pt} */ ([mT[0] + 40, mT[1] + 30]);
  const apart3 = scene({
    Z: 1,
    ground: D1.slam(sT, [sT[0] - 30, sT[1]], rnd),
    actors: [
      foe(wT, {
        bar: false,
        over:
          D1.edge([wT[0] - 30, wT[1]], wT) +
          D1.star(D1.chest(wT, [wT[0] - 30, wT[1]]), D1.u(4.5), STEEL.gold, 0.9),
      }),
      foe(aT, { bar: false, over: D1.strike(aT, [aT[0] - 60, aT[1]]) }),
      foe(bT, { bar: false, over: D1.pin(bT, [bT[0] - 60, bT[1]]) }),
      foe(sT, { bar: false, down: true }),
      foe(mT, {
        bar: false,
        over: `<path d="M ${f(mT[0] + 6)} ${f(mT[1])} Q ${f(mT[0] + 30)} ${f(mT[1] - 6)} ${f(mm[0])} ${f(mm[1] - 8)}" fill="none" stroke="#6e1423" stroke-width="2.6" stroke-linecap="round"/>${disc(mT[0] + 6, mT[1], 2.4, "#8a1c2c", 1)}`,
      }),
      foe(dT, {
        bar: false,
        over:
          D1.lunge(dT, -1, 0.4) + D1.pin(dT, [dT[0] - 30, dT[1]], { noShaft: true, noStar: true }),
      }),
    ],
    air:
      ["slash and star", "A's strike", "B's pin, shaft"]
        .map((n, i) => ctext([44, 124, 204][i], 84, n, 8))
        .join("") +
      ["the slam, iron", "minion feed", "M: no shaft"]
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
    ground: D.splash(st[0], -1, 0.6) + D.knockRing(st[1], 0.5) + D.splash(st[1], -1, 0.6),
    actors: [
      foe(st[0], { bar: false, over: D.pounceArc(st[0], -1, 0.4) }),
      foe(st[1], { bar: false, down: true, over: D.pounceArc(st[1], -1, 0.4) }),
      foe(st[2], {
        bar: false,
        over:
          D.lunge(st[2], -1, 0.4) +
          D.pin(st[2], [st[2][0] - 40, st[2][1]], { noShaft: true, noStar: true }),
      }),
      pet([st[3][0] - 56, st[3][1] + 6], 1, {
        bar: false,
        over: D.lick([st[3][0] - 56, st[3][1] + 6], 1, 0.3),
      }),
      foe(st[3], { bar: false, over: D.lunge(st[3], -1, 0.4, true) }),
    ],
    air:
      ctext(st[0][0], 102, "the pounce, landed", 8) +
      ctext(st[1][0], 102, "the ring, open", 8) +
      ctext(st[2][0], 206, "the drive, with the pin", 8) +
      ctext(st[3][0] - 14, 206, "the heavy drive; the lick", 8),
  });
  extraRow(
    rows.length + 1,
    "Reads apart at 1 px/unit: the seven and the pet's plain blow; board L's marks and K's jaws; the Warrior, boards A and B, the slam, a minion; reduced motion",
    [
      [
        apart1,
        "The seven by silhouette before colour: four tall arcs on the near rim, three flat wedges. Then the rider: the ring, the drops, the spark, the gold rim. The pet's plain blow is the renderer's team-colour swing arc at the pet, round and team-coloured, never tawny; the Warrior's and Ranger's attack skills keep the gold star at the chest, which a pet attack never gets.",
        STUDY,
      ],
      [
        apart2,
        "Board L's marks: the paw is a print at the pet's lower rim on the ground, the lick a tongue of light on its back; L's rakes three red gashes on the ground, I's bleed two drops in the air; L's bones an X past the rim, the knock ring a flat dust ellipse. K's Famine is two grey jaws at the feet: board M has no jaws, no teeth, no claws.",
        STUDY,
      ],
      [
        apart3,
        "The Warrior's slash is a steel arc with the gold star; board A's strike a gold star and a stuck shaft; board B's pin a spark with its shaft. The slam is an iron band with three ticks under the lying body; the knock ring is pale dust, no iron, no ticks. A minion's feed is a maroon thread; the Dark bite a hex mark's. Board M's spark has no shaft and rides the tawny wedge.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: each landing one held frame. The pounce landed, the swoosh whole on the near rim and the splash open; the knock ring open under the lying pose; the drive with its point in and its ticks, the pin spark beside it; the heavy drive; the lick risen on the pet's back. Nothing travels and nothing pulses.",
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
    "#5273 Ranger slice, board M: the pounces. The beast springs: one spring, two ways in, drawn at the foe",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, the pet ${f(PET_R * S)} px); rows 0 and 9 at 1 px/unit. Pet, bodies, bars, lying and death poses, cues, floats, guard beats, lock pane: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `tawny ${POUNCE.tawny}, lit ${POUNCE.tawnyLit}, dark ${POUNCE.tawnyDark} · dust ${POUNCE.dust}, dark ${POUNCE.dustDark} · lick ${POUNCE.lick}, core ${POUNCE.lickCore} · elite rim ${POUNCE.elite} · against: the pet's fur ${FUR}, L's paw ${SEASON.tawny}, the attack star ${STEEL.gold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `cues: harm float ${FLOAT_HARM}, heal ${FLOAT_HEAL}, the cast bar ${CAST_FILL}; borrowed: board I's bleed, board B's pin spark (no shaft, no star), board L's feed for the stack`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, pet ${String(PET_R)} u · pounce 400 ms, all inside r+8 · knock ring r+1 to r+6.5, 500 ms · lunge r+7.4 to r-4, 350 ms · lick to r+6 on the pet, 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-pounces-study", svg, W);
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
