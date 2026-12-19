import { isWeaponId, type CreatureLook, type Vec2, type WeaponId } from "@vibewars/game-core";

import type { MapStructure, RenderableLift } from "./arena-snapshot.js";
import { liftAt } from "./layer-surfaces.js";
import { signatureOf } from "./skill-signatures.js";

/**
 * Ranged weapon shots in flight (#161, docs/art/art-direction.md
 * "Projectiles"). A shot flies in a straight line from where it left to
 * its aim point: where the target was going to be, not where it is, so a
 * player sees the shot land where they would have stood and learns to
 * step aside.
 *
 * No Phaser here, so the sprite choice and the flight can be tested in Node.
 */

export type ProjectileSprite = "arrow" | "spear" | "bolt" | "thrown-dagger" | "bone-dart";

/** A flying spell's own sprite (#1176). A new flying spell needs a row, or the test fails. */
export const SKILL_SPRITE: Readonly<Record<string, ProjectileSprite>> = {
  "assassin.disrupting-dagger": "thrown-dagger",
  "assassin.crippling-dagger": "thrown-dagger",
  "assassin.dancing-daggers": "thrown-dagger",
};

/**
 * A creature's own shot (#5416), by its look: every creature wields the
 * static `unarmed`, so its weapon cannot say what it throws.
 */
export const CREATURE_SPRITE: Readonly<Partial<Record<CreatureLook, ProjectileSprite>>> = {
  "bone-fiend": "bone-dart",
};

/**
 * Every look whose blow is a shot (#5416): its landed shot draws no swing.
 * A creature that shoots holds `unarmed` too, and its blow message does not
 * say shot from swing, so its look must.
 */
export const SHOOTING_LOOKS: ReadonlySet<CreatureLook> = new Set<CreatureLook>([
  "bone-fiend",
  "binding-spirit",
]);

/** Every weapon's sprite. A melee weapon never shoots; it gets `bolt` rather than a throw in the render loop. */
const SPRITE: Readonly<Record<WeaponId, ProjectileSprite>> = {
  unarmed: "bolt",
  sword: "bolt",
  axe: "bolt",
  hammer: "bolt",
  daggers: "bolt",
  scythe: "bolt",
  spear: "spear",
  wand: "bolt",
  staff: "bolt",
  flatbow: "arrow",
  shortbow: "arrow",
  longbow: "arrow",
  "recurve-bow": "arrow",
  hornbow: "arrow",
};

/**
 * A shot's sprite, from its shooter's weapon (`undefined` once they have
 * left). A flying spell (#535) is drawn by its skill, a bolt if it has no row;
 * a creature's weapon shot by its `look` (#5416), when it has a row.
 */
export function projectileSprite(
  weaponId: string | undefined,
  skillId: string | undefined,
  look: CreatureLook | undefined,
): ProjectileSprite {
  if (skillId !== undefined) {
    return SKILL_SPRITE[skillId] ?? "bolt";
  }
  const own = look === undefined ? undefined : CREATURE_SPRITE[look];
  if (own !== undefined) {
    return own;
  }
  return weaponId !== undefined && isWeaponId(weaponId) ? SPRITE[weaponId] : "bolt";
}

/**
 * Whether `skillId` flies as a spell (#5279): it has a sprite row, or a
 * signature shot of its own (ADR-0070), which draws instead of a sprite.
 */
export function isSpellShot(skillId: string): boolean {
  return SKILL_SPRITE[skillId] !== undefined || signatureOf(skillId)?.projectile !== undefined;
}

export const PROJECTILE_SPRITES: readonly ProjectileSprite[] = [
  "arrow",
  "spear",
  "bolt",
  ...Object.values(SKILL_SPRITE),
  ...Object.values(CREATURE_SPRITE),
];

/** A shot as the scene draws it. */
export interface RenderableProjectile {
  readonly id: number;
  /** The skill that sent it; `undefined` for a weapon's shot. */
  readonly skillId: string | undefined;
  /** The attack skill a weapon's shot carries (#5472): its look flies around the sprite. */
  readonly attackSkillId: string | undefined;
  readonly sprite: ProjectileSprite;
  readonly from: Vec2;
  readonly to: Vec2;
  /** The shooter's layer at release, and the target's. */
  readonly fromLayer: number;
  readonly toLayer: number;
  /** The match clock at release. */
  readonly launchedAt: number;
  readonly flightSeconds: number;
  /** The shooter's side, from where you stand. */
  readonly colour: number;
  /** A flying spell (#3292): it gets a bright core, a ground shadow and a warm trail. */
  readonly spell: boolean;
}

/** Where `shot` leaves from and lands, as drawn: each end lifted to its own layer (#2972), or its lift's platform (#3079). */
function drawnEnds(
  shot: RenderableProjectile,
  structure: MapStructure,
  lifts: readonly RenderableLift[],
): { readonly from: Vec2; readonly to: Vec2 } {
  return {
    from: {
      x: shot.from.x,
      y: shot.from.y - liftAt(structure, lifts, shot.from, shot.fromLayer),
    },
    to: { x: shot.to.x, y: shot.to.y - liftAt(structure, lifts, shot.to, shot.toLayer) },
  };
}

/** Where `shot` is drawn when it lands. */
export function projectileLanding(
  shot: RenderableProjectile,
  structure: MapStructure,
  lifts: readonly RenderableLift[],
): Vec2 {
  return drawnEnds(shot, structure, lifts).to;
}

/**
 * Where a shot is drawn at `clock` on the match clock: at its start until
 * it leaves, at its end when it lands, and nowhere once it has landed.
 */
export function projectilePosition(
  shot: RenderableProjectile,
  clock: number,
  structure: MapStructure,
  lifts: readonly RenderableLift[],
): Vec2 | undefined {
  const t =
    shot.flightSeconds > 0 ? Math.max(0, (clock - shot.launchedAt) / shot.flightSeconds) : 1;
  if (t > 1) {
    return undefined;
  }
  const { from, to } = drawnEnds(shot, structure, lifts);
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** The way a shot points, in radians, for the sprite's rotation. */
export function projectileHeading(
  shot: RenderableProjectile,
  structure: MapStructure,
  lifts: readonly RenderableLift[],
): number {
  const { from, to } = drawnEnds(shot, structure, lifts);
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** The layer a shot flies over at `clock`: its shooter's for the first half, its target's after. */
export function projectileLayer(shot: RenderableProjectile, clock: number): number {
  const t = shot.flightSeconds > 0 ? (clock - shot.launchedAt) / shot.flightSeconds : 1;
  return t < 0.5 ? shot.fromLayer : shot.toLayer;
}

/*
 * A flying spell's look (#3292, docs/art/3191-skill-visuals.md
 * "Glowstone"): over its own sprite, which tells which spell it is, a
 * near-white core says it is hot, a short warm trail says where it came
 * from, and a soft shadow on the ground under it says it flies. All of
 * it is sized from what the sprite draws, never from its padded frame.
 */

/** Where a sprite's bright head sits in its frame, px: this far ahead of the frame's centre, this big. */
export interface SpriteHead {
  readonly along: number;
  readonly radius: number;
}

/** Each sprite's head, read off its SVG in `public/icons/projectile/`. */
export const SPRITE_HEAD: Readonly<Record<ProjectileSprite, SpriteHead>> = {
  arrow: { along: 10, radius: 4 },
  spear: { along: 8, radius: 4 },
  bolt: { along: 8.5, radius: 4.5 },
  "thrown-dagger": { along: 8, radius: 3 },
  "bone-dart": { along: 12, radius: 2 },
};

/** How far behind the frame's centre every sprite's tail ends, px: each starts 2 px into its 32 px frame. */
export const SPRITE_TAIL = 14;

/** The core: the fireball's hottest yellow (#4055), this share of the head's radius, on the head. */
export const SHOT_CORE_COLOUR = 0xfff0a0;
export const SHOT_CORE_SHARE = 0.6;

/** The shadow: a soft dark ellipse this far under the sprite, on the deck below it. */
export const SHOT_SHADOW = {
  offset: { x: -3, y: 12 },
  width: 12,
  height: 8,
  colour: 0x000000,
  alpha: 0.35,
} as const;

/**
 * The shots whose shadow is a line along their flight (#4055), not a
 * blob: a long thin shot casts a long thin shadow. `half` is half its
 * length, px.
 */
export const LINE_SHADOW_SPRITES: ReadonlySet<ProjectileSprite> = new Set([
  "arrow",
  "spear",
  "thrown-dagger",
  "bone-dart",
]);
export const LINE_SHADOW = { half: 10, width: 2 } as const;

/**
 * Each flying spell's glow (#4055): one additive disc of this colour round
 * its head, the element's own. Physical shots
 * (arrow, spear, dagger) have none, and a weapon's bolt is no spell.
 */
export const SHOT_GLOW: Readonly<Record<ProjectileSprite, number | undefined>> = {
  arrow: undefined,
  spear: undefined,
  bolt: 0xb8a0ff,
  "thrown-dagger": undefined,
  "bone-dart": undefined,
};
export const SHOT_GLOW_RADIUS = 16;
export const SHOT_GLOW_ALPHA = 0.6;

/** A dot drawn by a flying spell, where it sits from the sprite's centre. */
export interface ShotDot {
  readonly offset: Vec2;
  readonly radius: number;
}

/** The core of `sprite` drawn at `scale`, flying along `heading`. */
export function projectileCore(sprite: ProjectileSprite, heading: number, scale: number): ShotDot {
  const head = SPRITE_HEAD[sprite];
  return {
    offset: {
      x: Math.cos(heading) * head.along * scale,
      y: Math.sin(heading) * head.along * scale,
    },
    radius: SHOT_CORE_SHARE * head.radius * scale,
  };
}

/** The trail's longest reach behind the sprite's tail, in head radii. */
export const SHOT_TRAIL_REACH = 6;

/** One dot of a flying spell's trail. */
export interface TrailDot extends ShotDot {
  readonly colour: number;
  readonly alpha: number;
}

/** Gold at the sprite, ember at the tail; `back` behind the tail and `share` big, in head radii. A glowing spell's trail takes its glow's colour. */
const TRAIL = [
  { back: 1, share: 0.9, colour: 0xffd23d, alpha: 0.85 },
  { back: 2.7, share: 0.75, colour: 0xffb03d, alpha: 0.6 },
  { back: 4.3, share: 0.6, colour: 0xff9a3d, alpha: 0.4 },
  { back: SHOT_TRAIL_REACH, share: 0.45, colour: 0xff8a3d, alpha: 0.22 },
] as const;

/**
 * The trail behind `sprite` drawn at `scale`, flying along `heading`:
 * fading dots back along its line from its tail, none bigger than its
 * head, none past `SHOT_TRAIL_REACH`. A shot flies straight, so the
 * scene works this out once per shot, never per frame.
 */
export function projectileTrail(
  sprite: ProjectileSprite,
  heading: number,
  scale: number,
): readonly TrailDot[] {
  const head = SPRITE_HEAD[sprite].radius * scale;
  const tail = SPRITE_TAIL * scale;
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const glow = SHOT_GLOW[sprite];
  return TRAIL.map(({ back, share, colour, alpha }) => ({
    offset: { x: -cos * (tail + back * head), y: -sin * (tail + back * head) },
    radius: share * head,
    colour: glow ?? colour,
    alpha,
  }));
}

/**
 * How long an ended shot takes to fade (#238, art direction "How a shot
 * ends"): it holds where it stopped, on a wall or the aim point, so the
 * player sees it land rather than vanish mid-air.
 */
export const SHOT_FADE_SECONDS = 0.12;

/** An ended shot's opacity at `now`: 1 when it ends, 0 when faded, `undefined` once it should go. */
export function shotFadeAlpha(endedAt: number, now: number): number | undefined {
  const age = now - endedAt;
  if (age > SHOT_FADE_SECONDS) {
    return undefined;
  }
  return Math.max(0, Math.min(1, 1 - age / SHOT_FADE_SECONDS));
}

/** How far past the last server time the clock runs on its own: a few patches. */
const MAX_EXTRAPOLATION_SECONDS = 0.25;

/**
 * The match clock between server patches. The server's `elapsedSeconds`
 * moves in ticks, so a shot drawn against it would hop; this runs it on
 * from the last value at real time, up to a few patches, so a shot glides.
 */
export class MatchClock {
  #elapsed = 0;
  #observedAt = 0;

  /** Note the server's clock, read at local time `now` (seconds). */
  public observe(elapsed: number, now: number): void {
    if (elapsed !== this.#elapsed) {
      this.#elapsed = elapsed;
      this.#observedAt = now;
    }
  }

  public read(now: number): number {
    return this.#elapsed + Math.min(Math.max(0, now - this.#observedAt), MAX_EXTRAPOLATION_SECONDS);
  }
}
