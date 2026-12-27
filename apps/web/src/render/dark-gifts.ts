/**
 * Blood Magic's self, ally and ground statuses (#5357, ADR-0070),
 * Necromancer slice 2B of #5273 and the third of the Dark family, in
 * #5332's and #5354's language: Dark is taking, its smoke curls down and
 * pools, its blood is dark, cool and small
 * (docs/art/5273-dark-statuses-b-study.md).
 *
 * This board is the body's own blood put to work. A Dark enchantment is a
 * vein: a maroon cord from the heart to the casting hand over the upper
 * left of the body, the hex's leech being on the right. Each adds a second
 * mark at a place of its own: the eyes, the thorned hand, the mantle, the
 * cords on the ground. A gift is the same vein in pale: energy is pale
 * violet, never blue, which stays the ally ring's. An order is a smoke
 * pennant hanging from the casting hand, its token at the tip naming it.
 * A well has a heart: the corpse's blood as a maroon dome in the centre of
 * the renderer's violet pool.
 *
 * Every sacrifice is paid the same way, the price: a fixed count of
 * droplets per skill falls from the hand into the pool before the cast's
 * smoke, never read from the health bar.
 *
 * An order's beat is on a party member's hit, logged under the order's
 * skill id with the foe among its damaged hits; nothing is drawn from
 * `frame.caster`. A worn mark ends by sliding down into a pool that thins,
 * save Blood Renewal's, whose price returns. On the body every mark is lit
 * along its upper edge; on the ground it keeps `dark-strikes.ts`'s thin,
 * faint rim. Nothing reaches past r+6 over the body, under its bars. Under
 * reduced motion each holds one still: no droplet fall, no bead on a vein,
 * no pennant sway, no heart beat.
 */

import { AREA_NEARBY, RANGE_MELEE } from "@vibewars/game-core";
import {
  airFade,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  droplet,
  hitSeed,
  lifeThread,
  MAROON,
  MAROON_DEEP,
  MAROON_LIT,
  moved,
  seeded,
  smokePool,
  tendril,
  THIN,
  threadBeat,
  towards,
  wavePath,
  type Rnd,
} from "./dark-strikes.js";
import {
  arc,
  bitten,
  DARK_CAST,
  ELITE_SECONDS,
  eliteEdge,
  END_SECONDS,
  formedOf,
  HEAVY_CAST,
  lastOf,
  LIT,
  offHandOf,
  paintPool,
  POOL_DROP,
  RING_BRASS,
  smokeBead,
  type Mark,
  type MarkEnd,
} from "./dark-statuses.js";
import { ELITE_GOLD } from "./elite-moments.js";
import type { Box } from "./graphics-cull.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  CASTER_HAND,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  GroundAuraArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** Energy's pale violet, the same on every Dark board, and its light. */
const PALE = DARK_PULSE;
const PALE_LIT = 0xf1eaff;
/** The hit's pin: white, as a plain hit is. */
const PIN = 0xffffff;
/** How far a worn mark slides down as it ends, px. */
const SLIDE = 6;

/** A pale bead, `radius` px: energy, as the droplet is health. */
export function paleBead(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(DARK_SMOKE, 0.85 * alpha);
  painter.fillCircle(at.x, at.y, radius * 1.15);
  painter.fillStyle(PALE, alpha);
  painter.fillCircle(at.x, at.y, radius * 0.85);
  painter.fillStyle(PALE_LIT, 0.8 * alpha);
  painter.fillCircle(at.x - radius * 0.3, at.y - radius * 0.3, radius * 0.3);
}

// --- The vein ------------------------------------------------------------------

/** How a vein looks: its width, px, whether it is energy's pale, and the beads it carries in. */
interface VeinLook {
  readonly width: number;
  readonly energy: boolean;
  readonly beads: number;
  /** How long one pass of its beads takes, s. */
  readonly pass: number;
}

/** The plain vein, Blood Renewal's with its beads, and the two gifts': thick and thin. */
export const VEIN: VeinLook = { width: 1.2, energy: false, beads: 0, pass: 1 };
const RENEWAL_VEIN: VeinLook = { ...VEIN, beads: 3, pass: 2 };
const POWER_VEIN: VeinLook = { width: 1.8, energy: true, beads: 4, pass: 1.5 };
const RITUAL_VEIN: VeinLook = { width: 0.8, energy: true, beads: 2, pass: 2.5 };

/** The vein's first stub out of the heart, as the mark lands: share of its length. */
const VEIN_STUB = 0.1;
/** Where the vein's beads stand under reduced motion: a third of the way round. */
const BEADS_STILL = 0.3;
/** How long a gift's arrival beats at the heart, s. */
const ARRIVAL_SECONDS = 0.3;

/** The vein's three points: the heart on the chest, a bowed middle, the casting hand. */
function veinPath(frame: OnBodyFrame): [Point, Point, Point] {
  const chest = upBody(frame, 0.55);
  const hand = offHandOf(frame);
  const mid = {
    x: (chest.x + hand.x) / 2 - 0.05 * frame.radius,
    y: (chest.y + hand.y) / 2 - 0.22 * frame.radius,
  };
  return [chest, mid, hand];
}

/** A point `t` along the vein: 0 the heart, 1 the hand. */
function veinAt(path: readonly [Point, Point, Point], t: number): Point {
  const [chest, mid, hand] = path;
  return t < 0.5 ? between(chest, mid, t * 2) : between(mid, hand, (t - 0.5) * 2);
}

/** The vein grown `grown` of the way out from the heart: its dark core, its blood, its lit top. */
function paintVein(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  look: VeinLook,
  grown: number,
  alpha: number,
): void {
  if (alpha <= 0 || grown <= 0) {
    return;
  }
  const path = veinPath(frame);
  const [chest, mid, hand] = path;
  const points =
    grown >= 1
      ? [chest, mid, hand]
      : grown > 0.5
        ? [chest, mid, between(mid, hand, (grown - 0.5) * 2)]
        : [chest, between(chest, mid, grown * 2)];
  const colour = look.energy ? PALE : MAROON;
  const deep = look.energy ? DARK_SMOKE : MAROON_DEEP;
  painter.lineStyle(look.width * 1.8, deep, 0.75 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(look.width, colour, 0.95 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(LIT, look.energy ? PALE_LIT : MAROON_LIT, 0.75 * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x - 0.3, y: point.y - look.width * 0.5 })),
    false,
  );
  // The heart, where the vein meets the chest.
  painter.fillStyle(deep, 0.9 * alpha);
  painter.fillCircle(chest.x, chest.y, look.width * 1.15);
  painter.fillStyle(colour, alpha);
  painter.fillCircle(chest.x, chest.y, look.width * 0.7);
}

/** The vein's beads running in from the hand to the heart, `phase` 0..1 of a pass. */
function paintVeinBeads(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  look: VeinLook,
  phase: number,
  alpha: number,
): void {
  const path = veinPath(frame);
  for (let bead = 0; bead < look.beads; bead += 1) {
    const at = veinAt(path, 1 - ((phase + bead / look.beads) % 1));
    if (look.energy) {
      paleBead(painter, at, 1.2, alpha);
    } else {
      droplet(painter, at, 1.1, { x: 0, y: 1 }, 0, alpha);
    }
  }
}

/** Where a worn vein's beads are this frame, 0..1 of a pass: held under reduced motion. */
function beadPhase(frame: OnBodyFrame, look: VeinLook): number {
  return frame.reducedMotion ? BEADS_STILL : (elapsed(frame) / look.pass) % 1;
}

/** What a worn mark wears besides its own mark: its vein, its pool, the elite's edge. */
interface WornLook {
  /** Its vein; none for a signet, which is no enchantment. */
  readonly vein?: VeinLook;
  /** Whether it keeps a pool under the feet: the price still owed, or Dark Bond's cords' own. */
  readonly pool?: boolean;
  readonly elite?: boolean;
  readonly under?: Mark;
  readonly end?: MarkEnd;
}

/**
 * A worn Dark mark: the vein `look` gives it and `mark` over it, `under` and
 * its pool under the body. At its end all of it slides down the left flank
 * into a pool that thins; under reduced motion it stands half slid and fades.
 */
export function worn(mark: Mark, look: WornLook = {}): OnBodyArt {
  const under = look.under ?? none;
  const vein = look.vein;
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        const formed = formedOf(frame);
        if (look.pool === true) {
          paintPool(painter, frame, formed, 1);
        }
        if (look.elite === true) {
          eliteEdge(painter, frame);
        }
        under(painter, frame, formed, 1);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        const formed = formedOf(frame);
        if (vein !== undefined) {
          paintVein(painter, frame, vein, Math.max(VEIN_STUB, formed), 1);
          if (formed >= 1) {
            paintVeinBeads(painter, frame, vein, beadPhase(frame, vein), 1);
          }
        }
        mark(painter, frame, formed, 1);
      }
    },
    bounds: bodyBounds(1.6, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const last = lastOf(frame);
        if (look.end !== undefined) {
          look.end(painter, last, t);
          return;
        }
        const slid = frame.reducedMotion ? 0.5 : easeOut(t);
        paintPool(painter, last, 0.5 + 0.5 * slid, 1 - t, slid);
        const down = { ...last, at: { x: last.at.x, y: last.at.y + slid * SLIDE } };
        if (vein !== undefined) {
          paintVein(painter, down, vein, 1, 1 - t);
        }
        mark(painter, down, 1, 1 - t);
      },
    },
  };
}

// --- The price -----------------------------------------------------------------

/** How long the price takes to fall, s, at most half the cast; and the pool it darkens, px. */
const PRICE_SECONDS = 0.3;
const PRICE_POOL = 6;

/** How long the price falls in this cast, s: before the smoke, in a short cast's first half. */
function priceFall(seconds: number): number {
  return Math.min(PRICE_SECONDS, seconds * 0.5);
}

/** `count` of the caster's droplets falling from its hand toward its feet, `k` of their fall. */
function paintPrice(painter: SignaturePainter, frame: CastFrame, count: number, k: number): void {
  const rnd = seeded(frame.seed * 13 + count);
  const drop = Math.max(4, frame.feet.y - frame.hand.y - 3);
  for (let index = 0; index < count; index += 1) {
    const x = frame.hand.x + (rnd() - 0.5) * 5;
    const fell = clamp01(k * (0.75 + 0.5 * rnd()));
    const at = { x, y: frame.hand.y + 3 + drop * fell };
    droplet(painter, at, 1 + rnd() * 0.4, { x: 0, y: 1 }, frame.reducedMotion ? 0 : 0.4 * k, 1);
  }
}

/**
 * The price (#5357): `count` droplets off the casting hand into a pool at
 * the feet, which darkens as they land, then `smoke`, the cast's own. Under
 * reduced motion they stand between hand and pool for the price's time, the
 * pool already dark.
 */
export function priced(count: number, smoke: CastArt): CastArt {
  return {
    paintGround(painter, frame) {
      const { beat } = frame;
      if (beat.phase !== "casting") {
        return;
      }
      smoke.paintGround(painter, frame);
      const fall = priceFall(beat.seconds);
      const landed = frame.reducedMotion ? 1 : clamp01((beat.progress * beat.seconds) / fall);
      smokePool(painter, frame.feet, PRICE_POOL, 0.3 + 0.6 * landed);
    },
    paintAir(painter, frame) {
      const { beat } = frame;
      if (beat.phase !== "casting") {
        return;
      }
      const since = beat.progress * beat.seconds;
      const fall = priceFall(beat.seconds);
      if (since < fall) {
        paintPrice(painter, frame, count, frame.reducedMotion ? 0.5 : since / fall);
        return;
      }
      smoke.paintAir(painter, frame);
    },
  };
}

/** No smoke at the hand: Offering of Blood's cast is too short to gather any. */
const NO_SMOKE: CastArt = { paintGround: none, paintAir: none };

/** A signet's cast: no smoke at the hand, it is not a spell; the smoke gathers at the feet. */
export const GATHER: CastArt = {
  paintGround(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    smokePool(painter, frame.feet, 6 + 5 * grow, 0.4 + 0.4 * grow);
  },
  paintAir: none,
};

// --- The hit's pin ---------------------------------------------------------------

/** How far up a body its pin stands, share of its height, and its disc and ring, px. */
const PIN_AT = 0.6;
const PIN_DISC = 2.4;
const PIN_RING = 5.5;

function pinOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * PIN_AT };
}

/** The hit's pin on a body: a white disc and a short ring round it. */
function paintPin(painter: SignaturePainter, hit: ImpactHit, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const at = pinOf(hit);
  painter.fillStyle(PIN, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, PIN_DISC);
  painter.lineStyle(0.8, PIN, 0.5 * alpha);
  painter.strokeCircle(at.x, at.y, PIN_RING);
}

/** A body's weapon hand, where the renderer holds a caster's. */
function handOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * CASTER_HAND };
}

/**
 * A burst run out along the ground from `at` to `radius` px: a smoke sheet
 * with a jagged deep rim and shards past it, lit faintly on its upper left.
 * Under the bodies, so whoever stands in it stays readable.
 */
function paintGroundBurst(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  rnd: Rnd,
  alpha: number,
): void {
  if (alpha <= 0 || radius <= 0) {
    return;
  }
  const rim: Point[] = [];
  for (let spike = 0; spike < 18; spike += 1) {
    const angle = (spike / 18) * TURN;
    const out = radius * (spike % 2 === 0 ? 1 : 0.9) * (0.95 + rnd() * 0.08);
    rim.push({ x: at.x + Math.cos(angle) * out, y: at.y + Math.sin(angle) * out });
  }
  painter.fillStyle(DARK_SMOKE, 0.22 * alpha);
  painter.fillPoints(ellipse(at, radius * 0.97, 1), true);
  painter.fillStyle(DARK_DEEP, 0.18 * alpha);
  painter.fillPoints(ellipse(at, radius * 0.6, 1), true);
  painter.lineStyle(1.8, DARK_DEEP, 0.7 * alpha);
  painter.strokePoints(rim, true);
  painter.lineStyle(0.8, DARK_SMOKE, 0.6 * alpha);
  painter.strokePoints(rim, true);
  painter.lineStyle(1.4, DARK_DEEP, 0.75 * alpha);
  for (let shard = 0; shard < 7; shard += 1) {
    const angle = rnd() * TURN;
    const d = { x: Math.cos(angle), y: Math.sin(angle) };
    const base = moved(at, d, radius * 0.86);
    const tip = moved(at, d, radius * (1.06 + rnd() * 0.1));
    painter.lineBetween(base.x, base.y, tip.x, tip.y);
  }
  painter.lineStyle(0.9, DARK_RIM, 0.35 * alpha);
  painter.strokePoints(arc(at, radius, 1, TURN * 0.52, TURN * 0.86, 8), false);
}

// --- Blood Renewal: the vein, and the price returning ---------------------------

/** How far the price's pool draws in as it returns, and the rim's flash, px. */
const RETURN_DRAW = 0.8;
const RETURN_FLASH = 1.02;

/**
 * Blood Renewal (#5357): the price, two droplets, then the smoke; the vein
 * with three droplets running up it into the heart every 2 s over the pool
 * the price fell into. Its end is the one that does not sink: the pool
 * draws in to the feet and the body's rim flashes lit maroon once. Under
 * reduced motion the flash stands at half and fades.
 */
export const BLOOD_RENEWAL: SkillSignature = {
  cast: priced(2, DARK_CAST),
  onBody: worn(none, {
    vein: RENEWAL_VEIN,
    pool: true,
    end(painter, frame, t) {
      const k = frame.reducedMotion ? 0.5 : t;
      const fade = frame.reducedMotion ? 1 - t : 1;
      paintPool(painter, frame, 1 - RETURN_DRAW * k, (1 - 0.6 * k) * fade);
      paintVein(painter, frame, RENEWAL_VEIN, 1, (1 - 0.7 * k) * fade);
      paintVeinBeads(painter, frame, RENEWAL_VEIN, BEADS_STILL + 0.5 * k, (1 - 0.7 * k) * fade);
      const middle = upBody(frame, 0.5);
      const wide = frame.radius * RETURN_FLASH;
      const deep = Math.min(1, (frame.tall * 0.5 + 1) / wide);
      painter.lineStyle(1.2 + 0.8 * k, MAROON_LIT, 0.75 * Math.sin(Math.PI * k) * fade);
      painter.strokePoints(ellipse(middle, wide, deep), true);
    },
  }),
};

// --- Awaken the Blood: the eyes --------------------------------------------------

/** The eyes: share of the height up, radii apart, and the brow over them, radii. */
export const EYES_AT = 0.8;
const EYES_APART = 0.3;
const BROW_OVER = 0.14;

/** The eyes lit maroon, a bead at each under a lit brow line: awake. */
function paintEyes(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const shown = formed * alpha;
  if (shown <= 0) {
    return;
  }
  for (const side of [-1, 1]) {
    const at = upBody(frame, EYES_AT, side * EYES_APART);
    painter.fillStyle(MAROON_DEEP, 0.9 * shown);
    painter.fillCircle(at.x, at.y, 1.9);
    painter.fillStyle(MAROON, shown);
    painter.fillCircle(at.x, at.y, 1.3);
    painter.fillStyle(MAROON_LIT, 0.9 * shown);
    painter.fillCircle(at.x - 0.4, at.y - 0.5, 0.5);
  }
  const brow = upBody(frame, EYES_AT).y - BROW_OVER * frame.radius;
  const half = (EYES_APART + 0.12) * frame.radius;
  painter.lineStyle(0.6, MAROON_LIT, 0.55 * shown);
  painter.lineBetween(frame.at.x - half, brow, frame.at.x + half, brow);
}

/** Awaken the Blood (#5357): no price; the vein, and the eyes lit maroon. No pool. */
export const AWAKEN_THE_BLOOD: SkillSignature = {
  cast: DARK_CAST,
  onBody: worn(paintEyes, { vein: VEIN }),
};

// --- Cultist's Fervor: the thorned hand ---------------------------------------------

/** A thorn of smoke off `hand` along `angle`, `length` px, lit along its upper edge; a drop hangs from it. */
function thorn(
  painter: SignaturePainter,
  hand: Point,
  angle: number,
  length: number,
  drop: boolean,
  alpha: number,
): void {
  const d = { x: Math.cos(angle), y: Math.sin(angle) };
  const tip = moved(hand, d, length);
  const side = { x: -d.y * 1.1, y: d.x * 1.1 };
  const one = { x: hand.x + side.x, y: hand.y + side.y };
  const other = { x: hand.x - side.x, y: hand.y - side.y };
  painter.fillStyle(DARK_DEEP, 0.98 * alpha);
  painter.fillTriangle(one.x, one.y, other.x, other.y, tip.x, tip.y);
  const upper = one.y < other.y ? one : other;
  painter.lineStyle(0.55, DARK_RIM, 0.75 * alpha);
  painter.lineBetween(upper.x, upper.y, tip.x, tip.y);
  if (drop) {
    droplet(painter, { x: tip.x, y: tip.y + 2.4 }, 1.2, { x: 0, y: 1 }, 0, alpha);
  }
}

/** Three thorns on the casting hand, the middle one bleeding a drop: every spell costs blood. */
function paintThorns(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const hand = offHandOf(frame);
  const shown = formed * alpha;
  thorn(painter, hand, TURN * 0.38, 3.2 * formed, false, shown);
  thorn(painter, hand, TURN * 0.47, 3.8 * formed, formed >= 1, shown);
  thorn(painter, hand, TURN * 0.56, 3.2 * formed, false, shown);
}

/**
 * Cultist's Fervor (#5357, elite): the vein and three thorns on the casting
 * hand. No trigger beat: its Bleeding lands on its own caster, which the
 * hits do not count, and the Bleeding cue shows it.
 */
export const CULTISTS_FERVOR: SkillSignature = {
  cast: DARK_CAST,
  onBody: worn(paintThorns, { vein: VEIN, elite: true }),
};

// --- Dark Bond: the cords ----------------------------------------------------------

/** The cords' run along the ground, radii out from the pool, and the lanes apart, px. */
const CORD_FROM = 0.7;
const CORD_TO = 1.45;
const CORD_LANE = 1.8;
/** How long a bead takes along a cord, s. */
const CORD_BEAD = 1.6;

/** Two smoke cords along the ground out of the pool toward the minion, beads running out along them. */
function paintCords(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const r = frame.radius;
  const pool = frame.at.y + POOL_DROP * r;
  for (const [index, lane] of [-CORD_LANE, CORD_LANE].entries()) {
    const from = { x: frame.at.x + CORD_FROM * r, y: pool + 0.15 * r + lane };
    const to = { x: frame.at.x + CORD_TO * r, y: pool + 0.35 * r + lane };
    const path = wavePath(from, between(from, to, formed), 1, -1, seeded(11 + index));
    tendril(painter, path, 1.6, 0.9 * alpha);
    if (!frame.reducedMotion && formed >= 1) {
      const k = (elapsed(frame) / CORD_BEAD + index * 0.5) % 1;
      droplet(painter, between(from, to, k), 0.9, towards(from, to), 0, alpha);
    }
  }
}

/**
 * Dark Bond (#5357): the heavier smoke for its 2 s cast, the vein, and two
 * cords along the ground out of the pool. No trigger beat: the redirect to
 * the minion sends no message of its own, and the frame has no minion.
 */
export const DARK_BOND: SkillSignature = {
  cast: HEAVY_CAST,
  onBody: worn(none, { vein: VEIN, pool: true, under: paintCords }),
};

// --- Demonic Flesh: the mantle --------------------------------------------------------

/** The mantle: its centre, share of the height up, its rise, share of it, and its half-width, radii. */
const MANTLE_AT = 0.6;
const MANTLE_RISE = 0.4;
const MANTLE_WIDE = 0.96;
/** How far round it reaches from its middle, rad. */
const MANTLE_HALF = TURN * 0.19;
/** How long the flesh's burst plays, s, how long it runs out and when it thins. */
const FLESH_SECONDS = 0.6;
const FLESH_RUN = 0.2;
const FLESH_THIN = 0.3;

/** The point on the mantle at `angle`, `out` of its size. */
function mantleAt(frame: OnBodyFrame, angle: number, out = 1): Point {
  const centre = upBody(frame, MANTLE_AT);
  return {
    x: centre.x + Math.cos(angle) * frame.radius * MANTLE_WIDE * out,
    y: centre.y + Math.sin(angle) * frame.tall * MANTLE_RISE * out,
  };
}

/** Twelve points along the mantle from angle `from` to `to`, `out` of its size. */
function mantleArc(frame: OnBodyFrame, from: number, to: number, out = 1): Point[] {
  return Array.from({ length: 12 }, (_, index) =>
    mantleAt(frame, from + ((to - from) * index) / 11, out),
  );
}

/** A mantle of smoke over the shoulders, closing from the middle out, lit along its top, three ridges with a bead each. */
function paintMantle(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const half = MANTLE_HALF * formed;
  if (half <= 0 || alpha <= 0) {
    return;
  }
  const middle = -Math.PI / 2;
  const points = mantleArc(frame, middle - half, middle + half);
  painter.lineStyle(4.4, DARK_DEEP, 0.8 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(3, DARK_SMOKE, 0.95 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(0.7, DARK_RIM, 0.7 * alpha);
  painter.strokePoints(mantleArc(frame, middle - half, middle + half, 1.05), false);
  for (let ridge = 0; ridge < 3; ridge += 1) {
    const angle = middle + (ridge - 1) * half * 0.6;
    const at = mantleAt(frame, angle);
    smokeBead(painter, at, 1.6, alpha);
    painter.fillStyle(MAROON, 0.9 * alpha);
    painter.fillCircle(at.x, at.y, 0.7);
  }
}

/**
 * Demonic Flesh (#5357): the vein, and a mantle of smoke over the
 * shoulders. Its trigger, logged under its own id when the wearer uses a
 * skill on a foe, is a smoke burst run out along the ground from the
 * wearer's feet to the adjacent radius and the hit's pin on every foe it
 * hurt; its own cast, a `marked` hit with no damage, paints nothing.
 */
export const DEMONIC_FLESH: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: worn(paintMantle, { vein: VEIN }),
  impact: {
    life: () => FLESH_SECONDS,
    paintGround(painter, frame) {
      const feet = frame.casterFeet;
      if (frame.age >= FLESH_SECONDS || feet === undefined || bitten(frame).length === 0) {
        return;
      }
      const run = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / FLESH_RUN));
      const alpha = frame.reducedMotion
        ? 1
        : 1 - clamp01((frame.age - FLESH_THIN) / (FLESH_SECONDS - FLESH_THIN));
      paintGroundBurst(painter, feet, RANGE_MELEE * run, seeded(frame.seed), alpha);
    },
    paintAir(painter, frame) {
      if (frame.age >= FLESH_SECONDS) {
        return;
      }
      for (const hit of bitten(frame)) {
        paintPin(painter, hit, airFade(frame));
      }
    },
    bounds: boundsAround,
  },
});

// --- The orders: the pennant -----------------------------------------------------------

/**
 * What names an order at its pennant's tip: a white pin, a maroon bead, a
 * pale pulse, or Order of Apostasy's torn brass ring round a pale pulse (#5374).
 */
type Token = "pin" | "bead" | "pulse" | "torn";

/** The pennant: its width at the hand, px, how far down to the feet it hangs, and its sway, px. */
const PENNANT_WIDE = 3.2;
const PENNANT_DROP = 0.9;
const PENNANT_SWAY = 0.8;
/** The torn ring's radius round its pulse, px. */
const TORN_RING = 3.6;
/** How far under the pennant's foot its token hangs, px. */
const TOKEN_UNDER = 2.2;

/** An order's token at `at`. */
function paintToken(painter: SignaturePainter, at: Point, token: Token, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  if (token === "pin") {
    painter.fillStyle(PIN, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, 1.7);
    painter.lineStyle(0.7, PIN, 0.6 * alpha);
    painter.strokeCircle(at.x, at.y, 3.4);
  } else if (token === "bead") {
    droplet(painter, at, 1.6, { x: 0, y: 1 }, 0, alpha);
  } else if (token === "torn") {
    paintToken(painter, at, "pulse", alpha);
    for (const from of [TURN * 0.08, TURN * 0.58]) {
      const half = Array.from({ length: 6 }, (_, index) => {
        const angle = from + (TURN * 0.34 * index) / 5;
        return { x: at.x + Math.cos(angle) * TORN_RING, y: at.y + Math.sin(angle) * TORN_RING };
      });
      painter.lineStyle(1.1, RING_BRASS, 0.95 * alpha);
      painter.strokePoints(half, false);
    }
  } else {
    // A held pulse: `darkPulse` swells as it fades, and a token only fades.
    painter.fillStyle(DARK_DEEP, 0.5 * alpha);
    painter.fillCircle(at.x, at.y, 3.9);
    painter.fillStyle(DARK_SMOKE, 0.9 * alpha);
    painter.fillCircle(at.x, at.y, 3);
    painter.lineStyle(1, PALE, 0.85 * alpha);
    painter.strokeCircle(at.x, at.y, 2.4);
    paleBead(painter, at, 1.1, alpha);
  }
}

/** A smoke pennant hanging from the casting hand toward the feet, let down `formed`, lit along its left edge, its token at the tip. */
export function pennant(token: Token): Mark {
  return (painter, frame, formed, alpha) => {
    if (alpha <= 0 || formed <= 0) {
      return;
    }
    const hand = offHandOf(frame);
    const top = { x: hand.x - 0.5, y: hand.y + 1 };
    const sway = frame.reducedMotion ? 0 : Math.sin(elapsed(frame) * 1.6) * PENNANT_SWAY;
    const foot = {
      x: hand.x - 0.1 * frame.radius + sway,
      y: top.y + (frame.at.y - top.y) * PENNANT_DROP * formed,
    };
    const half = PENNANT_WIDE / 2;
    painter.fillStyle(DARK_DEEP, 0.9 * alpha);
    painter.fillTriangle(top.x - half, top.y, top.x + half, top.y, foot.x, foot.y);
    painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
    painter.fillTriangle(
      top.x - half * 0.72,
      top.y + 0.4,
      top.x + half * 0.72,
      top.y + 0.4,
      foot.x,
      foot.y - 0.8,
    );
    painter.lineStyle(0.6, DARK_RIM, 0.75 * alpha);
    painter.lineBetween(top.x - half, top.y, foot.x, foot.y);
    paintToken(painter, { x: foot.x, y: foot.y + TOKEN_UNDER }, token, alpha * formed);
  };
}

/**
 * Dark Fury (#5357): the price, three droplets, then the smoke; the vein and
 * the pennant with a pale pulse at its tip on every body the order is on.
 * No beat: the extra strike sends no message under its id.
 */
export const DARK_FURY: SkillSignature = {
  cast: priced(3, DARK_CAST),
  onBody: worn(pennant("pulse"), { vein: VEIN }),
};

/** How long Order of Pain's beads burst out of the pin, s, and the beat's life. */
const PAIN_BURST = 0.25;
const PAIN_SECONDS = 0.3;
/** How far the beads fly out of the pin, px: where they start and how far on. */
const PAIN_FROM = 3;
const PAIN_OUT = 7;

/**
 * Order of Pain (#5357): the price, three droplets, then the longer smoke;
 * the pennant with a white pin at its tip, the hit promised. Its beat, on
 * each foe a party member hurt: the hit's pin and three dark beads bursting
 * out of it. `frame.caster` is not the order's caster: nothing is drawn
 * from it, and the cast's own `marked` hits paint nothing.
 */
export const ORDER_OF_PAIN: SkillSignature = capped({
  cast: priced(3, HEAVY_CAST),
  onBody: worn(pennant("pin"), { vein: VEIN }),
  impact: {
    life: () => PAIN_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= PAIN_SECONDS) {
        return;
      }
      const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / PAIN_BURST);
      for (const [index, hit] of bitten(frame).entries()) {
        paintPin(painter, hit, 1 - 0.5 * k);
        const from = pinOf(hit);
        const rnd = seeded(hitSeed(frame, index));
        for (let bead = 0; bead < 3; bead += 1) {
          const angle = -TURN * 0.3 + (bead - 1) * 0.7 + (rnd() - 0.5) * 0.2;
          const d = { x: Math.cos(angle), y: Math.sin(angle) };
          const at = moved(from, d, PAIN_FROM + PAIN_OUT * k);
          droplet(painter, at, 1.3, d, frame.reducedMotion ? 0 : 0.3 * k, 1 - 0.4 * k);
        }
      }
    },
    bounds: boundsAround,
  },
});

/** Order of the Vampire's thread: how long it takes to reach the hand, s, and the beat's life. */
const VAMPIRE_THREAD = 0.3;
const VAMPIRE_SECONDS = 0.6;

/**
 * Order of the Vampire (#5357, elite): the price, then the longer smoke;
 * the pennant with a maroon bead at its tip, the take promised. Its beat,
 * on each foe a party member hurt: the hit's pin, and a life thread from
 * the foe's chest into the weapon hand of each body the steal `healed`,
 * the party member who stole. With no such hit, the pin alone. Never from
 * `frame.caster`.
 */
export const ORDER_OF_THE_VAMPIRE: SkillSignature = capped({
  cast: priced(3, HEAVY_CAST),
  onBody: worn(pennant("bead"), { vein: VEIN, elite: true }),
  impact: {
    life: () => VAMPIRE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= VAMPIRE_SECONDS) {
        return;
      }
      const struck = bitten(frame);
      const thieves = frame.hits.filter((hit) => hit.healed > 0 && hit.damage < 1);
      const beat = threadBeat(frame, 0, VAMPIRE_THREAD);
      for (const [index, hit] of struck.entries()) {
        paintPin(painter, hit, airFade(frame));
        for (const [other, thief] of thieves.entries()) {
          const seed = hitSeed(frame, index * 8 + other);
          lifeThread(painter, chestOf(hit), handOf(thief), seed, beat, THIN);
        }
      }
      if (struck.length > 0) {
        for (const thief of thieves) {
          darkPulse(painter, handOf(thief), 3.5, beat.pulse);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- The gifts ---------------------------------------------------------------------------

/** A gift's arrival: the pulse at the heart as the pale vein grows out of it. Never under reduced motion. */
function arrival(painter: SignaturePainter, frame: OnBodyFrame): void {
  const since = elapsed(frame);
  if (frame.reducedMotion || since >= ARRIVAL_SECONDS) {
    return;
  }
  darkPulse(painter, upBody(frame, 0.55), 3, 1 - since / ARRIVAL_SECONDS);
}

/**
 * Blood is Power (#5357, elite): the heaviest price on a body, five
 * droplets; on the ally the pale vein, thick, four pale beads running into
 * the heart every 1.5 s.
 */
export const BLOOD_IS_POWER: SkillSignature = {
  cast: priced(5, DARK_CAST),
  onBody: worn(arrival, { vein: POWER_VEIN, elite: true }),
};

/**
 * Blood Ritual (#5357): a touch cast, the price, three droplets; on the
 * ally the pale vein, thin and slower, two beads. Against Blood is Power's
 * they read apart by weight.
 */
export const BLOOD_RITUAL: SkillSignature = {
  cast: priced(3, DARK_CAST),
  onBody: worn(arrival, { vein: RITUAL_VEIN }),
};

/** How long the pool is drunk, s, its pale beads, and when the vein starts to fade with it. */
const OFFERING_SECONDS = 0.3;
const OFFERING_BEADS = 3;
const OFFERING_FADE = 0.75;

/** The caster's body as an on-body mark sees it: its feet, and its height from its hand. */
export function casterBody(frame: ImpactFrame): OnBodyFrame | undefined {
  const { caster, casterFeet } = frame;
  if (caster === undefined || casterFeet === undefined) {
    return undefined;
  }
  const tall = Math.max(1, (casterFeet.y - caster.y) / CASTER_HAND);
  return {
    // No status: a beat drawn for a strike.
    statusId: "",
    at: casterFeet,
    tall,
    radius: Math.min(frame.radius, tall),
    moving: undefined,
    // Nothing a caster's beat draws hangs off a hand.
    facing: { x: 1, y: 0 },
    clock: 0,
    startedAt: null,
    endsAt: null,
    reducedMotion: frame.reducedMotion,
    guardBeat: undefined,
    turnBeat: undefined,
    worn: [],
    wornStartedAt: new Map(),
    castProgress: null,
    castType: null,
    castSkillId: null,
    backfiredAt: null,
    firedAt: null,
    renewedAt: null,
    spentBy: null,
    endedBySwing: false,
    // Nothing a strike draws reads it.
    health: 1,
    releasedBy: null,
    stoppedKnockdown: false,
    hexed: false,
    minion: undefined,
    bound: 0,
    tip: undefined,
    seed: 0,
  };
}

/** How far the pool has been drunk, 0..1: held halfway under reduced motion. */
function drunk(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : clamp01(frame.age / OFFERING_SECONDS);
}

/**
 * Offering of Blood (#5357, elite): the price, three droplets, and no
 * smoke. The pool drunk, when the caster gained energy: a vein forms for
 * this alone and three pale beads are drawn up it out of the pool into the
 * heart, the pool thinning behind them; the last arrives with the pulse
 * and the vein fades. Nothing is worn.
 */
export const OFFERING_OF_BLOOD: SkillSignature = capped({
  cast: priced(3, NO_SMOKE),
  impact: {
    life: () => OFFERING_SECONDS,
    paintGround(painter, frame) {
      const body = casterBody(frame);
      if (frame.age >= OFFERING_SECONDS || !frame.energy || body === undefined) {
        return;
      }
      paintPool(painter, body, 1, 1 - 0.7 * drunk(frame));
    },
    paintAir(painter, frame) {
      const body = casterBody(frame);
      if (frame.age >= OFFERING_SECONDS || !frame.energy || body === undefined) {
        return;
      }
      const k = drunk(frame);
      const gone = frame.reducedMotion ? 0 : clamp01((k - OFFERING_FADE) / (1 - OFFERING_FADE));
      paintVein(painter, body, VEIN, 1, (0.6 + 0.4 * k) * (1 - gone));
      const path = veinPath(body);
      for (let bead = 0; bead < OFFERING_BEADS; bead += 1) {
        paleBead(painter, veinAt(path, clamp01(1 - k * 1.3 + bead * 0.22)), 1.3, 1 - gone);
      }
      darkPulse(painter, path[0], 3, frame.reducedMotion ? 1 : k >= OFFERING_FADE ? 1 - gone : 0);
    },
    bounds: boundsAround,
  },
});

// --- The signets -------------------------------------------------------------------------

/** How long the agony runs out, s, and when it has thinned and gone. */
const AGONY_RUN = 0.3;
const AGONY_SECONDS = 0.9;

/** The agony's box: the nearby radius round the caster, from any foe inside it. */
function agonyBounds(x: number, y: number): Box {
  const reach = AREA_NEARBY * 2.2 + 24;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/**
 * Signet of Agony (#5357): no smoke at the hand, a signet is not a spell;
 * the price alone, one droplet, and the smoke gathers at the feet. The
 * agony: a smoke burst run along the ground from the caster's feet to the
 * nearby radius, under the bodies, and the hit's pin on every foe it hurt.
 * It runs whether or not it found one; its Bleeding is the cue's.
 */
export const SIGNET_OF_AGONY: SkillSignature = capped({
  cast: priced(1, GATHER),
  impact: {
    life: () => AGONY_SECONDS,
    paintGround(painter, frame) {
      const feet = frame.casterFeet;
      if (frame.age >= AGONY_SECONDS || feet === undefined) {
        return;
      }
      const run = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / AGONY_RUN));
      const alpha = frame.reducedMotion
        ? 1
        : 1 - clamp01((frame.age - AGONY_RUN) / (AGONY_SECONDS - AGONY_RUN));
      paintGroundBurst(painter, feet, AREA_NEARBY * run, seeded(frame.seed), alpha);
    },
    paintAir(painter, frame) {
      if (frame.age >= AGONY_SECONDS) {
        return;
      }
      for (const hit of bitten(frame)) {
        paintPin(painter, hit, airFade(frame));
      }
    },
    bounds: agonyBounds,
  },
});

/** The waiting thorn: its angle off the hand, rad, and its length, px. */
const WAIT_ANGLE = TURN * 0.5;
const WAIT_LONG = 5.2;
/** How long the spend's drop flies, s, and the beat's life. */
const SPEND_FLIGHT = 0.2;
const SPEND_SECONDS = 0.4;

/**
 * Signet of Suffering (#5357, elite): no smoke, no price; worn until spent,
 * one long thorn of smoke on the casting hand with a drop hanging from it.
 * No vein: it is not an enchantment. The spend, its own message with the
 * foe it bled among the hits: the drop flies from the hand ahead of the
 * take and bursts on the foe's chest, two drops falling.
 */
export const SIGNET_OF_SUFFERING: SkillSignature = capped({
  onBody: worn(
    (painter, frame, formed, alpha) => {
      thorn(painter, offHandOf(frame), WAIT_ANGLE, WAIT_LONG * formed, formed >= 1, alpha);
    },
    { elite: true },
  ),
  impact: {
    life: () => SPEND_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= SPEND_SECONDS) {
        return;
      }
      const bled = frame.hits.filter((hit) => hit.healed === 0 && !hit.marked);
      const flight = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / SPEND_FLIGHT));
      const after = frame.reducedMotion
        ? 0.5
        : clamp01((frame.age - SPEND_FLIGHT) / (SPEND_SECONDS - SPEND_FLIGHT));
      for (const hit of bled) {
        const chest = chestOf(hit);
        const hand = frame.caster;
        if (hand !== undefined && flight < 1) {
          const at = between(hand, chest, flight, 6 * Math.sin(flight * Math.PI));
          droplet(painter, at, 1.4, towards(hand, chest), 1, 1);
          continue;
        }
        darkPulse(painter, chest, 3, 1 - after);
        for (const side of [-1, 1]) {
          const at = { x: chest.x + side * 1.4, y: chest.y + 2 + 6 * after };
          droplet(painter, at, 0.9, { x: 0, y: 1 }, after, 1);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- The wells ---------------------------------------------------------------------------

/** Blood's heart: its half-width, px, how flat it lies, how long it takes to form and to beat, s. */
const HEART = 5;
/** How large the heart is as the well is placed, share of its size. */
const HEART_SEED = 0.2;
const HEART_FLAT = 0.62;
const HEART_FORM = 0.4;
const HEART_BEAT = 1.2;
/** How far out of the pool's rim Well of Power's gold edge runs, px. */
const WELL_GOLD_OUT = 2.5;

/** A well's heart: its dome's colour, its lit spot's (`undefined` for an unlit heart), its size of Blood's. */
export interface HeartLook {
  readonly dome: number;
  readonly lit: number | undefined;
  readonly size: number;
}

/** What a heart carries on its dome, `flat` of its depth: `cycle` 0..1 of its beat, held at 0.5 under reduced motion. */
export type HeartTell = (
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  flat: number,
  cycle: number,
) => void;

/** Blood's heart (#5357): maroon, lit on its upper left. */
const BLOOD_HEART: HeartLook = { dome: MAROON, lit: MAROON_LIT, size: 1 };

/** How flat a heart of `flat` lies: its depth for its width. */
export function heartDeep(flat: number): number {
  return HEART_FLAT * flat;
}

/** The heart in a well's centre: a shallow dome of `look`, lit on its upper left unless unlit, `flat` of its depth. */
function paintHeart(
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  look: HeartLook,
  flat = 1,
): void {
  if (alpha <= 0 || size <= 0) {
    return;
  }
  const deep = heartDeep(flat);
  painter.fillStyle(DARK_DEEP, 0.8 * alpha);
  painter.fillPoints(ellipse(at, size * 1.25, deep * 1.03), true);
  painter.fillStyle(look.dome, 0.95 * alpha);
  painter.fillPoints(ellipse(at, size, deep), true);
  if (look.lit === undefined) {
    return;
  }
  painter.fillStyle(look.lit, 0.8 * alpha);
  painter.fillPoints(
    ellipse({ x: at.x - size * 0.3, y: at.y - size * deep * 0.35 }, size * 0.4, 0.5),
    true,
  );
  painter.lineStyle(0.9, DARK_RIM, 0.35 * alpha);
  painter.strokePoints(arc(at, size * 1.25, deep, TURN * 0.52, TURN * 0.86, 6), false);
}

/** Well of Power's second gift: a pale bead on the dome. */
const POWER_BEAD: HeartTell = (painter, at, size, alpha, flat) => {
  paleBead(painter, { x: at.x + size * 0.35, y: at.y + size * heartDeep(flat) * 0.1 }, 1.1, alpha);
};

/**
 * A well (#5357): the renderer's violet pool and its wisps, whole, with the
 * heart of `look` forming in its centre and beating slowly, `tell` on it.
 * It flattens into the ground as the well goes. The study's threads to the
 * bodies inside are dropped: the frame has no bodies. `power` adds the gold
 * edge round the pool's rim for the first second.
 */
export function heartWell(look: HeartLook, tell: HeartTell, power = false): GroundAuraArt {
  const whole = HEART * look.size;
  return {
    paintGround(painter, frame) {
      if (frame.clock >= frame.endsAt) {
        return;
      }
      const since = frame.clock - frame.startedAt;
      const grown = frame.reducedMotion
        ? 1
        : HEART_SEED + (1 - HEART_SEED) * easeOut(clamp01(since / HEART_FORM));
      const cycle = frame.reducedMotion ? 0.5 : (since / HEART_BEAT) % 1;
      const beat = frame.reducedMotion ? 0 : Math.sin(cycle * TURN);
      const size = whole * grown * (1 + 0.06 * beat);
      paintHeart(painter, frame, size, 1, look);
      tell(painter, frame, size, 1, 1, cycle);
    },
    paintEdge(painter, frame) {
      const since = frame.clock - frame.startedAt;
      if (!power || frame.reducedMotion || frame.clock >= frame.endsAt || since >= ELITE_SECONDS) {
        return;
      }
      painter.lineStyle(1.2, ELITE_GOLD, 0.8 * (1 - since / ELITE_SECONDS));
      painter.strokeCircle(frame.x, frame.y, frame.radius + WELL_GOLD_OUT);
    },
    paintAftermath(painter, frame, alpha) {
      paintHeart(painter, frame, whole, alpha, look, alpha);
      tell(painter, frame, whole, alpha, alpha, 0.5);
    },
    // The heart lies in the renderer's own pool, which stays whole.
    poolShare: () => 1,
    aftermathSeconds: END_SECONDS,
    bounds: (x, y, radius) => {
      const reach = radius + WELL_GOLD_OUT + 4;
      return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
    },
  };
}

/** Well of Blood (#5357): the heart in the well's pool. */
export const WELL_OF_BLOOD: SkillSignature = { groundAura: heartWell(BLOOD_HEART, none) };

/** Well of Power (#5357, elite): the heart with a pale bead, and the gold edge round the rim. */
export const WELL_OF_POWER: SkillSignature = {
  groundAura: heartWell(BLOOD_HEART, POWER_BEAD, true),
};

export const DARK_GIFTS_SIGNATURES: SignatureTable = {
  // Blood Magic: self, ally and ground statuses (#5357).
  "necromancer.blood-renewal": BLOOD_RENEWAL,
  "necromancer.awaken-the-blood": AWAKEN_THE_BLOOD,
  "necromancer.cultists-fervor": CULTISTS_FERVOR,
  "necromancer.dark-bond": DARK_BOND,
  "necromancer.demonic-flesh": DEMONIC_FLESH,
  "necromancer.dark-fury": DARK_FURY,
  "necromancer.order-of-pain": ORDER_OF_PAIN,
  "necromancer.order-of-the-vampire": ORDER_OF_THE_VAMPIRE,
  "necromancer.blood-is-power": BLOOD_IS_POWER,
  "necromancer.blood-ritual": BLOOD_RITUAL,
  "necromancer.offering-of-blood": OFFERING_OF_BLOOD,
  "necromancer.signet-of-agony": SIGNET_OF_AGONY,
  "necromancer.signet-of-suffering": SIGNET_OF_SUFFERING,
  "necromancer.well-of-blood": WELL_OF_BLOOD,
  "necromancer.well-of-power": WELL_OF_POWER,
};
