import { SPAWN_BUBBLE_RADIUS } from "../../../distances.js";
import { distance, type Vec2 } from "../../../vec2.js";
import type { BehaviourContext, BehaviourCursor, BehaviourIntent } from "../../behaviour.js";
import type { Participant } from "../../simulation.js";
import { botRoll, NOTHING } from "./shared.js";

/** How far from a teammate's spawn a bot wanders before the start (#3910), as a share of the bubble's margin. */
export const WANDER_REACH_FRACTION = 0.5;

/** The shortest and longest wait between two wanders (#3910). */
export const WANDER_MIN_SECONDS = 3;
export const WANDER_MAX_SECONDS = 6;

/**
 * How near and how far from its leader an idle follower strolls (#4589):
 * outside touch range (`RANGE_MELEE`), so an ally walking up to the
 * leader can touch it, and inside heel (`AREA_IN_THE_AREA`).
 */
export const FOLLOWER_WANDER_MIN_UNITS = 50;
export const FOLLOWER_WANDER_MAX_UNITS = 100;

/** The shortest and longest wait between two of a follower's strolls (#4589). */
export const FOLLOWER_WANDER_MIN_SECONDS = 2;
export const FOLLOWER_WANDER_MAX_SECONDS = 5;

/** How long out of combat a follower and its leader are before it strolls (#4589). */
export const FOLLOWER_CALM_SECONDS = 3;

/** Within this of where it wandered to, a bot is there. */
const WANDER_ARRIVE_UNITS = 1;

/**
 * One wander: once `cursor.wanderSeconds` has run out, a wait in
 * `[minSeconds, maxSeconds)` and a point from `pick`, each a `botRoll` of
 * the match's seed, the body's id and the wander's count, so a replay
 * wanders the same; then the walk there. A point `pick` gives no
 * `undefined` for is walked to; with none it stands until the next.
 */
function wander(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  minSeconds: number,
  maxSeconds: number,
  pick: (roll: (key: string) => number) => Vec2 | undefined,
): BehaviourIntent {
  const self = context.self;
  if (cursor.wanderSeconds <= 0) {
    const count = cursor.wanders;
    cursor.wanders += 1;
    const roll = (key: string): number => botRoll(context.seed, count, `${self.id}:${key}`);
    cursor.wanderSeconds = minSeconds + (maxSeconds - minSeconds) * roll("wait");
    cursor.wanderTo = pick(roll);
  }
  const to = cursor.wanderTo;
  if (to === undefined || distance(to, self.position) <= WANDER_ARRIVE_UNITS) {
    cursor.wanderTo = undefined;
    return NOTHING;
  }
  return { ...NOTHING, moveTo: to };
}

/** A point in the disc of `radius` round `around`: the square root spreads them evenly. */
function inDisc(around: Vec2, radius: number, roll: (key: string) => number): Vec2 {
  const angle = 2 * Math.PI * roll("angle");
  const reach = radius * Math.sqrt(roll("reach"));
  return { x: around.x + reach * Math.cos(angle), y: around.y + reach * Math.sin(angle) };
}

/**
 * A point in the ring from `inner` to `outer` round `around`, at most a
 * quarter turn either way from `from`'s bearing, so a stroll goes round
 * rather than through the middle; the square root spreads them evenly.
 */
function inRing(
  around: Vec2,
  from: Vec2,
  inner: number,
  outer: number,
  roll: (key: string) => number,
): Vec2 {
  const angle = Math.atan2(from.y - around.y, from.x - around.x) + Math.PI * (roll("angle") - 0.5);
  const reach = Math.sqrt(inner * inner + (outer * outer - inner * inner) * roll("reach"));
  return { x: around.x + reach * Math.cos(angle), y: around.y + reach * Math.sin(angle) };
}

/**
 * Walk about the team's bubble (#3910, #3930), as a player waiting for
 * the start does: every `WANDER_MIN_SECONDS` to `WANDER_MAX_SECONDS`, to
 * a point within `WANDER_REACH_FRACTION` of the bubble's margin round a
 * teammate's spawn, its own among them: inside the bubble, never at its
 * edge. A point it cannot walk straight to is skipped until the next.
 * Its caller counts `cursor.wanderSeconds` down every tick.
 */
export function idleWander(context: BehaviourContext, cursor: BehaviourCursor): BehaviourIntent {
  const self = context.self;
  return wander(context, cursor, WANDER_MIN_SECONDS, WANDER_MAX_SECONDS, (roll) => {
    const spawns = context.participants
      .filter(
        (other) => other.creature === undefined && other.combatant.team === self.combatant.team,
      )
      .map((other) => other.spawn);
    const around =
      spawns[Math.min(spawns.length - 1, Math.floor(spawns.length * roll("spawn")))] ?? self.spawn;
    const point = inDisc(around, WANDER_REACH_FRACTION * SPAWN_BUBBLE_RADIUS, roll);
    return context.walkable(point) ? point : undefined;
  });
}

/**
 * An idle follower mills about its leader (#4589), as GW1's minions and
 * pets do round their master: every `FOLLOWER_WANDER_MIN_SECONDS` to
 * `FOLLOWER_WANDER_MAX_SECONDS`, to a point `FOLLOWER_WANDER_MIN_UNITS`
 * to `FOLLOWER_WANDER_MAX_UNITS` from the leader, round from where it
 * stands, that it can walk straight to.
 * Only while both stand on one layer, the leader stands still and
 * neither attacks nor walks to interact with anything, and
 * neither has been in combat for `FOLLOWER_CALM_SECONDS`; otherwise
 * `undefined`, and the stroll under way is dropped. Its caller counts
 * `cursor.wanderSeconds` down every tick.
 */
export function followerWander(
  context: BehaviourContext,
  cursor: BehaviourCursor,
  leader: Participant,
): BehaviourIntent | undefined {
  const self = context.self;
  const heading = context.headingOf(leader.id);
  if (
    leader.combatant.dead ||
    leader.combatant.attack !== undefined ||
    leader.interact !== undefined ||
    leader.layer !== self.layer ||
    heading.x !== 0 ||
    heading.y !== 0 ||
    self.outOfCombatSeconds < FOLLOWER_CALM_SECONDS ||
    leader.outOfCombatSeconds < FOLLOWER_CALM_SECONDS
  ) {
    cursor.wanderTo = undefined;
    return undefined;
  }
  return wander(
    context,
    cursor,
    FOLLOWER_WANDER_MIN_SECONDS,
    FOLLOWER_WANDER_MAX_SECONDS,
    (roll) => {
      const point = inRing(
        leader.position,
        self.position,
        FOLLOWER_WANDER_MIN_UNITS,
        FOLLOWER_WANDER_MAX_UNITS,
        roll,
      );
      return context.walkable(point) ? point : undefined;
    },
  );
}
