import { AREA_IN_THE_AREA, RANGE_MELEE, RANGE_SPELL } from "../../../distances.js";
import { energyCostOf } from "../../../skills/activation.js";
import { canAffordAdrenaline } from "../../../skills/adrenaline.js";
import { areaRadius } from "../../../skills/area-radius.js";
import { getSkill } from "../../../skills/catalog.js";
import { chainAllows } from "../../../skills/chain.js";
import { getStatusDefinition, preventsAttacks, preventsSpells } from "../../../skills/status.js";
import { effectiveActivationSeconds, raisedMaxHealth } from "../../../skills/tick.js";
import { attackDurationSeconds } from "../../../skills/weapon-attack.js";
import { isSpell, type Skill } from "../../../skills/types.js";
import { distance, ZERO, type Vec2 } from "../../../vec2.js";
import type { BehaviourIntent, Reaction } from "../../behaviour.js";
import type { BehaviourContext } from "../../behaviour.js";
import { BUNDLE_REACH_UNITS } from "../../carried.js";
import { carriedFlag } from "../../flags.js";
import { ghostId, isGhostId, onHill } from "../../ghost.js";
import { atObjective } from "../../layer-rules.js";
import { carriedRelic } from "../../relics.js";
import type { Participant } from "../../simulation.js";
import { roleOf } from "../role.js";
import {
  botUses,
  isDefenceStatus,
  isSpikeSkill,
  stripsEnchantment,
  summonAura,
} from "../skill-intent.js";
import type { RuleContext } from "./types.js";

export const NOTHING: BehaviourIntent = {
  moveDirection: ZERO,
  moveTo: undefined,
  targetId: undefined,
  useSkillId: undefined,
  attackTargetId: undefined,
  stopAttack: false,
  applyStatuses: [],
  endUpkeep: undefined,
};

/** Below this share of its health, an ally is worth a heal. */
export const HURT_FRACTION = 0.6;

/**
 * Below this share of its health, an ally is in real danger: a healer
 * spends its Energy reserve on it (#4275, `keepsReserve`).
 */
export const EMERGENCY_FRACTION = 0.4;

/** Each participant's Energy-paid heals and protections; bars are locked in a match. */
const RESERVE_SKILLS = new WeakMap<Participant, readonly Skill[]>();

/**
 * The Energy a healer keeps back (#4275): the cheapest heal or protection
 * on its bar, as it would cost now (`energyCostOf`), so Air of
 * Enchantment's cut counts. 0 with none. Clamped to its maximum Energy
 * less that cost, so a healer that could never meet it does not freeze.
 */
export function energyReserve(self: Participant): number {
  let skills = RESERVE_SKILLS.get(self);
  if (skills === undefined) {
    skills = skillsOf(self).filter(
      (skill) =>
        skill.cost?.kind === "energy" &&
        botUses(skill).some((use) => use === "healing" || use === "defence"),
    );
    RESERVE_SKILLS.set(self, skills);
  }
  if (skills.length === 0) {
    return 0;
  }
  const cheapest = Math.min(
    ...skills.map((skill) => energyCostOf(skill, self.combatant, self.combatant)),
  );
  return Math.max(0, Math.min(cheapest, self.combatant.maxEnergy - cheapest));
}

/**
 * Whether a healer bot skips `skill` at `target` as discretionary
 * (#4275): it costs Energy, and casting it would leave the healer below
 * its `energyReserve`. Other roles keep no reserve.
 */
export function keepsReserve(self: Participant, skill: Skill, target?: Participant): boolean {
  if (roleOf(self) !== "healer" || skill.cost?.kind !== "energy") {
    return false;
  }
  const cost = energyCostOf(skill, self.combatant, (target ?? self).combatant);
  return self.combatant.energy - cost < energyReserve(self);
}

/**
 * Below this share of its health, an ally is worth a heal or protection
 * a punishing hex makes the bot pay for (#4199)...
 */
export const PUNISH_SAVE_ALLY = 1 / 3;

/** ...while the bot keeps more than this share of its own health after paying. */
export const PUNISH_KEEP_SELF = 1 / 2;

/** How many foes on one ally make it a spike to protect against (#2627). */
export const SPIKE_FOES = 2;

/** How much more hurt than it is a foe healer counts when the team picks a target (#2573). */
export const HEALER_PRIORITY = 0.25;

/** How far past spell range a bot follows its team's target (#2573). */
export const FOCUS_REACH = 150;

/**
 * A foe targeting a bot's healer or caster within this of it dives the
 * backline (#4141): three melee ranges, so a warrior swinging at the
 * healer, or stepping in to, counts, and a caster shooting from afar does not.
 */
export const PEEL_REACH = 120;

/**
 * Below this share of its health a foe in reach is the team's target
 * (#2545): one about to fall is worth more than one at full health.
 */
export const FINISH_FRACTION = 0.6;

/**
 * A caster or healer with a foe at its elbow walks to its nearest
 * frontliner while that one is farther than this, `PEEL_REACH` (#4151),
 * so the frontliner peels the diver where they meet...
 */
export const FALL_BACK_NEAR = PEEL_REACH;

/** ...and only while that frontliner is no farther than this. */
export const FALL_BACK_FAR = 600;

export function nearestLiving(
  self: Participant,
  foes: readonly Participant[],
): Participant | undefined {
  return nearestTo(self.position, foes);
}

/** How many of the nearest foes by straight line `nearestToWalk` prices a walk to (#3353). */
export const WALK_CANDIDATES = 3;

/**
 * Of `foes`, the one `self` walks to soonest, on its layer (#3353): a foe in
 * a tunnel straight below is far by stairs. Only the `WALK_CANDIDATES`
 * nearest by straight line are priced, a tie to the nearer of them; with
 * none of them reachable, the nearest by straight line. With all of them on
 * `self`'s layer nothing is priced: a route search per candidate per think
 * is paid only where a layer can mislead the straight line.
 */
export function nearestToWalk(
  self: Participant,
  foes: readonly Participant[],
  routeLength: (to: Vec2, layer: number) => number,
): Participant | undefined {
  const near = [...foes]
    .sort((a, b) => distance(a.position, self.position) - distance(b.position, self.position))
    .slice(0, WALK_CANDIDATES);
  if (near.every((foe) => foe.layer === self.layer)) {
    return near[0];
  }
  let best: Participant | undefined;
  let bestWalk = Number.POSITIVE_INFINITY;
  for (const foe of near) {
    const walk = routeLength(foe.position, foe.layer);
    if (walk < bestWalk) {
      best = foe;
      bestWalk = walk;
    }
  }
  return best ?? near[0];
}

/** Of `bodies`, the one nearest `point`; a tie to the first. */
export function nearestTo(point: Vec2, bodies: readonly Participant[]): Participant | undefined {
  let best: Participant | undefined;
  for (const body of bodies) {
    if (best === undefined || distance(body.position, point) < distance(best.position, point)) {
      best = body;
    }
  }
  return best;
}

/** The skills on `participant`'s bar, its empty slots left out. */
export function skillsOf(participant: Participant): Skill[] {
  return participant.skillBar.flatMap((id) => {
    const skill = id === null ? undefined : getSkill(id);
    return skill === undefined ? [] : [skill];
  });
}

export function healthFraction(participant: Participant): number {
  const maxHealth = raisedMaxHealth(participant.combatant);
  return maxHealth > 0 ? participant.combatant.health / maxHealth : 0;
}

/**
 * Whether a spirit from `skill` still stands that a new one would only
 * replace (#2491): within its aura, any of `self`'s side's, as the
 * simulation ends them; with no aura, its own. Recovery outlives its
 * recharge, and two Ritualists would otherwise take turns replacing each
 * other's. `false` for a skill that summons no spirit.
 */
export function spiritUp(context: BehaviourContext, self: Participant, skill: Skill): boolean {
  if (!skill.effects.some((effect) => effect.kind === "summon")) {
    return false;
  }
  const radius = summonAura(skill)?.radius;
  return context.participants.some(
    ({ combatant, creature, position }) =>
      creature?.kind === "spirit" &&
      creature.skillId === skill.id &&
      !combatant.dead &&
      (radius === undefined
        ? creature.ownerId === self.id
        : combatant.team === self.combatant.team && distance(position, self.position) <= radius),
  );
}

/** Where `self` walks a relic to score (#2695): the altar, or its team's Ghostly Hero; `undefined` with no relics to run. */
export function relicGoal(
  context: BehaviourContext,
  self: Participant,
): { readonly position: Vec2; readonly layer: number } | undefined {
  const { altar, altarLayer, relics } = context.objectives;
  if (altar !== undefined) {
    return { position: altar, layer: altarLayer };
  }
  if (relics.length === 0) {
    return undefined;
  }
  const id = ghostId(self.combatant.team);
  return context.participants.find((participant) => participant.id === id);
}

/**
 * Whether `self` is the one of its team to go to `point` for an
 * objective (#2581), by Interact with `targetId`: the living teammate
 * with empty hands nearest to it, ties to simulation order, a bot or,
 * when `humans`, a human within `BUNDLE_REACH_UNITS` of it, about to take
 * it up, and then no bot goes. A bot free to go comes first. Then, when
 * `fromFight`, one with a foe in spell range, which `run-relic` sends
 * from its fight; else that one is passed over. Last, one an earlier
 * rule holds back, a healer behind its ward or one resting below
 * `REST_FRACTION`, out of any fight; not a healer unless `healers`
 * (#5316). Among equals, one already on its
 * way keeps the errand, however its route bends (#3707): nearest by a
 * straight line, two bots would hand it back and forth as each walks.
 */
export function sentTo(
  context: BehaviourContext,
  point: Vec2,
  targetId: string,
  humans: boolean,
  fromFight: boolean,
  healers = true,
): boolean {
  const team = context.self.combatant.team;
  let best: Participant | undefined;
  let bestTier = Infinity;
  let bestGoing = false;
  let bestDistance = Infinity;
  for (const mate of context.participants) {
    const bot = context.isBot(mate.id);
    if (
      mate.combatant.team !== team ||
      mate.combatant.dead ||
      mate.creature !== undefined ||
      (!bot && (!humans || distance(mate.position, point) > BUNDLE_REACH_UNITS)) ||
      carriesObjective(context, mate.id)
    ) {
      continue;
    }
    const tier = bot ? sentTier(context, mate, fromFight, healers) : 0;
    if (tier === undefined) {
      continue;
    }
    const going = mate.interact?.targetId === targetId;
    const away = distance(mate.position, point);
    if (
      tier < bestTier ||
      (tier === bestTier && going && !bestGoing) ||
      (tier === bestTier && going === bestGoing && away < bestDistance)
    ) {
      best = mate;
      bestTier = tier;
      bestGoing = going;
      bestDistance = away;
    }
  }
  return best?.id === context.self.id;
}

/** How late bot `mate` comes in `sentTo`'s order; `undefined` never. */
function sentTier(
  context: BehaviourContext,
  mate: Participant,
  fromFight: boolean,
  healers: boolean,
): number | undefined {
  if (!healers && roleOf(mate) === "healer") {
    return undefined;
  }
  const held = heldBack(mate);
  if (!fighting(context, mate)) {
    return held ? 2 : 0;
  }
  return fromFight && !held ? 1 : undefined;
}

/** Whether `id` carries a relic (#2581) or a flag (#5316). */
export function carriesObjective(context: BehaviourContext, id: string): boolean {
  const { relics, flags } = context.objectives;
  return (
    carriedRelic(relics, id) !== undefined ||
    (flags !== undefined && carriedFlag(flags.flags, id) !== undefined)
  );
}

/** Whether `position` pulls bot `mate` back to its ward, or `rest` stands it still. */
export function heldBack(mate: Participant): boolean {
  return roleOf(mate) === "healer" || healthFraction(mate) < REST_FRACTION;
}

/** Whether a living foe of `mate` stands within its spell range. */
function fighting(context: BehaviourContext, mate: Participant): boolean {
  return context.participants.some(
    (foe) =>
      foe.combatant.team !== mate.combatant.team &&
      !foe.combatant.dead &&
      distance(foe.position, mate.position) <= RANGE_SPELL,
  );
}

/** An escort (#2581): to `altar`, then waiting within half spell range of it. */
export function escort(self: Participant, altar: Vec2, layer: number): BehaviourIntent {
  return distance(self.position, altar) <= RANGE_SPELL / 2
    ? NOTHING
    : { ...NOTHING, moveTo: altar, moveToLayer: layer };
}

/** A ranged bot or healer this far from its spot walks back to it (#2545). */
export const POSITION_SLACK = 40;

/**
 * Whether `foe` shoots at `body` (#3150): it targets it, stands within its
 * own reach of it and `POSITION_SLACK`, and sees it. Target and range
 * first, so only a foe in reach costs a line-of-sight ray.
 */
export function shoots(
  context: BehaviourContext,
  reach: (foe: Participant) => number,
  foe: Participant,
  body: Participant,
): boolean {
  return (
    foe.targetId === body.id &&
    distance(foe.position, body.position) <= reach(foe) + POSITION_SLACK &&
    context.seesBetween(foe.position, body.position, foe.layer, body.layer)
  );
}

/** Whether a foe shoots at `body` (#3150). */
export function shotAt(rule: RuleContext, body: Participant): boolean {
  return rule.foes.some((foe) => shoots(rule.context, rule.foeReach, foe, body));
}

/** Whether a foe stands within `RANGE_SPELL` of the bot. */
export function foeNear(rule: RuleContext): boolean {
  const { self, foes } = rule;
  return foes.some((foe) => distance(foe.position, self.position) <= RANGE_SPELL);
}

/**
 * Whether the bot is pressed (#3150): a foe within `RANGE_SPELL`, or one
 * shooting at it from further. A pressed bot drops its errand and fights.
 */
export function pressed(rule: RuleContext): boolean {
  return foeNear(rule) || shotAt(rule, rule.self);
}

/** An objective errand: what the bot does, and the point it goes to. */
export interface Errand {
  readonly intent: BehaviourIntent;
  readonly at: { readonly position: Vec2; readonly layer: number };
}

/**
 * `rule` for a bot on its way to an objective `goal` (#3749): without
 * the foes behind it that leave it be, so a band does not turn back
 * from its errand for a passing scout. A foe is behind when it is
 * farther from `goal` than the bot by more than `POSITION_SLACK`, and
 * leaves it be when it targets nobody of the bot's team, carries no
 * relic or flag, is no ghost on the altar and stands off `goal`. One that
 * targets one of the bot's team, or comes nearer the goal, counts again.
 */
export function onErrand(
  rule: RuleContext,
  goal: { readonly position: Vec2; readonly layer: number },
): RuleContext {
  const { context, self } = rule;
  const team = self.combatant.team;
  const ours = new Set(
    context.participants.filter((other) => other.combatant.team === team).map((other) => other.id),
  );
  const { altar, altarLayer } = context.objectives;
  const own = distance(self.position, goal.position);
  const behind = (foe: Participant): boolean =>
    distance(foe.position, goal.position) > own + POSITION_SLACK &&
    (foe.targetId === undefined || !ours.has(foe.targetId)) &&
    (foe.combatant.attack?.targetId === undefined || !ours.has(foe.combatant.attack.targetId)) &&
    !carriesObjective(context, foe.id) &&
    !(isGhostId(foe.id) && altar !== undefined && onHill(altar, altarLayer, foe)) &&
    !atObjective(goal.position, goal.layer, foe, BUNDLE_REACH_UNITS);
  return { ...rule, foes: rule.foes.filter((foe) => !behind(foe)) };
}

/** A ranged bot or healer with a melee foe this close stands and fights it (#2545). */
export const ELBOW_DISTANCE = 100;

/** A dived ranged bot or healer kites a melee foe at most this share of its own speed (#4166). */
export const KITE_SPEED_EDGE = 0.9;

/** How far a kiting bot steps away from its slowed foe between shots (#4166). */
export const KITE_STEP = 150;

/** A kiting bot steps only within this share of a swing, the shot just gone off (#4166). */
export const KITE_SWING_WINDOW = 0.25;

/** A healer looks after another ally only once that one is this much more hurt than its own (#2615). */
export const WARD_SWITCH = 0.15;

/** A healer walks to a fresh spot only once it is this far from the one it keeps (#2615). */
export const RESPOT_DISTANCE = 2 * POSITION_SLACK;

/** A bot this far from its team's centre, and ahead of it, waits for the rest (#2621). */
export const REGROUP_SPREAD = 300;

/** A bot waiting for its team walks on once this near the team's centre (#2621). */
export const REGROUP_JOINED = 150;

/** A bot waits for its team at most this many seconds, then walks on (#3489). */
export const REGROUP_MAX_WAIT = 4;

/**
 * A foe at `self`'s elbow, one to stand and fight (#2545): one with a
 * melee weapon within `ELBOW_DISTANCE`, on `self`: targeting or
 * attacking it. A ranged foe hits as hard from afar, one on someone else
 * is no threat to it, and a spirit never walks.
 */
export function atElbow(self: Participant, foe: Participant): boolean {
  return meleeOn(self, foe, ELBOW_DISTANCE);
}

/** A foe with a melee weapon within `reach` of `self`, on it, as `atElbow` asks (#4166). */
export function meleeOn(self: Participant, foe: Participant, reach: number): boolean {
  return (
    foe.creature?.kind !== "spirit" &&
    (foe.targetId === self.id || foe.combatant.attack?.targetId === self.id) &&
    foe.combatant.equipment.mainHand.weapon.range <= RANGE_MELEE &&
    distance(foe.position, self.position) <= reach
  );
}

/** How finely `reachable` tries the line back from a spot to the bot. */
const REACHABLE_STEPS = 8;

/**
 * Where `self` can go on its way to `spot` (#2545): `spot` itself if it
 * can walk straight there and stand, else the point nearest `spot` on
 * the line from `self` to it that it can; none at all: `undefined`.
 */
export function reachable(context: BehaviourContext, spot: Vec2): Vec2 | undefined {
  const from = context.self.position;
  for (let step = REACHABLE_STEPS; step > 0; step -= 1) {
    const share = step / REACHABLE_STEPS;
    const point = {
      x: from.x + (spot.x - from.x) * share,
      y: from.y + (spot.y - from.y) * share,
    };
    if (context.walkable(point)) {
      return point;
    }
  }
  return undefined;
}

/** Below this share of its health, a bot under fire falls back to its haven (#2549). */
export const FLEE_FRACTION = 0.3;

/** It stands this far beyond its healer, on the side away from the foes (#2549). */
export const FLEE_BEHIND = 60;

/** Out of a foe's reach, a hurt bot rests until this share of its health (#2549). */
export const REST_FRACTION = 0.7;

/** The share of the skill shots aimed at it a bot side-steps (#2590). */
export const DODGE_CHANCE = 0.5;

/** The share of the casts worth it a bot tries to interrupt (#2633); it misses the rest. */
export const INTERRUPT_CHANCE = 0.75;

/** How near a given-up goal (#3702) a destination counts as that goal. */
export const JAMMED_GOAL_REACH = 64;

/**
 * Whether `point` on `layer` is the goal `context`'s bot gave up, boxed
 * in by bodies on the way there (#3702), or near it: a rule picking where
 * to go takes its next choice instead, or holds if it has none.
 */
export function nearJammedGoal(context: BehaviourContext, point: Vec2, layer: number): boolean {
  const jammed = context.jammedGoal;
  return jammed?.layer === layer && distance(jammed.at, point) <= JAMMED_GOAL_REACH;
}

/**
 * A bot's coin for one thing it may react to, in [0, 1): a shot to dodge
 * (#2590) or a cast to interrupt (#2633). A pure hash of the match's
 * `seed`, the thing's `id` and the `key` of who rolls for it, FNV-1a then
 * a 32-bit finaliser. No RNG state, so a replay rolls the same; the seed
 * in it, so no id is the luckier one in every match (#2624).
 */
export function botRoll(seed: number, id: number, key: string): number {
  return roll(key, id, 0x811c9dc5 ^ seed);
}

/**
 * How long a bot holds its `thinks`-th decision (#2606), in
 * `reaction`'s `[minSeconds, maxSeconds)`: as `botRoll`, a pure hash of
 * the match's `seed`, its `participantId` and `thinks`, on its own basis
 * so it does not follow the dodge coin. No RNG state, so a replay reacts
 * as late.
 */
export function reactionSeconds(
  reaction: Reaction,
  seed: number,
  participantId: string,
  thinks: number,
): number {
  const span = reaction.maxSeconds - reaction.minSeconds;
  return reaction.minSeconds + span * roll(participantId, thinks, 0x9e3779b9 ^ seed);
}

/** FNV-1a of `text` then `value` from `basis`, then a 32-bit finaliser: in [0, 1). */
function roll(text: string, value: number, basis: number): number {
  let hash = basis;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  hash = Math.imul(hash ^ value, 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x1_0000_0000;
}

/** At most this many damage dealers ready to fire make a spike (#2631). */
export const SPIKE_READY_MAX = 2;

/** A bot that has held a spike skill this long casts it anyway (#2631). */
export const SPIKE_HOLD_MAX_SECONDS = 4;

/** Below this share of its health the team's target gets no spike held for it: it is finished (#2631). */
export const SPIKE_FINISH_FRACTION = 0.3;

/**
 * When the team's spike at `target` lands (#2631), `undefined` while it is
 * not ready: of `mates`, its living players, at least `SPIKE_READY_MAX`
 * damage dealers, or all of them if fewer, are casting a spike skill at it
 * or hold one they could fire at it now. Then the seconds until the last of
 * those lands, the ones not yet casting firing now, `readySeconds` after the
 * spike was first seen ready. A bot whose own lands in no more fires: the
 * slowest at once, a faster one the difference later, so the hits land
 * together. With one damage dealer there is nobody to wait for: 0.
 */
export function spikeLands(
  mates: readonly Participant[],
  target: Participant,
  readySeconds: number,
): number | undefined {
  let dealers = 0;
  let ready = 0;
  let latest = 0;
  for (const mate of mates) {
    const lands = spikeOf(mate, target, readySeconds);
    if (lands === "none") {
      continue;
    }
    dealers += 1;
    if (lands !== "held") {
      ready += 1;
      latest = Math.max(latest, lands);
    }
  }
  if (dealers <= 1) {
    return 0;
  }
  return ready >= Math.min(SPIKE_READY_MAX, dealers) ? latest : undefined;
}

/**
 * How long `skill`, a spike skill, takes `caster` to land on `target`
 * (#2631), as the simulation times it: a spell's activation, an attack
 * skill's wind-up to its blow. Projectile travel is not counted.
 */
export function spikeSeconds(skill: Skill, caster: Participant, target: Participant): number {
  if (skill.type !== "attack") {
    return effectiveActivationSeconds(skill, caster.combatant, target.combatant);
  }
  const weapon = caster.combatant.equipment.mainHand.weapon;
  const base = skill.activationSeconds > 0 ? skill.activationSeconds : weapon.attackIntervalSeconds;
  return attackDurationSeconds(caster.combatant, base) / 2;
}

/**
 * `mate`'s spike at `target`: the seconds until it lands if it is casting
 * a spike skill at it, or holds one it could fire now as `canActivate`
 * reads it (recharged, affordable, not barred by a status, slowed by none,
 * in range), fired `readySeconds` after the spike was first seen ready;
 * "held" with spike skills but none of those, or while it has a strip to
 * cast at the target first (#2634); "none" without.
 */
function spikeOf(
  mate: Participant,
  target: Participant,
  readySeconds: number,
): number | "held" | "none" {
  const combatant = mate.combatant;
  const casting = combatant.cast.activeCast;
  if (casting?.targetId === target.id) {
    const skill = getSkill(casting.skillId);
    if (skill !== undefined && isSpikeSkill(skill)) {
      return casting.remainingSeconds;
    }
  }
  let spike: "held" | "none" = "none";
  for (const id of mate.skillBar) {
    const skill = id === null ? undefined : getSkill(id);
    if (skill === undefined || !isSpikeSkill(skill)) {
      continue;
    }
    spike = "held";
    if (firesNow(mate, skill, target)) {
      return stripFirst(mate, target) === undefined
        ? Math.max(0, spikeSeconds(skill, mate, target) - readySeconds)
        : "held";
    }
  }
  return spike;
}

/**
 * Whether `mate` could fire `skill` at `target` now, as `canActivate`
 * reads it: recharged, affordable, not barred by a status, slowed by
 * none, in range.
 */
function firesNow(mate: Participant, skill: Skill, target: Participant): boolean {
  const combatant = mate.combatant;
  const spell = isSpell(skill.type);
  const active = combatant.statuses.active;
  return (
    distance(mate.position, target.position) <= skill.range &&
    (combatant.cast.rechargeRemaining.get(skill.id) ?? 0) <= 0 &&
    !combatant.cast.spent.has(skill.id) &&
    !(spell && preventsSpells(active)) &&
    !(spell && active.some((status) => getStatusDefinition(status.id).castTimeMultiplier > 1)) &&
    !(skill.type === "attack" && preventsAttacks(active)) &&
    chainAllows(combatant, skill, target.id) &&
    combatant.energy >= energyCostOf(skill, combatant, target.combatant) &&
    (skill.cost?.kind !== "adrenaline" || canAffordAdrenaline(combatant, skill))
  );
}

/**
 * Whether `target` bears an enchantment a `defence` skill put on it,
 * Protective Spirit's or Aegis's (#2634, #4269).
 */
export function bearsDefence(target: Participant): boolean {
  return target.combatant.statuses.active.some(
    (status) =>
      getStatusDefinition(status.id).category === "enchantment" && isDefenceStatus(status.id),
  );
}

/**
 * The strip skill `mate` casts at `target` before its spike (#2634): one
 * it could fire now, while `target` bears a defence enchantment
 * (`bearsDefence`). `undefined` with nothing to strip, or no strip
 * ready: a recharging one holds nobody up.
 */
export function stripFirst(mate: Participant, target: Participant): Skill | undefined {
  if (!bearsDefence(target)) {
    return undefined;
  }
  for (const id of mate.skillBar) {
    const skill = id === null ? undefined : getSkill(id);
    if (skill !== undefined && stripsEnchantment(skill) && firesNow(mate, skill, target)) {
      return skill;
    }
  }
  return undefined;
}

/**
 * The turns, in degrees, a ranged bot or healer tries its spot at about
 * what it watches (#2598): the straight one first, then the left before
 * the right, so a tie keeps the smallest turn.
 */
export const THREAT_ANGLES = [0, 20, -20, 40, -40] as const;

/** At its spot, it looks for a safer one only with this many foes able to hit it (#2598). */
export const THREAT_MOVE_MIN = 2;

/**
 * How far `foe` can hit from (#2598): the longest range among its offence
 * skills and its weapon, never under `RANGE_MELEE`: a bow outreaches a
 * touch skill. Bars are locked in a match, so each foe's is read once
 * into `cache`.
 */
export function foeReach(cache: Map<string, number>, foe: Participant): number {
  const known = cache.get(foe.id);
  if (known !== undefined) {
    return known;
  }
  let longest = 0;
  for (const skill of skillsOf(foe)) {
    if (botUses(skill).includes("offence")) {
      longest = Math.max(longest, skill.range);
    }
  }
  const reach = Math.max(RANGE_MELEE, longest, foe.combatant.equipment.mainHand.weapon.range);
  cache.set(foe.id, reach);
  return reach;
}

/** A caster or healer keeps this much past a foe's widest area from an ally (#4142). */
export const SPREAD_MARGIN = 10;

/**
 * How far apart a team's casters and healers stand against `foes`
 * (#4142): the widest area on a living foe's bar, recharging or not, and
 * `SPREAD_MARGIN`, never past `AREA_IN_THE_AREA`'s. No area on any bar: 0,
 * no spreading.
 */
export function spreadDistance(foes: readonly Participant[]): number {
  let widest = 0;
  for (const foe of foes) {
    if (foe.combatant.dead) {
      continue;
    }
    for (const skill of skillsOf(foe)) {
      widest = Math.max(widest, areaRadius(skill) ?? 0);
    }
  }
  return widest === 0 ? 0 : Math.min(widest, AREA_IN_THE_AREA) + SPREAD_MARGIN;
}
