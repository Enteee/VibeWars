/**
 * The Steel shouts (#5629, #5630), after `docs/art/5273-steel-shouts-study.md`:
 * board L, Tactics, the orders heard. The party shouts, the self shouts and
 * the payoffs:
 *
 * - **The order bark** (Watch Yourself!, "Charge!", "Retreat!", "Shields
 *   Up!"): C2's bark on the renderer's ring, along the shouter's facing,
 *   "Charge!"'s with A's gold hairline (`bark("order", true)`).
 * - **The rally plate**: one small iron-outlined steel plate on the body's
 *   own rim (C's rim band, r-4.5..r-0.5), ±0.24 rad wide, lit on its outer
 *   edge, with the status's shape engraved in iron at its middle: an eye
 *   (Watch Yourself!), a chevron out ("Charge!", with A's gold hairline), a
 *   chevron in ("Retreat!"), a bracket ("Shields Up!"), and on the Warrior
 *   alone a capped bar (To the Limit!) and a sawtooth ("Fear Me!"). In game it reads
 *   only as "under a shout"; which shout is the status icon's to say.
 * - **The place** (`rallyPlaces`): a function of the facing alone, mid the
 *   free run of the rim just past C's front place, clear of the top, C2's
 *   stitches, Endure Pain's wide yoke, C's front sliver and the pennant's
 *   root; it crossfades to the run behind the front place where that run
 *   closes, and jumps only at C's own flips.
 * - **The stacking rule**: one plate per body, the first rally id in `worn`
 *   (sorted by id), as Arcane's burdens pick their owner.
 * - **The moving edge** ("Charge!", "Retreat!"): the plate's outer edge lit
 *   spark-white while the body moves. A state, never the 33%.
 * - **The break** (Watch Yourself! spent by its last counted attack): the
 *   plate cracks across its middle and its halves slide apart and fade,
 *   250 ms, owner or not. Otherwise C2's 300 ms fade, only when no other
 *   rally status is left to take the plate.
 * - **The take** (Victory Is Mine!): the bark turned at the foe it named,
 *   with A's gold hairline, every time; then C's breath at the Warrior on
 *   its heal and A's glint on its Energy, each only when it came.
 * - **The sweep** ("None Shall Pass!"): the order bark, then A's fall under
 *   each knocked foe, its ticks thrown away from where the Warrior shouted,
 *   under K's clamp. Nothing struck them: no bite, no edge, no lead-in.
 *
 * No amount drives a look.
 */

import { GROUND_ART_LOOK } from "./ground-effect-look.js";
import { TURN, capped } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { BLOW_SECONDS, FALL_SECONDS, GLINT_AT, paintGlint, swingOf } from "./steel-blows.js";
import { paintClampedFall } from "./steel-footing.js";
import {
  arc,
  bark,
  BREATH,
  backOf,
  frontOf,
  on,
  poleAngle,
  RIM_IN,
  RIM_OUT,
  SLIVER_SPAN,
  type Spine,
  THREAD_SPAN,
  TOP_FREE,
  UP,
  WIDE_SPAN,
  POLE_HALF,
  wrap,
} from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS, spentOf } from "./steel-stances.js";
import {
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  SPARK,
  STAMP_REACH,
  STEEL,
  STEEL_EDGE,
  stroke,
} from "./steel-vocab.js";

/**
 * The rally plates' shapes: the four party shouts' eye, chevron out, chevron
 * in and bracket, the two self shouts' capped bar and sawtooth (#5630),
 * "For Great Justice!"'s crossed blades (#5650), Leadership's crest, and
 * the cup of a chant that waits for its bearer (#5974, #5989): a filled bowl
 * open outward with a gold bead in it.
 */
export type RallyKind =
  "watch" | "charge" | "retreat" | "shields" | "limit" | "fear" | "justice" | "cup" | CrestKind;

/**
 * Leadership's crest in its three states (#5937, `steel-echoes.ts`): a
 * filled spearhead, bare, hot-tipped, or walled between two posts.
 */
export type CrestKind = "bare" | "hot" | "walled";

/**
 * The rally statuses with a registered look, sorted by id as `worn` is, and
 * each one's shape. Only those with a look: an id here that paints nothing
 * would take the plate from the one that does. The Paragon's Command and
 * Leadership shouts (#5889, #5932, `steel-commands.ts`), anthems (#5923,
 * `steel-chants.ts`), Leadership chants (#5937), Motivation chants (#5974,
 * #5975, #5976, `steel-motivation.ts`) and shouts (#5984, `steel-finales.ts`)
 * and the two chants of no attribute (#5989, `steel-remedies.ts`) share it, so
 * a body under both professions wears one plate.
 */
export const RALLY: ReadonlyMap<string, RallyKind> = new Map([
  ["anthem-of-disruption", "fear"],
  ["anthem-of-envy", "fear"],
  ["anthem-of-flame", "hot"],
  ["anthem-of-fury", "bare"],
  ["anthem-of-guidance", "fear"],
  ["anthem-of-weariness", "fear"],
  ["aria-of-restoration", "cup"],
  ["aria-of-zeal", "cup"],
  ["ballad-of-restoration", "cup"],
  ["brace-yourself", "shields"],
  ["cant-touch-this", "shields"],
  ["charge", "charge"],
  ["chorus-of-restoration", "cup"],
  ["crippling-anthem", "fear"],
  ["defensive-anthem", "walled"],
  ["energizing-chorus", "cup"],
  ["fall-back", "charge"],
  ["fear-me", "fear"],
  ["find-their-weakness", "fear"],
  ["for-great-justice", "justice"],
  ["go-for-the-eyes", "fear"],
  ["godspeed", "charge"],
  ["help", "limit"],
  ["hexbreaker-aria", "cup"],
  ["incoming", "charge"],
  ["its-just-a-flesh-wound", "charge"],
  ["lead-the-way", "charge"],
  ["lyric-of-purification", "cup"],
  ["lyric-of-zeal", "cup"],
  ["make-haste", "charge"],
  ["never-surrender", "limit"],
  ["retreat", "retreat"],
  ["shields-up", "shields"],
  ["song-of-concentration", "cup"],
  ["song-of-power", "cup"],
  ["song-of-purification", "cup"],
  ["song-of-restoration", "cup"],
  ["stand-your-ground", "shields"],
  ["the-power-is-yours", "cup"],
  ["theyre-on-fire", "shields"],
  ["to-the-limit", "limit"],
  ["watch-yourself", "watch"],
  ["we-shall-return", "limit"],
  ["zealous-anthem", "cup"],
]);

/** The plate's half-width round the rim, rad. */
export const PLATE_HALF = 0.24;
/** The place search: its step and how far round the front place it looks, rad. */
const SEARCH_STEP = 0.01;
const SEARCH_REACH = 1.9;
/** The free run's width under which the plate crossfades to the run behind, rad. */
export const FADE_RUN = 0.25;
/** The plate's lit outer edge and the moving edge, in from the body's edge, u. */
const LIT_AT = 1.0;
const MOVING_AT = 0.7;
/** The engraved shape's middle and Charge's hairline, in from the body's edge, u. */
const GLYPH_AT = 2.5;
const HAIR_AT = 4.0;
/** How much of the plate's width its lit edge and hairline run. */
const LIT_SHARE = 0.8;
/** How far a spine stops short of each end of the plate, or of a broken half, rad. */
const SPINE_SHORT = 0.03;
/** A chant's two spines (#5923): how far each runs either side of the plate's middle, and its width, u. */
export const SUNG_OFF = 0.9;
export const SUNG_SPINE = 0.9;
const OUTLINE = 0.8;
const EDGE = 0.5;
const ENGRAVE = 0.75;
const HAIR = 0.5;
const MOVING_WIDTH = 0.9;
/** How far each post of the walled crest stands from the spearhead's middle, u. */
const POST_AT = 1.6;
/** The hot crest's tip: the fire pool's own colour. */
const HOT_TIP = GROUND_ART_LOOK.fire.pool;
/** The cup's bowl, how far its lip stands out from the plate's middle, and the bead in it, u. */
export const BOWL = 2.1;
export const LIP = 0.7;
export const BEAD = 1.4;
const BEAD_RIM = 0.35;
/** The bead's lit core, as a share of it. */
const BEAD_CORE = 0.45;
/** A swelling bead (#5976): its size at the widest, and how long it takes there and back, s. */
export const SWELL = 1.5;
export const SWELL_SECONDS = 2;
const BOWL_STEPS = 8;
const ARC_STEPS = 6;
/** The break's life, s; its first gap and its slide along the rim, rad; how much the halves fade. */
export const BREAK_SECONDS = 0.25;
const BREAK_GAP = 0.04;
export const BREAK_SLIDE = 0.2;
export const BREAK_FADE = 0.8;
const CRACK = 0.9;
/** The bead taken: how far behind it its tail reaches, as a share of its run, and the tail's width, u, and alpha. */
const TAIL = 0.35;
const TAIL_WIDE = 1.3;
const TAIL_ALPHA = 0.9;

/** The plate's owner among `worn`: the first rally id in it, as the renderer sorts it. */
export function rallyOwner(worn: readonly string[]): string | undefined {
  return worn.find((id) => RALLY.has(id));
}

/** A keep-out round the rim: no plate centre within `keep` rad of `centre`. */
interface KeepOut {
  readonly centre: number;
  readonly keep: number;
}

/** `a` taken round into [0, 2π). */
function turned(a: number): number {
  return ((a % TURN) + TURN) % TURN;
}

/**
 * The plate centre's five keep-outs for a body facing `facing`: the top, C2's
 * stitches, Endure Pain's wide yoke, C's front sliver and the pennant's root,
 * each where C slides it, widened by the plate's half-width.
 */
function keepOuts(facing: Point): KeepOut[] {
  return [
    { centre: UP, keep: TOP_FREE + PLATE_HALF },
    { centre: backOf(facing, THREAD_SPAN), keep: THREAD_SPAN + PLATE_HALF },
    { centre: backOf(facing, WIDE_SPAN), keep: WIDE_SPAN + PLATE_HALF },
    { centre: frontOf(facing, SLIVER_SPAN), keep: SLIVER_SPAN + PLATE_HALF },
    { centre: poleAngle(facing), keep: POLE_HALF + PLATE_HALF },
  ];
}

/** Whether the plate's centre may sit at an angle for a body facing `facing`: clear of all five keep-outs. */
export function rallyFree(facing: Point): (a: number) => boolean {
  const outs = keepOuts(facing);
  return (a) => outs.every(({ centre, keep }) => Math.abs(wrap(a - centre)) >= keep);
}

/**
 * The free run of the rim beside the front place, going `way` round from
 * it, on a `SEARCH_STEP` grid: the first free centre within reach, then on
 * while it stays free. Its middle and width, rad; `undefined` with nothing
 * free within reach. Found from the keep-outs' edges, not by stepping.
 */
function runBeside(
  outs: readonly KeepOut[],
  front: number,
  way: number,
): { mid: number; width: number } | undefined {
  // How far round from the front the first free angle lies: out past every keep-out it is in.
  let out = 0;
  for (let pass = 0; pass <= outs.length; pass += 1) {
    let past = 0;
    for (const { centre, keep } of outs) {
      const along = wrap(front + way * out - centre) * way;
      if (Math.abs(along) < keep) {
        past = Math.max(past, keep - along);
      }
    }
    if (past === 0) {
      break;
    }
    out += past;
  }
  const steps = Math.ceil(out / SEARCH_STEP - 1e-9);
  if (steps * SEARCH_STEP > SEARCH_REACH) {
    return undefined;
  }
  const first = front + way * steps * SEARCH_STEP;
  // How far on it stays free: to the nearest keep-out's near edge.
  let room = TURN;
  for (const { centre, keep } of outs) {
    room = Math.min(room, turned((centre - first) * way - keep));
  }
  const width = Math.floor(room / SEARCH_STEP + 1e-9) * SEARCH_STEP;
  return { mid: first + (way * width) / 2, width };
}

/**
 * Where the plate sits for a body facing `facing`, rad, and each place's
 * share, summing to 1: mid the free run just past C's front place the
 * positive way, crossfading (smoothstep on the run's width alone) into mid
 * the run just behind it as the first narrows under `FADE_RUN`. A function
 * of the facing alone: no per-body state, no hysteresis.
 */
export function rallyPlaces(facing: Point): { angle: number; share: number }[] {
  const outs = keepOuts(facing);
  const front = frontOf(facing, SLIVER_SPAN);
  const ahead = runBeside(outs, front, 1);
  const behind = runBeside(outs, front, -1);
  const x = Math.min(1, (ahead?.width ?? 0) / FADE_RUN);
  const share = behind === undefined ? 1 : x * x * (3 - 2 * x);
  const places: { angle: number; share: number }[] = [];
  if (ahead !== undefined && share > 0) {
    places.push({ angle: ahead.mid, share });
  }
  if (behind !== undefined && share < 1) {
    places.push({ angle: behind.mid, share: 1 - share });
  }
  return places;
}

/** Iron-outlined steel on the rim between `a0` and `a1`. */
function paintSkin(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  a0: number,
  a1: number,
  alpha: number,
): void {
  const c = frame.at;
  const r = frame.radius;
  const points = [
    ...arc(c, r - RIM_IN, a0, a1, ARC_STEPS),
    ...arc(c, r - RIM_OUT, a1, a0, ARC_STEPS),
  ];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(OUTLINE, IRON, alpha);
  painter.strokePoints(points, true);
}

/** Places a shape on a plate at `a`: `x` along the rim and `y` out from the body, u, round its middle. */
function plateSpot(frame: OnBodyFrame, a: number): (x: number, y: number) => Point {
  const mid = on(frame.at, frame.radius - GLYPH_AT, a);
  const out = { x: Math.cos(a), y: Math.sin(a) };
  const along = { x: -Math.sin(a), y: Math.cos(a) };
  return (x, y) => ({
    x: mid.x + along.x * x + out.x * y,
    y: mid.y + along.y * x + out.y * y,
  });
}

/** The engraved shape's strokes on a plate at `a`, in iron. */
export function glyphOf(kind: RallyKind, frame: OnBodyFrame, a: number): Point[][] {
  const p = plateSpot(frame, a);
  if (kind === "watch") {
    const ring: Point[] = [];
    for (let index = 0; index <= 12; index += 1) {
      const q = (index / 12) * Math.PI * 2;
      ring.push(p(Math.cos(q) * 1.35, Math.sin(q)));
    }
    return [ring];
  }
  if (kind === "charge") {
    return [[p(-1.5, -1), p(0, 1), p(1.5, -1)]];
  }
  if (kind === "retreat") {
    return [[p(-1.5, 1), p(0, -1), p(1.5, 1)]];
  }
  if (kind === "shields") {
    return [[p(-1.5, -1.1), p(-1.5, 0.7), p(1.5, 0.7), p(1.5, -1.1)]];
  }
  if (kind === "limit") {
    return [
      [p(0, -1.3), p(0, 1)],
      [p(-1.5, 1), p(1.5, 1)],
    ];
  }
  if (kind === "justice") {
    return [
      [p(-1.5, -1.1), p(1.5, 1.1)],
      [p(-1.5, 1.1), p(1.5, -1.1)],
    ];
  }
  if (kind === "walled") {
    return [
      [p(-POST_AT, -1.1), p(-POST_AT, 1.1)],
      [p(POST_AT, -1.1), p(POST_AT, 1.1)],
    ];
  }
  if (kind === "bare" || kind === "hot" || kind === "cup") {
    return [];
  }
  return [[p(-1.8, -0.7), p(-0.9, 0.9), p(0, -0.7), p(0.9, 0.9), p(1.8, -0.7)]];
}

/** The shape's filled parts on a plate at `a`: the eye's pupil, the crest's spearhead and its hot tip, the cup's bowl. */
function fillsOf(
  kind: RallyKind,
  frame: OnBodyFrame,
  a: number,
): { points: Point[]; colour: number }[] {
  const p = plateSpot(frame, a);
  if (kind === "watch") {
    const pupil = [p(-0.35, -0.35), p(0.35, -0.35), p(0.35, 0.35), p(-0.35, 0.35)];
    return [{ points: pupil, colour: IRON }];
  }
  if (kind === "bare" || kind === "hot" || kind === "walled") {
    const head = [p(0, 1.3), p(0.8, 0), p(0, -1.3), p(-0.8, 0)];
    const tip = [p(0, 1.3), p(0.5, 0.5), p(-0.5, 0.5)];
    return [
      { points: head, colour: IRON },
      ...(kind === "hot" ? [{ points: tip, colour: HOT_TIP }] : []),
    ];
  }
  if (kind === "cup") {
    const bowl = Array.from({ length: BOWL_STEPS + 1 }, (_, index) => {
      const q = Math.PI * (1 + index / BOWL_STEPS);
      return p(Math.cos(q) * BOWL, LIP + Math.sin(q) * BOWL);
    });
    return [{ points: bowl, colour: IRON }];
  }
  return [];
}

/** The cup's bead at `p`, `swell` times its size: gold in an iron rim, its core lit. The Motivation echoes' arc wears it too (#5983). */
export function paintBead(painter: SignaturePainter, p: Point, alpha: number, swell = 1): void {
  const radius = BEAD * swell;
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(p.x, p.y, radius + BEAD_RIM);
  painter.fillStyle(PARAGON_GOLD, alpha);
  painter.fillCircle(p.x, p.y, radius);
  painter.fillStyle(SPARK, alpha);
  painter.fillCircle(p.x, p.y, radius * BEAD_CORE);
}

/** How large a swelling bead stands at `frame`: 1 to `SWELL` and back; at rest under reduced motion. */
export function swellOf({ clock, reducedMotion }: OnBodyFrame): number {
  const turn = (clock / SWELL_SECONDS) * 2 * Math.PI;
  return reducedMotion ? 1 : 1 + ((SWELL - 1) * (1 - Math.cos(turn))) / 2;
}

/** What a plate wears beside its shape, and when its end is the break. */
export interface RallyLook {
  /** A's gold hairline along the inner edge: the elites'. */
  readonly hairline: boolean;
  /** Whether the outer edge lights while the body moves. */
  readonly movingEdge: boolean;
  /** Whether the end `frame` breaks the plate, rather than fading it. */
  readonly breaks: (frame: OnBodyFrame) => boolean;
  /** Whether the end `frame` takes the cup's bead to the chest (#5974): what the chant kept, received. */
  readonly taken?: (frame: OnBodyFrame) => boolean;
  /** Whether the cup's bead swells while worn (#5976): the chant that pays all the while. */
  readonly swells?: boolean;
  /** The line along the plate's middle, under the shape: the Paragon's (#5889). */
  readonly spine?: Spine;
  /** Whether the spine is a chant's two lines for one (#5923). */
  readonly sung?: boolean;
}

/** The Warrior's look for `kind`: Charge's hairline, Charge's and Retreat's moving edge, Watch Yourself!'s break. */
function warriorLook(kind: RallyKind): RallyLook {
  return {
    hairline: kind === "charge",
    movingEdge: kind === "charge" || kind === "retreat",
    breaks: (frame) => kind === "watch" && spentOf(frame),
  };
}

/** `look`'s spine along the middle of the steel between `a0` and `a1`; a chant's two, either side of it. */
function paintSpine(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  { spine, sung = false }: RallyLook,
  a0: number,
  a1: number,
  alpha: number,
): void {
  if (spine === undefined) {
    return;
  }
  for (const off of sung ? [-SUNG_OFF, SUNG_OFF] : [0]) {
    const r = frame.radius - GLYPH_AT + off;
    stroke(
      painter,
      arc(frame.at, r, a0 + SPINE_SHORT, a1 - SPINE_SHORT, ARC_STEPS),
      sung ? SUNG_SPINE : spine.width,
      spine.colour,
      alpha,
    );
  }
}

/**
 * One plate of `kind` centred on `a`: the skin, its spine, its lit edge, the
 * shape, the hairline and the moving edge; `emptied`, a cup whose bead has gone.
 */
function paintPlate(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: RallyKind,
  look: RallyLook,
  a: number,
  alpha: number,
  emptied = false,
): void {
  const c = frame.at;
  const r = frame.radius;
  paintSkin(painter, frame, a - PLATE_HALF, a + PLATE_HALF, alpha);
  paintSpine(painter, frame, look, a - PLATE_HALF, a + PLATE_HALF, alpha);
  const lit = PLATE_HALF * LIT_SHARE;
  stroke(painter, arc(c, r - LIT_AT, a - lit, a + lit, ARC_STEPS), EDGE, STEEL_EDGE, alpha);
  for (const line of glyphOf(kind, frame, a)) {
    stroke(painter, line, ENGRAVE, IRON, alpha);
  }
  for (const { points, colour } of fillsOf(kind, frame, a)) {
    painter.fillStyle(colour, alpha);
    painter.fillPoints(points, true);
  }
  if (kind === "cup" && !emptied) {
    const swell = look.swells === true ? swellOf(frame) : 1;
    paintBead(painter, plateSpot(frame, a)(0, LIP), alpha, swell);
  }
  if (look.hairline) {
    stroke(painter, arc(c, r - HAIR_AT, a - lit, a + lit, ARC_STEPS), HAIR, ELITE_GOLD, alpha);
  }
  if (frame.moving !== undefined && look.movingEdge) {
    stroke(
      painter,
      arc(c, r - MOVING_AT, a - PLATE_HALF, a + PLATE_HALF, ARC_STEPS),
      MOVING_WIDTH,
      SPARK,
      alpha,
    );
  }
}

/** The plate of `kind` at each of `rallyPlaces`, at `alpha` times each place's share. */
function paintRally(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: RallyKind,
  look: RallyLook,
  alpha: number,
): void {
  for (const { angle, share } of rallyPlaces(frame.facing)) {
    paintPlate(painter, frame, kind, look, angle, alpha * share);
  }
}

/**
 * How far a half slides `way` round the rim from the plate at `a`: `gap`,
 * or less where the top's keep-out (Arcane's, and every body's r+8 line
 * above) begins.
 */
function slideOf(a: number, way: number, gap: number): number {
  const ahead = wrap(UP - (a + way * PLATE_HALF)) * way;
  return ahead > 0 ? Math.max(0, Math.min(gap, ahead - TOP_FREE)) : gap;
}

/**
 * The break at `a`, `k` 0..1 through its 250 ms: the plate split across its
 * middle, `look`'s spine with it, an iron-dark crack for the first half, the halves sliding apart
 * along the rim and fading, never into the rim's top. Nothing thrown off
 * the body.
 */
function paintBreak(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  a: number,
  k: number,
  alpha: number,
  look: RallyLook,
): void {
  const gap = BREAK_GAP + BREAK_SLIDE * k;
  const fade = alpha * (1 - k * BREAK_FADE);
  const low = slideOf(a, -1, gap);
  const high = slideOf(a, 1, gap);
  paintSkin(painter, frame, a - PLATE_HALF - low, a - low, fade);
  paintSkin(painter, frame, a + high, a + PLATE_HALF + high, fade);
  paintSpine(painter, frame, look, a - PLATE_HALF - low, a - low, fade);
  paintSpine(painter, frame, look, a + high, a + PLATE_HALF + high, fade);
  if (k < 0.5) {
    const c = frame.at;
    const r = frame.radius;
    const crack = [
      on(c, r - RIM_IN + 0.3, a - 0.03),
      on(c, r - GLYPH_AT, a + 0.03),
      on(c, r - RIM_OUT - 0.3, a - 0.02),
    ];
    stroke(painter, crack, CRACK, IRON_DARK, alpha * (1 - k));
  }
}

/** The bead run in to `at` from `from` u out at angle `a`, `k` 0..1 through its way, its gold tail behind it. */
export function paintBeadRun(
  painter: SignaturePainter,
  at: Point,
  from: number,
  a: number,
  k: number,
  alpha: number,
): void {
  const run = (share: number): Point => on(at, from * (1 - Math.max(0, share)), a);
  stroke(painter, [run(k - TAIL), run(k)], TAIL_WIDE, PARAGON_GOLD, TAIL_ALPHA * alpha);
  paintBead(painter, run(k), alpha);
}

/**
 * The bead taken from the plate at `a`, `k` 0..1 through its 250 ms: the
 * bead runs from the cup to the chest with a gold tail, the empty plate going
 * out behind it. Nothing snaps.
 */
function paintTaken(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: RallyKind,
  look: RallyLook,
  a: number,
  k: number,
  alpha: number,
): void {
  paintPlate(painter, frame, kind, look, a, alpha * (1 - k * BREAK_FADE), true);
  paintBeadRun(painter, frame.at, frame.radius - GLYPH_AT + LIP, a, k, alpha);
}

/** Whether the end frame's `worn` holds a rally id besides its own: the next owner takes the plate. */
function othersWorn(frame: OnBodyFrame): boolean {
  return frame.worn.some((id) => id !== frame.statusId && RALLY.has(id));
}

/** What a plate may paint round a body: its own rim and the outline's half-width. */
function rallyBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/**
 * A party shout's worn look (#5629): `kind`'s plate on the rim while its
 * status owns it, and its end: the break or the bead taken where `look` says
 * so, or C2's fade.
 */
export function rally(kind: RallyKind, look: RallyLook = warriorLook(kind)): OnBodyArt {
  return {
    paintUnder() {
      // The plate is on the rim, over the body.
    },
    paintOver(painter, frame) {
      if (rallyOwner(frame.worn) === frame.statusId) {
        paintRally(painter, frame, kind, look, 1);
      }
    },
    bounds: rallyBounds,
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (look.breaks(frame)) {
          const age = t * FADE_SECONDS;
          if (age > BREAK_SECONDS) {
            return;
          }
          const k = frame.reducedMotion ? 0 : age / BREAK_SECONDS;
          for (const { angle, share } of rallyPlaces(frame.facing)) {
            paintBreak(painter, frame, angle, k, share, look);
          }
          return;
        }
        if (look.taken?.(frame) === true) {
          const age = t * FADE_SECONDS;
          if (age > BREAK_SECONDS) {
            return;
          }
          const k = frame.reducedMotion ? 1 : age / BREAK_SECONDS;
          for (const { angle, share } of rallyPlaces(frame.facing)) {
            paintTaken(painter, frame, kind, look, angle, k, share);
          }
          return;
        }
        if (!frame.reducedMotion && !othersWorn(frame)) {
          paintRally(painter, frame, kind, look, 1 - t);
        }
      },
    },
  };
}

const TAKE_BARK = bark("take", true);

/**
 * Victory Is Mine!'s take (#5630): the bark at the foe it named, with the
 * elite's hairline, every time it is used; then C's breath at the Warrior
 * on its heal and A's glint at the hand on its Energy, each unchanged and
 * only when it came. No condition on the foe: the bark alone.
 */
export const TAKE: ImpactArt = {
  ...TAKE_BARK,
  life: (frame) => Math.max(TAKE_BARK.life(frame), BREATH.life(frame), GLINT_AT + BLOW_SECONDS),
  paintAir(painter, frame) {
    // C's breath holds its last stroke past its fade: the take ends it there.
    if (frame.age <= BREATH.life(frame)) {
      BREATH.paintAir(painter, frame);
    }
    paintGlint(painter, frame);
  },
  bounds(x, y, radius) {
    const ring = TAKE_BARK.bounds(x, y, radius);
    const breath = BREATH.bounds(x, y, radius);
    return {
      left: Math.min(ring.left, breath.left),
      top: Math.min(ring.top, breath.top),
      right: Math.max(ring.right, breath.right),
      bottom: Math.max(ring.bottom, breath.bottom),
    };
  },
};

const ORDER_BARK = bark("order");

/**
 * Where the sweep's ticks are thrown from under `hit`: where the Warrior
 * shouted; with that never seen, A's `swingOf` source.
 */
export function sweepFrom(frame: ImpactFrame, hit: ImpactHit): Point {
  return frame.shoutedFrom?.at ?? swingOf(frame, hit).from;
}

/** A box `STAMP_REACH` round `at`: one fall and its ticks. */
function fallBox(at: Point) {
  return {
    left: at.x - STAMP_REACH,
    top: at.y - STAMP_REACH,
    right: at.x + STAMP_REACH,
    bottom: at.y + STAMP_REACH,
  };
}

/**
 * The sweep (#5630): `shout`'s bark, then A's fall under each knocked foe
 * with A's timing, its ticks thrown away from where the Warrior shouted,
 * under K's clamp against the Warrior and every hit. Nobody knocked: the
 * bark alone.
 */
export function sweep(shout: ImpactArt): ImpactArt {
  return {
    ...shout,
    life: (frame) =>
      frame.hits.some((hit) => hit.knocked)
        ? Math.max(shout.life(frame), FALL_SECONDS)
        : shout.life(frame),
    paintGround(painter, frame) {
      shout.paintGround(painter, frame);
      for (const hit of frame.hits) {
        if (hit.knocked) {
          paintClampedFall(painter, frame, hit.at, sweepFrom(frame, hit));
        }
      }
    },
    bounds(x, y, radius) {
      const ring = shout.bounds(x, y, radius);
      const fall = fallBox({ x, y });
      return {
        left: Math.min(ring.left, fall.left),
        top: Math.min(ring.top, fall.top),
        right: Math.max(ring.right, fall.right),
        bottom: Math.max(ring.bottom, fall.bottom),
      };
    },
    hitBounds: fallBox,
  };
}

/** "None Shall Pass!"'s sweep (#5630): the order bark's. */
export const SWEEP = sweep(ORDER_BARK);

export const STEEL_SHOUTS_SIGNATURES: SignatureTable = {
  // Tactics: the party shouts (#5629).
  "warrior.watch-yourself": capped({ impact: bark("order"), onBody: rally("watch") }),
  "warrior.charge": capped({ impact: bark("order", true), onBody: rally("charge") }),
  "warrior.retreat": capped({ impact: bark("order"), onBody: rally("retreat") }),
  "warrior.shields-up": capped({ impact: bark("order"), onBody: rally("shields") }),
  // Tactics: the self shouts and the payoffs (#5630).
  "warrior.to-the-limit": capped({ impact: bark("order"), onBody: rally("limit") }),
  "warrior.fear-me": capped({ impact: bark("order"), onBody: rally("fear") }),
  "warrior.victory-is-mine": capped({ impact: TAKE }),
  "warrior.none-shall-pass": capped({ impact: SWEEP }),
};
