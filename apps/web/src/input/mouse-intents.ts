import { isCallable, type CallCandidate, type Vec2 } from "@vibewars/game-core";
import type { ClientIntent, PeerCall } from "@vibewars/game-protocol";
import type { CallsSnapshot, MatchSnapshot } from "@vibewars/game-session";

import {
  actorAtPoint,
  clickableAt,
  selfLayer,
  type ArenaSnapshot,
} from "../render/arena-snapshot.js";
import type { RenderableBreakable } from "../render/breakable-objects.js";
import { pickSurface } from "../render/layer-surfaces.js";
import { attackClickIntents } from "./attack-key.js";
import type { DoubleClick } from "./double-click.js";

/** What a click or a tap picks besides a body. */
const PICKED_OBJECTS = ["flag", "stand", "switch", "breakable"] as const;

/**
 * What a right click sends (#438), shared by the match and the Training
 * Ground so it means the same in both: it only ever targets. A double
 * right click targets twice (#4745: the left button attacks).
 *
 * What is drawn on top at `world` is targeted (#3634): a body, a flag or
 * the flag stand (#1225), a switch (#3025) or a standing breakable wall
 * (#3031). Your own body never hides what you stand on (#1299: you stand
 * on the stand to plant). The ground sends nothing: a missed right click
 * costs nothing, and keeps the target.
 *
 * With `shift` (Show names held, #2738) a name is part of its body's hit.
 */
export function secondaryClickIntents(
  snapshot: MatchSnapshot,
  arena: ArenaSnapshot,
  world: Vec2,
  shift: boolean,
): ClientIntent[] {
  const hit = clickableAt(arena, world, {
    objects: PICKED_OBJECTS,
    under: snapshot.selfSessionId,
    tagBoxes: shift ? arena.nameBoxes : undefined,
  })?.id;
  return hit === undefined ? [] : [{ kind: "target", targetSessionId: hit }];
}

/**
 * What a tap on a touch screen sends (#3781), shared by the match and the
 * Training Ground: on a body, flag, stand, switch or breakable wall, what
 * a double left click there sends on a double tap, and a target on a
 * single one; anywhere else, a walk there, as a left click. A fingertip is wider than a cursor: a tap that
 * hits nothing takes what is drawn within `slop` world units of it. Your
 * own body is never what a tap hits (#1299): it falls through to what you
 * stand on, else the ground.
 */
export function tapIntents(
  snapshot: MatchSnapshot,
  arena: ArenaSnapshot,
  world: Vec2,
  doubleClick: DoubleClick,
  nowMs: number,
  slop: number,
): ClientIntent[] {
  const picked = clickableAt(arena, world, {
    objects: PICKED_OBJECTS,
    under: snapshot.selfSessionId,
    slop,
  })?.id;
  const hit = picked === snapshot.selfSessionId ? undefined : picked;
  const double = doubleClick.press(hit, nowMs) !== undefined;
  if (hit === undefined) {
    return walkIntents(arena, world, false);
  }
  return [
    { kind: "target", targetSessionId: hit },
    ...(double ? attackClickIntents(snapshot, hit) : []),
  ];
}

/**
 * Whom a click or tap at `world` in a replay follows (#6135): the body or
 * name drawn there, if it is one of `seats`; a creature is no one to
 * follow. `slop` as `tapIntents`'.
 */
export function followPick(
  arena: ArenaSnapshot,
  seats: ReadonlyMap<string, unknown>,
  world: Vec2,
  slop?: number,
): string | undefined {
  const hit = clickableAt(arena, world, { tagBoxes: arena.nameBoxes, slop })?.id;
  return hit !== undefined && seats.has(hit) ? hit : undefined;
}

/**
 * What a long-press on a touch screen sends (#3878): the touch Alt+click,
 * a walk to the surface under the one drawn at `world`. It never targets,
 * over a body too.
 */
export function longPressIntents(arena: ArenaSnapshot, world: Vec2): ClientIntent[] {
  return walkIntents(arena, world, true);
}

/**
 * What a left click sends (#438), shared by the match and the Training
 * Ground: a walk to the surface drawn at `world`, on a body too.
 *
 * A second left click on the same thing within the double-click window
 * (#4745) targets it and does what Space would (#298): attacks a foe or
 * a standing breakable wall (#3031), walks to a flag, the flag stand
 * (#1225) or a switch (#3025) to take or throw it, and so on. The first
 * click's walk is replaced. Your own body never hides what you stand on
 * (#1299). `doubleClick` is pressed on every plain click, so a click on
 * the ground breaks a double, unless it lands on the first click's
 * `screen` spot: the first click's walk moves the camera, and the foe
 * with it, out from under the cursor.
 *
 * With `below` (Alt, #2831) it walks to the surface under the one drawn,
 * and never targets, doubled or not. With `shift` (Show names held, #2738), a click on a body
 * or its name targets it and at once attacks it; on the ground it still
 * walks.
 */
export function primaryClickIntents(
  snapshot: MatchSnapshot,
  arena: ArenaSnapshot,
  world: Vec2,
  shift: boolean,
  below: boolean,
  doubleClick: DoubleClick,
  nowMs: number,
  screen?: Vec2,
): ClientIntent[] {
  const named = shift ? actorAtPoint(arena, world, arena.nameBoxes) : undefined;
  if (named !== undefined) {
    return [
      { kind: "target", targetSessionId: named.id },
      ...attackClickIntents(snapshot, named.id),
    ];
  }
  if (!shift && !below) {
    const hit = clickableAt(arena, world, {
      objects: PICKED_OBJECTS,
      under: snapshot.selfSessionId,
    })?.id;
    const doubled = doubleClick.press(hit, nowMs, screen);
    if (doubled !== undefined) {
      return [
        { kind: "target", targetSessionId: doubled },
        ...attackClickIntents(snapshot, doubled),
      ];
    }
  }
  return walkIntents(arena, world, below);
}

/**
 * A walk to the surface drawn at `world`, or with `below` (Alt, #2831)
 * the one under it; over a tunnel, the level your body is on first
 * (#3234).
 */
function walkIntents(arena: ArenaSnapshot, world: Vec2, below: boolean): ClientIntent[] {
  const { layer, point } = pickSurface(
    arena.structure,
    arena.walls,
    world,
    below,
    selfLayer(arena),
  );
  return [{ kind: "walk-to", x: point.x, y: point.y, layer }];
}

/** What a wheel click does (#443). */
export type MiddleClick =
  { readonly kind: "call"; readonly call: PeerCall } | { readonly kind: "none" };

/**
 * What a wheel click at `world` means, shared by the match and the
 * Training Ground: on a living foe, call it for your team; on a living
 * ally or the ground, ping that point (#1055: the party window shows
 * every ally's health, so there is no one to watch). On yourself, on a
 * corpse, or while you are dead: nothing. With `shift`, a name is part
 * of its body's hit (#2738).
 */
export function middleClickAction(
  snapshot: MatchSnapshot,
  arena: ArenaSnapshot,
  world: Vec2,
  shift: boolean,
): MiddleClick {
  const self = snapshot.players.find((player) => player.sessionId === snapshot.selfSessionId);
  if (self === undefined || self.dead) {
    return { kind: "none" };
  }
  const ping: MiddleClick = { kind: "call", call: { kind: "ping", x: world.x, y: world.y } };
  const hit = actorAtPoint(arena, world, shift ? arena.nameBoxes : undefined);
  if (hit === undefined) {
    return ping;
  }
  const body = snapshot.players.find((player) => player.sessionId === hit.id);
  if (body === undefined || body.dead || body.sessionId === self.sessionId) {
    return { kind: "none" };
  }
  return body.team === self.team
    ? ping
    : { kind: "call", call: { kind: "target", targetId: body.sessionId } };
}

/**
 * The `call-target` key (#443): your current target, if it is a living
 * foe or one of `breakables` still standing (#4585) and you are alive;
 * otherwise nothing.
 */
export function callTargetCall(
  snapshot: MatchSnapshot,
  breakables: readonly Pick<RenderableBreakable, "id" | "health">[],
): PeerCall | undefined {
  const self = snapshot.players.find((player) => player.sessionId === snapshot.selfSessionId);
  const targetId = self?.targetSessionId;
  if (self === undefined || self.dead || targetId === undefined) {
    return undefined;
  }
  const body = snapshot.players.find((player) => player.sessionId === targetId);
  const breakable = breakables.find(({ id }) => id === targetId);
  const candidate: CallCandidate | undefined =
    body !== undefined
      ? { kind: "body", team: body.team, dead: body.dead }
      : breakable === undefined
        ? undefined
        : { kind: "breakable", health: breakable.health };
  return isCallable(self.team, candidate) ? { kind: "target", targetId } : undefined;
}

/**
 * The `target-called` key (#1024): your team's called foe as your target,
 * as a right click on it would. The host clears a call when its foe
 * dies, so a call here is a living foe; nothing when there is none or it
 * is already your target.
 */
export function calledTargetIntent(
  snapshot: MatchSnapshot,
  calls: CallsSnapshot,
): ClientIntent | undefined {
  const self = snapshot.players.find((player) => player.sessionId === snapshot.selfSessionId);
  const called = calls.target?.targetId;
  return self === undefined || called === undefined || called === self.targetSessionId
    ? undefined
    : { kind: "target", targetSessionId: called };
}

/** The `ping` key (#443): the ground under the pointer, while you are alive. */
export function pingCall(snapshot: MatchSnapshot, pointer: Vec2 | undefined): PeerCall | undefined {
  const self = snapshot.players.find((player) => player.sessionId === snapshot.selfSessionId);
  return self === undefined || self.dead || pointer === undefined
    ? undefined
    : { kind: "ping", x: pointer.x, y: pointer.y };
}
