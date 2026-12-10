/**
 * A character definition in one direction and pose, as a draw list
 * (#4913, epic #4910 §3). Pure: the same definition, direction and pose
 * give the same list, and `vector-render.ts` draws it.
 *
 * Each component visible there becomes one group, in layer order, then
 * by depth, then in definition order. Its shapes are the direction's
 * geometry, or a round component's front turned to the heading
 * (`revolve.ts`, #4916), mirrored if its transform says so; an arm turned
 * away goes behind the torso (`armLayer`). Then they are scaled and rotated
 * about its anchor and moved by as far as the pose moved that anchor,
 * then deformed. The cape state (#4999) transforms after the pose, as
 * a second one. Anchors are 3D: they are turned to the direction and
 * projected through the one camera (`../camera.ts`) here and nowhere
 * else.
 */
import { project } from "../camera.js";
import { translatePath, type Point } from "../vector/path.js";
import { mirrorAnchor, posedAnchors, turned, type AnchorId } from "./anchors.js";
import type {
  CharacterComponent,
  CharacterDefinition,
  GeometryShape,
  MaterialDefinition,
} from "./definition.js";
import type { MaterialRef, ShapeGroup } from "./geometry.js";
import type { CapeState } from "../sprite-stack.js";
import { DEFAULT_LAYER_ORDER, armLayer } from "./layers.js";
import { revolve } from "./revolve.js";
import { deformPath, inDirection, mirrorPath, placePath, type Transform } from "./transform.js";

/** What `assemble` gives the renderer: groups in draw order, materials resolved. */
export type DrawList = readonly ShapeGroup[];

function materialRef({ material, tone, shade, alpha }: MaterialDefinition): MaterialRef {
  return {
    material,
    tone,
    ...(shade === undefined ? {} : { shade }),
    ...(alpha === undefined ? {} : { alpha }),
  };
}

/**
 * Each definition's components as `authored` lays them in a drawn
 * direction, by component and direction id (#5067): the same in every
 * pose and cape state, so each is turned once a session.
 */
const AUTHORED = new WeakMap<
  CharacterDefinition,
  Map<CharacterComponent, Map<string, readonly GeometryShape[] | undefined>>
>();

export function assemble(
  definition: CharacterDefinition,
  directionId: string,
  poseId: string,
  capeState: CapeState = "hang",
): DrawList {
  const direction = definition.directions.find((d) => d.id === directionId);
  const pose = definition.poses.find((p) => p.id === poseId);
  if (direction === undefined || pose === undefined) {
    throw new Error(
      `character "${definition.id}" has no direction "${directionId}" or pose "${poseId}"`,
    );
  }
  // The direction whose art the pose draws: its own, unless it is drawn as another.
  const art =
    pose.drawnAs === undefined
      ? direction
      : definition.directions.find((d) => d.id === pose.drawnAs);
  if (art === undefined) {
    throw new Error(`pose "${pose.id}" is drawn as unknown direction "${String(pose.drawnAs)}"`);
  }
  const swung = definition.capeStates?.[capeState];
  const rest = posedAnchors(definition.attachments, {});
  const posed = posedAnchors(
    definition.attachments,
    pose.directionalAnchors?.[direction.id] ?? pose.anchors ?? {},
  );
  const onScreen = (
    anchors: ReadonlyMap<AnchorId, { x: number; y: number; z: number }>,
    id: AnchorId,
    heading: number,
  ): Point => {
    const at = anchors.get(id);
    if (at === undefined) throw new Error(`character "${definition.id}" has no anchor "${id}"`);
    return project(turned(at, heading));
  };
  const materials = new Map(definition.materials.map((m) => [m.id, materialRef(m)]));
  const material = (id: string): MaterialRef => {
    const ref = materials.get(id);
    if (ref === undefined) throw new Error(`character "${definition.id}" has no material "${id}"`);
    return ref;
  };
  const order = definition.layerOrder ?? DEFAULT_LAYER_ORDER;
  const front = definition.directions.find((d) => d.heading === 0);
  /** How far an anchor at rest is towards the camera in this direction. */
  const depthOf = (id: AnchorId): number => {
    const at = rest.get(id);
    return at === undefined ? 0 : turned(at, art.heading).y;
  };
  /**
   * A component's shapes in this direction, mirrored if it mirrors,
   * before its transforms: a round one's turned from its front, about
   * the anchor as it lies in this direction.
   */
  const authored = (
    component: CharacterComponent,
    own: Transform,
    pivot: Point,
    anchor: AnchorId | undefined,
  ): readonly GeometryShape[] | undefined => {
    if (component.revolve === undefined) {
      return component.geometry[art.id]?.map((s) => ({
        ...s,
        path: mirrorPath(s.path, own),
      }));
    }
    const shapes = front === undefined ? undefined : component.geometry[front.id];
    if (shapes === undefined) return undefined;
    const mirrored = own.mirror === true;
    const turnedShapes = revolve(
      shapes.map((s) => ({ ...s, path: mirrorPath(s.path, own) })),
      {
        ...component.revolve,
        axisX: mirrored ? -component.revolve.axisX : component.revolve.axisX,
      },
      art.heading,
    );
    const from = anchor === undefined ? pivot : project(rest.get(anchor) ?? { x: 0, y: 0, z: 0 });
    return turnedShapes.map((s) => ({
      ...s,
      path: translatePath(s.path, pivot.x - from.x, pivot.y - from.y),
    }));
  };

  let laid = AUTHORED.get(definition);
  if (laid === undefined) {
    laid = new Map();
    AUTHORED.set(definition, laid);
  }
  const known = laid;
  /** `authored`, once per component in the drawn direction. */
  const authoredOnce = (
    component: CharacterComponent,
    own: Transform,
    pivot: Point,
    anchor: AnchorId | undefined,
  ): readonly GeometryShape[] | undefined => {
    let byArt = known.get(component);
    if (byArt === undefined) {
      byArt = new Map();
      known.set(component, byArt);
    }
    if (!byArt.has(art.id)) {
      byArt.set(art.id, authored(component, own, pivot, anchor));
    }
    return byArt.get(art.id);
  };

  const placed: { rank: number; depth: number; index: number; group: ShapeGroup }[] = [];
  definition.components.forEach((component, index) => {
    const { visibility } = component;
    if (visibility?.directions !== undefined && !visibility.directions.includes(art.id)) return;
    if (visibility?.poses !== undefined && !visibility.poses.includes(pose.id)) return;
    const own = inDirection(component.transform, art.id);
    const posing = inDirection(pose.transforms?.[component.id], direction.id);
    const swinging = inDirection(swung?.[component.id], direction.id);
    const anchor =
      component.anchor === undefined
        ? undefined
        : own.mirror === true
          ? mirrorAnchor(component.anchor)
          : component.anchor;
    const pivot = anchor === undefined ? { x: 0, y: 0 } : onScreen(rest, anchor, art.heading);
    const moved = anchor === undefined ? pivot : onScreen(posed, anchor, direction.heading);
    const shapes = authoredOnce(component, own, pivot, anchor);
    if (shapes === undefined) return;
    const depth = anchor === undefined ? 0 : depthOf(anchor);
    const layer =
      swinging.layer ?? posing.layer ?? own.layer ?? armLayer(component.layer, art.heading, depth);
    placed.push({
      rank: order.indexOf(layer),
      depth: component.depth,
      index,
      group: {
        id: component.id,
        depth: component.depth,
        shapes: shapes.map((s) => {
          const shaped = placePath(
            placePath(placePath(s.path, own, pivot), posing, pivot),
            swinging,
            pivot,
          );
          const carried = translatePath(shaped, moved.x - pivot.x, moved.y - pivot.y);
          return {
            id: s.id,
            path: deformPath(
              deformPath(deformPath(carried, own.deform), posing.deform),
              swinging.deform,
            ),
            fill: material(s.material ?? component.material),
            depth: s.depth,
            normal: s.normal,
          };
        }),
      },
    });
  });
  placed.sort((a, b) => a.rank - b.rank || a.depth - b.depth || a.index - b.index);
  return placed.map((p) => p.group);
}
