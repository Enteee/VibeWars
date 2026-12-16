// Water Magic strikes and projectiles: the signature study for #5296 (slice 7
// of #5273). Twelve skills, four beats each: cast, travel or the instant,
// impact, aftermath or the status it leaves. Then a light-floor row (river
// ice, wet sand: white ice on pale stone is this family's risk) and a
// dark-floor row (Training Ground grass, hall flagstone: mist and wet marks
// need a lit rim there, the #5289 rule).
//
// Everything is flat fills, polylines and stepped alpha discs, as the
// renderer's SignaturePainter paints them: no gradients, no blur, no
// filters. The Water vocabulary lives in water-study-vocab.mjs so the areas
// and wards board (#5299) draws the same ice.
//
// Colour: Water is white ice (#eef7f8) with a teal shadow (#3f8a94, #1e4a53).
// Saturated blue marks foes in this game, so #5a8dff appears only as a glint
// stroke under a unit wide, never a fill. Nothing here is red either.
//
// Run: node scripts/assets/5273-water-strikes-study.mjs
// Writes docs/art/5273-water-strikes-study.png and prints its byte size.

import { C, body, disc, f, line, panel, prng, render, text } from "./skill-signature-study-lib.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;
const BRASS = "#e8c27a";
// The Water vocabulary (water-study-vocab.mjs), at this board's scale.
const {
  u,
  BODY,
  TAU,
  WATER,
  TRAIN,
  HALL,
  RIVER_ICE,
  WET_SAND,
  along,
  dir,
  step,
  hand,
  head,
  feet,
  shard,
  shatter,
  glitter,
  glint,
  mist,
  curl,
  frostBand,
  flake,
  ripple,
  droplets,
  splash,
  wetMark,
  waveCrest,
  spinningShard,
  trident,
  iceSpear,
  groundSpikes,
  iceBlock,
  frostRime,
  frozenCrown,
  steamCloud,
  prism,
  beam,
  glowingIce,
  mote,
  risingMotes,
  vaporArc,
  gustFlakes,
  slickSheen,
  hexHalo,
  scene,
} = waterVocab(S);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const ADJ = /** @type {Pt} */ ([214, 150]);
const ADJ2 = /** @type {Pt} */ ([150, 170]);
const SHOT = dir(CASTER, TARGET);

/** The enchantment ring a foe wears, for Vapor Blade's halved hit. @param {Pt} b */
const brassRing = (b) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(BODY) + 3.25 * S)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * S)}"/>`;

/** A small burning lick on a body: the Fire family's mark, so Steam's bonus reads. @param {Pt} b */
const burning = (b) => {
  const h = /** @type {Pt} */ ([b[0] + u(6), b[1] - u(8)]);
  return (
    disc(h[0], h[1], u(3.2), C.flameBase, 0.9) +
    disc(h[0] + u(0.5), h[1] - u(2.5), u(2), C.flameTip, 0.95) +
    disc(h[0] - u(2), h[1] + u(1), u(1.6), C.flameBase, 0.8)
  );
};

/** A faint cold glow at the caster's hand: what every Water cast starts with. @param {Pt} h @param {Rnd} rnd */
const coldHand = (h, rnd) => mist(h, u(6.5), 0.9, rnd) + glitter(h, 7, u(5.5), rnd, 0.95);

/** @type {Row[]} */
const rows = [];

// 1 Shard Storm --------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.55, u(6));
  rows.push({
    name: "Shard Storm",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 101,
        air: coldHand(h, prng(11)) + shard([h[0] - u(2), h[1] + u(1)], u(6), u(2.6), -0.5, 1, true),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 102,
        air: spinningShard(mid, SHOT, 1.1, prng(12), u(16)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 103,
        ground: mist(feet(t), u(9), 0.6, prng(13)),
        air:
          shatter([t[0] - u(4), t[1] - u(2)], 9, u(4), u(17), u(9), prng(14)) +
          glitter(t, 10, u(14), prng(15)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        hexed: [t],
        air: frostBand(t, "jagged", prng(16)) + glitter(t, 6, u(18), prng(17), 0.4),
      }),
    ],
    captions: [
      "cast: a cold mist at the hand and a 6 u shard forming in it · 1 s",
      "travel: one 9 u shard spinning as it flies, a glint when it turns to the light, specks behind · the flight",
      "impact: it shatters on the chest into nine shards flung outward, a mist puff at the feet · 150 ms",
      "onBody (slow): seven tall jagged shards lean off the shins over a teal edge, mist curling; the hex halo stays · the hex",
    ],
  });
}

// 2 Water Trident (elite) -------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.5, u(4));
  rows.push({
    name: "Water Trident",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 201,
        air: coldHand(h, prng(21)) + droplets(h, 7, u(6), u(3), prng(22)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 202,
        air: trident(mid, SHOT, prng(23)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 203,
        ground:
          wetMark(feet(t), u(9), 0.5, prng(24)) +
          wetMark(feet(ADJ), u(8), 0.5, prng(25)) +
          wetMark(feet(ADJ2), u(8), 0.5, prng(26)),
        air:
          splash(t, u(15), prng(27)) +
          splash(ADJ, u(13), prng(28), 0.9) +
          splash(ADJ2, u(13), prng(29), 0.9),
      }),
      scene({
        casterAt: c,
        foes: [ADJ, ADJ2],
        down: [t],
        seed: 204,
        ground: wetMark(feet(t), u(12), 0.6, prng(30)) + ripple([t[0], t[1] + u(8)], u(20), 0.6),
        air:
          waveCrest(t, SHOT, u(20)) + droplets([t[0], t[1] - u(4)], 8, u(14), u(6), prng(31), 0.9),
      }),
    ],
    captions: [
      "cast: cold mist at the hand and seven droplets drawing together · 1 s",
      "travel: a three-pronged spear of hard water, the middle prong longest, a spray of droplets trailing · the flight (fast)",
      "impact: a splash on each foe it passes through (up to 3): a ripple at the feet, a crown of droplets, mist, a wet mark · 200 ms",
      "knockdown: on a moving foe a 20 u wave crest rises from the shot's side and breaks over the body as it falls; a wider ripple · 300 ms",
    ],
  });
}

// 3 Ice Spear --------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const mid = along(c, t, 0.58, u(5));
  rows.push({
    name: "Ice Spear",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 301,
        air:
          coldHand(h, prng(31)) +
          line([step(h, SHOT, -u(5)), step(h, SHOT, u(7))], WATER.ice, u(1.6), 0.9) +
          shard(step(h, SHOT, u(7)), u(4), u(2), Math.atan2(SHOT[1], SHOT[0]), 0.95, true),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 302,
        air: iceSpear(mid, SHOT, prng(32)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 303,
        ground: mist(feet(t), u(8), 0.5, prng(33)),
        air:
          iceSpear(step(t, SHOT, -u(5)), SHOT, prng(34), u(16)) +
          shatter(step(t, SHOT, -u(4)), 6, u(3), u(11), u(5.5), prng(35)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 304,
        ground: glitter(t, 10, u(16), prng(36), 0.5),
        air:
          shatter(step(t, SHOT, -u(2)), 7, u(10), u(20), u(5.5), prng(37), 0.5) +
          mist([t[0] + u(6), t[1] - u(8)], u(8), 0.3, prng(38)) +
          risingMotes(c, 7, prng(39)),
      }),
    ],
    captions: [
      "cast: the spear forms along the hand's line, a frosted shaft and a shard head · 1 s",
      "travel: a 22 u frosted spear, teal shaft under white frost, barbs along it, a mist wake behind · the flight",
      "impact: it lodges in the chest and the head shatters, mist at the feet · 150 ms",
      "aftermath: shards fall and fade with the mist · 350 ms. Bonus (Overcast regeneration): seven small pale motes rise on the caster",
    ],
  });
}

// 4 Ice Spikes ---------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Ice Spikes",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 401,
        ground: slickSheen(t, 0.5, prng(41), 0.5) + slickSheen(ADJ, 0.5, prng(42), 0.5),
        air: coldHand(h, prng(43)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 402,
        ground: groundSpikes(t, 7, u(12), prng(44)) + groundSpikes(ADJ, 6, u(10), prng(45)),
        air: mist(feet(t), u(8), 0.6, prng(46)) + mist(feet(ADJ), u(7), 0.6, prng(47)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 403,
        ground:
          groundSpikes(t, 7, u(12), prng(44), true) + groundSpikes(ADJ, 6, u(10), prng(45), true),
        air: glitter(t, 8, u(16), prng(48)) + glitter(ADJ, 6, u(14), prng(49)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        seed: 404,
        hexed: [t, ADJ],
        air: frostBand(t, "stubby", prng(50)) + frostBand(ADJ, "stubby", prng(51)),
      }),
    ],
    captions: [
      "cast: cold at the hand; the ground under the target and its adjacent foe starts to glint · 1 s",
      "the instant: seven spikes up to 12 u erupt from the feet ellipse under each hit, teal shadow faces, mist · 120 ms",
      "impact: the spikes snap, their tops falling beside them, glitter · 200 ms",
      "onBody (slow): nine short stubby spikes ringed on the south rim over a teal edge; distinct from Shard Storm's tall shards · the hex",
    ],
  });
}

// 5 Shatterstone (elite) ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Shatterstone",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 501,
        air:
          coldHand(h, prng(51)) +
          shard([h[0] - u(3), h[1] + u(2)], u(5), u(4), -TAU / 4 + 0.3, 1, true) +
          shard([h[0] + u(2), h[1] + u(2)], u(4), u(3.2), -TAU / 4 - 0.4, 1, false),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 502,
        hexed: [t],
        ground: mist(feet(t), u(10), 0.7, prng(52)),
        air: iceBlock(t, 0, prng(53)) + glitter([t[0] - u(6), t[1] + u(4)], 8, u(14), prng(54)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 503,
        hexed: [t],
        air: iceBlock(t, 0.55, prng(53)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 504,
        ground: mist(feet(t), u(12), 0.7, prng(55)) + glitter(t, 14, u(22), prng(56)),
        air: shatter([t[0] - u(5), t[1] + u(3)], 10, u(6), u(22), u(10), prng(57)),
      }),
    ],
    captions: [
      "cast: two heavy crystals gather at the hand, more mass than Shard Storm's one · 1 s",
      "impact: the body is half encased in a faceted 19 u block on its south-west, teal edged, a glint on the lit face, mist at the feet · 150 ms",
      "onBody, the countdown read: cracks spread from the block's middle as endsAt nears, here at 55 %; reduced motion shows it fully cracked",
      "burst (the end message, else endsAt): the block explodes into ten large shards up to 11 u, mist and glitter · 300 ms",
    ],
  });
}

// 6 Mind Freeze (elite) ----------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Mind Freeze",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 601,
        air: coldHand(h, prng(61)) + mist(head(c), u(5), 0.6, prng(62)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 602,
        hexed: [t],
        air:
          frostRime(t, prng(63)) +
          mist(head(t), u(8), 0.8, prng(64)) +
          glitter(head(t), 8, u(9), prng(65)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 603,
        hexed: [t],
        air: frostRime(t, prng(63), true) + frozenCrown(t),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 604,
        hexed: [t],
        air: frostRime(t, prng(63)) + curl([t[0] + u(8), t[1] - u(10)], u(5), 0.6, prng(66), 1),
      }),
    ],
    captions: [
      "cast: cold at the hand, and a breath of mist at the caster's own head: this one is about the mind · 1 s",
      "impact: frost blooms at the head: a rime arc over the north rim, mist and glitter at the head · 150 ms",
      "bonus (two damage events): a frozen crown of five spikes flashes off the top of the head, the rime thickens · 200 ms",
      "onBody: one look (the 90 % slow is not carried): a rime over head and shoulders with small crystals and a mist curl; the hex halo stays · the hex",
    ],
  });
}

// 7 Steam ------------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Steam",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 701,
        air: coldHand(h, prng(71)) + burning(t),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 702,
        ground: mist(feet(t), u(9), 0.7, prng(72)),
        air:
          mist([t[0], t[1] - u(2)], u(11), 0.9, prng(73)) +
          glitter(t, 8, u(12), prng(74)) +
          burning(t),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 703,
        air: steamCloud(t, u(16), prng(75)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 704,
        air: steamCloud([t[0] + u(4), t[1] - u(10)], u(14), prng(76), 0.5),
      }),
    ],
    captions: [
      "cast: cold at the hand; the target shows the Fire family's burning lick · 1 s",
      "impact: a cold hit: mist bursts on the body and at the feet, glitter · 150 ms",
      "bonus (a burned hit on a burning target): a big white 16 u steam cloud boils off the body and rises, hiss streaks sideways · 300 ms",
      "aftermath: the steam drifts up and east, thinning to half alpha · 600 ms. Reduced motion: one still cloud",
    ],
  });
}

// 8 Icy Prism --------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  const ht = head(t);
  rows.push({
    name: "Icy Prism",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 801,
        air: coldHand(h, prng(81)) + beam(h, [ht[0], ht[1] - u(4)], 0.5),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 802,
        air:
          prism(t) +
          [0, 1, 2, 3, 4]
            .map((i) =>
              beam(
                [ht[0], ht[1] - u(2)],
                [
                  ht[0] + Math.cos(-0.3 + i * 0.5) * u(20),
                  ht[1] - u(2) + Math.sin(-0.3 + i * 0.5) * u(14),
                ],
                0.8,
              ),
            )
            .join("") +
          glitter(t, 8, u(12), prng(82)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 803,
        hexed: [t],
        air:
          prism(t) +
          beam([ht[0], ht[1] - u(2)], [ADJ[0], ADJ[1] - u(4)]) +
          beam([ht[0], ht[1] - u(2)], [ADJ2[0], ADJ2[1] - u(4)]) +
          shatter(ADJ, 5, u(3), u(10), u(4.5), prng(83)) +
          shatter(ADJ2, 5, u(3), u(10), u(4.5), prng(84)) +
          glitter(t, 8, u(12), prng(82)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        seed: 804,
        air:
          glitter([ht[0], ht[1] - u(2)], 14, u(10), prng(85), 0.7) +
          mist([ht[0], ht[1]], u(7), 0.5, prng(86)),
      }),
    ],
    captions: [
      "cast: cold at the hand and a faint beam already finding the head · 1 s",
      "impact: a 17 u prism stands over the head, white face and teal facet, glint; five thin white-teal beams refract out of it · 200 ms",
      "splash (more than one hit, the target has a Water hex): one beam from the prism to each splashed foe, a small shatter where it lands · 200 ms",
      "aftermath: the prism breaks into glitter and a little mist at the head · 300 ms",
    ],
  });
}

// 9 Glowing Ice --------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Glowing Ice",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 901,
        air:
          coldHand(h, prng(91)) +
          disc(h[0], h[1], u(3), WATER.pale, 0.6) +
          disc(h[0], h[1], u(1.4), WATER.core, 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 902,
        air: glowingIce(t, prng(92), 1, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 903,
        hexed: [t],
        air:
          glowingIce(t, prng(92)) +
          mote(along(t, c, 0.45, u(6)), t) +
          mote(along(t, c, 0.2, u(4)), t, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 904,
        air:
          glowingIce(t, prng(92), 0.45) +
          glitter(t, 10, u(16), prng(93), 0.6) +
          disc(c[0], c[1], u(BODY) * 0.9, WATER.pale, 0.25),
      }),
    ],
    captions: [
      "cast: a pale light with a white core at the hand · 1 s",
      "impact: five crystals grow on the body, each over its own pale inner light · 150 ms",
      "bonus (energy, the target has a Water hex): a pale mote with a white core leaves the body and returns to the caster · 400 ms",
      "aftermath: the crystals fade to glitter; the mote arrives as a faint pale wash on the caster · 300 ms",
    ],
  });
}

// 10 Vapor Blade ---------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Vapor Blade",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1001,
        air:
          coldHand(h, prng(101)) +
          mist(step(h, SHOT, u(6)), u(7), 0.8, prng(102)) +
          line([step(h, SHOT, u(2)), step(h, SHOT, u(10))], WATER.mist, u(2.2), 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1002,
        air: vaporArc(t, SHOT, u(16), prng(103)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1003,
        air: brassRing(t) + vaporArc(step(t, SHOT, -u(10)), SHOT, u(13), prng(103), true),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1004,
        ground: mist(feet(t), u(8), 0.5, prng(104)),
        air:
          droplets([t[0] + u(6), t[1] - u(2)], 9, u(14), u(5), prng(105), 0.6) +
          mist(step(t, SHOT, u(8)), u(9), 0.5, prng(106)),
      }),
    ],
    captions: [
      "cast: vapour condenses off the hand into a blade's length of mist · 1 s",
      "the instant: a 16 u slicing arc of condensed vapour, white edge, mist body, teal shadow, cuts through the body; spray flies forward · 120 ms",
      "halved (the foe is enchanted, if readable): the arc breaks against the body, shorter, spray flung back, mist where it stopped · 120 ms",
      "aftermath: the spray falls as droplets, mist at the feet and past the body · 300 ms",
    ],
  });
}

// 11 Freezing Gust ----------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Freezing Gust",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1101,
        air:
          coldHand(h, prng(111)) +
          flake(step(h, SHOT, u(5)), u(1.6)) +
          flake(step(h, SHOT, u(9)), u(1.2), 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1102,
        air: gustFlakes(t, SHOT, prng(112)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1103,
        hexed: [t],
        air:
          frostBand(t, "jagged", prng(113), 1, 0.9) +
          gustFlakes(t, SHOT, prng(112)) +
          shatter([t[0] - u(3), t[1] - u(3)], 6, u(4), u(12), u(5.5), prng(114)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1104,
        hexed: [t],
        air: frostBand(t, "flakes", prng(115)),
      }),
    ],
    captions: [
      "cast: cold at the hand and the first snowflakes · 1 s",
      "impact: an icy gust: four streamers of mist and eleven snowflakes stream across the body along the shot · 200 ms",
      "damage (the foe already wears a Water hex, here Shard Storm's): the gust plus a small shatter on the chest; no new band · 200 ms",
      "onBody (slow, no hex before): a thin frost line at the feet and snowflakes drifting around the legs over a teal edge, the lightest band · the hex",
    ],
  });
}

// 12 Slippery Ground ----------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    h = hand(c, t);
  rows.push({
    name: "Slippery Ground",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1201,
        ground: slickSheen(t, 0.4, prng(121), 0.6),
        air: coldHand(h, prng(122)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1202,
        ground:
          slickSheen(t, 1, prng(121)) +
          glint([t[0] - u(12), t[1] + u(12)], u(2.4)) +
          glint([t[0] + u(14), t[1] + u(8)], u(1.8), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1203,
        ground: slickSheen(t, 1, prng(121)),
        air:
          splash([t[0], t[1] + u(2)], u(17), prng(123)) +
          mist([t[0], t[1] - u(2)], u(8), 0.5, prng(124)),
      }),
      scene({
        casterAt: c,
        foes: [],
        down: [t],
        seed: 1204,
        ground: slickSheen(t, 1, prng(121), 0.45) + wetMark(feet(t), u(10), 0.5, prng(125)),
      }),
    ],
    captions: [
      "cast: cold at the hand; a sheen starts to spread under the target's feet · 1 s",
      "impact: a 22 u slick of ice under the feet, pale with a teal edge, glint streaks where the light catches it · 150 ms",
      "the slip (the foe is blind or moving): the body goes flat on the slick with a splash: ripple, droplets, mist · 200 ms",
      "aftermath: the sheen fades, a wet mark stays a moment · 500 ms. Not moving and not blind: the sheen alone, no fall",
    ],
  });
}

// ---- light floors ------------------------------------------------------------------------

/** The three slow bands and the rime on three foes and a fourth, as they stand on pale stone. */
const bandsOnPale = (/** @type {Rnd} */ rnd) => {
  /** @type {Pt[]} */
  const foes = [
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 160],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  return scene({
    casterAt: [40, 185],
    foes,
    seed: 1,
    hexed: foes,
    air:
      frostBand(f0, "jagged", rnd) +
      frostBand(f1, "stubby", rnd) +
      frostBand(f2, "flakes", rnd) +
      frostRime(f3, rnd) +
      iceBlock(f3, 0.4, rnd),
  });
};

/** The instants on pale stone: a shatter, a splash, the slick, a wet mark, a prism and steam. */
const instantsOnPale = (/** @type {Rnd} */ rnd) => {
  /** @type {Pt[]} */
  const foes = [
    [60, 70],
    [190, 70],
    [60, 165],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  /** @type {Pt} */
  const d = [190, 165];
  return scene({
    casterAt: [125, 118],
    foes,
    down: [d],
    seed: 2,
    ground:
      slickSheen(d, 1, rnd) + wetMark(feet(d), u(10), 0.5, rnd) + mist(feet(f0), u(9), 0.6, rnd),
    air:
      shatter([f0[0] - u(4), f0[1] - u(2)], 9, u(4), u(17), u(9), rnd) +
      glitter(f0, 10, u(14), rnd) +
      splash(f1, u(15), rnd) +
      prism(f2) +
      steamCloud([f2[0] + u(14), f2[1] - u(4)], u(11), rnd, 0.9),
  });
};

// ---- dark floors ------------------------------------------------------------------------

/** The ground marks this slice leaves, on a dark floor, with or without the lit rim. */
const marksOnDark = (/** @type {Rnd} */ rnd, /** @type {boolean} */ rimmed) => {
  /** @type {Pt[]} */
  const foes = [
    [60, 70],
    [190, 70],
    [125, 165],
  ];
  const f0 = foes[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  let ground = mist(feet(f0), u(10), 0.7, rnd, rimmed);
  let wet = wetMark(feet(f1), u(10), 0.6, rnd);
  if (!rimmed) wet = wet.replaceAll(WATER.rim, WATER.wet);
  ground += wet;
  let air =
    frostBand(f2, "flakes", rnd) +
    splash(f1, u(10), rnd, 1, rimmed) +
    mist([f0[0], f0[1] - u(2)], u(11), 0.9, rnd, rimmed);
  air +=
    shatter([f0[0] - u(4), f0[1] - u(2)], 8, u(4), u(17), u(9), rnd, 0.9) +
    mist([f2[0] + u(16), f2[1] - u(10)], u(8), 0.6, rnd, rimmed);
  return scene({ casterAt: [40, 185], foes, seed: 3, hexed: [f2], ground, air });
};

/** 4v4 at game zoom on Training Ground: a shatter, a splash, a Shard Storm band, an ice block, a gust, all at once. */
const crowd = (/** @type {Rnd} */ rnd) => {
  /** @type {Pt[]} */
  const friends = [
    [40, 60],
    [48, 120],
    [70, 175],
    [96, 92],
  ];
  /** @type {Pt[]} */
  const foes = [
    [160, 50],
    [200, 110],
    [172, 165],
    [222, 180],
  ];
  const f0 = foes[0] ?? friends[0] ?? [0, 0];
  const f1 = foes[1] ?? f0;
  const f2 = foes[2] ?? f0;
  const f3 = foes[3] ?? f0;
  const c1 = friends[1] ?? f0;
  const c3 = friends[3] ?? f0;
  const ground = mist(feet(f1), u(8), 0.6, rnd, true) + wetMark(feet(f3), u(9), 0.5, rnd);
  const air =
    frostBand(f0, "jagged", rnd) +
    frostBand(f3, "stubby", rnd, 1, 0.9) +
    shatter([f1[0] - u(4), f1[1] - u(2)], 8, u(4), u(16), u(8.5), rnd) +
    iceBlock(f2, 0.5, rnd) +
    gustFlakes(f3, dir(c3, f3), rnd) +
    spinningShard(along(c1, f0, 0.5, u(5)), dir(c1, f0), 0.8, rnd) +
    trident(along(c3, f2, 0.6, u(3)), dir(c3, f2), rnd);
  const bodies =
    friends.map((p) => body(p[0], p[1], S, C.friend, BODY)).join("") +
    foes.map((p) => body(p[0], p[1], S, C.foe, BODY)).join("");
  return ground + bodies + air + [f0, f2, f3].map(hexHalo).join("");
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + 2) * ROW_H + 38; // 38: two footer lines
const HEADS = [
  "cast",
  "travel / the instant",
  "impact",
  "aftermath / onBody / bonus / reduced motion",
];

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
    `${String(rows.length + 1)}. Light floors: white ice on the snow biome's river ice and the coast's wet sand`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      bandsOnPale(prng(1401)),
      "river ice #7d8a8e: the three slow bands (jagged, stubby, flakes), the rime and the block; the white reads by its teal edge and facets",
      RIVER_ICE,
    ],
    [
      instantsOnPale(prng(1402)),
      "river ice: a shatter, a splash, the slick, a wet mark, a prism, steam. Mist is weakest here; the teal shadow under each shard carries it",
      RIVER_ICE,
    ],
    [
      bandsOnPale(prng(1401)),
      "wet sand #878472: the same bands. Warm sand makes the ice cooler, the teal edge still does the work",
      WET_SAND,
    ],
    [
      instantsOnPale(prng(1402)),
      "wet sand: the same instants. The slick's teal edge keeps it from vanishing into sand; the wet mark is the darkest thing",
      WET_SAND,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1401 + bi, floor)}</g>`;
  });
}
{
  const y = TOP + (rows.length + 1) * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(rows.length + 2)}. Dark floors: mist and wet marks on Training Ground grass and the hall flagstone`,
    13,
    "#d8dde3",
  );
  /** @type {Array<[string, string, { fill: string, dark: string, light: string }]>} */
  const extras = [
    [
      marksOnDark(prng(1501), false),
      "Training Ground #353926, no rim: a shatter in mist, a splash with its wet mark, a Freezing Gust band; mist sinks, the wet mark is lost",
      TRAIN,
    ],
    [
      marksOnDark(prng(1501), true),
      "the same with the lit rim #9fd6d8 at 0.35 to 0.55 alpha on every mist disc and wet mark: all of it reads",
      TRAIN,
    ],
    [
      marksOnDark(prng(1501), true),
      "the same on the hall flagstone #3a3834: the rim stays thin, the wet mark stays darker than the floor",
      HALL,
    ],
    [
      crowd(prng(1502)),
      "4v4 at game zoom on Training Ground: a Shard Storm shot and band, a shatter, a cracking block, a trident, a gust, all at once",
      TRAIN,
    ],
  ];
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, 1501 + bi, floor)}</g>`;
  });
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5296 Water Magic strikes and projectiles: signature study, 1.4 px/unit, caster left (friend), target right (foe); ice is crystalline and heavy: hard edges, it shatters",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 22,
    "core #ffffff · ice #eef7f8 · pale #c4e3e6 · teal shadow #3f8a94 · deep #1e4a53 · glint #5a8dff (strokes under 1 u only)",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "mist #dbe6e8 with rim #9fd6d8 · wet #17282c · bodies 14 u, adjacent 40 u · no red, no blue fill, no shake",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-water-strikes-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
