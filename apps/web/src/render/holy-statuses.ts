/**
 * Smiting Prayers' hexes, removals and enchantments (#5352, ADR-0070), Monk
 * slice 2 of #5273 and the second of the Holy family, in #5331's language:
 * light that judges, gold on a warm dark edge with a white heart, no smoke
 * (docs/art/5273-holy-statuses-study.md). A Holy hex is a small gold brand
 * in the right shoulder slot over a stain at the feet, never a ring round
 * the body: the renderer's violet halo stays the read of "hexed". Every
 * other mark has a place of its own on the body (the feet, the rim, the
 * shoulders, the chest, the weapon hand), so three worn at once still read
 * as three, and none reaches past r+6, under the health bar.
 *
 * A reactive mark answers its trigger with the judgement beat: a thin ray
 * landing on the offender's feet. The trigger is logged under the status's
 * own skill id, with the offender among the hits; `caster` on that frame is
 * the enchanter or the hex's caster, not the wearer, so nothing is ever
 * drawn from it. The cast itself arrives under the same id as a `marked`
 * hit with no damage, and paints nothing.
 *
 * Timed marks form and leave with motes rising; maintained ones
 * (`endsAt === null`) ride the renderer's upkeep mote and have no end beat.
 * Zealot's Fire is the family's only ember. Every look is pure: the same
 * frame paints the same shapes. Under reduced motion each holds one still:
 * no flicker, no pulse, no glint slide, no flight.
 */

import {
  flashRing,
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_GOLD,
  HOLY_LIGHT,
  holyMotes,
  holyRay,
  pinFlash,
  rayBeat,
  shockRing,
} from "./holy-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  shoulder,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How long a mark takes to form after it lands, s: the study's 400 ms cast beat. */
const FORM_SECONDS = 0.4;
/** How long a timed mark's end beat plays, s. */
const END_SECONDS = 0.6;
/** How flat a mark on the ground lies: its depth for its width. */
const FLAT = 0.5;
/** The enchantment ring's brass, as the renderer draws it: Scourge Enchantment's brand is that ring. */
const RING_BRASS = 0xe8c27a;
/** Zealot's Fire's ember, at its flames' base and on its rays: the family's only one. */
const EMBER = 0xd8642a;

/**
 * How far it has formed on the body, 0..1: whole under reduced motion, and
 * whole for a maintained mark, which has no start to form from.
 */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** The end beat's frame: the look's own time held, its status still worn. */
export function lastOf(frame: OnBodyFrame): OnBodyFrame {
  return { ...frame, endsAt: null };
}

/** A gold line on its warm edge, with a white heart when `heart`. */
export function goldLine(
  painter: SignaturePainter,
  points: readonly Point[],
  closed: boolean,
  width: number,
  alpha: number,
  heart = false,
): void {
  painter.lineStyle(width + 1.2, HOLY_EDGE, 0.7 * alpha);
  painter.strokePoints([...points], closed);
  painter.lineStyle(width, HOLY_GOLD, alpha);
  painter.strokePoints([...points], closed);
  if (heart) {
    painter.lineStyle(Math.max(0.5, width * 0.4), HOLY_CORE, 0.9 * alpha);
    painter.strokePoints([...points], closed);
  }
}

/** A flat gold shape on its warm edge. */
export function goldShape(
  painter: SignaturePainter,
  points: readonly Point[],
  alpha: number,
): void {
  painter.fillStyle(HOLY_EDGE, 0.8 * alpha);
  painter.fillPoints(
    points.map((point) => ({ x: point.x, y: point.y + 0.7 })),
    true,
  );
  painter.fillStyle(HOLY_GOLD, alpha);
  painter.fillPoints([...points], true);
}

/**
 * A timed mark: `paint` draws it `formed` 0..1 and at `alpha`; its end beat
 * fades it while `motes` gold motes leave upward off `from`.
 */
export function timed(
  under: (painter: SignaturePainter, frame: OnBodyFrame, formed: number, alpha: number) => void,
  over: (painter: SignaturePainter, frame: OnBodyFrame, formed: number, alpha: number) => void,
  bounds: OnBodyArt["bounds"],
  motes: number,
  from: (frame: OnBodyFrame) => Point,
  end?: OnBodyEnd["paint"],
): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        under(painter, frame, formedOf(frame), 1);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        over(painter, frame, formedOf(frame), 1);
      }
    },
    bounds,
    end: {
      seconds: END_SECONDS,
      paint:
        end ??
        ((painter, frame, t) => {
          const last = lastOf(frame);
          under(painter, last, 1, 1 - t);
          over(painter, last, 1, 1 - t);
          if (!frame.reducedMotion) {
            holyMotes(painter, from(frame), motes, frame.radius * 0.5, frame.seed, t);
          }
        }),
    },
  };
}

/** A maintained mark: worn while it is kept, and no end beat (the upkeep mote is the renderer's). */
function kept(
  under: (painter: SignaturePainter, frame: OnBodyFrame, formed: number) => void,
  over: (painter: SignaturePainter, frame: OnBodyFrame, formed: number) => void,
  bounds: OnBodyArt["bounds"],
): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        under(painter, frame, formedOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        over(painter, frame, formedOf(frame));
      }
    },
    bounds,
  };
}

// --- The judgement beat ---------------------------------------------------

/** How long a judgement beat plays, s. */
export const JUDGE_SECONDS = 0.5;
/** The thin ray of a reaction, and the height it falls from, px. */
export const JUDGE_WIDTH = 3.5;
export const JUDGE_HEIGHT = 60;

/** The bodies a beat judges: those it hurt or knocked down. A cast's own `marked` hit is neither. */
function judged(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1 || hit.knocked);
}

/** How a beat's ground flash fades: full as its ray lands, gone by its end. */
export function beatFade(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01(frame.age / JUDGE_SECONDS);
}

/**
 * The judgement beat (#5352): a thin ray of `width` landing on each body the
 * mark judged, a small flash ring at its feet, `edge` its outer step; and
 * `extra` over each. Never from `frame.caster`, which is not the wearer.
 */
export function judgement(
  width: number,
  ring: number,
  edge = HOLY_EDGE,
  extra: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void = none,
): ImpactArt {
  return {
    life: () => JUDGE_SECONDS,
    paintGround(painter, frame) {
      for (const hit of judged(frame)) {
        flashRing(painter, hit.at, ring, 0.8 * beatFade(frame));
      }
    },
    paintAir(painter, frame) {
      for (const hit of judged(frame)) {
        holyRay(painter, hit.at, width, JUDGE_HEIGHT, rayBeat(frame), 1, edge);
        extra(painter, frame, hit);
      }
    },
    bounds: boundsAround,
  };
}

// --- Smite Hex and Smite Condition ------------------------------------------

/** The Holy cast light in the hand: a gold glow with a white heart, growing as the cast fills. */
export const HOLY_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    const { hand } = frame;
    painter.fillStyle(HOLY_EDGE, 0.3 + 0.2 * grow);
    painter.fillCircle(hand.x, hand.y, 3.4 + 2 * grow);
    painter.fillStyle(HOLY_LIGHT, 0.5 + 0.3 * grow);
    painter.fillCircle(hand.x, hand.y, 2.4 + 1.5 * grow);
    painter.fillStyle(HOLY_CORE, 0.9);
    painter.fillCircle(hand.x, hand.y, 1.2 + 0.6 * grow);
    const k = frame.reducedMotion ? 0.3 : (frame.clock * 1.5) % 1;
    holyMotes(painter, hand, 3, 4, frame.seed, k, 0.4 + 0.6 * grow);
  },
};

/** The burst's flash ring round each foe, px, and how long it sweeps out, s. */
const BURST_RING = 13;
const BURST_SECONDS = 0.3;

/**
 * Smite Hex (#5352): the removal is not in the frame (a `status-removed`
 * event is not counted), so only its burst is drawn: a crisp ring swept out
 * round each foe it hurt and a 3.5 u ray onto it. Nothing hurt, nothing drawn.
 */
export const SMITE_HEX: SkillSignature = capped({
  cast: HOLY_CAST,
  impact: {
    life: () => JUDGE_SECONDS,
    paintGround(painter, frame) {
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / BURST_SECONDS));
      for (const hit of judged(frame)) {
        flashRing(painter, hit.at, BURST_RING * (0.4 + 0.6 * t), beatFade(frame));
      }
    },
    paintAir(painter, frame) {
      for (const hit of judged(frame)) {
        holyRay(painter, hit.at, JUDGE_WIDTH, JUDGE_HEIGHT, rayBeat(frame));
      }
    },
    bounds: boundsAround,
  },
});

/** Smite Condition's low ring: wider and flatter than Smite Hex's, px. */
const BURN_OFF_RING = 18;
const BURN_OFF_FLAT = 0.3;

/**
 * Smite Condition (#5352): what is burnt off is not shattered. Its burst is
 * a low, wide flash running out along the ground round each foe it hurt,
 * trailing motes, and a 3 u sting of a ray.
 */
export const SMITE_CONDITION: SkillSignature = capped({
  cast: HOLY_CAST,
  impact: {
    life: () => JUDGE_SECONDS,
    paintGround(painter, frame) {
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / BURST_SECONDS));
      const alpha = beatFade(frame);
      for (const hit of judged(frame)) {
        const shape = ellipse(hit.at, BURN_OFF_RING * (0.3 + 0.7 * t), BURN_OFF_FLAT);
        painter.lineStyle(2.4, HOLY_EDGE, 0.5 * alpha);
        painter.strokePoints(shape, true);
        painter.lineStyle(1.2, HOLY_LIGHT, 0.9 * alpha);
        painter.strokePoints(shape, true);
      }
    },
    paintAir(painter, frame) {
      for (const [index, hit] of judged(frame).entries()) {
        holyRay(painter, hit.at, 3, JUDGE_HEIGHT, rayBeat(frame));
        if (!frame.reducedMotion) {
          const k = clamp01(frame.age / JUDGE_SECONDS);
          holyMotes(painter, hit.at, 6, BURN_OFF_RING * 0.6, frame.seed + index, k);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- The three Scourges: a brand in the shoulder slot over a stain ---------

/** The stain under a hexed body's feet: its half-width, radii. */
const STAIN = 0.9;
/** A brand's half-size, radii: its glyph is 0.6 r across. */
export const BRAND = 0.3;
/** How many motes leave a brand at its end. */
export const BRAND_MOTES = 6;

/** The brand's place: the right shoulder slot, the hex's since Mark of Rodgort. */
export function brandAt(frame: OnBodyFrame): Point {
  return shoulder(frame.at, frame.radius, frame.tall, 1);
}

/** The faint stain the brand stands over, grown `formed` of the way. */
export function paintStain(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  painter.fillStyle(HOLY_EDGE, 0.22 * alpha);
  painter.fillPoints(ellipse(frame.at, frame.radius * STAIN * formed, FLAT), true);
}

/** A Scourge: its stain, and its `glyph` grown from the slot's centre, `size` px half across. */
function scourge(
  glyph: (painter: SignaturePainter, at: Point, size: number, alpha: number) => void,
): SkillSignature {
  return {
    onBody: timed(
      (painter, frame, formed, alpha) => {
        paintStain(painter, frame, formed, alpha);
      },
      (painter, frame, formed, alpha) => {
        glyph(painter, brandAt(frame), frame.radius * BRAND * formed, alpha);
      },
      bodyBounds(1.05, 7),
      BRAND_MOTES,
      brandAt,
    ),
  };
}

/** Scourge Healing's glyph: a plus struck through by a diagonal, the heal denied. */
function struckPlus(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  goldLine(
    painter,
    [
      { x: at.x - size, y: at.y },
      { x: at.x + size, y: at.y },
    ],
    false,
    1.3,
    alpha,
  );
  goldLine(
    painter,
    [
      { x: at.x, y: at.y - size },
      { x: at.x, y: at.y + size },
    ],
    false,
    1.3,
    alpha,
  );
  goldLine(
    painter,
    [
      { x: at.x - size * 0.9, y: at.y + size * 0.9 },
      { x: at.x + size * 0.9, y: at.y - size * 0.9 },
    ],
    false,
    0.9,
    alpha,
    true,
  );
}

/** Scourge Sacrifice's glyph: a drop-point under two bars, "twice". */
function barredDrop(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  const drop = { x: at.x, y: at.y + size * 0.35 };
  goldShape(
    painter,
    [
      { x: drop.x, y: drop.y - size * 0.75 },
      { x: drop.x + size * 0.45, y: drop.y + size * 0.1 },
      { x: drop.x, y: drop.y + size * 0.6 },
      { x: drop.x - size * 0.45, y: drop.y + size * 0.1 },
    ],
    alpha,
  );
  for (const up of [0.85, 0.55]) {
    goldLine(
      painter,
      [
        { x: at.x - size * 0.7, y: at.y - size * up },
        { x: at.x + size * 0.7, y: at.y - size * up },
      ],
      false,
      0.9,
      alpha,
    );
  }
}

/** Scourge Enchantment's glyph: the brass enchantment ring, pierced from above by a gold spike. */
function piercedRing(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  const ring = { x: at.x, y: at.y + size * 0.25 };
  painter.lineStyle(1.9, HOLY_EDGE, 0.7 * alpha);
  painter.strokeCircle(ring.x, ring.y, size * 0.6);
  painter.lineStyle(1, RING_BRASS, alpha);
  painter.strokeCircle(ring.x, ring.y, size * 0.6);
  goldShape(
    painter,
    [
      { x: at.x - size * 0.22, y: at.y - size },
      { x: at.x + size * 0.22, y: at.y - size },
      { x: at.x, y: ring.y + size * 0.45 },
    ],
    alpha,
  );
  painter.fillStyle(HOLY_CORE, alpha);
  painter.fillCircle(at.x, ring.y + size * 0.4, 0.6);
}

/** Scourge Healing (#5352): its bite judges the healer. */
export const SCOURGE_HEALING: SkillSignature = capped({
  ...scourge(struckPlus),
  impact: judgement(JUDGE_WIDTH, 9),
});

/** Scourge Sacrifice (#5352): its doubled loss comes inside another skill's sacrifice, so no beat. */
export const SCOURGE_SACRIFICE: SkillSignature = scourge(barredDrop);

/** Scourge Enchantment (#5352): its bite judges the enchanter. */
export const SCOURGE_ENCHANTMENT: SkillSignature = capped({
  ...scourge(piercedRing),
  impact: judgement(JUDGE_WIDTH, 9),
});

// --- Balthazar's Aura: a wheel of flat gold tongues at the feet ------------

const TONGUES = 12;
/** The tongues' reach, radii, at rest and at a pulse. */
const TONGUE_REACH = 1.4;
const TONGUE_PULSE = 1.55;
/** The reach ring on the ground, px: the aura's adjacent range. */
const AURA_REACH = 40;
/** How often it pulses, and how long a pulse shows, s. */
const AURA_PERIOD = 1;
const AURA_PULSE = 0.3;

/** How far into a pulse the aura is, 1 at its peak and 0 between: none under reduced motion. */
function auraPulse(frame: OnBodyFrame): number {
  if (frame.reducedMotion) {
    return 0;
  }
  const into = elapsed(frame) % AURA_PERIOD;
  return into < AURA_PULSE ? 1 - into / AURA_PULSE : 0;
}

/** The tongues behind (`front` false) or before the body, and the reach ring with the rear ones. */
function paintWheel(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  front: boolean,
): void {
  const pulse = auraPulse(frame);
  if (!front) {
    painter.lineStyle(1, HOLY_EDGE, (0.3 + 0.3 * pulse) * alpha * formed);
    painter.strokePoints(ellipse(frame.at, AURA_REACH * formed, FLAT), true);
    painter.lineStyle(0.6, HOLY_LIGHT, (0.3 + 0.5 * pulse) * alpha * formed);
    painter.strokePoints(ellipse(frame.at, AURA_REACH * formed, FLAT), true);
  }
  const reach =
    frame.radius * (0.7 + (TONGUE_REACH + (TONGUE_PULSE - TONGUE_REACH) * pulse - 0.7) * formed);
  const spin = frame.reducedMotion ? 0 : elapsed(frame) * 0.4;
  for (let tongue = 0; tongue < TONGUES; tongue += 1) {
    const angle = spin + (TURN * tongue) / TONGUES;
    if (Math.sin(angle) >= 0 !== front) {
      continue;
    }
    const at = (share: number, turn = 0): Point => ({
      x: frame.at.x + Math.cos(angle + turn) * reach * share,
      y: frame.at.y + Math.sin(angle + turn) * reach * share * FLAT,
    });
    const shape = [at(0.62, -0.18), at(1), at(0.62, 0.18)];
    painter.fillStyle(HOLY_EDGE, 0.7 * alpha);
    painter.fillPoints(
      shape.map((point) => ({ x: point.x, y: point.y + 0.6 })),
      true,
    );
    painter.fillStyle(pulse > 0 ? HOLY_LIGHT : HOLY_GOLD, (0.75 + 0.25 * pulse) * alpha);
    painter.fillPoints(shape, true);
  }
}

/** Balthazar's Aura (#5352): each pulse judges every foe it hurt with a 3 u ray. */
export const BALTHAZARS_AURA: SkillSignature = capped({
  onBody: timed(
    (painter, frame, formed, alpha) => {
      paintWheel(painter, frame, formed, alpha, false);
    },
    (painter, frame, formed, alpha) => {
      paintWheel(painter, frame, formed, alpha, true);
    },
    bodyBounds(0, AURA_REACH + 2),
    8,
    (frame) => frame.at,
    (painter, frame, t) => {
      // The tongues shrink back into the feet and the ring thins out.
      const last = lastOf(frame);
      const shrink = frame.reducedMotion ? 1 : 1 - t;
      paintWheel(painter, last, shrink, 1 - t, false);
      paintWheel(painter, last, shrink, 1 - t, true);
      if (!frame.reducedMotion) {
        holyMotes(painter, frame.at, 8, frame.radius * 0.6, frame.seed, t);
      }
    },
  ),
  impact: judgement(3, 8),
});

// --- Balthazar's Spirit: three small flames at the heart --------------------

/** A small flame at `at`, `tall` px, gold with a white core and the warm edge; `base` its foot's colour. */
function flame(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  sway: number,
  alpha: number,
  base = HOLY_EDGE,
): void {
  const wide = tall * 0.38;
  const tip = { x: at.x + sway * tall * 0.25, y: at.y - tall };
  const shape = [
    { x: at.x - wide, y: at.y },
    { x: at.x - wide * 0.6, y: at.y - tall * 0.5 },
    tip,
    { x: at.x + wide * 0.6, y: at.y - tall * 0.5 },
    { x: at.x + wide, y: at.y },
    { x: at.x, y: at.y + wide * 0.5 },
  ];
  painter.fillStyle(base, 0.85 * alpha);
  painter.fillPoints(
    shape.map((point) => ({ x: point.x, y: point.y + 0.6 })),
    true,
  );
  painter.fillStyle(HOLY_GOLD, alpha);
  painter.fillPoints(shape, true);
  painter.fillStyle(HOLY_CORE, 0.95 * alpha);
  painter.fillTriangle(
    at.x - wide * 0.35,
    at.y - tall * 0.1,
    at.x + wide * 0.35,
    at.y - tall * 0.1,
    at.x + sway * tall * 0.15,
    at.y - tall * 0.65,
  );
}

/** How a flame sways at `clock`, -1..1: still under reduced motion. */
function swayOf(frame: OnBodyFrame, index: number): number {
  return frame.reducedMotion ? 0 : Math.sin(frame.clock * 7 + index * 2.1 + frame.seed);
}

/** Balthazar's Spirit (#5352, maintained): its trigger brings only energy, so it has no beat. */
export const BALTHAZARS_SPIRIT: SkillSignature = {
  onBody: kept(
    none,
    (painter, frame, formed) => {
      const heart = upBody(frame, 0.55);
      const tall = Math.max(3.5, frame.radius * 0.35) * (0.3 + 0.7 * formed);
      const spots = [
        { x: 0, y: -tall * 0.35, size: 1 },
        { x: -tall * 0.55, y: tall * 0.2, size: 0.8 },
        { x: tall * 0.55, y: tall * 0.2, size: 0.8 },
      ];
      for (const [index, spot] of spots.entries()) {
        const flicker = frame.reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(frame.clock * 11 + index);
        flame(
          painter,
          { x: heart.x + spot.x, y: heart.y + spot.y },
          tall * spot.size * flicker,
          swayOf(frame, index),
          0.3 + 0.7 * formed,
        );
      }
    },
    bodyBounds(0.6, 4),
  ),
};

// --- Shield of Judgment: five panes of light across the shoulders ----------

/** The panes: radii across from the middle, and their height, radii. The middle is tallest. */
const PANES = [
  { side: 0, tall: 0.5, order: 0 },
  { side: -0.42, tall: 0.42, order: 1 },
  { side: 0.42, tall: 0.42, order: 1 },
  { side: -0.8, tall: 0.32, order: 2 },
  { side: 0.8, tall: 0.32, order: 2 },
] as const;
/** The shoulders' height, a share of the body's; how far the arc bows up at the middle, radii. */
const SHIELD_UP = 0.78;
const SHIELD_BOW = 0.18;

/** The arc of panes, each formed in turn from the middle out, `fade` taking the outer ones first. */
function paintShield(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  fade = 0,
): void {
  const r = frame.radius;
  for (const pane of PANES) {
    const own = clamp01(0.2 + formed * 3 - pane.order) * clamp01(1 - fade * 3 + (2 - pane.order));
    if (own <= 0) {
      continue;
    }
    const shoulders = upBody(frame, SHIELD_UP, pane.side);
    const foot = { x: shoulders.x, y: shoulders.y - SHIELD_BOW * r * (1 - pane.side * pane.side) };
    const tall = pane.tall * r * own;
    const half = r * 0.17;
    const shape = [
      { x: foot.x - half, y: foot.y },
      { x: foot.x - half * 0.8, y: foot.y - tall },
      { x: foot.x, y: foot.y - tall - half * 0.6 },
      { x: foot.x + half * 0.8, y: foot.y - tall },
      { x: foot.x + half, y: foot.y },
    ];
    painter.fillStyle(HOLY_LIGHT, 0.45 * alpha * own);
    painter.fillPoints(shape, true);
    goldLine(painter, shape, true, 0.8, alpha * own);
    painter.lineStyle(0.6, HOLY_CORE, 0.9 * alpha * own);
    painter.lineBetween(foot.x, foot.y - 0.5, foot.x, foot.y - tall);
  }
}

/** How big Shield of Judgment's shock ring grows, px, and over how long, s. */
const SHIELD_SHOCK = 18;
const SHIELD_SHOCK_SECONDS = 0.3;

/** Shield of Judgment (#5352, elite): the attacker takes a 6 u ray and a shock ring, and is pinned if knocked. */
export const SHIELD_OF_JUDGMENT: SkillSignature = capped({
  onBody: timed(
    none,
    (painter, frame, formed, alpha) => {
      paintShield(painter, frame, formed, alpha);
    },
    bodyBounds(1, 6),
    8,
    (frame) => upBody(frame, SHIELD_UP),
    (painter, frame, t) => {
      // The panes thin and fade, the outer ones first.
      paintShield(painter, lastOf(frame), 1, 1 - t, frame.reducedMotion ? 0 : t);
      if (!frame.reducedMotion) {
        holyMotes(painter, upBody(frame, SHIELD_UP), 8, frame.radius * 0.5, frame.seed, t);
      }
    },
  ),
  impact: judgement(6, 12, HOLY_EDGE, (painter, frame, hit) => {
    const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / SHIELD_SHOCK_SECONDS));
    shockRing(painter, chestOf(hit), SHIELD_SHOCK * (0.5 + 0.5 * t), beatFade(frame));
    if (hit.knocked) {
      pinFlash(painter, hit.at, beatFade(frame));
    }
  }),
});

// --- Reversal of Damage: a mirror pane before the chest ---------------------

/** The pane's height up the body, and its half-width and half-height, radii. */
export const MIRROR_UP = 0.5;
const MIRROR_WIDE = 0.45;
const MIRROR_TALL = 0.25;
/** How long its glint takes to cross, s. */
const MIRROR_GLINT_SECONDS = 2.5;
/** Its splinters as it is spent: how many, and how far they fly, radii. */
const SPLINTERS = 5;
const SPLINTER_REACH = 0.9;

/** The rhombus of a pane at the chest, `w` and `h` px half across and half tall. */
export function paneOf(frame: OnBodyFrame, w: number, h: number): Point[] {
  const c = upBody(frame, MIRROR_UP);
  return [
    { x: c.x - w, y: c.y },
    { x: c.x, y: c.y - h },
    { x: c.x + w, y: c.y },
    { x: c.x, y: c.y + h },
  ];
}

/** A pane of gold glass at the chest, `w` and `h` px half across and half tall, a white glint line crossing it. */
export function paintPane(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  w: number,
  h: number,
  formed: number,
  alpha: number,
): void {
  const pane = paneOf(frame, w, h);
  painter.fillStyle(HOLY_LIGHT, 0.3 * alpha);
  painter.fillPoints(pane, true);
  goldLine(painter, pane, true, 0.8, alpha);
  const c = upBody(frame, MIRROR_UP);
  const across = frame.reducedMotion
    ? 0.35
    : (elapsed(frame) / MIRROR_GLINT_SECONDS + noise(frame.seed, 2310)) % 1;
  const x = c.x - w + 2 * w * across;
  const half = h * (1 - Math.abs(2 * across - 1)) * 0.8;
  painter.lineStyle(0.7, HOLY_CORE, 0.9 * alpha * formed);
  painter.lineBetween(x - half * 0.4, c.y + half, x + half * 0.4, c.y - half);
}

/** A pane spent: splinters flying out of the chest and fading, `t` 0..1; at rest under reduced motion. */
export function paintSplinters(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const c = upBody(frame, MIRROR_UP);
  const out = frame.reducedMotion ? 0.3 : easeOut(t);
  for (let splinter = 0; splinter < SPLINTERS; splinter += 1) {
    const angle = TURN * ((splinter + noise(frame.seed, 2320 + splinter) * 0.5) / SPLINTERS);
    const at = {
      x: c.x + Math.cos(angle) * frame.radius * SPLINTER_REACH * out,
      y: c.y + Math.sin(angle) * frame.radius * SPLINTER_REACH * out * 0.7,
    };
    const tip = { x: at.x + Math.cos(angle) * 2.5, y: at.y + Math.sin(angle) * 1.8 };
    goldLine(painter, [at, tip], false, 0.8, 1 - t);
  }
}

/** Reversal of Damage (#5352): the source of the hit it turns takes the ray. Spent, it splinters. */
export const REVERSAL_OF_DAMAGE: SkillSignature = capped({
  onBody: timed(
    none,
    (painter, frame, formed, alpha) => {
      const size = frame.radius * formed;
      paintPane(painter, frame, size * MIRROR_WIDE, size * MIRROR_TALL, formed, alpha);
    },
    bodyBounds(0.6, 4),
    0,
    (frame) => upBody(frame, MIRROR_UP),
    paintSplinters,
  ),
  impact: judgement(JUDGE_WIDTH, 9),
});

// --- Zealot's Fire: a brazier of upright flames before the feet ------------

const BRAZIER_FLAMES = 5;
/** Where the flames stand on the feet ellipse: the front arc, rad. */
const BRAZIER_ARC = 2.2;

/** The brazier, `formed` lit, `low` its flames' height share (guttering at the end). */
function paintBrazier(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  low = 1,
): void {
  const r = frame.radius;
  for (let index = 0; index < BRAZIER_FLAMES; index += 1) {
    const angle = Math.PI / 2 + BRAZIER_ARC * (index / (BRAZIER_FLAMES - 1) - 0.5);
    const foot = {
      x: frame.at.x + Math.cos(angle) * r * 0.9,
      y: frame.at.y + Math.sin(angle) * r * 0.9 * FLAT,
    };
    const flicker = frame.reducedMotion
      ? 1
      : 0.85 + 0.15 * Math.sin(frame.clock * 9 + index * 1.7 + frame.seed);
    const tall = r * (index % 2 === 0 ? 0.42 : 0.34) * formed * flicker * low;
    flame(painter, foot, Math.max(0.5, tall), swayOf(frame, index), alpha, EMBER);
  }
}

/** Zealot's Fire (#5352): each foe its splash hurt takes an ember-edged 3 u ray. */
export const ZEALOTS_FIRE: SkillSignature = capped({
  onBody: timed(
    (painter, frame, formed, alpha) => {
      paintBrazier(painter, frame, formed, alpha);
    },
    none,
    bodyBounds(1, 6),
    5,
    (frame) => frame.at,
    (painter, frame, t) => {
      // The flames gutter to 0.4 and go out.
      paintBrazier(painter, lastOf(frame), 1, 1 - t, frame.reducedMotion ? 1 : 1 - 0.6 * t);
      if (!frame.reducedMotion) {
        holyMotes(painter, frame.at, 5, frame.radius * 0.6, frame.seed, t);
      }
    },
  ),
  impact: judgement(3, 8, EMBER),
});

// --- Retribution: a crown of thorns standing out from the rim ---------------

const THORNS = 8;
/** The rim's height up the body; how far the thorns stand from and to, radii and px past the rim. */
export const RIM_UP = 0.45;
const THORN_FROM = 1.04;
export const THORN_PAST = 5;
/** How deep the rim lies: the thorns' ring seen from above. */
const RIM_DEEP = 0.55;

/** `count` thorns, `spread` rad half across, behind (`front` false) or before the body, risen `formed` from the rim. */
export function paintThorns(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  front: boolean,
  alpha = 1,
  count = THORNS,
  spread = 0.12,
): void {
  const c = upBody(frame, RIM_UP);
  const r = frame.radius;
  for (let thorn = 0; thorn < count; thorn += 1) {
    const angle = (TURN * (thorn + 0.5)) / count;
    if (Math.sin(angle) >= 0 !== front) {
      continue;
    }
    const at = (out: number, turn = 0): Point => ({
      x: c.x + Math.cos(angle + turn) * out,
      y: c.y + Math.sin(angle + turn) * out * RIM_DEEP,
    });
    const base = r * THORN_FROM;
    const tip = at(base + THORN_PAST * formed);
    const shape = [at(base, -spread), tip, at(base, spread)];
    goldShape(painter, shape, alpha);
    painter.fillStyle(HOLY_CORE, 0.95 * alpha);
    painter.fillCircle(tip.x, tip.y, 0.6);
  }
}

/** Retribution (#5352, maintained): each attacker takes the thin 3 u ray. */
export const RETRIBUTION: SkillSignature = capped({
  onBody: kept(
    (painter, frame, formed) => {
      paintThorns(painter, frame, formed, false);
    },
    (painter, frame, formed) => {
      paintThorns(painter, frame, formed, true);
    },
    bodyBounds(1.04, THORN_PAST + 2),
  ),
  impact: judgement(3, 8),
});

// --- Strength of Honor: a gold disc on the weapon hand ----------------------

/** The weapon hand: a share of the height up, radii out to the right. */
export const HAND_UP = 0.5;
export const HAND_SIDE = 0.95;
/** The disc's radius, radii; its motes' lap, s. */
export const DISC = 0.3;
const HONOR_MOTE_SECONDS = 1.6;

/** A gold disc of light at `at`, `size` px round, on its warm edge. */
export function goldDisc(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(HOLY_EDGE, 0.85 * alpha);
  painter.fillCircle(at.x, at.y + 0.5, size + 0.7);
  painter.fillStyle(HOLY_GOLD, alpha);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(HOLY_CORE, 0.9 * alpha);
  painter.fillCircle(at.x - size * 0.25, at.y - size * 0.25, size * 0.35);
}

/**
 * Strength of Honor (#5352, maintained): its bonus lands inside the wearer's
 * own swing, so it has no impact; the lit hand is all.
 */
export const STRENGTH_OF_HONOR: SkillSignature = {
  onBody: kept(
    none,
    (painter, frame, formed) => {
      const hand = upBody(frame, HAND_UP, HAND_SIDE);
      goldDisc(painter, hand, frame.radius * DISC * formed, 1);
      // Three motes rising off it, no higher than the shoulder.
      // Maintained, it has no start: the motes run on the match clock.
      const k = frame.reducedMotion ? 0.4 : (frame.clock / HONOR_MOTE_SECONDS) % 1;
      const reach = frame.tall * (0.85 - HAND_UP) * 0.45;
      holyMotes(painter, hand, 3, reach, frame.seed, k, formed);
    },
    bodyBounds(HAND_SIDE + DISC, 4),
  ),
};

export const HOLY_STATUSES_SIGNATURES: SignatureTable = {
  // Smiting Prayers: hexes, removals and enchantments (#5352).
  "monk.smite-hex": SMITE_HEX,
  "monk.smite-condition": SMITE_CONDITION,
  "monk.scourge-healing": SCOURGE_HEALING,
  "monk.scourge-sacrifice": SCOURGE_SACRIFICE,
  "monk.scourge-enchantment": SCOURGE_ENCHANTMENT,
  "monk.balthazars-aura": BALTHAZARS_AURA,
  "monk.balthazars-spirit": BALTHAZARS_SPIRIT,
  "monk.shield-of-judgment": SHIELD_OF_JUDGMENT,
  "monk.reversal-of-damage": REVERSAL_OF_DAMAGE,
  "monk.zealots-fire": ZEALOTS_FIRE,
  "monk.retribution": RETRIBUTION,
  "monk.strength-of-honor": STRENGTH_OF_HONOR,
};
