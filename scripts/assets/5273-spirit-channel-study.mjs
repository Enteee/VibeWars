// Study board for #5620: Channeling board F, the spirits and the weapon
// spells (Ritualist slice of #5273). Eleven skills: Gaze of Fury, Bloodsong,
// Destruction, Agony; Signet of Spirits; Weapon of Aggression, Splinter
// Weapon, Warmonger's Weapon, Wailing Weapon, Nightmare Weapon and Weapon of
// Fury.
//
// The board chains on boards A to E through `spirit-channel-vocab.mjs`,
// which sets Channeling's hurt: THE SHARD. Board A's shot in the air and one
// splinter of ash standing in the foe at the land, only where the message
// names a foe. A spirit's shot (Fury, Bloodsong), the shards out of a blown
// urn (Destruction), a pinch at each foe an aura hurt (Agony), a blade's
// rider (Splinter, Warmonger's, Wailing, Nightmare). Restoration's mend runs
// along the ground and climbs an ally; Channeling's shard goes out flat and
// lands on a foe.
//
// Every number is the catalog's at rank 12 (`catalog/ritualist.ts`,
// `statuses/ritualist.ts`), not the wiki's. A family row, eleven skill rows
// (four beats each), then the floors, two reads-apart rows, the stack and
// the reduced-motion stills.
//
//   node scripts/assets/5273-spirit-channel-study.mjs
//
// writes docs/art/5273-spirit-channel-study.png.

import { C, f, panel, prng, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { spiritChannelVocab } from "./spirit-channel-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./spirit-channel-vocab.mjs").Channeler} Channeler */
/** @typedef {import("./spirit-channel-vocab.mjs").Rider} Rider */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritChannelVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const HURT = "#ff7b72";
const HEAL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritChannelVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  s += Wz.player([x, y], o.team);
  s += o.over ?? "";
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

/** A panel scene: ground art, bodies back to front, then air art. @param {{ ground?: string, actors: Actor[], mid?: string, air?: string, Z?: number }} o */
const scene = (o) => {
  const Z = o.Z ?? S;
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, Z);
  s += o.mid ?? "";
  s += o.air ?? "";
  return s;
};

/** A floating number as the renderer's, for the frame's amount. @param {Pt} p @param {string} txt @param {string} [col] @param {number} [size] */
const float = (p, txt, col = HURT, size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="0.6" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;
/** The small corner note every panel carries. @param {string} s */
const note = (s, y = 206) => text(8, y, s, 8, C.inkDim);

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([46, 156]); // the Ritualist
const SP = /** @type {Pt} */ ([112, 96]); // the spirit it calls
const FOE = /** @type {Pt} */ ([206, 150]); // a foe in range
const FOE2 = /** @type {Pt} */ ([214, 76]); // a second foe
const BEARER = /** @type {Pt} */ ([126, 160]); // the ally who wears the weapon spell
const VICTIM = /** @type {Pt} */ ([206, 150]); // the foe the bearer strikes
const FRIEND = C.friend;
const FOE_TEAM = C.foe;
const D0 = /** @type {Pt} */ ([110, 116]); // Destruction, for the stills

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster. @param {Partial<Actor>} [extra] */
const caster = (extra = {}) =>
  /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.8, ...extra });
/** A foe at `p`. @param {Pt} p @param {Partial<Actor>} [extra] */
const foe = (p, extra = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: FOE_TEAM, health: 0.75, ...extra });
/** The bearer. @param {Partial<Actor>} [extra] */
const bearer = (extra = {}) =>
  /** @type {Actor} */ ({ x: BEARER[0], y: BEARER[1], team: FRIEND, health: 0.7, ...extra });
/** A channeler standing with its bar. @param {Channeler} kind @param {Pt} b @param {number} health @param {{ lit?: boolean, lift?: number }} [o] */
const chanAt = (kind, b, health, o = {}) =>
  V.chanSpirit(kind, b, [1, 0.25], FRIEND, o) + spiritBar(b, health, S);
/** The bind at the caster's feet, board A's cast. @param {number} t @param {import("./spirit-study-vocab.mjs").Rnd} rnd */
const bindAt = (t, rnd) =>
  V.bind(V.handOf(CASTER, dir(CASTER, SP)), CASTER, dir(CASTER, SP), t, "growing", rnd);

// ---- row 0: the family ---------------------------------------------------------------

{
  const rnd = prng(5);
  // the shard, close: board A's shot in the air, one splinter at the land
  const Z = 2.4;
  const VZ = spiritChannelVocab(Z);
  const from = /** @type {Pt} */ ([30, 120]);
  const fo = /** @type {Pt} */ ([180, 140]);
  const shardClose = scene({
    Z,
    actors: [{ x: fo[0], y: fo[1], team: FOE_TEAM, health: 0.6, over: VZ.shardIn(fo, from, rnd) }],
    mid: VZ.shot(from, [96, 128], 1),
    air:
      ctext(70, 40, "in the air: board A's shot", 8, C.inkDim) +
      ctext(150, 206, "the land: one shard in the rim", 8, C.inkDim),
  });
  // the four channelers, close
  const Z2 = 2.0;
  const VZ2 = spiritChannelVocab(Z2);
  /** @type {Channeler[]} */
  const four = ["fury", "bloodsong", "destruction", "agony"];
  const marks = four
    .map((k, i) => {
      const b = /** @type {Pt} */ ([36 + i * 60, 150]);
      return (
        VZ2.chanSpirit(k, b, [0, 1], FRIEND, {}) +
        ctext(b[0], 200, V.CHANNELERS[k].mark.replace("the ", ""), 7.5, C.inkDim)
      );
    })
    .join("");
  const channelers = scene({
    actors: [],
    mid: marks,
    air: ctext(125, 24, "one stake, one stake, the lid, three stakes", 8, C.inkDim),
  });
  // the six tags, close
  const Z3 = 3.4;
  const VZ3 = spiritChannelVocab(Z3);
  /** @type {Rider[]} */
  const six = ["aggression", "splinter", "warmongers", "wailing", "nightmare", "fury"];
  const tags = six
    .map((k, i) => {
      const p = /** @type {Pt} */ ([46 + (i % 3) * 80, 70 + Math.floor(i / 3) * 86]);
      return (
        VZ3.riderTag(k, p, 1, i === 3) +
        ctext(
          p[0],
          p[1] + 26,
          `${k === "warmongers" ? "warmonger's" : k}: ${V.RIDERS[k].mark.replace("the ", "")}`,
          8,
          C.inkDim,
        )
      );
    })
    .join("");
  const tagsPanel = scene({ actors: [], mid: tags });
  // mend versus shard: board E's run along the ground, board F's shard out flat
  const a1 = /** @type {Pt} */ ([200, 92]);
  const c1 = /** @type {Pt} */ ([40, 92]);
  const c2 = /** @type {Pt} */ ([40, 176]);
  const f2 = /** @type {Pt} */ ([200, 176]);
  const versus = scene({
    actors: [
      { x: c1[0], y: c1[1], team: FRIEND, health: 0.8, bar: false },
      { x: a1[0], y: a1[1], team: FRIEND, health: 0.5, bar: false },
      { x: c2[0], y: c2[1], team: FRIEND, health: 0.8, bar: false },
      { x: f2[0], y: f2[1], team: FOE_TEAM, health: 0.6, bar: false, over: V.shardIn(f2, c2, rnd) },
    ],
    mid: V.handRun(c1, a1, 1, rnd) + V.shot(V.handOf(c2, [1, 0]), [130, 168], 1),
    air:
      ctext(125, 40, "E: the mend runs on the ground, climbs an ally", 8, C.inkDim) +
      ctext(125, 130, "F: the shard flies flat, stands in a foe", 8, C.inkDim),
  });
  rows.push({
    name: "The family: Channeling's hurt is board A's shard, and it lands only where the message names a foe",
    beats: [shardClose, channelers, tagsPanel, versus],
    captions: [
      `The shard: board A's shot in the air (the ash dart with the core head), and at the land one splinter of ash ${String(V.SHARD_LEN)} u long standing in the foe's near rim, ${String(V.SHARD_DROP)} u under the body centre, with its core edge and a puff of ash. Straight, single and grey: never a jagged line. It stops at the chest; nothing reaches r+8.`,
      "The four channelers on boards A and C's stances: Fury and Bloodsong are shooters on one stake, Destruction stands on board C's lidded urn (Life's), Agony is an aura on three. The marks are board A's grammar, a 6 by 6 u iron glyph on the 4.2 u ash disc: the crossed shards, the cup, the star, the pinch. Measured at game zoom in row 13.",
      "The six tags, board B's grammar (a 5 u glyph on the 3.6 u disc) off board B's two-link cuff: the spur (Aggression), the fan (Splinter), the stop (Warmonger's), the cry (Wailing), lit here as on its payoff, the crescent (Nightmare), the rising bars (Fury). One band for all six: the tag names the skill.",
      "Two directions. Board E's heal (top) leaves the hand, runs on the floor and climbs an ally. Board F's hurt (bottom) leaves the spirit or the blade, flies flat through the air and stands in a foe. No new hue: the grey ash and the core, the family's, carry both.",
    ],
  });
}

// ---- the spirit rows -------------------------------------------------------------

{
  const rnd = prng(101);
  const OLD = /** @type {Pt} */ ([112, 100]);
  // 1 Gaze of Fury
  rows.push({
    name: "Gaze of Fury: destroy the target allied spirit; a Spirit of Fury (level 8, 17 a blow, 54 s) stands where it stood",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), foe(FOE)],
        mid:
          V.spirit("shelter", OLD, [1, 0.25], FRIEND, {}) +
          spiritBar(OLD, 0.7, S) +
          V.lay(V.handOf(CASTER, dir(CASTER, OLD)), V.chest(OLD), 0.6, "growing", rnd),
        air: note("10 energy, 2 s cast, 20 s recharge; target: the allied spirit"),
      }),
      scene({
        actors: [caster(), foe(FOE)],
        mid: V.turn("shelter", OLD, [1, 0.25], FRIEND, 0.5, rnd),
        air: note("the cast message: creature-destroyed, spent"),
      }),
      scene({
        actors: [caster(), foe(FOE)],
        mid:
          V.turn("shelter", OLD, [1, 0.25], FRIEND, 1, rnd) +
          spiritBar(OLD, 1, S) +
          V.ashPile(OLD, 4, rnd),
        air: note("Fury standing; the old mark at its feet, fading"),
      }),
      scene({
        actors: [caster(), foe(FOE, { over: V.shardIn(FOE, V.handOf(OLD, dir(OLD, FOE)), rnd) })],
        mid: chanAt("fury", OLD, 0.95, { lit: true }),
        air:
          float([FOE[0], FOE[1] - 36], "-17") + note("its own weapon message: damage on the foe"),
      }),
    ],
    captions: [
      "The cast (10 energy, 2 s, 20 s recharge) is aimed at an allied spirit, so it takes board B's lay along the facing (CastFrame.facing is turned to the target), the chain laid toward the spirit's chest, not board A's bind at the caster's feet. The cast hook, on the caster's cast message.",
      "The turn, on the cast message's creature-destroyed (spentId, ImpactFrame.spent): the old spirit thins on its spot and its mark is knocked off and thrown, while Fury condenses there. It reads as one swap, not an expiry and a summon: the knocked mark is the tell. The old one sends no death, so board A's snapped links never play.",
      "Fury stands on one stake, the shooters' stance, with the crossed shards at its chest; the old mark lies at its feet and fades with the ash. Its arrival is board A's (spiritChanges); the turn plays only with emptyTarget or on spent with no hits, and spentAt must find a spirit already gone: the developer's lookup.",
      "Fury's shot: its own cause weapon message from a body whose skillId is ritualist.gaze-of-fury, board A's shooter. The shard stands in the foe and the crossed shards light. Told from Pain and Anguish by the chest mark alone, as the family wants. 17 is the float's; it never sizes the shard.",
    ],
  });

  // 2 Bloodsong
  rows.push({
    name: "Bloodsong: a level 6.6 shooter for 126 s; its blows deal nothing and steal 21",
    beats: [
      scene({
        actors: [caster({ cast: 0.7 }), foe(FOE)],
        mid: bindAt(0.7, rnd),
        air: note("5 energy, 1.5 s cast, 30 s recharge"),
      }),
      scene({
        actors: [caster(), foe(FOE)],
        mid: V.chanArrive("bloodsong", SP, [1, 0.25], FRIEND, 0.8, rnd),
      }),
      scene({
        actors: [caster(), foe(FOE, { over: V.drink(FOE, V.handOf(SP, dir(SP, FOE)), 0.6, rnd) })],
        mid:
          chanAt("bloodsong", SP, 0.6, { lit: true }) +
          V.shot(V.handOf(SP, dir(SP, FOE)), FOE, 0.98),
        air: float([FOE[0], FOE[1] - 36], "-21") + note("life-stolen on the foe"),
      }),
      scene({
        actors: [caster(), foe(FOE, { over: V.drink(FOE, V.handOf(SP, dir(SP, FOE)), 1, rnd) })],
        mid: chanAt("bloodsong", SP, 0.75, { lit: true }) + V.stealBack(FOE, SP, 0.8, rnd),
        air:
          float([SP[0], SP[1] - 50], "+21", HEAL) +
          note("a heal on the spirit: the steal back runs to it"),
      }),
    ],
    captions: [
      "The cast (5 energy, 1.5 s, 30 s recharge): board A's bind, the chain laid from the hand to the ground ahead of the feet, link by link. Its skill-used targets the caster (onCaster), and the cast hook plays it as every binding ritual's.",
      "The arrival: board A's, on the one-stake shooter's stance, the cup forming at the chest over the last half. Bloodsong has no SPIRIT_KINDS entry today, so it arrives on board A's wind with no stance and no mark: the entry, the stance and the cup are the developer's, on the F1 card.",
      "The shot: its weapon message carries life-stolen on the foe and no damage (a steal emits only life-stolen), so spiritShotOf lands nothing today. A PAYOFF entry for life-stolen is the developer's. The land is the shard and three flakes pulled out of the foe back toward the spirit: the drink. The cup lights.",
      "The steal back: board C's run along the ground from the foe to the spirit, and the mend climbs it, played only when the same message has a heal on the spirit. A spirit at full Health steals with no run back, and that is true. The amounts are the floats'.",
    ],
  });

  // 3 Destruction
  const D = /** @type {Pt} */ ([110, 116]);
  rows.push({
    name: "Destruction: a level 8.2 spirit that does nothing for 30 s; when it leaves, every foe in the area takes 8 a second it lived (max 150)",
    beats: [
      scene({
        actors: [caster({ cast: 0.5 }), foe(FOE), foe(FOE2)],
        mid: bindAt(0.5, rnd),
        air: note("10 energy, 3 s cast, 20 s recharge"),
      }),
      scene({
        actors: [caster(), foe(FOE), foe(FOE2)],
        mid: chanAt("destruction", D, 0.9),
        air: note("alive: the lid shut, nothing leaks"),
      }),
      scene({
        actors: [caster(), foe(FOE), foe(FOE2)],
        mid:
          V.chanDepart("destruction", D, [1, 0.25], FRIEND, 0.4, rnd, { lift: 1 }) +
          V.lidBlown(D, [1, 0.25], [FOE, FOE2], 0.55, rnd),
        air: note("the departure (snapshot) and the burst (its own message)"),
      }),
      scene({
        actors: [
          caster(),
          foe(FOE, { over: V.shardIn(FOE, D, rnd) }),
          foe(FOE2, { over: V.shardIn(FOE2, D, rnd) }),
        ],
        mid: V.lidBlown(D, [1, 0.25], [], 1, rnd) + V.ashPile(D, 8, rnd),
        air: float([FOE[0], FOE[1] - 36], "-150") + float([FOE2[0] - 4, FOE2[1] - 36], "-150"),
      }),
    ],
    captions: [
      "The cast (10 energy, 3 s, 20 s recharge): board A's bind at the caster's feet. Its skill-used targets the caster. The cast message and the burst share the skill and the caster, and the cast is the one with a skill-used: that is how a match tells them apart, never by time.",
      "Alive: board C's lidded urn, Life's stance, with the star at the chest. It does nothing alive, so nothing leaks from under the lid. The star tells it from Life's hourglass; the stance is shared on purpose: both are bursts that wait.",
      "The end: the lid blows off on the departure, a snapshot read, every time (killed, destroyed or expired), and the shards fly flat out of the mouth to each foe the burst message hit. The flight needs urnOf's owner-and-skill join to place the mouth. Life's lid lifts and ash rains up and over; Destruction's is thrown and the shards go out level.",
      "The land: one shard in each foe hit, the star unlit (the spirit is gone). An owner can hold two Destructions, so when the join is not unique the flight is cut and each shard stands alone at its foe. The 150 is the float's and never sizes a thing; the burst's radius is not on the wire, so there is no ring (cut).",
    ],
  });

  // 4 Agony
  const AG = /** @type {Pt} */ ([116, 100]);
  rows.push({
    name: "Agony: a level 6.6 aura spirit for 78 s; each foe in earshot loses 8.6 a second, and the spirit pays the same for each foe hurt",
    beats: [
      scene({
        actors: [caster({ cast: 0.5 }), foe(FOE), foe(FOE2)],
        mid: bindAt(0.5, rnd),
        air: note("10 energy, 3 s cast, 30 s recharge"),
      }),
      scene({
        actors: [caster(), foe(FOE), foe(FOE2)],
        mid: V.chanArrive("agony", AG, [1, 0.25], FRIEND, 0.85, rnd),
      }),
      scene({
        actors: [
          caster(),
          foe(FOE, { over: V.pinch(FOE, 1, rnd) }),
          foe(FOE2, { over: V.pinch(FOE2, 0.6, rnd) }),
        ],
        mid: chanAt("agony", AG, 0.8),
        air:
          float([FOE[0], FOE[1] - 36], "-9") +
          note("a pulse message per foe: health-loss, source the spirit"),
      }),
      scene({
        actors: [caster(), foe(FOE), foe(FOE2)],
        mid:
          chanAt("agony", AG, 0.7, { lit: true }) +
          V.quietCrumble(AG, 0.5, rnd) +
          V.quietCrumble(AG, 0.85, rnd),
        air: note("two payments: health-lost, statusId agony"),
      }),
    ],
    captions: [
      "The cast (10 energy, 3 s, 30 s recharge): board A's bind. The cast and every pulse share ritualist.agony; the cast has onCaster and no hits, so playsAtCaster plays it and the art draws nothing there. Only the cast hook shows the bind.",
      "The arrival: board A's, on three stakes like the holders, with the pinch at the chest. Agony is not in SPIRIT_KINDS: the entry is the developer's. A recast replaces an older Agony in range (aura spirits are replaced), and the old one takes board A's wind.",
      "The prick: each pulse is its own message under ritualist.agony whose source is the spirit, a health-loss hit on the foe (healthLost 1). Two shards close on the chest from both sides and meet in a core point. No flight: a holder does not throw. Keyed on healthLost, never on the amount; board A's flakesFor is not used.",
      "The payment: health-lost with statusId agony on the spirit, no source. Board C's quiet crumble, one flake a payment, and the pinch lights, by adding agony to SPIRIT_PAYMENTS (the developer's). The foes' worn mark needs the aura walk, which ownStatusesOf does not do: cut until it lands.",
    ],
  });
}

// ---- row 5: Signet of Spirits -----------------------------------------------------

{
  const rnd = prng(151);
  const fd = dir(CASTER, [120, 156]);
  rows.push({
    name: "Signet of Spirits (elite): +10.2 Energy if a spirit of any team is in earshot of the caster; none near, no effect, still used",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 })],
        mid: chanAt("agony", SP, 0.8),
        air: note("signet, 1 s cast, 20 s recharge; no art on the cast"),
      }),
      scene({
        actors: [caster({ over: V.gather(CASTER, fd, 0.55, rnd) })],
        mid: chanAt("agony", SP, 0.8),
        air: note("energy true: a spirit stood near"),
      }),
      scene({
        actors: [caster({ over: V.gather(CASTER, fd, 1, rnd) })],
        mid: chanAt("agony", SP, 0.8),
        air: note("the spirit is not lit: which one counted is not sent"),
      }),
      scene({
        actors: [caster()],
        air: note("no spirit near, or at full Energy: nothing"),
      }),
    ],
    captions: [
      "The cast (a signet: no cost, 1 s, 20 s recharge): the renderer's cast bar and nothing of ours. A signet has no hand art in this family, and the read is the payoff, so the cast hook stays empty.",
      "The gather: ash drawn in from a full ring round the caster to the reaching hand, keyed on energy (the cast message's energy-gain on the caster, onCaster). It needs casterBounds. Board E's hand cast rises from below in a half ring before the land; the signet's ring is whole and comes after.",
      "Gathered: the core point forms in the clamped hand (board E's castHand, under r+8). The spirit that counted is not on the wire and a client earshot check copies the sim: no spirit is lit (cut), as board E's Soothing. Told from an Ether sash by the ash and from board A's arrival by having no figure.",
      "No spirit in earshot: no energy-gain, and playsAtCaster still plays the art on onCaster, so the art draws nothing without energy. A caster at full Energy gains nothing and the message carries no energy-gain: nothing either, and that is true.",
    ],
  });
}

// ---- the weapon-spell rows: lay, settle, the payoff, the shed -------------------------

/** The lay from the caster to the bearer's hand. @param {number} t @param {Actor[]} others @param {string} numbers */
const layPanel = (t, others, numbers) => {
  const rnd = prng(201);
  return scene({
    actors: [caster({ cast: t }), bearer(), ...others],
    mid: V.lay(V.handOf(CASTER, dir(CASTER, BEARER)), V.hand(BEARER, VICTIM), t, "growing", rnd),
    air: note(numbers),
  });
};
/** The settle on the bearer. @param {Rider} kind @param {Actor[]} others */
const settlePanel = (kind, others) => {
  const rnd = prng(202);
  return scene({
    actors: [caster(), bearer({ over: V.settleRider(BEARER, VICTIM, kind, 1, rnd) }), ...others],
  });
};
/** The shed on the bearer. @param {Rider} kind @param {Actor[]} others @param {string} n */
const shedPanel = (kind, others, n) => {
  const rnd = prng(203);
  return scene({
    actors: [caster(), bearer({ over: V.shedRider(BEARER, VICTIM, kind, 0.6, rnd) }), ...others],
    air: note(n),
  });
};
const layCap = (/** @type {string} */ numbers) =>
  `The lay (${numbers}): board B's chain from the caster's hand to the bearer's weapon hand, link by link as the cast runs. The cast hook on the caster's cast message, as every weapon spell's.`;
const settleCap = (/** @type {string} */ tagName) =>
  `The settle: board B's land. Ash condenses onto the blade, the shared plain band laid under it, and the two-link cuff shuts with the core on its edge; ${tagName} hangs under the bar line. One weapon spell at a time: a new one sheds the old in the same frame (row 15).`;

{
  const rnd = prng(301);
  // 6 Weapon of Aggression
  rows.push({
    name: "Weapon of Aggression: the caster attacks 25% faster for 13 s; the profession's only self-cast weapon spell",
    beats: [
      scene({
        actors: [caster({ cast: 0.6, over: V.wristWrap(CASTER, FOE, 0.6, rnd) }), foe(FOE)],
        air: note("10 energy, 0.25 s cast, 10 s recharge; target self"),
      }),
      scene({
        actors: [caster({ over: V.wristWrap(CASTER, FOE, 1, rnd) }), foe(FOE)],
      }),
      scene({
        actors: [
          caster({ over: V.wornRider(CASTER, FOE, "aggression", rnd, { pose: "strike" }) }),
          foe(FOE),
        ],
        air: note("worn look only: the speed is not drawn"),
      }),
      scene({
        actors: [caster({ over: V.shedRider(CASTER, FOE, "aggression", 0.6, rnd) }), foe(FOE)],
        air: note("status-expired after 13 s: unlit shed"),
      }),
    ],
    captions: [
      "The cast (10 energy, ¼ s, 10 s recharge) has no bearer but the caster, so board B's lay along the facing would aim at nothing. Keyed on the catalog's target self, the links coil round the caster's own weapon wrist instead, all at once: a ¼ s cast has no time to lay a chain.",
      "The wrap done: three links shut round the wrist and the last flashes, ash rising off the hand. It is the land and the cast in one, on the caster: no flight, no second body. No other Ritualist weapon spell is self-cast, so the wrap is Aggression's alone.",
      "Worn: board B's cuff on the caster's own hand, the shared band, the spur tag. Nothing plays while it is worn: the 25% is attackDurationMultiplier, with no event and no rider. A speed tell on the swing would be the renderer's and is cut.",
      "The shed: status-expired at 13 s, board B's unlit shed, the cuff springing open and the spur dropping with it. A recast refreshes it with no shed.",
    ],
  });

  // 7 Splinter Weapon
  const SPL1 = /** @type {Pt} */ ([234, 92]);
  const SPL2 = /** @type {Pt} */ ([180, 96]);
  rows.push({
    name: "Splinter Weapon: 20 s; the bearer's next 4 hits each deal 33 to up to 4 foes adjacent to the foe hit, that foe excluded",
    beats: [
      layPanel(0.7, [foe(VICTIM), foe(SPL1)], "5 energy, 1 s cast, 8 s recharge"),
      settlePanel("splinter", [foe(VICTIM), foe(SPL1)]),
      scene({
        actors: [
          caster(),
          bearer({
            over: V.wornRider(BEARER, VICTIM, "splinter", rnd, { pose: "strike", lit: true }),
          }),
          foe(VICTIM),
          foe(SPL1, { over: V.splinter(BEARER, SPL1, 1, rnd) }),
          foe(SPL2, { over: V.splinter(BEARER, SPL2, 1, rnd) }),
        ],
        air:
          float([SPL1[0] - 6, SPL1[1] - 36], "-33") +
          note("the rider: damage on each splashed foe"),
      }),
      shedPanel("splinter", [foe(VICTIM), foe(SPL1)], "the 4th hit: status-expired, unlit shed"),
    ],
    captions: [
      layCap("5 energy, 1 s, 8 s recharge"),
      settleCap("the fan"),
      "The payoff: the rider is a cause skill message under the weapon spell's id whose source is the bearer, with damage on each foe adjacent to the one struck. A shard flies flat from the bearer's side (casterFeet) to each splashed foe and stands in it. The foe struck is not in the message: no thread from it, cut. No adjacent foe: no message, nothing.",
      "The shed: the fourth hit ends it (endsAfterHits 4), board B's unlit shed. Sundering's cleft lights at the victim's rim; the Ranger's Splinter Shot bursts wood at the struck foe's guard. Splinter draws nothing at the struck foe and grey shards at the others (row 14).",
    ],
  });

  // 8 Warmonger's Weapon
  rows.push({
    name: "Warmonger's Weapon: 11 s; a hit on a foe who is not attacking interrupts it",
    beats: [
      layPanel(0.7, [foe(VICTIM, { cast: 0.5 })], "10 energy, 1 s cast, 30 s recharge"),
      settlePanel("warmongers", [foe(VICTIM, { cast: 0.5 })]),
      scene({
        actors: [
          caster(),
          bearer({
            over: V.wornRider(BEARER, VICTIM, "warmongers", rnd, { pose: "strike", lit: true }),
          }),
          foe(VICTIM, { over: V.cut(VICTIM, BEARER, true, rnd) }),
        ],
        air: note("interrupted on the foe's hit: the cast cut"),
      }),
      shedPanel("warmongers", [foe(VICTIM)], "an idle foe: interrupt-missed, nothing; 11 s: shed"),
    ],
    captions: [
      layCap("10 energy, 1 s, 30 s recharge"),
      settleCap("the stop"),
      "The cast cut: the rider's interrupted on a casting foe. One iron link shuts on the foe's casting hand with the core flash, and the cast's ash drops off it; the stop lights. Keyed on interrupted, never on the swing. An idle foe gets interrupt-missed (no hit); an attacking foe, no events and no message: nothing of ours.",
      "The shed at 11 s, board B's unlit shed. A miss on an idle foe draws nothing, so the stop tag is the only sign Warmonger's is worn until it cuts. Board A's broken chord spans both hands and snaps at the middle; the cut is one link on one hand (row 14).",
    ],
  });

  // 9 Wailing Weapon
  rows.push({
    name: "Wailing Weapon: 11.8 s; a hit on an attacking foe interrupts it",
    beats: [
      layPanel(0.7, [foe(VICTIM)], "5 energy, 1 s cast, 15 s recharge"),
      settlePanel("wailing", [foe(VICTIM)]),
      scene({
        actors: [
          caster(),
          bearer({
            over: V.wornRider(BEARER, VICTIM, "wailing", rnd, { pose: "strike", lit: true }),
          }),
          foe(VICTIM, { over: V.cut(VICTIM, BEARER, false, rnd) }),
        ],
        air: note("interrupted (attack-interrupted) on the foe's hit"),
      }),
      shedPanel("wailing", [foe(VICTIM)], "a foe not attacking: no events; 11.8 s: shed"),
    ],
    captions: [
      layCap("5 energy, 1 s, 15 s recharge"),
      settleCap("the cry"),
      "The swing cut: an attacking foe's attack-interrupted sets interrupted on its hit. One link shuts on the foe's weapon hand with the core flash, the blade held at its wind, and the cry lights. Warmonger's cuts the casting hand, Wailing the weapon hand: a cast cut against a swing cut, told by which hand and by the tag.",
      "The shed at 11.8 s, board B's unlit shed. A foe not attacking: the rider has no events and sends no message, so nothing plays. The Mesmer's snap is two pink hairlines at the hand and the Steel interrupt a shaft and a six-point spark; the cut is one grey link (row 14).",
    ],
  });

  // 10 Nightmare Weapon
  rows.push({
    name: "Nightmare Weapon: 12 s; the bearer's next 3 hits deal 42 less and steal 42",
    beats: [
      layPanel(0.7, [foe(VICTIM)], "5 energy, 1 s cast, 10 s recharge"),
      settlePanel("nightmare", [foe(VICTIM)]),
      scene({
        actors: [
          caster(),
          bearer({
            health: 0.55,
            over: V.wornRider(BEARER, VICTIM, "nightmare", rnd, { pose: "strike", lit: true }),
          }),
          foe(VICTIM),
        ],
        mid: V.stealBack(VICTIM, BEARER, 0.8, rnd),
        air:
          float([VICTIM[0], VICTIM[1] - 36], "-42") +
          float([BEARER[0], BEARER[1] - 40], "+42", HEAL),
      }),
      shedPanel("nightmare", [foe(VICTIM)], "the 3rd hit: status-expired, unlit shed"),
    ],
    captions: [
      layCap("5 energy, 1 s, 10 s recharge"),
      settleCap("the crescent"),
      "The steal back: the rider's life-stolen on the foe (damage 1) and a heal on the bearer, who is the message's caster (healed 1 on a caster hit). Board C's run along the ground from the foe to the bearer and the mend climbs, with casterBounds. A bearer at full Health steals with no run back. Both cuff links stay shut: Vengeful's one link springs.",
      "The shed: the third hit ends it (endsAfterHits 3), board B's unlit shed. Board C's steal back ran on a bearer struck; Nightmare's runs on a bearer striking, and the crescent lights. The Necromancer's steal is violet smoke through the air; this is grey ash on the ground (row 14).",
    ],
  });

  // 11 Weapon of Fury
  rows.push({
    name: "Weapon of Fury (elite): 17 s; +100% adrenaline, and +1 Energy each hit",
    beats: [
      layPanel(0.7, [foe(VICTIM)], "5 energy, 1 s cast, 8 s recharge"),
      settlePanel("fury", [foe(VICTIM)]),
      scene({
        actors: [
          caster(),
          bearer({ over: V.wornRider(BEARER, VICTIM, "fury", rnd, { pose: "strike" }) }),
          foe(VICTIM),
        ],
        air: note("worn look only: no per-hit tell"),
      }),
      shedPanel("fury", [foe(VICTIM)], "17 s: status-expired, unlit shed"),
    ],
    captions: [
      layCap("5 energy, 1 s, 8 s recharge"),
      settleCap("the rising bars"),
      "Worn: the rising bars, unlit on every swing. The trigger's message comes from the Ritualist with an energy-gain on the bearer, which makes no hit unless the Ritualist is its own bearer; adrenaline never reaches the client. The per-hit tell is cut: a flicker on every swing is noise. No gold on the elite.",
      "The shed at 17 s, board B's unlit shed. A web-only energyGainHits flag could light the bars on each hit later: the developer's call, on its own card, not this board's.",
    ],
  });
}

// ---- the layout -----------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 5;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land, the arrival", "the work, the payoff", "the end, or not"];

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's marks over a body against the bar line (r+8) over the eight
 * facings, in units, positive under the bar: the tag on the cuff (held, and
 * as it would hang unheld), Aggression's wrap and flash, the cut's flash,
 * the gather's core point, the pinch and the shard's tail. A crossing by a
 * held mark fails the render.
 */
const R8 = (() => {
  const V1 = spiritChannelVocab(1);
  const c = /** @type {Pt} */ ([0, 0]);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  const tagR = 3.6 * 0.85;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const d = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);
    const t = /** @type {Pt} */ ([d[0] * 60, d[1] * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const h = V1.hand(c, t);
    const od = V1.dir(c, h);
    const rawTag = h[1] + od[1] * 7 - tagR;
    out.push({ mark: "raw tag", deg, margin: rawTag - bar });
    out.push({ mark: "tag", deg, margin: Math.max(-V1.TAG_CEIL, h[1] + od[1] * 7) - tagR - bar });
    out.push({ mark: "wrap", deg, margin: Math.max(h[1], -V1.WRAP_CEIL) - V1.WRAP_REACH - bar });
    out.push({ mark: "cut flash", deg, margin: h[1] - 4.6 - bar });
    const oh = V1.offHand(c, t);
    out.push({ mark: "cast cut", deg, margin: oh[1] - 4.6 - bar });
    out.push({ mark: "gather point", deg, margin: V1.castHand(c, d)[1] - V1.CAST_CORE - bar });
    // the shard thrown from straight above: its tail rises the most
    const tip = -(BODY * 0.45) + V1.SHARD_DROP;
    out.push({ mark: "shard tail", deg, margin: tip - V1.SHARD_LEN - 1.35 - bar });
  }
  out.push({ mark: "pinch", deg: 0, margin: -V1.PINCH_TOP - bar });
  const mine = out.filter((r) => r.mark !== "raw tag");
  const worst = mine.reduce((a, b) => (b.margin < a.margin ? b : a));
  const rawWorst = out
    .filter((r) => r.mark === "raw tag")
    .reduce((a, b) => (b.margin < a.margin ? b : a));
  const crossing = mine.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  return { worst, rawWorst };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under at ${String(R8.worst.deg)} deg; an unheld tag would be ${f(Math.abs(R8.rawWorst.margin))} u ${R8.rawWorst.margin < 0 ? "over" : "under"} at ${String(R8.rawWorst.deg)} deg`,
);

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

// ---- row 12: the floors ------------------------------------------------------------------

/** The kit on a floor: a blown urn and its shards, a pinch, a worn rider and a splinter. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const d = /** @type {Pt} */ ([84, 92]);
  const f1 = /** @type {Pt} */ ([196, 70]);
  const f2 = /** @type {Pt} */ ([210, 150]);
  const ag = /** @type {Pt} */ ([40, 196]);
  const b = /** @type {Pt} */ ([120, 186]);
  return scene({
    actors: [
      {
        x: f1[0],
        y: f1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.shardIn(f1, d, rnd, { rimmed }),
      },
      {
        x: f2[0],
        y: f2[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.pinch(f2, 1, rnd, rimmed),
      },
      {
        x: b[0],
        y: b[1],
        team: FRIEND,
        health: 0.6,
        bar: false,
        over: V.wornRider(b, f2, "splinter", rnd, { rimmed, lit: true }),
      },
    ],
    mid:
      V.lidBlown(d, [1, 0.25], [], 0.7, rnd, { rimmed }) +
      V.chanSpirit("agony", ag, [1, 0], FRIEND, { lit: true }) +
      V.quietCrumble(ag, 0.6, rnd, rimmed),
  });
};

extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: the ash is darker than the floor, so the shards and the pinch read as grey strokes on pale stone, the dark under-stroke carrying them. The blown lid is iron on pale and the strongest mark. The core edges and the lit marks are the light things.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. The ash shares the sand's value, so the shard is carried by its dark under-stroke and its core edge, the pinch by its meeting point. The iron lid, the cuff and the tags hold: iron on ash is a 40% step.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training Ground grass #353926: the drifting ash takes the pale rim; the shard's dark under-stroke is lost and its ash body and core edge carry it. The iron lid sinks into the grass and its lit rim draws it. The tags hold on their ash discs.",
      TRAIN,
    ],
    [
      kitOn(true),
      "The hall #3a3834: rimmed ash on near-black reads from across the arena. The shard is grey on black with its core edge; the pinch's two strokes and their meeting point read. Nothing on the board depends on a dark mark on a dark floor.",
      HALL,
    ],
  ],
);

// ---- row 13: reads apart I, the marks and the tags at game zoom -----------------------------------

{
  const V1 = spiritChannelVocab(1);
  /** @type {import("./spirit-study-vocab.mjs").Kind[]} */
  const twelve = [
    "pain",
    "anguish",
    "shadowsong",
    "dissonance",
    "disenchantment",
    "wanderlust",
    "shelter",
    "union",
    "displacement",
    "earthbind",
    "soothing",
    "restoration",
  ];
  /** @type {import("./spirit-mend-vocab.mjs").Mender[]} */
  const five = ["recuperation", "life", "preservation", "rejuvenation", "recovery"];
  /** @type {Channeler[]} */
  const four = ["fury", "bloodsong", "destruction", "agony"];
  // the 21 marks at 1 px/unit
  let marks = "";
  twelve.forEach((k, i) => {
    const p = /** @type {Pt} */ ([22 + (i % 6) * 40, 34 + Math.floor(i / 6) * 34]);
    marks += V1.mark(k, p) + ctext(p[0], p[1] + 14, k.slice(0, 6), 6.5, C.inkDim);
  });
  five.forEach((k, i) => {
    const p = /** @type {Pt} */ ([22 + i * 40, 114]);
    marks += V1.mendMark(k, p) + ctext(p[0], p[1] + 14, k.slice(0, 6), 6.5, C.inkDim);
  });
  four.forEach((k, i) => {
    const p = /** @type {Pt} */ ([42 + i * 52, 168]);
    marks +=
      V1.chanMark(k, p, 1, false) +
      V1.chanMark(k, [p[0] + 18, p[1]], 1, true) +
      ctext(p[0] + 9, p[1] + 14, k.slice(0, 7), 7, "#d8dde3");
  });
  const marksPanel = scene({
    actors: [],
    mid: marks,
    air:
      ctext(125, 146, "board F: unlit and lit", 7.5, C.inkDim) +
      ctext(125, 92, "board C", 7, C.inkDim),
  });
  // the six tags at 1 px/unit beside boards B and C's
  /** @type {import("./spirit-weapon-vocab.mjs").Tag[]} */
  const bTags = ["brutal", "ghostly", "guided", "sundering", "vital", "quickening"];
  /** @type {import("./spirit-mend-vocab.mjs").Guard[]} */
  const cTags = ["warding", "light", "remedy", "vengeful", "xinrae", "resilient", "shadow"];
  /** @type {Rider[]} */
  const six = ["aggression", "splinter", "warmongers", "wailing", "nightmare", "fury"];
  let tags = "";
  bTags.forEach((k, i) => {
    const p = /** @type {Pt} */ ([24 + i * 34, 36]);
    tags += V1.tag(k, p) + ctext(p[0], p[1] + 12, k.slice(0, 5), 6.5, C.inkDim);
  });
  cTags.forEach((k, i) => {
    const p = /** @type {Pt} */ ([24 + i * 32, 92]);
    tags += V1.guardTag(k, p) + ctext(p[0], p[1] + 12, k.slice(0, 5), 6.5, C.inkDim);
  });
  six.forEach((k, i) => {
    const p = /** @type {Pt} */ ([24 + i * 40, 152]);
    tags +=
      V1.riderTag(k, p) +
      V1.riderTag(k, [p[0] + 14, p[1]], 1, true) +
      ctext(p[0] + 7, p[1] + 13, k.slice(0, 7), 7, "#d8dde3");
  });
  const tagsPanel = scene({
    actors: [],
    mid: tags,
    air:
      ctext(125, 18, "board B", 7, C.inkDim) +
      ctext(125, 74, "board C", 7, C.inkDim) +
      ctext(125, 132, "board F: unlit and lit", 7.5, C.inkDim),
  });
  // the six worn at game zoom, the band shared
  let worn = "";
  /** @type {Actor[]} */
  const wornActors = [];
  six.forEach((k, i) => {
    const c = /** @type {Pt} */ ([30 + (i % 3) * 80, 70 + Math.floor(i / 3) * 90]);
    const t = /** @type {Pt} */ ([c[0] + 40, c[1] + 8]);
    wornActors.push({
      x: c[0],
      y: c[1],
      team: FRIEND,
      health: 0.7,
      bar: false,
      over: V1.wornRider(c, t, k, prng(40 + i)),
    });
    worn += ctext(c[0] + 12, c[1] + 30, k === "warmongers" ? "warmonger's" : k, 7, C.inkDim);
  });
  const wornPanel = scene({ Z: 1, actors: wornActors, air: worn });
  // boards B, C and F's worn side by side at game zoom
  const rnd = prng(1300);
  const bB = /** @type {Pt} */ ([40, 110]);
  const bC = /** @type {Pt} */ ([120, 110]);
  const bF = /** @type {Pt} */ ([200, 110]);
  const famPanel = scene({
    Z: 1,
    actors: [
      {
        x: bB[0],
        y: bB[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V1.wornWeapon(bB, [bB[0] + 40, bB[1] + 8], "sundering", rnd),
      },
      {
        x: bC[0],
        y: bC[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V1.wornGuard(bC, [bC[0] + 40, bC[1] + 8], "warding", rnd),
      },
      {
        x: bF[0],
        y: bF[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V1.wornRider(bF, [bF[0] + 40, bF[1] + 8], "splinter", rnd),
      },
    ],
    air:
      ctext(bB[0], 150, "B: band, own shape", 7, C.inkDim) +
      ctext(bC[0], 150, "C: the bar across", 7, C.inkDim) +
      ctext(bF[0], 150, "F: plain band, tag", 7, C.inkDim),
  });
  extraRow(
    rows.length + 1,
    "Reads apart I: the four chest marks and the six tags at game zoom (1 px/unit), against boards A, B and C",
    [
      [
        marksPanel,
        "The four marks at 1 px/unit under board A's twelve and board C's five. Each is a 6 u glyph: the crossed shards (an X, where Pain's shard and Anguish's two stand upright), the cup (a filled bowl), the star (six rays round a dot, apart from the lull's arc and the urn), the pinch (two chevrons, apart from the pulse's line). Lit beside unlit.",
        STUDY,
      ],
      [
        tagsPanel,
        "The six tags at 1 px/unit under board B's six and board C's seven. The spur's two chevrons against Guided's one point; the fan against the cleft; the stop (a struck ring) against the full ring and the lantern; the cry, the crescent and the rising bars have no near shape. Lit beside unlit: the core swap carries the payoff.",
        STUDY,
      ],
      [
        wornPanel,
        "The six worn at game zoom on one band: the tags tell them, at 4.4 px across. A per-skill band shape of 2 to 3 px does not read at 1 px/unit (boards A to E's lesson), so the band is board B's plain ash on all six and only the tag changes. The cuff and tag hang under the bar line, held there when the facing lifts the hand.",
        STUDY,
      ],
      [
        famPanel,
        "Three boards' weapon spells at game zoom. Board B: the band along the blade in its own shape (here Sundering's split). Board C: the bar across the blade at the hand. Board F: board B's band, plain, with its own tag. Told from B by the plain band and from C by the band's direction.",
        STUDY,
      ],
    ],
  );
}

// ---- row 14: reads apart II, the payoffs against their neighbours -------------------------------

{
  const rnd = prng(1401);
  // Destruction against Life and Restoration
  const u1 = /** @type {Pt} */ ([44, 96]);
  const u2 = /** @type {Pt} */ ([124, 96]);
  const u3 = /** @type {Pt} */ ([204, 96]);
  const t1 = /** @type {Pt} */ ([60, 178]);
  const t2 = /** @type {Pt} */ ([140, 178]);
  const t3 = /** @type {Pt} */ ([220, 178]);
  const urns = scene({
    actors: [
      { x: t1[0], y: t1[1], team: FOE_TEAM, health: 0.6, bar: false, over: V.shardIn(t1, u1, rnd) },
      { x: t2[0], y: t2[1], team: FRIEND, health: 0.6, bar: false },
      { x: t3[0], y: t3[1], team: FRIEND, health: 0.6, bar: false },
    ],
    mid:
      V.lidBlown(u1, [1, 0], [], 1, rnd) +
      V.lifeRain(u2, [1, 0], [t2], 0.7, rnd) +
      V.burst(u3, [t3], 0.7, rnd),
    air:
      ctext(u1[0], 30, "Destruction", 7.5, C.inkDim) +
      ctext(u2[0], 30, "Life (C)", 7.5, C.inkDim) +
      ctext(u3[0], 30, "Restoration (A)", 7.5, C.inkDim),
  });
  // Agony's prick against a crumble and the quiet crumble
  const p1 = /** @type {Pt} */ ([44, 150]);
  const p2 = /** @type {Pt} */ ([124, 150]);
  const p3 = /** @type {Pt} */ ([204, 150]);
  const pricks = scene({
    actors: [
      { x: p1[0], y: p1[1], team: FOE_TEAM, health: 0.6, bar: false, over: V.pinch(p1, 1, rnd) },
      {
        x: 96,
        y: 52,
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.shardIn([96, 52], [14, 46], rnd),
      },
      { x: 226, y: 52, team: FOE_TEAM, health: 0.6, bar: false },
    ],
    mid:
      V.spirit("shelter", p2, [1, 0], FRIEND, { lit: true }) +
      V.crumble(p2, 4, 0.5, rnd) +
      V.mendSpirit("rejuvenation", p3, [1, 0], FRIEND, { lit: true }) +
      V.quietCrumble(p3, 0.5, rnd) +
      V.shot([14, 46], [62, 50], 1) +
      V.airBolt([140, 40], [206, 50], rnd),
    air:
      ctext(60, 86, "F: the shard, straight", 7.5, C.inkDim) +
      ctext(186, 86, "Air: the bolt, jagged", 7.5, C.inkDim) +
      ctext(p1[0], 196, "Agony's prick", 7.5, C.inkDim) +
      ctext(p2[0], 196, "A: crumble", 7.5, C.inkDim) +
      ctext(p3[0], 196, "C: quiet crumble", 7.5, C.inkDim),
  });
  // the splinter against the cleft and the Ranger's, at game zoom
  const V1 = spiritChannelVocab(1);
  /** @param {Pt} p @param {string} team @param {string} [over] */
  const mini = (p, team, over = "") =>
    /** @type {Actor} */ ({ x: p[0], y: p[1], team, health: 0.6, bar: false, over });
  const s1 = /** @type {Pt} */ ([40, 44]);
  const s1f = /** @type {Pt} */ ([84, 44]);
  const s2 = /** @type {Pt} */ ([40, 118]);
  const s2v = /** @type {Pt} */ ([84, 118]);
  const s2f = /** @type {Pt} */ ([112, 96]);
  const s2g = /** @type {Pt} */ ([114, 140]);
  const s3 = /** @type {Pt} */ ([40, 190]);
  const s3v = /** @type {Pt} */ ([84, 190]);
  const s3f = /** @type {Pt} */ ([112, 170]);
  const s3g = /** @type {Pt} */ ([114, 208]);
  const splinters = scene({
    Z: 1,
    actors: [
      mini(s1, FRIEND, V1.wornWeapon(s1, s1f, "sundering", rnd, { pose: "strike", lit: true })),
      mini(s1f, FOE_TEAM),
      mini(s2, FRIEND, V1.wornRider(s2, s2v, "splinter", rnd, { pose: "strike", lit: true })),
      mini(s2v, FOE_TEAM),
      mini(s2f, FOE_TEAM, V1.splinter(s2, s2f, 1, rnd)),
      mini(s2g, FOE_TEAM, V1.splinter(s2, s2g, 1, rnd)),
      mini(s3, FRIEND),
      mini(s3v, FOE_TEAM),
      mini(s3f, FOE_TEAM),
      mini(s3g, FOE_TEAM),
    ],
    mid: V1.rangerSplinter(s3v, s3, [s3f, s3g]),
    air:
      ctext(190, 48, "B: Sundering, the cleft", 7.5, C.inkDim) +
      ctext(190, 122, "F: Splinter, a shard each", 7.5, C.inkDim) +
      ctext(190, 194, "Ranger: Splinter Shot", 7.5, C.inkDim),
  });
  // the cuts against the chord, the Mesmer's, the Steel's, and the steals
  const k1 = /** @type {Pt} */ ([34, 64]);
  const k2 = /** @type {Pt} */ ([94, 64]);
  const k3 = /** @type {Pt} */ ([154, 64]);
  const k4 = /** @type {Pt} */ ([214, 64]);
  const far = /** @type {Pt} */ ([0, 64]);
  const n1 = /** @type {Pt} */ ([30, 176]);
  const n1b = /** @type {Pt} */ ([100, 176]);
  const n2 = /** @type {Pt} */ ([150, 176]);
  const n2b = /** @type {Pt} */ ([226, 176]);
  const cuts = scene({
    actors: [
      {
        x: k1[0],
        y: k1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.cut(k1, far, true, rnd),
      },
      {
        x: k2[0],
        y: k2[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.cut(k2, far, false, rnd),
      },
      { x: k3[0], y: k3[1], team: FOE_TEAM, health: 0.6, bar: false, over: V.brokenChord(k3) },
      {
        x: k4[0],
        y: k4[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.mesmerCut(k4, far) + V.steelPin([k4[0], k4[1] + 0], [k4[0] - 60, k4[1]], far),
      },
      { x: n1[0], y: n1[1], team: FOE_TEAM, health: 0.6, bar: false },
      { x: n1b[0], y: n1b[1], team: FRIEND, health: 0.5, bar: false },
      { x: n2[0], y: n2[1], team: FOE_TEAM, health: 0.6, bar: false },
      { x: n2b[0], y: n2b[1], team: FRIEND, health: 0.5, bar: false },
    ],
    mid: V.stealBack(n1, n1b, 0.85, rnd) + V.necroSteal(n2, n2b, 0.7, rnd),
    air:
      ctext(k1[0], 100, "Warmonger's", 7, C.inkDim) +
      ctext(k2[0], 100, "Wailing", 7, C.inkDim) +
      ctext(k3[0], 100, "A: chord", 7, C.inkDim) +
      ctext(k4[0], 100, "Mesmer, Steel", 7, C.inkDim) +
      ctext(65, 206, "Nightmare: grey, ground", 7, C.inkDim) +
      ctext(190, 206, "Necromancer: violet, air", 7, C.inkDim),
  });
  extraRow(rows.length + 2, "Reads apart II: the payoffs against their nearest neighbours", [
    [
      urns,
      "Three urns ending. Destruction (left): the lid is thrown and the shards fly level into foes. Life (board C): the lid lifts and a column of ash goes up and rains on allies. Restoration (board A): the urn tips and pours along the ground to the dead. Lid thrown, lid lifted, urn tipped: three silhouettes at game zoom.",
      STUDY,
    ],
    [
      pricks,
      "Top: nothing electric. The shard is straight, single and grey; Air's bolt is a pale violet-white jagged line. Bottom: Agony's prick is at the foe, two shards meeting at the chest. Board A's crumble and board C's quiet crumble are at the spirit; Agony pays with the quiet crumble, so prick and payment are told by which body, never by size.",
      STUDY,
    ],
    [
      splinters,
      "At game zoom. Board B's Sundering lights the cleft at the victim's rim, one body. Splinter (middle) stands a grey shard in each foe beside the one struck, from the bearer's side, nothing at the struck foe. The Ranger's Splinter Shot bursts wood at the struck foe's guard and stands brown slivers in the others. Grey, level, no burst: Splinter's.",
      STUDY,
    ],
    [
      cuts,
      "The cuts: one grey link and a core flash on the casting hand (Warmonger's) or the weapon hand (Wailing). Board A's chord spans both hands, snapped mid; the Mesmer's two pink hairlines and the Steel shaft with its spark each carry their own hue. Nightmare's steal is board C's grey run on the ground; the Necromancer's is violet smoke through the air.",
      STUDY,
    ],
  ]);
}

// ---- row 15: the stack -----------------------------------------------------------------------

{
  const rnd = prng(1501);
  const ag = /** @type {Pt} */ ([60, 80]);
  const bs = /** @type {Pt} */ ([60, 170]);
  const de = /** @type {Pt} */ ([130, 66]);
  const fo = /** @type {Pt} */ ([196, 140]);
  const one = scene({
    actors: [
      {
        x: fo[0],
        y: fo[1],
        team: FOE_TEAM,
        health: 0.4,
        over:
          V.pinch(fo, 1, rnd) +
          V.drink(fo, V.handOf(bs, dir(bs, fo)), 0.6, rnd) +
          V.shardIn(fo, de, rnd),
      },
    ],
    mid:
      chanAt("agony", ag, 0.8, { lit: true }) +
      chanAt("bloodsong", bs, 0.7, { lit: true }) +
      V.lidBlown(de, [1, 0.3], [], 1, rnd),
    air: float([fo[0], fo[1] - 36], "-9 -21 -150"),
  });
  const g = /** @type {Pt} */ ([110, 110]);
  const f1 = /** @type {Pt} */ ([210, 90]);
  const f2 = /** @type {Pt} */ ([214, 178]);
  const gaze = scene({
    actors: [
      caster(),
      { x: f1[0], y: f1[1], team: FOE_TEAM, health: 0.6, over: V.shardIn(f1, g, rnd) },
      { x: f2[0], y: f2[1], team: FOE_TEAM, health: 0.6, over: V.shardIn(f2, g, rnd) },
    ],
    mid:
      V.lidBlown(g, [1, 0.25], [], 0.8, rnd) +
      V.chanArrive("fury", g, [1, 0.25], FRIEND, 0.75, rnd),
  });
  const swap = scene({
    actors: [
      caster(),
      bearer({
        over:
          V.shedRider(BEARER, VICTIM, "warmongers", 0.85, rnd) +
          V.riderCuff(
            V.hand(BEARER, VICTIM),
            V.dir(BEARER, V.hand(BEARER, VICTIM)),
            "nightmare",
            BEARER,
            { lit: true },
          ),
      }),
      foe(VICTIM),
    ],
  });
  const steal = scene({
    actors: [
      caster(),
      bearer({
        health: 0.5,
        over:
          V.wornRider(BEARER, VICTIM, "nightmare", rnd, { pose: "strike", lit: true }) +
          V.mend(BEARER, 0.6, rnd),
      }),
      foe(VICTIM),
    ],
    mid:
      V.mendSpirit("recuperation", [86, 86], [1, 0.4], FRIEND, { lit: true }) +
      V.mendThread([86, 86], BEARER, 0.6, rnd, 1, false, { climb: false }) +
      V.stealBack(VICTIM, BEARER, 0.8, rnd),
  });
  extraRow(rows.length + 3, "The stack: several of the board's looks on one body in one frame", [
    [
      one,
      "One foe in the same second: Agony's pulse (the pinch), Bloodsong's shot (the drink) and Destruction's burst (a shard from the urn). Three messages, three looks, each on its own: the pinch meets at the chest, the two shards stand in the rim from their own sides. No look reads another's amount. The floats stack as the renderer's.",
      STUDY,
    ],
    [
      gaze,
      "Gaze of Fury on the caster's own Destruction: the cast destroys it (it leaves, so it bursts: the lid thrown, the shards in the foes) and Fury condenses on the same spot. Three beats, one frame: the burst message, the departure's lid, the arrival. The thrown lid carries the swap here; whether the knocked mark also plays is the F1 card's call.",
      STUDY,
    ],
    [
      swap,
      "A weapon spell replacing another (one at a time: EXCLUSIVE_CATEGORIES has weapon-spell): Warmonger's cuff springs open unlit and its stop drops, while Nightmare's cuff shuts lit with the crescent on the same hand, the shed and the settle in one frame. The band is shared, so only the cuffs and the tags move.",
      STUDY,
    ],
    [
      steal,
      "Nightmare's steal on a bearer under board C's mend: Recuperation's thread climbs from its feet, and Nightmare's steal back runs from the foe to the same feet. Two grey runs on the ground from two sides and one climb: board C's mend is drawn once, the two heals are the floats'.",
      STUDY,
    ],
  ]);
}

// ---- row 16: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1601);
  extraRow(
    rows.length + 4,
    "Reduced motion: every beat is its last frame; nothing flies, falls or tumbles",
    [
      [
        scene({
          actors: [caster(), foe(FOE, { over: V.shardIn(FOE, SP, rnd) })],
          mid: chanAt("fury", SP, 0.9, { lit: true }),
        }),
        "The shooters as a still: no flight, the shard standing in the foe and the mark lit, for the art's life, then gone. Fury, Bloodsong and every shard of the board share it. Bloodsong's steal back is drawn whole on the ground, its mend settled.",
        STUDY,
      ],
      [
        scene({
          actors: [
            caster(),
            foe(FOE, { over: V.shardIn(FOE, D0, rnd) }),
            foe(FOE2, { over: V.shardIn(FOE2, D0, rnd) }),
          ],
          mid: V.lidBlown(D0, [1, 0.25], [], 1, rnd),
        }),
        "Destruction as a still: the lid lying off to the side, the shards in each foe, no flight. Gaze's turn as a still: Fury standing, the old mark lying at its feet, no tumble.",
        STUDY,
      ],
      [
        scene({
          actors: [caster(), foe(FOE, { over: V.pinch(FOE, 1, rnd) })],
          mid: chanAt("agony", SP, 0.8, { lit: true }),
        }),
        "Agony as a still: the pinch drawn shut with its core point, the mark lit, the payment's one flake drawn at the feet. The signet's gather as a still: the core point in the hand, the ring of ash drawn already in.",
        STUDY,
      ],
      [
        scene({
          actors: [
            caster(),
            bearer({ over: V.wornRider(BEARER, VICTIM, "wailing", rnd, { lit: true }) }),
            foe(VICTIM, { over: V.cut(VICTIM, BEARER, false, rnd) }),
          ],
        }),
        "The weapon spells as stills: the lay drawn whole, the cuff shut, the tag lit on the payoff frame; the cut's link drawn shut, the splinter's shard standing, the steal back laid. The shed is drawn open, no drop. Aggression's wrap is drawn coiled.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0)
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n${longCaptions.join("\n")}`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Ritualist slice, Channeling board F: the spirits and the weapon spells. Board A's shard, only where a foe is named",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, bars, floats and standing spirits: the renderer's and boards A to E's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (shards, flakes, the band) · ash dark ${SPIRIT.ashDark} (the shard's under-stroke) · ash pale ${SPIRIT.ashPale} (the pinch's edge, dark-floor rims) · iron ${SPIRIT.iron} (marks, tags, cuffs, the lid)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the shard's edge, the lit marks and tags, the cut's flash and the gather's point · no new hue; violet, pink and wood are drawn only to read apart from`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · shard ${String(V.SHARD_LEN)} u, ${String(V.SHARD_DROP)} u under the centre · marks 6 by 6 u on 4.2 u · tags 5 u on 3.6 u · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-channel-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
