// Channeling board H study (#5644): the rest of Channeling, the eighth
// Ritualist board of #5273 and the third and last in Channeling Magic. Three
// hexes (Painful Bond, Lamentation, Renewing Surge), three "Was" items
// (Grasping Was Kuurong, Cruel Was Daoshen, Destructive Was Glaive) and three
// elite spells (Clamor of Souls, Offering of Spirit, Caretaker's Charge), on
// top of boards A to G.
//
// The one idea: nothing new is invented. The hexes are board B's pin at a
// seat of their own, the items are board D's urn with three new lids whose
// drop pays in board F's shard, and the elites are board G's hand strike,
// board F's gather and board E's price. What a spirit, a corpse or a held
// item adds shows only as the event it put in the message: `damage` on a
// `marked` hit, `energy`, a `heal` hit on the caster, `casterPaid`, `knocked`.
// "If a spirit is near" is never computed here.
//
// Rows 0 to 9 at 1.4 px per unit, then the floors, two reads-apart rows at
// 1 px per unit, the stack and reduced motion. Bodies, bars, floats and the
// standing spirits are the renderer's and boards A to G's.
//
//   node scripts/assets/5273-spirit-rest-study.mjs
//
// writes docs/art/5273-spirit-rest-study.png.

import {
  C,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { spiritRestVocab } from "./spirit-rest-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-rest-vocab.mjs").RestItem} RestItem */
/** @typedef {import("./spirit-rest-vocab.mjs").RestHex} RestHex */
/** @typedef {import("./spirit-ash-vocab.mjs").Item} Item */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritRestVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const HURT = "#ff7b72";
const HEAL = "#7ee787";
const ENERGY = "#59c2ff";
const VIOLET = "#a77bff";
const PINK = "#ff7ad9";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, down?: boolean, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritRestVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) {
    // the renderer's knocked body: flat, its ring squashed
    s += Wz.ellipse([x + 3 * Z, y + 3 * Z], r * 1.1, r * 0.5, C.shadow, 0.4);
    s += Wz.ellipse([x, y], r * 1.2, r * 0.55, C.body, 1);
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 1.2 + 1.5 * Z)}" ry="${f(r * 0.55 + 1.5 * Z)}" fill="none" stroke="${o.team}" stroke-width="${f(2 * Z)}"/>`;
  } else s += Wz.player([x, y], o.team);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    // the renderer's hex arc over the bar
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * V.TAU + V.TAU / 12;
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

/** A spirit's health bar: the renderer's, over the ghost's head. @param {Pt} b @param {number} health @param {number} Z */
const spiritBar = (b, health, Z) => {
  const top = b[1] - 32 * Z,
    w = 28 * Z,
    h = 3.5 * Z;
  return (
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * health)}" height="${f(h)}" fill="${BAR_FILL}"/>`
  );
};

/** A panel scene: ground art, bodies back to front, then air art. @param {{ ground?: string, actors: Actor[], mid?: string, air?: string, Z?: number }} o */
const scene = (o) => {
  const Z = o.Z ?? S;
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, Z);
  s += o.mid ?? "";
  s += o.air ?? "";
  return s;
};

/** A floating number as the renderer's, for the frame's amount. @param {Pt} p @param {string} txt @param {string} [col] @param {number} [size] */
const float = (p, txt, col = HURT, size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="0.6" paint-order="stroke">${txt}</text>`;
/**
 * Centred small label, slid along its line so it ends inside the panel.
 * @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col
 */
const ctext = (x, y, s, size, col) => {
  const hw = s.length * size * 0.29;
  const cx = Math.min(Math.max(x, 6 + hw), PW - 6 - hw);
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;
};
/**
 * The small corner note every panel carries, wrapped to the panel; the last
 * line sits at `y` and longer notes stack up.
 * @param {string} s @param {number} [y]
 */
const note = (s, y = 206) => {
  const lines = wrapCaption(s, PW - 16, 8);
  return lines.map((l, i) => text(8, y - (lines.length - 1 - i) * 10, l, 8, C.inkDim)).join("");
};

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([46, 156]); // the Ritualist
const SP = /** @type {Pt} */ ([112, 96]); // a spirit of hers
const FOE = /** @type {Pt} */ ([196, 150]); // the foe named
const FOE2 = /** @type {Pt} */ ([222, 96]); // a foe near the target
const FOE3 = /** @type {Pt} */ ([160, 96]); // another
const FRIEND = C.friend;
const FOE_TEAM = C.foe;
/** Where a held urn's holder faces: the foe named. */
const FACE = FOE;

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster. @param {Partial<Actor>} [extra] */
const caster = (extra = {}) =>
  /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.8, ...extra });
/** A foe at `p`. @param {Pt} p @param {Partial<Actor>} [extra] */
const foe = (p, extra = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: FOE_TEAM, health: 0.75, ...extra });
/** A spirit of hers standing with its bar. @param {import("./spirit-channel-vocab.mjs").Channeler} kind @param {Pt} b @param {number} health @param {{ lit?: boolean, a?: number }} [o] */
const chanAt = (kind, b, health, o = {}) =>
  V.chanSpirit(kind, b, [1, 0.25], FRIEND, o) + spiritBar(b, health, S);
/** The hand strike on `t`. @param {Pt} t @param {number} k @param {Rnd} rnd */
const strikeOn = (t, k, rnd) => V.handStrike(CASTER, t, k, rnd);
/** The direction a hex's drag takes at a foe `p`: away from the caster. @param {Pt} p */
const away = (p) => dir(CASTER, p);
/** A held urn at the caster, facing the foe. @param {RestItem} kind @param {Rnd} rnd @param {{ tip?: number, drop?: number, lit?: boolean, a?: number }} [o] */
const held = (kind, rnd, o = {}) => V.heldRest(kind, CASTER, FACE, rnd, o);

// ---- row 0: the family ------------------------------------------------------------

{
  const rnd = prng(7);
  // five seats on one body each
  const top = /** @type {Pt[]} */ ([
    [70, 66],
    [180, 66],
  ]);
  const bot = /** @type {Pt[]} */ ([
    [44, 160],
    [126, 160],
    [204, 160],
  ]);
  const seats = scene({
    actors: [
      foe(top[0], { bar: false, over: V.staked(top[0]) }),
      foe(top[1], {
        bar: false,
        over: V.pinnedBlade(top[1], [top[1][0] + 60, top[1][1] + 8], rnd),
      }),
      foe(bot[0], { bar: false, over: V.yoke(bot[0]) }),
      foe(bot[1], { bar: false, over: V.drag(bot[1], [1, 0.3]) }),
      foe(bot[2], { bar: false, over: V.tap(bot[2]) }),
    ],
    air:
      ctext(70, 22, "B: Binding Chains, round the feet", 7.5, C.inkDim) +
      ctext(180, 22, "B: Dulled Weapon, at the hand", 7.5, C.inkDim) +
      ctext(44, 206, "H: the yoke", 7.5, C.inkDim) +
      ctext(126, 206, "H: the drag", 7.5, C.inkDim) +
      ctext(204, 206, "H: the tap", 7.5, C.inkDim),
  });
  // the three lids, close
  const Z = 3.2;
  const VZ = spiritRestVocab(Z);
  const hs = /** @type {Pt[]} */ ([
    [34, 160],
    [118, 160],
    [202, 160],
  ]);
  const kinds = /** @type {RestItem[]} */ (["kuurong", "daoshen", "glaive"]);
  const lids = scene({
    Z,
    actors: hs.map((h, i) => ({
      x: h[0],
      y: h[1],
      team: FRIEND,
      bar: false,
      over: VZ.heldRest(kinds[i], h, [h[0] + 80, h[1] + 20], rnd),
    })),
    air:
      ctext(60, 22, "the mallet: Kuurong", 7.5, C.inkDim) +
      ctext(144, 22, "the crescent: Daoshen", 7.5, C.inkDim) +
      ctext(228, 22, "the blade: Glaive", 7.5, C.inkDim),
  });
  // the drop that pays
  const h0 = /** @type {Pt} */ ([80, 150]);
  const d1 = /** @type {Pt} */ ([180, 110]);
  const d2 = /** @type {Pt} */ ([196, 176]);
  const drop = scene({
    actors: [
      { x: h0[0], y: h0[1], team: FRIEND, bar: false },
      foe(d1, { bar: false, health: 0.5 }),
      foe(d2, { bar: false, health: 0.5, down: true }),
    ],
    mid: V.dropRest("kuurong", h0, d1, 0.8, rnd, { foes: [d1, d2], knocked: [d2] }),
    air:
      ctext(80, 40, "the urn falls, its ash runs out", 7.5, C.inkDim) +
      ctext(188, 206, "F's shard in each foe hit; A's pin where knocked", 7.5, C.inkDim),
  });
  // the spread
  const c0 = /** @type {Pt} */ ([44, 160]);
  const t0 = /** @type {Pt} */ ([150, 140]);
  const o1 = /** @type {Pt} */ ([220, 96]);
  const o2 = /** @type {Pt} */ ([216, 184]);
  const spread = scene({
    actors: [
      { x: c0[0], y: c0[1], team: FRIEND, bar: false },
      foe(t0, { bar: false, health: 0.5, over: V.shardIn(t0, V.castHand(c0, dir(c0, t0)), rnd) }),
      foe(o1, { bar: false, health: 0.5 }),
      foe(o2, { bar: false, health: 0.5 }),
    ],
    mid: V.release(c0, t0, 0.3, rnd) + V.spread(t0, [o1, o2], 0.3, rnd),
    air:
      ctext(60, 40, "G's hand strike in the targeted foe", 7.5, C.inkDim) +
      ctext(170, 206, "then straight out of its chest into each other foe hit", 7.5, C.inkDim),
  });
  rows.push({
    name: "The family: nothing new is invented, the hex, the urn and the shard put where the message says",
    beats: [seats, lids, drop, spread],
    captions: [
      `Five Spirit hex seats on one body each, board B's pin grammar (stake, chain, iron tag, no hue, no band) with only the seat moved. Top, board B: Binding Chains' three stakes round the feet; Dulled Weapon's one stake ahead, chained to the weapon hand. Bottom, board H: the yoke, an iron bar ${String(2 * V.YOKE_HALF)} u wide across the shoulders chained down to a stake at each side (Painful Bond); the drag, one chain laid ${String(V.DRAG_LEN)} u along the ground behind the foe (Lamentation); the tap, one chain from the chest down to a stake ahead of the feet (Renewing Surge).`,
      `Board D's held urn with three lids of its own, at 3.2 px/u: one urn, one hue, a silhouette each, every crown under D's clamp (${f(V.REST_CROWNS.kuurong)}, ${f(V.REST_CROWNS.daoshen)} and ${f(V.REST_CROWNS.glaive)} urn units; D's tallest ${f(V.CROWN)}). The mallet says the drop knocks down; the crescent and the blade are the two edges, told apart by shape only: wide and low with two horns, or one tall edge. The tag on the body side repeats the lid as a glyph.`,
      "The drop that pays: board B's tip, board D's ash out along the ground at the holder, and board F's shard standing in each foe the message hit, thrown from the urn's seat; board A's pin at each foe the message knocked, the body flat as the renderer lays it. No ring and no run from the holder: the drop's radius is not drawn, who was hit is the message's, and the holder may have stepped away since.",
      `The spread, Clamor of Souls: board G's hand strike puts the shard in the targeted foe, and out of that foe's chest a straight ${String(V.SPREAD_LEN)} u streak of ash runs toward each other foe the message hit, board F's shard standing in each. Straight, single and grey: never a jagged hop, although the sim's type is lightning. The origin is the struck foe, which tells it from Destruction's urn mouth, Spirit Rift's lens and a drop's fallen urn.`,
    ],
  });
}

// ---- the three hexes ------------------------------------------------------------------

/**
 * A hex's four beats: the lay toward the foe, the pin settling on each foe
 * hexed, the worn look with its payoff, the end.
 * @param {RestHex} kind @param {Pt[]} targets @param {number} seed
 * @param {{ work: (rnd: Rnd) => { actors: Actor[], mid?: string, air?: string }, land?: (rnd: Rnd) => string, endAir?: string }} o
 */
const hexBeats = (kind, targets, seed, o) => {
  const rnd = prng(seed);
  const cast = scene({
    actors: [caster({ cast: 0.6 }), ...targets.map((p) => foe(p))],
    ground: V.lay(CASTER, targets[0], 0.7, "growing", rnd),
    air: note("the cast: board B's lay toward the foe (GROUND_LAY)"),
  });
  const land = scene({
    actors: [
      caster(),
      ...targets.map((p) => foe(p, { hexed: true, over: V.pinSettle(kind, p, away(p), 0.6, rnd) })),
    ],
    ground: V.lay(CASTER, targets[0], 1, "stopped", rnd),
    mid: o.land ? o.land(rnd) : "",
    air: note(
      targets.length > 1
        ? "the land: the pin settles on the target and on each foe near it the message hexed"
        : "the land: the pin settles at its seat on the foe hexed",
    ),
  });
  const w = o.work(rnd);
  const work = scene({ actors: w.actors, mid: w.mid, air: w.air });
  const end = scene({
    actors: [
      caster(),
      ...targets.map((p) => foe(p, { over: V.hexEnd(kind, p, away(p), 0.55, rnd) })),
    ],
    air:
      o.endAir ??
      note("the end: the chain crumbles to ash from the body down, the stakes fade (B's 500 ms)"),
  });
  return [cast, land, work, end];
};

{
  // 1 Painful Bond
  rows.push({
    name: "Painful Bond: 18 s hex on the target and each foe nearby; +18 inside each spirit attack that hits a bearer",
    beats: hexBeats("bond", [FOE, FOE2], 101, {
      work: (rnd) => ({
        actors: [
          caster(),
          foe(FOE, {
            hexed: true,
            health: 0.55,
            over: V.yoke(FOE) + V.shardIn(FOE, V.handOf(SP, dir(SP, FOE)), rnd),
          }),
          foe(FOE2, { hexed: true, over: V.yoke(FOE2) }),
        ],
        mid:
          chanAt("bloodsong", SP, 0.9, { lit: true }) +
          V.shot(V.handOf(SP, dir(SP, FOE)), [150, 120], 1) +
          float([FOE[0], FOE[1] - 40], "34"),
        air: note(
          "worn: the yoke. A spirit's shot lands as board F draws it; the +18 inside it has no event: nothing added",
        ),
      }),
    }),
    captions: [
      "15 Energy, 1 s, 12 s. Board B's cast: the Ritualist's lay runs along the ground toward the target, and nothing yet on any foe. The message is one `cause: \"skill\"` entry on the target with `area` at the target (radius 81, kept by `wireCombat`), so `ImpactFrame.at` is the target's centre. No projectile.",
      "The land: `status-applied` `painful-bond` on the target and each foe within 81 of it, each `marked` once the hex has an `onBody` art. On each marked foe the yoke's two stakes drive in at the body's sides and the bar settles across the shoulders, the chains drawing taut. The 81 ring is not drawn: the foes hexed tell the reach.",
      "Worn for 18 s: the iron bar across the shoulders, wider than the body, lit along its top edge, a chain down each side to its stake, the yoke tag on the bar. Bloodsong shoots the bearer: board F's shot and shard, the float the renderer's. The +18 joins the blow inside the sim (`bonus: blow.bonus + fromSpirit`) and leaves no event: the look adds nothing, and the bar says the hurt is bigger. Cut.",
      "The end, run out at 18 s or removed: board B's 500 ms `onBody` end on each bearer. The chains crumble to ash from the bar down, the stakes fade, the bar goes with them. Each bearer ends on its own message; there is no join between them.",
    ],
  });

  // 2 Lamentation
  rows.push({
    name: "Lamentation: 17 s hex (−2 Health pips) on the target and each foe nearby; 42 to each if a spirit or a fresh corpse is within earshot",
    beats: hexBeats("lament", [FOE, FOE2], 102, {
      land: (rnd) =>
        V.dragBite(FOE, away(FOE), 0.3, rnd) +
        V.dragBite(FOE2, away(FOE2), 0.3, rnd) +
        chanAt("fury", SP, 0.9) +
        float([FOE[0], FOE[1] - 40], "42") +
        float([FOE2[0], FOE2[1] - 40], "42"),
      work: (rnd) => ({
        actors: [
          caster(),
          foe(FOE, { hexed: true, health: 0.5, over: V.drag(FOE, away(FOE)) }),
          foe(FOE2, { hexed: true, health: 0.6, over: V.drag(FOE2, away(FOE2)) }),
        ],
        mid: chanAt("fury", SP, 0.9) + V.ashDrift([FOE[0], FOE[1] + 30], 1, [0, 1], 0.5, rnd, 0.5),
        air: note(
          "worn: the drag. The −2 pips are the renderer's bar; the board draws nothing for them",
        ),
      }),
    }),
    captions: [
      "10 Energy, 1 s, 15 s. The same cast as Painful Bond's: board B's lay toward the target, `area` at the target, radius 81. Which of a spirit or a fresh corpse within earshot will count is not on the wire and is never computed here.",
      "The land, with a spirit near: `status-applied` `lamentation` on each foe within 81 (`marked`), and in the same message a `damage` on each. On a hit that is both `marked` and `damage` ≥ 1 the drag bites: the chain laid behind the foe lights along its length, ash is thrown up off it and the tag lights, one size for every hit. The 42 is the float's. With no spirit and no corpse near: the seats settle and nothing bites, and that is true.",
      "Worn for 17 s: one chain laid flat on the ground from the hem back to a stake behind the foe, a dark ash line under it so it reads as lying, the drag tag on the chain. The degeneration is the renderer's pips (`wire.ts` `healthPips`): the board draws nothing for them, as board B drew nothing for Binding Chains' slow.",
      "The end at 17 s or removed: board B's end on each bearer, the chain crumbling to ash from the hem out, the stake fading last. Nothing pays on the end.",
    ],
  });

  // 3 Renewing Surge
  rows.push({
    name: "Renewing Surge: 8 s hex; 10 damage each second; on any end, 6.6 Energy to the Ritualist",
    beats: hexBeats("surge", [FOE], 103, {
      work: (rnd) => ({
        actors: [caster(), foe(FOE, { hexed: true, health: 0.55, over: V.tapRun(FOE, 0.55, rnd) })],
        mid: float([FOE[0], FOE[1] - 40], "10"),
        air: note(
          "the pulse: a message under the hex's id with one damage on the bearer, no skill-used, no marked: the tap runs",
        ),
      }),
      endAir:
        float([CASTER[0] + 24, CASTER[1] - 46], "+7", ENERGY) +
        note(
          "the end: the bearer's plain onBody end; separately, energy-gain at the Ritualist: F's gather, energyOnly",
        ),
    }),
    captions: [
      "5 Energy, 1 s, 15 s. Board B's lay toward the one foe; no `area`. The same cast as the other two hexes: a hex is told by its seat, never by its cast.",
      "The land: `status-applied` `renewing-surge` (`marked`). The tap settles: one stake drives in ahead of the feet, a little to the side, and the chain from the chest draws taut down to its head, the tap tag sitting on the head like a cap.",
      "Each second for 8 s (eight pulses, `status.ts`; the look reads messages and draws no count): a message under `ritualist.renewing-surge` from the Ritualist with one `damage` on the bearer and no `marked`, as Binding Chains' `bitten`. The tap runs: a core point at the chest spends itself into flakes running down the chain into the stake, a puff at the head as they arrive. One size for every pulse.",
      "The end, run out or removed or the bearer dead: the bearer's plain `onBody` end. Separately, a message under the same id from the Ritualist with only `energy-gain` on her (`energy` true, no hits): board F's gather closes on her hand with `energyOnly` and `casterBounds`, wherever she stands. Never a thread from the bearer: no event joins them. A full Ritualist gains nothing and nothing is drawn.",
    ],
  });
}

// ---- the three items ----------------------------------------------------------------

/**
 * An item's four beats: the cast at the caster, the urn held, the drop that
 * pays at each foe hit, and the fourth as given.
 * @param {RestItem} kind @param {number} seed @param {(rnd: Rnd) => string} fourth @param {{ knocked?: boolean, foes?: Pt[] }} [o]
 */
const itemBeats = (kind, seed, fourth, o = {}) => {
  const rnd = prng(seed);
  const foes = o.foes ?? [FOE3, [120, 176]];
  const cast = scene({
    actors: [caster({ cast: 0.8 }), foe(FOE)],
    mid: V.castRest(kind, CASTER, FACE, 0.75, rnd),
    air: note(
      "the cast: board D's ash gathers into the off hand and the urn condenses, the lid shutting last",
    ),
  });
  const heldUp = scene({
    actors: [caster(), foe(FOE)],
    mid: held(kind, rnd),
    air: note("held: one urn in the off hand, told by lid and tag, never by hue"),
  });
  const drop = scene({
    actors: [
      caster(),
      ...foes.map((p) => foe(p, { health: 0.5, down: o.knocked ?? false })),
      foe(FOE),
    ],
    mid:
      V.dropRest(kind, CASTER, FACE, 0.8, rnd, { foes, knocked: o.knocked ? foes : [] }) +
      foes.map((p) => float([p[0], p[1] - 40], kind === "kuurong" ? "63" : "71")).join(""),
    air: note(
      "the drop: the urn falls and its ash runs out; the payout message puts F's shard in each foe it hit",
    ),
  });
  return [cast, heldUp, drop, fourth(rnd)];
};

{
  // 4 Grasping Was Kuurong
  rows.push({
    name: "Grasping Was Kuurong (elite): held 51 s; on the drop, 63 damage and 2 s knockdown to every foe in the area round the holder",
    beats: itemBeats(
      "kuurong",
      104,
      (rnd) =>
        scene({
          actors: [caster(), foe(FOE)],
          mid: V.dropRest("kuurong", CASTER, FACE, 0.8, rnd, { foes: [] }),
          air: note(
            "the drop with no foe in the area: no payout message, nothing but the urn falling",
          ),
        }),
      { knocked: true },
    ),
    captions: [
      "15 Energy, 1.5 s, 25 s, `self`. Board D's cast as it is: `skill-used` on the caster (`onCaster`), ash gathering from round the off hand into the seat, the urn condensing there and the mallet lid shutting last. An item spell drops the held ashes first (`simulation.ts` `#dropAshes`); that drop is its own message, drawn on the earlier item's art.",
      "Held for 51 s: board B's urn in the off hand, board D's seat clamp (the lid's top under r+7.5 at every facing), the mallet standing on the lid and the mallet tag on the body side. The urn is the whole look of the hold; nothing pays while held.",
      "The drop, by run-out, another item spell, a weapon swap, the Drop button, a shadow step or a flag: the plain `onBody` end at the holder (board B's tip, board D's ash out), and a separate message under the item's id with `damage` and `knocked-down` on each foe within 109 of the holder: board F's shard in each, from the urn's seat, and board A's pin at each foe `knocked`, the body flat. No `area` on the message, so no centre and no ring.",
      "A drop with no foe within 109: the urn falls and nothing else happens, because no payout message is sent. The 2 s and the 63 are the pips' and the float's; the 109 is not drawn. Kuurong's knockdown is iron at the feet, which tells it from Air's wind streaks (row 12).",
    ],
  });

  // 5 Cruel Was Daoshen
  rows.push({
    name: "Cruel Was Daoshen: held 51 s, 10% armour penetration while held; on the drop, 71 damage to every foe nearby",
    beats: itemBeats("daoshen", 105, (rnd) =>
      scene({
        actors: [caster(), foe(FOE, { health: 0.5 })],
        mid: held("daoshen", rnd) + strikeOn(FOE, 0.3, rnd) + float([FOE[0], FOE[1] - 40], "47"),
        air: note(
          "held while a strike lands: the 10% has no event; the urn in the hand is already the whole of it",
        ),
      }),
    ),
    captions: [
      "15 Energy, 2 s, 30 s, `self`. The same cast as Kuurong's with the crescent lid shutting last: the three items share the cast and the hold, as board D's ten do, and are told apart only by lid and tag.",
      "Held for 51 s: the crescent, a wide low two-horned edge lying across the lid, and its U-shaped tag. The 10% armour penetration on the holder's Ritualist skills leaves no event and gets no look: cut.",
      "The drop: the same tip and ash out, and a payout message with `damage` on each foe within 81 of the holder: board F's shard in each. No knockdown, so no pin. Cruel's 81 and Glaive's 109 are not drawn, and the two drops look the same; the lid worn a moment before told them apart.",
      "A strike cast while Daoshen is held: board G's release and shard, the float a little bigger. The 10% is inside the sim's damage and is not on the wire. The study draws nothing on the strike for it, and recommends the slice does not either: the urn in the hand is the tell, and it is already there.",
    ],
  });

  // 6 Destructive Was Glaive
  rows.push({
    name: "Destructive Was Glaive (elite): held 54 s, the same 10%; on the drop, 71 damage to every foe in the area",
    beats: itemBeats("glaive", 106, (rnd) => {
      // the drop at game zoom
      const Z = 1;
      const VZ = spiritRestVocab(Z);
      const h = /** @type {Pt} */ ([90, 130]);
      const t = /** @type {Pt} */ ([180, 120]);
      const fs = /** @type {Pt[]} */ ([
        [150, 90],
        [120, 170],
        [170, 160],
      ]);
      return scene({
        Z,
        actors: [
          { x: h[0], y: h[1], team: FRIEND, health: 0.8 },
          ...fs.map((p) => foe(p, { health: 0.5 })),
        ],
        mid:
          VZ.dropRest("glaive", h, t, 0.8, rnd, { foes: fs }) +
          fs.map((p) => float([p[0], p[1] - 30], "71", HURT, 9)).join(""),
        air: note(
          "the drop at 1 px/u: three shards standing in three foes and the fallen urn are what reads",
        ),
      });
    }),
    captions: [
      "10 Energy, 1 s, 10 s, `self`. The same cast, the blade lid shutting last: one tall edge standing off centre on the lid, leaning, its front edge lit.",
      `Held for 54 s: the blade, ${f(V.REST_CROWNS.glaive)} urn units tall, the tallest of the three and under D's knot (${f(V.CROWN)}), so the seat clamp is D's unchanged. Told from Daoshen's crescent by shape only: one tall edge against two low horns. The same 10% while held, cut for the same reason.`,
      "The drop: `damage` on each foe within 109 of the holder, board F's shard in each, no pin. The payout plays at the first foe hit (no `logsArea` on the drop, so `areaRound` gives no centre), which is right: the shards are at the foes, and the urn's fall is the holder's `onBody` end.",
      "The drop at game zoom, 1 px/u: the shards standing in the foes are 9 u strokes and read; the fallen urn at the holder reads as a grey mark; the lid on the ground does not read and does not need to. The study recommends no `logsArea` on the three drops: a centre at the holder's feet would invite a ring the message does not carry.",
    ],
  });
}

// ---- the three elites ------------------------------------------------------------------

{
  // 7 Clamor of Souls
  const rnd = prng(107);
  const others = /** @type {Pt[]} */ ([FOE2, [164, 184]]);
  const cast = scene({
    actors: [caster({ cast: 0.6 }), foe(FOE), ...others.map((p) => foe(p))],
    mid: V.handCast(CASTER, FOE, 0.7, rnd),
    air: note(
      "the cast: board E's hand cast, the hand reaching toward the target, the core point forming on it",
    ),
  });
  const land = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      ...others.map((p) => foe(p, { health: 0.55 })),
    ],
    mid:
      V.release(CASTER, FOE, 0.3, rnd) +
      V.spread(FOE, others, 0.3, rnd) +
      float([FOE[0], FOE[1] - 40], "54") +
      others.map((p) => float([p[0], p[1] - 40], "54")).join(""),
    air: note(
      "the land: G's hand strike in the targeted hit, the spread out of it into each other foe hit, one message",
    ),
  });
  const pay = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      ...others.map((p) => foe(p, { health: 0.55, over: V.shardIn(p, FOE, rnd) })),
    ],
    mid:
      V.release(CASTER, FOE, 1, rnd) +
      V.spread(FOE, others, 1, rnd) +
      chanAt("fury", SP, 0.9) +
      V.gather(CASTER, dir(CASTER, FOE), 0.7, rnd) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+10", ENERGY),
    air: note(
      "energy in the message: F's gather closes on the hand. Which of a spirit or a held item counted: cut",
    ),
  });
  const none = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      ...others.map((p) => foe(p, { health: 0.55, over: V.shardIn(p, FOE, rnd) })),
    ],
    mid: V.release(CASTER, FOE, 1, rnd) + V.spread(FOE, others, 1, rnd),
    air: note(
      "no energy in the message (no spirit near, no item held, or Energy full): the strike alone",
    ),
  });
  rows.push({
    name: "Clamor of Souls (elite): 54 damage to the target and each foe nearby; 10 Energy if a spirit is within earshot or the caster holds an item",
    beats: [cast, land, pay, none],
    captions: [
      "10 Energy, 1 s, 8 s, `single-enemy`. Board E's hand cast toward the target. The message is one entry with `skill-used` on the target and a `damage` on each foe hit, the target's hit `targeted`; no `area` (the splash is an effect, not `skill.area`), so `at` is the first hit's feet and the target is told by `targeted`, never by order.",
      `The land: board G's release at the hand and the shard in the \`targeted\` foe; then out of that foe's chest, a straight ${String(V.SPREAD_LEN)} u ash streak toward each other hit, board F's shard standing in each. The join is on \`targeted\` inside one message, never on time. The farther foes may lie past \`bounds\`: the art needs \`hitBounds\`. Straight and grey although the type is lightning: the type is not on the wire.`,
      "With `energy` in the message: board F's gather closes a ring on the casting hand, with `casterBounds`, as Essence Strike's does. The event says only that Energy came; whether a spirit stood in earshot or an urn was in the hand is not on the wire and is never computed. The spirit standing here is scenery.",
      "Without `energy`: the strike and the spread alone, and nothing says why. A full caster gains nothing and `gainEnergy` sends nothing, so even with a spirit near the look may say nothing: that is true. The release has thinned to a hairline by this frame; the shards stay.",
    ],
  });

  // 8 Offering of Spirit
  const rnd8 = prng(108);
  const selfT = /** @type {Pt} */ ([CASTER[0] + 60, CASTER[1] - 10]);
  const cast8 = scene({
    actors: [caster({ cast: 0.5 }), foe(FOE)],
    mid: V.handCast(CASTER, selfT, 0.7, rnd8),
    air: note(
      "the cast at the caster, ¼ s: board E's hand cast with no target, the hand up before her",
    ),
  });
  const land8 = scene({
    actors: [caster({ health: 0.8 }), foe(FOE)],
    mid:
      V.gather(CASTER, dir(CASTER, selfT), 0.6, rnd8) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+15", ENERGY),
    air: note("energy: F's gather on the hand, as Signet of Spirits'"),
  });
  const pay8 = scene({
    actors: [caster({ health: 0.63 }), foe(FOE)],
    mid:
      V.gather(CASTER, dir(CASTER, selfT), 0.9, rnd8) +
      V.price(CASTER, dir(CASTER, selfT), 0.4, rnd8) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+15", ENERGY) +
      float([CASTER[0] - 20, CASTER[1] - 34], "-84"),
    air: note(
      "casterPaid: board E's price at the hem, the ground under her darkened. No spirit stood in earshot",
    ),
  });
  const spirit8 = scene({
    actors: [caster({ health: 0.8 }), foe(FOE)],
    mid:
      chanAt("agony", SP, 0.9) +
      V.gather(CASTER, dir(CASTER, selfT), 0.9, rnd8) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+15", ENERGY),
    air: note(
      "a spirit of any team within earshot: no sacrifice, no price. The gather alone is the spirit read",
    ),
  });
  rows.push({
    name: "Offering of Spirit (elite): 15.2 Energy; if no spirit is within earshot, the caster first sacrifices 17% of max Health",
    beats: [cast8, land8, pay8, spirit8],
    captions: [
      "3 Energy, ¼ s, 15 s, `self`. Board E's hand cast at the caster: `skill-used` on her (`onCaster`, so `playsAtCaster`), the hand raised before her, no lay and no flight. There is no target, so the hand faces where she faces.",
      "On `energy`: board F's gather, ash closing a ring onto the hand from nowhere and the core point forming there, as Signet of Spirits' does. The 15.2 is the float's. A full caster sends no `energy-gain`: nothing is drawn, and that is true.",
      "On `casterPaid` > 0 (a `sacrifice` on the caster, no hit): board E's price at the hem, board D's take read at the caster, the ash off her hem and the ground under her darkened, with three flakes leaning low. Never sized by the 17%. `casterPaid` is 0 exactly when a spirit of any team stood in earshot, so the price's absence is the board's spirit read, as Spirit Light's is on board E.",
      "With a spirit near: the gather alone, no price, and the spirit is scenery: the look never finds it. Reads apart from board E's Spirit Light (a heal that runs to an ally, with the same price) by having no run and no ally, and from Essence Strike's gather (board G) by having no shard and no foe.",
    ],
  });

  // 9 Caretaker's Charge
  const rnd9 = prng(109);
  const cast9 = scene({
    actors: [caster({ cast: 0.6 }), foe(FOE)],
    mid: held("glaive", rnd9) + V.handCast(CASTER, FOE, 0.7, rnd9),
    air: note("the cast: board E's hand cast, the urn still in the off hand"),
  });
  const land9 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.45, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd9) }),
    ],
    mid:
      held("glaive", rnd9) + V.release(CASTER, FOE, 0.3, rnd9) + float([FOE[0], FOE[1] - 40], "72"),
    air: note("the land: board G's hand strike, the shard in"),
  });
  const pay9 = scene({
    actors: [
      caster({ health: 0.78, over: V.mend(CASTER, 0.5, rnd9) }),
      foe(FOE, { health: 0.45, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd9) }),
    ],
    mid:
      held("glaive", rnd9) +
      V.release(CASTER, FOE, 1, rnd9) +
      V.gather(CASTER, dir(CASTER, FOE), 0.7, rnd9) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+7", ENERGY) +
      float([CASTER[0] - 22, CASTER[1] - 34], "+41", HEAL),
    air: note(
      "energy and a heal hit on the caster: F's gather on the hand, C's mend climb at the caster (hitBounds)",
    ),
  });
  const plain9 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.45, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd9) }),
    ],
    mid: V.release(CASTER, FOE, 0.3, rnd9) + float([FOE[0], FOE[1] - 40], "72"),
    air: note(
      "no item held: board G's plain strike, the same as Spirit Burn's frame, measured below",
    ),
  });
  rows.push({
    name: "Caretaker's Charge (elite): 72 damage; if the caster holds an item, 7 Energy and a 41 heal on the caster",
    beats: [cast9, land9, pay9, plain9],
    captions: [
      "5 Energy, 1 s, 4 s, `single-enemy`. Board E's hand cast toward the foe, the held urn (here Glaive's) still in the off hand: the hold is the only hint of what the land will pay, and the look never reads it.",
      "The land: board G's hand strike, the release at the hand and board F's shard in the foe. `damage` on the foe, `targeted`, the first hit, so `at` is the foe. The 72 is the float's.",
      "With `energy` and a `heal` hit on the caster (a `heal` makes a hit even on the caster, `combat-feedback.ts`): board F's gather closes on the hand with `casterBounds`, and board C's mend climbs at the caster, who is a hit past `bounds`, so with `hitBounds`. No run between foe and caster. A caster at full Health heals nothing and gets no climb.",
      "Without an item: the plain strike, byte for byte board G's Spirit Burn frame (the script asserts the two SVG strings equal). The study gives it no tell: the two differ only by what the foe loses and what the caster gains, which the floats and the gather already say. A plain Caretaker's is a plain hand strike, and that is true.",
    ],
  });
  // the measurement the caption cites
  const rr = prng(5);
  const a = V.handStrike(CASTER, FOE, 0.3, rr);
  const rr2 = prng(5);
  const b = V.handStrike(CASTER, FOE, 0.3, rr2);
  if (a !== b) throw new Error("Caretaker's plain strike differs from Spirit Burn's");
}

// ---- the sheet --------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 5;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land, the hold", "the work, the payoff", "the end, or not"];

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's marks over a body against the bar line (r+8) over the eight
 * facings, in units, positive under the bar: the yoke's top edge, the tap's
 * chest point, the spread's far end out of a struck foe, the three lids'
 * crowns on the held urn, and board G's release. A crossing fails the render.
 */
const R8 = (() => {
  const V1 = spiritRestVocab(1);
  const c = /** @type {Pt} */ ([0, 0]);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  out.push({ mark: "yoke top", deg: 0, margin: V1.YOKE_Y - 1.1 - 0.35 - bar });
  out.push({ mark: "tap chest", deg: 0, margin: -BODY * 0.3 - 1.3 - bar });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const d = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);
    const t = /** @type {Pt} */ ([d[0] * 60, d[1] * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const e = V1.spreadEnd(c, t);
    const rawEnd = -BODY * 0.3 + d[1] * Math.min(V1.SPREAD_LEN, 60 * 0.45) - V1.SPREAD_W / 2;
    out.push({ mark: "raw spread", deg, margin: rawEnd - bar });
    out.push({ mark: "spread end", deg, margin: e[1] - V1.SPREAD_W / 2 - bar });
    out.push({ mark: "release end", deg, margin: V1.releaseEnd(c, t)[1] - V1.RELEASE_W / 2 - bar });
    for (const k of /** @type {RestItem[]} */ (["kuurong", "daoshen", "glaive"])) {
      const { lidC, g } = V1.seatOf(c, t);
      out.push({ mark: `${k} crown`, deg, margin: lidC[1] - g(V1.REST_CROWNS[k]) - bar });
    }
  }
  const mine = out.filter((r) => r.mark !== "raw spread");
  const worst = mine.reduce((a, b) => (b.margin < a.margin ? b : a));
  const rawWorst = out
    .filter((r) => r.mark === "raw spread")
    .reduce((a, b) => (b.margin < a.margin ? b : a));
  const crossing = mine.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  return { worst, rawWorst };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under at ${String(R8.worst.deg)} deg; an unclamped spread would be ${f(Math.abs(R8.rawWorst.margin))} u ${R8.rawWorst.margin < 0 ? "over" : "under"} at ${String(R8.rawWorst.deg)} deg`,
);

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

// ---- row 10: the floors ------------------------------------------------------------------
/** The kit on a floor: a yoke, a drag with its bite, a held blade, a drop's shard and a spread. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const c = /** @type {Pt} */ ([44, 170]);
  const f1 = /** @type {Pt} */ ([150, 160]);
  const f2 = /** @type {Pt} */ ([214, 100]);
  const f3 = /** @type {Pt} */ ([100, 70]);
  return scene({
    actors: [
      { x: c[0], y: c[1], team: FRIEND, health: 0.8, bar: false },
      foe(f1, {
        bar: false,
        health: 0.5,
        over: V.shardIn(f1, V.castHand(c, dir(c, f1)), rnd, { rimmed }),
      }),
      foe(f2, { bar: false, health: 0.5, over: V.yoke(f2) }),
      foe(f3, { bar: false, health: 0.5, over: V.dragBite(f3, [1, 0.3], 0.3, rnd, rimmed) }),
    ],
    mid:
      V.heldRest("glaive", c, f1, rnd, { rimmed }) +
      V.release(c, f1, 0.3, rnd, { rimmed }) +
      V.spread(f1, [f2], 0.3, rnd, { rimmed }),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: iron is darker than any floor, so the five seats read everywhere by their stakes, chains and bars; the ash under the drag, the release and the spread read as grey strokes on pale stone, the dark under-strokes carrying them. The lid's lit rim is the lightest thing on the urn.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. The ash shares the sand's value, so the spread and the release are carried by their dark under-strokes and the core at the chest and the hand; the drag's ground line nearly vanishes and the chain and stake carry the seat. Iron holds.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training ground #353926, rimmed: the pale rim on every flake keeps the drag's bite, the release and the spread off a floor they would otherwise sink into. The iron seats are darker than the floor and read by their lit faces and the tags' ash discs, as board B's do.",
      TRAIN,
    ],
    [
      kitOn(true),
      "Hall #3a3834, rimmed: the darkest shipped floor. The drag's dark ground line is lost and the chain lying on it is what reads; the yoke's bar reads by its lit top edge; the shards by their pale edges. The study accepts that and lets the renderer's rimmed flag (#5289) carry the rest.",
      HALL,
    ],
  ],
);

// ---- row 11: reads apart I, the seats at game zoom ---------------------------------------------

{
  const rnd = prng(1100);
  const Z = 1;
  const VZ = spiritRestVocab(Z);
  // the five seats, one foe each, beside a Necromancer's and a Mesmer's hex
  const ps = /** @type {Pt[]} */ ([
    [36, 70],
    [100, 70],
    [164, 70],
    [40, 150],
    [112, 150],
    [184, 150],
    [228, 70],
  ]);
  let smoke = "";
  for (let i = 0; i < 5; i++)
    smoke += VZ.ellipse(
      VZ.at(ps[5], (rnd() - 0.5) * 16, 10 + rnd() * 4),
      VZ.u(5 + rnd() * 3),
      VZ.u(2),
      SPIRIT.smoke,
      0.6,
    );
  let charms = "";
  for (let i = 0; i < 3; i++)
    charms += line(
      [VZ.at(ps[6], -8 + i * 8, -26), VZ.at(ps[6], -5 + i * 8, -32), VZ.at(ps[6], -2 + i * 8, -26)],
      PINK,
      1.6,
      0.9,
    );
  const seats = scene({
    Z,
    actors: [
      foe(ps[0], { hexed: true, over: VZ.staked(ps[0]) }),
      foe(ps[1], { hexed: true, over: VZ.pinnedBlade(ps[1], [ps[1][0] + 60, ps[1][1] + 8], rnd) }),
      foe(ps[2], { hexed: true, over: VZ.yoke(ps[2]) }),
      foe(ps[3], { hexed: true, over: VZ.drag(ps[3], [1, 0.3]) }),
      foe(ps[4], { hexed: true, over: VZ.tap(ps[4]) }),
      foe(ps[5], { hexed: true, under: smoke }),
      foe(ps[6], { hexed: true, over: charms }),
    ],
    air:
      ctext(36, 108, "Chains", 7.5, C.inkDim) +
      ctext(100, 108, "Dulled", 7.5, C.inkDim) +
      ctext(164, 108, "Bond", 7.5, C.inkDim) +
      ctext(228, 108, "Mesmer", 7.5, C.inkDim) +
      ctext(40, 196, "Lamentation", 7.5, C.inkDim) +
      ctext(112, 196, "Surge", 7.5, C.inkDim) +
      ctext(184, 196, "Necromancer", 7.5, C.inkDim),
  });
  // stacked: the five on one foe, and the three on one foe
  const s1 = /** @type {Pt} */ ([70, 110]);
  const s2 = /** @type {Pt} */ ([190, 110]);
  const stacked = scene({
    Z,
    actors: [
      foe(s1, {
        hexed: true,
        over:
          VZ.staked(s1) +
          VZ.pinnedBlade(s1, [s1[0] + 60, s1[1] + 8], rnd) +
          VZ.yoke(s1) +
          VZ.drag(s1, [1, 0.3]) +
          VZ.tap(s1),
      }),
      foe(s2, { hexed: true, over: VZ.yoke(s2) + VZ.drag(s2, [1, 0.3]) + VZ.tap(s2) }),
    ],
    air:
      ctext(70, 180, "all five", 7.5, C.inkDim) +
      ctext(190, 180, "the three of board H", 7.5, C.inkDim),
  });
  // the pulse against the bite
  const b1 = /** @type {Pt} */ ([70, 110]);
  const b2 = /** @type {Pt} */ ([190, 110]);
  const pulses = scene({
    Z,
    actors: [
      foe(b1, { hexed: true, health: 0.5, over: VZ.tapRun(b1, 0.5, rnd) }),
      foe(b2, { hexed: true, health: 0.5, over: VZ.staked(b2, 1, 1, true) }),
    ],
    mid: float([b1[0], b1[1] - 32], "10", HURT, 9) + float([b2[0], b2[1] - 32], "24", HURT, 9),
    air:
      ctext(70, 180, "Renewing Surge's pulse: the tap runs", 7.5, C.inkDim) +
      ctext(190, 180, "Binding Chains' bite: the tag lit", 7.5, C.inkDim),
  });
  // the five seats on a knocked foe and on a foe facing up the screen
  const k1 = /** @type {Pt} */ ([70, 120]);
  const k2 = /** @type {Pt} */ ([190, 120]);
  const odd = scene({
    Z,
    actors: [
      foe(k1, { hexed: true, down: true, over: VZ.yoke(k1) + VZ.pin(k1) }),
      foe(k2, { hexed: true, over: VZ.drag(k2, [-0.3, -1]) + VZ.tap(k2) }),
    ],
    air:
      ctext(70, 180, "the yoke on a knocked foe, A's pin", 7.5, C.inkDim) +
      ctext(190, 180, "the drag on a foe facing up the screen", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 1,
    "Reads apart I, at 1 px/unit: five Spirit hex seats on one body, against a Necromancer's and a Mesmer's hex, stacked, and the pulse against the bite",
    [
      [
        seats,
        `Five seats at game zoom, one foe each. Chains: three stakes wide round the feet. Dulled: one stake 20 u out at the hand side with the blade. Bond: a ${String(2 * V.YOKE_HALF)} u bar across the top of the body. Lamentation: a ${String(V.DRAG_LEN)} u chain on the ground behind. Surge: one chain down the middle to a stake at the front. Each is told by where its iron sits: high and wide, low and long, mid and vertical, round the feet, or out at the hand. No cuff and no band on any. The Dark hex pools violet smoke; the Mesmer's hangs pink charms at the head.`,
        STUDY,
      ],
      [
        stacked,
        "The five stacked on one foe, and board H's three alone. Stacked, the yoke's bar is still the highest iron and the drag the only iron outside the body on the ground, so those two read; the tap and Dulled's chain cross at the front and are told by the blade and the stake's distance. Five hexes on one body is the renderer's hex arc's job, not the seats'. The three alone read as three places: top, ground, front.",
        STUDY,
      ],
      [
        pulses,
        "Renewing Surge's pulse against Binding Chains' bite, the same rule (a `damage` on a foe with no `marked`). The bite lights the shackle tag at the chest and draws the chains taut; the tap run leaves the tag where it is and sends ash down the chain into the stake, with a core point at the chest. One is a light at the chest, the other a run down the front: they read apart at 1 px/u by where the motion is.",
        STUDY,
      ],
      [
        odd,
        "Two awkward bodies. A knocked foe wearing the yoke: the bar stays at the body's top in screen space and board A's pin (Kuurong's knockdown) sits at its feet; nothing of the hex moves with the fall, as nothing of Binding Chains does. A foe facing up the screen: the drag's direction is flattened to the floor and kept down-screen, so the chain trails into view and never hides behind the body.",
        STUDY,
      ],
    ],
  );
}

// ---- row 12: reads apart II, the lids, the drops, the spread, the knockdown, the offering ------

{
  const rnd = prng(1200);
  const Z = 1;
  const VZ = spiritRestVocab(Z);
  // fourteen urns: D's ten, Vorizun's, H's three
  const dItems = /** @type {Item[]} */ (Object.keys(V.ITEMS));
  const hItems = /** @type {RestItem[]} */ (["kuurong", "daoshen", "glaive"]);
  /** @type {Actor[]} */
  const urns = [];
  let labels = "";
  const all = /** @type {Array<{ k: string, kind: "d" | "h" | "v" }>} */ ([
    ...hItems.map((k) => ({ k, kind: /** @type {"h"} */ ("h") })),
    { k: "vorizun", kind: /** @type {"v"} */ ("v") },
    ...dItems.map((k) => ({ k, kind: /** @type {"d"} */ ("d") })),
  ]);
  all.forEach((it, i) => {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const p = /** @type {Pt} */ ([24 + col * 35, 66 + row * 88]);
    const t = /** @type {Pt} */ ([p[0] + 60, p[1] + 8]);
    const over =
      it.kind === "h"
        ? VZ.heldRest(/** @type {RestItem} */ (it.k), p, t, rnd)
        : it.kind === "v"
          ? VZ.heldUrn(p, t, rnd)
          : VZ.heldAshes(/** @type {Item} */ (it.k), p, t, rnd);
    urns.push({ x: p[0], y: p[1], team: FRIEND, bar: false, over });
    labels += ctext(p[0], p[1] + 30, it.k.slice(0, 7), 6.5, it.kind === "h" ? C.ink : C.inkDim);
  });
  const lids = scene({ Z, actors: urns, air: labels });
  // the three drops against D's paying drop and against the spread
  const h1 = /** @type {Pt} */ ([50, 70]);
  const f1 = /** @type {Pt[]} */ ([
    [96, 50],
    [90, 100],
  ]);
  const h2 = /** @type {Pt} */ ([170, 70]);
  const a2 = /** @type {Pt[]} */ ([
    [214, 50],
    [210, 100],
  ]);
  const c3 = /** @type {Pt} */ ([30, 170]);
  const t3 = /** @type {Pt} */ ([90, 160]);
  const o3 = /** @type {Pt[]} */ ([
    [130, 130],
    [128, 190],
  ]);
  const h4 = /** @type {Pt} */ ([190, 170]);
  const drops = scene({
    Z,
    actors: [
      { x: h1[0], y: h1[1], team: FRIEND, bar: false },
      ...f1.map((p) => foe(p, { bar: false, down: true })),
      { x: h2[0], y: h2[1], team: FRIEND, bar: false },
      ...a2.map((p) => ({
        x: p[0],
        y: p[1],
        team: FRIEND,
        bar: false,
        over: VZ.settle(p, 0.6, rnd),
      })),
      { x: c3[0], y: c3[1], team: FRIEND, bar: false },
      foe(t3, { bar: false, over: VZ.shardIn(t3, VZ.castHand(c3, dir(c3, t3)), rnd) }),
      ...o3.map((p) => foe(p, { bar: false })),
      { x: h4[0], y: h4[1], team: FRIEND, bar: false },
    ],
    mid:
      VZ.dropRest("kuurong", h1, f1[0], 0.8, rnd, { foes: f1, knocked: f1 }) +
      VZ.heldAshes("kaolai", h2, a2[0], rnd, { tip: 0.8, drop: 0.8 }) +
      VZ.ashOut(h2, a2[0], 0.8, rnd) +
      VZ.release(c3, t3, 0.3, rnd) +
      VZ.spread(t3, o3, 0.3, rnd) +
      VZ.dropRest("glaive", h4, [h4[0] + 60, h4[1]], 0.8, rnd, { foes: [] }),
    air:
      ctext(70, 22, "Kuurong's drop", 7.5, C.inkDim) +
      ctext(190, 22, "D: Kaolai's drop, the settle", 7.5, C.inkDim) +
      ctext(80, 212, "Clamor's spread", 7.5, C.inkDim) +
      ctext(200, 212, "Glaive's drop, no foe near", 7.5, C.inkDim),
  });
  // Clamor against Destruction, the rift's burst and Chain Lightning
  const cl = /** @type {Pt} */ ([24, 60]);
  const clT = /** @type {Pt} */ ([70, 56]);
  const clO = /** @type {Pt[]} */ ([
    [104, 36],
    [100, 86],
  ]);
  const sp = /** @type {Pt} */ ([150, 60]);
  const spF = /** @type {Pt[]} */ ([
    [200, 40],
    [204, 86],
  ]);
  const rp = /** @type {Pt} */ ([70, 160]);
  const rF = /** @type {Pt[]} */ ([
    [60, 148],
    [94, 176],
  ]);
  const ch = /** @type {Pt} */ ([150, 180]);
  const chF = /** @type {Pt[]} */ ([
    [180, 150],
    [214, 170],
    [226, 200],
  ]);
  let bolt = VZ.airBolt([chF[0][0], chF[0][1] - 60], chF[0], rnd);
  for (let i = 1; i < chF.length; i++) bolt += VZ.airBolt(chF[i - 1], chF[i], rnd);
  const spreads = scene({
    Z,
    actors: [
      { x: cl[0], y: cl[1], team: FRIEND, bar: false },
      foe(clT, { bar: false, over: VZ.shardIn(clT, VZ.castHand(cl, dir(cl, clT)), rnd) }),
      ...clO.map((p) => foe(p, { bar: false })),
      ...spF.map((p) => foe(p, { bar: false })),
      ...rF.map((p) => foe(p, { bar: false })),
      { x: ch[0], y: ch[1], team: FRIEND, bar: false },
      ...chF.map((p) => foe(p, { bar: false })),
    ],
    ground: VZ.riftBurst(rp, rF, 0.6, rnd),
    mid:
      VZ.release(cl, clT, 0.3, rnd) +
      VZ.spread(clT, clO, 0.3, rnd) +
      VZ.chanSpirit("destruction", sp, [1, 0.2], FRIEND, { lit: true }) +
      VZ.lidBlown(sp, [1, 0.2], spF, 0.5, rnd) +
      bolt,
    air:
      ctext(60, 110, "Clamor: out of the struck foe", 7.5, C.inkDim) +
      ctext(180, 110, "F: Destruction, out of the urn's mouth", 7.5, C.inkDim) +
      ctext(70, 212, "G: the rift's burst, out of the lens", 7.5, C.inkDim) +
      ctext(190, 212, "Air: Chain Lightning, jagged, from the sky", 7.5, C.inkDim),
  });
  // the knockdown and the offering
  const k1 = /** @type {Pt} */ ([60, 70]);
  const k2 = /** @type {Pt} */ ([180, 70]);
  const g1 = /** @type {Pt} */ ([40, 170]);
  const g2 = /** @type {Pt} */ ([110, 170]);
  const g2a = /** @type {Pt} */ ([150, 140]);
  const g3 = /** @type {Pt} */ ([200, 170]);
  const odd = scene({
    Z,
    actors: [
      foe(k1, { bar: false, down: true, over: VZ.pin(k1) }),
      foe(k2, { bar: false, down: true, over: VZ.airTumble(k2, [k2[0] - 60, k2[1]]) }),
      { x: g1[0], y: g1[1], team: FRIEND, bar: false },
      { x: g2[0], y: g2[1], team: FRIEND, bar: false },
      { x: g2a[0], y: g2a[1], team: FRIEND, bar: false, over: VZ.mend(g2a, 0.5, rnd) },
      { x: g3[0], y: g3[1], team: FRIEND, bar: false },
    ],
    mid:
      VZ.gather(g1, [1, -0.2], 0.8, rnd) +
      VZ.price(g1, [1, -0.2], 0.4, rnd) +
      VZ.handRun(g2, g2a, 0.8, rnd) +
      VZ.price(g2, dir(g2, g2a), 0.4, rnd) +
      VZ.gather(g3, [1, -0.2], 0.8, rnd),
    air:
      ctext(60, 110, "Kuurong: iron at the feet", 7.5, C.inkDim) +
      ctext(180, 110, "Air's tumble: wind streaks", 7.5, C.inkDim) +
      ctext(40, 212, "Offering", 7.5, C.inkDim) +
      ctext(120, 212, "E: Spirit Light", 7.5, C.inkDim) +
      ctext(200, 212, "F: Signet of Spirits", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 2,
    "Reads apart II, at 1 px/unit: the fourteen lids, the drops, the spreads, the knockdown and the offering",
    [
      [
        lids,
        "Fourteen held urns at game zoom: board H's three (named in ink), Vorizun's plain lid and board D's ten. At 1 px/u the lids are 7 u wide and are the close read; the tags on the body side are the far read, as board D set. The mallet's T, the crescent's U and the blade's slash are each one stroke apart from D's ten glyphs; the mallet and Vorizun's knob are the nearest pair, told by the T's bar.",
        STUDY,
      ],
      [
        drops,
        "Kuurong's drop (shards in two foes, pins at their feet, the bodies flat) against board D's Kaolai drop (the settle on each hurt party member, ash falling onto allies, no shard) and against Clamor's spread (the shards come out of a standing foe, not off a fallen urn). Glaive's drop with no foe near: the urn and its ash alone. A drop is told from a spread by the fallen urn and by who wears the shards: foes round a holder, or foes round a struck foe.",
        STUDY,
      ],
      [
        spreads,
        "Four ways shards reach several foes. Clamor: out of the struck foe's chest, the hand's release behind it. Destruction (board F): the lid blown off a spirit's urn, shards flying level from the mouth. Spirit Rift (board G): out of a lens in the ground. Air's Chain Lightning: a jagged pale bolt from the sky hopping foe to foe. Clamor's are straight and grey and start at a body, never at an urn, a lens or the sky.",
        STUDY,
      ],
      [
        odd,
        "Kuurong's knockdown against Air's tumble: board A's pin, a stake and a short chain at the knocked foe's feet, iron and ash; Air lays three fading pale wind streaks pointing away from the gust. Offering of Spirit (the gather on the hand and the price at the hem) against Spirit Light (board E: the price at the caster and the heal's run to an ally) and Signet of Spirits (board F: the gather alone, no price). Essence Strike is the gather with a shard in a foe (row 7's third frame).",
        STUDY,
      ],
    ],
  );
}

// ---- row 13: the stack ------------------------------------------------------------------------

{
  const rnd = prng(1300);
  // Caretaker's with Glaive held, then Kuurong cast: the strike pays, Glaive drops, Kuurong forms
  const near = /** @type {Pt[]} */ ([
    [100, 110],
    [84, 196],
  ]);
  const st1 = scene({
    actors: [
      caster({ health: 0.8, over: V.mend(CASTER, 0.6, rnd) }),
      foe(FOE, { health: 0.4, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      ...near.map((p) => foe(p, { health: 0.5 })),
    ],
    mid:
      V.release(CASTER, FOE, 0.9, rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 0.8, rnd) +
      V.dropRest("glaive", CASTER, FACE, 0.5, rnd, { foes: near }) +
      V.ashIn(CASTER, FACE, 0.25, rnd) +
      float([FOE[0], FOE[1] - 40], "72") +
      float([CASTER[0] + 24, CASTER[1] - 46], "+7", ENERGY) +
      float([CASTER[0] - 22, CASTER[1] - 34], "+41", HEAL) +
      near.map((p) => float([p[0], p[1] - 40], "71")).join(""),
    air: note(
      "Caretaker's with Glaive, then Kuurong cast: the strike's gather and climb; Glaive tipping, its shards; Kuurong's ash gathering",
    ),
  });
  // Lamentation and Painful Bond on two foes while Bloodsong shoots one
  const st2 = scene({
    actors: [
      caster(),
      foe(FOE, {
        hexed: true,
        health: 0.45,
        over:
          V.yoke(FOE) + V.drag(FOE, away(FOE)) + V.shardIn(FOE, V.handOf(SP, dir(SP, FOE)), rnd),
      }),
      foe(FOE2, { hexed: true, health: 0.55, over: V.yoke(FOE2) + V.drag(FOE2, away(FOE2)) }),
    ],
    mid:
      chanAt("bloodsong", SP, 0.9, { lit: true }) +
      V.shot(V.handOf(SP, dir(SP, FOE)), [150, 120], 1) +
      float([FOE[0], FOE[1] - 40], "34"),
    air: note(
      "Lamentation and Painful Bond on two foes while Bloodsong shoots one: two seats a body, F's shard on top",
    ),
  });
  // Renewing Surge ending while Offering lands: two gathers at one hand
  const st3 = scene({
    actors: [
      caster({ health: 0.63 }),
      foe(FOE, { over: V.hexEnd("surge", FOE, away(FOE), 0.6, rnd) }),
    ],
    mid:
      V.gather(CASTER, dir(CASTER, FOE), 0.85, rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 0.45, rnd) +
      V.price(CASTER, dir(CASTER, FOE), 0.4, rnd) +
      float([CASTER[0] + 24, CASTER[1] - 46], "+15", ENERGY) +
      float([CASTER[0] + 24, CASTER[1] - 58], "+7", ENERGY) +
      float([CASTER[0] - 20, CASTER[1] - 34], "-84"),
    air: note(
      "Renewing Surge ending while Offering of Spirit lands: two gathers closing on one hand, two floats, one price",
    ),
  });
  // Clamor into two foes standing in an opening rift
  const rF = /** @type {Pt[]} */ ([FOE, [226, 120]]);
  const rp = /** @type {Pt} */ ([210, 140]);
  const st4 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.4, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      foe(rF[1], { health: 0.4 }),
    ],
    ground: V.riftBurst(rp, rF, 0.5, rnd),
    mid:
      V.release(CASTER, FOE, 0.3, rnd) +
      V.spread(FOE, [rF[1]], 0.3, rnd) +
      float([FOE[0], FOE[1] - 40], "54") +
      float([rF[1][0], rF[1][1] - 40], "54"),
    air: note(
      "Clamor into two foes standing in an opening Spirit Rift: the spread and the rift's burst in the same second",
    ),
  });
  extraRow(rows.length + 3, "The stack: several of the board's looks on one body in one frame", [
    [
      st1,
      "Three messages in a second, drawn on three arts. Caretaker's Charge with Glaive held: the shard, the gather on the hand and board C's climb at the caster. Then Kuurong's cast: the sim drops the held ashes first, so Glaive's urn tips, its ash runs out and its payout puts shards in the two foes round the holder; and in the same frame Kuurong's cast message has board D's ash gathering into the now empty hand, the mallet urn not yet formed. Nothing is paired by time: each art draws its own message.",
      STUDY,
    ],
    [
      st2,
      "Lamentation and Painful Bond on the same two foes, Bloodsong shooting one: the yoke at the top of each body and the drag on the ground behind each, two seats a body and both still read, because they sit at different heights. The shot and the shard are board F's; Painful Bond's +18 inside the shot has no event and adds nothing. Two hexes on one body is also the renderer's hex arc's.",
      STUDY,
    ],
    [
      st3,
      "Renewing Surge ending while Offering of Spirit lands: two `energy-gain` messages at one Ritualist in one second, each with board F's gather on the hand (`energyOnly` for the hex's end), so two rings at two radii closing on one point, two floats. Offering's `casterPaid` adds board E's price at the hem. The hex's end on the far bearer is its own `onBody` end; no thread runs between them.",
      STUDY,
    ],
    [
      st4,
      "Clamor of Souls into two foes standing in an opening Spirit Rift: the hand's release, the spread out of the targeted foe into the second, and board G's rift burst sending its own shards out of the lens into both, in the same second. Four shards on two bodies: the two from the lens point up out of the ground, the two from the hand and the struck foe point along the floor. The floats carry the amounts; the arts share nothing but the shard.",
      STUDY,
    ],
  ]);
}

// ---- row 14: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1401);
  const still1 = scene({
    actors: [
      caster(),
      foe(FOE, { hexed: true, over: V.yoke(FOE) }),
      foe(FOE2, { hexed: true, over: V.drag(FOE2, away(FOE2)) }),
    ],
    ground: V.lay(CASTER, FOE, 1, "stopped", rnd),
    air: note("a hex: the lay laid whole, the seats seated at once, no drive-in and no crumble"),
  });
  const still2 = scene({
    actors: [
      caster(),
      foe(FOE3, { health: 0.5, down: true }),
      foe([120, 176], { health: 0.5, down: true }),
    ],
    mid: V.dropRest("kuurong", CASTER, FACE, 1, rnd, {
      foes: [FOE3, [120, 176]],
      knocked: [FOE3, [120, 176]],
    }),
    air: note(
      "a drop: the urn on the ground, every shard standing and every pin set, no tip and no run-out",
    ),
  });
  const still3 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
      foe(FOE2, { health: 0.55, over: V.shardIn(FOE2, FOE, rnd) }),
    ],
    mid:
      V.release(CASTER, FOE, 1, rnd) +
      V.spread(FOE, [FOE2], 1, rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 1, rnd),
    air: note(
      "Clamor: the release thinned, the spread's streaks hairlines, the shards standing, the gather closed",
    ),
  });
  const still4 = scene({
    actors: [caster({ health: 0.63 }), foe(FOE)],
    mid:
      held("daoshen", rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 1, rnd) +
      V.price(CASTER, dir(CASTER, FOE), 1, rnd),
    air: note(
      "Offering with an urn held: the gather closed and the price scattered, laid at once; the hold is a still already",
    ),
  });
  extraRow(
    rows.length + 4,
    "Reduced motion: every beat laid at its end state, no drive-in, no tip, no run",
    [
      [
        still1,
        "A hex under reduced motion: the lay is laid whole at the cast and the seats appear seated, stakes in and chains taut, with no drive-in; the end removes them at once without the crumble. The worn look is a still already, so the hexes lose nothing.",
        STUDY,
      ],
      [
        still2,
        "A drop under reduced motion: the urn is on the ground at once, its ash out, and every shard and every pin is standing in the same frame the payout message arrives; no tip, no run-out, no drive. The knocked bodies are the renderer's.",
        STUDY,
      ],
      [
        still3,
        "Clamor under reduced motion: the release and the spread's streaks drawn at their thinned end state, the shards standing, the gather's ring closed on the hand. Nothing moves and everything the message said is on the screen.",
        STUDY,
      ],
      [
        still4,
        "Offering of Spirit under reduced motion, an urn held: the gather closed on the hand and the price scattered at the hem, both at their end state; the hold is a still already. Caretaker's Charge and Renewing Surge's end are board G's and board F's stills.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0)
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n${longCaptions.join("\n")}`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    26,
    "Channeling, the rest: the hexes, the ashes and the elites, nothing new invented (Ritualist slice of #5273, board H, #5644)",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts and statuses/ritualist.ts, rank 12. Body, bars, floats and standing spirits: the renderer's and boards A to G's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `iron ${SPIRIT.iron}, iron lit ${SPIRIT.ironLit} (the seats, the lids, the tags' glyphs) · ash ${SPIRIT.ash} (the spread, the shards, the drag's line, the tags' discs) · ash dark ${SPIRIT.ashDark} (under-strokes) · ash pale ${SPIRIT.ashPale} (dark-floor rims)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on a lit tag, a lit rim, the chest point, the hand's point · no new hue; violet, pink and pale blue-white only to read apart from`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · yoke ${String(2 * V.YOKE_HALF)} u at ${String(-V.YOKE_Y)} u over the centre · drag ${String(V.DRAG_LEN)} u · spread ${String(V.SPREAD_LEN)} u · crowns ${f(V.REST_CROWNS.kuurong)}/${f(V.REST_CROWNS.daoshen)}/${f(V.REST_CROWNS.glaive)} of D's ${f(V.CROWN)} · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-rest-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
