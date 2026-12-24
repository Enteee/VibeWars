/**
 * The Steel venoms (#5567), after `docs/art/5273-steel-venoms-study.md`:
 * the Ranger's arrows carry something. Board A's arrow and strike stay
 * whole, and what the arrow carried shows only when a message says it
 * landed, in the colour of the cue it hands over to: the venom is the
 * renderer's bubble green, the ember its flame.
 *
 * - **The burst** (Poison Arrow): over board A's strike, four venom drops
 *   thrown back along the flight off the shaft's axis both ways, the middle
 *   pair farthest, the elite's gold ring at the entry; on a hit given
 *   `poison`.
 * - **The embers** (Incendiary Arrows): board C's fan, and on each foe it
 *   `burned` four embers round the entry drifting up, no ring, over board
 *   A's sparks and a cold shaft. The hot shaft and the brand are Burning
 *   Arrow's.
 * - **The tip** (Poison Tip Signet's rider): one venom bead in an iron
 *   collar at the entry, still.
 * - **The bead** (Poison Tip Signet worn): the same bead on board C's rim
 *   at the bow-hand side, slid only clockwise off the top so it never meets
 *   1G2's beak. The release that spent it breaks it off along `facing`;
 *   every other end is the plain fade. Nothing bridges the flight.
 * - **The casts**, in the hand: the gather, the bead swelling as its collar
 *   closes; the phial filling pale, drawn empty at the release.
 * - **The cleanse** (Antidote Signet): a pale steel wipe down the Ranger's
 *   own body, shedding steel flecks, the same whatever it took.
 *
 * The four preparations (#5568) are board E's kit whole: the take at the
 * bow hand and the fletch at the quiver slot, each a thing on board E's
 * plain head, and a rider mark from the rider's own message at board A's
 * entry. None is elite, and none has an end beat.
 *
 * - **The dipped head and the smear** (Apply Poison): a venom drop off the
 *   tip; one venom streak running down from the entry to a drip, any weapon.
 * - **The kindled head and the kindle** (Kindle Arrows): a flame tongue off
 *   the tip; one upright tongue at the entry over a soft glow.
 * - **The ember head, the burst ring and the splash** (Ignite Arrows): four
 *   embers round the head; a flame ring thrown out from the struck foe's
 *   entry with six embers on its edge, and three embers rising on each other
 *   foe it damaged.
 * - **The gassed head and the gas** (Choking Gas): a grey-green puff behind
 *   the head; a puff rising and thinning at the hand of each foe whose spell
 *   it cut, board B's pin place, never board B's pin.
 *
 * Nothing reaches the bar line (`under`): a circle's centre is held so its
 * whole edge fits. No amount drives a look, and nothing loops.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { BUBBLE_COLOUR, FLAME_COLOUR } from "./body-conditions.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CHEST_AT,
  flight,
  landing,
  PLAIN,
  struck,
  STRIKE_SECONDS,
  strikeAir,
  strikeBounds,
  under,
  OVER_HEAD,
  type Arrow,
  type Landing,
} from "./steel-arrows.js";
import { pinned } from "./steel-interrupts.js";
import {
  fadeOver,
  fletchToken,
  plainHead,
  progressOf,
  riderSignature,
  type Head,
  type Preparation,
} from "./steel-preparations.js";
import { offTopClockwise, RIM_IN, RIM_OUT } from "./steel-signets.js";
import { FADE_SECONDS, SPEND_SECONDS, spentOf } from "./steel-stances.js";
import { flightOf } from "./steel-volleys.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  STEEL,
  STEEL_EDGE,
  step,
  turn,
} from "./steel-vocab.js";
import { beakAngle, castAlpha, castK, topOf } from "./steel-wild.js";

/** The venom: the poisoned cue's bubble green, edged dark so it holds on grass. */
export const VENOM = BUBBLE_COLOUR;
export const VENOM_DARK = 0x4f6a14;
/** The ember: the burning cue's flame, a pale core, a char halo. */
export const EMBER = FLAME_COLOUR;
export const EMBER_TIP = 0xffe890;
export const CHAR = 0x3a2a22;
/** The gas: a soft grey-green on a dark edge, so it holds on wet sand and the pale stone. */
export const GAS = 0xa8c4b4;
export const GAS_DARK = 0x4a5e52;

/** A burst's drop: its angle off the line back, rad, and how far it flies, u. */
export interface BurstDrop {
  readonly turn: number;
  readonly reach: number;
}

/** The burst's four drops. */
const BURST: readonly BurstDrop[] = [
  { turn: -1.15, reach: 6.5 },
  { turn: -0.6, reach: 8.5 },
  { turn: 0.6, reach: 8.5 },
  { turn: 1.15, reach: 6.5 },
];
const BURST_FROM = 2.5;
const BURST_DROP = { long: 3.8, radius: 1.8 } as const;
const BURST_RING = { radius: 5.2, width: 0.9 } as const;
const BURST_CORE = 1.8;
/** The embers round the entry: across (times `EMBER_SPREAD`) and up, u, and each radius. */
const EMBERS = [
  { across: -3, up: 3, radius: 1.5 },
  { across: -1, up: 4.4, radius: 1.8 },
  { across: 1.1, up: 2.6, radius: 1.4 },
  { across: 2.8, up: 4.2, radius: 1.65 },
] as const;
const EMBER_SPREAD = 1.7;
const EMBER_RISE = 4;
const EMBER_HALO = 0.5;
/** The tip at the entry: the collar, the bead, the glint's offset and radius, u. */
const TIP = { collar: 3.6, bead: 2.6, glintX: -0.8, glintY: -0.9, glint: 0.7 } as const;
/** The bead on the rim: the turn to the bow-hand side, its half-width, and its face, u. */
const BEAD = { turn: 0.9, half: 0.2, collar: 2.7, venom: 1.8, glint: 0.5 } as const;
/** How far clockwise of 1G2's beak the bead always sits, rad. */
const BEAK_CLEAR = 0.6;
/** The break: the turn off `facing`, how far the bead flies, the flecks' turn and reach, u. */
const BREAK = {
  turn: 0.75,
  from: 4,
  far: 12,
  long: 4.5,
  radius: 2.3,
  fleckTurn: 0.45,
  fleckFrom: 2,
  fleckFar: 7,
  fleck: 1.1,
} as const;
/** Under reduced motion the break holds with the bead 7 u out. */
const BREAK_STILL = (7 - BREAK.from) / BREAK.far;
/** The gather: the collar closing from 4 u out onto the bead swelling from a speck, u. */
const GATHER = { collar: 2.7, open: 4, width: 1.2, speck: 0.5, swell: 1.3, glintAt: 0.85 } as const;
/** The phial in the hand: body, neck, edge and how its glass sits, u. */
const PHIAL = { wide: 6, tall: 8, neck: 2.4, neckTall: 2.4, edge: 0.7, inset: 0.3 } as const;
/** The cleanse: the wipe inside the disc, its tail, and the flecks it sheds, u. */
const CLEANSE = { inset: 1, width: 1.8, tail: 1.6, tailWidth: 0.7, fleck: 1.2, drop: 1.5 } as const;
const CLEANSE_SECONDS = 0.25;
/** How far a cleanse fleck flies out past the disc at most, u. */
const FLECK_OUT = 2 + 5 * 0.36 * 4;

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

function on(c: Point, r: number, a: number): Point {
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

/** A land's time, 0 to 1 over `seconds` (the strike's 500 ms), eased; held halfway under reduced motion. */
function landK(frame: ImpactFrame, seconds = STRIKE_SECONDS): number {
  return frame.reducedMotion ? 0.5 : progressOf(frame, seconds);
}

// --- The shapes -------------------------------------------------------------------

/** A venom drop at `p` flying along `d`: a bead with a tail `long` u back, edged dark. */
function paintDrop(
  painter: SignaturePainter,
  at: Point,
  d: Point,
  shape: { readonly long: number; readonly radius: number },
  top: number,
  alpha: number,
): void {
  const r = shape.radius;
  const p = under(at, top + r + 0.5);
  const across = turn(d, Math.PI / 2);
  const tail = step(p, d, -shape.long);
  const keep = (q: Point): Point => under(q, top);
  painter.fillStyle(VENOM_DARK, alpha);
  painter.fillPoints([tail, step(p, across, r * 0.9), step(p, across, -r * 0.9)].map(keep), true);
  painter.fillCircle(p.x, p.y, r + 0.5);
  painter.fillStyle(VENOM, alpha);
  painter.fillPoints(
    [step(tail, d, 0.6), step(p, across, r * 0.6), step(p, across, -r * 0.6)].map(keep),
    true,
  );
  painter.fillCircle(p.x, p.y, r);
}

/** An ember at `p`: a flame dot of `r` u with a pale core over a char halo. */
export function paintEmber(
  painter: SignaturePainter,
  at: Point,
  r: number,
  top: number,
  alpha: number,
): void {
  const p = under(at, top + r + EMBER_HALO);
  painter.fillStyle(CHAR, 0.8 * alpha);
  painter.fillCircle(p.x, p.y, r + EMBER_HALO);
  painter.fillStyle(EMBER, alpha);
  painter.fillCircle(p.x, p.y, r);
  painter.fillStyle(EMBER_TIP, alpha);
  painter.fillCircle(p.x, p.y, r * 0.45);
}

/** A bead's face at `p`, `k` of its size: the iron collar, the venom bead, a steel glint. */
function paintBeadAt(painter: SignaturePainter, p: Point, alpha: number, k = 1): void {
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(p.x, p.y, BEAD.collar * k);
  painter.fillStyle(VENOM, alpha);
  painter.fillCircle(p.x, p.y, BEAD.venom * k);
  painter.fillStyle(STEEL_EDGE, alpha);
  painter.fillCircle(p.x - 0.5 * k, p.y - 0.6 * k, BEAD.glint * k);
}

// --- The lands --------------------------------------------------------------------

/** The burst at `place`, `k` through: the gold ring and four drops thrown back along the flight. */
function paintBurst(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  const back = { x: -place.way.x, y: -place.way.y };
  paintVenomBurst(painter, place.entry, back, place.top, k, alpha, BURST, true);
}

/**
 * A venom burst at `entry`, `k` through, never over `top`: the venom core,
 * the `drops` thrown out round `back`, and the gold ring round the core when
 * `ring`. Board H's burst, four drops and the ring; board N's venom, three
 * drops and no ring (#5656).
 */
export function paintVenomBurst(
  painter: SignaturePainter,
  entry: Point,
  back: Point,
  top: number,
  k: number,
  alpha: number,
  drops: readonly BurstDrop[],
  ring: boolean,
): void {
  const core = under(entry, top + (ring ? BURST_RING.radius + BURST_RING.width / 2 : BURST_CORE));
  if (ring) {
    painter.lineStyle(BURST_RING.width, ELITE_GOLD, 0.9 * alpha);
    painter.strokeCircle(core.x, core.y, BURST_RING.radius);
  }
  painter.fillStyle(VENOM, alpha);
  painter.fillCircle(core.x, core.y, BURST_CORE);
  for (const drop of drops) {
    const d = turn(back, drop.turn);
    const p = step(entry, d, BURST_FROM + drop.reach * k);
    paintDrop(painter, p, d, BURST_DROP, top, alpha * (1 - 0.3 * k));
  }
}

/** The embers at `place`, `k` through: four round the entry, drifting up and fading. */
function paintEmbers(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  for (const ember of EMBERS) {
    const p = {
      x: place.entry.x + ember.across * EMBER_SPREAD,
      y: place.entry.y - ember.up - EMBER_RISE * k,
    };
    paintEmber(painter, p, ember.radius, place.top, alpha * (1 - 0.35 * k));
  }
}

/** The tip at `place`: one venom bead in an iron collar at the entry, a steel glint. */
function paintTip(painter: SignaturePainter, place: Landing, alpha: number): void {
  const p = under(place.entry, place.top + TIP.collar);
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(p.x, p.y, TIP.collar);
  painter.fillStyle(VENOM, alpha);
  painter.fillCircle(p.x, p.y, TIP.bead);
  painter.fillStyle(STEEL_EDGE, alpha);
  painter.fillCircle(p.x + TIP.glintX, p.y + TIP.glintY, TIP.glint);
}

const poisoned = (hit: ImpactHit): boolean => hit.applied.includes("poison") && !hit.blocked;

const POISON: Arrow = { ...PLAIN, id: "ranger.poison-arrow", elite: true };
const INCENDIARY: Arrow = { ...PLAIN, id: "ranger.incendiary-arrows", elite: true };
/** The rider's blow: any weapon, placed as a plain arrow's entry. */
const TIPPED: Arrow = { ...PLAIN, id: "ranger.poison-tip-signet" };

/** Poison Arrow's land: board A's strike, and the burst when the hit was given poison. */
const BURST_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // No push: the burst is all in the air.
  },
  paintAir(painter, frame) {
    const hit = struck(frame);
    if (hit === undefined || frame.age >= STRIKE_SECONDS) {
      return;
    }
    strikeAir(painter, frame, hit, POISON);
    if (poisoned(hit)) {
      const place = landing(frame, hit, POISON, CHEST_AT);
      paintBurst(painter, place, landK(frame), fadeOver(frame, STRIKE_SECONDS));
    }
  },
  bounds: strikeBounds,
};

/** Incendiary Arrows' land on each foe: board A's sparks and a cold shaft, and the embers when it burned. */
const EMBER_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // No push: the embers are all in the air.
  },
  paintAir(painter, frame) {
    const hit = struck(frame);
    if (hit === undefined || frame.age >= STRIKE_SECONDS) {
      return;
    }
    // A cold shaft: the hot shaft and the brand are Burning Arrow's.
    const cold = { ...hit, applied: hit.applied.filter((id) => id !== "burning") };
    strikeAir(painter, frame, cold, INCENDIARY);
    if (hit.burned) {
      const place = landing(frame, hit, INCENDIARY, CHEST_AT);
      paintEmbers(painter, place, landK(frame), fadeOver(frame, STRIKE_SECONDS));
    }
  },
  bounds: strikeBounds,
};

/** Poison Tip Signet's rider: the tip at the entry of the foe it poisoned, never the Ranger's own cast. */
const TIP_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // The tip is in the body, in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= STRIKE_SECONDS) {
      return;
    }
    for (const hit of frame.hits) {
      if (poisoned(hit)) {
        paintTip(painter, landing(frame, hit, TIPPED, CHEST_AT), fadeOver(frame, STRIKE_SECONDS));
      }
    }
  },
  bounds: strikeBounds,
};

// --- The bead ---------------------------------------------------------------------

/**
 * Where the bead rides round a body facing `facing`: on the rim at the
 * bow-hand side, slid only clockwise off the top, and at least 0.6 rad
 * clockwise of where 1G2 puts the beak, worn or not, so it never jumps.
 */
export function beadAngle(facing: Point): number {
  const beak = beakAngle(facing);
  const a = offTopClockwise(angleOf(facing) + BEAD.turn, BEAD.half);
  const gap = Math.atan2(Math.sin(a - beak), Math.cos(a - beak));
  return gap >= BEAK_CLEAR ? a : offTopClockwise(beak + BEAK_CLEAR, BEAD.half);
}

/** The bead's middle round `frame`'s body, held so its collar stays under the bar line. */
export function beadOf(frame: OnBodyFrame): Point {
  const p = on(frame.at, frame.radius - (RIM_IN + RIM_OUT) / 2, beadAngle(frame.facing));
  return under(p, topOf(frame.at, frame.tall) + BEAD.collar);
}

/** The break, `k` through: the collar left dark on the rim, the bead thrown off with two flecks. */
function paintBreak(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const top = topOf(frame.at, frame.tall);
  const p = beadOf(frame);
  const alpha = 1 - 0.5 * k;
  painter.fillStyle(IRON, 0.9 * (1 - k));
  painter.fillCircle(p.x, p.y, BEAD.collar);
  const out = turn(frame.facing, BREAK.turn);
  const fly = step(p, out, BREAK.from + BREAK.far * k);
  paintDrop(painter, fly, out, BREAK, top, alpha);
  for (const sign of [-1, 1]) {
    const d = turn(out, sign * BREAK.fleckTurn);
    const fleck = under(step(p, d, BREAK.fleckFrom + BREAK.fleckFar * k), top + BREAK.fleck);
    painter.fillStyle(VENOM, alpha);
    painter.fillCircle(fleck.x, fleck.y, BREAK.fleck);
  }
}

/** What the bead paints round a body: the rim, and the break thrown past it. */
function beadBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + BREAK.from + BREAK.far + BREAK.radius + 0.5;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** The bead worn on the rim; broken off by the release that spent it, else the plain fade. */
const BEAD_ART: OnBodyArt = {
  paintUnder() {
    // The bead rides the rim, over the body.
  },
  paintOver(painter, frame) {
    paintBeadAt(painter, beadOf(frame), 1);
  },
  bounds: beadBounds,
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (spentOf(frame)) {
        const k = frame.reducedMotion ? BREAK_STILL : (t * FADE_SECONDS) / SPEND_SECONDS;
        if (k < 1) {
          paintBreak(painter, frame, k);
        }
        return;
      }
      if (!frame.reducedMotion) {
        paintBeadAt(painter, beadOf(frame), 1 - t);
      }
    },
  },
};

// --- The casts --------------------------------------------------------------------

/** Poison Tip Signet's cast: at the hand, the bead swelling from a speck as its collar closes. */
const GATHER_CAST: CastArt = {
  paintGround() {
    // Nothing at the feet: the bead gathers in the hand.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const alpha = castAlpha(beat, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    const k = castK(beat, frame.reducedMotion);
    const top = frame.feet.y - CASTER_TALL - OVER_HEAD;
    const reach = GATHER.collar + GATHER.open + GATHER.width / 2;
    const g = under(frame.hand, top + reach);
    painter.lineStyle(GATHER.width, IRON, 0.9 * alpha);
    painter.strokeCircle(g.x, g.y, GATHER.collar + GATHER.open * (1 - k));
    painter.fillStyle(VENOM, alpha);
    painter.fillCircle(g.x, g.y, GATHER.speck + GATHER.swell * k);
    if (k > GATHER.glintAt) {
      painter.fillStyle(STEEL_EDGE, alpha);
      painter.fillCircle(g.x - 0.5, g.y - 0.6, BEAD.glint);
    }
  },
};

function box(x: number, y: number, wide: number, tall: number): Point[] {
  return [
    { x, y },
    { x: x + wide, y },
    { x: x + wide, y: y + tall },
    { x, y: y + tall },
  ];
}

/** Antidote Signet's cast: a phial in the hand filling pale from the bottom, empty at the release. */
const PHIAL_CAST: CastArt = {
  paintGround() {
    // Nothing at the feet: the phial is in the hand.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const alpha = castAlpha(beat, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    const top = frame.feet.y - CASTER_TALL - OVER_HEAD;
    const { wide, tall, neck, neckTall, edge, inset } = PHIAL;
    const h = under(frame.hand, top + tall / 2 + neckTall + edge);
    const x = h.x - wide / 2;
    const y = h.y - tall / 2;
    painter.fillStyle(STEEL, 0.95 * alpha);
    painter.fillPoints(box(x - edge, y - edge, wide + 2 * edge, tall + 2 * edge), true);
    painter.fillPoints(
      box(h.x - neck / 2 - edge, y - neckTall - edge, neck + 2 * edge, neckTall + edge),
      true,
    );
    painter.fillStyle(IRON_DARK, 0.95 * alpha);
    painter.fillPoints(box(x, y, wide, tall), true);
    painter.fillPoints(box(h.x - neck / 2, y - neckTall, neck, neckTall), true);
    // Released, the press took nothing it could show: the phial is drawn empty.
    const fill = beat.phase === "released" ? 0 : castK(beat, frame.reducedMotion) * tall;
    if (fill > 0) {
      painter.fillStyle(STEEL_EDGE, 0.92 * alpha);
      painter.fillPoints(box(x + inset, y + tall - fill, wide - 2 * inset, fill), true);
    }
    painter.lineStyle(0.5, STEEL_EDGE, 0.6 * alpha);
    painter.lineBetween(x + 1, y + 1, x + 1, y + tall - 1);
  },
};

// --- The cleanse ------------------------------------------------------------------

/** The cleanse on `hit`, `k` down: a pale wipe across the disc, three steel flecks shed each side. */
function paintCleanse(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const top = topOf(hit.at, hit.tall);
  const c = chestAt(hit.at, hit.tall);
  const r = radius - CLEANSE.inset;
  const across = (y: number): number => Math.sqrt(Math.max(0, r * r - (y - c.y) ** 2));
  const y = Math.max(c.y - r + 2 * r * k, top);
  const half = across(y);
  painter.lineStyle(CLEANSE.width, STEEL_EDGE, 0.95);
  painter.lineBetween(c.x - half, y, c.x + half, y);
  const tail = y + CLEANSE.tail;
  const tailHalf = across(tail);
  painter.lineStyle(CLEANSE.tailWidth, STEEL_EDGE, 0.5);
  painter.lineBetween(c.x - tailHalf, tail, c.x + tailHalf, tail);
  for (let index = 1; index <= 3; index += 1) {
    const ky = clamp01(k - 0.12 * index);
    if (ky <= 0) {
      continue;
    }
    const yy = c.y - r + 2 * r * ky;
    const out = 2 + 5 * (k - ky) * 4;
    const hx = across(yy);
    for (const sign of [-1, 1]) {
      const p = under({ x: c.x + sign * (hx + out), y: yy + CLEANSE.drop }, top + CLEANSE.fleck);
      painter.fillStyle(STEEL, clamp01(0.9 - 0.6 * (k - ky) * 3));
      painter.fillCircle(p.x, p.y, CLEANSE.fleck);
    }
  }
}

/** What the cleanse paints round the Ranger: its disc and the flecks shed past it. */
function cleanseBounds(x: number, y: number, radius: number): Box {
  const reach = radius + FLECK_OUT + CLEANSE.fleck;
  return {
    left: x - reach,
    top: y - 60,
    right: x + reach,
    bottom: y + radius + CLEANSE.drop + CLEANSE.fleck,
  };
}

/** Antidote Signet's cleanse: on the Ranger's own hit when it took something, the same for one or four. */
const CLEANSE_LAND: ImpactArt = {
  life: () => CLEANSE_SECONDS,
  paintGround() {
    // The wipe is on the body, in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= CLEANSE_SECONDS) {
      return;
    }
    const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / CLEANSE_SECONDS);
    for (const hit of frame.hits) {
      if (hit.removedIds.length > 0) {
        paintCleanse(painter, hit, frame.radius, k);
      }
    }
  },
  bounds: cleanseBounds,
  removalHits: true,
};

// --- The four ---------------------------------------------------------------------

/** Poison Arrow: board A's elite arrow, and the burst on a poisoned hit. */
export const POISON_ARROW: SkillSignature = capped({
  projectile: flight(POISON),
  impact: BURST_LAND,
});
/** Incendiary Arrows: board C's fan, gold on every arrow, and the embers on each foe it burned. */
export const INCENDIARY_ARROWS: SkillSignature = capped({
  projectile: flightOf({ arrow: INCENDIARY, flight: "fan", land: "strike" }),
  impact: EMBER_LAND,
});
/** Poison Tip Signet: the gather, the bead on the rim, its break, and the tip on the foe. */
export const POISON_TIP_SIGNET: SkillSignature = capped({
  cast: GATHER_CAST,
  onBody: BEAD_ART,
  impact: TIP_LAND,
});
/** Antidote Signet: the phial, and the cleanse when it took something. */
export const ANTIDOTE_SIGNET: SkillSignature = capped({ cast: PHIAL_CAST, impact: CLEANSE_LAND });

// --- The preparations (#5568) -----------------------------------------------------

/** The smear: from the entry down 2 to 8 u, its dark edge and venom widths, and the drip below its end, u. */
const SMEAR = { from: 2, grow: 6, edge: 3.2, width: 2, drip: 1.4 } as const;
const SMEAR_DROP = { long: 2.6, radius: 1.8 } as const;
/** The kindle: its glow, the tongue's root below the entry, its height swelling and width, the ember at its heart, u. */
const KINDLE = { glow: 4.6, below: 1.5, tall: 8, swell: 5, wide: 3, ember: 1.5 } as const;
const KINDLE_SECONDS = 0.4;
/** The burst ring: r 3 to 8 u, its char and flame widths, the core, and its six embers riding past it, u. */
const RING = { from: 3, grow: 5, char: 2.4, flame: 1.4, core: 1.4, out: 1.6, ember: 1.1 } as const;
const RING_SECONDS = 0.4;
/** How far past the ring its embers reach, halo and all, u: the ring stops growing at the bar line less this. */
const RING_REACH = RING.out + RING.ember + EMBER_HALO;
/** The splash's three embers on an adjacent foe: across and up from the entry, u, and each radius; and their rise. */
const SPLASH = [
  { across: -2.2, up: 1.6, radius: 1.05 },
  { across: 0.4, up: 3, radius: 1.25 },
  { across: 2.4, up: 1.2, radius: 0.95 },
] as const;
const SPLASH_RISE = 3.5;
/** The gas at the hand: the puff swelling from 3.6 u, rising 2.5 u, thinning by almost half. */
const GAS_PUFF = { radius: 3.6, swell: 0.8, rise: 2.5, thins: 0.45 } as const;
/** A puff's dark edge past each of its discs, u. */
const PUFF_EDGE = 0.6;
/** The heads draw with no top of their own: the worn token is held under the bar line whole. */
const NO_TOP = -Infinity;
const UP: Point = { x: 0, y: -1 };
const DOWN: Point = { x: 0, y: 1 };

/** A flame tongue standing `h` u off `base` along `d`, `w` u wide at its root, a pale core; each point under `top`. */
export function paintTongue(
  painter: SignaturePainter,
  base: Point,
  d: Point,
  size: { readonly h: number; readonly w: number },
  top: number,
  alpha: number,
): void {
  const across = turn(d, Math.PI / 2);
  const keep = (q: Point): Point => under(q, top);
  painter.fillStyle(EMBER, alpha);
  painter.fillPoints(
    [step(base, across, -size.w), step(base, d, size.h), step(base, across, size.w)].map(keep),
    true,
  );
  painter.fillStyle(EMBER_TIP, alpha);
  painter.fillPoints(
    [
      step(base, across, -size.w * 0.45),
      step(base, d, size.h * 0.55),
      step(base, across, size.w * 0.45),
    ].map(keep),
    true,
  );
}

/** How far a puff of `r` reaches over its middle, its edge with it, u. */
function puffTop(r: number): number {
  return r * 1.45 + PUFF_EDGE;
}

/** A gas puff round `c`: three soft grey-green discs on a dark edge, `r` u the middle one. */
function paintPuff(painter: SignaturePainter, c: Point, r: number, alpha: number): void {
  const parts = [
    { x: c.x - r * 0.7, y: c.y, r: r * 0.72 },
    { x: c.x + r * 0.75, y: c.y, r: r * 0.66 },
    { x: c.x, y: c.y - r * 0.45, r },
  ];
  painter.fillStyle(GAS_DARK, 0.9 * alpha);
  for (const part of parts) {
    painter.fillCircle(part.x, part.y, part.r + PUFF_EDGE);
  }
  painter.fillStyle(GAS, alpha);
  for (const part of parts) {
    painter.fillCircle(part.x, part.y, part.r);
  }
}

// --- The four heads ---------------------------------------------------------------

/** The dipped head (Apply Poison): the plain head, venom on it, and a drop hanging off its tip. */
export const dippedHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  const base = step(tip, way, -2.6 * k);
  painter.fillStyle(VENOM_DARK, alpha);
  painter.fillPoints(
    [step(tip, way, -1.6 * k), step(base, across, 1.2 * k), step(base, across, -1.2 * k)],
    true,
  );
  const drop = { long: 2.4 * k, radius: 1.2 * k };
  paintDrop(painter, step(tip, way, 1.4 * k), way, drop, NO_TOP, alpha);
};

/** The kindled head (Kindle Arrows): the plain head, one flame tongue standing off its tip. */
export const kindledHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  const size = { h: 4.2 * k, w: 1.4 * k };
  paintTongue(painter, step(tip, way, 0.3 * k), way, size, NO_TOP, 0.95 * alpha);
};

/** The ember head (Ignite Arrows): the plain head, four small embers round it. */
export const emberHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  const base = step(tip, way, -1.6 * k);
  paintEmber(painter, step(base, across, 2.6 * k), 0.95 * k, NO_TOP, alpha);
  paintEmber(painter, step(base, across, -2.6 * k), 0.95 * k, NO_TOP, alpha);
  paintEmber(painter, step(step(tip, way, 1.2 * k), across, 1.4 * k), 0.8 * k, NO_TOP, alpha);
  paintEmber(painter, step(step(tip, way, 1.4 * k), across, -1.3 * k), 0.8 * k, NO_TOP, alpha);
};

/** The gassed head (Choking Gas): a puff behind the plain head, the head showing through. */
export const gassedHead: Head = (painter, tip, way, across, k, alpha) => {
  paintPuff(painter, step(tip, way, -1.2 * k), 2.2 * k, 0.85 * alpha);
  plainHead(painter, tip, way, across, k, alpha);
};

/** `painter` with every point held under `top`, a circle by its centre so its whole edge fits. */
function heldUnder(painter: SignaturePainter, top: number): SignaturePainter {
  const keep = (p: Point): Point => under(p, top);
  const low = (y: number): number => Math.max(y, top);
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => painter.fillCircle(x, low(y - r) + r, r),
    strokeCircle: (x, y, r) => painter.strokeCircle(x, low(y - r) + r, r),
    fillPoints: (points, close) => painter.fillPoints(points.map(keep), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(keep), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) =>
      painter.fillTriangle(x0, low(y0), x1, low(y1), x2, low(y2)),
    lineBetween: (x0, y0, x1, y1) => painter.lineBetween(x0, low(y0), x1, low(y1)),
  };
}

/**
 * A board H preparation: board E's rider signature whole, the take and the
 * fletch with `head` at the quiver slot, not elite, no end beat; the worn
 * token held under the bar line, a short or fallen Ranger's head and all.
 */
function prepared(head: Head, impact: ImpactArt): SkillSignature {
  const preparation: Preparation = { token: fletchToken(head), elite: false };
  const signature = riderSignature(preparation, impact);
  const worn = signature.onBody;
  if (worn === undefined) {
    throw new Error("a rider preparation wears its token");
  }
  return {
    ...signature,
    onBody: {
      ...worn,
      paintOver(painter, frame) {
        worn.paintOver(heldUnder(painter, topOf(frame.at, frame.tall)), frame);
      },
    },
  };
}

// --- The rider marks --------------------------------------------------------------

/** The smear at `place`, `k` through: a venom streak running down from the entry to a drip. */
export function paintSmear(
  painter: SignaturePainter,
  place: Pick<Landing, "entry" | "top">,
  k: number,
  alpha: number,
): void {
  const e = under(place.entry, place.top + SMEAR.edge / 2);
  const end = step(e, DOWN, SMEAR.from + SMEAR.grow * k);
  painter.lineStyle(SMEAR.edge, VENOM_DARK, alpha);
  painter.lineBetween(e.x, e.y, end.x, end.y);
  painter.lineStyle(SMEAR.width, VENOM, alpha);
  painter.lineBetween(e.x, e.y, end.x, end.y);
  paintDrop(painter, step(end, DOWN, SMEAR.drip), DOWN, SMEAR_DROP, place.top, alpha);
}

/** The kindle at `place`, `k` through: a soft glow, one tongue standing up off the entry, an ember at its heart. */
function paintKindle(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  const glow = under(place.entry, place.top + KINDLE.glow);
  painter.fillStyle(EMBER, 0.3 * alpha);
  painter.fillCircle(glow.x, glow.y, KINDLE.glow);
  const size = { h: KINDLE.tall + KINDLE.swell * Math.sin(Math.PI * k), w: KINDLE.wide };
  paintTongue(painter, step(place.entry, DOWN, KINDLE.below), UP, size, place.top, 0.95 * alpha);
  paintEmber(painter, place.entry, KINDLE.ember, place.top, alpha);
}

/**
 * The burst ring at `place`, `k` through: a flame ring over a char ring
 * thrown out from the entry, six embers on its edge. Its centre is held so
 * the smallest ring fits, and it stops growing where its embers would cross
 * the bar line.
 */
function paintRing(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  const c = under(place.entry, place.top + RING.from + RING_REACH);
  const r = Math.min(RING.from + RING.grow * k, c.y - place.top - RING_REACH);
  const fade = alpha * (1 - 0.5 * k);
  painter.lineStyle(RING.char, CHAR, 0.7 * fade);
  painter.strokeCircle(c.x, c.y, r);
  painter.lineStyle(RING.flame, EMBER, 0.95 * fade);
  painter.strokeCircle(c.x, c.y, r);
  paintEmber(painter, c, RING.core, place.top, alpha);
  for (let index = 0; index < 6; index += 1) {
    const p = on(c, r + RING.out, -Math.PI / 2 + (index * Math.PI) / 3 + 0.3);
    paintEmber(painter, p, RING.ember, place.top, alpha * (1 - 0.4 * k));
  }
}

/** The splash at `place`, `k` through: three small embers rising off the entry, no ring. */
function paintSplash(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  for (const ember of SPLASH) {
    const p = {
      x: place.entry.x + ember.across,
      y: place.entry.y - ember.up - SPLASH_RISE * k,
    };
    paintEmber(painter, p, ember.radius, place.top, alpha * (1 - 0.35 * k));
  }
}

/** The gas at `hand`, `k` through: a puff rising and thinning, held whole under `top`. */
function paintGas(
  painter: SignaturePainter,
  hand: Point,
  top: number,
  k: number,
  alpha: number,
): void {
  const r = GAS_PUFF.radius + GAS_PUFF.swell * k;
  const c = under(step(hand, UP, GAS_PUFF.rise * k), top + puffTop(r));
  paintPuff(painter, c, r, alpha * (1 - GAS_PUFF.thins * k));
}

/** A hit's own box, round its feet, for the marks on bodies past `bounds`: a body's radius, as every rider strike has. */
function markBounds(at: Point): Box {
  return strikeBounds(at.x, at.y, ACTOR_RADIUS);
}

/** The riders' blows: any weapon or a bow, placed as a plain arrow's entry, never drawn. */
const DIPPED: Arrow = { ...PLAIN, id: "ranger.apply-poison" };
const KINDLED: Arrow = { ...PLAIN, id: "ranger.kindle-arrows" };
const IGNITED: Arrow = { ...PLAIN, id: "ranger.ignite-arrows" };
const GASSED: Arrow = { ...PLAIN, id: "ranger.choking-gas" };

/** Apply Poison's rider: the smear on each hit it poisoned, never the Ranger's own cast. */
const SMEAR_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // The smear runs down the body, in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= STRIKE_SECONDS) {
      return;
    }
    for (const hit of frame.hits) {
      if (poisoned(hit)) {
        const place = landing(frame, hit, DIPPED, CHEST_AT);
        paintSmear(painter, place, landK(frame), fadeOver(frame, STRIKE_SECONDS));
      }
    }
  },
  bounds: strikeBounds,
};

/** Kindle Arrows' rider: the kindle on the foe its fire damaged. */
const KINDLE_LAND: ImpactArt = {
  life: () => KINDLE_SECONDS,
  paintGround() {
    // The tongue stands up off the body, in the air.
  },
  paintAir(painter, frame) {
    const hit = struck(frame);
    if (hit === undefined || frame.age >= KINDLE_SECONDS) {
      return;
    }
    const place = landing(frame, hit, KINDLED, CHEST_AT);
    paintKindle(painter, place, landK(frame, KINDLE_SECONDS), fadeOver(frame, KINDLE_SECONDS));
  },
  bounds: strikeBounds,
};

/**
 * Ignite Arrows' rider, one message: the burst ring on the struck foe, its
 * first hit with damage, and the splash on every other foe it damaged.
 */
const IGNITE_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // The ring and the embers are all in the air.
  },
  paintAir(painter, frame) {
    const first = struck(frame);
    if (first === undefined || frame.age >= STRIKE_SECONDS) {
      return;
    }
    if (frame.age < RING_SECONDS) {
      const place = landing(frame, first, IGNITED, CHEST_AT);
      paintRing(painter, place, landK(frame, RING_SECONDS), fadeOver(frame, RING_SECONDS));
    }
    for (const hit of frame.hits) {
      if (hit !== first && hit.damage >= 1) {
        const place = landing(frame, hit, IGNITED, CHEST_AT);
        paintSplash(painter, place, landK(frame), fadeOver(frame, STRIKE_SECONDS));
      }
    }
  },
  bounds: strikeBounds,
  hitBounds: markBounds,
};

/** Choking Gas's rider: the gas at the hand of each foe whose spell it cut, and nothing for a miss. */
const GAS_LAND: ImpactArt = {
  life: () => STRIKE_SECONDS,
  paintGround() {
    // The puff rises off the hand, in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= STRIKE_SECONDS) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.interrupted) {
        const place = pinned(frame, hit, GASSED);
        paintGas(painter, place.hand, place.top, landK(frame), fadeOver(frame, STRIKE_SECONDS));
      }
    }
  },
  bounds: strikeBounds,
  hitBounds: markBounds,
};

/** Apply Poison: the dipped head, and the smear on every blow that poisons. */
export const APPLY_POISON: SkillSignature = prepared(dippedHead, SMEAR_LAND);
/** Kindle Arrows: the kindled head, and the kindle on every bow hit. */
export const KINDLE_ARROWS: SkillSignature = prepared(kindledHead, KINDLE_LAND);
/** Ignite Arrows: the ember head, the burst ring on the struck foe and the splash on each adjacent one. */
export const IGNITE_ARROWS: SkillSignature = prepared(emberHead, IGNITE_LAND);
/** Choking Gas: the gassed head, and the gas at the hand of each foe whose spell it cut. */
export const CHOKING_GAS: SkillSignature = prepared(gassedHead, GAS_LAND);

export const STEEL_VENOMS_SIGNATURES: SignatureTable = {
  // Wilderness Survival, the attacks and the signets: the burst, the embers, the bead and the cleanse (#5567).
  "ranger.poison-arrow": POISON_ARROW,
  "ranger.incendiary-arrows": INCENDIARY_ARROWS,
  "ranger.poison-tip-signet": POISON_TIP_SIGNET,
  "ranger.antidote-signet": ANTIDOTE_SIGNET,
  // Wilderness Survival, the preparations: the four heads, the smear, the kindle, the burst ring and the gas (#5568).
  "ranger.apply-poison": APPLY_POISON,
  "ranger.kindle-arrows": KINDLE_ARROWS,
  "ranger.ignite-arrows": IGNITE_ARROWS,
  "ranger.choking-gas": CHOKING_GAS,
};
