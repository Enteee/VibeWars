/**
 * Curses, the casting curses (#5376, ADR-0070), Necromancer slice 3B of
 * #5273, in the language of the attack curses (#5374) and the Blood hexes
 * (docs/art/5273-dark-casting-study.md).
 * Each curse is a Dark hex: the leech at the hex slot and the pool at the
 * feet, as `dark-statuses.ts` draws them, and a mark of its own where the
 * thing it taxes comes from. The voice is the throat: the gag, the bell and
 * the lungs' pipe. The mind is the brow: Atrophy's band and the dread's
 * hood. The energy is the belt, the hip on the shield side: the vial. The
 * soul is the chest: the knot and the lungs' lobes. What lands next is the
 * rim on the slot's flank: Soul Barbs' spines. The cold runs down the spine
 * from the nape: the rime.
 * A curse answers its trigger with #5374's snap, inward, on the body the
 * trigger hurt: Soul Bind's is the healer, never the bearer. Nothing is drawn
 * from `caster`. The cast arrives under the same id as a `marked` hit with no
 * damage, and paints nothing. Energy is pale, never blue; maroon is only the
 * lungs' ulcers and the cough. Nothing reaches past r+6, the spines past r+4.
 * Under reduced motion every mark holds a still and a snap its mid frame.
 */

import {
  chestOf,
  perchOf,
  sliver,
  snap,
  snapBeat,
  SNAP_SECONDS,
  strikeSide,
} from "./dark-curses.js";
import { paleBead } from "./dark-gifts.js";
import { arc, bitten, DARK_CAST, hex, type MarkEnd, smokeLine, wearerOf } from "./dark-statuses.js";
import {
  across,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  droplet,
  MAROON,
  MAROON_DEEP,
  MAROON_LIT,
  moved,
  towards,
} from "./dark-strikes.js";
import {
  boundsAround,
  capped,
  clamp01,
  easeOut,
  elapsed,
  none,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

// --- The places ------------------------------------------------------------------

/**
 * The study's places are radii from the body's middle, up negative. The
 * renderer stands the body on its feet: the middle sits this share of the
 * height up, and a radius up the study is this share of the height, so the
 * study's chest is #5374's and its hex slot the leech's.
 */
const PLACE_MIDDLE = 0.475;
const PLACE_RISE = 0.5;

/** The study's place `side` radii across and `down` radii down from the middle. */
function placeOf(frame: OnBodyFrame, side: number, down: number): Point {
  return upBody(frame, PLACE_MIDDLE - PLACE_RISE * down, side);
}

/** The throat, under the chin, where a shout leaves. */
export function throatOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0, -0.52);
}

/** The brow, the top of the head, where the mind is. */
export function browOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0, -0.8);
}

/** The side the shield hand is on: the belt's, mirrored with the facing as #5374's. */
function shieldSide(frame: OnBodyFrame): 1 | -1 {
  return strikeSide(frame) === 1 ? -1 : 1;
}

/** The belt, the hip on the shield side, where the energy hangs. */
export function beltOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.38 * shieldSide(frame), 0.42);
}

/** The nape, the top of the spine, on the slot's side. */
function napeOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.2, -0.62);
}

/** The waist the rime runs down to. */
function waistOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.28, 0.55);
}

/** Where a straight lit edge runs: the rule every mark on the body keeps along its top. */
function litEdge(painter: SignaturePainter, from: Point, to: Point, width: number, alpha: number) {
  painter.lineStyle(width, DARK_RIM, 0.75 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
}

/** `p` turned `angle` rad about `about`. */
function turned(p: Point, about: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - about.x;
  const dy = p.y - about.y;
  return { x: about.x + dx * cos - dy * sin, y: about.y + dx * sin + dy * cos };
}

/** An ellipse's outline round `at`, `wide` and `deep` px. */
function oval(at: Point, wide: number, deep: number): Point[] {
  return ellipse(at, wide, deep / wide);
}

/** A ring round `at`, `wide` and `deep` px, its deep band, its smoke and the lit top arc. */
function ring(
  painter: SignaturePainter,
  at: Point,
  wide: number,
  deep: number,
  band: number,
  alpha: number,
): void {
  painter.lineStyle(band, DARK_DEEP, 0.95 * alpha);
  painter.strokePoints(oval(at, wide, deep), true);
  painter.lineStyle(band * 0.45, DARK_SMOKE, 0.9 * alpha);
  painter.strokePoints(oval(at, wide, deep), true);
}

// --- The energy: the vial ------------------------------------------------------------

/** The flask's half-width and half-height, px. */
const VIAL_WIDE = 2.4;
const VIAL_DEEP = 3.1;
/** How far Depravity's vial leans, rad, and slides out, px. */
const VIAL_LEAN = (28 * Math.PI) / 180;
const VIAL_SLIDE = 1.2;
/** How often the drained vial drips, match clock s, and how far its bead falls, px below the belt. */
const DRIP_EVERY = 1.2;
const DRIP_FROM = 3.6;
const DRIP_TO = 8.5;

/**
 * The vial at `belt`: a small smoke flask, deep, its neck and shoulder lit,
 * the energy a pale fill `fill` of it high. `tilt` 0..1 leans it outward,
 * toward `side`, and cracks it, a bead held at the crack's lip.
 */
function paintVial(
  painter: SignaturePainter,
  belt: Point,
  side: 1 | -1,
  fill: number,
  formed: number,
  tilt: number,
  alpha: number,
): void {
  if (formed <= 0 || alpha <= 0) {
    return;
  }
  const wide = VIAL_WIDE * formed;
  const deep = VIAL_DEEP * formed;
  const c = { x: belt.x + side * tilt * VIAL_SLIDE, y: belt.y + deep * 0.2 };
  const lean = (p: Point): Point => turned(p, c, side * tilt * VIAL_LEAN);
  painter.fillStyle(DARK_DEEP, 0.55 * alpha);
  painter.fillPoints(oval(c, wide * 1.25, deep * 1.2).map(lean), true);
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillPoints(oval(c, wide, deep).map(lean), true);
  const top = c.y + deep - 2 * deep * Math.min(1, fill);
  const bottom = c.y + deep * 0.92;
  if (fill > 0 && bottom > top) {
    const w = wide * 0.78;
    painter.fillStyle(DARK_PULSE, 0.8 * alpha);
    painter.fillPoints(
      [
        { x: c.x - w, y: top },
        { x: c.x + w, y: top },
        { x: c.x + w, y: bottom },
        { x: c.x - w, y: bottom },
      ].map(lean),
      true,
    );
    const left = lean({ x: c.x - w, y: top });
    const right = lean({ x: c.x + w, y: top });
    painter.lineStyle(0.4, 0xffffff, 0.7 * alpha);
    painter.lineBetween(left.x, left.y, right.x, right.y);
  }
  // The neck, and the lit shoulder.
  const neck = c.y - deep;
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillPoints(
    [
      { x: c.x - wide * 0.38, y: neck - 1.6 * formed },
      { x: c.x + wide * 0.38, y: neck - 1.6 * formed },
      { x: c.x + wide * 0.38, y: neck + 0.2 * formed },
      { x: c.x - wide * 0.38, y: neck + 0.2 * formed },
    ].map(lean),
    true,
  );
  const shoulderFrom = lean({ x: c.x - wide * 0.7, y: c.y - deep * 0.55 });
  const shoulderTo = lean({ x: c.x - wide * 0.1, y: c.y - deep * 0.92 });
  litEdge(painter, shoulderFrom, shoulderTo, 0.6, alpha);
  if (tilt > 0) {
    // Depravity's crack, a lit zigzag down its outer side, the bead at its lip.
    const crack = [
      { x: c.x + side * wide * 0.5, y: c.y - deep * 0.1 },
      { x: c.x + side * wide * 0.2, y: c.y + deep * 0.25 },
      { x: c.x + side * wide * 0.55, y: c.y + deep * 0.55 },
    ].map(lean);
    painter.lineStyle(1.2, DARK_DEEP, 0.95 * alpha);
    painter.strokePoints(crack, false);
    painter.lineStyle(0.45, DARK_RIM, 0.8 * tilt * alpha);
    painter.strokePoints(crack, false);
    const lip = crack[2] ?? c;
    paleBead(painter, { x: lip.x + side * 0.6, y: lip.y + 0.4 }, 0.9, alpha);
  }
}

/** The drained vial's bead, `t` 0..1 of its fall from the vial's foot, thinning as it goes. */
function paintDrip(painter: SignaturePainter, belt: Point, t: number, alpha: number): void {
  const at = { x: belt.x, y: belt.y + DRIP_FROM + (DRIP_TO - DRIP_FROM) * t };
  paleBead(painter, at, 1.1 * (1 - t * 0.5), (1 - t * 0.6) * alpha);
}

/** How far through its drip the vial is, 0..1, on the match clock: held mid-fall under reduced motion. */
function dripOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 0.5 : (frame.clock % DRIP_EVERY) / DRIP_EVERY;
}

/** The draining vial: its fill sinks and a bead drips every 1.2 s, cycling, since the frame has no energy. */
function paintDraining(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const belt = beltOf(frame);
  const t = dripOf(frame);
  paintVial(painter, belt, shieldSide(frame), 0.9 - 0.35 * t, formed, 0, alpha);
  if (formed >= 1) {
    paintDrip(painter, belt, t, alpha);
  }
}

/** The draining vial's end: it fades where it hangs and its last bead falls. */
const DRAINED: MarkEnd = (painter, frame, t) => {
  const belt = beltOf(frame);
  paintVial(painter, belt, shieldSide(frame), 0.55, 1, 0, 1 - t);
  paintDrip(painter, belt, frame.reducedMotion ? 0.5 : t, 1 - t);
};

/** Malaise (#5376): the leech and the draining vial at the belt. Worn only. */
export const MALAISE: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintDraining, { end: DRAINED }),
};

// --- Wither: the vial and the shrivel ---------------------------------------------------

/** The shrivel's three tendrils: their way from the chest and their reach, radii. */
const SHRIVEL: readonly (readonly [number, number, number])[] = [
  [-0.55, 0.35, 0.78],
  [0.5, 0.25, 0.7],
  [-0.1, 0.72, 0.62],
];

/** Three thin dry tendrils across the torso from the chest, deep with a lit thread. */
function paintShrivel(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const chest = chestOf(frame);
  for (const [dx, dy, reach] of SHRIVEL) {
    const d = towards(chest, { x: chest.x + dx, y: chest.y + dy });
    const side = across(d);
    const points = [chest];
    for (let step = 1; step <= 3; step += 1) {
      const at = moved(chest, d, (frame.radius * reach * formed * step) / 3);
      points.push(moved(at, side, Math.sin(step * 2.3) * 0.9));
    }
    painter.lineStyle(1.7, DARK_DEEP, 0.95 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(0.55, DARK_RIM, 0.8 * alpha);
    painter.strokePoints(points, false);
  }
}

/** Wither's two marks, one place each: the draining vial for the energy, the shrivel for the health. */
function paintWither(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  paintShrivel(painter, frame, formed, alpha);
  paintDraining(painter, frame, formed, alpha);
}

/** The burst's shards: the ways they leave the belt, rad, outward on the shield side. */
const SHARDS = [-0.9, -0.2, 0.6];

/** The vial bursting at energy 0, `k` of the way: three shards leave the belt, the fill flashes, the snap. */
function paintBurst(painter: SignaturePainter, wearer: OnBodyFrame, k: number): void {
  const belt = beltOf(wearer);
  const side = shieldSide(wearer);
  snap(painter, wearer, belt, k, 1);
  const fade = 1 - Math.max(0, k - 0.5) * 2;
  for (const angle of SHARDS) {
    const d = { x: side * Math.cos(angle), y: Math.sin(angle) };
    sliver(painter, moved(belt, d, 2 + k * 5), d, 2.2 * (1 - k * 0.4), 1.1, 0.9 * fade);
  }
  painter.fillStyle(DARK_PULSE, 0.9 * fade);
  painter.fillCircle(belt.x, belt.y, 2.2 * (1 - k));
}

// --- The answers ---------------------------------------------------------------------

/** A curse's answer: `paint` on every body `struck` names, `k` of its 300 ms snap. */
function answer(
  paint: (painter: SignaturePainter, wearer: OnBodyFrame, k: number) => void,
  struck: (frame: ImpactFrame) => ImpactHit[] = bitten,
): ImpactArt {
  return {
    life: () => SNAP_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= SNAP_SECONDS) {
        return;
      }
      const k = snapBeat(frame);
      for (const hit of struck(frame)) {
        paint(painter, wearerOf(frame, hit), k);
      }
    },
    bounds: boundsAround,
  };
}

/**
 * Wither (#5376, elite): the leech, the draining vial and the shrivel. At
 * energy 0 the vial bursts, the snap from the belt; the hex ends with it,
 * its end beat sliding as the shards land.
 */
export const WITHER: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintWither),
  impact: answer(paintBurst),
});

/** Depravity's leaning vial: it does not drain, it waits to spill. */
function paintLeaning(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  paintVial(painter, beltOf(frame), shieldSide(frame), 0.7, formed, 1, alpha);
}

/** Depravity (#5376, elite): the leech and the leaning cracked vial. Worn only: an energy loss is no hit. */
export const DEPRAVITY: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintLeaning),
};

// --- The voice: the throat -------------------------------------------------------------

/** The gag's half-width, radii, and how far above the throat it crosses the mouth, px. */
const GAG_WIDE = 0.78;
const GAG_UP = 1.2;

/** A smoke band across the mouth, lit along its top, its ends knotted back at the jaw. */
export function paintGag(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const throat = throatOf(frame);
  const y = throat.y - GAG_UP;
  const w = frame.radius * GAG_WIDE * formed;
  smokeLine(
    painter,
    [
      { x: throat.x - w, y },
      { x: throat.x + w, y },
    ],
    1.6,
    alpha,
  );
  for (const side of [-1, 1]) {
    const end = { x: throat.x + side * w, y };
    painter.lineStyle(1.1, DARK_DEEP, 0.9 * alpha);
    painter.strokePoints(
      [end, { x: end.x + side * 1.2, y: end.y + 1.6 }, { x: end.x + side * 0.4, y: end.y + 3 }],
      false,
    );
  }
}

/** Vocal Minority (#5376): the leech and the gag, one on each body. Worn only: the refusal sends nothing. */
export const VOCAL_MINORITY: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintGag),
};

/** The bell's width and height, px. */
const BELL_WIDE = 5.2;
const BELL_TALL = 6;

/**
 * A small smoke bell hung at the throat, mouth down, its shoulder lit, a
 * deep clapper below. `crack` 0..1 splits it down the middle and lights the crack.
 */
function paintBell(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  crack: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const throat = throatOf(frame);
  const c = { x: throat.x, y: throat.y + 0.6 };
  const w = BELL_WIDE * formed;
  const h = BELL_TALL * formed;
  const gap = crack * 0.9;
  for (const side of [-1, 1]) {
    const x = c.x + side * gap;
    const half = [
      { x, y: c.y - h / 2 },
      { x: x + side * w * 0.32, y: c.y - h / 2 + 0.4 },
      { x: x + side * w * 0.55, y: c.y + h * 0.2 },
      { x: x + side * w, y: c.y + h / 2 - 0.4 },
      { x: x + side * w, y: c.y + h / 2 },
      { x, y: c.y + h / 2 },
    ];
    painter.fillStyle(DARK_DEEP, 0.95 * alpha);
    painter.fillPoints(half, true);
    painter.fillStyle(DARK_SMOKE, 0.5 * alpha);
    painter.fillPoints(
      half.map((point) => ({ x: point.x + side * 0.2, y: point.y + 0.3 })),
      true,
    );
    if (side < 0) {
      painter.lineStyle(0.5, DARK_RIM, 0.8 * alpha);
      painter.strokePoints(half.slice(0, 4), false);
    }
  }
  litEdge(
    painter,
    { x: c.x - w * 0.3, y: c.y - h / 2 + 0.5 },
    { x: c.x - gap, y: c.y - h / 2 + 0.15 },
    0.55,
    alpha,
  );
  // The hanger and the clapper.
  painter.lineStyle(0.9, DARK_DEEP, 0.9 * alpha);
  painter.lineBetween(c.x, c.y - h / 2, c.x, c.y - h / 2 - 1.4);
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillCircle(c.x, c.y + h / 2 + 0.4, 1.2 * formed);
  if (crack > 0) {
    painter.lineStyle(0.5, DARK_RIM, 0.9 * crack * alpha);
    painter.lineBetween(c.x, c.y - h / 2, c.x, c.y + h / 2);
    painter.fillStyle(DARK_RIM, 0.8 * crack * alpha);
    painter.fillCircle(c.x, c.y + h / 2 + 0.4, 1.4 * crack);
  }
}

/** Cacophony (#5376): the leech and the bell. On the shout, the bell splits and the snap drives in from the throat. */
export const CACOPHONY: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex((painter, frame, formed, alpha) => {
    paintBell(painter, frame, formed, 0, alpha);
  }),
  impact: answer((painter, wearer, k) => {
    paintBell(painter, wearer, 1, Math.sin(Math.PI * k), 1);
    snap(painter, wearer, throatOf(wearer), k, 1);
  }),
});

/** The lungs: how far each lobe sits off the midline, its half-width and half-height, px. */
const LOBE_OFF = 2.9;
const LOBE_WIDE = 2.2;
const LOBE_DEEP = 3.1;
/** Their breath, match clock s, and how far it swells them either way. */
const BREATH_SECONDS = 3;
const BREATH = 0.05;
/** The ulcers on each lobe, shares of its half-width and half-height. */
const ULCERS = [
  { x: 0.1, y: -0.2 },
  { x: -0.3, y: 0.45 },
];

/**
 * Two deep smoke lobes on the chest either side of the midline, lit along
 * their tops, each flecked maroon, a pipe up to the throat. `breath` scales
 * them, `heave` 0..1 swells them at the cough.
 */
function paintLobes(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  breath: number,
  heave: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const chest = chestOf(frame);
  const throat = throatOf(frame);
  for (const side of [-1, 1]) {
    const lobe = { x: chest.x + side * LOBE_OFF * formed, y: chest.y + 0.8 };
    const wide = (LOBE_WIDE + heave * 0.5) * formed * breath;
    const deep = (LOBE_DEEP + heave * 0.4) * formed * breath;
    painter.fillStyle(DARK_DEEP, 0.95 * alpha);
    painter.fillPoints(oval(lobe, wide, deep), true);
    painter.fillStyle(DARK_SMOKE, 0.7 * alpha);
    painter.fillPoints(
      oval({ x: lobe.x + side * 0.2, y: lobe.y + 0.5 }, wide * 0.7, deep * 0.75),
      true,
    );
    litEdge(
      painter,
      { x: lobe.x - wide * 0.5, y: lobe.y - deep * 0.85 },
      { x: lobe.x + wide * 0.5, y: lobe.y - deep * 0.85 },
      0.5,
      alpha,
    );
    for (const ulcer of ULCERS) {
      const at = { x: lobe.x + ulcer.x * wide, y: lobe.y + ulcer.y * deep };
      painter.fillStyle(MAROON, 0.95 * alpha);
      painter.fillCircle(at.x, at.y, 0.75 * formed);
      painter.fillStyle(MAROON_LIT, 0.9 * alpha);
      painter.fillCircle(at.x - 0.2, at.y - 0.2, 0.25);
    }
  }
  painter.lineStyle(1.2, DARK_DEEP, 0.9 * alpha);
  painter.lineBetween(chest.x, chest.y - 1.4, throat.x, throat.y);
}

/** The lungs breathing on the match clock, 0.95..1.05 over 3 s: still under reduced motion. */
function breathOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : 1 + BREATH * Math.sin((TURN * frame.clock) / BREATH_SECONDS);
}

/** The cough's three drips: how far apart, px, and each one's share of the longest, 5 px. */
const DRIP_APART = 2.6;
const COUGH_DRIPS = [0.8, 1, 0.65];
const COUGH_LONG = 5;

/** The cough, `k` of the way: the lobes heave and three maroon drips leave the mouth. */
function paintCough(painter: SignaturePainter, wearer: OnBodyFrame, k: number): void {
  const heave = Math.sin(Math.PI * k);
  paintLobes(painter, wearer, 1, 1, heave, 1);
  const throat = throatOf(wearer);
  const mouth = { x: throat.x - 1.2, y: throat.y + 0.4 };
  const fade = 1 - Math.max(0, k - 0.5) * 2;
  const grown = Math.min(1, k * 1.6);
  for (const [index, share] of COUGH_DRIPS.entries()) {
    const top = { x: mouth.x + (index - 1) * DRIP_APART, y: mouth.y };
    const end = { x: top.x, y: top.y + COUGH_LONG * share * grown };
    painter.lineStyle(1.2, MAROON_DEEP, 0.8 * fade);
    painter.lineBetween(top.x, top.y, end.x, end.y);
    painter.lineStyle(0.7, MAROON, 0.9 * fade);
    painter.lineBetween(top.x, top.y, end.x, end.y);
    droplet(painter, end, 1, { x: 0, y: 1 }, 0, fade);
  }
}

/**
 * The bodies the cough plays on: a hit neither the curse's own mark nor
 * damage, which is the Bleeding its trigger applies (Bleeding has no look,
 * so `signatureStrikeOf` makes it a plain hit).
 */
function coughed(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.marked && hit.damage === 0);
}

/** Ulcerous Lungs (#5376): the leech and the breathing lungs, one on each body. On the shout, the cough. */
export const ULCEROUS_LUNGS: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex((painter, frame, formed, alpha) => {
    paintLobes(painter, frame, formed, breathOf(frame), 0, alpha);
  }),
  impact: answer((painter, wearer, k) => {
    paintCough(painter, wearer, k);
  }, coughed),
});

// --- The soul: the knot and the spines ---------------------------------------------------

/** The knot's rings, px. */
const KNOT_RING = 2.2;
/** Where its cord lies on the way to the far shoulder, the study's radii. */
const CORD_SIDE = -0.62;
const CORD_DOWN = -0.62;

/**
 * Two interlocked smoke rings at the chest, lit along their tops, a loose
 * cord-end lying up over the far shoulder, waiting for a hand.
 */
function paintKnot(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const chest = chestOf(frame);
  const r = KNOT_RING * formed;
  for (const side of [-1, 1]) {
    const at = { x: chest.x + side * r * 0.6, y: chest.y + side * 0.3 };
    ring(painter, at, r, r * 0.85, 2, alpha);
    litEdge(
      painter,
      { x: at.x - r * 0.6, y: at.y - r * 0.8 },
      { x: at.x + r * 0.3, y: at.y - r * 0.95 },
      0.5,
      alpha,
    );
  }
  const perch = perchOf(frame);
  const cord = [
    { x: chest.x - r * 1.2, y: chest.y - 0.6 },
    placeOf(frame, CORD_SIDE, CORD_DOWN),
    { x: perch.x + 1.2, y: perch.y + 1.2 },
    { x: perch.x - 0.6, y: perch.y + 2.6 },
  ];
  const shown = cord.slice(0, Math.max(2, Math.round(cord.length * formed)));
  painter.lineStyle(1.5, DARK_DEEP, 0.95 * alpha);
  painter.strokePoints(shown, false);
  painter.lineStyle(0.6, DARK_SMOKE, 0.85 * alpha);
  painter.strokePoints(shown, false);
  const tip = shown[shown.length - 1] ?? chest;
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillCircle(tip.x, tip.y, 1);
  painter.fillStyle(DARK_RIM, 0.8 * alpha);
  painter.fillCircle(tip.x - 0.3, tip.y - 0.3, 0.4);
}

/**
 * The knot taking, on the healer: it forms at the healer's chest, and the
 * snap drives in from where the cord lay, `k` of the way.
 */
function paintBindTake(painter: SignaturePainter, healer: OnBodyFrame, k: number): void {
  const chest = chestOf(healer);
  snap(painter, healer, placeOf(healer, CORD_SIDE, CORD_DOWN), k, 1);
  const fade = 1 - Math.max(0, k - 0.5) * 2;
  const r = 1.8 * Math.min(1, k * 2);
  if (r <= 0) {
    return;
  }
  for (const side of [-1, 1]) {
    const at = { x: chest.x + side * r * 0.6, y: chest.y };
    painter.lineStyle(1.6, DARK_DEEP, 0.95 * fade);
    painter.strokePoints(oval(at, r, r * 0.85), true);
    painter.lineStyle(0.5, DARK_RIM, 0.8 * fade);
    painter.strokePoints(oval(at, r, r * 0.85), true);
  }
}

/**
 * Soul Bind (#5376, elite): the leech and the knot. Its trigger hurts the
 * healer, the message's one hit, so the knot takes there; the bearer's knot
 * does not move.
 */
export const SOUL_BIND: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintKnot),
  impact: answer(paintBindTake),
});

/** The body's middle, share of the height up: what the spines rise round, as #5374's barbs. */
const MIDDLE_AT = 0.45;
/** The four spines: from where round the rim, rad, across what arc, and how far in their roots sit, px. */
const SPINE_FROM = -TURN * 0.16;
const SPINE_ARC = TURN * 0.2;
const SPINE_IN = 0.6;
/** The short and the long spine, px, and how far the flare lengthens them: none past r+4. */
const SPINE_SHORT = 3.4;
const SPINE_LONG = 4.2;
const SPINE_FLARE = 0.4;
/** Where round the rim the spines' snap drives in, rad, and how far out, px. */
const SPINE_SNAP = -TURN * 0.06;
const SPINE_SNAP_OUT = 1.5;

/** A point `out` px from the body's middle at `angle`, its height squashed on a short body. */
function flankAt(frame: OnBodyFrame, angle: number, out: number): Point {
  const middle = upBody(frame, MIDDLE_AT);
  const squash = Math.min(1, frame.tall / (2 * frame.radius));
  return {
    x: middle.x + Math.cos(angle) * out,
    y: middle.y + Math.sin(angle) * out * squash,
  };
}

/**
 * Four deep thorns rising from the rim on the slot's flank, under the
 * leech, where a new hex or enchantment lands; `flare` 0..1 lights their tips.
 */
function paintSpines(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  flare: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  for (let spine = 0; spine < 4; spine += 1) {
    const angle = SPINE_FROM + (spine / 3) * SPINE_ARC;
    const root = frame.radius - SPINE_IN;
    const long = (spine % 2 === 0 ? SPINE_SHORT : SPINE_LONG) * formed + flare * SPINE_FLARE;
    const from = flankAt(frame, angle, root);
    const tip = flankAt(frame, angle, root + long);
    const d = towards(from, tip);
    const length = Math.hypot(tip.x - from.x, tip.y - from.y);
    sliver(painter, from, d, length, 1.7, 0.95 * alpha);
    const base = moved(from, across(d), 1.7);
    painter.lineStyle(0.6, DARK_RIM, 0.9 * alpha);
    painter.lineBetween(base.x, base.y, tip.x, tip.y);
    if (flare > 0) {
      painter.fillStyle(DARK_RIM, 0.9 * flare * alpha);
      painter.fillCircle(tip.x, tip.y, 1.1 * flare);
    }
  }
}

/** Soul Barbs (#5376): the leech and the spines. When a hex or enchantment lands, the tips flash and the snap drives in. */
export const SOUL_BARBS: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex((painter, frame, formed, alpha) => {
    paintSpines(painter, frame, formed, 0, alpha);
  }),
  impact: answer((painter, wearer, k) => {
    paintSpines(painter, wearer, 1, 1 - Math.max(0, k - 0.5) * 2, 1);
    snap(painter, wearer, flankAt(wearer, SPINE_SNAP, wearer.radius + SPINE_SNAP_OUT), k, 1);
  }),
});

// --- The cold and the mind: the rime and the band ----------------------------------------

/** The rime's five beads, nape to waist, large and small by turns, px. */
const RIME_BEADS = 5;
export const RIME_LARGE = 1.15;
export const RIME_SMALL = 0.85;
/** The dread's hood: three beads across the brow, radii, and how far each side one drops. */
const HOOD = [-0.42, 0, 0.42];
const HOOD_DROP = 0.22;

/** The spine line, `formed` of the way from the nape to the waist. */
function paintSpine(painter: SignaturePainter, frame: OnBodyFrame, formed: number, alpha: number) {
  const nape = napeOf(frame);
  const end = between(nape, waistOf(frame), formed);
  painter.lineStyle(1.6, DARK_DEEP, 0.9 * alpha);
  painter.lineBetween(nape.x, nape.y, end.x, end.y);
  painter.lineStyle(0.6, DARK_SMOKE, 0.8 * alpha);
  painter.lineBetween(nape.x - 0.3, nape.y - 0.3, end.x - 0.3, end.y - 0.3);
}

/** Bead `index` of the rime, nape first. */
function rimeBead(frame: OnBodyFrame, index: number, formed: number): Point {
  return between(napeOf(frame), waistOf(frame), (index / (RIME_BEADS - 1)) * formed);
}

/** Bead `index` of the dread's hood, across the brow. */
function hoodBead(frame: OnBodyFrame, index: number): Point {
  const brow = browOf(frame);
  const side = HOOD[index] ?? 0;
  return {
    x: brow.x + side * frame.radius,
    y: brow.y - 0.6 + Math.abs(side) * frame.radius * HOOD_DROP,
  };
}

/** Five pale beads down the spine from the nape, on a deep line, grown from the nape down. */
function paintRime(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  paintSpine(painter, frame, formed, alpha);
  const count = Math.max(1, Math.round(RIME_BEADS * formed));
  for (let index = 0; index < count; index += 1) {
    const size = index % 2 === 0 ? RIME_LARGE : RIME_SMALL;
    paleBead(painter, rimeBead(frame, index, formed), size, alpha);
  }
}

/** The rime, and three more beads hooding the brow: the dread is in the head. */
function paintDread(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  paintRime(painter, frame, formed, alpha);
  if (formed >= 1) {
    for (const index of HOOD.keys()) {
      paleBead(painter, hoodBead(frame, index), index === 1 ? RIME_LARGE : 0.9, alpha);
    }
  }
}

/**
 * The dread's end: the beads go out from the waist up, the hood last. Under
 * reduced motion the rime and hood fade whole.
 */
const DREAD_ENDS: MarkEnd = (painter, frame, t) => {
  if (frame.reducedMotion) {
    paintDread(painter, frame, 1, 1 - t);
    return;
  }
  // Six steps: the five spine beads, waist first, then the hood.
  const steps = RIME_BEADS + 1;
  const left = (step: number): number => clamp01(step + 1 - t * steps);
  paintSpine(painter, frame, 1, 1 - t);
  for (let index = 0; index < RIME_BEADS; index += 1) {
    const size = index % 2 === 0 ? RIME_LARGE : RIME_SMALL;
    paleBead(painter, rimeBead(frame, index, 1), size, left(RIME_BEADS - 1 - index));
  }
  for (const index of HOOD.keys()) {
    paleBead(painter, hoodBead(frame, index), index === 1 ? RIME_LARGE : 0.9, left(RIME_BEADS));
  }
};

/** Spinal Shivers (#5376): the leech and the rime. Worn only: an interrupt is no hit. */
export const SPINAL_SHIVERS: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintRime),
};

/** Shivers of Dread (#5376): the leech, the rime and the hood. Worn only. */
export const SHIVERS_OF_DREAD: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintDread, { end: DREAD_ENDS }),
};

/** The brow band's half-width and half-depth, radii, and how much its squeeze takes in. */
const BAND_WIDE = 0.74;
const BAND_DEEP = 0.2;
const BAND_SQUEEZE = 0.08;
/** How long the band takes to squeeze in, s: the first 400 ms of its worn life. */
const SQUEEZE_SECONDS = 0.4;

/**
 * A smoke band round the brow, lit along its front, pinched `squeeze` 0..1
 * tighter, two deep dents `dents` 0..1 where it bites the temples.
 */
function paintBand(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  squeeze: number,
  dents: number,
  alpha: number,
): void {
  if (formed <= 0 || alpha <= 0) {
    return;
  }
  const brow = browOf(frame);
  const wide = frame.radius * (BAND_WIDE - squeeze * BAND_SQUEEZE) * formed;
  const deep = frame.radius * BAND_DEEP * formed;
  ring(painter, brow, wide, deep, 2.6, alpha);
  painter.lineStyle(0.55, DARK_RIM, 0.7 * alpha);
  painter.strokePoints(
    arc({ x: brow.x, y: brow.y - 1.1 }, wide, deep / wide, Math.PI, 2 * Math.PI),
    false,
  );
  if (dents > 0) {
    for (const side of [-1, 1]) {
      const at = { x: brow.x + side * wide, y: brow.y };
      painter.fillStyle(DARK_DEEP, 0.95 * dents * alpha);
      painter.fillCircle(at.x, at.y, 1.5 * dents);
      painter.fillStyle(DARK_RIM, 0.8 * dents * alpha);
      painter.fillCircle(at.x, at.y - 0.5, 0.6 * dents);
    }
  }
}

/** How far the band has squeezed in, 0..1: not at all under reduced motion, the dents still there. */
function squeezeOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 0 : easeOut(clamp01(elapsed(frame) / SQUEEZE_SECONDS));
}

/** Atrophy's end: the band loosens, the dents go first, and it fades. */
const LOOSENS: MarkEnd = (painter, frame, t) => {
  const held = frame.reducedMotion ? 0 : 1 - t;
  paintBand(painter, frame, 1, held, clamp01(1 - t * 2), 1 - t);
};

/** Atrophy (#5376): the leech and the brow band, squeezing in over its first 400 ms. Worn only. */
export const ATROPHY: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(
    (painter, frame, formed, alpha) => {
      const squeeze = squeezeOf(frame);
      paintBand(painter, frame, formed, squeeze, frame.reducedMotion ? 1 : squeeze, alpha);
    },
    { end: LOOSENS },
  ),
};

export const DARK_CASTING_SIGNATURES: SignatureTable = {
  // Curses: the casting curses (#5376).
  "necromancer.malaise": MALAISE,
  "necromancer.wither": WITHER,
  "necromancer.depravity": DEPRAVITY,
  "necromancer.cacophony": CACOPHONY,
  "necromancer.vocal-minority": VOCAL_MINORITY,
  "necromancer.ulcerous-lungs": ULCEROUS_LUNGS,
  "necromancer.soul-bind": SOUL_BIND,
  "necromancer.soul-barbs": SOUL_BARBS,
  "necromancer.spinal-shivers": SPINAL_SHIVERS,
  "necromancer.shivers-of-dread": SHIVERS_OF_DREAD,
  "necromancer.atrophy": ATROPHY,
};
