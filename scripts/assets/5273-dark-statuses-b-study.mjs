// Dark statuses study, board B (Necromancer slice 2 of #5273): the Blood
// Magic sacrifices, orders, wells and self signets, the fifteen skills of
// Blood Magic that put a mark on the caster or an ally, or on the ground,
// rather than on a foe. Board A (`5273-dark-statuses-study.mjs`) is the
// hexes and the takes; this board shares its vocabulary
// (`dark-status-vocab.mjs`) and adds the enchantment, the price, the
// order and the well to it.
//
// Row 0 is the family language: the Dark enchantment is a vein, every
// sacrifice is paid the same way (the price), an order hangs from the
// casting hand, a well has a heart. Then fifteen skills, four beats each:
// the cast as the mark forms, the mark worn, the trigger or the arrival,
// the end or the aftermath. Then the kit on four floors, the marks read
// apart at 2.4x, the stack and reduced motion.
//
// Bodies are the renderer's: 14 u, 1.4 px per unit (the wells at 0.8),
// the health bar at r+8..r+12, the brass enchantment ring at r+3.25, the
// violet hex halo over the bar. Nothing on a body reaches past r+6.
//
// Run: node scripts/assets/5273-dark-statuses-b-study.mjs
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
import { darkStatusVocab } from "./dark-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"pin" | "bead" | "pulse"} OrderToken */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkStatusVocab(S);
const K2 = darkStatusVocab(2.4); // the close-ups
const K1 = darkStatusVocab(1); // game zoom
const K08 = darkStatusVocab(0.8); // the wells, which are 109 u across
const { u, BODY, TAU, DARK, BRASS, GOLD, PALE, TRAIN, WET_SAND, HEAVENLY, R, chest, hand, feet } =
  K;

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
/** The two tokens of two orders on one pennant: the newer below. @param {Pt} b */
const secondToken = (b, /** @type {OrderToken} */ token) => {
  const h = K.offHand(b);
  return K.orderToken([h[0] - R * 0.1 + u(0.6), h[1] + R * 0.78 - u(4)], token);
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const ALLY = /** @type {Pt} */ ([112, 92]); // a party member, who attacks
const TOUCHED = /** @type {Pt} */ ([110, 118]); // the ally at hand: 40 u from the caster
const FOE = /** @type {Pt} */ ([168, 116]);
const NEAR = /** @type {Pt} */ ([104, 190]); // adjacent to the caster (36 u)
const MINION = /** @type {Pt} */ ([118, 184]); // the caster's servant
const FAR = /** @type {Pt} */ ([226, 70]); // a foe out of the nearby radius

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const pb = /** @type {Pt} */ ([125, 125]);
  rows.push({
    name: "Dark, continued: the enchantment is a vein, the price, the order hangs, the well has a heart",
    beats: [
      scene({
        actors: [ench(CASTER, over(K.vein(CASTER, { beads: 2, t: 0.3 }))), hexed(FOE, K.hex(FOE))],
      }),
      scene({
        actors: [wear(casting(CASTER, C.friend, 0.5, 0.7), K.price(CASTER, 3, rnd, 0.8))],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          ench(CASTER, over(K.vein(CASTER) + K.pennant(CASTER, "pin"))),
          plain(ALLY, C.friend),
          plain(FOE, C.foe, 0.6),
        ],
        air: K.orderBeat("pin", FOE, ALLY, rnd, 0.6),
      }),
      scene({
        Z: 2.4,
        actors: [
          ench(
            pb,
            over(
              K2.vein(pb, { beads: 2, t: 0.4 }) +
                K2.awake(pb) +
                K2.thornHand(pb) +
                K2.mantle(pb) +
                K2.pennant(pb, "bead"),
            ),
          ),
        ],
        air: limitRing(pb, 2.4),
      }),
    ],
    captions: [
      "the Dark enchantment is a vein: a maroon cord from the heart to the casting hand over the upper left of the body, under the brass ring. The hex (right) is a thing attached on the right; the vein is the body's own, on the left",
      "the price: every sacrifice is paid the same way, droplets off the casting hand into the pool, which darkens, before the cast's smoke; the bar drops with them. Three droplets is 17%, two 15%, six 66%",
      "the order hangs: a smoke pennant from the casting hand, its token at the tip; the beat is on the party member's hit, at the foe, never drawn from the caster. Pale is energy on every Dark board, never blue",
      "the places (2.4x): chest to hand (vein), eyes (awake), hand (thorns), shoulders (mantle), hanging from the hand (order); a well's heart is on the ground. Nothing past the dashed r+6",
    ],
  });
}

// 1 Blood Renewal ---------------------------------------------------------------------
{
  const rnd = prng(101);
  const fb = /** @type {Pt} */ ([150, 118]);
  rows.push({
    name: "Blood Renewal",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.6, 0.65),
            K.price(CASTER, 2, rnd, 0.8),
            over(K.vein(CASTER, { k: 0.5 })),
          ),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.72 },
            under(K.pool(CASTER, 1, 0.65)),
            over(K.vein(CASTER, { beads: 3, t: 0.2 })),
          ),
        ],
      }),
      scene({
        actors: [wear({ ...ench(CASTER), health: 0.95 }, K.priceReturns(CASTER, 0.55))],
      }),
      scene({
        actors: [
          wear(
            { ...ench(fb), hexed: true, health: 0.7 },
            K.hex(fb),
            over(K.vein(fb, { beads: 3, t: 0.6 })),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the price first, 15% of max health as two droplets off the casting hand into the pool, which darkens, then the smoke; the vein grows out from the heart, 400 ms",
      "worn (7 s): the vein under the brass ring, three droplets running up it into the heart, one pass per 2 s: +3 to 6 health regeneration. The pool stays, darker than a hex's: the price is still owed",
      "end beat (400 ms): the price returns. The pool draws in to the feet and the body's rim flashes lit maroon once: 40 to 190 health. The one Dark end that does not sink; the blood comes home",
      "a friend both hexed and renewing: the leech on the right, the vein on the left, one pool under both. The halo is the renderer's, the brass ring is the renderer's; the marks say Dark and which",
    ],
  });
}

// 2 Awaken the Blood ------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Awaken the Blood",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.6),
            over(K.vein(CASTER, { k: 0.6 }) + K.awake(CASTER, 0.45)),
          ),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({ actors: [ench(CASTER, over(K.vein(CASTER) + K.awake(CASTER)))] }),
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.5, 0.55), enchanted: true },
            K.price(CASTER, 4, rnd, 0.85),
            over(K.vein(CASTER, { beads: 2, t: 0.1, inward: false }) + K.awake(CASTER)),
          ),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          wear(
            plain(CASTER, C.friend),
            under(K.pool(CASTER, 0.7, 0.4)),
            over(K.vein(CASTER, { a: 0.4 }) + K.awake(CASTER, 0.3)),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): no price, nothing is paid; the smoke, and the vein growing from the heart while the eyes come up, 400 ms",
      "worn (20 to 39 s): the vein, and the eyes lit maroon, a bead at each under a lit brow line: awake. No pool. +2 Blood Magic, +2 Curses; the bigger numbers are the numbers'",
      "a sacrifice while awake is 50% larger: Blood Renewal cast under it, the price as four droplets, not two, and beads run OUT along the vein to the hand. The eyes do not change; the pool and the bar do",
      "end beat (600 ms): the eyes and the vein dim and slide down the left flank into a pool that forms only for this, then thins. Smoke never rises. Reduced motion: the worn frame fading",
    ],
  });
}

// 3 Cultist's Fervor (elite) -----------------------------------------------------------
{
  const rnd = prng(103);
  rows.push({
    name: "Cultist's Fervor (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.6), elite: true },
            over(K.vein(CASTER, { k: 0.6 }) + K.thornHand(CASTER, 0.5)),
          ),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({ actors: [ench(CASTER, over(K.vein(CASTER) + K.thornHand(CASTER)))] }),
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.7, 0.75), enchanted: true },
            over(K.vein(CASTER) + K.thornHand(CASTER) + K.bleedCue(CASTER, rnd)),
          ),
          hexed(FOE, K.hex(FOE, { k: 0.5 })),
        ],
        air: K.castSmoke(CASTER, FOE, rnd) + K.darkPulse(K.offHand(CASTER), 5),
      }),
      scene({
        actors: [
          wear(
            plain(CASTER, C.friend, 0.7),
            under(K.pool(CASTER, 0.7, 0.4)),
            over(K.vein(CASTER, { a: 0.4 }) + K.thornHand(CASTER, 0.35) + K.bleedCue(CASTER, rnd)),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke, the elite gold edge at r+5 on the caster for the first second, the vein growing and three thorns of smoke rising on the casting hand",
      "worn (5 to 41 s, by Soul Reaping): the vein, and the thorns on the hand, the middle one bleeding a drop: every Necromancer spell comes cheap and costs blood. 1 to 6 energy less",
      "the caster casts a Necromancer spell (Life Siphon here): the thorns flare with the pulse at the hand and the Bleeding cue's drops start under the caster, 10 s, the cues'. The discount is the bar's, no mark",
      "end beat (600 ms): vein and thorns slide down the flank into a pool that thins; the Bleeding outlives the enchantment and its drops stay. Reduced motion: the worn frame fading",
    ],
  });
}

// 4 Dark Bond ---------------------------------------------------------------------------
{
  const rnd = prng(104);
  const twoCords = (/** @type {number} */ t, a = 1) =>
    K.bond([CASTER, MINION], prng(41), t, a) + K.bond([CASTER, MINION], prng(43), t + 0.3, a);
  rows.push({
    name: "Dark Bond",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.4), over(K.vein(CASTER, { k: 0.5 }))),
          plain(MINION, C.friend, 0.7),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        ground: twoCords(0.3),
        actors: [
          ench(CASTER, under(K.pool(CASTER, 0.8, 0.5)), over(K.vein(CASTER))),
          wear(plain(MINION, C.friend, 0.7), under(K.pool(MINION, 0.7, 0.5))),
          plain(FOE),
        ],
      }),
      scene({
        ground: twoCords(0.85) + K.droplet([112, 176], 2.2, [1, 0], 0.3),
        actors: [
          wear(
            { ...ench(CASTER), health: 0.76 },
            under(K.pool(CASTER, 0.8, 0.5)),
            over(K.vein(CASTER)),
          ),
          wear(plain(MINION, C.friend, 0.45), under(K.pool(MINION, 0.9, 0.7))),
          plain(FOE),
        ],
        air: K.hit(CASTER) + K.darkPulse(K.poolAt(MINION), 6),
      }),
      scene({
        ground: twoCords(0.5, 0.35),
        actors: [
          ench(CASTER, under(K.pool(CASTER, 0.8, 0.5)), over(K.vein(CASTER))),
          { ...plain(MINION, C.friend), down: true, bar: false },
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "cast (2 s): no price; the smoke at the hand, heavier for the longer cast, and the vein growing. The caster's nearest minion is below",
      "worn (30 to 54 s): the vein, and two smoke cords along the ground from the caster's pool to the nearest minion's, beads running toward the minion. Blood Bond's one cord ran foe to foe; Dark Bond's two run self to servant",
      "the caster takes a hit: a heavy bead runs down both cords into the minion's pool and the pulse beats there: 75% of the damage went with it. The minion's bar drops, the caster's barely",
      "the minion dies: the cords slacken into the ground (600 ms); the vein stays and waits for the next minion. The end beat, when it comes, is the vein down the flank into the pool",
    ],
  });
}

// 5 Demonic Flesh -----------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Demonic Flesh",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.6),
            over(K.vein(CASTER, { k: 0.6 }) + K.mantle(CASTER, 0.5)),
          ),
          plain(FOE),
          plain(NEAR),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [ench(CASTER, over(K.vein(CASTER) + K.mantle(CASTER))), plain(FOE), plain(NEAR)],
      }),
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.8), enchanted: true },
            over(K.vein(CASTER) + K.mantle(CASTER)),
          ),
          plain(FOE, C.foe, 0.7),
          plain(NEAR, C.foe, 0.65),
        ],
        air:
          K.burst(feet(CASTER), 40, rnd, 0.8) +
          K.castSmoke(CASTER, FOE, rnd) +
          K.hit(NEAR) +
          K.darkPulse(K.at(CASTER, -TAU * 0.25, 0.96), 5),
      }),
      scene({
        actors: [
          wear(
            plain(CASTER, C.friend),
            under(K.pool(CASTER, 0.7, 0.4)),
            over(K.vein(CASTER, { a: 0.4 }) + K.mantle(CASTER, 1, 0.35)),
          ),
          plain(FOE),
          plain(NEAR),
        ],
      }),
    ],
    captions: [
      "cast (1 s): no price; the smoke, the vein, and a mantle of smoke closing over the shoulders from the middle out, 400 ms",
      "worn (30 to 54 s): the vein, and the mantle over the shoulders, lit along its top, three ridges with a maroon bead each: flesh. The foe at the caster's side is adjacent (36 u); the other is the target",
      "the caster uses a skill on a foe (Vampiric Gaze here): the ridges pulse and a smoke burst runs along the ground out to the adjacent radius, 40 u; the foe adjacent to the caster takes the hit pin, 5 to 20 shadow damage. The skill's own target is not touched by this",
      "end beat (600 ms): the mantle thins and the vein slides down the flank into a pool that thins. Reduced motion: the trigger's burst as one ring, held, then gone",
    ],
  });
}

// 6 Dark Fury ---------------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Dark Fury",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.7, 0.68),
            K.price(CASTER, 3, rnd, 0.8),
            over(K.vein(CASTER, { k: 0.5 }) + K.pennant(CASTER, "pulse", 0.5)),
          ),
          plain(ALLY, C.friend),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "pulse")),
          ),
          plain(ALLY, C.friend),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "pulse")),
          ),
          plain(ALLY, C.friend),
          plain(FOE, C.foe, 0.65),
        ],
        air: K.orderBeat("pulse", FOE, ALLY, rnd, 0.7),
      }),
      scene({
        actors: [
          wear(
            plain(CASTER, C.friend, 0.68),
            K.price(CASTER, 3, rnd, 1),
            over(K.pennant(CASTER, "pulse", 0.5, 0.45)),
          ),
          plain(ALLY, C.friend),
          plain(FOE),
        ],
      }),
    ],
    captions: [
      "cast (0.75 s): the price, 17% as three droplets, then the smoke; the vein grows and the pennant lets down from the casting hand, 400 ms",
      "worn (5 s): the vein and the order: a smoke pennant hanging from the casting hand to the pool, lit along its left edge, a pale pulse at its tip. The orders are the only Dark marks that hang: an order is called out and the party sees it",
      "a party member hits with an attack: the hit's pin on the foe, and a pale pulse on the attacker's weapon hand with a pale bead left in it: a strike of adrenaline. Nothing is drawn from the caster, who may be across the map",
      "at Blood Magic 4 or less it fails half the time: the price falls all the same, the pennant lets down to half and goes, no vein forms, 300 ms. The bar paid for nothing and the board says so",
    ],
  });
}

// 7 Order of Pain -----------------------------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Order of Pain",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.4, 0.68),
            K.price(CASTER, 3, rnd, 0.9),
            over(K.vein(CASTER, { k: 0.4 }) + K.pennant(CASTER, "pin", 0.35)),
          ),
          plain(ALLY, C.friend),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "pin")),
          ),
          plain(ALLY, C.friend),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "pin")),
          ),
          plain(ALLY, C.friend),
          plain(FOE, C.foe, 0.55),
        ],
        air: K.orderBeat("pin", FOE, ALLY, rnd, 0.6),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.5, elite: true },
            under(K.pool(CASTER, 1, 0.6)),
            over(K.vein(CASTER) + K.pennant(CASTER, "pin") + secondToken(CASTER, "bead")),
          ),
          plain(ALLY, C.friend),
          plain(FOE, C.foe, 0.5),
        ],
        air: K.orderBeat("pin", FOE, ALLY, rnd, 0.5) + K.orderBeat("bead", FOE, ALLY, rnd, 0.5),
      }),
    ],
    captions: [
      "cast (2 s): the price, 17% as three droplets, then the longer smoke; the pennant lets down with a white pin at its tip",
      "worn (5 s): the vein and the pennant with the pin: the hit, promised. 10 energy, no recharge; the Necromancer can keep it up at a third of the bar a cast",
      "a party member hits with physical damage: the hit's pin, and three dark beads bursting out of it, 250 ms: +3 to 16 damage, the enchantment's. Drawn at the foe, out of the pin; never from the caster",
      "two orders at once (Pain and the Vampire, cast after): one pennant, both tokens on it, the newer above the tip; both beats fire on the one hit and read apart by what moves: beads out of the pin, beads out of the chest",
    ],
  });
}

// 8 Order of the Vampire (elite) --------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Order of the Vampire (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.4, 0.68), elite: true },
            K.price(CASTER, 3, rnd, 0.9),
            over(K.vein(CASTER, { k: 0.4 }) + K.pennant(CASTER, "bead", 0.35)),
          ),
          plain(ALLY, C.friend, 0.7),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, selfward(CASTER), rnd),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "bead")),
          ),
          plain(ALLY, C.friend, 0.7),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "bead")),
          ),
          plain(ALLY, C.friend, 0.78),
          plain(FOE, C.foe, 0.6),
        ],
        air: K.orderBeat("bead", FOE, ALLY, rnd, 0.8),
      }),
      scene({
        actors: [
          wear(
            { ...ench(CASTER), health: 0.68 },
            under(K.pool(CASTER, 0.9, 0.5)),
            over(K.vein(CASTER) + K.pennant(CASTER, "bead")),
          ),
          ench(ALLY, over(K.vein(ALLY, { energy: true, beads: 2, t: 0.3 }))),
          plain(FOE, C.foe, 0.7),
        ],
        air: K.hit(FOE),
      }),
    ],
    captions: [
      "cast (2 s): the price, 17%, the smoke, the elite gold edge at r+5 on the caster; the pennant lets down with a maroon bead at its tip",
      "worn (5 s): the vein and the pennant with the bead: the take, promised. Against Order of Pain's pin at a glance: dark bead, white pin",
      "a party member hits with physical damage: the hit's pin, and beads drawn out of the foe's chest along a short lit thread into the attacker's weapon hand, the pulse there: 3 to 16 health stolen by the attacker, the enchantment's",
      "a party member under another Necromancer enchantment (Blood Ritual's pale vein) hits: the pin alone, no beads. The order passes them by, and the board shows nothing rather than a miss",
    ],
  });
}

// 9 Blood is Power (elite) -------------------------------------------------------------
{
  const rnd = prng(109);
  const h = hand(CASTER, ALLY);
  rows.push({
    name: "Blood is Power (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.9, 0.5), elite: true },
            K.price(CASTER, 5, rnd, 0.9),
          ),
          plain(ALLY, C.friend),
        ],
        air: K.castSmoke(CASTER, ALLY, rnd) + K.giftThread(h, chest(ALLY), rnd, 0.5, true),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.5), under(K.pool(CASTER, 1, 0.8))),
          ench(ALLY, over(K.vein(ALLY, { energy: true, w: 1.7, k: 0.7 }))),
        ],
        air: K.giftThread(h, chest(ALLY), rnd, 1, true),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.5), under(K.pool(CASTER, 1, 0.6))),
          ench(ALLY, over(K.vein(ALLY, { energy: true, w: 1.7, beads: 4, t: 0.2 }))),
        ],
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.52), under(K.pool(CASTER, 1, 0.25))),
          ench(ALLY, over(K.vein(ALLY, { energy: true, w: 1.7, beads: 4, t: 0.2 }))),
        ],
      }),
    ],
    captions: [
      "cast (0.25 s): the price, 33% of max health as five droplets, the heaviest price on a body, then the gift: a smoke thread from the caster's hand to the ally's chest with pale beads on it",
      "arrival (300 ms): the thread's last bead reaches the chest with the pulse and the ally's vein grows out of it, pale and thick, as the brass ring appears",
      "worn (10 s, the ally): the pale vein, thick, four pale beads running into the heart, one pass per 1.5 s: +3 to 6 energy regeneration. Pale is energy on every Dark board; blue is the ally ring and stays so",
      "the caster after: nothing worn, the pool the price fell into thins over 2 s and half the bar is the mark. Reduced motion: the beads stand on the vein",
    ],
  });
}

// 10 Blood Ritual -----------------------------------------------------------------------
{
  const rnd = prng(110);
  const h = hand(CASTER, TOUCHED);
  rows.push({
    name: "Blood Ritual",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.6, 0.66), K.price(CASTER, 3, rnd, 0.8)),
          plain(TOUCHED, C.friend),
        ],
        air: K.giftThread(h, chest(TOUCHED), rnd, 0.7, true),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.66), under(K.pool(CASTER, 0.9, 0.6))),
          ench(TOUCHED, over(K.vein(TOUCHED, { energy: true, beads: 2, t: 0.3 }))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          {
            ...ench(TOUCHED, over(K.vein(TOUCHED, { energy: true, beads: 2, t: 0.7 }))),
            cast: 0.5,
          },
          plain(FOE, C.foe, 0.7),
        ],
        air: K.castSmoke(TOUCHED, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          wear(
            plain(TOUCHED, C.friend),
            under(K.pool(TOUCHED, 0.7, 0.4)),
            over(K.vein(TOUCHED, { energy: true, a: 0.4 })),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s, touch): the caster at the ally's side, 40 u; the price, 17% as three droplets, and the gift a hand's length: a short smoke thread from palm to chest with pale beads on it",
      "worn (8 to 13 s, the ally): the pale vein, thin, two beads: +3 energy regeneration. Against Blood is Power's: thinner, slower, no gold edge; the two read apart by weight, as Life Siphon and Life Transfer do",
      "the ally casts (a Necromancer too, here): the vein is unmoved, the regeneration is the bar's. Nothing on the ally points at the Necromancer who gave it",
      "end beat (600 ms): the pale vein slides down the left flank into a pool that thins; the same end as every Dark mark, in energy's colour. Reduced motion: the worn frame fading",
    ],
  });
}

// 11 Offering of Blood (elite) ---------------------------------------------------------
{
  const rnd = prng(111);
  rows.push({
    name: "Offering of Blood (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(CASTER, C.friend, 0.9, 0.6), elite: true },
            K.price(CASTER, 3, rnd, 0.9),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [wear({ ...plain(CASTER, C.friend, 0.6), elite: true }, K.drunkPool(CASTER, 0.4))],
      }),
      scene({
        actors: [wear(plain(CASTER, C.friend, 0.6), K.drunkPool(CASTER, 0.9))],
        air: K.darkPulse(chest(CASTER), 6),
      }),
      scene({ actors: [plain(CASTER, C.friend, 0.6), plain(FOE)] }),
    ],
    captions: [
      "cast (0.25 s): the price, 20% as three droplets, and the elite gold edge; no smoke, the cast is too short to gather any",
      "the pool drunk (300 ms): a vein forms for this alone and three pale beads are drawn up out of the pool along it into the heart, the pool thinning behind them: 8 to 18 energy. Blood went down; energy comes up the vein",
      "the last bead arrives with the pulse at the heart; the pool is all but gone, the vein fades with it",
      "aftermath: nothing worn, no pool, no ring; the bar is a fifth shorter and the energy a fifth longer. Reduced motion: the three beads standing on the vein, one frame, then nothing",
    ],
  });
}

// 12 Signet of Agony ---------------------------------------------------------------------
{
  const rnd = prng(112);
  const NEAR2 = /** @type {Pt} */ ([128, 186]);
  const c = feet(CASTER);
  rows.push({
    name: "Signet of Agony",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.6, 0.72), K.price(CASTER, 1, rnd, 0.8)),
          plain(FOE),
          plain(NEAR2),
          plain(FAR),
        ],
        air: K.smokePool(c, 9, 0.6, false),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.72), under(K.pool(CASTER, 1, 0.7))),
          plain(FOE, C.foe, 0.55),
          plain(NEAR2, C.foe, 0.55),
          plain(FAR),
        ],
        ground: K.groundBurst(c, 81, rnd, 0.85),
        air: K.hit(FOE) + K.hit(NEAR2),
      }),
      scene({
        actors: [
          wear(
            plain(CASTER, C.friend, 0.7),
            under(K.pool(CASTER, 0.8, 0.4)),
            over(K.bleedCue(CASTER, rnd)),
          ),
          plain(FOE, C.foe, 0.55),
          plain(NEAR2, C.foe, 0.55),
          plain(FAR),
        ],
        ground: K.groundBurst(c, 81, rnd, 0.25),
      }),
      scene({
        actors: [wear(plain(CASTER, C.friend, 0.72), under(K.pool(CASTER, 1, 0.7))), plain(FAR)],
        ground: K.groundBurst(c, 81, rnd, 0.85),
      }),
    ],
    captions: [
      "cast (0.75 s): a signet, so no smoke at the hand; the price alone, one droplet (10%), and the smoke gathers at the feet instead",
      "the agony (300 ms): a smoke burst runs along the ground out to the nearby radius, 81 u, lit on its upper left on dark floors; every foe inside takes the hit pin, 10 to 58 damage. The foe beyond is untouched",
      "aftermath: the ring thins and goes (600 ms); the caster bleeds, the Bleeding cue's drops for 25 s. The pool from the price stays as long as any price's",
      "no foe nearby: the burst runs anyway and finds nothing; the price and the Bleeding are paid the same. A signet that found nothing looks the same as one that did, minus the pins",
    ],
  });
}

// 13 Signet of Suffering (elite) --------------------------------------------------------
{
  const rnd = prng(113);
  rows.push({
    name: "Signet of Suffering (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { ...plain(CASTER, C.friend), elite: true },
            over(K.waitingThorn(CASTER, 0.6) + K.bleedCue(CASTER, rnd)),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend), over(K.waitingThorn(CASTER) + K.bleedCue(CASTER, rnd))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.8), over(K.waitingThorn(CASTER, 0.35))),
          wear(plain(FOE, C.foe, 0.7), over(K.bleedCue(FOE, rnd))),
        ],
        air:
          K.castSmoke(CASTER, FOE, rnd) +
          K.lifeThread(chest(FOE), hand(CASTER, FOE), rnd, { k: 0.8 }) +
          K.droplet([150, 108], 1.6, [1, -0.3], 0.5),
      }),
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.6, 0.7),
            K.price(CASTER, 3, rnd, 0.8),
            over(K.waitingThorn(CASTER)),
          ),
          plain(TOUCHED, C.friend),
        ],
        air: K.giftThread(hand(CASTER, TOUCHED), chest(TOUCHED), rnd, 0.7, true),
      }),
    ],
    captions: [
      "used (0 s): instant, no smoke, no price; the Bleeding cue's drops under the caster (6 s), the elite gold edge for the first second, and the wait: one long thorn of smoke on the casting hand with a drop hanging from it",
      "worn (until the next Necromancer skill on a foe): the thorn and its drop; no vein and no brass ring, this is not an enchantment. It outlives its own Bleeding",
      "the next skill on a foe (Vampiric Gaze here): the thorn goes with the cast smoke and its drop flies ahead of the take; the foe bleeds 2 to 16 s, the cue's drops. The thorn is spent",
      "a skill on an ally does not spend it: Blood Ritual cast with the thorn on, the thorn stays. Reduced motion: the drop standing between hand and foe for the trigger's 300 ms",
    ],
  });
}

// 14 Well of Blood ------------------------------------------------------------------------
{
  const rnd = prng(114);
  const WC = /** @type {Pt} */ ([130, 122]); // the corpse, the well's centre
  const A1 = /** @type {Pt} */ ([96, 100]),
    A2 = /** @type {Pt} */ ([166, 146]),
    A3 = /** @type {Pt} */ ([136, 160]);
  const WCASTER = /** @type {Pt} */ ([30, 150]);
  const WFOE = /** @type {Pt} */ ([222, 60]);
  const corpse = /** @type {Actor} */ ({ ...plain(WC), down: true, bar: false });
  const gifts = (/** @type {number} */ t, energy = false) =>
    K08.wellGift(WC, A1, rnd, t, energy) +
    K08.wellGift(WC, A2, rnd, t + 0.35, energy) +
    K08.wellGift(WC, A3, rnd, t + 0.7, energy);
  rows.push({
    name: "Well of Blood (0.8 px/unit: the well is 109 u across)",
    beats: [
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { k: 0.4, a: 0.7, wisp: 0.1 }),
        actors: [
          casting(WCASTER, C.friend, 0.6),
          corpse,
          plain(A1, C.friend),
          plain(A2, C.friend, 0.6),
          plain(A3, C.friend, 0.7),
          plain(WFOE),
        ],
        air: K08.castSmoke(WCASTER, WC, rnd),
      }),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.4 }) + gifts(0.3),
        actors: [
          plain(WCASTER, C.friend),
          corpse,
          plain(A1, C.friend),
          plain(A2, C.friend, 0.65),
          plain(A3, C.friend, 0.75),
          plain(WFOE),
        ],
      }),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool([62, 148], 109, { k: 0.7, a: 0.8, wisp: 0.2 }) + K08.pool(WCASTER, 1, 0.9),
        actors: [
          wear(
            casting(WCASTER, C.friend, 0.7, 0.3),
            over(K08.sacrifice(K08.offHand(WCASTER), 6, rnd, 1)),
          ),
          plain(A1, C.friend),
          plain(WFOE),
        ],
      }),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { a: 0.4, heart: 7, k: 0.5, wisp: 0.8 }) + gifts(0.85),
        actors: [
          plain(WCASTER, C.friend),
          corpse,
          plain(A1, C.friend),
          plain(A2, C.friend, 0.8),
          plain(A3, C.friend, 0.85),
          plain(WFOE),
        ],
      }),
    ],
    captions: [
      "cast (1 s): on the nearest corpse within spell range; the renderer's violet pool rises there with its wisps (#4054, every well's) and the Blood signature forms in its centre: the corpse's blood as a maroon heart, a shallow dome lit upper left",
      "worn (8 to 18 s): the heart, and the gift: beads running along the ground from the heart to the feet of every ally inside, one a second: +1 to 6 health regeneration. Dark gives along the ground as it takes along the ground; the wisps are the renderer's",
      "no corpse: the price, 66% of max health as six droplets, the heaviest price on any board, and the well forms at the caster's own feet with the caster's own heart in it",
      "end beat (600 ms): the heart flattens into the ground, the last beads reach their allies, the violet pool goes as every well goes. An ally who steps out loses the gift mid-way: the bead stops at the rim",
    ],
  });
}

// 15 Well of Power (elite) ------------------------------------------------------------------
{
  const rnd = prng(115);
  const WC = /** @type {Pt} */ ([130, 122]);
  const A1 = /** @type {Pt} */ ([96, 100]),
    A2 = /** @type {Pt} */ ([166, 146]),
    A3 = /** @type {Pt} */ ([136, 160]);
  const WCASTER = /** @type {Pt} */ ([30, 150]);
  const corpse = /** @type {Actor} */ ({ ...plain(WC), down: true, bar: false });
  const gifts = (/** @type {number} */ t) =>
    K08.wellGift(WC, A1, rnd, t, true) +
    K08.wellGift(WC, A2, rnd, t + 0.35, true) +
    K08.wellGift(WC, A3, rnd, t + 0.7, true);
  const WC2 = /** @type {Pt} */ ([186, 150]);
  rows.push({
    name: "Well of Power (elite, 0.8 px/unit)",
    elite: true,
    beats: [
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { k: 0.5, a: 0.8, gold: true, wisp: 0.1 }),
        actors: [
          casting(WCASTER, C.friend, 0.6),
          corpse,
          plain(A1, C.friend),
          plain(A2, C.friend, 0.6),
          plain(A3, C.friend, 0.7),
        ],
        air: K08.castSmoke(WCASTER, WC, rnd),
      }),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { wisp: 0.4 }) + gifts(0.3),
        actors: [
          plain(WCASTER, C.friend),
          corpse,
          plain(A1, C.friend),
          plain(A2, C.friend, 0.65),
          plain(A3, C.friend, 0.75),
        ],
      }),
      scene({
        ground:
          K.wellPool([150, 150], 60, { wisp: 0.5 }) +
          K.wellGift([150, 150], [110, 112], rnd, 0.9, true),
        actors: [
          plain([110, 112], C.friend, 0.7),
          { ...plain([150, 150]), down: true, bar: false },
        ],
        air: K.darkPulse(K.poolAt([110, 112]), 5),
      }),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { wisp: 0.4 }) +
          K08.wellPool(WC2, 109, { wisp: 0.7, gold: true }) +
          K08.wellGift(WC, A1, rnd, 0.3) +
          K08.wellGift(WC2, A2, rnd, 0.5, true) +
          K08.wellGift(WC, A3, rnd, 0.6) +
          K08.wellGift(WC2, A3, rnd, 0.2, true),
        actors: [
          corpse,
          { ...plain(WC2), down: true, bar: false },
          plain(A1, C.friend),
          plain(A2, C.friend, 0.65),
          plain(A3, C.friend, 0.75),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the same well with the elite gold edge round the pool's rim for the first second (#5274's edge, on the ground since the well is the status)",
      "worn (10 to 26 s): the heart, and the gift in two colours: a maroon bead and a pale one by turns along each ground thread: +1 to 6 health regeneration and +2 energy regeneration",
      "closer (1.4 px/unit, a small well for the panel): the beads arrive at the ally's feet by turns, each with the pulse there; nothing is worn on the ally, the well is the mark and the aura is the renderer's",
      "Well of Blood and Well of Power overlapping: two hearts, two gifts, each thread from its own heart; the gold edge tells the elite for its first second only. The pools are the renderer's and overlap as every area does",
    ],
  });
}

// ---- the extra rows -------------------------------------------------------------------

/** The kit on one floor: a caster with an order, an ally with a pale vein, a fleshed body, a small well. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const A = /** @type {Pt} */ ([56, 96]),
    B = /** @type {Pt} */ ([120, 150]),
    Cc = /** @type {Pt} */ ([112, 62]),
    W = /** @type {Pt} */ ([196, 150]);
  const s = scene({
    ground: K.wellPool(W, 36, { wisp: 0.3, heart: 5 }) + K.wellGift(W, [222, 100], rnd, 0.4, true),
    actors: [
      ench(A, under(K.pool(A, 0.9, 0.5)), over(K.vein(A) + K.pennant(A, "pin"))),
      ench(B, over(K.vein(B, { energy: true, w: 1.7, beads: 4, t: 0.3 }))),
      ench(Cc, over(K.vein(Cc) + K.mantle(Cc) + K.awake(Cc))),
      { ...plain(W), down: true, bar: false },
      plain([222, 100], C.friend, 0.7),
    ],
  });
  K.rimOn.value = was;
  return s;
};

/** The stack: Awaken the Blood, Demonic Flesh, Order of Pain and a hex on one body at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...ench(b), hexed: true },
        K2.hex(b),
        over(K2.vein(b, { beads: 2, t: 0.3 }) + K2.awake(b) + K2.mantle(b) + K2.pennant(b, "pin")),
      ),
    ],
  });
};

/** A 4v4 at game zoom, 1 px per unit. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const f1 = P(70, 120),
    f2 = P(100, 150),
    f3 = P(60, 170),
    f4 = P(110, 100),
    e1 = P(200, 110),
    e2 = P(235, 140),
    e3 = P(260, 100),
    e4 = P(215, 175),
    corpse = P(150, 165);
  const inner = scene({
    Z: 1,
    ground:
      K1.wellPool(corpse, 60, { wisp: 0.4 }) +
      K1.wellGift(corpse, f2, rnd, 0.4) +
      K1.wellGift(corpse, f3, rnd, 0.8),
    actors: [
      ench(f1, under(K1.pool(f1, 0.9, 0.5)), over(K1.vein(f1) + K1.pennant(f1, "bead"))),
      ench(f2, over(K1.vein(f2, { energy: true, w: 1.7, beads: 4, t: 0.3 }))),
      plain(f3, C.friend),
      ench(f4, over(K1.vein(f4) + K1.mantle(f4))),
      { ...plain(corpse), down: true, bar: false },
      hexed(e1, K1.hex(e1)),
      plain(e2, C.foe, 0.6),
      plain(e3),
      plain(e4),
    ],
    air: K1.orderBeat("bead", e2, f4, rnd, 0.7),
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-165)} ${f(-138)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the mark forms",
  "worn",
  "the trigger / arrival",
  "end beat / aftermath / the other case",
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
  "Floors: the kit on the two pale floors, and on Training Ground grass without and with the lit rim",
  [
    [
      kitOn(prng(201), false),
      `heavenly ground ${HEAVENLY.fill}, no rim: the veins, the pennant and the mantle are lit on the body and read everywhere; the pools and the well's threads are darkest here`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202), false),
      `wet sand ${WET_SAND.fill}, no rim: the same; the pale vein and the pale beads hold against the sand, the maroon heart reads as blood on it`,
      WET_SAND,
    ],
    [
      kitOn(prng(203), false),
      `Training Ground grass ${TRAIN.fill} without the rim: the pools, the ground threads and the pennant's foot sink into the floor; the lit marks on the bodies and the beads carry the read`,
      TRAIN,
    ],
    [
      kitOn(prng(204), true),
      `the same with the rim ${DARK.rim} (#5289's rule, on every dark floor): a pale stroke along each ground shape's upper left; pools, threads and the well's rim come back. Nothing on a body changes`,
      TRAIN,
    ],
  ],
);

{
  const rnd = prng(301);
  const t1 = /** @type {Pt} */ ([48, 125]),
    t2 = /** @type {Pt} */ ([125, 125]),
    t3 = /** @type {Pt} */ ([202, 125]);
  const triple = (/** @type {(b: Pt, i: number) => Actor} */ make) =>
    scene({ Z: 2.4, actors: [make(t1, 0), make(t2, 1), make(t3, 2)] });
  const trioA = triple((b, i) =>
    ench(
      b,
      over(
        K2.vein(b, i === 0 ? { beads: 3, t: 0.2 } : {}) +
          (i === 1 ? K2.awake(b) : i === 2 ? K2.thornHand(b) : ""),
      ),
    ),
  );
  const trioB = triple((b, i) =>
    ench(b, over(K2.vein(b) + (i === 0 ? K2.mantle(b) : K2.pennant(b, i === 1 ? "pin" : "bead")))),
  );
  const trioC = triple((b, i) =>
    i === 0
      ? ench(b, over(K2.vein(b, { energy: true, w: 1.7, beads: 4, t: 0.3 })))
      : i === 1
        ? ench(b, over(K2.vein(b, { energy: true, beads: 2, t: 0.3 })))
        : wear(plain(b, C.friend), over(K2.waitingThorn(b) + K2.bleedCue(b, rnd))),
  );
  extraRow(
    rows.length + 1,
    "Reads apart at 2.4x: the self enchantments by their second mark, the orders, the gifts, and a 4v4 at game zoom",
    [
      [
        trioA,
        "left to right: the vein with beads running in is Blood Renewal, the eyes are Awaken the Blood, the thorned hand is Cultist's Fervor; one vein, three second marks at three places",
        STUDY,
      ],
      [
        trioB,
        "the mantle is Demonic Flesh; the pennants are the orders, told apart by the token: the white pin is Order of Pain, the maroon bead the Vampire (Dark Fury's is the pale pulse). Dark Bond's second mark is on the ground",
        STUDY,
      ],
      [
        trioC,
        "the gifts: Blood is Power's pale vein is thick with four beads, Blood Ritual's thin with two; right, Signet of Suffering's waiting thorn over the Bleeding cue's drops, for contrast with the thorned hand",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): an order's pennant, a pale vein, a mantle on the friends, a well on a corpse feeding two of them, the Vampire's beat on a hit; the orders' beats find the hitter, not the Necromancer",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([125, 125]);
  const still1 = scene({
    Z: 2.4,
    actors: [
      {
        ...wear(
          casting(b, C.friend, 0.6, 0.65),
          K2.price(b, 3, rnd, 0.6),
          over(K2.vein(b, { k: 0.5 })),
        ),
      },
    ],
  });
  const still2 = scene({
    actors: [
      ench(
        CASTER,
        under(K.pool(CASTER, 0.9, 0.5)),
        over(K.vein(CASTER) + K.pennant(CASTER, "bead")),
      ),
      plain(ALLY, C.friend),
      plain(FOE, C.foe, 0.6),
    ],
    air: K.orderBeat("bead", FOE, ALLY, rnd, 0.6),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still3 = scene({
    Z: 2.4,
    actors: [
      wear(
        plain(s1, C.friend),
        under(K2.pool(s1, 0.7, 0.4)),
        over(K2.vein(s1, { a: 0.45 }) + K2.mantle(s1, 1, 0.4)),
      ),
      wear({ ...ench(s2), health: 0.95 }, K2.priceReturns(s2, 0.5)),
    ],
  });
  extraRow(
    rows.length + 2,
    "The stack at 2.4x, and reduced motion: the price, the order's beat and the ends as stills",
    [
      [
        stackClose(),
        "four marks on one body: a hex's leech on the right, the vein on the left, Awaken's eyes, Demonic Flesh's mantle over the shoulders, Order of Pain's pennant off the hand; one pool serves all, the bar at r+8 is clear",
        STUDY,
      ],
      [
        still1,
        "reduced motion, the price: the droplets standing between hand and pool for the cast's first 300 ms, the pool already dark, then the worn frame",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the order's beat: the Vampire's beads standing on the thread between the foe's chest and the attacker's hand for 300 ms, no travel",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the ends: left, Demonic Flesh half gone, vein and mantle fading as one frame; right, Blood Renewal's price returning, the rim's flash held at half",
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
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Necromancer Blood Magic) sacrifices, orders, wells and self signets: study for Necromancer slice 2 of #5273, board B, 1.4 px/unit, caster left",
    13,
  ) +
  text(
    LEFT,
    38,
    "the body's own blood at work: a vein from heart to casting hand, the price paid the same way each time, an order where the party sees it, a well with a heart",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (dark floors) · maroon ${DARK.maroon} / ${DARK.maroonDeep} / ${DARK.maroonLit} · pale ${PALE} is energy · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo and well pool, never a mark · brass is the renderer's enchantment ring, the vein lies under it · blue is the ally ring, never energy",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u, nearby 81 u, in the area 109 u · bar r+8..r+12, nothing past r+6 · the price before the smoke · an order's beat at the foe and the hitter, never the caster",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-statuses-b-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
