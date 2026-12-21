// Channeling board G study (#5633): the Ritualist's own strikes, the seventh
// Ritualist board of #5273 and the second in Channeling Magic. Six single-foe
// strikes (Spirit Burn, Essence Strike, Gaze from Beyond, Spirit Boon Strike,
// Channeled Strike, Wielder's Strike), the rift (Spirit Rift), the rage
// (Ancestors' Rage) and the siphon (Spirit Siphon), on top of boards A to F.
//
// The one idea: the Ritualist's own hurt is board F's shard, sent from the
// hand, and what a spirit adds shows only as its event. None of the nine has
// a projectile, so there is no flight: the shard is in the foe in the frame
// the hand releases it. "If a spirit is near" is never computed here: the
// payoff keys on `burned`, on `blind` in the foe's `applied`, on `energy`,
// and when the event is missing the look says nothing.
//
// Rows 0 to 9 at 1.4 px per unit, then the floors, two reads-apart rows at
// 1 px per unit, the stack and reduced motion. Bodies, bars, floats and the
// standing spirits are the renderer's and boards A to F's.
//
//   node scripts/assets/5273-spirit-strikes-study.mjs
//
// writes docs/art/5273-spirit-strikes-study.png.

import { C, f, panel, prng, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { spiritStrikeVocab } from "./spirit-strike-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-study-vocab.mjs").Kind} Kind */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritStrikeVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const HURT = "#ff7b72";
const HEAL = "#7ee787";
const ENERGY = "#59c2ff";
const FLAME = "#ffa657"; // FLAME_COLOUR, body-conditions.ts
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritStrikeVocab(Z);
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
/**
 * Centred small label, slid along its line so it ends inside the panel: a
 * label glued to a thing near an edge stays nearest that thing, whole.
 * @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col
 */
const ctext = (x, y, s, size, col) => {
  const hw = s.length * size * 0.29;
  const cx = Math.min(Math.max(x, 6 + hw), PW - 6 - hw);
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;
};
/**
 * The small corner note every panel carries, wrapped to the panel so no line
 * runs off its right edge; the last line sits at `y` and longer notes stack up.
 * @param {string} s @param {number} [y]
 */
const note = (s, y = 206) => {
  const lines = wrapCaption(s, PW - 16, 8);
  return lines.map((l, i) => text(8, y - (lines.length - 1 - i) * 10, l, 8, C.inkDim)).join("");
};

/**
 * The renderer's Burning on a body: three flames standing on the upper rim
 * (`body-conditions.ts`). A stand-in for the frame after the strike; the
 * board adds nothing of its own to it.
 * @param {Pt} p @param {number} Z
 */
const burnCue = (p, Z) => {
  const r = BODY * Z;
  let s = "";
  for (const ang of [-2.2, -1.57, -0.95]) {
    const bx = p[0] + Math.cos(ang) * (r - 1.5 * Z),
      by = p[1] + Math.sin(ang) * (r - 1.5 * Z);
    const tx = p[0] + Math.cos(ang) * (r + 5 * Z),
      ty = p[1] + Math.sin(ang) * (r + 5 * Z);
    const sx = -Math.sin(ang) * 2.2 * Z,
      sy = Math.cos(ang) * 2.2 * Z;
    s += `<polygon points="${f(bx - sx)},${f(by - sy)} ${f(tx)},${f(ty)} ${f(bx + sx)},${f(by + sy)}" fill="${FLAME}" opacity="0.95"/>`;
  }
  return s;
};

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([46, 156]); // the Ritualist
const SP = /** @type {Pt} */ ([112, 96]); // a spirit of hers
const SP2 = /** @type {Pt} */ ([60, 80]); // a second spirit
const FOE = /** @type {Pt} */ ([206, 150]); // the foe named
const ALLY = /** @type {Pt} */ ([126, 160]); // the ally who wears the rage
const FRIEND = C.friend;
const FOE_TEAM = C.foe;

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster. @param {Partial<Actor>} [extra] */
const caster = (extra = {}) =>
  /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.8, ...extra });
/** A foe at `p`. @param {Pt} p @param {Partial<Actor>} [extra] */
const foe = (p, extra = {}) =>
  /** @type {Actor} */ ({ x: p[0], y: p[1], team: FOE_TEAM, health: 0.75, ...extra });
/** The ally. @param {Partial<Actor>} [extra] */
const ally = (extra = {}) =>
  /** @type {Actor} */ ({ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.7, ...extra });
/** A spirit of hers standing with its bar. @param {Kind} kind @param {Pt} b @param {number} health @param {{ lit?: boolean, a?: number }} [o] */
const spiritAt = (kind, b, health, o = {}) =>
  V.spirit(kind, b, [1, 0.25], FRIEND, o) + spiritBar(b, health, S);
/** The hand strike on `t`, the shard's puff seeded. @param {Pt} t @param {number} k @param {Rnd} rnd */
const strikeOn = (t, k, rnd) => V.handStrike(CASTER, t, k, rnd);

// ---- row 0: the family ------------------------------------------------------------

{
  const rnd = prng(7);
  // the hand's shard, close
  const Z = 2.0;
  const VZ = spiritStrikeVocab(Z);
  const c0 = /** @type {Pt} */ ([56, 150]);
  const f0 = /** @type {Pt} */ ([194, 140]);
  const close = scene({
    Z,
    actors: [
      { x: c0[0], y: c0[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: f0[0],
        y: f0[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(f0, VZ.castHand(c0, dir(c0, f0)), rnd),
      },
    ],
    mid: VZ.release(c0, f0, 0.25, rnd),
    air:
      ctext(125, 40, "nothing in the air: no projectile", 8, C.inkDim) +
      ctext(60, 206, "the release at the hand", 8, C.inkDim) +
      ctext(190, 206, "the shard in, the same frame", 8, C.inkDim),
  });
  // three origins of one shard
  const sp1 = /** @type {Pt} */ ([40, 84]);
  const t1 = /** @type {Pt} */ ([212, 76]);
  const b2 = /** @type {Pt} */ ([48, 140]);
  const t2 = /** @type {Pt} */ ([212, 136]);
  const c3 = /** @type {Pt} */ ([48, 196]);
  const t3 = /** @type {Pt} */ ([212, 192]);
  const origins = scene({
    actors: [
      {
        x: t1[0],
        y: t1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.shardIn(t1, sp1, rnd),
      },
      {
        x: b2[0],
        y: b2[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V.wornRider(b2, t2, "splinter", rnd, { lit: true }),
      },
      { x: t2[0], y: t2[1], team: FOE_TEAM, health: 0.6, bar: false, over: V.shardIn(t2, b2, rnd) },
      { x: c3[0], y: c3[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: t3[0],
        y: t3[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.shardIn(t3, V.castHand(c3, dir(c3, t3)), rnd),
      },
    ],
    mid:
      V.chanSpirit("fury", sp1, [1, 0.1], FRIEND, { lit: true }) +
      V.shot(V.handOf(sp1, dir(sp1, t1)), [130, 80], 1) +
      V.splinter(b2, t2, 0.5, rnd) +
      V.release(c3, t3, 0.25, rnd),
    air:
      ctext(130, 60, "A, F: a spirit's shot flies", 7.5, C.inkDim) +
      ctext(130, 118, "F: the splinter off the bearer's side", 7.5, C.inkDim) +
      ctext(130, 176, "G: the hand's release, no flight", 7.5, C.inkDim),
  });
  // the rift and the rage ring, close
  const rp = /** @type {Pt} */ ([76, 150]);
  const rb = /** @type {Pt} */ ([196, 120]);
  const reach = scene({
    actors: [
      {
        x: rb[0],
        y: rb[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V.rageRing(rb, 0.15, rnd),
      },
    ],
    ground: V.rift(rp, 1, rnd),
    air:
      ctext(76, 40, "the rift: a lens in the ground, its reach ringed", 7.5, C.inkDim) +
      ctext(196, 196, "the rage ring: four shards round the hem", 7.5, C.inkDim),
  });
  // the siphon run against the gather
  const c4 = /** @type {Pt} */ ([48, 150]);
  const s4 = /** @type {Pt} */ ([200, 84]);
  const runs = scene({
    actors: [{ x: c4[0], y: c4[1], team: FRIEND, health: 0.8, bar: false }],
    mid:
      V.spirit("pain", s4, [-1, 0.25], FRIEND, { a: 0.9 }) +
      V.siphon(s4, c4, 0.8, rnd) +
      ctext(
        125,
        206,
        "the siphon run: one straight line in the air, from one spirit",
        7.5,
        C.inkDim,
      ),
    air:
      ctext(125, 24, "against board F's gather (row 11):", 7.5, C.inkDim) +
      ctext(125, 34, "a full ring, no spirit", 7.5, C.inkDim),
  });
  rows.push({
    name: "The family: the Ritualist's own hurt is board F's shard, sent from the hand, and what a spirit adds shows only as its event",
    beats: [close, origins, reach, runs],
    captions: [
      `The hand strike at 2 px/u. None of the nine has a projectile, so there is no dart in the air: the cast's core point at the reaching hand spends itself into the release, a straight ${String(V.RELEASE_LEN)} u streak of ash toward the foe, and board F's shard (${String(V.SHARD_LEN)} u, ${String(V.SHARD_DROP)} u under the centre) is already standing in the foe. The hand is the tell.`,
      "Three origins of one shard. Top, boards A and F: a spirit's shot flies, the spirit's chest mark lit. Middle, board F's Splinter: the shard off the bearer's side, the tag lit on the cuff. Bottom, board G: the hand's release, no flight, the lit point at the Ritualist's hand. The shard in the foe is the same in all three; its origin is told by who is lit.",
      `The two shapes that are not a shard. Spirit Rift: a lens split in the ground at the foe's spot, dark ash with a faint core seam, ash rising out of it, the pulse's reach (${String(V.RIFT_R)} u, AREA_ADJACENT) a thin dashed ring. Ancestors' Rage: four ${String(V.RAGE_SHARD)} u shards circling low round the bearer's hem, points out, on a dark ring, nothing above the hem.`,
      "Spirit Siphon's run: board D's take at the spirit's feet, then ash on one straight line through the air from the spirit's chest to the caster's hand, the core point forming there on the arrival. Board E's drain runs on the ground to an ally's feet; board F's gather closes a full ring on the hand from nowhere. The siphon has one spirit and one line.",
    ],
  });
}

// ---- the six single-foe strikes -----------------------------------------------------

{
  const rnd = prng(101);
  // 1 Spirit Burn
  rows.push({
    name: "Spirit Burn: 41 lightning to the foe; Burning 4.2 s if any spirit is within earshot of the caster",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), foe(FOE)],
        mid: spiritAt("pain", SP, 0.9) + V.handCast(CASTER, FOE, 0.6, rnd),
        air: note("5 energy, 1 s cast, 6 s recharge; board E's hand cast"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.6 })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 0.2, rnd),
        air:
          float([FOE[0], FOE[1] - 36], "-41") +
          note("the strike message: damage on the foe, targeted"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.6, over: burnCue(FOE, S) })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 0.8, rnd),
        air: note("burned: the renderer's flames the next frame; the spirit does not light"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.6 })],
        mid: strikeOn(FOE, 0.8, rnd),
        air: note("no spirit near: no status-applied, the shard alone"),
      }),
    ],
    captions: [
      "The cast: board E's hand cast, the ash rising into the palm and the core point forming there. All nine of the board share it; the strike reads apart at the land, not in the hands. The spirit standing near is drawn as it stands: nothing on the board ever asks it whether it counted.",
      "The land: the release at the hand and the shard in the foe, in the one frame of the strike message, whose one hit is the damage marked targeted. The float carries the 41. No flight, so a strike into a foe behind a wall shows the shard and the release with nothing between them, and that is true to the sim.",
      "The payoff: when Burning went on, the message carries a status-applied, `burned` is set and the renderer's Burning stands on the foe from the next frame. The board adds nothing: there is no new hue for Burning (board F's rule), and no spirit lights up, because which spirit counted is not on the wire.",
      "The end: with no spirit within earshot the message has the damage alone, and the look is the shard alone. The same when Burning was already on and the sim refreshed it (a status-refreshed, not applied). The look says only what the message says.",
    ],
  });
  // 2 Essence Strike
  rows.push({
    name: "Essence Strike: 51 lightning; the caster gains 7 Energy if a spirit is within earshot",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), foe(FOE)],
        mid: spiritAt("pain", SP, 0.9) + V.handCast(CASTER, FOE, 0.6, rnd),
        air: note("5 energy, 1 s cast, 8 s recharge"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 0.2, rnd),
        air: float([FOE[0], FOE[1] - 36], "-51") + note("damage on the foe"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid:
          spiritAt("pain", SP, 0.9) +
          strikeOn(FOE, 1, rnd) +
          V.gather(CASTER, dir(CASTER, FOE), 0.75, rnd),
        air:
          float([CASTER[0], CASTER[1] - 40], "+7", ENERGY) +
          note("energy: board F's gather at the hand (casterBounds)"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 0.8, rnd),
        air: note("full Energy: gainEnergy sends nothing; the shard alone"),
      }),
    ],
    captions: [
      "The cast: the hand cast, the same as Spirit Burn's. The two are told apart by their payoffs only, and only when those happened. A plain Essence Strike and a plain Spirit Burn are the same shard: row 12 measures why the board does not give each its own.",
      "The land: the release and the shard, the float's 51. The shard points away from the hand, as every shard on the board points away from its origin.",
      "The payoff: the `energy` flag, set by an energy-gain on the caster, plays board F's gather at the hand: ash drawn in from a full ring to the reaching hand, the core point forming there. It is Signet of Spirits' beat because it is the same event. Essence Strike's is told from the signet's by the shard standing in a foe at the same time. Needs `casterBounds`.",
      "The end: the event can be missing with a spirit near. A caster at full Energy gains nothing and the sim sends no energy-gain, so nothing gathers. The look says nothing, and that is true. No client earshot check stands in for the event.",
    ],
  });
  // 3 Gaze from Beyond
  rows.push({
    name: "Gaze from Beyond: 56 lightning; Blind 5.2 s if a spirit is within earshot",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), foe(FOE)],
        mid: spiritAt("pain", SP, 0.9) + V.handCast(CASTER, FOE, 0.6, rnd),
        air: note("5 energy, 1 s cast, 10 s recharge"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 0.2, rnd),
        air: float([FOE[0], FOE[1] - 36], "-56") + note("damage on the foe"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55, over: V.ashBlind(FOE, rnd) })],
        mid: spiritAt("pain", SP, 0.9) + strikeOn(FOE, 1, rnd),
        air: note("blind in the foe's applied: board A's ash blind once, at the eyes"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid:
          spiritAt("pain", SP, 0.9) +
          strikeOn(FOE, 0.8, rnd) +
          V.ashDrift([FOE[0], FOE[1] - 10], 3, [0, -1], 0.8, rnd, 0.5),
        air: note("after: the worn Blind is the renderer's; the ash thins"),
      }),
    ],
    captions: [
      "The cast: the hand cast. Gaze from Beyond is a strike with a Blind on it, not a blind with a strike: it shares the family's cast and land and shows its name only at the payoff.",
      "The land: the release and the shard, the float's 56.",
      "The payoff: `blind` in the foe's applied plays board A's ash blind once, the band of ash across the eyes with its puff. Shadowsong's blind is the same band (board A), told from this one by the shard under it and by what is lit: there a spirit's chest mark, here the Ritualist's hand. From the next frame the worn Blind is the renderer's cue.",
      "The end: the ash of the blind thins and is gone within the strike's life. With no spirit near, no status-applied, no band: the shard alone. Blind already on refreshes, not applies, and the band does not play again.",
    ],
  });
  // 4 Spirit Boon Strike
  rows.push({
    name: "Spirit Boon Strike: 56 lightning to the foe; 56 Health to each of the caster's own spirits within earshot",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), foe(FOE)],
        mid:
          spiritAt("pain", SP, 0.5) +
          spiritAt("shelter", SP2, 0.4) +
          V.handCast(CASTER, FOE, 0.6, rnd),
        air: note("5 energy, 1 s cast, 3 s recharge; two hurt spirits of hers"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: spiritAt("pain", SP, 0.5) + spiritAt("shelter", SP2, 0.4) + strikeOn(FOE, 0.2, rnd),
        air:
          float([FOE[0], FOE[1] - 36], "-56") +
          note("damage on the foe, and a heal hit on each hurt spirit"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid:
          spiritAt("pain", SP, 0.8) +
          spiritAt("shelter", SP2, 0.7) +
          strikeOn(FOE, 1, rnd) +
          V.mend(SP, 0.7, rnd) +
          V.mend(SP2, 0.7, rnd),
        air:
          float([SP[0], SP[1] - 50], "+56", HEAL) +
          float([SP2[0], SP2[1] - 50], "+56", HEAL) +
          note("healed on each spirit: board C's climb, no run (hitBounds)"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: spiritAt("pain", SP, 1) + spiritAt("shelter", SP2, 1) + strikeOn(FOE, 0.8, rnd),
        air: note("spirits at full Health: no heal event, the shard alone"),
      }),
    ],
    captions: [
      "The cast: the hand cast toward the foe. The spirits that will be healed are the caster's own within earshot, measured from the caster; nothing in the cast points at them.",
      "The land: the release and the shard on the foe, and in the same message a heal hit on each of her own spirits that was hurt. A spirit at full Health sends no event and is no hit.",
      "The payoff: at each healed spirit, board C's mend climb, the ash gathering at its feet and the core line rising with the two green edges, exactly as a healing spirit's own mend. No run from the foe and no thread from the caster: no event says where the heal came from, and a run would pair two things by guesswork. The spirits can stand far from the frame's `at`: `hitBounds` on the art.",
      "The end: at full Health the spirits get nothing and show nothing. The foe's shard stands alone, and Spirit Boon Strike then looks like any plain strike of the six (row 12). Numbers belong to the floats: neither 56 scales a mark.",
    ],
  });
  // 5 Channeled Strike
  rows.push({
    name: "Channeled Strike: 77 lightning, +29 in the same packet while the caster holds an item",
    beats: [
      scene({
        actors: [caster({ cast: 0.3 }), foe(FOE)],
        mid: V.heldUrn(CASTER, FOE, rnd) + V.handCast(CASTER, FOE, 0.3, rnd),
        air: note("10 energy, 2 s cast, 4 s recharge; board D's held urn"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.45 })],
        mid: V.heldUrn(CASTER, FOE, rnd) + strikeOn(FOE, 0.2, rnd),
        air: float([FOE[0], FOE[1] - 36], "-106") + note("one damage packet: 77 and 29 together"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.45 })],
        mid: V.heldUrn(CASTER, FOE, rnd) + strikeOn(FOE, 0.8, rnd),
        air: note("the bonus has no event: cut; the urn in the hand already says it"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.55 })],
        mid: strikeOn(FOE, 0.8, rnd),
        air:
          float([FOE[0], FOE[1] - 36], "-77") +
          note("no item held: the same shard, a smaller float"),
      }),
    ],
    captions: [
      "The cast: the hand cast while the caster holds board D's urn in the other hand (an item spell up). The 2 s cast is the board's longest: the cast bar carries it.",
      "The land: the release and the shard, one damage packet of 106. The bonus is a conditionalBonus folded into the packet in the sim; the wire carries one damage with one amount.",
      "The payoff: none. The +29 has no event of its own, and reading the caster's held item off the snapshot to say the bonus landed would copy the sim's test. Cut. The held urn in the hand already shows the item, and the float shows the sum.",
      "The end: without an item, the same shard and a 77. A plain Channeled Strike and a plain Spirit Burn are one look. The cast bar (2 s against 1 s) and the float are what tell them, and the board says so measured in row 12.",
    ],
  });
  // 6 Wielder's Strike
  rows.push({
    name: "Wielder's Strike: 50 lightning, +42 in the same packet while the caster wears a weapon spell",
    beats: [
      scene({
        actors: [caster({ cast: 0.6, over: V.wornRider(CASTER, FOE, "splinter", rnd) }), foe(FOE)],
        mid: V.handCast(CASTER, FOE, 0.6, rnd),
        air: note("5 energy, 1 s cast, 6 s recharge; board F's band on the caster"),
      }),
      scene({
        actors: [
          caster({ over: V.wornRider(CASTER, FOE, "splinter", rnd) }),
          foe(FOE, { health: 0.5 }),
        ],
        mid: strikeOn(FOE, 0.2, rnd),
        air: float([FOE[0], FOE[1] - 36], "-92") + note("one damage packet: 50 and 42 together"),
      }),
      scene({
        actors: [
          caster({ over: V.wornRider(CASTER, FOE, "splinter", rnd) }),
          foe(FOE, { health: 0.5 }),
        ],
        mid: strikeOn(FOE, 0.8, rnd),
        air: note("the bonus has no event: cut; the band already says it"),
      }),
      scene({
        actors: [caster(), foe(FOE, { health: 0.6 })],
        mid: strikeOn(FOE, 0.8, rnd),
        air: float([FOE[0], FOE[1] - 36], "-50") + note("no weapon spell worn: the same shard"),
      }),
    ],
    captions: [
      "The cast: the hand cast while the caster wears a weapon spell of her own, board F's band on the cuff with its tag (Splinter's fan here). The band is not lit: Wielder's Strike is a spell, not a weapon attack, and the rider does not fire.",
      "The land: the release and the shard, one damage packet of 92.",
      "The payoff: none. The +42 joins the packet in the sim and has no event. Reading the caster's weapon spell off the snapshot would copy the sim. Cut. Board F's band already shows the weapon spell; the float shows the sum.",
      "The end: without a weapon spell, the same shard and a 50. Spirit Burn, Channeled Strike and Wielder's Strike with no payoff are one look, by decision: row 12 measures that a per-skill shard would be a 2 to 3 px difference at game zoom, below what boards A to F found readable.",
    ],
  });
}

// ---- the rift, the rage and the siphon -----------------------------------------------

{
  const rnd = prng(202);
  const RP = /** @type {Pt} */ ([170, 164]); // where the rift opens: the named foe's feet at the cast
  const RF1 = /** @type {Pt} */ ([170, 140]); // the foe named
  const RF2 = /** @type {Pt} */ ([220, 150]); // another, within 40 u of the rift
  // 7 Spirit Rift
  rows.push({
    name: "Spirit Rift: a 3.1 s ground effect at the foe's spot; at 3 s, 105 lightning and Cracked Armor 16.2 s to every adjacent foe",
    beats: [
      scene({
        actors: [caster({ cast: 0.5 }), foe(RF1), foe(RF2)],
        mid: V.handCast(CASTER, RF1, 0.5, rnd),
        air: note("10 energy, 2 s cast, 5 s recharge; the cast message has no hit"),
      }),
      scene({
        actors: [caster(), foe(RF1), foe(RF2)],
        ground: V.rift(RP, 1, rnd),
        air: note("the snapshot's ground effect: groundPulse paintGround, 3.1 s"),
      }),
      scene({
        actors: [caster(), foe(RF1, { health: 0.4 }), foe(RF2, { health: 0.45 })],
        ground: V.riftBurst(RP, [RF1, RF2], 0.6, rnd),
        air:
          float([RF1[0], RF1[1] - 36], "-105") +
          float([RF2[0], RF2[1] - 36], "-105") +
          note("the burst message at 3 s: area and hits; paintBurst and impact"),
      }),
      scene({
        actors: [caster(), foe(RF1, { x: 112, y: 76 }), foe(RF2, { x: 208, y: 80 })],
        ground: V.riftClose(RP, 0.7, rnd),
        air: note("nobody adjacent: no message; the rift closes empty over its ash"),
      }),
    ],
    captions: [
      "The cast: the hand cast toward the foe, 2 s. The cast message carries skill-used and nothing else (create-ground-effect sends no event), so there is no hit and the impact art does not play. The rift's arrival is the snapshot's: a ground effect under ritualist.spirit-rift, anchored where the foe stood. It does not follow.",
      `The rift lies open for its 3.1 s in the groundPulse art's paintGround: the dark lens with its faint core seam, ash rising slowly, and the pulse's reach (${String(V.RIFT_R)} u) as a thin dashed ring where the renderer draws a plain disc today. The foe can walk out of it; the rift stays. pulseTimes gives the burst at startedAt + 3.`,
      "The burst: one message under the skill from the owner, with the area and a damage hit on every foe adjacent to the rift then, cracked-armor in applied. paintBurst flashes the lens and throws the ash up; the impact sends board F's shard flat out of the lens into each foe hit. Area and hits ride one message: no join. Cracked Armor's worn look is the renderer's; no land mark.",
      "The end: the lens narrows back to a hairline over an ash pile. With nobody adjacent at 3 s the sim sends no message, and the rift opens and closes with no shard: true. A foe that stepped in late is hit; one that left is not. The 105 and the 16.2 s are the float's and the bar's.",
    ],
  });
  // 8 Ancestors' Rage
  const RG1 = /** @type {Pt} */ ([206, 150]);
  const RG2 = /** @type {Pt} */ ([150, 100]);
  rows.push({
    name: "Ancestors' Rage: on an ally 3 s; each whole second, 41 lightning from the caster to her foes adjacent to the bearer, never the bearer",
    beats: [
      scene({
        actors: [caster({ cast: 0.6 }), ally(), foe(RG1), foe(RG2)],
        mid: V.handCast(CASTER, ALLY, 0.6, rnd),
        air: note("5 energy, 1 s cast, 8 s recharge, a skill on an ally"),
      }),
      scene({
        actors: [caster(), ally({ over: V.rageRing(ALLY, 0.1, rnd) }), foe(RG1), foe(RG2)],
        air: note("status-applied on the ally: the ring forms (onBody, marked)"),
      }),
      scene({
        actors: [
          caster(),
          ally({ over: V.rageRing(ALLY, 0.35, rnd, { lit: true }) }),
          foe(RG1, { health: 0.6 }),
          foe(RG2, { health: 0.6 }),
        ],
        mid: V.ragePulse(ALLY, [RG1, RG2], 1, rnd, { phase: 0.35 }),
        air:
          float([RG1[0], RG1[1] - 36], "-41") +
          float([RG2[0], RG2[1] - 36], "-41") +
          note("a pulse message: damage on each adjacent foe; source = the bearer"),
      }),
      scene({
        actors: [
          caster(),
          ally({ over: V.rageRing(ALLY, 0.9, rnd, { a: 0.45 }) }),
          foe(RG1, { health: 0.6 }),
          foe(RG2, { health: 0.6, x: 110, y: 70 }),
        ],
        mid: V.ashPile([ALLY[0], ALLY[1] + 4], 4, rnd, 0.6),
        air: note("the end: the ring thins and is gone; no foe adjacent, no pulse"),
      }),
    ],
    captions: [
      "The cast: the hand cast toward the ally (single-ally takes the caster herself and her spirits too). The cast message has skill-used on the ally and status-applied ancestors-rage there: a hit, marked once the onBody art exists.",
      `Worn: the rage ring, an onBody look for the status's life from the wire's startedAt and endsAt. Four ${String(V.RAGE_SHARD)} u shards circle low round the hem on a dark ash ring, points out, turning slowly. Nothing above the hem, so nothing near r+8. It reads apart from board F's band (on the wrist, with a tag) and from board A's stances (on a spirit, with stakes).`,
      "The pulse: a message under the same skill from the Ritualist, damage on each foe adjacent to the bearer, no area and no bearer. The ring lights and board F's shard flies flat from it into each foe hit. The bearer is a snapshot join: the one body wearing ancestors-rage whose casterId is the message's caster, fed as the frame's source. Cast and pulse are told by their hits, never by time.",
      "The end: the ring thins with the status and leaves board A's ash at the feet. With no foe adjacent at a whole second the sim sends nothing and nothing plays. A status ending between pulses deals no partial one: the look reads messages, so it never draws a pulse from the clock. When the bearer join is not unique the land plays alone (row 11).",
    ],
  });
  // 9 Spirit Siphon
  const SS = /** @type {Pt} */ ([160, 92]); // the nearest spirit, of any team
  rows.push({
    name: "Spirit Siphon: the nearest spirit of any team loses all its Energy; the caster gains 54% of it",
    beats: [
      scene({
        actors: [caster({ cast: 0.8 })],
        mid:
          V.spirit("pain", SS, [-1, 0.25], FOE_TEAM, {}) +
          spiritBar(SS, 0.8, S) +
          V.handCast(CASTER, SS, 0.8, rnd),
        air: note("5 energy, 1/4 s cast, 3 s recharge, a spell on self"),
      }),
      scene({
        actors: [caster()],
        mid:
          V.spirit("pain", SS, [-1, 0.25], FOE_TEAM, {}) +
          spiritBar(SS, 0.8, S) +
          V.siphon(SS, CASTER, 0.3, rnd, { gained: false }),
        air:
          float([SS[0], SS[1] - 48], "-12", ENERGY) +
          note("energy-loss on the spirit: a hit with energyLossHits; the take"),
      }),
      scene({
        actors: [caster()],
        mid:
          V.spirit("pain", SS, [-1, 0.25], FOE_TEAM, {}) +
          spiritBar(SS, 0.8, S) +
          V.siphon(SS, CASTER, 1, rnd),
        air:
          float([CASTER[0], CASTER[1] - 40], "+6", ENERGY) +
          note("energy-gain on the caster: the run to the hand (casterBounds)"),
      }),
      scene({
        actors: [caster()],
        mid:
          V.spirit("pain", SS, [-1, 0.25], FOE_TEAM, {}) +
          spiritBar(SS, 0.8, S) +
          V.siphon(SS, CASTER, 1, rnd, { gained: false }),
        air: note("caster full, or a gain that rounds to 0: the take alone"),
      }),
    ],
    captions: [
      "The cast: a quarter second of the hand cast toward the nearest spirit, here a foe's Pain. The spell is on self: skill-used lands on the caster (onCaster). The nearest living spirit within 420 u of any team, walls ignored, is the sim's pick; the client learns which only from the hit.",
      "The take: with energyLossHits on the art, the spirit's energy-loss makes it a hit (energyLost), and board D's take plays at its feet: the ash lifts off the hem and scatters low, the ground darkening. The spirit's Energy is the float's; nothing scales. The spirit can stand far from the frame's `at`: `hitBounds`.",
      "The run: only on `energy`, an energy-gain on the caster, ash goes on one straight line through the air from the spirit's chest to the caster's hand and the core point forms there. It reads apart from board E's drain (the ground, an ally's feet), board F's gather (a ring, no spirit) and a Mesmer's drain (pink hairlines) by its one grey line from one spirit. Needs `casterBounds`.",
      "The end: a full caster drains with no arrival, and a gain that rounds to 0 sends nothing, so the take plays alone: true in both. No spirit in range, or one with no Energy: skill-used alone, and playsAtCaster plays the art with no hits, which draws nothing. The board recommends no cast flourish for that case.",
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
const EXTRA_ROWS = 5;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land, the arrival", "the work, the payoff", "the end, or not"];

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's marks over a body against the bar line (r+8) over the eight
 * facings, in units, positive under the bar: the release's far end, the
 * siphon's arrival point, the rage ring's highest shard tip and board F's
 * shard tail. A crossing fails the render.
 */
const R8 = (() => {
  const V1 = spiritStrikeVocab(1);
  const c = /** @type {Pt} */ ([0, 0]);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const d = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);
    const t = /** @type {Pt} */ ([d[0] * 60, d[1] * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const e = V1.releaseEnd(c, t);
    const h = V1.castHand(c, d);
    const rawEnd = h[1] + V1.dir(h, t)[1] * V1.RELEASE_LEN - V1.RELEASE_W / 2;
    out.push({ mark: "raw release", deg, margin: rawEnd - bar });
    out.push({ mark: "release end", deg, margin: e[1] - V1.RELEASE_W / 2 - bar });
    out.push({ mark: "release point", deg, margin: h[1] - V1.CAST_CORE - bar });
    out.push({ mark: "siphon arrival", deg, margin: V1.castHand(c, d)[1] - V1.CAST_CORE - bar });
    for (let j = 0; j < 4; j++) {
      const p = V1.ringPt(c, j, 4, i / 8);
      const o = V1.dir([0, V1.RAGE_DROP], p);
      const tip = V1.step(p, o, V1.RAGE_SHARD);
      out.push({ mark: "rage tip", deg, margin: tip[1] - 1.4 - bar });
    }
    const tip = -(BODY * 0.45) + V1.SHARD_DROP;
    out.push({ mark: "shard tail", deg, margin: tip - V1.SHARD_LEN - 1.35 - bar });
  }
  const mine = out.filter((r) => r.mark !== "raw release");
  const worst = mine.reduce((a, b) => (b.margin < a.margin ? b : a));
  const rawWorst = out
    .filter((r) => r.mark === "raw release")
    .reduce((a, b) => (b.margin < a.margin ? b : a));
  const crossing = mine.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  return { worst, rawWorst };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under at ${String(R8.worst.deg)} deg; an unclamped release would be ${f(Math.abs(R8.rawWorst.margin))} u ${R8.rawWorst.margin < 0 ? "over" : "under"} at ${String(R8.rawWorst.deg)} deg`,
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

// ---- row 10: the floors ------------------------------------------------------------------
/** The kit on a floor: a hand strike, the rift open, the rage ring and the siphon run. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const c = /** @type {Pt} */ ([44, 170]);
  const f1 = /** @type {Pt} */ ([190, 176]);
  const rp = /** @type {Pt} */ ([150, 96]);
  const b = /** @type {Pt} */ ([214, 110]);
  const sp = /** @type {Pt} */ ([96, 60]);
  return scene({
    ground: V.rift(rp, 1, rnd, { rimmed }),
    actors: [
      { x: c[0], y: c[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: f1[0],
        y: f1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: V.shardIn(f1, V.castHand(c, dir(c, f1)), rnd, { rimmed }),
      },
      {
        x: b[0],
        y: b[1],
        team: FRIEND,
        health: 0.6,
        bar: false,
        over: V.rageRing(b, 0.2, rnd, { rimmed, lit: true }),
      },
    ],
    mid:
      V.release(c, f1, 0.3, rnd, { rimmed }) +
      V.spirit("pain", sp, [-1, 0.25], FOE_TEAM, { a: 0.9 }) +
      V.siphonRun(sp, c, 0.75, rnd, { rimmed }),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: the ash is darker than the floor, so the release, the shard and the ring read as grey strokes on pale stone, the dark under-strokes carrying them. The rift's lens is the darkest thing on the panel and reads first. The core edges, the hand's point and the siphon's arrival are the light things.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. The ash shares the sand's value, so the release and the shard are carried by their dark under-strokes and the core at the hand, the ring by its dark ellipse. The rift holds: its lens is a 40% step down from the sand, and its seam is light.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training ground #353926, rimmed: the pale rim on every flake keeps the release, the siphon's line and the ring's shards off a floor they would otherwise sink into. The rift's dark lens is the one mark that loses contrast here, so its core seam is kept lit on dark floors (seam alpha 0.35 up to 0.5): the recommendation.",
      TRAIN,
    ],
    [
      kitOn(true),
      "Hall #3a3834, rimmed: the darkest shipped floor. The lens reads by its light seam and its ash edge line, not by its fill, and the reach ring is faint: the study accepts that and lets the renderer's plain ground disc stay under the lens on the two dark floors, as it does today.",
      HALL,
    ],
  ],
);

// ---- row 11: reads apart I, at game zoom --------------------------------------------------

{
  const rnd = prng(1101);
  const Z = 1;
  const VZ = spiritStrikeVocab(Z);
  // three origins at 1 px/u
  const o1 = /** @type {Pt} */ ([40, 60]);
  const t1 = /** @type {Pt} */ ([120, 56]);
  const o2 = /** @type {Pt} */ ([40, 120]);
  const t2 = /** @type {Pt} */ ([120, 116]);
  const o3 = /** @type {Pt} */ ([40, 180]);
  const t3 = /** @type {Pt} */ ([120, 176]);
  const originsZ = scene({
    Z,
    actors: [
      {
        x: t1[0],
        y: t1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(t1, o1, rnd),
      },
      {
        x: o2[0],
        y: o2[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: VZ.wornRider(o2, t2, "splinter", rnd, { lit: true }),
      },
      {
        x: t2[0],
        y: t2[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(t2, o2, rnd),
      },
      { x: o3[0], y: o3[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: t3[0],
        y: t3[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(t3, VZ.castHand(o3, dir(o3, t3)), rnd),
      },
    ],
    mid:
      VZ.chanSpirit("fury", o1, [1, 0], FRIEND, { lit: true }) +
      VZ.shot(VZ.handOf(o1, dir(o1, t1)), [84, 58], 1) +
      VZ.splinter(o2, t2, 0.5, rnd) +
      VZ.release(o3, t3, 0.25, rnd),
    air:
      ctext(190, 60, "a spirit's shot (A, F)", 7.5, C.inkDim) +
      ctext(190, 120, "the splinter (F)", 7.5, C.inkDim) +
      ctext(190, 180, "the hand's release (G)", 7.5, C.inkDim) +
      ctext(125, 206, "1 px/unit", 7.5, C.inkDim),
  });
  // the board against Air's bolt and Smiting's ray
  const c4 = /** @type {Pt} */ ([30, 180]);
  const a1 = /** @type {Pt} */ ([80, 120]);
  const a2 = /** @type {Pt} */ ([150, 120]);
  const a3 = /** @type {Pt} */ ([220, 120]);
  const families = scene({
    Z,
    actors: [
      { x: c4[0], y: c4[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: a1[0],
        y: a1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(a1, VZ.castHand(c4, dir(c4, a1)), rnd),
      },
      { x: a2[0], y: a2[1], team: FOE_TEAM, health: 0.6, bar: false },
      { x: a3[0], y: a3[1], team: FOE_TEAM, health: 0.6, bar: false },
    ],
    mid:
      VZ.release(c4, a1, 0.25, rnd) +
      VZ.airBolt([150, 30], [a2[0], a2[1] - 10], rnd) +
      VZ.holyRay(a3, 1),
    air:
      ctext(a1[0], 160, "G: the hand's shard", 7.5, C.inkDim) +
      ctext(a2[0], 160, "Air: the bolt", 7.5, C.inkDim) +
      ctext(a3[0], 160, "Smiting: the ray", 7.5, C.inkDim) +
      ctext(125, 196, "1 px/unit", 7.5, C.inkDim) +
      ctext(125, 206, "every G packet is lightning in the sim, none looks it", 7.5, C.inkDim),
  });
  // Spirit Rift against Destruction, Ray of Judgment and Eruption
  const r1 = /** @type {Pt} */ ([44, 100]);
  const r2 = /** @type {Pt} */ ([110, 170]);
  const r3 = /** @type {Pt} */ ([170, 80]);
  const r4 = /** @type {Pt} */ ([210, 170]);
  const grounds = scene({
    Z,
    ground: VZ.riftBurst(r1, [], 0.6, rnd) + VZ.eruption(r4, rnd),
    actors: [],
    mid:
      VZ.lidBlown(r2, [1, 0.2], [], 0.8, rnd) +
      VZ.holyRay(r3, 1) +
      ctext(r1[0], 140, "Rift: a lens, shards out", 7.5, C.inkDim) +
      ctext(r2[0], 206, "Destruction: the lid off", 7.5, C.inkDim) +
      ctext(r3[0], 130, "Judgment: a column", 7.5, C.inkDim) +
      ctext(r4[0], 206, "Eruption: rock up", 7.5, C.inkDim),
  });
  // Ancestors' Rage against Agony's pinch and the splinter
  const b1 = /** @type {Pt} */ ([44, 150]);
  const bf = /** @type {Pt} */ ([104, 140]);
  const p2 = /** @type {Pt} */ ([170, 70]);
  const b3 = /** @type {Pt} */ ([150, 170]);
  const b3f = /** @type {Pt} */ ([222, 160]);
  const rages = scene({
    Z,
    actors: [
      { x: b1[0], y: b1[1], team: FRIEND, health: 0.7, bar: false },
      { x: bf[0], y: bf[1], team: FOE_TEAM, health: 0.6, bar: false },
      { x: p2[0], y: p2[1], team: FOE_TEAM, health: 0.6, bar: false, over: VZ.pinch(p2, 1, rnd) },
      {
        x: b3[0],
        y: b3[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: VZ.wornRider(b3, b3f, "splinter", rnd, { lit: true }),
      },
      {
        x: b3f[0],
        y: b3f[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(b3f, b3, rnd),
      },
    ],
    mid: VZ.ragePulse(b1, [bf], 1, rnd) + VZ.splinter(b3, b3f, 0.5, rnd),
    air:
      ctext(74, 40, "Rage: from the hem ring", 7.5, C.inkDim) +
      ctext(200, 30, "Agony: the pinch, no origin", 7.5, C.inkDim) +
      ctext(186, 206, "Splinter: off the bearer's side, the tag lit", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 1,
    "Reads apart I: the hand's shard, the whole board and the rift and the rage against their neighbours, at game zoom (1 px/unit)",
    [
      [
        originsZ,
        `Three origins at 1 px/unit. The shard in the foe is 9 by 2 px in all three. What tells them: a 5 px dart in the air with a lit chest mark (a spirit's shot); a lit 7 px tag on the bearer's cuff (the splinter); a ${f(V.CAST_CORE * 2)} px core disc at the Ritualist's hand with a ${String(V.RELEASE_LEN)} px streak (the release). Each tell is over 3 px: readable by boards A to F's measure.`,
        STUDY,
      ],
      [
        families,
        "Three professions' strikes at game zoom. Board G's shard: straight, single, grey, from the hand, flat. Elementalist Air's bolt: a pale violet-white jagged polyline from the sky with its halo. Monk Smiting's ray: a white-gold column from above, bright at the foot. Every board G packet is lightning in the sim, the type is not on the wire, and nothing here is electric.",
        STUDY,
      ],
      [
        grounds,
        "Four things that open in the ground or over it. Spirit Rift: a dark lens in the floor, shards flying flat out of it. Destruction (F): an urn's lid thrown off, shards level out of its mouth. Ray of Judgment (Monk): a white-gold column standing on the spot. Eruption (Earth): granite and ochre thrown up. The rift is the only dark one and the only one with a seam.",
        STUDY,
      ],
      [
        rages,
        "Shards from a body. Ancestors' Rage: out of the ring at a living ally's hem, several at once, the ring lit. Agony's pinch (F): two shards closing on a foe's chest from both sides, no origin at all. Splinter (F): one shard off the bearer's weapon side, the tag lit on the cuff. The rage ring sits at the hem; the cuff sits at the wrist: they never share a height.",
        STUDY,
      ],
    ],
  );
}

// ---- row 12: reads apart II, the payoffs and the six strikes ---------------------------------

{
  const rnd = prng(1201);
  const Z = 1;
  const VZ = spiritStrikeVocab(Z);
  // the gathers and the siphon
  const g1 = /** @type {Pt} */ ([44, 150]);
  const g2 = /** @type {Pt} */ ([124, 150]);
  const g2f = /** @type {Pt} */ ([124, 60]);
  const g3 = /** @type {Pt} */ ([204, 150]);
  const g3s = /** @type {Pt} */ ([204, 56]);
  const gathers = scene({
    Z,
    actors: [
      { x: g1[0], y: g1[1], team: FRIEND, health: 0.8, bar: false },
      { x: g2[0], y: g2[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: g2f[0],
        y: g2f[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.shardIn(g2f, VZ.castHand(g2, dir(g2, g2f)), rnd),
      },
      { x: g3[0], y: g3[1], team: FRIEND, health: 0.8, bar: false },
    ],
    mid:
      VZ.gather(g1, [0, -1], 0.75, rnd) +
      VZ.gather(g2, dir(g2, g2f), 0.75, rnd) +
      VZ.release(g2, g2f, 0.8, rnd) +
      VZ.spirit("pain", g3s, [0, 1], FRIEND, { a: 0.9 }) +
      VZ.siphon(g3s, g3, 0.85, rnd),
    air:
      ctext(g1[0], 206, "Signet: the gather", 7.5, C.inkDim) +
      ctext(g2[0], 196, "Essence: gather + shard", 7.5, C.inkDim) +
      ctext(g3[0], 206, "Siphon: one line, a spirit", 7.5, C.inkDim),
  });
  // the drains
  const d1s = /** @type {Pt} */ ([40, 60]);
  const d1a = /** @type {Pt} */ ([100, 170]);
  const d2s = /** @type {Pt} */ ([140, 56]);
  const d2c = /** @type {Pt} */ ([130, 176]);
  const d3f = /** @type {Pt} */ ([216, 60]);
  const d3c = /** @type {Pt} */ ([216, 176]);
  const drains = scene({
    Z,
    actors: [
      { x: d1a[0], y: d1a[1], team: FRIEND, health: 0.5, bar: false },
      { x: d2c[0], y: d2c[1], team: FRIEND, health: 0.8, bar: false },
      { x: d3f[0], y: d3f[1], team: FOE_TEAM, health: 0.6, bar: false },
      { x: d3c[0], y: d3c[1], team: FRIEND, health: 0.8, bar: false },
    ],
    mid:
      VZ.spirit("restoration", d1s, [0, 1], FRIEND, { a: 0.9 }) +
      VZ.drain(d1s, d1a, 0.9, rnd) +
      VZ.spirit("pain", d2s, [0, 1], FOE_TEAM, { a: 0.9 }) +
      VZ.siphon(d2s, d2c, 0.85, rnd) +
      VZ.mesmerDrain(d3f, d3c, 0.6),
    air:
      ctext(70, 206, "E: Spirit Transfer, the ground", 7.5, C.inkDim) +
      ctext(140, 16, "G: the air, the hand", 7.5, C.inkDim) +
      ctext(222, 206, "Mesmer: pink hairlines", 7.5, C.inkDim),
  });
  // the blinds
  const bl1 = /** @type {Pt} */ ([44, 130]);
  const bl1s = /** @type {Pt} */ ([44, 50]);
  const bl2 = /** @type {Pt} */ ([124, 130]);
  const bl2c = /** @type {Pt} */ ([124, 196]);
  const bl3 = /** @type {Pt} */ ([204, 130]);
  const blinds = scene({
    Z,
    actors: [
      {
        x: bl1[0],
        y: bl1[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.ashBlind(bl1, rnd) + VZ.shardIn(bl1, bl1s, rnd),
      },
      {
        x: bl2[0],
        y: bl2[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.ashBlind(bl2, rnd) + VZ.shardIn(bl2, VZ.castHand(bl2c, dir(bl2c, bl2)), rnd),
      },
      { x: bl2c[0], y: bl2c[1], team: FRIEND, health: 0.8, bar: false },
      {
        x: bl3[0],
        y: bl3[1],
        team: FOE_TEAM,
        health: 0.6,
        bar: false,
        over: VZ.blindingFlash(bl3, rnd),
      },
    ],
    mid:
      VZ.spirit("shadowsong", bl1s, [0, 1], FRIEND, { lit: true }) +
      VZ.shot(VZ.handOf(bl1s, [0, 1]), [44, 90], 1) +
      VZ.release(bl2c, bl2, 0.6, rnd),
    air:
      ctext(bl1[0], 206, "Shadowsong (A)", 7.5, C.inkDim) +
      ctext(bl2[0], 40, "Gaze (G)", 7.5, C.inkDim) +
      ctext(bl3[0], 206, "Blinding Flash (Air)", 7.5, C.inkDim),
  });
  // the six strikes against each other
  const sixC = /** @type {Pt} */ ([222, 160]);
  const six = /** @type {Pt[]} */ ([
    [44, 70],
    [110, 70],
    [176, 70],
    [44, 140],
    [110, 140],
    [176, 140],
  ]);
  const names = ["Burn", "Essence", "Gaze", "Boon", "Channeled", "Wielder's"];
  const sixActors = six.map((p, i) => {
    let over = VZ.shardIn(p, VZ.castHand(sixC, dir(sixC, p)), rnd);
    if (i === 0) over += burnCue(p, Z);
    if (i === 2) over += VZ.ashBlind(p, rnd);
    return /** @type {Actor} */ ({
      x: p[0],
      y: p[1],
      team: FOE_TEAM,
      health: 0.6,
      bar: false,
      over,
    });
  });
  const sixSp = /** @type {Pt} */ ([228, 96]);
  const strikes = scene({
    Z,
    actors: [...sixActors, { x: sixC[0], y: sixC[1], team: FRIEND, health: 0.8, bar: false }],
    mid:
      VZ.gather(sixC, dir(sixC, six[1]), 0.8, rnd) +
      VZ.spirit("pain", sixSp, [-1, 0], FRIEND, { a: 0.9 }) +
      VZ.mend(sixSp, 0.7, rnd) +
      six.map((p, i) => ctext(p[0], p[1] + 30, names[i], 7.5, C.inkDim)).join(""),
    air:
      ctext(125, 196, "the shard the same six times;", 7.5, C.inkDim) +
      ctext(125, 206, "the payoff carries the skill, when it happened", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 2,
    "Reads apart II: the gathers, the drains, the blinds and the six strikes against each other",
    [
      [
        gathers,
        "Two gathers and the siphon at game zoom. Signet of Spirits (F) and Essence Strike play the same gather, the same event: ash in from a full ring to the hand. Essence Strike's has a shard standing in a foe at the same moment. Spirit Siphon is one straight line in the air from one spirit, no ring: told at 1 px/unit by the ring's absence and the spirit's presence.",
        STUDY,
      ],
      [
        drains,
        "Three drains. Spirit Transfer (E): the take at a spirit's feet, board C's thread along the ground, the climb at an ally. Spirit Siphon (G): the same take, then one grey line through the air to the caster's own hand, the core point there. A Mesmer's drain: a pink double hairline from a foe's head with lilac motes. Grey against pink, one line against two.",
        STUDY,
      ],
      [
        blinds,
        "Three blinds. Shadowsong (A) and Gaze from Beyond (G) share board A's ash band, reused; they are told by the shard's origin, a spirit's shot from above against the hand's release, and by what is lit. Blinding Flash (Air) is a pale violet-white flash ring with a spark at the eyes. The band is grey and flat; the flash is light and round.",
        STUDY,
      ],
      [
        strikes,
        "The six strikes at 1 px/unit, one caster. The shard is the same 9 by 2 px six times: a per-skill shard would differ by 2 to 3 px, under what boards A to F found readable. The payoff carries the skill when it happened: Burn's flames, Essence's gather, Gaze's band, Boon's climb. Channeled and Wielder's have none and look like a plain Burn; the cast bar and the float tell them.",
        STUDY,
      ],
    ],
  );
}

// ---- row 13: the stack ------------------------------------------------------------------------

{
  const rnd = prng(1301);
  // Burn and Gaze on a foe in an opening rift
  const rp = /** @type {Pt} */ ([186, 140]);
  const rf = /** @type {Pt} */ ([196, 150]);
  const rf2 = /** @type {Pt} */ ([222, 92]);
  const stack1 = scene({
    ground: V.riftBurst(rp, [rf, rf2], 0.95, rnd),
    actors: [
      caster(),
      foe(rf, {
        health: 0.2,
        over:
          burnCue(rf, S) +
          V.ashBlind(rf, rnd) +
          V.shardIn(rf, V.castHand(CASTER, dir(CASTER, rf)), rnd),
      }),
      foe(rf2, { health: 0.5 }),
    ],
    mid: V.release(CASTER, rf, 0.5, rnd),
    air:
      float([rf[0], rf[1] - 36], "-56") +
      float([rf[0], rf[1] - 48], "-105", HURT, 10) +
      note("two shards in one foe, flames, the band and the burst in one second"),
  });
  // Rage on an ally beside two foes while Bloodsong drinks one
  const bs = /** @type {Pt} */ ([60, 76]);
  const s2f1 = /** @type {Pt} */ ([206, 150]);
  const s2f2 = /** @type {Pt} */ ([150, 100]);
  const stack2 = scene({
    actors: [
      caster(),
      ally({ over: V.rageRing(ALLY, 0.4, rnd, { lit: true }) }),
      foe(s2f1, { health: 0.5, over: V.drink(s2f1, V.handOf(bs, dir(bs, s2f1)), 0.6, rnd) }),
      foe(s2f2, { health: 0.5 }),
    ],
    mid:
      V.chanSpirit("bloodsong", bs, [1, 0.2], FRIEND, { lit: true }) +
      spiritBar(bs, 0.8, S) +
      V.ragePulse(ALLY, [s2f1, s2f2], 1, rnd, { phase: 0.4 }),
    air:
      float([s2f1[0], s2f1[1] - 36], "-41") +
      float([s2f1[0] + 18, s2f1[1] - 48], "-17", HURT, 10) +
      float([s2f2[0], s2f2[1] - 36], "-41") +
      note("the rage's shards and board F's drink on one foe: two origins, two lit things"),
  });
  // Siphon emptying a spirit that Boon just healed
  const s3 = /** @type {Pt} */ ([150, 90]);
  const stack3 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
    ],
    mid:
      spiritAt("pain", s3, 0.9) +
      V.mend(s3, 0.6, rnd) +
      V.siphon(s3, CASTER, 0.8, rnd) +
      V.release(CASTER, FOE, 0.9, rnd),
    air:
      float([s3[0], s3[1] - 50], "+56", HEAL) +
      float([s3[0] + 22, s3[1] - 62], "-10", ENERGY, 10) +
      float([CASTER[0], CASTER[1] - 40], "+5", ENERGY) +
      note("the climb and the take on one spirit, the run to the hand"),
  });
  // Essence Strike right after Signet of Spirits
  const stack4 = scene({
    actors: [
      caster(),
      foe(FOE, { health: 0.5, over: V.shardIn(FOE, V.castHand(CASTER, dir(CASTER, FOE)), rnd) }),
    ],
    mid:
      V.gather(CASTER, dir(CASTER, FOE), 0.9, rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 0.35, rnd) +
      V.release(CASTER, FOE, 0.7, rnd),
    air:
      float([CASTER[0], CASTER[1] - 40], "+7", ENERGY) +
      float([CASTER[0] + 20, CASTER[1] - 52], "+10", ENERGY, 10) +
      note("two gathers at one hand; the second restarts the ring"),
  });
  extraRow(rows.length + 3, "The stack: several of the board's looks on one body in one frame", [
    [
      stack1,
      "Spirit Burn and Gaze from Beyond on one foe standing in a rift that bursts the same second: the hand's shard (both strikes land it, the later one redraws it), the renderer's flames, board A's ash band, and the rift's shard out of the lens. The second shard points the other way, from the lens. The foe is busy but every piece keeps its place: ground, rim, eyes.",
      STUDY,
    ],
    [
      stack2,
      "Ancestors' Rage pulsing on an ally beside two foes while Bloodsong drinks one of them. Two origins light in the same frame: the ring at the ally's hem and the spirit's chest mark. The drunk foe wears two shards: Bloodsong's with its three flakes pulled back toward the spirit, and the rage's from the ring. The art never pairs them: each is its own message's hit.",
      STUDY,
    ],
    [
      stack3,
      "Spirit Siphon emptying a spirit that Spirit Boon Strike just healed. One spirit, two beats: board C's climb (the heal hit) and board D's take (the energy-loss hit), then the run to the hand. The climb is light and rises; the take is dark and scatters low. They share the feet without a clash. The strike's shard stands in the foe meanwhile.",
      STUDY,
    ],
    [
      stack4,
      "Essence Strike right after Signet of Spirits: two gathers at one hand. They are one look and one event, so the renderer plays the gather twice, the second ring starting while the first lands. The board recommends that the second restarts the ring rather than doubling the flakes: the hand's point is already full. The shard in the foe says which was the strike.",
      STUDY,
    ],
  ]);
}

// ---- row 14: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1401);
  const still1 = scene({
    actors: [caster(), foe(FOE, { health: 0.6, over: V.ashBlind(FOE, rnd) })],
    mid:
      spiritAt("pain", SP, 0.9) +
      strikeOn(FOE, 1, rnd) +
      V.gather(CASTER, dir(CASTER, FOE), 1, rnd),
    air: note("a strike: the shard in, the release thinned, the payoff laid whole"),
  });
  const still2 = scene({
    actors: [caster(), foe([206, 150], { health: 0.4 }), foe([222, 92], { health: 0.45 })],
    ground: V.riftBurst(
      [196, 140],
      [
        [206, 150],
        [222, 92],
      ],
      1,
      rnd,
    ),
    air: note("the rift: open, and at the pulse every shard standing, no flight"),
  });
  const still3 = scene({
    actors: [
      caster(),
      ally({ over: V.rageRing(ALLY, 0.35, rnd, { lit: true }) }),
      foe([206, 150], { health: 0.6 }),
      foe([150, 100], { health: 0.6 }),
    ],
    mid: V.ragePulse(
      ALLY,
      [
        [206, 150],
        [150, 100],
      ],
      1,
      rnd,
      { phase: 0.35 },
    ),
    air: note("the rage: the ring still, lit on the pulse frame, the shards standing"),
  });
  const still4 = scene({
    actors: [caster()],
    mid:
      V.spirit("pain", [160, 92], [-1, 0.25], FOE_TEAM, {}) +
      spiritBar([160, 92], 0.8, S) +
      V.siphon([160, 92], CASTER, 1, rnd),
    air: note("the siphon: the take, the line whole, the point in the hand"),
  });
  extraRow(
    rows.length + 4,
    "Reduced motion: every beat is its last frame; nothing flies, falls or tumbles",
    [
      [
        still1,
        "The six strikes: the shard standing in the foe and the release already thinned to its hairline at the hand, in one frame. The payoff is laid whole: the gather's ring drawn in with the point formed, the ash band across the eyes, the climb at its top. The renderer's Burning is its own reduced-motion case.",
        STUDY,
      ],
      [
        still2,
        "Spirit Rift: the lens open for its life with the ash standing still over it, no rising. At the pulse the flash is skipped and every shard stands in its foe at once, no flight from the lens. The close is the hairline and the pile in one step.",
        STUDY,
      ],
      [
        still3,
        "Ancestors' Rage: the ring does not turn; it is drawn at one phase for the status's life and lit on the pulse frame. The shards stand in the foes with no flight from the ring. The end is the ring gone and the ash at the feet.",
        STUDY,
      ],
      [
        still4,
        "Spirit Siphon: the take drawn scattered, and on `energy` the line laid whole from the spirit's chest to the hand with the point formed. Nothing travels. Without `energy`, the take alone, as in motion.",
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
    "Channeling, the strikes: the Ritualist's own hurt, sent from the hand (Ritualist slice of #5273, board G, #5633)",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, bars, floats and standing spirits: the renderer's and boards A to F's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (the release, the shards, the ring, the siphon's line) · ash dark ${SPIRIT.ashDark} (under-strokes, the lens, the ring) · ash pale ${SPIRIT.ashPale} (points, dark-floor rims) · iron ${SPIRIT.iron} (board A to F's marks)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the hand's point, the shard's edge, the seam, the lit ring, the arrival · no new hue; violet, gold, pink, granite and flame only to read apart from`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · shard ${String(V.SHARD_LEN)} u · release ${String(V.RELEASE_LEN)} u · rift reach ${String(V.RIFT_R)} u, lens ${f(V.RIFT_LENS * 2)} u · ring ${String(V.RAGE_RX)} by ${String(V.RAGE_RY)} u at the hem · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-strikes-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
