// Earth Magic areas: the signature study for #5318 (slice 11 of #5273).
// Ten skills, four beats each: cast, it lands or the impact, the pulse or
// the hit, aftermath or onBody or the last seconds. Then a sand-floor row
// (Sandstorm and Eruption on the desert's sandstone are this slice's risk),
// a dark-floor row (Training Ground grass, hall flagstone: dust, ash and
// sand need the lit rim there, the #5289 rule) and a row of overlaps and
// edges (two of the same area, bodies on an edge, an 8v8 crowd).
//
// Everything is flat fills, polylines and stepped alpha discs, as the
// renderer's SignaturePainter paints them: no gradients, no blur, no
// filters. The Earth vocabulary is earth-study-vocab.mjs (#5310's stone,
// dust and cracks, and this slice's soil, quartz, sand, slabs and vents),
// so the renderer's earth-areas.ts reuses earth-strikes.ts the same way.
//
// Two scales: the areas at 0.9 px per unit (a nearby area, 81 u, is 73 px
// to its edge and fits a panel whole; Shockwave's 109 u outer ring is
// 98 px), Crystal Wave (adjacent, 40 u) and Grasping Earth's onBody at
// 1.4 px per unit, as the strikes board drew bodies.
//
// Colour: granite and ochre dust as #5310; soil #6b5338 / #3f2f20 for the
// hands and clods (soil, not stone, so it is not Earthen Shackles); quartz
// #e6cf9c / #a8864c with a #fff1cc glint for Crystal Wave (earthy, not
// Water's ice); sand #d4b784 / #ead8ad for Sandstorm. Nothing is red or
// blue; the only violet is the renderer's own harm pool under every area.
//
// Run: node scripts/assets/5273-earth-areas-study.mjs
import { earthVocab } from "./earth-study-vocab.mjs";
import { C, body, f, panel, prng, render, text } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const SA = 0.9;
const PW = 250;
const PH = 220;
const KA = earthVocab(SA);
const KV = earthVocab(S);
const { EARTH, TRAIN, HALL, SANDSTONE, WET_SAND } = KA;

/** GW1 ranges in units (AREA_* in game-core). */
const R_ADJ = 40;
const R_NEAR = 81;
const R_AREA = 109;

/** The area rows: the location in the panel's middle, the caster on the left outside a nearby area. */
const AC = /** @type {Pt} */ ([150, 112]);
const FAR = /** @type {Pt} */ ([34, 170]);
/** Caster-centred rows: the caster in the middle. */
const CC = /** @type {Pt} */ ([125, 112]);

/** @typedef {{ name: string, elite?: boolean, scale: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The ochre dust every Earth cast starts with at the hand. @param {typeof KA} K @param {Pt} h @param {Rnd} rnd */
const dustHand = (K, h, rnd) => K.dustPuff(h, K.u(7), 0.9, rnd, false, 0.3);

// 1 Earthquake (impact, at the target's location, nearby 81 u) --------------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = FAR;
  const m = AC;
  const inside = /** @type {Pt} */ ([134, 128]);
  const edge = /** @type {Pt} */ ([206, 84]);
  const h = K.hand(c, m);
  rows.push({
    name: "Earthquake",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 101,
        ground: K.crackWeb(m, R * 0.35, 5, prng(11), 0.45),
        air:
          dustHand(K, h, prng(12)) +
          K.stoneChunks([h[0], h[1] - u(4)], 3, u(5), prng(13), 0.2, 0.9),
      }),
      K.scene({
        casterAt: c,
        foes: [],
        down: [inside, edge],
        seed: 102,
        ground:
          K.harmPool(m, R, 0.4) +
          K.crackWeb(m, R, 9, prng(14)) +
          K.plates(m, R, prng(15), 1) +
          K.dustRing(m, R * 0.9, prng(16), 0.8),
        air: K.stoneChunks(m, 7, R * 0.5, prng(17), 0.1),
      }),
      K.scene({
        casterAt: c,
        foes: [],
        down: [inside, edge],
        seed: 103,
        ground:
          K.crackWeb(m, R, 9, prng(14), 0.9) +
          K.plates(m, R, prng(15), 0.3) +
          K.dustRing(m, R * 1.05, prng(18), 0.5) +
          K.dustPuff(K.feet(inside), u(10), 0.9, prng(19), false, 0.35) +
          K.dustPuff(K.feet(edge), u(10), 0.9, prng(20), false, 0.35) +
          K.stoneChunks(m, 7, R * 0.55, prng(17), 0.9),
      }),
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 104,
        ground:
          K.crackWeb(m, R, 9, prng(14), 0.45) + K.stoneChunks(m, 7, R * 0.55, prng(17), 1, 0.6),
      }),
    ],
    captions: [
      "cast: dust at the hand and three chunks lifting off it; where the quake will stand, a faint web of hairline cracks opens at the centre · 3 s",
      "impact: the ground heaves: nine radial and two ring cracks to 81 u, seven plates jolt up 3 to 7 u on dark faces, chunks fly, dust rolls out; near foes knocked flat; light shake · 200 ms",
      "150 ms on: the plates drop back, the chunks land, a dust spurt at each knocked foe's feet. Pool share 0.4: the violet stays under the ochre",
      "aftermath: the web fades over 2 s with the settled chunks; the foes get up. Reduced motion: web, plates flat, chunks settled, no shake",
    ],
  });
}

// 2 Dragon's Stomp (impact, at the target's location, nearby 81 u) ----------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = FAR;
  const m = AC;
  const inside = /** @type {Pt} */ ([126, 134]);
  const edge = /** @type {Pt} */ ([208, 92]);
  const h = K.hand(c, m);
  rows.push({
    name: "Dragon's Stomp",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 111,
        ground: K.footprint(m, R, prng(21), 0.4),
        air: dustHand(K, h, prng(22)),
      }),
      K.scene({
        casterAt: c,
        foes: [],
        down: [inside, edge],
        seed: 112,
        ground:
          K.harmPool(m, R, 0.4) +
          K.footprint(m, R, prng(21), 1) +
          K.dustRing(m, R * 0.75, prng(23), 0.9) +
          K.shockRing(m, R * 0.95, prng(24), 0.3),
        air: K.stoneChunks(m, 9, R * 0.7, prng(25), 0.05),
      }),
      K.scene({
        casterAt: c,
        foes: [],
        down: [inside, edge],
        seed: 113,
        ground:
          K.footprint(m, R, prng(21), 1) +
          K.dustRing(m, R * 1.05, prng(26), 0.5) +
          K.stoneChunks(m, 9, R * 0.75, prng(25), 0.85) +
          K.dustPuff(K.feet(inside), u(10), 0.9, prng(27), false, 0.35) +
          K.dustPuff(K.feet(edge), u(10), 0.9, prng(28), false, 0.35),
      }),
      K.scene({
        casterAt: c,
        foes: [inside, edge],
        seed: 114,
        ground:
          K.footprint(m, R, prng(21), 1, 0.5) + K.stoneChunks(m, 9, R * 0.75, prng(25), 1, 0.6),
      }),
    ],
    captions: [
      "cast: dust at the hand; on the ground the shadow of a foot the size of the area darkens and grows, pad and three toes · 3 s",
      "impact: the print slams in: a sunken 58 u pad and three clawed toes, dark, a lit lip on the south-east edge, cracks off the pad; a ring of grit and dust, chunks fly; light shake · 200 ms",
      "150 ms on: the ring is at the edge, the chunks land, a dust spurt at each knocked foe's feet. The footprint, not a crack web, tells it from Earthquake",
      "aftermath: the print stays 2 s at half alpha, the chunks lie. Reduced motion: the print and the settled chunks, no shake",
    ],
  });
}

// 3 Aftershock (impact, round the caster, nearby 81 u) -------------------------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = CC;
  const foe = /** @type {Pt} */ ([176, 92]);
  const downFoe = /** @type {Pt} */ ([92, 150]);
  rows.push({
    name: "Aftershock",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [foe],
        down: [downFoe],
        seed: 121,
        ground: K.dustPuff(K.feet(c), u(9), 0.8, prng(31), false, 0.3),
      }),
      K.scene({
        casterAt: c,
        foes: [foe],
        down: [downFoe],
        seed: 122,
        ground: K.soilRipple(c, R, prng(32), 0.45) + K.soilRipple(c, R, prng(33), 0.2, 0.5),
      }),
      K.scene({
        casterAt: c,
        foes: [foe],
        down: [downFoe],
        seed: 123,
        ground:
          K.soilRipple(c, R, prng(32), 0.95, 0.8) +
          K.dustPuff(K.feet(foe), u(8), 0.7, prng(34), false, 0.4) +
          K.crackDecal(K.feet(downFoe), u(12), 5, prng(35), 0.9),
        air: K.stoneChunks([downFoe[0], downFoe[1] + u(4)], 5, u(12), prng(36), 0.15),
      }),
      K.scene({
        casterAt: c,
        foes: [foe],
        down: [downFoe],
        seed: 124,
        ground:
          K.dustRing(c, R, prng(37), 0.35) +
          K.crackDecal(K.feet(downFoe), u(12), 5, prng(35), 0.5) +
          K.stoneChunks([downFoe[0], downFoe[1] + u(4)], 5, u(12), prng(36), 1, 0.7),
      }),
    ],
    captions: [
      "cast: the caster stamps, a dust puff at the feet · 0.75 s",
      "impact: a wave runs out through the soil, a dark trough under a lit ochre crest, grit hopping on the crest; here at 36 u with the first ripple behind it · 0 to 250 ms",
      "the hit: the wave at 77 u; a standing foe gets a dust puff. A knocked-down foe takes the bonus (damage 2): a sharper jolt under it, a crack and five chunks popping up · +150 ms",
      "aftermath: a faint dust ring at 81 u, the bonus's chunks and crack, fading over 1 s. Reduced motion: the wave at mid run, the chunks settled",
    ],
  });
}

// 4 Shockwave (elite, impact, round the caster, three rings 109 / 81 / 40 u) --------
{
  const K = KA;
  const u = K.u;
  const c = CC;
  const foes = /** @type {Pt[]} */ ([
    [150, 96],
    [196, 140],
    [52, 76],
  ]);
  rows.push({
    name: "Shockwave",
    elite: true,
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 131,
        ground: K.dustPuff(K.feet(c), u(9), 0.8, prng(41), false, 0.3),
        air: K.stoneChunks([c[0], c[1] - u(6)], 4, u(6), prng(42), 0.1, 0.9),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 132,
        ground:
          K.shockRing(c, u(R_AREA), prng(43), 0.35) +
          K.ring(c, u(R_NEAR) * 0.4, EARTH.rim, u(1), 0.35),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 133,
        ground:
          K.shockRing(c, u(R_AREA), prng(43), 0.2, 0.7) +
          K.shockRing(c, u(R_NEAR), prng(44), 0.6) +
          K.shockRing(c, u(R_ADJ), prng(45), 1) +
          K.dustPuff(K.feet(foes[0] ?? c), u(8), 0.8, prng(46), false, 0.35) +
          K.dustPuff(K.feet(foes[1] ?? c), u(7), 0.7, prng(47), false, 0.35),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 134,
        ground:
          K.dustRing(c, u(R_AREA), prng(48), 0.3) +
          K.dustRing(c, u(R_NEAR), prng(49), 0.4) +
          K.dustRing(c, u(R_ADJ), prng(50), 0.5) +
          K.stoneChunks(c, 8, u(R_ADJ) * 0.9, prng(51), 1, 0.7),
      }),
    ],
    captions: [
      "cast: dust at the feet and four chunks lifting round the caster · 1 s",
      "first ring: the outer ring (in the area, 109 u) bursts out, flat granite segments on a dark line, grit flung outward; a faint lit ring marks where the next stands · 0 to 120 ms",
      "three rings: outer fading, nearby (81 u) at 0.6, adjacent (40 u) brightest with its lit inner line; a dust puff on each foe reached. Conditions not drawn · 120 to 360 ms",
      "aftermath: three dust rings and the inner ring's chunks, fading over 1 s. Reduced motion: the three rings at once, inner brightest",
    ],
  });
}

// 5 Crystal Wave (impact, round the caster, adjacent 40 u) ---------------------------
{
  const K = KV;
  const u = K.u;
  const R = u(R_ADJ);
  const c = CC;
  const foes = /** @type {Pt[]} */ ([
    [168, 92],
    [96, 150],
  ]);
  const far = /** @type {Pt} */ ([222, 160]);
  rows.push({
    name: "Crystal Wave",
    scale: "1.4 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes: [...foes, far],
        seed: 141,
        ground: K.dustRing(c, R * 0.55, prng(61), 0.6),
        air: K.quartz(c, R * 0.5, 7, prng(62), 0),
      }),
      K.scene({
        casterAt: c,
        foes: [...foes, far],
        seed: 142,
        ground: K.harmPool(c, R, 0.3) + K.dustRing(c, R * 0.6, prng(61), 0.4),
        air: K.quartz(c, R * 0.55, 7, prng(62), 1),
      }),
      K.scene({
        casterAt: c,
        foes: [...foes, far],
        seed: 143,
        ground: K.dustRing(c, R * 0.6, prng(61), 0.3),
        air:
          K.quartz(c, R * 0.55, 7, prng(62), 2) +
          K.crystalShards(foes[0] ?? c, 5, prng(63)) +
          K.crystalShards(foes[1] ?? c, 5, prng(64)),
      }),
      K.scene({
        casterAt: c,
        foes: [...foes, far],
        seed: 144,
        ground: K.quartz(c, R * 0.55, 7, prng(62), 2, 0.45),
      }),
    ],
    captions: [
      "cast: a tight ring of dust at the feet and seven quartz stubs breaking the ground at 20 u · 0.75 s",
      "impact: the crystals stand 12 to 20 u, pale quartz with a shaded face and a dark base line, a glint down each lit edge, a pale flash on the ring; pool share 0.3 · 120 ms",
      "the hit: they shatter outward, shards flung to 40 u; off each adjacent foe five shards fly up and away: the cleansing, one per condition removed. The far foe gets nothing · 250 ms",
      "aftermath: stubs and shards on the ground at half alpha, 1 s. Reduced motion: the crystals standing, no flash. Quartz: no blue, no white ice",
    ],
  });
}

// 6 Grasping Earth (impact + onBody hex, round the caster, nearby 81 u) ------------
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = CC;
  const foes = /** @type {Pt[]} */ ([
    [172, 86],
    [78, 150],
  ]);
  const V = KV;
  const vb = /** @type {Pt} */ ([150, 112]);
  rows.push({
    name: "Grasping Earth",
    scale: "0.9 px/u (onBody 1.4)",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 151,
        ground: K.dustPuff(K.feet(c), u(9), 0.8, prng(71), false, 0.3),
        air: K.earthHands(c, R, [[c[0] + u(30), c[1] - u(24)]], prng(72), 0, 0.5),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 152,
        ground: K.harmPool(c, R, 0.3),
        air: K.earthHands(c, R, foes, prng(73), 0.35),
      }),
      K.scene({
        casterAt: c,
        foes,
        hexed: foes,
        seed: 153,
        ground:
          K.dustPuff(K.feet(foes[0] ?? c), u(7), 0.7, prng(74), false, 0.4) +
          K.clods(foes[0] ?? c, prng(75)) +
          K.clods(foes[1] ?? c, prng(76)),
        air: K.earthHands(c, R, foes, prng(73), 1, 0.8),
      }),
      V.scene({
        casterAt: /** @type {Pt} */ ([40, 170]),
        foes: [vb, [212, 150]],
        hexed: [vb, [212, 150]],
        seed: 154,
        ground: V.clods(vb, prng(77), { moving: true }) + V.clods([212, 150], prng(78), { t: 0.8 }),
      }),
    ],
    captions: [
      "cast: dust at the feet and one hand of soil already breaking the ground beside the caster · 0.75 s",
      "impact: a hand of dark soil claws up out of a hole toward each nearby foe, three fingers with root hairs, from 45 u in; pool share 0.3 · 150 ms",
      "the grab: the fingers close on each foe's feet, a dust puff, and clods of soil are left clinging as the hex lands; the hands sink back · 300 ms",
      "onBody (1.4 px/u): five clods at the feet, an ochre fleck each; moving, one drops off behind. End beat (right): the clods crumble to grit, 300 ms. Soil, not Shackles' stone",
    ],
  });
}

// 7 Unsteady Ground (elite, groundPulse 5 s, at the target's location, nearby 81 u) --
{
  const K = KA;
  const u = K.u;
  const R = u(R_NEAR);
  const c = FAR;
  const m = AC;
  const foes = /** @type {Pt[]} */ ([
    [132, 128],
    [200, 90],
  ]);
  const h = K.hand(c, m);
  rows.push({
    name: "Unsteady Ground",
    elite: true,
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 161,
        ground: K.crackWeb(m, R * 0.5, 4, prng(81), 0.35),
        air: dustHand(K, h, prng(82)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 162,
        ground: K.harmPool(m, R, 0.5) + K.slabs(m, R, prng(83), 0.25),
      }),
      K.scene({
        casterAt: c,
        foes: [foes[1] ?? m],
        down: [foes[0] ?? m],
        seed: 163,
        ground:
          K.harmPool(m, R, 0.5) +
          K.slabs(m, R, prng(83), 1) +
          K.dustPuff(K.feet(foes[0] ?? m), u(9), 0.8, prng(84), false, 0.4),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 164,
        ground: K.slabs(m, R, prng(83), 0, 0.45),
      }),
    ],
    captions: [
      "cast: dust at the hand; at the location, hairline cracks start across the floor · 2 s",
      "it lands: the floor inside 81 u breaks into thirteen slabs along dark cracks, each tilted a little, a lit edge on the high side, its dark face on the low side; pool share 0.5",
      "pulse: every slab rocks the other way, dark faces open to 3 u, grit jumps. A foe who attacked is down: no knocked reaction on a pulse, the dust is the knockdown's own · 1/s, 250 ms",
      "aftermath: the slabs settle flat, the cracks between them fade over 1 s. Reduced motion: the slabs tilted and still, no rocking",
    ],
  });
}

// 8 Eruption (groundPulse 5 s, at the target's location, nearby 81 u) --------------
{
  const K = KA;
  const R = K.u(R_NEAR);
  const c = FAR;
  const m = AC;
  const foes = /** @type {Pt[]} */ ([
    [128, 130],
    [196, 96],
  ]);
  const h = K.hand(c, m);
  rows.push({
    name: "Eruption",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 171,
        ground: K.vents(m, R, 5, prng(91), { a: 0.5 }),
        air: dustHand(K, h, prng(92)) + K.ashFlake([h[0] + K.u(4), h[1] - K.u(6)], K.u(1.8), 0.8),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 172,
        ground: K.harmPool(m, R, 0.5) + K.vents(m, R, 5, prng(91), { spit: 0.5, haze: 0.4 }),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 173,
        ground: K.harmPool(m, R, 0.5) + K.vents(m, R, 5, prng(91), { spit: 1, haze: 1 }),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 174,
        ground: K.vents(m, R, 5, prng(91), { haze: 0.6, a: 0.6 }),
      }),
    ],
    captions: [
      "cast: dust at the hand with one grey flake; at the location five vents crack open, dark holes with an ochre crust · 2 s",
      "it lands: the vents smoke, grey-ochre ash hanging low over the area; pool share 0.5 · between pulses",
      "pulse: every vent spits a column of ash and grit 25 u up, leaning with the drift, granite grit in it; the haze thick, four flakes in the air. Ash, not fire: no orange, no cinders · 400 ms",
      "aftermath: the vents dark, the haze thinning over 1.5 s. The Blindness is not drawn. Reduced motion: the vents and the haze, no columns",
    ],
  });
}

// 9 Churning Earth (groundPulse 5 s, at the target's location, nearby 81 u) -------
{
  const K = KA;
  const R = K.u(R_NEAR);
  const c = FAR;
  const m = AC;
  const foes = /** @type {Pt[]} */ ([
    [138, 124],
    [204, 88],
  ]);
  const h = K.hand(c, m);
  rows.push({
    name: "Churning Earth",
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 181,
        ground: K.churn(m, R * 0.4, prng(101), { a: 0.5 }),
        air: dustHand(K, h, prng(102)),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 182,
        ground: K.harmPool(m, R, 0.5) + K.churn(m, R, prng(101), { phase: 0 }),
      }),
      K.scene({
        casterAt: c,
        foes: [foes[1] ?? m],
        down: [foes[0] ?? m],
        seed: 183,
        ground: K.harmPool(m, R, 0.5) + K.churn(m, R, prng(101), { phase: 0.5, thud: 1 }),
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 184,
        ground: K.churn(m, R, prng(101), { phase: 0.6, a: 0.45 }),
      }),
    ],
    captions: [
      "cast: dust at the hand; at the location the soil starts to turn in a 32 u eye · 2 s",
      "it lands: four furrows of turned soil to 81 u, dark troughs with lit ochre crests turning alternately at 0.15 turn/s, clods rolling on them, three half sunk; pool share 0.5",
      "pulse: a heavier turn, the furrows jump a quarter segment and a thud of dust rises at the centre. A foe moving fast is down; the dust at the feet is the knockdown's own · 1/s, 300 ms",
      "aftermath: the furrows stop and fade over 1.5 s with the clods lying. Reduced motion: the furrows still, no turning",
    ],
  });
}

// 10 Sandstorm (elite, groundPulse 10 s, at the target's location, nearby 81 u) ---
{
  const K = KA;
  const R = K.u(R_NEAR);
  const c = FAR;
  const m = AC;
  const foes = /** @type {Pt[]} */ ([
    [136, 128],
    [198, 92],
  ]);
  const h = K.hand(c, m);
  const landed = K.sandWall(m, R, prng(111), { gust: 0.2 });
  const gust = K.sandWall(m, R, prng(111), { gust: 1 });
  const thin = K.sandWall(m, R, prng(111), { gust: 0.3, thin: 0.8 });
  rows.push({
    name: "Sandstorm",
    elite: true,
    scale: "0.9 px/u",
    beats: [
      K.scene({
        casterAt: c,
        foes,
        seed: 191,
        ground: K.ellipse(m, R * 0.55, R * 0.5, EARTH.sand, 0.1),
        air: dustHand(K, h, prng(113)) + K.sandWall(m, R * 0.6, prng(114), { a: 0.5 }).air,
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 192,
        ground: K.harmPool(m, R, 0.5) + landed.ground,
        air: landed.air,
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 193,
        ground: K.harmPool(m, R, 0.5) + gust.ground,
        air: gust.air,
      }),
      K.scene({
        casterAt: c,
        foes,
        seed: 194,
        ground: K.harmPool(m, R, 0.35) + thin.ground,
        air: thin.air,
      }),
    ],
    captions: [
      "cast: dust at the hand; at the location sand lifts into the air and the first streaks curl round · 2 s",
      "it lands: a wall of sand between 63 and 83 u, three courses of heavy sand discs, pale streaks blowing across them and over the bodies inside, a sandy haze within; pool share 0.5",
      "pulse: a gust: the streaks brighten and thicken, the grains in the air double, the wall lifts a shade · 1/s, 300 ms. More damage if they attack: not drawn",
      "last 2 s: the wall thins to a third of its discs and streaks, the haze fades; then a ring of settled sand. Reduced motion: the wall and haze still, no streaks moving",
    ],
  });
}

// ---- extra rows -------------------------------------------------------------------

/** Sandstorm, Eruption and Churning Earth on a sand floor. @param {Rnd} rnd @param {number} which @param {boolean} rimmed */
const onSand = (rnd, which, rimmed) => {
  const K = KA;
  const R = K.u(R_NEAR);
  const m = /** @type {Pt} */ ([125, 112]);
  const foes = /** @type {Pt[]} */ ([
    [108, 128],
    [168, 92],
  ]);
  if (which === 0) {
    const w = K.sandWall(m, R, rnd, { gust: 0.6, rimmed });
    return K.scene({
      casterAt: [22, 180],
      foes,
      seed: 1001,
      ground: K.harmPool(m, R, 0.5) + w.ground,
      air: w.air,
    });
  }
  if (which === 1) {
    return K.scene({
      casterAt: [22, 180],
      foes,
      seed: 1002,
      ground: K.harmPool(m, R, 0.5) + K.vents(m, R, 5, rnd, { spit: 1, haze: 1, rimmed }),
    });
  }
  return K.scene({
    casterAt: [22, 180],
    foes,
    seed: 1003,
    ground: K.harmPool(m, R, 0.5) + K.churn(m, R, rnd, { phase: 0.5, thud: 1, rimmed }),
  });
};

/** Earthquake's web and Dragon's Stomp's print on wet sand. @param {Rnd} rnd */
const printsOnSand = (rnd) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.62;
  const a = /** @type {Pt} */ ([68, 110]);
  const b = /** @type {Pt} */ ([186, 118]);
  return K.scene({
    casterAt: [22, 190],
    foes: [[118, 60]],
    seed: 1004,
    ground:
      K.crackWeb(a, R, 9, rnd) +
      K.plates(a, R, rnd, 0.4) +
      K.stoneChunks(a, 5, R * 0.5, rnd, 1, 0.8) +
      K.footprint(b, R, rnd, 1) +
      K.stoneChunks(b, 5, R * 0.6, rnd, 1, 0.8),
  });
};

/** Unsteady Ground's slabs and Grasping Earth's hands on a dark floor. @param {Rnd} rnd @param {boolean} rimmed */
const slabsOnDark = (rnd, rimmed) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.62;
  const a = /** @type {Pt} */ ([70, 112]);
  const b = /** @type {Pt} */ ([186, 118]);
  const foes = /** @type {Pt[]} */ ([
    [212, 78],
    [150, 160],
  ]);
  return K.scene({
    casterAt: b,
    foes,
    hexed: foes,
    seed: 1101,
    ground:
      K.slabs(a, R, rnd, 1, 1, rimmed) + K.clods(foes[0] ?? b, rnd) + K.clods(foes[1] ?? b, rnd),
    air: K.earthHands(b, K.u(R_NEAR), foes, rnd, 0.9),
  });
};

/** Sandstorm's wall and Eruption's haze on a dark floor. @param {Rnd} rnd @param {boolean} rimmed */
const hazeOnDark = (rnd, rimmed) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.62;
  const a = /** @type {Pt} */ ([66, 112]);
  const b = /** @type {Pt} */ ([184, 112]);
  const w = K.sandWall(a, R, rnd, { gust: 0.6, rimmed });
  return K.scene({
    casterAt: [125, 196],
    foes: [
      [66, 112],
      [184, 112],
    ],
    seed: 1102,
    ground: w.ground + K.vents(b, R, 4, rnd, { spit: 1, haze: 1, rimmed }),
    air: w.air,
  });
};

/** Crystal Wave and the three Shockwave rings on a dark floor. @param {Rnd} rnd @param {boolean} rimmed */
const ringsOnDark = (rnd, rimmed) => {
  const K = KA;
  const a = /** @type {Pt} */ ([70, 118]);
  const b = /** @type {Pt} */ ([180, 112]);
  return K.scene({
    casterAt: b,
    allies: [a],
    foes: [[110, 70]],
    seed: 1103,
    ground:
      K.shockRing(b, K.u(R_NEAR) * 0.8, rnd, 0.3, 0.8, rimmed) +
      K.shockRing(b, K.u(R_NEAR) * 0.55, rnd, 0.6, 1, rimmed) +
      K.shockRing(b, K.u(R_ADJ) * 0.8, rnd, 1, 1, rimmed) +
      K.dustRing(a, K.u(R_ADJ) * 0.6, rnd, 0.6, rimmed),
    air: K.quartz(a, K.u(R_ADJ) * 0.55, 7, rnd, 1),
  });
};

/** Two Eruptions overlapping. @param {Rnd} rnd */
const twoEruptions = (rnd) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.8;
  const a = /** @type {Pt} */ ([92, 112]);
  const b = /** @type {Pt} */ ([162, 118]);
  return K.scene({
    casterAt: [20, 190],
    foes: [
      [126, 112],
      [196, 80],
    ],
    seed: 1201,
    ground:
      K.harmPool(a, R, 0.5) +
      K.harmPool(b, R, 0.5) +
      K.vents(a, R, 5, rnd, { spit: 1, haze: 1 }) +
      K.vents(b, R, 5, prng(1212), { spit: 0.5, haze: 0.8 }),
  });
};

/** Sandstorm with bodies on its edge. @param {Rnd} rnd */
const sandEdge = (rnd) => {
  const K = KA;
  const R = K.u(R_NEAR);
  const m = /** @type {Pt} */ ([125, 112]);
  const w = K.sandWall(m, R, rnd, { gust: 0.5 });
  return K.scene({
    casterAt: [20, 190],
    foes: [
      [125, 112],
      [190, 80],
      [52, 112],
    ],
    allies: [[224, 150]],
    seed: 1202,
    ground: K.harmPool(m, R, 0.5) + w.ground,
    air: w.air,
  });
};

/** Unsteady Ground over Churning Earth. @param {Rnd} rnd */
const slabsOverChurn = (rnd) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.8;
  const a = /** @type {Pt} */ ([96, 112]);
  const b = /** @type {Pt} */ ([160, 118]);
  return K.scene({
    casterAt: [20, 190],
    foes: [[128, 108]],
    seed: 1203,
    ground:
      K.harmPool(a, R, 0.5) +
      K.harmPool(b, R, 0.5) +
      K.churn(b, R, rnd, { phase: 0.3 }) +
      K.slabs(a, R, prng(1222), 0.7),
  });
};

/** An 8v8 crowd with three Earth areas up: the frame-time case. @param {Rnd} rnd */
const crowd = (rnd) => {
  const K = KA;
  const R = K.u(R_NEAR) * 0.7;
  const friends = /** @type {Pt[]} */ ([]);
  const foes = /** @type {Pt[]} */ ([]);
  for (let i = 0; i < 8; i++) {
    friends.push([30 + (i % 4) * 26 + rnd() * 10, 150 + Math.floor(i / 4) * 28 + rnd() * 8]);
    foes.push([130 + (i % 4) * 26 + rnd() * 10, 50 + Math.floor(i / 4) * 30 + rnd() * 8]);
  }
  const a = /** @type {Pt} */ ([168, 72]);
  const b = /** @type {Pt} */ ([92, 150]);
  const w = K.sandWall(a, R, prng(1231), { gust: 0.4 });
  let ground =
    K.harmPool(a, R, 0.5) + w.ground + K.harmPool(b, R, 0.5) + K.slabs(b, R, prng(1232), 0.6);
  ground +=
    K.crackWeb([200, 150], R * 0.7, 7, prng(1233), 0.6) +
    K.stoneChunks([200, 150], 5, R * 0.4, prng(1234), 1, 0.7);
  let s = ground;
  for (const p of friends) s += body(p[0], p[1], SA, C.friend, K.BODY);
  for (const p of foes) s += body(p[0], p[1], SA, C.foe, K.BODY);
  s += w.air;
  return s;
};

// ---- the board ----------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const EXTRA_ROWS = 3;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast",
  "it lands / impact",
  "pulse / the hit",
  "aftermath / onBody / last seconds / reduced motion",
];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri + 1)}. ${row.name}${row.elite ? "  (elite)" : ""}  ·  ${row.scale}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});

/** @type {Array<[string, Array<[string, string, { fill: string, dark: string, light: string }]>]>} */
const extras = [
  [
    `${String(rows.length + 1)}. Sand floors: sand, ash and soil on the desert's sandstone and the coast's wet sand`,
    [
      [
        onSand(prng(1001), 0, false),
        "Sandstorm on sandstone #5e5441: the wall is the floor a shade up, so the pale #ead8ad course, the lit streaks and the dashed pool edge carry it. Readable, the weakest case here",
        SANDSTONE,
      ],
      [
        onSand(prng(1002), 1, false),
        "Eruption on sandstone: the dark vents and grey columns are safe; the ochre crust round each vent goes to the floor, and the holes still read",
        SANDSTONE,
      ],
      [
        onSand(prng(1003), 2, false),
        "Churning Earth on sandstone: the dark troughs read, the ochre crests go to the floor; the clods with their dark edge and the thud of dust are the pulse",
        SANDSTONE,
      ],
      [
        printsOnSand(prng(1004)),
        "wet sand #878472: Earthquake's web is dark crack on pale sand, its plates and chunks edged; Dragon's Stomp's print is the darkest thing on the panel. Both safe",
        WET_SAND,
      ],
    ],
  ],
  [
    `${String(rows.length + 2)}. Dark floors: cracks, soil, ash and sand on Training Ground grass and the hall flagstone`,
    [
      [
        slabsOnDark(prng(1101), false),
        "Training Ground #353926, no rim: the slab cracks sink into the grass and the slabs read by their dark faces alone; the soil hands are fine (soil is lighter than grass), the clods just",
        TRAIN,
      ],
      [
        slabsOnDark(prng(1101), true),
        "the same with a pale line along the lit side of each crack and every slab's lit edge at 0.3 to 0.75 alpha: the slabs read as slabs. The dark-floor rule for every Earth area",
        TRAIN,
      ],
      [
        hazeOnDark(prng(1102), true),
        "hall flagstone #3a3834, rimmed: the sand wall's discs with a lit rim and the pale streaks; Eruption's haze gets a faint rim ring and each ash disc a rim line, so the grey is not flagstone",
        HALL,
      ],
      [
        ringsOnDark(prng(1103), true),
        "Training Ground, rimmed: Shockwave's three rings (the granite carries its own lit line) and Crystal Wave's quartz, bright on any floor; the dust rings under them rimmed",
        TRAIN,
      ],
    ],
  ],
  [
    `${String(rows.length + 3)}. Overlaps and edges: two of the same area, bodies on an edge, an 8v8 crowd`,
    [
      [
        twoEruptions(prng(1201)),
        "two Eruptions overlapping, different seeds: the vents do not line up, the haze adds to 0.28 at most, the columns stay countable. No shared state",
        { fill: C.floor, dark: C.floorDark, light: C.floorLight },
      ],
      [
        sandEdge(prng(1202)),
        "Sandstorm with a foe inside, one on the wall, one just outside and an ally outside: the dashed pool edge decides; the streaks cross the body on the wall; names and bars sit above",
        { fill: C.floor, dark: C.floorDark, light: C.floorLight },
      ],
      [
        slabsOverChurn(prng(1203)),
        "Unsteady Ground over Churning Earth: slabs over furrows read as two things because one is lines and faces and the other is bands; the pools add under both",
        { fill: C.floor, dark: C.floorDark, light: C.floorLight },
      ],
      [
        crowd(prng(1204)),
        "8v8 with a Sandstorm, an Unsteady Ground and an Earthquake's aftermath up: 16 bodies still read; the areas are ground, the only air is 14 sand streaks. Every pulse area has shake zero",
        { fill: C.floor, dark: C.floorDark, light: C.floorLight },
      ],
    ],
  ],
];
extras.forEach(([title, panels], ei) => {
  const y = TOP + (rows.length + ei) * ROW_H;
  boardBody += text(LEFT, y + 12, title, 13, "#d8dde3");
  panels.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1000 + ei * 100 + bi, floor)}</g>`;
  });
});

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5318 Earth Magic areas: signature study, areas at 0.9 px/unit (nearby 81 u = 73 px), Crystal Wave and onBody at 1.4; caster left (friend), foes right; the ground moves, the air is dust, ash and sand",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "granite #8e877a · facet #4a453c · edge #1f1c18 · ochre #c98d3c · pale #d9b27a · dust #cbb897 with rim #e8d8b8 · crack #1a1410 · ash #8e8a84 / #5c5955",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "soil #6b5338 / #3f2f20 / lit #8a6d4a (hands, clods, furrows) · quartz #e6cf9c / #a8864c, glint #fff1cc (Crystal Wave) · sand #d4b784 / #ead8ad (Sandstorm) · harm pool #a77bff is the renderer's",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies 14 u · adjacent ${String(R_ADJ)} u, nearby ${String(R_NEAR)} u, in the area ${String(R_AREA)} u · no red, no blue, no fire; shake only on Earthquake and Dragon's Stomp, light; every pulse area shake 0`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-earth-areas-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(rows.length)} rows`,
);
