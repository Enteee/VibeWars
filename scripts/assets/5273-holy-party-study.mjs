// Signature study for Monk slice 3 of #5273, board C of three: the
// Healing Prayers skills that heal more than one body or none of the
// living, the party heals, the ring heals, Healing Burst and Healing
// Ribbon, Infuse Health, Signet of Rejuvenation and the three
// resurrections. Board A (`5273-holy-healing-study.mjs`) set the pour,
// the bloom, the settle and the pool for a heal on one chest; board B
// (`5273-holy-worn-study.mjs`) the lamp for a heal worn. This board adds
// the spill (a heal's light running out along the floor to its reach,
// every body it crosses blooming), the rain and the fan (a party poured
// on at once), the infuse and the hollow (the Monk's own light given
// across, and the dark it leaves), the sign (a signet's cast) and the
// vigil and the rise (a resurrection's long cast and its land).
//
// Row 0 is the family language continued. Rows 1-12 are one skill each,
// four beats: the cast or the hand, the land, the settle, and the case
// or the miss that tells the skill apart. Then the floors, the
// reads-apart panels with a 4v4 at game zoom, and the stack with reduced
// motion and no caster in view.
//
//   node scripts/assets/5273-holy-party-study.mjs
//
// writes docs/art/5273-holy-party-study.png. The shapes are in
// `holy-party-vocab.mjs`; every number is the catalog's
// (`packages/game-core/src/skills/catalog/monk.ts`) at rank 12.

import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { holyPartyVocab } from "./holy-party-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyPartyVocab(S);
const K2 = holyPartyVocab(2.4); // the close-ups
const K19 = holyPartyVocab(1.9); // the 1.9x panels
const K1 = holyPartyVocab(1); // game zoom
const K035 = holyPartyVocab(0.35); // earshot in one panel

const { BODY, TRAIN, SNOW, WET_SAND, HEAVENLY, castGlow } = K;

const BRASS = K.TONE.brass;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, flat?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or a fallen one, or a flat drawing), over-body marks,
 * then ring, bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) return s + fallenAt([x, y], o.team, Z) + (o.over ?? "");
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
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** A corpse at any zoom: the fallen ellipse in corpse grey, the team ring dimmed. @param {Pt} d @param {string} team @param {number} Z */
const fallenAt = (d, team, Z) =>
  `<ellipse cx="${f(d[0])}" cy="${f(d[1] + 6 * Z)}" rx="${f(BODY * Z * 1.25)}" ry="${f(BODY * Z * 0.55)}" fill="#3a3a3a" fill-opacity="0.95" stroke="${team}" stroke-opacity="0.45" stroke-width="${f(2 * Z)}"/>`;

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean, flat?: string }} Actor */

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
/** A friendly body mid-cast. @param {Pt} b @param {number} health @param {number} cast @param {Mark[]} marks */
const castingAlly = (b, health, cast, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, cast }, ...marks);
/** A plain body of `team`. @param {Pt} b @param {string} [team] @param {number} [health] */
const plain = (b, team = C.foe, health = 0.8) => ({ x: b[0], y: b[1], team, health });
/** A corpse of `team` at `d`, with marks (the vigil goes in `over`, at the corpse's offset). @param {Pt} d @param {string} [team] @param {Mark[]} marks */
const corpse = (d, team = C.friend, ...marks) =>
  wear(/** @type {Actor} */ ({ x: d[0], y: d[1], team, down: true, bar: false }), ...marks);
/** The Monk casting at `t`, `k` along the bar, `banked` the hand's seconds left (0..1). @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {number} [banked] @param {boolean} [elite] */
const monk = (b, t, rnd, k = 0.6, banked = 0, elite = false) =>
  wear(
    /** @type {Actor} */ ({
      x: b[0],
      y: b[1],
      team: C.friend,
      cast: k,
      health: 0.9,
      elite,
      over: k > 0 ? castGlow(b, t, rnd) : "",
    }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );
/** The Monk after the cast, no glow. @param {Pt} b @param {number} [banked] @param {boolean} [elite] @param {number} [health] */
const monkIdle = (b, banked = 0, elite = false, health = 0.9) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health, elite }),
    ...(banked > 0 ? [K.bankedHand(b, banked)] : []),
  );

/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** The r+6 limit, drawn thin for the close-ups. @param {Pt} b @param {number} [Z] */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f((BODY + 6) * Z)}" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="3 3"/>`;

/** The risen body as a flat actor at `d`. @param {Pt} d @param {number} k @param {Rnd} rnd @param {number} health @param {number} [w] @param {number} [Z] */
const rising = (d, k, rnd, health, w = 14, Z = S) => {
  const KZ = Z === S ? K : holyPartyVocab(Z);
  return /** @type {Actor} */ ({
    x: d[0],
    y: d[1],
    team: C.friend,
    health,
    bar: k >= 1,
    flat: KZ.rise(d, C.friend, k, rnd, w),
  });
};

// ---- the rows -------------------------------------------------------------------

/** @type {Array<{ name: string, elite?: boolean, beats: string[], captions: string[] }>} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(100);
  const L = /** @type {Pt} */ ([70, 132]);
  const Rt = /** @type {Pt} */ ([185, 132]);
  const party = /** @type {Pt[]} */ ([
    [45, 150],
    [105, 120],
    [165, 150],
    [225, 115],
  ]);
  const M = /** @type {Pt} */ ([70, 130]);
  const A = /** @type {Pt} */ ([175, 130]);
  const D = /** @type {Pt} */ ([70, 140]);
  const Up = /** @type {Pt} */ ([185, 140]);
  rows.push({
    name: "Holy, continued: the spill against the burst, the rain, the infuse and the hollow, the vigil and the rise",
    beats: [
      scene({
        Z: 1.9,
        ground: K19.spill(L, 30, 0.85),
        actors: [ally(L, 0.6, K19.shared(L, 150, 1, rnd)), ally(Rt, 0.6)],
        air: K19.burst(Rt, [[Rt[0] + 46, Rt[1] - 20]], 22, 3, rnd),
      }),
      scene({
        actors: party.map((b, i) =>
          ally(b, 0.5 + 0.1 * i, K.heal(b, 66, 1 + 0.1 * i, prng(110 + i))),
        ),
      }),
      scene({
        Z: 1.9,
        actors: [
          wear(monkIdle(M, 0, false, 0.5), K19.hollow(M, 0.8)),
          ally(A, 0.3, K19.shared(A, 320, 0.9, rnd)),
        ],
        air: K19.infuse(M, A, 14, 1.2),
      }),
      scene({
        Z: 1.9,
        actors: [
          corpse(D, C.friend, mark(K19.vigil(D, 0.8, prng(120)))),
          rising(Up, 0.7, prng(121), 0.5, 14, 1.9),
        ],
      }),
    ],
    captions: [
      "at 1.9x: the spill (left) is the heal's light running out along the floor, soft, no edge, the body it crossed blooming; the Smiting burst (right) is an edged ring with rays. Help runs, harm strikes",
      "the rain: Heal Party pours on every party member at once, thin (7 u for 66), each with its own bloom, settle and pool. No spill: a party is not a place. Four pours together are the tell",
      "at 1.9x: the infuse is the Monk's own light, a 14 u band straight across from chest to chest, no sky; it leaves the hollow, a dark disc with a thin gold rim at the Monk's heart, the bar halved beside it",
      "at 1.9x: the vigil (left), motes falling onto the corpse and a pool gathering under it for the whole cast; the rise (right), the body standing up inside a soft white column, the fallen ellipse fading",
    ],
  });
}

// 1 Heal Area ------------------------------------------------------------------------
{
  const rnd = prng(200);
  const M = /** @type {Pt} */ ([125, 132]);
  const a1 = /** @type {Pt} */ ([85, 152]);
  const a2 = /** @type {Pt} */ ([162, 112]);
  const fo = /** @type {Pt} */ ([167, 162]);
  const far = /** @type {Pt} */ ([232, 92]);
  const up = /** @type {Pt} */ ([M[0], M[1] - 30]);
  rows.push({
    name: "Heal Area: 10 energy, 1 s, 5 s, adjacent (40 u), everyone, the Monk too, 150",
    beats: [
      scene({
        actors: [
          monk(M, up, rnd),
          plain(a1, C.friend, 0.4),
          plain(a2, C.friend, 0.5),
          plain(fo),
          plain(far, C.friend, 0.4),
        ],
      }),
      scene({
        ground: K.spill(M, 40, 0.55),
        actors: [
          wear(monkIdle(M, 0, false, 0.9), K.heal(M, 150, 0.9, rnd)),
          ally(a1, 0.4, K.shared(a1, 150, 0.4, prng(201))),
          ally(a2, 0.5, K.shared(a2, 150, 0.2, prng(202))),
          plain(fo),
          plain(far, C.friend, 0.4),
        ],
      }),
      scene({
        ground: K.spill(M, 40, 1.35),
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 150, 1.5, rnd)),
          ally(a1, 0.75, K.shared(a1, 150, 1.2, prng(203))),
          ally(a2, 0.85, K.shared(a2, 150, 1.1, prng(204))),
          plain(fo),
          plain(far, C.friend, 0.4),
        ],
      }),
      scene({
        ground: K.spill(M, 40, 1.1),
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 150, 1.4, rnd)),
          plain(a1, C.friend, 0.4),
          wear(plain(fo, C.foe, 0.9), K.shared(fo, 150, 1.1, prng(205))),
          plain(far, C.friend, 0.4),
        ],
      }),
    ],
    captions: [
      "the cast: the hand glow and the bar, nothing on the ground. Two allies and a foe stand adjacent (inside 40 u), one ally out at 79 u. No ring is drawn: a burst has no telegraph",
      "the land: the ladder's top pour, 14 u for 150, on the Monk's own chest, and the spill runs out from the Monk's feet. The ally it has crossed blooms (12.3 u for 150); the one ahead of the wave not yet",
      "the settle at 40 u: the wave fades at the reach, every body inside wears the bloom, the settle and a small pool; the Monk's own is a full heal, pour and all. The ally at 79 u got nothing and shows nothing",
      "the case: everyone means the foe. An adjacent foe is healed and blooms like an ally, red ring and all; the ally who stepped away does not. The spill does not ask who you are: stand close to a Heal Area and you are in it",
    ],
  });
}

// 2 Healing Ring ---------------------------------------------------------------------
{
  const rnd = prng(300);
  const M = /** @type {Pt} */ ([125, 132]);
  const a1 = /** @type {Pt} */ ([85, 152]);
  const a2 = /** @type {Pt} */ ([162, 112]);
  const fo = /** @type {Pt} */ ([167, 162]);
  const up = /** @type {Pt} */ ([M[0], M[1] - 30]);
  rows.push({
    name: "Healing Ring: 5 energy, 1 s, 10 s, adjacent, everyone but the Monk, 150",
    beats: [
      scene({
        actors: [monk(M, up, rnd), plain(a1, C.friend, 0.4), plain(a2, C.friend, 0.5), plain(fo)],
      }),
      scene({
        ground: K.spill(M, 40, 0.5),
        actors: [
          monkIdle(M, 0, false, 0.5),
          ally(a1, 0.4, K.shared(a1, 150, 0.35, prng(301))),
          plain(a2, C.friend, 0.5),
          plain(fo),
        ],
        air: K.ring(M, 1),
      }),
      scene({
        ground: K.spill(M, 40, 1.35),
        actors: [
          monkIdle(M, 0, false, 0.5),
          ally(a1, 0.75, K.shared(a1, 150, 1.2, prng(302))),
          ally(a2, 0.85, K.shared(a2, 150, 1.1, prng(303))),
          wear(plain(fo, C.foe, 0.95), K.shared(fo, 150, 1.1, prng(304))),
        ],
        air: K.ring(M, 1.6),
      }),
      scene({
        ground: K.spill(M, 40, 1.2),
        actors: [monkIdle(M, 0, false, 0.5)],
        air: K.ring(M, 1.3),
      }),
    ],
    captions: [
      "the cast: the same hand glow, the same adjacent crowd, and the Monk at half health, which the ring will not touch. Nothing on the ground yet",
      "the land: the light comes down as a hollow tube, two thin columns at 22 u either side of the Monk and a ring between them; the Monk stands in the dark eye with no pour and no bloom. The spill runs from the ring",
      "the settle: the tube fades, the wave reaches 40 u, the two allies and the foe bloom and settle; the Monk's bar is where it was. Ring against Area: a hole where the Monk is, against a pour on the Monk",
      "the miss: a Healing Ring round nobody. The tube comes down, the wave runs out over an empty floor, and no body blooms; five energy and the Monk still at half. The ring tells you it was cast, not that it helped",
    ],
  });
}

// 3 Karei's Healing Circle -------------------------------------------------------------
{
  const rnd = prng(400);
  const M = /** @type {Pt} */ ([125, 132]);
  const a1 = /** @type {Pt} */ ([85, 152]);
  const a2 = /** @type {Pt} */ ([162, 112]);
  const edgeIn = /** @type {Pt} */ ([125 + 52, 132]);
  const edgeOut = /** @type {Pt} */ ([125 - 62, 118]);
  const up = /** @type {Pt} */ ([M[0], M[1] - 30]);
  rows.push({
    name: "Karei's Healing Circle: 10 energy, 1 s, 5 s, adjacent, everyone, the Monk too, 150",
    beats: [
      scene({
        ground: K.circle(M, 40, 0.62),
        actors: [monk(M, up, rnd), plain(a1, C.friend, 0.4), plain(a2, C.friend, 0.5)],
      }),
      scene({
        ground: K.circle(M, 40, 1) + K.spill(M, 40, 0.5),
        actors: [
          wear(monkIdle(M, 0, false, 0.9), K.heal(M, 150, 0.9, rnd)),
          ally(a1, 0.4, K.shared(a1, 150, 0.35, prng(401))),
          plain(a2, C.friend, 0.5),
        ],
      }),
      scene({
        ground: K.circle(M, 40, 1.5) + K.spill(M, 40, 1.35),
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 150, 1.5, rnd)),
          ally(a1, 0.75, K.shared(a1, 150, 1.2, prng(402))),
          ally(a2, 0.85, K.shared(a2, 150, 1.1, prng(403))),
        ],
      }),
      scene({
        ground: K.circle(M, 40, 1.2) + K.spill(M, 40, 1.2),
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 150, 1.4, rnd)),
          ally(edgeIn, 0.8, K.shared(edgeIn, 150, 1.1, prng(404))),
          plain(edgeOut, C.friend, 0.4),
        ],
      }),
    ],
    captions: [
      "the cast: the circle is drawn. A soft line runs clockwise round the Monk at 40 u through the 1 s cast, a bright head on it, closed when the bar fills. The one ring heal with its reach on the floor, because the name says so",
      "the land: the circle closes, the 14 u pour lands on the Monk and the spill runs inside it. The same numbers as Heal Area, 150 for 10 energy; only the drawn circle tells them apart, and it does",
      "the settle: the circle fades with the wave, the blooms and settles inside it as on row 1. Three ring heals, three ground marks: nothing (Area), a tube (Ring), a drawn line (Circle)",
      "the case: the circle is the exact reach. An ally at 37 u stands inside the line and blooms; one at 44 u stands outside it and does not. Karei's draws the edge the others leave to the eye",
    ],
  });
}

// 4 Heal Party -----------------------------------------------------------------------
{
  const rnd = prng(500);
  const M = /** @type {Pt} */ ([58, 158]);
  const party = /** @type {Pt[]} */ ([
    [118, 108],
    [178, 152],
    [230, 100],
  ]);
  const fo = /** @type {Pt} */ ([160, 195]);
  const up = /** @type {Pt} */ ([M[0], M[1] - 30]);
  rows.push({
    name: "Heal Party: 15 energy, 1 s, 10 s, the whole party wherever it stands, 66",
    beats: [
      scene({
        actors: [
          monk(M, up, rnd),
          ...party.map((b, i) => plain(b, C.friend, 0.3 + 0.15 * i)),
          plain(fo),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(M, 0, false, 0.9), K.heal(M, 66, 0.85, rnd)),
          ...party.map((b, i) => ally(b, 0.3 + 0.15 * i, K.heal(b, 66, 0.85, prng(501 + i)))),
          plain(fo),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 66, 1.5, rnd)),
          ...party.map((b, i) => ally(b, 0.45 + 0.15 * i, K.heal(b, 66, 1.5, prng(511 + i)))),
          plain(fo),
        ],
      }),
      scene({
        actors: [
          wear(monkIdle(M, 0, false, 0.95), K.heal(M, 66, 1.5, rnd)),
          ally(party[0] ?? M, 0.6, K.heal(party[0] ?? M, 66, 1.5, prng(521))),
          wear(plain(party[1] ?? M, C.friend, 1), mark(K.pour(party[1] ?? M, 7, 1.3, 0.35))),
          ally(party[2] ?? M, 0.75, K.heal(party[2] ?? M, 66, 1.5, prng(523))),
          plain(fo),
        ],
      }),
    ],
    captions: [
      "the cast: the hand glow and the bar. Three party members scattered across the view and a foe among them; the party is wherever it is, so nothing marks a reach",
      "the land, the rain: every party member is poured on at the same instant, the Monk too, each a 7 u pour (66 is under the ladder's 70) onto its own chest. Four pours at once is what no single heal does",
      "the settle: four blooms, four settles, four pools, one skill. The foe between them stays dark: the rain falls on a team, not a place, and the spill is not drawn because there is no reach to run to",
      "the miss, one of them: the member at full health takes the faint pour alone, 7 u at a third of its light, no bloom, no motes, no pool (healed 0, board A's rule). The rain fell on them and found nothing to fill",
    ],
  });
}

// 5 Light of Deliverance ---------------------------------------------------------------
{
  const rnd = prng(600);
  const M = /** @type {Pt} */ ([70, 165]);
  const party = /** @type {Pt[]} */ ([
    [128, 110],
    [185, 158],
    [232, 105],
  ]);
  const fo = /** @type {Pt} */ ([160, 198]);
  const up = /** @type {Pt} */ ([M[0], M[1] - 30]);
  rows.push({
    name: "Light of Deliverance: 5 energy, 1 s, 8 s, the whole party, 57; the Monk's Smiting Prayers are banked for 20 s",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(M, up, rnd, 0.7, 0, true),
          ...party.map((b, i) => plain(b, C.friend, 0.3 + 0.15 * i)),
          plain(fo),
        ],
        air: K.fan(M, [], 1, 1),
      }),
      scene({
        actors: [
          monkIdle(M, 0, true),
          ...party.map((b, i) => ally(b, 0.3 + 0.15 * i, K.shared(b, 57, 0.5, prng(601 + i)))),
          plain(fo),
        ],
        air: K.fan(M, party, 1),
      }),
      scene({
        actors: [
          monkIdle(M, 1, true),
          ...party.map((b, i) => ally(b, 0.45 + 0.15 * i, K.shared(b, 57, 1.4, prng(611 + i)))),
          plain(fo),
        ],
        air: K.fan(M, party, 1.6),
      }),
      scene({
        Z: 2.4,
        actors: [monkIdle([125, 128], 0.85, true)],
        air: limitRing([125, 128], 2.4),
      }),
    ],
    captions: [
      "the cast: the gold elite edge on the Monk, the hand glow, and the source: one bright point gathering 46 u over the Monk's head, where no pour starts from. The party stands where it stands",
      "the land, the fan: from the source a soft tapered band runs to every party member's chest at once, narrow at the top, 7 u at the chest, and each chest blooms (7.2 u for 57). One sky for the whole party",
      "the settle: the bands fade upward into the source and the source goes out; the blooms and settles stay, no pools, because nothing poured straight down. The Monk's hand is banked: the dark disc and gold rim",
      "the price at 2.4x: the banked hand for 20 s, the rim thinning as the time runs, board A's mark with Light of Deliverance's own seconds. Nothing on the ground, nothing on the bar from the body's side",
    ],
  });
}

// 6 Healing Burst --------------------------------------------------------------------
{
  const rnd = prng(700);
  const M = /** @type {Pt} */ ([55, 158]);
  const T = /** @type {Pt} */ ([140, 122]);
  const p1 = /** @type {Pt} */ ([205, 165]);
  const p2 = /** @type {Pt} */ ([225, 95]);
  const fo = /** @type {Pt} */ ([95, 100]);
  rows.push({
    name: "Healing Burst: 5 energy, 0.75 s, 6 s, one ally 100, then the rest of the party in earshot for Divine Favor's 38; Smiting banked 20 s",
    elite: true,
    beats: [
      scene({
        actors: [
          monk(M, T, rnd, 0.6, 0, true),
          plain(T, C.friend, 0.3),
          plain(p1, C.friend, 0.6),
          plain(p2, C.friend, 0.7),
          plain(fo),
        ],
      }),
      scene({
        ground: K.spill(T, 350, 0.3),
        actors: [
          monkIdle(M, 0, true),
          ally(T, 0.3, K.heal(T, 100, 0.9, rnd)),
          ally(p1, 0.6, K.shared(p1, 38, 0.4, prng(701))),
          plain(p2, C.friend, 0.7),
          plain(fo),
        ],
      }),
      scene({
        ground: K.spill(T, 350, 0.62),
        actors: [
          wear(monkIdle(M, 1, true), K.shared(M, 38, 1.1, prng(704))),
          ally(T, 0.65, K.heal(T, 100, 1.5, rnd)),
          ally(p1, 0.68, K.shared(p1, 38, 1.3, prng(702))),
          ally(p2, 0.78, K.shared(p2, 38, 1.1, prng(703))),
          plain(fo),
        ],
      }),
      scene({
        Z: 0.35,
        ground: K035.spill([125, 118], 350, 1.05),
        actors: [
          ally([125, 118], 0.7, K035.heal([125, 118], 100, 1.4, rnd)),
          ...[
            [60, 150],
            [180, 70],
            [210, 160],
            [40, 80],
            [120, 190],
            [230, 110],
            [90, 55],
          ].map((b, i) =>
            ally(
              /** @type {Pt} */ (b),
              0.7,
              K035.shared(/** @type {Pt} */ (b), 38, 1.1, prng(710 + i)),
            ),
          ),
          plain([15, 200]),
          plain([240, 20]),
        ],
      }),
    ],
    captions: [
      "the cast, 0.75 s: the gold edge, the hand glow toward the ally at 30%. Two more party members in view and a foe near the Monk; nothing on the ground",
      "the land: the 9.6 u pour on the ally (100 on the ladder), and from the ally's feet the spill runs, the one wave on the board that goes to earshot, 350 u: it leaves the view. The first party member it crosses blooms small",
      "the settle: the ally's full heal, and every other party member the wave crossed blooms 6.1 u for the 38 of Divine Favor, the Monk included, not the target (paid once); the foe gets nothing. Hand banked 20 s",
      "the reach at 0.35 px/u: the wave at 350 u round the healed ally, a full party inside it blooming small, two foes crossed and dark. The splash is party only (hits: party), the wave does not care and runs through everyone",
    ],
  });
}

// 7 Healing Ribbon ------------------------------------------------------------------
{
  const rnd = prng(800);
  const M = /** @type {Pt} */ ([45, 160]);
  const T = /** @type {Pt} */ ([148, 125]);
  const a = /** @type {Pt} */ ([98, 162]);
  const b = /** @type {Pt} */ ([208, 168]);
  const c = /** @type {Pt} */ ([222, 90]);
  rows.push({
    name: "Healing Ribbon: 10 energy, 1 s, 5 s, one other ally 92, and two more within nearby (81 u) for 82",
    beats: [
      scene({
        actors: [
          monk(M, T, rnd),
          plain(T, C.friend, 0.3),
          plain(a, C.friend, 0.5),
          plain(b, C.friend, 0.45),
          plain(c, C.friend, 0.6),
        ],
      }),
      scene({
        actors: [
          monkIdle(M),
          ally(T, 0.3, K.heal(T, 92, 0.9, rnd)),
          plain(a, C.friend, 0.5),
          plain(b, C.friend, 0.45),
          plain(c, C.friend, 0.6),
        ],
        air: K.ribbon(T, a, 0.75) + K.ribbon(T, b, 0.6),
      }),
      scene({
        actors: [
          monkIdle(M),
          ally(T, 0.62, K.heal(T, 92, 1.5, rnd)),
          ally(a, 0.78, K.shared(a, 82, 1.1, prng(801))),
          ally(b, 0.72, K.shared(b, 82, 1.0, prng(802))),
          plain(c, C.friend, 0.6),
        ],
        air: K.ribbon(T, a, 1.5) + K.ribbon(T, b, 1.4),
      }),
      scene({
        Z: 1.9,
        actors: [
          ally([90, 135], 0.6, K19.heal([90, 135], 92, 1.5, rnd)),
          ally([190, 150], 0.75, K19.shared([190, 150], 82, 1.1, prng(803))),
        ],
        air: K19.ribbon([90, 135], [190, 150], 1.4),
      }),
    ],
    captions: [
      "the cast: the hand glow toward the ally at 30%. Three more allies stand within 81 u of them; the Ribbon will tie two, the two it hits first, and the catalog's maxTargets is 2",
      "the land: the 8.9 u pour on the target (92), and from the target's chest two ribbons run, soft bands lifting through an arc to two allies' chests, a bright head on each. Not from the Monk: the heal is shared from the one who got it",
      "the settle: the two tied allies bloom (8.6 u for 82) and settle, no pour and no pool of their own, the ribbons fading from the target outward. The third ally stays dark: two ribbons, never three",
      "at 1.9x: the ribbon is a band, not a thread. Healing Light's return and the Seed's sharing are motes on a line; the ribbon is a continuous soft arc 4.5 u wide with a white core, lifted 14 u at its middle. One is a path, this is cloth",
    ],
  });
}

// 8 Infuse Health -------------------------------------------------------------------
{
  const rnd = prng(900);
  const M = /** @type {Pt} */ ([78, 152]);
  const A = /** @type {Pt} */ ([172, 120]);
  rows.push({
    name: "Infuse Health: 10 energy, 0.25 s, no recharge; the Monk gives up half their current health and the ally is healed 129% of it",
    beats: [
      scene({ actors: [monk(M, A, rnd, 0.5), plain(A, C.friend, 0.2)] }),
      scene({
        actors: [
          wear(monkIdle(M, 0, false, 0.5), K.hollow(M, 1)),
          ally(A, 0.2, K.shared(A, 320, 0.3, rnd)),
        ],
        air: K.infuse(M, A, 14, 0.8),
      }),
      scene({
        actors: [
          wear(monkIdle(M, 0, false, 0.5), K.hollow(M, 0.4)),
          ally(A, 0.85, K.shared(A, 320, 1.3, rnd)),
        ],
        air: K.infuse(M, A, 14, 1.5),
      }),
      scene({
        actors: [wear(monkIdle(M, 0, false, 0.5), K.hollow(M, 1)), plain(A, C.friend, 1)],
        air: K.infuse(M, A, 14, 1.2, 0.35),
      }),
    ],
    captions: [
      "the hand, a quarter second: the glow barely forms and the bar is half full before it shows. The Monk at full health, the ally at 20%. The fastest cast on the board has almost no cast to draw",
      "the land, the infuse: a 14 u band of light from the Monk's chest straight across to the ally's, its head running the gap, no sky, no pour. Behind it the hollow opens at the Monk's heart and the Monk's bar is cut in half",
      "the settle: the band fades from the Monk's side toward the ally, the ally wears the ladder's top bloom (14 u, the biggest shared bloom) with the settle and a pool; the hollow dims over a second. Half a Monk, whole an ally",
      "the miss: Infuse on a full ally. The Monk still pays (the hollow, the halved bar), the band runs faint, fills nothing. Plays nothing today: no heal means no hit, and the frame does not carry the caster's sacrifice",
    ],
  });
}

// 9 Signet of Rejuvenation -----------------------------------------------------------
{
  const rnd = prng(1000);
  const M = /** @type {Pt} */ ([62, 152]);
  const A = /** @type {Pt} */ ([158, 122]);
  rows.push({
    name: "Signet of Rejuvenation: no energy, 1 s, 8 s, one ally 63, and 63 more if they are casting or attacking",
    beats: [
      scene({
        actors: [
          wear(/** @type {Actor} */ ({ x: M[0], y: M[1], team: C.friend, cast: 0.6, health: 0.9 })),
          plain(A, C.friend, 0.4),
        ],
        air: K.sign(M, A, 0.6),
      }),
      scene({
        actors: [monkIdle(M), ally(A, 0.4, K.heal(A, 63, 0.9, rnd))],
        air: K.sign(M, A, 1.3),
      }),
      scene({ actors: [monkIdle(M), ally(A, 0.6, K.heal(A, 63, 1.5, rnd))] }),
      scene({
        actors: [
          monkIdle(M),
          castingAlly(
            A,
            0.4,
            0.5,
            mark(K.doubledPour(A, 11.9, 1) + K.bloom(A, 1, 1, 8), K.pool(A, 11.9, 1)),
          ),
        ],
      }),
    ],
    captions: [
      "the cast, the sign: no energy, so no gathering glow on the hand; instead the hand draws a soft 4 u circle in the air, white-hearted, closed when the bar fills. A signet's cast in this family is a sign, never a gather",
      "the land: the sign closes and fades, and the ladder's bottom pour, 7 u for 63, lands on the ally with a bloom. From here it is Orison's shape; the sign on the Monk is what said signet",
      "the settle: the plain settle and pool of a 63 heal. Eight seconds to the next sign",
      "the case: the ally is mid-cast (or swinging), so the signet heals twice, 126 together: the second breath, a taller white core inside an 11.9 u pour and an 8 u bloom, one size up. Two heal events, one skill",
    ],
  });
}

// 10 Restore Life -------------------------------------------------------------------
{
  const rnd = prng(1100);
  const M = /** @type {Pt} */ ([100, 138]);
  const D = /** @type {Pt} */ ([152, 150]);
  const h = K.hand(M, D);
  rows.push({
    name: "Restore Life: 10 energy, 4 s, 8 s, touch; the ally stands up where they fell with 56% health and 80% energy",
    beats: [
      scene({
        actors: [monk(M, D, rnd, 0.3), corpse(D, C.friend, mark(K.vigil(D, 0.3, prng(1101), h)))],
        air: K.touch(M, D, rnd, 0.6, false),
      }),
      scene({
        actors: [monk(M, D, rnd, 1), rising(D, 0.6, prng(1102), 0.56)],
        air: K.touch(M, D, rnd, 1.2, false),
      }),
      scene({ actors: [monkIdle(M), rising(D, 1.35, prng(1103), 0.56)] }),
      scene({
        actors: [monk(M, D, rnd, 0.95), corpse(D, C.friend, mark(K.vigil(D, 0.95, prng(1104), h)))],
        air: K.touch(M, D, rnd, 1, false),
      }),
    ],
    captions: [
      "the hand, 4 s: the Monk kneels to the corpse, the palm flash where the hand meets it (board A's touch, undoubled), and from the palm the vigil begins: motes falling onto the corpse, a pool gathering under it",
      "the land, the rise: a 14 u white column stands on the corpse and the body stands up inside it, the grey ellipse fading as the upright body appears, the biggest bloom on the board (11 u) on its chest. The palm's light goes out",
      "the settle: the column fades, the risen ally stands at 56% with the settle running the whole body and a 12 u wave on the floor round their feet. The energy is the bar's, not the art's: nothing blue is drawn",
      "the build-up: at 3.8 s of 4 the vigil is at its brightest, a dozen motes and a full pool, the one slow mark in Healing Prayers. Anyone watching the corpse saw it coming for four seconds; that is the point of a 4 s cast",
    ],
  });
}

// 11 Resurrection Chant ----------------------------------------------------------------
{
  const rnd = prng(1200);
  const M = /** @type {Pt} */ ([48, 160]);
  const D = /** @type {Pt} */ ([172, 128]);
  rows.push({
    name: "Resurrection Chant: 10 energy, 6 s, 15 s, half spell range (210 u); the ally stands with the Monk's current health and 29% energy",
    beats: [
      scene({
        actors: [
          wear(monk(M, D, rnd, 0.3), mark(K.word(M, 0.8))),
          corpse(D, C.friend, mark(K.vigil(D, 0.3, prng(1201)))),
        ],
        air: K.gather(D, 40),
      }),
      scene({
        actors: [wear(monk(M, D, rnd, 1), mark(K.word(M, 1))), rising(D, 0.6, prng(1202), 0.7, 10)],
      }),
      scene({ actors: [monkIdle(M, 0, false, 0.7), rising(D, 1.35, prng(1203), 0.7, 10)] }),
      scene({ actors: [monkIdle(M, 0, false, 0.12), rising(D, 1.35, prng(1204), 0.12, 10)] }),
    ],
    captions: [
      "the cast, 6 s, at range: the chant is Word of Healing's two arcs from the Monk's mouth, repeating through the cast, and over the corpse the sky mark, a bright point 40 u up, with the vigil's motes falling from it",
      "the land: the Monk is still finishing the chant when the column comes down, a 10 u pour from the sky point onto the corpse and the rise inside it. The one resurrection with a pour: the light came from above, not a hand",
      "the settle: the risen ally stands with the Monk's own bar, 70% here, both the same height. The chant gives what the chanter has",
      "the case: a Monk at 12% chants, and the ally stands at 12%. The same column, the same bloom, two bars nearly empty: the art does not read the number, the bars do, and they match. Fifteen seconds to chant again",
    ],
  });
}

// 12 Renew Life --------------------------------------------------------------------
{
  const rnd = prng(1300);
  const M = /** @type {Pt} */ ([98, 140]);
  const D = /** @type {Pt} */ ([150, 150]);
  const a1 = /** @type {Pt} */ ([52, 100]);
  const a2 = /** @type {Pt} */ ([222, 105]);
  const fo = /** @type {Pt} */ ([215, 190]);
  const h = K.hand(M, D);
  rows.push({
    name: "Renew Life: 15 energy, 4 s, 5 s, touch; the ally stands with 50% health and 17% energy, and every ally in earshot is healed 115",
    beats: [
      scene({
        actors: [
          monk(M, D, rnd, 0.5),
          corpse(D, C.friend, mark(K.vigil(D, 0.5, prng(1301), h))),
          plain(a1, C.friend, 0.5),
          plain(a2, C.friend, 0.4),
          plain(fo),
        ],
        air: K.touch(M, D, rnd, 0.8, false),
      }),
      scene({
        ground: K.spill(D, 350, 0.25),
        actors: [
          monk(M, D, rnd, 1),
          rising(D, 0.65, prng(1302), 0.5),
          ally(a1, 0.5, K.shared(a1, 115, 0.3, prng(1303))),
          plain(a2, C.friend, 0.4),
          plain(fo),
        ],
        air: K.touch(M, D, rnd, 1.2, false),
      }),
      scene({
        ground: K.spill(D, 350, 0.55),
        actors: [
          wear(monkIdle(M), K.shared(M, 115, 1.1, prng(1304))),
          rising(D, 1.35, prng(1305), 0.72),
          ally(a1, 0.78, K.shared(a1, 115, 1.3, prng(1306))),
          ally(a2, 0.68, K.shared(a2, 115, 1.0, prng(1307))),
          plain(fo),
        ],
      }),
      scene({
        Z: 0.35,
        ground: K035.spill([125, 118], 350, 1.05),
        actors: [
          rising([125, 118], 1.3, prng(1310), 0.72, 14, 0.35),
          ...[
            [60, 150],
            [180, 70],
            [210, 160],
            [40, 80],
            [120, 190],
            [230, 110],
            [112, 128],
          ].map((b, i) =>
            ally(
              /** @type {Pt} */ (b),
              0.8,
              K035.shared(/** @type {Pt} */ (b), 115, 1.1, prng(1320 + i)),
            ),
          ),
          plain([15, 200]),
          plain([240, 20]),
        ],
      }),
    ],
    captions: [
      "the hand, 4 s: the Monk's palm on the corpse and the vigil from the palm, as Restore Life's; two allies and a foe stand in view, in earshot. Up to the land the two touch resurrections are the same picture",
      "the land: the rise, and this time the floor answers: the spill runs out from the corpse's feet toward earshot, 350 u, the first ally it crosses already blooming (10.4 u for 115). The one that heals the living has a wave",
      "the settle: the risen ally stands at 50% and takes the 115 too (includesCentre), the Monk blooms as an ally in earshot, both others bloom and settle, the foe is crossed and dark. No banked hand: this costs energy, not skills",
      "the reach at 0.35 px/u: the 350 u wave round the risen ally, the party inside it blooming: Healing Burst's picture (row 6) with a rising body at the centre instead of a pour, and allies, not party: a spirit would bloom too",
    ],
  });
}

// ---- the board --------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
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
    checkCaption(ri, bi, row.captions[bi] ?? "");
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi] ?? "", ri * 10 + bi + 1)}</g>`;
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

/** The kit on a floor: a Heal Area spilling over two allies, a Monk with the hollow infusing a third, a body rising. */
const kitOn = (/** @type {Rnd} */ rnd) => {
  const M = /** @type {Pt} */ ([70, 150]),
    a1 = /** @type {Pt} */ ([40, 115]),
    a2 = /** @type {Pt} */ ([112, 118]),
    I = /** @type {Pt} */ ([170, 185]),
    D = /** @type {Pt} */ ([215, 110]);
  return scene({
    ground: K.spill(M, 40, 1.1),
    actors: [
      wear(monkIdle(M, 0, false, 0.5), K.heal(M, 150, 1.4, rnd), K.hollow(M, 0.8)),
      ally(a1, 0.7, K.shared(a1, 150, 1.1, rnd)),
      ally(a2, 0.8, K.shared(a2, 150, 1.2, rnd)),
      ally(I, 0.6, K.shared(I, 320, 1.0, rnd)),
      rising(D, 0.75, rnd, 0.5),
    ],
    air: K.infuse(M, I, 14, 1.3),
  });
};

{
  const floors = /** @type {Array<[string, { fill: string, dark: string, light: string }]>} */ ([
    [
      "heavenly ground #e8dfc8: the spill's wave goes to the floor's value and only its white core line carries; the blooms' hearts and the hollow's dark disc read. On this floor the hollow is the strongest mark",
      HEAVENLY,
    ],
    [
      "snow #7d8a8e: the wave reads by its core line and the sheet inside it barely; the rising body's column reads white on grey. The infuse band's core carries, its halo does not",
      SNOW,
    ],
    [
      "wet sand #878472: the warmest pale floor, the spill's glow nearly the floor's own hue; the core line and the blooms are the whole picture, and they are enough",
      WET_SAND,
    ],
    [
      "Training Ground grass #353926: light on dark is this family's easy case; the wave, the sheet, the band, the column and every mote read. The hollow is the one mark that is weaker here",
      TRAIN,
    ],
  ]);
  extraRow(
    rows.length,
    "Floors: the kit on the heavenly ground, snow, wet sand and Training Ground grass",
    floors.map(([cap, floor], i) => [kitOn(prng(2001 + i)), cap, floor]),
  );
}

{
  const rnd = prng(3000);
  const trio = /** @type {Pt[]} */ ([
    [45, 125],
    [125, 125],
    [205, 125],
  ]);
  const friends = /** @type {Pt[]} */ ([
    [45, 140],
    [85, 95],
    [120, 160],
    [160, 110],
  ]);
  const foes = /** @type {Pt[]} */ ([
    [190, 170],
    [215, 85],
    [235, 135],
    [200, 40],
  ]);
  extraRow(
    rows.length + 1,
    "Reads apart: the three ring heals at game zoom, the band against the thread, the 4v4 at game zoom, the rain against the fan",
    [
      [
        scene({
          Z: 1,
          ground:
            K1.spill(trio[0] ?? [0, 0], 40, 1.1) +
            K1.spill(trio[1] ?? [0, 0], 40, 1.1) +
            K1.circle(trio[2] ?? [0, 0], 40, 1.2) +
            K1.spill(trio[2] ?? [0, 0], 40, 1.1),
          actors: [
            wear(
              /** @type {Actor} */ ({
                x: trio[0]?.[0] ?? 0,
                y: trio[0]?.[1] ?? 0,
                team: C.friend,
                health: 0.9,
              }),
              K1.heal(trio[0] ?? [0, 0], 150, 1.4, rnd),
            ),
            /** @type {Actor} */ ({
              x: trio[1]?.[0] ?? 0,
              y: trio[1]?.[1] ?? 0,
              team: C.friend,
              health: 0.5,
            }),
            wear(
              /** @type {Actor} */ ({
                x: trio[2]?.[0] ?? 0,
                y: trio[2]?.[1] ?? 0,
                team: C.friend,
                health: 0.9,
              }),
              K1.heal(trio[2] ?? [0, 0], 150, 1.4, rnd),
            ),
          ],
          air: K1.ring(trio[1] ?? [0, 0], 1.3),
        }),
        "at game zoom, 1 px/u: Heal Area (left) is a pour on the Monk and the wave; Healing Ring (middle) a tube round a dark Monk; Karei's (right) the pour, the wave and the drawn line. Three ground marks, three reads",
        STUDY,
      ],
      [
        scene({
          actors: [
            wear(monkIdle([60, 150], 0, false, 0.5), K.hollow([60, 150], 0.9)),
            ally([150, 120], 0.6, K.shared([150, 120], 320, 1.0, rnd)),
            ally([215, 170], 0.7, K.heal([215, 170], 104, 1.4, rnd)),
          ],
          air:
            K.infuse([60, 150], [150, 120], 14, 1.2) +
            K.returnMotes([215, 170], [60, 150], rnd, 0.8),
        }),
        "the band against the thread: Infuse Health's 14 u band from the Monk's chest (top) and Healing Light's three energy motes running back to the Monk's hand (bottom). A band is life given; motes on a line are something returning",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...friends.map((b, i) =>
              wear(
                /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.5 + 0.1 * i }),
                K1.heal(b, 66, 1.2 + 0.1 * i, prng(3100 + i)),
              ),
            ),
            ...foes.map(
              (b) => /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.foe, health: 0.8 }),
            ),
          ],
        }),
        "4v4 at game zoom: a Heal Party lands. Four thin pours on four friends at once, the foes dark; at 14 px bodies the four pours together are the read, no one pour is. Nothing on the ground between them",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: [
            ...[
              [40, 150],
              [75, 105],
              [110, 160],
            ].map((b, i) =>
              wear(
                /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.6 }),
                K1.heal(/** @type {Pt} */ (b), 66, 1.3, prng(3200 + i)),
              ),
            ),
            /** @type {Actor} */ ({ x: 165, y: 175, team: C.friend, health: 0.9, elite: true }),
            ...[
              [175, 100],
              [215, 150],
              [240, 95],
            ].map((b, i) =>
              wear(
                /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.6 }),
                K1.shared(/** @type {Pt} */ (b), 57, 1.1, prng(3210 + i)),
              ),
            ),
          ],
          air: K1.fan(
            [165, 175],
            [
              [175, 100],
              [215, 150],
              [240, 95],
            ],
            1.1,
          ),
        }),
        "at game zoom: Heal Party's rain (left), three straight pours from nowhere; Light of Deliverance's fan (right), three bands from one point over the elite Monk. Parallel is the party; a fan is the elite",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(4000);
  const b = /** @type {Pt} */ ([125, 128]);
  const M = /** @type {Pt} */ ([125, 132]);
  const a1 = /** @type {Pt} */ ([85, 152]);
  const a2 = /** @type {Pt} */ ([162, 112]);
  const T = /** @type {Pt} */ ([110, 130]);
  const p1 = /** @type {Pt} */ ([190, 165]);
  const p2 = /** @type {Pt} */ ([40, 95]);
  extraRow(rows.length + 2, "The stack, reduced motion, no caster in view, and the rise close", [
    [
      scene({
        Z: 2.4,
        actors: [
          wear(
            /** @type {Actor} */ ({
              x: b[0],
              y: b[1],
              team: C.friend,
              health: 0.7,
              enchanted: true,
            }),
            K2.lamp(b, "spark"),
            K2.shared(b, 150, 1.0, rnd),
            K2.upkeep(b),
          ),
        ],
        air: limitRing(b, 2.4),
      }),
      "the stack at 2.4x: a Vigorous Spirit wearer crossed by a Heal Area. The lamp sits heart-side, the shared bloom on the chest's centre, the brass ring and upkeep mote outside both; the bloom's halo stops inside r+6",
      STUDY,
    ],
    [
      scene({
        ground: K.spill(M, 40, 1),
        actors: [
          wear(monkIdle(M, 0, false, 0.9), K.heal(M, 150, 1, prng(4001))),
          ally(a1, 0.7, K.shared(a1, 150, 1, prng(4002))),
          ally(a2, 0.8, K.shared(a2, 150, 1, prng(4003))),
        ],
      }),
      "reduced motion: a Heal Area held. The wave stands at its full 40 u, the pour and the blooms at full size, the motes where they are; nothing runs, grows or fades. The picture says what happened; the motion was only how",
      STUDY,
    ],
    [
      scene({
        ground: K.spill(T, 350, 0.45),
        actors: [
          ally(T, 0.6, K.heal(T, 100, 1.3, rnd)),
          ally(p1, 0.7, K.shared(p1, 38, 1.0, prng(4004))),
          ally(p2, 0.8, K.shared(p2, 38, 1.1, prng(4005))),
        ],
      }),
      "no caster in view: a Healing Burst from a Monk off screen. The pour on the ally and the wave from their feet are drawn from the hit, the Monk's hand and banked hand are not; nothing is drawn toward an edge. Everything here is at the hits",
      STUDY,
    ],
    [
      scene({
        Z: 2.4,
        actors: [rising([125, 120], 0.8, rnd, 0.56, 14, 2.4)],
      }),
      "the rise at 2.4x: the grey ellipse at a fifth, the body at four fifths, the 14 u column with a narrower taller white core, the 11 u bloom opening, the settle climbing, the 12 u wave at the feet. The team ring returns with the body",
      STUDY,
    ],
  ]);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Holy (Monk Healing Prayers) shared heals and resurrections: signature study for Monk slice 3 of #5273, board C, 1.4 px/unit, Monk left",
    13,
  ) +
  text(
    LEFT,
    38,
    "a shared heal runs along the floor and every body it crosses blooms; a party is rained on; Infuse is the Monk's own light; a resurrection rises",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 (wave line, column, hearts) · light #ffe9b0 (wave, bands, blooms) · mote #ffd978 (vigil, settle) · glow #f0d890 (pools) · hollow #2b2924, rim #e8c060",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "spill: 8 u band to the reach (40 adjacent, 81 nearby, 350 earshot), 0.6 s out, 0.4 s fade · shared bloom 4 u + 1 per 18 health, cap 14 · ring tube 22 u · fan 46 u up",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "infuse: ladder width, 0.3 s across, hollow 1 s · sign 4 u over the hand · vigil: pool, 4-12 falling motes · rise: 14 u column, 11 u bloom, 12 u wave · no edge, ray, red, blue",
    10,
    C.inkDim,
  ) +
  `</svg>`;

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const { out, bytes } = render("5273-holy-party-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
