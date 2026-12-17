// Earth Magic enchantments: the signature study for #5327 (slice 13 of
// #5273, the last Earth slice). Nine enchantments on the onBody hook (plus
// Stone Sheath's impact), four beats each: the cast as the material forms,
// the still at 5 s, a later moment (moving, renewed, a block, a cast) and
// the end beat, which is also where reduced motion is described. Then the
// engineering rows: the stack the card asks for (Obsidian Flesh, Magnetic
// Aura and Stone Striker on one body) and the four "tougher" materials
// side by side, a sand-floor row (dark granite edges on sandstone and wet
// sand), a dark-floor row (the lit rim on dust and haze, #5289) and a row
// of neighbours: Magnetic Aura against Magnetic Surge's chest loop (#5310),
// Iron Mist against Armor of Mist's water mist (#5305), the nine stills
// under reduced motion, an 8v8 with six of them up.
//
// Everything is flat fills, polylines and stepped alpha discs, as the
// renderer's SignaturePainter paints them: no gradients, no blur, no
// filters. The marks are earth-status-vocab.mjs, on the Earth vocabulary
// (earth-study-vocab.mjs), so the renderer's earth-statuses.ts reuses
// earth-strikes.ts the same way.
//
// Bodies are r 14 u at 1.4 px per unit (the water statuses board's scale,
// #5305), with the renderer's bands drawn in: the enchantment ring at
// r+2.5..r+4, the health bar at r+8..r+12, the hex halo floor at r+13, the
// cast bar at r+15..r+19. Every mark stays under r+6. The caster is blue,
// allies blue, foes red; those rings are the only red and blue.
//
// Run: node scripts/assets/5273-earth-statuses-study.mjs
import { earthStatusVocab } from "./earth-status-vocab.mjs";
import { C, body, f, line, panel, prng, render, text } from "./skill-signature-study-lib.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = earthStatusVocab(S);
const {
  u,
  BODY,
  TAU,
  EARTH,
  TONE,
  TRAIN,
  HALL,
  SANDSTONE,
  WET_SAND,
  R,
  at,
  over,
  grit,
  earthPlates,
  earthPlatesEnd,
  obsidianGlaze,
  kineticShell,
  filingLoops,
  sliverRidge,
  ironHaze,
  sheathPlates,
  sheathBurst,
  stoneSkin,
  dustHands,
  filingsOrbit,
  stoneChunks,
  dustPuff,
  chipSpray,
  feet,
  hand,
} = K;
const WATER = waterVocab(S);

const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * `elite` adds #5274's gold edge glow at r+5, which the renderer draws for
 * an elite status's first second.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** A mark placed on an actor: its under and over strings merged in. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

/** An enchanted friendly body at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const ench = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, enchanted: true }, ...marks);

/** The study's "moving east" guide: a short line at the feet (not drawn in game). @param {Pt} b */
const eastGuide = (b) =>
  line(
    [
      [b[0] + R + u(8), b[1] + R],
      [b[0] + R + u(18), b[1] + R],
    ],
    C.inkDim,
    1,
    0.6,
  );

/** The cast hand's dust: the Earth cast moment (#5310). @param {Pt} h @param {Rnd} rnd */
const castDust = (h, rnd, rimmed = false) =>
  dustPuff(h, u(5), 0.8, rnd, rimmed, 0.4) + grit(h, 6, u(5), rnd, 0.9);

// ---- the rows -------------------------------------------------------------------

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const SELF = /** @type {Pt} */ ([125, 122]);
const SELF_L = /** @type {Pt} */ ([78, 122]);
const SELF_R = /** @type {Pt} */ ([172, 122]);

/** @type {Row[]} */
const rows = [];

// 1 Armor of Earth --------------------------------------------------------------------
{
  const h = hand(SELF, [SELF[0], SELF[1] - 40]);
  rows.push({
    name: "Armor of Earth",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, earthPlates(SELF, prng(11), { k: 0.55 })), cast: 0.9 })],
        air: castDust(h, prng(12)),
      }),
      scene({ actors: [ench(SELF, earthPlates(SELF, prng(13)))] }),
      scene({
        actors: [ench(SELF, earthPlates(SELF, prng(14), { moving: 1 }))],
        air: eastGuide(SELF),
      }),
      scene({ actors: [ench(SELF, earthPlatesEnd(SELF, prng(15), 0.55))] }),
    ],
    captions: [
      "cast: dust at the hand; four rough ochre plates grow on the shoulders, chest and nape over 400 ms, grit on the body · enchantment ring",
      "on body: the plates, crusted and lumpy, dark-edged, a facet each; the material is earth, not stone, so no grey; nothing above r+6",
      "moving east: grit trickles from under every plate and a low puff drags behind the feet; the slowness, read without a number",
      "the end (600 ms): the plates shrink and crumble, their earth drops as small chunks round the feet under a settling puff",
    ],
  });
}

// 2 Obsidian Flesh (elite) ------------------------------------------------------------
{
  rows.push({
    name: "Obsidian Flesh · elite",
    beats: [
      scene({
        actors: [
          wear({
            ...ench(SELF, obsidianGlaze(SELF, prng(21), { k: 0.5 })),
            elite: true,
            cast: 0.95,
          }),
        ],
        air: grit(feet(SELF), 8, u(10), prng(22)),
      }),
      scene({ actors: [ench(SELF, obsidianGlaze(SELF, prng(23)))] }),
      scene({
        actors: [
          ench(SELF, obsidianGlaze(SELF, prng(24), { phase: 0.45 })),
          { x: 205, y: 160, team: C.foe, cast: 0.6 },
        ],
      }),
      scene({ actors: [ench(SELF, obsidianGlaze(SELF, prng(25), { cracked: 0.6 }))] }),
    ],
    captions: [
      "cast: the glaze climbs from the feet (alpha), glass shards stand up at the shins; #5274's gold edge and camera punch belong to the elite moment",
      "on body: the whole body black glass, 0.92 r, three dim facets, a dark rim; one sharp white edge glint (the family's only white) at the north-west",
      "later: the glint has slid round (one turn per 4 s); a foe casting at it is wasted, so this is the strongest look of the nine, and the only black body",
      "the end (600 ms): the glint goes out, pale cracks run from the centre and the glaze flakes off as glass; no dust: glass, not earth",
    ],
  });
}

// 3 Kinetic Armor ---------------------------------------------------------------------
{
  rows.push({
    name: "Kinetic Armor",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, kineticShell(SELF, prng(31), { k: 0.7 })), cast: 0.9 })],
        air: grit(SELF, 8, R * 1.2, prng(32)),
      }),
      scene({ actors: [ench(SELF, kineticShell(SELF, prng(33)))] }),
      scene({
        actors: [
          wear({ ...ench(SELF, kineticShell(SELF, prng(34), { pulse: 0.35 })), cast: 1 }),
          { x: 205, y: 160, team: C.foe },
        ],
        air: castDust(hand(SELF, [205, 160]), prng(35)),
      }),
      scene({ actors: [ench(SELF, kineticShell(SELF, prng(36), { a: 0.35 }))] }),
    ],
    captions: [
      "cast: the shell grows from 0.63 r to 0.9 r over 300 ms as grit gathers in from 1.2 r",
      "on body: a faint ochre force shell at 0.9 r, inside the team ring, a 1.8 u stroke over a 0.2 fill, seven grit specks on its surface; the quietest of the nine",
      "renewed: a spell just cast (bar full) restarts it; a brighter ring swells r+1 to r+5.5 and fades in 300 ms, the only pulse on this board",
      "the end: the shell fades out over 600 ms, nothing drops; reduced motion: the shell without specks drifting and with no renewal pulse",
    ],
  });
}

// 4 Magnetic Aura ---------------------------------------------------------------------
{
  rows.push({
    name: "Magnetic Aura",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, filingLoops(SELF, prng(41), { a: 0.7 })), cast: 0.9 })],
        air: grit(SELF, 6, R * 1.3, prng(42)),
      }),
      scene({ actors: [ench(SELF, filingLoops(SELF, prng(43)))] }),
      scene({
        actors: [
          ench(SELF_L, filingLoops(SELF_L, prng(44), { k: 0.3 })),
          ench(SELF_R, filingLoops(SELF_R, prng(45), { k: 0.3 })),
        ],
      }),
      scene({ actors: [ench(SELF, filingLoops(SELF, prng(46), { dropped: 0.75 }))] }),
    ],
    captions: [
      "cast: the two loops appear at the waist, faint, and the filings snap onto them; the cast dust is the hand's",
      "on body: iron filings in two crossing loops at the waist, 32 u across, tilted ±18°, each a faint lit line with a dark sheen and six filings",
      "later: the filings have gone a third of a lap (one lap per 3 s); the Overcast party copy on the ally is the same status, the same look",
      "the end (600 ms): the loops fade and the filings drop to the feet, landing flat in a small puff; a block spends it the same way",
    ],
  });
}

// 5 Sliver Armor ----------------------------------------------------------------------
{
  rows.push({
    name: "Sliver Armor",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, sliverRidge(SELF, prng(51), { k: 0.5 })), cast: 0.9 })],
      }),
      scene({ actors: [ench(SELF, sliverRidge(SELF, prng(53)))] }),
      scene({
        actors: [
          ench(SELF_L, sliverRidge(SELF_L, prng(54), { quiver: 1 })),
          { x: 180, y: 150, team: C.foe, health: 0.55 },
        ],
        air:
          stoneChunks([180, 150], 4, u(9), prng(55), 0.7) +
          chipSpray([180, 150], 6, u(14), prng(56)),
      }),
      scene({ actors: [ench(SELF, sliverRidge(SELF, prng(57), { a: 0.35, k: 0.6 }))] }),
    ],
    captions: [
      "cast: the slivers push out of the shoulders over 400 ms, chips flying; no dust (stone, not earth)",
      "on body: nine sharp granite slivers on the shoulders and back (the north half of the rim), 5 to 8 u, dark-edged, a facet each, two short at the sides",
      "later: the ridge quivers (a 5° lean, 6 Hz); a foe who targeted the wearer is struck: #5310's stone chunks land on it",
      "the end: the slivers sink back and fade over 600 ms; reduced motion: the ridge stands still",
    ],
  });
}

// 6 Iron Mist -------------------------------------------------------------------------
{
  rows.push({
    name: "Iron Mist",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, ironHaze(SELF, prng(61), { k: 0.5 })), cast: 0.9 })],
      }),
      scene({ actors: [ench(SELF, ironHaze(SELF, prng(63)))] }),
      scene({
        actors: [ench(SELF, ironHaze(SELF, prng(64), { moving: 1 }))],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [ench(SELF, ironHaze(SELF, prng(65), { a: 0.3 }))],
        ground: grit(feet(SELF), 10, u(12), prng(66), 0.7),
      }),
    ],
    captions: [
      "cast: the haze gathers from the feet up to the waist over 400 ms",
      "on body: a low grey iron-dust haze on the legs and lower torso, fourteen heavy discs to 1.1 r at the feet, grainy, with eight metallic flecks",
      "moving east: the haze drags a little behind; it stays low, it never reaches the shoulders, so the bar and name are never near it",
      "the end: the haze thins and settles as iron specks round the feet over 600 ms; reduced motion: the still haze, flecks not glinting",
    ],
  });
}

// 7 Stone Sheath ----------------------------------------------------------------------
{
  const ALLY = /** @type {Pt} */ ([150, 112]);
  const CS = /** @type {Pt} */ ([62, 150]);
  rows.push({
    name: "Stone Sheath",
    beats: [
      scene({
        actors: [
          wear({ ...ench(CS, sheathPlates(CS, prng(71), { k: 0.6 })), cast: 1 }),
          ench(ALLY, sheathPlates(ALLY, prng(72), { k: 0.6 })),
          { x: 100, y: 190, team: C.foe, health: 0.6 },
          { x: 205, y: 80, team: C.foe, health: 0.6 },
        ],
        air: sheathBurst(CS, prng(73), 0.4) + sheathBurst(ALLY, prng(74), 0.4),
      }),
      scene({
        actors: [
          ench(SELF_L, sheathPlates(SELF_L, prng(75))),
          ench(SELF_R, sheathPlates(SELF_R, prng(76))),
        ],
      }),
      scene({
        actors: [ench(SELF, sheathPlates(SELF, prng(77)))],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [ench(SELF, sheathPlates(SELF, prng(78), { a: 0.4, k: 0.8 }))],
        ground:
          stoneChunks(feet(SELF), 4, u(10), prng(79), 1) +
          dustPuff(feet(SELF), u(6), 0.6, prng(80), false, 0.7),
      }),
    ],
    captions: [
      "impact: stone shards burst from two centres, the caster and the ally (as Mirror of Ice, #5299), and strike the foes near each; Weakness is theirs",
      "on body: thin smooth granite plates along the forearms (east and west rim) and the shins (south rim), one pale line each; both wearers alike",
      "moving: the plates do not move, trail or shed; smooth is the material, against Armor of Earth's rough lumps",
      "the end: the plates slide off and drop as four chunks in a small puff, 600 ms; if the ally is not among the hits the caster burst alone is drawn",
    ],
  });
}

// 8 Stoneflesh Aura -------------------------------------------------------------------
{
  rows.push({
    name: "Stoneflesh Aura",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, stoneSkin(SELF, prng(81), { k: 0.55 })), cast: 0.9 })],
      }),
      scene({ actors: [ench(SELF, stoneSkin(SELF, prng(83)))] }),
      scene({
        actors: [ench(SELF, stoneSkin(SELF, prng(84))), { x: 190, y: 150, team: C.foe }],
        air: chipSpray(at(SELF, TAU * 0.08, 0.9), 7, u(9), prng(85), 0.9),
      }),
      scene({ actors: [ench(SELF, stoneSkin(SELF, prng(86), { flaking: 0.6 }))] }),
    ],
    captions: [
      "cast: the stone spreads from the centre to 0.9 r over 400 ms",
      "on body: the skin turned to matte grey-ochre stone, a stippled disc with five fine cracks; a texture, not plates, and no highlight at all",
      "later: a foe's hit chips it (chips, no crit): the skin itself does not change for the whole 5 to 30 s",
      "the end (600 ms): the stone lifts off in thin flakes that fall round the feet in dust; reduced motion: the same skin, no flakes",
    ],
  });
}

// 9 Stone Striker ---------------------------------------------------------------------
{
  rows.push({
    name: "Stone Striker",
    beats: [
      scene({
        actors: [wear({ ...ench(SELF, dustHands(SELF, prng(91), { k: 0.6 })), cast: 0.9 })],
      }),
      scene({ actors: [ench(SELF, dustHands(SELF, prng(93)))] }),
      scene({
        actors: [
          ench(SELF_L, dustHands(SELF_L, prng(94), { phase: 0.4 })),
          { x: 185, y: 122, team: C.foe, health: 0.7 },
        ],
        air: grit([SELF_L[0] + R * 1.6, SELF_L[1]], 8, u(8), prng(95), 0.9),
      }),
      scene({
        actors: [ench(SELF, dustHands(SELF, prng(96), { a: 0.3 }))],
        air: grit(SELF, 10, R * 1.5, prng(97), 0.6),
      }),
    ],
    captions: [
      "cast: the swirls gather round both hands over 300 ms",
      "on body: small ochre dust swirls round both hands (the east and west rim), three arcs each, two low discs and grit drifting off; the hands, not the body",
      "attacking: the swirls turn (one turn per 2 s) and grit flies off toward the foe; the damage type itself is not drawn",
      "the end: the swirls loosen and the dust drifts off over 600 ms; reduced motion: the arcs still, no grit drifting",
    ],
  });
}

// ---- the engineering rows ---------------------------------------------------------

/** Three enchanted bodies side by side wearing `marks`. @param {Array<(b: Pt, rnd: Rnd) => Mark>} marks */
const three = (/** @type {number} */ seed, marks, Z = S) => {
  const spots = /** @type {Pt[]} */ ([
    [48, 126],
    [125, 126],
    [202, 126],
  ]);
  return scene({
    Z,
    actors: spots.map((b, i) => ench(b, (marks[i] ?? (() => over("")))(b, prng(seed + i)))),
  });
};

/** The nine marks by name, as a body would wear them in their still. @type {Record<string, (b: Pt, rnd: Rnd, rimmed?: boolean) => Mark>} */
const STILLS = {
  "Armor of Earth": (b, rnd) => earthPlates(b, rnd),
  "Obsidian Flesh": (b, rnd) => obsidianGlaze(b, rnd),
  "Kinetic Armor": (b, rnd) => kineticShell(b, rnd),
  "Magnetic Aura": (b, rnd) => filingLoops(b, rnd),
  "Sliver Armor": (b, rnd) => sliverRidge(b, rnd),
  "Iron Mist": (b, rnd, rimmed) => ironHaze(b, rnd, { rimmed }),
  "Stone Sheath": (b, rnd) => sheathPlates(b, rnd),
  "Stoneflesh Aura": (b, rnd) => stoneSkin(b, rnd),
  "Stone Striker": (b, rnd, rimmed) => dustHands(b, rnd, { rimmed }),
};
const NAMES = Object.keys(STILLS);
const stillsOf = (/** @type {string[]} */ names, rimmed = false) =>
  names.map(
    (n) => (/** @type {Pt} */ b, /** @type {Rnd} */ rnd) =>
      (STILLS[n] ?? (() => over("")))(b, rnd, rimmed),
  );

/** The card's stack: Obsidian Flesh, Magnetic Aura and Stone Striker on one body. @param {Pt} b */
const theStack = (b, /** @type {number} */ seed, moving = 0, rimmed = false) =>
  ench(
    b,
    obsidianGlaze(b, prng(seed), { phase: 0.2 }),
    filingLoops(b, prng(seed + 1), { k: 0.15 }),
    dustHands(b, prng(seed + 2), { phase: 0.3, rimmed }),
    ...(moving ? [earthPlates(b, prng(seed + 3), { a: 0, moving, rimmed })] : []),
  );

/** A 2.4x close-up of the stack, the renderer's bands in. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({ Z: 2.4, actors: [theStack(b, 1201)] });
};

/** Sixteen bodies in a skirmish with six of the nine up. */
const crowd = (/** @type {number} */ seed, Z = 0.75, rimmed = false) => {
  const rnd = prng(seed);
  const actors = /** @type {Actor[]} */ ([]);
  const wearBy = /** @type {Array<string | null>} */ ([
    "Obsidian Flesh",
    "Armor of Earth",
    null,
    "Iron Mist",
    "Magnetic Aura",
    null,
    "Stone Striker",
    "Stoneflesh Aura",
  ]);
  for (let t = 0; t < 2; t++) {
    for (let i = 0; i < 8; i++) {
      const b = /** @type {Pt} */ ([
        30 + (t ? 125 : 0) + (i % 4) * 28 + rnd() * 8,
        70 + Math.floor(i / 4) * 60 + rnd() * 20,
      ]);
      const n = t ? null : wearBy[i];
      if (n) actors.push(ench(b, (STILLS[n] ?? (() => over("")))(b, prng(seed + i), rimmed)));
      else actors.push({ x: b[0], y: b[1], team: t ? C.foe : C.friend, health: 0.5 + rnd() * 0.5 });
    }
  }
  return scene({ Z, actors });
};

/** Armor of Mist's white water mist shell, as #5305 drew it, for the Iron Mist comparison. @param {Pt} b */
const waterMistShell = (b, /** @type {Rnd} */ rnd) => {
  let s = "";
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * TAU + rnd() * 0.2;
    const p = at(b, ang, 0.86 + rnd() * 0.12);
    s += WATER.mist(p, u(2.4 + rnd() * 1.2), 0.5, rnd);
  }
  return over(s);
};

/** @type {Array<[string, Array<[string, string, Floor | undefined]>]>} */
const extras = [
  [
    `${String(rows.length + 1)}. Stacks: the card's three on one body, and the four "tougher" materials side by side`,
    [
      [
        scene({ actors: [theStack(SELF, 1101), { x: 205, y: 165, team: C.foe }] }),
        "the stack at 1.4: Obsidian Flesh's black glaze and glint, Magnetic Aura's loops at the waist, Stone Striker's dust at the hands; three heights, three materials",
        undefined,
      ],
      [
        stackClose(),
        "the stack at 2.4x: glint at 0.8 r, loops to 1.15 r at the waist, dust at 1.0 r by the hands; the ring at r+3, the bar at r+8 stay clear",
        undefined,
      ],
      [
        three(1104, stillsOf(["Armor of Earth", "Obsidian Flesh", "Kinetic Armor"])),
        "rough ochre earth plates · black glass with one white glint · a faint ochre shell with grit on it: three armours, three materials",
        undefined,
      ],
      [
        three(1107, stillsOf(["Iron Mist", "Stoneflesh Aura", "Sliver Armor"])),
        "grey iron haze low on the legs · matte stone skin with cracks · granite slivers standing off the shoulders: height tells them apart too",
        undefined,
      ],
    ],
  ],
  [
    `${String(rows.length + 2)}. Sand floors: Elonian sandstone #5e5441 and wet sand #878472, the dark granite edge on every stone`,
    [
      [
        three(1201, stillsOf(["Armor of Earth", "Stone Sheath", "Sliver Armor"])),
        "sandstone: the plates and slivers keep their dark edge, so earth and granite stay off the ochre floor; the shell's ochre sits at 0.9 r, inside the team ring",
        SANDSTONE,
      ],
      [
        three(1204, stillsOf(["Kinetic Armor", "Stoneflesh Aura", "Stone Striker"])),
        "sandstone: Kinetic's shell sits on the dark body, not the floor; Stoneflesh's skin is on the body; Striker's dust gets its ochre core over the ochre",
        SANDSTONE,
      ],
      [
        three(1207, stillsOf(["Obsidian Flesh", "Magnetic Aura", "Iron Mist"])),
        "wet sand #878472: the dark materials are at home here: black glass, iron filings, grey haze; the lit filing edges keep the loops from being lines",
        WET_SAND,
      ],
      [
        scene({
          actors: [
            theStack(SELF_L, 1210, 1),
            ench(SELF_R, earthPlates(SELF_R, prng(1215), { moving: 1 })),
          ],
          air: eastGuide(SELF_R),
        }),
        "wet sand, moving east: the stack and Armor of Earth's trickle; dust on sand is the family's hardest read, carried by the ochre core and the grit",
        WET_SAND,
      ],
    ],
  ],
  [
    `${String(rows.length + 3)}. Dark floors: Training Ground grass #353926 and the hall flagstone #3a3834, the lit rim on dust and haze (#5289)`,
    [
      [
        scene({
          actors: [
            ench(SELF_L, earthPlates(SELF_L, prng(1301), { moving: 1, rimmed: true })),
            ench(SELF_R, ironHaze(SELF_R, prng(1302), { rimmed: true })),
          ],
          air: eastGuide(SELF_L),
        }),
        "grass, rimmed: Armor of Earth's trailing puff and Iron Mist's haze discs each take the pale rim; the haze stays grey, the rim is what finds it",
        TRAIN,
      ],
      [
        scene({
          actors: [
            ench(SELF_L, earthPlates(SELF_L, prng(1301), { moving: 1 })),
            ench(SELF_R, ironHaze(SELF_R, prng(1302))),
          ],
          air: eastGuide(SELF_L),
        }),
        "grass, without the rim, for comparison: the haze sinks into the floor at its edges and the puff is a smudge",
        TRAIN,
      ],
      [
        three(1307, stillsOf(["Obsidian Flesh", "Magnetic Aura", "Stoneflesh Aura"], true)),
        "flagstone: black glass on a dark body on a dark floor is carried by the glint and the glass rim; the filings by their lit edges; the skin by its cracks",
        HALL,
      ],
      [
        scene({ Z: 2.4, actors: [theStack([125, 128], 1310, 0, true)] }),
        "flagstone, the stack at 2.4x with the rim on Striker's dust: nothing of the three crosses r+6, so the bar and name stay clear of all of it",
        HALL,
      ],
    ],
  ],
  [
    `${String(rows.length + 4)}. Neighbours: Magnetic Surge (#5310), Armor of Mist (#5305), reduced motion, and an 8v8 at 0.75`,
    [
      [
        scene({
          actors: [
            ench(SELF_L, filingLoops(SELF_L, prng(1401))),
            ench(SELF_R, over(filingsOrbit(SELF_R, prng(1402), 0.2))),
          ],
        }),
        "Magnetic Aura (left) against Magnetic Surge's chest loop (right): two loops at the waist, 32 u, against one at the chest, 20 u",
        undefined,
      ],
      [
        scene({
          actors: [
            ench(SELF_L, ironHaze(SELF_L, prng(1404))),
            ench(SELF_R, waterMistShell(SELF_R, prng(1405))),
          ],
        }),
        "Iron Mist (left) against Armor of Mist's white mist shell (right): grey, grainy and low on the legs against white, soft and all round",
        undefined,
      ],
      [
        (() => {
          const rnd = prng(1407);
          const actors = NAMES.map((n, i) => {
            const b = /** @type {Pt} */ ([48 + (i % 3) * 77, 60 + Math.floor(i / 3) * 70]);
            return ench(b, (STILLS[n] ?? (() => over("")))(b, rnd));
          });
          return scene({ Z: 0.9, actors });
        })(),
        "reduced motion, the nine stills at 0.9: no glint slide, no lap, no quiver, no swirl, no pulse, no trickle; the material alone names each",
        undefined,
      ],
      [
        crowd(1410),
        "8v8 at 0.75 with six up (Obsidian, Earth, Iron Mist, Magnetic, Striker, Stoneflesh): every body still reads, the marks stay under the bars",
        undefined,
      ],
    ],
  ],
];

// ---- the board -------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
/** Footer lines, each short enough for the board's width at 10 px. */
const FOOTER = [
  `earth plates ${TONE.plate} / lit ${TONE.plateLit} / dark ${TONE.plateDark} · granite ${EARTH.granite} / facet ${EARTH.facet} / edge ${EARTH.edge} · ochre ${EARTH.ochre} · dust ${EARTH.dust} with rim ${EARTH.rim}`,
  `obsidian ${EARTH.obsidian} / glass ${EARTH.glass} / glint ${TONE.glint} (strokes only) · iron ${EARTH.iron} / lit ${EARTH.ironLit} · haze ${TONE.haze} · stone skin ${TONE.skin} / ${TONE.skinLit} · shell ${TONE.shell}`,
  "plates: shoulders 0.6 r at 0.62 / 0.88 TAU, chest 0.42 r, nape 0.3 r · loops: centre +3 u, 16 × 5.5 u, ±18° · glaze 0.92 r, glint 0.8 r",
  "shell 0.9 r, a 1.8 u stroke over a 0.2 fill, pulse r+1..r+5.5 · slivers from 0.85 r, 5..8 u · haze south half to 1.1 r · sheath plates 9 × 3.2 u arms, 7 × 3 u shins",
  "skin 0.9 r · hands 1.02 r · no red, no blue fill, no shake",
];
const H = TOP + (rows.length + extras.length) * ROW_H + 10 + FOOTER.length * 14;
const HEADS = [
  "cast / applied, first 400 ms",
  "on body: the still, 5 s in",
  "later: moving, renewed, a block, a hit",
  "the end, last 600 ms (and reduced motion)",
];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri + 1)}. ${row.name}`, 13, "#d8dde3");
  row.beats.forEach((b, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, b, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});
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
    "#5327 Earth Magic enchantments: onBody looks and their cast / end moments, at 1.4 px per unit (bodies r 14)",
    13,
    "#d8dde3",
  ) +
  text(
    LEFT,
    38,
    "one material each, nothing above r+6; the caster is blue, foes red",
    13,
    "#d8dde3",
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  FOOTER.map((l, i) => text(LEFT, H - 8 - (FOOTER.length - 1 - i) * 14, l, 10, C.inkDim)).join("") +
  `</svg>`;

const { out, bytes } = render("5273-earth-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
