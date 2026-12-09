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
import type { WorldPoint } from "../camera.js";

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
  | "offhand-grip"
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
