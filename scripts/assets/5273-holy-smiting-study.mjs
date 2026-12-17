// Holy, the first family board, and the Smiting Prayers strikes, shot and
// areas: the signature study for #5331 (Monk slice 1 of #5273). Row 1 is
// the family language: the ray and its four steps, the flash ring and the
// motes, the ground symbol beside the #5274 elite sigil, a smite beside a
// heal glow. Then twelve skills, four beats each: cast, the instant or the
// travel, impact, and the bonus, the pulse or the end beat. Then the three
// palest shipped floors without and with the warm edge (white-gold on pale
// stone is this family's risk), the two darkest floors, and a row that puts
// an elite caster's sigil next to Symbol of Wrath and Kirin's Wrath.
//
// Every shape is a flat fill, a polyline or a stepped-alpha disc, which is
// all the renderer's SignaturePainter has. Light falls from above, never up
// from the ground. No soot, no dust, no debris. No red, no blue, no shake.
//
// Run: node scripts/assets/5273-holy-smiting-study.mjs
// Writes docs/art/5273-holy-smiting-study.png and prints its byte size.

import {
  C,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { holyVocab } from "./holy-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;

const {
  u,
  BODY,
  HOLY,
  TRAIN,
  HALL,
  SNOW,
  WET_SAND,
  HEAVENLY,
  along,
  dir,
  step,
  hand,
  head,
  feet,

  holyRay,
  flashRing,
  holyMotes,
  moteThread,
  shockRing,
  pinFlash,
  spear,
  splinters,
  runeLine,
  palmFlash,
  symbol,
  pillar,
  spikeFence,
  eliteSigil,
  castGlow,
  gather,
  scene,
} = holyVocab(S);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const ADJ = /** @type {Pt} */ ([214, 150]);
const ADJ2 = /** @type {Pt} */ ([150, 170]);
const NEAR = /** @type {Pt} */ ([98, 118]); // a touch target: adjacent to the caster
const RAY_H = 75; // units: the shaft reaches the top of the panel
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** A soft heal glow, what Smiting is set apart from: a wide stepped disc round a body, no edge, no shaft. @param {Pt} b */
const healGlow = (b) =>
  disc(b[0], b[1], u(BODY) * 1.9, HOLY.light, 0.18) +
  disc(b[0], b[1], u(BODY) * 1.5, HOLY.light, 0.25) +
  disc(b[0], b[1], u(BODY) * 1.15, HOLY.core, 0.3);

/** The plain single-ray impact on `t`: a ray of width `w` and the flash ring. @param {Pt} t @param {number} [w] @param {number} [ring] @param {number} [k] */
const rayHit = (t, w = 6, ring = 14, k = 1) =>
  holyRay(feet(t), w, RAY_H, k) + flashRing(feet(t), ring, Math.min(1, k));

/** @type {Row[]} */
const rows = [];

// 0 Family language ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const ft = feet(t);
  // the ray's four steps, drawn apart on an empty spot so the steps show
  const demo = /** @type {Pt} */ ([200, 150]);
  let steps = "";
  const cols = [HOLY.edge, HOLY.gold, HOLY.light, HOLY.core];
  const widths = [1, 0.78, 0.5, 0.22];
  cols.forEach((col, i) => {
    const x = demo[0] - u(22) + i * u(14);
    const hw = (u(9) * widths[i]) / 2;
    steps += `<rect x="${f(x - hw)}" y="${f(demo[1] - u(40))}" width="${f(hw * 2)}" height="${f(u(40))}" fill="${col}" fill-opacity="${f([0.55, 0.8, 0.9, 1][i])}"/>`;
  });
  rows.push({
    name: "Holy: the family language",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1,
        air: holyRay(ft, 6, RAY_H) + flashRing(ft, 14) + steps,
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 2,
        air:
          flashRing(ft, 18, 0.7) +
          holyMotes(ft, 14, 10, prng(3), 0.8) +
          moteThread(t, hand(c, t), 9, prng(4)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 3,
        ground: eliteSigil(c) + symbol(ft, 16, 0.5),
        air: "",
      }),
      scene({
        casterAt: c,
        foes: [t],
        allies: [[62, 70]],
        seed: 4,
        air: healGlow([62, 70]) + rayHit(t),
      }),
    ],
    captions: [
      "the ray: four steps, edge #a87a2a 1.0 · gold #e8c060 0.78 · light #ffe9b0 0.5 · core #fffaf0 0.22 of the width, fading upward in three segments; a flash where it lands",
      "the rest of the kit: the flash ring (edge outside, white inside, seen at a slant), motes 1 u drifting up and fading, a mote thread strung on an arc",
      "apart from #5274: the elite sigil under the caster is a doubled gold ring with diamonds; a Holy symbol lies at the target's spot and is a square and a cross",
      "apart from a heal: a heal is a soft wide glow round an ally with no edge; a smite is a narrow shaft with a hard edge onto a foe",
    ],
  });
}

// 1 Smite --------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    ft = feet(t);
  rows.push({
    name: "Smite",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 101, air: castGlow(c, t, prng(11)) }),
      scene({ casterAt: c, foes: [t], seed: 102, air: gather(t, RAY_H) }),
      scene({ casterAt: c, foes: [t], seed: 103, air: rayHit(t) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        air:
          holyRay(ft, 6, RAY_H, 1.5) +
          flashRing(ft, 18, 0.5) +
          holyRay([ft[0] + u(5), ft[1] + u(1)], 3.5, RAY_H) +
          flashRing([ft[0] + u(5), ft[1] + u(1)], 10),
      }),
    ],
    captions: [
      "cast: a light on the raised hand and five motes gathering over it · the cast time",
      "the instant: a bright point high over the target and the first 1.5 u line of the shaft · 60 ms",
      "impact: a 6 u ray onto the feet with the landing flash and a 14 u flash ring · 150 ms, then the shaft fades upward over 250 ms",
      "bonus (damage 2, the target was attacking): a second 3.5 u ray 5 u to the side, 80 ms after the first, while the first is dimming: a double strike",
    ],
  });
}

// 2 Banish -------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Banish",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 201, air: castGlow(c, t, prng(21)) }),
      scene({ casterAt: c, foes: [t], seed: 202, air: rayHit(t) + shockRing(t, 15) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 203,
        air: holyRay(feet(t), 6, RAY_H, 1.5) + flashRing(feet(t), 14, 0.5) + shockRing(t, 24, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 204,
        air:
          holyRay(feet(t), 6, RAY_H, 1.5) +
          flashRing(feet(t), 14, 0.5) +
          shockRing(t, 48, 0.6) +
          shockRing(t, 30, 0.35),
      }),
    ],
    captions: [
      "cast: the same hand light and motes as Smite",
      "impact: the ray, and a white-gold ring 15 u round the body's centre, at body height (round, not squashed): it is pushed out of the body",
      "the push: the ring expands to 24 u and fades over 250 ms while the shaft dims; nothing on the ground but the flash ring",
      "bonus (a summoned target): the ring is twice the size, out to 48 u, with a second fainter ring behind it",
    ],
  });
}

// 3 Spear of Light -----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const d = dir(c, t);
  const mid = along(c, t, 0.55, u(8));
  const ch = /** @type {Pt} */ ([t[0], t[1] - u(4)]);
  rows.push({
    name: "Spear of Light",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 301,
        air: spear(step(h, d, u(6)), d, 12, prng(31)) + holyMotes(h, 4, 3, prng(32), 0.5),
      }),
      scene({ casterAt: c, foes: [t], seed: 302, air: spear(mid, d, 20, prng(33)) }),
      scene({ casterAt: c, foes: [t], seed: 303, air: splinters(ch, 9, 18, prng(34)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 304,
        air:
          splinters(ch, 9, 22, prng(34), 0.5) +
          holyRay(feet(t), 4, RAY_H * 0.8) +
          flashRing(feet(t), 10),
      }),
    ],
    captions: [
      "cast: the spear forms at the hand, 12 u, with a few motes · the cast time",
      "travel: a 20 u slim spear of light, core inside gold inside the edge, a 12 u tail and six 1 u motes shed behind it · the flight",
      "impact: it shatters on the chest into nine light splinters flung to 18 u · 150 ms. No sprite: delete its SKILL_SPRITE row",
      "bonus (the foe was attacking): a short 4 u ray drops on the spot as the splinters fade",
    ],
  });
}

// 4 Word of Censure ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Word of Censure",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 401,
        air: castGlow(c, t, prng(41)) + holyMotes(head(t), 4, 5, prng(42), 0.4),
      }),
      scene({ casterAt: c, foes: [t], seed: 402, air: rayHit(t, 10, 16) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 403,
        air: holyRay(feet(t), 10, RAY_H, 1.4) + flashRing(feet(t), 16, 0.6) + runeLine(t, 16),
      }),
      scene({ casterAt: c, foes: [t], seed: 404, air: runeLine(t, 16, 0.45) }),
    ],
    captions: [
      "cast: the hand light, and four motes already gathering over the target's head · the cast time",
      "impact: a heavy 10 u ray and a 16 u flash ring · 150 ms. One look: the recharge part is not read",
      "the stamp: a 16 u straight gold bar with end ticks, 7 u over the head, as the shaft dims: 'censured'. A bar, not a ring",
      "aftermath: the bar alone, fading over 600 ms. Nothing covers the name or the bars above it (ADR-0070): it sits between head and name",
    ],
  });
}

// 5 Bane Signet --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Bane Signet",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 501, air: castGlow(c, t, prng(51)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 502,
        air: holyRay(feet(t), 14, 45) + flashRing(feet(t), 12),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 503,
        air: holyRay(feet(t), 14, 45, 1.4) + flashRing(feet(t), 20, 0.8) + shockRing(t, 20, 0.5),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 504,
        air: holyRay(feet(t), 14, 45, 1.6) + flashRing(feet(t), 30, 0.7) + pinFlash(t),
      }),
    ],
    captions: [
      "cast: the hand light · the cast time",
      "impact: a hammer blow from above: a short wide shaft, 14 u by 45 u, and a 12 u flash ring · 120 ms",
      "the blow: a light shock ring, 20 u, no dust (Holy is clean) · fades over 200 ms",
      "knockdown (knocked): the body falls, the ring is 30 u and a white flash with four short rays pins the fallen body",
    ],
  });
}

// 6 Castigation Signet -------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Castigation Signet",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 601, air: castGlow(c, t, prng(61)) }),
      scene({ casterAt: c, foes: [t], seed: 602, air: rayHit(t) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 603,
        air:
          holyRay(feet(t), 6, RAY_H, 1.5) +
          flashRing(feet(t), 14, 0.5) +
          moteThread(t, hand(c, t), 10, prng(63), 0.5),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 604,
        air:
          moteThread(t, hand(c, t), 10, prng(63), 1) +
          disc(hand(c, t)[0], hand(c, t)[1], u(4), HOLY.light, 0.8),
      }),
    ],
    captions: [
      "cast: the hand light · the cast time",
      "impact: the plain 6 u ray and 14 u flash ring · 150 ms",
      "energy: ten gold motes leave the target on a shallow arc toward the caster as the shaft dims · 300 ms",
      "the return: the thread arrives at the caster's hand, which lights for 100 ms. Without `energy` the row ends at beat 2",
    ],
  });
}

// 7 Signet of Judgment -------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Signet of Judgment",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 701,
        air: castGlow(c, t, prng(71)) + gather(t, RAY_H),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 702,
        air: pillar(feet(t), 18, RAY_H, 22, prng(72), 0.6) + flashRing(feet(t), 40),
      }),
      scene({
        casterAt: c,
        foes: [ADJ, ADJ2],
        down: [t],
        seed: 703,
        air:
          pillar(feet(t), 18, RAY_H, 22, prng(72), 0.2, 0.8) +
          flashRing(feet(t), 44, 0.5) +
          holyRay(feet(ADJ), 3.5, 50) +
          holyRay(feet(ADJ2), 3.5, 50) +
          pinFlash(t),
      }),
      scene({
        casterAt: c,
        foes: [ADJ, ADJ2],
        down: [t],
        seed: 704,
        air:
          holyRay(feet(t), 18, RAY_H, 1.6) +
          holyRay(feet(ADJ), 3.5, 50, 1.5) +
          holyRay(feet(ADJ2), 3.5, 50, 1.5) +
          pinFlash(t, 0.5),
      }),
    ],
    captions: [
      "cast: the hand light and the bright point high over the target · the cast time",
      "impact: an 18 u pillar slams down with a glowing 22 u ground disc and a gold flash ring out to the adjacent radius, 40 u · 120 ms. The biggest strike of the slice",
      "the spread: each other hit gets a 3.5 u ray; the target is knocked and a flash pins it. Every `knocked` body gets the pin",
      "aftermath: the pillar and the small rays fade upward over 300 ms, the pin fades with them. No shake: Smiting is crisp",
    ],
  });
}

// 8 Holy Strike --------------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  rows.push({
    name: "Holy Strike",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 801, air: castGlow(c, t, prng(81)) }),
      scene({ casterAt: c, foes: [t], seed: 802, air: palmFlash(t, 6, 14, prng(82), 0.5) }),
      scene({ casterAt: c, foes: [t], seed: 803, air: palmFlash(t, 6, 18, prng(82), 1) }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 804,
        air: palmFlash([t[0], t[1] + u(4)], 6, 18, prng(82), 1) + holyRay(feet(t), 5, RAY_H * 0.9),
      }),
    ],
    captions: [
      "cast: a touch skill: the target is adjacent, the hand light is on the near side · the cast time",
      "the touch: a gold-white palm flash at the chest, 5 u, the side rays just starting · 60 ms",
      "impact: the palm flash with six short rays bursting sideways to 18 u, at body height · 150 ms, no ring on the ground",
      "bonus (damage 2, the foe is knocked down): a 5 u ray from above joins the burst on the fallen body",
    ],
  });
}

// 9 Stonesoul Strike ---------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  const t2 = /** @type {Pt} */ ([200, 118]);
  rows.push({
    name: "Stonesoul Strike",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 901, air: castGlow(c, t, prng(91)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 902,
        air: palmFlash(t, 6, 14, prng(92), 0.5, HOLY.jade),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 903,
        air: palmFlash(t, 6, 18, prng(92), 1, HOLY.jade),
      }),
      scene({
        casterAt: c,
        foes: [t, t2],
        seed: 904,
        air: palmFlash(t, 6, 18, prng(92), 1, HOLY.jade) + palmFlash(t2, 6, 18, prng(82), 1),
      }),
    ],
    captions: [
      "cast: the same as Holy Strike",
      "the touch: the same palm flash, with the burst tinted pale jade #b9e3c4 on a deeper jade edge #6fae86",
      "impact: Holy Strike's code with the jade tint; the core stays white so it is still Holy, not Water",
      "side by side: Stonesoul (left) and Holy Strike (right). Pale jade is small, a tint in the rays, never a fill, so it never reads as Water's blue",
    ],
  });
}

// 10 Symbol of Wrath ---------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const spot = /** @type {Pt} */ ([t[0] + u(6), t[1] + u(14)]);
  rows.push({
    name: "Symbol of Wrath",
    beats: [
      scene({ casterAt: c, foes: [t, ADJ], seed: 1001, air: castGlow(c, t, prng(1)) }),
      scene({ casterAt: c, foes: [t, ADJ], seed: 1002, ground: symbol(spot, 16, 0), air: "" }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1003,
        ground: symbol(spot, 16, 1),
        air: holyRay(spot, 3, RAY_H) + holyMotes(spot, 6, 8, prng(2), 0.5),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1004,
        ground: symbol(spot, 16, 0, 0.4),
        air: holyMotes(spot, 5, 10, prng(3), 1, 0.5),
      }),
    ],
    captions: [
      "cast: the hand light · the cast time",
      "the symbol: a 16 u square and a cross through it, etched in light on the ground at the target's spot, lines 1.5 u, gold on the warm edge · it stays 5 s",
      "pulse (groundPulse, each second): the lines flare to 2.3 u with a white core, a 3 u ray drops on the centre and six motes rise · 200 ms",
      "the last second: the symbol fades to nothing, the last motes drift off. It never moves with the target: it is a spot, not a sigil under a caster",
    ],
  });
}

// 11 Ray of Judgment ---------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const spot = /** @type {Pt} */ ([t[0] + u(4), t[1] + u(14)]);
  rows.push({
    name: "Ray of Judgment",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1101,
        air: castGlow(c, t, prng(5)) + gather(t, RAY_H),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1102,
        air: pillar(spot, 12, RAY_H, 20, prng(6), 0),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1103,
        air: pillar(spot, 12, RAY_H, 20, prng(6), 1),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 1104,
        air: pillar(spot, 12, RAY_H, 20, prng(7), 0, 0.45),
      }),
    ],
    captions: [
      "cast: the hand light and the bright point high over the spot · the cast time",
      "the column: a steady 12 u column of light onto the spot with the ground glowing out to 20 u under it · it stands 5 s",
      "pulse (each second): a brighter throb down the column (a second 6.6 u shaft inside it) and eight white-hot 1.2 u sparks at the base · 250 ms. Burning is the condition's own look",
      "the last second: the column thins and fades upward, the ground glow with it",
    ],
  });
}

// 12 Kirin's Wrath -----------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([125, 128]);
  const foes = /** @type {Pt[]} */ ([
    [168, 112],
    [92, 158],
  ]);
  rows.push({
    name: "Kirin's Wrath",
    beats: [
      scene({
        casterAt: c,
        foes,
        seed: 1201,
        air: castGlow(c, foes[0], prng(8)) + holyMotes(c, 6, 6, prng(9), 0.4),
      }),
      scene({ casterAt: c, foes, seed: 1202, air: spikeFence(c, 40, 16, -1, 0.6) }),
      scene({ casterAt: c, foes, seed: 1203, air: spikeFence(c, 40, 16, 0.4) }),
      scene({ casterAt: c, foes, seed: 1204, air: spikeFence(c, 40, 16, 3.6, 0.7) }),
    ],
    captions: [
      "cast: the hand light and motes round the caster · the cast time",
      "the fence: sixteen short light spikes on a 40 u ring round the caster's spot (the adjacent radius), 10 u tall, dim · it stands 5 s",
      "pulse (each second): a quick sweep round the ring lights the spikes in turn, the lit ones 18 u with a white core · 300 ms",
      "a later pulse: the sweep from the other side; the fence stays dim between pulses. Spikes, not a disc: it is nothing like #5274's sigil",
    ],
  });
}

// ---- floor rows --------------------------------------------------------------------

/** The kit on one floor: a ray, a ring, a symbol, a fence, a spear, motes. @param {Rnd} rnd @param {boolean} edged */
const kitOn = (rnd, edged) => {
  const foes = /** @type {Pt[]} */ ([
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 165],
  ]);
  const s = scene({
    casterAt: [-40, -40],
    foes,
    seed: 1,
    ground:
      symbol([foes[3][0] + u(40), foes[3][1] - u(10)], 14, 0.5) +
      spikeFence([60, 170], 22, 10, 0.4),
    air:
      holyRay(feet(foes[0]), 6, 45) +
      flashRing(feet(foes[0]), 14) +
      shockRing(foes[1], 22, 0.7) +
      splinters([foes[2][0], foes[2][1] - u(4)], 8, 16, rnd) +
      runeLine(foes[2], 14) +
      spear([205, 135], [0.9, -0.3], 18, rnd) +
      holyMotes(feet(foes[1]), 8, 6, rnd, 0.7),
  });
  return edged ? s : s.replaceAll(HOLY.edge, HOLY.light).replaceAll(HOLY.jadeDeep, HOLY.jade);
};

/** A 4v4 at game zoom (1 px per unit): two monks smiting, a symbol and a column. @param {Rnd} rnd */
const crowd = (rnd) => {
  const Z = 1 / S;
  const inner = scene({
    casterAt: [90, 220],
    allies: [
      [60, 170],
      [120, 275],
      [160, 200],
    ],
    foes: [
      [260, 150],
      [300, 230],
      [330, 180],
      [280, 300],
    ],
    seed: 9,
    ground: eliteSigil([90, 220]) + symbol([302, 248], 16, 1),
    air:
      holyRay(feet([260, 150]), 6, 75) +
      flashRing(feet([260, 150]), 14) +
      pillar([330, 198], 12, 75, 20, rnd, 1) +
      moteThread([300, 230], hand([160, 200], [300, 230]), 10, rnd) +
      holyRay([302, 248], 3, 75),
  });
  return `<g transform="translate(${f(PW / 2 - 200 * Z)} ${f(PH / 2 - 225 * Z)}) scale(${f(Z)})">${inner}</g>`;
};

// ---- the board ---------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the kit", "the instant / travel", "impact", "bonus / pulse / end beat"];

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
    checkCaption(ri, bi, row.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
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
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

extraRow(
  rows.length,
  "Pale floors: white-gold on the heavenly ground, snow and wet sand, without and with the warm edge",
  [
    [
      kitOn(prng(2001), false),
      "heavenly ground #e8dfc8, no edge: the ray, the rings, the rune and the symbol are the floor's own value and vanish; only the shock ring's body-height line holds",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001), true),
      "the same with the warm edge #a87a2a as the outer step of every shaft, ring, spike and line: all of it reads, and it still reads as light, not as brown",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001), true),
      "snow #7d8a8e, edged: the grey-blue floor makes the gold warmer; nothing is lost",
      SNOW,
    ],
    [
      kitOn(prng(2001), true),
      "wet sand #878472, edged: the closest floor to the gold's own value; the edge and the white core carry it",
      WET_SAND,
    ],
  ],
);

extraRow(
  rows.length + 1,
  "Dark floors: Training Ground grass and the hall flagstone; a 4v4 at game zoom",
  [
    [
      kitOn(prng(2002), true),
      "Training Ground grass #353926: light on dark is this family's easy case; the edge is invisible here and costs nothing",
      TRAIN,
    ],
    [kitOn(prng(2002), true), "the hall flagstone #3a3834: the same", HALL],
    [
      scene({
        casterAt: [62, 138],
        foes: [TARGET, ADJ, ADJ2],
        seed: 5,
        ground: symbol([ADJ2[0] + u(2), ADJ2[1] + u(12)], 16, 1),
        air:
          pillar(feet(TARGET), 18, RAY_H, 22, prng(2003), 1) +
          flashRing(feet(TARGET), 40) +
          holyRay(feet(ADJ), 3.5, 50) +
          holyRay([ADJ2[0] + u(2), ADJ2[1] + u(12)], 3, RAY_H),
      }),
      "overlap: Signet of Judgment over a pulsing Symbol of Wrath on the grass; the seeds differ and nothing is shared. Rays cross bodies; nothing covers bars or names",
      TRAIN,
    ],
    [
      crowd(prng(2004)),
      "a 4v4 at game zoom (1 px/unit): Smite, Ray of Judgment, Castigation's return, an elite caster's sigil and a Symbol of Wrath, all at once",
      TRAIN,
    ],
  ],
);

extraRow(
  rows.length + 2,
  "Reads apart: an elite caster's #5274 sigil beside Symbol of Wrath and Kirin's Wrath",
  [
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET, ADJ],
        seed: 6,
        ground: eliteSigil(CASTER) + symbol([TARGET[0] + u(6), TARGET[1] + u(14)], 16, 1),
        air: holyRay([TARGET[0] + u(6), TARGET[1] + u(14)], 3, RAY_H),
      }),
      "the sigil under the caster (doubled ring, diamonds, #d4a72c, 21 u) and the symbol at the target's spot (square and cross, 16 u, edged): round under the caster, square under the foe",
      STUDY,
    ],
    [
      scene({
        casterAt: [125, 128],
        foes: [
          [168, 112],
          [92, 158],
        ],
        seed: 7,
        ground: eliteSigil([125, 128]),
        air: spikeFence([125, 128], 40, 16, 0.4),
      }),
      "the sigil and Kirin's fence round the same caster: a 21 u flat ring inside a 40 u ring of standing spikes. The sigil is gone in 600 ms; the fence stands 5 s",
      STUDY,
    ],
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET, ADJ],
        seed: 8,
        ground: eliteSigil(CASTER) + symbol([TARGET[0] + u(6), TARGET[1] + u(14)], 16, 1),
        air: holyRay([TARGET[0] + u(6), TARGET[1] + u(14)], 3, RAY_H),
      }),
      "the same pair on the heavenly ground: the sigil has no edge (it is #5274's, not this slice's); the symbol keeps its edge and still reads",
      HEAVENLY,
    ],
    [
      scene({
        casterAt: [62, 138],
        foes: [TARGET],
        seed: 9,
        air: holyRay(feet(TARGET), 6, RAY_H) + flashRing(feet(TARGET), 14),
      }),
      "reduced motion: Smite as a still frame: the full shaft standing with no fall, the flash ring at full size, no motes. Each skill's still is its impact beat",
      STUDY,
    ],
  ],
);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5331 Holy (Monk Smiting Prayers) strikes, shot and areas: signature study, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  text(LEFT, 38, "light falls from above, clean, narrow, hard-edged", 13) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 · light #ffe9b0 · gold #e8c060 · edge #a87a2a (the outer step of every shaft, ring and line) · mote #ffd978 · ground glow #f0d890",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "jade #b9e3c4 / #6fae86 (Stonesoul's tint, strokes only) · elite sigil #d4a72c is #5274's, drawn for comparison only · ray 6 u, heavy 10 u, hammer 14 u, pillar 18 u",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u · no red, no blue, no soot, no dust, no shake · nothing under the caster",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-holy-smiting-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
