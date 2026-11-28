import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { Vec2 } from "@vibewars/game-core";

import { shapeVertices } from "../geometry.js";
import { looksRoughened, roughenPolygon, type RoughenKind } from "../roughen.js";
import { decorRefusal, mapDataSchema, type MapData, type Shape } from "../schema.js";

/**
 * The roughening tool (#4303, ADR-0061): writes a map's water, zones and
 * edge as organic polygons, once. Afterwards the polygons are the map's
 * data, edited by hand like any other; a map that already looks
 * roughened is refused.
 *
 *   pnpm maps:roughen <map>
 */

/** One shape the tool roughens, as it goes. */
interface Element {
  readonly id: string;
  readonly kind: RoughenKind;
  readonly layer: number;
  readonly authored: readonly Vec2[];
  /** Its roughened outline, once done; the authored one if it stayed. */
  shape?: readonly Vec2[];
}

/** What roughening a map did. */
export interface RoughenReport {
  readonly map: MapData;
  /** Each element whose amplitude was halved, or that stayed as authored, and why. */
  readonly notes: readonly string[];
  /** The decor the new shapes put somewhere the schema refuses, deleted. */
  readonly deletedDecor: readonly string[];
}

const polygon = (points: readonly Vec2[]): Shape => ({
  kind: "polygon",
  points: points.map(({ x, y }) => ({ x, y })),
});

/** The map's whole rectangle as a ground outline, for a map whose bounds are `rect`. */
const rectOutline = (map: MapData): Vec2[] => [
  { x: 0, y: 0 },
  { x: map.width, y: 0 },
  { x: map.width, y: map.height },
  { x: 0, y: map.height },
];

/**
 * Whether `map` already looks roughened: any water, zone or edge with
 * the point density only the tool gives.
 */
export function alreadyRoughened(map: MapData): boolean {
  return elementsOf(map).some(({ authored, kind }) => looksRoughened(authored, kind));
}

/** The shapes the tool roughens, deep water before shallow, then zones, then the edge. */
function elementsOf(map: MapData): Element[] {
  const water = [...(map.water ?? [])].sort(
    (a, b) => (a.depth === "deep" ? 0 : 1) - (b.depth === "deep" ? 0 : 1),
  );
  return [
    ...water.map((body): Element => ({
      id: body.id,
      kind: body.depth === "deep" ? "deep-water" : "shallow-water",
      layer: body.layer,
      authored: shapeVertices(body.area),
    })),
    ...(map.zones ?? []).map((zone): Element => ({
      id: zone.id,
      kind: "zone",
      layer: zone.layer,
      authored: shapeVertices(zone.area),
    })),
    {
      id: "outline",
      kind: "map-edge",
      layer: map.groundLayer,
      authored: map.bounds.kind === "outline" ? map.bounds.outline : rectOutline(map),
    },
  ];
}

/** What the roughening's checks group together: water with water, a zone with zones. */
const family = (kind: RoughenKind): string => (kind.endsWith("water") ? "water" : kind);

/** Whether every corner of `inner` is inside `outer`, by crossings. */
function allInside(inner: readonly Vec2[], outer: readonly Vec2[]): boolean {
  return inner.every((point) => {
    let inside = false;
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
      const a = outer[i];
      const b = outer[j];
      if (
        a !== undefined &&
        b !== undefined &&
        a.y > point.y !== b.y > point.y &&
        point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
      ) {
        inside = !inside;
      }
    }
    return inside;
  });
}

/**
 * `map` with its water, zones and edge roughened (`roughenPolygon`). An
 * element that cannot be roughened, or lies below ground on a pit's
 * floor, stays as authored. A `rect` bounds
 * becomes an outline, with `cliff` beyond it. Decor the new shapes put
 * in deep water or off the floor is deleted and listed.
 */
export function roughenMap(map: MapData): RoughenReport {
  const keepOut: Vec2[] = [
    ...map.spawnPoints.map(({ position }) => position),
    ...map.objectives.flatMap((objective) => ("position" in objective ? [objective.position] : [])),
    ...(map.switches ?? []).map(({ position }) => position),
    ...map.gates.flatMap(({ wall }) => shapeVertices(wall)),
  ];
  const elements = elementsOf(map);
  const notes: string[] = [];
  for (const element of elements) {
    if (element.layer < map.groundLayer) {
      // A pit floor's edge is its walls and its lip, which hides whatever roughening pushes under it.
      notes.push(`${element.id}: below ground, stayed as authored`);
      element.shape = element.authored;
      continue;
    }
    const peers = elements.filter(
      (other) =>
        other !== element &&
        family(other.kind) === family(element.kind) &&
        element.kind !== "map-edge",
    );
    const container =
      element.kind === "shallow-water"
        ? peers.find(
            (other) => other.kind === "deep-water" && allInside(element.authored, other.authored),
          )
        : undefined;
    const out = roughenPolygon(element.authored, {
      mapId: map.id,
      elementId: element.id,
      kind: element.kind,
      keepOut,
      pinned: peers.filter((other) => other !== container).map((other) => other.authored),
      siblings: peers
        .filter((other) => other.layer === element.layer)
        .map((other) => other.shape ?? other.authored),
      ...(container?.shape === undefined ? {} : { inside: container.shape }),
      within: map,
    });
    if (out === undefined) {
      notes.push(`${element.id}: stayed as authored`);
      element.shape = element.authored;
    } else {
      if (out.halvings > 0) {
        notes.push(`${element.id}: amplitude halved ${String(out.halvings)}×`);
      }
      element.shape = out.points;
    }
  }
  const shapeOf = (id: string, kind: (k: RoughenKind) => boolean): readonly Vec2[] => {
    const found = elements.find((element) => element.id === id && kind(element.kind));
    if (found?.shape === undefined) {
      throw new Error(`${id} was not roughened`);
    }
    return found.shape;
  };
  const isWater = (kind: RoughenKind): boolean => family(kind) === "water";
  const authored = (id: string, kind: (k: RoughenKind) => boolean): boolean =>
    elements.some(
      (element) => element.id === id && kind(element.kind) && element.shape === element.authored,
    );
  const reshaped: MapData = {
    ...map,
    bounds: {
      kind: "outline",
      outline: shapeOf("outline", (kind) => kind === "map-edge").map(({ x, y }) => ({ x, y })),
      outside: map.bounds.kind === "outline" ? map.bounds.outside : "cliff",
    },
    ...(map.water === undefined
      ? {}
      : {
          water: map.water.map((body) =>
            authored(body.id, isWater)
              ? body
              : { ...body, area: polygon(shapeOf(body.id, isWater)) },
          ),
        }),
    ...(map.zones === undefined
      ? {}
      : {
          zones: map.zones.map((zone) =>
            authored(zone.id, (kind) => kind === "zone")
              ? zone
              : { ...zone, area: polygon(shapeOf(zone.id, (kind) => kind === "zone")) },
          ),
        }),
  };
  const refusedBefore = new Set(
    map.decor.filter((prop) => decorRefusal(map, prop) !== undefined).map(({ id }) => id),
  );
  const deletedDecor = reshaped.decor
    .filter((prop) => !refusedBefore.has(prop.id) && decorRefusal(reshaped, prop) !== undefined)
    .map(({ id }) => id);
  return {
    map: { ...reshaped, decor: reshaped.decor.filter(({ id }) => !deletedDecor.includes(id)) },
    notes,
    deletedDecor,
  };
}

/** Where a map's `map.json` lives, whichever of the package's map folders it is in. */
function mapFile(mapId: string): string {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const found = ["maps", "training", "tutorial"]
    .map((folder) => resolve(root, folder, mapId, "map.json"))
    .find((file) => existsSync(file));
  if (found === undefined) {
    throw new Error(`no map named ${mapId}`);
  }
  return found;
}

function main(args: string[]): void {
  const [mapId] = args;
  if (mapId === undefined) {
    throw new Error("usage: maps:roughen <map>");
  }
  const file = mapFile(mapId);
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  const map = mapDataSchema.parse(raw);
  if (alreadyRoughened(map)) {
    throw new Error(`${mapId} is already roughened: edit its polygons by hand`);
  }
  const { map: out, notes, deletedDecor } = roughenMap(map);
  const checked = mapDataSchema.safeParse(out);
  if (!checked.success) {
    for (const issue of checked.error.issues) {
      console.error(`${issue.path.join(".")}: ${issue.message}`);
    }
    throw new Error(`${mapId}: the roughened map fails the schema; nothing written`);
  }
  // Only these fields change: the rest of the file keeps its own shape and order.
  const json =
    typeof raw === "object" && raw !== null
      ? {
          ...raw,
          bounds: out.bounds,
          ...(out.water === undefined ? {} : { water: out.water }),
          ...(out.zones === undefined ? {} : { zones: out.zones }),
          decor: out.decor,
        }
      : out;
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  for (const note of notes) {
    console.log(`${mapId}: ${note}`);
  }
  for (const id of deletedDecor) {
    console.log(`${mapId}: decor ${id} deleted (in deep water or off the floor)`);
  }
  console.log(`${mapId}: roughened; run pnpm format`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
