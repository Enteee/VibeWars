import { RANGE_SPELL } from "../../distances.js";
import { raisedMaxHealth } from "../../skills/tick.js";
import { isSpell, type Skill, type Surroundings } from "../../skills/types.js";
import { distance, ZERO, type Vec2 } from "../../vec2.js";
import type {
  Behaviour,
  BehaviourContext,
  BehaviourCursor,
  BehaviourIntent,
} from "../behaviour.js";
import { isGhostId, onHill } from "../ghost.js";
import type { Participant } from "../simulation.js";
import { UPKEEP_DROP_SECONDS } from "./rules/drop-upkeep.js";
import { idleWander } from "./rules/idle-wander.js";
import { prepare } from "./rules/prepare.js";
import { markHealth } from "./rules/duck.js";
import { blocksMe } from "./block-swap.js";
import { diverOn } from "./peel.js";
import { planPlaced, teamPlan } from "./plan.js";
import { roleOf, type BotRole } from "./role.js";
import { BOT_RULES } from "./rules/index.js";
import regroup from "./rules/regroup.js";
import {
  bearsDefence,
  FINISH_FRACTION,
  FOCUS_REACH,
  HEALER_PRIORITY,
  HURT_FRACTION,
  NOTHING,
  PUNISH_KEEP_SELF,
  PUNISH_SAVE_ALLY,
  foeReach,
  healthFraction,
  reactionSeconds,
  shoots,
  skillsOf,
} from "./rules/shared.js";
import type { RuleContext } from "./rules/types.js";
import { punishments, type Punishments } from "./punish.js";
import {
  botUses,
  removedCategories,
  removesFromCaster,
  sacrificesTooMuch,
  stripsEnchantment,
} from "./skill-intent.js";
import { floorOf } from "../layer-rules.js";

/**
 * `play-build` (#1189): a participant playing its own skill bar the way a
 * sensible GW1 hero does. Each think it does what the first of
 * `rules/index.ts`'s `BOT_RULES` with an answer says, one file per rule:
 * interrupt, heal, step away, cleanse, raise, …, fight the team target,
 * and otherwise walk to the nearest foe. Between casts it takes the spot
 * its role gives it (#2545): a frontline closes in, a ranged bot holds
 * near the edge of its reach and steps away from a foe at its elbow, a
 * healer stands behind the ally it looks after.
 *
 * It reads only what a player reads off the screen: positions, teams,
 * health fractions, the statuses on a body, a foe's cast bar and its
 * swing. Never a foe's energy, recharges or bar. Its own state, in full.
 */

type PlayBuild = Extract<Behaviour, { kind: "play-build" }>;
type Guard = Extract<Behaviour, { kind: "guard" }>;

/**
 * A guard walking back acts again within this of its post (#1222), or
 * its leash if shorter: not at the leash's edge, so it does not flicker.
 */
const GUARD_HOME_UNITS = 30;

/**
 * The tick of a `play-build` bot that does not think: its timers run,
 * and it holds what it last asked for. `undefined` when it is to think
 * now, by `decideNow`, and for any other behaviour, nothing touched then.
 * Asked before the context is built, which most ticks then never need (#5794).
 */
export function pace(
  behaviour: Behaviour,
  cursor: BehaviourCursor,
  self: Participant,
  dt: number,
  preMatch: boolean,
): BehaviourIntent | undefined {
  if (behaviour.kind !== "play-build") {
    return undefined;
  }
  if (preMatch) {
    // Its wander's wait runs every tick, not only as it thinks.
    cursor.wanderSeconds -= dt;
  }
  return holdTick(cursor, self, dt);
}

/** `play-build`'s think, on a tick `pace` does not hold. */
export function thinkPlayBuild(
  behaviour: PlayBuild,
  cursor: BehaviourCursor,
  context: BehaviourContext,
): BehaviourIntent {
  const hold = (thinks: number) =>
    reactionSeconds(behaviour.reaction, context.seed, context.self.id, thinks);
  return thinkPaced(hold, cursor, () => {
    const foes = livingFoes(context);
    const front = foeFront(context, foes, cursor.front);
    cursor.front = front;
    const target = teamTarget(context, cursor, foes, front, behaviour.escort !== false);
    cursor.focusId = target.id;
    return think(
      context,
      cursor,
      foes,
      livingMembers(context),
      target.id,
      target.fixed,
      roleOf(context.self),
      behaviour.spikeHold !== false,
      behaviour.escort !== false,
      front === undefined ? context.foeCentroid : centroid(foes, front),
    );
  });
}

/**
 * `play-build`'s think before the start (#3910), at the same pace: prepare
 * where it may, else wander about the bubble.
 */
export function thinkPrepare(
  behaviour: PlayBuild,
  cursor: BehaviourCursor,
  context: BehaviourContext,
  secondsLeft: number | null,
): BehaviourIntent {
  const hold = (thinks: number) =>
    reactionSeconds(behaviour.reaction, context.seed, context.self.id, thinks);
  return thinkPaced(
    hold,
    cursor,
    () => prepare(context, secondsLeft) ?? idleWander(context, cursor),
  );
}

/**
 * `guard` (#1222): `play-build` against only the foes within `aggroUnits`
 * of its post, the weakest of them its target, never the team's. Past the
 * leash it walks back, dropping its target, until home again; with no foe
 * near and no ally to heal, it walks back too. Rooted, it never moves, and
 * fights only the foes it sees: it cannot walk round a wall to one. Its
 * allies are its team's bodies near its post, the map's NPCs among them
 * (#1223), its Guild Lord first, so a tie heals the lord.
 */
export function guard(
  behaviour: Guard,
  cursor: BehaviourCursor,
  context: BehaviourContext,
): BehaviourIntent {
  const self = context.self;
  const home = distance(self.position, behaviour.post);
  if (cursor.returning && home <= Math.min(GUARD_HOME_UNITS, behaviour.leashUnits)) {
    cursor.returning = false;
  } else if (!cursor.returning && home > behaviour.leashUnits) {
    cursor.returning = true;
  }
  const foes = livingFoes(context).filter(
    (foe) =>
      distance(foe.position, behaviour.post) <= behaviour.aggroUnits &&
      (!behaviour.rooted || context.sees(foe.position, foe.layer)),
  );
  const team = self.combatant.team;
  const allies = context.participants
    .filter(
      (other) =>
        !other.combatant.dead &&
        other.combatant.team === team &&
        other.creature?.ownerId === undefined &&
        (other.id === self.id || distance(other.position, behaviour.post) <= behaviour.aggroUnits),
    )
    .sort((a, b) => lordFirst(a) - lordFirst(b));
  const healing = allies.some((ally) => healthFraction(ally) < HURT_FRACTION);
  if (cursor.returning || (foes.length === 0 && !healing)) {
    cursor.heldMove = { moveDirection: ZERO, moveTo: undefined, moveToLayer: undefined };
    return behaviour.rooted || home <= context.stepUnits
      ? NOTHING
      : { ...NOTHING, moveTo: behaviour.post };
  }
  const intent = paced(
    () => behaviour.thinkSeconds,
    cursor,
    context,
    () =>
      think(
        context,
        cursor,
        foes,
        allies,
        weakest(self, foes)?.id,
        false,
        undefined,
        false,
        false,
        context.foeCentroid,
      ),
  );
  return behaviour.rooted ? { ...intent, moveDirection: ZERO, moveTo: undefined } : intent;
}

/**
 * Think with `decide`, then hold what it asked for `hold(thinks)` seconds,
 * its reaction time (#2606), before thinking again; nothing new while its
 * last skill is still going, though that time runs on meanwhile.
 */
function paced(
  hold: (thinks: number) => number,
  cursor: BehaviourCursor,
  context: BehaviourContext,
  decide: () => BehaviourIntent,
): BehaviourIntent {
  return holdTick(cursor, context.self, context.dt) ?? thinkPaced(hold, cursor, decide);
}

/** `paced`'s tick without a think: the timers run, and what it holds; `undefined` when it is to think. */
function holdTick(
  cursor: BehaviourCursor,
  self: Participant,
  dt: number,
): BehaviourIntent | undefined {
  const cast = self.combatant.cast;
  const holding = { ...NOTHING, targetId: self.targetId };
  cursor.waitSeconds = Math.max(0, cursor.waitSeconds - dt);
  cursor.upkeepDropSeconds = Math.max(0, cursor.upkeepDropSeconds - dt);
  if (cursor.spikeTargetId !== undefined) {
    cursor.spikeHeldSeconds += dt;
  }
  if (cursor.spikeReadySeconds !== undefined) {
    cursor.spikeReadySeconds += dt;
  }
  // Nothing new while what it last asked for is still going: the retry
  // bound, so it never presses twice for one skill.
  if (cast.isCasting || cast.inAftercast || self.pendingSkill !== undefined) {
    return holding;
  }
  if (cursor.waitSeconds > 0) {
    return { ...holding, ...cursor.heldMove };
  }
  return undefined;
}

/** `paced`'s think: `decide`, held from here. */
function thinkPaced(
  hold: (thinks: number) => number,
  cursor: BehaviourCursor,
  decide: () => BehaviourIntent,
): BehaviourIntent {
  cursor.waitSeconds = hold(cursor.thinks);
  cursor.thinks += 1;
  const intent = decide();
  cursor.heldMove = {
    moveDirection: intent.moveDirection,
    moveTo: intent.moveTo,
    moveToLayer: intent.moveToLayer,
  };
  return intent;
}

/** 0 for a Guild Lord, 1 for anyone else: a stable sort puts the lord first. */
function lordFirst(participant: Participant): number {
  return participant.creature?.kind === "guild-lord" ? 0 : 1;
}

/** The living players of `context.self`'s team, itself included, in simulation order. */
function livingMembers(context: BehaviourContext): Participant[] {
  const team = context.self.combatant.team;
  return context.participants.filter(
    (other) =>
      !other.combatant.dead && other.combatant.team === team && other.creature === undefined,
  );
}

/** The living foes of `context.self`, in simulation order. */
function livingFoes(context: BehaviourContext): Participant[] {
  const team = context.self.combatant.team;
  return context.participants.filter(
    (other) => !other.combatant.dead && other.combatant.team !== team,
  );
}

/** How many more of its players another team must have on ours to become the front (#2685). */
const FRONT_SWITCH_MARGIN = 2;

/**
 * With foes of two or more teams (#2685), the team to fight: the one
 * engaging ours, the most of its living members targeting one of us; else
 * the weakest by health of those with a member within `FOCUS_REACH` past
 * spell range; else the weakest of all. Ties to the team with a player
 * nearest the bot, then to the next after its own in turn order (#3749):
 * never to a team for its number, so a map turned for each team stays
 * fair. So a team
 * does not charge a fresh one while another is attacking it. Only players
 * count: a team's ghost, guards or priest neither rank it nor engage for
 * it. The `kept` front stays while one of its players engages ours or is
 * in reach, until another team engages ours with `FRONT_SWITCH_MARGIN`
 * more, or with every living player it has and more than the front: engaging
 * counts flicker as foes retarget, and a bot that followed them would run
 * between teams and finish nobody; a lone attacker still turns it.
 * Undefined with players of one foe team: every foe is fought, as in a
 * two-team match.
 */
function foeFront(
  context: BehaviourContext,
  foes: readonly Participant[],
  kept: number | undefined,
): number | undefined {
  const self = context.self;
  const ours = new Set(
    context.participants
      .filter((other) => other.combatant.team === self.combatant.team)
      .map((other) => other.id),
  );
  const teams = new Map<
    number,
    { engaging: number; health: number; count: number; near: boolean; nearest: number }
  >();
  for (const foe of foes) {
    if (foe.creature !== undefined) {
      continue;
    }
    const team = teams.get(foe.combatant.team) ?? {
      engaging: 0,
      health: 0,
      count: 0,
      near: false,
      nearest: Number.POSITIVE_INFINITY,
    };
    teams.set(foe.combatant.team, team);
    if (foe.targetId !== undefined && ours.has(foe.targetId)) {
      team.engaging += 1;
    }
    team.health += healthFraction(foe);
    team.count += 1;
    const away = distance(foe.position, self.position);
    team.near ||= away <= RANGE_SPELL + FOCUS_REACH;
    team.nearest = Math.min(team.nearest, away);
  }
  if (teams.size < 2) {
    return undefined;
  }
  // How many turns after ours `team` comes: (team - own) mod any count of
  // teams, since every team's number is below it.
  const own = self.combatant.team;
  const turnsAfter = (team: number): number =>
    team > own ? team - own : team - own + Number.MAX_SAFE_INTEGER;
  const current = kept === undefined ? undefined : teams.get(kept);
  if (
    current !== undefined &&
    (current.engaging > 0 || current.near) &&
    ![...teams.values()].some(
      (team) =>
        team.engaging > current.engaging &&
        team.engaging >= Math.min(current.engaging + FRONT_SWITCH_MARGIN, team.count),
    )
  ) {
    return kept;
  }
  const ranked = [...teams.entries()].sort(
    ([a, one], [b, other]) =>
      other.engaging - one.engaging ||
      Number(other.near) - Number(one.near) ||
      one.health / one.count - other.health / other.count ||
      one.nearest - other.nearest ||
      turnsAfter(a) - turnsAfter(b),
  );
  return ranked[0]?.[0];
}

/** Where the living players of `team` among `foes` stand on average; `foeFront` names only a team with one. */
function centroid(foes: readonly Participant[], team: number): Vec2 {
  const members = foes.filter((foe) => foe.combatant.team === team && foe.creature === undefined);
  const sum = members.reduce(
    (at, foe) => ({ x: at.x + foe.position.x, y: at.y + foe.position.y }),
    ZERO,
  );
  return { x: sum.x / members.length, y: sum.y / members.length };
}

/**
 * One decision against `foes`, for `allies` (its own included), with
 * `targetId` the one to fight and `foeCentroid` where its foes stand: the
 * first of `BOT_RULES` with an answer.
 */
function think(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  foes: readonly Participant[],
  allies: readonly Participant[],
  targetId: string | undefined,
  targetFixed: boolean,
  role: BotRole | undefined,
  spikeHold: boolean,
  escort: boolean,
  foeCentroid: Vec2 | undefined,
): BehaviourIntent {
  const self = context.self;
  markHealth(cursor, context.now, healthFraction(self));
  // Built only when a rule weighs a blow at a blocker (#4204).
  let around: Surroundings | undefined;
  const surroundings = (): Surroundings =>
    (around ??= new Map(context.participants.map((body) => [body.id, body])));
  const punished = punishments(self);
  const rule: RuleContext = {
    context,
    self,
    bar: skillsOf(self),
    foes,
    allies,
    targetId,
    targetFixed,
    attackTarget: (attackSkill) =>
      attackTarget(context, foes, targetId, attackSkill, surroundings()),
    nearestFirst: (bodies) =>
      [...bodies].sort(
        (a, b) => distance(a.position, self.position) - distance(b.position, self.position),
      ),
    // Out of range or out of sight, the simulation walks it in (#499).
    // Never a well by a sacrifice it cannot afford (#1730).
    mayUse: (skill: Skill, targetId: string | undefined): boolean => {
      if (
        sacrificesTooMuch(
          skill,
          self.position,
          floorOf(self.layer),
          healthFraction(self),
          context.participants,
        )
      ) {
        return false;
      }
      if (forbidden(self, skill, targetId, punished, context.participants)) {
        return false;
      }
      const check = context.check(skill.id, targetId);
      return check.ok || check.reason === "out-of-range" || check.reason === "no-line-of-sight";
    },
    mayEndUpkeep: cursor.upkeepDropSeconds <= 0,
    cursor,
    role,
    foeCentroid,
    spikeHold,
    escort,
    roleOf,
    foeReach: (foe) => foeReach(cursor.foeReach, foe),
    speedOf: (participant) => context.speedOf(participant.id),
    plan: teamPlan(
      context.seed,
      self.combatant.team,
      context.now,
      context.planOverride(self.combatant.team),
    ),
    use: (skill, targetId) => ({ ...NOTHING, targetId, useSkillId: skill.id }),
  };
  cursor.swapId = undefined;
  for (const each of BOT_RULES) {
    const intent = each.decide(rule);
    if (intent !== undefined) {
      // Its weapon off a blocking team target (#4204): `heldTarget` reads
      // the team target for it, so it comes back once the block ends.
      const attack = rule.bar.find((held) => held.id === intent.useSkillId);
      const weapon =
        intent.useSkillId === undefined
          ? intent.attackTargetId !== undefined
          : attack?.attack !== undefined;
      cursor.swapId =
        weapon && intent.targetId !== targetId && intent.targetId === rule.attackTarget(attack)
          ? intent.targetId
          : undefined;
      // Any other answer, a fight first among them, ends a wait for the team (#2621).
      if (each !== regroup) {
        cursor.regrouping = false;
        cursor.regroupSince = undefined;
      }
      if (intent.endUpkeep !== undefined) {
        cursor.upkeepDropSeconds = UPKEEP_DROP_SECONDS;
      }
      return holdAttack(self, intent, punished);
    }
  }
  return holdAttack(self, NOTHING, punished);
}

/**
 * Under a hex that punishes attacking (#4199), Empathy's: no swing, and
 * the one running ends.
 */
function holdAttack(
  self: Participant,
  intent: BehaviourIntent,
  punished: Punishments,
): BehaviourIntent {
  return punished.attacks
    ? { ...intent, attackTargetId: undefined, stopAttack: self.combatant.attack !== undefined }
    : intent;
}

/**
 * Whether a punishing hex (#4199) bars `skill`: a spell under Backfire,
 * any skill under Spiteful Spirit, an attack skill under Empathy. Never a
 * skill that takes a hex off the bot itself, its way out; nor a heal or
 * protection for an ally below `PUNISH_SAVE_ALLY` while the bot keeps
 * more than `PUNISH_KEEP_SELF` of its health after paying.
 */
function forbidden(
  self: Participant,
  skill: Skill,
  targetId: string | undefined,
  punished: Punishments,
  participants: readonly Participant[],
): boolean {
  const barred =
    punished.skills ||
    (punished.spells && isSpell(skill.type)) ||
    (punished.attacks && skill.type === "attack");
  if (!barred) {
    return false;
  }
  if (
    removedCategories(skill).includes("hex") &&
    (removesFromCaster(skill) || targetId === self.id)
  ) {
    return false;
  }
  const ally = participants.find((each) => each.id === targetId);
  const saves =
    ally?.combatant.team === self.combatant.team &&
    healthFraction(ally) < PUNISH_SAVE_ALLY &&
    botUses(skill).some((use) => use === "healing" || use === "defence");
  if (!saves) {
    return true;
  }
  const maxHealth = raisedMaxHealth(self.combatant);
  return maxHealth <= 0 || (self.combatant.health - punished.cost) / maxHealth <= PUNISH_KEEP_SELF;
}

/**
 * The foe `context.self` hits with `attackSkill`, or a plain swing when
 * `undefined` (#4204): the team's `targetId`, unless that foe blocks at
 * least `BLOCK_SWAP_CHANCE` of the blow (`blocksMe`). Then, as in GW1 PvP,
 * it swings at the `focusPick` of the other foes in spell range that do
 * not, and goes back the think the block ends. Never off a human's call
 * (#4188); with no other foe to hit, at the blocker still. A creature
 * only while no fighter is in range.
 */
function attackTarget(
  context: BehaviourContext,
  foes: readonly Participant[],
  targetId: string | undefined,
  attackSkill: Skill | undefined,
  surroundings: Surroundings,
): string | undefined {
  const self = context.self;
  const target = foes.find((foe) => foe.id === targetId);
  if (
    target === undefined ||
    target.id === context.calledTargetId ||
    !blocksMe(self.combatant, target.combatant, attackSkill, surroundings)
  ) {
    return targetId;
  }
  const near = foes.filter(
    (foe) => distance(foe.position, self.position) <= RANGE_SPELL && unhidden(context)(foe),
  );
  const eligible = fightable([target, ...near]);
  const others = near.filter(
    (foe) =>
      foe.id !== target.id &&
      eligible(foe) &&
      !blocksMe(self.combatant, foe.combatant, attackSkill, surroundings),
  );
  return focusPick(self, others)?.id ?? targetId;
}
/**
 * The foe a bot fights, and whether it is `fixed` (#4147): called, a
 * ghost on the altar or a kill being finished, so not one an area skill
 * leaves for a clump of foes.
 */
interface TeamTarget {
  readonly id: string | undefined;
  readonly fixed: boolean;
}

/**
 * The foe the team called (#1193), while it is alive; else, in King of the
 * Hill, a foe's ghost on an altar the team does not hold (#2600); else,
 * for a frontline bot, a foe diving its healer or casters (#4141,
 * `peelTarget`); else the foe the team's bots already target, while it is below `FINISH_FRACTION`; else
 * the weakest foe in spell range once it is below `FINISH_FRACTION`
 * (#2545), so the team commits to a kill and never drops one for
 * another; else the team's target, if one is alive within `FOCUS_REACH`
 * past spell range (#2573), or anywhere while no foe is in range; else
 * `focusPick` in spell range. With no foe in spell range, one shooting
 * at the bot from further counts as in range (#3150). A creature only while no other foe is in
 * range. While its team's plan or an escort (#3833) places it (#3832,
 * `planPlaced`), the team's target only within `FOCUS_REACH` past spell
 * range, so a holding, flanking or escorting bot is not pulled across the map into its teammates' fight. With shrines to hold or a relic to run, the team's target only
 * in range. With two foe teams, all but the call and the ghost come from
 * the `front` team (#2685); a diver from any. Past the diver, only a foe
 * the team can hurt (#4269, `hurtable`). Past the call, a foe a deck hides
 * from the bot only while none in spell range is in sight (#4834, `unhidden`).
 */
function teamTarget(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  all: readonly Participant[],
  front: number | undefined,
  escorts: boolean,
): TeamTarget {
  const called = all.find((foe) => foe.id === context.calledTargetId);
  if (called !== undefined) {
    return { id: called.id, fixed: true };
  }
  const ghost = foeGhostOnAltar(context, all);
  if (ghost !== undefined) {
    return { id: ghost.id, fixed: true };
  }
  const self = context.self;
  const fronted = front === undefined ? all : all.filter((foe) => foe.combatant.team === front);
  const within = (foe: Participant): boolean =>
    distance(foe.position, self.position) <= RANGE_SPELL;
  // A foe a deck hides is passed over while one in spell range is in
  // sight (#4834); with none, the bot walks in to the hidden one (#3353).
  const visible = unhidden(context);
  const inSight = fronted.some((foe) => within(foe) && visible(foe));
  const seen = inSight ? all.filter(visible) : all;
  const foes = inSight ? fronted.filter(visible) : fronted;
  const near = foes.filter(within);
  // None in spell range: those shooting at it from further are (#3150).
  const reach = (foe: Participant): number => foeReach(cursor.foeReach, foe);
  const inRange = near.length > 0 ? near : foes.filter((foe) => shoots(context, reach, foe, self));
  const diver = peelTarget(context, cursor, seen, inRange);
  if (diver !== undefined) {
    return { id: diver.id, fixed: false };
  }
  const hurt = hurtable(context, inRange);
  const targets = inRange.filter(hurt);
  const teams = heldTarget(context, cursor, foes.filter(hurt), targets);
  const held =
    teams !== undefined &&
    distance(teams.position, self.position) > RANGE_SPELL + FOCUS_REACH &&
    planPlaced(
      context,
      self,
      cursor,
      teamPlan(
        context.seed,
        self.combatant.team,
        context.now,
        context.planOverride(self.combatant.team),
      ),
      all,
      escorts,
    )
      ? undefined
      : teams;
  if (held !== undefined && healthFraction(held) < FINISH_FRACTION) {
    return { id: held.id, fixed: true };
  }
  const dying = weakest(self, targets);
  if (dying !== undefined && healthFraction(dying) < FINISH_FRACTION) {
    return { id: dying.id, fixed: true };
  }
  if (
    held !== undefined &&
    (targets.length === 0 || distance(held.position, self.position) <= RANGE_SPELL + FOCUS_REACH)
  ) {
    return { id: held.id, fixed: false };
  }
  return { id: focusPick(self, targets)?.id, fixed: false };
}

/**
 * Which of `inRange` the team can hurt (#4269): with no strip on a living
 * bot's bar, self included, a foe bearing a defence enchantment
 * (`bearsDefence`) is passed over while another eligible one in range
 * does not bear it. A human teammate's strip is not one the bots plan
 * around; a recharging strip still counts, as `stripFirst` waits for it.
 */
function hurtable(
  context: BehaviourContext,
  inRange: readonly Participant[],
): (foe: Participant) => boolean {
  const canStrip = livingMembers(context).some(
    (mate) => context.isBot(mate.id) && skillsOf(mate).some(stripsEnchantment),
  );
  const eligible = fightable(inRange);
  const open = !canStrip && inRange.some((foe) => eligible(foe) && !bearsDefence(foe));
  return (foe) => !open || !bearsDefence(foe);
}

/**
 * For a frontline bot, the foe of any team diving its team's healer or
 * casters (#4141, `diverOn`) within `FOCUS_REACH` past spell range: in
 * GW1 PvP the frontline turns on whoever dives its backline. Not while
 * the bot spikes, nor while its own target is below `FINISH_FRACTION`:
 * it finishes the kill first. A creature only while no fighter is in range.
 */
function peelTarget(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  foes: readonly Participant[],
  inRange: readonly Participant[],
): Participant | undefined {
  const self = context.self;
  if (roleOf(self) !== "frontline" || cursor.spikeTargetId !== undefined) {
    return undefined;
  }
  const own = foes.find((foe) => foe.id === self.targetId);
  if (own !== undefined && healthFraction(own) < FINISH_FRACTION) {
    return undefined;
  }
  const diver = diverOn(livingMembers(context), foes.filter(fightable(inRange)));
  return diver !== undefined && distance(diver.position, self.position) <= RANGE_SPELL + FOCUS_REACH
    ? diver
    : undefined;
}

/**
 * Of `foes`, the Ghostly Hero within spell range of the bot that stands on
 * an altar its team does not hold (#2600), nearest first, then simulation
 * order: two ghosts on the altar contest it for good, and one holding it
 * keeps ours from claiming, so it dies first, creature or not.
 */
function foeGhostOnAltar(
  context: BehaviourContext,
  foes: readonly Participant[],
): Participant | undefined {
  const { altar, altarLayer, altarHolder } = context.objectives;
  const self = context.self;
  if (altar === undefined || altarHolder === self.combatant.team) {
    return undefined;
  }
  let nearest: Participant | undefined;
  let nearestDistance = RANGE_SPELL;
  for (const foe of foes) {
    const away = distance(foe.position, self.position);
    if (
      isGhostId(foe.id) &&
      onHill(altar, altarLayer, foe) &&
      (away < nearestDistance || (nearest === undefined && away === nearestDistance))
    ) {
      nearest = foe;
      nearestDistance = away;
    }
  }
  return nearest;
}

/**
 * The first living foe a bot of `context.self`'s team targets, if it may
 * be fought. Its own, while its weapon went off a blocker (`swapId`), is
 * the team target it last chose (`focusId`, #4204), so it comes back once
 * the block ends.
 */
function heldTarget(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  foes: readonly Participant[],
  inRange: readonly Participant[],
): Participant | undefined {
  const self = context.self;
  const eligible = fightable(inRange);
  // With shrines to hold (#2580) or a relic to run (#2581), a bot leaves
  // them for a foe in its own reach, never for one a teammate fights
  // across the map.
  const objectives =
    context.objectives.capturePoints.length > 0 ||
    context.objectives.altar !== undefined ||
    context.objectives.relics.length > 0;
  for (const ally of context.participants) {
    if (
      ally.combatant.team !== self.combatant.team ||
      ally.combatant.dead ||
      !context.isBot(ally.id)
    ) {
      continue;
    }
    const id =
      ally.id === self.id && cursor.swapId !== undefined && ally.targetId === cursor.swapId
        ? cursor.focusId
        : ally.targetId;
    const held = foes.find((foe) => foe.id === id);
    if (held !== undefined && eligible(held) && (!objectives || inRange.includes(held))) {
      return held;
    }
  }
  return undefined;
}

/** Whether no deck hides a foe from `context.self` (ADR-0051, #4834): one the bot can neither shoot nor cast at. */
function unhidden(context: BehaviourContext): (foe: Participant) => boolean {
  const self = context.self;
  return (foe) => !context.deckHides(self.position, foe.position, self.layer, foe.layer);
}

/** Of `foes`, a creature only while none of them is a fighter. */
function fightable(foes: readonly Participant[]): (foe: Participant) => boolean {
  const fighters = foes.some((foe) => foe.creature === undefined);
  return (foe) => !fighters || foe.creature === undefined;
}

/**
 * Of `foes`, the one with the lowest health fraction, ties to the nearer
 * to `self`, then simulation order; a creature only while none is a fighter.
 */
function weakest(self: Participant, foes: readonly Participant[]): Participant | undefined {
  return lowest(self, foes, healthFraction);
}

/**
 * As `weakest`, but a healer counts `HEALER_PRIORITY` more hurt than
 * it is (#2573): in GW1 PvP the healer is the first spike target.
 */
function focusPick(self: Participant, foes: readonly Participant[]): Participant | undefined {
  return lowest(
    self,
    foes,
    (foe) => healthFraction(foe) - (roleOf(foe) === "healer" ? HEALER_PRIORITY : 0),
  );
}

/** Of `foes`, the lowest `score`, ties to the nearer to `self`, then simulation order. */
function lowest(
  self: Participant,
  foes: readonly Participant[],
  score: (foe: Participant) => number,
): Participant | undefined {
  const eligible = fightable(foes);
  let best: Participant | undefined;
  let bestScore = 0;
  for (const foe of foes) {
    if (!eligible(foe)) {
      continue;
    }
    const foeScore = score(foe);
    if (
      best === undefined ||
      foeScore < bestScore ||
      (foeScore === bestScore &&
        distance(foe.position, self.position) < distance(best.position, self.position))
    ) {
      best = foe;
      bestScore = foeScore;
    }
  }
  return best;
}
