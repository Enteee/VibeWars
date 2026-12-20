// Study board for #5514: Communing board B, the weapon spells, the hexes and
// the rest (Ritualist slice of #5273). Eleven skills: Brutal, Ghostly, Guided,
// Sundering and Vital Weapon, Weapon of Quickening, Binding Chains, Dulled
// Weapon, Armor of Unfeeling, Mighty Was Vorizun, Signet of Ghostly Might.
//
// The board chains on board A's kit (`spirit-study-vocab.mjs`) through
// `spirit-weapon-vocab.mjs`, which adds the cuff, the tag, the band, the lay,
// the settle, the shed, the two pins, the shell, the held urn and the collar.
// It sets the WEAPON-SPELL language (a spirit's power laid on an ally's
// weapon: the chain laid to the hand, the ash banding the blade, the cuff shut
// at the hand with its tag, the shed) that Restoration C, Channeling F and
// Spawning I reuse, and the HELD-ASHES language (the lidded urn in the off
// hand) that Restoration D and Channeling H reuse.
//
// Every number is the catalog's at rank 12 (`catalog/ritualist.ts`,
// `statuses/ritualist.ts`), not the wiki's. A family row, eleven rows of four
// beats (the cast, the land, the worn, the work or the end), then the floors,
// the reads-apart panels and the stack with the reduced-motion stills.
//
//   node scripts/assets/5273-spirit-weapons-study.mjs
//
// writes docs/art/5273-spirit-weapons-study.png.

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
import { TAGS, spiritWeaponVocab } from "./spirit-weapon-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./spirit-weapon-vocab.mjs").Tag} Tag */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritWeaponVocab(S);
const { u, BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir, at } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const VIOLET = "#a77bff";
const PINK = "#ff7ad9";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, enchanted?: boolean, down?: boolean, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, rings, bars. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritWeaponVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) {
    s += Wz.ellipse([x + 3 * Z, y + 3 * Z], r * 1.1, r * 0.5, C.shadow, 0.4);
    s += Wz.ellipse([x, y], r * 1.2, r * 0.55, C.body, 1);
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * 1.2 + 1.5 * Z)}" ry="${f(r * 0.55 + 1.5 * Z)}" fill="none" stroke="${o.team}" stroke-width="${f(2 * Z)}"/>`;
  } else s += Wz.player([x, y], o.team);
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
const float = (p, txt, col = "#ff7b72", size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="2" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([42, 158]);
const ALLY = /** @type {Pt} */ ([138, 126]); // the bearer, mid panel, facing the foe
const FOE = /** @type {Pt} */ ([218, 72]);
const FOE2 = /** @type {Pt} */ ([228, 134]); // the nearby or adjacent foe the splash takes
const SPOT = /** @type {Pt} */ ([128, 136]); // where the creature stands
const FRIEND = C.friend;
/** The caster's casting hand, toward `d`. @param {Pt} c @param {Pt} d */
const HAND = (c, d) => V.step(at(c, 0, -4), d, R * 0.8);
const D_ALLY = dir(CASTER, ALLY);
const D_FOE = dir(CASTER, FOE);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster mid-cast toward `to`. @param {number} t */
const caster = (t) => /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: t });
/** The bearer with a weapon spell worn, facing the foe. @param {Tag} kind @param {() => number} rnd @param {Parameters<typeof V.wornWeapon>[4]} [o] @param {Partial<Actor>} [extra] */
const bearer = (kind, rnd, o = {}, extra = {}) =>
  /** @type {Actor} */ ({
    x: ALLY[0],
    y: ALLY[1],
    team: FRIEND,
    over: V.wornWeapon(ALLY, FOE, kind, rnd, o),
    ...extra,
  });

// ---- row 0: the family ---------------------------------------------------------------

{
  const rnd = prng(7);
  const beats = [
    // the lay: the chain from the caster's hand to the ally's hand, ash gathering on the blade
    scene({
      actors: [caster(0.7), { x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.weapon(ALLY, FOE) }],
      air:
        V.lay(HAND(CASTER, D_ALLY), V.hand(ALLY, FOE), 0.7, "growing", rnd) +
        V.ashGather(
          /** @type {Pt} */ ([V.tipOf(ALLY, FOE)[0] - u(6), V.tipOf(ALLY, FOE)[1] + u(14)]),
          6,
          0.4,
          rnd,
          0.8,
        ),
    }),
    // the worn weapon at study zoom, the six tags beside
    (() => {
      let s = scene({
        actors: [bearer("brutal", prng(11))],
      });
      const kinds = /** @type {Tag[]} */ ([
        "brutal",
        "ghostly",
        "guided",
        "sundering",
        "vital",
        "quickening",
      ]);
      kinds.forEach((k, i) => {
        const p = /** @type {Pt} */ ([30 + i * 38, 196]);
        s += V.tag(k, p, 1.6);
        s += ctext(p[0], 214, TAGS[k].mark.replace("the ", ""), 8, C.inkDim);
      });
      s +=
        ctext(ALLY[0], 30, "the cuff at the hand, the band on the blade", 9, C.inkDim) +
        ctext(ALLY[0], 42, "the tag outward", 9, C.inkDim);
      return s;
    })(),
    // the two pins and the shell: a foe staked, a foe's blade pinned, the caster shelled
    scene({
      actors: [
        { x: 60, y: 120, team: C.foe, hexed: true, over: V.staked([60, 120]) },
        {
          x: 150,
          y: 150,
          team: C.foe,
          hexed: true,
          over: V.pinnedBlade([150, 150], [230, 90], rnd),
        },
        { x: 212, y: 70, team: FRIEND, over: V.shell([212, 70], R) },
      ],
    }),
    // the held ashes beside the ground urn
    scene({
      actors: [{ x: 80, y: 130, team: FRIEND, over: V.heldUrn([80, 130], [200, 130], rnd) }],
      mid:
        V.spirit("restoration", /** @type {Pt} */ ([180, 134]), [1, 0], FRIEND) +
        spiritBar([180, 134], 0.9, S),
      air:
        ctext(80, 188, "held: lidded, lifted, on a loop", 9, C.inkDim) +
        ctext(180, 201, "ground: open, green mouth", 9, C.inkDim),
    }),
  ];
  rows.push({
    name: "The family: Spirit binds a power to a living body. The chain is laid to the hand, the ash bands the blade, the cuff shuts, the tag names it",
    beats,
    captions: [
      `the lay: a weapon spell's cast is board A's bind turned on an ally. From the caster's hand the chain is laid through the air to the bearer's weapon hand, a link per sixth of the cast, while ash condenses onto the blade. Released, the chain is taut and the last link flashes; interrupted, the links drop.`,
      `the worn: the cuff, two iron links shut around the weapon hand; the band, ash settled along the blade; the tag, a 5 u iron glyph hanging outward off the cuff. Six tags, one a spell, on board A's mark grammar: the weight, the hollow, the point, the cleft, the full ring, the wheel. The band's shape tells them apart before the tag can.`,
      `the pins and the shell: a hex pins a foe to the ground. Binding Chains stakes the body (board A's three-stake stance on a living foe), Dulled Weapon stakes the blade (one stake ahead, a chain up to the hand, the ash falling off the blade). Armor of Unfeeling is ash settled on the caster's own shoulders. The renderer's hex arc stays.`,
      `the held ashes: Mighty Was Vorizun's urn is board A's at three quarters, lidded, lifted to the off hand on a two-link loop, a thread of ash leaking under the lid. Board A's urn stands open on the ground with its green mouth and is a spirit's stance; the held urn is a Ritualist's item. The first "Was": boards D and H hold theirs the same way.`,
    ],
  });
}

// ---- rows 1 to 11: the eleven ------------------------------------------------------

/**
 * @typedef {{ title: string, cast: (rnd: () => number) => string, castCap: string, land: (rnd: () => number) => string, landCap: string,
 *   worn: (rnd: () => number) => string, wornCap: string, end: (rnd: () => number) => string, endCap: string }} Def
 */

/** A weapon spell's cast panel: the caster laying the chain to the ally, the ash condensing on the blade. @param {number} castS @param {() => number} rnd @param {Tag} kind */
const castPanel = (castS, rnd, kind) => {
  const t = castS >= 2 ? 0.55 : castS >= 1 ? 0.75 : 0.95;
  const tip = V.tipOf(ALLY, FOE);
  return scene({
    actors: [caster(t), { x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.weapon(ALLY, FOE) }],
    air:
      V.lay(HAND(CASTER, D_ALLY), V.hand(ALLY, FOE), t, "growing", rnd) +
      V.ashGather(/** @type {Pt} */ ([tip[0] - u(6), tip[1] + u(14)]), 6, t * 0.5, rnd, 0.8) +
      V.tag(kind, /** @type {Pt} */ ([ALLY[0] + 40, ALLY[1] - 40]), 1, false, 0.25),
  });
};
/** A weapon spell's land panel: the chain taut and flashing, the cuff shutting on the hand. @param {Tag} kind @param {() => number} rnd */
const landPanel = (kind, rnd) =>
  scene({
    actors: [
      caster(1),
      { x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.settle(ALLY, FOE, kind, 0.95, rnd) },
    ],
    air: V.lay(HAND(CASTER, D_ALLY), V.hand(ALLY, FOE), 1, "released", rnd),
  });
/** A weapon spell's worn panel: the bearer standing with it, facing the foe. @param {Tag} kind @param {() => number} rnd @param {Partial<Actor>} [extra] */
const wornPanel = (kind, rnd, extra = {}) =>
  scene({
    actors: [bearer(kind, rnd, {}, extra), { x: FOE[0], y: FOE[1], team: C.foe }],
  });
/** A weapon spell's silent end: the shed. @param {Tag} kind @param {() => number} rnd */
const shedPanel = (kind, rnd) =>
  scene({
    actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.shed(ALLY, FOE, kind, 0.6, rnd) }],
  });

const shedCap = (/** @type {string} */ when) =>
  `the end, ${when}: the sim adds the status to its leaving set and the body's next snapshot lacks it, with no event. The shed plays on the status leaving the frame: the cuff springs open and its links drop, the tag with them, and the band's ash drifts up off the blade over 0.5 s. Nothing lights: an expiry is not a payoff.`;

/** @type {Def[]} */
const defs = [
  {
    title: "Brutal Weapon: +13 attack damage while the bearer wears no enchantment, 34 s",
    cast: (rnd) => castPanel(1, rnd, "brutal"),
    castCap: `the cast: 1 s, 10 energy, 15 s recharge, on an ally (or self). Four of the six links laid, the ash already on the blade's far half. The cast hook plays it at the caster; the ally's hand is the chain's far end, 1.5 u short of it until the land.`,
    land: (rnd) => landPanel("brutal", rnd),
    landCap: `the land: status-applied brutal-weapon on the bearer in the cast's skill message (the impact hook). The chain snaps taut, the last link flashes core, the cuff shuts with the core on its edge for one frame, and the weight tag swings out. The band settles heavy and dark: Brutal's blade carries the most ash of the six.`,
    worn: (rnd) =>
      scene({
        actors: [
          bearer("brutal", rnd, { pose: "strike" }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.6 },
        ],
        air: float(at(FOE, 0, -24), "-41"),
      }),
    wornCap: `the worn and the work: the bearer swings; the float is the renderer's, from the weapon message's amount. The +13 is folded into that amount and nothing on the frame separates it, so the blow shows no extra: the band on the blade is the whole claim.`,
    end: (rnd) =>
      scene({
        actors: [
          bearer("brutal", rnd, { dim: true }, { enchanted: true }),
          { x: FOE[0], y: FOE[1], team: C.foe },
        ],
        air: ctext(ALLY[0], 196, "suppressed: an enchantment on the bearer", 9, C.inkDim),
      }),
    endCap: `suppressed: the sim's suppressedWhileUnder ["enchantment"] mutes the +13 while the bearer wears any enchantment. The band thins to three faint flakes and the cuff dims to half, the tag with it; nothing drops. It keys on an \`enchanted\` boolean on the onBody frame, web-only plumbing beside hexed, from the snapshot's status ids.`,
  },
  {
    title: "Ghostly Weapon: the bearer's next attack cannot be blocked, 17 s",
    cast: (rnd) => castPanel(0.25, rnd, "ghostly"),
    castCap: `the cast: 1/4 s, 3 energy, 1 s recharge, on another ally only (never self). The quickest cast on the board: all six links are in the air at once, the ash barely gathered. The lay compresses, it does not drop links.`,
    land: (rnd) => landPanel("ghostly", rnd),
    landCap: `the land: status-applied ghostly-weapon. One link, not two: the cuff of a one-use spell is a single ring at the hand, and the band is the thinnest and palest of the six, a dusting that reads as a blade about to pass through something. The hollow tag.`,
    worn: (rnd) => wornPanel("ghostly", rnd),
    wornCap: `the worn: the bearer waits with the single link and the pale band. unblockableAttacks: 1 is spent on the next swing, hit or miss, blocked or not. Hover brightens the tag as board A's marks do. Guided Weapon, beside it, carries two links and a reaching band for its whole 8.8 s.`,
    end: (rnd) =>
      scene({
        actors: [
          bearer("ghostly", rnd, { pose: "strike", open: 0.5, lit: true }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.7 },
        ],
        air: float(at(FOE, 0, -24), "-23"),
      }),
    endCap: `spent: the swing that uses it carries status-expired ghostly-weapon in its own weapon message (weapon-attack.ts spendUnblockableAttack), so the onBody frame's endedBySwing is true: the one ring springs open mid-strike with the core on it, the only lit end on the board. Nothing on the wire says a block was beaten: that look is cut.`,
  },
  {
    title: "Guided Weapon: the bearer's attacks cannot be blocked, 8.8 s",
    cast: (rnd) => castPanel(2, rnd, "guided"),
    castCap: `the cast: 2 s, 5 energy, 12 s recharge, on an ally. The slowest weapon spell on the board, three links laid at the half; a 2 s lay reads visibly slower than Brutal's 1 s.`,
    land: (rnd) => landPanel("guided", rnd),
    landCap: `the land: status-applied guided-weapon. Two links, and the band reaches 9 u past the blade's tip as a narrowing ash point: the blade goes through. That reach is Guided's one shape, read at game zoom before the point tag is.`,
    worn: (rnd) =>
      scene({
        actors: [
          bearer("guided", rnd, { pose: "strike" }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.65 },
        ],
        air: float(at(FOE, 0, -24), "-28"),
      }),
    wornCap: `the worn and the work: attacksUnblockable for the whole duration; every swing lands past a block. A blocked attack sends attack-blocked, a landed one a plain weapon message, and neither says a block was there to beat, so a "block beaten" flare is cut. The float is the renderer's.`,
    end: (rnd) => shedPanel("guided", rnd),
    endCap: shedCap("expired at 8.8 s"),
  },
  {
    title:
      "Sundering Weapon: 10% armour penetration, Cracked Armor 17 s on each hit, ends after 3 hits, 8.8 s",
    cast: (rnd) => castPanel(1, rnd, "sundering"),
    castCap: `the cast: 1 s, 5 energy, 10 s recharge, on an ally. Four links laid.`,
    land: (rnd) => landPanel("sundering", rnd),
    landCap: `the land: status-applied sundering-weapon. The band settles split: two ash lengths with a gap at the blade's middle, three flakes shedding from the gap. The cleft tag. No pips for the three hits: the frame counts nothing, and the cuff is the same on the first hit and the third.`,
    worn: (rnd) =>
      scene({
        actors: [
          bearer("sundering", rnd, { pose: "strike" }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.6, over: V.cracked(FOE, rnd) },
        ],
        air:
          float(at(FOE, 0, -24), "-31") +
          V.ashDrift(at(FOE, -8, -6), 4, [-0.8, -0.6], 0.4, rnd, 0.9) +
          V.tag("sundering", at(FOE, -14, -2), 0.9, true),
      }),
    wornCap: `the work: each hit logs its own skill message, skillId ritualist.sundering-weapon, source the bearer, status-applied cracked-armor on the victim: the one weapon spell with a real swing event. The impact hook fires on it: the cleft lights at the victim's rim, ash bursts from the wound. The 10% is never shown.`,
    end: (rnd) =>
      scene({
        actors: [
          bearer("sundering", rnd, { pose: "strike", open: 0.5 }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.5, over: V.cracked(FOE, rnd) },
        ],
        air: float(at(FOE, 0, -24), "-30"),
      }),
    endCap: `the end on the third hit: endsAfterHits puts status-expired sundering-weapon in that swing's weapon message (countHit), so endedBySwing is true and the cuff springs open mid-strike as Ghostly's does, but unlit: the third hit is a limit reached, not a payoff. Expired at 8.8 s before three hits, the plain shed. Misses count nothing.`,
  },
  {
    title: "Vital Weapon: +148 maximum Health, 25 s",
    cast: (rnd) => castPanel(1, rnd, "vital"),
    castCap: `the cast: 1 s, 5 energy, 2 s recharge, on an ally. The cheapest to keep up: 2 s recharge on a 25 s wear. Four links laid.`,
    land: (rnd) => landPanel("vital", rnd),
    landCap: `the land: status-applied vital-weapon. The band gathers at the hand and goes no further than the blade's near half, thick, with the ash-dark core line: the weight is held close to the body it guards. The full ring tag, whole where Disenchantment's is torn.`,
    worn: (rnd) => wornPanel("vital", rnd, { health: 0.62 }),
    wornCap: `the worn: nothing happens. The bearer's maximum Health rises by 148 and the renderer's bar shows the new ratio: the board never writes the 148, and the kit never redraws the bar. The band at the hand is the whole look; hover brightens the ring.`,
    end: (rnd) => shedPanel("vital", rnd),
    endCap: shedCap("expired at 25 s"),
  },
  {
    title: "Weapon of Quickening (elite): spells and binding rituals recharge 33% faster, 21 s",
    cast: (rnd) => castPanel(1, rnd, "quickening"),
    castCap: `the cast: 1 s, 5 energy, 5 s recharge, on an ally. Four links laid. No gold: board A's Wanderlust carried no elite mark and this board holds to it, gold being the nature spirit's. The elite is the status bar's and the skill icon's to say.`,
    land: (rnd) => landPanel("quickening", rnd),
    landCap: `the land: status-applied weapon-of-quickening. The band winds: six flakes alternate sides along a thin ash line, round the blade rather than on it. The wheel tag, a ring with three spokes.`,
    worn: (rnd) => wornPanel("quickening", rnd),
    wornCap: `the worn: nothing on the frame. The bearer's spells and rituals come back a third sooner and only the skill bar's cooldown sweep shows it, which is the renderer's. The wound band is the whole look; it never turns (reduced motion has nothing to still).`,
    end: (rnd) => shedPanel("quickening", rnd),
    endCap: shedCap("expired at 21 s"),
  },
  {
    title:
      "Binding Chains: hex, the target and nearby foes move 90% slower, 24 damage each second they move, 3 s",
    cast: (rnd) =>
      scene({
        actors: [
          caster(0.7),
          { x: FOE[0], y: FOE[1], team: C.foe },
          { x: FOE2[0], y: FOE2[1], team: C.foe },
        ],
        air:
          V.lay(HAND(CASTER, D_FOE), at(FOE, 0, 10), 0.7, "growing", rnd) +
          V.stanceAura(FOE, 0, 0.3),
      }),
    castCap: `the cast: 1 s, 10 energy, 15 s recharge, on a foe; splash: every foe nearby the target takes the hex too. The chain is laid to the target's feet, not a hand: a hex pins to the ground. The stakes show faint where they will drive in.`,
    land: (rnd) =>
      scene({
        actors: [
          caster(1),
          { x: FOE[0], y: FOE[1], team: C.foe, hexed: true, over: V.staked(FOE, 1, 1, true) },
          {
            x: FOE2[0],
            y: FOE2[1],
            team: C.foe,
            hexed: true,
            over: V.staked(FOE2, 0.8, 0.9, true),
          },
        ],
        air: V.lay(HAND(CASTER, D_FOE), at(FOE, 0, 10), 1, "released", rnd),
      }),
    landCap: `the land: one status-applied binding-chains per foe in the cast's skill message (the impact hook on each). Three stakes drive in around each and the chains snap to the hem: board A's aura stance on a living, red-ringed body. The shackle tag lights at the chest for the frame. The renderer's hex arc goes up.`,
    worn: (rnd) =>
      scene({
        actors: [
          {
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            hexed: true,
            health: 0.55,
            over: V.staked(FOE, 1, 1, true) + V.ashDrift(at(FOE, 0, 9), 5, [0, -1], 0.45, rnd, 0.9),
          },
        ],
        air:
          float(at(FOE, 0, -30), "-24") + V.ashDrift(at(FOE, 12, 8), 3, [1, -0.1], 0.3, rnd, 0.55),
      }),
    wornCap: `the bite: each second the foe moves, the pulse logs a skill message, skillId ritualist.binding-chains, source the hexer, a damage event on the foe (the move gate is the sim's). The impact hook fires on it: the chains snap taut and lit, ash bursts at the feet. The float is the renderer's. Still, nothing.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            over: V.stanceAura(FOE, 0, 0.5) + V.crumble(at(FOE, 0, -2), 4, 0.5, rnd),
          },
        ],
      }),
    endCap: `the end, expired at 3 s (or removed by a hex removal, status-removed): the chains go slack, the stakes fade and the tag crumbles to ash over 0.5 s. A short hex: the stakes never stay. Reads apart from Dulled Weapon by the seat: three stakes round the feet against one ahead with a chain up to the blade.`,
  },
  {
    title:
      "Dulled Weapon: hex, the target and adjacent foes deal no criticals and 17 less attack damage, 17 s",
    cast: (rnd) =>
      scene({
        actors: [
          caster(0.75),
          { x: FOE[0], y: FOE[1], team: C.foe, over: V.weapon(FOE, CASTER, "rest", true) },
          { x: FOE2[0], y: FOE2[1], team: C.foe },
        ],
        air: V.lay(HAND(CASTER, D_FOE), V.hand(FOE, CASTER), 0.75, "growing", rnd),
      }),
    castCap: `the cast: 1 s, 15 energy, 20 s recharge, on a foe; splash: adjacent foes too. The dearest hex here. The chain is laid to the foe's weapon hand: the same lay as a weapon spell's, on a red ring, and what follows tells them apart.`,
    land: (rnd) =>
      scene({
        actors: [
          caster(1),
          { x: FOE[0], y: FOE[1], team: C.foe, hexed: true, over: V.pinnedBlade(FOE, CASTER, rnd) },
          {
            x: FOE2[0],
            y: FOE2[1],
            team: C.foe,
            hexed: true,
            over: V.pinnedBlade(FOE2, CASTER, rnd, 0.9),
          },
        ],
        air: V.lay(HAND(CASTER, D_FOE), V.hand(FOE, CASTER), 1, "released", rnd),
      }),
    landCap: `the land: status-applied dulled-weapon on each foe (impact). No cuff and no band: a stake drives in ahead of the feet and a chain runs up to the weapon hand, the blade pinned to the ground, and ash falls off the blade in flakes. The blunt tag hangs at the hand. The blade is the foe's dim steel, never ours.`,
    worn: (rnd) =>
      scene({
        actors: [
          { x: FOE[0], y: FOE[1], team: C.foe, hexed: true, over: V.pinnedBlade(FOE, CASTER, rnd) },
          { x: 120, y: 150, team: FRIEND, health: 0.75 },
        ],
        air: float([120, 150 - 24], "-9"),
      }),
    wornCap: `the worn: the pinned blade sheds for 17 s. Its swings deal 17 less and never crit; both are folded into the weapon message's amount and the crit flag, with nothing that says what was prevented, so the payoff is cut. The float on our ally is the renderer's. The constant shed is the look's whole claim.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            over:
              V.weapon(FOE, CASTER, "rest", true) +
              V.stake(/** @type {Pt} */ ([FOE[0] + 20, FOE[1] + 14]), 1, 0.4) +
              V.crumble(V.hand(FOE, CASTER), 3, 0.6, rnd),
          },
        ],
      }),
    endCap: `the end, expired at 17 s or removed: the chain crumbles to ash from the hand down, the stake fades, the shed stops. Reads apart from a Necromancer hex (violet smoke pooling at the feet) and a Mesmer hex (pink charms at the head): iron and ash, pinned to the ground, no hue.`,
  },
  {
    title:
      "Armor of Unfeeling: self enchantment, 10 less damage taken while casting a binding ritual, 30 s",
    cast: (rnd) =>
      scene({
        actors: [caster(0.7)],
        air:
          V.ashGather(at(CASTER, 0, -4), 8, 0.6, rnd, 0.9) +
          V.ashDrift(HAND(CASTER, [0, -1]), 2, [0.2, -1], 0.3, rnd, 0.7),
      }),
    castCap: `the cast: 1 s, 10 energy, 20 s recharge, self. No chain: there is no one to lay it to. Ash condenses onto the caster's own shoulders from a ring 26 u out, board A's arrival turned on a player.`,
    land: (rnd) =>
      scene({
        actors: [
          {
            x: CASTER[0],
            y: CASTER[1],
            team: FRIEND,
            cast: 1,
            enchanted: true,
            over: V.shell(CASTER, R) + V.ashGather(at(CASTER, 0, -4), 6, 0.95, rnd, 0.6),
          },
        ],
      }),
    landCap: `the land: status-applied armor-of-unfeeling on the caster (impact at the caster; it ends with the cast, so no casterBounds). The ash crust closes over the shoulders: two arcs of ash-dark under ash with the pale rim, the shell tag at the chest. The renderer's enchantment ring goes on under it.`,
    worn: (rnd) =>
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: FRIEND, enchanted: true, over: V.shell(CASTER, R) },
          { x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.weapon(ALLY, FOE) },
        ],
        air: V.ashDrift(at(CASTER, 10, -22), 1, [0.3, -1], 0.3, rnd, 0.6),
      }),
    wornCap: `the worn: the shell, plain. Reads apart from a Monk enchantment, which is the ring and light from above, by sitting ON the body as settled ash, and apart from a weapon spell by its seat: shoulders, not the hand. A single flake leaves the crust every few seconds, nothing more.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: CASTER[0],
            y: CASTER[1],
            team: FRIEND,
            enchanted: true,
            cast: 0.45,
            over: V.shell(CASTER, R, true),
          },
        ],
        air:
          V.bind(HAND(CASTER, D_ALLY), CASTER, D_ALLY, 0.45, "growing", rnd) +
          V.stanceShot(/** @type {Pt} */ ([ALLY[0], ALLY[1] + 10]), D_FOE, 0, 0.3),
      }),
    endCap: `braced: while the bearer casts a binding ritual the crust thickens and its rim goes iron-lit (never core: a state, not a payoff). It keys on the onBody frame's castType === "binding-ritual", a real field, not on a timer or a skill list. The 10 is never shown; a hit taken while braced is the renderer's float as ever.`,
  },
  {
    title: "Mighty Was Vorizun: item spell, +15 armour and +30 maximum Energy while held, 51 s",
    cast: (rnd) =>
      scene({
        actors: [caster(0.5)],
        air:
          V.ashGather(
            /** @type {Pt} */ ([V.offHand(CASTER, ALLY)[0], V.offHand(CASTER, ALLY)[1] + u(8)]),
            8,
            0.5,
            rnd,
            0.9,
          ) + V.heldUrn(CASTER, ALLY, rnd, { a: 0.35 }),
      }),
    castCap: `the cast: 2 s, 5 energy, 30 s recharge, self. The ashes condense into the off hand: the urn forms from gathering ash at hip height, faint at the half, no chain. The caster's weapon stays in the weapon hand throughout; the item is the off hand's.`,
    land: (rnd) =>
      scene({
        actors: [
          {
            x: CASTER[0],
            y: CASTER[1],
            team: FRIEND,
            cast: 1,
            over: V.heldUrn(CASTER, ALLY, rnd) + V.tag("vorizun", at(CASTER, -16, -4), 0.7, true),
          },
        ],
      }),
    landCap: `the land: status-applied mighty-was-vorizun (category item). The urn is whole in the hand, lidded, the loop on the wrist; the lidded-urn tag lights once. The 15 and the 30 are never written: the Energy bar's new ceiling is the renderer's. No status plate exists for an item today (status-icons.ts).`,
    worn: (rnd) =>
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: FRIEND, over: V.heldUrn(CASTER, ALLY, rnd) },
          { x: ALLY[0], y: ALLY[1], team: FRIEND, over: V.weapon(ALLY, FOE) },
        ],
      }),
    wornCap: `the worn: the held urn for up to 51 s, a thread of ash leaking from under the lid. It is the one worn look on the board with a silhouette outside the body's disc, and the item is why: GW1 shows the ashes in the hands. Boards D and H hold every "Was" item this way, their own lids and tags.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: CASTER[0],
            y: CASTER[1],
            team: FRIEND,
            over: V.heldUrn(CASTER, ALLY, rnd, { tip: 0.9, drop: 0.7 }),
          },
        ],
      }),
    endCap: `the drop: status-expired at 51 s, or the urn leaving the snapshot when a second item spell replaces it (one item at a time; a replacement logs only the new status-applied, no status-removed, so this drop is the plain onBody end). The urn tips off the hand and empties on the way down, ash gusting from the mouth. Nothing lights.`,
  },
  {
    title:
      "Signet of Ghostly Might (elite): an allied summoned creature deals +29 attack damage for 10 s, then is destroyed",
    cast: (rnd) =>
      scene({
        actors: [caster(0.7)],
        mid: V.spirit("pain", SPOT, dir(SPOT, FOE), FRIEND) + spiritBar(SPOT, 0.9, S),
        air: V.lay(HAND(CASTER, dir(CASTER, SPOT)), V.hem(SPOT), 0.7, "growing", rnd),
      }),
    castCap: `the cast: 1 s, no energy (a signet), 5 s recharge, on an allied summoned creature: a binding spirit (board A) or a bone minion. The chain is laid from the caster's hand to the creature's hem. No gold for the elite, as Weapon of Quickening.`,
    land: (rnd) =>
      scene({
        actors: [caster(1)],
        mid:
          V.spirit("pain", SPOT, dir(SPOT, FOE), FRIEND, { k: 1.15, lit: false }) +
          V.collar(SPOT, dir(SPOT, FOE), 1, true) +
          spiritBar(SPOT, 0.9, S),
        air: V.lay(HAND(CASTER, dir(CASTER, SPOT)), V.hem(SPOT), 1, "released", rnd),
      }),
    landCap: `the land: status-applied signet-of-ghostly-might on the creature (impact at the creature; nothing drawn at the caster, no casterBounds). The collar shuts round the hem, core-lit, the crown lights, and the ghost stands a sixth taller for 10 s: the one silhouette change here, allowed a creature, never a player.`,
    worn: (rnd) =>
      scene({
        actors: [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.5 }],
        mid:
          V.spirit("pain", SPOT, dir(SPOT, FOE), FRIEND, { k: 1.15 }) +
          V.collar(SPOT, dir(SPOT, FOE)) +
          spiritBar(SPOT, 0.8, S),
        air:
          V.shot(V.handOf(SPOT, dir(SPOT, FOE)), at(FOE, 0, -4), 1) +
          V.land(FOE, SPOT, rnd) +
          float(at(FOE, 0, -24), "-54"),
      }),
    wornCap: `the work: Pain's shot at 25 + 29. The weapon message carries the amount and no skill id, so the float is the renderer's and the shot is board A's; the tall collared ghost is the whole claim. On a minion the collar sits round its base with the crown over it and the bone stands the same sixth taller.`,
    end: (rnd) =>
      scene({
        actors: [],
        mid:
          V.depart("pain", SPOT, dir(SPOT, FOE), FRIEND, 0.6, rnd, { snapped: true }) +
          V.collar(SPOT, dir(SPOT, FOE), 0.6, false, 0.7),
      }),
    endCap: `consumed: at 10 s the sim logs one degeneration message (source the signet's caster) with status-expired signet-of-ghostly-might and creature-destroyed on the creature. The end fires on the pair: the collar springs open as board A's killed wind takes the body. Layered on that departure, never replacing it.`,
  },
];

defs.forEach((d, i) => {
  const rnd = prng(100 + i);
  rows.push({
    name: d.title,
    beats: [d.cast(rnd), d.land(rnd), d.worn(rnd), d.end(rnd)],
    captions: [d.castCap, d.landCap, d.wornCap, d.endCap],
  });
});

// ---- layout ----------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 9; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land", "the worn, the work", "the end, or the other state"];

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

/** The kit on a floor: a worn Brutal, a staked foe, a pinned blade, the held urn, a lay in progress. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const a = /** @type {Pt} */ ([50, 100]);
  const b = /** @type {Pt} */ ([130, 150]);
  const c = /** @type {Pt} */ ([210, 90]);
  const d = /** @type {Pt} */ ([205, 170]);
  return scene({
    actors: [
      { x: a[0], y: a[1], team: FRIEND, over: V.wornWeapon(a, c, "brutal", rnd, { rimmed }) },
      { x: b[0], y: b[1], team: C.foe, hexed: true, over: V.staked(b) },
      { x: c[0], y: c[1], team: C.foe, hexed: true, over: V.pinnedBlade(c, a, rnd, 1, rimmed) },
      { x: d[0], y: d[1], team: FRIEND, over: V.heldUrn(d, c, rnd, { rimmed }) },
    ],
    air: V.lay(HAND(d, dir(d, a)), V.hand(a, c), 0.6, "growing", rnd, rimmed),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      `Heavenly ground #e8dfc8: the ash is darker than the floor and the band reads as dust on steel; the iron cuff and stakes are the family's best mark on pale stone. The held urn's lid reads by its lit edge.`,
      HEAVENLY,
    ],
    [
      kitOn(false),
      `Wet sand #878472: the risk. The band shares the sand's value, so the ash-dark core line under Brutal's band and the iron cuff carry it, and the tag sits on the body's disc, not on the sand. Dulled's falling flakes rely on their dark corner.`,
      WET_SAND,
    ],
    [
      kitOn(true),
      `Training Ground grass #353926: every flake takes the pale rim, the band's pale stroke included. The cuff reads by its lit edge; the chain of the lay by its lit links. The staked foe's three stakes read by their lit face as on board A.`,
      TRAIN,
    ],
    [
      kitOn(true),
      `The hall #3a3834: rimmed ash against near-black reads from across the arena; the band is a bright dusting on the blade. The held urn nearly goes as the ground urn did: its lit lid edge and the pale thread of ash carry it. Nothing on the board needs a new tone for a dark floor.`,
      HALL,
    ],
  ],
);

// ---- row 13: reads apart -----------------------------------------------------------------

{
  const Z = 1;
  const Vz = spiritWeaponVocab(Z);
  // the six weapon spells at game zoom, two rows of three
  let six = "";
  const kinds = /** @type {Tag[]} */ ([
    "brutal",
    "ghostly",
    "guided",
    "sundering",
    "vital",
    "quickening",
  ]);
  kinds.forEach((k, i) => {
    const p = /** @type {Pt} */ ([48 + (i % 3) * 78, 70 + Math.floor(i / 3) * 90]);
    const t = /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
    six += figure(
      { x: p[0], y: p[1], team: FRIEND, over: Vz.wornWeapon(p, t, k, prng(300 + i)) },
      Z,
    );
    six += ctext(p[0], p[1] + 36, TAGS[k].mark, 9, C.inkDim);
  });
  // the hexes beside a Necromancer's and a Mesmer's
  let hexes = "";
  {
    const p1 = /** @type {Pt} */ ([42, 110]),
      p2 = /** @type {Pt} */ ([108, 110]),
      p3 = /** @type {Pt} */ ([174, 110]),
      p4 = /** @type {Pt} */ ([228, 110]);
    const rnd = prng(41);
    hexes += figure({ x: p1[0], y: p1[1], team: C.foe, hexed: true, over: V.staked(p1) }, S);
    hexes += figure(
      {
        x: p2[0],
        y: p2[1],
        team: C.foe,
        hexed: true,
        over: V.pinnedBlade(p2, [p2[0] + 60, p2[1] - 40], rnd),
      },
      S,
    );
    // a Necromancer hex as the Dark boards draw it: violet smoke pooling at the feet
    let smoke = "";
    for (let i = 0; i < 5; i++)
      smoke += V.ellipse(
        at(p3, (rnd() - 0.5) * 16, 10 + rnd() * 4),
        u(5 + rnd() * 3),
        u(2),
        SPIRIT.smoke,
        0.6,
      );
    hexes += figure({ x: p3[0], y: p3[1], team: C.foe, hexed: true, under: smoke }, S);
    // a Mesmer hex as the Arcane boards draw it: pink charms at the head
    let charms = "";
    for (let i = 0; i < 3; i++)
      charms += line(
        [at(p4, -8 + i * 8, -26), at(p4, -5 + i * 8, -32), at(p4, -2 + i * 8, -26)],
        PINK,
        1.6,
        0.9,
      );
    hexes += figure({ x: p4[0], y: p4[1], team: C.foe, hexed: true, over: charms }, S);
    hexes +=
      ctext(p1[0], 158, "Binding Chains", 9, C.inkDim) +
      ctext(p2[0], 171, "Dulled Weapon", 9, C.inkDim) +
      ctext(p3[0], 158, "a Dark hex", 9, C.inkDim) +
      ctext(p4[0], 171, "an Arcane hex", 9, C.inkDim);
  }
  // the seats: a weapon spell, a Monk enchantment, the shell, a stance
  let seats = "";
  {
    const rnd = prng(42);
    const p1 = /** @type {Pt} */ ([42, 110]),
      p2 = /** @type {Pt} */ ([108, 110]),
      p3 = /** @type {Pt} */ ([174, 110]),
      p4 = /** @type {Pt} */ ([228, 110]);
    seats += figure(
      {
        x: p1[0],
        y: p1[1],
        team: FRIEND,
        over: V.wornWeapon(p1, [p1[0] + 60, p1[1] - 40], "vital", rnd),
      },
      S,
    );
    seats += figure(
      {
        x: p2[0],
        y: p2[1],
        team: FRIEND,
        enchanted: true,
        over: V.weapon(p2, [p2[0] + 60, p2[1] - 40]),
      },
      S,
    );
    seats += figure(
      {
        x: p3[0],
        y: p3[1],
        team: FRIEND,
        enchanted: true,
        over: V.shell(p3, R) + V.weapon(p3, [p3[0] + 60, p3[1] - 40]),
      },
      S,
    );
    seats += figure(
      {
        x: p4[0],
        y: p4[1],
        team: FRIEND,
        under: V.stanceRing(p4),
        over: V.weapon(p4, [p4[0] + 60, p4[1] - 40]),
      },
      S,
    );
    seats +=
      ctext(p1[0], 158, "weapon spell", 9, C.inkDim) +
      ctext(p2[0], 171, "Monk enchantment", 9, C.inkDim) +
      ctext(p3[0], 158, "Armor of Unfeeling", 9, C.inkDim) +
      ctext(p4[0], 171, "a stance", 9, C.inkDim);
  }
  // the held urn beside the ground urn, and a bearer wearing a weapon spell beside a spirit wearing the collar
  let urns = "";
  {
    const rnd = prng(43);
    urns += scene({
      actors: [{ x: 50, y: 120, team: FRIEND, over: V.heldUrn([50, 120], [130, 120], rnd) }],
      mid:
        V.spirit("restoration", /** @type {Pt} */ ([125, 126]), [1, 0], FRIEND) +
        V.spirit("pain", /** @type {Pt} */ ([205, 120]), [1, 0], FRIEND, { k: 1.15 }) +
        V.collar(/** @type {Pt} */ ([205, 120]), [1, 0]),
      air:
        ctext(50, 180, "the held urn", 9, C.inkDim) +
        ctext(125, 180, "Restoration's urn", 9, C.inkDim) +
        ctext(205, 180, "the collar", 9, C.inkDim),
    });
  }
  extraRow(
    rows.length + 1,
    "Reads apart: the six at game zoom; the two pins beside a Dark and an Arcane hex; the four seats; the two urns and the collar",
    [
      [
        six,
        `the six at 1 px per unit, the shipped body. The band separates them before the tag can: heavy and dark (Brutal), a pale dusting on one link (Ghostly), reaching past the tip (Guided), split in the middle (Sundering), gathered at the hand (Vital), wound round the blade (Quickening). The 5 u tags separate them on hover.`,
        STUDY,
      ],
      [
        hexes,
        `the two Spirit hexes pin to the ground in iron: three stakes round the feet, or one stake ahead with the blade chained down. The Dark hex pools violet smoke at the feet, the Arcane hex puts pink charms at the head; Spirit has no hue and nothing above the head but the renderer's arc. Chains against Dulled: feet against blade.`,
        STUDY,
      ],
      [
        seats,
        `the seats. A weapon spell sits on the weapon: cuff, band, tag. A Monk enchantment is the renderer's brass ring and the Holy boards' light from above. Armor of Unfeeling wears the ring too and adds ash ON the shoulders. A stance is the renderer's pale ring at the feet and Steel's footwork. A shout is the Paragon's and goes above the head.`,
        STUDY,
      ],
      [
        urns,
        `the urns: held is lidded, lifted and looped to the wrist, leaking a thread; the ground urn is open, green-mouthed and stood on by Restoration. The collar: a creature under the signet wears two links at the hem and the crown at the chest and stands a sixth taller, against the bare shooter of board A.`,
        STUDY,
      ],
    ],
  );
}

// ---- row 14: the stack and the reduced-motion stills -----------------------------------

{
  const rnd = prng(500);
  const replace = scene({
    actors: [
      caster(1),
      {
        x: ALLY[0],
        y: ALLY[1],
        team: FRIEND,
        over: V.shed(ALLY, FOE, "brutal", 0.7, rnd) + V.settle(ALLY, FOE, "vital", 0.9, rnd),
      },
    ],
    air: V.lay(HAND(CASTER, D_ALLY), V.hand(ALLY, FOE), 1, "released", rnd),
  });
  const layered = scene({
    actors: [
      {
        x: ALLY[0],
        y: ALLY[1],
        team: FRIEND,
        enchanted: true,
        hexed: true,
        health: 0.7,
        over: V.staked(ALLY, 1, 0.9) + V.wornWeapon(ALLY, FOE, "guided", rnd),
      },
      { x: FOE[0], y: FOE[1], team: C.foe },
    ],
  });
  const stillLand = scene({
    actors: [caster(1), bearer("sundering", rnd, { lit: true })],
    air: V.lay(HAND(CASTER, D_ALLY), V.hand(ALLY, FOE), 1, "released", prng(501)).replace(
      /<ellipse[^>]*opacity="0\.[0-9]+"\/>/g,
      "",
    ),
  });
  const stillEnd = scene({
    actors: [
      bearer("vital", rnd, { a: 0.5 }),
      { x: CASTER[0], y: CASTER[1], team: FRIEND, over: V.heldUrn(CASTER, ALLY, rnd, { a: 0.5 }) },
    ],
  });
  extraRow(
    rows.length + 2,
    "The stack: one weapon spell a body, the layers, and the reduced-motion stills",
    [
      [
        replace,
        `one weapon spell a body: weapon-spell is an exclusive category (status.ts) and a replacement logs no status-removed: one status-applied vital-weapon, and brutal-weapon simply leaves the snapshot, its onBody end the plain shed. Brutal's cuff sheds as Vital's settles on the same hand. Items the same: a second "Was" drops the first.`,
        STUDY,
      ],
      [
        layered,
        `the layers: an ally wearing Guided Weapon, a Monk enchantment and the enemy Ritualist's Binding Chains. Each sits at its own seat (hand, ring, feet) and none redraws the body: the cuff rides the hand, the ring is the renderer's, the stakes are round the feet, the hex arc is up. Nothing joins them.`,
        STUDY,
      ],
      [
        stillLand,
        `reduced motion, the land: a still. The cast releases to the taut chain and the cuff shut with the tag lit for one frame; no gathering ash and no flash disc. The band is simply on the blade. The wind-up and strike of a swing are the renderer's, already stilled under reduced motion.`,
        STUDY,
      ],
      [
        stillEnd,
        `reduced motion, the end: the worn art at half alpha for the shed's 0.5 s, then gone; no springing links and no drifting ash. The held urn fades in the hand the same way, never tipping. Binding Chains and Dulled Weapon: stakes and chains at half alpha, no crumble.`,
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
    "#5273 Ritualist slice, Communing board B: weapon spells, hexes, the rest. Chain to the hand, ash on the blade, cuff and tag",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart six at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, weapon pose, rings, bars, floats, hex arc are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (band, flakes) · ash dark ${SPIRIT.ashDark} (Brutal's band, shell) · ash pale ${SPIRIT.ashPale} (dark-floor rim, Ghostly's dusting) · iron ${SPIRIT.iron} (cuff, chain, stake, lid, tag) · iron lit ${SPIRIT.ironLit} (edges, braced rim)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, core on a land or spent cuff · no gold on the elites · not in the kit: violet ${SPIRIT.smoke} (Dark), pink ${PINK} (Arcane), brass (enchantment ring), team blue, red`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · cuff links 3.4 by 2.2 u, two (Ghostly one) · tag 5 u, 7 u off the hand · band hand to tip 17 u, Guided +9 · lay links 3 u, six a cast · held urn 3/4 of the ground's · collar at hem, ghost 1.15 · shed 0.5 s`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-weapons-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
