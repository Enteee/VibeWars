/**
 * A character definition in one direction and pose, as a draw list
 * (#4913, epic #4910 §3). Pure: the same definition, direction and pose
 * give the same list, and `vector-render.ts` draws it.
 *
 * Each component visible there becomes one group, in layer order, then
 * by depth, then in definition order. Its shapes are the direction's
 * geometry, mirrored if its transform says so, then scaled and rotated
 * about its anchor and moved by as far as the pose moved that anchor,
 * then deformed. Anchors are 3D: they are turned to the direction and
 * projected through the one camera (`../camera.ts`) here and nowhere
 * else.
 */
import { project } from "../camera.js";
import { translatePath, type Point } from "../vector/path.js";
import { mirrorAnchor, posedAnchors, turned, type AnchorId } from "./anchors.js";
import type { CharacterDefinition, MaterialDefinition } from "./definition.js";
import type { MaterialRef, ShapeGroup } from "./geometry.js";
import { DEFAULT_LAYER_ORDER } from "./layers.js";
import { deformPath, inDirection, mirrorPath, placePath } from "./transform.js";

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

export function assemble(
  definition: CharacterDefinition,
  directionId: string,
  poseId: string,
): DrawList {
  const direction = definition.directions.find((d) => d.id === directionId);
  const pose = definition.poses.find((p) => p.id === poseId);
  if (direction === undefined || pose === undefined) {
    throw new Error(
      `character "${definition.id}" has no direction "${directionId}" or pose "${poseId}"`,
    );
  }
  const rest = posedAnchors(definition.attachments, {});
  const posed = posedAnchors(definition.attachments, pose.anchors ?? {});
  const onScreen = (
    anchors: ReadonlyMap<AnchorId, { x: number; y: number; z: number }>,
    id: AnchorId,
  ): Point => {
    const at = anchors.get(id);
    if (at === undefined) throw new Error(`character "${definition.id}" has no anchor "${id}"`);
    return project(turned(at, direction.heading));
  };
  const materials = new Map(definition.materials.map((m) => [m.id, materialRef(m)]));
  const material = (id: string): MaterialRef => {
    const ref = materials.get(id);
    if (ref === undefined) throw new Error(`character "${definition.id}" has no material "${id}"`);
    return ref;
  };
  const order = definition.layerOrder ?? DEFAULT_LAYER_ORDER;

  const placed: { rank: number; depth: number; index: number; group: ShapeGroup }[] = [];
  definition.components.forEach((component, index) => {
    const { visibility } = component;
    if (visibility?.directions !== undefined && !visibility.directions.includes(direction.id))
      return;
    if (visibility?.poses !== undefined && !visibility.poses.includes(pose.id)) return;
    const shapes = component.geometry[direction.id];
    if (shapes === undefined) return;
    const own = inDirection(component.transform, direction.id);
    const posing = inDirection(pose.transforms?.[component.id], direction.id);
    const anchor =
      component.anchor === undefined
        ? undefined
        : own.mirror === true
          ? mirrorAnchor(component.anchor)
          : component.anchor;
    const pivot = anchor === undefined ? { x: 0, y: 0 } : onScreen(rest, anchor);
    const moved = anchor === undefined ? pivot : onScreen(posed, anchor);
    const layer = posing.layer ?? own.layer ?? component.layer;
    placed.push({
      rank: order.indexOf(layer),
      depth: component.depth,
      index,
      group: {
        id: component.id,
        depth: component.depth,
        shapes: shapes.map((s) => {
          const shaped = placePath(placePath(mirrorPath(s.path, own), own, pivot), posing, pivot);
          const carried = translatePath(shaped, moved.x - pivot.x, moved.y - pivot.y);
          return {
            id: s.id,
            path: deformPath(deformPath(carried, own.deform), posing.deform),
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
