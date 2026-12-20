// Study board for #5575: Restoration board D, the items, the pact and the
// leech (Ritualist slice of #5273). Twelve skills: Protective Was Kaolai,
// Generous Was Tsungrai, Defiant Was Xinrae, Blind Was Mingson, Tranquil Was
// Tanasen, Vengeful Was Khanhei, Pure Was Li Ming, Resilient Was Xiko,
// Lively Was Naomei, Vocal Was Sogolon; Death Pact Signet; Spiritleech Aura.
//
// The board chains on boards A, B and C through `spirit-ash-vocab.mjs`,
// which adds the ten lids and tags on board B's held urn, the cast, the
// drop's ash on the ground, the payouts where the ash arrives (the settle,
// the take, the bite, the dusting, the condense), the pact's chain and link,
// and the leech's hook. It sets the HELD-ASHES language (a Ritualist carrying
// a dead hero's urn in the off hand, told by lid and tag, and a drop that
// empties the urn at the holder while the ash arrives at who it touched by
// the drop's own message) that Channeling board H's and Spawning board J's
// "Was" items take.
//
// Every number is the catalog's at rank 12 (`catalog/ritualist.ts`,
// `statuses/ritualist.ts`), not the wiki's. A family row, ten item rows
// (the cast, the held, the drop, the payout), the pact, the leech, then the
// floors, two reads-apart rows and the stack with the reduced-motion stills.
//
//   node scripts/assets/5273-spirit-ashes-study.mjs
//
// writes docs/art/5273-spirit-ashes-study.png.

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
import { ITEMS, spiritAshVocab } from "./spirit-ash-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./spirit-ash-vocab.mjs").Item} Item */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritAshVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const VIOLET = "#a77bff";
const HEAL = "#7ee787";
const COND = "#d9a441";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const KINDS = /** @type {Item[]} */ (Object.keys(ITEMS));

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, conditioned?: boolean, enchanted?: boolean,
 *   pips?: number, fade?: number, dead?: boolean }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, rings, bars, pips. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritAshVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.dead) {
    // the renderer's corpse: the body flat and dim, a dark cross over it
    s += `<g opacity="0.45">${Wz.player([x, y], o.team)}</g>`;
    s += line(
      [
        [x - r * 0.5, y - r * 0.5],
        [x + r * 0.5, y + r * 0.5],
      ],
      "#1a1d22",
      2.2 * Z,
      0.9,
    );
    s += line(
      [
        [x + r * 0.5, y - r * 0.5],
        [x - r * 0.5, y + r * 0.5],
      ],
      "#1a1d22",
      2.2 * Z,
      0.9,
    );
    s += o.over ?? "";
    return s;
  }
  s += Wz.player([x, y], o.team);
  if (o.enchanted) s += Wz.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
    for (let i = 0; i < (o.pips ?? 0); i++)
      s += `<polygon points="${f(x + w / 2 + 3 * Z + i * 4 * Z)},${f(top)} ${f(x + w / 2 + 5.5 * Z + i * 4 * Z)},${f(top + h / 2)} ${f(x + w / 2 + 3 * Z + i * 4 * Z)},${f(top + h)}" fill="${BAR_FILL}"/>`;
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
  if (o.conditioned) {
    const top = y - r - 20 * Z;
    s += `<rect x="${f(x - 3 * Z)}" y="${f(top)}" width="${f(6 * Z)}" height="${f(6 * Z)}" fill="${COND}" opacity="0.9"/>`;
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
const float = (p, txt, col = "#ff7b72", size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="2" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;

// ---- the places ------------------------------------------------------------------

const HOLDER = /** @type {Pt} */ ([64, 150]); // the Ritualist, facing the foes
const FACE = /** @type {Pt} */ ([200, 140]); // where the holder faces
const ALLY = /** @type {Pt} */ ([150, 178]); // the hurt ally, near
const FAR = /** @type {Pt} */ ([226, 60]); // the far ally (Kaolai heals at any range)
const FOE = /** @type {Pt} */ ([186, 112]); // a foe nearby
const FOE2 = /** @type {Pt} */ ([222, 170]); // a second foe nearby
const FRIEND = C.friend;

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The holder, with an item held or not, facing the foes. @param {Partial<Actor>} [extra] */
const holder = (extra = {}) =>
  /** @type {Actor} */ ({ x: HOLDER[0], y: HOLDER[1], team: FRIEND, health: 0.72, ...extra });

/** The holder with `kind` held. @param {Item} kind @param {() => number} rnd @param {Parameters<typeof V.heldAshes>[4]} [o] @param {Partial<Actor>} [extra] */
const holding = (kind, rnd, o = {}, extra = {}) =>
  holder({ over: V.heldAshes(kind, HOLDER, FACE, rnd, o), ...extra });

// ---- row 0: the family ---------------------------------------------------------------

{
  const rnd = prng(5);
  // the seat, close: the urn in the off hand with its lid, loop, thread and tag
  const Z = 2.6;
  const VZ = spiritAshVocab(Z);
  // the body low and left, so the seat (off hand, up and right of it) is the
  // panel's middle and the labels sit beside the parts they name
  const c = /** @type {Pt} */ ([62, 152]);
  const t = /** @type {Pt} */ ([202, 142]);
  const seat = scene({
    Z,
    actors: [
      {
        x: c[0],
        y: c[1],
        team: FRIEND,
        bar: false,
        over: VZ.heldAshes("kaolai", c, t, rnd),
      },
    ],
    air:
      text(112, 72, "ash thread under the lid", 8, C.inkDim) +
      text(106, 94, "the lid: the crown is the item", 8, C.inkDim) +
      text(106, 116, "the loop: two links, lid to wrist", 8, C.inkDim) +
      text(106, 136, "the tag: on the body side, 5 u", 8, C.inkDim) +
      ctext(PW / 2, 206, "board B's seat: off hand, hip height, three quarters", 8, C.inkDim),
  });
  // the ten lids and the ten tags
  let lids = "";
  const Z2 = 2.2;
  const V2 = spiritAshVocab(Z2);
  const g2 = (/** @type {number} */ n) => n * Z2 * 0.975;
  KINDS.forEach((kind, i) => {
    const col = i % 5,
      row = Math.floor(i / 5);
    const x = 30 + col * 48,
      y = 44 + row * 92;
    lids += V2.lid(kind, [x, y], g2, 1, false);
    lids += V2.ashTag(kind, [x, y + 28], 1, false, 1);
    lids += ctext(x, y + 50, ITEMS[kind].lid.replace("the ", ""), 7.5, C.inkDim);
    lids += ctext(x, y + 59, kind, 6.5, C.inkDim);
  });
  lids += ctext(
    PW / 2,
    208,
    "ten lids, ten tags, one urn, one hue: lid far, tag close",
    7.5,
    C.inkDim,
  );
  // the drop and where the ash arrives
  const hc = /** @type {Pt} */ ([56, 140]);
  const al = /** @type {Pt} */ ([150, 172]);
  const fo = /** @type {Pt} */ ([200, 92]);
  const drop = scene({
    actors: [
      {
        x: hc[0],
        y: hc[1],
        team: FRIEND,
        health: 0.72,
        over: V.heldAshes("kaolai", hc, FACE, rnd, { tip: 0.7, drop: 0.7, lit: true }),
      },
      { x: al[0], y: al[1], team: FRIEND, health: 0.5, over: V.settle(al, 0.8, rnd) },
      { x: fo[0], y: fo[1], team: C.foe, health: 0.6, over: V.take(fo, 0.6, rnd) },
    ],
    mid: V.ashOut(hc, FACE, 0.7, rnd),
    air:
      ctext(68, 40, "the drop: the urn tips", 8, C.inkDim) +
      ctext(68, 50, "the ash goes out along the floor", 8, C.inkDim) +
      ctext(150, 208, "the settle (a heal)", 8, C.inkDim) +
      ctext(206, 36, "the take (a steal)", 8, C.inkDim) +
      float([al[0], al[1] - R - 26], "+80", HEAL),
  });
  // the raises and the marks
  const dead = /** @type {Pt} */ ([52, 150]);
  const pact = /** @type {Pt} */ ([130, 150]);
  const sp = /** @type {Pt} */ ([206, 120]);
  const marks = scene({
    actors: [
      {
        x: dead[0],
        y: dead[1],
        team: FRIEND,
        health: 0.6,
        fade: 0.7,
        over: V.condense(dead, 0.7, rnd),
      },
      { x: pact[0], y: pact[1], team: FRIEND, health: 0.6, over: V.pactMark(pact) },
    ],
    mid:
      V.spirit("pain", sp, [-1, 0.2], FRIEND, {}) +
      V.leechHook(sp, [-1, 0.2], { lit: true }) +
      spiritBar(sp, 0.9, S),
    air:
      ctext(58, 40, "the condense: Lively's raise", 8, C.inkDim) +
      ctext(130, 52, "the pact: the link at the chest", 8, C.inkDim) +
      ctext(184, 32, "the leech: the hook at the hand", 8, C.inkDim),
  });
  rows.push({
    name: "The family: board B's held urn with a lid and a tag of its own; the drop at the holder, the ash where the message says",
    beats: [seat, lids, drop, marks],
    captions: [
      `The seat is board B's: Vorizun's urn in the off hand at hip height on a two-link wrist loop, ash threading under the lid. Board D swaps only the plain lid and the Vorizun tag for the item's own: the lid's crown is the silhouette (dome, spikes, slab, bell, hinge) and the tag sits on the body side of the urn, 7 u in from the seat, inside the disc at any zoom, as a cuff's does.`,
      `The ten. Row one: dome (Kaolai, a shell over the party), cup (Tsungrai, open to give), spikes (Xinrae, defiant), shut eye (Mingson, a brim down), slab (Tanasen, nothing gets in). Row two: barb (Khanhei, bites back), sieve (Li Ming, strains), knot (Xiko, holds), hinge (Naomei, something gets out), bell (Sogolon, a mouth). Iron on ash, no gold: Spirit has none.`,
      `Every end is a drop (board B): the urn tips off the hand as the status leaves, lid and tag fall, the emptied ash runs low along the floor: the holder's onBody end. Who the ash reaches is the drop's own message: the settle on each heal hit (ash piles at the feet, a core stub to the knee), the take on each life-stolen hit (ash off the hem, ground darkened). Two looks, never joined by a thread.`,
      `Two raises, two marks. Lively's condense: ash gathers in on the spot and the dead body stands up out of it, a pile left. The pact's link: a closed iron ring at the chest, two links to the belt, the one Spirit mark with iron. The leech's hook: a 3 u iron barb on a spirit's shot hand, lit green the shot it stole. A spirit wears onBody art: the hook is a layer on board A's ghost.`,
    ],
  });
}

// ---- rows 1 to 10: the items ----------------------------------------------------------

/** The cast beat: the holder mid-cast, ash gathering into the off hand. @param {Item} kind @param {number} castS @param {() => number} rnd @param {string} [extraAir] */
const castPanel = (kind, castS, rnd, extraAir = "") =>
  scene({
    actors: [
      holder({ cast: 0.62, over: V.castAshes(kind, HOLDER, FACE, 0.62, rnd) }),
      { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
    ],
    air: text(8, 196, `${f(castS)} s cast`, 8, C.inkDim) + extraAir,
  });
/** The held beat. @param {Item} kind @param {() => number} rnd @param {Partial<Actor>} [extra] @param {Actor[]} [others] @param {string} [air] */
const heldPanel = (kind, rnd, extra = {}, others = [], air = "") =>
  scene({ actors: [holding(kind, rnd, {}, extra), ...others], air });
/** The drop beat: the urn tips, the ash goes out, the tag lit when the end says it paid (`paid` on the end, the slice's field). @param {Item} kind @param {() => number} rnd @param {boolean} pays @param {Actor[]} [others] @param {string} [air] */
const dropPanel = (kind, rnd, pays, others = [], air = "") =>
  scene({
    actors: [holding(kind, rnd, { tip: 0.72, drop: 0.72, lit: pays }), ...others],
    mid: V.ashOut(HOLDER, FACE, 0.72, rnd),
    air,
  });

const castCap = (/** @type {string} */ numbers) =>
  `The cast (${numbers}): ash gathers from round the off hand into the seat and the urn condenses there, lid last. The cast hook on the item's cast message; the status land (skill-used on the caster) is the settle, not a payout. The impact hook fires on this message too and must draw nothing: onCaster is true here and never on a drop.`;
const dropCapNone = `The drop, every end: the urn tips off the hand, the lid slides, the tag falls, the ash runs out along the floor. It is the plain onBody end as the status leaves the snapshot (no status-expired on a #dropAshes, spentBy and endedBySwing unset). Nothing arrives anywhere: this item's drop sends no message, so the tag stays unlit and no payout plays.`;

const itemDefs =
  /** @type {Array<{ kind: Item, title: string, beats: [string, string, string, string], caps: [string, string, string, string] }>} */ ([]);
{
  const rnd = prng(101);
  const far = /** @type {Actor} */ ({
    x: FAR[0],
    y: FAR[1],
    team: FRIEND,
    health: 0.55,
    over: V.settle(FAR, 0.9, rnd),
  });
  const near = /** @type {Actor} */ ({
    x: ALLY[0],
    y: ALLY[1],
    team: FRIEND,
    health: 0.45,
    over: V.settle(ALLY, 0.9, rnd),
  });
  itemDefs.push({
    kind: "kaolai",
    title:
      "Protective Was Kaolai: the dome. Held 51 s, +20 armour; the drop heals the holder 80 and every party member 80, at any range",
    beats: [
      castPanel("kaolai", 1, rnd),
      heldPanel(
        "kaolai",
        rnd,
        {},
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        text(8, 196, "held: the dome, the tag, the thread", 8, C.inkDim),
      ),
      dropPanel(
        "kaolai",
        rnd,
        true,
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        text(8, 196, "the tag lit: the drop paid", 8, C.inkDim),
      ),
      scene({
        actors: [holder({ health: 1 }), near, far],
        air:
          float([ALLY[0], ALLY[1] - R - 26], "+80", HEAL) +
          float([FAR[0] + 10, FAR[1] - R - 26], "+80", HEAL) +
          text(8, 196, "holder at full: no hit, nothing", 8, C.inkDim) +
          ctext(FAR[0] - 20, 20, "across the map", 8, C.inkDim),
      }),
    ],
    caps: [
      castCap("10 Energy, 1 s, 20 s recharge"),
      `Held 51 s: the dome on the urn, the tag on the rim, the thread drifting. The +20 armour is the snapshot's armor and is never shown; a hit taken is the renderer's float. The held urn is the item's whole worn look, a layer on the body, the one look outside the disc by board B's rule. The weapon stays in the weapon hand.`,
      `The drop, the tag lit: this drop pays. The holder's end is the same tip as every item's; the lit tag and lid rim are the one difference, spent only when the end carries paid, a field the slice adds to the item's end. Without it the end plays unlit and the settle alone says it paid. Dropped with nobody hurt, the urn tips unlit: no events, no message, no payout.`,
      `The payout: the drop message, skillId the item, sourceId the holder. First a heal of 80 on the holder (statuses/ritualist.ts:340), a hit when hurt; then a heal per hurt party member at any range. The settle at each heal hit, the holder's feet included: ash piles at the feet, the core stub stands to the knee. No thread from the holder: the healed can be across the map.`,
    ],
  });
}
{
  const rnd = prng(102);
  itemDefs.push({
    kind: "tsungrai",
    title:
      "Generous Was Tsungrai: the cup. Sacrifice 10% on the cast; held 51 s, +122 max Health; the drop heals the holder 244",
    beats: [
      castPanel("tsungrai", 1, rnd, float([HOLDER[0], HOLDER[1] - R - 30], "-56", "#ff7b72")),
      heldPanel(
        "tsungrai",
        rnd,
        { health: 0.6 },
        [],
        text(8, 196, "the longer bar is the renderer's", 8, C.inkDim),
      ),
      dropPanel(
        "tsungrai",
        rnd,
        true,
        [],
        text(8, 196, "the maximum shrinks first (the bar)", 8, C.inkDim),
      ),
      scene({
        actors: [holder({ health: 0.95, over: V.settle(HOLDER, 0.9, rnd) })],
        air:
          float([HOLDER[0], HOLDER[1] - R - 30], "+244", HEAL) +
          text(8, 196, "the settle on the holder, from the drop message", 8, C.inkDim),
      }),
    ],
    caps: [
      `The cast (5 Energy, 1 s, 15 s): the same gather, and the sacrifice is a sacrifice event on the caster, casterPaid on the cast: the renderer's red float and the bar's dip. The kit adds nothing for it: a Necromancer's sacrifice is blood, a Ritualist's is the price of the cup, and the cup says it.`,
      `Held 51 s: the cup on the urn, open upward. The +122 maximum is maxHealth on the snapshot, the bar's; the urn never grows for more Health (no amount drives a look). Beside Kaolai's dome at game zoom the cup is the hollow one: open top against a closed shell.`,
      `The drop: #loseRaisedMaxima runs first (the bar shortens), then the heal. The tag lights when the end carries paid: the holder was hurt after the maximum shrank. At full Health even then, no event, no message, the urn tips unlit.`,
      `The payout: one heal on the holder, the drop message's only hit. The settle at the holder's feet, the core stub up the shin, the +244 the renderer's float. A payout on the holder, as Kaolai's bearer heal and Xinrae's and Khanhei's when hurt; the one whose payout is the holder alone, so it needs no casterBounds.`,
    ],
  });
}
{
  const rnd = prng(103);
  const foes = /** @type {Actor[]} */ ([
    { x: FOE[0], y: FOE[1], team: C.foe, health: 0.7, over: V.take(FOE, 0.6, rnd) },
    { x: FOE2[0], y: FOE2[1], team: C.foe, health: 0.75, over: V.take(FOE2, 0.6, rnd) },
  ]);
  itemDefs.push({
    kind: "xinrae",
    title:
      "Defiant Was Xinrae (elite): the spikes. Held 51 s, no single hit takes more than 20%; the drop steals 41 from each foe nearby",
    beats: [
      castPanel("xinrae", 1, rnd),
      heldPanel(
        "xinrae",
        rnd,
        {},
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        float([HOLDER[0], HOLDER[1] - R - 30], "-112", "#ff7b72") +
          text(8, 196, "a capped hit: the float, nothing of ours", 8, C.inkDim),
      ),
      dropPanel("xinrae", rnd, true, [
        { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        { x: FOE2[0], y: FOE2[1], team: C.foe, health: 0.8 },
      ]),
      scene({
        actors: [holder({ health: 0.8, over: V.settle(HOLDER, 0.9, rnd) }), ...foes],
        air:
          float([FOE[0], FOE[1] - R - 26], "-41", "#ff7b72") +
          float([FOE2[0], FOE2[1] - R - 26], "-41", "#ff7b72") +
          float([HOLDER[0], HOLDER[1] - R - 30], "+82", HEAL) +
          ctext(PW / 2, 206, "no ring: the radius is not on the wire", 8, C.inkDim),
      }),
    ],
    caps: [
      castCap("5 Energy, 1 s, 20 s recharge"),
      `Held 51 s: the spikes, the elite's. The cap (no hit over 20% of max Health) lives inside the foe's damage amount: the float shows the capped number and the kit draws nothing for it. Cut. No gold on the elite: Spirit's elites are told by the lid as the others are.`,
      `The drop, the tag lit: each foe in the nearby range is a life-stolen hit and the holder a heal hit when hurt. The tip at the holder as ever, the ash out along the floor; no ring for the radius (area is undefined on the message): cut, not invented.`,
      `The payout: the take at each foe (ash lifted off the hem, the ground darkened) and the settle at the holder when it healed. Each steal is one take, the same size for 41 as for anything. No thread foe to holder: at full Health the holder is not in the message's hits, and a thread would need casterBounds. Union can cut a steal to nothing: then no take there.`,
    ],
  });
}
{
  const rnd = prng(104);
  itemDefs.push({
    kind: "mingson",
    title:
      "Blind Was Mingson: the shut eye. Held 51 s, nothing; the drop blinds each foe nearby for 7 s",
    beats: [
      castPanel("mingson", 1, rnd),
      heldPanel(
        "mingson",
        rnd,
        {},
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        text(8, 196, "held: the brim, nothing else happens", 8, C.inkDim),
      ),
      dropPanel("mingson", rnd, true, [
        { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        { x: FOE2[0], y: FOE2[1], team: C.foe, health: 0.8 },
      ]),
      scene({
        actors: [
          holder(),
          {
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            health: 0.8,
            conditioned: true,
            over: V.dusting(FOE, 0.8, rnd),
          },
          {
            x: FOE2[0],
            y: FOE2[1],
            team: C.foe,
            health: 0.8,
            conditioned: true,
            over: V.dusting(FOE2, 0.8, rnd),
          },
        ],
        air: ctext(PW / 2, 206, "the dusting: board A's ash blind and the pile", 8, C.inkDim),
      }),
    ],
    caps: [
      castCap("5 Energy, 1 s, 20 s recharge"),
      `Held 51 s: the shut eye, a brim wider than the urn pulled down over it, a dark slit across. The widest lid of the ten, so it tells at game zoom as a flat cap where the others rise. Nothing happens while held and nothing is drawn.`,
      `The drop, the tag lit when a foe was near: a status-applied blind per foe, each a hit. No foe near: no message, the urn tips unlit. No ring (no area on the message).`,
      `The payout, the dusting: board A's ash blind as shipped across each foe's eyes, and the pile at its feet that says an urn emptied on it. Shadowsong's blind lands from a spirit's shot (the shard), Weapon of Shadow's from a lit veil on the bearer; Mingson's comes with a pile and no spirit, no weapon. The condition icon and the 7 s are the renderer's.`,
    ],
  });
}
{
  const rnd = prng(105);
  itemDefs.push({
    kind: "tanasen",
    title:
      "Tranquil Was Tanasen (elite): the slab. Held 17 s, +22 armour, cannot be interrupted; nothing on the drop",
    beats: [
      castPanel("tanasen", 1, rnd),
      heldPanel(
        "tanasen",
        rnd,
        {},
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        text(8, 196, "held: the slab, pressed shut", 8, C.inkDim),
      ),
      scene({
        actors: [
          holding("tanasen", rnd, {}, { cast: 0.5 }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        ],
        air:
          text(8, 196, "an interrupt refused: the cast bar runs on", 8, C.inkDim) +
          ctext(FOE[0], 70, "the foe's interrupt: its own art", 8, C.inkDim),
      }),
      dropPanel(
        "tanasen",
        rnd,
        false,
        [],
        text(8, 196, "unlit: no message, nothing arrives", 8, C.inkDim),
      ),
    ],
    caps: [
      castCap("5 Energy, 1 s, 15 s recharge"),
      `Held 17 s: the slab, a thick block on the urn with lugs at the sides, the lid that nothing gets under. The +22 armour is the snapshot's; a hit taken is the float. The held urn is the whole look.`,
      `An interrupt refused while casting: the sim sends interrupt-missed on the holder (also for a wasted one; GuardBeats keeps the one that paid Energy). A shrug would need a new web-only beat reading interrupt-missed while tranquil-was-tanasen is worn and castProgress is set, the developer's. Recommend cut: the cast bar running on says it.`,
      dropCapNone,
    ],
  });
}
{
  const rnd = prng(106);
  const atk = /** @type {Pt} */ ([126, 128]);
  itemDefs.push({
    kind: "khanhei",
    title:
      "Vengeful Was Khanhei (elite): the barb. Held 9.8 s, each attack that hits the holder steals 38 from the attacker; nothing on the drop",
    beats: [
      castPanel("khanhei", 0.75, rnd),
      heldPanel(
        "khanhei",
        rnd,
        {},
        [{ x: atk[0], y: atk[1], team: C.foe, health: 0.8, over: V.weapon(atk, HOLDER, "wind") }],
        text(8, 196, "held: the barb, the foe closes", 8, C.inkDim),
      ),
      scene({
        actors: [
          holding(
            "khanhei",
            rnd,
            { lit: true },
            {
              health: 0.75,
              over:
                V.heldAshes("khanhei", HOLDER, FACE, rnd, { lit: true }) +
                V.settle(HOLDER, 0.6, rnd),
            },
          ),
          {
            x: atk[0],
            y: atk[1],
            team: C.foe,
            health: 0.7,
            over: V.weapon(atk, HOLDER, "strike") + V.bite(atk, HOLDER, 0.3, rnd),
          },
        ],
        air:
          float([atk[0], atk[1] - R - 26], "-38", "#ff7b72") +
          float([HOLDER[0], HOLDER[1] - R - 30], "+38", HEAL) +
          ctext(
            PW / 2,
            206,
            "the bite, per hit: the barb flashes on the hand that struck",
            8,
            C.inkDim,
          ),
      }),
      dropPanel(
        "khanhei",
        rnd,
        false,
        [{ x: atk[0], y: atk[1], team: C.foe, health: 0.7 }],
        text(8, 196, "unlit: the drop sends nothing", 8, C.inkDim),
      ),
    ],
    caps: [
      castCap("5 Energy, 0.75 s, 15 s recharge"),
      `Held 9.8 s: the barb, a hook rising off the lid and curling back. The shortest hold on the board and the one that wants a foe swinging: the look does nothing until a hit lands. The attack itself is the attacker's weapon message, drawn by its own profession's art.`,
      `The bite: each attack that hits the holder fires a skill message (skillId the item, sourceId the holder) with life-stolen on the attacker and heal on the holder when hurt. The barb flashes lit over the attacker's weapon hand, three flakes lift off it, the urn's tag lights for the frame; the settle at the holder only when it healed. A melee pack fires it per hit.`,
      `The drop, unlit: nothing fires on Khanhei's end. Reads apart from board C's Vengeful Weapon (the same idea on a weapon, the Ritualist its source, an ally its bearer) by the seat: the urn in the hand, not a cuff; and the bite on the attacker's hand, not a steal run along the ground.`,
    ],
  });
}
{
  const rnd = prng(107);
  itemDefs.push({
    kind: "liming",
    title:
      "Pure Was Li Ming: the sieve. Held 17 s, conditions expire 42% faster; the drop takes up to 3 conditions off the holder and allies in earshot",
    beats: [
      castPanel("liming", 1, rnd),
      heldPanel(
        "liming",
        rnd,
        { conditioned: true },
        [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.7, conditioned: true }],
        text(8, 210, "held: the sieve; faster expiry has no event", 8, C.inkDim),
      ),
      dropPanel("liming", rnd, true, [
        { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.7, conditioned: true },
      ]),
      scene({
        actors: [
          holder({ over: V.cleanse(HOLDER, 0.6, rnd) }),
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.7, over: V.cleanse(ALLY, 0.6, rnd) },
          {
            x: FAR[0],
            y: FAR[1] + 30,
            team: FRIEND,
            health: 0.7,
            over: V.cleanse([FAR[0], FAR[1] + 30], 0.6, rnd),
          },
        ],
        air: ctext(
          PW / 2,
          212,
          "board C's cleanse at each status-removed, with removalHits",
          8,
          C.inkDim,
        ),
      }),
    ],
    caps: [
      castCap("5 Energy, 1 s, 20 s recharge"),
      `Held 17 s: the sieve, a low cone with three holes, the lid that strains what passes. Conditions expiring 42% faster has no event: cut, the icons go when they go.`,
      `The drop, the tag lit when the message exists: a status-removed per condition on the holder and on each ally in earshot. A removal is no hit unless the art sets removalHits true (a real-field flag the slice sets); with it each cleansed body is a hit. Nobody with a condition: no message, unlit.`,
      `The payout: board C's cleanse at each hit, the flakes drifting off the shoulders, as it is. Li Ming's is the many-body one (earshot); the pile is not drawn here, the cleanse is already a flake gesture and the urn is at the holder.`,
    ],
  });
}
{
  const rnd = prng(108);
  itemDefs.push({
    kind: "xiko",
    title:
      "Resilient Was Xiko: the knot. Held 17 s, +3 regeneration per hex and condition; the drop takes up to 3 conditions off the holder",
    beats: [
      castPanel("xiko", 1, rnd),
      heldPanel(
        "xiko",
        rnd,
        { conditioned: true, hexed: true, pips: 6 },
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        text(8, 196, "the active state: the tag lit while hexed or conditioned", 8, C.inkDim),
      ),
      scene({
        actors: [
          holding("xiko", rnd, { lit: true }, { conditioned: true, hexed: true, pips: 6 }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        ],
        air: text(8, 196, "the pips are the renderer's; the lit tag is ours", 8, C.inkDim),
      }),
      scene({
        actors: [
          holding(
            "xiko",
            rnd,
            { tip: 0.72, drop: 0.72, lit: true },
            {
              over:
                V.heldAshes("xiko", HOLDER, FACE, rnd, { tip: 0.72, drop: 0.72, lit: true }) +
                V.cleanse(HOLDER, 0.5, rnd),
            },
          ),
        ],
        mid: V.ashOut(HOLDER, FACE, 0.72, rnd),
        air: text(8, 196, "the drop and its cleanse on the holder", 8, C.inkDim),
      }),
    ],
    caps: [
      castCap("5 Energy, 1 s, 10 s recharge"),
      `Held 17 s: the knot, a loop standing up off the lid with two tails to the rim. Board C's Resilient Weapon precedent: an active state while any id in the holder's worn is a condition or a hex (catalog category, a real frame read), the tag lit for it. Keep it, as board C does.`,
      `The active state, close: the lit tag and lit lid rim while the holder is hexed or conditioned, unlit when clean. The pips are the renderer's and say how much; the lit tag says only that the knot is working. Plain held with nothing on the holder: unlit, as the others.`,
      `The drop: the status-removed on the holder only (a formula, up to 3 at rank 12), removalHits as Li Ming's. Board C's cleanse at the holder as the urn tips: the one item whose payout and whose end are on the same body, two looks from two sources in one frame.`,
    ],
  });
}
{
  const rnd = prng(109);
  const d1 = /** @type {Pt} */ ([150, 176]);
  const d2 = /** @type {Pt} */ ([214, 100]);
  itemDefs.push({
    kind: "naomei",
    title:
      "Lively Was Naomei: the hinge. 6 s cast; held 45 s, nothing; the drop raises every dead party member in the area at 63% Health",
    beats: [
      scene({
        actors: [
          holder({ cast: 0.3, over: V.castAshes("naomei", HOLDER, FACE, 0.3, rnd) }),
          { x: d1[0], y: d1[1], team: FRIEND, dead: true },
        ],
        air: text(8, 196, "6 s cast: the slowest gather on the board", 8, C.inkDim),
      }),
      heldPanel(
        "naomei",
        rnd,
        {},
        [
          { x: d1[0], y: d1[1], team: FRIEND, dead: true },
          { x: d2[0], y: d2[1], team: FRIEND, dead: true },
        ],
        text(8, 196, "held: the hinge, propped open a crack", 8, C.inkDim),
      ),
      dropPanel("naomei", rnd, true, [
        { x: d1[0], y: d1[1], team: FRIEND, dead: true },
        { x: d2[0], y: d2[1], team: FRIEND, dead: true },
      ]),
      scene({
        actors: [
          holder(),
          {
            x: d1[0],
            y: d1[1],
            team: FRIEND,
            health: 0.63,
            fade: 0.75,
            over: V.condense(d1, 0.75, rnd),
          },
          {
            x: d2[0],
            y: d2[1],
            team: FRIEND,
            health: 0.63,
            fade: 0.75,
            over: V.condense(d2, 0.75, rnd),
          },
        ],
        air: ctext(PW / 2, 206, "the condense at each resurrected hit", 8, C.inkDim),
      }),
    ],
    caps: [
      `The cast (15 Energy, 6 s, 20 s recharge): the longest cast hook on the board, the same gather drawn slow; nothing else is added for the length. The dead ally is the renderer's corpse. Nothing is drawn at the dead until the drop.`,
      `Held 45 s: the hinge, the lid propped open a crack on its far side with the green of the mouth showing in the gap and the lit hinge pin: the one lid that is not shut, because something is meant to get out. Nothing happens while held.`,
      `The drop, the tag lit when the message exists: a resurrected per dead party member in the area round the holder, each a raised hit. Nobody dead near: no message, unlit. A death drop (the holder dies holding it) raises the holder too; the dead body plays no urn end (drawActor forgets a dead body's ends), only the condense.`,
      `The payout, the condense: each raised body stands up out of ash gathering in on its spot, board A's arrival drawn on a player, the pile left at the feet. The body fading in is the renderer's. Restoration's raise (board A) runs ash along the ground from the spirit's tipped urn; a Monk's falls as light from above; Lively's comes from nowhere but the spot, as a spirit does.`,
    ],
  });
}
{
  const rnd = prng(110);
  const vz = /** @type {Pt} */ ([150, 150]);
  itemDefs.push({
    kind: "sogolon",
    title:
      "Vocal Was Sogolon: the bell. Held 60 s, the holder's shouts and chants last 44% longer; nothing on the drop",
    beats: [
      castPanel("sogolon", 1, rnd),
      heldPanel(
        "sogolon",
        rnd,
        {},
        [],
        text(8, 196, "held 60 s: the longest hold on the board", 8, C.inkDim),
      ),
      scene({
        actors: [
          holding("sogolon", rnd),
          {
            x: vz[0],
            y: vz[1],
            team: FRIEND,
            health: 0.8,
            over: V.heldUrn(vz, [vz[0] + 100, vz[1]], rnd),
          },
        ],
        air:
          text(8, 196, "the bell", 8, C.inkDim) +
          ctext(vz[0], 196, "Vorizun's plain lid (board B)", 8, C.inkDim),
      }),
      dropPanel("sogolon", rnd, false, [], text(8, 196, "unlit: nothing arrives", 8, C.inkDim)),
    ],
    caps: [
      castCap("10 Energy, 1 s, 30 s recharge"),
      `Held 60 s: the bell, a flared mouth standing up off the lid, dark inside. The longer shout has no field and no event: cut. The lid and the tag are the item's only read, and a Paragon's shout beside it is its own art.`,
      `Beside Vorizun: board B's plain lid (the flat ellipse, the knob, the Vorizun tag at 0.7 on the urn body) against the bell. The items keep Vorizun's seat and size and tell by the crown and by the tag at the family's size on the rim. Channeling board H's Grasping, Cruel and Destructive Was take the same seat with lids of their own.`,
      dropCapNone,
    ],
  });
}

itemDefs.forEach((d) => {
  rows.push({ name: d.title, beats: d.beats, captions: d.caps });
});

// ---- row 11: Death Pact Signet -------------------------------------------------------------

{
  const rnd = prng(211);
  const CASTER = /** @type {Pt} */ ([60, 150]);
  const DEAD = /** @type {Pt} */ ([166, 150]);
  const castBeat = scene({
    actors: [
      {
        x: CASTER[0],
        y: CASTER[1],
        team: FRIEND,
        health: 0.7,
        cast: 0.55,
        over: V.ashGather(CASTER, 6, 0.55, rnd, 0.8),
      },
      { x: DEAD[0], y: DEAD[1], team: FRIEND, dead: true },
    ],
    air:
      text(8, 196, "4 s cast on a dead ally", 8, C.inkDim) +
      ctext(DEAD[0] + 6, 208, "the dead ally: the renderer's corpse", 8, C.inkDim),
  });
  const raise = scene({
    actors: [
      { x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.7 },
      {
        x: DEAD[0],
        y: DEAD[1],
        team: FRIEND,
        health: 0.7,
        fade: 0.75,
        over: V.pactRaise(DEAD, CASTER, 0.75, rnd),
      },
    ],
    air: ctext(DEAD[0], 196, "the raise: up a chain, the link locks", 8, C.inkDim),
  });
  const worn = scene({
    actors: [
      { x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.7 },
      { x: DEAD[0], y: DEAD[1], team: FRIEND, health: 0.7, over: V.pactMark(DEAD) },
    ],
    air:
      ctext(DEAD[0] + 6, 208, "worn 120 s: the link at the chest", 8, C.inkDim) +
      text(8, 196, "nothing on the Ritualist", 8, C.inkDim),
  });
  const end = scene({
    actors: [
      { x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.7, fade: 0.5 },
      { x: DEAD[0], y: DEAD[1], team: FRIEND, dead: true },
      {
        x: DEAD[0] + 70,
        y: DEAD[1] - 50,
        team: FRIEND,
        health: 0.7,
        over: V.pactMark([DEAD[0] + 70, DEAD[1] - 50], { open: 0.6 }),
      },
    ],
    air:
      ctext(DEAD[0] - 6, 208, "the ally falls: the mark ends, no beat", 8, C.inkDim) +
      text(8, 196, "the Ritualist dies: the renderer's fall", 8, C.inkDim) +
      ctext(DEAD[0] + 34, 46, "120 s up: the link parts", 8, C.inkDim),
  });
  rows.push({
    name: "Death Pact Signet: the pact. 4 s on a dead ally, raised with the caster's Health and 83% Energy; 120 s, if the ally dies the caster dies",
    beats: [castBeat, raise, worn, end],
    captions: [
      `The cast (signet, 4 s, 12 s recharge, target single-dead-ally): ash gathers in on the Ritualist as board A's bind starts, nothing at the corpse yet. The cast hook on the signet's message. A signet costs nothing, so no sacrifice, no float.`,
      `The raise: the cast message carries resurrected on the ally and status-applied death-pact-signet. The pact's raise: a chain comes out of the ground beside the ally, runs taut to the chest and the body stands up it, iron first; the link locks at the chest as it stands. Both ends are the ally's: no chain to the caster, who is out of frame. The 83% Energy is the bar's.`,
      `Worn 120 s: the link on the ally's chest, two links to the belt, on the tag's ash disc. The Ritualist wears nothing. A thread ally to caster would need casterId on OnBodyFrame (it is on WireStatus, not the frame), web-only, the developer's: recommend cut, the mark on the ally is the pact. A Necromancer's blood bond is violet and lives on the Necromancer; this is iron on the raised.`,
      `The ends. The ally dies: the mark goes with the body, no end beat; the sim kills the Ritualist in a skill message whose sourceId and death target are both the Ritualist, nothing naming the ally. The renderer's death fall plays; a died hit in signatureStrikeOf would be the developer's, never a time join to the ally's death. 120 s up: the plain onBody end, the link parts, the links drop.`,
    ],
  });
}

// ---- row 12: Spiritleech Aura ---------------------------------------------------------------

{
  const rnd = prng(212);
  const CASTER = /** @type {Pt} */ ([48, 160]);
  const SP1 = /** @type {Pt} */ ([110, 104]); // a shooter
  const SP2 = /** @type {Pt} */ ([96, 186]); // an aura spirit
  const LFOE = /** @type {Pt} */ ([214, 96]);
  const D1 = dir(SP1, LFOE);
  const cast = scene({
    actors: [
      {
        x: CASTER[0],
        y: CASTER[1],
        team: FRIEND,
        health: 0.7,
        cast: 0.8,
        over: V.ashGather(CASTER, 5, 0.8, rnd, 0.8),
      },
      { x: LFOE[0], y: LFOE[1], team: C.foe, health: 0.8 },
    ],
    mid:
      V.spirit("pain", SP1, D1, FRIEND, {}) +
      V.leechHook(SP1, D1, { lit: true, a: 0.8 }) +
      spiritBar(SP1, 0.9, S) +
      V.spirit("shelter", SP2, [1, 0], FRIEND, {}) +
      V.leechHook(SP2, [1, 0], { lit: true, a: 0.8 }) +
      spiritBar(SP2, 0.9, S),
    air:
      ctext(CASTER[0], 208, "0.25 s cast", 8, C.inkDim) +
      ctext(125, 30, "each own spirit in earshot: the hook lands, lit once", 8, C.inkDim),
  });
  const marked = scene({
    actors: [
      { x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.7 },
      { x: LFOE[0], y: LFOE[1], team: C.foe, health: 0.8 },
    ],
    mid:
      V.spirit("pain", SP1, D1, FRIEND, {}) +
      V.leechHook(SP1, D1, {}) +
      spiritBar(SP1, 0.9, S) +
      V.spirit("shelter", SP2, [1, 0], FRIEND, {}) +
      V.leechHook(SP2, [1, 0], {}) +
      spiritBar(SP2, 0.9, S),
    air:
      ctext(125, 30, "worn 17 s: the hook, iron, on the shot hand of each", 8, C.inkDim) +
      ctext(SP2[0], 212, "an aura spirit: the hook never lights", 8, C.inkDim),
  });
  const steal = scene({
    actors: [
      { x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.7 },
      { x: LFOE[0], y: LFOE[1], team: C.foe, health: 0.7 },
    ],
    mid:
      V.spirit("pain", SP1, D1, FRIEND, { lit: true }) +
      spiritBar(SP1, 0.85, S) +
      V.spirit("shelter", SP2, [1, 0], FRIEND, {}) +
      V.leechHook(SP2, [1, 0], {}) +
      spiritBar(SP2, 0.9, S),
    air:
      V.leechTake(LFOE, SP1, D1, 0.6, rnd) +
      float([LFOE[0], LFOE[1] - R - 26], "-17", "#ff7b72") +
      ctext(125, 30, "the steal: board C's run, foe to the spirit; the hook lit", 8, C.inkDim),
  });
  const none = scene({
    actors: [
      { x: CASTER[0] + 40, y: CASTER[1], team: FRIEND, health: 0.7, cast: 1 },
      { x: LFOE[0], y: LFOE[1], team: C.foe, health: 0.8 },
    ],
    air:
      ctext(CASTER[0] + 40, 208, "no spirit in earshot: spent, nothing drawn", 8, C.inkDim) +
      ctext(125, 30, "skill-used on the caster only: the art must draw nothing", 8, C.inkDim),
  });
  rows.push({
    name: "Spiritleech Aura: the leech. 0.25 s; each own spirit in earshot 17 s: its attacks deal 17 less and each hit steals 17",
    beats: [cast, marked, steal, none],
    captions: [
      `The cast (5 Energy, 0.25 s, 20 s recharge): a short gather at the caster, and on the cast message a status-applied per spirit in earshot, each a marked hit: the hook lands on each spirit's shot hand, lit for the frame. The ownStatusesOf walk finds the status inside the splash: no aura-walk gap. The earshot ring is not on the wire: cut.`,
      `Worn 17 s on each spirit: the hook, a 3 u iron barb at the shot hand, on board A's ghost. A spirit is an actor and draws onBody art; the slice checks the spirit body path takes it. On an aura spirit (Shelter here) the hook sits the same and never lights: aura spirits do not attack. The -17 to its shots is inside the shot's amount: cut.`,
      `The steal: each hit of a marked shooter fires a skill message, sourceId the spirit, skillId the aura, life-stolen on the foe and heal on the spirit when hurt. Board C's steal run from the foe to the spirit, the hook lit at the spirit's hand. The run is drawn from the source: it needs casterBounds resolving a creature as the frame's caster. The shot stays board A's shard.`,
      `No spirit in earshot: the skill is spent and the message has only skill-used on the caster, onCaster true, so playsAtCaster would play the impact art at the caster: the art must draw nothing then (no marked hit). The end at 17 s is the plain onBody end on each spirit: the hook fades. The spirit's own end (board A's crumble) takes the hook with it.`,
    ],
  });
}

// ---- layout ------------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 4;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast",
  "the held, the settle",
  "the drop, the mark worn",
  "the payout, the end",
];

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * Each crown's top against the bar line (r+8) for the eight facings, in
 * units, from the kit's own seat and its crowns measured off the lids as
 * drawn: positive is under the bar. A crossing fails the render, it is not a
 * caption. Board B's unclamped seat is measured beside it, for the caption
 * that says why the clamp exists.
 */
const R8 = (() => {
  const VZ = spiritAshVocab(1);
  const c = /** @type {Pt} */ ([0, 0]);
  const barLine = -BODY - 8;
  /** @type {{ kind: Item, deg: number, margin: number, raw: number }[]} */
  const rows = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V.TAU;
    const t = /** @type {Pt} */ ([Math.cos(ang) * 60, Math.sin(ang) * 60]);
    const { lidC, g, oh } = VZ.seatOf(c, t);
    const deg = Math.round((ang * 180) / Math.PI);
    for (const kind of KINDS) {
      const crown = g(VZ.CROWNS[kind]);
      rows.push({
        kind,
        deg,
        margin: lidC[1] - crown - barLine,
        raw: oh[1] - 6 - g(4.6) - crown - barLine,
      });
    }
  }
  const worst = rows.reduce((a, b) => (b.margin < a.margin ? b : a));
  const rawWorst = rows.reduce((a, b) => (b.raw < a.raw ? b : a));
  const rawRight = rows.find((r) => r.deg === 0 && r.kind === rawWorst.kind) ?? rawWorst;
  const crossing = rows.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `crowns over the bar line: ${crossing.map((r) => `${r.kind} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  return { rows, worst, rawWorst, rawRight, crown: VZ.CROWN, crowns: VZ.CROWNS };
})();
console.log(
  `r+8 margin, tallest crown ${f(R8.crown)} urn units (${R8.rawWorst.kind}): ${f(R8.worst.margin)} u at ${String(R8.worst.deg)} deg with the clamped seat; ${f(R8.rawWorst.raw)} u at ${String(R8.rawWorst.deg)} deg unclamped (positive: under the bar line)`,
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

/** The kit on a floor: a held urn, a drop paying out, the pact, the hook. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const hd = /** @type {Pt} */ ([52, 128]);
  const al = /** @type {Pt} */ ([132, 176]);
  const fo = /** @type {Pt} */ ([150, 84]);
  const pa = /** @type {Pt} */ ([214, 164]);
  const sp = /** @type {Pt} */ ([218, 78]);
  return scene({
    actors: [
      {
        x: hd[0],
        y: hd[1],
        team: FRIEND,
        health: 0.7,
        over: V.heldAshes("xinrae", hd, FACE, rnd, { tip: 0.6, drop: 0.6, lit: true, rimmed }),
      },
      { x: al[0], y: al[1], team: FRIEND, health: 0.5, over: V.settle(al, 0.9, rnd, rimmed) },
      { x: fo[0], y: fo[1], team: C.foe, health: 0.7, over: V.take(fo, 0.6, rnd, rimmed) },
      { x: pa[0], y: pa[1], team: FRIEND, health: 0.7, over: V.pactMark(pa) },
    ],
    mid:
      V.ashOut(hd, FACE, 0.6, rnd, rimmed) +
      V.spirit("pain", sp, [-1, 0.3], FRIEND, {}) +
      V.leechHook(sp, [-1, 0.3], { lit: true }),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      `Heavenly ground #e8dfc8: the ash is darker than the floor, the drop's run and the settle's pile read as grey on pale stone, the take's dark ring is the strongest mark of the board here. The lids are iron on pale: every crown reads. The core stub is the one light thing on the body.`,
      HEAVENLY,
    ],
    [
      kitOn(false),
      `Wet sand #878472: the risk, as on every Spirit board. The flakes share the sand's value, so the drop's run is carried by its count and the settle by the core stub and the green glow; the take by its dark ring. The lids and tags hold by their iron, the hook by its lit tip.`,
      WET_SAND,
    ],
    [
      kitOn(true),
      `Training Ground grass #353926: every flake takes the pale rim, the drop's run and the gather included, and the settle's pile reads as a bright ring at the feet. Iron nearly goes as board A's urn does: the lids read by the lit rim and crown edge, the tags by the ash disc, the pact's link by its lit inner line.`,
      TRAIN,
    ],
    [
      kitOn(true),
      `The hall #3a3834: rimmed ash against near-black reads from across the arena. The take's dark ring is lost here and the lifted flakes carry it; the drop's run is the brightest thing on the floor. Lit tags (a paying drop, the active knot, the bite) are the board's clearest beats on this floor.`,
      HALL,
    ],
  ],
);

// ---- row 14: reads apart, the urns and the payouts ---------------------------------------------

{
  const rnd = prng(1401);
  // the ten and Vorizun at 1 px/u
  const V1 = spiritAshVocab(1);
  const Z = 1;
  /** @type {Actor[]} */
  const urns = [];
  let labels = "";
  KINDS.forEach((kind, i) => {
    const col = i % 4,
      row = Math.floor(i / 4);
    const c = /** @type {Pt} */ ([38 + col * 58, 56 + row * 64]);
    urns.push({
      x: c[0],
      y: c[1],
      team: FRIEND,
      health: 0.7,
      over: V1.heldAshes(kind, c, [c[0] + 60, c[1] - 4], rnd),
    });
    labels += ctext(c[0], c[1] + 26, kind, 7, C.inkDim);
  });
  const vz = /** @type {Pt} */ ([154, 184]);
  urns.push({
    x: vz[0],
    y: vz[1],
    team: FRIEND,
    health: 0.7,
    over: V1.heldUrn(vz, [vz[0] + 60, vz[1] - 4], rnd),
  });
  labels += ctext(vz[0], vz[1] + 26, "vorizun", 7, C.inkDim);
  const atGame = scene({ Z, actors: urns, air: labels });

  // the ten facing up-right, the facing that lifts the off hand highest: the r+8 check,
  // computed: the bar line, each crown's measured top as a tick, and its margin in units
  const V1b = spiritAshVocab(1);
  /** @type {Actor[]} */
  const ups = [];
  let marg = "";
  KINDS.forEach((kind, i) => {
    const col = i % 5,
      row = Math.floor(i / 5);
    const c = /** @type {Pt} */ ([32 + col * 48, 72 + row * 90]);
    const t = /** @type {Pt} */ ([c[0] + 60, c[1] - 60]);
    ups.push({
      x: c[0],
      y: c[1],
      team: FRIEND,
      health: 0.7,
      over: V1b.heldAshes(kind, c, t, rnd),
    });
    const bar = c[1] - BODY - 8;
    const { lidC, g } = V1b.seatOf(c, t);
    const top = lidC[1] - g(V1b.CROWNS[kind]);
    const margin = top - bar;
    if (margin < 0) throw new Error(`${kind} crosses r+8 facing up-right by ${f(-margin)} u`);
    marg += line(
      [
        [c[0] - 20, bar],
        [c[0] + 20, bar],
      ],
      "#ff7b72",
      0.6,
      0.6,
    );
    marg += line(
      [
        [lidC[0] - 6, top],
        [lidC[0] + 6, top],
      ],
      C.ink,
      0.5,
      0.8,
    );
    marg += ctext(c[0], c[1] + 30, `+${f(margin)} u`, 6.5, C.inkDim);
  });
  const facingUp = scene({
    Z,
    actors: ups,
    air:
      marg +
      ctext(
        PW / 2,
        206,
        "up-right: red the bar (r+8), tick the crown top, its margin",
        7.5,
        C.inkDim,
      ),
  });

  // the heals apart: the settle, the mend, a Monk's
  const a1 = /** @type {Pt} */ ([44, 150]);
  const a2 = /** @type {Pt} */ ([126, 150]);
  const a3 = /** @type {Pt} */ ([208, 150]);
  const spx = /** @type {Pt} */ ([126, 70]);
  const heals = scene({
    actors: [
      { x: a1[0], y: a1[1], team: FRIEND, health: 0.6, over: V.settle(a1, 0.9, rnd) },
      { x: a2[0], y: a2[1], team: FRIEND, health: 0.6, over: V.mend(a2, 0.8, rnd) },
      { x: a3[0], y: a3[1], team: FRIEND, health: 0.6 },
    ],
    mid:
      V.mendSpirit("preservation", spx, dir(spx, a2), FRIEND, { lit: true }) +
      V.mendThread(spx, a2, 1, rnd),
    air:
      V.monkHeal(a3, rnd) +
      ctext(a1[0], 206, "the settle (an urn)", 8, C.inkDim) +
      ctext(a2[0], 206, "the mend (a spirit)", 8, C.inkDim) +
      ctext(a3[0], 206, "a Monk's heal", 8, C.inkDim),
  });
  // the steals apart: the take, the bite, the leech, the steal back, a Necromancer's
  const f1 = /** @type {Pt} */ ([40, 90]);
  const f2 = /** @type {Pt} */ ([118, 90]);
  const f3 = /** @type {Pt} */ ([200, 84]);
  const f4 = /** @type {Pt} */ ([64, 186]);
  const f5 = /** @type {Pt} */ ([186, 186]);
  const sp3 = /** @type {Pt} */ ([232, 150]);
  const br = /** @type {Pt} */ ([126, 186]);
  const steals = scene({
    actors: [
      { x: f1[0], y: f1[1], team: C.foe, health: 0.7, bar: false, over: V.take(f1, 0.6, rnd) },
      {
        x: f2[0],
        y: f2[1],
        team: C.foe,
        health: 0.7,
        bar: false,
        over: V.bite(f2, [f2[0] - 40, f2[1]], 0.3, rnd),
      },
      { x: f3[0], y: f3[1], team: C.foe, health: 0.7, bar: false },
      { x: f4[0], y: f4[1], team: C.foe, health: 0.7, bar: false },
      { x: br[0], y: br[1], team: FRIEND, health: 0.7, bar: false },
      { x: f5[0], y: f5[1], team: C.foe, health: 0.7, bar: false },
    ],
    mid: V.spirit("pain", sp3, dir(sp3, f3), FRIEND, { k: 0.8 }),
    air:
      V.leechTake(f3, sp3, dir(sp3, f3), 0.6, rnd) +
      V.stealBack(f4, br, 0.6, rnd) +
      V.necroSteal(f5, [f5[0] + 50, f5[1] - 40], 0.6, rnd) +
      ctext(f1[0], 40, "the take (Xinrae)", 7.5, C.inkDim) +
      ctext(f2[0], 40, "the bite (Khanhei)", 7.5, C.inkDim) +
      ctext(f3[0], 40, "the leech (a spirit)", 7.5, C.inkDim) +
      ctext(f4[0], 212, "board C's steal back (a bearer)", 7.5, C.inkDim) +
      ctext(f5[0], 212, "a Necromancer's", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the ten urns and Vorizun's at game zoom, the r+8 check, the heals and the steals",
    [
      [
        atGame,
        `At 1 px/u the eleven are one urn in one hand: the item read first, then which. The tag on the rim carries it at this zoom, as a cuff's does: dome, cup, spikes, lashes, legs, hook, holed ring, loop, lifted bar, bell, and Vorizun's small one on the body. The crowns that rise (spikes, bell, cone, loop, barb) tell second; the brim and the slab tell by width.`,
        STUDY,
      ],
      [
        facingUp,
        `The r+8 check, computed: each crown is measured off its lid as drawn (the knot's ${f(R8.crown)} urn units the tallest) and checked against the bar at every facing; a crossing fails the render. Unclamped, the knot would cross by ${f(-R8.rawRight.raw)} u facing right and ${f(-R8.rawWorst.raw)} u at the diagonal, so the seat slides down its loop until the tallest crown sits at r+7.5, one clamp for all ten. Worst margin ${f(R8.worst.margin)} u.`,
        STUDY,
      ],
      [
        heals,
        `Three heals, three directions. The settle (an urn's): ash piles at the feet, one core stub stands to the knee, no thread, the glow at the hem. The mend (a spirit's): a thread along the ground from the spirit, the core climbs the body feet to chest with two risers. A Monk's: light from above. Only the urn's ash arrives from nowhere: whoever dropped it may be across the map.`,
        STUDY,
      ],
      [
        steals,
        `Five steals. The take: ash off the hem, ground darkened, no run. The bite: the barb lit on the hand that struck, three flakes off it. The leech: board C's run foe to spirit, the hook lit. Board C's steal back: the same run to a bearer, the cuff tag lit. A Necromancer's: violet to the caster. Every Spirit steal is grey on the ground; where it goes and what lights tells them apart.`,
        STUDY,
      ],
    ],
  );
}

// ---- row 15: reads apart, the raises; the stack ----------------------------------------------

{
  const rnd = prng(1501);
  // the raises
  const r1 = /** @type {Pt} */ ([42, 110]);
  const r2 = /** @type {Pt} */ ([120, 110]);
  const r3 = /** @type {Pt} */ ([206, 110]);
  const r4 = /** @type {Pt} */ ([120, 186]);
  const urnAt = /** @type {Pt} */ ([206, 170]);
  const raises = scene({
    actors: [
      {
        x: r1[0],
        y: r1[1],
        team: FRIEND,
        health: 0.63,
        fade: 0.75,
        bar: false,
        over: V.condense(r1, 0.75, rnd),
      },
      {
        x: r2[0],
        y: r2[1],
        team: FRIEND,
        health: 0.7,
        fade: 0.75,
        bar: false,
        over: V.pactRaise(r2, [r2[0] - 60, r2[1] + 20], 0.75, rnd),
      },
      { x: r3[0], y: r3[1], team: FRIEND, health: 0.6, fade: 0.75, bar: false },
      { x: r4[0], y: r4[1], team: FRIEND, health: 0.41, fade: 0.75, bar: false },
    ],
    mid: V.burst(urnAt, [r4], 0.7, rnd),
    air:
      V.monkHeal(r3, rnd) +
      ctext(r1[0], 40, "Lively: the condense", 7.5, C.inkDim) +
      ctext(r2[0], 40, "the pact: the chain", 7.5, C.inkDim) +
      ctext(r3[0], 40, "a Monk's raise", 7.5, C.inkDim) +
      ctext(r4[0], 212, "Restoration (board A): the run from the urn", 7.5, C.inkDim),
  });
  // the blinds
  const b1 = /** @type {Pt} */ ([44, 130]);
  const b2 = /** @type {Pt} */ ([126, 130]);
  const b3 = /** @type {Pt} */ ([210, 130]);
  const shooter = /** @type {Pt} */ ([126, 50]);
  const bearer = /** @type {Pt} */ ([210, 196]);
  const blinds = scene({
    actors: [
      {
        x: b1[0],
        y: b1[1],
        team: C.foe,
        health: 0.7,
        conditioned: true,
        over: V.dusting(b1, 0.8, rnd),
      },
      {
        x: b2[0],
        y: b2[1],
        team: C.foe,
        health: 0.7,
        conditioned: true,
        over: V.ashBlind(b2, rnd),
      },
      {
        x: b3[0],
        y: b3[1],
        team: C.foe,
        health: 0.7,
        conditioned: true,
        over: V.ashBlind(b3, rnd),
      },
      {
        x: bearer[0],
        y: bearer[1],
        team: FRIEND,
        health: 0.7,
        bar: false,
        over: V.wornGuard(bearer, b3, "shadow", rnd, { lit: true }),
      },
    ],
    mid: V.spirit("shadowsong", shooter, dir(shooter, b2), FRIEND, { lit: true, k: 0.8 }),
    air:
      ctext(b1[0], 206, "Mingson: the pile", 7.5, C.inkDim) +
      ctext(b2[0], 206, "Shadowsong: the shot", 7.5, C.inkDim) +
      ctext(b3[0], 100, "Shadow: the lit veil", 7.5, C.inkDim),
  });
  // the stack: a second item spell drops the first
  const s1 = /** @type {Pt} */ ([44, 150]);
  const s2 = /** @type {Pt} */ ([126, 150]);
  const s3 = /** @type {Pt} */ ([208, 150]);
  const al = /** @type {Pt} */ ([126, 62]);
  const second = scene({
    actors: [
      {
        x: s1[0],
        y: s1[1],
        team: FRIEND,
        health: 0.7,
        cast: 0.9,
        over: V.heldAshes("kaolai", s1, [s1[0] + 60, s1[1]], rnd),
      },
      {
        x: s2[0],
        y: s2[1],
        team: FRIEND,
        health: 0.7,
        cast: 0.98,
        over: V.heldAshes("kaolai", s2, [s2[0] + 60, s2[1]], rnd, {
          tip: 0.75,
          drop: 0.75,
          lit: true,
        }),
      },
      {
        x: s3[0],
        y: s3[1],
        team: FRIEND,
        health: 0.7,
        over: V.heldAshes("tsungrai", s3, [s3[0] + 60, s3[1]], rnd),
      },
      { x: al[0], y: al[1], team: FRIEND, health: 0.5, bar: false, over: V.settle(al, 0.9, rnd) },
    ],
    mid: V.ashOut(s2, [s2[0] + 60, s2[1]], 0.75, rnd),
    air:
      ctext(s1[0] + 16, 196, "1. casting Tsungrai, Kaolai held", 7.5, C.inkDim) +
      ctext(s2[0] + 10, 208, "2. Kaolai drops first, and pays", 7.5, C.inkDim) +
      ctext(s3[0], 196, "3. then Tsungrai lands", 7.5, C.inkDim),
  });
  // the stack: the urn with a weapon spell; the pact under a Protection enchantment
  const w1 = /** @type {Pt} */ ([70, 140]);
  const w2 = /** @type {Pt} */ ([190, 140]);
  const wfoe = /** @type {Pt} */ ([150, 60]);
  const worn = scene({
    actors: [
      {
        x: w1[0],
        y: w1[1],
        team: FRIEND,
        health: 0.7,
        over: V.wornGuard(w1, wfoe, "warding", rnd) + V.heldAshes("liming", w1, wfoe, rnd),
      },
      { x: w2[0], y: w2[1], team: FRIEND, health: 0.7, enchanted: true, over: V.pactMark(w2) },
      { x: wfoe[0], y: wfoe[1], team: C.foe, health: 0.8, bar: false },
    ],
    air:
      text(8, 196, "an urn and a weapon spell: two hands", 7.5, C.inkDim) +
      ctext(w2[0] - 22, 208, "the pact under a Protection enchantment", 7.5, C.inkDim),
  });
  extraRow(
    rows.length + 2,
    "Reads apart: the raises and the blinds; the stack: a second item, two hands, the pact under an enchantment",
    [
      [
        raises,
        `Four raises. Lively's condense: ash gathers in on the spot, the body stands out of it, a pile left. The pact's: a chain out of the ground beside the ally, taut to the chest, the link locking. Restoration's (board A): the spirit's urn tips, ash runs along the ground to the body. A Monk's: light from above. Each keys on its own resurrected hit; the body fading in is the renderer's.`,
        STUDY,
      ],
      [
        blinds,
        `Three Spirit blinds, one band. Board A's ash blind across the eyes is the shipped look for status-applied blind from a Ritualist, kept for all three. The source in the same frame tells them: Mingson's comes with the pile at the feet and no spirit; Shadowsong's with the shard from a lit shooter; Weapon of Shadow's with the lit veil on the bearer.`,
        STUDY,
      ],
      [
        second,
        `An item is exclusive: casting a second item spell drops the first before the new one lands. Kaolai's urn tips and its drop message pays the settle, then Tsungrai's urn condenses in the same hand. One hand holds one urn: the renderer sees the first leave one tick before the second arrives. A weapon swap, the Drop button, a shadow step and taking a flag drop it the same way.`,
        STUDY,
      ],
      [
        worn,
        `The urn is in the off hand and a weapon spell's band is at the weapon hand: one body, no collision, the tag on the rim between them. A raised ally under the pact and a Protection enchantment: the renderer's ring round the feet, the link at the chest, the enchantment's art above. The pact is a skill-effect: it stacks with everything and no hex removal sheds it.`,
        STUDY,
      ],
    ],
  );
}

// ---- row 16: reduced motion ---------------------------------------------------------------------

{
  const rnd = prng(1601);
  const still1 = scene({
    actors: [holding("xinrae", rnd), { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
    air: ctext(PW / 2, 206, "held: the thread stands, nothing drifts", 8, C.inkDim),
  });
  const still2 = scene({
    actors: [
      holding("xinrae", rnd, { tip: 1, drop: 1, lit: true }),
      { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
    ],
    mid: V.ashPile(V.seatOf(HOLDER, FACE, { tip: 1, drop: 1 }).b, 10, rnd),
    air: ctext(PW / 2, 206, "the drop: the fallen urn and the pile, one still", 8, C.inkDim),
  });
  const still3 = scene({
    actors: [
      holder({ health: 0.8, over: V.settle(HOLDER, 1, rnd) }),
      { x: FOE[0], y: FOE[1], team: C.foe, health: 0.7, over: V.take(FOE, 1, rnd) },
    ],
    air: ctext(PW / 2, 206, "the payouts: the settled pile and stub, the dark ring", 8, C.inkDim),
  });
  const d1 = /** @type {Pt} */ ([150, 176]);
  const pa = /** @type {Pt} */ ([214, 100]);
  const still4 = scene({
    actors: [
      holder(),
      { x: d1[0], y: d1[1], team: FRIEND, health: 0.63, over: V.condense(d1, 1, rnd) },
      { x: pa[0], y: pa[1], team: FRIEND, health: 0.7, over: V.pactMark(pa) },
    ],
    air: ctext(
      PW / 2,
      206,
      "the raises: the standing body and its pile; the mark, shut",
      8,
      C.inkDim,
    ),
  });
  extraRow(
    rows.length + 3,
    "Reduced motion: every beat is its last frame; nothing drifts, tips, runs or falls",
    [
      [
        still1,
        `Held: the urn, lid and tag drawn once, the thread as two still flakes. No drift, as board B's. The active knot (Xiko) still lights and unlights with the worn read: a state, not a motion.`,
        STUDY,
      ],
      [
        still2,
        `The drop: no tip animation. The fallen urn on the ground beside the hand with its lid off and the pile under it, shown for the end's frame, then gone. The tag is not drawn falling; it is simply gone with the lid.`,
        STUDY,
      ],
      [
        still3,
        `The payouts: the settle as its settled frame (the pile and the standing core stub, the glow), the take as its last (the dark ring, the flakes already lifted and still). The bite as the lit barb on the hand for one frame. The dusting as the band and the pile. No ash moves.`,
        STUDY,
      ],
      [
        still4,
        `The raises: the body standing on its pile at once, no gather (the renderer's fade-in stays, as for every raise). The pact's chain is not drawn running: the link appears shut at the chest. The leech's hook sits lit for its frame, the run under it drawn as its settled trail.`,
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Ritualist slice, Restoration board D: the items, the pact, the leech. One urn, ten lids; the drop at the hand",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, weapon pose, rings, bars, pips, floats and icons are the renderer's`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (flakes, piles, runs, tag discs) · ash dark ${SPIRIT.ashDark} (the take's ring, the slit) · ash pale ${SPIRIT.ashPale} (dark-floor rim, the sieve's holes) · iron ${SPIRIT.iron}, lit ${SPIRIT.ironLit} (lids, tags, link, hook)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the settle's stub and glow, a lit tag, lid rim or hook, the hinge's gap · no gold on the elites · not in the kit: Holy ${V.OTHERS.holyLight}, Dark ${V.OTHERS.darkSmoke}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · urn seat 6 u over the off hand · crowns 2 to ${f(R8.crown)} urn units, measured · tags 5 u, 7 u in from the seat · settle stub 8 u · take ring 18 u · pact link 5 u, chain to 8 u · hook 3 u · drop run 10 to 16 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-ashes-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
