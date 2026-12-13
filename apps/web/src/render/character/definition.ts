/**
 * What a character looks like, as data (#4913, epic #4910 §6, ADR-0068).
 * A definition holds components, materials, the body's anchors, poses
 * and directions; it draws nothing. `assemble` turns one into a draw
 * list for a direction and a pose, and `vector-render.ts` draws that.
 *
 * Geometry is in character units (see `geometry.ts`), authored as the
 * camera (`../camera.ts`) sees it in each direction at rest. A pose
 * moves anchors and transforms components; the geometry never changes.
 */
import type { OffhandId, WeaponId } from "@vibewars/game-core";

import type { WorldPoint } from "../camera.js";
import type { CapeState } from "../sprite-stack.js";
import type { PathCommand } from "../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "./anchors.js";
import { mirrorAnchor } from "./anchors.js";
import type { MaterialRef, NormalHint, ToneId } from "./geometry.js";
import { DEFAULT_LAYER_ORDER, type LayerId } from "./layers.js";
import type { Revolve } from "./revolve.js";
import { inDirection, type PoseTransform, type Transform } from "./transform.js";

/** The concept's component groups: body, head, clothing, equipment, details. */
export type ComponentSlot =
  | "torso"
  | "shoulders"
  | "arms"
  | "hands"
  | "legs"
  | "feet"
  | "head-shape"
  | "face"
  | "hair"
  | "hood"
  | "helmet"
  | "mask"
  | "undergarment"
  | "tunic"
  | "robe"
  | "coat"
  | "cape"
  | "belt"
  | "sash"
  | "shoulder-pieces"
  | "main-weapon"
  | "off-hand"
  | "back-equipment"
  | "accessories"
  | "seams"
  | "trim"
  | "straps"
  | "buckles"
  | "decoration";

/** A material by name: how a surface takes the light, and its tone. */
export interface MaterialDefinition extends MaterialRef {
  readonly id: string;
}

/** One closed shape of a component. Without a `material`, the component's. */
export interface GeometryShape {
  readonly id: string;
  readonly path: readonly PathCommand[];
  /** Draw order inside the component: lower is drawn first. */
  readonly depth: number;
  /** The surface it stands for, which the light bends over. */
  readonly normal: NormalHint;
  readonly material?: string;
}

/** A component's shapes per direction id. A direction it has none for, it is not drawn in. */
export type VectorGeometry = Readonly<Record<string, readonly GeometryShape[]>>;

/** Where a component shows. A list that is present is the only places it does. */
export interface DirectionVisibility {
  readonly directions?: readonly string[];
  readonly poses?: readonly string[];
}

export interface CharacterComponent {
  readonly id: string;
  readonly slot: ComponentSlot;
  readonly geometry: VectorGeometry;
  readonly material: string;
  /** The anchor it hangs from; without one, the body's root, which no pose moves. */
  readonly anchor?: AnchorId;
  /** Draw order inside its layer: lower is drawn first; equal depths keep definition order. */
  readonly depth: number;
  readonly layer: LayerId;
  readonly visibility?: DirectionVisibility;
  readonly transform?: Transform;
  /** A round component: only its front (heading 0) geometry is authored, every other heading derived (`revolve.ts`). */
  readonly revolve?: Revolve;
  /**
   * In the `main-weapon` slot, the weapon it is (#4919). With the
   * `off-hand` component's `offhand`, the definition's signature loadout
   * (#5035): the figure bakes them only for a body holding exactly them.
   * Any other loadout draws apart from the figure, as held items. In the
   * `off-hand` slot, instead of an `offhand`, the main weapon again: the
   * other half of a pair both hands hold, as daggers (#5171).
   */
  readonly weapon?: WeaponId;
  /** In the `off-hand` slot, the off-hand it is (#5035); see `weapon`. */
  readonly offhand?: OffhandId;
  /**
   * In the `cape` slot, a costume cape (Q307, #5089): part of the outfit,
   * it hangs whether or not a cape is worn. Any other cape is a worn one,
   * drawn only on a look that wears a cape.
   */
  readonly costume?: true;
}

export interface CharacterPoseDefinition {
  readonly id: string;
  /** How far the pose moves anchors from rest; children follow. */
  readonly anchors?: Readonly<Partial<Record<AnchorId, WorldPoint>>>;
  /** Per direction id: anchor offsets that replace `anchors` in that direction. */
  readonly directionalAnchors?: Readonly<
    Record<string, Readonly<Partial<Record<AnchorId, WorldPoint>>>>
  >;
  /**
   * A direction id: in every direction the pose draws its components as
   * in this one (art, visibility, own transform, rest pivots), while its
   * anchors still turn by the direction it is drawn in. A body on its
   * back shows the camera its front, whichever way it lies.
   */
  readonly drawnAs?: string;
  /** Per component id. */
  readonly transforms?: Readonly<Record<string, PoseTransform>>;
}

/**
 * What a cape state (#4312) does to the cape, over the pose: transforms
 * per component id, as a pose's. A state a character does not define
 * moves nothing: a figure without a cape has none.
 */
export type CapeStateDefinitions = Readonly<
  Partial<Record<CapeState, Readonly<Record<string, PoseTransform>>>>
>;

/** A drawn direction: the body turned `heading` degrees (see `turned`). */
export interface DirectionDefinition {
  readonly id: string;
  readonly heading: number;
}

/** The character's own tones; `team` and `trim` come from the side and the cape worn. */
export type CharacterPalette = Readonly<Record<Exclude<ToneId, "team" | "trim">, string>>;

/**
 * The frame a character bakes into, px at the stacker's bake scale
 * (`STACK_BAKE_RADIUS` × `STACK_BAKE_SCALE` per body radius), and where
 * the centre of its feet is in it. Centred across on the feet, as a
 * mirrored frame turns about its middle.
 */
export interface CharacterBounds {
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
}

export interface CharacterDefinition {
  readonly id: string;
  /** What the atlas sizes this character's frame to (#4918). */
  readonly bounds: CharacterBounds;
  /**
   * How opaque its whole frame is laid down, in (0, 1] (#5194): drawn
   * opaque, then composited at this, so parts that overlap do not double
   * up. `1` for a body; the Ghostly Hero is see-through.
   */
  readonly alpha: number;
  readonly components: readonly CharacterComponent[];
  readonly materials: readonly MaterialDefinition[];
  /** The body's anchors, every parent before its children. */
  readonly attachments: readonly AttachmentDefinition[];
  readonly poses: readonly CharacterPoseDefinition[];
  readonly capeStates?: CapeStateDefinitions;
  readonly directions: readonly DirectionDefinition[];
  readonly palette: CharacterPalette;
  /** Back to front; `DEFAULT_LAYER_ORDER` when absent. */
  readonly layerOrder?: readonly LayerId[];
}

/** The ids in `list` that are not in `known`, in order. */
function unknown(list: readonly string[], known: ReadonlySet<string>): string[] {
  return list.filter((id) => !known.has(id));
}

function unique(what: string, ids: readonly string[], fail: (message: string) => never): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) fail(`two ${what} are called "${id}"`);
    seen.add(id);
  }
}

/**
 * The definition, checked. A name that points nowhere (an anchor, a
 * material, a direction, a pose, a component, a layer) is an authoring
 * error and throws here, when the definition loads, not in a match.
 */
export function defineCharacter(definition: CharacterDefinition): CharacterDefinition {
  const fail = (message: string): never => {
    throw new Error(`character "${definition.id}": ${message}`);
  };
  const { components, materials, attachments, poses, directions, bounds } = definition;
  if (!(definition.alpha > 0 && definition.alpha <= 1)) {
    fail(`its alpha is ${String(definition.alpha)}, not in (0, 1]`);
  }
  if (bounds.width !== 2 * bounds.feetX) {
    fail(
      `its frame is ${String(bounds.width)} wide with the feet at ${String(bounds.feetX)}, not centred`,
    );
  }
  unique(
    "components",
    components.map((c) => c.id),
    fail,
  );
  unique(
    "materials",
    materials.map((m) => m.id),
    fail,
  );
  unique(
    "anchors",
    attachments.map((a) => a.anchor),
    fail,
  );
  unique(
    "poses",
    poses.map((p) => p.id),
    fail,
  );
  unique(
    "directions",
    directions.map((d) => d.id),
    fail,
  );

  const anchors = new Set<string>();
  for (const { anchor, parent } of attachments) {
    if (parent !== undefined && !anchors.has(parent)) {
      fail(`anchor "${anchor}" hangs from "${parent}", which is not defined before it`);
    }
    anchors.add(anchor);
  }
  const materialIds = new Set(materials.map((m) => m.id));
  const directionIds = new Set(directions.map((d) => d.id));
  const poseIds = new Set(poses.map((p) => p.id));
  const componentIds = new Set(components.map((c) => c.id));
  const layers = new Set<string>(definition.layerOrder ?? DEFAULT_LAYER_ORDER);

  const checkTransform = (where: string, transform: Transform | undefined): void => {
    if (transform === undefined) return;
    for (const direction of unknown(Object.keys(transform.directional ?? {}), directionIds)) {
      fail(`${where} adjusts unknown direction "${direction}"`);
    }
    const changed = [transform, ...Object.values(transform.directional ?? {})];
    for (const layer of unknown(
      changed.flatMap((t) => (t.layer === undefined ? [] : [t.layer])),
      layers,
    )) {
      fail(`${where} moves to layer "${layer}", which is not in the layer order`);
    }
    for (const t of changed) {
      if (t.deform !== undefined && !(t.deform.top > 0)) {
        fail(`${where} deforms with top ${String(t.deform.top)}; top must be above 0`);
      }
    }
  };
  const headings = new Map(directions.map((d) => [d.id, d.heading]));

  for (const slot of ["main-weapon", "off-hand"] as const) {
    const held = components.filter((c) => c.slot === slot).length;
    if (held > 1) fail(`${String(held)} components are in the ${slot} slot; at most one may be`);
  }
  const mainWeapon = components.find((c) => c.slot === "main-weapon")?.weapon;
  for (const c of components) {
    const where = `component "${c.id}"`;
    if (c.slot === "main-weapon" && c.weapon === undefined) {
      fail(`${where} is in the main-weapon slot and names no weapon`);
    }
    if (c.slot === "off-hand" && c.weapon !== undefined && c.weapon !== mainWeapon) {
      fail(`${where} pairs ${c.weapon} in the off-hand slot, but the main weapon is not that`);
    }
    if (c.slot !== "main-weapon" && c.slot !== "off-hand" && c.weapon !== undefined) {
      fail(`${where} names a weapon outside the main-weapon and off-hand slots`);
    }
    if (c.slot !== "off-hand" && c.offhand !== undefined) {
      fail(`${where} names an off-hand outside the off-hand slot`);
    }
    if (c.slot === "off-hand" && (c.offhand === undefined) === (c.weapon === undefined)) {
      fail(`${where} is in the off-hand slot and must name an off-hand, or pair the main weapon`);
    }
    if (c.anchor !== undefined) {
      const anchor = c.transform?.mirror === true ? mirrorAnchor(c.anchor) : c.anchor;
      if (!anchors.has(anchor)) fail(`${where} names unknown anchor "${anchor}"`);
    }
    const shapes = Object.values(c.geometry).flat();
    const named = [
      c.material,
      ...shapes.flatMap((s) => (s.material === undefined ? [] : [s.material])),
    ];
    for (const material of unknown(named, materialIds)) {
      fail(`${where} names unknown material "${material}"`);
    }
    for (const direction of unknown(Object.keys(c.geometry), directionIds)) {
      fail(`${where} has geometry for unknown direction "${direction}"`);
    }
    for (const direction of Object.keys(c.geometry)) {
      const heading = headings.get(direction);
      if (heading === undefined || inDirection(c.transform, direction).mirror !== true) continue;
      if (c.anchor !== undefined && !anchors.has(mirrorAnchor(c.anchor))) {
        fail(`${where} names unknown anchor "${mirrorAnchor(c.anchor)}" in "${direction}"`);
      }
      if (((heading % 180) + 180) % 180 !== 0) {
        fail(
          `${where} mirrors in "${direction}" (heading ${String(heading)}): only front and rear can`,
        );
      }
    }
    if (c.revolve !== undefined) {
      const front = directions.find((d) => d.heading === 0);
      if (front === undefined) fail(`${where} revolves, but no direction has heading 0`);
      const other = Object.keys(c.geometry).filter((id) => id !== front?.id);
      if (other.length > 0) {
        fail(`${where} revolves, so authors only its front; it also has "${other.join('", "')}"`);
      }
      if (!(c.revolve.depth > 0)) {
        fail(`${where} revolves with depth ${String(c.revolve.depth)}, not above 0`);
      }
    }
    for (const direction of unknown(c.visibility?.directions ?? [], directionIds)) {
      fail(`${where} shows in unknown direction "${direction}"`);
    }
    for (const pose of unknown(c.visibility?.poses ?? [], poseIds)) {
      fail(`${where} shows in unknown pose "${pose}"`);
    }
    if (!layers.has(c.layer)) fail(`${where} is in layer "${c.layer}", not in the layer order`);
    checkTransform(where, c.transform);
  }
  for (const pose of poses) {
    for (const anchor of unknown(Object.keys(pose.anchors ?? {}), anchors)) {
      fail(`pose "${pose.id}" moves unknown anchor "${anchor}"`);
    }
    if (pose.drawnAs !== undefined && !directionIds.has(pose.drawnAs)) {
      fail(`pose "${pose.id}" is drawn as unknown direction "${pose.drawnAs}"`);
    }
    for (const [direction, moved] of Object.entries(pose.directionalAnchors ?? {})) {
      if (!directionIds.has(direction)) {
        fail(`pose "${pose.id}" moves anchors in unknown direction "${direction}"`);
      }
      for (const anchor of unknown(Object.keys(moved), anchors)) {
        fail(`pose "${pose.id}" moves unknown anchor "${anchor}" in "${direction}"`);
      }
    }
    for (const [id, transform] of Object.entries(pose.transforms ?? {})) {
      if (!componentIds.has(id)) fail(`pose "${pose.id}" transforms unknown component "${id}"`);
      checkTransform(`pose "${pose.id}" on "${id}"`, transform);
    }
  }
  for (const [state, transforms] of Object.entries(definition.capeStates ?? {})) {
    for (const [id, transform] of Object.entries(transforms)) {
      if (!componentIds.has(id)) fail(`cape state "${state}" transforms unknown component "${id}"`);
      checkTransform(`cape state "${state}" on "${id}"`, transform);
    }
  }
  return definition;
}
