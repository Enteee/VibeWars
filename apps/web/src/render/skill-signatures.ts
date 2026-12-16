/**
 * Skills' signature looks (#5272, ADR-0070): a skill named here draws its
 * own art, chosen from its name and description, on top of the type
 * language of docs/art/3191-skill-visuals.md. Render only: every timing
 * comes from the snapshot and the skill catalog, never the wire.
 */

import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { ApplyStatusEffect, Skill } from "@vibewars/game-core";

import {
  ARC_LIGHTNING,
  BLINDING_SURGE,
  CHAIN_LIGHTNING,
  INVOKE_LIGHTNING,
  LIGHTNING_TOUCH,
  RIDE_THE_LIGHTNING,
  TEINAIS_WIND,
  THUNDERCLAP,
  WHIRLWIND,
} from "./air-areas.js";
import {
  CHILLING_WINDS,
  GLIMMERING_MARK,
  GLYPH_OF_SWIFTNESS,
  GUST,
  LIGHTNING_SURGE,
  STORM_DJINNS_HASTE,
  WINDBORNE_SPEED,
} from "./air-statuses.js";
import {
  BLINDING_FLASH,
  ENERVATING_CHARGE,
  GALE,
  LIGHTNING_BOLT,
  LIGHTNING_HAMMER,
  LIGHTNING_JAVELIN,
  LIGHTNING_ORB,
  LIGHTNING_STRIKE,
  MIND_SHOCK,
  SHELL_SHOCK,
  SHOCK,
  SHOCK_ARROW,
} from "./air-strikes.js";
import type { CastBeat } from "./attack-clock.js";
import {
  ASH_BLAST,
  EARTHEN_SHACKLES,
  EBON_HAWK,
  GLOWSTONE_SHOT,
  MAGNETIC_SURGE,
  OBSIDIAN_FLAME,
  STONE_DAGGERS,
  STONING,
  TEINAIS_CRYSTALS,
} from "./earth-strikes.js";
import {
  AFTERSHOCK,
  CHURNING_EARTH,
  CRYSTAL_WAVE,
  DRAGONS_STOMP,
  EARTHQUAKE,
  ERUPTION,
  GRASPING_EARTH,
  SANDSTORM,
  SHOCKWAVE,
  UNSTEADY_GROUND,
} from "./earth-areas.js";
import {
  BED_OF_COALS,
  BREATH_OF_FIRE,
  FIRE_STORM,
  FLAME_BURST,
  INFERNO,
  LAVA_FONT,
  LIQUID_FLAME,
  SAVANNAH_HEAT,
  SEARING_HEAT,
  TEINAIS_HEAT,
} from "./fire-areas.js";
import {
  FIREBALL,
  FLARE,
  GLOWING_GAZE,
  IMMOLATE,
  LAVA_ARROWS,
  METEOR,
  MIND_BLAST,
  MIND_BURN,
  PHOENIX,
  RODGORTS_INVOCATION,
  SEARING_FLAMES,
  STAR_BURST,
} from "./fire-signatures.js";
import {
  BURNING_SPEED,
  DOUBLE_DRAGON,
  ELEMENTAL_FLAME,
  FLAME_DJINNS_HASTE,
  GLYPH_OF_IMMOLATION,
  INCENDIARY_BONDS,
  MARK_OF_RODGORT,
  SMOLDERING_EMBERS,
} from "./fire-statuses.js";
import {
  FREEZING_GUST,
  GLOWING_ICE,
  ICE_SPEAR,
  ICE_SPIKES,
  ICY_PRISM,
  MIND_FREEZE,
  SHARD_STORM,
  SHATTERSTONE,
  SLIPPERY_GROUND,
  STEAM,
  VAPOR_BLADE,
  WATER_TRIDENT,
} from "./water-strikes.js";
import {
  DEEP_FREEZE,
  FROZEN_BURST,
  MAELSTROM,
  MIRROR_OF_ICE,
  RUST,
  WARD_AGAINST_HARM,
} from "./water-areas.js";
import {
  ARMOR_OF_FROST,
  ARMOR_OF_MIST,
  BLURRED_VISION,
  FRIGID_ARMOR,
  ICE_PRISON,
  ICY_SHACKLES,
  MIST_FORM,
  SWIRLING_AURA,
  TEINAIS_PRISON,
  WINTERS_EMBRACE,
} from "./water-statuses.js";
import type { Box } from "./graphics-cull.js";
import { METEOR_SHOWER } from "./meteor-shower.js";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What a pulse area's art paints with: a Phaser Graphics fits. */
export interface SignaturePainter {
  fillStyle(colour: number, alpha: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  fillPoints(points: readonly Point[], closeShape: boolean): unknown;
  strokePoints(points: readonly Point[], closeShape: boolean): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
  lineStyle(width: number, colour: number, alpha: number): unknown;
  lineBetween(x0: number, y0: number, x1: number, y1: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
}

/** One frame of a pulse area, as its art sees it. */
export interface GroundPulseFrame {
  /** Its centre, world px, lifted by its layer's height. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** The match clock now, and when the area began and ends, s. */
  readonly clock: number;
  readonly startedAt: number;
  readonly endsAt: number;
  /** When each of its pulses lands, match clock s (`pulseTimes`). */
  readonly pulses: readonly number[];
  readonly reducedMotion: boolean;
  /** Varies one area's art from the next: its debris, its scorch's shape. */
  readonly seed: number;
}

/** A pulse ground effect's own look, drawn each frame from its pulse schedule. */
export interface GroundPulseArt {
  /** Paints what lies on the ground this frame: over its pool, under its edge. */
  paintGround(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints a strike's light this frame: over the area's edge and flames, under bodies. */
  paintBurst(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what flies this frame: over bodies, like a shot. */
  paintAir(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what it leaves on the ground at `alpha`, once the area is gone. */
  paintAftermath(painter: SignaturePainter, frame: GroundPulseFrame, alpha: number): void;
  /** The share of its pool's alpha it keeps this frame: dimmed under what the art lays down. */
  poolShare(frame: GroundPulseFrame): number;
  /** How long that aftermath takes to fade out, s. */
  readonly aftermathSeconds: number;
  /** The camera's jolt as a pulse lands on screen: ms, and a share of the view; none at 0. */
  readonly shake: Shake;
  /** Whether it draws its own fire in place of a fire area's tongues (#5280). */
  readonly ownFire: boolean;
  /** Everything it may paint for an area at `x`, `y`, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** One frame of a ward or other still ground effect (#5299), as its art sees it: a pulse area's without pulses. */
export type GroundAuraFrame = Omit<GroundPulseFrame, "pulses">;

/** A ground effect's own look when it never pulses (#5299): a ward, drawn each frame for its life. */
export interface GroundAuraArt {
  /** Paints what lies on the ground this frame: over its pool, under its edge. */
  paintGround(painter: SignaturePainter, frame: GroundAuraFrame): void;
  /** Paints its boundary this frame, over the pool's edge and under bodies: who is inside. */
  paintEdge(painter: SignaturePainter, frame: GroundAuraFrame): void;
  /** Paints what it leaves on the ground at `alpha`, once the area is gone. */
  paintAftermath(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void;
  /** The share of its pool's alpha it keeps this frame: dimmed under what the art lays down. */
  poolShare(frame: GroundAuraFrame): number;
  /** How long that aftermath takes to fade out, s. */
  readonly aftermathSeconds: number;
  /** Everything it may paint for an area at `x`, `y`, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** A camera jolt: ms, and a share of the view. */
export interface Shake {
  readonly ms: number;
  readonly intensity: number;
}

/** One frame of a signature skill's cast (#5279), as its art sees it. */
export interface CastFrame {
  /** The caster's hand (its weapon's far end) and feet, world px, lifted by its layer. */
  readonly hand: Point;
  readonly feet: Point;
  /** Where the cast is: growing, just let go, or stopped short. */
  readonly beat: CastBeat;
  /** The match clock now, s. */
  readonly clock: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A skill's cast in place of the generic hand glow; the cast bar stays. */
export interface CastArt {
  /** Paints what lies on the ground round the caster: under bodies. */
  paintGround(painter: SignaturePainter, frame: CastFrame): void;
  /** Paints what is in the caster's hands: over bodies. */
  paintAir(painter: SignaturePainter, frame: CastFrame): void;
}

/** One frame of a signature shot in flight (#5279), as its art sees it. */
export interface ProjectileFrame {
  /** Where it left, where it lands and where it is, world px, lifted. */
  readonly from: Point;
  readonly to: Point;
  readonly at: Point;
  /** Its heading, radians, and how far through its flight it is, 0..1. */
  readonly heading: number;
  readonly t: number;
  readonly flightSeconds: number;
  /** The match clock now, s. */
  readonly clock: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A skill's shot in place of its sprite. */
export interface ProjectileArt {
  /** Paints its shadow on the ground under it: under bodies. */
  paintGround(painter: SignaturePainter, frame: ProjectileFrame): void;
  /** Paints the shot itself and its trail: over bodies, like any shot. */
  paintAir(painter: SignaturePainter, frame: ProjectileFrame): void;
}

/** A body a signature strike landed on, as its art sees it. */
export interface ImpactHit {
  /** The body's feet, world px, lifted, and how tall it stands, px. */
  readonly at: Point;
  readonly tall: number;
  /** How many damage events it took: two for a bonus strike. */
  readonly damage: number;
  /** Whether this strike set it Burning, healed it, and knocked it down. */
  readonly burned: boolean;
  readonly healed: boolean;
  readonly knocked: boolean;
  /**
   * Whether this strike put a status with a look of its own (`onBody`) on
   * it: a hex going on, rather than the burst it ends in (#5296).
   */
  readonly marked: boolean;
}

/** One frame of a signature strike (#5279), as its art sees it. */
export interface ImpactFrame {
  /** The area's centre, or the first body's feet, world px, lifted. */
  readonly at: Point;
  /** The area's radius, or a body's. */
  readonly radius: number;
  /** The caster's hand, world px, lifted; `undefined` once it has gone. */
  readonly caster: Point | undefined;
  readonly hits: readonly ImpactHit[];
  /** Whether the caster gained energy from it. */
  readonly energy: boolean;
  /** The longest Burning it set, s; 0 for none. */
  readonly burnSeconds: number;
  /** How long since it landed, s. */
  readonly age: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A skill's strike in place of the generic impact mark; numbers and flashes stay. */
export interface ImpactArt {
  /** How long it plays, s: past this it is dropped. */
  life(frame: ImpactFrame): number;
  /** Paints what lies on the ground: under bodies. */
  paintGround(painter: SignaturePainter, frame: ImpactFrame): void;
  /** Paints what bursts up and flies: over bodies. */
  paintAir(painter: SignaturePainter, frame: ImpactFrame): void;
  /** The camera's jolt as it lands on screen, if any. */
  readonly shake?: Shake;
  /** Everything it may paint for a strike at `x`, `y`, `radius` across, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** One frame of a signature status on a body (#5283), as its art sees it. */
export interface OnBodyFrame {
  /** The body's feet, world px, lifted by its layer. */
  readonly at: Point;
  /** How tall the body stands, and its radius: world px. */
  readonly tall: number;
  readonly radius: number;
  /** The way it walks, a unit vector, while it moves; `undefined` standing still. */
  readonly moving: Point | undefined;
  /** The match clock now, s. */
  readonly clock: number;
  /** When the status was applied and runs out, match clock s; `null` for one with no end. */
  readonly startedAt: number | null;
  readonly endsAt: number | null;
  readonly reducedMotion: boolean;
  /** Its body's and its status's, so two bodies never move as one. */
  readonly seed: number;
}

/** A status's look on the body that carries it, on top of its category ring. */
export interface OnBodyArt {
  /** Paints what lies at its feet: under the body, inside its ring. */
  paintUnder(painter: SignaturePainter, frame: OnBodyFrame): void;
  /** Paints what is on and round the body: over it, under its bars and name. */
  paintOver(painter: SignaturePainter, frame: OnBodyFrame): void;
  /** Everything it may paint for a body at `x`, `y`, `tall` high and `radius` round, world px. */
  bounds(x: number, y: number, tall: number, radius: number): Box;
  /** Its end beat (#5313) as the status leaves a living body; without one the look just goes. */
  readonly end?: OnBodyEnd;
}

/**
 * A look's last moment on a body (#5313): played once its status drops out of
 * the snapshot, from the last frame it was worn, following the body.
 */
export interface OnBodyEnd {
  /** How long it plays, s. */
  readonly seconds: number;
  /** Paints it `t` of the way through, 0..1: over the body, inside the art's bounds plus a fall. */
  paint(painter: SignaturePainter, frame: OnBodyFrame, t: number): void;
}

/** A skill's own look (#5272), on top of the type language of docs/art/3191-skill-visuals.md. */
export interface SkillSignature {
  /** A pulse ground effect: drawn each frame from its pulse schedule. */
  readonly groundPulse?: GroundPulseArt;
  /** A ground effect that never pulses, such as a ward (#5299): drawn each frame for its life. */
  readonly groundAura?: GroundAuraArt;
  /** Its cast, in the caster's hands and at its feet (#5279). */
  readonly cast?: CastArt;
  /** Its shot in flight (#5279). */
  readonly projectile?: ProjectileArt;
  /** Its strike on the bodies it hits (#5279). */
  readonly impact?: ImpactArt;
  /** Its status on the bodies that carry it (#5283). */
  readonly onBody?: OnBodyArt;
}

export const SKILL_SIGNATURES: Readonly<Partial<Record<string, SkillSignature>>> = {
  "elementalist.meteor-shower": { groundPulse: METEOR_SHOWER },
  // Fire Magic strikes and projectiles (#5279): fire-signatures.ts.
  "elementalist.fireball": FIREBALL,
  "elementalist.flare": FLARE,
  "elementalist.lava-arrows": LAVA_ARROWS,
  "elementalist.meteor": METEOR,
  "elementalist.immolate": IMMOLATE,
  "elementalist.searing-flames": SEARING_FLAMES,
  "elementalist.rodgorts-invocation": RODGORTS_INVOCATION,
  "elementalist.mind-burn": MIND_BURN,
  "elementalist.mind-blast": MIND_BLAST,
  "elementalist.glowing-gaze": GLOWING_GAZE,
  "elementalist.phoenix": PHOENIX,
  "elementalist.star-burst": STAR_BURST,
  // Fire Magic ground areas and caster bursts (#5280): fire-areas.ts.
  "elementalist.fire-storm": { groundPulse: FIRE_STORM },
  "elementalist.lava-font": { groundPulse: LAVA_FONT },
  "elementalist.bed-of-coals": { groundPulse: BED_OF_COALS },
  "elementalist.breath-of-fire": { groundPulse: BREATH_OF_FIRE },
  "elementalist.searing-heat": { groundPulse: SEARING_HEAT },
  "elementalist.savannah-heat": { groundPulse: SAVANNAH_HEAT },
  "elementalist.inferno": INFERNO,
  "elementalist.flame-burst": FLAME_BURST,
  "elementalist.liquid-flame": LIQUID_FLAME,
  // Fire Magic hexes, enchantments and the glyph (#5283): fire-statuses.ts.
  "elementalist.mark-of-rodgort": MARK_OF_RODGORT,
  "elementalist.incendiary-bonds": INCENDIARY_BONDS,
  "elementalist.smoldering-embers": SMOLDERING_EMBERS,
  "elementalist.elemental-flame": ELEMENTAL_FLAME,
  "elementalist.burning-speed": BURNING_SPEED,
  "elementalist.flame-djinns-haste": FLAME_DJINNS_HASTE,
  "elementalist.glyph-of-immolation": GLYPH_OF_IMMOLATION,
  "elementalist.double-dragon": DOUBLE_DRAGON,
  // Air Magic strikes and projectiles (#5287): air-strikes.ts.
  "elementalist.lightning-orb": LIGHTNING_ORB,
  "elementalist.shock-arrow": SHOCK_ARROW,
  "elementalist.lightning-javelin": LIGHTNING_JAVELIN,
  "elementalist.lightning-bolt": LIGHTNING_BOLT,
  "elementalist.lightning-strike": LIGHTNING_STRIKE,
  "elementalist.lightning-hammer": LIGHTNING_HAMMER,
  "elementalist.enervating-charge": ENERVATING_CHARGE,
  "elementalist.mind-shock": MIND_SHOCK,
  "elementalist.blinding-flash": BLINDING_FLASH,
  "elementalist.gale": GALE,
  "elementalist.shock": SHOCK,
  "elementalist.shell-shock": SHELL_SHOCK,
  // Air Magic chains and areas (#5291): air-areas.ts.
  "elementalist.chain-lightning": CHAIN_LIGHTNING,
  "elementalist.invoke-lightning": INVOKE_LIGHTNING,
  "elementalist.arc-lightning": ARC_LIGHTNING,
  "elementalist.ride-the-lightning": RIDE_THE_LIGHTNING,
  "elementalist.lightning-touch": LIGHTNING_TOUCH,
  "elementalist.thunderclap": THUNDERCLAP,
  "elementalist.blinding-surge": BLINDING_SURGE,
  "elementalist.teinais-wind": TEINAIS_WIND,
  "elementalist.whirlwind": WHIRLWIND,
  // Air Magic enchantments, hexes and glyph (#5293): air-statuses.ts.
  "elementalist.windborne-speed": WINDBORNE_SPEED,
  "elementalist.gust": GUST,
  "elementalist.storm-djinns-haste": STORM_DJINNS_HASTE,
  "elementalist.glimmering-mark": GLIMMERING_MARK,
  "elementalist.lightning-surge": LIGHTNING_SURGE,
  "elementalist.chilling-winds": CHILLING_WINDS,
  "elementalist.glyph-of-swiftness": GLYPH_OF_SWIFTNESS,
  // Water Magic strikes and projectiles (#5296): water-strikes.ts.
  "elementalist.shard-storm": SHARD_STORM,
  "elementalist.water-trident": WATER_TRIDENT,
  "elementalist.ice-spear": ICE_SPEAR,
  "elementalist.ice-spikes": ICE_SPIKES,
  "elementalist.shatterstone": SHATTERSTONE,
  "elementalist.mind-freeze": MIND_FREEZE,
  "elementalist.steam": STEAM,
  "elementalist.icy-prism": ICY_PRISM,
  "elementalist.glowing-ice": GLOWING_ICE,
  "elementalist.vapor-blade": VAPOR_BLADE,
  "elementalist.freezing-gust": FREEZING_GUST,
  "elementalist.slippery-ground": SLIPPERY_GROUND,
  "elementalist.maelstrom": { groundPulse: MAELSTROM },
  "elementalist.ward-against-harm": { groundAura: WARD_AGAINST_HARM },
  "elementalist.teinais-heat": { groundAura: TEINAIS_HEAT },
  "elementalist.deep-freeze": DEEP_FREEZE,
  "elementalist.frozen-burst": FROZEN_BURST,
  "elementalist.mirror-of-ice": MIRROR_OF_ICE,
  "elementalist.rust": RUST,
  // Water Magic hexes and enchantments (#5305): water-statuses.ts.
  "elementalist.ice-prison": ICE_PRISON,
  "elementalist.teinais-prison": TEINAIS_PRISON,
  "elementalist.winters-embrace": WINTERS_EMBRACE,
  "elementalist.icy-shackles": ICY_SHACKLES,
  "elementalist.blurred-vision": BLURRED_VISION,
  "elementalist.armor-of-mist": ARMOR_OF_MIST,
  "elementalist.armor-of-frost": ARMOR_OF_FROST,
  "elementalist.frigid-armor": FRIGID_ARMOR,
  "elementalist.mist-form": MIST_FORM,
  "elementalist.swirling-aura": SWIRLING_AURA,
  // Earth Magic strikes and projectiles (#5310): earth-strikes.ts.
  "elementalist.ebon-hawk": EBON_HAWK,
  "elementalist.stoning": STONING,
  "elementalist.glowstone": GLOWSTONE_SHOT,
  "elementalist.stone-daggers": STONE_DAGGERS,
  "elementalist.obsidian-flame": OBSIDIAN_FLAME,
  "elementalist.teinais-crystals": TEINAIS_CRYSTALS,
  "elementalist.magnetic-surge": MAGNETIC_SURGE,
  "elementalist.ash-blast": ASH_BLAST,
  "elementalist.earthen-shackles": EARTHEN_SHACKLES,
  // Earth Magic areas (#5318): earth-areas.ts.
  "elementalist.earthquake": EARTHQUAKE,
  "elementalist.dragons-stomp": DRAGONS_STOMP,
  "elementalist.aftershock": AFTERSHOCK,
  "elementalist.shockwave": SHOCKWAVE,
  "elementalist.crystal-wave": CRYSTAL_WAVE,
  "elementalist.grasping-earth": GRASPING_EARTH,
  "elementalist.unsteady-ground": { groundPulse: UNSTEADY_GROUND },
  "elementalist.eruption": { groundPulse: ERUPTION },
  "elementalist.churning-earth": { groundPulse: CHURNING_EARTH },
  "elementalist.sandstorm": { groundPulse: SANDSTORM },
};

export function signatureOf(skillId: string): SkillSignature | undefined {
  return SKILL_SIGNATURES[skillId];
}

/**
 * When each pulse of `skill`'s ground effect lands, match clock s, for an
 * area that began at `startedAt` (its `endsAt - durationSeconds`): none
 * for a skill whose ground effect does not pulse.
 */
export function pulseTimes(skill: Skill, startedAt: number): number[] {
  for (const effect of skill.effects) {
    if (effect.kind === "create-ground-effect" && effect.act.kind === "pulse") {
      const { count, everySeconds, delaySeconds } = effect.act.pulse;
      return Array.from({ length: count }, (_, k) => startedAt + delaySeconds + k * everySeconds);
    }
  }
  return [];
}

/** The pulses that landed after `from` and by `to`, match clock s. */
export function pulsesBetween(pulses: readonly number[], from: number, to: number): number[] {
  return pulses.filter((pulse) => pulse > from && pulse <= to);
}

/** An effect as far as finding the statuses it applies goes: its kind, and the effects it holds. */
interface EffectTree {
  readonly kind: string;
  readonly effects?: readonly EffectTree[];
}

/**
 * The statuses `skill` applies that are its own (#5283): every
 * `apply-status` among its effects, held ones too, but no condition,
 * which a great many skills share (Burning Speed sets you on fire).
 */
export function ownStatusesOf(skill: Skill): string[] {
  const found: string[] = [];
  const walk = (effect: EffectTree | ApplyStatusEffect): void => {
    if (effect.kind === "apply-status" && "statusId" in effect) {
      if (findStatusDefinition(effect.statusId)?.category !== "condition") {
        found.push(effect.statusId);
      }
    } else if ("effects" in effect) {
      effect.effects.forEach(walk);
    }
  };
  skill.effects.forEach(walk);
  return [...new Set(found)];
}

/** The skill whose `onBody` art each status wears, built once from the catalog (#5283). */
const ON_BODY_SKILL = new Map<string, string>(
  Object.entries(SKILL_SIGNATURES).flatMap(([skillId, signature]) => {
    const skill = getSkill(skillId);
    if (signature?.onBody === undefined || skill === undefined) {
      return [];
    }
    return ownStatusesOf(skill).map((statusId) => [statusId, skillId] as const);
  }),
);

/** The `onBody` art a status wears on a body, and the skill it is that skill's for. */
export function onBodyOf(statusId: string): { skillId: string; art: OnBodyArt } | undefined {
  const skillId = ON_BODY_SKILL.get(statusId);
  const art = skillId === undefined ? undefined : signatureOf(skillId)?.onBody;
  return skillId === undefined || art === undefined ? undefined : { skillId, art };
}
