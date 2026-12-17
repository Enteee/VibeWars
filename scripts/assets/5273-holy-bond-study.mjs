// Holy, the Protection Prayers reversals, bonds and maintained
// enchantments: the signature study for Monk slice 4 of #5273, board B of
// three (A is the shields and the caps, C the cleanses, the pacts and
// Rebirth). Row 0 is what this board adds to the Holy family language on
// top of board A's guard: the hook (a reversal, a short guard whose
// blow-side end curls inward to a held drop), the patch (Reverse Hex),
// the knot (a bond, with Life Bond's leash), the barrier (the armor band
// closed), the attunement, the keel, the sieve and the draft, and the one
// new beat, the turn: a blow caught by the hook falls as the worn board's
// answer on the chest. Then twelve skills, four beats each: the cast, the
// worn look, the beat and the end or the case that tells the skill apart.
// Then the kit on four floors, the reads-apart panels with a 4v4 at game
// zoom, and the stack with reduced motion, no caster in view, and after
// the ends.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19. Worn marks stay inside
// r+6. Which beats are events and which are intent is in the doc: the
// reversals' heals are skill-less heal events in the attacker's message
// (a client-side join, no impact), Spirit Bond's and Zealous Benediction's
// are their own impacts, Life Bond's half is a plain damage on the Monk,
// Life Barrier's and Purifying Veil's ends are events the renderer does
// not read yet, and the passive marks send nothing.
//
// Run: node scripts/assets/5273-holy-bond-study.mjs
// Writes docs/art/5273-holy-bond-study.png and prints its byte size.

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
import { holyBondVocab } from "./holy-bond-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyBondVocab(S);
const K2 = holyBondVocab(2.4); // the close-ups
const K19 = holyBondVocab(1.9); // the 1.9x panels
const K1 = holyBondVocab(1); // game zoom

const { u, BODY, TAU, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY, HOLY, TONE, R, castGlow, fallen } = K;

const BRASS = TONE.brass;
const VIOLET = TONE.violet;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, flat?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return fallen([x, y], o.team);
  let s = o.under ?? "";
  if (o.flat !== undefined) return s + o.flat + (o.over ?? "");
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.elite) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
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
      const a = (i / 6) * TAU + TAU / 12;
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
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean, flat?: string }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** A mark placed on an actor. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

/** A friendly body at `b` with `health` wearing `marks`. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ally = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, health }, ...marks);
/** An enchanted friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ench = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** A hexed friendly body (Reverse Hex's target). @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexed = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd */
const monk = (b, t, rnd, k = 0.6, banked = 0, health = 0.9) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      health,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );
/** The Monk after the cast, no glow. @param {Pt} b */
const monkIdle = (b, banked = 0, health = 0.9) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** A hit on a body: the renderer's generic strike, a white pin and a short ring. @param {Pt} b */
const hit = (b) => disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) + K.shockRing(b, 12, 0.5);

/** The renderer's upkeep mote for a maintained enchantment. @param {Pt} b */
const kept = (b, Z = S) => mark((Z === S ? K : Z === 2.4 ? K2 : K19).upkeep(b));
/** The renderer's number over a head, as a Mark. @param {Pt} b @param {string} s */
const num = (b, s, fill = "#ffffff") => mark(K.figureText(b, s, fill));
/** The Monk's hand, where the cast glow and the returns end. @param {Pt} b */
const hand = (b) => /** @type {Pt} */ ([b[0] + R * 0.9, b[1] - R * 0.5]);
/** Mark of Protection's cost on the Monk: Protection Prayers disabled, a hushed grey hand. @param {Pt} b */
const disabledHand = (b) => {
  const h = hand(b);
  return mark(
    disc(h[0], h[1], u(2.6), K.HUSH, 0.8) +
      disc(h[0], h[1], u(1.2), "#2a2f36", 0.8) +
      line(
        [
          [h[0] - u(1.8), h[1] - u(1.8)],
          [h[0] + u(1.8), h[1] + u(1.8)],
        ],
        "#2a2f36",
        u(0.7),
        0.9,
      ),
  );
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const FOE = /** @type {Pt} */ ([212, 98]);
const ATT = /** @type {Pt} */ ([176, 104]); // a foe adjacent to the ally, swinging

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  const b = /** @type {Pt} */ ([125, 118]);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  rows.push({
    name: "The bond language: the hook and its drop, the patch, the knot and the leash, the barrier, the attunement, the keel, the sieve, the draft; the turn",
    beats: [
      scene({
        Z: 2.4,
        actors: [ench(b, 0.9, K2.hook(b))],
        air: limitRing(b, 2.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, K19.hook(trio[0], { long: true })),
          ench(trio[1], 0.9, K19.patch(trio[1])),
          ench(trio[2], 0.9, K19.knot(trio[2], { leash: true })),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, K19.barrier(trio[0])),
          ench(trio[1], 0.9, K19.attune(trio[1])),
          ench(trio[2], 0.9, K19.keel(trio[2])),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(trio[0], 0.9, K19.sieve(trio[0])),
          ench(trio[1], 0.9, K19.draft(trio[1])),
          ally(trio[2], 0.95, K19.turn(trio[2], 67, 0.6, rnd)),
        ],
      }),
    ],
    captions: [
      "2.4x: the hook, a reversal worn. Board A's guard from the heart side over the top, but its blow side curls inward past the rim and ends in a held drop: a white point in a gold halo. Same light, same r+1 rim, same 2 u; the curl is the whole difference. Inside the dashed r+6",
      "1.9x: Mark of Protection's long hook, its curl carried down to the chest; the patch, Reverse Hex's one soft square on the rim at the hex slot's side; the knot, two short strokes crossed at the top rim with a white point, Life Bond's leash a stub toward the Monk",
      "1.9x: the barrier, board A's armor band closed round the whole body with a thin white heart; the attunement, Faith's inner mote arc for heals up and a hushed grey stroke at the weapon hand for damage down; the keel, the guard on the bottom rim: more under you",
      "1.9x: the sieve, the guard as five dots, conditions fall through; the draft, three motes in a V above the head, the sky open for the next enchantment; the turn: the drop opening on the chest, an 80 blow turned at the cap, 67 is 7.7 u; smaller blows turn smaller",
    ],
  });
}

// 1 Reversal of Fortune --------------------------------------------------------------------
{
  const rnd = prng(100);
  rows.push({
    name: "Reversal of Fortune: 0.25 s cast, 5 energy, 2 s; 8 s: the next damage is dropped and heals up to 67",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.75, K.hook(ALLY, { k: 0.5 })),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.75, K.hook(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.9, K.turn(ALLY, 67, 0.6, rnd), num(ALLY, "+67", HOLY.light)),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.75, K.hookFading(ALLY, 0.7)), plain(FOE)],
      }),
    ],
    captions: [
      "the hand, a quarter second: the hook forms half lit, the drop last. The fastest Protection cast after Shielding Hands; the hook is on the body before the cast bar is gone, so the shape must read at half light",
      "worn: the hook, ±50° off the top, the blow side curled in to the held drop. A guard says 'this may not land'; the curl says 'what lands is turned'. Nothing on the chest yet: the drop is a promise, not a heal",
      "the beat, the turn: an 80 blow is dropped (no red, no number) and the drop opens on the chest at the cap, 67 is 7.7 u, white heart, 0.6 s. The heal is min(blow, cap): a 45 blow turns 45 at 6.5 u. The brass ring goes: the status is spent. Deep Wound shrinks it",
      "the end unspent, 8 s without a blow: the hook thins and goes in 400 ms, the drop with it, nothing on the chest. The same fade as board A's guards. A reversal that never turned a blow leaves no mark",
    ],
  });
}

// 2 Life Sheath (elite) -------------------------------------------------------------------
{
  const rnd = prng(200);
  rows.push({
    name: "Life Sheath: 0.25 s cast, 5 energy, 2 s; removes 1 condition; 8 s: the next damage is dropped and heals up to 84",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.65, mark(K.smudgeLift(ALLY, 0.6, 0, rnd)), K.hook(ALLY, { k: 0.5 })),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.65, K.hook(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.85, K.turn(ALLY, 84, 0.6, rnd), num(ALLY, "+84", HOLY.light)),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.75, K.hook(ALLY, { k: 0.5 })),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand: the condition lifts off as the smudge the statuses board gave Smite Condition, grey-brown curling up, and the hook forms under it. Two things in one quarter second, the cleanse first: the hook is only lit once the smudge is off",
      "worn: Reversal's hook, no more. The elite is in the title, not on the body; two hooks on two allies read the same, as two 50% guards do. What tells Sheath apart is the first beat and the size of the turn",
      "the beat: a 120 blow is dropped whole and the turn stops at the cap, 84, 8.7 u, a unit wider than Reversal's; a blow under 84 turns as itself. The heal is a skill-less heal event in the attacker's message, no impact: the renderer joins it to the hook",
      "the case, no condition to remove: the cast is the hook alone, no smudge, the same panel as Reversal's cast. The cleanse is a beat that happens or does not; the hook does not change for it",
    ],
  });
}

// 3 Mark of Protection (elite) --------------------------------------------------------------
{
  const rnd = prng(300);
  rows.push({
    name: "Mark of Protection: 0.25 s cast, 10 energy, 15 s; 10 s: every hit heals up to 49 instead; your Protection Prayers are disabled 5 s",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.6, K.hook(ALLY, { k: 0.5, long: true })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.9),
          ench(ALLY, 0.6, K.hook(ALLY, { long: true })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.75, K.turn(ALLY, 49, 0.6, rnd, true), num(ALLY, "+49", HOLY.light)),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER), disabledHand(CASTER)),
          ench(ALLY, 0.6, K.hook(ALLY, { long: true })),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand: the long hook forms, the curl carried on down to the chest, the drop at its end. Half lit at the quarter second like Reversal's; the tail is what the eye catches first, a line from the rim into the body",
      "worn, 10 s: the long hook. The curl does not end at the rim, it reaches the chest: every hit for ten seconds is turned, not the next one. Longest tail on this board, still inside the body, nothing past r+6",
      "the beat: a 60 hit turns at the cap, 49, 6.7 u; a 30 hit turns 30, 5.7 u. The hook stays, brass ring and all: the Mark is not spent, ten of these in ten seconds. Each heal is a skill-less heal event in the attacker's message, joined to the hook as Reversal's",
      "the case, on the Monk: their Protection Prayers are disabled for 5 s. The skill-disabled event reaches the client as a greyed bar; here a hushed grey hand with a dark cross, so the panel says it. On the ally nothing changes",
    ],
  });
}

// 4 Reverse Hex ----------------------------------------------------------------------------
{
  const rnd = prng(400);
  rows.push({
    name: "Reverse Hex: 0.25 s cast, 10 energy, 10 s; removes 1 hex, and if one came off: 9 s, the next damage is reduced by 41",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          hexed(ALLY, 0.6, mark(K.hexLift(ALLY, 0.6, 0, rnd)), K.patch(ALLY, 0.5)),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.6, K.patch(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.55, K.patch(ALLY, 1, 1), mark(hit(ALLY)), num(ALLY, "-9")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), plain(ALLY, C.friend, 0.6), plain(FOE)],
      }),
    ],
    captions: [
      "the hand: the hex lifts as the statuses board's hex lift, the violet bar going up and off, and the patch forms on the rim at the hex slot's side, half lit. A cleanse first, then a small worn mark: the order Life Sheath has",
      "worn, 9 s: the patch, a soft gold square 1.7 u on the rim at the slot the hex left, white heart. Not a guard: it has no arc. A square among arcs, because it is one hit's worth and not a chance",
      "the beat: a 50 blow lands for 9 and the patch pops: it grows 60% and goes, the brass ring with it. Intent: the reduction is a status field read at the hit and the end is the status row's; the renderer shows the small number and the patch gone",
      "the case, no hex on the ally: the cast lands and nothing forms. No patch, no brass ring, the cast glow alone. The status only applies if a hex came off, so a Reverse Hex on a clean body is 10 energy for the glow",
    ],
  });
}

// 5 Spirit Bond ----------------------------------------------------------------------------
{
  const rnd = prng(500);
  rows.push({
    name: "Spirit Bond: 0.25 s cast, 10 energy, 5 s; 8 s: each time a foe deals 50 or more, heals 78, ten times",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ench(ALLY, 0.7, K.knot(ALLY, { k: 0.5 })),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.7, K.knot(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(
            ALLY,
            0.75,
            K.knot(ALLY, { flare: 1 }),
            K.answer(ALLY, 78, 0.6, rnd),
            mark(hit(ALLY)),
            num(ALLY, "-60  +78", HOLY.light),
          ),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.55, K.knot(ALLY), mark(hit(ALLY)), num(ALLY, "-30")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
    ],
    captions: [
      "the hand: the knot ties at the top rim half lit, the white point last. A quarter second, like the hooks; what forms is two crossed strokes, not an arc, so a Spirit Bond and a Reversal on two allies never read as one",
      "worn, 8 s: the knot, two 2.6 u strokes crossed at the top rim, a white point where they meet. The blow is not stopped or turned: it lands whole, and the bond answers. So no guard, no hook: a knot that holds",
      "the beat: a 60 blow lands, the white strike and number, and the knot flares 40% wider while the answer opens on the chest, 78 is 8.3 u. This heal is the trigger's own: an impact under monk.spirit-bond with healed, so the bloom needs no join",
      "the case: a 30 blow. Under 50, so nothing: the knot still, the number alone, no bloom. Ten heals and the knot goes with the brass ring. Spirit Bond here counts heals, not attacks, and only damage from a foe",
    ],
  });
}

// 6 Life Bond -------------------------------------------------------------------------------
{
  const rnd = prng(600);
  rows.push({
    name: "Life Bond: 2 s cast, 10 energy, maintained, another ally; half of each attack's damage goes to you, reduced by 25",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.4),
          ench(ALLY, 0.8, K.knot(ALLY, { k: 0.5, leash: true })),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.8, K.knot(ALLY, { leash: true }), kept(ALLY)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER, 1), num(CASTER, "-5")),
          ench(
            ALLY,
            0.7,
            K.knot(ALLY, { leash: true, flare: 1 }),
            kept(ALLY),
            mark(hit(ALLY)),
            num(ALLY, "-30"),
          ),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY) + K.pull(ALLY, CASTER, 0.5, rnd),
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER, 1), num(CASTER, "-5")),
          ench(
            ALLY2,
            0.7,
            K.knot(ALLY2, { leash: true, flare: 1 }),
            kept(ALLY2),
            mark(hit(ALLY2)),
            num(ALLY2, "-30"),
          ),
          plain(FOE),
        ],
        air: K.blowLine(FOE, ALLY2) + K.pull(ALLY2, CASTER, 0.7, rnd),
      }),
    ],
    captions: [
      "the hand, 2 s: the slow cast, the knot ties with a leash, a stub of three motes on its Monk side. The leash is what makes it Life Bond at the cast: a knot with a thread to someone",
      "worn, maintained: the knot with the leash, the renderer's upkeep mote at the upper left of the ally, and the Monk's banked hand, one mote for one bond. The leash points the Monk's way whatever side they stand",
      "the beat: a 60 attack lands for 30, and the other half travels the leash as a thread of motes with one dark bead, from the knot to the Monk's hand, where 5 arrives after the 25 off. The Monk's half is a plain damage on the Monk, no skill id: the thread is a client join",
      "the case, at range: the ally across the panel, the thread 70 u long, the bead two thirds along. The one mark on this board that leaves the body, and it leaves only at the beat, for 300 ms, and only toward the Monk. Spells do not pull: attacks only",
    ],
  });
}

// 7 Life Barrier (elite) ----------------------------------------------------------------------
{
  const rnd = prng(700);
  rows.push({
    name: "Life Barrier: 2 s cast, 15 energy, 5 s, maintained, another ally; damage taken reduced 44%; ends when you fall below half health",
    elite: true,
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.4), ench(ALLY, 0.8, K.barrier(ALLY, 0.5)), plain(FOE)],
      }),
      scene({
        actors: [monkIdle(CASTER, 1), ench(ALLY, 0.8, K.barrier(ALLY), kept(ALLY)), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.72, K.barrier(ALLY, 1.3), kept(ALLY), mark(hit(ALLY)), num(ALLY, "-28")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
      scene({
        actors: [
          monkIdle(CASTER, 0, 0.4),
          ally(ALLY, 0.65, K.barrier(ALLY, 1, 0.8), mark(hit(ALLY)), num(ALLY, "-28")),
          plain(ATT),
        ],
        air: K.blowLine(ATT, ALLY),
      }),
    ],
    captions: [
      "the hand, 2 s: the band closes round the body from the top, half lit. Board A's armor band was a partial arc behind a guard; here it is the whole ring and the whole mark, nothing on the top rim",
      "worn, maintained: the barrier, the deeper gold band 1.3 u at r−1.3 u closed, a thin white heart, and the upkeep mote. The band reads as armor on board A and here; a closed band is more of it",
      "the beat: a 50 blow lands for 28 and the band brightens for 250 ms, no point, no rays: nothing was blocked. Intent: the multiplier is a status field, nothing is sent. The renderer shows the small number and the still band",
      "the end, the Monk below half: the band cracks in four places and goes with the brass ring and the mote; the hit that ends it is still reduced. The renderer does not read its status-removed yet: the crack is intent, the end the plain fade",
    ],
  });
}

// 8 Life Attunement -------------------------------------------------------------------------
{
  const rnd = prng(800);
  rows.push({
    name: "Life Attunement: 2 s cast, 10 energy, maintained; healing on the ally ×1.43, their weapon damage ×0.7",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.4), ench(ALLY, 0.6, K.attune(ALLY, 0.5)), plain(FOE)],
      }),
      scene({
        actors: [monkIdle(CASTER, 1), ench(ALLY, 0.6, K.attune(ALLY), kept(ALLY)), plain(FOE)],
      }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9, 1),
          ench(
            ALLY,
            0.85,
            K.attune(ALLY),
            kept(ALLY),
            K.answer(ALLY, 143, 0.5, rnd),
            num(ALLY, "+143", HOLY.light),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.6, K.attune(ALLY), kept(ALLY)),
          wear(plain(FOE), mark(hit(FOE)), num(FOE, "-14", K.HUSH)),
        ],
        air: K.blowLine(ALLY, FOE),
      }),
    ],
    captions: [
      "the hand, 2 s: Faith's inner mote arc forms under the top rim and the grey stroke settles at the weapon hand, lower right. Two marks for two halves of one trade",
      "worn, maintained: the attunement, the mote arc inside the rim (heals up, Aura of Faith's mark on board A without its guard) and the hushed grey stroke on the rim at the weapon hand (damage down), with the upkeep mote",
      "the beat, a heal: a 100 heal lands as 143, the healing board's bloom at 11.9 u instead of 9.6. The mark adds nothing to it: the raise is the heal's own healedFor on the heal's own hit, as Faith's is. No event of its own",
      "the case, the ally swings: a 20 roll lands for 14 on the foe, the number in the hush grey. Attack skill bonuses are not touched, only the weapon roll. Intent, no event: the grey stroke is the only tell that a swing came up short",
    ],
  });
}

// 9 Vital Blessing --------------------------------------------------------------------------
{
  const rnd = prng(900);
  rows.push({
    name: "Vital Blessing: 0.75 s cast, 10 energy, 2 s, maintained; +168 maximum health",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.7), ench(ALLY, 0.8, K.keel(ALLY, 0.5)), plain(FOE)],
      }),
      scene({
        actors: [monkIdle(CASTER, 1), ench(ALLY, 0.8, K.keel(ALLY), kept(ALLY)), plain(FOE)],
      }),
      scene({
        actors: [monkIdle(CASTER, 1), ench(ALLY, 0.62, K.keel(ALLY), kept(ALLY)), plain(FOE)],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.8, K.keel(ALLY, 0.4)), plain(FOE)] }),
    ],
    captions: [
      "the hand, three quarters of a second: the keel forms on the bottom rim, half lit. A guard turned under the body: it shields nothing, it carries more",
      "worn, maintained: the keel, the guard's ±45° on the bottom rim at r+1, 2 u, white heart, with the upkeep mote. The only Protection mark that lives below the body's middle, so it stacks under any guard without touching it",
      "the land: the same 400 health is now 400 of 568, and the bar shows it: 0.8 becomes 0.62 with no number and no bloom. Nothing is sent; the renderer draws the bar from the health it already has. The keel is the reason the bar moved",
      "the end, the Monk lets it go: the keel thins and fades, the mote and the brass ring go, and the bar climbs back to 0.8 for the same health. No bloom and no heal: health never changed, the ceiling did",
    ],
  });
}

// 10 Purifying Veil ------------------------------------------------------------------------
{
  const rnd = prng(1000);
  rows.push({
    name: "Purifying Veil: 1 s cast, 5 energy, 6 s, maintained; conditions on the ally run out 41% faster; removes 1 condition when it ends",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), ench(ALLY, 0.7, K.sieve(ALLY, 0.5)), plain(FOE)],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(ALLY, 0.7, K.sieve(ALLY), kept(ALLY), mark(K.smudgeLift(ALLY, 0, 0, rnd))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER, 1),
          ench(
            ALLY,
            0.7,
            K.sieve(ALLY, 1, 0.6),
            kept(ALLY),
            mark(K.smudgeLift(ALLY, 0.35, 0, rnd)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.7, K.sieve(ALLY, 0.4), mark(K.smudgeLift(ALLY, 0.85, 0, rnd))),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "the hand, 1 s: five dots light along the top rim where a guard would run, half lit, the middle one first. The same ±45° as the 50% guard, as dots: a guard you can fall through",
      "worn, maintained: the sieve, five 1.2 u dots at r+1 across the top rim, white hearts, with the upkeep mote. A condition on the body is the statuses board's grey-brown smudge sitting low; here it waits under the sieve",
      "the beat, a condition running out faster: every dot lets a mote fall while a condition is on the body, and the smudge lifts early, a third of the way up at what would be its half. Intent: the faster clock is a status field, nothing is sent",
      "the end: the veil goes and takes one condition with it: the smudge lifts off whole as the dots fade. Its status-removed, the one event this skill sends, is not read by the renderer yet: the lift is intent, the end the plain fade",
    ],
  });
}

// 11 Air of Enchantment (elite) ------------------------------------------------------------
{
  const rnd = prng(1100);
  rows.push({
    name: "Air of Enchantment: 0.25 s cast, 5 energy, 8 s, another ally; 9 s: enchantments cast on them cost 10 less",
    elite: true,
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), ench(ALLY, 0.8, K.draft(ALLY, 0.5)), plain(FOE)],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.8, K.draft(ALLY)), plain(FOE)] }),
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.95),
          ench(ALLY, 0.8, K.draft(ALLY, 1, 1), K.guard(ALLY, 0.5, { k: 0.6 })),
          plain(FOE),
        ],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.8, K.draft(ALLY, 0.3)), plain(FOE)] }),
    ],
    captions: [
      "the hand, a quarter second: three motes rise above the head in a V, half lit, the middle one lowest at r+4.2 u, the outer two at r+5.8 u. The highest marks on this board, still inside r+6",
      "worn, 9 s: the draft, three motes in a V above the head joined by a faint line, the sky open. Not a guard, not a knot: it stands above the rim, where nothing else on this board goes, so it stacks over all of them",
      "the beat, another enchantment cast on them: a thread runs from the middle mote down to the brass ring for 250 ms as Guardian forms under it. The discount is paid at the Monk's cast and sends nothing: the thread is a client join on the cast's own marked hit",
      "the end, 9 s: the three motes dim and go, the line between them first. A fade like the guards', higher up. Nothing arrives; the status row's own end",
    ],
  });
}

// 12 Zealous Benediction (elite) -----------------------------------------------------------
{
  const rnd = prng(1200);
  rows.push({
    name: "Zealous Benediction: 0.75 s cast, 10 energy, 4 s; heals 150, and if the ally is below half health you gain 7 energy",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.7), plain(ALLY, C.friend, 0.3), plain(FOE)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.answer(ALLY, 150, 0.5, rnd), num(ALLY, "+150", HOLY.light)),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER), num(CASTER, "+7", CAST_FILL)),
          ally(ALLY, 0.6, K.answer(ALLY, 150, 1.2, rnd)),
          plain(FOE),
        ],
        air: K.zeal(ALLY, CASTER, rnd),
      }),
      scene({
        actors: [monkIdle(CASTER), ally(ALLY, 0.95, K.answer(ALLY, 150, 1.2, rnd)), plain(FOE)],
      }),
    ],
    captions: [
      "the hand, three quarters of a second: a plain heal's cast, the glow on the hand toward an ally at 30%. No worn mark will form: this is the one skill on this board that leaves nothing on the body",
      "the land: the healing board's bloom at 150, 12.3 u, the widest heal in Protection, white heart, 0.6 s. The heal is the skill's own impact under monk.zealous-benediction with healed; the bloom is healedFor through the healing ladder",
      "the beat, below half: seven energy's worth of motes fly back from the ally's chest to the Monk's hand, the healing board's return with one more mote, and +7 in the cast-bar blue over the Monk. The energy rides the same impact; the return is drawn from it",
      "the case, above half: the bloom lands and nothing comes back. The settle on the chest is all that remains at 0.6 s. The return is the tell that the ally was in danger: a Monk reading the field sees who was low from who paid them back",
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
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "worn", "the beat", "the end / the case"];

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
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, row.captions[bi]);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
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
    const x = LEFT + bi * (PW + GAP);
    checkCaption(ri, bi, cap);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

// ---- the extra rows ------------------------------------------------------------------

/** The kit: a Barrier, a Reversal under a swing, a Life Bond with its leash, a Veil, on one floor. */
const kitOn = () =>
  scene({
    actors: [
      ench(CASTER, 0.9, K.barrier(CASTER), kept(CASTER)),
      ench(ALLY, 0.9, K.hook(ALLY)),
      ench(ALLY2, 0.8, K.knot(ALLY2, { leash: true }), kept(ALLY2), K.sieve(ALLY2)),
      plain(FOE),
    ],
    air: K.blowLine(FOE, ALLY),
  });

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(),
      "heavenly ground #e8dfc8: the hard case. The gold halos go to the floor's value; the white hearts of the hook, the knot and the sieve carry, and the barrier's deeper gold carries best. The drop's white point is the smallest thing here and it holds",
      HEAVENLY,
    ],
    [
      kitOn(),
      "snow #7d8a8e: the gold-white reads warm against the cold grey; every mark carries whole. The leash's three motes are the finest mark on this board and snow is where they are clearest",
      SNOW,
    ],
    [
      kitOn(),
      "wet sand #878472: the floor is nearly the light's hue. The white hearts do the work and the barrier's deeper gold still separates from the sand; the leash's motes thin, the knot's point does not",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #3f6b3a: the dark floor, the easy case. Everything carries; the upkeep motes at the upper left and the brass rings are the brightest things on the field after the hearts",
      TRAIN,
    ],
  ],
);

// Reads apart
{
  const rnd = prng(1400);
  const trio = /** @type {Pt[]} */ ([
    [45, 135],
    [125, 135],
    [205, 135],
  ]);
  const F = /** @type {Pt[]} */ ([
    [40, 150],
    [80, 120],
    [120, 160],
    [160, 128],
  ]);
  const E = /** @type {Pt[]} */ ([
    [205, 90],
    [232, 130],
    [200, 170],
    [236, 196],
  ]);
  extraRow(
    rows.length + 1,
    "Reads apart: the top-rim marks, the points, the 4v4 at game zoom, the bands",
    [
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.9, K19.guard(trio[0], 0.5)),
            ench(trio[1], 0.9, K19.hook(trio[1])),
            ench(trio[2], 0.9, K19.sieve(trio[2])),
          ],
        }),
        "1.9x: the 50% guard, the hook, the sieve: one arc, one arc that curls to a drop, five dots. Three marks on the same ±45° of the top rim, one each per family question: may it land, what happens when it does, how long does it stay",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.9, K19.knot(trio[0])),
            ench(trio[1], 0.9, K19.lamp(trio[1], "fill")),
            ench(trio[2], 0.9, K19.patch(trio[2])),
          ],
        }),
        "1.9x: the knot, the worn board's lamp, the patch: a crossed point on the top rim, a point at the heart side inside the rim, a square on the rim off to the right. Three small bright things, three places, three shapes",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ench(F[0], 0.9, K1.barrier(F[0]), kept(F[0], 1)),
            ench(F[1], 0.9, K1.hook(F[1])),
            ench(F[2], 0.8, K1.knot(F[2], { leash: true }), kept(F[2], 1)),
            ench(F[3], 0.9, K1.draft(F[3])),
            plain(E[0]),
            plain(E[1]),
            wear(plain(E[2]), mark(K1.castGlow(E[2], F[2], rnd))),
            plain(E[3]),
          ],
          air: K1.blowLine(E[1], F[1]) + K1.pull(F[2], F[0], 0.5, rnd),
        }),
        "the 4v4 at game zoom (1 px/u), HALL dark: a Barrier, a Reversal under a swing, a Life Bond pulling to the Monk under a cast, an Air. At 14 px the band, the curl, the crossed point and the V above the head are each one bright stroke",
        HALL,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            ench(trio[0], 0.9, K19.guard(trio[0], 0.75, { armor: true })),
            ench(trio[1], 0.9, K19.barrier(trio[1])),
            ench(trio[2], 0.9, K19.keel(trio[2])),
          ],
        }),
        "1.9x: Deflection's guard with its armor band, the barrier, the keel. A band behind an arc, a band alone and closed, an arc alone and below. Armor is the deeper gold inside the rim, a guard the light on it: the two never swap",
        STUDY,
      ],
    ],
  );
}

// The stack
{
  const rnd = prng(1500);
  const b = /** @type {Pt} */ ([125, 118]);
  const OFF = /** @type {Pt} */ ([-60, 150]); // the Monk off the left edge of the panel
  extraRow(
    rows.length + 2,
    "The stack: five bonds on one body; the turn on reduced motion; no caster in view; after the ends",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(
              b,
              0.9,
              K2.hook(b),
              K2.knot(b, { leash: true }),
              K2.barrier(b),
              K2.keel(b),
              K2.draft(b),
              kept(b, 2.4),
            ),
          ],
          air: limitRing(b, 2.4),
        }),
        "2.4x: Reversal, Life Bond, Life Barrier, Vital Blessing, Air of Enchantment on one body. The knot sits on the hook's heart-side end, the hook's curl clear of it; the band inside, the keel below, the draft above; one upkeep mote for the three maintained",
        STUDY,
      ],
      [
        scene({
          actors: [
            monkIdle(CASTER),
            ally(ALLY, 0.9, K.turn(ALLY, 67, 1, rnd), num(ALLY, "+67", HOLY.light)),
            plain(ATT),
          ],
          air: K.blowLine(ATT, ALLY),
        }),
        "reduced motion: the turn as a still. The hook lit at full with no flare, the bloom standing at full size on the chest for 0.6 s and gone, no settle motes drifting. The leash's bead on Life Bond does not travel: it sits at the Monk's hand for the 300 ms",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(
              ALLY,
              0.7,
              K.knot(ALLY, { leash: true, flare: 1 }),
              kept(ALLY),
              mark(hit(ALLY)),
              num(ALLY, "-30"),
            ),
            plain(ATT),
          ],
          air: K.blowLine(ATT, ALLY) + K.pull(ALLY, OFF, 0.4, rnd),
        }),
        "no caster in view: the Monk is off the left edge and Life Bond's thread leaves the panel toward them, the bead on it. The worn marks need no caster; the pull is the one beat that points at one, and it goes where the Monk is, on screen or not",
        STUDY,
      ],
      [
        scene({
          actors: [monkIdle(CASTER), ally(ALLY, 0.9, K.answer(ALLY, 67, 1.6, rnd)), plain(FOE)],
        }),
        "after the ends: the body plain, the brass ring gone, the last settle of a turn drifting on the chest at 1.6 of its life. Nothing stays: no stake ring, no stain, no band. A Protection body a second after its last enchantment is any body",
        STUDY,
      ],
    ],
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Holy (Monk Protection Prayers): signature study for Monk slice 4 of #5273, board B of three, reversals, bonds and the maintained, twelve skills, 1.4 px/unit",
    13,
  ) +
  text(
    LEFT,
    38,
    "a reversal is a hook: a guard whose blow side curls in to a held drop; the blow it catches falls as the answer on the chest. A bond is a knot, armor closed a barrier",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (every heart, the drop) · light #ffe9b0 (hook, knot, patch, keel, sieve) · armor band #e8c060 (barrier) · mote #ffd978 (attunement, draft, leash) · hush #7c8794 · blood #c84a4a (the bead)",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "hook at r+1 u, 2 u, from −50° over the top to +32°, curl 2.2 u inward, drop 1.4 u; long hook's tail to the chest · patch 1.7 u square at +40° · knot two 2.6 u strokes, point 1 u · barrier 1.3 u at r−1.3 u",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "keel ±45° on the bottom rim · sieve five 1.2 u dots · draft motes at r+4.2 and r+5.8 u · turn bloom 4 u + 1 per 18 health · pull 7 motes, one bead, 300 ms · nothing past r+6, no ray, no edge",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const { out, bytes } = render("5273-holy-bond-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
