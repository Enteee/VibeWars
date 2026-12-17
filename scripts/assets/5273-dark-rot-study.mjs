// Signature study: Dark (Curses), the rot and the conditions, Necromancer
// slice 3 of #5273, board C of four. Writes docs/art/5273-dark-rot-study.png.
//
//   node scripts/assets/5273-dark-rot-study.mjs
//
// Fourteen skills, four beats each: the cast as the mark forms, the mark
// worn (or the condition, which is the renderer's), the trigger or the
// transfer, and the end beat or the mark at 1.9x. Then the kit on floors,
// every mark at 1.9x, a 4v4 at game zoom, the stack, the plague beside the
// bite, reduced motion and the no-caster case. The vocabulary is
// dark-rot-vocab.mjs: the clot, the palm, the plague thread, the sores, the
// crust, the tick and the shackles, on board A's curse kit.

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
import { darkRotVocab, CUE } from "./dark-rot-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkRotVocab(S);
const K19 = darkRotVocab(1.9); // the places and the close-ups
const K2 = darkRotVocab(2.4); // the stack
const K1 = darkRotVocab(1); // game zoom
K.rimOn.value = true; // the study floor is dark: the lit rim is on
K19.rimOn.value = true;
K2.rimOn.value = true;
K1.rimOn.value = true;

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY } = K;
const R = BODY * S;
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Figure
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean }} Actor */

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
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A hexed foe wearing an elite's gold edge too. @param {Pt} b @param {Mark[]} marks */
const hexedElite = (b, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, hexed: true, elite: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A plain foe wearing `marks` (a condition is no hex: no halo, no leech, no pool). @param {Pt} b @param {Mark[]} marks */
const foe = (b, ...marks) => wear(plain(b), ...marks);
/** A friend wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const friend = (b, ...marks) => wear(plain(b, C.friend), ...marks);
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([150, 118]); // the target, facing left
const ADJ = /** @type {Pt} */ ([192, 150]); // a foe near the target: 38 u
const NEAR2 = /** @type {Pt} */ ([186, 82]); // a second foe near the target
const TOUCH = /** @type {Pt} */ ([106, 128]); // the caster adjacent to the target, for a touch
const ADJ2 = /** @type {Pt} */ ([126, 172]); // a foe adjacent to the touching caster

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const pb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Dark, continued: a condition is put on by smothering, a touch is a palm, a plague rides the smoke",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          foe(FOE, over(K.clot(K.strikeHand(FOE), CUE.weak, 0.6))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [casting(TOUCH, C.friend, 0.7), foe(FOE, over(K.palm(FOE, 1)))],
      }),
      scene({
        actors: [
          friend(CASTER, over(K.bleedCue(CASTER, rnd) + K.poisonCue(CASTER))),
          foe(FOE, over(K.bleedCue(FOE, rnd))),
        ],
        air: K.plagueThread(K.hand(CASTER, FOE), K.chest(FOE), [CUE.bleed, CUE.poison], 0.55),
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            pb,
            K19.hex(pb),
            over(
              K19.clot(K19.strikeHand(pb), CUE.weak, 1) +
                K19.clot(K19.breast(pb), CUE.crack, 1) +
                K19.clot(K19.flank(pb), CUE.poison, 1) +
                K19.sores(pb) +
                K19.crust(pb, 0.8) +
                K19.tick(pb, 0.5) +
                K19.shackles(pb),
            ),
          ),
        ],
        air: limitRing(pb, 1.9),
      }),
    ],
    captions: [
      "a condition is put on by smothering: the cast's smoke lands where the condition's cue will live (Weakness at the weapon hand) and clings as a deep clot, 400 ms. A condition is no hex: no halo, no leech, no pool; after the clot it is the renderer's",
      "a touch is a palm: the caster's hand pressed on the chest, four fingers spread toward the caster, the pale heart of the Dark kit's palm flash. 400 ms, then whatever the touch carried (a clot, a plague) leaves from under it",
      "a plague rides the smoke: the caster's own cues (here the Bleeding drops and the Poison bubbles) peel off and ride a smoke thread into the foe's chest; the foe's cues come up as they arrive. Dark moves its cost, it does not spend it",
      "the places (1.9x): weapon hand (the Weakness clot), breast (Cracked Armor), upper flank (Poison), belly (the sores), chest (the crust), nape (the tick), knees (the shackles). The rot hexes keep the leech; nothing past the dashed r+6",
    ],
  });
}

// 1 Enfeeble ---------------------------------------------------------------------------
{
  const rnd = prng(101);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Enfeeble",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.9),
          foe(FOE, over(K.clot(K.strikeHand(FOE), CUE.weak, 0.25))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), foe(FOE, over(K.clot(K.strikeHand(FOE), CUE.weak, 1)))],
      }),
      scene({
        actors: [plain(CASTER, C.friend), foe(FOE, over(K.weakCue(FOE)))],
      }),
      scene({
        Z: 1.9,
        actors: [
          foe(cb, over(K19.clot(K19.strikeHand(cb), CUE.weak, 0.85) + K19.weakCue(cb, 0.35))),
        ],
      }),
    ],
    captions: [
      "cast (0.25 s): the smoke crosses fast and lands on the weapon hand as a loose cloud: the clot forming. Weakness 10 to 26 s is what it carries. The cast is the CastArt; the clot is the impact, 400 ms",
      "the clot (400 ms): the cloud collapses to a tight deep blot, lit on top, and sheds the first three flakes in the renderer's Weakness grey. The smothering is the whole Dark signature of a condition spell",
      "worn (10 to 26 s): the renderer's Weakness cue, the grey blob over the weapon hand and its flakes (body-conditions.ts). Nothing of the Necromancer's remains: a condition looks the same whoever put it on",
      "1.9x: the clot mid-collapse over the cue coming up under it. The clot's motes are the cue's own colour so the hand-over is seamless; the clot itself is deep smoke like every Dark mark",
    ],
  });
}

// 2 Enfeebling Blood --------------------------------------------------------------------
{
  const rnd = prng(102);
  const cb = /** @type {Pt} */ ([110, 122]);
  rows.push({
    name: "Enfeebling Blood",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.5), K.price(CASTER, 3, rnd, 0.8)),
          plain(FOE),
          plain(ADJ),
          plain(NEAR2),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.66),
          foe(FOE, over(K.clot(K.strikeHand(FOE), CUE.weak, 0.6))),
          foe(ADJ, over(K.clot(K.strikeHand(ADJ), CUE.weak, 0.5))),
          foe(NEAR2, over(K.clot(K.strikeHand(NEAR2), CUE.weak, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.66),
          foe(FOE, over(K.weakCue(FOE))),
          foe(ADJ, over(K.weakCue(ADJ))),
          foe(NEAR2, over(K.weakCue(NEAR2))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [wear(plain(cb, C.friend, 0.66), K19.price(cb, 3, rnd, 1))],
      }),
    ],
    captions: [
      "cast (1 s): the price first, 17% of max health: droplets fall from the casting hand into the caster's own pool, which darkens, before the smoke. Every sacrifice on every Dark board is paid this way",
      "the smoke lands on the target and every nearby foe (81 u; the study stands them 38 u apart): a Weakness clot on each weapon hand, 400 ms. One message, three hits, three clots; the price is the caster's own hit in the same message",
      "worn (13 s flat): the Weakness cue on three bodies, the renderer's. The caster's health bar is down by the price. Nothing else marks who paid",
      "1.9x: the price at the hand, three droplets into the pool. The one thing on this row that is the Necromancer's for longer than 400 ms is the darkened pool, and it is the caster's",
    ],
  });
}

// 3 Enfeebling Touch --------------------------------------------------------------------
{
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Enfeebling Touch",
    beats: [
      scene({
        actors: [casting(TOUCH, C.friend, 0.5), foe(FOE, over(K.palm(FOE, 0.5)))],
      }),
      scene({
        actors: [
          plain(TOUCH, C.friend),
          foe(FOE, over(K.palm(FOE, 1, 0.7) + K.clot(K.strikeHand(FOE), CUE.weak, 0.5))),
        ],
      }),
      scene({
        actors: [plain(TOUCH, C.friend), wear(plain(FOE, C.foe, 0.62), over(K.weakCue(FOE)))],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.palm(cb, 1)))],
        air: limitRing(cb, 1.9),
      }),
    ],
    captions: [
      "the touch (0.75 s): the caster adjacent, the palm pressing on the foe's chest as the skill completes, fingers spread toward the caster. A touch skill has no smoke crossing: the hand is already there",
      "the touch lands: the foe loses 5 to 53 health (the renderer's number) and the Weakness clot slides out from under the palm to the weapon hand as the palm lifts. 400 ms for both",
      "worn (5 to 17 s): the Weakness cue, the renderer's. The palm is gone. The health lost is a loss, not damage: see For the renderer for why the palm has nothing to key on today",
      "1.9x: the palm. The Dark kit's palm flash (violet-black disc, pale heart) with four deep fingers lit along their tops; it reads apart from board A's shadow hand by being on the chest and open, not over the hand and closed",
    ],
  });
}

// 4 Weaken Armor ------------------------------------------------------------------------
{
  const rnd = prng(104);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Weaken Armor",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          foe(FOE, over(K.clot(K.breast(FOE), CUE.crack, 0.3))),
          foe(ADJ, over(K.clot(K.breast(ADJ), CUE.crack, 0.2))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(FOE, over(K.clot(K.breast(FOE), CUE.crack, 1))),
          foe(ADJ, over(K.clot(K.breast(ADJ), CUE.crack, 1))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(FOE, over(K.crackCue(FOE))),
          foe(ADJ, over(K.crackCue(ADJ))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.clot(K19.breast(cb), CUE.crack, 0.9) + K19.crackCue(cb, 0.4)))],
      }),
    ],
    captions: [
      "cast (0.5 s): the smoke lands on the breast of the target and every adjacent foe, where the plate will crack. Cracked Armor 5 to 17 s",
      "the clot (400 ms): the blot on the breast sheds three white chips, the renderer's Cracked Armor colour. Same clot, new place, new colour: the place says which condition before the cue does",
      "worn (5 to 17 s): the renderer's cue, a white crack down the breast plate with chips under it. Nothing of the Necromancer's",
      "1.9x: the clot on the breast with the crack coming up under it. Beside the Weakness clot (row 1) the difference is the place and the motes' colour, nothing else",
    ],
  });
}

// 5 Poisoned Heart ----------------------------------------------------------------------
{
  const rnd = prng(105);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Poisoned Heart",
    beats: [
      scene({
        actors: [
          wear(casting(TOUCH, C.friend, 0.9), over(K.clot(K.chest(TOUCH), CUE.poison, 0.4))),
          plain(FOE),
          plain(ADJ2),
        ],
        air: K.D.darkSmoke(K.hand(TOUCH, FOE), 4, TOUCH[1] + R, rnd, 0.8, true),
      }),
      scene({
        actors: [
          friend(TOUCH, over(K.clot(K.chest(TOUCH), CUE.poison, 1))),
          foe(FOE, over(K.clot(K.flank(FOE), CUE.poison, 0.6))),
          foe(ADJ2, over(K.clot(K.flank(ADJ2), CUE.poison, 0.5))),
        ],
      }),
      scene({
        actors: [
          friend(TOUCH, over(K.poisonCue(TOUCH))),
          foe(FOE, over(K.poisonCue(FOE))),
          foe(ADJ2, over(K.poisonCue(ADJ2))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [friend(cb, over(K19.clot(K19.chest(cb), CUE.poison, 1)))],
      }),
    ],
    captions: [
      "cast (0.25 s): a self spell, so the smoke curls down off the casting hand onto the caster's own chest: the clot forms on the heart, green motes. Poison 5 to 13 s on the caster and every adjacent foe",
      "the clot (400 ms): the heart clot sheds its bubbles outward and a flank clot forms on each adjacent foe. One message: the caster's own hit and one per adjacent foe, all clots",
      "worn (5 to 13 s): the renderer's Poison bubbles on all three. The caster carries its own poison in plain sight; Plague Touch (row 11) is how it gets rid of it",
      "1.9x: the heart clot on a friend. The one clot on this board that sits on the chest, and the one on a friendly body: Dark's cost paid on the caster first",
    ],
  });
}

// 6 Envenom Enchantments ----------------------------------------------------------------
{
  const rnd = prng(106);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Envenom Enchantments",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, enchanted: true },
            over(K.envenomTear(FOE, 0.4, rnd)),
          ),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, enchanted: true },
            over(K.envenomTear(FOE, 0.9, rnd) + K.clot(K.flank(FOE), CUE.poison, 1)),
          ),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          foe(FOE, over(K.envenomTear(FOE, 0.9, rnd) + K.clot(K.flank(FOE), DARK.smoke, 1, 0.45))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          wear(
            { x: cb[0], y: cb[1], team: C.foe, enchanted: true },
            over(K19.envenomTear(cb, 0.7, rnd) + K19.clot(K19.flank(cb), CUE.poison, 0.9)),
          ),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the smoke crosses and the brass ring tears, Strip Enchantment's tear from the Blood boards, with green wisps rising from the break: this tear is venomous. One enchantment comes off",
      "the clot (400 ms): the flank clot sheds its bubbles. Poison 3 to 8.6 s for each enchantment still on the foe (here one, the ring is still drawn): the tear is the removal, the clot the poison",
      "a foe with its last enchantment torn: the ring is gone and the clot forms and dissolves with no motes, since no enchantment is left to count. Removed one, poisoned none: the tear alone plays",
      "1.9x: the venomous tear and the flank clot. Reads apart from Jaundiced Gaze's lift (the ring goes green and down the beam) by the ring breaking and the green rising from it instead",
    ],
  });
}

// 7 Suffering ---------------------------------------------------------------------------
{
  const rnd = prng(107);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Suffering",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.sores(FOE, 0.4))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.sores(ADJ, 0.3))),
          hexed(NEAR2, K.hex(NEAR2, { k: 0.3 }), over(K.sores(NEAR2, 0.3))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.sores(FOE, 1, 0.6))),
          hexed(ADJ, K.hex(ADJ), over(K.sores(ADJ, 1, 0.2))),
          hexed(NEAR2, K.hex(NEAR2), over(K.sores(NEAR2, 1, 0.9))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.sores(cb, 1, 0.55)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.sores(FOE, 1, 0, 0.5))),
          hexed(ADJ, K.sink(ADJ, 0.6), over(K.sores(ADJ, 1, 0, 0.5))),
          hexed(NEAR2, K.sink(NEAR2, 0.6), over(K.sores(NEAR2, 1, 0, 0.5))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): a hex, so the leech grows in at the slot and the pool forms, on the target and every nearby foe; three sores open on each belly as it lands, 400 ms",
      "worn (6 to 25 s): -2 health degeneration. The sores: three deep pocks on the belly with maroon cores, lit on top; the lowest weeps a bead into the pool every 2 s on the match clock. The pips are the renderer's",
      "1.9x: the sores. Maroon is the body's hurt, so the rot that bleeds the body wears it; the cores are small so the sores stay a Dark mark, not a wound. The belly is a place no other Dark mark uses",
      "end beat (600 ms): each body its own: the leech slides into the pool, the sores dry and fade. No trigger, no message; the status leaving is the OnBodyEnd",
    ],
  });
}

// 8 Parasitic Bond ----------------------------------------------------------------------
{
  const rnd = prng(108);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Parasitic Bond",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.tick(FOE, 0, 0, 0.8))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.6), hexed(FOE, K.hex(FOE), over(K.tick(FOE, 0.7)))],
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.85), over(K.D.darkPulse(K.hand(CASTER, FOE), 4 * S, 0.9))),
          hexed(FOE, K.sink(FOE, 0.5), over(K.tick(FOE, 1, 0.6, 0.8))),
        ],
        air: K.D.lifeThread(K.nape(FOE), K.hand(CASTER, FOE), rnd, { k: 0.85 }),
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.tick(cb, 0.8)))],
      }),
    ],
    captions: [
      "cast (1 s): the leech at the slot, the pool, and the tick setting its legs at the nape, small, its maroon head toward the body. 20 s flat",
      "worn (20 s): -1 health degeneration, and the tick swells as it feeds, the one Dark mark that grows over its life (swell = elapsed / 20). The leech at the slot is the hex; the tick is what the hex is for",
      "the end (600 ms): the tick lets go, engorged, and the life thread runs from the nape to the caster's hand, Blood's thread, with the dark pulse where it arrives: the caster is healed 102. The leech sinks with it",
      "1.9x: the tick near full. Reads apart from the slot leech (segments, at the slot, every Dark hex) by being one body with legs, behind the head, and by growing; apart from board A's hand leech by place",
    ],
  });
}

// 9 Weaken Knees (elite) -------------------------------------------------------------------
{
  const rnd = prng(109);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Weaken Knees (elite)",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          hexedElite(FOE, K.hex(FOE, { k: 0.4 }), over(K.shackles(FOE, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.shackles(FOE)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE),
            over(
              K.motionGhost(FOE, C.foe) + K.shackles(FOE, 1, 1) + K.snap(FOE, K.knees(FOE)[0], 0.5),
            ),
          ),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.shackles(cb)))],
      }),
    ],
    captions: [
      "cast (1 s): the leech, the pool, and two bands closing round the knees on the lower rim with a short chain between. The elite's gold edge on the first second (#5274). 1 to 13 s",
      "worn, standing still: -1 to -3.4 health degeneration (the pips, moving or not) and the shackles, lit along their tops. Nothing moves; the bands are the warning",
      "the pulse (300 ms, every 1 s while the foe moves): the bands flash lit and the cracks drive up from the knee, 5 to 17 damage under necromancer.weaken-knees. The motion ghosts are the study's; in game the body is simply moving",
      "1.9x: the shackles. The only Dark mark at the feet of a standing body (the pool is under it, the stake was board A's ground exception); the chain is the tell against a plain lit rim",
    ],
  });
}

// 10 Defile Flesh ------------------------------------------------------------------------
{
  const rnd = prng(110);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Defile Flesh",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.5), K.price(CASTER, 2, rnd, 0.8)),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.crust(FOE, 0.5))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.7), hexed(FOE, K.hex(FOE), over(K.crust(FOE)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          plain(NEAR2, C.foe, 0.9),
          wear(hexed(FOE, K.hex(FOE), over(K.crust(FOE))), over(K.healPin(FOE, 0.55))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.crust(cb)))],
      }),
    ],
    captions: [
      "cast (1 s): the price (10% of max health, two droplets into the caster's pool) then the smoke; the leech, the pool, and a crust forming over the foe's chest, 400 ms. 5 to 29 s",
      "worn (5 to 29 s): the crust: four deep plates over the chest with lit seams between them, a scab the flesh cannot heal through. Nothing moves; the crust does not count heals",
      "a heal lands (the foe's Monk, the pin): it heals two thirds. The number is the renderer's and smaller; the crust does not change and nothing is sent under necromancer.defile-flesh: a worn mark, no snap",
      "1.9x: the crust. Reads apart from board A's sigil at the same chest (a ring with spokes, burnt) by being plates with seams, flat and broken; apart from the sores by being on the chest and having no maroon",
    ],
  });
}

// 11 Plague Touch ------------------------------------------------------------------------
{
  const rnd = prng(111);
  const cb = /** @type {Pt} */ ([125, 122]);
  const cues3 = (/** @type {Pt} */ b, a = 1) =>
    K.bleedCue(b, rnd) + K.poisonCue(b) + K.weakCue(b, a);
  rows.push({
    name: "Plague Touch",
    beats: [
      scene({
        actors: [
          wear(casting(TOUCH, C.friend, 0.5), over(cues3(TOUCH))),
          foe(FOE, over(K.palm(FOE, 0.6))),
        ],
      }),
      scene({
        actors: [
          friend(TOUCH, over(K.weakCue(TOUCH, 0.4) + K.poisonCue(TOUCH))),
          foe(FOE, over(K.palm(FOE, 1, 0.6) + K.bleedCue(FOE, rnd))),
        ],
        air: K.plagueThread(
          K.hand(TOUCH, FOE),
          K.chest(FOE),
          [CUE.bleed, CUE.poison, CUE.weak],
          0.6,
        ),
      }),
      scene({
        actors: [plain(TOUCH, C.friend), foe(FOE, over(cues3(FOE)))],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.palm(cb, 1, 0.5)))],
        air: K19.plagueThread(
          /** @type {Pt} */ ([cb[0] - 95, cb[1] + 30]),
          K19.chest(cb),
          [CUE.bleed, CUE.poison, CUE.weak],
          0.45,
        ),
      }),
    ],
    captions: [
      "the touch (0.75 s, no recharge): the caster adjacent, wearing Bleeding, Poison and Weakness; the palm pressing on the foe's chest. Three conditions will go",
      "the plague (400 ms): the caster's three cues peel off and ride the smoke thread from the hand into the palm, each mote in its cue's colour; the foe's cues come up as each arrives (Bleeding first). The caster's fade as they leave",
      "after: the caster clean, the foe wearing all three, the same durations. Nothing of the Necromancer's stays on either body: moved, not spent. No damage, no hex, no snap",
      "1.9x: the thread with the motes riding it, arriving under the palm. The thread is the Dark kit's smoke tendril with the lit rim; the motes are the only things on a Dark board in the renderer's cue colours",
    ],
  });
}

// 12 Plague Sending -----------------------------------------------------------------------
{
  const rnd = prng(112);
  const cb = /** @type {Pt} */ ([110, 118]);
  const cb2 = /** @type {Pt} */ ([190, 150]);
  rows.push({
    name: "Plague Sending",
    beats: [
      scene({
        actors: [
          wear(
            casting(CASTER, C.friend, 0.5),
            K.price(CASTER, 2, rnd, 0.8),
            over(K.bleedCue(CASTER, rnd) + K.poisonCue(CASTER)),
          ),
          plain(FOE),
          plain(ADJ),
          plain(NEAR2),
        ],
      }),
      scene({
        actors: [
          friend(CASTER, over(K.poisonCue(CASTER))),
          foe(FOE, over(K.bleedCue(FOE, rnd))),
          plain(ADJ),
          plain(NEAR2),
        ],
        air: K.plagueThread(K.hand(CASTER, FOE), K.chest(FOE), [CUE.bleed, CUE.poison], 0.5),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          foe(FOE, over(K.bleedCue(FOE, rnd) + K.poisonCue(FOE))),
          foe(ADJ, over(K.bleedCue(ADJ, rnd))),
          foe(NEAR2, over(K.poisonCue(NEAR2))),
        ],
        air:
          K.plagueThread(K.chest(FOE), K.chest(ADJ), [CUE.bleed, CUE.poison], 0.7, 0.9, 0.8) +
          K.plagueThread(K.chest(FOE), K.chest(NEAR2), [CUE.poison, CUE.bleed], 0.6, 0.9, 0.8),
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.bleedCue(cb, rnd))), foe(cb2, over(K19.poisonCue(cb2)))],
        air: K19.plagueThread(
          K19.chest(cb),
          K19.chest(cb2),
          [CUE.bleed, CUE.poison],
          0.5,
          0.95,
          0.85,
        ),
      }),
    ],
    captions: [
      "cast (1 s): the price (10%) at the hand, the caster wearing Bleeding and Poison. One to 2.6 conditions will go (here two); the smoke is the thread itself",
      "the plague (400 ms): the two cues ride the thread from the hand into the target's chest; the caster's fade as they go. The same thread as the touch, crossing the gap a touch does not have",
      "the copies (400 ms more): from the target's chest the thread forks to every adjacent foe and the same cues come up on each, copied, not moved; the target keeps its own. Three bodies plagued, one message",
      "1.9x: the fork, a thread from a plagued foe to its neighbour with the copies riding it. The only thread on the Dark boards that runs foe to foe; nothing else Dark draws between two enemies",
    ],
  });
}

// 13 Plague Signet (elite) ------------------------------------------------------------------
{
  const rnd = prng(113);
  const cb = /** @type {Pt} */ ([125, 122]);
  const cues4 = (/** @type {Pt} */ b, a = 1) =>
    K.bleedCue(b, rnd) + K.poisonCue(b) + K.weakCue(b, a) + K.diseaseCue(b, a);
  rows.push({
    name: "Plague Signet (elite)",
    beats: [
      scene({
        actors: [
          wear({ ...casting(CASTER, C.friend, 0.6), elite: true }, over(cues4(CASTER))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          friend(CASTER, over(K.weakCue(CASTER, 0.35) + K.diseaseCue(CASTER, 0.5))),
          foe(FOE, over(K.bleedCue(FOE, rnd) + K.poisonCue(FOE))),
        ],
        air: K.plagueThread(
          K.hand(CASTER, FOE),
          K.chest(FOE),
          [CUE.bleed, CUE.poison, CUE.weak, CUE.disease],
          0.5,
          1,
          1,
          true,
        ),
      }),
      scene({
        actors: [plain(CASTER, C.friend), foe(FOE, over(cues4(FOE)))],
      }),
      scene({
        Z: 1.9,
        actors: [foe(cb, over(K19.bleedCue(cb, rnd)))],
        air: K19.plagueThread(
          /** @type {Pt} */ ([cb[0] - 95, cb[1] + 30]),
          K19.chest(cb),
          [CUE.bleed, CUE.poison, CUE.weak, CUE.disease],
          0.4,
          1,
          1,
          true,
        ),
      }),
    ],
    captions: [
      "used (1 s): a signet, so no smoke at the hand and no price, as the Blood signets set; the caster wearing four conditions, the elite's gold edge. All of them will go, at 1 to 1.8 times their time left",
      "the plague, signet-wise (400 ms): the cues ride a pale thread, not smoke, the signet's line (no energy, no smoke); four motes, one per condition. Below Curses 5 it fails half the time: then nothing plays, the renderer's failure",
      "after: the caster clean, the foe wearing all four, longer. The elite's edge is gone with the second. The cues are the renderer's on both bodies throughout",
      "1.9x: the signet thread, pale and thin, beside the touch's smoke thread (row 11): same motes, same way, a different line. A spectator tells the signet from the spell by the line's colour",
    ],
  });
}

// 14 Feast of Corruption (elite) -------------------------------------------------------------
{
  const rnd = prng(114);
  const cb = /** @type {Pt} */ ([125, 122]);
  const hand = K.hand(CASTER, FOE);
  rows.push({
    name: "Feast of Corruption (elite)",
    beats: [
      scene({
        actors: [
          { ...casting(CASTER, C.friend, 0.5), elite: true },
          hexed(FOE, K.hex(FOE), over(K.sores(FOE, 1, 0.3))),
          hexed(ADJ, K.hex(ADJ), over(K.crust(ADJ))),
          plain(NEAR2),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { pulse: 1 }), over(K.sores(FOE) + K.feast(FOE, hand, rnd, 0.5))),
          hexed(ADJ, K.hex(ADJ, { pulse: 1 }), over(K.crust(ADJ) + K.feast(ADJ, hand, rnd, 0.4))),
          wear(plain(NEAR2, C.foe, 0.7), over(K.D.burst(K.chest(NEAR2), R * 0.55, rnd, 0.9))),
        ],
        air:
          K.D.lifeThread(K.chest(FOE), hand, rnd, { k: 0.5 }) +
          K.D.lifeThread(K.chest(ADJ), hand, rnd, { k: 0.4 }),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend, 0.95), over(K.D.darkPulse(hand, 4.5 * S, 0.95))),
          hexed(FOE, K.hex(FOE), over(K.sores(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.crust(ADJ))),
          plain(NEAR2, C.foe, 0.7),
        ],
        air:
          K.D.lifeThread(K.chest(FOE), hand, rnd, { k: 1 }) +
          K.D.lifeThread(K.chest(ADJ), hand, rnd, { k: 1 }),
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            cb,
            K19.hex(cb, { pulse: 1 }),
            over(
              K19.sores(cb) +
                K19.feast(cb, /** @type {Pt} */ ([cb[0] - 110, cb[1] + 20]), rnd, 0.55),
            ),
          ),
        ],
      }),
    ],
    captions: [
      "cast (2 s): the elite's edge on the caster, the smoke crossing to a hexed target (Suffering's sores), a hexed neighbour (Defile Flesh's crust) and a plain one. No new mark forms: Feast puts nothing on",
      "the feast (400 ms): the Dark burst at every chest, 16 to 67 shadow damage; on the two hexed bodies Blood's bite besides, beads drawn out of the chest, and a life thread to the caster's hand from each, 8 to 34 stolen. The plain foe only bursts",
      "the threads arrive: the dark pulse at the hand, the caster's bar up by two takes. The hexes stay as they were; Feast feeds on them, it does not spend them",
      "1.9x: the burst and the bite on one hexed body. The burst is #5332's violet-black blob with its shards; the bite is the Blood hex board's beads. Feast is the one spell on this board drawn from the caster, and only when the caster is a hit",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------------

/** The kit on a floor: four rot hexes and one condition mid-clot. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const A = /** @type {Pt} */ ([62, 96]),
    B = /** @type {Pt} */ ([150, 150]),
    B2 = /** @type {Pt} */ ([205, 118]),
    Cc = /** @type {Pt} */ ([112, 62]),
    E = /** @type {Pt} */ ([218, 190]);
  const s = scene({
    actors: [
      hexed(A, K.hex(A), over(K.sores(A, 1, 0.5))),
      hexed(B, K.hex(B), over(K.crust(B))),
      hexed(B2, K.hex(B2), over(K.tick(B2, 0.6))),
      hexed(Cc, K.hex(Cc), over(K.shackles(Cc))),
      foe(E, over(K.clot(K.strikeHand(E), CUE.weak, 0.9) + K.weakCue(E, 0.4))),
    ],
  });
  K.rimOn.value = was;
  return s;
};

/** Four bodies at 1.9x, one mark each. @param {Array<(b: Pt) => string>} marks */
const closeUps = (marks, isHexed = true) => {
  const pts = /** @type {Pt[]} */ ([
    [68, 74],
    [182, 74],
    [68, 164],
    [182, 164],
  ]);
  return scene({
    Z: 1.9,
    actors: marks.map((m, i) =>
      isHexed ? hexed(pts[i], K19.hex(pts[i]), over(m(pts[i]))) : foe(pts[i], over(m(pts[i]))),
    ),
  });
};

/** The stack: Suffering, Parasitic Bond, Weaken Knees and Defile Flesh on one body at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      hexed(
        b,
        K2.hex(b),
        over(K2.sores(b, 1, 0.4) + K2.tick(b, 0.6) + K2.shackles(b) + K2.crust(b)),
      ),
    ],
  });
};

/** A 4v4 at game zoom, 1 px per unit: a plague landing and a feast in a melee. */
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
    e4 = P(215, 175);
  const hand = K1.hand(f4, e1);
  const inner = scene({
    Z: 1,
    actors: [
      plain(f1, C.friend),
      friend(f2, over(K1.poisonCue(f2))),
      plain(f3, C.friend),
      wear(plain(f4, C.friend, 0.9), over(K1.D.darkPulse(hand, 4, 0.9))),
      hexed(e1, K1.hex(e1, { pulse: 1 }), over(K1.sores(e1) + K1.feast(e1, hand, rnd, 0.5))),
      foe(e2, over(K1.bleedCue(e2, rnd) + K1.poisonCue(e2))),
      hexed(e3, K1.hex(e3), over(K1.tick(e3, 0.6))),
      hexed(e4, K1.hex(e4), over(K1.shackles(e4) + K1.weakCue(e4))),
    ],
    air:
      K1.D.lifeThread(K1.chest(e1), hand, rnd, { k: 0.8 }) +
      K1.plagueThread(K1.hand(f2, e2), K1.chest(e2), [CUE.bleed, CUE.poison], 0.6),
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
  "the clot / worn",
  "worn / the trigger / the plague",
  "end beat / 1.9x",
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

{
  const rnd = prng(900);
  extraRow(
    rows.length,
    "Floors: the kit on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd, false),
        "Heavenly Court marble: deep and smoke carry on the pale floor without a rim; the pools read as shadow. The clot's motes and the sores' maroon are the colours that could fight a pale floor, and each sits on deep smoke",
        HEAVENLY,
      ],
      [
        kitOn(rnd, false),
        "Isle wet sand: the same. Marks on the body (sores, crust, tick, shackles, clot) are lit along their upper edge on every floor, since the body is dark everywhere",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: the pools merge with the ground and the leeches' tails vanish past the rim; the shackles' lower edge goes with them. What #5289 found for soot",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule): pools and leeches edged in the pale violet, the kit reads. Dark floors flip `rimOn`; nothing else changes",
        TRAIN,
      ],
    ],
  );
}
{
  const rnd = prng(901);
  extraRow(
    rows.length + 1,
    "Reads apart: every mark at 1.9x, four to a panel, and the kit at game zoom",
    [
      [
        closeUps(
          [
            (b) => K19.clot(K19.strikeHand(b), CUE.weak, 1),
            (b) => K19.clot(K19.breast(b), CUE.crack, 1),
            (b) => K19.clot(K19.flank(b), CUE.poison, 1),
            (b) => K19.palm(b, 1),
          ],
          false,
        ),
        "the clots, one shape in three places and three colours: Weakness at the weapon hand, Cracked Armor at the breast, Poison at the upper flank; and the palm at the chest. Plain bodies: a condition is no hex",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.sores(b, 1, 0.5),
          (b) => K19.crust(b),
          (b) => K19.tick(b, 0.7),
          (b) => K19.shackles(b),
        ]),
        "the rot hexes: the sores (belly, maroon cores), the crust (chest, plates and seams), the tick (nape, one body with legs), the shackles (knees, two bands and a chain). Four heights, four silhouettes, the leech on each",
        STUDY,
      ],
      [
        closeUps(
          [
            (b) =>
              K19.plagueThread(
                /** @type {Pt} */ ([b[0] - 60, b[1] + 18]),
                K19.chest(b),
                [CUE.bleed, CUE.poison],
                0.5,
              ),
            (b) =>
              K19.plagueThread(
                /** @type {Pt} */ ([b[0] - 60, b[1] + 18]),
                K19.chest(b),
                [CUE.bleed, CUE.poison, CUE.weak],
                0.5,
                1,
                1,
                true,
              ),
            (b) => K19.envenomTear(b, 0.8, rnd) + K19.clot(K19.flank(b), CUE.poison, 0.9),
            (b) => K19.feast(b, /** @type {Pt} */ ([b[0] - 70, b[1] + 10]), rnd, 0.5),
          ],
          false,
        ),
        "the threads and the takes: the plague on smoke (spell, touch), the plague on the pale line (signet), Envenom's green tear with its clot, and Feast's burst and bite. The bite draws out; the plague brings in",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom (1 px per unit): Feast's thread from the front foe to a friend's hand, a Plague Touch landing on the second foe, a tick and shackles behind. The leech says Dark hex at this size; the cue colours say which condition",
        STUDY,
      ],
    ],
  );
}
{
  const rnd = prng(902);
  const L = /** @type {Pt} */ ([78, 122]);
  const Rr = /** @type {Pt} */ ([178, 122]);
  extraRow(
    rows.length + 2,
    "The stack, the plague beside the bite at 1.9x, reduced motion, and no caster in view",
    [
      [
        stackClose(),
        "the stack (2.4x): Suffering, Parasitic Bond, Weaken Knees and Defile Flesh on one body. One leech, one pool, each at its own place: belly, nape, knees, chest. No two rot marks share a height",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            foe(L, over(K19.palm(L, 1, 0.5) + K19.bleedCue(L, rnd))),
            hexed(
              Rr,
              K19.hex(Rr, { pulse: 1 }),
              over(
                K19.sores(Rr) +
                  K19.feast(Rr, /** @type {Pt} */ ([Rr[0] - 80, Rr[1] + 30]), rnd, 0.55),
              ),
            ),
          ],
          air: K19.plagueThread(
            /** @type {Pt} */ ([L[0] - 70, L[1] + 26]),
            K19.chest(L),
            [CUE.bleed, CUE.poison],
            0.55,
          ),
        }),
        "the plague beside the bite (1.9x): both 400 ms, both on a thread. The plague's motes arrive at the chest in the cues' colours; the bite's beads leave the chest, maroon, toward the caster. Direction and colour tell them apart",
        STUDY,
      ],
      [
        scene({
          actors: [
            foe(/** @type {Pt} */ ([70, 122]), over(K.clot(K.strikeHand([70, 122]), CUE.weak, 1))),
            hexed(
              /** @type {Pt} */ ([150, 122]),
              K.hex([150, 122]),
              over(K.shackles([150, 122], 1, 1) + K.snap([150, 122], K.knees([150, 122])[0], 0.5)),
            ),
            foe(/** @type {Pt} */ ([225, 122]), over(K.bleedCue([225, 122], rnd))),
          ],
          air: K.plagueThread(
            /** @type {Pt} */ ([180, 170]),
            K.chest([225, 122]),
            [CUE.bleed, CUE.poison],
            0.5,
          ),
        }),
        "reduced motion: the clot is its collapsed frame held, the thread stands with its motes still, the pulse is its mid frame, no cracks growing. The sores do not weep, the tick does not swell: the worn frame at its mean",
        STUDY,
      ],
      [
        scene({
          actors: [
            hexed(FOE, K.sink(FOE, 0.5), over(K.tick(FOE, 1, 0.6, 0.6))),
            hexed(
              ADJ,
              K.hex(ADJ, { pulse: 1 }),
              over(
                K.crust(ADJ) +
                  K.feast(ADJ, /** @type {Pt} */ ([ADJ[0] - 90, ADJ[1] + 10]), rnd, 0.5),
              ),
            ),
          ],
        }),
        "no caster in view: Parasitic Bond's tick lets go and fades with the leech, no thread; Feast's burst and bite play whole on the hexed body and the life thread is simply not drawn. The plagues always have their foe to draw to",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length) {
  console.error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
  process.exit(1);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Curses), the rot and the conditions: Necromancer slice 3, board C, of #5273 · 1.4 px/unit · caster left (friend), target right (foe, facing left)",
    13,
  ) +
  text(
    LEFT,
    38,
    "a condition is put on by smothering (the clot, then the renderer's cue); a touch is a palm; a plague rides the smoke; the rot hexes wear a mark. None past r+6",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (body always, ground on dark floors) · maroon ${DARK.maroonLit} · the motes: grey ${CUE.weak}, green ${CUE.poison}, white ${CUE.crack}, red ${CUE.bleed}, olive ${CUE.disease}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo · brass is the renderer's ring · the cues on the bodies are the renderer's (body-conditions.ts) · white pins are heals · motion ghosts and the dashed ring are the study's",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, foes 38 u apart (nearby 81 u) · hex halo over the bar, bar r+8..r+12, nothing past r+6 · clot 400 ms, plague 400 ms, pulse 300 ms · a trigger is a message under the skill's own id",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-rot-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
