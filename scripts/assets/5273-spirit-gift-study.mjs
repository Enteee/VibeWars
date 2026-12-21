// Spawning Power board I study (#5662): the enchantments, Weapon of Renewal
// and Empowerment, the ninth Ritualist board of #5273 and the first of two in
// Spawning Power. Ten self-enchantments (Boon of Creation, Explosive Growth,
// Spirit's Gift; Wielder's Zeal, Wielder's Remedy, Spirit's Strength,
// Renewing Memories; Spirit Channeling, Sight Beyond Sight, Ghostly Haste),
// one weapon spell (Weapon of Renewal) and one binding ritual (Empowerment),
// on top of boards A to H.
//
// The one idea: nothing new is invented. Board I is board B's shell worn ten
// ways, and it pays only in the message its trigger sends. The ten are board
// B's shell on the shoulders in three family shapes, Weapon of Renewal is
// board C's one-link guard cuff with a tag of its own, and Empowerment is
// board A's bind and aura stance with a mark of its own. Every payoff is an
// earlier board's shape: board F's gather on `energy`, board C's mend climb
// on a `healed` hit, board C's cleanse on `removed`, board F's shard on a
// `damage` hit. "If a spirit is near" and "which creature set it off" are
// never computed here.
//
// Rows 0 to 11 at 1.4 px per unit, then the floors, two reads-apart rows at
// 1 px per unit, the stack and reduced motion. Bodies, bars, floats and the
// standing spirits are the renderer's and boards A to H's.
//
//   node scripts/assets/5273-spirit-gift-study.mjs
//
// writes docs/art/5273-spirit-gift-study.png.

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
import { spiritGiftVocab } from "./spirit-gift-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-gift-vocab.mjs").GiftTag} GiftTag */
/** @typedef {import("./spirit-gift-vocab.mjs").Family} Family */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritGiftVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, GIFTS, dir } = V;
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
  const Wz = spiritGiftVocab(Z);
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

const ME = /** @type {Pt} */ ([64, 140]); // the Ritualist
const SP = /** @type {Pt} */ ([150, 70]); // a creature she made, or a spirit
const FOE = /** @type {Pt} */ ([200, 150]); // the foe named
const FOE2 = /** @type {Pt} */ ([212, 92]); // another foe
const ALLY = /** @type {Pt} */ ([150, 160]); // the ally
const FRIEND = C.friend;
const FOE_TEAM = C.foe;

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
/** A spirit of hers standing with its bar, board A's Pain: scenery, never a source. @param {Pt} b */
const madeSpirit = (b) => V.spirit("pain", b, [1, 0.3], FRIEND) + spiritBar(b, 1, S);
/** The family of a tag. @param {GiftTag} k */
const famOf = (k) => GIFTS[k].family;
/** The Ritualist's worn shells, facing the foe. @param {GiftTag[]} worn @param {{ lit?: GiftTag, armed?: boolean }} [o] */
const shellsOn = (worn, o = {}) => V.wornShells(ME, FOE, worn, o);

// ---- row 0: the family ------------------------------------------------------------

{
  const rnd = prng(7);
  // four shells, one body each
  const ps = /** @type {Pt[]} */ ([
    [62, 74],
    [186, 74],
    [62, 168],
    [186, 168],
  ]);
  const face = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] + 10]);
  const shapes = scene({
    actors: [
      {
        x: ps[0][0],
        y: ps[0][1],
        team: FRIEND,
        bar: false,
        enchanted: true,
        over: V.shell(ps[0], R),
      },
      {
        x: ps[1][0],
        y: ps[1][1],
        team: FRIEND,
        bar: false,
        enchanted: true,
        over: V.wornShells(ps[1], face(ps[1]), ["boon"]),
      },
      {
        x: ps[2][0],
        y: ps[2][1],
        team: FRIEND,
        bar: false,
        enchanted: true,
        over: V.wornShells(ps[2], face(ps[2]), ["zeal"]),
      },
      {
        x: ps[3][0],
        y: ps[3][1],
        team: FRIEND,
        bar: false,
        enchanted: true,
        over: V.wornShells(ps[3], face(ps[3]), ["sight"]),
      },
    ],
    air:
      ctext(62, 26, "B: Armor of Unfeeling", 7.5, C.inkDim) +
      ctext(186, 26, "I: split (creation)", 7.5, C.inkDim) +
      ctext(62, 120, "I: half (weapon riders)", 7.5, C.inkDim) +
      ctext(186, 120, "I: beaded (plain)", 7.5, C.inkDim),
  });
  // the forming and the shed
  const p1 = /** @type {Pt} */ ([66, 130]);
  const p2 = /** @type {Pt} */ ([186, 130]);
  const formShed = scene({
    actors: [
      {
        x: p1[0],
        y: p1[1],
        team: FRIEND,
        cast: 0.6,
        over: V.shellForm("creation", p1, face(p1), 0.55, rnd),
      },
      { x: p2[0], y: p2[1], team: FRIEND, over: V.shellShed("creation", p2, face(p2), 0.5, rnd) },
    ],
    air:
      ctext(66, 196, "the forming: the cast", 7.5, C.inkDim) +
      ctext(186, 196, "the shed: the end", 7.5, C.inkDim),
  });
  // the stack: two shells, three tags; the armed state
  const q1 = /** @type {Pt} */ ([66, 130]);
  const q2 = /** @type {Pt} */ ([186, 130]);
  const stack = scene({
    actors: [
      {
        x: q1[0],
        y: q1[1],
        team: FRIEND,
        enchanted: true,
        over: V.wornShells(q1, face(q1), ["boon", "explosive", "zeal"]),
      },
      {
        x: q2[0],
        y: q2[1],
        team: FRIEND,
        enchanted: true,
        over: V.weapon(q2, face(q2)) + V.wornShells(q2, face(q2), ["strength"], { armed: true }),
      },
    ],
    air:
      ctext(66, 186, "two shells, three tags", 7.5, C.inkDim) +
      ctext(66, 196, "(split inside, half outside)", 7.5, C.inkDim) +
      ctext(186, 186, "the half shell armed:", 7.5, C.inkDim) +
      ctext(186, 196, "runs on past its link, rim lit", 7.5, C.inkDim),
  });
  // Weapon of Renewal and Empowerment
  const b1 = /** @type {Pt} */ ([60, 140]);
  const b2 = /** @type {Pt} */ ([180, 140]);
  const pair = scene({
    actors: [
      { x: b1[0], y: b1[1], team: FRIEND, over: V.wornRenewal(b1, [b1[0] + 60, b1[1] - 30], rnd) },
    ],
    mid: V.empSpirit(b2, [-1, 0.3], FRIEND) + spiritBar(b2, 1, S),
    air:
      ctext(60, 196, "Renewal: C's cuff, the return", 7.5, C.inkDim) +
      ctext(180, 196, "Empowerment: A's aura stance", 7.5, C.inkDim) +
      ctext(180, 206, "the raised chevrons", 7.5, C.inkDim),
  });
  rows.push({
    name: "The family: nothing new is invented, board B's shell worn ten ways, paid only in the message",
    beats: [shapes, formShed, stack, pair],
    captions: [
      `Board B's shell, ash over the shoulders at r+3, in three family shapes, told apart by where the band breaks: split at the crown (${String(V.SPLIT_GAP)} deg gap; the three that pay when she makes a creature), the weapon side only ending in one link (the four weapon-spell riders), four beads (the three plain). Board B's arc is unbroken. The tag in the row names the skill.`,
      "The cast for all ten, the shell forming: ash rises from the ground up the body's sides onto the shoulders and condenses there; no hand cast, no chain (there is no one to lay it to). The end, the plain 500 ms onBody end: the band crumbles off the shoulders and its ash falls to a sprinkle at the feet. Both stay under r+8 by construction.",
      `The stack: ${String(V.SHELL_CAP)} shells at most on the seat, newest family outside at r+3 and the one before inside the team ring at r${String(V.SHELL_SEATS[1])}; ${String(V.TAG_CAP)} tags at most in the row on the chest. The armed state (Strength, Memories) reads from the snapshot: the half shell runs on past its link ${String(V.ARMED_LEN)} u down the weapon side, board B's braced rim. A state, not a payoff.`,
      "Weapon of Renewal is board C's guard: the steal-backs' plain bar across the blade at the hand and the one-link cuff of a one-use spell, with a tag of its own, the return. Empowerment is board A's aura spirit, three stakes, with a mark of its own, the raised chevrons. Nothing is drawn on the allies it strengthens.",
    ],
  });
}

// ---- the ten enchantments ------------------------------------------------------------------

/**
 * An enchantment's four beats: the forming, the settle on her own hit, the
 * work or the payoff, the shed.
 * @param {GiftTag} kind @param {number} seed
 * @param {(rnd: Rnd) => { actors: Actor[], ground?: string, mid?: string, air?: string }} work
 * @param {{ endWorn?: GiftTag[], endAir?: string, castAir?: string, others?: Actor[] }} [o]
 */
const enchBeats = (kind, seed, work, o = {}) => {
  const rnd = prng(seed);
  const fam = famOf(kind);
  const others = o.others ?? [];
  const cast = scene({
    actors: [me({ cast: 0.6, over: V.shellForm(fam, ME, FOE, 0.55, rnd) }), ...others],
    air: o.castAir ?? note("the cast: the shell forming, ash up the sides onto the shoulders"),
  });
  const land = scene({
    actors: [me({ enchanted: true, over: V.shellSettle(fam, kind, ME, FOE, rnd) }), ...others],
    air: note("the land: status-applied on her own hit (marked), the tag lit once"),
  });
  const w = work(rnd);
  const workP = scene(w);
  const end = scene({
    actors: [me({ over: V.shellShed(fam, ME, FOE, 0.5, rnd) }), ...others],
    air: o.endAir ?? note("the end: the band crumbles and falls, board B's 500 ms onBody end"),
  });
  return [cast, land, workP, end];
};

{
  // 1 Boon of Creation
  rows.push({
    name: "Boon of Creation: self enchantment, 51 s; each creature she makes, a heal and Energy to her",
    beats: enchBeats("boon", 101, (rnd) => ({
      actors: [me({ enchanted: true, health: 0.9, over: shellsOn(["boon"], { lit: "boon" }) })],
      mid:
        madeSpirit(SP) +
        V.mend(ME, 0.75, rnd) +
        V.gather(ME, dir(ME, FOE), 0.85, rnd) +
        float([ME[0] - 26, ME[1] - 40], "+41", HEAL) +
        float([ME[0] + 34, ME[1] - 40], "+5", ENERGY),
      air: note(
        "its own message: the climb on her healed hit, the gather on energy; the spirit is scenery",
      ),
    })),
    captions: [
      "The cast: 10 Energy, 2 s, 45 s recharge, self. The shell forming: ash rises from the ground up her sides onto the shoulders. The split shell forms, the creation family's: the arc broken at the crown. No hand cast and no chain.",
      'The land: one cause "skill" message, skill-used and status-applied on her. Once the status has an onBody look the status-applied makes a marked hit on the caster (no caster exclusion there), so the land plays at her feet. The split shell shuts; the sprout tag in the row is lit for the one frame.',
      "The payoff, its own message under boon-of-creation from her, no skill-used: board C's mend climb at her healed hit (hitBounds: she is the hit) and board F's gather at her hand on energy (energyOnly, casterBounds). Full Health: no climb. Full Energy: no gather. Both full: no message. The new spirit is never a source: no field names it.",
      "The end, 51 s or removed: the plain 500 ms onBody end, the band crumbling off the shoulders and falling. The 41 and the 5 are the floats'. The trigger fires once per creature made, and skips pets (simulation.ts:2760-2762); a minion counts as much as a spirit, so the look never says spirit.",
    ],
  });
  // 2 Explosive Growth
  rows.push({
    name: "Explosive Growth: self enchantment, 51 s; each creature she makes hurts the foes round it",
    beats: enchBeats("explosive", 102, (rnd) => ({
      actors: [
        me({ enchanted: true, over: shellsOn(["explosive"], { lit: "explosive" }) }),
        foe(FOE, { health: 0.55, over: V.growthShard(FOE, rnd) }),
        foe(FOE2, { health: 0.6, over: V.growthShard(FOE2, rnd) }),
      ],
      mid:
        madeSpirit(SP) + float([FOE[0], FOE[1] - 46], "56") + float([FOE2[0], FOE2[1] - 46], "56"),
      air: note(
        "its own message: board F's shard upright in each foe hit; no ring, no run from the creature",
      ),
    })),
    captions: [
      "The cast: 5 Energy, 2 s, 45 s recharge, self. The same forming, the same split shell: the three creation enchantments share the shell, and the tag (the scatter) and the payoff carry the skill.",
      "The land on her own marked hit, the split shell shut, the scatter lit once. Nothing at any foe yet: the enchantment does nothing until she makes a creature.",
      "The payoff, its own message under explosive-growth from her: damage on each foe within 81 of the new creature, up to five. Board F's shard stands upright in each foe hit, dropped in from straight over the body: no origin, no ring, no run from the creature, whose place the message does not carry (no area). hitBounds for far foes. No foe near: no message.",
      "The end: the shed. The sim deals lightning; the type is not on the wire, so nothing on the board is electric. The 56 and the five-foe cap are the floats' and the sim's. A creature made with no foe near says nothing, and that is true.",
    ],
  });
  // 3 Spirit's Gift
  const ALLY2 = /** @type {Pt} */ ([196, 86]);
  rows.push({
    name: "Spirit's Gift: self enchantment, 60 s; each creature she makes heals and cleanses allies round it",
    beats: enchBeats("gift", 103, (rnd) => ({
      actors: [
        me({ enchanted: true, over: shellsOn(["gift"], { lit: "gift" }) }),
        ally(ALLY, { health: 0.7 }),
        ally(ALLY2, { health: 1 }),
      ],
      mid:
        madeSpirit(SP) +
        V.mend(ALLY, 0.75, rnd) +
        V.cleanseOf(ALLY, 1, 0.5, rnd) +
        V.cleanseOf(ALLY2, 1, 0.5, rnd) +
        float([ALLY[0] + 30, ALLY[1] - 30], "+41", HEAL),
      air: note(
        "its own message: the climb on each healed ally, one cleanse flake on each removed",
      ),
    })),
    captions: [
      "The cast: 10 Energy, 1 s, 45 s recharge, self. The same forming and the split shell; the cross tag names it.",
      "The land on her own marked hit, the cross lit once. As for every creation enchantment, the shell is the only thing worn: there is nothing at the allies until the trigger fires.",
      "The payoff, its own message from her: a heal and one condition off each ally within 81 of the new creature. Board C's mend climb on each healed hit; the counted cleanse, one flake per removed, on each body. The ally at full Health (top right) is only a removal: it makes a hit only with removalHits, then the flake alone. hitBounds: two allies can be 160 apart.",
      "The end: the shed. Spirit's Gift's climb and Recuperation's climb are the same mend, but Recuperation's runs along the ground from a standing spirit's feet; Gift's has no thread, because the message names no source but her. Never sized by the 41.",
    ],
  });
}

{
  // 4 Wielder's Zeal
  rows.push({
    name: "Wielder's Zeal: elite self enchantment, 34 s; each weapon spell she casts at an ally, Energy to her",
    beats: enchBeats(
      "zeal",
      104,
      (rnd) => ({
        actors: [
          me({ enchanted: true, over: shellsOn(["zeal"], { lit: "zeal" }) }),
          ally(ALLY, { over: V.wornWeapon(ALLY, FOE, "vital", rnd) }),
        ],
        ground: V.lay(V.castHand(ME, dir(ME, ALLY)), V.hand(ALLY, FOE), 1, "released", rnd),
        mid: V.gather(ME, dir(ME, ALLY), 0.85, rnd) + float([ME[0] + 30, ME[1] - 42], "+4", ENERGY),
        air: note(
          "two messages: the weapon spell's lay and settle, and Zeal's gather at her hand on energy",
        ),
      }),
      { others: [ally(ALLY)] },
    ),
    captions: [
      "The cast: 5 Energy, 1 s, 10 s recharge, self, elite (the cinematic is out of scope). The same forming; the half shell forms, the weapon riders' family: the arc on the weapon side only, from the crown down to the shoulder, ending in one iron link, board B's weapon-spell link.",
      "The land on her own marked hit, the half shell shut, the twin edges lit once in the row.",
      "The payoff: she lays Vital Weapon on an ally (board B's lay and settle, the weapon spell's own message). Separately, a message under wielders-zeal from her with energy-gain on her only: energy true, no hit, onCaster false, so it plays only with energyOnly, at her hand with casterBounds. Never paired with the weapon spell's cast by time.",
      "The end: the shed. At full Energy the trigger gains nothing and sends nothing: the weapon spell lands and Zeal says nothing, and that is true. The 4.2 is the float's.",
    ],
  });
  // 5 Wielder's Remedy
  rows.push({
    name: "Wielder's Remedy: self enchantment, 26 s; each weapon spell she casts at an ally removes two conditions from it",
    beats: enchBeats(
      "remedy",
      105,
      (rnd) => ({
        actors: [
          me({ enchanted: true, over: shellsOn(["remedy"], { lit: "remedy" }) }),
          ally(ALLY, { over: V.wornWeapon(ALLY, FOE, "guided", rnd) }),
        ],
        ground: V.lay(V.castHand(ME, dir(ME, ALLY)), V.hand(ALLY, FOE), 1, "released", rnd),
        mid: V.cleanseOf(ALLY, 2, 0.5, rnd),
        air: note(
          "its own message: the counted cleanse on the ally the spell was cast on, two flakes for two removed",
        ),
      }),
      { others: [ally(ALLY)] },
    ),
    captions: [
      "The cast: 3 Energy, 1 s, 10 s recharge, self. The forming and the half shell, shared with the other three riders; the open link tag names it.",
      "The land on her own marked hit, the open link lit once.",
      "The payoff: her weapon spell's own message lays the chain; then a message under wielders-remedy from her with status-removed on the ally the spell was cast on (parties skill-target). No hit without removalHits: with it, the counted cleanse, one flake per removed (1 or 2), a count of events. No conditions on the ally: no message.",
      "The end: the shed. The same cleanse as board C2's Weapon of Remedy, told apart by where it lands: on the ally she cast on, beside her chain, against Weapon of Remedy's on a bearer a foe struck, beside the hook cuff. Never sized by the 2.",
    ],
  });
  // 6 Spirit's Strength
  rows.push({
    name: "Spirit's Strength: elite self enchantment, 51 s; +29 attack damage while she is under a weapon spell",
    beats: enchBeats("strength", 106, (rnd) => ({
      actors: [
        me({
          enchanted: true,
          over: V.wornRenewal(ME, FOE, rnd) + shellsOn(["strength"], { armed: true }),
        }),
        foe(FOE, { health: 0.6 }),
      ],
      mid: float([FOE[0], FOE[1] - 46], "41"),
      air: note(
        "armed: a weapon spell in worn; the +29 rides inside the blow's damage and has no look",
      ),
    })),
    captions: [
      "The cast: 5 Energy, 1 s, 20 s recharge, self, elite. The forming and the half shell; the column tag names it.",
      "The land on her own marked hit, the column lit once. Without a weapon spell on her, the half shell sits plain: the bonus is not on, and nothing claims it is.",
      `The armed state: while OnBodyFrame.worn holds any weapon-spell id (here Weapon of Renewal on her own blade), the half shell runs on past its link ${String(V.ARMED_LEN)} u down the weapon side toward the hand and its rim goes iron-lit, board B's braced rule. A state from the snapshot, never a payoff: the +29 is inside the blow's damage, and the float is the only place it shows.`,
      "The end: the shed, armed or not. No payoff event exists: the +29 is cut. The tail measures at game zoom (6 px against the 4 px floor); the iron-lit rim alone would not, and is a close read.",
    ],
  });
  // 7 Renewing Memories
  rows.push({
    name: "Renewing Memories: self enchantment, 17 s; weapon and item spells cost less while she holds an item",
    beats: enchBeats("memories", 107, (rnd) => ({
      actors: [
        me({
          enchanted: true,
          over: V.heldAshes("kaolai", ME, FOE, rnd) + shellsOn(["memories"], { armed: true }),
        }),
      ],
      air: note(
        "armed: an item status in worn (board D's held urn); the discount is a cost and has no look",
      ),
    })),
    captions: [
      "The cast: 5 Energy, 1 s, 20 s recharge, self. The forming and the half shell; the loop tag names it.",
      "The land on her own marked hit, the loop lit once. With nothing held, the half shell sits plain.",
      "The armed state: while worn holds an item status (board D's held urn, Protective Was Kaolai here), the same tail and lit rim as Spirit's Strength's. worn carries every status on the actor (the item status included, unless the wire's status cap drops it), and the frame exists because the shell itself is an onBody status. A held flag or relic is not a status and does not arm it.",
      "The end: the shed. The 29% discount is a cost: no event, cut. The tail says the condition holds, never that a cast was cheaper.",
    ],
  });
}

{
  // 8 Spirit Channeling
  rows.push({
    name: "Spirit Channeling: elite self enchantment, 12 s, +5 Energy pips; Energy on the cast if a spirit is in earshot",
    beats: [
      ...enchBeats("channeling", 108, () => ({
        actors: [me({ enchanted: true, over: shellsOn(["channeling"]) })],
        air: note("no spirit in earshot, or full Energy: no energy-gain in the message, no gather"),
      })).slice(0, 2),
      (() => {
        const rnd = prng(1081);
        return scene({
          actors: [me({ enchanted: true, over: shellsOn(["channeling"], { lit: "channeling" }) })],
          mid:
            madeSpirit(SP) +
            V.gather(ME, dir(ME, FOE), 0.85, rnd) +
            float([ME[0] + 30, ME[1] - 42], "+10", ENERGY),
          air: note(
            "energy in the cast message: board F's gather at her hand; the spirit is scenery",
          ),
        });
      })(),
      (() => {
        return scene({
          actors: [me({ enchanted: true, over: shellsOn(["channeling"]) })],
          mid: madeSpirit(SP),
          air: note(
            "a spirit standing near and no gather: she was full; the client never asks why",
          ),
        });
      })(),
    ],
    captions: [
      "The cast: 5 Energy, 1 s, 30 s recharge, self, elite. The forming; the beaded shell forms, the plain family's: the arc as four separate beads of ash. The funnel tag names it.",
      "The land on her own marked hit, the funnel lit once. The +5 Energy pips are the renderer's Energy pips (energyPips on the wire); the board draws nothing for them.",
      "With a spirit of any team in earshot (350) and Energy to fill, the cast message also carries an energy-gain on her: energy true, and board F's gather closes on her hand with casterBounds, in the same art as the land. The 10.2 is the float's. Which spirit counted is not on the wire: cut.",
      "No gather although a spirit stands near: she was at full Energy, and gainEnergy sends nothing. The look keys on energy, never on a spirit in view: reading OnBodyFrame.minion or any earshot check copies the sim and is banned. The end is the shed, as every row's.",
    ],
  });
  // 9 Sight Beyond Sight and Ghostly Haste
  const rnd = prng(109);
  const sightLand = scene({
    actors: [me({ enchanted: true, over: V.shellSettle("plain", "sight", ME, FOE, rnd) })],
    air: note("Sight Beyond Sight: the beaded shell, the open eye lit once"),
  });
  const refused = scene({
    actors: [me({ enchanted: true, over: shellsOn(["sight"]) }), foe(FOE)],
    mid: V.handCast(FOE, ME, 0.9, rnd),
    air: note("a Blind thrown at her: refused in the sim, nothing sent, nothing drawn"),
  });
  const hasteLand = scene({
    actors: [me({ enchanted: true, over: V.shellSettle("plain", "haste", ME, FOE, rnd) })],
    mid: madeSpirit(SP),
    air: note(
      "Ghostly Haste: the beaded shell, the double chevron lit once; the spirit lights nothing",
    ),
  });
  const both = scene({
    actors: [me({ over: V.shellShed("plain", ME, FOE, 0.5, rnd) })],
    air: note("either's end: the shed"),
  });
  rows.push({
    name: "Sight Beyond Sight (17.6 s, Blind cannot land) and Ghostly Haste (25 s, faster recharge near a spirit): the cast, the shell, the end",
    beats: [sightLand, refused, hasteLand, both],
    captions: [
      "Sight Beyond Sight: 5 Energy, a quarter second, 15 s recharge, self. The forming (as row 8's) and the beaded shell, the open eye tag against the shut eyes of boards A and D. The land on her own marked hit. A Blind she already wore ends with the cast: status-expired on her in the cast message, Blind's own end plays.",
      "A Blind thrown at her while she wears it: \"Immune: it does not land, and there is nothing to say\" (effects.ts:1628-1631). No event, no look: the refusal is cut. The thrower's cast is the thrower's.",
      "Ghostly Haste: 10 Energy, 1 s, 20 s recharge, self. The forming and the beaded shell, the double chevron tag. Its 25% is applied inside the sim when she casts near a spirit (simulation.ts:6445-6449) and sends nothing: the recharge is the skill bar's. No spirit lights, no earshot ring, no minion read.",
      "Either's end: the shed, the plain 500 ms onBody end. Within the plain family the three share the beaded shell, and only Channeling has a payoff; Sight and Haste are told apart by their tags, a close read, and by the effect bar.",
    ],
  });
}

{
  // 10 Weapon of Renewal
  const rnd = prng(110);
  const AL = /** @type {Pt} */ ([126, 100]);
  const cast = scene({
    actors: [me({ cast: 0.6 }), ally(AL, { over: V.weapon(AL, FOE) }), foe(FOE)],
    ground: V.lay(V.castHand(ME, dir(ME, AL)), V.hand(AL, FOE), 0.7, "growing", rnd),
    air: note("the cast: board B's lay toward the ally's weapon hand (WEAPON_LAY)"),
  });
  const land = scene({
    actors: [
      me(),
      ally(AL, { enchanted: false, over: V.settleRenewal(AL, FOE, 1, rnd) }),
      foe(FOE),
    ],
    ground: V.lay(V.castHand(ME, dir(ME, AL)), V.hand(AL, FOE), 1, "released", rnd),
    air: note(
      "the land: board C's bar settles across the blade, the one-link cuff shuts with the return",
    ),
  });
  const pay = scene({
    actors: [
      me(),
      ally(AL, { over: V.wornRenewal(AL, FOE, rnd, { pose: "strike" }) }),
      foe(FOE, { health: 0.5 }),
    ],
    mid:
      V.gather(AL, dir(AL, FOE), 0.85, rnd) +
      float([FOE[0], FOE[1] - 46], "38") +
      float([AL[0] - 26, AL[1] - 40], "+6", ENERGY),
    air: note(
      "the ally's attack skill hits: the rider message, the ally its caster: the gather at the bearer's hand",
    ),
  });
  const end = scene({
    actors: [
      me(),
      ally(AL, { over: V.shedRenewal(AL, FOE, 0.5, rnd, { paid: true }) }),
      foe(FOE, { health: 0.5 }),
    ],
    air: note(
      "the end in the attack's message (spentBy): the cuff springs, the tag falls lit only if the payoff came",
    ),
  });
  rows.push({
    name: "Weapon of Renewal: weapon spell, 17 s on an ally; its next attack-skill hit gives it Energy and ends it",
    beats: [cast, land, pay, end],
    captions: [
      "The cast: 5 Energy, 1 s, 10 s recharge, single ally. Board B's lay: a chain of links from her hand toward the ally's weapon hand, as board C2's WEAPON_LAY. Nothing on the ally yet.",
      "The land: status-applied on the ally (marked). Board C's guard, the steal-backs' plain bar across the blade at the hand and the one-link cuff of a one-use spell, its tag the return, a ring turned round to an arrowhead. Worn 17 s: the bar and the cuff.",
      "The payoff: the ally's attack skill hits. applyRiders pushes a message with the attacker as source (weapon-attack.ts:1048), so its caster is the bearer: energy-gain on the bearer, energy true, no hit. Board F's gather closes on the bearer's hand with energyOnly and casterBounds. Never at the Ritualist. A bearer at full Energy: no message, no gather.",
      "The end: bearerHit's status-expired rides the attack skill's own message, so the end reads spentBy (guard-beats). The cuff springs open and the tag falls. Lit only when the bearer's own payoff message came, which needs a join the developer must make from real fields; otherwise it falls unlit, as board C2's steal-backs end.",
    ],
  });
}

{
  // 11 Empowerment
  const rnd = prng(111);
  const B = /** @type {Pt} */ ([168, 96]);
  const d = dir(ME, B);
  const AL = /** @type {Pt} */ ([200, 168]);
  const cast = scene({
    actors: [me({ cast: 0.6 }), ally(AL, { over: V.heldAshes("tsungrai", AL, ME, rnd) })],
    ground: V.bind(V.handOf(ME, d), ME, d, 0.6, "growing", rnd),
    air: note(
      "the cast: board A's bind, the chain laid to the ground (SPIRIT_BIND, as BINDING_RITUAL)",
    ),
  });
  const arrive = scene({
    actors: [me(), ally(AL, { over: V.heldAshes("tsungrai", AL, ME, rnd) })],
    ground: V.bind(V.handOf(ME, d), ME, d, 1, "released", rnd),
    mid: V.empArrive(B, [-1, 0.3], FRIEND, 0.75, rnd),
    air: note(
      "the arrival: board A's, the figure condensing onto three stakes, the mark lit as it lands",
    ),
  });
  const stand = scene({
    actors: [me(), ally(AL, { health: 0.9, over: V.heldAshes("tsungrai", AL, ME, rnd) })],
    mid: V.empSpirit(B, [-1, 0.3], FRIEND) + spiritBar(B, 1, S),
    air: note(
      "standing 51 s: the aura stance and the raised chevrons; nothing on the ally holding an urn",
    ),
  });
  const wind = scene({
    actors: [me(), ally(AL, { over: V.heldAshes("tsungrai", AL, ME, rnd) })],
    mid: V.empDepart(B, [-1, 0.3], FRIEND, 0.5, rnd),
    air: note("the end: board A's wind, the figure thinning, the chains slack"),
  });
  rows.push({
    name: "Empowerment: binding ritual, a spirit 51 s; allies near it holding an item get +39 Health and +10 Energy",
    beats: [cast, arrive, stand, wind],
    captions: [
      "The cast: 5 Energy, 3 s, 30 s recharge. A bindingRitual(...) call, so type binding-ritual from the helper. Board A's bind: a chain laid from her hand to the ground ahead, link by link, ash off the hand. SPIRIT_BIND, as every binding ritual.",
      "The arrival: board A's, ash gathering inward, the figure condensing from above onto board A's aura stance, three stakes chained to the hem. The spirit's body is keyed by creatureSkillId into SPIRIT_KINDS: the one spirit-keyed look on the board.",
      "Standing: the aura stance and the raised chevrons at the chest, a new mark. Its aura puts empowerment on allies within 850 only while they hold an item, through the aura walk, with no status-applied and no onBody (ownStatusesOf does not walk creature.aura). Nothing is drawn on the ally: the bigger bars are the renderer's.",
      "The end, 51 s or killed: board A's wind, the figure thinning and its ash drifting off, the chains slack, a pile left. Today, absent from SPIRIT_KINDS, it stands as the bare figure with no stance and no mark.",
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
const HEADS = ["the cast", "the land", "the work, the payoff", "the end, or not"];

// ---- the shells, measured at game zoom ------------------------------------------------------

/**
 * The family shapes at 1 px per unit, in px: the gap in each shape's band
 * that tells it from board B's unbroken arc and from the other two, at both
 * seats. A tell under `FLOOR` px does not read in game (boards A to H's
 * lesson): the render fails if a family tell falls under it.
 */
const FLOOR = 4;
const MEASURE = (() => {
  const V1 = spiritGiftVocab(1);
  const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
  /** @type {{ tell: string, px: number }[]} */
  const out = [];
  for (const layer of [0, 1]) {
    const rr = V1.seatR(layer);
    const w = V1.bandW(layer);
    const at = layer === 0 ? "r+3" : `r${String(V1.SHELL_SEATS[1])}`;
    // the split: the crown gap, less the round caps
    out.push({ tell: `split gap at ${at}`, px: 2 * rr * Math.sin(rad(V1.SPLIT_GAP / 2)) - w });
    // the half: the off shoulder bare, measured as the chord of the missing quarter
    out.push({
      tell: `half's bare shoulder at ${at}`,
      px: rr * Math.SQRT2 - w / 2,
    });
    // the beads: the clear gap between two beads
    const step = V1.BEAD_ANGLES[1] - V1.BEAD_ANGLES[0];
    const bead = 2 * (w / 2 + 0.5);
    out.push({ tell: `bead gap at ${at}`, px: 2 * rr * Math.sin(rad(step / 2)) - bead });
  }
  // the two seats: the clear ring between the inner band and the outer
  const sep = V1.seatR(0) - V1.bandW(0) / 2 - (V1.seatR(1) + V1.bandW(1) / 2);
  out.push({ tell: "between the two seats", px: sep });
  out.push({ tell: "armed tail", px: V1.ARMED_LEN });
  const short = out.filter((m) => m.px < FLOOR);
  if (short.length > 0)
    throw new Error(
      `family tells under ${String(FLOOR)} px: ${short.map((m) => `${m.tell} ${f(m.px)}`).join(", ")}`,
    );
  const worst = out.reduce((a, b) => (b.px < a.px ? b : a));
  // the tags and the marks, the close reads: their glyphs differ by single
  // strokes of about a unit, so at 1 px/u two tags are 1 to 2 px apart
  return { out, worst };
})();
console.log(
  `shells at 1 px/u: ${MEASURE.out.map((m) => `${m.tell} ${f(m.px)} px`).join("; ")}; worst ${MEASURE.worst.tell}`,
);

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's marks over a body against the bar line (r+8), in units, positive
 * under the bar, over the eight facings: the shells' tops at both seats,
 * armed or not, the beads, the forming's highest flake, the counted cleanse,
 * Explosive Growth's upright shard, the Renewal cuff's tag. A crossing fails
 * the render. Board C's own cleanse and mend and board F's gather are
 * measured too, as they are, and reported, not failed: they are their
 * boards'.
 */
const R8 = (() => {
  const V1 = spiritGiftVocab(1);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  const top = (/** @type {number} */ layer, /** @type {number} */ extra) =>
    -1 - (V1.seatR(layer) + extra);
  for (const layer of [0, 1]) {
    const w = V1.bandW(layer);
    out.push({ mark: `shell top ${String(layer)}`, deg: 0, margin: top(layer, w / 2 + 0.4) - bar });
    out.push({
      mark: `armed top ${String(layer)}`,
      deg: 0,
      margin: top(layer, (w + 1.4) / 2) - bar,
    });
    const s65 = Math.sin((65 * Math.PI) / 180);
    out.push({
      mark: `bead top ${String(layer)}`,
      deg: 0,
      margin: -1 - V1.seatR(layer) * s65 - (w / 2 + 1) - bar,
    });
  }
  out.push({ mark: "forming flake", deg: 0, margin: top(0, 1.5) - bar });
  out.push({ mark: "counted cleanse", deg: 0, margin: -13 - 2 - bar });
  out.push({
    mark: "growth shard",
    deg: 0,
    margin: V1.SHARD_DROP - BODY * 0.45 - V1.SHARD_LEN - 1.4 - bar,
  });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const t = /** @type {Pt} */ ([Math.cos(ang) * 60, Math.sin(ang) * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const h = V1.hand([0, 0], t);
    const d = dir([0, 0], h);
    const raw = h[1] + d[1] * 7;
    out.push({ mark: "raw renewal tag", deg, margin: raw - 3.6 * 0.85 - bar });
    out.push({
      mark: "renewal tag",
      deg,
      margin: Math.max(raw, -V1.TAG_CEIL) - 3.6 * 0.85 - bar,
    });
  }
  const rawTag = out
    .filter((r) => r.mark === "raw renewal tag")
    .reduce((a, b) => (b.margin < a.margin ? b : a));
  out.splice(0, out.length, ...out.filter((r) => r.mark !== "raw renewal tag"));
  const crossing = out.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  const worst = out.reduce((a, b) => (b.margin < a.margin ? b : a));
  // the earlier boards' calls, as they are
  const theirs = {
    // board C's cleanse: two flakes per shoulder from 16 u up, drifting up
    cleanse: -16 - (4 + 22) * 1.1 * Math.hypot(0.5, 1) - 2 - bar,
    cleanseFirst: -16 - 4 * 0.7 * Math.hypot(0.5, 1) - 3.6 - bar,
    // board C's mend: the core disc at the top of the climb
    mend: -18 - 4.2 - bar,
    // board F's gather: the ring's top flake at the start
    gather: -4 - 20 - 2.2 - bar,
  };
  return { worst, theirs, rawTag };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under; unclamped cuff tag ${f(R8.rawTag.margin)} at ${String(R8.rawTag.deg)} deg; theirs: C's cleanse ${f(R8.theirs.cleanseFirst)} at its first frame, ${f(R8.theirs.cleanse)} spent; C's mend ${f(R8.theirs.mend)}; F's gather ${f(R8.theirs.gather)} at its start`,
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
/** The kit on a floor: two shells and a tag row, a Renewal cuff with its gather, a cleanse, a growth shard, the spirit. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const c = /** @type {Pt} */ ([48, 160]);
  const a1 = /** @type {Pt} */ ([130, 170]);
  const f1 = /** @type {Pt} */ ([214, 170]);
  const sp = /** @type {Pt} */ ([150, 76]);
  return scene({
    actors: [
      {
        x: c[0],
        y: c[1],
        team: FRIEND,
        bar: false,
        enchanted: true,
        over: V.wornShells(c, f1, ["gift", "zeal", "sight"], { lit: "sight" }),
      },
      {
        x: a1[0],
        y: a1[1],
        team: FRIEND,
        bar: false,
        over: V.wornRenewal(a1, f1, rnd, { rimmed }),
      },
      { x: f1[0], y: f1[1], team: FOE_TEAM, bar: false, over: V.growthShard(f1, rnd, { rimmed }) },
    ],
    mid:
      V.empSpirit(sp, [1, 0.3], FRIEND) +
      V.gather(a1, dir(a1, f1), 0.85, rnd, rimmed) +
      V.cleanseOf(c, 2, 0.5, rnd, rimmed),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: the shells' ash-dark band carries them on pale stone, the pale rim lost and not needed; the beads read as dark dots, the split as two dark caps. Iron (the half shell's link, the cuff, the stakes) is darker than any floor. The cleanse's flakes and the gather read by their under-strokes.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. Off the body the ash shares the sand's value, but the shells sit on the body's dark disc and the team ring, so the bands read against the body, not the floor: the one Spirit look the sand cannot take. The cleanse's flakes off the shoulders are carried by their dark centres.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training ground #353926, rimmed: the shells' pale rim keeps their outer edge off the floor; the flakes of the cleanse and the gather take the #5289 rim. The beads keep their pale halo. The spirit's stakes read by their lit faces.",
      TRAIN,
    ],
    [
      kitOn(true),
      "Hall #3a3834, rimmed: the darkest shipped floor. The shells read against the body inside and the pale rim outside; the cuff and the half shell's link by their lit edges; the upright shard by its pale core edge. The renderer's rimmed flag (#5289) carries the rest.",
      HALL,
    ],
  ],
);

// ---- row 13: reads apart I, the shells at game zoom ---------------------------------------------

{
  const rnd = prng(1300);
  const Z = 1;
  const VZ = spiritGiftVocab(Z);
  const fig = (/** @type {Actor} */ o) => figure(o, Z);
  const face = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] + 10]);
  // six seats: B's shell, the three families, a Monk enchantment, a weapon spell
  const grid = /** @type {Pt[]} */ ([
    [46, 62],
    [126, 62],
    [206, 62],
    [46, 146],
    [126, 146],
    [206, 146],
  ]);
  const six =
    fig({
      x: grid[0][0],
      y: grid[0][1],
      team: FRIEND,
      enchanted: true,
      over: VZ.shell(grid[0], 14),
    }) +
    fig({
      x: grid[1][0],
      y: grid[1][1],
      team: FRIEND,
      enchanted: true,
      over: VZ.wornShells(grid[1], face(grid[1]), ["boon"]),
    }) +
    fig({
      x: grid[2][0],
      y: grid[2][1],
      team: FRIEND,
      enchanted: true,
      over: VZ.wornShells(grid[2], face(grid[2]), ["zeal"]),
    }) +
    fig({
      x: grid[3][0],
      y: grid[3][1],
      team: FRIEND,
      enchanted: true,
      over: VZ.wornShells(grid[3], face(grid[3]), ["sight"]),
    }) +
    fig({ x: grid[4][0], y: grid[4][1], team: FRIEND, over: VZ.monkEnchant(grid[4], rnd) }) +
    fig({
      x: grid[5][0],
      y: grid[5][1],
      team: FRIEND,
      over: VZ.wornWeapon(grid[5], face(grid[5]), "vital", rnd),
    }) +
    ctext(46, 100, "B: Unfeeling", 8, C.inkDim) +
    ctext(126, 100, "I: split", 8, C.inkDim) +
    ctext(206, 100, "I: half", 8, C.inkDim) +
    ctext(46, 184, "I: beaded", 8, C.inkDim) +
    ctext(126, 184, "Monk enchantment", 8, C.inkDim) +
    ctext(206, 184, "weapon spell", 8, C.inkDim);
  // the stack: two families, three, B's and one
  const g2 = /** @type {Pt[]} */ ([
    [46, 70],
    [126, 70],
    [206, 70],
    [46, 154],
    [126, 154],
    [206, 154],
  ]);
  /** @type {Array<Array<GiftTag | "unfeeling">>} */
  const combos = [
    ["boon", "explosive", "gift"],
    ["sight", "zeal"],
    ["zeal", "boon"],
    ["boon", "sight"],
    ["boon", "zeal", "sight"],
    ["unfeeling", "channeling"],
  ];
  const labels = [
    "creation x3",
    "beads / half",
    "half / split",
    "split / beads",
    "3 families: 2",
    "B's / beads",
  ];
  let stack = "";
  combos.forEach((cb, i) => {
    const p = g2[i];
    stack += fig({
      x: p[0],
      y: p[1],
      team: FRIEND,
      enchanted: true,
      over: VZ.wornShells(p, face(p), cb),
    });
    stack += ctext(p[0], p[1] + 34, labels[i], 7.5, C.inkDim);
  });
  // a shell against hex seats and a cuff on one body
  const h1 = /** @type {Pt} */ ([70, 110]);
  const h2 = /** @type {Pt} */ ([180, 110]);
  const seats =
    fig({
      x: h1[0],
      y: h1[1],
      team: FRIEND,
      hexed: true,
      enchanted: true,
      over:
        VZ.yoke(h1) +
        VZ.wornGuard(h1, face(h1), "warding", rnd) +
        VZ.wornShells(h1, face(h1), ["sight"]),
    }) +
    fig({
      x: h2[0],
      y: h2[1],
      team: FRIEND,
      hexed: true,
      enchanted: true,
      under: VZ.staked(h2),
      over: VZ.wornShells(h2, face(h2), ["boon"]) + VZ.wornRenewal(h2, face(h2), rnd),
    }) +
    ctext(70, 160, "yoke, guard, beaded", 8, C.inkDim) +
    ctext(180, 160, "chains, Renewal, split", 8, C.inkDim);
  // the measurement
  const lines = MEASURE.out.map((m) => `${m.tell}: ${f(m.px)} px`);
  let meas = text(10, 24, `at 1 px/u, floor ${String(FLOOR)} px:`, 9, "#d8dde3");
  lines.forEach((l, i) => {
    meas += text(14, 40 + i * 13, l, 8.5, C.inkDim);
  });
  meas += text(
    14,
    40 + lines.length * 13 + 6,
    "tags and marks: 1 to 2 px apart, close reads",
    8.5,
    C.inkDim,
  );
  extraRow(rows.length + 1, "Reads apart I: the shells at game zoom, 1 px per unit", [
    [
      six,
      "At 1 px/u, one body each: board B's unbroken arc; the split, two caps with a gap at the crown; the half, one side ending in an iron link; the beaded, four dots. Each reads apart from B's by where the band breaks, from the Monk enchantment (the brass ring and light from above) by sitting on the body as ash, and from a weapon spell by its seat: shoulders, not hand.",
      STUDY,
    ],
    [
      stack,
      "Worn several at once. The three creation enchantments share one split shell and three tags. Two families nest, newest outside at r+3, the one before inside the team ring at r-4, the shapes intact. A third family does not fit: the seat holds two and the oldest family gives way (the effect bar keeps it). Board B's own shell takes a seat like a family.",
      STUDY,
    ],
    [
      seats,
      "A shell against hex seats and a weapon spell, on one body: the yoke's iron bar sits above the shoulders and the shell's ash on them; Binding Chains' stakes round the feet; the guard and Renewal's cuff at the hand. Ash on the shoulders, iron at the hand and on the ground: no two share a seat. The renderer's hex arc and enchantment ring stay.",
      STUDY,
    ],
    [
      meas,
      `Measured from the kit's own numbers at 1 px/u: every family tell is at least ${f(MEASURE.worst.px)} px (${MEASURE.worst.tell}), over the ${String(FLOOR)} px floor boards A to H found, and the script fails the render if one drops under. The tags differ by single strokes, 1 to 2 px: within a family the payoff carries the skill.`,
      STUDY,
    ],
  ]);
}

// ---- row 14: reads apart II, Renewal, the mark, the shards, the climbs --------------------------

{
  const rnd = prng(1400);
  const Z = 1;
  const VZ = spiritGiftVocab(Z);
  const fig = (/** @type {Actor} */ o) => figure(o, Z);
  const face = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] - 20]);
  // Renewal against the one-link guards and B's Ghostly, and two two-link
  const g = /** @type {Pt[]} */ ([
    [40, 62],
    [124, 62],
    [208, 62],
    [40, 150],
    [124, 150],
    [208, 150],
  ]);
  const kinds = /** @type {const} */ ([
    "renewal",
    "remedy",
    "vengeful",
    "xinrae",
    "ghostly",
    "warding",
  ]);
  const names = ["I: Renewal", "C: Remedy", "C: Vengeful", "C: Xinrae", "B: Ghostly", "C: Warding"];
  let cuffs = "";
  kinds.forEach((k, i) => {
    const p = g[i];
    const over =
      k === "renewal"
        ? VZ.wornRenewal(p, face(p), rnd)
        : k === "ghostly"
          ? VZ.wornWeapon(p, face(p), "ghostly", rnd)
          : VZ.wornGuard(p, face(p), k, rnd);
    cuffs += fig({ x: p[0], y: p[1], team: FRIEND, bar: false, over });
    cuffs += ctext(p[0], p[1] + 34, names[i], 8, C.inkDim);
  });
  // Empowerment's mark against the aura spirits' and the two it must not be
  const sg = /** @type {Pt[]} */ ([
    [44, 70],
    [125, 70],
    [206, 70],
    [44, 166],
    [125, 166],
    [206, 166],
  ]);
  const dd = /** @type {Pt} */ ([1, 0.3]);
  const marks =
    VZ.empSpirit(sg[0], dd, FRIEND) +
    VZ.spirit("shelter", sg[1], dd, FRIEND) +
    VZ.mendSpirit("recuperation", sg[2], dd, FRIEND) +
    VZ.spirit("restoration", sg[3], dd, FRIEND) +
    VZ.mendSpirit("life", sg[4], dd, FRIEND) +
    VZ.chanSpirit("agony", sg[5], dd, FRIEND) +
    ctext(44, 98, "I: Empowerment", 8, C.inkDim) +
    ctext(125, 98, "A: Shelter (roof)", 8, C.inkDim) +
    ctext(206, 98, "C: Recuperation", 8, C.inkDim) +
    ctext(44, 194, "A: Restoration", 8, C.inkDim) +
    ctext(125, 194, "C: Life", 8, C.inkDim) +
    ctext(206, 194, "F: Agony", 8, C.inkDim);
  // four ways shards reach foes: Explosive Growth, Clamor, a drop, Chain Lightning
  const q = (/** @type {number} */ ix, /** @type {number} */ iy) =>
    /** @type {Pt} */ ([ix * 125, iy * 104]);
  let shards = "";
  {
    // Explosive Growth: upright shards in two foes, nothing else
    const o = q(0, 0);
    const a = /** @type {Pt} */ ([o[0] + 40, o[1] + 50]);
    const b = /** @type {Pt} */ ([o[0] + 90, o[1] + 70]);
    shards += fig(foe(a, { bar: false, over: VZ.growthShard(a, rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.growthShard(b, rnd) }));
    shards += ctext(o[0] + 62, o[1] + 98, "I: Growth, no origin", 8, C.inkDim);
  }
  {
    const o = q(1, 0);
    const a = /** @type {Pt} */ ([o[0] + 40, o[1] + 56]);
    const b = /** @type {Pt} */ ([o[0] + 96, o[1] + 40]);
    shards += fig(foe(a, { bar: false, over: VZ.shardIn(a, [o[0], o[1] + 80], rnd) }));
    shards += fig(foe(b, { bar: false, over: VZ.shardIn(b, a, rnd) }));
    shards += VZ.spread(a, [b], 0.3, rnd);
    shards += ctext(o[0] + 62, o[1] + 98, "H: Clamor, out of a foe", 8, C.inkDim);
  }
  {
    const o = q(0, 1);
    const hd = /** @type {Pt} */ ([o[0] + 30, o[1] + 60]);
    const a = /** @type {Pt} */ ([o[0] + 96, o[1] + 44]);
    shards += fig({ x: hd[0], y: hd[1], team: FRIEND, bar: false });
    shards += fig(foe(a, { bar: false }));
    shards += VZ.dropRest("glaive", hd, a, 0.8, rnd, { foes: [a] });
    shards += ctext(o[0] + 62, o[1] + 98, "H: a drop, round a holder", 8, C.inkDim);
  }
  {
    const o = q(1, 1);
    const a = /** @type {Pt} */ ([o[0] + 36, o[1] + 56]);
    const b = /** @type {Pt} */ ([o[0] + 96, o[1] + 40]);
    shards += fig(foe(a, { bar: false }));
    shards += fig(foe(b, { bar: false }));
    shards += VZ.airBolt(a, b, rnd);
    shards += ctext(o[0] + 62, o[1] + 98, "Air: Chain Lightning", 8, C.inkDim);
  }
  // the climbs, the cleanse and the gathers
  let climbs = "";
  {
    const o = q(0, 0);
    const c = /** @type {Pt} */ ([o[0] + 34, o[1] + 60]);
    const al = /** @type {Pt} */ ([o[0] + 96, o[1] + 60]);
    climbs += fig({
      x: c[0],
      y: c[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornShells(c, al, ["boon"], { lit: "boon" }),
    });
    climbs += VZ.mend(c, 0.75, rnd);
    climbs += fig({ x: al[0], y: al[1], team: FRIEND, bar: false });
    climbs += VZ.handRun(al, [al[0] + 10, al[1] + 30], 0.7, rnd);
    climbs += ctext(o[0] + 62, o[1] + 98, "Boon's climb / E's hand", 8, C.inkDim);
  }
  {
    const o = q(1, 0);
    const sp = /** @type {Pt} */ ([o[0] + 30, o[1] + 50]);
    const al = /** @type {Pt} */ ([o[0] + 96, o[1] + 64]);
    climbs += VZ.mendSpirit("recuperation", sp, [1, 0.3], FRIEND, {});
    climbs += fig({ x: al[0], y: al[1], team: FRIEND, bar: false });
    climbs += VZ.mendThread(sp, al, 0.9, rnd);
    climbs += ctext(o[0] + 62, o[1] + 98, "C: Recuperation's thread", 8, C.inkDim);
  }
  {
    const o = q(0, 1);
    const a = /** @type {Pt} */ ([o[0] + 34, o[1] + 56]);
    const b = /** @type {Pt} */ ([o[0] + 96, o[1] + 56]);
    climbs += fig({
      x: a[0],
      y: a[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornWeapon(a, [a[0] + 60, a[1] - 20], "guided", rnd),
    });
    climbs += VZ.cleanseOf(a, 2, 0.5, rnd);
    climbs += fig({
      x: b[0],
      y: b[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornGuard(b, [b[0] + 60, b[1] - 20], "remedy", rnd, { open: 0.3 }),
    });
    climbs += VZ.cleanseOf(b, 2, 0.5, rnd);
    climbs += ctext(o[0] + 62, o[1] + 98, "Remedy: I's / C2's", 8, C.inkDim);
  }
  {
    const o = q(1, 1);
    const a = /** @type {Pt} */ ([o[0] + 34, o[1] + 60]);
    const b = /** @type {Pt} */ ([o[0] + 96, o[1] + 60]);
    climbs += fig({
      x: a[0],
      y: a[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornRenewal(a, [a[0] + 60, a[1] - 20], rnd),
    });
    climbs += VZ.gather(a, [1, -0.2], 0.85, rnd);
    climbs += fig({
      x: b[0],
      y: b[1],
      team: FRIEND,
      bar: false,
      over: VZ.wornShells(b, [b[0] + 60, b[1]], ["channeling"]),
    });
    climbs += VZ.gather(b, [1, 0], 0.85, rnd);
    climbs += ctext(o[0] + 62, o[1] + 98, "gathers: bearer / Ritualist", 8, C.inkDim);
  }
  extraRow(
    rows.length + 2,
    "Reads apart II: Renewal's cuff, Empowerment's mark, the shards, the climbs, at 1 px per unit",
    [
      [
        cuffs,
        "Weapon of Renewal against the one-link cuffs, board C's three steal-backs and board B's Ghostly, and a two-link one. One link and the plain bar put it with the steal-backs; the return tag tells it from them, a 5 px glyph and a close read. At game zoom it shares their look, and its payoff, a gather at the bearer's hand where theirs is a run along the ground, carries it.",
        STUDY,
      ],
      [
        marks,
        "Empowerment's raised chevrons against the aura spirits: board A's Shelter (one chevron, the roof, the nearest), board C's Recuperation, Restoration's urn, Life's hourglass on the lidded urn, board F's Agony. The stance says aura at any zoom; the mark is board A's 6 u glyph, the close read: at 1 px/u it is one stroke from the roof, and the name plate carries it.",
        STUDY,
      ],
      [
        shards,
        "Explosive Growth's shards stand upright in the foes and point at nothing: no struck foe (Clamor's spread runs out of one), no fallen urn (a drop, round its holder), no jagged pale bolt hopping foe to foe (Air's Chain Lightning). Grey, straight, single, though the sim says lightning.",
        STUDY,
      ],
      [
        climbs,
        "Boon's climb rises at her feet, no hand fall, against board E's heal poured from the hand. Gift's climb has no thread, against Recuperation's run from a spirit. Wielder's Remedy's cleanse is on the ally she cast on, C2's Weapon of Remedy's on a bearer by its hook cuff. Renewal's gather is on an ally wearing the return, Channeling's on her under the beads.",
        STUDY,
      ],
    ],
  );
}

// ---- row 15: the stack ------------------------------------------------------------------------

{
  const rnd = prng(1500);
  const Z = 1.2;
  const VZ = spiritGiftVocab(Z);
  // 1: Boon, Growth, Gift worn; Empowerment bound; three trigger messages
  const c1 = /** @type {Pt} */ ([44, 150]);
  const sp1 = /** @type {Pt} */ ([110, 80]);
  const fa = /** @type {Pt} */ ([212, 90]);
  const fb = /** @type {Pt} */ ([206, 168]);
  const al1 = /** @type {Pt} */ ([118, 150]);
  const s1 = scene({
    Z,
    actors: [
      {
        x: c1[0],
        y: c1[1],
        team: FRIEND,
        health: 0.9,
        enchanted: true,
        over: VZ.wornShells(c1, fa, ["boon", "explosive", "gift"], { lit: "boon" }),
      },
      { ...foe(fa, { health: 0.5 }), over: VZ.growthShard(fa, rnd) },
      { ...foe(fb, { health: 0.5 }), over: VZ.growthShard(fb, rnd) },
      { ...ally(al1, { health: 0.7 }) },
    ],
    mid:
      VZ.empSpirit(sp1, [1, 0.3], FRIEND) +
      VZ.mend(c1, 0.7, rnd) +
      VZ.gather(c1, dir(c1, fa), 0.85, rnd) +
      VZ.mend(al1, 0.7, rnd) +
      VZ.cleanseOf(al1, 1, 0.5, rnd),
    air: note("three messages in one tick, none drawn from the spirit"),
  });
  // 2: Zeal and Remedy worn; Renewal on a conditioned ally; later the hit
  const c2 = /** @type {Pt} */ ([48, 150]);
  const al2 = /** @type {Pt} */ ([130, 110]);
  const f2 = /** @type {Pt} */ ([210, 150]);
  const s2 = scene({
    Z,
    actors: [
      {
        x: c2[0],
        y: c2[1],
        team: FRIEND,
        enchanted: true,
        over: VZ.wornShells(c2, al2, ["zeal", "remedy"], { lit: "zeal" }),
      },
      { ...ally(al2), over: VZ.wornRenewal(al2, f2, rnd, { pose: "strike" }) },
      foe(f2, { health: 0.5 }),
    ],
    ground: VZ.lay(VZ.castHand(c2, dir(c2, al2)), VZ.hand(al2, f2), 1, "released", rnd),
    mid:
      VZ.gather(c2, dir(c2, al2), 0.85, rnd) +
      VZ.cleanseOf(al2, 2, 0.5, rnd) +
      VZ.gather(al2, dir(al2, f2), 0.6, rnd),
    air: note("the lay, the cuff, Zeal's gather at her, Remedy's cleanse; later the ally's gather"),
  });
  // 3: Strength worn, Renewal on her own blade
  const c3 = /** @type {Pt} */ ([90, 140]);
  const f3 = /** @type {Pt} */ ([190, 130]);
  const s3 = scene({
    Z,
    actors: [
      {
        x: c3[0],
        y: c3[1],
        team: FRIEND,
        enchanted: true,
        over:
          VZ.wornRenewal(c3, f3, rnd, { pose: "strike" }) +
          VZ.wornShells(c3, f3, ["strength"], { armed: true }),
      },
      foe(f3, { health: 0.5 }),
    ],
    mid: float([f3[0], f3[1] - 36], "41"),
    air: note("armed on: worn holds a weapon spell; nothing marks the +29 on the swing"),
  });
  // 4: Channeling with Sight worn while a Blind is thrown
  const c4 = /** @type {Pt} */ ([70, 146]);
  const sp4 = /** @type {Pt} */ ([140, 76]);
  const f4 = /** @type {Pt} */ ([206, 140]);
  const s4 = scene({
    Z,
    actors: [
      {
        x: c4[0],
        y: c4[1],
        team: FRIEND,
        enchanted: true,
        over: VZ.wornShells(c4, f4, ["sight", "channeling"], { lit: "channeling" }),
      },
      foe(f4),
    ],
    mid:
      VZ.spirit("pain", sp4, [1, 0.3], FRIEND) +
      VZ.gather(c4, dir(c4, f4), 0.85, rnd) +
      VZ.handCast(f4, c4, 0.9, rnd),
    air: note("the shell, the gather; the refused Blind draws nothing"),
  });
  extraRow(rows.length + 3, "The stack: the card's four, at 1.2 px per unit", [
    [
      s1,
      "Boon, Growth and Gift worn (one split shell, three tags), Empowerment bound and arrived. A creature made: three separate trigger messages in one tick, each drawn by its own art: the climb and gather at her (Boon), the upright shards in the two foes (Growth), the climb and cleanse on the ally (Gift). None is drawn from the new spirit: no field joins them to it.",
      STUDY,
    ],
    [
      s2,
      "Zeal and Remedy worn (one half shell, two tags). She lays Weapon of Renewal on a conditioned ally: the lay, the cuff settling, Zeal's gather at her hand and Remedy's cleanse on the ally, three messages. Later the ally's attack skill hits: the gather at the ally's hand (the rider, the bearer its caster) and the cuff's lit shed in the attack's message.",
      STUDY,
    ],
    [
      s3,
      "Spirit's Strength worn while Weapon of Renewal lands on her own blade: the armed state turns on (worn now holds a weapon spell), the band running on past its link toward her hand, the rim lit. Her swing's float is bigger by the 29 and nothing else marks it. When the cuff is spent, the armed state turns off with it.",
      STUDY,
    ],
    [
      s4,
      "Spirit Channeling cast with Sight Beyond Sight worn, a spirit in earshot, a Blind thrown at her. The beaded shell holds both tags; the gather at her hand on the cast message's energy; the Blind refused: no event, nothing drawn. The thrower's cast is the thrower's.",
      STUDY,
    ],
  ]);
}

// ---- row 16: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1601);
  const still1 = scene({
    actors: [me({ enchanted: true, over: shellsOn(["boon", "zeal"]) })],
    air: note("a shell: present at once on the land, gone at once on the end"),
  });
  const still2 = scene({
    actors: [
      me({ enchanted: true, over: shellsOn(["gift"], { lit: "gift" }) }),
      ally(ALLY),
      foe(FOE2, { over: V.growthShard(FOE2, rnd) }),
    ],
    mid: V.mend(ALLY, 1, rnd) + V.cleanseOf(ALLY, 1, 1, rnd),
    air: note("a payoff: the climb settled, the flake out, the shard standing"),
  });
  const AL = /** @type {Pt} */ ([126, 100]);
  const still3 = scene({
    actors: [me(), ally(AL, { over: V.wornRenewal(AL, FOE, rnd) }), foe(FOE)],
    ground: V.lay(V.castHand(ME, dir(ME, AL)), V.hand(AL, FOE), 1, "released", rnd),
    mid: V.gather(AL, dir(AL, FOE), 1, rnd),
    air: note("Renewal: the lay laid whole, the cuff shut, the gather closed"),
  });
  const B = /** @type {Pt} */ ([168, 96]);
  const still4 = scene({
    actors: [me()],
    ground: V.bind(V.handOf(ME, dir(ME, B)), ME, dir(ME, B), 1, "released", rnd),
    mid: V.empSpirit(B, [-1, 0.3], FRIEND),
    air: note("Empowerment: the bind laid, the spirit standing, no condensing"),
  });
  extraRow(
    rows.length + 4,
    "Reduced motion: every beat laid at its end state, no forming, no fall, no drift",
    [
      [
        still1,
        "A shell under reduced motion: no forming and no crumble. The shell is on the shoulders the frame the status lands and gone the frame it ends; the tag's one lit frame is kept. The worn look is a still already, so the shells lose nothing.",
        STUDY,
      ],
      [
        still2,
        "A payoff under reduced motion: the climb drawn settled, each cleanse flake at its end, each shard standing, the gather's ring closed on the hand, all in the frame the message arrives. Everything the message said is on the screen.",
        STUDY,
      ],
      [
        still3,
        "Weapon of Renewal under reduced motion: the lay laid whole, the bar and cuff seated with no settle, the gather closed at the bearer's hand on its message, the cuff open at once on the end, the tag lit or not as the payoff said.",
        STUDY,
      ],
      [
        still4,
        "Empowerment under reduced motion: board A's still, the bind laid whole and the spirit standing on its stakes with its mark, no condensing; at the end it is gone at once with its pile.",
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
    "Spawning Power, the gifts: ten shells, Renewal and Empowerment, nothing new invented (Ritualist slice of #5273, board I, #5662)",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, statuses/ritualist.ts, rank 12. Bodies, bars, floats, spirits: the renderer's and boards A to H's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash}, ash dark ${SPIRIT.ashDark} (shell bands, beads, flakes) · ash pale ${SPIRIT.ashPale} (the shells' rim, dark-floor rims) · iron ${SPIRIT.iron}, iron lit ${SPIRIT.ironLit} (the half shell's link, cuffs, stakes, glyphs, armed rim)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on a lit tag, a lit cuff, the climb, the gather's point · no new hue; brass, gold, violet and pale blue-white only in the reads-apart rows`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · seats r+${String(V.SHELL_SEATS[0])} and r${String(V.SHELL_SEATS[1])} · split gap ${String(V.SPLIT_GAP)} deg · half ${String(V.HALF_SPAN)} deg · ${String(V.BEAD_ANGLES.length)} beads · armed tail ${String(V.ARMED_LEN)} u · cap ${String(V.SHELL_CAP)} shells, ${String(V.TAG_CAP)} tags · worst family tell ${f(MEASURE.worst.px)} px · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-gift-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
