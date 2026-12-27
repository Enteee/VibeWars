import type { Vec2 } from "@vibewars/game-core";
import { clamp01 } from "./signature-kit.js";

/**
 * What a body does when it is hit, dies or comes back (#3365): a quick
 * white flash with a nudge away from the blow, a fall that drains the
 * team colour to the corpse grey, a rise in a team light. All of it is
 * visual: the simulation's positions are untouched.
 *
 * No Phaser here, so it can be tested in Node.
 */

export const FLASH_SECONDS = 0.12;
export const FLASH_TINT = 0.55;
export const FLASH_TINT_CRITICAL = 0.8;
/** A tick of bleeding or degeneration: tint only, no slide. */
export const FLASH_TINT_TICK = 0.35;
export const FLASH_SLIDE = 3;
export const FLASH_SLIDE_CRITICAL = 5;

export const DEATH_SECONDS = 0.45;
export const DUST_SECONDS = 0.4;
export const DUST_SPECKS = 6;
export const DUST_REACH = 1.6;

export const RESPAWN_SECONDS = 0.5;
export const RESPAWN_RING_FROM = 18;
export const RESPAWN_RING_TO = 34;
export const RESPAWN_RING_ALPHA = 0.7;
export const RESPAWN_COLUMN_SECONDS = 0.4;
export const RESPAWN_COLUMN_HEIGHT = 60;
export const RESPAWN_COLUMN_ALPHA = 0.5;
/** A returning body rises from this share of its size. */
export const RESPAWN_RISE_FROM = 0.4;

/** Past this many bodies at once, the oldest go. */
export const MAX_REACTIONS = 64;

export interface BodyFlash {
  readonly id: string;
  ageSeconds: number;
  /** How white the body goes at the first instant, 0..1. */
  readonly tint: number;
  /** The nudge at its peak: away from the source, in pixels. `0,0` for none. */
  readonly slide: Vec2;
}

/** A body that has just died, until its fall is over: it is drawn where it lies now. */
export interface BodyDeath {
  readonly id: string;
  ageSeconds: number;
}

/** A body that has just come back, drawn where it stands now. */
export interface BodyRespawn {
  readonly id: string;
  ageSeconds: number;
  /** How many of its column's motes it has thrown (#4662). */
  motes: number;
}

/** The white over the body: `tint` at age 0, none at `FLASH_SECONDS`. */
export function flashAmount(flash: Pick<BodyFlash, "ageSeconds" | "tint">): number {
  return flash.tint * (1 - clamp01(flash.ageSeconds / FLASH_SECONDS));
}

/** The nudge: out to the peak at the middle of the flash, back at its end. */
export function slideOffset(flash: Pick<BodyFlash, "ageSeconds" | "slide">): Vec2 {
  const t = clamp01(flash.ageSeconds / FLASH_SECONDS);
  const k = Math.sin(Math.PI * t);
  return { x: flash.slide.x * k, y: flash.slide.y * k };
}

/** A blow from `from` onto a body at `at`: `pixels` along the line away from it. */
export function slideAway(at: Vec2, from: Vec2 | undefined, pixels: number): Vec2 {
  if (from === undefined) {
    return { x: 0, y: 0 };
  }
  const dx = at.x - from.x;
  const dy = at.y - from.y;
  const length = Math.hypot(dx, dy);
  return length === 0 ? { x: 0, y: 0 } : { x: (dx / length) * pixels, y: (dy / length) * pixels };
}

/**
 * 0 at the moment of death, 1 once a fall of `seconds` is over: the
 * default fall's `DEATH_SECONDS`, which every death style keeps (#3580).
 */
export function deathProgress(ageSeconds: number, seconds: number): number {
  return clamp01(ageSeconds / seconds);
}

/** Each channel of `from` moved `t` of the way to `to`. */
export function mixColour(from: number, to: number, t: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * clamp01(t)) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** One speck of the dust ring: where it is, and how faint, `ageSeconds` after the fall. */
export function dustSpeck(
  index: number,
  centre: Vec2,
  radius: number,
  ageSeconds: number,
): { readonly x: number; readonly y: number; readonly alpha: number } {
  const t = clamp01(ageSeconds / DUST_SECONDS);
  const angle = (index / DUST_SPECKS) * Math.PI * 2 + 0.5;
  const reach = radius * (1 + (DUST_REACH - 1) * t);
  return {
    x: centre.x + Math.cos(angle) * reach,
    y: centre.y + Math.sin(angle) * reach,
    alpha: 0.8 * (1 - t),
  };
}

/**
 * The returning body's size, as a share of its own, over a return of
 * `seconds`: the default's `RESPAWN_SECONDS`, which every spawn style keeps (#3580).
 */
export function respawnScale(ageSeconds: number, seconds: number): number {
  const t = clamp01(ageSeconds / seconds);
  return RESPAWN_RISE_FROM + (1 - RESPAWN_RISE_FROM) * t;
}

/** The team ring that stands where a body came back, over a return of `seconds`. */
export function respawnRing(
  ageSeconds: number,
  seconds: number,
): {
  readonly radius: number;
  readonly alpha: number;
} {
  const t = clamp01(ageSeconds / seconds);
  return {
    radius: RESPAWN_RING_FROM + (RESPAWN_RING_TO - RESPAWN_RING_FROM) * t,
    alpha: RESPAWN_RING_ALPHA * (1 - t),
  };
}

export function respawnColumnAlpha(ageSeconds: number): number {
  return RESPAWN_COLUMN_ALPHA * (1 - clamp01(ageSeconds / RESPAWN_COLUMN_SECONDS));
}

/** How many motes climb a respawn's light column over its life (#4662). */
export const RESPAWN_MOTES = 12;

/**
 * How many motes a respawn has thrown by `ageSeconds` (#4662), over its
 * column's life, or a return of `seconds` if that is shorter: evenly,
 * so what a frame throws is this less what the last had thrown, the same
 * in all however the frames fall.
 */
export function respawnMotesBy(ageSeconds: number, seconds: number): number {
  const life = Math.min(RESPAWN_COLUMN_SECONDS, seconds);
  return Math.floor(RESPAWN_MOTES * clamp01(ageSeconds / life));
}

/** Age the list by `dt`, dropping what has run its `lifetime`; the oldest go past the cap. */
export function decayReactions(list: { ageSeconds: number }[], dt: number, lifetime: number): void {
  for (const item of list) {
    item.ageSeconds += dt;
  }
  let kept = 0;
  for (const item of list) {
    if (item.ageSeconds < lifetime) {
      list[kept] = item;
      kept += 1;
    }
  }
  list.length = kept;
  if (kept > MAX_REACTIONS) {
    list.splice(0, kept - MAX_REACTIONS);
  }
}

/** Add `next`, replacing the live entry of the same body: a repeat hit restarts, it does not stack. */
export function startReaction<T extends { id: string }>(list: T[], next: T): void {
  const at = list.findIndex((item) => item.id === next.id);
  if (at >= 0) {
    list[at] = next;
  } else {
    list.push(next);
  }
}

/**
 * The skills whose rise stands in for the respawn column (#5383): the
 * resurrections (#6122's too), Rebirth (#5395), the Ranger's pet raises, whose
 * flat rouse is the pet's return (#5682), and the Resurrection Signet's seam
 * (#6117).
 */
export const RISE_SKILLS: ReadonlySet<string> = new Set([
  "monk.restore-life",
  "monk.resurrection-chant",
  "monk.renew-life",
  "monk.rebirth",
  "monk.vengeance",
  "monk.resurrect",
  "monk.light-of-dwayna",
  "ranger.comfort-animal",
  "ranger.revive-animal",
  "ranger.heal-as-one",
  "common.resurrection-signet",
]);

/** The bodies a live resurrection's strike is raising (#5383). */
export function risingIds(
  strikes: readonly {
    readonly strike: {
      readonly skillId: string;
      readonly hits: readonly { readonly id: string; readonly raised: boolean }[];
    };
  }[],
): Set<string> {
  const rising = new Set<string>();
  for (const { strike } of strikes) {
    if (RISE_SKILLS.has(strike.skillId)) {
      for (const hit of strike.hits) {
        if (hit.raised) {
          rising.add(hit.id);
        }
      }
    }
  }
  return rising;
}

/**
 * Start the respawn column for each body in `returned` (#3365), but never
 * for one a resurrection is raising, and cancel any already running for one
 * (#5383): the snapshot's flip and the raise's message come in either order,
 * and the rise is that body's return. Shrine and match respawns keep it.
 */
export function startRespawns(
  list: BodyRespawn[],
  returned: readonly string[],
  rising: ReadonlySet<string>,
): void {
  for (const id of returned) {
    if (!rising.has(id)) {
      startReaction(list, { id, ageSeconds: 0, motes: 0 });
    }
  }
  let kept = 0;
  for (const item of list) {
    if (!rising.has(item.id)) {
      list[kept] = item;
      kept += 1;
    }
  }
  list.length = kept;
}
