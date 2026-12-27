// Dark souls study: Soul Reaping and the two gazes, the last Necromancer
// board of #5273. Twelve skills: the nine of Soul Reaping, the two with no
// attribute (Gaze of Contempt, Grenth's Balance) and Vital Transfer.
//
// Row 0 is the family language: Blood takes the blood, a maroon thread to
// the hand; Soul Reaping takes the soul, a pale wisp to the eyes, and only
// on a real gain. Then twelve skills, four beats each. Then the kit on four
// floors, the marks read apart at 2.4x, the stack, a 4v4 and reduced motion,
// and the eyes on a standing figure.
//
// Bodies are the renderer's: 14 u, 1.4 px per unit, the health bar at
// r+8..r+12, the brass enchantment ring at r+3.25, the violet hex halo over
// the bar. Nothing worn reaches past r+6.
//
// Run: node scripts/assets/5273-dark-souls-study.mjs (inkscape and magick)
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import {
  C,
  body,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { darkSoulsVocab } from "./dark-souls-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkSoulsVocab(S);
const K2 = darkSoulsVocab(2.4); // the close-ups
const K1 = darkSoulsVocab(1); // game zoom
const { BODY, TAU, DARK, BRASS, GOLD, PALE, TRAIN, HALL, WET_SAND, HEAVENLY, chest, brow } = K;

const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, small?: boolean }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * `elite` adds #5274's gold edge at r+5 (an elite status's first second).
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + K.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, bar?: boolean }} Actor */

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
/** Over-body art as a mark. */
const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
/** Under-body art as a mark. */
const under = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: s, over: "" });
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** An enchanted friendly body at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const ench = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, enchanted: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/** A point to the caster's left, where a self cast's smoke goes. @param {Pt} c */
const selfward = (c) => /** @type {Pt} */ ([c[0] - 60, c[1] + 6]);
// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([178, 112]);
const ALLY = /** @type {Pt} */ ([168, 150]);
const NEAR_A = /** @type {Pt} */ ([206, 62]); // foes nearby the one who dies
const NEAR_B = /** @type {Pt} */ ([224, 158]);
const NEAR_C = /** @type {Pt} */ ([136, 176]);
/** The chest of the foe once fallen. */
const FELL = /** @type {Pt} */ ([FOE[0], FOE[1] + 6 * S + BODY * S * 0.15]);

/** The Necromancer's hand toward `t`, where a thread lands. @param {Pt} t */
const offHandToward = (t) => K.hand(CASTER, t);

/** The Necromancer, plain or enchanted. @param {Mark[]} marks */
const me = (/** @type {number} */ health, ...marks) =>
  wear(plain(CASTER, C.friend, health), ...marks);
/** The Necromancer wearing an enchantment. @param {Mark[]} marks */
const meEnch = (/** @type {number} */ health, ...marks) => ({ ...ench(CASTER, ...marks), health });
/** A corpse of `team` at `b`. @param {Pt} b */
const corpse = (b, team = C.foe) => ({ ...plain(b, team), down: true, bar: false });
/** The beam from the Necromancer's eyes to a chest. @param {Pt} to */
const gaze = (to, a = 1) => K.gazeBeam(K.eyes(CASTER, to), chest(to), 2.2, a);
/** The cast: smoke at the hand toward `to`, over a cast bar. @param {Pt} to @param {Rnd} rnd */
const cast = (to, rnd, k = 0.6, health = 0.8) => ({
  actor: casting(CASTER, C.friend, k, health),
  air: K.castSmoke(CASTER, to, rnd),
});

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const pb = /** @type {Pt} */ ([125, 125]);
  rows.push({
    name: "The souls: Blood goes to the hand, a soul goes to the eyes, and only when something was gained",
    beats: [
      scene({
        actors: [me(0.8), plain(FOE, C.foe, 0.6)],
        air: K.lifeThread(chest(FOE), offHandToward(FOE), rnd),
      }),
      scene({
        actors: [me(0.8), wear(plain(FOE, C.foe, 0.4), over(K.torn(FOE)))],
        air: K.flight(chest(FOE), brow(CASTER), 0.6),
      }),
      scene({
        actors: [
          me(0.95, over(K.soulEyes(CASTER))),
          wear(plain(FOE, C.foe, 0.4), over(K.torn(FOE, 0.4))),
        ],
      }),
      scene({
        Z: 2.4,
        actors: [wear(plain(pb, C.friend), over(K2.soulEyes(pb) + K2.torn(pb)))],
        air: limitRing(pb, 2.4) + K2.barLine(pb),
      }),
    ],
    captions: [
      "Blood, for contrast: the maroon thread with droplets, from the foe's chest to the hand (#5332). Angorodon's Gaze and nobody else on this board draws it",
      "the soul: a pale wisp torn from the chest, a hollow ring where it was, its smoke behind it. Pale is energy on every Dark board; it is never maroon and never Ether's blue",
      "the arrival: both eyes light pale under the brow, 300 ms. It plays only on `energy` or the Necromancer's own `healed`; nothing gained, nothing flies",
      "the places (2.4x): the eyes and the hollow on the flat disc this board uses. The dashed ring is r+6, the dashed line r+8, where the bar starts. In play the eyes go by height, not radius: row 16",
    ],
  });
}

// 1 Signet of Sorrow -------------------------------------------------------------------
{
  const rnd = prng(101);
  const c = cast(FOE, rnd);
  rows.push({
    name: "Signet of Sorrow: the foe weeps their soul",
    beats: [
      scene({ actors: [c.actor, plain(FOE)], air: c.air }),
      scene({ actors: [me(0.8), wear(plain(FOE, C.foe, 0.7), over(K.tears(FOE, 0.4)))] }),
      scene({ actors: [me(0.8), wear(plain(FOE, C.foe, 0.55), over(K.tears(FOE, 1)))] }),
      scene({
        actors: [
          me(0.8),
          corpse(NEAR_C),
          wear(plain(FOE, C.foe, 0.55), over(K.tears(FOE, 1, 0.5))),
        ],
      }),
    ],
    captions: [
      "the cast, 1 s: the family's smoke at the hand. A signet on this board has no band of its own",
      "the one hit: two pale tears start at the eyes, 150 ms in",
      "and run the height of the body, 400 ms. Damage only: nothing comes back, so nothing flies to the Necromancer",
      "beside a corpse it looks the same: the instant recharge sends no event, so the bar tells it. The tears fade in place, 200 ms",
    ],
  });
}

// 2 Signet of Lost Souls ---------------------------------------------------------------
{
  const rnd = prng(102);
  const c = cast(FOE, rnd, 0.8, 0.5);
  rows.push({
    name: "Signet of Lost Souls: the soul of a failing foe; a healthy one keeps it",
    beats: [
      scene({ actors: [c.actor, plain(FOE, C.foe, 0.35)], air: c.air }),
      scene({
        actors: [me(0.5), wear(plain(FOE, C.foe, 0.35), over(K.torn(FOE)))],
        air: K.flight(chest(FOE), brow(CASTER), 0.55),
      }),
      scene({
        actors: [
          me(0.75, over(K.soulEyes(CASTER))),
          wear(plain(FOE, C.foe, 0.35), over(K.torn(FOE, 0.4))),
        ],
      }),
      scene({ actors: [me(0.5), wear(plain(FOE, C.foe, 0.9), over(K.bare(FOE, rnd)))] }),
    ],
    captions: [
      "the cast is 1/4 s: the casting board's short beat, smoke at the hand and gone",
      "the payoff (`healed` or `energy` on the Necromancer): one wisp torn out, 350 ms on its way. One wisp for both gains, never two",
      "it arrives at the eyes. The foe's bar has not moved: the signet does no damage",
      "nothing gained (`emptyTarget`): a shut puff on the chest, no pale in it. Whether the foe was over half is the server's; the look says only that nothing came",
    ],
  });
}

// 3 Gaze of Contempt -------------------------------------------------------------------
{
  const rnd = prng(103);
  const c = cast(FOE, rnd);
  rows.push({
    name: "Gaze of Contempt: every enchantment drops at a look, and nothing comes back",
    beats: [
      scene({ actors: [c.actor, { ...plain(FOE), enchanted: true }], air: c.air }),
      scene({
        actors: [me(0.8), wear(plain(FOE), over(K.motes(FOE, 3, 0.1, rnd)))],
        air: gaze(FOE),
      }),
      scene({
        actors: [
          me(0.8),
          wear(plain(FOE), under(K.pool(FOE, 0.9, 0.7)), over(K.motes(FOE, 3, 1, rnd))),
        ],
        air: gaze(FOE, 0.3),
      }),
      scene({
        actors: [me(0.8), wear(plain(FOE, C.foe, 0.4), over(K.bare(FOE, rnd)))],
        air: gaze(FOE),
      }),
    ],
    captions: [
      "the cast, 2 s: smoke at the hand; the foe wears the brass ring",
      "the gaze, eyes to chest, 200 ms, as Vampiric Gaze casts it. The brass ring is gone and stands as motes, one per enchantment lost (`removedEnchantments`), four at most",
      "the motes drop to the ground, 400 ms. They fall; none goes to the Necromancer, whose eyes stay dark",
      "nothing lost (`emptyTarget`): the gaze and the shut puff. No enchantment and under half look the same: the frame cannot tell them apart",
    ],
  });
}

// 4 Angorodon's Gaze -------------------------------------------------------------------
{
  const rnd = prng(104);
  const c = cast(FOE, rnd, 0.6, 0.5);
  const h = offHandToward(FOE);
  rows.push({
    name: "Angorodon's Gaze: the blood to the hand, and the soul too if the Necromancer is suffering",
    beats: [
      scene({ actors: [c.actor, plain(FOE)], air: c.air }),
      scene({
        actors: [me(0.5), plain(FOE, C.foe, 0.6)],
        air: gaze(FOE) + K.lifeThread(chest(FOE), h, rnd, { k: 0.5 }),
      }),
      scene({ actors: [me(0.7), plain(FOE, C.foe, 0.6)], air: K.lifeThread(chest(FOE), h, rnd) }),
      scene({
        actors: [
          me(0.7, over(K.bleedCue(CASTER, rnd))),
          wear(plain(FOE, C.foe, 0.6), over(K.torn(FOE))),
        ],
        air: K.lifeThread(chest(FOE), h, rnd) + K.flight(chest(FOE), brow(CASTER), 0.62, 22),
      }),
    ],
    captions: [
      "the cast, 1 s",
      "the gaze, then the life thread sets out from the chest while the beam fades",
      "the steal alone: the maroon thread to the hand and its pulse. Blood's own look, on purpose",
      "with `energy`: the wisp flies over the thread, bowed high so the two part, one to the hand, one to the eyes. The Necromancer's condition shows on their body; the art never asks for it",
    ],
  });
}

// 5 Grenth's Balance -------------------------------------------------------------------
{
  const rnd = prng(105);
  const c = cast(FOE, rnd, 0.8, 0.3);
  rows.push({
    name: "Grenth's Balance: one pour, from the richer to the poorer, whichever way that runs",
    beats: [
      scene({ actors: [c.actor, plain(FOE, C.foe, 0.95)], air: c.air }),
      scene({ actors: [me(0.3), plain(FOE, C.foe, 0.95)], air: K.pour(FOE, CASTER, rnd, 0.6) }),
      scene({ actors: [me(0.62), plain(FOE, C.foe, 0.62)], air: K.pour(FOE, CASTER, rnd) }),
      scene({ actors: [me(0.62), plain(FOE, C.foe, 0.62)], air: K.pour(CASTER, FOE, rnd) }),
    ],
    captions: [
      "the cast, 1/4 s. An elite: the renderer lays its gold sigil under the Necromancer (#5274), and the board adds nothing to it",
      "the foe had more: they lose (`healthLost`), the Necromancer is `healed`. A wide smoke pour with three souls on it, chest to chest, never the eyes: this is a scale, not a take",
      "it lands with a swell at the taker's chest, 500 ms in all. The hollow is left on the giver",
      "the Necromancer had more: the same pour the other way, the same size. The hits give the direction; the amount is on the bars. Equal Health sends nothing and draws nothing",
    ],
  });
}

// 6 Foul Feast -------------------------------------------------------------------------
{
  const rnd = prng(106);
  const c = cast(ALLY, rnd, 0.8, 0.5);
  const sick = over(K.bleedCue(ALLY, rnd) + K.poisonCue(ALLY));
  const mine = over(K.bleedCue(CASTER, rnd) + K.poisonCue(CASTER));
  const to = offHandToward(ALLY);
  const beads = (/** @type {number[]} */ at) =>
    at
      .map((q) => K.lerp(chest(ALLY), to, q))
      .map((p) => K.litDisc(p, 3.4))
      .join("");
  rows.push({
    name: "Foul Feast: the ally's sickness is drawn off and eaten",
    beats: [
      scene({ actors: [c.actor, wear(plain(ALLY, C.friend, 0.6), sick)], air: c.air }),
      scene({
        actors: [me(0.5), plain(ALLY, C.friend, 0.6)],
        air: K.giftThread(chest(ALLY), to, rnd, 1, false) + beads([0.3, 0.6]),
      }),
      scene({
        actors: [me(0.6, mine), plain(ALLY, C.friend, 0.6)],
        air: K.flight(chest(ALLY), brow(CASTER), 0.6, 14),
      }),
      scene({ actors: [me(0.75, mine, over(K.soulEyes(CASTER))), plain(ALLY, C.friend, 0.6)] }),
    ],
    captions: [
      "the cast, 1/4 s, on an ally with Bleeding and Poison; both cues are the body's own",
      "a smoke thread from the ally's chest to the hand, one dark clot on it for each condition moved (`removedIds`), four at most, 300 ms",
      "the conditions are on the Necromancer now, by their own cues. Then one wisp, for one summed heal and the energy",
      "it arrives. Nothing to take: the ally has no hit, the thread is not drawn. Disease's half recharge is the bar's",
    ],
  });
}

// 7 Reaper's Mark ----------------------------------------------------------------------
{
  const rnd = prng(107);
  const c = cast(FOE, rnd);
  rows.push({
    name: "Reaper's Mark: a sickle laid on the foe; it reaps when they fall",
    beats: [
      scene({
        actors: [
          c.actor,
          { ...hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.sickle(FOE, 0.5))), elite: true },
        ],
        air: c.air,
      }),
      scene({ actors: [me(0.8), hexed(FOE, K.hex(FOE), over(K.sickle(FOE)))] }),
      scene({
        actors: [me(0.8), corpse(FOE)],
        air: K.torn(FELL) + K.flight(chest(FELL), brow(CASTER), 0.6, 14),
      }),
      scene({ actors: [me(0.8, over(K.soulEyes(CASTER))), corpse(FOE)] }),
    ],
    captions: [
      "the mark forms, 300 ms: the curses' leech at the shoulder, and the blade drawn from the crown down, with the elite's gold edge for the first second",
      "worn, 30 s: a crescent down the left half of the body, pale on its cutting edge. It is on the body, not over it, so the bar is clear",
      "the foe dies wearing it: the wisp leaves the corpse. The message has `energy` and no hit (`energyOnly`); which body it was is the renderer's own look-back (see the doc)",
      "it arrives at the eyes. No enemy corpse is used up. A Necromancer with full Energy gains nothing: no message, no wisp. Run out or removed: the curses' fade",
    ],
  });
}

// 8 Icy Veins --------------------------------------------------------------------------
{
  const rnd = prng(108);
  const c = cast(FOE, rnd);
  const near = [NEAR_A, NEAR_B, NEAR_C];
  rows.push({
    name: "Icy Veins: pale veins over the foe; at their death the soul bursts into those nearby",
    beats: [
      scene({
        actors: [
          c.actor,
          { ...hexed(FOE, K.hex(FOE, { k: 0.5 }), over(K.paleVeins(FOE, 0.5))), elite: true },
        ],
        air: c.air,
      }),
      scene({ actors: [me(0.8), hexed(FOE, K.hex(FOE), over(K.paleVeins(FOE)))] }),
      scene({
        ground: K.soulBurst(FOE, near, 0.6),
        actors: [me(0.8), corpse(FOE), ...near.map((p) => plain(p, C.foe, 0.8))],
      }),
      scene({
        ground: K.soulBurst(FOE, near, 1),
        actors: [
          me(0.8),
          corpse(FOE),
          ...near.map((p) => wear(plain(p, C.foe, 0.45), over(K.darkPulse(chest(p), 7)))),
        ],
      }),
    ],
    captions: [
      "the hit lands and the veins branch out from the heart, 300 ms, with the elite's gold edge",
      "worn, 30 s: five pale veins to the rim. No frost, no blue: cold is the chill board's, and no field says cold",
      "the foe dies wearing it: a ring opens at the corpse, a soul runs low along the ground to each foe hit, 300 ms",
      "each takes it at the feet and pulses once. Nothing goes to the Necromancer: this one gives nothing back",
    ],
  });
}

// 9 Wail of Doom -----------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Wail of Doom: the price, and a foe hollowed out",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.8, 0.7), K.price(CASTER, 2, rnd, 0.7)),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [me(0.7), { ...hexed(FOE, K.hex(FOE), over(K.hollow(FOE, 0.5))), elite: true }],
      }),
      scene({ actors: [me(0.7), hexed(FOE, K.hex(FOE), over(K.hollow(FOE)))] }),
      scene({ actors: [me(0.7), wear(plain(FOE), K.sink(FOE, 0.5), over(K.hollow(FOE, 1, 0.4)))] }),
    ],
    captions: [
      "the price, two droplets off the hand, then the smoke: a 1/4 s cast. Both are the cast's (`priced`), so the price is paid before the hex lands",
      "the mouth opens on the chest, 200 ms: this hex lasts five seconds, so it is there at once, under the elite's gold edge",
      "worn: a black mouth with a lit lip, three wails hanging from it. The largest dark thing any hex puts on a body, since it is the worst one",
      "the end: the leech sinks and the mouth fades with it, 300 ms. That every attribute is 0 is on no field: the mark is the whole tell",
    ],
  });
}

// 10 Masochism -------------------------------------------------------------------------
{
  const rnd = prng(110);
  const c = casting(CASTER, C.friend, 0.6);
  const rise = /** @type {Pt} */ ([CASTER[0], CASTER[1] - K.R * 0.58]);
  rows.push({
    name: "Masochism: a soul coiled round the heart, fed by every price",
    beats: [
      scene({
        actors: [wear(c, over(K.coil(CASTER, 0.5))), plain(FOE)],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({ actors: [meEnch(0.8, over(K.coil(CASTER))), plain(FOE)] }),
      scene({
        actors: [
          meEnch(0.7, K.price(CASTER, 2, rnd, 0.7), over(K.coil(CASTER, 1, 0.5))),
          hexed(FOE, K.hex(FOE), over(K.hollow(FOE))),
        ],
        air: K.wisp(K.lerp(chest(CASTER), rise, 0.5), [0, -1], 0.9),
      }),
      scene({
        actors: [
          meEnch(0.7, over(K.coil(CASTER) + K.soulEyes(CASTER))),
          hexed(FOE, K.hex(FOE), over(K.hollow(FOE))),
        ],
      }),
    ],
    captions: [
      "the cast on oneself, 1 s: the coil winds in",
      "worn, 30 s: a pale turn and a half round the heart, under the brass ring",
      "a sacrifice, here Wail of Doom's price: the spell's droplets fall and the soul lifts from the heart, 250 ms. The message is `energyOnly`",
      "it reaches the Necromancer's own eyes and the coil is whole again. It never leaves the body. The end is the plain fade",
    ],
  });
}

// 11 Hexer's Vigor ---------------------------------------------------------------------
{
  const rnd = prng(111);
  const c = casting(CASTER, C.friend, 0.8, 0.5);
  rows.push({
    name: "Hexer's Vigor: two souls held at the hips, let go by the wrong skill",
    beats: [
      scene({
        actors: [wear(c, over(K.hipSouls(CASTER, 0.5))), plain(FOE)],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({ actors: [meEnch(0.7, over(K.hipSouls(CASTER))), hexed(FOE, K.hex(FOE))] }),
      scene({
        actors: [me(0.8, over(K.hipSouls(CASTER, 1, 0.7))), plain(FOE)],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({ actors: [me(0.8, over(K.hipSouls(CASTER, 0.4))), plain(FOE)] }),
    ],
    captions: [
      "the cast on oneself, 1/4 s",
      "worn, 10 s: a soul at each hip, tails up the flanks. A hex leaves them where they are",
      "a skill that is no hex ends it (`spentBy`): both tear off outward and down, 300 ms, so the foe sees the healing stop",
      "run out or stripped: they fade where they are, 300 ms. The regeneration is the bar's",
    ],
  });
}

// 12 Vital Transfer --------------------------------------------------------------------
{
  const rnd = prng(112);
  const to = offHandToward(ALLY);
  rows.push({
    name: "Vital Transfer: Blood's price and Blood's gift; no soul in it",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.5, 0.7), K.price(CASTER, 2, rnd, 0.7)),
          plain(ALLY, C.friend, 0.3),
        ],
        air: K.castSmoke(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [me(0.7), plain(ALLY, C.friend, 0.3)],
        air: K.giftThread(to, chest(ALLY), rnd, 0.6, false),
      }),
      scene({
        actors: [me(0.7), wear(plain(ALLY, C.friend, 0.6), over(K.darkPulse(chest(ALLY), 7)))],
        air: K.giftThread(to, chest(ALLY), rnd, 1, false),
      }),
      scene({ actors: [me(0.7), plain(ALLY, C.friend, 0.6)] }),
    ],
    captions: [
      "the price, two droplets for a tenth, then the smoke, 1 s: the cast's own (`priced`), so it plays whether or not the ally can be healed",
      "the gift thread, maroon droplets on it, from the hand to the ally, 300 ms",
      "it lands with one pulse at the chest. Blood, so to the chest and never the eyes",
      "nothing is worn and nothing stays",
    ],
  });
}

// ---- the extra rows -------------------------------------------------------------------

/** The kit on one floor: a flight from a sickled foe, a hollowed foe, a burst at a corpse, a coil. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const N = /** @type {Pt} */ ([46, 112]),
    A = /** @type {Pt} */ ([170, 76]),
    B = /** @type {Pt} */ ([222, 92]),
    X = /** @type {Pt} */ ([120, 172]),
    Y = /** @type {Pt} */ ([190, 170]);
  const s = scene({
    ground: K.soulBurst(X, [Y], 1),
    actors: [
      ench(N, over(K.coil(N) + K.soulEyes(N, 0.8))),
      hexed(A, K.hex(A), over(K.sickle(A) + K.torn(A))),
      hexed(B, K.hex(B), over(K.hollow(B))),
      corpse(X),
      wear(plain(Y, C.foe, 0.5), over(K.tears(Y))),
    ],
    air:
      K.flight(chest(A), brow(N), 0.6) +
      K.darkSmoke([N[0] + 24, N[1] + 6], 2, N[1] + 20, rnd, 0.4, rim),
  });
  K.rimOn.value = was;
  return s;
};

/** A 4v4 at game zoom, 1 px per unit. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const n1 = P(50, 80),
    n2 = P(56, 160),
    f3 = P(90, 120),
    f4 = P(24, 124),
    e1 = P(170, 70),
    e2 = P(180, 150),
    e3 = P(226, 110),
    e4 = P(134, 186);
  return scene({
    Z: 1,
    ground: K1.soulBurst(e2, [e3, e4], 1),
    actors: [
      ench(n1, over(K1.coil(n1))),
      ench(n2, over(K1.hipSouls(n2))),
      plain(f3, C.friend, 0.6),
      plain(f4, C.friend),
      hexed(e1, K1.hex(e1), over(K1.sickle(e1))),
      corpse(e2),
      hexed(e3, K1.hex(e3), over(K1.hollow(e3))),
      plain(e4, C.foe, 0.4),
    ],
    air:
      K1.flight(K1.chest(e1), K1.brow(n1), 0.6) + K1.lifeThread(K1.chest(e4), K1.hand(n2, e4), rnd),
  });
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 4;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 46; // 46: two footer lines
const HEADS = [
  "the cast",
  "the take / worn",
  "the arrival / the payoff",
  "after / the other case / the end",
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

extraRow(
  rows.length,
  "Floors: the kit on the hall, on Training Ground grass and on the two pale floors",
  [
    [
      kitOn(prng(201), true),
      `the hall ${HALL.fill}, with the rim ${DARK.rim} of #5289: every pale stroke is at its strongest here, the smoke under it weakest`,
      HALL,
    ],
    [
      kitOn(prng(202), true),
      `Training Ground grass ${TRAIN.fill}, with the rim: the same. The burst's threads are read by their rim and by the soul at each end`,
      TRAIN,
    ],
    [
      kitOn(prng(203), false),
      `wet sand ${WET_SAND.fill}, no rim: the wisp's pale head is near the floor's own light, and the smoke shadow round it draws it. That shadow is not optional`,
      WET_SAND,
    ],
    [
      kitOn(prng(204), false),
      `heavenly ground ${HEAVENLY.fill}, no rim: the palest floor. The wisp is read as dark smoke with a light heart; the marks on the bodies do not change`,
      HEAVENLY,
    ],
  ],
);

{
  const t1 = /** @type {Pt} */ ([44, 125]),
    t2 = /** @type {Pt} */ ([121, 125]),
    t3 = /** @type {Pt} */ ([198, 125]);
  const triple = (/** @type {(b: Pt, i: number) => Actor} */ make) =>
    scene({ Z: 2.4, actors: [make(t1, 0), make(t2, 1), make(t3, 2)] });
  const hexes = triple((b, i) =>
    hexed(b, K2.hex(b), over(i === 0 ? K2.sickle(b) : i === 1 ? K2.paleVeins(b) : K2.hollow(b))),
  );
  const own = triple((b, i) =>
    ench(
      b,
      over(i === 0 ? K2.coil(b) : i === 1 ? K2.hipSouls(b) : K2.vein(b, { beads: 3, t: 0.2 })),
    ),
  );
  const lit = triple((b, i) =>
    i === 0
      ? wear(plain(b, C.friend), over(K2.soulEyes(b)))
      : i === 1
        ? ench(b, over(K2.vein(b) + K2.awake(b)))
        : wear(plain(b), over(K2.tears(b))),
  );
  const rnd = prng(302);
  const strips = triple((b, i) =>
    i === 0
      ? wear(plain(b), over(K2.motes(b, 3, 0.4, rnd)))
      : i === 1
        ? wear(plain(b), over(K2.tear(b, 0.5, rnd)))
        : wear(plain(b), over(K2.bare(b, rnd))),
  );
  extraRow(
    rows.length + 1,
    "Reads apart at 2.4x: the three hexes, the two enchantments, the eyes, the strips",
    [
      [
        hexes,
        "the hexes: Reaper's sickle down one side, Icy Veins' branches over all of it, Wail's black mouth in the middle. All three wear the curses' leech, so all three are Dark hexes first",
        STUDY,
      ],
      [
        own,
        "the Necromancer's own: Masochism's coil at the heart, Hexer's Vigor at the hips; right, Blood Renewal's maroon vein. Pale is the soul, maroon is the blood",
        STUDY,
      ],
      [
        lit,
        "faces: the arrival's pale eyes, 300 ms; Awaken the Blood's maroon ones, worn, with the vein; Sorrow's tears, on a foe and running down",
        STUDY,
      ],
      [
        strips,
        "losses: Contempt's motes drop whole, one per enchantment; Strip Enchantment tears one ring in two; right, the shut puff when nothing was there",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([80, 128]),
    e = /** @type {Pt} */ ([185, 128]);
  const stack = scene({
    Z: 2.4,
    actors: [
      ench(b, over(K2.vein(b) + K2.coil(b) + K2.hipSouls(b) + K2.soulEyes(b))),
      hexed(e, K2.hex(e), over(K2.sickle(e) + K2.paleVeins(e) + K2.hollow(e))),
    ],
    air: limitRing(b, 2.4) + limitRing(e, 2.4),
  });
  const stillFlight = scene({
    actors: [me(0.75, over(K.soulEyes(CASTER))), wear(plain(FOE, C.foe, 0.35), over(K.torn(FOE)))],
    air: K.flight(chest(FOE), brow(CASTER), 0.5),
  });
  const near = [NEAR_A, NEAR_B, NEAR_C];
  const stillBurst = scene({
    ground: K.soulBurst(FOE, near, 1),
    actors: [me(0.8), corpse(FOE), ...near.map((p) => plain(p, C.foe, 0.45))],
  });
  extraRow(rows.length + 2, "The stack at 2.4x, a 4v4 at game zoom, and reduced motion", [
    [
      stack,
      "the fullest bodies: left, the vein, the coil, the hip souls and an arrival; right, all three hexes under one leech, the mouth drawn last. The dashed ring is r+6; the bars are clear",
      STUDY,
    ],
    [
      crowd(rnd),
      "a 4v4 at game zoom (1 px/unit): two Necromancers, one reaping, one stealing; a burst at a corpse. The wisp and the maroon thread are told apart by colour and by where they end",
      STUDY,
    ],
    [
      stillFlight,
      "reduced motion, any flight: hollow, wisp at half way and lit eyes in one still, 300 ms. No travel",
      STUDY,
    ],
    [
      stillBurst,
      "reduced motion, Icy Veins' death: the ring open and a soul standing at each foe, 300 ms. The worn marks never move, so they are as they were",
      STUDY,
    ],
  ]);
}

// 16 The eyes on a standing figure -------------------------------------------------------
{
  const was = K2.rimOn.value;
  K2.rimOn.value = false; // the pale floors have no rim
  const rnd = prng(501);
  const Z = 2.4;
  const L = /** @type {Pt} */ ([62, 172]),
    F = /** @type {Pt} */ ([188, 172]);
  /** The renderer's figure from its point: shadow, team ring, a sprite stand-in `TALL` high, its bar at tall+8. @param {Pt} b */
  const standing = (
    b,
    team = C.foe,
    o = /** @type {{ health?: number, brass?: boolean }} */ ({}),
  ) => {
    const r = BODY * Z;
    const [x, y] = b;
    const w = 0.9 * r,
      top = y - K2.TALL;
    const barTop = top - 12 * Z,
      bw = 34 * Z;
    return (
      `<ellipse cx="${f(x + 0.24 * r)}" cy="${f(y + 0.21 * r)}" rx="${f(0.95 * r)}" ry="${f(0.7 * r)}" fill="#000000" fill-opacity="0.5"/>` +
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * Z)}" fill="none" stroke="${team}" stroke-width="${f(2 * Z)}"/>` +
      (o.brass
        ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`
        : "") +
      `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(K2.TALL + 0.35 * r)}" rx="${f(w / 2)}" fill="#3b3f47" stroke="#08080a" stroke-width="${f(Z)}"/>` +
      `<rect x="${f(x - bw / 2)}" y="${f(barTop)}" width="${f(bw)}" height="${f(4 * Z)}" fill="${BAR_BG}"/>` +
      `<rect x="${f(x - bw / 2)}" y="${f(barTop)}" width="${f(bw * (o.health ?? 0.7))}" height="${f(4 * Z)}" fill="${BAR_FILL}"/>`
    );
  };
  const eyesOn = (/** @type {Pt} */ b, k = 1) => K2.soulEyes(b, k, K2.standBrow(b));
  const heart = (/** @type {Pt} */ b) => K2.upBody(b, 0.5);
  const tearsOn = (/** @type {Pt} */ b, /** @type {number} */ k) =>
    K2.tears(b, k, 1, K2.standBrow(b), K2.TALL * 0.7);
  // The hand held out toward the foe, a radius from the body's middle line.
  const palm = /** @type {Pt} */ ([L[0] + K2.R, L[1] - K2.TALL * 0.5]);

  const arrival =
    standing(L, C.friend) +
    standing(F, C.foe, { health: 0.35 }) +
    K2.torn(F, 1, heart(F)) +
    eyesOn(L) +
    K2.flight(heart(F), K2.standBrow(L), 0.5);
  const weeping =
    standing(L, C.foe, { health: 0.6 }) +
    standing(F, C.foe, { health: 0.5 }) +
    tearsOn(L, 0.4) +
    tearsOn(F, 1);
  const lift =
    standing(L, C.friend, { brass: true }) +
    standing(F, C.friend, { brass: true }) +
    K2.coil(L, 1, 0.5, heart(L)) +
    K2.wisp(K2.lerp(heart(L), K2.standBrow(L), 0.5), [0, -1], 0.9) +
    K2.coil(F, 1, 1, heart(F)) +
    eyesOn(F);
  const both =
    standing(L, C.friend, { health: 0.5 }) +
    standing(F, C.foe, { health: 0.6 }) +
    K2.gazeBeam(K2.standBrow(L), heart(F), 2.2, 0.35) +
    K2.lifeThread(heart(F), palm, rnd) +
    K2.torn(F, 1, heart(F)) +
    K2.flight(heart(F), K2.standBrow(L), 0.62, 22);
  extraRow(
    rows.length + 3,
    "The eyes on a standing figure, 2.4x on heavenly ground: 0.8 of its height, never by its radius",
    [
      [
        arrival,
        "the arrival: the eyes at 0.8 of the height, the hollow at half of it. The smoke round the eyes tops out about 1 u over the head; the bar starts 8 u over it",
        HEAVENLY,
      ],
      [
        weeping,
        "Sorrow's tears start at the same 0.8 of the foe's height and run down seven tenths of it, to the feet: left, 150 ms in; right, whole",
        HEAVENLY,
      ],
      [
        lift,
        "Masochism: the coil at half the height; left, the soul lifts; right, it has reached the eyes, 250 ms",
        HEAVENLY,
      ],
      [
        both,
        "Angorodon's Gaze: the beam starts where the wisp lands. The blood goes to the hand held out toward the foe: the frame's own hand is 1.4 u under the eyes and would run the two together",
        HEAVENLY,
      ],
    ],
  );
  K2.rimOn.value = was;
}

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Necromancer), the souls: Soul Reaping, the two gazes, Grenth's Balance and Vital Transfer: study for #5273, 1.4 px/unit, caster left",
    13,
  ) +
  text(
    LEFT,
    38,
    "Blood takes the blood, a maroon thread to the hand. Soul Reaping takes the soul, a pale wisp to the eyes, and only when something was gained",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `soul ${PALE}, core ${K.CORE} · smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (dark floors) · brass ${BRASS} on Contempt's motes · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    "bodies 14 u · worn marks inside r+6, bar r+8..r+12 · flight 350 ms · arrival 300 ms · pour 500 ms · burst 300 ms · marks form 300 ms, fade 300 ms",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-souls-study", svg, W);
execFileSync("magick", [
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
]);
console.log(
  `${out}: ${String(Math.round(statSync(out).size / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(bytes)} bytes)`,
);
