// Dark, the first family board, and the Blood Magic life-steal and strikes:
// the signature study for #5332 (Necromancer slice 1 of #5273). Row 0 is
// the family language: the life thread and its parts, smoke curling down
// and pooling, the maroon droplet beside FOE_COLOUR, a steal beside a
// sacrifice. Then twelve skills, four beats each: cast, the reach (the
// gaze, the hand, the swarm), the take (the thread), and the arrival or the
// aftermath. Then the two darkest shipped floors without and with the lit
// rim (violet-black on a dark floor is this family's risk), two pale
// floors, and a row for the edge cases: three hits, no caster, maroon next
// to foe red, a 4v4 at game zoom.
//
// Every shape is a flat fill, a polyline or a stepped-alpha disc, which is
// all the renderer's SignaturePainter has. Things are drawn out of the
// victim and pulled toward the caster; smoke curls down, nothing rises. No
// red pool, flash or area: blood is droplets, threads and drips in smoke.
// No blue, no shake.
//
// Run: node scripts/assets/5273-dark-blood-study.mjs
// Writes docs/art/5273-dark-blood-study.png and prints its byte size.

import { C, disc, f, line, panel, prng, render, text } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;

const {
  u,
  DARK,
  TRAIN,
  HALL,
  WET_SAND,
  HEAVENLY,
  along,
  dir,
  hand,
  eyes,
  chest,
  feet,
  droplet,
  lifeThread,
  darkPulse,
  darkSmoke,
  smokePool,
  dropSpray,
  drips,
  gazeBeam,
  clawHand,
  fangMarks,
  swarm,
  lash,
  maw,
  slash,
  stake,
  burst,
  cracks,
  darkPalm,
  sacrifice,
  castSmoke,
  scene,
} = darkVocab(S);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const ADJ = /** @type {Pt} */ ([214, 150]);
const ADJ2 = /** @type {Pt} */ ([150, 170]);
const NEAR = /** @type {Pt} */ ([98, 118]); // a touch target: adjacent to the caster
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** The thread from a body to the caster's hand. @param {Pt} t @param {Pt} c @param {Rnd} rnd @param {number} [k] @param {boolean} [thick] */
const steal = (t, c, rnd, k = 1, thick = false) =>
  lifeThread(chest(t), hand(c, t), rnd, { k, thick });

/** @type {Row[]} */
const rows = [];

// 0 Family language ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  // the droplet and foe red side by side, large, on an empty spot
  let swatch = "";
  const sx = 150,
    sy = 185;
  swatch += `<rect x="${f(sx)}" y="${f(sy - 8)}" width="${f(u(10))}" height="${f(u(10))}" fill="${DARK.foe}"/>`;
  swatch += `<rect x="${f(sx + u(12))}" y="${f(sy - 8)}" width="${f(u(10))}" height="${f(u(10))}" fill="${DARK.maroon}"/>`;
  swatch += `<rect x="${f(sx + u(24))}" y="${f(sy - 8)}" width="${f(u(10))}" height="${f(u(10))}" fill="${DARK.smoke}"/>`;
  swatch += `<rect x="${f(sx + u(36))}" y="${f(sy - 8)}" width="${f(u(10))}" height="${f(u(10))}" fill="${DARK.deep}"/>`;
  swatch += `<rect x="${f(sx + u(48))}" y="${f(sy - 8)}" width="${f(u(10))}" height="${f(u(10))}" fill="${DARK.green}"/>`;
  rows.push({
    name: "Dark: the family language",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 1, air: steal(t, c, prng(1)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 2,
        air:
          darkSmoke(chest(t), 3, feet(t)[1] + u(4), prng(2), 1) +
          darkSmoke(hand(c, t), 2, feet(c)[1] + u(2), prng(3), 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 3,
        air:
          steal(t, c, prng(1)) + swatch + droplet([sx + u(12) + u(5), sy + u(16)], 2.2, [0, 1], 0),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 4,
        air:
          lifeThread(hand(c, t), chest(t), prng(4), { k: 0.75 }) +
          sacrifice(hand(c, t), 3, prng(5)) +
          burst(chest(t), 9, prng(6), 0.6),
      }),
    ],
    captions: [
      "the life thread: a smoke tendril, deep #1e1626 under #4a3660, body to hand; maroon droplets inside it, bunched at the body, streaked at the hand; a pulse",
      "smoke curls down: every curl wanders downward and thins, and a pool lies on the ground under it. Nothing rises; Holy rises, Dark sinks",
      "blood beside foe red: FOE_COLOUR #ff7b72, maroon #6e1a2c, smoke, deep, green. The maroon is dark, cool and small (droplets of 1.4 u); the ring is bright and 2 u wide round every foe",
      "a take against a give: a steal runs body → hand; Dark Pact runs hand → body and ends in a violet-black burst. The direction is the read",
    ],
  });
}

// 1 Vampiric Gaze ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Vampiric Gaze",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 101, air: castSmoke(c, t, prng(11)) }),
      scene({ casterAt: c, foes: [t], seed: 102, air: gazeBeam(eyes(c, t), chest(t)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 103,
        air:
          gazeBeam(eyes(c, t), chest(t), 2.2, 0.5) +
          lifeThread(chest(t), eyes(c, t), prng(12), { k: 0.6 }),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 104,
        air: lifeThread(chest(t), eyes(c, t), prng(12), { k: 1 }),
      }),
    ],
    captions: [
      "cast: smoke gathers at the hand and curls down off it · the cast time",
      "the gaze: a 2.2 u violet-black beam from the caster's eyes to the target's chest, a pale violet line in its heart · 100 ms",
      "the take: the beam dims and a life thread runs back along it, droplets bunched at the body · 300 ms",
      "arrival: the thread reaches the eyes, the droplets streaking as they arrive, and the dark pulse beats once · 150 ms, then all of it fades",
    ],
  });
}

// 2 Vampiric Touch -----------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  rows.push({
    name: "Vampiric Touch",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 201, air: castSmoke(c, t, prng(21)) }),
      scene({ casterAt: c, foes: [t], seed: 202, air: clawHand(t, c, 0.2) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 203,
        air: clawHand(t, c, 1) + steal(t, c, prng(22), 0.7, true),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 204,
        air:
          steal(t, c, prng(22), 1, true) + darkSmoke(chest(t), 2, feet(t)[1] + u(3), prng(23), 0.6),
      }),
    ],
    captions: [
      "cast: a touch skill, the target adjacent; the hand smoke on the near side · the cast time",
      "the hand: a clawed shadow hand, five claws open round a 5.5 u palm, each lit along its back, lands on the chest · 80 ms",
      "the grip: the claws close and a short thick thread (4 u, nine droplets) pulls back to the caster's hand · 250 ms",
      "arrival: the pulse at the hand, the hand gone, smoke curling down off the chest · 200 ms",
    ],
  });
}

// 3 Vampiric Bite ------------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  rows.push({
    name: "Vampiric Bite",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 301, air: castSmoke(c, t, prng(31)) }),
      scene({ casterAt: c, foes: [t], seed: 302, air: fangMarks(t, c, prng(32), 0) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 303,
        air: fangMarks(t, c, prng(32), 1) + steal(t, c, prng(33), 0.7, true),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 304,
        air: fangMarks(t, c, prng(32), 1) + steal(t, c, prng(33), 1, true),
      }),
    ],
    captions: [
      "cast: the same hand smoke · the cast time",
      "the bite: two dark fang pairs flash at the neck and the shoulder facing the caster, the first drips starting · 80 ms. Fangs, not a hand",
      "the take: the drips run 8 u, and the short thick thread pulls back · 250 ms",
      "arrival: the pulse; the fang marks and drips fade last · 300 ms",
    ],
  });
}

// 4 Vampiric Swarm -----------------------------------------------------------------
{
  const c = CASTER;
  const foes = [TARGET, ADJ, ADJ2];
  rows.push({
    name: "Vampiric Swarm",
    beats: [
      scene({
        casterAt: c,
        foes,
        seed: 401,
        air: castSmoke(c, TARGET, prng(41)) + swarm(c, TARGET, 4, 0.12, prng(42)),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 402,
        air:
          swarm(c, TARGET, 4, 0.55, prng(43)) +
          swarm(c, ADJ, 4, 0.5, prng(44)) +
          swarm(c, ADJ2, 4, 0.6, prng(45)),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 403,
        air:
          swarm(c, TARGET, 3, 0.95, prng(46), 0.7) +
          swarm(c, ADJ, 3, 0.95, prng(47), 0.7) +
          swarm(c, ADJ2, 3, 0.95, prng(48), 0.7) +
          steal(TARGET, c, prng(49), 0.5) +
          steal(ADJ, c, prng(50), 0.5) +
          steal(ADJ2, c, prng(51), 0.5),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 404,
        air:
          steal(TARGET, c, prng(49), 1) + steal(ADJ, c, prng(50), 1) + steal(ADJ2, c, prng(51), 1),
      }),
    ],
    captions: [
      "cast: the hand smoke, and four bat shapes (4 to 6 u span, two scalloped wings) already flitting off the hand · the cast time",
      "the swarm: one cloud per hit, four bats each, flitting with different flaps · the flight, 200 ms",
      "the take: the clouds break on the bodies and each hit sends its own life thread back · 300 ms",
      "arrival: three threads, each its own (seeded), all at the hand; one pulse per thread. 1 hit paints 1 thread, 3 hits paint 3",
    ],
  });
}

// 5 Unholy Feast -------------------------------------------------------------------
{
  const c = /** @type {Pt} */ ([125, 128]);
  const foes = /** @type {Pt[]} */ ([
    [172, 100],
    [85, 165],
    [178, 165],
  ]);
  rows.push({
    name: "Unholy Feast",
    beats: [
      scene({
        casterAt: c,
        foes,
        seed: 501,
        air: darkSmoke(feet(c), 3, feet(c)[1] + u(3), prng(52), 0.8),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 502,
        air:
          lash(c, foes[0], prng(53), 0.7) +
          lash(c, foes[1], prng(54), 0.7) +
          lash(c, foes[2], prng(55), 0.7),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 503,
        air:
          lash(c, foes[0], prng(53)) +
          lash(c, foes[1], prng(54)) +
          lash(c, foes[2], prng(55)) +
          lifeThread(chest(foes[0]), c, prng(56), { k: 0.6 }) +
          lifeThread(chest(foes[1]), c, prng(57), { k: 0.6 }) +
          lifeThread(chest(foes[2]), c, prng(58), { k: 0.6 }),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 504,
        air:
          lifeThread(chest(foes[0]), c, prng(56), { k: 1 }) +
          lifeThread(chest(foes[1]), c, prng(57), { k: 1 }) +
          lifeThread(chest(foes[2]), c, prng(58), { k: 1 }) +
          darkPulse(c, 12),
      }),
    ],
    captions: [
      "cast: smoke pools at the caster's own feet · the cast time",
      "the lash: tendrils (3 u) whip out from the caster's feet to each hit, hanging low · 150 ms",
      "the take: each tendril hooks a body and a life thread runs back along it; the threads converge on the caster's centre, not the hand · 300 ms",
      "arrival: all three arrive at once in a single 12 u dark pulse on the caster · 150 ms",
    ],
  });
}

// 6 Ravenous Gaze ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const foes = [t, ADJ, ADJ2];
  rows.push({
    name: "Ravenous Gaze",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes,
        seed: 601,
        air: castSmoke(c, t, prng(61)) + gazeBeam(eyes(c, t), chest(t), 1.4, 0.6),
      }),
      scene({ casterAt: c, foes, seed: 602, air: maw(eyes(c, t), chest(t), 44, prng(62)) }),
      scene({
        casterAt: c,
        foes,
        seed: 603,
        air:
          maw(eyes(c, t), chest(t), 44, prng(62), 0.5) +
          lifeThread(chest(t), eyes(c, t), prng(63), { k: 0.6 }) +
          lifeThread(chest(ADJ), eyes(c, t), prng(64), { k: 0.6 }) +
          lifeThread(chest(ADJ2), eyes(c, t), prng(65), { k: 0.6 }),
      }),
      scene({
        casterAt: c,
        foes,
        seed: 604,
        air:
          lifeThread(chest(t), eyes(c, t), prng(63), { k: 1 }) +
          lifeThread(chest(ADJ), eyes(c, t), prng(64), { k: 1 }) +
          lifeThread(chest(ADJ2), eyes(c, t), prng(65), { k: 1 }),
      }),
    ],
    captions: [
      "cast: the hand smoke and a thin gaze already on the target · the cast time",
      "the maw: the gaze widens into a jagged violet-black cone 44 u across at its mouth round the target, nine teeth on its rim · 150 ms. The biggest of the slice",
      "the take: the maw dims and every hit sends its thread back to the eyes at once · 300 ms",
      "arrival: three threads at the eyes, one pulse. A larger Vampiric Gaze: the maw is what sets it apart",
    ],
  });
}

// 7 Shadow Strike ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Shadow Strike",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 701, air: castSmoke(c, t, prng(71)) }),
      scene({ casterAt: c, foes: [t], seed: 702, air: slash(t, c, prng(72), 0.45) }),
      scene({ casterAt: c, foes: [t], seed: 703, air: slash(t, c, prng(72), 1) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 704,
        air: darkSmoke(feet(t), 2, feet(t)[1] + u(4), prng(73), 1, false, 0.6),
      }),
    ],
    captions: [
      "cast: the hand smoke · the cast time",
      "the cut: a blade-shaped smoke crescent starts across the body from the upper far side · 60 ms",
      "impact: the full slash, 3.2 u of smoke on a 6 u deep shadow, its upper edge lit, smoke curling down off its lower end · 150 ms. One look: the steal is not read, so no thread",
      "aftermath: the smoke pools under the body and fades · 400 ms",
    ],
  });
}

// 8 Lifebane Strike ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Lifebane Strike",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 801, air: castSmoke(c, t, prng(81)) }),
      scene({ casterAt: c, foes: [t], seed: 802, air: stake(t, prng(82), 0) }),
      scene({ casterAt: c, foes: [t], seed: 803, air: stake(t, prng(82), 1) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 804,
        air:
          darkSmoke(chest(t), 2, feet(t)[1] + u(4), prng(83), 1, false, 0.6) +
          disc(t[0] + u(3), t[1] + u(2), u(2), DARK.green, 0.5),
      }),
    ],
    captions: [
      "cast: the hand smoke · the cast time",
      "the stake: a 7 u wide spike of smoke stands over the head · 60 ms",
      "impact: it is driven down into the body, green-tinged smoke (#8fae4f) at its base · 150 ms. A vertical stab, not Shadow Strike's slash",
      "aftermath: the smoke pools and a last green fleck fades · 400 ms",
    ],
  });
}

// 9 Blood of the Aggressor ---------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Blood of the Aggressor",
    beats: [
      scene({ casterAt: c, foes: [t], seed: 901, air: castSmoke(c, t, prng(91)) }),
      scene({ casterAt: c, foes: [t], seed: 902, air: dropSpray(chest(t), 7, 12, prng(92)) }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 903,
        air: dropSpray(chest(t), 7, 16, prng(92), 0.6) + steal(t, c, prng(93), 0.6),
      }),
      scene({ casterAt: c, foes: [t], seed: 904, air: steal(t, c, prng(93), 1) }),
    ],
    captions: [
      "cast: the hand smoke · the cast time",
      "the burst: seven droplets burst off the target first, falling, as if drained mid-swing · 100 ms",
      "the take: the thread runs back while the droplets fall · 300 ms. The Weakness is the condition's own look",
      "arrival: the pulse at the hand · 150 ms",
    ],
  });
}

// 10 Dark Pact ---------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  rows.push({
    name: "Dark Pact",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1001,
        air: castSmoke(c, t, prng(1)) + sacrifice(hand(c, t), 3, prng(2), 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1002,
        air:
          lifeThread(hand(c, t), chest(t), prng(3), { k: 0.55 }) +
          sacrifice(hand(c, t), 3, prng(2)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1003,
        air:
          lifeThread(hand(c, t), chest(t), prng(3), { k: 1 }).replaceAll(DARK.pulse, DARK.smoke) +
          burst(chest(t), 11, prng(4)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1004,
        air:
          burst(chest(t), 13, prng(4), 0.4) +
          darkSmoke(chest(t), 2, feet(t)[1] + u(4), prng(5), 0.8, false, 0.7),
      }),
    ],
    captions: [
      "cast: the hand smoke, and the sacrifice: three maroon droplets fall from the caster's own hand · the cast time",
      "the pact: a thin thread leaves the caster's hand first, toward the foe: the reverse of a steal",
      "impact: it strikes as an 11 u violet-black burst on the chest; no pulse at the caster · 150 ms",
      "aftermath: the burst fades, smoke pools under the body · 400 ms",
    ],
  });
}

// 11 Touch of Agony ----------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  rows.push({
    name: "Touch of Agony",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1101,
        air: castSmoke(c, t, prng(6)) + sacrifice(hand(c, t), 2, prng(7), 0.5),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1102,
        air: darkPalm(t, 1) + sacrifice(hand(c, t), 3, prng(7)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1103,
        air: darkPalm(t, 0.7) + cracks(t, DARK.pulse, 6, prng(8), 1),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1104,
        air: cracks(t, DARK.pulse, 6, prng(8), 1, 0.45),
      }),
    ],
    captions: [
      "cast: a touch skill; the hand smoke and the first droplet of the sacrifice · the cast time",
      "the touch: a dark palm flash on the chest, 5 u of smoke with a pale violet heart; droplets fall from the caster's hand · 80 ms",
      "impact: six violet cracks spread from the chest over the body · 200 ms",
      "aftermath: the cracks alone, fading · 400 ms. No thread: nothing is taken",
    ],
  });
}

// 12 Wallow's Bite -----------------------------------------------------------------
{
  const c = CASTER,
    t = NEAR;
  const t2 = /** @type {Pt} */ ([200, 118]);
  rows.push({
    name: "Wallow's Bite",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        seed: 1201,
        air: castSmoke(c, t, prng(9)) + sacrifice(hand(c, t), 2, prng(10), 0.5),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1202,
        air: darkPalm(t, 1).replaceAll(DARK.pulse, DARK.green) + sacrifice(hand(c, t), 3, prng(10)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        seed: 1203,
        air:
          darkPalm(t, 0.7).replaceAll(DARK.pulse, DARK.green) +
          cracks(t, DARK.green, 6, prng(8), 1),
      }),
      scene({
        casterAt: c,
        foes: [t, t2],
        seed: 1204,
        air: cracks(t, DARK.green, 6, prng(8), 1) + cracks(t2, DARK.pulse, 6, prng(8), 1),
      }),
    ],
    captions: [
      "cast: the same as Touch of Agony",
      "the touch: the same palm flash with a green heart",
      "impact: Touch of Agony's code with the cracks green-tinged (#8fae4f on the deep shadow), Wallow's poison · 200 ms",
      "side by side: Wallow's Bite (left) and Touch of Agony (right). Green on the left, violet on the right; the same shape, two skills",
    ],
  });
}

// ---- floor rows --------------------------------------------------------------------

/** The kit on one floor: a thread, smoke, a slash, a stake, cracks, a swarm. @param {Rnd} rnd @param {boolean} rimmed */
const kitOn = (rnd, rimmed) => {
  const foes = /** @type {Pt[]} */ ([
    [55, 70],
    [125, 70],
    [195, 70],
    [125, 165],
  ]);
  const h = /** @type {Pt} */ ([30, 140]);
  return scene({
    casterAt: [-40, -40],
    foes,
    seed: 1,
    air:
      lifeThread(chest(foes[0]), h, rnd, { rimmed }) +
      slash(foes[1], [60, 140], rnd, 1, rimmed) +
      stake(foes[2], rnd, 1) +
      cracks(foes[3], DARK.pulse, 6, rnd) +
      darkSmoke(chest(foes[3]), 3, feet(foes[3])[1] + u(4), rnd, 1, rimmed) +
      swarm([230, 200], [160, 120], 4, 0.5, rnd) +
      smokePool([205, 160], 10, 0.8, rimmed) +
      dropSpray([205, 150], 5, 8, rnd),
  });
};

/** A 4v4 at game zoom (1 px per unit): two blood necromancers draining. @param {Rnd} rnd */
const crowd = (rnd) => {
  const Z = 1 / S;
  const n1 = /** @type {Pt} */ ([90, 220]),
    n2 = /** @type {Pt} */ ([160, 200]);
  const foes = /** @type {Pt[]} */ ([
    [260, 150],
    [300, 230],
    [330, 180],
    [280, 300],
  ]);
  const inner = scene({
    casterAt: n1,
    allies: [[60, 170], [120, 275], n2],
    foes,
    seed: 9,
    air:
      maw(eyes(n1, foes[0]), chest(foes[0]), 44, rnd, 0.6) +
      lifeThread(chest(foes[0]), eyes(n1, foes[0]), rnd) +
      lifeThread(chest(foes[2]), eyes(n1, foes[0]), rnd) +
      lifeThread(chest(foes[1]), hand(n2, foes[1]), rnd) +
      slash(foes[3], n2, rnd) +
      swarm(n2, foes[3], 3, 0.6, rnd),
  });
  return `<g transform="translate(${f(PW / 2 - 200 * Z)} ${f(PH / 2 - 225 * Z)}) scale(${f(Z)})">${inner}</g>`;
};

// ---- the board ---------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the kit", "the reach", "the take / impact", "arrival / aftermath"];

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
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

extraRow(
  rows.length,
  "Dark floors: violet-black on Training Ground grass and the hall flagstone, without and with the lit rim",
  [
    [
      kitOn(prng(2001), false),
      "Training Ground grass #353926, no rim: the smoke and the pools are the floor's own value; the thread holds only by its droplets, the slash by its deep core",
      TRAIN,
    ],
    [
      kitOn(prng(2001), true),
      "the same with the lit violet rim #8d74a8 (the #5289 rule) on the thread, the slash, the curls and the pools: all of it reads, and it is still smoke",
      TRAIN,
    ],
    [
      kitOn(prng(2001), true),
      "the hall flagstone #3a3834, rimmed: the warmer grey makes the violet cooler; nothing is lost",
      HALL,
    ],
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET, ADJ, ADJ2],
        seed: 5,
        air:
          maw(eyes(CASTER, TARGET), chest(TARGET), 44, prng(2002), 0.5) +
          lifeThread(chest(TARGET), eyes(CASTER, TARGET), prng(2003), { rimmed: true }) +
          lifeThread(chest(ADJ), eyes(CASTER, TARGET), prng(2004), { rimmed: true }) +
          slash(ADJ2, CASTER, prng(2005), 1, true),
      }),
      "overlap on the grass: Ravenous Gaze's threads over a Shadow Strike; each thread is its own (seeded), nothing shared. Threads cross bodies; nothing covers bars or names",
      TRAIN,
    ],
  ],
);

extraRow(
  rows.length + 1,
  "Pale floors: the coast's wet sand and the heavenly ground; the no-caster case",
  [
    [
      kitOn(prng(2006), false),
      "wet sand #878472, no rim: dark on pale is this family's easy case; the rim is not drawn here and would only grey the smoke",
      WET_SAND,
    ],
    [
      kitOn(prng(2006), false),
      "the heavenly ground #e8dfc8: the same; the droplets are the smallest thing and still read by their deep shadow half",
      HEAVENLY,
    ],
    [
      scene({
        casterAt: null,
        foes: [TARGET],
        seed: 6,
        air:
          clawHand(TARGET, [40, 140], 1) +
          darkSmoke(chest(TARGET), 2, feet(TARGET)[1] + u(3), prng(2007), 0.6),
      }),
      "no caster (the caster is gone): Vampiric Touch draws the hand and its smoke from the west, a fixed side: the frame keeps no memory; no thread",
      STUDY,
    ],
    [
      scene({
        casterAt: null,
        foes: [TARGET, ADJ, ADJ2],
        seed: 7,
        air: maw([40, 100], chest(TARGET), 44, prng(2008)),
      }),
      "no caster: Ravenous Gaze opens the maw on the target from the west, the same fixed side, and no threads",
      STUDY,
    ],
  ],
);

extraRow(
  rows.length + 2,
  "Reads apart: maroon beside foe red, one hit and three, reduced motion, a 4v4 at game zoom",
  [
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET],
        allies: [[62, 70]],
        seed: 8,
        air:
          steal(TARGET, CASTER, prng(2009)) +
          dropSpray(chest(TARGET), 5, 12, prng(2010)) +
          drips(neckOf(TARGET), 2, prng(2011), 8),
      }),
      "every drop of blood on the board next to the 2 u foe ring: dark wine on a bright coral, 1.4 u discs against a 28 u ring. No red pool, flash or area anywhere",
      STUDY,
    ],
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET, ADJ, ADJ2],
        seed: 9,
        air:
          steal(TARGET, CASTER, prng(2012)) +
          steal(ADJ, CASTER, prng(2013)) +
          steal(ADJ2, CASTER, prng(2014)),
      }),
      "three hits, three threads to one hand, one pulse each: Vampiric Swarm's arrival. Each wave and droplet run is seeded by the hit",
      STUDY,
    ],
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET],
        seed: 10,
        air:
          line([chest(TARGET), hand(CASTER, TARGET)], DARK.deep, u(4.3), 0.45) +
          line([chest(TARGET), hand(CASTER, TARGET)], DARK.smoke, u(2.4), 0.9) +
          staticDrops(chest(TARGET), hand(CASTER, TARGET)) +
          darkPulse(hand(CASTER, TARGET), 5),
      }),
      "reduced motion: a steal as a still frame: a straight static thread with its droplets standing, the pulse at full size, no curling smoke, no flitting swarm",
      STUDY,
    ],
    [
      crowd(prng(2015)),
      "a 4v4 at game zoom (1 px/unit): Ravenous Gaze on three, a Vampiric Gaze, a Shadow Strike and a swarm, all at once",
      TRAIN,
    ],
  ],
);

/** The neck of a body for the comparison panel. @param {Pt} b */
function neckOf(b) {
  return /** @type {Pt} */ ([b[0] - u(3), b[1] - u(11)]);
}

/** Droplets standing on a straight line, the reduced-motion thread. @param {Pt} a @param {Pt} b */
function staticDrops(a, b) {
  let s = "";
  for (let i = 0; i < 7; i++) s += droplet(along(a, b, (i + 0.5) / 7), 1.3, dir(a, b), 0);
  return s;
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5332 Dark (Necromancer Blood Magic) life-steal and strikes: signature study, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  text(LEFT, 38, "things are drawn out of the victim toward the caster, smoke curls down", 13) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "smoke #4a3660 · deep #1e1626 · rim #8d74a8 (on the dark floors, the #5289 rule) · maroon #6e1a2c / #3d0e18 / #a04458 (droplets 1 to 1.5 u, drips, threads: never a pool, a flash or an area)",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "green #8fae4f / #4d6b2a (Lifebane's and Wallow's tint) · pulse #b9a0d8 (the beat at the hand, a crack line) · FOE_COLOUR #ff7b72 is drawn for comparison only",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u · thread 2.4 u, touch thread 4 u, maw 44 u · no blue, no shake · nothing rises",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-blood-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
