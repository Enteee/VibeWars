import { distanceWithinRange, pointInBoundedPolygon, type BoundedPolygon } from "../geometry.js";
import { SHALLOW_WATER_PACE } from "../movement.js";
import {
  isStandable,
  nearestStandable,
  walkIsClear,
  type Avoid,
  type LayeredPathFinder,
  type NavGraph,
  type RouteWaypoint,
} from "../pathing.js";
import type { Ruleset } from "../ruleset.js";
import { clampMoveSpeed, statusMoveSpeed } from "../skills/tick.js";
import { add, distance, dot, normalize, scale, sub, vec2, type Vec2 } from "../vec2.js";
import { botRoll } from "./bot/rules/shared.js";
import { BUNDLE_CARRIER_SPEED } from "./carried.js";
import { faceToward } from "./facing.js";
import type { FloorTransition } from "./layer-rules.js";
import type { MatchLayers, Participant, ParticipantRecord } from "./simulation.js";
import { steerAround } from "./steering.js";

/** How far short of its interval a swing or a flight may be and still land; see `#advanceAttack`. */
export const SWING_EPSILON = 1e-9;

const NO_DROP_OFFS: MatchLayers["dropOffs"] = [];
/** How far past a drop-off a body may stand and still step off it: one held at the edge is on it. */
const DROP_OFF_HAIR = 1e-6;

/** How near a route's waypoint at a ramp's foot counts as there, in units. */
const RAMP_FOOT_REACHED_UNITS = 8;

/**
 * An approach step that covers less than this share of the distance it was
 * asked to walk made no progress (#277): boxed in by bodies, or pressed
 * into a wall. A tenth leaves room for a slide round a body or along a
 * wall, which is slower than a straight walk but still progress.
 */
const STALL_FRACTION = 0.1;

/**
 * A follow held up by a body (#3702): how long it has been, and what it
 * does about it. Stage 1 sidesteps the body, stage 2 plans round it, and
 * stage 3 gave the goal up.
 */
export interface Jam {
  /** The goal it was held up on the way to. */
  readonly goal: Vec2;
  /** When the window of headway being measured began, and how far its way to `goal` was then. */
  since: number;
  left: number;
  stage: 0 | 1 | 2 | 3;
  /** When it first did something about it. */
  actedAt: number;
  /** Where it walks first, in turn, beside the body or back from it, until `detourUntil`. */
  detour: Vec2[];
  detourUntil: number;
  /** Whether `detour` backs off a narrow way, to wait there (#3702). */
  yielding: boolean;
  /** The side of the clump `detour` passes, 1 right of its way, -1 left (#4592); `undefined` for none. */
  side: 1 | -1 | undefined;
  /** Whether it already turned to the clump's other side (#4592): it does so once. */
  turned: boolean;
  /** Until when it stands, yielding. */
  holdUntil: number;
}

/**
 * What the ground at `x`, `y` on `layer` makes of a body's speed (#5795):
 * the map's ramps and pools never change, so where it stands decides it.
 */
export interface PaceMemo {
  readonly x: number;
  readonly y: number;
  readonly layer: number;
  /** The ramp's, stairs' or ladder's. */
  readonly pace: number;
  /** The shallow water's; apart from `pace`, as the speed multiplies them in turn. */
  readonly waterPace: number;
}

/** How long a follower makes no headway against a body before it is jammed (#3702). */
export const JAM_SECONDS = 0.6;

/** How long a sidestep round a body is kept before it is given up (#3702), so it never flip-flops. */
const DETOUR_SECONDS = 1.5;

/** How long a re-plan keeps clear of the body that jammed it (#3702). */
export const AVOID_SECONDS = 2;

/** How long after its first sidestep a still-jammed follower gives up its goal (#3702). */
export const JAM_GIVE_UP = 3;

/** How long a given-up goal stays given up (#3702). */
export const JAMMED_GOAL_SECONDS = 5;

/** How long a follower that backs out of a narrow way waits for the other (#3702). */
const YIELD_SECONDS = 1;

/** The most bodies a jam counts in the clump it walks round (#4592). */
const CLUMP_BODIES = 12;

/** How long a walker that asked a clump to make way waits for it, without pushing (#4592). */
const MAKE_WAY_WAIT_SECONDS = 0.5;

/** How long a body asked to make way keeps at it before its own behaviour takes it back (#4592). */
const MAKE_WAY_SECONDS = 2;

/** How far, in its radii, a follower backs out of a narrow way looking for room to stand aside (#3702). */
const YIELD_BACK_RADII = 12;

/** A body this far past touching, its centre within 60° of the way on, blocks a follower (#3702). */
const BLOCK_REACH_UNITS = 4;
const BLOCK_AHEAD_COS = Math.cos(Math.PI / 3);

/** A walk this close to its goal has arrived (#310). */
export const ARRIVE_UNITS = 1;

/** Replan once the goal is this far from the one the route was planned to (#1157): a body width. */
export const REPLAN_GOAL_UNITS = 28;

/** How a step toward a waypoint went; see `#stepToward`. */
type PathStep = "moved" | "stalled" | "held";

/** How far a body walks from `from` along `path`'s waypoints. */
function pathLength(from: Vec2, path: readonly Vec2[]): number {
  let total = 0;
  let at = from;
  for (const next of path) {
    total += distance(at, next);
    at = next;
  }
  return total;
}

/** How far a body walks along `route` from `from`: a teleport's jump (#3030) costs nothing. */
export function walkLength(from: Vec2, route: readonly RouteWaypoint[]): number {
  let total = 0;
  let at: RouteWaypoint | undefined;
  for (const next of route) {
    total += at?.teleport === true ? 0 : distance(at ?? from, next);
    at = next;
  }
  return total;
}

/** What the planner reads of the match, and the few things it asks of it. */
export interface WalkHost {
  readonly ruleset: Ruleset;
  readonly participants: ReadonlyMap<string, ParticipantRecord>;
  readonly layers: MatchLayers | undefined;
  readonly transitionBoxes: readonly {
    readonly transition: FloorTransition;
    readonly area: BoundedPolygon;
  }[];
  readonly shallowWaterBoxes: readonly (readonly BoundedPolygon[])[];
  readonly seed: number;
  /** Read live: changes every tick. */
  readonly elapsedSeconds: number;
  /** Read live: `#refreshWalls` swaps both when a gate moves (#2691). */
  readonly graphs: readonly NavGraph[];
  readonly paths: LayeredPathFinder;
  radiusOf(participant: Participant): number;
  walksThrough(mover: ParticipantRecord, other: ParticipantRecord): boolean;
  waitsForLift(record: ParticipantRecord): boolean;
  isOnLayer(point: Vec2, layer: number): boolean;
  clearTo(
    record: ParticipantRecord,
    target: Pick<ParticipantRecord, "position" | "layer" | "floors">,
    melee: boolean,
  ): boolean;
  carriesFlagOrRelic(id: string): boolean;
  advanceMovement(record: ParticipantRecord, direction: Vec2, dt: number): void;
}

/**
 * How bodies get where they are going: the routes of an approach, a walk
 * and a follow, and what a jammed one does about the bodies in its way.
 * It keeps nothing between steps: a body's plan is on its record.
 */
export class WalkPlanner {
  readonly #host: WalkHost;
  /** The living bodies a path step steers round, refilled for each one rather than allocated (#277). */
  readonly #bodies: Vec2[] = [];

  public constructor(host: WalkHost) {
    this.#host = host;
  }

  /**
   * Whether a body holds up `record`'s follow to `goal`, its next
   * waypoint `next`, and what it does about it (#3702). Every
   * `JAM_SECONDS` its headway is measured: under `STALL_FRACTION` of
   * what its speed allows, with a body it cannot walk through just ahead,
   * it is jammed, and each such window takes it a stage on. Any other
   * window ends the jam. A body that moves off in time is never acted on.
   */
  #watchJam(
    record: ParticipantRecord,
    goal: Vec2,
    next: Vec2,
    left: number,
    passing: string | undefined,
  ): void {
    const now = this.#host.elapsedSeconds;
    const jam = (record.jam ??= {
      goal,
      since: now,
      left,
      stage: 0,
      actedAt: now,
      detour: [],
      detourUntil: now,
      yielding: false,
      side: undefined,
      turned: false,
      holdUntil: now,
    });
    const seconds = now - jam.since;
    if (seconds < JAM_SECONDS) {
      return;
    }
    const allowed =
      this.#host.ruleset.movement.maxSpeedUnitsPerSecond * this.speedOf(record) * seconds;
    const headway = jam.left - left >= STALL_FRACTION * allowed;
    jam.since = now;
    jam.left = left;
    if (headway) {
      record.jam = undefined;
      return;
    }
    // Held up by a wall, or shuffling beside a body: not jammed, nor free of it yet.
    const blocker = this.#blockerAhead(record, next, passing);
    if (blocker === undefined) {
      return;
    }
    const radii = this.#host.radiusOf(record) + this.#host.radiusOf(blocker);
    const clump = this.#clumpOf(record, blocker, passing);
    const way = normalize(sub(next, record.position));
    // A side taken is kept until the clump is passed or the detour runs
    // out; with no headway after it, the other side is tried, once.
    if (jam.stage === 1 && jam.side !== undefined && !jam.turned) {
      jam.turned = true;
      const side = jam.side === 1 ? -1 : 1;
      const round = this.#roundClump(record, clump, way, side);
      if (round !== undefined) {
        this.#detourRound(record, jam, side, round);
        return;
      }
    }
    if (jam.stage === 0) {
      jam.actedAt = now;
      const nearer = this.#nearerSide(record, clump, way);
      for (const side of [nearer, nearer === 1 ? -1 : 1] as const) {
        const round = this.#roundClump(record, clump, way, side);
        if (round !== undefined) {
          jam.stage = 1;
          this.#detourRound(record, jam, side, round);
          return;
        }
      }
      // No room either side. Two followers face to face in a narrow way: one
      // yields. A follower always has a jam, so this asks only that both follow.
      if (blocker.jam !== undefined && this.#yields(record, blocker)) {
        jam.stage = 1;
        jam.detour = this.#standAside(record, way, radii);
        jam.detourUntil = now + 2 * DETOUR_SECONDS;
        jam.yielding = true;
        if (jam.detour.length === 0) {
          jam.holdUntil = now + YIELD_SECONDS;
        }
        return;
      }
      // Nor by yielding: whoever in the clump stands idle is asked to step
      // aside, and it waits for them rather than pushing.
      if (this.#askMakeWay(record, clump, way)) {
        jam.stage = 1;
        jam.holdUntil = now + MAKE_WAY_WAIT_SECONDS;
        return;
      }
    }
    if (jam.stage <= 1) {
      // Plan round the clump: it costs, but a way past it still goes.
      jam.stage = 2;
      record.avoid = {
        bodies: clump.map((body) => ({
          at: body.position,
          layer: body.layer,
          radius: this.#host.radiusOf(record) + this.#host.radiusOf(body),
        })),
        until: now + AVOID_SECONDS,
      };
      record.route = undefined;
      return;
    }
    if (jam.stage === 2 && now - jam.actedAt >= JAM_GIVE_UP) {
      jam.stage = 3;
      record.jammedGoal = {
        at: jam.goal,
        layer: record.followGoal?.layer ?? record.layer,
        until: now + JAMMED_GOAL_SECONDS,
      };
    }
  }

  /** The nearest body `record` cannot walk through just ahead of it, on its way `next` (#3702). */
  #blockerAhead(
    record: ParticipantRecord,
    next: Vec2,
    passing: string | undefined,
  ): ParticipantRecord | undefined {
    const way = normalize(sub(next, record.position));
    const radius = this.#host.radiusOf(record);
    let nearest: ParticipantRecord | undefined;
    let nearestGap = Number.POSITIVE_INFINITY;
    for (const [otherId, other] of this.#host.participants) {
      if (
        otherId === record.id ||
        otherId === passing ||
        other.layer !== record.layer ||
        other.combatant.dead ||
        this.#host.walksThrough(record, other)
      ) {
        continue;
      }
      const to = sub(other.position, record.position);
      const gap = distance(other.position, record.position);
      if (
        gap <= radius + this.#host.radiusOf(other) + BLOCK_REACH_UNITS &&
        gap < nearestGap &&
        (gap === 0 || dot(to, way) >= BLOCK_AHEAD_COS * gap)
      ) {
        nearest = other;
        nearestGap = gap;
      }
    }
    return nearest;
  }

  /**
   * The clump `blocker` is part of, for `record` (#4592): every body it
   * cannot walk through on its layer, but `passing`, chained to
   * `blocker` by gaps narrower than `record` is wide, nearest first,
   * then by id; at most `CLUMP_BODIES`, `blocker` first.
   */
  #clumpOf(
    record: ParticipantRecord,
    blocker: ParticipantRecord,
    passing: string | undefined,
  ): ParticipantRecord[] {
    const wide = 2 * this.#host.radiusOf(record);
    const others = [...this.#host.participants.values()]
      .filter(
        (other) =>
          other !== record &&
          other !== blocker &&
          other.id !== passing &&
          other.layer === record.layer &&
          !other.combatant.dead &&
          !this.#host.walksThrough(record, other),
      )
      .map((other) => ({ other, away: distance(other.position, record.position) }))
      .sort((a, b) => a.away - b.away || (a.other.id < b.other.id ? -1 : 1))
      .map(({ other }) => other);
    const clump = [blocker];
    for (let index = 0; index < clump.length && clump.length < CLUMP_BODIES; index += 1) {
      const at = clump[index];
      if (at === undefined) {
        break;
      }
      for (const other of others) {
        if (clump.length >= CLUMP_BODIES) {
          break;
        }
        const gap =
          distance(other.position, at.position) -
          this.#host.radiusOf(other) -
          this.#host.radiusOf(at);
        if (gap < wide && !clump.includes(other)) {
          clump.push(other);
        }
      }
    }
    return clump;
  }

  /**
   * How far right of `record`'s way `way` (`side` 1), or left (-1), its
   * centre goes to pass `clump` one radius clear (#4592), and how far
   * along the way its centre is clear of the clump's near and far ends.
   * Behind it, the near end is less than 0.
   */
  #clumpReach(
    record: ParticipantRecord,
    clump: readonly ParticipantRecord[],
    way: Vec2,
    side: 1 | -1,
  ): { readonly out: number; readonly near: number; readonly far: number } {
    // Right of travel, y growing downward.
    const right = vec2(-way.y, way.x);
    const radius = this.#host.radiusOf(record);
    let edge = 0;
    let near = Number.POSITIVE_INFINITY;
    let far = Number.NEGATIVE_INFINITY;
    for (const body of clump) {
      const offset = sub(body.position, record.position);
      const reach = this.#host.radiusOf(body);
      edge = Math.max(edge, side * dot(offset, right) + reach);
      near = Math.min(near, dot(offset, way) - reach);
      far = Math.max(far, dot(offset, way) + reach);
    }
    return { out: edge + 2 * radius, near: near - radius, far: far + radius };
  }

  /** The side of `clump` nearer `record`'s way `way` (#4592): the right on a tie, as `steerAround` passes. */
  #nearerSide(record: ParticipantRecord, clump: readonly ParticipantRecord[], way: Vec2): 1 | -1 {
    return this.#clumpReach(record, clump, way, -1).out <
      this.#clumpReach(record, clump, way, 1).out
      ? -1
      : 1;
  }

  /**
   * The way round `clump` on `side` of `record`'s way `way` (#4592):
   * abeam of its near end and then past its far one, on the tangent one
   * walker radius clear of it; back out first when it stands in the
   * clump's pocket, level with its near end. `undefined` when a wall or
   * the ground's edge is in the way.
   */
  #roundClump(
    record: ParticipantRecord,
    clump: readonly ParticipantRecord[],
    way: Vec2,
    side: 1 | -1,
  ): Vec2[] | undefined {
    const { out, near, far } = this.#clumpReach(record, clump, way, side);
    const across = scale(vec2(-way.y, way.x), side * out);
    const back = add(record.position, scale(way, Math.min(0, near)));
    const round = [
      ...(near < 0 ? [back] : []),
      add(back, across),
      add(add(record.position, across), scale(way, far)),
    ];
    const graph = this.graphOn(record.layer);
    return round.every(
      (point, index) =>
        isStandable(graph, point) && walkIsClear(graph, round[index - 1] ?? record.position, point),
    )
      ? round
      : undefined;
  }

  /** `jam` walks `round` on `side` (#4592): given the time to walk it, and a sidestep's more. */
  #detourRound(record: ParticipantRecord, jam: Jam, side: 1 | -1, round: Vec2[]): void {
    const speed = this.#host.ruleset.movement.maxSpeedUnitsPerSecond * this.speedOf(record);
    jam.side = side;
    jam.detour = round;
    jam.detourUntil =
      this.#host.elapsedSeconds +
      round.reduce(
        (sum, point, index) => sum + distance(round[index - 1] ?? record.position, point),
        0,
      ) /
        speed +
      DETOUR_SECONDS;
  }

  /**
   * Asks every idle ally in `clump` standing on `record`'s way `way`,
   * ahead of it and within a body's breadth of its line, to step off it
   * (#4592), as `#standAside` finds room, on along the way. The rest of
   * the clump stays put. Whether any was asked: a foe, a busy body, a
   * player's, or one off the line, never is.
   */
  #askMakeWay(record: ParticipantRecord, clump: readonly ParticipantRecord[], way: Vec2): boolean {
    const right = vec2(-way.y, way.x);
    let asked = false;
    for (const body of clump) {
      const radii = this.#host.radiusOf(record) + this.#host.radiusOf(body);
      const offset = sub(body.position, record.position);
      if (
        !this.#idle(body) ||
        body.combatant.team !== record.combatant.team ||
        dot(offset, way) <= 0 ||
        Math.abs(dot(offset, right)) >= radii
      ) {
        continue;
      }
      const aside = this.#standAside(body, scale(way, -1), radii);
      if (aside.length > 0) {
        body.makeWay = { aside, until: this.#host.elapsedSeconds + MAKE_WAY_SECONDS };
        asked = true;
      }
    }
    return asked;
  }

  /**
   * Whether `record` may be asked to make way (#4592): a bot or a
   * creature, never a player, standing with no goal of its own, not
   * attacking and not casting.
   */
  #idle(record: ParticipantRecord): boolean {
    const { combatant } = record;
    return (
      record.behaviour !== undefined &&
      record.followGoal === undefined &&
      record.walkGoal === undefined &&
      record.inputDirection.x === 0 &&
      record.inputDirection.y === 0 &&
      combatant.attack === undefined &&
      !combatant.cast.isCasting &&
      !combatant.cast.inAftercast
    );
  }

  /**
   * A body asked to make way steps aside (#4592), but only while it
   * stands idle: anything of its own to do ends the request. Whether it
   * stepped.
   */
  public advanceMakeWay(record: ParticipantRecord, dt: number): boolean {
    const request = record.makeWay;
    if (request === undefined) {
      return false;
    }
    const at = request.aside[0];
    if (at !== undefined && distance(record.position, at) <= this.#host.radiusOf(record) / 2) {
      request.aside.shift();
    }
    const on = request.aside[0];
    if (on === undefined || this.#host.elapsedSeconds >= request.until || !this.#idle(record)) {
      record.makeWay = undefined;
      return false;
    }
    this.#stepToward(record, on, undefined, true, dt);
    return true;
  }

  /**
   * Where `record`, backing out of a narrow way it walks `way` along, can
   * stand aside for a body coming through (#3702): back along it a radius
   * at a time, up to `YIELD_BACK_RADII`, to the first spot with room for
   * `radii` beside its line, the right first. The way back, then that
   * spot; with no such spot, as far back as it can stand.
   */
  #standAside(record: ParticipantRecord, way: Vec2, radii: number): Vec2[] {
    const graph = this.graphOn(record.layer);
    const radius = this.#host.radiusOf(record);
    const right = vec2(-way.y, way.x);
    let last: Vec2 | undefined;
    for (let back = 1; back <= YIELD_BACK_RADII; back += 1) {
      const behind = nearestStandable(graph, add(record.position, scale(way, -back * radius)));
      if (!isStandable(graph, behind)) {
        continue;
      }
      for (const side of [1, -1]) {
        const aside = add(behind, scale(right, side * radii));
        if (isStandable(graph, aside) && walkIsClear(graph, behind, aside)) {
          return [behind, aside];
        }
      }
      last = behind;
    }
    return last === undefined ? [] : [last];
  }

  /**
   * Whether `record` is the one of it and `other` that backs out of a
   * narrow way (#3702): the lower of two rolls on a hash of the pair, so
   * neither team nor id order decides.
   */
  #yields(record: ParticipantRecord, other: ParticipantRecord): boolean {
    const pair = record.id < other.id ? `${record.id}:${other.id}` : `${other.id}:${record.id}`;
    const mine = botRoll(this.#host.seed, 0, `yield:${pair}:${record.id}`);
    const theirs = botRoll(this.#host.seed, 0, `yield:${pair}:${other.id}`);
    return mine < theirs;
  }

  /**
   * The way from `record` to `goal` round walls, as `find` gives it,
   * but planned again only when it must (#1157): with no route yet, once
   * `goal` is `REPLAN_GOAL_UNITS` from the goal it was planned to, or
   * when the body no longer sees its next waypoint, shoved round a
   * corner. Otherwise the route is kept: waypoints the body already sees
   * past are dropped, and the last becomes `goal` if the way to it is
   * still clear. A gate moving drops every route (#2691), so otherwise
   * only the goal or the body can make one stale. No way there is not kept: the next tick asks again.
   */
  #route(
    record: ParticipantRecord,
    goal: Vec2,
    layer: number,
    avoid?: readonly Avoid[],
  ): readonly RouteWaypoint[] | undefined {
    const route = record.route;
    if (route?.layer === layer && distance(goal, route.goal) <= REPLAN_GOAL_UNITS) {
      const { waypoints } = route;
      const graph = this.graphOn(record.layer);
      const next = waypoints[0];
      if (
        next !== undefined &&
        (next.dropOff === true || walkIsClear(graph, record.position, next))
      ) {
        // A waypoint on another layer stays, however clear the line past it,
        // and so does the one before it, the way onto a ramp, until the body is at it.
        // A teleport's entry stays until the teleport takes the body (#3030);
        // a drop-off's top is left for its landing, off the edge (#3069).
        for (
          let after = waypoints[1];
          after !== undefined &&
          (after.layer === record.layer ||
            distance(record.position, waypoints[0] ?? after) <= RAMP_FOOT_REACHED_UNITS) &&
          waypoints[0]?.layer === record.layer &&
          waypoints[0].teleport !== true &&
          (after.dropOff === true || walkIsClear(graph, record.position, after));
          after = waypoints[1]
        ) {
          waypoints.shift();
        }
        const before = waypoints.at(-2) ?? record.position;
        if (walkIsClear(this.graphOn(layer), before, goal)) {
          const last = waypoints.at(-1);
          if (last?.x !== goal.x || last.y !== goal.y) {
            waypoints[waypoints.length - 1] = { x: goal.x, y: goal.y, layer };
          }
          return waypoints;
        }
      }
    }
    const waypoints = this.#host.paths.find(
      record.position,
      record.layer,
      goal,
      layer,
      avoid === undefined ? undefined : { avoid },
    );
    record.route = waypoints === undefined ? undefined : { goal, layer, waypoints };
    return waypoints;
  }

  /** The graph of paths on `layer`; a body's layer is one the map has. */
  public graphOn(layer: number): NavGraph {
    const graph = this.#host.graphs[layer];
    if (graph === undefined) {
      throw new Error(`no layer ${String(layer)}`);
    }
    return graph;
  }

  /** The layer a behaviour's walk goes to: its leader's, or the one it is on. */
  public leaderLayer(record: ParticipantRecord): number {
    const ownerId = record.creature?.leaderId ?? record.creature?.ownerId;
    return (
      (ownerId === undefined ? undefined : this.#host.participants.get(ownerId)?.layer) ??
      record.layer
    );
  }

  /** A chase's goal: where `target` stands, or the nearest spot to it a deck has room for. */
  #chaseGoal(position: Vec2, layer: number): Vec2 {
    const graph = this.graphOn(layer);
    return graph.walkable.length === 0 ? position : nearestStandable(graph, position);
  }

  /**
   * One tick of an approach (ADR-0026): walk until `target` is within
   * `reach` and in sight, round walls (#211), then face it. The only
   * movement the simulation chooses, and never on top of the player's
   * own. Its route follows a target that moves, and a shove, as
   * `#route` keeps it (#1157).
   *
   * `progress` counts how long it has got nowhere; at
   * `unreachableAfterSeconds` (#218) the approach gives up, and the
   * caller ends what it was walking for.
   */
  public approach(
    record: ParticipantRecord,
    target: {
      readonly id: string | undefined;
      readonly position: Vec2;
      readonly layer: number;
      readonly floors: number;
    },
    reach: number,
    melee: boolean,
    progress: { unreachableSeconds: number },
    dt: number,
  ): "arrived" | "walking" | "unreachable" {
    if (
      distanceWithinRange(record.position, target.position, reach) &&
      this.#host.clearTo(record, target, melee)
    ) {
      faceToward(record, target.position);
      record.route = undefined;
      return "arrived";
    }
    const goal = this.#chaseGoal(target.position, target.layer);
    // As near the target as the spot nearest it the graph has room for, or
    // within a step of that, and still short of it: the target stands by a
    // wall where the graph says no body fits, but one does. Walking on to
    // that spot, it would step past it and back every tick, or off the
    // graph and back, and never arrive (#3707); so it walks on at the
    // target, which a wall stops if one is in the way.
    const walkOn =
      target.layer === record.layer &&
      distance(record.position, target.position) <=
        distance(goal, target.position) + this.stepUnits(record, dt);
    // Walking on, it may stand off the graph, where `#route` would plan
    // afresh every tick; the one-leg route it walked on by is kept instead.
    const kept = record.route;
    const path =
      walkOn &&
      kept?.layer === target.layer &&
      kept.waypoints.length === 1 &&
      distance(goal, kept.goal) <= REPLAN_GOAL_UNITS
        ? kept.waypoints
        : this.#route(record, goal, target.layer);
    let next: Vec2 | undefined = path?.[0];
    if (next !== undefined && path?.length === 1 && walkOn) {
      next = target.position;
    }
    if (next === undefined) {
      // No way there, this tick. It has to last before the approach ends
      // (#218); meanwhile, on its own layer, steer straight at the target,
      // which is what usually shoves a squeezed body back out (#211).
      if (this.#stalledFor(progress, dt)) {
        record.route = undefined;
        return "unreachable";
      }
      if (target.layer === record.layer) {
        this.#host.advanceMovement(record, sub(target.position, record.position), dt);
      }
      return "walking";
    }
    // A path that leads nowhere counts as none: an approach that cannot
    // move, boxed in or with a body in a doorway, ends as unreachable
    // too. One held is neither lost nor progress.
    const step = this.#stepToward(record, next, target.id, next === target.position, dt);
    if (step === "stalled") {
      if (this.#stalledFor(progress, dt)) {
        record.route = undefined;
        return "unreachable";
      }
      if (next === target.position) {
        // A wall stops the walk on: the next tick plans round it.
        record.route = undefined;
      }
      return "walking";
    }
    if (step === "moved") {
      progress.unreachableSeconds = 0;
    }
    return "walking";
  }

  /** Another `dt` of an approach getting nowhere; whether it has now lasted too long (#218). */
  #stalledFor(progress: { unreachableSeconds: number }, dt: number): boolean {
    progress.unreachableSeconds += dt;
    return (
      progress.unreachableSeconds >=
      this.#host.ruleset.combat.unreachableAfterSeconds - SWING_EPSILON
    );
  }

  /**
   * One tick's walk toward `next`, a path's next waypoint round walls
   * (#211), bent round any living body in the way but `self` and
   * `passing` (#277). The approach passes its target, since reaching it
   * is the point. With `land`, `next` is the goal, and a step longer than
   * what is left ends on it rather than past it.
   *
   * A step that covers less than `STALL_FRACTION` of what it was asked
   * made no progress: boxed in, or pressed into a wall. One asked to walk
   * nowhere is `held`, which is neither: nothing in the game does that
   * today (the speed multiplier floors at 0.25), but a ruleset or a
   * future status that zeroes speed would.
   */
  #stepToward(
    record: ParticipantRecord,
    next: Vec2,
    passing: string | undefined,
    land: boolean,
    dt: number,
  ): PathStep {
    this.#bodies.length = 0;
    for (const [otherId, other] of this.#host.participants) {
      // An own-team spirit is walked through, so it is not steered round (#1295).
      if (
        otherId !== record.id &&
        otherId !== passing &&
        other.layer === record.layer &&
        !other.combatant.dead &&
        !this.#host.walksThrough(record, other)
      ) {
        this.#bodies.push(other.position);
      }
    }
    const radius = this.#host.radiusOf(record);
    const before = record.position;
    const left = distance(before, next);
    const full = this.stepUnits(record, dt);
    // The same speed for less of the tick: on the goal, never past it.
    const asked = land ? Math.min(full, left) : full;
    const seconds = asked < full ? (dt * asked) / full : dt;
    let steer = steerAround(before, next, radius, this.#bodies, record.passRight);
    // A side picked afresh that takes it out of sight of `next`, round a
    // corner, is the other side's if that one keeps it in sight (#3707):
    // the route would only send it back, and steering out again, it would
    // never get on.
    if (steer.passRight !== undefined && record.passRight === undefined) {
      const graph = this.graphOn(record.layer);
      const sees = (direction: Vec2) =>
        walkIsClear(graph, add(before, scale(normalize(direction), full)), next);
      if (!sees(steer.direction)) {
        const other = steerAround(before, next, radius, this.#bodies, !steer.passRight);
        if (sees(other.direction)) {
          steer = other;
        }
      }
    }
    this.#host.advanceMovement(record, steer.direction, seconds);
    if (!(asked > 0)) {
      record.passRight = steer.passRight;
      return "held";
    }
    const stalled = distance(before, record.position) < STALL_FRACTION * asked;
    // A side kept into a wall is let go: the next step picks again.
    record.passRight = stalled ? undefined : steer.passRight;
    return stalled ? "stalled" : "moved";
  }

  /** How far `record` walks in `dt` at its speed now, slowed or not. */
  public stepUnits(record: ParticipantRecord, dt: number): number {
    return this.#host.ruleset.movement.maxSpeedUnitsPerSecond * this.speedOf(record) * dt;
  }

  /**
   * `record`'s speed multiplier: its statuses', and a flag or relic
   * carrier's burden (#1225, #1374) with them, clamped together as
   * statuses are (#4095).
   */
  public speedOf(record: ParticipantRecord): number {
    const modifiers = record.combatant.statuses.modifiers;
    const burden = this.#host.carriesFlagOrRelic(record.id) ? BUNDLE_CARRIER_SPEED : 1;
    const ground = this.#groundPace(record);
    return clampMoveSpeed(
      statusMoveSpeed(modifiers) * burden * ground.pace * ground.waterPace,
      modifiers.speedCapBreaker,
    );
  }

  /** What the ground under `record` makes of its speed, looked up again only once it has moved (#5795). */
  #groundPace(record: ParticipantRecord): PaceMemo {
    const { position, layer } = record;
    const memo = record.pace;
    if (memo?.x === position.x && memo.y === position.y && memo.layer === layer) {
      return memo;
    }
    const found: PaceMemo = {
      x: position.x,
      y: position.y,
      layer,
      pace: this.#paceAt(record),
      waterPace: this.#waterPaceAt(record),
    };
    record.pace = found;
    return found;
  }

  /** `SHALLOW_WATER_PACE` if `record` stands in shallow water on its layer (#3463), or 1. */
  #waterPaceAt(record: ParticipantRecord): number {
    const pools = this.#host.shallowWaterBoxes[record.layer] ?? [];
    return pools.some((pool) => pointInBoundedPolygon(record.position, pool))
      ? SHALLOW_WATER_PACE
      : 1;
  }

  /** The pace of the ramp, stairs or ladder `record` is on (#3069), or 1 off any. */
  #paceAt(record: ParticipantRecord): number {
    const found = this.#host.transitionBoxes.find(
      ({ transition, area }) =>
        (record.layer === transition.from || record.layer === transition.to) &&
        pointInBoundedPolygon(record.position, area),
    );
    return found?.transition.pace ?? 1;
  }

  /**
   * Whether a step from `start` to `end` on `layer` goes off its edge
   * over a drop-off (#3069): outward across it, and off that layer's floor.
   */
  public dropsOff(start: Vec2, end: Vec2, layer: number): boolean {
    if (this.#host.isOnLayer(end, layer)) {
      return false;
    }
    return (this.#host.layers?.dropOffs ?? NO_DROP_OFFS).some(({ layer: top, edge, outward }) => {
      if (top !== layer) {
        return false;
      }
      const before = dot(sub(start, edge.a), outward);
      const after = dot(sub(end, edge.a), outward);
      if (before > DROP_OFF_HAIR || after <= 0) {
        return false;
      }
      const crossing = add(start, scale(sub(end, start), before / (before - after)));
      const along = sub(edge.b, edge.a);
      const t = dot(sub(crossing, edge.a), along) / dot(along, along);
      return t >= 0 && t <= 1;
    });
  }

  /**
   * The click-to-walk step (#310): along the path to the goal, until
   * within `ARRIVE_UNITS` of it, on its layer. A walk whose way there has got no
   * shorter for as long as an approach may get nowhere
   * (`unreachableAfterSeconds`, #218) ends where it is, without a word:
   * the player sees the hero stop. A body on a lift (#3079) is waiting to
   * be carried, not stuck: it never stalls there.
   *
   * Progress is the way left, not the step taken: a body in a doorway
   * leaves a walker sliding to and fro along the wall, a full step every
   * tick and no nearer. The approach cannot judge it so, since its
   * target moves. And unlike an attack, a walk that cannot move at all
   * is not held: there is nothing for it to resume.
   */
  public advanceWalk(record: ParticipantRecord, dt: number): void {
    if (record.walkGoal !== undefined && !record.walkSettled) {
      const layer = record.walkLayer ?? record.layer;
      const spot = nearestStandable(this.graphOn(layer), record.walkGoal);
      const path = this.#host.paths.find(record.position, record.layer, spot, layer);
      record.walkGoal = path === undefined ? undefined : spot;
      record.walkLayer = layer;
      record.route = path === undefined ? undefined : { goal: spot, layer, waypoints: path };
      record.walkSettled = true;
    }
    const goal = record.walkGoal;
    if (goal === undefined) {
      return;
    }
    const layer = record.walkLayer ?? record.layer;
    if (this.#walkArrived(record, goal, layer)) {
      record.walkGoal = undefined;
      record.route = undefined;
      return;
    }
    const path = this.#route(record, goal, layer);
    if (path === undefined && distance(record.position, goal) <= ARRIVE_UNITS) {
      // At the point, on another layer, with no way to the one ordered:
      // the walk ends rather than stand there walking (#3337).
      record.walkGoal = undefined;
      record.route = undefined;
      return;
    }
    const left = path === undefined ? Number.POSITIVE_INFINITY : pathLength(record.position, path);
    if (left < record.walkLeast - STALL_FRACTION * this.stepUnits(record, dt)) {
      record.walkLeast = left;
      record.walkStalledSeconds = 0;
    } else if (!this.#host.waitsForLift(record)) {
      record.walkStalledSeconds += dt;
      if (
        record.walkStalledSeconds >=
        this.#host.ruleset.combat.unreachableAfterSeconds - SWING_EPSILON
      ) {
        record.walkGoal = undefined;
        record.route = undefined;
        return;
      }
    }
    const next = path?.[0];
    if (next === undefined) {
      // As the approach does: straight at it usually shoves a squeezed
      // body back out (#211). Only on its own layer.
      if (layer === record.layer) {
        this.#host.advanceMovement(record, sub(goal, record.position), dt);
      }
    } else {
      this.#stepToward(record, next, undefined, path?.length === 1, dt);
    }
    if (this.#walkArrived(record, goal, layer)) {
      record.walkGoal = undefined;
      record.route = undefined;
    }
  }

  /**
   * A walk has arrived within `ARRIVE_UNITS` of its goal, and only on the
   * layer it was ordered to (#3337). Stairs over a tunnel cover the
   * ground under them, so a walk down to it passes over its goal on the
   * upper layer first, before the ramp's foot turns it to the lower.
   */
  #walkArrived(record: ParticipantRecord, goal: Vec2, layer: number): boolean {
    return record.layer === layer && distance(record.position, goal) <= ARRIVE_UNITS;
  }

  /**
   * A behaviour's walk to a point (#1153): a path's next step, as
   * click-to-walk takes it, bent round bodies but `passing`'s. With no
   * way there it stands still, and asks again next tick; but a body
   * squeezed where it cannot stand steers straight at the point, which
   * is what shoves it back out (#211). A body that holds it up jams it
   * (#3702): see `#watchJam`.
   */
  public advanceFollow(record: ParticipantRecord, dt: number): void {
    const goal = record.followGoal;
    if (goal === undefined || record.combatant.attack !== undefined) {
      return;
    }
    const point = nearestStandable(this.graphOn(goal.layer), goal.point);
    const now = this.#host.elapsedSeconds;
    if (record.jam !== undefined && distance(record.jam.goal, point) > REPLAN_GOAL_UNITS) {
      record.jam = undefined;
    }
    const jam = record.jam;
    if (jam !== undefined && now < jam.holdUntil) {
      return;
    }
    if (jam !== undefined && jam.detour.length > 0) {
      const at = jam.detour[0];
      if (at !== undefined && distance(record.position, at) <= this.#host.radiusOf(record) / 2) {
        jam.detour.shift();
      }
      const on = jam.detour[0];
      if (on !== undefined && now < jam.detourUntil) {
        this.#stepToward(record, on, goal.passing, true, dt);
        return;
      }
      // At its end, or out of time: headway is still measured from where
      // the jam began, so a sidestep and back is none.
      jam.detour = [];
      jam.since = now;
      if (jam.yielding) {
        jam.yielding = false;
        jam.holdUntil = now + YIELD_SECONDS;
        return;
      }
    }
    if (record.avoid !== undefined && now >= record.avoid.until) {
      record.avoid = undefined;
    }
    const path = this.#route(record, point, goal.layer, record.avoid?.bodies);
    const next = path?.[0];
    if (next !== undefined) {
      this.#stepToward(record, next, goal.passing, path?.length === 1, dt);
      this.#watchJam(record, point, next, walkLength(record.position, path ?? []), goal.passing);
    } else if (
      goal.layer === record.layer &&
      !isStandable(this.graphOn(record.layer), record.position)
    ) {
      this.#host.advanceMovement(record, sub(goal.point, record.position), dt);
      this.#watchJam(
        record,
        point,
        goal.point,
        distance(record.position, goal.point),
        goal.passing,
      );
    }
  }
}
