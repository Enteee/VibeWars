/**
 * The Spirit vocabulary (#5511, ADR-0070): the Ritualist family's shapes,
 * after `docs/art/5273-spirit-bindings-study.md` § Family language, ported
 * from `scripts/assets/spirit-study-vocab.mjs` at one study unit to the
 * world px. Spirit is binding: a dead thing is called out of the air and
 * pinned to the ground where it stands. It condenses inward and settles;
 * ash falls and drifts, it never pools (the risen's) and never flares.
 *
 * - **The chain**: short iron links, alternating a flat oval and an edge-on
 *   bar, iron with a lit edge, from a stake to the hem or from the hand to
 *   the ground during the bind.
 * - **The stake**: an iron wedge in the ground, its lit north-west face and
 *   a ring on top.
 * - **The stance is the job**: a shooter on one stake and a chain ahead, a
 *   holder inside three stakes, Restoration on the urn with its faint green
 *   mouth, the family's only standing glow.
 * - **The mark is the kind**: a 6 u iron glyph on a disc of ash at the
 *   chest, lit to the core only on the beat its payoff happened.
 * - **The ash**: a flake is ash over ash-dark with the pale rim (#5289);
 *   it drifts up and away, gathers inward, and settles in a pile.
 *
 * The figure, its wisp and bob, its ring at `auraRadius`, the bar and the
 * floats are the renderer's (#4428, #3306) and nothing here repaints them.
 * The renderer's green and core stay the figure's; the core is spent only
 * on a payoff instant. Later Ritualist boards import it.
 */

import { SPIRIT_CORE, SPIRIT_GREEN } from "./creature-shape.js";
import { type Rnd } from "./dark-strikes.js";
import { TURN } from "./signature-kit.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

// The study's palette (`SPIRIT`).
export const ASH = 0x8a9088;
export const ASH_DARK = 0x4c524d;
/** The pale rim every flake takes, so ash reads on floors darker than it (#5289). */
export const ASH_PALE = 0xc9cfc4;
export const IRON = 0x222a24;
export const IRON_LIT = 0xb4cfae;
export { SPIRIT_CORE, SPIRIT_GREEN };
/** The ground shadow under a stake or the urn: the study's. */
const SHADOW = 0x000000;

export type SpiritStance = "shot" | "aura" | "urn";

export type SpiritMark =
  | "one shard"
  | "two shards"
  | "the shut eye"
  | "the broken chord"
  | "the torn ring"
  | "the pin"
  | "the roof"
  | "the two links"
  | "the shifted bars"
  | "the anchor"
  | "the lull"
  | "the urn"
  // Restoration board C's menders (#5570).
  | "the ladder"
  | "the hourglass"
  | "the drop"
  | "the pulse"
  | "the taper"
  // Channeling board F's channelers (#5635).
  | "the crossed shards"
  | "the cup"
  | "the star"
  | "the pinch"
  // Spawning Power board I's aura spirit (#5672).
  | "the raised chevrons";

/** A binding spirit's kind: its stance and mark, and for Life's and Destruction's urn the iron lid (#5570). */
export interface SpiritKind {
  readonly stance: SpiritStance;
  readonly mark: SpiritMark;
  /** The urn stands shut under an iron lid, nothing leaking: Life's and Destruction's, a variant of the urn. */
  readonly lid?: true;
}

/**
 * The binding spirits by summoning skill (the study's `KINDS`, board C's
 * `MENDERS`, #5570, and board F's `CHANNELERS`, #5635): the stance each
 * stands in, the mark it wears.
 */
export const SPIRIT_KINDS: Readonly<Record<string, SpiritKind>> = {
  "ritualist.pain": { stance: "shot", mark: "one shard" },
  "ritualist.anguish": { stance: "shot", mark: "two shards" },
  "ritualist.shadowsong": { stance: "shot", mark: "the shut eye" },
  "ritualist.dissonance": { stance: "shot", mark: "the broken chord" },
  "ritualist.disenchantment": { stance: "shot", mark: "the torn ring" },
  "ritualist.wanderlust": { stance: "shot", mark: "the pin" },
  "ritualist.shelter": { stance: "aura", mark: "the roof" },
  "ritualist.union": { stance: "aura", mark: "the two links" },
  "ritualist.displacement": { stance: "aura", mark: "the shifted bars" },
  "ritualist.earthbind": { stance: "aura", mark: "the anchor" },
  "ritualist.soothing": { stance: "aura", mark: "the lull" },
  "ritualist.restoration": { stance: "urn", mark: "the urn" },
  // Restoration board C, the menders (#5570): three auras, Preservation's one stake, Life's lidded urn.
  "ritualist.recuperation": { stance: "aura", mark: "the ladder" },
  "ritualist.life": { stance: "urn", mark: "the hourglass", lid: true },
  "ritualist.preservation": { stance: "shot", mark: "the drop" },
  "ritualist.rejuvenation": { stance: "aura", mark: "the pulse" },
  "ritualist.recovery": { stance: "aura", mark: "the taper" },
  // Channeling board F, the channelers (#5635): two shooters, Destruction's lidded urn, Agony's three stakes.
  "ritualist.gaze-of-fury": { stance: "shot", mark: "the crossed shards" },
  "ritualist.bloodsong": { stance: "shot", mark: "the cup" },
  "ritualist.destruction": { stance: "urn", mark: "the star", lid: true },
  "ritualist.agony": { stance: "aura", mark: "the pinch" },
  // Spawning Power board I (#5672): Empowerment, three stakes.
  "ritualist.empowerment": { stance: "aura", mark: "the raised chevrons" },
};

/** The kind of a spirit summoned by `skillId`; `undefined` for none or one not in `SPIRIT_KINDS`. */
export function spiritKind(skillId: string | undefined): SpiritKind | undefined {
  return skillId === undefined ? undefined : SPIRIT_KINDS[skillId];
}

// --- Geometry --------------------------------------------------------------------

export function along(a: Point, b: Point, t: number, lift = 0): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - lift };
}

export function dir(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

export function step(p: Point, d: Point, k: number): Point {
  return { x: p.x + d.x * k, y: p.y + d.y * k };
}

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** A unit circle cut in `count`: the cosines and sines of its steps, `(index / count) * TURN`. */
export interface UnitRing {
  readonly cos: readonly number[];
  readonly sin: readonly number[];
}

const RINGS = new Map<number, UnitRing>();

/**
 * The unit circle cut in `count`, worked out once per count (#5604): an
 * ellipse is drawn hundreds of times a frame, its steps never change.
 */
export function unitRing(count: number): UnitRing {
  let ring = RINGS.get(count);
  if (ring === undefined) {
    const steps = Array.from({ length: count }, (_, index) => (index / count) * TURN);
    ring = { cos: steps.map(Math.cos), sin: steps.map(Math.sin) };
    RINGS.set(count, ring);
  }
  return ring;
}

/** An ellipse's outline round `c`, turned `angle`, as points. */
function ellipse(c: Point, rx: number, ry: number, angle = 0, count = 10): Point[] {
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  if (angle === 0) {
    for (let index = 0; index < count; index += 1) {
      points[index] = {
        x: c.x + (ring.cos[index] ?? 0) * rx,
        y: c.y + (ring.sin[index] ?? 0) * ry,
      };
    }
    return points;
  }
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let index = 0; index < count; index += 1) {
    const x = (ring.cos[index] ?? 0) * rx;
    const y = (ring.sin[index] ?? 0) * ry;
    points[index] = { x: c.x + x * cos - y * sin, y: c.y + x * sin + y * cos };
  }
  return points;
}

function fillEllipse(
  painter: SignaturePainter,
  c: Point,
  rx: number,
  ry: number,
  colour: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillPoints(ellipse(c, rx, ry), true);
}

// --- Ash ---------------------------------------------------------------------------

/** A flake of ash at `p`, `r` px: an irregular quad, ash over ash-dark, inside its pale rim. */
export function flake(painter: SignaturePainter, p: Point, r: number, rnd: Rnd, alpha = 1): void {
  const points: Point[] = [];
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * TURN + rnd() * 0.6;
    const rr = r * (0.7 + rnd() * 0.5);
    points.push({ x: p.x + Math.cos(angle) * rr, y: p.y + Math.sin(angle) * rr * 0.8 });
  }
  painter.lineStyle(0.9, ASH_PALE, 0.8 * alpha);
  painter.strokePoints(points, true);
  painter.fillStyle(ASH, alpha);
  painter.fillPoints(points, true);
  painter.fillStyle(ASH_DARK, 0.8 * alpha);
  painter.fillCircle(p.x + r * 0.25, p.y + r * 0.25, r * 0.35);
}

/** How far a drift's flake goes, px at most, past its source and to its side. */
export const DRIFT_REACH = 26 * 1.3 + 4;

/** `n` flakes drifting off `p` along `d`, `k` how far they have gone, 0..1, thinning as they go. */
export function ashDrift(
  painter: SignaturePainter,
  p: Point,
  n: number,
  d: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const side = perp(d);
  for (let index = 0; index < n; index += 1) {
    const t = (index + 0.5) / n;
    const far = (4 + 22 * k) * (0.5 + t * 0.8);
    const q = step(step(p, d, far), side, (rnd() - 0.5) * (8 + 10 * k));
    flake(
      painter,
      q,
      (2 + rnd() * 1.6) * (1 - k * 0.4),
      rnd,
      alpha * (1 - k * 0.6) * (1 - t * 0.3),
    );
  }
}

/** The ring the arrival's ash gathers in from, px. */
export const GATHER_RING = 26;
/** How high over the feet the ash gathers to, px. */
export const GATHER_HEIGHT = 12;

/** `n` flakes condensing toward `c`, on a ring that shrinks as `t` grows: the arrival. */
export function ashGather(
  painter: SignaturePainter,
  c: Point,
  n: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const ring = GATHER_RING * (1 - t) + 4;
  const centre = { x: c.x, y: c.y - GATHER_HEIGHT };
  for (let index = 0; index < n; index += 1) {
    const angle = (index / n) * TURN + rnd() * 0.5;
    const rr = ring * (0.8 + rnd() * 0.5);
    const p = { x: c.x + Math.cos(angle) * rr, y: centre.y + Math.sin(angle) * rr * 0.7 };
    flake(painter, p, 1.8 + rnd() * 1.4, rnd, alpha * (0.5 + t * 0.5));
    // Its motion line, inward.
    const q = along(p, centre, 0.18);
    painter.lineStyle(0.6, ASH_PALE, 0.5 * alpha * (1 - t));
    painter.lineBetween(p.x, p.y, q.x, q.y);
  }
}

/** How far a pile's ash reaches from the feet, px. */
export const PILE_REACH = 9 + 1.8;

/** `n` grains of ash settled at the feet `b`: the renderer never cleans it. */
export function ashPile(painter: SignaturePainter, b: Point, n: number, rnd: Rnd, alpha = 1): void {
  for (let index = 0; index < n; index += 1) {
    const angle = rnd() * TURN;
    const rr = 2 + rnd() * 7;
    const r = 1 + rnd() * 0.8;
    const x = b.x + Math.cos(angle) * rr;
    const y = b.y + 1 + Math.sin(angle) * rr * 0.4;
    painter.fillStyle(ASH_PALE, 0.5 * alpha);
    painter.fillCircle(x, y, r + 0.5);
    painter.fillStyle(ASH, 0.8 * alpha);
    painter.fillCircle(x, y, r);
  }
}

// --- Iron: the chain, the stake, the urn -------------------------------------------

/** A chain of `n` links from `a` to `b`, sagging `sag` px in the middle (0 taut), at `alpha`. */
export function chain(
  painter: SignaturePainter,
  a: Point,
  b: Point,
  n: number,
  sag = 0,
  alpha = 1,
): void {
  const d = dir(a, b);
  const angle = Math.atan2(d.y, d.x);
  for (let index = 0; index < n; index += 1) {
    const t = (index + 0.5) / n;
    const p = along(a, b, t, -Math.sin(t * Math.PI) * sag);
    if (index % 2 === 0) {
      painter.lineStyle(1.7, IRON, alpha);
      painter.strokePoints(ellipse(p, 2.6, 1.6, angle), true);
      painter.lineStyle(0.6, IRON_LIT, 0.9 * alpha);
      painter.strokePoints(ellipse({ x: p.x - 0.4, y: p.y - 0.4 }, 2.6, 1.6, angle), true);
    } else {
      const from = step(p, d, -2);
      const to = step(p, d, 2);
      painter.lineStyle(2.4, IRON, alpha);
      painter.lineBetween(from.x, from.y, to.x, to.y);
      const litFrom = step(p, d, -1.7);
      const litTo = step(p, d, 1.5);
      painter.lineStyle(0.7, IRON_LIT, 0.9 * alpha);
      painter.lineBetween(litFrom.x, litFrom.y, litTo.x, litTo.y);
    }
  }
}

/** How tall a stake stands over the ground, its ring on top: px. */
export const STAKE_TALL = 7 + 1.2 + 1.6 + 1.1;
const STAKE_HIGH = 7;

/** A stake driven into the ground at `p`, at `alpha`, `high` 0..1 of it standing out. */
export function stake(painter: SignaturePainter, p: Point, alpha = 1, high = 1): void {
  const h = STAKE_HIGH * high;
  fillEllipse(painter, p, 3.2, 1.4, SHADOW, 0.35 * alpha);
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(
    [
      { x: p.x - 2.2, y: p.y },
      { x: p.x + 2.2, y: p.y },
      { x: p.x + 1.4, y: p.y - h },
      { x: p.x - 1.4, y: p.y - h },
    ],
    true,
  );
  painter.fillStyle(IRON_LIT, 0.85 * alpha);
  painter.fillPoints(
    [
      { x: p.x - 2.2, y: p.y },
      { x: p.x - 0.4, y: p.y },
      { x: p.x - 0.2, y: p.y - h },
      { x: p.x - 1.4, y: p.y - h },
    ],
    true,
  );
  const top = p.y - h - 1.2;
  painter.lineStyle(1.1, IRON, alpha);
  painter.strokeCircle(p.x, top, 1.6);
  painter.lineStyle(0.5, IRON_LIT, 0.8 * alpha);
  painter.strokeCircle(p.x, top, 1.6);
}

/** Where a shooter's stake stands, from its feet `b` facing `d`: ahead, and toward the viewer. */
export function shotStake(b: Point, d: Point): Point {
  return { x: b.x + d.x * 20, y: b.y + 11 };
}

/** Where a holder's three stakes stand round its feet `b`. */
export function auraStakes(b: Point): Point[] {
  return [TURN * 0.25, TURN * 0.25 + TURN / 3, TURN * 0.25 - TURN / 3].map((angle) => ({
    x: b.x + Math.cos(angle) * 23,
    y: b.y + 4 + Math.sin(angle) * 10,
  }));
}

/** Where a stance's chains reach the figure: just over its feet. */
function hemOf(b: Point): Point {
  return { x: b.x, y: b.y - 3 };
}

/** The stake `p` and its chain, sagging `sag` px, to the hem of the figure at `b`. */
function staked(painter: SignaturePainter, p: Point, b: Point, sag: number, alpha: number): void {
  stake(painter, p, alpha);
  chain(painter, { x: p.x, y: p.y - STAKE_HIGH }, hemOf(b), 3, sag, alpha);
}

/**
 * The urn under the hem at `b`: a small iron vase, its lit rim, a faint
 * green in its mouth. `tip` 0 upright, 1 fallen with the mouth toward `d`;
 * `scale` grows it again for the burst, where it is the whole beat.
 */
export function urn(
  painter: SignaturePainter,
  b: Point,
  tip = 0,
  d: Point = { x: 1, y: 0 },
  alpha = 1,
  scale = 1,
): void {
  // A third larger than its sketch: the stance must read under the figure at game zoom.
  const u = (n: number): number => n * 1.3 * scale;
  const angle = (tip * 80 * Math.sign(d.x || 1) * Math.PI) / 180;
  const c = { x: b.x + d.x * u(5) * tip, y: b.y + u(1.5) + u(1.5) * tip };
  const turned = (p: Point): Point => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    return {
      x: c.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: c.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
  };
  const outline = (
    [
      [-2.2, 3],
      [2.2, 3],
      [3.6, -0.5],
      [2.4, -3.2],
      [3, -4.2],
      [-3, -4.2],
      [-2.4, -3.2],
      [-3.6, -0.5],
    ] as const
  ).map(([x, y]) => turned({ x: c.x + u(x), y: c.y + u(y) }));
  fillEllipse(painter, b, u(4.5), u(1.8), SHADOW, 0.35 * alpha);
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(outline, true);
  const lip = outline.slice(5, 8).reverse();
  painter.lineStyle(u(0.8), IRON_LIT, 0.8 * alpha);
  painter.strokePoints(lip, false);
  const mouth = turned({ x: c.x, y: c.y - u(4.2) });
  fillEllipse(painter, mouth, u(3.4), u(1.3) + u(1.6) * tip, SPIRIT_GREEN, 0.5 * alpha);
  fillEllipse(painter, mouth, u(2.6), u(0.9) + u(1.4) * tip, SPIRIT_GREEN, 0.8 * alpha);
  fillEllipse(painter, mouth, u(1.4), u(0.5) + u(0.8) * tip, SPIRIT_CORE, 0.9 * alpha);
}

/** How far a stance reaches from the feet, px: the urn's and the stakes' extent, the shot's stake ahead. */
export const STANCE_REACH = 23 + 3.2;
/** How far under the feet a stance reaches, px: the shooter's stake toward the viewer. */
export const STANCE_BELOW = 11 + 1.4;

/**
 * The `stance` under the figure at `b` facing `d`, its chains `taut` 0
 * slack to 1, at `alpha`; an urn with `lid` stands shut under it (#5570).
 */
export function paintStance(
  painter: SignaturePainter,
  stance: SpiritStance,
  b: Point,
  d: Point,
  taut = 1,
  alpha = 1,
  lid = false,
): void {
  if (stance === "shot") {
    staked(painter, shotStake(b, d), b, 3 * (1 - taut), alpha);
  } else if (stance === "aura") {
    for (const p of auraStakes(b)) {
      staked(painter, p, b, 2.5 * (1 - taut), alpha);
    }
  } else {
    urn(painter, b, 0, d, alpha);
    if (lid) {
      urnLid(painter, b, 0, d, alpha);
    }
  }
}

// --- Life's lid (#5570) ----------------------------------------------------------------

/** How far the lid's iron reaches round its centre, px: its rim, its knob turned any way. */
export const LID_REACH = 1.3 * 4.6 + 0.6;
/** How high the lid's centre sits over the feet when shut, px: the urn's mouth. */
export const LID_SEAT = 1.3 * (4.2 - 1.5);

/**
 * The iron lid on the urn at `b` (Life's, #5570, the mend study's
 * `lidUrn`): an iron disc with its lit ring and a knob, sat on the mouth
 * so no green shows. `lift` 0 shut, 1 blown clear: it rises at most
 * `maxRise` px and tilts off toward `d`.
 */
export function urnLid(
  painter: SignaturePainter,
  b: Point,
  lift = 0,
  d: Point = { x: 1, y: 0 },
  alpha = 1,
  maxRise = Infinity,
): void {
  const u = (n: number): number => n * 1.3;
  const rise = Math.min(u(16) * lift * (1 - lift * 0.3), Math.max(0, maxRise));
  const c = { x: b.x + d.x * u(11) * lift, y: b.y - LID_SEAT - rise };
  const angle = (lift * 60 * Math.sign(d.x || 1) * Math.PI) / 180;
  const turned = (x: number, y: number): Point => ({
    x: c.x + x * Math.cos(angle) - y * Math.sin(angle),
    y: c.y + x * Math.sin(angle) + y * Math.cos(angle),
  });
  const a = alpha * (1 - lift * 0.3);
  painter.fillStyle(IRON, a);
  painter.fillPoints(ellipse(c, u(4.6), u(1.9), angle), true);
  painter.lineStyle(u(0.8), IRON_LIT, a);
  painter.strokePoints(ellipse(turned(0, -u(0.3)), u(3.9), u(1.3), angle), true);
  const knob = (high: number): Point[] => [
    turned(-u(0.9), -u(2.9)),
    turned(u(0.9), -u(2.9)),
    turned(u(0.9), -u(2.9) + high),
    turned(-u(0.9), -u(2.9) + high),
  ];
  painter.fillStyle(IRON, a);
  painter.fillPoints(knob(u(2)), true);
  painter.fillStyle(IRON_LIT, a);
  painter.fillPoints(knob(u(0.5)), true);
}

// --- The lands (#5512) -----------------------------------------------------------------

/** A plain shot's land at `hit`, flying along `d`: an ash puff drifting up off it, `k` 0..1. */
export function puff(
  painter: SignaturePainter,
  hit: Point,
  d: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  ashDrift(painter, hit, 5, { x: -d.x * 0.3, y: -1 }, k, rnd, 0.9 * alpha);
}

/** Anguish's second hit at `hit`, flying along `d`: a splinter of ash with a core edge either side. */
export function secondShard(painter: SignaturePainter, hit: Point, d: Point, alpha = 1): void {
  const side = perp(d);
  for (const k of [-1, 1]) {
    const p = step(hit, side, k * 5);
    const tail = step(p, d, -9);
    const edge = step(p, d, -5);
    painter.lineStyle(1.8, ASH, 0.9 * alpha);
    painter.lineBetween(tail.x, tail.y, p.x, p.y);
    painter.lineStyle(0.9, SPIRIT_CORE, 0.95 * alpha);
    painter.lineBetween(edge.x, edge.y, p.x, p.y);
  }
}

/** How far the band and the chord reach either side of the body, px. */
export const LAND_SPAN = 13 + 2.6;

/** Shadowsong's blind across the eyes at `eyes`: a band of ash `k` 0..1 of its width, inside its pale rim. */
export function ashBand(painter: SignaturePainter, eyes: Point, k: number, alpha = 1): void {
  const half = 11 * k;
  painter.lineStyle(4.4, ASH_PALE, 0.5 * alpha);
  painter.lineBetween(eyes.x - half, eyes.y, eyes.x + half, eyes.y);
  painter.lineStyle(3.2, ASH, 0.9 * alpha);
  painter.lineBetween(eyes.x - half, eyes.y, eyes.x + half, eyes.y);
  painter.lineStyle(0.7, ASH_DARK, 0.8 * alpha);
  painter.lineBetween(eyes.x - half * 0.82, eyes.y - 0.6, eyes.x + half * 0.82, eyes.y - 0.6);
}

/** Dissonance's interrupt across the hands at `hands`: a chain snapped at the middle, its halves `gap` px apart, its gap in core. */
export function brokenChord(
  painter: SignaturePainter,
  hands: Point,
  gap: number,
  core: number,
  alpha = 1,
): void {
  const { x, y } = hands;
  chain(painter, { x: x - 13 - gap, y }, { x: x - 2 - gap, y }, 3, 0, alpha);
  chain(painter, { x: x + 2 + gap, y }, { x: x + 13 + gap, y }, 3, 0, alpha);
  painter.fillStyle(SPIRIT_CORE, 0.5 * core);
  painter.fillCircle(x, y, 2.6);
  painter.fillStyle(SPIRIT_CORE, 0.95 * core);
  painter.fillCircle(x, y, 1.2);
}

/** Disenchantment's strip: an enchant ring `r` px round `c` with a bite out, its torn ends in core. */
export function tornRing(painter: SignaturePainter, c: Point, r: number, alpha = 1): void {
  const from = -0.9;
  const to = TURN - 0.9 - 1.2;
  const points = Array.from({ length: 17 }, (_, index) => {
    const a = from + ((to - from) * index) / 16;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.45 };
  });
  painter.lineStyle(1.4, IRON_LIT, 0.9 * alpha);
  painter.strokePoints(points, false);
  painter.fillStyle(SPIRIT_CORE, 0.9 * alpha);
  for (const end of [points[0], points[points.length - 1]]) {
    if (end !== undefined) {
      painter.fillCircle(end.x, end.y, 1.4);
    }
  }
}

/** Where the pin's stake stands from the knocked body's feet `feet`, `radius` px round: in front and aside. */
export function pinStake(feet: Point, radius: number): Point {
  return { x: feet.x + 8, y: feet.y + radius * 0.6 + 7 };
}

/** Wanderlust's pin at a knocked body's feet: a stake `high` 0..1 driven, chained to the feet. */
export function pin(
  painter: SignaturePainter,
  feet: Point,
  radius: number,
  high: number,
  alpha = 1,
): void {
  const p = pinStake(feet, radius);
  stake(painter, p, alpha, high);
  chain(
    painter,
    { x: p.x, y: p.y - STAKE_HIGH * high },
    { x: feet.x + 1, y: feet.y + 1 },
    2,
    0,
    0.95 * alpha,
  );
}

// --- The chest marks ------------------------------------------------------------------

/** The mark's disc of ash, px, and its glow when lit. */
export const MARK_RADIUS = 4.2;
export const MARK_GLOW = 5.6;

type Glyph =
  | { readonly line: readonly (readonly [number, number])[]; readonly width?: number }
  | { readonly ring: readonly [number, number, number] }
  | { readonly arc: readonly [number, number, number, number, number] }
  // A filled shape and a dot (#5570): the hourglass's sand, the drop.
  | { readonly fill: readonly (readonly [number, number])[] }
  | { readonly dot: readonly [number, number, number] };

/** Each mark's strokes in its 6 u box round the chest, the study's, at width 1 unless given. */
const GLYPHS: Readonly<Record<SpiritMark, readonly Glyph[]>> = {
  "one shard": [
    {
      line: [
        [0, -2.6],
        [0, 2.6],
      ],
      width: 1.3,
    },
    {
      line: [
        [-0.9, -1.6],
        [0, -2.8],
        [0.9, -1.6],
      ],
    },
  ],
  "two shards": [
    {
      line: [
        [-1.3, -2.4],
        [-1.3, 2.6],
      ],
      width: 1.1,
    },
    {
      line: [
        [1.3, -2.6],
        [1.3, 2.4],
      ],
      width: 1.1,
    },
  ],
  "the shut eye": [
    {
      line: [
        [-2.8, 0.4],
        [-1.4, -0.9],
        [1.4, -0.9],
        [2.8, 0.4],
      ],
    },
    {
      line: [
        [-2.6, 0.6],
        [2.6, 0.6],
      ],
      width: 0.7,
    },
  ],
  "the broken chord": [
    {
      line: [
        [-2.8, 0],
        [-1.4, -1.6],
        [-0.6, 0.6],
      ],
    },
    {
      line: [
        [0.6, -0.6],
        [1.4, 1.6],
        [2.8, 0],
      ],
    },
  ],
  // The ring, open on its right, from just below the gap round to just above it.
  "the torn ring": [
    { arc: [0, 0, 2.6, 0.48, TURN - 0.48] },
    {
      line: [
        [2, -2.4],
        [1, -1.1],
      ],
      width: 0.8,
    },
  ],
  "the pin": [
    {
      line: [
        [0, -2.8],
        [0, 2.2],
      ],
      width: 1.2,
    },
    {
      line: [
        [-2.4, 2.4],
        [2.4, 2.4],
      ],
      width: 1.1,
    },
  ],
  "the roof": [
    {
      line: [
        [-2.8, 1.4],
        [0, -2.4],
        [2.8, 1.4],
      ],
      width: 1.2,
    },
  ],
  "the two links": [{ ring: [-1.2, 0, 1.6] }, { ring: [1.2, 0, 1.6] }],
  "the shifted bars": [
    {
      line: [
        [-2.8, -1.2],
        [0.6, -1.2],
      ],
      width: 1.2,
    },
    {
      line: [
        [-0.6, 1.2],
        [2.8, 1.2],
      ],
      width: 1.2,
    },
  ],
  "the anchor": [
    { ring: [0, -1.8, 0.9] },
    {
      line: [
        [0, -0.9],
        [0, 2.4],
      ],
    },
    {
      line: [
        [-2.2, 1],
        [0, 2.6],
        [2.2, 1],
      ],
      width: 0.9,
    },
  ],
  "the lull": [
    {
      line: [
        [-2.8, -1.4],
        [-1.6, -2.2],
        [-0.6, -0.6],
        [0.8, 0.2],
        [2.8, 0.2],
      ],
      width: 0.9,
    },
  ],
  "the urn": [
    {
      line: [
        [-1.6, 2.4],
        [1.6, 2.4],
        [2.2, 0],
        [1.2, -1.6],
        [1.8, -2.6],
        [-1.8, -2.6],
        [-1.2, -1.6],
        [-2.2, 0],
        [-1.6, 2.4],
      ],
      width: 0.9,
    },
  ],
  // Restoration board C's menders (#5570), the mend study's `mendMark`.
  "the ladder": [
    {
      line: [
        [-1.7, -2.7],
        [-1.7, 2.7],
      ],
    },
    {
      line: [
        [1.7, -2.7],
        [1.7, 2.7],
      ],
    },
    ...[-1.7, 0, 1.7].map((y): Glyph => ({
      line: [
        [-1.7, y],
        [1.7, y],
      ],
      width: 0.8,
    })),
  ],
  "the hourglass": [
    {
      line: [
        [-2.3, -2.6],
        [2.3, -2.6],
        [-2.3, 2.6],
        [2.3, 2.6],
        [-2.3, -2.6],
      ],
      width: 0.9,
    },
    {
      fill: [
        [-1.1, 1.6],
        [1.1, 1.6],
        [0, 0.3],
      ],
    },
  ],
  "the drop": [
    {
      fill: [
        [0, -2.8],
        [1.7, 0.6],
        [0, 1.4],
        [-1.7, 0.6],
      ],
    },
    { dot: [0, 0.8, 1.75] },
  ],
  "the pulse": [
    {
      line: [
        [-2.9, 0.5],
        [-1.5, 0.5],
        [-0.8, -2.5],
        [0.4, 2.7],
        [1.1, 0.5],
        [2.9, 0.5],
      ],
    },
  ],
  "the taper": [
    {
      line: [
        [-2.7, -1.9],
        [2.7, -1.9],
      ],
      width: 1.1,
    },
    {
      line: [
        [-1.8, 0],
        [1.8, 0],
      ],
      width: 1.1,
    },
    {
      line: [
        [-0.9, 1.9],
        [0.9, 1.9],
      ],
      width: 1.1,
    },
  ],
  // Channeling board F's channelers (#5635), the channel study's `chanMark`.
  // Pain's shard twice, crossed, heads up: the one diagonal mark.
  "the crossed shards": [
    {
      line: [
        [-2.2, 2.4],
        [2.0, -2.2],
      ],
      width: 1.2,
    },
    {
      line: [
        [2.2, 2.4],
        [-2.0, -2.2],
      ],
      width: 1.2,
    },
    {
      fill: [
        [2.6, -2.8],
        [0.9, -2.4],
        [2.2, -1.0],
      ],
    },
    {
      fill: [
        [-2.6, -2.8],
        [-0.9, -2.4],
        [-2.2, -1.0],
      ],
    },
  ],
  // A filled bowl on a stem: the drink in it.
  "the cup": [
    {
      fill: [
        [-2.6, -2.4],
        [2.6, -2.4],
        [1.6, 0.2],
        [-1.6, 0.2],
      ],
    },
    {
      line: [
        [0, 0.2],
        [0, 2.0],
      ],
    },
    {
      line: [
        [-1.8, 2.4],
        [1.8, 2.4],
      ],
      width: 1.1,
    },
  ],
  // Six rays round a full dot: the burst.
  "the star": [
    { dot: [0, 0, 1.3] },
    ...Array.from({ length: 6 }, (_, index): Glyph => {
      const angle = -TURN / 4 + (index / 6) * TURN;
      return {
        line: [
          [Math.cos(angle) * 1.6, Math.sin(angle) * 1.6],
          [Math.cos(angle) * 2.9, Math.sin(angle) * 2.9],
        ],
      };
    }),
  ],
  // Two chevrons closing on a point.
  "the pinch": [
    {
      line: [
        [-2.8, -2.0],
        [-1.0, 0],
        [-2.8, 2.0],
      ],
    },
    {
      line: [
        [2.8, -2.0],
        [1.0, 0],
        [2.8, 2.0],
      ],
    },
    { dot: [0, 0, 0.9] },
  ],
  // Two chevrons stacked, pointing up (#5672).
  "the raised chevrons": [
    {
      line: [
        [-2.6, -0.2],
        [0, -2.6],
        [2.6, -0.2],
      ],
      width: 1.2,
    },
    {
      line: [
        [-2.6, 2.4],
        [0, 0],
        [2.6, 2.4],
      ],
      width: 1.2,
    },
  ],
};

/** The `mark` at the chest `p`, lit to the core when its payoff just happened, at `alpha`. */
export function paintMark(
  painter: SignaturePainter,
  mark: SpiritMark,
  p: Point,
  lit = false,
  alpha = 1,
): void {
  if (lit) {
    painter.fillStyle(SPIRIT_CORE, 0.25 * alpha);
    painter.fillCircle(p.x, p.y, MARK_GLOW);
  }
  painter.fillStyle(lit ? SPIRIT_GREEN : ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, MARK_RADIUS);
  const colour = lit ? SPIRIT_CORE : IRON;
  for (const glyph of GLYPHS[mark]) {
    if ("line" in glyph) {
      painter.lineStyle(glyph.width ?? 1, colour, alpha);
      painter.strokePoints(
        glyph.line.map(([x, y]) => ({ x: p.x + x, y: p.y + y })),
        false,
      );
    } else if ("fill" in glyph) {
      painter.fillStyle(colour, alpha);
      painter.fillPoints(
        glyph.fill.map(([x, y]) => ({ x: p.x + x, y: p.y + y })),
        true,
      );
    } else if ("dot" in glyph) {
      const [x, y, r] = glyph.dot;
      painter.fillStyle(colour, alpha);
      painter.fillCircle(p.x + x, p.y + y, r);
    } else if ("ring" in glyph) {
      const [x, y, r] = glyph.ring;
      painter.lineStyle(1, colour, alpha);
      painter.strokeCircle(p.x + x, p.y + y, r);
    } else {
      const [x, y, r, from, to] = glyph.arc;
      const count = 12;
      painter.lineStyle(1, colour, alpha);
      painter.strokePoints(
        Array.from({ length: count + 1 }, (_, index) => {
          const a = from + ((to - from) * index) / count;
          return { x: p.x + x + Math.cos(a) * r, y: p.y + y + Math.sin(a) * r };
        }),
        false,
      );
    }
  }
}
