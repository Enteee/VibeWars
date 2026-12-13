import type { CreatureLook } from "@vibewars/game-core";

import { VIEW_SQUASH } from "./camera.js";
import { beastSlices } from "./stack-beasts.js";
import { minionSlices } from "./stack-minions.js";
import { ghostSpiritSlices, stagSpiritSlices } from "./stack-spirits.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * The stacked figure (ADR-0057, #4031): slices of a figure, from the
 * ground up, each lifted `STACK_STEP` over the one below, in body radii,
 * `x` forward and `y` to the right. Since every body (#5183) and every
 * humanoid creature (#5194) is drawn by its character definition, only
 * the beasts, the minions and the spirits are sliced; the poses, the
 * headings and the measures a body's frame is placed by stay here.
 */

/**
 * One slice: its polygons, its tone (a creature's fixed
 * colour), how lit it is (1 full colour, less darker toward the
 * ground), its lift, how many `STACK_STEP`s a breath or a stride's bob
 * lifts it on top (#4060), and how opaque it is. The lift counts from 0
 * on the ground: a torso shares its shoulders' lift, and a prop held in
 * the hand restarts lower than the head listed before it (#4171).
 */
export interface StackSlice {
  readonly parts: readonly (readonly Point[])[];
  readonly tone: number;
  readonly light: number;
  readonly lift: number;
  readonly rise: number;
  readonly alpha: number;
}

/**
 * Standing, two breaths in (#4060), the four walk frames (a foot down,
 * passing, the other foot down, passing) and the cast lean.
 */
export const STACK_POSES = [
  "stand",
  "breath-a",
  "breath-b",
  "contact-a",
  "pass-a",
  "contact-b",
  "pass-b",
  "cast",
] as const;
export type StackPose = (typeof STACK_POSES)[number];

/**
 * A swing's wind-up and strike (#4920): baked only for a look drawn by
 * its character definition, whose weapon is part of its body.
 */
export const ATTACK_POSES = ["attack-a", "attack-b"] as const;
export type AttackPose = (typeof ATTACK_POSES)[number];

/**
 * Heading buckets a figure turns in: sixteen (#4060), as #4031's turning
 * sheet showed ADR-0057's eight step visibly.
 */
export const STACK_HEADINGS = 16;

/**
 * How far each slice rises over the one below, in body radii: the
 * preset's 1 px `step` on its 12 px body.
 */
export const STACK_STEP = 1 / 12;

/** Sides of a round slice (the preset's `seg`). */
export const STACK_SEGMENTS = 18;

/** How far lower slices darken: the preset's `contrast`. */
export const STACK_CONTRAST = 0.75;

/** The shadow under a figure's feet: the preset's ambient occlusion. */
export const STACK_SHADOW_ALPHA = 0.5;

/** The silhouette's outline: 1 px of near black (ADR-0057, Shading). */
export const STACK_OUTLINE = 0x08080a;
export const STACK_OUTLINE_WIDTH = 1;

/** An ellipse of `n` sides round `cx`, `cy`, turned `turn` radians. */
export function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n = STACK_SEGMENTS,
  turn = 0,
): Point[] {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const px = rx * Math.cos(a);
    const py = ry * Math.sin(a);
    return { x: cx + px * cos - py * sin, y: cy + px * sin + py * cos };
  });
}

/**
 * The shapes the cape layer is baked in (#4312): hanging at rest, lifted
 * and trailing out behind at a walk and a run, and swung to the body's
 * left or right in a turn. The arena picks one by its spring and turns
 * and stretches it between them.
 */
export const CAPE_STATES = ["hang", "lift", "trail", "swing-left", "swing-right"] as const;

export type CapeState = (typeof CAPE_STATES)[number];

/** How many lifts a figure has: its highest slice's, and every one under it. */
export function stackLifts(slices: readonly { readonly lift: number }[]): number {
  return slices.reduce((top, slice) => Math.max(top, slice.lift), -1) + 1;
}

/**
 * The lifts a body stands in, which every pose shares: the badge and the
 * frame are sized to it. The stacked plate figure stood in these before
 * #5183 and #5194 drew every body and humanoid by its character definition.
 */
export const STACK_SLICES = 28;

/** How far a figure's top rises over its feet, in body radii. */
export const STACK_HEIGHT = STACK_SLICES * STACK_STEP;

/**
 * Stations from a lying figure's feet to its middle (#4286), the waist:
 * its frame is pivoted there, so it fits every heading in a square.
 */
export const LYING_PIVOT = 14;

/** The most lifts a lying figure has (#4286): its head, and the visor on it. */
export const LYING_LIFTS = 5;

/**
 * A lying figure's shadow (#4286), a body of radius `r` at `x`, `y`
 * facing `facing`: an ellipse 1.5 r long by 0.65 r along its body,
 * centred 1.2 r behind its feet, squashed onto the ground.
 */
export function lyingShadow(x: number, y: number, r: number, facing: number): Point[] {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  return ellipse(-1.2 * r, 0, 1.5 * r, 0.65 * r, STACK_SEGMENTS).map((p) => ({
    x: x + p.x * cos - p.y * sin,
    y: y + (p.x * sin + p.y * cos) * VIEW_SQUASH,
  }));
}

/** Seconds a knocked-down figure takes to tip over (#4286). */
export const KNOCKDOWN_FALL_SECONDS = 0.15;
/** Seconds a knocked-down figure takes to get up, at the end of its knockdown (#4286). */
export const KNOCKDOWN_RISE_SECONDS = 0.2;
/** How much longer than it lies the lying frame starts as it tips over (#4286). */
const KNOCKDOWN_STRETCH = 1.3;

/**
 * How a knocked-down figure shows (#4286), `remaining` seconds left of a
 * knockdown `total` long: the standing frame fading out over the fall as
 * the lying one fades in, stretched along its length from 1.3× to 1×,
 * and back over the rise. A knockdown too short for both shares itself
 * between them, so they meet. Reduced motion lies the whole time.
 */
export function knockdownBlend(
  remaining: number,
  total: number,
  reducedMotion: boolean,
): { readonly standingAlpha: number; readonly lyingAlpha: number; readonly lyingStretch: number } {
  const share = Math.min(1, total / (KNOCKDOWN_FALL_SECONDS + KNOCKDOWN_RISE_SECONDS));
  const fall = KNOCKDOWN_FALL_SECONDS * share;
  const rise = KNOCKDOWN_RISE_SECONDS * share;
  const elapsed = total - remaining;
  let lying = 1;
  if (!reducedMotion && elapsed < fall) {
    lying = Math.max(0, elapsed / fall);
  } else if (!reducedMotion && remaining < rise) {
    lying = Math.max(0, remaining / rise);
  }
  return {
    standingAlpha: 1 - lying,
    lyingAlpha: lying,
    lyingStretch: KNOCKDOWN_STRETCH - (KNOCKDOWN_STRETCH - 1) * lying,
  };
}

/** The bucket `facing` (radians) turns a figure into: the nearest of `STACK_HEADINGS`. */
export function headingBucket(facing: number): number {
  const turn = Math.round(facing / ((Math.PI * 2) / STACK_HEADINGS));
  return ((turn % STACK_HEADINGS) + STACK_HEADINGS) % STACK_HEADINGS;
}

/** The facing a bucket is drawn at. */
export function bucketFacing(bucket: number): number {
  return (bucket * Math.PI * 2) / STACK_HEADINGS;
}

/** `colour` lit to `light`: darker below 1 by `STACK_CONTRAST`, brighter above. */
export function stackShade(colour: number, light: number): number {
  const k = 1 - STACK_CONTRAST * (1 - Math.min(light, 1)) + Math.max(0, light - 1);
  const channel = (shift: number): number =>
    Math.min(255, Math.floor(((colour >> shift) & 0xff) * k)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** One polygon of a figure, placed: offset from its feet, lifted, coloured. */
export interface StackLayer {
  readonly points: readonly Point[];
  readonly colour: number;
  readonly alpha: number;
}

/**
 * The polygons of `slices`, slice `i` in `colours[i]`, turned to `facing`
 * at radius `r` and lifted, each lift `step` radii over the last,
 * relative to the centre of the feet: what the bake fills, bottom to
 * top. Slices go up by lift, those on one lift in list order, so a prop
 * restarting at the hand is painted under the head listed before it
 * (#4171).
 */
function placeSlices(
  slices: readonly StackSlice[],
  colours: readonly number[],
  facing: number,
  r: number,
  step: number,
): StackLayer[] {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const order = slices.map((slice, i) => ({ slice, colour: colours[i] ?? STACK_OUTLINE }));
  order.sort((a, b) => a.slice.lift - b.slice.lift);
  const layers: StackLayer[] = [];
  for (const { slice, colour } of order) {
    const lift = (slice.lift + 1) * step * r;
    const rise = slice.rise * step * r;
    for (const part of slice.parts) {
      layers.push({
        points: part.map((p) => ({
          x: (p.x * cos - p.y * sin) * r,
          y: (p.x * sin + p.y * cos) * r * VIEW_SQUASH - lift - rise,
        })),
        colour,
        alpha: slice.alpha,
      });
    }
  }
  return layers;
}

/**
 * How far past a side heading a figure turns away before its cape's back,
 * and the emblem on it, faces the camera: the sine of its facing.
 */
export const EMBLEM_AWAY = 0.1;

/** A creature's `slices`, shaded in their own colours, placed (`placeSlices`). */
export function creatureLayers(
  slices: readonly StackSlice[],
  facing: number,
  r: number,
): StackLayer[] {
  const colours = slices.map((slice) => stackShade(slice.tone, slice.light));
  return placeSlices(slices, colours, facing, r, STACK_STEP);
}

/**
 * World units walked over one whole walk cycle, its four frames (#4060):
 * the 0.36 s cycle #4031 strode in, at the 180 units a second of a run.
 * The cycle follows the distance, so a snare slows it and a boost speeds it.
 */
export const STACK_STRIDE_UNITS = 64;

/** The walk frames, in the order a stride goes through them. */
const WALK: readonly StackPose[] = ["contact-a", "pass-a", "contact-b", "pass-b"];

/**
 * How much of a stride each walk frame holds under a limp (#4728): planted
 * long on the bad leg (contact-a), a short quick step on the good one.
 */
const LIMP_SHARES: readonly number[] = [0.45, 0.2, 0.15, 0.2];

/** How far a limping figure sinks onto its bad leg, world units at a radius of 12 (#4728). */
export const LIMP_DIP = 3;

/** Seconds a cape takes to settle once its body stops (#4060). */
export const STACK_CAPE_SETTLE_SECONDS = 0.4;

/** One breath in and out of a standing body, seconds (#4060). */
export const STACK_BREATH_SECONDS = 3;

/** What picks a body's pose (`stackPose`). */
export interface StackPoseState {
  readonly casting: boolean;
  /** World units it has walked, all told: where it is in its stride. */
  readonly walked: number;
  /** Seconds since it stopped walking; 0 or less while it walks. */
  readonly stoppedFor: number;
  readonly now: number;
  /** Its own offset into a breath, 0 to 1, so a crowd does not breathe in step. */
  readonly phase: number;
  readonly reducedMotion: boolean;
  /** Crippled (#4728): it limps, its stride uneven. */
  readonly limping: boolean;
}

/** How far into its stride `walked` units are, 0 to 1. */
function strideAt(walked: number): number {
  const at = walked / STACK_STRIDE_UNITS;
  return at - Math.floor(at);
}

/** The walk frame `walked` units into a stride, unevenly under a limp (#4728). */
function walkFrame(walked: number, limping: boolean): number {
  const at = strideAt(walked);
  if (!limping) {
    return Math.min(Math.floor(at * WALK.length), WALK.length - 1);
  }
  let end = 0;
  for (const [frame, share] of LIMP_SHARES.entries()) {
    end += share;
    if (at < end) {
      return frame;
    }
  }
  return WALK.length - 1;
}

/**
 * How many world units lower a limping figure of radius `r` is drawn (#4728): 0
 * off its bad leg, sinking to `LIMP_DIP` at the middle of contact-a and
 * rising again. None unless it walks in that frame, so never under
 * reduced motion, casting or standing.
 */
export function limpDip(state: StackPoseState, r: number): number {
  if (!state.limping || stackPose(state) !== "contact-a" || state.stoppedFor > 0) {
    return 0;
  }
  const share = LIMP_SHARES[0] ?? 1;
  return LIMP_DIP * (r / 12) * Math.sin((Math.PI * strideAt(state.walked)) / share);
}

/**
 * The pose a body stands in (#4060): leaning into a cast; while it walks,
 * the walk frame its distance reaches; for the first half of its cape's
 * settling, the passing frame next in its stride, the cape still out;
 * else breathing, in, held and out, every `STACK_BREATH_SECONDS`. Under
 * reduced motion it never strides, sways, breathes or leans: only its
 * heading turns it, which is state, not motion (ADR-0057).
 */
export function stackPose(state: StackPoseState): StackPose {
  if (state.reducedMotion) {
    return "stand";
  }
  if (state.casting) {
    return "cast";
  }
  const frame = walkFrame(state.walked, state.limping);
  if (state.stoppedFor <= 0) {
    return WALK[frame] ?? "stand";
  }
  if (state.stoppedFor < STACK_CAPE_SETTLE_SECONDS / 2) {
    return WALK[frame | 1] ?? "stand";
  }
  const breath = (1 - Math.cos(2 * Math.PI * (state.now / STACK_BREATH_SECONDS + state.phase))) / 2;
  return breath < 1 / 3 ? "stand" : breath < 2 / 3 ? "breath-a" : "breath-b";
}

/** Seconds a figure takes to turn to a new heading (#4060). */
export const STACK_TURN_SECONDS = 0.12;

/** A figure's heading as it turns: the bucket drawn, and the turn it is in. */
export interface StackTurn {
  readonly drawn: number;
  readonly from: number;
  readonly to: number;
  readonly startedAt: number;
}

const bucketOf = (turn: number): number =>
  ((turn % STACK_HEADINGS) + STACK_HEADINGS) % STACK_HEADINGS;

/** Buckets from `from` to `to` the short way round: negative turns back. */
export function shortTurn(from: number, to: number): number {
  const ahead = bucketOf(to - from);
  return ahead > STACK_HEADINGS / 2 ? ahead - STACK_HEADINGS : ahead;
}

/**
 * `turn` a frame on at `now`, towards bucket `target` (#4060): a new
 * heading starts a turn from the bucket drawn, which eases there over
 * `STACK_TURN_SECONDS` through the buckets between, the short way, never
 * more than one bucket a frame. The first frame stands at `target`.
 */
export function stepTurn(turn: StackTurn | undefined, target: number, now: number): StackTurn {
  if (turn === undefined) {
    return { drawn: target, from: target, to: target, startedAt: now };
  }
  const restart = target !== turn.to;
  const from = restart ? turn.drawn : turn.from;
  const startedAt = restart ? now : turn.startedAt;
  const t = Math.min(1, Math.max(0, (now - startedAt) / STACK_TURN_SECONDS));
  const want = bucketOf(from + Math.round(shortTurn(from, target) * t * t * (3 - 2 * t)));
  const step = Math.max(-1, Math.min(1, shortTurn(turn.drawn, want)));
  return { drawn: bucketOf(turn.drawn + step), from, to: target, startedAt };
}

/**
 * The buckets the atlas bakes (#4060): those facing left of the screen,
 * a quarter turn either side of straight left, both ends included.
 */
export const STACK_BAKED_HEADINGS: readonly number[] = Array.from(
  { length: STACK_HEADINGS / 2 + 1 },
  (_, i) => STACK_HEADINGS / 4 + i,
);

/**
 * The buckets a look with an emblem bakes as well (#4308): those facing
 * away right of the screen, whose mirror would show its emblem flipped.
 * The side bucket shows no emblem, so it stays a mirror.
 */
export const STACK_EMBLEM_HEADINGS: readonly number[] = Array.from(
  { length: STACK_HEADINGS / 4 - 1 },
  (_, i) => (STACK_HEADINGS * 3) / 4 + 1 + i,
);

/** A pose seen in a mirror: the other foot leads. */
function mirroredPose(pose: StackPose): StackPose {
  switch (pose) {
    case "contact-a":
      return "contact-b";
    case "contact-b":
      return "contact-a";
    case "pass-a":
      return "pass-b";
    case "pass-b":
      return "pass-a";
    default:
      return pose;
  }
}

/** A cape state seen in a mirror: a swing goes the other way. */
function mirroredCape(state: CapeState): CapeState {
  switch (state) {
    case "swing-left":
      return "swing-right";
    case "swing-right":
      return "swing-left";
    default:
      return state;
  }
}

/** The bucket `bucket` is baked as, and whether it is its mirror (`bakedFrame`). */
function bakedHeading(
  bucket: number,
  emblem: boolean,
): { readonly bucket: number; readonly flipped: boolean } {
  if (STACK_BAKED_HEADINGS.includes(bucket) || (emblem && STACK_EMBLEM_HEADINGS.includes(bucket))) {
    return { bucket, flipped: false };
  }
  return { bucket: bucketOf(STACK_HEADINGS / 2 - bucket), flipped: true };
}

/**
 * Where a figure at `bucket` in `pose` is in the atlas (#4060). A figure
 * is the same both sides of its spine, so one facing right of the screen
 * is the one facing as far left, in the mirrored pose, flipped: the atlas
 * bakes only `STACK_BAKED_HEADINGS`.
 */
export function bakedFrame(
  bucket: number,
  pose: StackPose,
): { readonly bucket: number; readonly pose: StackPose; readonly flipped: boolean } {
  const baked = bakedHeading(bucket, false);
  return { ...baked, pose: baked.flipped ? mirroredPose(pose) : pose };
}

/**
 * Where a figure at `bucket` in a swing's `pose` is in the atlas
 * (#4920): mirrored as `bakedFrame`, the pose kept, as a swing has no
 * left and right foot to swap.
 */
export function bakedAttack(
  bucket: number,
  pose: AttackPose,
): { readonly bucket: number; readonly pose: AttackPose; readonly flipped: boolean } {
  return { ...bakedHeading(bucket, false), pose };
}

/**
 * Where a cape at `bucket` in `state` is in the atlas (#4312), mirrored
 * as its figure is (`bakedFrame`); for a cape with an `emblem`, whose
 * mirror would flip it, `STACK_EMBLEM_HEADINGS` are baked too (#4308).
 */
export function bakedCape(
  bucket: number,
  state: CapeState,
  emblem: boolean,
): { readonly bucket: number; readonly state: CapeState; readonly flipped: boolean } {
  const baked = bakedHeading(bucket, emblem);
  return { ...baked, state: baked.flipped ? mirroredCape(state) : state };
}

/**
 * The profession badge on top of a figure (ADR-0057): a dark disc with a
 * rim, the glyph on it in `professionGlyphTint`.
 */
export const STACK_BADGE_RIM = 0x14100c;
export const STACK_BADGE_FILL = 0x2c2620;

/**
 * The badge disc on top of a figure of body radius `r`, `tall` radii
 * high, a body's unless a creature's (#4172): its radius, and how far its
 * centre stands over the feet, just clear of the crest (the preset's
 * badge, grown to fit today's glyph).
 */
export function stackBadge(
  r: number,
  tall = STACK_HEIGHT,
): { readonly radius: number; readonly rise: number } {
  const radius = Math.max(5, r * 0.6);
  return { radius, rise: tall * r + r * 0.1 + radius * 0.6 };
}

/**
 * How much higher than over a flat disc the things over a figure's head
 * stand: from its edge, `r` over the feet, to the top of its badge's rim,
 * on a figure `tall` radii high.
 */
export function stackOverheadRise(r: number, tall = STACK_HEIGHT): number {
  const badge = stackBadge(r, tall);
  return badge.rise + badge.radius + 1 - r;
}

/**
 * The poses a creature's figure stands in (#4171): still, and the two
 * feet of a stride. A creature does not breathe or lean into a cast.
 */
export type CreaturePose = "stand" | "stride-a" | "stride-b";

/** How a stacked creature turns and moves: its heading buckets and its poses. */
export interface CreatureStack {
  readonly headings: number;
  readonly poses: readonly CreaturePose[];
}

/** A creature that turns in 8 headings and walks. */
const WALKER: CreatureStack = { headings: 8, poses: ["stand", "stride-a", "stride-b"] };

/**
 * The creature looks drawn as figures (#4171), the rest keep their disc.
 * A spirit stands and turns in every heading a body does: a binding
 * spirit's ghost (#4428) its reaching arm, a nature spirit's stag (#4430)
 * its antlers. Pets and NPCs (#4173) turn and walk.
 */
const CREATURE_STACKS: Readonly<Partial<Record<CreatureLook, CreatureStack>>> = {
  "nature-spirit": { headings: STACK_HEADINGS, poses: ["stand"] },
  "binding-spirit": { headings: STACK_HEADINGS, poses: ["stand"] },
  "ghostly-hero": WALKER,
  beast: WALKER,
  rat: WALKER,
  guard: WALKER,
  priest: WALKER,
  "guild-lord": WALKER,
  "bone-minion": WALKER,
  "bone-horror": WALKER,
  "bone-fiend": WALKER,
  "vampiric-horror": WALKER,
  "shambling-horror": WALKER,
  "jagged-horror": WALKER,
  "flesh-golem": WALKER,
};

/** How `look` turns and moves as a figure, or `undefined` when it stays a disc. */
export function creatureStack(look: CreatureLook): CreatureStack | undefined {
  return CREATURE_STACKS[look];
}

/**
 * The pose of `stack` a body's `pose` is: a stride's contact frames
 * stride, the rest stand, and a creature that does not walk always stands.
 */
export function creaturePose(stack: CreatureStack, pose: StackPose): CreaturePose {
  const moved = pose === "contact-a" ? "stride-a" : pose === "contact-b" ? "stride-b" : "stand";
  return stack.poses.includes(moved) ? moved : "stand";
}

/** The bucket of `stack`'s headings nearest a body's heading `bucket`. */
export function creatureBucket(stack: CreatureStack, bucket: number): number {
  return Math.round((bucket * stack.headings) / STACK_HEADINGS) % stack.headings;
}

/** The facing a creature's heading bucket is drawn at. */
export function creatureFacing(stack: CreatureStack, bucket: number): number {
  return (bucket * Math.PI * 2) / stack.headings;
}

/**
 * The slices of creature `look` in `pose` (#4171), ground first, in their
 * own colours: no team is baked in, the plate under the figure carries it.
 * `undefined` for a look still drawn as a disc.
 */
export function creatureSlices(
  look: CreatureLook,
  pose: CreaturePose,
): readonly StackSlice[] | undefined {
  switch (look) {
    case "nature-spirit":
      return stagSpiritSlices();
    case "binding-spirit":
      return ghostSpiritSlices();
    case "beast":
    case "rat":
      return beastSlices(look, pose);
    case "bone-minion":
    case "bone-horror":
    case "bone-fiend":
    case "vampiric-horror":
    case "shambling-horror":
    case "jagged-horror":
    case "flesh-golem":
      return minionSlices(look, pose);
    default:
      return undefined;
  }
}
