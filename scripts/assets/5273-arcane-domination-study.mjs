// Arcane (Mesmer Domination Magic) strikes and shatters: the signature
// study for the first Mesmer slice of #5273, and the Arcane family board.
//
// Row 0 is the family language. Rows 1 to 13 are the Domination strikes
// (direct damage, energy loss and interrupt-with-damage) and the four
// shatters (an enchantment or hex removed and turned to damage), each in
// four beats: the cast, the instant (no Mesmer spell travels), the impact and
// the end beat. Row 14 puts the kit on the three palest shipped floors
// without and with the plum edge, because lilac glass on pale stone is this
// family's risk. Row 15 puts it on the two darkest floors, with an overlap
// and a 4v4 at game zoom. Row 16 proves Arcane apart from the #3191 hex
// halo, the Dark family's smoke, Water's ice shards and Air's fork.
//
//   node scripts/assets/5273-arcane-domination-study.mjs
//
// writes docs/art/5273-arcane-domination-study.png. The Arcane shapes are in
// arcane-study-vocab.mjs so the later Arcane boards draw the same glass.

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
import { arcaneVocab } from "./arcane-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

const S = 1.4;
const PW = 250;
const PH = 220;

const {
  u,
  BODY,
  ARCANE,
  TRAIN,
  HALL,
  SNOW,
  WET_SAND,
  HEAVENLY,
  hand,
  head,
  chest,
  feet,
  sheet,
  pane,
  shards,
  sparkle,
  spark,
  dust,
  glyphRing,
  handRing,
  seal,
  thread,
  motes,
  burn,
  sag,
  echo,
  shoutPanes,
  casting,
  snap,
  enchRing,
  hexHalo,
  spirit,
  eliteSigil,
  darkSmoke,
  iceShards,
  airFork,
  scene,
} = arcaneVocab(S);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([62, 138]);
const TARGET = /** @type {Pt} */ ([172, 105]);
const ADJ = /** @type {Pt} */ ([214, 150]);
const ADJ2 = /** @type {Pt} */ ([150, 170]);
const FAR = /** @type {Pt} */ ([224, 82]); // nearby, not adjacent
const ALLY = /** @type {Pt} */ ([120, 150]); // an ally beside the caster, for the ally shatters
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** @type {Row[]} */
const rows = [];

/** The standard strike at a head: a whole pane, then the shatter. @param {Pt} t @param {number} [w] @param {Rnd} [rnd] */
const paneAt = (t, w = 20, rnd = prng(7)) => pane(head(t), w, w * 1.15, 1, 1, 0.22, rnd);
/** The standard shatter at a head. @param {Pt} t @param {number} [r] @param {number} [n] @param {Rnd} [rnd] @param {number} [k] @param {number} [a] */
const shatterAt = (t, r = 20, n = 9, rnd = prng(8), k = 1, a = 1) =>
  shards(head(t), r, n, rnd, k, a);
/** The end beat at a head: the last shards low and fading, dust at the feet. @param {Pt} t @param {Rnd} rnd @param {number} [r] */
const settle = (t, rnd, r = 16) =>
  shards(head(t), r, 5, rnd, 1.6, 0.5) + dust(feet(t), r * 0.7, rnd, 0.9);

// 0 Family language ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET;
  const hd = head(t);
  // the pane big, on an empty spot, so its frames show: plum, pink, violet, and the see-through lilac
  const demo = /** @type {Pt} */ ([205, 168]);
  const steps = pane(demo, 28, 32, 1, 1, 0.22) + sparkle([demo[0] + u(22), demo[1] - u(14)], 2.6);
  rows.push({
    name: "Arcane: the family language",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        air: handRing(c, t, prng(1)) + glyphRing(hd, 14) + paneAt(t) + steps,
      }),
      scene({
        casterAt: c,
        foes: [t],
        air:
          thread(hand(c, t), hd) +
          shatterAt(t, 18, 11, prng(2)) +
          spark([hd[0] + u(2), hd[1] - u(2)], 3),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air:
          motes(hd, 8, prng(3)) +
          burn([hd[0] + u(16), hd[1]], 4, prng(4), 0.9) +
          echo(t, [ADJ], 0.9),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air: hexHalo(ADJ) + glyphRing(hd, 14) + seal(c) + dust(feet(t), 11, prng(5)),
      }),
    ],
    captions: [
      "The pane: plum edge, pink prism step, violet, lilac glass, a highlight. The hand ring is the cast; the glyph ring marks the mind targeted.",
      "The instant: a straight thread of thought from hand to head, then the pane shatters into glass shards with pink glints. No projectile, no travel.",
      "Energy is motes: glass squares leaving the head, burning into pink sparks. Damage that spreads is a mirrored echo: rings ripple to the neighbour's ghost.",
      "Apart from the #3191 hex halo (broken hexagon, left foe): the glyph ring is whole and round the head. A signet casts from a chest seal, not the hand.",
    ],
  });
}

// 1 Power Spike ------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Power Spike: interrupt + 30..120 damage",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        air: handRing(c, t, prng(11)) + casting(t, c) + glyphRing(hd, 14, 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        air: casting(t, c) + thread(hand(c, t), hd) + paneAt(t, 24, prng(12)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        air: snap(t, c) + shatterAt(t, 26, 12, prng(13)) + spark(hd, 4),
      }),
      scene({ casterAt: c, foes: [t], air: snap(t, c, 0.5) + settle(t, prng(14), 26) }),
    ],
    captions: [
      "Cast: the hand ring; the foe is mid-cast (warm glow and arc at their hand). A faint glyph ring starts round their head.",
      "Instant: the thread from hand to head, and a big pane forms round the head, 18 u. The foe is still casting.",
      "Impact: the snap, two pink hairlines through the cast glow, which goes grey, and the pane bursts: twelve shards and a pink spike at the head.",
      "End: shards fall and fade, dust at the feet; the grey snap lingers half a beat so the interrupt is read after the burst.",
    ],
  });
}

// 2 Energy Burn ------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Energy Burn: lose 1..10 Energy, 9 damage each",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        air: handRing(c, t, prng(21)) + glyphRing(hd, 14, 0.7, 0.9),
      }),
      scene({ casterAt: c, foes: [t], air: glyphRing(hd, 14) + motes(hd, 10, prng(22), 1) }),
      scene({
        casterAt: c,
        foes: [t],
        air:
          glyphRing(hd, 14, 1, 0.6) +
          burn(hd, 10, prng(23)) +
          pane(hd, 16, 18, 1.3, 0.9, 0.22, prng(24)),
      }),
      scene({
        casterAt: c,
        foes: [t],
        air:
          burn([hd[0], hd[1] - u(6)], 4, prng(25), 0.5) + shatterAt(t, 12, 6, prng(26), 1.3, 0.7),
      }),
    ],
    captions: [
      "Cast: the hand ring; the glyph ring forms round the foe's head.",
      "Instant: ten motes leave the head in a column, one per point of Energy; the ring holds.",
      "Impact: every mote burns at once into a pink spark, a column of sparks above the head, and a small pane cracks round the head.",
      "End: the top sparks fade, the cracked pane drops a few shards. No dust: this one barely touches the ground.",
    ],
  });
}

// 3 Energy Surge (elite) -----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  const near = [ADJ, FAR];
  rows.push({
    name: "Energy Surge: lose 1..10 Energy, 7 damage each, 75% to nearby foes",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        foes: [t, ...near],
        ground: eliteSigil(c),
        air:
          handRing(c, t, prng(31)) +
          glyphRing(hd, 14, 0.7) +
          near.map((n) => glyphRing(head(n), 12, 0.5, 0.45)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        ground: eliteSigil(c),
        air: glyphRing(hd, 14) + motes(hd, 10, prng(32)),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        ground: eliteSigil(c),
        air:
          burn(hd, 10, prng(33)) +
          echo(t, near, 1) +
          near.map((n) => burn(head(n), 5, prng(34), 0.8)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        ground: eliteSigil(c),
        air:
          echo(t, near, 1.3, 0.5) +
          shatterAt(t, 12, 6, prng(35), 1.3, 0.7) +
          near.map((n) => shards(head(n), 8, 4, prng(36), 1.3, 0.6)).join(""),
      }),
    ],
    captions: [
      "Cast: the elite's #5274 sigil under the caster; the hand ring; glyph rings start round the target's head and, fainter, round the nearby foes'.",
      "Instant: the motes leave the target's head, as Energy Burn.",
      "Impact: the burn column at the target, and the echo: rings ripple from them to the nearby foes, whose heads sprout half a column of sparks each.",
      "End: the echo rings fade wide; shards drop at every struck head. The sigil on the ground is gold and round: nothing Arcane is ever down there.",
    ],
  });
}

// 4 Cry of Frustration -------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  const area = [ADJ, ADJ2, FAR];
  rows.push({
    name: "Cry of Frustration: interrupt foes in the area, 15..75 damage, 75% around",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ...area],
        air:
          handRing(c, t, prng(41)) + casting(t, c) + casting(FAR, c) + glyphRing(hd, 14, 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, ...area],
        air: casting(t, c) + casting(FAR, c) + thread(hand(c, t), hd) + shoutPanes(hd, 30, 8, 0.6),
      }),
      scene({
        casterAt: c,
        foes: [t, ...area],
        air:
          shoutPanes(hd, 62, 10, 1, 0.8) +
          snap(t, c) +
          snap(FAR, c) +
          shatterAt(t, 18, 10, prng(43)) +
          area.map((n) => shards(head(n), 8, 4, prng(44), 1, 0.8)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...area],
        air:
          shoutPanes(hd, 80, 10, 1.3, 0.3) +
          snap(t, c, 0.5) +
          snap(FAR, c, 0.5) +
          settle(t, prng(45), 18),
      }),
    ],
    captions: [
      "Cast: the hand ring; two foes are casting. The glyph ring starts at the target.",
      "Instant: the thread, then the cry: a ring of small panes leaves the target's head at head height, a pink rim on it.",
      "Impact: the ring passes every foe in the area; each casting hand gets the snap, the target shatters big, the others small.",
      "End: the pane ring thins out wide and fades; the snaps linger grey; dust under the target.",
    ],
  });
}

// 5 Spiritual Pain ----------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  const sp1 = /** @type {Pt} */ ([222, 128]),
    sp2 = /** @type {Pt} */ ([136, 62]);
  const spirits = spirit(sp1) + spirit(sp2);
  rows.push({
    name: "Spiritual Pain: 5..40 damage, summoned creatures in the area 25..125",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        extra: spirits,
        air: handRing(c, t, prng(51)) + glyphRing(hd, 14, 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t],
        extra: spirits,
        air:
          thread(hand(c, t), hd) +
          paneAt(t, 16, prng(52)) +
          [sp1, sp2].map((s) => glyphRing([s[0], s[1] - u(12)], 12, 1, 0.9, 4)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t],
        extra: spirits,
        air:
          shatterAt(t, 10, 6, prng(53)) +
          [sp1, sp2]
            .map(
              (s) =>
                shards([s[0], s[1] - u(12)], 22, 12, prng(54)) + spark([s[0], s[1] - u(12)], 4),
            )
            .join(""),
      }),
      scene({
        casterAt: c,
        foes: [t],
        extra: spirits,
        air:
          settle(t, prng(55), 10) +
          [sp1, sp2]
            .map(
              (s) =>
                shards([s[0], s[1] - u(12)], 22, 6, prng(56), 1.6, 0.5) +
                dust([s[0], s[1] + u(8)], 14, prng(57)),
            )
            .join(""),
      }),
    ],
    captions: [
      "Cast: the hand ring, the glyph ring at the foe's head. Two spirits (#3191 pale-green ring) stand in the area.",
      "Instant: a small pane at the foe; glyph rings snap onto both spirits, the real targets of this spell.",
      "Impact: a small shatter at the foe, and a big one at each spirit: twelve shards and a pink spike, bigger than the foe's.",
      "End: dust under the foe and under each spirit. The size difference is the spell: the spirits took five times the damage.",
    ],
  });
}

// 6 Unnatural Signet ---------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Unnatural Signet: 10..60 damage; hexed or enchanted, adjacent foes too; your other skills off 10 s",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        air: seal(c) + hexHalo(t) + glyphRing(hd, 14, 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        air: seal(c) + hexHalo(t) + thread(chest(c), hd) + paneAt(t, 20, prng(62)),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        air:
          seal(c) +
          hexHalo(t) +
          shatterAt(t, 16, 9, prng(63)) +
          echo(t, [ADJ, ADJ2], 1) +
          [ADJ, ADJ2].map((n) => shards(head(n), 9, 5, prng(64), 1, 0.85)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ, ADJ2],
        air:
          seal(c, 1, true) + hexHalo(t) + settle(t, prng(65), 16) + echo(t, [ADJ, ADJ2], 1.4, 0.4),
      }),
    ],
    captions: [
      "Cast: a signet, so the seal at the caster's chest and no hand ring. The foe wears a hex halo; the glyph ring starts.",
      "Instant: the thread runs from the seal, not the hand; a pane forms at the head.",
      "Impact: the shatter, and because the foe is hexed, the echo rings reach both adjacent foes, who get small shatters.",
      "End: dust and the fading echo. The caster's seal has gone grey and stays: their non-Mesmer skills are off for 10 s.",
    ],
  });
}

// 7 Signet of Disruption ---------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Signet of Disruption: interrupt a spell + 10..51 damage; hexed, any skill",
    beats: [
      scene({ casterAt: c, foes: [t], air: seal(c) + casting(t, c) + glyphRing(hd, 14, 0.6, 0.8) }),
      scene({
        casterAt: c,
        foes: [t],
        air: seal(c) + casting(t, c) + thread(chest(c), hd) + paneAt(t, 18, prng(72)),
      }),
      scene({ casterAt: c, foes: [t], air: seal(c) + snap(t, c) + shatterAt(t, 14, 8, prng(73)) }),
      scene({
        casterAt: c,
        foes: [t],
        air: seal(c, 0.6) + snap(t, c, 0.5) + settle(t, prng(74), 14),
      }),
    ],
    captions: [
      "Cast: the chest seal; the foe is mid-cast; the glyph ring starts.",
      "Instant: the thread from the seal; a 14 u pane. Smaller than Power Spike's: the damage is.",
      "Impact: the snap through the cast glow and the shatter. The same two marks as Power Spike, smaller; what differs is the seal, not the hit.",
      "End: dust; the seal fades from the chest. A signet's seal never greys here: this one disables nothing.",
    ],
  });
}

// 8 Signet of Weariness ----------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  const near = [ADJ, FAR];
  rows.push({
    name: "Signet of Weariness: foe and nearby foes lose 3..8 Energy and are Weakened",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ...near],
        air:
          seal(c) +
          glyphRing(hd, 14, 0.6, 0.8) +
          near.map((n) => glyphRing(head(n), 12, 0.5, 0.45)).join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        air:
          seal(c) +
          [t, ...near]
            .map((n) => glyphRing(head(n), 13) + motes(head(n), 6, prng(82), 0.8))
            .join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        air:
          seal(c) +
          [t, ...near]
            .map((n) => motes(head(n), 6, prng(83), 0.5, 1, 0.6) + sag(head(n), 6, prng(84)))
            .join(""),
      }),
      scene({
        casterAt: c,
        foes: [t, ...near],
        air:
          seal(c, 0.6) +
          [t, ...near].map((n) => sag([head(n)[0], head(n)[1] + u(5)], 6, prng(85), 0.7)).join(""),
      }),
    ],
    captions: [
      "Cast: the seal; glyph rings start on the target and, fainter, the nearby foes.",
      "Instant: motes leave all three heads at once: the Energy loss, with nothing to burn it.",
      "Impact: nothing burns. The motes stall, and grey-lilac drops sag down round each head: weariness, not pain.",
      "End: the drops slide down the bodies and go. No shards, no dust, no pink: the only Domination strike that does no damage looks like it.",
    ],
  });
}

// 9 Shatter Enchantment ------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    ft = /** @type {Pt} */ ([t[0], t[1] + u(BODY) * 0.5]);
  rows.push({
    name: "Shatter Enchantment: remove an enchantment, 14..100 damage if one goes",
    beats: [
      scene({
        casterAt: c,
        foes: [t],
        ground: enchRing(t),
        air: handRing(c, t, prng(91)) + glyphRing(head(t), 14, 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t],
        ground: enchRing(t, 1, 1.4, prng(92)),
        air: thread(hand(c, t), ft),
      }),
      scene({
        casterAt: c,
        foes: [t],
        air: shards([t[0], t[1] + u(4)], 24, 14, prng(93)) + spark([t[0], t[1] + u(6)], 4),
      }),
      scene({
        casterAt: c,
        foes: [t],
        air: shards([t[0], t[1] + u(4)], 24, 7, prng(94), 1.6, 0.5) + dust(feet(t), 20, prng(95)),
      }),
    ],
    captions: [
      "Cast: the hand ring; the foe wears a #3191 brass enchantment ring at the feet. The glyph ring starts.",
      "Instant: the thread runs to the ring, not the head: it is the ring that will break. The ring lifts and cracks.",
      "Impact: the ring is gone; fourteen shards burst up round the body from where it was, with a pink spike low on the body.",
      "End: the shards fall back and a wide dust ring lies where the enchantment was. The thing removed is the thing that shattered.",
    ],
  });
}

// 10 Shatter Hex ---------------------------------------------------------------------------
{
  const c = CASTER,
    al = ALLY,
    ah = /** @type {Pt} */ ([al[0], al[1] - u(24)]);
  const near = [TARGET, ADJ2];
  rows.push({
    name: "Shatter Hex: remove a hex from an ally, foes near them take 30..120",
    beats: [
      scene({
        casterAt: c,
        allies: [al],
        foes: near,
        air: handRing(c, al, prng(101)) + hexHalo(al),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: near,
        air: thread(hand(c, al), ah) + hexHalo(al, 1, 1.5, prng(102)),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: near,
        air:
          shards(ah, 26, 12, prng(103)) +
          echo(al, near, 1) +
          near.map((n) => shards(head(n), 10, 6, prng(104))).join(""),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: near,
        air: echo(al, near, 1.4, 0.4) + near.map((n) => settle(n, prng(105), 10)).join(""),
      }),
    ],
    captions: [
      "Cast: the hand ring toward an ally (blue), who wears the #3191 hex halo. No glyph ring: no mind is targeted.",
      "Instant: the thread runs to the halo, which cracks. The ally gets nothing else: the spell is for them.",
      "Impact: the halo bursts outward, and the echo rings carry it to the two foes near the ally, who shatter at the head.",
      "End: the ally stands clean; the foes drop shards and dust. Only foes ever get shards and dust.",
    ],
  });
}

// 11 Shatter Delusions ----------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Shatter Delusions: remove a Mesmer hex from a foe, 15..75 damage, 75% adjacent",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air: handRing(c, t, prng(111)) + hexHalo(t) + glyphRing(hd, 14, 0.6, 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air: thread(hand(c, t), hd) + hexHalo(t, 1, 1.5, prng(112)) + glyphRing(hd, 14),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air:
          shards([hd[0], hd[1] - u(6)], 18, 10, prng(113)) +
          spark([hd[0], hd[1] - u(6)], 3.5) +
          echo(t, [ADJ], 1) +
          shards(head(ADJ), 8, 5, prng(114), 1, 0.85),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air:
          settle(t, prng(115), 14) +
          echo(t, [ADJ], 1.4, 0.4) +
          shards(head(ADJ), 8, 3, prng(116), 1.6, 0.5),
      }),
    ],
    captions: [
      "Cast: the hand ring; the foe wears a hex halo; the glyph ring starts under it.",
      "Instant: the thread, and the halo cracks inside the glyph ring.",
      "Impact: the halo bursts above the head, a pink spike where it was, and the echo reaches the adjacent foe.",
      "End: dust under the foe; the echo fades. Beside Shatter Enchantment: the shards come from above the head here, from the feet there.",
    ],
  });
}

// 12 Hex Eater Vortex (elite) ---------------------------------------------------------------
{
  const c = CASTER,
    al = ALLY,
    ah = /** @type {Pt} */ ([al[0], al[1] - u(24)]);
  const area = [TARGET, ADJ, ADJ2];
  const vortex = (/** @type {number} */ k, /** @type {number} */ a) => {
    let s = "";
    for (let i = 0; i < 12; i++) {
      const th = (i / 12) * Math.PI * 2 + k * 1.2;
      const r = u(10 + 16 * k);
      const p = /** @type {Pt} */ ([ah[0] + Math.cos(th) * r, ah[1] + Math.sin(th) * r * 0.45]);
      const q = sheet(p, u(2.4), u(4), Math.cos(th) * 0.6, 1);
      s += `<polygon points="${q.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${ARCANE.plum}" fill-opacity="${f(0.85 * a)}"/>`;
      const q2 = sheet(p, u(2.4), u(4), Math.cos(th) * 0.6, 0.7);
      s += `<polygon points="${q2.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${ARCANE.pane}" fill-opacity="${f(0.9 * a)}"/>`;
    }
    return s;
  };
  rows.push({
    name: "Hex Eater Vortex: remove a hex from an ally; foes in the area take 30..90 and lose an enchantment",
    elite: true,
    beats: [
      scene({
        casterAt: c,
        allies: [al],
        foes: area,
        ground: eliteSigil(c) + area.map((n) => enchRing(n)).join(""),
        air: handRing(c, al, prng(121)) + hexHalo(al),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: area,
        ground: eliteSigil(c) + area.map((n) => enchRing(n)).join(""),
        air: thread(hand(c, al), ah) + hexHalo(al, 1, 1.5, prng(122)) + vortex(0.4, 0.9),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: area,
        ground: eliteSigil(c) + area.map((n) => enchRing(n, 1, 1.4, prng(123))).join(""),
        air: vortex(1, 0.55) + area.map((n) => shards(head(n), 12, 5, prng(124))).join(""),
      }),
      scene({
        casterAt: c,
        allies: [al],
        foes: area,
        ground: eliteSigil(c),
        air: area
          .map(
            (n) =>
              shards([n[0], n[1] + u(4)], 18, 6, prng(125), 1.5, 0.5) +
              dust(feet(n), 14, prng(126)),
          )
          .join(""),
      }),
    ],
    captions: [
      "Cast: the elite sigil; the hand ring toward the hexed ally; every foe in the area wears a brass enchantment ring.",
      "Instant: the halo cracks and its glass spins up into a vortex of small panes round the ally's head.",
      "Impact: the vortex opens wide and reaches every foe in the area; each shatters at the head, and their enchantment rings crack. No echo: the vortex is the spread.",
      "End: the foes' rings are gone, shattered low round each body, dust under all three. The ally stands clean, the sigil untouched.",
    ],
  });
}

// 13 Aneurysm ---------------------------------------------------------------------------------
{
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  rows.push({
    name: "Aneurysm: the foe regains all Energy, 1..3 damage per point; adjacent foes lose Energy",
    beats: [
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air: handRing(c, t, prng(131)) + glyphRing(hd, 14, 0.7),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air: glyphRing(hd, 14) + motes(hd, 12, prng(132), 1, -1),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air:
          glyphRing(hd, 14, 1, 0.5) +
          pane(hd, 18, 21, 1.6, 1, 0.22, prng(133)) +
          burn([hd[0], hd[1] + u(8)], 6, prng(134)) +
          spark(hd, 5) +
          motes(head(ADJ), 5, prng(135), 0.8),
      }),
      scene({
        casterAt: c,
        foes: [t, ADJ],
        air:
          shatterAt(t, 18, 10, prng(136), 1.2, 0.8) +
          burn([hd[0], hd[1] + u(10)], 3, prng(137), 0.5) +
          motes(head(ADJ), 5, prng(138), 1.2, 1, 0.5),
      }),
    ],
    captions: [
      "Cast: the hand ring; the glyph ring at the head.",
      "Instant: the inverse of Energy Burn: a column of motes falls into the head from above, the Energy coming back.",
      "Impact: the head cannot hold it: a pane cracks hard and sparks burst down the body, a big spark at the head. The adjacent foe's motes rise: their loss.",
      "End: the pane goes to shards; the last sparks fade low; the neighbour's motes drift off. Motes down means gain, motes up means loss, on every board.",
    ],
  });
}

// ---- floor rows --------------------------------------------------------------------

/** The kit on a floor: a strike with shatter, an energy burn, an echo, with or without the plum edge. @param {Rnd} rnd @param {boolean} edged */
const kitOn = (rnd, edged) => {
  const c = CASTER,
    t = TARGET,
    hd = head(t);
  const art = scene({
    casterAt: c,
    foes: [t, ADJ],
    air:
      handRing(c, t, rnd) +
      glyphRing(hd, 14) +
      pane(hd, 18, 21, 1.3, 1, 0.22, rnd) +
      shards(hd, 16, 8, rnd) +
      burn([hd[0] + u(14), hd[1]], 4, rnd, 0.9) +
      echo(t, [ADJ], 0.9),
  });
  if (edged) return art;
  // strip the plum: every plum fill and stroke goes transparent
  return art
    .replaceAll(`fill="${ARCANE.plum}"`, `fill="none"`)
    .replaceAll(`stroke="${ARCANE.plum}"`, `stroke="none"`);
};

/** A 4v4 at game zoom: two Domination strikes landing at once in a crowd. @param {Rnd} rnd */
const crowd = (rnd) => {
  const friends = /** @type {Pt[]} */ ([
    [48, 130],
    [70, 170],
    [40, 95],
    [92, 110],
  ]);
  const foes = /** @type {Pt[]} */ ([
    [170, 100],
    [196, 140],
    [220, 95],
    [160, 158],
  ]);
  let s = "";
  for (const p of friends) s += bodyAt(p, C.friend);
  for (const p of foes) s += bodyAt(p, C.foe);
  const t1 = foes[0],
    t2 = foes[3];
  s +=
    handRing(friends[3], t1, rnd) +
    thread(hand(friends[3], t1), head(t1)) +
    shards(head(t1), 18, 10, rnd) +
    spark(head(t1), 3.5);
  s +=
    handRing(friends[0], t2, rnd) +
    glyphRing(head(t2), 14) +
    motes(head(t2), 8, rnd) +
    burn([head(t2)[0], head(t2)[1] - u(8)], 4, rnd, 0.9);
  s += echo(t1, [foes[1]], 1) + shards(head(foes[1]), 8, 4, rnd, 1, 0.8);
  s += enchRing(foes[2]) + hexHalo(foes[1]);
  return s;
};

/** @param {Pt} p @param {string} team */
const bodyAt = (p, team) => body(p[0], p[1], S, team, BODY);

// ---- the board ---------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 5; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the kit", "the instant", "impact", "end beat"];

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
    checkCaption(ri, bi, row.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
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
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

extraRow(rows.length, "Pale floors: the kit without and with the plum edge", [
  [
    kitOn(prng(201), false),
    "Snow, no plum edge: the lilac pane and shards sink into the grey; only the pink and the sparks survive.",
    SNOW,
  ],
  [
    kitOn(prng(202), true),
    "Snow, with the edge: every pane, shard and ring has its dark line and reads.",
    SNOW,
  ],
  [
    kitOn(prng(203), true),
    "Wet sand, with the edge: the warm grey is the floor nearest the plum's lightness; the pink step does the rest.",
    WET_SAND,
  ],
  [
    kitOn(prng(204), true),
    "The heavenly tone, the palest shipped floor, with the edge: glass on cream still reads because the edge is plum, not lilac.",
    HEAVENLY,
  ],
]);

extraRow(
  rows.length + 1,
  "Dark floors: Training Ground and the Hall of Heroes, an overlap, a 4v4 at game zoom",
  [
    [
      kitOn(prng(211), true),
      "Training Ground's olive: lilac on dark olive is the easy case; the pink reads as hot.",
      TRAIN,
    ],
    [kitOn(prng(212), true), "Hall of Heroes' warm grey: the same.", HALL],
    [
      scene({
        casterAt: CASTER,
        foes: [TARGET, ADJ],
        air:
          hexHalo(TARGET) +
          enchRing(ADJ) +
          glyphRing(head(TARGET), 14) +
          shards(head(TARGET), 18, 10, prng(213)) +
          echo(TARGET, [ADJ], 1) +
          motes(head(ADJ), 6, prng(214)) +
          burn([head(ADJ)[0], head(ADJ)[1] - u(10)], 3, prng(215), 0.9),
      }),
      "Overlap: a shatter inside a glyph ring under a hex halo, an echo reaching a foe mid-Energy Burn with a brass ring. Head height keeps it off the rings.",
      HALL,
    ],
    [
      crowd(prng(216)),
      "4v4 at game zoom: a Power Spike and an Energy Burn land at once. Two heads sprout glass; nobody's feet or bars are covered.",
      TRAIN,
    ],
  ],
);

extraRow(rows.length + 2, "Apart from the hex halo, Dark, Water and Air", [
  [
    scene({
      casterAt: CASTER,
      foes: [TARGET, ADJ],
      air: hexHalo(TARGET) + glyphRing(head(ADJ), 14) + paneAt(ADJ, 18),
    }),
    "The #3191 hex halo (left) is a broken hexagon, violet #a77bff, above the head. The Arcane glyph ring is whole, plum-edged, round the head.",
    STUDY,
  ],
  [
    scene({
      casterAt: CASTER,
      foes: [TARGET, ADJ],
      air: darkSmoke(TARGET, prng(221)) + shards(head(ADJ), 16, 9, prng(222)) + spark(head(ADJ), 3),
    }),
    "Dark (left, the Blood board's smoke) is soft, dim and curls down the body. Arcane is hard-edged glass with pink glints, bursting from the head.",
    STUDY,
  ],
  [
    scene({
      casterAt: CASTER,
      foes: [TARGET, ADJ],
      air: iceShards(TARGET, prng(223)) + shards(head(ADJ), 16, 9, prng(224)) + spark(head(ADJ), 3),
    }),
    "Water's ice shards (left) are white-teal slivers that fall from above. Arcane shards are lilac triangles that fly out of the head, with plum edges.",
    STUDY,
  ],
  [
    scene({
      casterAt: CASTER,
      foes: [TARGET, ADJ],
      air:
        airFork(CASTER, TARGET, prng(225)) +
        thread(hand(CASTER, ADJ), head(ADJ)) +
        glyphRing(head(ADJ), 14),
    }),
    "Air's fork (top) is jagged, pale violet-white, and hits the body. The Arcane thread is dead straight, two hairlines with glyph squares, and ends at a ring.",
    STUDY,
  ],
]);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Arcane (Mesmer Domination Magic) strikes and shatters: signature study, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  text(
    LEFT,
    38,
    "the mind under attack: glass panes at the head, a straight thread, shatters, motes that burn, echoes; nothing on the ground",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "glass #f7ecff · pane #d9a9ff · violet #b35fe0 · pink #ff8fd4 (strokes and sparks only) · plum #4e2466 (the edge of every pane, shard, ring, thread) · mote #e6c8ff · dust #b9a4cc",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "comparison only: hex halo #a77bff, brass ring #e8c27a, elite sigil #d4a72c (#5274), Dark smoke #4a3660, ice #eef7f8 · pane 14 u, big 18 u, shatter 16 u, echo to 40 u",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u · no red, no blue, no soot, no dust but a shatter's, no shake · nothing under anyone but #5274's sigil",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-domination-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
