// The Spirit bindings study board: Ritualist slice of #5273, Communing board
// A, the binding rituals: Pain, Anguish, Shadowsong, Dissonance,
// Disenchantment, Wanderlust, Shelter, Union, Displacement, Earthbind,
// Soothing and Restoration. The first Ritualist board, so it sets the
// family language the later boards extend: THE BIND LAYS A CHAIN, THE
// SPIRIT CONDENSES FROM ASH AND SETTLES ONTO ITS STANCE, IT WEARS ITS KIND
// AT THE CHEST, IT PAYS IN ASH, AND IT LEAVES ON THE WIND. Row 0 is the
// idea, then a row of four per skill (the bind, the arrival, the work, the
// departure), then the floors, the reads-apart row (the twelve marks at
// game zoom, the three stances beside a nature spirit and a bone minion, the
// arrival beside the Necromancer's rise, the three ends) and the stack with
// the reduced-motion stills. The shapes live in `spirit-study-vocab.mjs`;
// `node scripts/assets/5273-spirit-bindings-study.mjs` writes
// docs/art/5273-spirit-bindings-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ritualist.ts and statuses/ritualist.ts at rank 12
// (spiritBody: level a + 0.8 (b - a), 20 health a level):
//   pain              5e 1.5s 30s  level 6.6, 126 s, shot 25 piercing every 2 s, no on-hit
//   anguish          25e 1.5s 30s  level 5.8,  39 s, shot 17; a hexed target takes a second 17 piercing hit
//   shadowsong       15e 2s   30s  level 5,    30 s, shot 17; on hit Blind 5 s (status-applied)
//   dissonance       25e 2s   30s  level 6.6,  22 s, shot 17; on hit interrupt (interrupted)
//   disenchantment   25e 3s   30s  level 6.6,  35 s, shot 17; on hit remove 1 enchantment (status-removed)
//   wanderlust    E  10e 3s   45s  level 6.6,  54 s, shot 0; a standing target: knocked-down 2 s, the spirit sacrifices 54
//   shelter          25e 5s   45s  level 6.6,  54 s, aura on allies in 850: attack damage capped at 10%; the spirit pays 51 (health-lost)
//   union            15e 3s   45s  level 6.6,  54 s, aura on allies: -15 damage and -15 life steal; pays 15
//   displacement     15e 3s   45s  level 8.2,  54 s, aura on allies: 75% block against all; pays 60
//   earthbind        15e 3s   45s  level 8.2,  39 s, aura on foes: knockdowns last at least 3 s; pays 30
//   soothing         25e 5s   60s  level 6.6,  39 s, aura on foes: adrenaline gain halved; pays nothing
//   restoration      10e 3s   45s  level 8.2,  30 s, on its end: resurrect allies in 850 at 41% health (resurrected)
import { C, f, line, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { KINDS, spiritVocab } from "./spirit-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./spirit-study-vocab.mjs").Kind} Kind */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritVocab(S);
const { u, BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir, at } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const VIOLET = "#a77bff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** Deterministic PRNG per panel. */
const prng = (/** @type {number} */ seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, enchanted?: boolean, down?: boolean, fade?: number }} Actor
 */

/** A player body at `S` px/unit with what it wears: feet marks, the body, over marks, rings, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const W = spiritVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) {
    s += W.ellipse([x + 3 * Z, y + 3 * Z], r * 1.1, r * 0.5, C.shadow, 0.4);
    s += W.ellipse([x, y], r * 1.2, r * 0.55, C.body, 1);
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 1.2 + 1.5 * Z)}" ry="${f(r * 0.55 + 1.5 * Z)}" fill="none" stroke="${o.team}" stroke-width="${f(2 * Z)}"/>`;
  } else s += W.player([x, y], o.team);
  s += o.over ?? "";
  if (o.enchanted) s += W.ringAt([x, y], r + 4 * Z, "#dfe7f1", 1.2 * Z, 0.7);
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
      const a = (i / 6) * V.TAU + V.TAU / 12;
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
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** A spirit's health bar: the renderer's, over the ghost's head. @param {Pt} b @param {number} health @param {number} Z */
const spiritBar = (b, health, Z) => {
  const top = b[1] - 32 * Z,
    w = 28 * Z,
    h = 3.5 * Z;
  return (
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * health)}" height="${f(h)}" fill="${BAR_FILL}"/>`
  );
};

/** A panel scene: ground art, bodies back to front, then air art. Spirits are passed as air or ground already drawn. @param {{ ground?: string, actors: Actor[], mid?: string, air?: string, Z?: number }} o */
const scene = (o) => {
  const Z = o.Z ?? S;
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, Z);
  s += o.mid ?? "";
  s += o.air ?? "";
  return s;
};

/** A floating number as the renderer's, for the frame's amount. @param {Pt} p @param {string} txt @param {string} [col] @param {number} [size] */
const float = (p, txt, col = "#ff7b72", size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="2" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([42, 156]);
const SPOT = /** @type {Pt} */ ([118, 128]); // where the spirit stands: 420 range is off-panel, this is the cast's end
const FOE = /** @type {Pt} */ ([208, 78]);
const ALLY = /** @type {Pt} */ ([200, 168]);
const D_SPOT = dir(CASTER, SPOT);
const D_FOE = dir(SPOT, FOE);
const D_ALLY = dir(SPOT, ALLY);
const FRIEND = C.friend;
const HAND = (/** @type {Pt} */ c, /** @type {Pt} */ d) => V.step(at(c, 0, -4), d, R * 0.8);

/** @typedef {{ name: string, beats: string[], captions: string[] }} Row */
/** @type {Row[]} */
const rows = [];

// ---- row 0: the family ---------------------------------------------------------------
{
  const rnd = prng(7);
  const bindP = scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: 0.6 }],
    air: V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 0.6, "growing", rnd),
  });
  const arriveP = scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: 1 }],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 1, "released", rnd) +
      V.arrive("pain", SPOT, D_FOE, FRIEND, 0.55, rnd),
  });
  const standP = scene({
    actors: [],
    air:
      V.spirit("pain", [52, 150], [1, -0.2], FRIEND) +
      V.spirit("shelter", [128, 150], [1, -0.2], FRIEND) +
      V.spirit("restoration", [204, 150], [1, -0.2], FRIEND) +
      ctext(52, 194, "one stake: shoots", 8, C.inkDim) +
      ctext(128, 194, "three: holds", 8, C.inkDim) +
      ctext(204, 194, "the urn: is spent", 8, C.inkDim),
  });
  const leaveP = scene({
    actors: [],
    air:
      V.depart("pain", [70, 150], [1, -0.2], FRIEND, 0.55, rnd) +
      V.spirit("shelter", [180, 150], [1, -0.2], FRIEND, { lit: true }) +
      V.crumble([180, 150], 6, 0.6, rnd) +
      float([180, 100], "-51", "#ff7b72"),
  });
  rows.push({
    name: "The family: the bind lays a chain, the spirit condenses from ash and settles onto its stance, pays in ash, leaves on the wind",
    beats: [bindP, arriveP, standP, leaveP],
    captions: [
      `the bind: a binding ritual is a long cast (1.5 to 5 s). From the caster's hand a chain is laid link by link toward the ground where the spirit will stand, ash rising off the hand. Six links at the full cast. The cast bar and the hand glow are the renderer's.`,
      `the arrival: the cast releases, the chain snaps taut and a stake takes the ground; where the spirit will stand, ash gathers INWARD from a ring and the figure condenses from above, settling onto its stance. Nothing rises from the ground: that is the Necromancer's.`,
      `the stance tells the job before any mark does: one stake and a chain in front of a spirit that SHOOTS; three stakes around a spirit that HOLDS an aura over its ground; an urn under the one that SPENDS itself. The figure, its wisp and its range ring are #4428's and #3306's, untouched.`,
      `the departure and the price: an ended spirit thins and its ash drifts up and away on the wind, leaving its stakes and a grey sprinkle for a breath. A spirit that pays for its aura sheds ash off its torso, its chest mark lit for that beat, with the renderer's float.`,
    ],
  });
}

// ---- rows 1 to 12: the twelve --------------------------------------------------------

/**
 * @typedef {{ kind: Kind, title: string, castS: number, work: (rnd: () => number) => string, workCap: string,
 *   depart: (rnd: () => number) => string, departCap: string, arriveCap?: string }} Def
 */

/** The bind panel for a kind: the caster mid-cast, the chain laid as far as the cast has run. @param {Kind} kind @param {number} castS @param {() => number} rnd */
const bindPanel = (kind, castS, rnd) => {
  const t = castS >= 5 ? 0.45 : castS >= 3 ? 0.6 : 0.85;
  return scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: t }],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, t, "growing", rnd) +
      V.stance(kind, SPOT, D_FOE, 0, 0.35),
  });
};
/** The arrival panel: the spirit three quarters condensed on its stance, the chain just snapped taut. @param {Kind} kind @param {() => number} rnd */
const arrivePanel = (kind, rnd) =>
  scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: 1 }],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 1, "released", rnd) +
      V.arrive(kind, SPOT, KINDS[kind].stance === "shot" ? D_FOE : D_ALLY, FRIEND, 0.8, rnd),
  });

/** A shot spirit standing with its shot in the air toward the foe. @param {Kind} kind @param {number} t @param {boolean} [lit] */
const shooting = (kind, t, lit = false) =>
  V.spirit(kind, SPOT, D_FOE, FRIEND, { lit }) +
  spiritBar(SPOT, 0.9, S) +
  (t < 1 ? V.shot(V.handOf(SPOT, D_FOE), at(FOE, 0, -4), t) : "");

const bindCap = (/** @type {string} */ numbers, /** @type {string} */ rest) =>
  `the bind: ${numbers}. ${rest}`;
const arriveCapShot = `the arrival: ash gathers inward and the figure settles onto its one stake, the chain snapping taut as the cast bar empties. The renderer sees a new body with the look binding-spirit and no appear event: the arrival plays on first sight, as the risen's rise does.`;
const arriveCapAura = `the arrival: the same condensing, onto three stakes. The range ring (850 u, the renderer's) leaves the panel at once; the stance is what tells the aura spirit from the shooter at any zoom. The ring brightens on hover as it does today.`;

/** @type {Def[]} */
const defs = [
  {
    kind: "pain",
    title: "Pain: the plain shot, 25 piercing every 2 s for 126 s",
    castS: 1.5,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7 }],
        air: shooting("pain", 1) + V.land(FOE, SPOT, rnd) + float(at(FOE, 0, -24), "-25"),
      }),
    workCap: `the work: the spirit's shot is a weapon blow from a creature (cause weapon, skillId undefined), the dart the renderer already flies for binding-spirit. Pain carries nothing but damage: an ash puff where it lands and the renderer's float. A miss, a block or an obstruction: no puff.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air: V.depart("pain", SPOT, D_FOE, FRIEND, 0.7, rnd),
      }),
    departCap: `the departure, expired: at 126 s the body leaves the snapshot with no event at all (expiry is silent in the sim); the renderer plays the wind at the body's last position, as the risen's vanish does on a body gone without a death. The stakes and the ash stay a breath.`,
  },
  {
    kind: "anguish",
    title: "Anguish: 17, and a second 17 piercing hit on a hexed target, 39 s",
    castS: 1.5,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.55, hexed: true }],
        air:
          shooting("anguish", 1, true) +
          V.land(FOE, SPOT, rnd) +
          V.secondShard(FOE, SPOT) +
          float(at(FOE, -10, -24), "-17") +
          float(at(FOE, 14, -34), "-17"),
      }),
    workCap: `the work: a hexed target takes two damage events in the one weapon message. The second shard, two ash splinters with a core edge either side of the land, draws ONLY on the second damage event; the hex ring on the target is the renderer's. One event: Pain's plain puff.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.9 }],
        air: V.depart("anguish", SPOT, D_FOE, FRIEND, 0.5, rnd, { snapped: true }),
      }),
    departCap: `the departure, killed: a spirit at 116 health dies to a death event; the wind plays with its chain snapped, three loose links on the ground. Killed and expired read as one family end; the snapped links are the only difference, for whoever is watching.`,
  },
  {
    kind: "shadowsong",
    title: "Shadowsong: 17, Blind 5 s on hit, level 5, 30 s flat",
    castS: 2,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7 }],
        air:
          shooting("shadowsong", 1, true) +
          V.land(FOE, SPOT, rnd) +
          V.ashBlind(FOE, rnd) +
          float(at(FOE, 0, -24), "-17"),
      }),
    workCap: `the work: a band of ash across the target's eyes on the status-applied blind in the shot's message, half a second, beside the renderer's Blind cue; the chest's shut eye lights for the beat. A shot that lands on an already-blind target applies again and the band plays again.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air: V.depart("shadowsong", SPOT, D_FOE, FRIEND, 0.85, rnd),
      }),
    departCap: `the departure: Shadowsong lives a flat 30 s at every rank. The last frames of the wind: the figure nearly gone, the three nearest flakes still lit pale, the stake and its slack chain the last to fade. No corpse: a spirit leaves nothing (ADR-0035).`,
  },
  {
    kind: "dissonance",
    title: "Dissonance: 17, interrupts on hit, 22 s",
    castS: 2,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7, cast: 0.6 }],
        air:
          shooting("dissonance", 1, true) +
          V.land(FOE, SPOT, rnd) +
          V.brokenChord(FOE) +
          float(at(FOE, 0, -30), "interrupted", "#dfe7f1", 9),
      }),
    workCap: `the work: the broken chord, a chain across the target's hands snapped at the middle with a core flash, on the interrupted event in the shot's message; the renderer's float and sound beside it. A shot on a target not casting carries no interrupted event: the plain puff only.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air: V.depart("dissonance", SPOT, D_FOE, FRIEND, 0.3, rnd),
      }),
    departCap: `the departure, early: 22 s is the shortest Communing spirit; its wind begins the same. Rebinding Dissonance while one stands: the old one is a body leaving (the sim's rule, no event), the new one a body arriving elsewhere; two winds, two arrivals, never joined by time.`,
  },
  {
    kind: "disenchantment",
    title: "Disenchantment: 17, removes one enchantment on hit, 35 s",
    castS: 3,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7 }],
        air:
          shooting("disenchantment", 1, true) +
          V.land(FOE, SPOT, rnd) +
          V.tornRing(FOE, 0.5) +
          float(at(FOE, 0, -24), "-17"),
      }),
    workCap: `the work: the torn ring, an enchant ring with a bite out of it sliding off the target, on the status-removed event in the shot's message (the stripped enchantment's id). Nothing to strip: no event, the plain puff. The renderer's own enchant ring winks out as it does today.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air: V.depart("disenchantment", SPOT, D_FOE, FRIEND, 0.7, rnd),
      }),
    departCap: `the departure: a shot spirit's end is the same whatever it carried; its mark fades with the figure. What stays apart is the stance: one stake for the six shooters, so a player who sees stakes being left behind knows which kind of spirit just ended.`,
  },
  {
    kind: "wanderlust",
    title:
      "Wanderlust (elite): shot 0; a standing target is knocked down 2 s and the spirit sacrifices 54; 54 s",
    castS: 3,
    work: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7, down: true, over: V.pin(FOE) }],
        air:
          shooting("wanderlust", 1, true) +
          V.crumble(SPOT, 6, 0.5, rnd) +
          float(at(SPOT, 0, -40), "-54") +
          float(at(FOE, -30, -36), "knocked down", "#dfe7f1", 9),
      }),
    workCap: `the work: the blow deals nothing; on a standing target the message carries knocked-down on the foe and a sacrifice on the spirit itself (lose-health with no recipient falls on the hitter). The pin at the foe's feet keys on knocked-down; the ash off the spirit on the sacrifice. A moving target: nothing.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air:
          V.depart("wanderlust", SPOT, D_FOE, FRIEND, 0.6, rnd, { snapped: true }) +
          V.ashPile(SPOT, 14, rnd),
      }),
    departCap: `the departure, spent: at 132 health Wanderlust pays for two knockdowns and dies on the third, a death event. The wind with the snapped chain, over the ash its payments already left. The elite rim and sigil on the skill are the renderer's; the spirit wears no gold.`,
  },
  {
    kind: "shelter",
    title:
      "Shelter: allies in range take at most 10% of max health from an attack; the spirit pays 51 a time; 54 s",
    castS: 5,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.75 },
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.9 },
        ],
        air:
          V.spirit("shelter", SPOT, D_ALLY, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.6, S) +
          V.crumble(SPOT, 7, 0.6, rnd) +
          float(at(SPOT, 0, -40), "-51") +
          float(at(ALLY, 0, -24), "-48"),
      }),
    workCap: `the work: a capped hit lands on the ally as plain damage (the cap is applied before the amount, nothing marks it); the spirit's health-lost with statusId shelter is the payment. The art is at the spirit only: the roof lit, ash off the torso. A thread to the ally is CUT: nothing on the frame names which hit.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.5 }],
        air:
          V.depart("shelter", SPOT, D_ALLY, FRIEND, 0.5, rnd, { snapped: true }) +
          V.ashPile(SPOT, 16, rnd),
      }),
    departCap: `the departure, spent: at 132 health Shelter pays twice and dies on the third hit, a death. Three stakes stay a breath on a wide ash pile, the sign of an aura spirit that spent itself. The ally's bar stops being capped with no event; its next full hit is the tell.`,
  },
  {
    kind: "union",
    title:
      "Union: allies in range take 15 less damage and 15 less life steal; the spirit pays 15 a time; 54 s",
    castS: 3,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.75 },
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.9 },
        ],
        air:
          V.spirit("union", SPOT, D_ALLY, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.85, S) +
          V.crumble(SPOT, 3, 0.6, rnd) +
          float(at(SPOT, 0, -40), "-15") +
          float(at(ALLY, 0, -24), "-9"),
      }),
    workCap: `the work: the smallest payment and the most frequent. Three flakes, not seven: the crumble's count is the payment's size band (15 three, 30 five, 51 and 60 seven), read from the health-lost amount on the spirit, so Union under a pressured ally reads as a steady fine drift of ash.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.6 }],
        air: V.depart("union", SPOT, D_ALLY, FRIEND, 0.75, rnd),
      }),
    departCap: `the departure, expired: 54 s. Union most often lives out its time: eight payments leave it at 12 health. The wind over a modest pile. Shelter and Union stand the same way and end the same way; the chest mark (the roof, the two links) is the only tell, by design: they do one job.`,
  },
  {
    kind: "displacement",
    title:
      "Displacement: allies in range block 75% of attacks; the spirit pays 60 a block; level 8.2, 54 s",
    castS: 3,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.8 },
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.9 },
        ],
        air:
          V.spirit("displacement", SPOT, D_ALLY, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.65, S) +
          V.crumble(SPOT, 7, 0.6, rnd) +
          float(at(SPOT, 0, -40), "-60") +
          `<path d="M ${f(ALLY[0] - R * 1.1)} ${f(ALLY[1] - R * 0.2)} A ${f(R * 1.3)} ${f(R * 1.3)} 0 0 1 ${f(ALLY[0] + R * 0.2)} ${f(ALLY[1] - R * 1.3)}" fill="none" stroke="#dfe7f1" stroke-width="2.5" opacity="0.9"/>` +
          float(at(ALLY, 0, -26), "blocked", "#dfe7f1", 9),
      }),
    workCap: `the work: two events in two messages: attack-blocked on the ally (the renderer's guard beat, #5392, as it is) and health-lost displacement on the spirit (the crumble, the shifted bars lit). Not joined: the epic bans a timing join and the frame carries no link. Each plays where it happened.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.8 }],
        air:
          V.depart("displacement", SPOT, D_ALLY, FRIEND, 0.45, rnd, { snapped: true }) +
          V.ashPile(SPOT, 14, rnd),
      }),
    departCap: `the departure, spent: at 164 health Displacement pays for two blocks and dies on the third, a death. The most-watched end in the game: when the stakes stand alone on their pile, the allies are unguarded. The three stakes and the pile hold at game zoom; the figure never needed to.`,
  },
  {
    kind: "earthbind",
    title:
      "Earthbind: foes in range stay knocked down at least 3 s; the spirit pays 30 a time; level 8.2, 39 s",
    castS: 3,
    work: (rnd) =>
      scene({
        actors: [
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.7, down: true, over: V.pin(FOE, 1.3) },
        ],
        air:
          V.spirit("earthbind", SPOT, D_FOE, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.8, S) +
          V.crumble(SPOT, 5, 0.6, rnd) +
          float(at(SPOT, 0, -40), "-30") +
          float(at(FOE, -36, -36), "knocked down 3 s", "#dfe7f1", 9),
      }),
    workCap: `the work: the foe's knocked-down event carries durationSeconds 3 (a plain knockdown is 2): the pin at the feet is drawn taller for 3 and more, from the frame's number, never from the aura's presence. The payment is health-lost earthbind on the spirit, the anchor lit, five flakes.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.7 }],
        air: V.depart("earthbind", SPOT, D_FOE, FRIEND, 0.7, rnd),
      }),
    departCap: `the departure, expired: 39 s. Earthbind faces the foes, so its one reaching arm points at them while it stands; the aura spirit of foes stands as the aura spirits of allies do, on three stakes. Which side it works for is its mark, not its stance.`,
  },
  {
    kind: "soothing",
    title: "Soothing: foes in range gain adrenaline half as fast; the spirit pays nothing; 39 s",
    castS: 5,
    work: (rnd) =>
      scene({
        actors: [
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.9 },
          { x: at(FOE, -40, 60)[0], y: at(FOE, -40, 60)[1], team: C.foe, health: 0.9 },
        ],
        air:
          V.spirit("soothing", SPOT, D_FOE, FRIEND) +
          spiritBar(SPOT, 1, S) +
          V.ashPile(SPOT, 0, rnd),
      }),
    workCap: `the work: nothing on the frame, ever. The slower adrenaline is a status on the foe that sends no event, pays nothing and is not walked by ownStatusesOf today. Soothing's whole look is its standing: the lull at the chest, three stakes, full health. Anything more would be invented.`,
    depart: (rnd) =>
      scene({
        actors: [],
        air: V.depart("soothing", SPOT, D_FOE, FRIEND, 0.6, rnd),
      }),
    departCap: `the departure, expired: 39 s, and Soothing has full health unless a foe shot it: the only Communing spirit whose end is nearly always the clock. The wind, three stakes, no pile. It is also the one whose end a Warrior feels and cannot see: out of scope for this board.`,
  },
  {
    kind: "restoration",
    title:
      "Restoration: when it ends, allies in range are raised at 41% health; level 8.2, 30 s flat",
    castS: 3,
    arriveCap: `the arrival: onto the urn. The one Communing spirit with no stake: it is not bound to hold its ground, it is set down to be spent. The urn's mouth holds a faint green, the renderer's SPIRIT_GREEN; it is the only standing glow in the family, and it says the spirit is a charge.`,
    work: (rnd) =>
      scene({
        actors: [
          { x: 206, y: 84, team: FRIEND, health: 0.41 },
          { x: 176, y: 192, team: FRIEND, health: 0.41 },
        ],
        air:
          V.burst(
            SPOT,
            [
              [206, 84],
              [176, 192],
            ],
            0.75,
            rnd,
          ) +
          float([206, 38], "raised", "#7ee787", 9) +
          float([176, 146], "raised", "#7ee787", 9),
      }),
    workCap: `the work is its end: killed, destroyed or expired, the sim bursts: a resurrected event per raised ally, logged with the OWNER as source, skill ritualist.restoration, no area. The urn tips at the body's last seen position; ash runs along the ground to each raised body (its id is in the event).`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.3, down: true }],
        air: V.depart("restoration", SPOT, D_ALLY, FRIEND, 0.6, rnd) + V.urn(SPOT, 0, D_ALLY, 0.6),
      }),
    departCap: `the departure with nobody to raise: a burst that raises nobody sends nothing, and the body leaves without an event. The wind over an upright urn: the charge was never spent. A corpse out of the 850 range stays down, as the sim says. Nothing is drawn at the owner.`,
  },
];

defs.forEach((d, i) => {
  const rnd = prng(100 + i * 17);
  const stanceCap = KINDS[d.kind].stance === "shot" ? arriveCapShot : arriveCapAura;
  const castT = d.castS >= 5 ? "45%" : d.castS >= 3 ? "60%" : "85%";
  const numbers = {
    pain: "5 energy, 1.5 s, 30 s recharge",
    anguish: "25 energy, 1.5 s, 30 s recharge",
    shadowsong: "15 energy, 2 s, 30 s recharge",
    dissonance: "25 energy, 2 s, 30 s recharge",
    disenchantment: "25 energy, 3 s, 30 s recharge",
    wanderlust: "10 energy, 3 s, 45 s recharge, elite",
    shelter: "25 energy, 5 s, 45 s recharge",
    union: "15 energy, 3 s, 45 s recharge",
    displacement: "15 energy, 3 s, 45 s recharge",
    earthbind: "15 energy, 3 s, 45 s recharge",
    soothing: "25 energy, 5 s, 60 s recharge",
    restoration: "10 energy, 3 s, 45 s recharge",
  }[d.kind];
  rows.push({
    name: d.title,
    beats: [bindPanel(d.kind, d.castS, rnd), arrivePanel(d.kind, rnd), d.work(rnd), d.depart(rnd)],
    captions: [
      bindCap(
        numbers,
        `The chain at ${castT} of the cast: ${String(d.castS)} s lays its six links at ${String(Math.round((6 / d.castS) * 10) / 10)} a second, so a long ritual is visibly slower to lay. The stance shows faint where the spirit will stand. Interrupted, the links drop loose and the ash blows off the hand.`,
      ),
      d.arriveCap ?? stanceCap,
      d.workCap,
      d.departCap,
    ],
  });
});

// ---- layout ----------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the bind", "the arrival", "the work", "the departure"];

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

/** The kit on a floor: a shot spirit mid-arrival, an aura spirit paying, the urn, the pin, the broken chord, the bind. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const a = /** @type {Pt} */ ([48, 120]);
  const b = /** @type {Pt} */ ([126, 128]);
  const c = /** @type {Pt} */ ([204, 118]);
  const foe = /** @type {Pt} */ ([200, 196]);
  const cst = /** @type {Pt} */ ([44, 198]);
  return scene({
    actors: [
      { x: foe[0], y: foe[1], team: C.foe, bar: false, down: true, over: V.pin(foe) },
      { x: cst[0], y: cst[1], team: FRIEND, bar: false, cast: 0.6 },
    ],
    air:
      V.arrive("pain", a, [1, 0], FRIEND, 0.6, rnd, rimmed) +
      V.spirit("shelter", b, [1, 0], FRIEND, { lit: true }) +
      V.crumble(b, 7, 0.6, rnd, rimmed) +
      V.spirit("restoration", c, [1, 0], FRIEND) +
      V.bind(HAND(cst, [1, -0.4]), cst, [1, -0.4], 0.6, "growing", rnd, rimmed) +
      V.brokenChord([126, 196]),
  });
};
extraRow(
  rows.length,
  "Floors: the kit (the arrival, the payment, the urn, the pin, the broken chord, the bind) on the palest and darkest shipped floors",
  [
    [
      kitOn(false),
      `heavenly ground ${HEAVENLY.fill}: the ash is darker than the floor here, and reads as ash should; the iron chain and stakes are the family's best mark on pale stone. The core flashes lean on their green halo. Nothing is lost.`,
      HEAVENLY,
    ],
    [
      kitOn(false),
      `wet sand ${WET_SAND.fill}: the risk. Ash shares the sand's value; the ash-dark corner on every flake and the iron under every chain carry the kit. The ghost's green is #4428's answer to this floor already, and the marks sit on it, not on the sand.`,
      WET_SAND,
    ],
    [
      kitOn(true),
      `Training Ground grass ${TRAIN.fill}: ash is paler than the floor, so every flake takes the pale rim (#5289), the one rule the kit has for a dark floor. The chain's lit edge does the chain's work; the stakes read by their lit face. Crumble and arrival both hold.`,
      TRAIN,
    ],
    [
      kitOn(true),
      `the hall ${HALL.fill}, the darkest floor: the family's best. Rimmed ash against near-black reads as ash from across the arena, and the three-stake stance is a clear triangle. The urn nearly goes, its green mouth carries it: the standing glow earns its place here.`,
      HALL,
    ],
  ],
);

{
  // Apart from each other, at game zoom: the twelve marks on ghosts at 1 px/u.
  const V1 = spiritVocab(1);
  const kinds = /** @type {Kind[]} */ (Object.keys(KINDS));
  let marks = "";
  kinds.forEach((k, i) => {
    const x = 32 + (i % 6) * 38,
      y = 70 + Math.floor(i / 6) * 90;
    marks += V1.spirit(k, [x, y], [1, -0.2], FRIEND);
    marks += ctext(x, y + 16, k.slice(0, 7), 7, C.inkDim);
  });
  const apart = scene({ Z: 1, actors: [], air: marks });
  // The three stances beside a nature spirit and a bone minion, at game zoom.
  const kin = scene({
    Z: 1,
    actors: [{ x: 32, y: 120, team: FRIEND, bar: false }],
    air:
      V1.spirit("pain", [74, 120], [1, 0], FRIEND) +
      V1.spirit("shelter", [116, 120], [1, 0], FRIEND) +
      V1.spirit("restoration", [158, 120], [1, 0], FRIEND) +
      V1.stag([200, 120], FRIEND) +
      V1.minion([236, 120], FRIEND) +
      ctext(32, 150, "player", 7, C.inkDim) +
      ctext(116, 150, "the three stances", 7, C.inkDim) +
      ctext(200, 150, "nature", 7, C.inkDim) +
      ctext(236, 150, "risen", 7, C.inkDim),
  });
  // The arrival beside the Necromancer's rise.
  const rnd = prng(31);
  const riseVsArrive = scene({
    actors: [],
    air:
      V.arrive("pain", [70, 150], [1, 0], FRIEND, 0.55, rnd) +
      V.ellipse([180, 150], u(14), u(5), SPIRIT.smoke, 0.8) +
      V.minion([180, 150], FRIEND) +
      line(
        [
          [168, 118],
          [160, 104],
        ],
        SPIRIT.bone,
        u(1.1),
        0.9,
      ) +
      line(
        [
          [192, 118],
          [200, 104],
        ],
        SPIRIT.bone,
        u(1.1),
        0.9,
      ) +
      line(
        [
          [180, 112],
          [181, 96],
        ],
        SPIRIT.bone,
        u(1.1),
        0.9,
      ) +
      ctext(70, 196, "Spirit: inward, settles", 8, C.inkDim) +
      ctext(180, 196, "Dark: up, out of the pool", 8, C.inkDim),
  });
  // The three ends.
  const ends = scene({
    actors: [],
    air:
      V.depart("pain", [48, 150], [1, 0], FRIEND, 0.6, rnd) +
      V.depart("shelter", [126, 150], [1, 0], FRIEND, 0.6, rnd, { snapped: true }) +
      V.burst([204, 150], [[214, 206]], 0.6, rnd) +
      ctext(48, 196, "expired", 8, C.inkDim) +
      ctext(126, 150 + 46, "killed", 8, C.inkDim) +
      ctext(204, 196, "spent: the burst", 8, C.inkDim),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the twelve at game zoom, the stances beside a nature spirit and a bone minion, the arrival beside the rise, the three ends",
    [
      [
        apart,
        `the twelve at 1 px/u on the shipped ghost. The marks are 6 u glyphs: at this size a player reads the STANCE (one stake, three, the urn) at a glance and the mark on hover, when the range ring brightens too. Six shooters, five holders, one urn; the marks separate kinds within a stance.`,
        STUDY,
      ],
      [
        kin,
        `a player, the three stances, the Ranger's nature spirit (gold, an animal, a halo) and the Necromancer's risen (bone, a dark rib gap, violet smoke at the feet). Spirit is green-grey and chained to the ground; nothing gold, bone or violet is in the kit. The player is the team-ringed disc.`,
        STUDY,
      ],
      [
        riseVsArrive,
        `the arrival beside the rise. The risen grows UP out of a violet pool with bone splinters flying OUT. The spirit condenses INWARD from a ring of ash and settles DOWN onto its stakes. Opposite directions, opposite smoke: ash falls, never pools.`,
        STUDY,
      ],
      [
        ends,
        `the three ends: expired (silent, the body leaves), killed (a death event, the chain snapped), spent (Restoration's burst, resurrected events). One wind for all three; the snapped links and the tipped urn are the differences, each from a real event.`,
        STUDY,
      ],
    ],
  );
}

{
  // The stack: three aura spirits over one ally, three payments in a tick.
  const rnd = prng(77);
  const a = /** @type {Pt} */ ([60, 150]),
    b = /** @type {Pt} */ ([126, 128]),
    c = /** @type {Pt} */ ([190, 150]);
  const stack = scene({
    actors: [
      { x: 126, y: 198, team: FRIEND, health: 0.6 },
      { x: 232, y: 70, team: C.foe, health: 0.9 },
    ],
    air:
      V.spirit("shelter", a, [1, 0.3], FRIEND, { lit: true }) +
      V.crumble(a, 7, 0.6, rnd) +
      float(at(a, 0, -40), "-51") +
      V.spirit("union", b, [0, 1], FRIEND, { lit: true }) +
      V.crumble(b, 3, 0.6, rnd) +
      float(at(b, 0, -40), "-15") +
      V.spirit("displacement", c, [-1, 0.3], FRIEND) +
      float([126, 170], "-27", "#ff7b72"),
  });
  // Reduced motion: the arrival as a still, the wind as a still.
  const rm1 = scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: 1 }],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 1, "released", rnd) +
      V.spirit("pain", SPOT, D_FOE, FRIEND, { lit: true }),
  });
  const rm2 = scene({
    actors: [],
    air:
      V.spirit("shelter", SPOT, D_ALLY, FRIEND, { lit: true, a: 0.5 }) +
      V.ashPile(SPOT, 12, rnd) +
      float(at(SPOT, 0, -40), "-51"),
  });
  // The interrupted bind.
  const stopped = scene({
    actors: [{ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: 0.5 }],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 0.5, "stopped", rnd) +
      float(at(CASTER, 0, -36), "interrupted", "#dfe7f1", 9),
  });
  extraRow(rows.length + 2, "The stack, reduced motion, and the bind that fails", [
    [
      stack,
      `the stack: Shelter, Union and Displacement over one ally. One hit: Shelter and Union both pay in the same step, two crumbles at two spirits, two floats; Displacement did not block this one and stands still. The ally shows one reduced number. Nothing joins the three: each payment is its own event.`,
      STUDY,
    ],
    [
      rm1,
      `reduced motion, the arrival: no gathering ash, no settling. The cast releases to the taut chain and the stake, and the spirit is simply standing on its stance with the mark lit for one frame. The renderer's bob is already 0 under reduced motion (#4428).`,
      STUDY,
    ],
    [
      rm2,
      `reduced motion, the price and the wind: no falling flakes; the payment is the mark lit and the float, and the pile grows by its band. The departure is the figure at half alpha for the vanish seconds, then gone, with the stakes and the pile left.`,
      STUDY,
    ],
    [
      stopped,
      `the bind interrupted: the cast's stopped beat. The laid links drop loose on the ground where the chain was and the ash blows off the hand; nothing arrives. A cast over the spirit cap, or with the same spirit standing, is the sim's business before any message, and draws nothing.`,
      STUDY,
    ],
  ]);
}

if (longCaptions.length > 0) {
  throw new Error(
    `captions over the ${String(CAPTION_LINES)}-line budget:\n  ${longCaptions.join("\n  ")}`,
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Ritualist slice, Communing board A: the binding rituals. A chain is laid, ash settles, ash pays",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Ghost, wisp, ring, bars, floats, cues are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (flakes, puff, band) · ash dark ${SPIRIT.ashDark} (flake corner) · ash pale ${SPIRIT.ashPale} (rim on dark floors) · iron ${SPIRIT.iron} (chain, stake, urn, marks) · iron lit ${SPIRIT.ironLit} (edges)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, the core only on a payoff beat · not in the kit: gold ${SPIRIT.gold} (nature), bone ${SPIRIT.bone}, violet ${SPIRIT.smoke} (risen), team blue, red`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, spirit 12.5 u · mark 6 u · stakes 5 u, one 13 u ahead or three 15 u around · links 3 u, six a bind · flakes 1 to 2.5 u, 3/5/7 a payment · arrival ring 26 u · wind 0.5 s`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-bindings-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
