/**
 * A body's rig (#5035, #4922's component library): its anchors at rest,
 * the joints a pose turns, and the transforms that carry each part with
 * the anchors it lies along. The Dervish and the Warrior pose through it;
 * what moves is theirs (a `Motion` per pose), how it moves is this.
 */
import { project, type WorldPoint } from "../../camera.js";
import type { Point } from "../../vector/path.js";
import { turned, type AnchorId, type AttachmentDefinition } from "../anchors.js";
import type { GeometryShape, VectorGeometry } from "../definition.js";
import type { Deformation, PoseTransform, Transform } from "../transform.js";
import { minus, pitch, plus, roll } from "./joints.js";
import { rear } from "./shapes.js";

/**
 * An arm's swing about its shoulder, degrees: forward, then out to its own
 * side; then its elbow's bend, the forearm raised forward and up, which
 * lifts the hand without carrying it outward.
 */
export interface Swing {
  readonly forward: number;
  readonly out: number;
  readonly bend?: number;
}

/** How a pose moves the joints (#4999), in the body's frame. */
export interface JointMotion {
  /** The waist's rise: a stride's bob. */
  readonly bob: number;
  /** The shoulders' rise in a breath; the chest stretches with them. */
  readonly breath: number;
  /** The upper body's lean forward about the waist, degrees. */
  readonly lean: number;
  readonly armR: Swing;
  readonly armL: Swing;
  /** The left foot's step forward; the right foot's is the other way. */
  readonly step: number;
}

/** `front`, `side` and `rear` values at 0, 90 and 180, straight between: what a heading takes. */
export function across(heading: number, front: number, side: number, back: number): number {
  return heading <= 90
    ? front + ((side - front) * heading) / 90
    : side + ((back - side) * (heading - 90)) / 90;
}

/** A body's rig in its views `V`: see `rig`. */
export interface Rig<V extends string> {
  /** The rest point of an anchor of the body. */
  readonly rest: (anchor: AnchorId) => WorldPoint;
  /** Whether `anchor` hangs from `root`, or is it. */
  readonly under: (anchor: AnchorId, root: AnchorId) => boolean;
  /**
   * A component that is not round, drawn front, side and rear: each
   * heading shows the drawing nearest it, its anchor turning with the
   * body. The front's three headings, the side's three, the rear's three.
   */
  readonly nearest: (
    front: readonly GeometryShape[],
    side: readonly GeometryShape[],
    back: readonly GeometryShape[],
  ) => VectorGeometry;
  /** Front, side and rear geometry of a component authored for the front. */
  readonly turning: (
    front: readonly GeometryShape[],
    side: readonly GeometryShape[],
  ) => VectorGeometry;
  /** A body point on screen in a view. */
  readonly onScreen: (p: WorldPoint, view: V) => Point;
  /**
   * The transform that carries the segment `from`–`to` at rest, as drawn
   * in `drawn`, onto where the pose put it, on screen in `view`: stretched
   * along its length, never across, then turned. A part laid along it
   * follows it, so a sleeve ends where the hand went.
   */
  readonly follow: (
    drawn: V,
    view: V,
    rested: readonly [WorldPoint, WorldPoint],
    posed: readonly [WorldPoint, WorldPoint],
  ) => { readonly scale: Point; readonly rotate: number };
  /** A per-direction pose transform for every view. */
  readonly perView: (f: (view: V) => Omit<Transform, "mirror" | "directional">) => PoseTransform;
  /** Where every anchor of the body is in a pose: the joints turned, children with them. */
  readonly posedBody: (m: JointMotion) => ReadonlyMap<AnchorId, WorldPoint>;
  /**
   * Knocked down in `view` (#5013): the body on its back, its head where
   * its back was, then turned about the ground under its waist so that it
   * lies across the screen with its head on the left. Lying along its own
   * back, it would point into the screen in the front view and, squashed,
   * still stand head over feet there.
   */
  readonly fallen: (p: WorldPoint, view: V) => WorldPoint;
  /** Where every anchor of the knocked-down body is in `view`. */
  readonly lyingBody: (view: V) => ReadonlyMap<AnchorId, WorldPoint>;
  /** The pose's own offset for each anchor: where it went, less what its parent carried it. */
  readonly offsets: (
    posed: ReadonlyMap<AnchorId, WorldPoint>,
  ) => Partial<Record<AnchorId, WorldPoint>>;
  /**
   * A cape's hem moved by `by`, in the body's frame, on screen in `view`:
   * the hem, at screen height `hemY`, by a stretch down from the back
   * anchor, its swing across by a shear that leaves the shoulders where
   * they are.
   */
  readonly hemMoved: (
    view: V,
    by: WorldPoint,
    hemY: number,
  ) => { scale: Point; deform: Deformation };
}

/**
 * The rig of a body with `attachments`, drawn in `views` at `heading`
 * each, its lying body `lyingLift` off the ground: on its back, not in
 * it. `name` is for the error an unknown anchor throws.
 */
export function rig<V extends string>(
  name: string,
  attachments: readonly AttachmentDefinition[],
  views: readonly V[],
  heading: (view: V) => number,
  lyingLift: number,
): Rig<V> {
  const REST: ReadonlyMap<AnchorId, WorldPoint> = new Map(attachments.map((a) => [a.anchor, a.at]));
  const PARENT: ReadonlyMap<AnchorId, AnchorId | undefined> = new Map(
    attachments.map((a) => [a.anchor, a.parent]),
  );
  const rest = (anchor: AnchorId): WorldPoint => {
    const at = REST.get(anchor);
    if (at === undefined) throw new Error(`the ${name} has no anchor "${anchor}"`);
    return at;
  };
  const under = (anchor: AnchorId, root: AnchorId): boolean => {
    for (let a: AnchorId | undefined = anchor; a !== undefined; a = PARENT.get(a)) {
      if (a === root) return true;
    }
    return false;
  };
  const nearest = (
    front: readonly GeometryShape[],
    side: readonly GeometryShape[],
    back: readonly GeometryShape[],
  ): VectorGeometry =>
    Object.fromEntries(
      views.map((view) => {
        const h = heading(view);
        return [view, h < 56 ? front : h < 124 ? side : back];
      }),
    );
  const onScreen = (p: WorldPoint, view: V): Point => project(turned(p, heading(view)));
  const fallen = (p: WorldPoint, view: V): WorldPoint => {
    const down = { x: p.x, y: -p.z, z: p.y + lyingLift };
    const waist = rest("waist");
    const pivot = { x: waist.x, y: -waist.z, z: 0 };
    // The head lies along the body's back, -y: turning the body by the
    // view's heading less a quarter turn carries the back to screen-left.
    return plus(pivot, turned(minus(down, pivot), 90 - heading(view)));
  };
  return {
    rest,
    under,
    nearest,
    turning: (front, side) => nearest(front, side, rear(front)),
    onScreen,
    follow(drawn, view, [from, to], [posedFrom, posedTo]) {
      const a = onScreen(from, drawn);
      const b = onScreen(to, drawn);
      const v = { x: b.x - a.x, y: b.y - a.y };
      const pa = onScreen(posedFrom, view);
      const pb = onScreen(posedTo, view);
      const w = { x: pb.x - pa.x, y: pb.y - pa.y };
      const k = Math.sqrt(Math.max(w.x * w.x + w.y * w.y - v.x * v.x, 0)) / Math.abs(v.y);
      const turn = Math.atan2(w.y, w.x) - Math.atan2(v.y * k, v.x);
      const deg = (((turn * 180) / Math.PI + 540) % 360) - 180;
      return { scale: { x: 1, y: k }, rotate: deg };
    },
    perView: (f) => ({ directional: Object.fromEntries(views.map((view) => [view, f(view)])) }),
    posedBody(m) {
      const at = new Map(REST);
      const move = (root: AnchorId, f: (p: WorldPoint) => WorldPoint): void => {
        for (const [anchor, p] of at) if (under(anchor, root)) at.set(anchor, f(p));
      };
      // Children first, each about its joint at rest: the arm swings, then the body leans it.
      for (const [side, swing, sign] of [
        ["r", m.armR, -1],
        ["l", m.armL, 1],
      ] as const) {
        const shoulder = rest(`shoulder-${side}`);
        move(`elbow-${side}`, (p) =>
          roll(pitch(p, shoulder, swing.forward), shoulder, swing.out, sign),
        );
        if (swing.bend !== undefined) {
          const elbow = at.get(`elbow-${side}`) ?? rest(`elbow-${side}`);
          move(`hand-${side}`, (p) => pitch(p, elbow, swing.bend ?? 0));
        }
        move(`shoulder-${side}`, (p) => plus(p, { x: 0, y: 0, z: m.breath }));
      }
      move("neck", (p) => pitch(p, rest("waist"), -m.lean));
      move("waist", (p) => plus(p, { x: 0, y: 0, z: m.bob }));
      move("foot-l", (p) => plus(p, { x: 0, y: m.step, z: 0 }));
      move("foot-r", (p) => plus(p, { x: 0, y: -m.step, z: 0 }));
      return at;
    },
    fallen,
    lyingBody: (view) => new Map([...REST].map(([anchor, p]) => [anchor, fallen(p, view)])),
    offsets(posed) {
      const by = (anchor: AnchorId): WorldPoint =>
        minus(posed.get(anchor) ?? rest(anchor), rest(anchor));
      const out: Partial<Record<AnchorId, WorldPoint>> = {};
      for (const { anchor, parent } of attachments) {
        const own = parent === undefined ? by(anchor) : minus(by(anchor), by(parent));
        if (Math.hypot(own.x, own.y, own.z) > 1e-12) out[anchor] = own;
      }
      return out;
    },
    hemMoved(view, by, hemY) {
      const top = onScreen(rest("back"), view).y;
      const moved = onScreen(by, view);
      const drop = top - hemY;
      return {
        scale: { x: 1, y: (drop - moved.y) / drop },
        deform: { shear: moved.x / (1 - hemY / top), top },
      };
    },
  };
}
