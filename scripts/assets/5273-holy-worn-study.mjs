// Holy, the Healing Prayers enchantments: the signature study for Monk
// slice 3 of #5273, board B of three (A is the direct heals, C the party,
// area, signet and resurrection skills). Row 0 is what this board adds to
// the Holy family language: the lamp (a soft, white-hearted light in the
// heart-side place, against the statuses board's edged brand), the breath
// (regeneration as the settle's motes that do not stop, as many as half
// the pips), the answer beat (the lamp flares and a bloom opens on the
// wearer's own chest, against the judgement beat's ray on the offender)
// and the places a worn heal may use. Then thirteen enchantments, four
// beats each: the cast, the worn look, the beat (a tick, a trigger, a
// lift) and the end or the case that tells the skill apart. Then the kit
// on the palest floors, the darkest floors with the close-up and a 4v4 at
// game zoom, and a row that proves the lamp, the brand, the three regens,
// the three hands and the four heart-side lamps read apart.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the cast bar at r+15..r+19. Worn marks stay inside
// r+6; the answer's bloom and the breath's motes are on the body.
//
// Run: node scripts/assets/5273-holy-worn-study.mjs
// Writes docs/art/5273-holy-worn-study.png and prints its byte size.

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
import { holyWornVocab } from "./holy-worn-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyWornVocab(S);
const K2 = holyWornVocab(2.4); // the close-ups
const K19 = holyWornVocab(1.9); // the 1.9x panels
const K1 = holyWornVocab(1); // game zoom

const { u, BODY, TAU, TRAIN, HALL, SNOW, WET_SAND, HEAVENLY, TONE, R, castGlow, fallen } = K;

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
/** A hexed friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexedAlly = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {Rnd} rnd */
const monk = (b, t, rnd, k = 0.6, banked = 0) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );
/** The Monk after the cast, no glow. @param {Pt} b */
const monkIdle = (b, banked = 0) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.9 }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

/** A hit on a body: the renderer's generic strike, a white pin and a short ring. @param {Pt} b */
const hit = (b) => disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) + K.shockRing(b, 12, 0.5);

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const FOE = /** @type {Pt} */ ([212, 98]);

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

const ADJ = /** @type {Pt} */ ([178, 150]); // adjacent to the ally: 44 u, for a seed

/** A string of air art or an end beat as a Mark. @param {string} over @param {string} [under] */
const over = (over, under = "") => mark(over, under);
/** A friendly body that is not the Monk, swinging at `t`. @param {Pt} b @param {Pt} t @param {number} health @param {Mark[]} marks */
const swinging = (b, t, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** A knocked-down enchanted ally. @param {Pt} b @param {number} health @param {Mark[]} marks */
const flatAlly = (b, health, ...marks) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      health,
      flat: K.knockedDown(b, C.friend, true),
    }),
    ...marks,
  );

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(100);
  const L = /** @type {Pt} */ ([72, 128]);
  const Rt = /** @type {Pt} */ ([180, 128]);
  const trio = /** @type {Pt[]} */ ([
    [55, 150],
    [125, 150],
    [195, 150],
  ]);
  const one = /** @type {Pt} */ ([125, 128]);
  const judged = /** @type {Pt} */ ([228, 100]);
  rows.push({
    name: "Holy, continued: the lamp against the brand, the breath, the answer beat, the places",
    beats: [
      scene({
        Z: 1.9,
        actors: [
          ench(L, 0.6, K19.lamp(L, "spark")),
          hexedAlly(Rt, 0.6, K19.scourge(Rt, "healing")),
        ],
        air: limitRing(L, 1.9) + limitRing(Rt, 1.9),
      }),
      scene({
        actors: [
          ench(trio[0], 0.5, K.breath(trio[0], 3, prng(101), 0.7), K.upkeep(trio[0])),
          ench(trio[1], 0.5, K.breath(trio[1], 8, prng(102), 0.6)),
          ench(trio[2], 0.5, K.breath(trio[2], 10, prng(103), 1, true)),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(L, 0.5, K19.hands(L, 1, 1), K19.answer(L, 29, 0.8, rnd)),
          ench(Rt, 0.6, K19.shieldArc(Rt, 1, 1)),
        ],
        air: K19.holyRay(K19.feet(judged), 3.5, 40) + K19.flashRing(K19.feet(judged), 7),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(
            one,
            0.6,
            K19.lamp(one, "seed"),
            K19.hands(one, 0.5),
            K19.cradle(one),
            K19.handLamp(one, [one[0] + 60, one[1]]),
            K19.spotless(one, "mind", 0.5),
          ),
        ],
        air: limitRing(one, 1.9),
      }),
    ],
    captions: [
      "the lamp (1.9x, left): a worn heal is a soft light with a white heart and no edge, in the heart-side place. The brand (right) is edged gold in the hex slot. Soft is help, edged is harm",
      "the breath: regeneration is the settle that does not stop, half the pips in motes at once. Mending 3 (two, with the upkeep mote), Healing Breeze 8 (four), Restful Breeze 10 (five, parked)",
      "the answer beat (1.9x, left): the lamp flares and a bloom opens on the wearer's own chest, sized by the heal, no pour. The judgement beat (right): a flare and a thin ray on the offender",
      "the places (1.9x): the heart side (the lamps), both shoulders (the hands), the cradle under the feet, the weapon hand, the shawl with its point. Nothing past r+6, no Smiting place reused",
    ],
  });
}

// 1 Healing Breeze -------------------------------------------------------------------
{
  const rnd = prng(110);
  const trio = /** @type {Pt[]} */ ([
    [60, 150],
    [125, 150],
    [190, 150],
  ]);
  rows.push({
    name: "Healing Breeze: +8 health regeneration for 15 s, 10 energy, 1 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.4)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.breath(ALLY, 8, rnd, 0.6))] }),
      scene({
        Z: 1,
        actors: [
          ench(trio[0], 0.5, K1.breath(trio[0], 3, prng(111), 0.7), K1.upkeep(trio[0])),
          ench(trio[1], 0.5, K1.breath(trio[1], 8, prng(112), 0.5)),
          ench(trio[2], 0.5, K1.breath(trio[2], 10, prng(113), 1, true)),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.7, K.breath(ALLY, 8, rnd, 1), over(K.leaving(ALLY, 0.6, rnd, 4))),
        ],
      }),
    ],
    captions: [
      "cast, 1 s: the plain hand glow toward the ally, who shows nothing yet. The cast bar is the foe's warning, as for every heal",
      "worn, 15 s: the breath, four motes rising along the skin at once, no bloom and no pool. +8 pips is a settle that does not stop; the brass ring says enchanted",
      "the three regens at game zoom (1 px/u): Mending's two motes with the upkeep mote (left), Healing Breeze's four (middle), Restful Breeze's five parked still (right)",
      "the end, 15 s: the last motes leave upward no higher than the shoulder and nothing is left. No end bloom: the heal was the breath",
    ],
  });
}

// 2 Mending --------------------------------------------------------------------------
{
  const rnd = prng(120);
  rows.push({
    name: "Mending: +3 health regeneration, maintained, 10 energy, 2 s, costs the Monk 1 energy pip",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.3), ally(ALLY, 0.5)] }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.6, K.breath(ALLY, 3, rnd, 0.7), K.upkeep(ALLY))],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.6, K.breath(ALLY, 11, rnd, 0.6), K.upkeep(ALLY, -TAU / 8 + 0.9)),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.7, K.breath(ALLY, 3, rnd, 1), over(K.leaving(ALLY, 0.5, rnd, 2))),
        ],
      }),
    ],
    captions: [
      "cast, 2 s: the longest cast on the board; the glow sits on the hand while the bar fills, the ally shows nothing",
      "worn, kept: two motes at a time and the renderer's upkeep mote on the brass ring. The mote says kept, the count says Mending",
      "under a Healing Breeze: eleven pips, six motes; the upkeep mote is the only sign two are worn. The Monk's energy pip is on the Monk's own bar, nothing on the body",
      "dropped: the upkeep mote goes first, then the last two motes leave. A stripped Mending looks the same from the body; the Monk's bar says which",
    ],
  });
}

// 3 Vigorous Spirit ------------------------------------------------------------------
{
  const rnd = prng(130);
  const W = /** @type {Pt} */ ([120, 190]);
  const F = /** @type {Pt} */ ([165, 160]);
  rows.push({
    name: "Vigorous Spirit: heals 17 whenever the wearer attacks or casts a spell, 30 s, 5 energy, 0.25 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.9), ally(ALLY, 0.5)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.lamp(ALLY, "spark"))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          swinging(ALLY, FOE, 0.5, K.lamp(ALLY, "spark", 1, 1), K.answer(ALLY, 17, 0.9, rnd)),
          plain(FOE),
        ],
        air: hit(FOE),
      }),
      scene({
        Z: 1,
        actors: [
          swinging(W, F, 0.6, K1.lamp(W, "spark", 1, 0.6), K1.answer(W, 17, 1.4, prng(131))),
          plain(F),
          plain([215, 120]),
        ],
        air: hit(F).replace(/r="[^"]+"/, 'r="2"'),
      }),
    ],
    captions: [
      "cast, 0.25 s: the glow is barely on the hand before it is over; the cast bar is nearly full the frame it appears",
      "worn, 30 s: the spark, a four-point lamp at the heart side, white heart, no edge. Small, because what it gives is small and often",
      "the ally swings: the spark flares and a 5 u bloom opens on its own chest, 17, with three motes; the answer beat. Every swing and every spell answers",
      "a warrior wearing it at game zoom: a bloom every swing, 1.3 s apart, reads as a pulse on the attacker, never as a Monk's cast: no hand lit, no pour, no pool",
    ],
  });
}

// 4 Patient Spirit -------------------------------------------------------------------
{
  const rnd = prng(140);
  rows.push({
    name: "Patient Spirit: after 2 s the wearer is healed for 102, 5 energy, 0.25 s",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), ench(ALLY, 0.4, K.lamp(ALLY, "fill", 0.05))],
      }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.4, K.lamp(ALLY, "fill", 0.5))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.4, K.lamp(ALLY, "fill", 1, 1), K.endHeal(ALLY, 102, 0.9, rnd)),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.4, K.lamp(ALLY, "fill", 0.5, 0), over(K.leaving(ALLY, 0.5, rnd, 3))),
          { ...plain(FOE), cast: 0.9 },
        ],
      }),
    ],
    captions: [
      "cast, 0.25 s: an empty ring lights at the heart side the moment the enchantment lands; nothing is healed yet",
      "worn, 1 s in: the ring is half full, filling from the bottom. The heal is being counted, not given; a foe sees what is coming",
      "2 s: the ring fills and bursts: a 10 u bloom with the pool and the settle, 102 at once and no pour. The biggest answer on the board, and the only one with a pool",
      "stripped at 1 s (the foe's cast): the half-full ring goes out and leaves, and nothing comes. The foe who strips it saw the ring, and so knows what was denied",
    ],
  });
}

// 5 Live Vicariously -----------------------------------------------------------------
{
  const rnd = prng(150);
  rows.push({
    name: "Live Vicariously: the Monk gains 14 health whenever the wearer hits, maintained, 5 energy, 2 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.4), ally(ALLY, 0.6)] }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.6, K.handLamp(ALLY, FOE), K.upkeep(ALLY))],
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER), K.answer(CASTER, 14, 0.8, rnd)),
          swinging(ALLY, FOE, 0.6, K.handLamp(ALLY, FOE, 1, 1), K.upkeep(ALLY, -TAU / 8 + 1.2)),
          plain(FOE),
        ],
        air: hit(FOE) + K.moteThread(K.hand(ALLY, FOE), K.chest(CASTER), 3, rnd, 0.8),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.handLamp(ALLY, FOE, 0.4), over(K.leaving(ALLY, 0.6, rnd, 3))),
        ],
      }),
    ],
    captions: [
      "cast, 2 s: the long glow on the hand toward the ally; the ally shows nothing until it lands",
      "worn, kept: a soft lamp on the wearer's weapon hand and the upkeep mote. Strength of Honor's disc sits in the same place with an edge; this one has none",
      "the wearer hits: the hand lamp flares, motes cross to the Monk and a 5 u bloom opens on the Monk's chest, 14. The one answer that lands on the caster",
      "dropped: the upkeep mote goes, the lamp dims and its motes leave. The thread never stays; it is drawn only while the heal crosses",
    ],
  });
}

// 6 Dwayna's Sorrow ------------------------------------------------------------------
{
  const rnd = prng(160);
  rows.push({
    name: "Dwayna's Sorrow: on the ally and the allies near it, 30 s; when a wearer dies the party is healed 41; 5 energy, 1 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.5), ally(ALLY2, 0.6)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, K.lamp(ALLY, "tear", 1, 0.5)),
          ench(ALLY2, 0.6, K.lamp(ALLY2, "tear", 0.6)),
        ],
        air: K.spread(ALLY, [ALLY2], rnd, 0.9),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, K.lamp(ALLY, "tear")),
          ench(ALLY2, 0.6, K.lamp(ALLY2, "tear")),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(CASTER), K.answer(CASTER, 41, 0.9, rnd)),
          /** @type {Actor} */ ({ x: ALLY[0], y: ALLY[1], team: C.friend, down: true }),
          ench(ALLY2, 0.6, K.lamp(ALLY2, "tear"), K.answer(ALLY2, 41, 0.9, prng(161))),
        ],
        air: K.tearFall(ALLY, 0.75),
      }),
    ],
    captions: [
      "cast, 1 s: the plain glow toward the ally; the second ally is in the area round the first",
      "the land: the tear lights at the heart side of the ally, and motes carry it to every ally in the area, who light theirs. One cast, several wearers",
      "worn, 30 s: a drop at the heart side on each, still. It does nothing until someone dies, and its stillness says so",
      "a wearer dies: the tear falls to the ground and a 7 u bloom opens on every party member in view, 41; the fallen body shows nothing more. Sorrow pays out once",
    ],
  });
}

// 7 Healer's Covenant (elite) --------------------------------------------------------
{
  const rnd = prng(170);
  rows.push({
    name: "Healer's Covenant: the Monk's Healing Prayers cost 3 less and heal 20% less, maintained on the Monk, 5 energy, 0.25 s",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, CASTER, rnd, 0.9), ally(ALLY, 0.5)] }),
      scene({
        actors: [
          wear(monkIdle(CASTER), K.covenantRing(CASTER, ALLY), K.upkeep(CASTER)),
          ally(ALLY, 0.5),
        ],
      }),
      scene({
        actors: [
          wear(monk(CASTER, ALLY, rnd, 0.6), K.covenantRing(CASTER, ALLY), K.upkeep(CASTER)),
          ally(ALLY, 0.3, K.heal(ALLY, 121, 0.9, rnd)),
        ],
      }),
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.3, K.heal(ALLY, 151, 0.9, prng(171)))],
      }),
    ],
    captions: [
      "cast, 0.25 s, on the Monk: the glow forms on the hand and stays there; no target",
      "worn, kept, on the Monk: a thin soft ring round the weapon hand where the cast glow forms, and the upkeep mote. The only Healing mark the caster wears",
      "a Heal Other under it: 121 for 7 energy, an 11.5 u pour through the ring. The cast glow forms inside the ring, so every cast shows the covenant",
      "the plain Heal Other beside it: 151 for 10 energy, 14 u. The ring on the hand and the narrower pour are the whole difference, and the ladder makes the cut visible above 70",
    ],
  });
}

// 8 Spotless Mind --------------------------------------------------------------------
{
  const rnd = prng(180);
  rows.push({
    name: "Spotless Mind: the ally loses one hex every 5 s for 12 s, other ally, 5 energy, 0.25 s, 12 s recharge",
    beats: [
      scene({
        actors: [monk(CASTER, ALLY, rnd, 0.9), hexedAlly(ALLY, 0.5, K.scourge(ALLY, "sacrifice"))],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          {
            ...hexedAlly(ALLY, 0.5, K.scourge(ALLY, "sacrifice"), K.spotless(ALLY, "mind")),
            enchanted: true,
          },
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, K.spotless(ALLY, "mind", 1, 0.8), over(K.hexLift(ALLY, 0.7, 0.4, rnd))),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.spotless(ALLY, "mind", 0.4), over(K.leaving(ALLY, 0.6, rnd, 4))),
        ],
      }),
    ],
    captions: [
      "cast, 0.25 s, on a hexed ally: the Scourge brand in the slot, the violet halo over the bar; the quick glow on the Monk's hand",
      "worn, 12 s: Words of Comfort's shawl with a white point at the brow. The hex stays for now: the shawl is a promise, not a heal",
      "5 s: the brand lifts out of its slot as under Smite Hex, shatters, and the halo is gone; the shawl brightens for the lift. Removal is this mark's own beat, with no bloom",
      "the end, 12 s: two lifts later the shawl dims and leaves. A clean ally wearing it shows the shawl and nothing happens at 5 s: the beat needs a hex",
    ],
  });
}

// 9 Spotless Soul --------------------------------------------------------------------
{
  const rnd = prng(190);
  const L = /** @type {Pt} */ ([72, 128]);
  const Rt = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Spotless Soul: the ally loses one condition every 3 s for 12 s, other ally, 5 energy, 0.25 s, 12 s recharge",
    beats: [
      scene({
        actors: [
          monk(CASTER, ALLY, rnd, 0.9),
          ally(ALLY, 0.5, mark(K.smudgeLift(ALLY, 0, 0, rnd))),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, mark(K.smudgeLift(ALLY, 0, 0, rnd)), K.spotless(ALLY, "soul")),
        ],
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(
            ALLY,
            0.5,
            K.spotless(ALLY, "soul", 1, 0.8),
            over(K.smudgeLift(ALLY, 0.7, 0.5, rnd)),
          ),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [ench(L, 0.5, K19.spotless(L, "mind")), ench(Rt, 0.5, K19.spotless(Rt, "soul"))],
      }),
    ],
    captions: [
      "cast, 0.25 s, on a conditioned ally: the grey smudge the statuses board gave conditions, at the shoulder",
      "worn, 12 s: the same shawl, with its white point at the heart instead of the brow. The condition stays until the first tick",
      "3 s: the smudge lifts and burns off as under Smite Condition; the shawl brightens for it. Four lifts in the 12 s, each the same beat",
      "apart (1.9x): Mind's point at the brow (left), Soul's at the heart (right), under one shawl. Words of Comfort's shawl has no point and is gone in 0.6 s",
    ],
  });
}

// 10 Healing Hands (elite) -----------------------------------------------------------
{
  const rnd = prng(200);
  const W = /** @type {Pt} */ ([150, 190]);
  rows.push({
    name: "Healing Hands: the wearer is healed 29 whenever a foe damages it, 10 s, 5 energy, 0.25 s",
    elite: true,
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.9), ally(ALLY, 0.5)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.hands(ALLY))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, K.hands(ALLY, 1, 1), K.answer(ALLY, 29, 0.8, rnd)),
          plain(FOE),
        ],
        air: hit(ALLY),
      }),
      scene({
        Z: 1,
        actors: [
          ench(
            W,
            0.3,
            K1.hands(W, 1, 0.7),
            K1.answer(W, 29, 0.6, prng(201)),
            K1.answer(W, 29, 1.5, prng(202)),
          ),
          plain([200, 160]),
          plain([120, 140]),
          plain([205, 225]),
        ],
        air: hit(W).replace(/r="[^"]+"/, 'r="2"'),
      }),
    ],
    captions: [
      "cast, 0.25 s: the quick glow; the elite is in what is worn, not in the cast",
      "worn, 10 s: two soft lamps on both shoulders, the hands laid on. Two lamps and no heart-side lamp: no other mark has a pair",
      "a foe's hit: both hands flare and a 6 u bloom opens on the chest, 29; the answer beat under every hit, small and quick",
      "under a flurry at game zoom: one bloom after another on the same chest for 10 s. It reads as a body that will not go down, never as casts: no Monk's hand is lit",
    ],
  });
}

// 11 Healing Seed --------------------------------------------------------------------
{
  const rnd = prng(210);
  rows.push({
    name: "Healing Seed: when a foe damages the wearer, it and all adjacent allies are healed 25; 10 s, other ally, 10 energy, 2 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.4), ally(ALLY, 0.5), ally(ADJ, 0.6)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.lamp(ALLY, "seed")), ally(ADJ, 0.6)] }),
      scene({
        actors: [
          monkIdle(CASTER),
          ench(ALLY, 0.5, K.lamp(ALLY, "seed", 1, 1), K.answer(ALLY, 25, 0.8, rnd)),
          ally(ADJ, 0.6, K.answer(ADJ, 25, 0.5, prng(211))),
          plain(FOE),
        ],
        air: hit(ALLY) + K.spread(ALLY, [ADJ], rnd, 0.9),
      }),
      scene({
        actors: [
          monkIdle(CASTER),
          ally(ALLY, 0.6, K.lamp(ALLY, "seed", 0.4), over(K.leaving(ALLY, 0.6, rnd, 4))),
          ally(ADJ, 0.6),
        ],
      }),
    ],
    captions: [
      "cast, 2 s: the long glow toward the ally, who has a second ally adjacent",
      "worn, 10 s: the seed, a heart-side lamp with three grains round it. The adjacent ally shows nothing: the seed is on one body",
      "a foe's hit: the seed flares, a 6 u bloom opens on the wearer and motes carry one to every adjacent ally, 25 each. The only worn answer that spreads",
      "the end, 10 s: the grains and the lamp leave upward. 25 s recharge, so a second seed is a choice the foe sees made",
    ],
  });
}

// 12 Restful Breeze ------------------------------------------------------------------
{
  const rnd = prng(220);
  const L = /** @type {Pt} */ ([72, 128]);
  const Rt = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Restful Breeze: +10 health regeneration for 16 s, ends if the wearer attacks or uses a skill; 5 energy, 1 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.6), ally(ALLY, 0.4)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.4, K.breath(ALLY, 10, rnd, 1, true))] }),
      scene({
        actors: [monkIdle(CASTER), { ...swinging(ALLY, FOE, 0.5), enchanted: false }, plain(FOE)],
        air: hit(FOE) + K.scatter(ALLY, 10, rnd, 0.6),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(L, 0.5, K19.breath(L, 10, prng(221), 1, true)),
          ench(Rt, 0.5, K19.breath(Rt, 8, prng(222), 0.6)),
        ],
      }),
    ],
    captions: [
      "cast, 1 s: the plain glow; nothing on the ally",
      "worn, 16 s: +10 pips as five motes parked along the skin, not rising: rest. The densest regen on the board and the only still one",
      "the wearer attacks: the parked motes scatter sideways and fall, and the enchantment is gone with them; the brass ring goes the same frame. A foe reads the lost regen from the fall",
      "beside Healing Breeze at 1.9x: five parked (left) against four rising (right). The stillness is the tell, the count is second",
    ],
  });
}

// 13 Supportive Spirit ---------------------------------------------------------------
{
  const rnd = prng(230);
  rows.push({
    name: "Supportive Spirit: the wearer is healed 41 whenever it takes damage while knocked down, 19 s, 5 energy, 0.75 s",
    beats: [
      scene({ actors: [monk(CASTER, ALLY, rnd, 0.7), ally(ALLY, 0.5)] }),
      scene({ actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.cradle(ALLY))] }),
      scene({
        actors: [
          monkIdle(CASTER),
          flatAlly(ALLY, 0.4, K.cradle(ALLY, 1, 1), K.answer(ALLY, 41, 0.8, rnd)),
          plain(FOE),
        ],
        air: hit([ALLY[0], ALLY[1] + R * 0.5]),
      }),
      scene({
        actors: [monkIdle(CASTER), ench(ALLY, 0.5, K.cradle(ALLY)), plain(FOE)],
        air: hit(ALLY),
      }),
    ],
    captions: [
      "cast, 0.75 s: the glow toward the ally, who shows nothing yet",
      "worn, 19 s: the cradle, a soft pale arc under the front of the feet, holding the body up. The only worn heal under the body, and it has no edge, unlike the Smiting wheels",
      "knocked down and hit: the renderer lays the body flat; the cradle flares under it and a 7 u bloom opens, 41. The cradle was waiting for exactly this",
      "hit while standing: the cradle stays dim and nothing answers. A foe who knocks a cradled ally down pays for it; the mark says so before the knockdown",
    ],
  });
}
// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hand", "the land", "the settle", "the case / the miss"];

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

/** The kit on a floor: a Breeze wearer with a spark, Healing Hands answering, the Monk under the covenant, a cradled seed wearer. */
const kitOn = (/** @type {Rnd} */ rnd) => {
  const A = /** @type {Pt} */ ([70, 120]),
    B = /** @type {Pt} */ ([150, 150]),
    G = /** @type {Pt} */ ([205, 95]),
    M = /** @type {Pt} */ ([215, 175]);
  return scene({
    actors: [
      ench(A, 0.5, K.breath(A, 8, rnd, 0.6), K.lamp(A, "spark")),
      ench(B, 0.6, K.hands(B, 1, 1), K.answer(B, 29, 0.8, rnd)),
      ench(G, 0.5, K.cradle(G), K.lamp(G, "seed")),
      wear(monkIdle(M), K.covenantRing(M, B), K.upkeep(M)),
    ],
  });
};

/** The stack at 2.4x with the bands in: a body wearing a spark, the hands, the cradle and the breath, and a Patient ring half full beside it. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([80, 128]),
    m = /** @type {Pt} */ ([185, 128]);
  return scene({
    Z: 2.4,
    actors: [
      ench(
        b,
        0.6,
        K2.lamp(b, "spark"),
        K2.hands(b),
        K2.cradle(b),
        K2.breath(b, 8, prng(1201), 0.6),
      ),
      ench(m, 0.6, K2.lamp(m, "fill", 0.5), K2.upkeep(m)),
    ],
    air: limitRing(b, 2.4) + limitRing(m, 2.4),
  });
};

/** A 4v4 at game zoom (1 px per unit): a warrior's spark answering, a Breeze wearer, a Patient ring, a Mending, the Monk under the covenant. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const Mk = /** @type {Pt} */ ([90, 250]),
    W1 = /** @type {Pt} */ ([150, 200]),
    A3 = /** @type {Pt} */ ([70, 170]),
    A4 = /** @type {Pt} */ ([130, 290]);
  const F1 = /** @type {Pt} */ ([205, 185]),
    F2 = /** @type {Pt} */ ([260, 240]),
    F3 = /** @type {Pt} */ ([300, 170]),
    F4 = /** @type {Pt} */ ([250, 310]);
  const inner = scene({
    actors: [
      wear(
        { x: Mk[0], y: Mk[1], team: C.friend, health: 0.9, enchanted: true },
        K1.covenantRing(Mk, W1),
        K1.upkeep(Mk),
        K1.breath(Mk, 3, rnd, 0.7),
      ),
      swinging(W1, F1, 0.4, K1.lamp(W1, "spark", 1, 1), K1.answer(W1, 17, 0.9, rnd)),
      ench(A3, 0.6, K1.breath(A3, 8, rnd, 0.5)),
      ench(A4, 0.5, K1.lamp(A4, "fill", 0.6)),
      plain(F1),
      plain(F2),
      plain(F3),
      plain(F4),
    ],
    air: K1.holyRay(K1.feet(F2), 6, 60) + K1.flashRing(K1.feet(F2), 10),
  });
  return `<g transform="translate(${f(PW / 2 - 185 * Z)} ${f(PH / 2 - 240 * Z)}) scale(${f(Z)})">${inner}</g>`;
};

extraRow(
  rows.length,
  "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
  [
    [
      kitOn(prng(2001)),
      "heavenly ground #e8dfc8: the lamps' white hearts and the blooms carry; the light halos and the breath's motes go to the floor's value. A lamp reads by its heart, not its halo",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001)),
      "snow #7d8a8e: the grey-blue floor warms the gold; every lamp, the cradle and the breath read. The covenant ring is the thinnest shape and still holds",
      SNOW,
    ],
    [
      kitOn(prng(2001)),
      "wet sand #878472: the closest floor to the gold's own value; the hearts and the blooms carry, the cradle is the first to thin",
      WET_SAND,
    ],
    [
      kitOn(prng(2001)),
      "Training Ground grass #353926: light on dark is this family's easy case; every lamp, halo and mote reads",
      TRAIN,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "The hall flagstone; the stack and a Patient ring at 2.4x; a 4v4 at game zoom; the reduced-motion stills",
  [
    [kitOn(prng(2002)), "the hall flagstone #3a3834: the same as the grass", HALL],
    [
      stackClose(),
      "at 2.4x: a body wearing a spark, the hands, the cradle and a Breeze (left) still reads as four, each in its own place inside r+6; a Patient ring half full with an upkeep mote (right)",
      TRAIN,
    ],
    [
      crowd(prng(2004)),
      "a 4v4 at game zoom (1 px/unit): the warrior's spark answering a swing, a Breeze on the third, a Patient ring on the fourth, the Monk under the covenant, a smite ray on a foe for contrast",
      TRAIN,
    ],
    [
      scene({
        actors: [
          monkIdle(CASTER),
          ench(
            ALLY,
            0.5,
            K.breath(ALLY, 8, prng(2005), 1, true),
            K.lamp(ALLY, "spark", 1, 0.5),
            K.answer(ALLY, 17, 1, () => 0.5),
          ),
        ],
      }),
      "reduced motion: the breath parked (Restful's frame for every regen), the lamp at full with its flare held, the answer as its bloom frame, motes standing; nothing rises, nothing leaves",
      STUDY,
    ],
  ],
);
{
  const a1 = /** @type {Pt} */ ([72, 128]),
    a2 = /** @type {Pt} */ ([180, 128]);
  const t1 = /** @type {Pt} */ ([55, 150]),
    t2 = /** @type {Pt} */ ([125, 150]),
    t3 = /** @type {Pt} */ ([195, 150]);
  const q = /** @type {Pt[]} */ ([
    [42, 128],
    [97, 128],
    [152, 128],
    [207, 128],
  ]);
  extraRow(
    rows.length + 2,
    "Reads apart: the lamp and the brand at 2.4x, the three regens, the three hands, the four heart-side lamps at 2.4x",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            ench(a1, 0.5, K2.lamp(a1, "spark")),
            hexedAlly(a2, 0.5, K2.scourge(a2, "healing")),
          ],
        }),
        "at 2.4x: the spark lamp (left) is soft, white-hearted, inside the rim; the Scourge brand (right) is edged, gold, in the slot outside it. One is help worn, the other harm",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(t1, 0.5, K.breath(t1, 3, prng(3001), 0.7), K.upkeep(t1)),
            ench(t2, 0.5, K.breath(t2, 8, prng(3002), 0.6)),
            ench(t3, 0.5, K.breath(t3, 10, prng(3003), 1, true)),
          ],
        }),
        "the three regens: Mending, two motes and the upkeep mote; Healing Breeze, four rising; Restful Breeze, five parked. Count, mote, stillness: three tells, any one enough",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(t1, 0.5, K.handLamp(t1, [t1[0] + 50, t1[1]])),
            ench(t2, 0.5, K.honorHand(t2, 1, 0, prng(3004))),
            wear(monkIdle(t3), K.covenantRing(t3, [t3[0] + 50, t3[1]])),
          ],
        }),
        "the three hands: Live Vicariously's soft lamp (left), Strength of Honor's edged disc with its three motes (middle), Healer's Covenant's open ring on the Monk (right)",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [
            ench(q[0], 0.5, K2.lamp(q[0], "spark")),
            ench(q[1], 0.5, K2.lamp(q[1], "fill", 0.6)),
            ench(q[2], 0.5, K2.lamp(q[2], "tear")),
            ench(q[3], 0.5, K2.lamp(q[3], "seed")),
          ],
        }),
        "the four heart-side lamps at 2.4x: the spark (Vigorous), the filling ring (Patient), the tear (Dwayna's Sorrow), the seed with its grains. One per body; the pair of hands is never one of them",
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
    "Holy (Monk Healing Prayers) enchantments: signature study for Monk slice 3 of #5273, board B, 1.4 px/unit, Monk left, ally right (both friends)",
    13,
  ) +
  text(
    LEFT,
    38,
    "a worn heal is a lamp: soft, white-hearted, no edge, in a place no Smiting mark uses; it answers with a bloom on its own wearer, and regeneration is the settle that does not stop",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (every lamp's heart) · light #ffe9b0 (the halos, the shawl, the cradle, the covenant ring) · mote #ffd978 (the breath) · pool #f0d890 (Patient Spirit's end only) · brass ring and upkeep mote as the renderer draws them",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "lamps 0.22 r at the heart side (−0.5 r, −0.5 r); the hands 0.2 r on both shoulders; the cradle under the front third of the feet ellipse; the hand lamp and the covenant ring on the weapon hand · breath: half the pips in motes, rising, or parked for Restful",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "answer bloom: 4 u and a unit per 18 health (17 → 5, 29 → 5.6, 41 → 6.3, 102 → 9.7), 0.6 s on the wearer · nothing past r+6, no ray, no ring on the ground, no red, no blue, no edge",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const { out, bytes } = render("5273-holy-worn-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
