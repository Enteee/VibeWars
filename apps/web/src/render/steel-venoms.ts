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
 * Nothing reaches the bar line (`under`): a circle's centre is held so its
 * whole edge fits. No amount drives a look, and nothing loops.
 */

import { BUBBLE_COLOUR, FLAME_COLOUR } from "./body-conditions.js";
import { capped, clamp01, easeOut } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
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
import { fadeOver } from "./steel-preparations.js";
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

/** The burst's four drops: each an angle off the line back, rad, and how far it flies, u. */
const BURST = [
  { turn: -1.15, reach: 6.5 },
  { turn: -0.6, reach: 8.5 },
  { turn: 0.6, reach: 8.5 },
  { turn: 1.15, reach: 6.5 },
] as const;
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

/** A land's time, 0 to 1 over the strike's 500 ms, eased; held halfway under reduced motion. */
function landK(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / STRIKE_SECONDS));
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
function paintEmber(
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
  const entry = under(place.entry, place.top + BURST_RING.radius + BURST_RING.width / 2);
  painter.lineStyle(BURST_RING.width, ELITE_GOLD, 0.9 * alpha);
  painter.strokeCircle(entry.x, entry.y, BURST_RING.radius);
  painter.fillStyle(VENOM, alpha);
  painter.fillCircle(entry.x, entry.y, BURST_CORE);
  const back = { x: -place.way.x, y: -place.way.y };
  for (const drop of BURST) {
    const d = turn(back, drop.turn);
    const p = step(place.entry, d, BURST_FROM + drop.reach * k);
    paintDrop(painter, p, d, BURST_DROP, place.top, alpha * (1 - 0.3 * k));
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
