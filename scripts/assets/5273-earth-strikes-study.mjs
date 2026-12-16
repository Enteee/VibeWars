// Earth Magic strikes and projectiles: the signature study for #5310 (slice
// 10 of #5273). Nine skills, four beats each: cast, travel or the instant,
// impact, aftermath or the status it leaves or its bonus. Then a sand-floor
// row (the desert's sandstone, the coast's wet sand: ochre dust on sandstone
// is this family's risk) and a dark-floor row (Training Ground grass, hall
// flagstone: dust and ash need a lit rim there, the #5289 rule).
//
// Everything is flat fills, polylines and stepped alpha discs, as the
// renderer's SignaturePainter paints them: no gradients, no blur, no
// filters. The Earth vocabulary lives in earth-study-vocab.mjs so the later
// Earth boards (areas, wards, enchantments) draw the same stone.
//
// Colour: Earth is granite (#6f6a60, facet #3d3a34, edge #1f1c18) over ochre
// dust (#c0863a, pale #d9b27a). Nothing here is red or blue. Amber (#ffb545,
// Glowstone) is strokes under 1.5 u and one 3 u mote, never a fill, so it
// stays under the danger yellow. Cinders are 1 u dots.
//
// Run: node scripts/assets/5273-earth-strikes-study.mjs
// Writes docs/art/5273-earth-strikes-study.png and prints its byte size.

import { C, body, disc, f, line, panel, prng, render, text } from "./skill-signature-study-lib.mjs";
import { earthVocab } from "./earth-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
// The Earth vocabulary (earth-study-vocab.mjs), at this board's scale.
const {
  u,
  BODY,

  EARTH,
  TRAIN,
  HALL,
  SANDSTONE,
  WET_SAND,
  along,
  dir,

  perp,
  hand,
  feet,
  feetAt,
  stone,
  groundShadow,
  stoneChunks,
  dustPuff,
  dustRing,
  crackDecal,
  boulder,
  dustTrail,
  hawk,
  obsidianShard,
  obsidianBurst,
  glowstone,
  amberMote,
  flintDagger,
  chipSpray,
  blackFlame,
  crystals,
  filingsPulse,
  filingsOrbit,
  ashBurst,
  ashFilm,
  manacles,
  crumble,
  hexHalo,
  enchantRing,
  scene,
} = earthVocab(S);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const ADJ = /** @type {Pt} */ ([214, 150]);
const ADJ2 = /** @type {Pt} */ ([150, 170]);
const ALLY = /** @type {Pt} */ ([62, 70]);
const SHOT = dir(CASTER, TARGET);

/** A small burning lick on a body: the Fire family's mark, so Ash Blast's bonus reads. @param {Pt} b */
const burning = (b) => {
  const h = /** @type {Pt} */ ([b[0] + u(6), b[1] - u(8)]);
  return (
    disc(h[0], h[1], u(3.2), C.flameBase, 0.9) +
    disc(h[0] + u(0.5), h[1] - u(2.5), u(2), C.flameTip, 0.95) +
    disc(h[0] - u(2), h[1] + u(1), u(1.6), C.flameBase, 0.8)
  );
};

/**
 * A Water hex's frost at the shins: three white-teal shards over a teal
 * edge, the #5296 slow read in miniature, so Teinai's Crystals' bonus reads.
 * @param {Pt} b
 */
const waterHex = (b) => {
  let s = "";
  const pts = /** @type {Pt[]} */ ([]);
  for (let i = 0; i <= 8; i++) pts.push(feetAt(b, Math.PI * 0.15 + (Math.PI * 0.7 * i) / 8, 1.04));
  s += line(pts, "#1e4a53", u(3), 0.7) + line(pts, "#3f8a94", u(1.5), 0.9);
  for (let i = 0; i < 3; i++) {
    const q = feetAt(b, Math.PI * (0.3 + i * 0.2), 1.04);
    const tip = /** @type {Pt} */ ([q[0] + (i - 1) * u(2), q[1] - u(7)]);
    s += `<polygon points="${f(q[0] - u(2))},${f(q[1])} ${f(tip[0])},${f(tip[1])} ${f(q[0] + u(2))},${f(q[1])}" fill="#eef7f8"/>`;
    s += line([[q[0] + u(2), q[1]], tip], "#3f8a94", u(0.7), 0.9);
  }
  return s;
};

/** Dust rising at the caster's hand: what every Earth cast starts with. @param {Pt} h @param {Rnd} rnd */
const dustHand = (h, rnd) => dustPuff(h, u(7), 0.9, rnd, false, 0.3);

/** @type {Row[]} */
const rows = [];

// 1 Ebon Hawk --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.55, u(10));
  rows.push({
    name: "Ebon Hawk",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 101,
        air:
          dustHand(h, prng(11)) +
          obsidianShard([h[0] - u(5), h[1] + u(1)], u(9), u(2.5), -0.3) +
          obsidianShard([h[0] - u(3), h[1] + u(3)], u(5), u(1.5), 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 102,
        ground: groundShadow([mid[0], mid[1] + u(10)], u(7), 0),
        air: hawk(mid, SHOT, 0.8, prng(12)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 103,
        ground: dustPuff(feet(t), u(11), 0.9, prng(13), false, 0.3),
        air: obsidianBurst([t[0] - u(3), t[1] - u(3)], 9, u(6), u(17), prng(14)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        ground:
          dustPuff(feet(t), u(13), 0.6, prng(15), false, 0.9) +
          obsidianBurst(feet(t), 6, u(8), u(16), prng(16), 0.6),
        air: "",
      }),
    ],
    captions: [
      "cast: dust rising at the hand and two obsidian shards gathering into a wing · 1 s",
      "travel: a 12 u black-glass hawk, wings swept and beating, a granite edge on each wing, a violet glint on the lit side, 22 u of ochre dust behind, its shadow under it · the flight",
      "impact: it bursts on the chest into nine black shards flung to 17 u with ochre flecks, a dust puff at the feet · 150 ms",
      "aftermath: the shards lie on the ground, the dust spreads low and settles over 500 ms. Weakness is the condition's own look, not drawn here",
    ],
  });
}

// 2 Stoning --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const lift = /** @type {Pt} */ ([c[0] + u(26), c[1] + u(8)]);
  const mid = along(c, t, 0.5, u(22));
  const rndK = prng(24);
  rows.push({
    name: "Stoning",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 201,
        ground:
          crackDecal(lift, u(12), 5, prng(21), 0.9) +
          dustPuff(lift, u(10), 0.9, prng(22), false, 0.2),
        air:
          boulder([lift[0], lift[1] - u(10)], u(8), 0.4, prng(23), u(10)) + dustHand(h, prng(25)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 202,
        ground: dustTrail(along(c, t, 0.5), SHOT, u(18), prng(26), 0.5),
        air: boulder(mid, u(9), 1.9, prng(27), u(22)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 203,
        ground:
          crackDecal(feet(t), u(16), 6, prng(28), 1) +
          dustPuff(feet(t), u(14), 1, prng(29), false, 0.3),
        air: stoneChunks(feet(t), 7, u(15), prng(30), 0.3),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 204,
        ground:
          crackDecal(feet(t), u(26), 8, prng(31), 1) +
          dustRing([t[0], t[1] + u(8)], u(30), rndK, 0.8) +
          stoneChunks([t[0], t[1] + u(6)], 8, u(22), prng(32), 1),
        air: "",
      }),
    ],
    captions: [
      "cast: a 16 u boulder tears out of the ground beside the caster, a crack and dust where it was · 1 s",
      "travel: it tumbles in a slight arc, 18 u across, lit face north-west, an ochre vein, its shadow running along the ground under it · the flight",
      "impact: a heavy thud, seven chunks flung out and dropping, a 16 u crack decal, dust · 200 ms",
      "bonus (knocked, the foe was weakened): the body falls; a 26 u crack, a 30 u dust ring running outward, more chunks settling · 300 ms",
    ],
  });
}

// 3 Glowstone --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.55, u(8));
  const back = dir(t, c);
  rows.push({
    name: "Glowstone",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 301,
        air: dustHand(h, prng(41)) + glowstone([h[0] - u(2), h[1]], u(5), 0.3, prng(42), 0.4),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 302,
        ground:
          groundShadow([mid[0], mid[1] + u(8)], u(5), 0) +
          dustTrail(mid, SHOT, u(14), prng(43), 0.5),
        air: glowstone(mid, u(6), 1.2, prng(44), 1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 303,
        ground: dustPuff(feet(t), u(10), 0.8, prng(45), false, 0.3),
        air:
          disc(t[0] - u(2), t[1] - u(4), u(9), EARTH.amber, 0.22) +
          stoneChunks([t[0] - u(2), t[1] - u(2)], 5, u(12), prng(46), 0.2) +
          line(
            [
              [t[0] - u(8), t[1] - u(6)],
              [t[0] - u(2), t[1] - u(3)],
              [t[0] + u(5), t[1] - u(7)],
            ],
            EARTH.amber,
            u(1.3),
            0.95,
          ) +
          line(
            [
              [t[0] - u(2), t[1] - u(3)],
              [t[0], t[1] + u(4)],
            ],
            EARTH.amberCore,
            u(0.8),
            0.9,
          ),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 304,
        ground:
          dustPuff(feet(t), u(12), 0.6, prng(47), false, 0.8) +
          stoneChunks(feet(t), 5, u(12), prng(48), 1, 0.9),
        air: amberMote(along(t, c, 0.45, u(14)), back) + disc(h[0], h[1], u(3), EARTH.amber, 0.35),
      }),
    ],
    captions: [
      "cast: a 5 u stone at the hand, its amber veins dim, dust · 1 s",
      "travel: a 6 u stone, three amber veins pulsing at 4 Hz with a faint amber disc behind, a short dust trail · the flight",
      "impact: the veins flare for one frame and the stone cracks into five chunks, a small amber disc at 0.22 · 150 ms",
      "bonus (energy, the foe was weakened): a 3 u amber mote with a 4-dot trail flies back to the caster's hand over 400 ms; the chunks settle",
    ],
  });
}

// 4 Stone Daggers --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const side = perp(SHOT);
  /** @param {number} k @param {number} sgn */
  const path = (k, sgn) => {
    const p = along(c, t, k, u(6));
    return /** @type {Pt} */ ([p[0] + side[0] * sgn * u(5), p[1] + side[1] * sgn * u(5)]);
  };
  rows.push({
    name: "Stone Daggers",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 401,
        air:
          dustHand(h, prng(51)) +
          flintDagger([h[0] - u(3), h[1] - u(3)], u(13), -0.9) +
          flintDagger([h[0] - u(1), h[1] + u(4)], u(13), -0.4, 0.85),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 402,
        ground:
          dustTrail(path(0.62, 1), SHOT, u(10), prng(52), 0.4) +
          dustTrail(path(0.4, -1), SHOT, u(10), prng(53), 0.4),
        air: flintDagger(path(0.62, 1), u(14), 2.2) + flintDagger(path(0.4, -1), u(14), 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 403,
        ground:
          dustTrail(path(0.78, -1), SHOT, u(10), prng(54), 0.4) +
          dustPuff(feet(t), u(8), 0.8, prng(58), false, 0.3),
        air:
          chipSpray([t[0] + u(2), t[1] - u(4)], 8, u(12), prng(55)) +
          flintDagger(path(0.78, -1), u(14), 1.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 404,
        ground:
          chipSpray(feet(t), 5, u(12), prng(56), 0.8) +
          dustPuff(feet(t), u(9), 0.8, prng(59), false, 0.5),
        air: chipSpray([t[0] - u(3), t[1] - u(1)], 8, u(12), prng(57)),
      }),
    ],
    captions: [
      "cast: dust and two flint blades at the hand, 10 u each · 1 s",
      "travel: two 11 u blades spinning at 3 turns/s, 5 u either side of the line, the second 120 ms behind, a short dust trail on each · the flight",
      "impact, first blade: a small chip spray, eight flint chips to 12 u; the second blade still 40 ms out · 120 ms",
      "impact, second blade: its own chip spray, the first's chips on the ground. Two flights, two impacts, nothing shared; Overcast Bleeding is not read, one look",
    ],
  });
}

// 5 Obsidian Flame --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Obsidian Flame",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 501,
        air: blackFlame([h[0] - u(2), h[1] + u(2)], 2, u(8), prng(61), 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 502,
        air: blackFlame([t[0], t[1] + u(6)], 5, u(26), prng(62), 1, 0),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 503,
        ground: dustPuff(feet(t), u(8), 0.5, prng(63), false, 0.7),
        air: blackFlame([t[0], t[1] + u(6)], 4, u(18), prng(64), 0.8, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 504,
        ground: obsidianBurst(feet(t), 5, u(8), u(15), prng(65), 0.7),
        air: blackFlame([t[0], t[1] + u(6)], 3, u(10), prng(66), 0.5, 1),
      }),
    ],
    captions: [
      "cast: two small black licks at the hand, violet-white along their edges · 1 s",
      "the instant: five black glass licks burst up the body to 26 u, each with a violet-white glint on its lit edge and a glass facet; five shards flung · 100 ms",
      "aftermath: the licks shrink, the shards turn and fall, a faint dust puff at the feet · 250 ms",
      "spent: three low licks at half alpha, the shards on the ground. It is obsidian, not fire: nothing orange; the glint is the only light · gone at 450 ms",
    ],
  });
}

// 6 Teinai's Crystals --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Teinai's Crystals",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 601,
        air: dustHand(h, prng(71)) + crystals([h[0] - u(2), h[1] - u(14)], 3, u(7), prng(72), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 602,
        ground: dustPuff(feet(t), u(12), 0.9, prng(73), false, 0.2),
        air: crystals(t, 6, u(16), prng(74), 1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 603,
        ground: dustPuff(feet(t), u(14), 0.9, prng(75), false, 0.5),
        air:
          crystals(t, 6, u(16), prng(74), 1, true) + stoneChunks(feet(t), 6, u(16), prng(76), 0.4),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 604,
        hexed: [t],
        ground:
          dustPuff(feet(t), u(14), 0.8, prng(77), false, 0.5) +
          dustPuff(feet(ADJ), u(9), 0.8, prng(78), false, 0.2) +
          dustPuff(feet(ADJ2), u(9), 0.8, prng(79), false, 0.2),
        air:
          waterHex(t) +
          crystals(t, 6, u(16), prng(74), 1, true) +
          stoneChunks(feet(t), 6, u(16), prng(76), 0.6) +
          crystals(ADJ, 3, u(12), prng(80), 1) +
          crystals(ADJ2, 3, u(12), prng(81), 1),
      }),
    ],
    captions: [
      "cast: three small granite-white crystals forming over the hand, dust · 1 s",
      "the instant: six 16 u crystals jut up around the target's feet, white faces, granite facets, a dark edge at the base; dust · 120 ms",
      "impact: they snap, tops gone, chunks dropping off them, more dust · 200 ms",
      "bonus (hits > 1, the target wore a Water hex): one 12 u crystal juts under each splashed foe. Earth meeting water, Icy Prism's counterpart. Cracked Armor is not drawn",
    ],
  });
}

// 7 Magnetic Surge --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Magnetic Surge",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 701,
        air: filingsPulse([h[0] - u(2), h[1]], 5, u(12), u(3), prng(91), 0.2),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 702,
        air: filingsPulse([t[0], t[1] - u(3)], 8, u(30), u(8), prng(92), 0.1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 703,
        air: filingsPulse([t[0], t[1] - u(3)], 8, u(26), u(10), prng(93), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        allies: [ALLY],
        seed: 704,
        enchanted: [ALLY, c],
        air: filingsOrbit(ALLY, prng(94), 0.1) + filingsOrbit(c, prng(95), 0.6),
      }),
    ],
    captions: [
      "cast: iron filings drawn in to the hand along five short curves · 1 s",
      "impact: the pulse, eight curved lines from 30 u snapping in to the chest with filings along them, a grey disc at the core · 150 ms",
      "aftermath: the curves reverse and the filings scatter back out, the lines fading · 250 ms",
      "onBody (the Overcast block enchantment, on allies): five filings orbiting the chest in a 10 u loop at 1 turn/s, the loop a faint line; the brass ring is the renderer's",
    ],
  });
}

// 8 Ash Blast --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Ash Blast",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 801,
        air: ashBurst([h[0] - u(2), h[1]], u(7), prng(111), 0.1),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 802,
        air:
          ashBurst([t[0], t[1] - u(2)], u(16), prng(112), 0) +
          ashBurst([ADJ[0], ADJ[1] - u(2)], u(13), prng(113), 0.1),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 803,
        hexed: [t],
        ground: dustPuff(feet(t), u(10), 0.5, prng(114), false, 0.8),
        air:
          burning(t) +
          ashBurst([t[0], t[1] - u(2)], u(20), prng(115), 0.7) +
          ashBurst([t[0], t[1] + u(2)], u(14), prng(116), 0.9) +
          ashBurst([ADJ[0], ADJ[1] - u(2)], u(12), prng(117), 0.9, false, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 804,
        hexed: [t],
        air: ashFilm(t, prng(118)),
      }),
    ],
    captions: [
      "cast: a pinch of grey ash at the hand, one cinder · 1 s",
      "impact: a burst of grey ash across the target and the adjacent foe, nine ash discs each, four 1 u cinders, flakes drifting down · 150 ms",
      "bonus (burned or marked): the burning foe gets twice the ash, settling low as the hex lands; the other foe's ash drifts off · 300 ms",
      "onBody (the hex, 5 s): a thin grey film over the eyes and two on the shoulders, five flakes falling at 10 u/s. Smaller than Blurred Vision's mist and grey, not white",
    ],
  });
}

// 9 Earthen Shackles --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mv = /** @type {Pt} */ ([1, 0.1]);
  rows.push({
    name: "Earthen Shackles",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 901,
        ground: crackDecal([h[0] + u(2), h[1] + u(16)], u(9), 4, prng(121), 0.8),
        air: dustHand(h, prng(122)) + stone([h[0] - u(3), h[1] + u(1)], u(3.5), 0.5, prng(123)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 902,
        ground:
          dustPuff(feet(t), u(12), 0.9, prng(124), false, 0.2) +
          dustPuff(feet(ADJ), u(12), 0.9, prng(125), false, 0.2),
        air: manacles(t, prng(126), { k: 0.5 }) + manacles(ADJ, prng(127), { k: 0.5 }),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 903,
        hexed: [t, ADJ],
        air:
          manacles(t, prng(128), { k: 1, scuff: mv }) +
          manacles(ADJ, prng(129), { k: 1, cracked: true }),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 904,
        air: crumble(t, prng(130), 0.35) + crumble(ADJ, prng(131), 0.8),
      }),
    ],
    captions: [
      "cast: a small stone and dust at the hand, a crack opening in the ground before the caster · 1 s",
      "impact: granite bands grind up out of the ground around each hit's ankles, half risen here, dust · 300 ms",
      "onBody (the hex, 3 s): heavy stone manacles at the ankles, an ochre dust line under them, a 14 u dust scuff dragged behind while `moving` (left); in the last 600 ms they crack (right)",
      "end beat (#5313, 500 ms): the manacles crumble, seven chunks dropping and bouncing around the feet, a low dust puff settling (left early, right late). Weakness is not drawn",
    ],
  });
}

// ---- sand floors ------------------------------------------------------------------------

/**
 * The stone on sand: chunks, a crack decal, a dust puff, manacles and
 * crystals on four foes. `edged` keeps the dark granite edge every stone
 * has; without it the granite is the floor's own value.
 */
const stoneOnSand = (/** @type {Rnd} */ rnd, /** @type {boolean} */ edged) => {
  /** @type {Pt[]} */
  const foes = [
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 165],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  let art =
    crackDecal(feet(f0), u(18), 6, rnd, 1) +
    stoneChunks(feet(f0), 7, u(16), rnd, 1) +
    dustPuff(feet(f1), u(14), 0.9, rnd, false, 0.4) +
    stoneChunks(feet(f1), 5, u(12), rnd, 0.3) +
    manacles(f2, rnd, { k: 1 }) +
    crystals(f3, 6, u(16), rnd, 1) +
    groundShadow([f3[0] + u(28), f3[1] - u(16)], u(9), 0) +
    boulder([f3[0] + u(28), f3[1] - u(30)], u(9), 1.1, rnd, u(14));
  if (!edged) art = art.replaceAll(EARTH.edge, EARTH.granite);
  return scene({ casterAt: [-40, -40], foes, seed: 1, air: art });
};

/** The rest of the family on sand: the hawk, the glowstone, the flame, the crystals' bonus, filings, ash. */
const restOnSand = (/** @type {Rnd} */ rnd) => {
  /** @type {Pt[]} */
  const foes = [
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 165],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  const art =
    obsidianBurst([f0[0] - u(2), f0[1] - u(3)], 9, u(6), u(17), rnd) +
    blackFlame([f1[0], f1[1] + u(6)], 5, u(24), rnd, 1, 0.2) +
    filingsPulse([f2[0], f2[1] - u(3)], 8, u(28), u(8), rnd, 0.1) +
    ashBurst([f3[0], f3[1] - u(2)], u(16), rnd, 0.3) +
    ashFilm(f3, rnd) +
    hawk([f3[0] + u(40), f3[1] - u(26)], [-0.8, -0.6], 0.7, rnd) +
    glowstone([f0[0] + u(34), f0[1] + u(30)], u(6), 0.8, rnd, 1);
  return scene({ casterAt: [-40, -40], foes, seed: 2, air: art, hexed: [f3] });
};

// ---- dark floors ------------------------------------------------------------------------

/** Dust, ash and cracks on a dark floor, with or without the lit rim. */
const dustOnDark = (/** @type {Rnd} */ rnd, /** @type {boolean} */ rimmed) => {
  /** @type {Pt[]} */
  const foes = [
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 165],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  const ground =
    crackDecal(feet(f0), u(18), 6, rnd, 1, rimmed) +
    dustPuff(feet(f0), u(14), 0.9, rnd, rimmed, 0.4) +
    dustRing([f1[0], f1[1] + u(8)], u(26), rnd, 0.8, rimmed) +
    crackDecal(feet(f1), u(22), 8, rnd, 1, rimmed) +
    dustPuff(feet(f3), u(10), 0.5, rnd, rimmed, 0.8);
  const air =
    stoneChunks(feet(f0), 6, u(14), rnd, 1) +
    ashBurst([f2[0], f2[1] - u(2)], u(16), rnd, 0.4, rimmed) +
    ashFilm(f2, rnd) +
    manacles(f3, rnd, { k: 1, scuff: [1, 0.1] });
  return scene({ casterAt: [-40, -40], foes, seed: 3, ground, air, hexed: [f2, f3] });
};

/** A 4v4 at game zoom on Training Ground: everything at once. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S; // game zoom: 1 px per unit
  const z = (/** @type {number} */ n) => n * Z;
  /** @type {Pt[]} */
  const friends = [
    [40, 150],
    [70, 185],
    [45, 110],
    [85, 135],
  ];
  /** @type {Pt[]} */
  const foes = [
    [165, 70],
    [200, 95],
    [175, 125],
    [215, 150],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  const a0 = friends[0] ?? f0;
  const a3 = friends[3] ?? f0;
  let s = "";
  s += `<g transform="translate(${f(f0[0] * (1 - Z))} ${f(f0[1] * (1 - Z))}) scale(${f(Z)})">${crackDecal(feet(f0), u(16), 6, rnd, 1, true) + dustPuff(feet(f0), u(14), 0.9, rnd, true, 0.4)}</g>`;
  s += `<g transform="translate(${f(f1[0] * (1 - Z))} ${f(f1[1] * (1 - Z))}) scale(${f(Z)})">${dustRing([f1[0], f1[1] + u(8)], u(26), rnd, 0.8, true) + crackDecal(feet(f1), u(22), 8, rnd, 1, true)}</g>`;
  for (const p of friends) s += body(p[0], p[1], Z, C.friend, BODY);
  for (const p of foes) s += body(p[0], p[1], Z, C.foe, BODY);
  s += `<g transform="translate(${f(f0[0] * (1 - Z))} ${f(f0[1] * (1 - Z))}) scale(${f(Z)})">${stoneChunks(feet(f0), 6, u(14), rnd, 0.6)}</g>`;
  s += `<g transform="translate(${f(f2[0] * (1 - Z))} ${f(f2[1] * (1 - Z))}) scale(${f(Z)})">${ashFilm(f2, rnd) + manacles(f2, rnd, { k: 1, scuff: [1, 0.1] })}</g>`;
  s += `<g transform="translate(${f(f3[0] * (1 - Z))} ${f(f3[1] * (1 - Z))}) scale(${f(Z)})">${blackFlame([f3[0], f3[1] + u(6)], 5, u(24), rnd, 1, 0.1) + crystals(f3, 6, u(16), rnd, 1)}</g>`;
  s += `<g transform="translate(${f(a3[0] * (1 - Z))} ${f(a3[1] * (1 - Z))}) scale(${f(Z)})">${filingsOrbit(a3, rnd, 0.3)}</g>`;
  const mid = along(a0, f1, 0.5, z(16));
  s += `<g transform="translate(${f(mid[0] * (1 - Z))} ${f(mid[1] * (1 - Z))}) scale(${f(Z)})">${hawk(mid, dir(a0, f1), 0.8, rnd)}</g>`;
  const mid2 = along(a3, f3, 0.5, z(18));
  s += `<g transform="translate(${f(mid2[0] * (1 - Z))} ${f(mid2[1] * (1 - Z))}) scale(${f(Z)})">${boulder(mid2, u(9), 1.9, rnd, u(18))}</g>`;
  s += `<g transform="translate(${f(a3[0] * (1 - Z))} ${f(a3[1] * (1 - Z))}) scale(${f(Z)})">${enchantRing(a3)}</g>`;
  s += `<g transform="translate(${f(f2[0] * (1 - Z))} ${f(f2[1] * (1 - Z))}) scale(${f(Z)})">${hexHalo(f2)}</g>`;
  return s;
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 2) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast", "travel / the instant", "impact", "aftermath / onBody / bonus / end beat"];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri + 1)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});
{
  const y = TOP + rows.length * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(rows.length + 1)}. Sand floors: granite and ochre dust on the desert's sandstone and the coast's wet sand`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      stoneOnSand(prng(1001), false),
      "sandstone #5e5441, no edge: chunks, a crack, dust, manacles, crystals, a boulder. The granite is the floor's own value; the chunks and manacles vanish",
      SANDSTONE,
    ],
    [
      stoneOnSand(prng(1001), true),
      "the same with the dark granite edge #1f1c18 (0.9 u) on every stone and a dark line at every crystal's base: all of it reads. The crack is the darkest thing",
      SANDSTONE,
    ],
    [
      stoneOnSand(prng(1001), true),
      "wet sand #878472, edged: the pale sand makes the granite darker still; the dust puff is the weakest thing and its ochre core carries it",
      WET_SAND,
    ],
    [
      restOnSand(prng(1002)),
      "wet sand: the hawk's burst, the black flame, the filings pulse, ash and its film, the hawk, a glowstone. Obsidian and iron are safe on any floor",
      WET_SAND,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1001 + bi, floor)}</g>`;
  });
}
{
  const y = TOP + (rows.length + 1) * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(rows.length + 2)}. Dark floors: dust, ash and cracks on Training Ground grass and the hall flagstone`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      dustOnDark(prng(1101), false),
      "Training Ground #353926, no rim: a crack with dust, a knockdown's dust ring, an ash burst and film, manacles with their scuff. The dark crack is lost, the dust sinks",
      TRAIN,
    ],
    [
      dustOnDark(prng(1101), true),
      "the same with the lit rim #e8d8b8 at 0.45 to 0.5 alpha on every dust and ash disc, and a pale line along the lit side of each crack: all of it reads",
      TRAIN,
    ],
    [
      dustOnDark(prng(1101), true),
      "the same on the hall flagstone #3a3834: the rim stays thin, the crack's pale line keeps it from being a flagstone seam",
      HALL,
    ],
    [
      crowd(prng(1102)),
      "4v4 at game zoom on Training Ground: a hawk and a boulder in flight, a thud's crack and chunks, a dust ring, an ash film, manacles, black flame, crystals, an orbit, all at once",
      TRAIN,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1101 + bi, floor)}</g>`;
  });
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5310 Earth Magic strikes and projectiles: signature study, 1.4 px/unit, caster left (friend), target right (foe); earth is blunt and weighty: chunks drop and bounce, dust settles",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "granite #6f6a60 · facet #3d3a34 · edge #1f1c18 (every stone, 0.9 u) · ochre #c0863a · pale #d9b27a · dust #b9a584 with rim #e8d8b8 · crack #1a1410",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "obsidian #15121a, glass #3a2f48, glint #d8c8f0 · amber #ffb545 (strokes and one mote) · ash #8e8a84, cinder #d8552a (1 u dots) · iron #2e3034/#8c929a · crystal #e4e0d6",
    10,
    C.inkDim,
  ) +
  text(LEFT, H - 8, "bodies 14 u, adjacent 40 u · no red, no blue, no shake", 10, C.inkDim) +
  `</svg>`;

const { out, bytes } = render("5273-earth-strikes-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
