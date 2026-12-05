import { findStatusDefinition, getSkill, vec2, type Vec2 } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import { ENCHANTMENT_COLOUR, HEX_COLOUR } from "./body-rings.js";
import type { CombatParticles } from "./combat-particles.js";
import { SKILL_SPRITE } from "./projectiles.js";
import { impactTypeColour } from "./skill-colours.js";

/**
 * A skill landing on a body (#1139, docs/art/art-direction.md "Skill
 * impact"): every body it touched flashes for a moment. A burst of spikes
 * when it hurt or hindered that body, a glow when it helped, so the two
 * read without colour; the colour is the skill type's where the palette
 * has one, else what it did. A flying spell lands in a bigger warm
 * burst, and an attack skill strikes a gold star across the body's edge,
 * both thick, outlined and reaching past the target ring so they read
 * over it (#3292). A flash on a body it hurt also throws sparks (#4659),
 * twice as many for a critical hit.
 *
 * No Phaser here, so it can be tested in Node.
 */

/** `landing` is a flying spell's burst, `star` an attack skill's (#3292). */
export type ImpactShape = "burst" | "landing" | "star" | "glow";

export interface Impact {
  /** The body it flashes on, drawn where that body is now. */
  readonly anchorId: string;
  readonly shape: ImpactShape;
  readonly colour: number;
  readonly remainingSeconds: number;
  /** The sparks it throws (#4659): none unless it hurt the body, more on a critical hit. */
  readonly sparks: ImpactSparks;
}

export type ImpactSparks = "none" | "hit" | "critical";

export const IMPACT_SECONDS = 0.3;
/** Past this many at once, the oldest go. */
export const MAX_IMPACTS = 64;

const DAMAGE_COLOUR = 0xff7b72;
const CONDITION_COLOUR = 0xffa657;
const HEAL_COLOUR = 0x7ee787;
/** A flying spell's landing burst, and an attack skill's star (docs/art/3191-skill-visuals.md). */
export const FLYING_SPELL_BURST_COLOUR = 0xff8a3d;
export const ATTACK_STAR_COLOUR = 0xffd23d;

type CombatEvent = CombatMessage["events"][number];

/** What one event did to its body: hurt it, hurt it only with a condition, helped it, or nothing. */
function effectOf(event: CombatEvent): "harm" | "condition" | "help" | undefined {
  switch (event.kind) {
    case "damage":
    case "life-stolen":
    case "energy-loss":
    case "health-lost":
    case "health-loss":
    case "knocked-down":
    case "interrupted":
    case "attack-interrupted":
      return "harm";
    case "heal":
    case "resurrected":
      return "help";
    case "status-applied": {
      const category = findStatusDefinition(event.statusId)?.category;
      if (category === "condition") {
        return "condition";
      }
      return category === "hex" ? "harm" : "help";
    }
    default:
      return undefined;
  }
}

/**
 * One impact per body `message` touched, in the order they were first
 * touched; none unless a skill the client knows caused it.
 */
export function impactsFor(message: CombatMessage): readonly Impact[] {
  if (message.cause !== "skill") {
    return [];
  }
  const skill = getSkill(message.skillId);
  if (skill === undefined) {
    return [];
  }
  const effects = new Map<string, Set<"harm" | "condition" | "help">>();
  const critical = new Set<string>();
  for (const event of message.events) {
    if (event.kind === "damage" && event.critical) {
      critical.add(event.targetId);
    }
    const effect = effectOf(event);
    if (effect === undefined) {
      continue;
    }
    const seen = effects.get(event.targetId) ?? new Set();
    seen.add(effect);
    effects.set(event.targetId, seen);
  }
  const typeColour = impactTypeColour(skill);
  const attack = skill.type === "attack";
  const flying = SKILL_SPRITE[skill.id] !== undefined;
  return [...effects].map(([anchorId, seen]): Impact => {
    // Harm beats help: a hit that also heals you still hurt.
    if (!seen.has("harm") && !seen.has("condition")) {
      return {
        anchorId,
        shape: "glow",
        colour: typeColour ?? HEAL_COLOUR,
        remainingSeconds: IMPACT_SECONDS,
        sparks: "none",
      };
    }
    const sparks: ImpactSparks = !seen.has("harm")
      ? "none"
      : critical.has(anchorId)
        ? "critical"
        : "hit";
    if (attack) {
      return {
        anchorId,
        shape: "star",
        colour: ATTACK_STAR_COLOUR,
        remainingSeconds: IMPACT_SECONDS,
        sparks,
      };
    }
    if (flying) {
      return {
        anchorId,
        shape: "landing",
        colour: FLYING_SPELL_BURST_COLOUR,
        remainingSeconds: IMPACT_SECONDS,
        sparks,
      };
    }
    const byEffect = seen.has("harm") ? DAMAGE_COLOUR : CONDITION_COLOUR;
    return {
      anchorId,
      shape: "burst",
      colour: typeColour ?? byEffect,
      remainingSeconds: IMPACT_SECONDS,
      sparks,
    };
  });
}

/**
 * `live` aged by `dt` seconds, the spent dropped, then `added`: a new
 * impact replaces any older one on its body. At most `MAX_IMPACTS`, the
 * oldest dropped first.
 */
export function mergeImpacts(
  live: readonly Impact[],
  added: readonly Impact[],
  dt: number,
): Impact[] {
  const replaced = new Set(added.map((impact) => impact.anchorId));
  const aged = live
    .filter((impact) => !replaced.has(impact.anchorId))
    .map((impact) => ({ ...impact, remainingSeconds: impact.remainingSeconds - dt }))
    .filter((impact) => impact.remainingSeconds > 0);
  // Within `added`, the later of two on one body wins, as in the log.
  const newest = new Map(added.map((impact) => [impact.anchorId, impact]));
  return [...aged, ...newest.values()].slice(-MAX_IMPACTS);
}

export type ImpactMark =
  | {
      readonly kind: "spike";
      readonly from: Vec2;
      readonly to: Vec2;
      readonly alpha: number;
      /** Line width, px; an outlined spike gets a dark edge under it. */
      readonly width: number;
      readonly outlined: boolean;
    }
  | { readonly kind: "tint" | "ring"; readonly radius: number; readonly alpha: number };

/** The burst's spikes. */
export const IMPACT_SPIKES = 8;
/** A plain burst and a glow stay inside the body's radius plus this, clear of the target ring at r + 8. */
export const IMPACT_REACH = 6;

/**
 * A spiked shape's spikes, from the body's edge: where each starts and
 * ends at the start of the flash, how far both move out by its end, and
 * how they are drawn. A landing and a star reach past the target ring
 * (r + 8), thick and outlined so they read over it in any colour. Of
 * their twelve spikes round, they keep only those on the free sides,
 * below and left: none points up into the health bar or right into the
 * damage number, which starts right of the body and rises (#3292).
 */
interface SpikeLook {
  readonly inner: number;
  readonly outer: number;
  readonly grow: readonly [inner: number, outer: number];
  readonly width: number;
  readonly outlined: boolean;
  /** Spikes round the whole body, evenly spaced, before any is left out. */
  readonly spikes: number;
  readonly clearOfText: boolean;
}
export const SPIKE_LOOK: Readonly<Record<Exclude<ImpactShape, "glow">, SpikeLook>> = {
  burst: {
    inner: 1,
    outer: 3,
    grow: [2, 3],
    width: 1.5,
    outlined: false,
    spikes: IMPACT_SPIKES,
    clearOfText: false,
  },
  landing: {
    inner: 2,
    outer: 9,
    grow: [2, 4],
    width: 3,
    outlined: true,
    spikes: 12,
    clearOfText: true,
  },
  star: {
    inner: -4,
    outer: 11,
    grow: [2, 3],
    width: 3,
    outlined: true,
    spikes: 12,
    clearOfText: true,
  },
};
/** A spike pointing up more steeply than this (sine of its angle, y down) would cross the health bar. */
const UP_INTO_BAR = -0.7;
/** A spike pointing right flatter than this (sine, y down) would cross the damage number. */
const RIGHT_INTO_NUMBER = 0.5;
const GLOW_TINT_ALPHA = 0.35;

/**
 * What `impact` draws on a body of radius `radius`, as offsets from its
 * centre. Under `reducedMotion`, the frozen form: halfway through, at full
 * alpha, whatever the time left.
 */
export function impactMarks(
  impact: Impact,
  radius: number,
  reducedMotion: boolean,
): readonly ImpactMark[] {
  const progress = reducedMotion
    ? 0.5
    : Math.min(1, Math.max(0, 1 - impact.remainingSeconds / IMPACT_SECONDS));
  const alpha = reducedMotion ? 1 : 1 - progress;
  if (impact.shape !== "glow") {
    const look = SPIKE_LOOK[impact.shape];
    const inner = radius + look.inner + look.grow[0] * progress;
    const outer = radius + look.outer + look.grow[1] * progress;
    return Array.from({ length: look.spikes }, (_, k) => {
      const angle = Math.PI / look.spikes + (k * 2 * Math.PI) / look.spikes;
      return { cos: Math.cos(angle), sin: Math.sin(angle) };
    })
      .filter(
        ({ cos, sin }) =>
          !look.clearOfText || (sin >= UP_INTO_BAR && (cos <= 0 || sin >= RIGHT_INTO_NUMBER)),
      )
      .map(({ cos, sin }): ImpactMark => ({
        kind: "spike",
        from: vec2(cos * inner, sin * inner),
        to: vec2(cos * outer, sin * outer),
        alpha,
        width: look.width,
        outlined: look.outlined,
      }));
  }
  const ringRadius = reducedMotion ? radius + 4 : radius + IMPACT_REACH - 4 * progress;
  return [
    { kind: "tint", radius, alpha: GLOW_TINT_ALPHA * alpha },
    { kind: "ring", radius: ringRadius, alpha },
  ];
}

/** How many sparks a hit throws (#4659), drawn from this range; a critical hit throws twice as many. */
export const IMPACT_SPARKS: readonly [number, number] = [6, 10];

/**
 * Throws `impact`'s sparks into `particles` off the edge of its body, of
 * radius `radius` at `at` on `layer`, in its colour: how many is drawn
 * from `seed`, so a seed throws the same sparks.
 */
export function emitImpactSparks(
  particles: CombatParticles,
  impact: Impact,
  body: { readonly at: Vec2; readonly radius: number; readonly layer: number },
  seed: number,
): void {
  if (impact.sparks === "none") {
    return;
  }
  const [fewest, most] = IMPACT_SPARKS;
  const count = fewest + (Math.abs(seed) % (most - fewest + 1));
  particles.emit({
    kind: "spark",
    at: body.at,
    radius: body.radius,
    lift: 0,
    layer: body.layer,
    colour: impact.colour,
    count: impact.sparks === "critical" ? count * 2 : count,
    seed,
  });
}

/** What a skill's help or hex throws off a body (#4662), anchored on its figure. */
export interface ParticleBurst {
  readonly kind: "heal-rise" | "sparkle" | "shard";
  readonly anchorId: string;
  readonly count: number;
  readonly colour: number;
}

/** A heal's motes (#4662): this few up to 30 hp, one more each 10 hp past it, at most `HEAL_MOTES_MOST`. */
export const HEAL_MOTES_FEWEST = 3;
export const HEAL_MOTES_MOST = 10;
const HEAL_MOTES_FROM = 30;
const HEAL_MOTES_STEP = 10;
/** An enchantment's ring of sparkles (#4662). */
export const ENCHANTMENT_SPARKLES = 9;
/** A hex's shards (#4662). */
export const HEX_SHARDS = 6;

/** How many motes a heal of `amount` hp throws (#4662). */
export function healMotes(amount: number): number {
  const more = Math.round((amount - HEAL_MOTES_FROM) / HEAL_MOTES_STEP);
  return Math.min(HEAL_MOTES_MOST, Math.max(HEAL_MOTES_FEWEST, HEAL_MOTES_FEWEST + more));
}

/**
 * The particles `message` throws (#4662), as `impactsFor` gates it: a
 * skill's heal throws motes by what it healed on that body in all, an
 * enchantment (anything not a hex or condition) a ring of sparkles, a
 * hex its shards. Regen and a zone's heal throw nothing.
 */
export function particlesFor(message: CombatMessage): readonly ParticleBurst[] {
  if (message.cause !== "skill" || getSkill(message.skillId) === undefined) {
    return [];
  }
  const healed = new Map<string, number>();
  const statuses = new Map<string, Set<"sparkle" | "shard">>();
  for (const event of message.events) {
    if (event.kind === "heal") {
      healed.set(event.targetId, (healed.get(event.targetId) ?? 0) + event.amount);
    } else if (event.kind === "status-applied") {
      const category = findStatusDefinition(event.statusId)?.category;
      if (category === undefined || category === "condition") {
        continue;
      }
      const seen = statuses.get(event.targetId) ?? new Set();
      seen.add(category === "hex" ? "shard" : "sparkle");
      statuses.set(event.targetId, seen);
    }
  }
  const bursts: ParticleBurst[] = [...healed].map(([anchorId, amount]) => ({
    kind: "heal-rise",
    anchorId,
    count: healMotes(amount),
    colour: HEAL_COLOUR,
  }));
  for (const [anchorId, seen] of statuses) {
    for (const kind of seen) {
      bursts.push(
        kind === "shard"
          ? { kind, anchorId, count: HEX_SHARDS, colour: HEX_COLOUR }
          : { kind, anchorId, count: ENCHANTMENT_SPARKLES, colour: ENCHANTMENT_COLOUR },
      );
    }
  }
  return bursts;
}
