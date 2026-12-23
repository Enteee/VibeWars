import type { Vec2 } from "../vec2.js";
import type { Participant } from "./simulation.js";

/**
 * Facing as an angle in radians, `atan2` convention, in (−π, π], 0 = +x
 * (#187). Where a participant looks: walking turns it, and so does
 * casting at or swinging at somebody (see `MatchSimulation`).
 */

/**
 * The angle of a direction, in (−π, π]. `atan2` gives −π for `(-0, -x)`,
 * which is the same way as π, so it is folded onto π.
 */
export function directionAngle(dx: number, dy: number): number {
  const angle = Math.atan2(dy, dx);
  return angle === -Math.PI ? Math.PI : angle;
}

/** The angle from `from` to `to`; 0 when they are the same point, which has no direction. */
export function facingToward(from: Vec2, to: Vec2): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return dx === 0 && dy === 0 ? 0 : directionAngle(dx, dy);
}

function mean(points: readonly Vec2[]): Vec2 | undefined {
  if (points.length === 0) {
    return undefined;
  }
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
  }
  return { x: x / points.length, y: y / points.length };
}

/**
 * Where a player spawning at `spawn` starts out facing: toward the middle
 * of the other team's spawns, or of every spawn on a map that has none
 * for the other team.
 */
export function spawnFacing(
  spawn: Vec2,
  otherTeamSpawns: readonly Vec2[],
  allSpawns: readonly Vec2[],
): number {
  const toward = mean(otherTeamSpawns) ?? mean(allSpawns) ?? spawn;
  return facingToward(spawn, toward);
}

/**
 * Whether a body at `position`, facing `facing`, shows its back to `from`:
 * `from` lies more than 90° off where it looks (#533). Exactly 90°, side
 * on, is not the back.
 */
export function showsBackTo(position: Vec2, facing: number, from: Vec2): boolean {
  return Math.cos(facing) * (from.x - position.x) + Math.sin(facing) * (from.y - position.y) < 0;
}

/** Turn to face `point`; one exactly underfoot has no direction, so facing stays. */
export function faceToward(record: Participant, point: Vec2): void {
  const dx = point.x - record.position.x;
  const dy = point.y - record.position.y;
  if (dx !== 0 || dy !== 0) {
    record.facing = directionAngle(dx, dy);
  }
}
