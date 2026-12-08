/**
 * The standard points a character's components attach to (#4913, epic
 * #4910 Stage 3). A body defines each anchor once, as a 3D point in
 * character units relative to the body: `x` across it (positive is the
 * figure's left, which is screen right when it faces the camera), `y`
 * forward, `z` up from the ground. A weapon attaches to the weapon
 * grip, a shoulder piece to a shoulder, a cape to the back; nothing is
 * placed by a hand-picked screen offset.
 *
 * Anchors stay 3D until `assemble` turns the body to a direction and
 * projects them through `camera.project`, so a part on the shoulder is
 * on the shoulder from every heading.
 */
import { project, type WorldPoint } from "../camera.js";

export type AnchorId =
  | "head-centre"
  | "neck"
  | "shoulder-l"
  | "shoulder-r"
  | "elbow-l"
  | "elbow-r"
  | "hand-l"
  | "hand-r"
  | "waist"
  | "hip-l"
  | "hip-r"
  | "foot-l"
  | "foot-r"
  | "weapon-grip"
  | "back";

/**
 * One anchor of a body. With a `parent`, the anchor moves with it: a
 * pose that lifts the waist lifts the neck, the shoulders and the hands
 * hung from them, and the weapon grip in the hand.
 */
export interface AttachmentDefinition {
  readonly anchor: AnchorId;
  readonly at: WorldPoint;
  readonly parent?: AnchorId;
}

const MIRRORED: Readonly<Partial<Record<AnchorId, AnchorId>>> = {
  "shoulder-l": "shoulder-r",
  "shoulder-r": "shoulder-l",
  "elbow-l": "elbow-r",
  "elbow-r": "elbow-l",
  "hand-l": "hand-r",
  "hand-r": "hand-l",
  "hip-l": "hip-r",
  "hip-r": "hip-l",
  "foot-l": "foot-r",
  "foot-r": "foot-l",
};

/** The anchor on the other side of the body's axis: left for right. A centre anchor is itself. */
export function mirrorAnchor(anchor: AnchorId): AnchorId {
  return MIRRORED[anchor] ?? anchor;
}

/**
 * Every anchor of a body in a pose: its rest point, moved by the pose's
 * own offset for it and by everything its parents moved. Parents come
 * first in `attachments`, which `defineCharacter` checks.
 */
export function posedAnchors(
  attachments: readonly AttachmentDefinition[],
  offsets: Readonly<Partial<Record<AnchorId, WorldPoint>>>,
): ReadonlyMap<AnchorId, WorldPoint> {
  const moved = new Map<AnchorId, WorldPoint>();
  const posed = new Map<AnchorId, WorldPoint>();
  for (const { anchor, at, parent } of attachments) {
    const own = offsets[anchor] ?? { x: 0, y: 0, z: 0 };
    const inherited = parent === undefined ? undefined : moved.get(parent);
    const by = {
      x: own.x + (inherited?.x ?? 0),
      y: own.y + (inherited?.y ?? 0),
      z: own.z + (inherited?.z ?? 0),
    };
    moved.set(anchor, by);
    posed.set(anchor, { x: at.x + by.x, y: at.y + by.y, z: at.z + by.z });
  }
  return posed;
}

/**
 * A body point in the world, the body turned to `heading` degrees: 0
 * faces the camera, 90 faces screen right, 180 faces away. The figure
 * turns; the camera does not.
 */
export function turned(p: WorldPoint, heading: number): WorldPoint {
  const a = (heading * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return { x: p.x * cos + p.y * sin, y: -p.x * sin + p.y * cos, z: p.z };
}

/**
 * A joint's turn of the body vectors below it: a linear map in body
 * units. Poses turn an arm about its shoulder or the whole body about
 * its feet with one, and `screenTurn` gives the drawn components the
 * same turn on screen.
 */
export type Turn = (v: WorldPoint) => WorldPoint;

/** No turn. */
export const STILL: Turn = (v) => v;

/**
 * About the body's left-right axis, degrees: a hanging arm's hand goes
 * forward, a standing torso leans back.
 */
export function pitch(deg: number): Turn {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return (v) => ({ x: v.x, y: v.y * cos - v.z * sin, z: v.y * sin + v.z * cos });
}

/**
 * About the body's front-back axis, degrees: a hanging arm's hand goes
 * out to `side`, +1 the body's left, -1 its right.
 */
export function roll(deg: number, side: 1 | -1): Turn {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = side * Math.sin(a);
  return (v) => ({ x: v.x * cos - v.z * sin, y: v.y, z: v.x * sin + v.z * cos });
}

/** `first`, then `second`. */
export function then(first: Turn, second: Turn): Turn {
  return (v) => second(first(v));
}

/**
 * A drawn component's screen transform for a body turn, the body facing
 * `heading`: the rotation that carries its upright axis where the turn
 * takes it, and the scale that keeps its length as the camera sees it.
 * Upside down, it scales by a negative height rather than turning half
 * round, so the body's left stays on its side of the screen.
 */
export function screenTurn(
  turn: Turn,
  heading: number,
): { readonly rotate: number; readonly scale: { readonly x: number; readonly y: number } } {
  const h = (heading * Math.PI) / 180;
  const up = project(turned(turn({ x: 0, y: 0, z: 1 }), heading));
  // The body vector the camera sees as the screen's x in this heading.
  const across = project(turned(turn({ x: Math.cos(h), y: Math.sin(h), z: 0 }), heading));
  let angle = Math.atan2(up.y, up.x) - Math.PI / 2;
  let height = Math.hypot(up.x, up.y);
  if (angle < -Math.PI / 2) [angle, height] = [angle + Math.PI, -height];
  const width = across.x * Math.cos(angle) + across.y * Math.sin(angle);
  return { rotate: (angle * 180) / Math.PI, scale: { x: width, y: height } };
}

/**
 * The offsets a pose gives `posedAnchors` so each anchor named in
 * `targets` stands there; one not named goes where its parent takes it.
 */
export function offsetsTo(
  attachments: readonly AttachmentDefinition[],
  targets: ReadonlyMap<AnchorId, WorldPoint>,
): Partial<Record<AnchorId, WorldPoint>> {
  const moved = new Map<AnchorId, WorldPoint>();
  const offsets: Partial<Record<AnchorId, WorldPoint>> = {};
  for (const { anchor, at, parent } of attachments) {
    const inherited = (parent === undefined ? undefined : moved.get(parent)) ?? {
      x: 0,
      y: 0,
      z: 0,
    };
    const target = targets.get(anchor);
    if (target === undefined) {
      moved.set(anchor, inherited);
      continue;
    }
    const by = { x: target.x - at.x, y: target.y - at.y, z: target.z - at.z };
    moved.set(anchor, by);
    offsets[anchor] = { x: by.x - inherited.x, y: by.y - inherited.y, z: by.z - inherited.z };
  }
  return offsets;
}
