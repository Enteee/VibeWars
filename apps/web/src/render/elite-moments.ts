import { getSkill, type Vec2 } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import type { SignaturePainter } from "./skill-signatures.js";

/**
 * Elite moments (#5274): using an elite, the one gold-framed skill on a
 * GW1 bar, gets a short gold beat. An elite used in view, anyone's
 * (#5362), punches the camera in a little and warms the screen's edges,
 * and each leaves a thin gold sigil under its caster. Gold is neither red nor blue, so it never
 * reads as friend or foe. Render only, and never in the way.
 *
 * No Phaser here, so it can be tested in Node.
 */

/** The elite frame's gold, as the HUD's (`--elite`). */
export const ELITE_GOLD = 0xd4a72c;
/** The edge glow's warm gold-white. */
export const ELITE_GLOW = 0xffe6a0;

/** The punch: the camera zooms in this much, then eases back. */
export const PUNCH_ZOOM = 1.04;
export const PUNCH_IN_SECONDS = 0.08;
export const PUNCH_OUT_SECONDS = 0.25;
/** The edge glow's peak alpha, and how long it lasts. */
export const GLOW_PEAK = 0.22;
export const GLOW_SECONDS = 0.4;
/** The sigil grows to this many body radii over its seconds, fading. */
export const SIGIL_REACH = 1.5;
export const SIGIL_SECONDS = 0.6;
/** Past this many sigils at once, the oldest go. */
export const MAX_ELITE_SIGILS = 32;

const SIGIL_FROM = 0.6;
const SIGIL_ALPHA = 0.9;
const SIGIL_WIDTH = 1.5;
/** The frame motif's diamonds, at the ring's four quarters. */
const DIAMOND = 0.16;
const DIAMOND_GAP = 0.12;

/** An elite used by a body in the state, and where it stood. */
export interface EliteCast {
  readonly casterId: string;
  readonly position: Vec2;
  readonly layer: number;
  readonly radius: number;
}

/** What the camera shows, in world px: `camera.worldView`. */
export interface ViewRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What an elite moment needs of a body in the state. */
export interface EliteBody {
  readonly position: Vec2;
  readonly layer: number;
  readonly radius: number;
  readonly dead: boolean;
}

/** A sigil on the ground where its caster stood, on that layer. */
export interface EliteSigil {
  readonly position: Vec2;
  readonly layer: number;
  readonly radius: number;
  ageSeconds: number;
}

/**
 * The elites `message` used: one per `skill-used` event of an elite skill
 * by a living body in the state, whoever it is.
 */
export function eliteCastsIn(
  message: CombatMessage,
  bodyOf: (id: string) => EliteBody | undefined,
): readonly EliteCast[] {
  const casts: EliteCast[] = [];
  for (const event of message.events) {
    if (event.kind !== "skill-used" || getSkill(event.skillId)?.elite !== true) {
      continue;
    }
    const caster = bodyOf(event.casterId);
    if (caster === undefined || caster.dead) {
      continue;
    }
    casts.push({
      casterId: event.casterId,
      position: caster.position,
      layer: caster.layer,
      radius: caster.radius,
    });
  }
  return casts;
}

/**
 * Whether any of `casts` is drawn in `view`: its edge counts as in
 * (#5362). A caster on a raised layer is drawn `liftOf` px above where it
 * stands, as its sigil is, so that is the point tested.
 */
export function anyInView(
  casts: readonly EliteCast[],
  view: ViewRect,
  liftOf: (position: Vec2, layer: number) => number,
): boolean {
  return casts.some(({ position, layer }) => {
    const y = position.y - liftOf(position, layer);
    return (
      position.x >= view.x &&
      position.x <= view.x + view.width &&
      y >= view.y &&
      y <= view.y + view.height
    );
  });
}

/** The camera's zoom factor `age` seconds into a punch: up to `PUNCH_ZOOM`, then back to 1. */
export function punchZoom(age: number): number {
  if (age < 0 || age >= PUNCH_IN_SECONDS + PUNCH_OUT_SECONDS) {
    return 1;
  }
  const lift = PUNCH_ZOOM - 1;
  if (age < PUNCH_IN_SECONDS) {
    const t = age / PUNCH_IN_SECONDS;
    return 1 + lift * (1 - (1 - t) * (1 - t));
  }
  const t = (age - PUNCH_IN_SECONDS) / PUNCH_OUT_SECONDS;
  return 1 + lift * (1 - t * t * (3 - 2 * t));
}

/** The edge glow's alpha `age` seconds in: a quick rise to `GLOW_PEAK`, then a fade to 0. */
export function glowAlpha(age: number): number {
  if (age < 0 || age >= GLOW_SECONDS) {
    return 0;
  }
  const rise = PUNCH_IN_SECONDS;
  if (age < rise) {
    return GLOW_PEAK * (age / rise);
  }
  const t = (age - rise) / (GLOW_SECONDS - rise);
  return GLOW_PEAK * (1 - t) * (1 - t);
}

/**
 * The punch and glow: one at a time. A trigger while one
 * plays starts nothing, and is not queued.
 */
export class EliteMoments {
  private startedAt: number | undefined;

  /** An elite in view at `now` s; `allowed` is the option, and not reduced motion. */
  public trigger(now: number, allowed: boolean): void {
    if (!allowed || this.playing(now)) {
      return;
    }
    this.startedAt = now;
  }

  /** Whether a punch or glow plays at `now` s. */
  public playing(now: number): boolean {
    const age = this.age(now);
    return age !== undefined && age < Math.max(PUNCH_IN_SECONDS + PUNCH_OUT_SECONDS, GLOW_SECONDS);
  }

  /** The zoom factor at `now` s, on top of the player's zoom: 1 with none playing. */
  public zoom(now: number): number {
    const age = this.age(now);
    return age === undefined ? 1 : punchZoom(age);
  }

  /** The edge glow's alpha at `now` s: 0 with none playing. */
  public glow(now: number): number {
    const age = this.age(now);
    return age === undefined ? 0 : glowAlpha(age);
  }

  /** Drops what plays: a new arena. */
  public clear(): void {
    this.startedAt = undefined;
  }

  private age(now: number): number | undefined {
    return this.startedAt === undefined ? undefined : now - this.startedAt;
  }
}

/** `casts`' sigils put into `live`, in place: each plays. At most `MAX_ELITE_SIGILS`, the oldest dropped first. */
export function addEliteSigils(live: EliteSigil[], casts: readonly EliteCast[]): void {
  for (const { position, layer, radius } of casts) {
    live.push({ position, layer, radius, ageSeconds: 0 });
  }
  if (live.length > MAX_ELITE_SIGILS) {
    live.splice(0, live.length - MAX_ELITE_SIGILS);
  }
}

/** `sigils` aged by `dt` seconds and the spent dropped, in place: nothing is allocated. */
export function decayEliteSigils(sigils: EliteSigil[], dt: number): void {
  let kept = 0;
  for (const sigil of sigils) {
    sigil.ageSeconds += dt;
    if (sigil.ageSeconds < SIGIL_SECONDS) {
      sigils[kept] = sigil;
      kept += 1;
    }
  }
  sigils.length = kept;
}

/** How far a sigil reaches from its centre, world px: what to cull it by. */
export function sigilReach(radius: number): number {
  return radius * SIGIL_REACH * (1 + DIAMOND_GAP + DIAMOND);
}

/**
 * A sigil at (`x`, `y`), `age` seconds in, round a body of `radius`: a
 * thin doubled gold ring, the elite frame's double border, with a gold
 * diamond at each quarter. It grows to `SIGIL_REACH` radii and fades;
 * under reduced motion it stands at its full size and only fades.
 */
export function paintEliteSigil(
  painter: SignaturePainter,
  x: number,
  y: number,
  radius: number,
  age: number,
  reducedMotion: boolean,
): void {
  if (age < 0 || age >= SIGIL_SECONDS) {
    return;
  }
  const t = age / SIGIL_SECONDS;
  const grown = reducedMotion ? 1 : 1 - (1 - t) * (1 - t) * (1 - t);
  const r = radius * (SIGIL_FROM + (SIGIL_REACH - SIGIL_FROM) * grown);
  const alpha = SIGIL_ALPHA * (1 - t * t);
  painter.lineStyle(SIGIL_WIDTH, ELITE_GOLD, alpha);
  painter.strokeCircle(x, y, r);
  painter.lineStyle(SIGIL_WIDTH * 0.6, ELITE_GOLD, alpha * 0.6);
  painter.strokeCircle(x, y, r * 0.86);
  painter.fillStyle(ELITE_GOLD, alpha);
  const out = r * DIAMOND_GAP;
  const size = r * DIAMOND;
  for (const [ux, uy] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const) {
    const cx = x + ux * (r + out);
    const cy = y + uy * (r + out);
    painter.fillPoints(
      [
        { x: cx + ux * size, y: cy + uy * size },
        { x: cx - uy * size * 0.6, y: cy + ux * size * 0.6 },
        { x: cx - ux * size, y: cy - uy * size },
        { x: cx + uy * size * 0.6, y: cy - ux * size * 0.6 },
      ],
      true,
    );
  }
}

/** The edge glow's depth into the view, a share of each side, and its steps. */
const GLOW_DEPTH = 0.12;
const GLOW_STEPS = 16;
/** A unit square's corners, clockwise from the top left. */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/**
 * The edge glow over a unit view centred on the origin, to be scaled over
 * the view: frames that do not overlap, whole at the edge and clear by
 * `GLOW_DEPTH` in, so the centre, and whoever stands there, stays clear.
 * Its alpha over time is the graphics', `glowAlpha`.
 */
export function paintEdgeGlow(painter: SignaturePainter): void {
  for (let step = 0; step < GLOW_STEPS; step += 1) {
    const outer = 0.5 - (GLOW_DEPTH * step) / GLOW_STEPS;
    const inner = 0.5 - (GLOW_DEPTH * (step + 1)) / GLOW_STEPS;
    const fade = 1 - step / GLOW_STEPS;
    painter.fillStyle(ELITE_GLOW, fade * fade);
    // Each side between the two frames: its outer edge, then its inner.
    for (let side = 0; side < 4; side += 1) {
      const [ax, ay] = CORNERS[side] ?? [0, 0];
      const [bx, by] = CORNERS[(side + 1) % 4] ?? [0, 0];
      painter.fillPoints(
        [
          { x: ax * outer, y: ay * outer },
          { x: bx * outer, y: by * outer },
          { x: bx * inner, y: by * inner },
          { x: ax * inner, y: ay * inner },
        ],
        true,
      );
    }
  }
}
