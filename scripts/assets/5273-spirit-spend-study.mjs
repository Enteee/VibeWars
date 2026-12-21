// Spawning Power board J study (#5670): the rest, the tenth and last
// Ritualist board of #5273 and the second of two in Spawning Power. Four
// spells that spend spirits (Rupture Soul, Spirit to Flesh, Feast of Souls,
// Reclaim Essence), two at a foe (Consume Soul, Doom), two signets (Signet of
// Creation, Signet of Binding), three "Was" items (Energetic, Attuned and
// Anguished Was) and two elite skills that arm the next binding ritual
// (Ritual Lord, Soul Twisting), on top of boards A to I.
//
// The one idea: nothing new is invented. A spirit spent is board A's wind
// where it stood, and what the spending pays is an earlier board's shape at
// the hit the message names: board F's shard in a foe, board C's mend climb
// on a `healed` hit, board F's gather on `energy`, board D's take, board G's
// hand strike, board A's chain and board E's price. The three urns are board
// D's with three lids by board H's rule. "How many spirits", "how many
// creatures" and "how many rituals recharging" are never computed here.
//
// Rows 0 to 12 at 1.4 px per unit, then the floors, two reads-apart rows at
// 1 px per unit, two stack rows and reduced motion. Bodies, bars, floats and
// the standing spirits are the renderer's and boards A to I's.
//
//   node scripts/assets/5273-spirit-spend-study.mjs
//
// writes docs/art/5273-spirit-spend-study.png.

import {
  C,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { spiritSpendVocab } from "./spirit-spend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-spend-vocab.mjs").SpendItem} SpendItem */
/** @typedef {import("./spirit-spend-vocab.mjs").Lord} Lord */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritSpendVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const HURT = "#ff7b72";
const HEAL = "#7ee787";
const ENERGY = "#59c2ff";
const VIOLET = "#a77bff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, enchanted?: boolean, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritSpendVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  s += Wz.player([x, y], o.team);
  if (o.enchanted) s += Wz.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    // the renderer's hex arc over the bar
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
/**
 * Centred small label, slid along its line so it ends inside the panel.
 * @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col
 */
const ctext = (x, y, s, size, col) => {
  const hw = s.length * size * 0.29;
  const cx = Math.min(Math.max(x, 6 + hw), PW - 6 - hw);
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;
};
/**
 * The small corner note every panel carries, wrapped to the panel; the last
 * line sits at `y` and longer notes stack up.
 * @param {string} s @param {number} [y]
 */
const note = (s, y = 206) => {
  const lines = wrapCaption(s, PW - 16, 8);
  return lines.map((l, i) => text(8, y - (lines.length - 1 - i) * 10, l, 8, C.inkDim)).join("");
};

// ---- the places ------------------------------------------------------------------

const ME = /** @type {Pt} */ ([56, 140]); // the Ritualist
const SP = /** @type {Pt} */ ([132, 92]); // her spirit, the one spent
const FOE = /** @type {Pt} */ ([206, 150]); // the foe named
const FRIEND = C.friend;
const FOE_TEAM = C.foe;
const DD = /** @type {Pt} */ ([1, 0.3]); // a spirit's facing

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The Ritualist. @param {Partial<Actor>} [extra] */
const me = (extra = {}) =>
  /** @type {Actor} */ ({ x: ME[0], y: ME[1], team: FRIEND, health: 0.8, ...extra });
/** A foe at `p`. @param {Pt} p @param {Partial<Actor>} [extra] */
const foe = (p, extra = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: FOE_TEAM, health: 0.75, ...extra });
/** An ally at `p`. @param {Pt} p @param {Partial<Actor>} [extra] */
const ally = (p, extra = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: FRIEND, health: 0.6, ...extra });
/** A spirit standing with its bar, board A's Pain unless told. @param {Pt} b @param {string} [team] @param {import("./spirit-study-vocab.mjs").Kind} [kind] */
const standing = (b, team = FRIEND, kind = "pain") =>
  V.spirit(kind, b, DD, team) + spiritBar(b, 1, S);
/** Board A's wind, the renderer's, for any binding spirit that leaves. @param {Pt} b @param {number} t @param {Rnd} rnd @param {import("./spirit-study-vocab.mjs").Kind} [kind] */
const wind = (b, t, rnd, kind = "pain") => V.depart(kind, b, DD, FRIEND, t, rnd);

// ---- row 0: the family ------------------------------------------------------------

{
  const rnd = prng(7);
  // the spend against the plain wind
  const a1 = /** @type {Pt} */ ([66, 104]);
  const a2 = /** @type {Pt} */ ([186, 104]);
  const spend = scene({
    actors: [],
    mid:
      wind(a1, 0.35, rnd) +
      V.spentRing(a2, 0.3, rnd) +
      wind(a2, 0.35, rnd) +
      ctext(66, 150, "A: the wind alone", 7.5, C.inkDim) +
      ctext(66, 160, "(ran out, killed, or spent", 7.5, C.inkDim) +
      ctext(66, 170, "with spent not found)", 7.5, C.inkDim) +
      ctext(186, 150, "J: the spend at spent,", 7.5, C.inkDim) +
      ctext(186, 160, "the wind over it", 7.5, C.inkDim),
  });
  // the three lids, close up at 2.4 px per unit
  const ZL = 2.4;
  const VL = spiritSpendVocab(ZL);
  const kinds = /** @type {SpendItem[]} */ (["energetic", "attuned", "anguished"]);
  const lids = scene({
    Z: ZL,
    actors: kinds.map((k, i) => {
      const x = 44 + i * 80;
      return {
        x,
        y: 120,
        team: FRIEND,
        bar: false,
        over: VL.heldSpend(k, [x, 120], [x + 60, 130], rnd),
      };
    }),
    air:
      ctext(46, 172, "the pip", 7.5, C.inkDim) +
      ctext(128, 172, "the tuning fork", 7.5, C.inkDim) +
      ctext(210, 172, "the stakes", 7.5, C.inkDim) +
      ctext(128, 186, "one urn, one hue: board D's, three lids (2.4 px/u)", 7.5, C.inkDim),
  });
  // the two lord tells, close up at 3 px per unit
  const ZT = 3;
  const VT = spiritSpendVocab(ZT);
  const t1 = /** @type {Pt} */ ([66, 116]);
  const t2 = /** @type {Pt} */ ([186, 116]);
  const face = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] + 10]);
  const tells = scene({
    Z: ZT,
    actors: [
      { x: t1[0], y: t1[1], team: FRIEND, bar: false, over: VT.lordTell("lord", t1, face(t1)) },
      {
        x: t2[0],
        y: t2[1],
        team: FRIEND,
        bar: false,
        over: VT.lordTell("twisting", t2, face(t2)),
      },
    ],
    air:
      ctext(66, 176, "the lead (Ritual Lord)", 7.5, C.inkDim) +
      ctext(186, 176, "the twist (Soul Twisting)", 7.5, C.inkDim) +
      ctext(128, 190, "board A's iron at the casting hand (3 px/u)", 7.5, C.inkDim),
  });
  // the chain to a foe's spirit
  const c4 = /** @type {Pt} */ ([56, 150]);
  const s4 = /** @type {Pt} */ ([180, 96]);
  const chainP = scene({
    actors: [{ x: c4[0], y: c4[1], team: FRIEND }],
    ground: V.bindTo(V.castHand(c4, dir(c4, s4)), s4, 1, "released", rnd),
    mid: standing(s4, FOE_TEAM, "anguish") + V.price(c4, dir(c4, s4), 0.5, rnd),
    air:
      ctext(150, 170, "Signet of Binding: A's chain to a", 7.5, C.inkDim) +
      ctext(150, 180, "foe's spirit, E's price at her", 7.5, C.inkDim),
  });
  rows.push({
    name: "The family: nothing new is invented; a spent spirit is board A's wind, its payoff an earlier board's shape",
    beats: [spend, lids, tells, chainP],
    captions: [
      `The spend: the spell's one beat at spent, where the spirit stood: a core flash at its feet and a flat ring of ash flung out along the ground, ${String(V.SPENT_R)} u at its last. Board A's wind (the renderer's, for any spirit that leaves, arena-scene.ts:4593-4600) rises off the same spot either way. Level and out, never up; one per message, because spent is one point.`,
      "The three items keep board D's held urn and board H's lid rule: one urn, one hue, a crown of their own on D's base (lidBase), every crown under D's clamp. The pip (Energetic Was Lee Sa), the tuning fork (Attuned Was Songkai), the crossed stakes (Anguished Was Lingwah). The tag on the body side repeats the lid as a glyph: the far read.",
      "Ritual Lord and Soul Twisting are skill-effect statuses, not enchantments: they cannot be stripped, so they never wear board I's shell. Board A's chain held at the casting hand, never laid: the lead, two links hanging free with a weight; the twist, a loop of four links round the hand. They end laid to the ground on spentBy, or dropped loose.",
      "Signet of Binding: board A's chain laid from her hand to the foe spirit's feet, a stake driven there, the core on the last link; board E's price at her on casterPaid. The spirit's new side is the snapshot's team colour, the renderer's. Every other payoff is an earlier board's: F's shard and gather, C's climb, D's take, G's hand strike.",
    ],
  });
}

// ---- the four spenders ------------------------------------------------------------------

{
  // 1 Rupture Soul
  const rnd = prng(101);
  const F1 = /** @type {Pt} */ ([198, 120]);
  const F2 = /** @type {Pt} */ ([84, 50]);
  const cast = scene({
    actors: [me({ cast: 0.6 }), foe(F1), foe(F2)],
    mid: standing(SP) + V.handCast(ME, SP, 0.6, rnd),
    air: note("the cast: board E's hand cast toward her own spirit"),
  });
  const hit = scene({
    actors: [
      me(),
      foe(F1, { health: 0.5, over: V.shardIn(F1, SP, rnd) + V.ashBlind(F1, rnd) }),
      foe(F2, { health: 0.5, over: V.shardIn(F2, SP, rnd) + V.ashBlind(F2, rnd) }),
    ],
    ground: V.spentRing(SP, 0.3, rnd),
    mid:
      wind(SP, 0.25, rnd) +
      float([F1[0], F1[1] - 46], "122") +
      float([F2[0] - 30, F2[1] + 4], "122"),
    air: note("one message: the shard and the blind in each foe hit, the spend at spent"),
  });
  const gone = scene({
    actors: [me(), foe(F1, { health: 0.5 }), foe(F2, { health: 0.5 })],
    mid: wind(SP, 0.7, rnd),
    air: note("spent not found: the shards alone, upright; the wind says the spirit went"),
  });
  const nobody = scene({
    actors: [me()],
    mid: wind(SP, 0.5, rnd),
    air: note("no foe near: no hit, nothing plays; the wind alone"),
  });
  // with spent missing, the shards stand upright, Explosive Growth's look
  const upright = V.growthShard(F1, rnd) + V.growthShard(F2, rnd);
  rows.push({
    name: "Rupture Soul: spell, an allied spirit; every foe near it takes damage and Blind, and the spirit is destroyed",
    beats: [cast, hit, `${gone}${upright}`, nobody],
    captions: [
      "The cast: 10 Energy, 3/4 s, 5 s recharge, target an allied spirit, no area. Board E's hand cast: ash rising into the reaching palm toward the spirit, the core point forming. No urn and no lid: the hand stays a hand.",
      "The message: a damage hit and Blind on each foe within 81 of the spirit, then creature-destroyed. Board F's shard in each hit, thrown from spent (one message, so the join is honest), board A's ash blind once on blind in applied, the spend at spent with spentBounds. hitBounds for the foes. The 122 and the 10.2 s are the floats' and the cue's.",
      "spent is undefined when the spirit is already out of the snapshot, which today is almost always (below): then the shards stand upright, pointing at nothing, Explosive Growth's look, and the blind on the same hits tells them. The wind is the renderer's, played on the snapshot, never paired with the message by time.",
      "No foe within 81: the message holds skill-used and creature-destroyed only, no hit, so the art plays nowhere and the wind says the spirit went. A spentOnly flag (play at spent with no hit) would be web-only; the study recommends not asking. Lightning in the sim; the type is not on the wire, nothing is electric.",
    ],
  });
}

{
  // 2 Spirit to Flesh
  const rnd = prng(102);
  const M = /** @type {Pt} */ ([104, 128]);
  const sp = /** @type {Pt} */ ([150, 96]);
  const A1 = /** @type {Pt} */ ([52, 166]);
  const A2 = /** @type {Pt} */ ([196, 168]);
  const touch = scene({
    actors: [me({ x: M[0], y: M[1], cast: 0.6 }), ally(A1)],
    mid: standing(sp) + V.handCast(M, sp, 0.7, rnd),
    air: note("the walk is the renderer's; the touch: the hand cast at the spirit"),
  });
  const land = scene({
    actors: [me({ x: M[0], y: M[1], health: 0.9 }), ally(A1, { health: 0.85 }), ally(A2)],
    ground: V.spentRing(sp, 0.3, rnd),
    mid:
      wind(sp, 0.25, rnd) +
      V.mend(M, 0.75, rnd) +
      V.mend(A1, 0.75, rnd) +
      float([M[0] - 28, M[1] - 30], "+198", HEAL) +
      float([A1[0] + 32, A1[1] - 20], "+198", HEAL),
    air: note("the climb on each healed hit (her too), the spend at spent; no ring"),
  });
  const twoSpirits = scene({
    actors: [me({ x: M[0], y: M[1], health: 0.9 }), ally(A1, { health: 0.85 })],
    mid:
      wind(sp, 0.55, rnd) +
      V.spirit("shelter", [178, 120], DD, FRIEND) +
      spiritBar([178, 120], 1, S) +
      V.mend([178, 120], 0.75, rnd) +
      V.mend(M, 0.75, rnd) +
      V.mend(A1, 0.75, rnd),
    air: note(
      "another spirit of hers in the area: healed, a climb on it; only the touched one goes",
    ),
  });
  const full = scene({
    actors: [me({ x: M[0], y: M[1], health: 1 }), ally(A1, { health: 1 })],
    mid: wind(sp, 0.7, rnd),
    air: note("everyone at full Health: no healed hit; spent not found: nothing but the wind"),
  });
  rows.push({
    name: "Spirit to Flesh: spell, touch an allied spirit; allies near her are healed, and the spirit is destroyed",
    beats: [touch, land, twoSpirits, full],
    captions: [
      "The cast: 10 Energy, 3/4 s, 15 s recharge, an allied spirit, touch: she walks to it (the renderer's), then board E's hand cast, the palm at the spirit. The area, AREA_NEARBY with origin caster, is logged at her: at is her feet.",
      "The message: a heal on each ally within 81 of her, her too, then creature-destroyed. Board C's mend climb on each healed hit (hitBounds), the spend at spent (spentBounds). No ring: the area is real, but the climbs already say who it reached. The 198 is the floats'.",
      "Checked: destroy-target-spirit runs once, on the primary target (effectActsOnCaster, effects.ts:3980-3986), so only the touched spirit goes. But the area keeps every living ally, creatures included: another spirit of hers inside it is healed, a healed hit, and its climb is honest.",
      "Nobody hurt: a heal at full Health sends nothing, so there is no hit; with spent missing too, the art plays nowhere and the wind alone says the spirit went. Told from Feast of Souls by where the climbs are: round her, beside the touched spot.",
    ],
  });
}

{
  // 3 Feast of Souls
  const rnd = prng(103);
  const M = /** @type {Pt} */ ([110, 138]);
  const s1 = /** @type {Pt} */ ([64, 100]);
  const s2 = /** @type {Pt} */ ([150, 84]);
  const s3 = /** @type {Pt} */ ([40, 172]);
  const FAR = /** @type {Pt} */ ([222, 170]);
  const cast = scene({
    actors: [me({ x: M[0], y: M[1], cast: 0.6 }), ally(FAR)],
    mid: standing(s1) + standing(s2) + V.handCast(M, FAR, 0.6, rnd),
    air: note("the cast at her, self; her spirits round her"),
  });
  const land = scene({
    actors: [me({ x: M[0], y: M[1], health: 0.95 }), ally(FAR, { health: 0.8 })],
    ground: V.spentRing(s2, 0.3, rnd),
    mid:
      wind(s1, 0.3, rnd) +
      wind(s2, 0.3, rnd) +
      V.mend(M, 0.75, rnd) +
      V.mend(FAR, 0.75, rnd) +
      float([FAR[0] - 4, FAR[1] - 44], "+180", HEAL),
    air: note("two winds, one spend (the last spirit), a climb on each healed member; no thread"),
  });
  const ally3 = scene({
    actors: [me({ x: M[0], y: M[1], health: 0.95 }), ally(FAR, { health: 0.8 })],
    mid:
      V.spirit("soothing", s3, DD, FRIEND) +
      spiritBar(s3, 1, S) +
      wind(s1, 0.6, rnd) +
      wind(s2, 0.6, rnd),
    air: note("an ally's spirit counts as hers; the count is the sim's, the heal its amount"),
  });
  const none = scene({
    actors: [me({ x: M[0], y: M[1], health: 1 }), ally(FAR, { health: 1 })],
    air: note("no spirit near, or nobody hurt: it plays at the caster and draws nothing"),
  });
  rows.push({
    name: "Feast of Souls: spell, self; every allied spirit near her is destroyed, and the party is healed for each",
    beats: [cast, land, ally3, none],
    captions: [
      "The cast: 5 Energy, 1/4 s, 10 s recharge, self, area origin party (logs no area). Board E's hand cast at her. skill-used is on her, so onCaster is true and the art may play at her with no hit (playsAtCaster).",
      "One message: creature-destroyed for each allied spirit within 81 of her, any ally's, then a heal, 90 per spirit, on every party member wherever they stand. The frame holds the last spirit only (spentId), so one spend at most, at that spot; the others show as their winds. The climb on each healed hit, with hitBounds: no thread, no ring, across the map.",
      "Which spirits counted and how many is the sim's (perDestroyedSpirit, effects.ts:651-652): an ally's spirit in reach goes too. The heal's size is the float's, never the climb's. Pairing each wind with the message by time is banned: the winds are snapshot changes.",
      "No spirit within 81: nothing destroyed, no heal; nobody hurt: no healed hit. Either way the message is skill-used on her alone, playsAtCaster offers her, and the art must say nothing. Told from Spirit to Flesh by the climbs' reach: any distance, the far member included.",
    ],
  });
}

{
  // 4 Reclaim Essence
  const rnd = prng(104);
  const s1 = /** @type {Pt} */ ([130, 90]);
  const s2 = /** @type {Pt} */ ([214, 120]);
  const cast = scene({
    actors: [me({ cast: 0.7, health: 0.9 })],
    mid: standing(s1) + standing(s2) + V.handCast(ME, s1, 0.7, rnd),
    air: note("the cast at her, self; her spirits anywhere on the map"),
  });
  const pay = scene({
    actors: [me({ health: 0.9 })],
    ground: V.spentRing(s2, 0.3, rnd),
    mid:
      wind(s1, 0.3, rnd) +
      wind(s2, 0.3, rnd) +
      V.gather(ME, dir(ME, s1), 0.85, rnd) +
      float([ME[0] + 30, ME[1] - 42], "+17", ENERGY),
    air: note("the gather at her hand on energy, one spend at spent, two winds"),
  });
  const full = scene({
    actors: [me({ health: 0.9 })],
    mid: wind(s1, 0.6, rnd) + wind(s2, 0.6, rnd),
    air: note("full Energy: no energy, no gather; spent not found: the winds alone"),
  });
  const none = scene({
    actors: [me({ health: 0.9 })],
    air: note("no spirit of hers: nothing destroyed, no Energy, nothing drawn"),
  });
  rows.push({
    name: "Reclaim Essence: elite spell, self; all her spirits are destroyed, and if one was, Energy and her binding rituals recharged",
    beats: [cast, pay, full, none],
    captions: [
      "The cast: 5 Energy, 1 s, 30 s recharge, self, elite (the cinematic is out of scope). Board E's hand cast at her. Her own spirits only, wherever they stand (destroy-own-spirits, effects.ts:3090-3098).",
      "The message: creature-destroyed per spirit, then, because one died, 17 Energy to her and every binding ritual recharged. Board F's gather closes on her hand on energy, with casterBounds. One spend at the last spirit, with spentBounds: it can be across the map. The winds are the renderer's.",
      "At full Energy gainEnergy sends nothing (effects.ts:784-803): no energy, no gather, and that is true. The recharges are recharge-others, which pushes nothing (effects.ts:3215-3219): the skill bar shows them, cut. If a spirit died is the sim's: the look keys on energy, never on a count.",
      "No spirit of hers: nothing destroyed, no Energy, no recharge. The message is skill-used on her alone (onCaster), playsAtCaster offers her, and the art draws nothing. Its gather is board F's, shared with Signet of Creation, Energetic Was and board I's, no tell apart (board I's rule).",
    ],
  });
}

// ---- the two foe spells ------------------------------------------------------------------

{
  // 5 Consume Soul
  const rnd = prng(105);
  const F = /** @type {Pt} */ ([170, 128]);
  const cr1 = /** @type {Pt} */ ([216, 80]);
  const cr2 = /** @type {Pt} */ ([212, 186]);
  const cast = scene({
    actors: [me({ cast: 0.6, health: 0.6 }), foe(F)],
    mid: standing(cr1, FOE_TEAM, "anguish") + V.minion(cr2, FOE_TEAM) + V.handCast(ME, F, 0.6, rnd),
    air: note("the cast: board E's hand cast toward the foe"),
  });
  const hit = scene({
    actors: [me({ health: 0.75 }), foe(F, { health: 0.6 })],
    ground: V.take(F, 0.5, rnd),
    mid:
      standing(cr1, FOE_TEAM, "anguish") +
      V.minion(cr2, FOE_TEAM) +
      V.shardIn(cr1, F, rnd) +
      V.shardIn(cr2, F, rnd) +
      V.mend(ME, 0.75, rnd) +
      float([F[0], F[1] - 46], "57") +
      float([ME[0] + 30, ME[1] - 30], "+57", HEAL) +
      float([cr1[0] - 26, cr1[1] - 30], "105"),
    air: note("the take on the foe, the climb on her, a shard in each foe creature hit"),
  });
  const full = scene({
    actors: [me({ health: 1 }), foe(F, { health: 0.6 })],
    ground: V.take(F, 0.5, rnd),
    air: note("no creature near, her at full Health: the take alone"),
  });
  const apart = scene({
    actors: [me({ health: 0.75 }), foe(F, { health: 0.6 })],
    ground: V.take(F, 0.9, rnd),
    mid: V.minion(cr2, FOE_TEAM) + V.shardIn(cr2, F, rnd, { lit: false }) + V.mend(ME, 1, rnd, 0.6),
    air: note("no line between them: the take, the climb and the shards are three hits"),
  });
  rows.push({
    name: "Consume Soul: elite spell, a foe; life stolen from it, and damage to the foe's creatures near it",
    beats: [cast, hit, full, apart],
    captions: [
      "The cast: 5 Energy, 1 s, 5 s recharge, single foe, elite. Board E's hand cast toward the foe, the core point in the palm.",
      "One message: life-stolen on the foe (a damage hit), a heal on her (a healed hit, the caster included), and a splash of 105 on each foe creature within 350 of the foe (damage hits). Board D's take on the foe, board C's climb on her, board F's shard in each creature, thrown from the foe (one message). hitBounds: the creatures can be 350 out.",
      "No foe creature near: no splash hits. Her at full Health: the steal still lands on the foe, the heal sends nothing, so there is no climb. The take alone says the foe was drained, and that is true. The 57 and the 105 are the floats'.",
      "Never a line from the foe to her: the take, the climb and the shards are hits of one message, each at its own body, as board D's take had no run. Told from board E's drain (a take at a spirit, a thread on the ground to an ally) and Spirit Siphon (a take at a spirit, a line in the air to her hand).",
    ],
  });
}

{
  // 6 Doom
  const rnd = prng(106);
  const F = /** @type {Pt} */ ([190, 120]);
  const cast = scene({
    actors: [me({ cast: 0.7 }), foe(F)],
    mid: V.handCast(ME, F, 0.7, rnd),
    air: note("the cast: board E's hand cast toward the foe"),
  });
  const hit = scene({
    actors: [me(), foe(F, { health: 0.55 })],
    mid: V.handStrike(ME, F, 0.1, rnd) + float([F[0], F[1] - 46], "100"),
    air: note("the damage hit: board G's release at her hand, board F's shard in the foe"),
  });
  const after = scene({
    actors: [me(), foe(F, { health: 0.55 })],
    mid: V.handStrike(ME, F, 0.85, rnd),
    air: note("the release thins to a hairline; the shard stays"),
  });
  const none = scene({
    actors: [me(), foe(F)],
    air: note("no binding ritual recharging: no damage, no hit, nothing plays; the cast is spent"),
  });
  rows.push({
    name: "Doom: spell, a foe; damage for each of her binding rituals recharging, none if none",
    beats: [cast, hit, after, none],
    captions: [
      "The cast: 10 Energy, 1 s, 8 s recharge, single foe. Board E's hand cast, the core point forming in the palm.",
      "The message: damage on the foe, 50 per binding ritual of hers recharging, at most 135 (per.count recharging-skills). Board G's hand strike on the damage hit: the core point spent into the release toward the foe, board F's shard standing in it, one frame, nothing in the air. The amount is the float's: nothing in the look counts rituals.",
      "Over the strike's life the release thins to a hairline and the shard stays, board G's. Doom shares the plain hand strike with Channeled Strike and Wielder's Strike: no payoff of its own, so the name plate and the float tell it. Lightning in the sim, never electric here.",
      "Nothing recharging: no damage event, no hit, though the cast is spent. The art plays nowhere and that is true. No emptyTarget: a strike on a foe the message never named would claim damage that did not happen. How many rituals recharge is the skill bar's: cut.",
    ],
  });
}

// ---- the two signets ------------------------------------------------------------------

{
  // 7 Signet of Creation
  const rnd = prng(107);
  const s1 = /** @type {Pt} */ ([140, 86]);
  const m1 = /** @type {Pt} */ ([190, 170]);
  const use = scene({
    actors: [me({ cast: 0.7 })],
    mid: standing(s1) + V.minion(m1, FRIEND),
    air: note("the use: no art on the cast, as Signet of Spirits (board F)"),
  });
  const pay = scene({
    actors: [me({ health: 0.8 })],
    mid:
      standing(s1) +
      V.minion(m1, FRIEND) +
      V.gather(ME, dir(ME, s1), 0.85, rnd) +
      float([ME[0] + 30, ME[1] - 42], "+8", ENERGY),
    air: note("energy in the message: board F's gather at her hand; the creatures are scenery"),
  });
  const full = scene({
    actors: [me()],
    mid: standing(s1) + V.minion(m1, FRIEND),
    air: note("creatures near and no gather: she was full; the client never asks why"),
  });
  const none = scene({
    actors: [me()],
    air: note("no creature of hers in earshot: no energy, nothing drawn, the signet still used"),
  });
  rows.push({
    name: "Signet of Creation: signet, self; Energy for each of her creatures in earshot",
    beats: [use, pay, full, none],
    captions: [
      "The use: no cost, 1 s, 20 s recharge, self. A signet: no Energy spent, and no art on the cast, as Signet of Spirits on board F. skill-used is on her (onCaster).",
      "The message: 4 Energy per creature of hers within 350 (perOwnCreatureWithin), at most 10.2, an energy-gain on her: energy true. Board F's gather closes on her hand, with casterBounds. A spirit and a minion stand as scenery: no field names them, no line joins them to her.",
      "Creatures near and no gather: she was at full Energy and gainEnergy sent nothing. The look keys on energy, never on creatures in view: reading OnBodyFrame.minion (skill-signatures.ts:587-590) copies the sim and is banned. The count is cut.",
      "No creature of hers in earshot: no Energy, the signet still used and recharging. The message is skill-used on her alone; playsAtCaster offers her, and the art draws nothing. The 4 and the 10.2 are the float's.",
    ],
  });
}

{
  // 8 Signet of Binding
  const rnd = prng(108);
  const sp = /** @type {Pt} */ ([184, 92]);
  const F = /** @type {Pt} */ ([214, 172]);
  const h = V.castHand(ME, dir(ME, sp));
  const cast = scene({
    actors: [me({ cast: 0.6 }), foe(F)],
    ground: V.bindTo(h, sp, 0.6, "growing", rnd),
    mid: standing(sp, FOE_TEAM, "anguish"),
    air: note("the use: board A's chain laid from her hand toward the foe's spirit"),
  });
  const land = scene({
    actors: [me({ health: 0.6 }), foe(F)],
    ground: V.bindTo(h, sp, 1, "released", rnd),
    mid:
      standing(sp, FOE_TEAM, "anguish") +
      V.price(ME, dir(ME, sp), 0.5, rnd) +
      float([ME[0] - 4, ME[1] - 44], "80"),
    air: note("emptyTarget + targeted: the chain driven at the spirit; the price on casterPaid"),
  });
  const turned = scene({
    actors: [me({ health: 0.6 }), foe(F)],
    mid: standing(sp, FRIEND, "anguish"),
    air: note("the next snapshot: the spirit's team is hers; the renderer repaints it"),
  });
  const failed = scene({
    actors: [me(), foe(F)],
    mid: standing(sp, FOE_TEAM, "anguish"),
    air: note("failed (below Spawning 5): spell-failed on her only; no chain, no price"),
  });
  rows.push({
    name: "Signet of Binding: signet, a foe's spirit; she pays Health and takes control of it",
    beats: [cast, land, turned, failed],
    captions: [
      "The use: no cost, 2 s, 15 s recharge, target an enemy spirit. Board A's bind, aimed at a body: the chain laid link by link from her hand toward the spirit's feet, ash off the hand, while the use runs.",
      "The message: skill-used on the spirit and a sacrifice of 80 on her (casterPaid). No hit: take-control pushes nothing (effects.ts:3234-3238). With emptyTarget the spirit is a targeted hit: the chain snaps taut, a stake driven at its feet, the core on the last link. Board E's price at her on casterPaid, casterBounds. Never sized by the 80.",
      "The take is the sim's (#takeControl, simulation.ts:2945-2968): the next snapshot gives the spirit her team. Checked: spiritChanges keys on id and never compares team, so it is no leave and no arrival; drawCreature paints it from actor.team each frame. The colour turns, the renderer's.",
      "Checked: a failed signet (failChanceUnless, Spawning under 5, 50%) returns in #failsByChance (simulation.ts:6658-6676) before the release: spell-failed on her only, no skill-used, no sacrifice. So the emptyTarget chain never draws a take that did not happen, and the price never plays for nothing.",
    ],
  });
}

// ---- the three items ------------------------------------------------------------------

/** The cast of an item: board D's ash in and the urn condensing. @param {SpendItem} kind @param {number} tt @param {Rnd} rnd */
const itemCast = (kind, tt, rnd) =>
  scene({
    actors: [me({ cast: 0.6, over: V.castSpend(kind, ME, FOE, tt, rnd) })],
    air: note("the cast: board D's ash gathering into the off hand, the urn condensing"),
  });

{
  // 9 Energetic Was Lee Sa
  const rnd = prng(109);
  const held = scene({
    actors: [me({ over: V.heldSpend("energetic", ME, FOE, rnd) }), foe(FOE)],
    air: note("held 13 s: the urn, the pip lid, the pip tag; the +2 pips are the renderer's"),
  });
  const drop = scene({
    actors: [me({ health: 0.8, over: V.dropSpend("energetic", ME, FOE, 0.8, rnd, { lit: true }) })],
    mid: V.gather(ME, dir(ME, FOE), 0.85, rnd) + float([ME[0] + 30, ME[1] - 42], "+8", ENERGY),
    air: note("the drop's own message, energy: the gather at the holder's hand, the tag lit"),
  });
  const fullDrop = scene({
    actors: [me({ over: V.dropSpend("energetic", ME, FOE, 0.8, rnd) })],
    air: note("full Energy: no message; the drop on the onBody end, unlit, no gather"),
  });
  rows.push({
    name: "Energetic Was Lee Sa: item spell, self; held 13 s with more Energy pips, and Energy when it ends",
    beats: [itemCast("energetic", 0.6, rnd), held, drop, fullDrop],
    captions: [
      "The cast: 10 Energy, 2 s, 20 s recharge, self. Board D's cast as it is: ash gathers from round the off hand into the seat and the urn condenses there, the pip lid shutting last.",
      "Held 13 s (statuses/ritualist.ts:439-450), board D's urn in the off hand: the pip, a ball on a post, on D's base; the pip tag on the body side. Worn for the status's life, read from OnBodyFrame.worn. The +2 Energy pips (energyPips) are the renderer's pips: the urn never claims them.",
      "The end: the trigger on ends gives 8 Energy to the holder under the item's id, its own cause skill message with the holder as caster. Checked: energy is set and there is no hit, so it plays only with energyOnly (skill-signatures.ts:477). Board F's gather at the holder's hand with casterBounds; board D's drop; the tag lit on paid.",
      "At full Energy the gain sends nothing and the empty entry is dropped (wire.ts:496-498): no message, no gather. The status still ends: board D's drop on the onBody end, the tag unlit. Never paired with the end by time: the lit tag waits for paid (D1 #5603).",
    ],
  });
}

{
  // 10 Attuned Was Songkai and Anguished Was Lingwah
  const rnd = prng(110);
  const attHeld = scene({
    actors: [me({ over: V.heldSpend("attuned", ME, FOE, rnd) }), foe(FOE)],
    air: note("Attuned held 45 s: the tuning fork; the 41% discount has no look"),
  });
  const angHeld = scene({
    actors: [me({ over: V.heldSpend("anguished", ME, FOE, rnd) }), foe(FOE, { hexed: true })],
    air: note("Anguished held 50 s: the crossed stakes; cheaper, longer hexes have no look"),
  });
  const drops = scene({
    actors: [me({ over: V.dropSpend("anguished", ME, FOE, 0.8, rnd) })],
    air: note("either's drop: board D's, unlit; Anguished's recharge sends nothing"),
  });
  rows.push({
    name: "Attuned Was Songkai (elite, 45 s, spells and rituals cheaper) and Anguished Was Lingwah (50 s, hexes cheaper and longer): the urn, the drop",
    beats: [itemCast("attuned", 0.6, rnd), attHeld, angHeld, drops],
    captions: [
      "Attuned Was Songkai: 10 Energy, 1 1/2 s, 30 s recharge, self, elite. Anguished Was Lingwah: 5 Energy, 1 1/2 s, 30 s. Board D's cast for both: the ash in and the urn condensing, the lid shutting last.",
      "Attuned held 45 s (statuses/ritualist.ts:1012-1032): the tuning fork, two prongs on a stem, on D's base; its tag the same glyph. Spells and binding rituals cost 41% less: a cost, no event, cut. No trigger: nothing pays on the drop.",
      "Anguished held 50 s (:1061-1082): the crossed stakes, two hex pins crossed, on D's base. Ritualist hexes cost 4.2 less and last 50% longer: a cost and a duration, cut. The foe's hex arc is the renderer's and never says longer.",
      "Either's end is board D's drop, unlit. Anguished's ends trigger recharges her hexes through recharge-others, which pushes nothing (effects.ts:3215-3219): the drop message is empty and dropped (wire.ts:496-498), cut, the skill bar shows it. Attuned pays nothing at all.",
    ],
  });
}

// ---- the two elite skills ------------------------------------------------------------------

{
  // 11 Ritual Lord
  const rnd = prng(111);
  const B = /** @type {Pt} */ ([170, 96]);
  const form = scene({
    actors: [me({ over: V.lordForm("lord", ME, FOE, 0.75, rnd) })],
    mid: V.price(ME, dir(ME, FOE), 0.4, rnd) + float([ME[0] - 4, ME[1] - 44], "10"),
    air: note("the use: board E's price on casterPaid, the lead condensing at the hand"),
  });
  const worn = scene({
    actors: [me({ over: V.lordTell("lord", ME, FOE) }), foe(FOE)],
    air: note("worn 29 s: the lead, never a shell; the +4 and the 50% have no look"),
  });
  const spent = scene({
    actors: [me({ cast: 0.9, over: V.lordEnd("lord", ME, B, 0.3, rnd, { spent: true }) })],
    ground: V.bind(V.handOf(ME, dir(ME, B)), ME, dir(ME, B), 0.9, "growing", rnd),
    air: note("her next skill (a binding ritual): the end read spentBy, the lead laid, lit"),
  });
  const plain = scene({
    actors: [me({ over: V.lordEnd("lord", ME, FOE, 0.4, rnd) })],
    air: note("run out, 29 s: the plain onBody end, the links dropped loose, unlit"),
  });
  rows.push({
    name: "Ritual Lord: elite skill, self; a price in Health, and the next skill is stronger (a binding ritual recharges faster)",
    beats: [form, worn, spent, plain],
    captions: [
      "The use: 0 Energy, no activation, 45 s recharge, self, elite. A 2% sacrifice-health: board E's price at her on casterPaid, casterBounds, never sized. Board E's hand cast's ash rises into the palm and the lead condenses under it, lit for the land.",
      "Worn 29 s (statuses/ritualist.ts:770-787): the lead, the hand link and two links hanging free with a weight, held under the bar line. A skill-effect status, not an enchantment: iron at the hand, never board I's shell. Worn read from OnBodyFrame.worn. The +4 Ritualist attributes are cut.",
      "Her next skill ends it (#useNextSkillRules, simulation.ts:4713-4748). Checked: the end is logged through #logFired under ritual-lord's own id, not the next skill's, so spentBy is ritual-lord: it tells a use from a run-out, never which skill. The lead laid to the ground ahead, lit; the binding ritual's own bind is its own message.",
      "Its which is any: any skill spends it, answered or not, and the end is the same. Run out: the plain 500 ms end, the links dropped loose at the feet, unlit. The 50% faster ritual and Ritual Lord's own reset recharge are the skill bar's: cut.",
    ],
  });
}

{
  // 12 Soul Twisting
  const rnd = prng(112);
  const B = /** @type {Pt} */ ([170, 96]);
  const form = scene({
    actors: [me({ cast: 0.5, over: V.lordForm("twisting", ME, FOE, 0.75, rnd) })],
    air: note("the use: the hand cast's ash, the twist condensing round the hand"),
  });
  const worn = scene({
    actors: [me({ cast: 0.6, over: V.lordTell("twisting", ME, B) })],
    ground: V.bind(V.handOf(ME, dir(ME, B)), ME, dir(ME, B), 0.6, "growing", rnd),
    air: note("a binding ritual cast, uses left: the twist stays as it is; no count shown"),
  });
  const spent = scene({
    actors: [me({ over: V.lordEnd("twisting", ME, B, 0.3, rnd, { spent: true }) })],
    ground: V.bind(V.handOf(ME, dir(ME, B)), ME, dir(ME, B), 1, "released", rnd),
    air: note("the last use: status-expired under the ritual's id (spentBy), laid, lit"),
  });
  const plain = scene({
    actors: [me({ over: V.lordEnd("twisting", ME, FOE, 0.4, rnd) })],
    air: note("run out, 37 s: the plain onBody end, the links dropped loose, unlit"),
  });
  rows.push({
    name: "Soul Twisting: elite skill, self; her binding rituals cost less and recharge faster, for a few uses",
    beats: [form, worn, spent, plain],
    captions: [
      "The use: 5 Energy, no activation, 15 s recharge, self, elite. No sacrifice, so no price. Board E's hand cast's ash rises into the palm and the twist condenses round the hand, lit for the land.",
      "Worn 37 s (statuses/ritualist.ts:970-985): the twist, a loop of four links round the casting hand, held under the bar line. A binding ritual cast while uses remain spends one (useOwnSkillModifiers); nothing in the look counts them. The 15 less (floor 5), the 45% and the 2.6 uses are cut.",
      "Checked: the last use returns the status (status.ts useOwnSkillModifiers) and #logSpent (simulation.ts:4470, 4686-4705) logs status-expired under the binding ritual's id, so spentBy names that ritual. The twist laid to the ground ahead, lit, beside the ritual's own bind.",
      "Run out at 37 s: the plain 500 ms onBody end, the four links dropped loose at the feet, unlit. Told from Ritual Lord's lead by shape at game zoom: a loop round the hand, against a line hanging from it (measured below).",
    ],
  });
}

// ---- the sheet --------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 6;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land, the payoff", "the payoff, or a case", "the end, or not"];

// ---- the tells, measured at game zoom ------------------------------------------------------

/**
 * The board's own tells at 1 px per unit, in px, against the 4 px floor
 * boards A to I found (a 2 to 3 px difference does not read in game): the
 * render fails if one drops under it.
 */
const FLOOR = 4;
const MEASURE = (() => {
  const V1 = spiritSpendVocab(1);
  /** @type {{ tell: string, px: number }[]} */
  const out = [];
  // the spend's ring past the spirit's plate (board A's, SPIRIT_R 12.5 u)
  out.push({ tell: "spend ring past the plate, at its last", px: V1.SPENT_R - 12.5 });
  out.push({ tell: "spend flash across", px: 2 * 5 });
  out.push({ tell: "spend ring's depth", px: 2 * V1.SPENT_R * V1.SPENT_RY });
  // the lead against the twist: the twist's width less the lead's
  const linkHalf = 1.6 + 1.7 / 2;
  const leadW = 2 * linkHalf;
  const twistW = 2 * (V1.TWIST_R + linkHalf);
  out.push({ tell: "twist wider than the lead", px: twistW - leadW });
  // the lead's weight off the ground (board H's tap reaches it), worst facing
  let worstLead = Infinity;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const t = /** @type {Pt} */ ([Math.cos(ang) * 60, Math.sin(ang) * 60]);
    const h = V1.lordHand([0, 0], t);
    const bottom = h[1] + V1.HAND_LINK + V1.LEAD_LEN + 1.9;
    worstLead = Math.min(worstLead, V1.FEET - bottom);
  }
  out.push({ tell: "lead's weight off the feet", px: worstLead });
  const short = out.filter((m) => m.px < FLOOR);
  if (short.length > 0)
    throw new Error(
      `tells under ${String(FLOOR)} px: ${short.map((m) => `${m.tell} ${f(m.px)}`).join(", ")}`,
    );
  const worst = out.reduce((a, b) => (b.px < a.px ? b : a));
  return { out, worst };
})();
console.log(
  `tells at 1 px/u: ${MEASURE.out.map((m) => `${m.tell} ${f(m.px)} px`).join("; ")}; worst ${MEASURE.worst.tell}`,
);

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's marks over a body against the bar line (r+8), in units, positive
 * under the bar, over the eight facings: the lead's hand link, the twist's
 * loop (clamped, and unclamped for the record), the lids' crowns through
 * board D's seat, and board F's shard thrown from `spent` at any angle (its
 * tail). A crossing fails the render. Board C's mend and board F's gather are
 * reported as their boards measured them, not failed.
 */
const R8 = (() => {
  const V1 = spiritSpendVocab(1);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  let rawTwist = Infinity;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const t = /** @type {Pt} */ ([Math.cos(ang) * 60, Math.sin(ang) * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const h = V1.lordHand([0, 0], t);
    out.push({ mark: "lead's hand link", deg, margin: h[1] - (V1.HAND_LINK + 0.55) - bar });
    const ext = V1.TWIST_R + 1.6 + 0.85;
    const mid = Math.max(h[1], -V1.TWIST_CEIL);
    out.push({ mark: "twist's loop", deg, margin: mid - ext - bar });
    rawTwist = Math.min(rawTwist, h[1] - ext - bar);
    // the lid's crown: board D's seat with its clamp, the crown at most CROWN
    const { lidC, g } = V1.seatOf([0, 0], t);
    for (const [k, cr] of Object.entries(V1.SPEND_CROWNS))
      out.push({ mark: `${k} lid`, deg, margin: lidC[1] - g(cr) - bar });
    // board F's shard in a foe at the origin, thrown from a spent spirit at this angle
    const d = /** @type {Pt} */ ([-Math.cos(ang), -Math.sin(ang)]);
    const tip = /** @type {Pt} */ ([d[0] * -BODY * 0.45, V1.SHARD_DROP + d[1] * -BODY * 0.45]);
    const tail = tip[1] - d[1] * V1.SHARD_LEN;
    out.push({ mark: "shard from spent", deg, margin: Math.min(tip[1], tail) - 1.4 - bar });
  }
  const crossing = out.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  const worst = out.reduce((a, b) => (b.margin < a.margin ? b : a));
  return { worst, rawTwist };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under at ${String(R8.worst.deg)} deg; unclamped twist ${f(R8.rawTwist)}`,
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

// ---- row 13: the floors ------------------------------------------------------------------
/** The kit on a floor: a held urn and the lead, a spend under a wind, a shard and a climb, the chain. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const c = /** @type {Pt} */ ([46, 150]);
  const sp = /** @type {Pt} */ ([126, 92]);
  const f1 = /** @type {Pt} */ ([210, 160]);
  const s2 = /** @type {Pt} */ ([206, 64]);
  return scene({
    ground: V.spentRing(sp, 0.3, rnd, { rimmed }),
    actors: [
      {
        x: c[0],
        y: c[1],
        team: FRIEND,
        bar: false,
        over:
          V.heldSpend("energetic", c, f1, rnd, { rimmed, lit: true }) + V.lordTell("lord", c, f1),
      },
      {
        x: f1[0],
        y: f1[1],
        team: FOE_TEAM,
        bar: false,
        over: V.shardIn(f1, sp, rnd, { rimmed }),
      },
    ],
    mid:
      V.depart("pain", sp, DD, FRIEND, 0.3, rnd, { rimmed }) +
      V.mend(c, 0.75, rnd, 1, rimmed) +
      V.spirit("anguish", s2, DD, FRIEND),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: the spend's ring reads by its ash-dark under-stroke on pale stone; its flakes carry their dark centres. The lids, the lead and the stakes are iron, darker than any floor. The core flash and the lit tag are spent on pale and still read by their glow on the iron.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. The spend's ash ring shares the sand's value; its dark under-stroke and the flash at the feet carry it, and the wind rising over it is the renderer's. The iron tells (the lids, the lead) do not depend on the floor.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training ground #353926, rimmed: the spend's flakes and the shard's puff take the #5289 rim; the ring's ash stroke is lighter than the floor. The lead and the urn read by their lit iron edges and the lit tag by the core.",
      TRAIN,
    ],
    [
      kitOn(true),
      "Hall #3a3834, rimmed: the darkest shipped floor. The ring's pale-rimmed flakes and its ash stroke hold it; the shard by its pale core edge; the lids by the lit rim of D's base. The renderer's rimmed flag (#5289) carries the rest.",
      HALL,
    ],
  ],
);

// ---- row 14: reads apart I, the spend, the shards, the climbs, the takes ----------------------

{
  const rnd = prng(1400);
  const Z = 1;
  const VZ = spiritSpendVocab(Z);
  const fig = (/** @type {Actor} */ o) => figure(o, Z);
  const dd = /** @type {Pt} */ ([1, 0.3]);
  // the spend against the wind and the lid blown
  const p1 = /** @type {Pt} */ ([44, 110]);
  const p2 = /** @type {Pt} */ ([125, 110]);
  const p3 = /** @type {Pt} */ ([206, 110]);
  const spends =
    VZ.depart("pain", p1, dd, FRIEND, 0.4, rnd) +
    VZ.spentRing(p2, 0.3, rnd) +
    VZ.depart("pain", p2, dd, FRIEND, 0.4, rnd) +
    VZ.lidBlown(p3, dd, [[p3[0] - 10, p3[1] + 60]], 0.5, rnd, { joined: true }) +
    ctext(44, 150, "A: the wind", 8, C.inkDim) +
    ctext(125, 150, "J: spend + wind", 8, C.inkDim) +
    ctext(206, 150, "F: lid blown", 8, C.inkDim);
  // six ways shards reach foes: Rupture (from spent, upright), Growth, Clamor, a drop, Chain Lightning
  const q = (/** @type {number} */ ix, /** @type {number} */ iy) =>
    /** @type {Pt} */ ([ix * 83, iy * 104]);
  let shards = "";
  {
    const o = q(0, 0);
    const sp = /** @type {Pt} */ ([o[0] + 22, o[1] + 40]);
    const a = /** @type {Pt} */ ([o[0] + 62, o[1] + 34]);
    const b = /** @type {Pt} */ ([o[0] + 50, o[1] + 74]);
    shards += VZ.spentRing(sp, 0.3, rnd);
    shards += fig(foe(a, { bar: false, over: VZ.shardIn(a, sp, rnd) + VZ.ashBlind(a, rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.shardIn(b, sp, rnd) + VZ.ashBlind(b, rnd) }));
    shards += ctext(o[0] + 42, o[1] + 100, "J: Rupture", 8, C.inkDim);
  }
  {
    const o = q(1, 0);
    const a = /** @type {Pt} */ ([o[0] + 26, o[1] + 40]);
    const b = /** @type {Pt} */ ([o[0] + 60, o[1] + 70]);
    shards += fig(foe(a, { bar: false, over: VZ.growthShard(a, rnd) + VZ.ashBlind(a, rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.growthShard(b, rnd) + VZ.ashBlind(b, rnd) }));
    shards += ctext(o[0] + 42, o[1] + 100, "J: no spent", 8, C.inkDim);
  }
  {
    const o = q(2, 0);
    const a = /** @type {Pt} */ ([o[0] + 26, o[1] + 40]);
    const b = /** @type {Pt} */ ([o[0] + 60, o[1] + 70]);
    shards += fig(foe(a, { bar: false, over: VZ.growthShard(a, rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.growthShard(b, rnd) }));
    shards += ctext(o[0] + 42, o[1] + 100, "I: Growth", 8, C.inkDim);
  }
  {
    const o = q(0, 1);
    const a = /** @type {Pt} */ ([o[0] + 24, o[1] + 60]);
    const b = /** @type {Pt} */ ([o[0] + 62, o[1] + 36]);
    shards += fig(foe(a, { bar: false, over: VZ.shardIn(a, [o[0], o[1] + 90], rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.shardIn(b, a, rnd) }));
    shards += VZ.spread(a, [b], 0.3, rnd);
    shards += ctext(o[0] + 42, o[1] + 100, "H: Clamor", 8, C.inkDim);
  }
  {
    const o = q(1, 1);
    const hd = /** @type {Pt} */ ([o[0] + 20, o[1] + 56]);
    const a = /** @type {Pt} */ ([o[0] + 64, o[1] + 40]);
    shards += fig({ x: hd[0], y: hd[1], team: FRIEND, bar: false });
    shards += fig(foe(a, { bar: false }));
    shards += VZ.dropRest("glaive", hd, a, 0.8, rnd, { foes: [a] });
    shards += ctext(o[0] + 42, o[1] + 100, "H: a drop", 8, C.inkDim);
  }
  {
    const o = q(2, 1);
    const a = /** @type {Pt} */ ([o[0] + 22, o[1] + 60]);
    const b = /** @type {Pt} */ ([o[0] + 62, o[1] + 36]);
    shards += fig(foe(a, { bar: false }));
    shards += fig(foe(b, { bar: false }));
    shards += VZ.airBolt(a, b, rnd);
    shards += ctext(o[0] + 42, o[1] + 100, "Air: Chain L.", 8, C.inkDim);
  }
  // the climbs: Flesh, Feast, Consume against C's thread, E's hand and I's Boon
  let climbs = "";
  {
    const o = q(0, 0);
    const c = /** @type {Pt} */ ([o[0] + 30, o[1] + 60]);
    const sp = /** @type {Pt} */ ([o[0] + 62, o[1] + 40]);
    climbs += VZ.spentRing(sp, 0.3, rnd);
    climbs += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    climbs += VZ.mend(c, 0.75, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "J: Flesh", 8, C.inkDim);
  }
  {
    const o = q(1, 0);
    const c = /** @type {Pt} */ ([o[0] + 42, o[1] + 60]);
    climbs += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    climbs += VZ.mend(c, 0.75, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "J: Feast, far", 8, C.inkDim);
  }
  {
    const o = q(2, 0);
    const c = /** @type {Pt} */ ([o[0] + 24, o[1] + 64]);
    const fo = /** @type {Pt} */ ([o[0] + 62, o[1] + 40]);
    climbs += VZ.take(fo, 0.5, rnd);
    climbs += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    climbs += fig(foe(fo, { bar: false }));
    climbs += VZ.mend(c, 0.75, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "J: Consume", 8, C.inkDim);
  }
  {
    const o = q(0, 1);
    const sp = /** @type {Pt} */ ([o[0] + 20, o[1] + 46]);
    const al = /** @type {Pt} */ ([o[0] + 60, o[1] + 64]);
    climbs += VZ.mendSpirit("recuperation", sp, dd, FRIEND, {});
    climbs += fig({ x: al[0], y: al[1], team: FRIEND, bar: false });
    climbs += VZ.mendThread(sp, al, 0.9, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "C: thread", 8, C.inkDim);
  }
  {
    const o = q(1, 1);
    const c = /** @type {Pt} */ ([o[0] + 20, o[1] + 50]);
    const al = /** @type {Pt} */ ([o[0] + 62, o[1] + 66]);
    climbs += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    climbs += fig({ x: al[0], y: al[1], team: FRIEND, bar: false });
    climbs += VZ.handRun(c, al, 0.8, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "E: hand", 8, C.inkDim);
  }
  {
    const o = q(2, 1);
    const c = /** @type {Pt} */ ([o[0] + 42, o[1] + 60]);
    climbs += fig({
      x: c[0],
      y: c[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornShells(c, [c[0] + 60, c[1]], ["boon"], { lit: "boon" }),
    });
    climbs += VZ.mend(c, 0.75, rnd);
    climbs += ctext(o[0] + 42, o[1] + 100, "I: Boon", 8, C.inkDim);
  }
  // the takes: Consume's against D's, E's drain and Spirit Siphon
  const r = (/** @type {number} */ ix, /** @type {number} */ iy) =>
    /** @type {Pt} */ ([ix * 125, iy * 104]);
  let takes = "";
  {
    const o = r(0, 0);
    const c = /** @type {Pt} */ ([o[0] + 26, o[1] + 64]);
    const fo = /** @type {Pt} */ ([o[0] + 92, o[1] + 44]);
    takes += VZ.take(fo, 0.5, rnd);
    takes += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    takes += fig(foe(fo, { bar: false }));
    takes += VZ.mend(c, 0.75, rnd);
    takes += ctext(o[0] + 62, o[1] + 100, "J: Consume, no line", 8, C.inkDim);
  }
  {
    const o = r(1, 0);
    const c = /** @type {Pt} */ ([o[0] + 26, o[1] + 64]);
    const fo = /** @type {Pt} */ ([o[0] + 92, o[1] + 44]);
    takes += VZ.take(fo, 0.5, rnd);
    takes += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    takes += VZ.dropRest("daoshen", c, fo, 0.8, rnd, {});
    takes += fig(foe(fo, { bar: false }));
    takes += ctext(o[0] + 62, o[1] + 100, "D: a take, urn down", 8, C.inkDim);
  }
  {
    const o = r(0, 1);
    const sp = /** @type {Pt} */ ([o[0] + 26, o[1] + 44]);
    const al = /** @type {Pt} */ ([o[0] + 92, o[1] + 66]);
    takes += VZ.spirit("pain", sp, dd, FRIEND);
    takes += fig({ x: al[0], y: al[1], team: FRIEND, bar: false });
    takes += VZ.drain(sp, al, 0.8, rnd);
    takes += ctext(o[0] + 62, o[1] + 100, "E: drain, ground", 8, C.inkDim);
  }
  {
    const o = r(1, 1);
    const sp = /** @type {Pt} */ ([o[0] + 92, o[1] + 44]);
    const c = /** @type {Pt} */ ([o[0] + 26, o[1] + 66]);
    takes += VZ.spirit("pain", sp, [-1, 0.3], FOE_TEAM);
    takes += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
    takes += VZ.siphon(sp, c, 0.8, rnd);
    takes += ctext(o[0] + 62, o[1] + 100, "G: siphon, air", 8, C.inkDim);
  }
  extraRow(
    rows.length + 1,
    "Reads apart I: the spend, the shards, the climbs, the takes, at 1 px per unit",
    [
      [
        spends,
        `A spirit that ran out or was killed: board A's wind, the figure thinning, ash rising, a pile. A spirit spent with spent found: the same wind over the spend, a ring ${String(2 * V.SPENT_R)} px wide flung level along the ground and a flash at the feet. Board F's Destruction: a lid blown off an urn, ash up from the mouth, shards flying level. Up, out, or off an urn.`,
        STUDY,
      ],
      [
        shards,
        "Rupture's shards point away from the spend in the foes beside it, a blind on each. With spent missing they stand upright like Explosive Growth's, the blind telling them. Clamor's spread runs out of a struck foe; a drop's shards stand round a fallen urn; Air's Chain Lightning is a jagged pale bolt. Grey and straight, though the sim says lightning.",
        STUDY,
      ],
      [
        climbs,
        "All board C's mend, told by where and by what stands beside it. Flesh: round her, by the spend. Feast: anywhere, alone, no thread. Consume: on her while a foe's hem is taken. Board C's menders: a thread from a spirit's feet. Board E: a spout from her hand. Board I's Boon: the split shell and its lit tag.",
        STUDY,
      ],
      [
        takes,
        "Consume Soul: board D's take on a foe and the climb on her, no line between. Board D's take (Xinrae): round a holder whose urn fell. Board E's drain: a take at a spirit, a thread along the ground to an ally. Spirit Siphon: a take at a spirit, a line through the air to her hand. The take is the same; what is joined tells them.",
        STUDY,
      ],
    ],
  );
}

// ---- row 15: reads apart II, Doom and the chain, the lids, the tells, the measure ------------

{
  const rnd = prng(1500);
  const Z = 1;
  const VZ = spiritSpendVocab(Z);
  const fig = (/** @type {Actor} */ o) => figure(o, Z);
  const dd = /** @type {Pt} */ ([1, 0.3]);
  // Doom against two of board G's strikes; the chain against A's bind and B's lay
  let doomChain = "";
  {
    const pairs = /** @type {Array<[Pt, Pt, string]>} */ ([
      [[20, 50], [66, 36], "J: Doom"],
      [[100, 50], [146, 36], "G: Burn"],
      [[180, 50], [226, 36], "G: Essence"],
    ]);
    pairs.forEach(([c, t, name], i) => {
      doomChain += fig({ x: c[0], y: c[1], team: FRIEND, bar: false });
      doomChain += fig(foe(t, { bar: false }));
      doomChain += VZ.handStrike(c, t, 0.2, rnd);
      if (i === 2) doomChain += VZ.gather(c, dir(c, t), 0.85, rnd);
      doomChain += ctext(c[0] + 23, 86, name, 8, C.inkDim);
    });
    // Signet of Binding's chain, A's bind, B's lay
    const c1 = /** @type {Pt} */ ([18, 170]);
    const s1 = /** @type {Pt} */ ([68, 136]);
    doomChain += fig({ x: c1[0], y: c1[1], team: FRIEND, bar: false });
    doomChain += VZ.bindTo(VZ.castHand(c1, dir(c1, s1)), s1, 1, "released", rnd);
    doomChain += VZ.spirit("anguish", s1, dd, FOE_TEAM);
    const c2 = /** @type {Pt} */ ([104, 160]);
    doomChain += fig({ x: c2[0], y: c2[1], team: FRIEND, bar: false });
    doomChain += VZ.bind(VZ.handOf(c2, [1, -0.4]), c2, [1, -0.4], 1, "released", rnd);
    const c3 = /** @type {Pt} */ ([180, 172]);
    const a3 = /** @type {Pt} */ ([228, 150]);
    doomChain += fig({ x: c3[0], y: c3[1], team: FRIEND, bar: false });
    doomChain += fig({
      x: a3[0],
      y: a3[1],
      team: FRIEND,
      bar: false,
      over: VZ.weapon(a3, [a3[0] + 30, a3[1] - 20]),
    });
    doomChain += VZ.lay(
      VZ.castHand(c3, dir(c3, a3)),
      VZ.hand(a3, [a3[0] + 30, a3[1] - 20]),
      1,
      "released",
      rnd,
    );
    doomChain += ctext(40, 206, "J: to a spirit", 8, C.inkDim);
    doomChain += ctext(126, 206, "A: bind", 8, C.inkDim);
    doomChain += ctext(206, 206, "B: lay", 8, C.inkDim);
  }
  // seventeen held urns: J's three, H's three, D's ten, Vorizun's
  let urns = "";
  {
    /** @type {Array<[string, (c: Pt, t: Pt) => string]>} */
    const all = [
      ["J pip", (c, t) => VZ.heldSpend("energetic", c, t, rnd)],
      ["J fork", (c, t) => VZ.heldSpend("attuned", c, t, rnd)],
      ["J stakes", (c, t) => VZ.heldSpend("anguished", c, t, rnd)],
      ["H mallet", (c, t) => VZ.heldRest("kuurong", c, t, rnd)],
      ["H crescent", (c, t) => VZ.heldRest("daoshen", c, t, rnd)],
      ["H blade", (c, t) => VZ.heldRest("glaive", c, t, rnd)],
      .../** @type {import("./spirit-ash-vocab.mjs").Item[]} */ ([
        "kaolai",
        "tsungrai",
        "xinrae",
        "mingson",
        "tanasen",
        "khanhei",
        "liming",
        "xiko",
        "naomei",
        "sogolon",
      ]).map(
        (k) =>
          /** @type {[string, (c: Pt, t: Pt) => string]} */ ([
            `D ${VZ.ITEMS[k].lid.replace("the ", "")}`,
            (c, t) => VZ.heldAshes(k, c, t, rnd),
          ]),
      ),
      ["B Vorizun", (c, t) => VZ.heldUrn(c, t, rnd)],
    ];
    all.forEach(([name, draw], i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      // the urn only, the body's off hand at the cell: the body itself left out
      const c = /** @type {Pt} */ ([col * 40 + 20, row * 70 + 40]);
      const t = /** @type {Pt} */ ([c[0] + 60, c[1] + 10]);
      urns += `<g opacity="0.35">${VZ.player(c, FRIEND)}</g>`;
      urns += draw(c, t);
      urns += `<text x="${f(col * 40 + 24)}" y="${f(row * 70 + 66)}" font-family="DejaVu Sans" font-size="6.5" text-anchor="middle" fill="${C.inkDim}">${name}</text>`;
    });
  }
  // the lord tells against board I's shell, hex seats and a Monk enchantment, on one body
  let tells = "";
  {
    const face = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] + 10]);
    const g = /** @type {Pt[]} */ ([
      [40, 62],
      [124, 62],
      [208, 62],
      [40, 152],
      [124, 152],
      [208, 152],
    ]);
    const bodies = /** @type {Array<[string, Partial<Actor>]>} */ ([
      ["J: the lead", { over: VZ.lordTell("lord", g[0], face(g[0])) }],
      ["J: the twist", { over: VZ.lordTell("twisting", g[1], face(g[1])) }],
      ["I: beaded shell", { enchanted: true, over: VZ.wornShells(g[2], face(g[2]), ["sight"]) }],
      ["H: tap, B: chains", { hexed: true, under: VZ.staked(g[3]), over: VZ.tap(g[3]) }],
      ["H: the yoke", { hexed: true, over: VZ.yoke(g[4]) }],
      ["Monk enchantment", { over: VZ.monkEnchant(g[5], rnd) }],
    ]);
    bodies.forEach(([name, extra], i) => {
      tells += fig({ x: g[i][0], y: g[i][1], team: FRIEND, bar: false, ...extra });
      tells += ctext(g[i][0], g[i][1] + 34, name, 7.5, C.inkDim);
    });
  }
  // the measurement
  const lines = MEASURE.out.map((m) => `${m.tell}: ${f(m.px)} px`);
  let meas = text(10, 24, `at 1 px/u, floor ${String(FLOOR)} px:`, 9, "#d8dde3");
  lines.forEach((l, i) => {
    meas += text(14, 40 + i * 13, l, 8.5, C.inkDim);
  });
  meas += text(
    14,
    40 + lines.length * 13 + 6,
    "lids and tags: close reads (H's rule)",
    8.5,
    C.inkDim,
  );
  meas += text(
    14,
    40 + lines.length * 13 + 19,
    `r+8: worst ${R8.worst.mark}, ${f(R8.worst.margin)} u under`,
    8.5,
    C.inkDim,
  );
  meas += text(
    14,
    40 + lines.length * 13 + 32,
    `the twist unclamped: ${f(R8.rawTwist)} u (held at its ceiling)`,
    8.5,
    C.inkDim,
  );
  extraRow(
    rows.length + 2,
    "Reads apart II: Doom and the chain, seventeen urns, the lord tells, the measure, at 1 px per unit",
    [
      [
        doomChain,
        "Top: Doom is board G's plain hand strike, the release at her hand and the shard in the foe, the same as Spirit Burn's; Essence Strike adds the gather. Doom has no payoff of its own: the float and the name plate tell it. Bottom: Signet of Binding's chain ends at a standing foe spirit's feet; board A's bind at an empty spot; board B's lay at an ally's weapon hand.",
        STUDY,
      ],
      [
        urns,
        "Seventeen held urns at 1 px/u: board J's three, board H's three, board D's ten, Vorizun's plain knob. One urn, one hue: the lids are 7 u wide, the close read; the tags on the body side the far read, as D and H set. The pip and Vorizun's knob are the nearest pair, told by the post. At game zoom they share; the payoff and the effect bar carry them.",
        STUDY,
      ],
      [
        tells,
        "The lead and the twist against board I's shell, the hex seats and a Monk enchantment. Iron at the casting hand, nothing on the shoulders (I's ash shell, H's yoke), nothing on the ground (B's stakes, H's tap ends in a stake at the feet; the lead's weight hangs free over the feet), no ring and no light from above (the Monk's). Each tell is its own seat.",
        STUDY,
      ],
      [
        meas,
        `Measured from the kit's own numbers at 1 px/u: every tell is at least ${f(MEASURE.worst.px)} px (${MEASURE.worst.tell}), over the ${String(FLOOR)} px floor boards A to I found; the script fails the render if one drops under. The twist is held under the bar line when the facing lifts the hand, as board F's tags are.`,
        STUDY,
      ],
    ],
  );
}

// ---- rows 16 and 17: the stack --------------------------------------------------------------

{
  const rnd = prng(1600);
  const Z = 1.2;
  const VZ = spiritSpendVocab(Z);
  // 1: Feast among two of hers and an ally's, members hurt, one across the map
  const c1 = /** @type {Pt} */ ([100, 130]);
  const sa = /** @type {Pt} */ ([50, 96]);
  const sb = /** @type {Pt} */ ([150, 80]);
  const sc = /** @type {Pt} */ ([40, 166]);
  const al = /** @type {Pt} */ ([160, 160]);
  const far = /** @type {Pt} */ ([228, 120]);
  const s1 = scene({
    Z,
    actors: [
      { x: c1[0], y: c1[1], team: FRIEND, health: 0.95 },
      { ...ally(al, { health: 0.8 }) },
      { ...ally(far, { health: 0.7 }) },
    ],
    ground: VZ.spentRing(sc, 0.3, rnd),
    mid:
      VZ.depart("pain", sa, DD, FRIEND, 0.35, rnd) +
      VZ.depart("anguish", sb, DD, FRIEND, 0.35, rnd) +
      VZ.depart("soothing", sc, DD, FRIEND, 0.35, rnd) +
      VZ.mend(c1, 0.7, rnd) +
      VZ.mend(al, 0.7, rnd) +
      VZ.mend(far, 0.7, rnd),
    air: note("three winds, one spend at the last spirit, three climbs; nothing joins them"),
  });
  // 2: Ritual Lord, then a binding ritual
  const c2 = /** @type {Pt} */ ([60, 140]);
  const b2 = /** @type {Pt} */ ([190, 100]);
  const s2 = scene({
    Z,
    actors: [{ x: c2[0], y: c2[1], team: FRIEND, health: 0.78, over: VZ.lordTell("lord", c2, b2) }],
    mid: VZ.price(c2, dir(c2, b2), 0.5, rnd),
    air: note("Ritual Lord: the price on casterPaid, the lead worn"),
  });
  const s3 = scene({
    Z,
    actors: [
      {
        x: c2[0],
        y: c2[1],
        team: FRIEND,
        health: 0.78,
        over: VZ.lordEnd("lord", c2, b2, 0.3, rnd, { spent: true }),
      },
    ],
    ground: VZ.bind(VZ.handOf(c2, dir(c2, b2)), c2, dir(c2, b2), 1, "released", rnd),
    mid: VZ.arrive("pain", [b2[0] + 10, b2[1] + 6], [-1, 0.3], FRIEND, 0.6, rnd),
    air: note("the binding ritual: its bind and arrival; the lead laid on spentBy"),
  });
  // 4: Rupture Soul on a spirit beside two foes, then Reclaim with no spirit left
  const c4 = /** @type {Pt} */ ([50, 150]);
  const sp4 = /** @type {Pt} */ ([140, 110]);
  const fa = /** @type {Pt} */ ([200, 70]);
  const fb = /** @type {Pt} */ ([206, 160]);
  const s4 = scene({
    Z,
    actors: [
      { x: c4[0], y: c4[1], team: FRIEND },
      {
        ...foe(fa, { health: 0.5 }),
        over: VZ.shardIn(fa, sp4, rnd) + VZ.ashBlind(fa, rnd),
      },
      {
        ...foe(fb, { health: 0.5 }),
        over: VZ.shardIn(fb, sp4, rnd) + VZ.ashBlind(fb, rnd),
      },
    ],
    ground: VZ.spentRing(sp4, 0.3, rnd),
    mid: VZ.depart("pain", sp4, DD, FRIEND, 0.3, rnd),
    air: note("Rupture: shards, blinds, the spend, the wind; then Reclaim: nothing"),
  });
  extraRow(rows.length + 3, "The stack I: the card's first three, at 1.2 px per unit", [
    [
      s1,
      "Feast of Souls among two of her spirits and an ally's, members hurt, one across the map. One message: three creature-destroyed, three heals. The three winds are the renderer's, on the snapshot; one spend at spent, the last spirit destroyed; a climb on each healed member, the far one by hitBounds. Nothing joins a heal to a spirit.",
      STUDY,
    ],
    [
      s2,
      "Ritual Lord: board E's price at her on casterPaid (the 2%), and the lead condensing at the casting hand, worn. The +4 to her next skill is not drawn.",
      STUDY,
    ],
    [
      s3,
      "Then a binding ritual: its own message, board A's bind and the spirit's arrival. Ritual Lord's end comes under ritual-lord's own id (#logFired), read spentBy: the lead laid to the ground ahead, lit. The 50% faster recharge and Ritual Lord's reset recharge are the skill bar's.",
      STUDY,
    ],
    [
      s4,
      "Rupture Soul on a spirit beside two foes: the shards from spent and the blinds on both, the spend, the wind. Then Reclaim Essence with no spirit left: skill-used on her alone, no creature-destroyed, no energy. playsAtCaster offers her and the art draws nothing, the honest answer.",
      STUDY,
    ],
  ]);
}

{
  const rnd = prng(1700);
  const Z = 1.2;
  const VZ = spiritSpendVocab(Z);
  // 5: holding Energetic at full Energy, she casts Anguished
  const c5 = /** @type {Pt} */ ([80, 140]);
  const f5 = /** @type {Pt} */ ([200, 130]);
  const s5 = scene({
    Z,
    actors: [
      {
        x: c5[0],
        y: c5[1],
        team: FRIEND,
        cast: 0.7,
        over:
          VZ.dropSpend("energetic", c5, f5, 0.75, rnd) +
          VZ.castSpend("anguished", c5, f5, 0.6, rnd),
      },
    ],
    air: note("Energetic drops unlit, no gather (full); Anguished condenses"),
  });
  const s6 = scene({
    Z,
    actors: [
      {
        x: c5[0],
        y: c5[1],
        team: FRIEND,
        over: VZ.dropSpend("anguished", c5, f5, 0.8, rnd),
      },
    ],
    air: note("Anguished runs out: the drop, unlit, nothing else"),
  });
  // 7 and 8: Signet of Binding on a foe's spirit, then Signet of Creation
  const c7 = /** @type {Pt} */ ([56, 150]);
  const sp7 = /** @type {Pt} */ ([180, 96]);
  const s7 = scene({
    Z,
    actors: [{ x: c7[0], y: c7[1], team: FRIEND, health: 0.6 }],
    ground: VZ.bindTo(VZ.castHand(c7, dir(c7, sp7)), sp7, 1, "released", rnd),
    mid: VZ.spirit("anguish", sp7, DD, FOE_TEAM) + VZ.price(c7, dir(c7, sp7), 0.5, rnd),
    air: note("Binding: the chain to the foe's spirit, the price at her"),
  });
  const s8 = scene({
    Z,
    actors: [{ x: c7[0], y: c7[1], team: FRIEND, health: 0.6 }],
    mid:
      VZ.spirit("anguish", sp7, DD, FRIEND) +
      VZ.spirit("pain", [120, 70], DD, FRIEND) +
      VZ.gather(c7, dir(c7, sp7), 0.85, rnd),
    air: note("the spirit's colour turned (the renderer's); Creation's gather"),
  });
  extraRow(rows.length + 4, "The stack II: the card's last two, at 1.2 px per unit", [
    [
      s5,
      "Holding Energetic Was at full Energy, she casts Anguished Was: the new item ends the old. Energetic's ends trigger gains nothing at full Energy, so no message: its urn drops unlit with no gather. Anguished's urn condenses in the same seat, board D's cast.",
      STUDY,
    ],
    [
      s6,
      "Later Anguished's ashes run out: board D's drop on the onBody end, unlit. Its ends trigger recharges her hexes through recharge-others, which pushes nothing: the message is empty and dropped. Nothing else plays.",
      STUDY,
    ],
    [
      s7,
      "She takes a foe's spirit with Signet of Binding: skill-used on the spirit and her sacrifice. With emptyTarget the spirit is the targeted hit: board A's chain laid to its feet, the stake, the core on the last link; board E's price at her on casterPaid.",
      STUDY,
    ],
    [
      s8,
      "The next snapshot gives the spirit her team: the renderer repaints it, no leave, no arrival. Then Signet of Creation: energy for her creatures in earshot, the taken one counted by the sim, board F's gather at her hand. The count is never the client's.",
      STUDY,
    ],
  ]);
}

// ---- row 18: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1801);
  const M = /** @type {Pt} */ ([110, 138]);
  const sp = /** @type {Pt} */ ([150, 84]);
  const FAR = /** @type {Pt} */ ([222, 170]);
  const still1 = scene({
    actors: [me({ x: M[0], y: M[1] }), ally(FAR)],
    ground: V.spentRing(sp, 1, rnd),
    mid: V.mend(M, 1, rnd) + V.mend(FAR, 1, rnd),
    air: note("a spend: the ring laid at its last, the climbs settled"),
  });
  const still2 = scene({
    actors: [me({ over: V.heldSpend("attuned", ME, FOE, rnd) }), foe(FOE)],
    air: note("an urn: present at once on the land, dropped at once on the end"),
  });
  const still3 = scene({
    actors: [me({ over: V.lordTell("lord", ME, FOE) }), foe(FOE)],
    air: note("a tell: worn at once, laid or dropped at once on the end"),
  });
  const sp4 = /** @type {Pt} */ ([184, 92]);
  const still4 = scene({
    actors: [me()],
    ground: V.bindTo(V.castHand(ME, dir(ME, sp4)), sp4, 1, "released", rnd),
    mid: standing(sp4, FOE_TEAM, "anguish"),
    air: note("the chain laid whole; Doom's strike at its last frame"),
  });
  extraRow(
    rows.length + 5,
    "Reduced motion: every beat laid at its end state, no ring growing, no fall, no drift",
    [
      [
        still1,
        "A spend under reduced motion: the ring drawn at its last radius for the frame, no growing and no flash; each climb drawn settled, in the frame the message arrives. The wind is the renderer's own reduced-motion still.",
        STUDY,
      ],
      [
        still2,
        "An urn under reduced motion: board D's still. No ash gathering; the urn in the off hand the frame the status lands, the tag lit for its one frame on paid; on the end the urn on the ground at once.",
        STUDY,
      ],
      [
        still3,
        "A lord tell under reduced motion: the lead or the twist at the hand the frame the status lands, the price's ash at its end. On spentBy the chain laid whole and gone; on the plain end the links lying loose and gone.",
        STUDY,
      ],
      [
        still4,
        "Signet of Binding under reduced motion: the chain laid whole to the spirit's feet, the stake driven, no link by link. Doom and Consume Soul: board G's release thinned at once and the shard standing, the take at its end.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0)
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n${longCaptions.join("\n")}`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    26,
    "Spawning Power, the rest: spent spirits, signets, ashes, two lords, nothing new invented (Ritualist slice of #5273, board J, #5670)",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, statuses/ritualist.ts, rank 12. Bodies, bars, floats, spirits, winds: the renderer's and boards A to I's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash}, ash dark ${SPIRIT.ashDark} (the spend's ring, flakes, urns) · ash pale ${SPIRIT.ashPale} (dark-floor rims) · iron ${SPIRIT.iron}, iron lit ${SPIRIT.ironLit} (the lids, the lead, the twist, the chain, stakes, glyphs)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the spend's flash, a lit tag, a lit tell, the climb, the gather's point · no new hue; violet and pale blue-white only in the reads-apart rows`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · spend ring ${String(V.SPENT_R)} u · lead ${String(V.LEAD_LEN)} u · twist r ${String(V.TWIST_R)} u · crowns ${Object.values(V.SPEND_CROWNS).join(", ")} under D's ${String(V.CROWN)} · worst tell ${f(MEASURE.worst.px)} px · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-spend-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
