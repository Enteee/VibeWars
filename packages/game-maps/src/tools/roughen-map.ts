import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  createLayeredPathFinder,
  harmfulNavCopies,
  MAX_HARMFUL_ZONE_POINTS,
  MINIMAL_GW_INSPIRED_PVP_V1,
  ZONE_RULES,
  zoneReach,
  type Vec2,
} from "@vibewars/game-core";

import { shapesOverlap, shapeVertices } from "../geometry.js";
import { matchLayers, matchTeleports } from "../layers.js";
import { mapNavGraphs } from "../nav-graphs.js";
import { balanceChecksOf, type BalanceCheck } from "./map-balance.js";
import { findSymmetry, orbits } from "./map-symmetry.js";
import {
  BANK_WITHIN,
  followShore,
  looksRoughened,
  ROUGHEN,
  ROUGHEN_KEEP_OUT,
  roughenPolygon,
  runsAlong,
  SEAM_WITHIN,
  type Lead,
  type RoughenKind,
  type Symmetry,
} from "../roughen.js";
import {
  decorRefusal,
  ELEVATION_STEP,
  mapDataSchema,
  MAX_OUTLINE_POINTS,
  MAX_WATER_POINTS,
  type MapData,
  type Shape,
} from "../schema.js";

/**
 * The roughening tool (#4303, ADR-0062): writes a map's water, zones and
 * edge as organic polygons, once. Afterwards the polygons are the map's
 * data, edited by hand like any other; a map that already looks
 * roughened is refused.
 *
 *   pnpm maps:roughen <map> [--mirror]
 */

/** One shape the tool roughens, as it goes. */
interface Element {
  readonly id: string;
  readonly kind: RoughenKind;
  readonly layer: number;
  readonly authored: readonly Vec2[];
  /** A built basin (#4381): never roughened, and pinned to by its neighbours. */
  readonly basin: boolean;
  /** Its roughened outline, once done; the authored one if it stayed. */
  shape?: readonly Vec2[];
  /** How it moved, once roughened: what water beside it and the pavings on its shore follow (#4381). */
  lead?: Lead;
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

/** A pit's rim has whole-unit corners (#4703), as a ground outline's. */
const integerPolygon = (points: readonly Vec2[]): Shape => ({
  kind: "polygon",
  points: points.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })),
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
export function alreadyRoughened(map: MapData, only?: RoughenKind): boolean {
  return elementsOf(map).some(
    ({ authored, kind }) => (only === undefined || kind === only) && looksRoughened(authored, kind),
  );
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
      basin: body.basin === true,
    })),
    ...(map.zones ?? []).map((zone): Element => ({
      id: zone.id,
      kind: "zone",
      layer: zone.layer,
      authored: shapeVertices(zone.area),
      basin: false,
    })),
    // Before the edge, which holds every pit's new rim (#4703). A pit a
    // tunnel runs into keeps its rect: the mouth is cut in its wall.
    ...map.pits
      .filter(
        (pit) => !map.tunnels.some(({ footprint }) => shapesOverlap(footprint, pit.footprint)),
      )
      .map((pit): Element => ({
        id: pit.id,
        kind: "pit",
        layer: map.groundLayer,
        authored: shapeVertices(pit.footprint),
        basin: false,
      })),
    {
      id: "outline",
      kind: "map-edge",
      layer: map.groundLayer,
      authored: map.bounds.kind === "outline" ? map.bounds.outline : rectOutline(map),
      basin: false,
    },
  ];
}

/** What the roughening's checks group together: water with water, a zone with zones. */
const family = (kind: RoughenKind): string => (kind.endsWith("water") ? "water" : kind);

/** The length of a closed polygon's outline. */
function perimeter(points: readonly Vec2[]): number {
  return points.reduce((sum, a, index) => {
    const b = points[(index + 1) % points.length] ?? a;
    return sum + Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);
}

/**
 * The longest segment a map edge is cut into (#4369): on a long edge,
 * longer than its kind's `L`, so that it never has more corners than
 * the schema allows. A side of length l is cut into at most l / segment
 * + 1 pieces.
 */
export function edgeSegment(points: readonly Vec2[]): number {
  return perimeter(points) / (MAX_OUTLINE_POINTS - points.length);
}

/** Points along a drop-off (#3069) no farther apart than a keep-out: its landing stays where it was. */
function alongDropOff(from: Vec2, to: Vec2): Vec2[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / ROUGHEN_KEEP_OUT));
  return Array.from({ length: steps + 1 }, (_, k) => ({
    x: from.x + ((to.x - from.x) * k) / steps,
    y: from.y + ((to.y - from.y) * k) / steps,
  }));
}

/** How far water keeps from a ramp or stair (#4381): room for a player stepping off it. */
const STEP_OFF = 2 * MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius;

/** How far under a deck's edge water may reach (#4381): its foot may stand on the bank. */
const DECK_FOOT = 2;

/** `points` with every side moved `by` outwards, inwards if negative, its corners mitred. */
function grown(points: readonly Vec2[], by: number): Vec2[] {
  const twiceArea = points.reduce((sum, a, index) => {
    const b = points[(index + 1) % points.length] ?? a;
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  // A side's outward normal, whichever way round the outline runs.
  const normal = (a: Vec2, b: Vec2): Vec2 => {
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const sign = twiceArea > 0 ? 1 : -1;
    return { x: (sign * (b.y - a.y)) / length, y: (sign * (a.x - b.x)) / length };
  };
  return points.map((point, index) => {
    const n1 = normal(points[(index + points.length - 1) % points.length] ?? point, point);
    const n2 = normal(point, points[(index + 1) % points.length] ?? point);
    const miter = by / Math.max(0.25, 1 + n1.x * n2.x + n1.y * n2.y);
    return { x: point.x + (n1.x + n2.x) * miter, y: point.y + (n1.y + n2.y) * miter };
  });
}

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
 * floor, stays as authored. So does one whose new shape the whole map
 * refuses (#4369): the schema, the bots' node budget, `MAX_NAV_NODES`, or their
 * harmful-zone corners. The tool keeps the fewest such elements
 * authored, one at a time, each the one that helps most. A `rect` bounds
 * becomes an outline, with `cliff` beyond it. Decor the new shapes put
 * in deep water or off the floor is deleted and listed.
 */
export function roughenMap(map: MapData, options: RoughenMapOptions = {}): RoughenReport {
  const all = elementsOf(map);
  const symmetry = options.mirror === true ? mirrorOf(map, all) : undefined;
  // In mirror mode an image is kept as authored with the shape it is the image of.
  const ids = all
    .filter((_, index) => symmetry === undefined || symmetry.orbits[index]?.of === index)
    .filter(({ kind }) => options.only === undefined || kind === options.only)
    .map(({ id, kind }) => key(id, kind));
  const others = all
    .filter(({ kind }) => options.only !== undefined && kind !== options.only)
    .map(({ id, kind }) => key(id, kind));
  const kept = new Set<string>(others);
  const roughenOnce = (keep: ReadonlySet<string>): RoughenReport =>
    roughenSeamed(map, keep, symmetry, options.scale ?? 1);
  let report = roughenOnce(kept);
  let cost = misfit(report.map);
  while (cost > 0) {
    let best: { id: string; cost: number } | undefined;
    for (const id of ids.filter((id) => !kept.has(id))) {
      const tried = misfit(roughenOnce(new Set([...kept, id])).map);
      if (tried < (best?.cost ?? cost)) {
        best = { id, cost: tried };
      }
    }
    if (best === undefined) {
      break;
    }
    kept.add(best.id);
    report = roughenOnce(kept);
    cost = best.cost;
  }
  // What it was told to leave is no news.
  const untouched = new Set(others);
  return {
    ...report,
    notes: report.notes.filter(
      (note) =>
        !all.some(({ id, kind }) => untouched.has(key(id, kind)) && note.startsWith(`${id}: `)),
    ),
  };
}

/** How `roughenMap` goes about a map. */
export interface RoughenMapOptions {
  /**
   * Mirror mode (#4369), for a map every team of which has the same
   * ground: the shapes are roughened with a symmetric field, and each
   * that is another's image under the map's symmetry becomes that
   * image, so every team's edges are the same.
   */
  readonly mirror?: boolean;
  /** What every amplitude is multiplied by, 1 if absent (#4411). */
  readonly scale?: number;
  /**
   * Roughen only the shapes of this kind, every other staying as it is
   * (#4703): a kind new to the tool, on a map already roughened.
   */
  readonly only?: RoughenKind;
}

/** A map's symmetries, and for each element the one it is an image of. */
interface Mirror {
  readonly symmetry: readonly Symmetry[];
  readonly orbits: readonly { readonly of: number; readonly image: Symmetry }[];
}

/** `map`'s symmetry over its elements, or an error: mirror mode needs one. */
function mirrorOf(map: MapData, elements: readonly Element[]): Mirror {
  const shapes = elements.map(({ kind, authored }) => ({ kind, points: authored }));
  const symmetry = findSymmetry(map.width, map.height, map.teams, shapes);
  if (symmetry === undefined) {
    throw new Error(`${map.id} has no symmetry that takes every water, zone and its edge onto one`);
  }
  return { symmetry, orbits: orbits(shapes, symmetry) };
}

/** Which element an id is: a zone and a water may share one. */
const key = (id: string, kind: RoughenKind): string => `${family(kind)}:${id}`;

/** The most nodes the bots' graph may have over every layer (#2544): what pathing stays cheap at. */
export const MAX_NAV_NODES = 660;

/** How many nodes the bots' path finder has on `map`, every gate open and every teleport on, as the match builds it. */
export function navNodeCount(map: MapData): number {
  const teleports = matchTeleports(map).map(({ from, to }) => ({
    from: from.layer,
    area: from.area,
    to: to.layer,
    exit: to.position,
  }));
  return createLayeredPathFinder(
    mapNavGraphs(map, MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius),
    matchLayers(map).transitions,
    teleports,
  ).nodeCount;
}

/**
 * How far `map` is from fitting, 0 when it does: each schema issue
 * outweighs any overrun, then the nodes over the bots' budget and the
 * harmful-zone corners over theirs, which the schema counts as one issue
 * however far over.
 */
function misfit(map: MapData): number {
  const checked = mapDataSchema.safeParse(map);
  const harmful = [
    ...(map.zones ?? [])
      .filter((zone) => ZONE_RULES[zone.kind].harmful)
      .map((zone) => zoneReach(shapeVertices(zone.area), zone.path)),
    ...(map.teleports ?? []).map(({ from }) => shapeVertices(from.area)),
  ];
  const corners = harmfulNavCopies(harmful).reduce((sum, copy) => sum + copy.length, 0);
  return (
    (checked.success ? 0 : checked.error.issues.length * 100_000) +
    Math.max(0, navNodeCount(map) - MAX_NAV_NODES) +
    Math.max(0, corners - MAX_HARMFUL_ZONE_POINTS)
  );
}

/**
 * `roughenWith`, and where water cannot follow the shore beside it
 * (#4381), both again at half their amplitude, up to three times; then
 * the follower stays as authored, and its neighbours pin to it.
 */
function roughenSeamed(
  map: MapData,
  kept: ReadonlySet<string>,
  mirror: Mirror | undefined,
  scale: number,
): RoughenReport {
  const damp = new Map<string, number>();
  const keep = new Set(kept);
  for (;;) {
    const tried = roughenWith(map, keep, mirror, scale, damp);
    if ("report" in tried) {
      return tried.report;
    }
    const [follower] = tried.failed;
    if ((damp.get(follower ?? "") ?? 1) <= 1 / 2 ** HALVINGS) {
      keep.add(follower ?? "");
      continue;
    }
    for (const id of tried.failed) {
      damp.set(id, (damp.get(id) ?? 1) / 2);
    }
  }
}

/** How many times `roughenSeamed` halves a seam's two shores before the follower stays. */
const HALVINGS = 3;

/**
 * `roughenMap` with the elements in `kept` as authored, mirrored if
 * `mirror` is given, every amplitude times `scale` and each element's
 * `damp`. `failed` names water that could not follow the shore beside
 * it (#4381), then the shores it follows.
 */
function roughenWith(
  map: MapData,
  kept: ReadonlySet<string>,
  mirror: Mirror | undefined,
  scale: number,
  damp: ReadonlyMap<string, number>,
): { readonly report: RoughenReport } | { readonly failed: readonly string[] } {
  const keepOut: Vec2[] = [
    ...map.spawnPoints.map(({ position }) => position),
    ...map.objectives.flatMap((objective) => ("position" in objective ? [objective.position] : [])),
    ...(map.switches ?? []).map(({ position }) => position),
    ...map.gates.flatMap(({ wall }) => shapeVertices(wall)),
    ...map.dropOffs.flatMap(({ from, to }) => alongDropOff(from, to)),
    // A ramp's corners: an edge or water beside one never swings across it.
    ...map.transitions.flatMap(({ area }) => shapeVertices(area)),
  ];
  // What water never grows over, by layer: ramps and stairs with room to step off them, any
  // deck over it but its very foot, gates, breakable walls, the start line.
  const dry = (layer: number): Vec2[][] => [
    ...map.transitions
      .filter(({ from, to }) => from === layer || to === layer)
      .map(({ area }) => grown(shapeVertices(area), STEP_OFF)),
    ...map.decks
      .filter((deck) => deck.layer > layer)
      .map(({ footprint }) => grown(shapeVertices(footprint), -DECK_FOOT)),
    ...[...map.gates, ...(map.breakables ?? [])]
      .filter(({ wall }) => wall.layer === layer)
      .map(({ wall }) => shapeVertices(wall)),
    ...map.objectives.flatMap((objective) =>
      objective.kind === "start-line" && objective.layer === layer
        ? [shapeVertices(objective.area)]
        : [],
    ),
  ];
  // Every transition stands on the ground, whatever its layers.
  const transitions = map.transitions.map(({ area }) => shapeVertices(area));
  const elements = elementsOf(map);
  const notes: string[] = [];
  // Whether an element is meant to be roughened: what a shore beside it may follow, or leave to follow it.
  const roughens = (other: Element, index: number): boolean => {
    const original = elements[mirror?.orbits[index]?.of ?? index] ?? other;
    return (
      !other.basin && other.layer >= map.groundLayer && !kept.has(key(original.id, original.kind))
    );
  };
  let failed: string[] | undefined;
  elements.forEach((element, index) => {
    if (failed !== undefined) {
      return;
    }
    const orbit = mirror?.orbits[index];
    const original = orbit === undefined ? undefined : elements[orbit.of];
    if (orbit !== undefined && original !== element && original?.shape !== undefined) {
      // An image: the shape it is the image of, moved, unless that stayed.
      const image = (point: Vec2): Vec2 => {
        const { x, y } = orbit.image(point);
        return { x: Math.round(x), y: Math.round(y) };
      };
      const shape =
        original.shape === original.authored ? element.authored : original.shape.map(image);
      element.shape = shape;
      if (original.lead !== undefined) {
        element.lead = { from: original.lead.from.map((point) => orbit.image(point)), to: shape };
      }
      return;
    }
    if (element.basin) {
      notes.push(`${element.id}: a basin, stayed as authored`);
      element.shape = element.authored;
      return;
    }
    if (element.layer < map.groundLayer) {
      // A pit floor's edge is its walls and its lip, which hides whatever roughening pushes under it.
      notes.push(`${element.id}: below ground, stayed as authored`);
      element.shape = element.authored;
      return;
    }
    if (kept.has(key(element.id, element.kind))) {
      notes.push(`${element.id}: the map refused its new shape, stayed as authored`);
      element.shape = element.authored;
      return;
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
    const water = family(element.kind) === "water";
    const edge = element.kind === "map-edge";
    const pit = element.kind === "pit";
    // Water whose shore runs beside this one's (#4381): one seam, the later of the two following the earlier.
    const beside = elements.filter(
      (other, at) =>
        other !== element &&
        family(other.kind) === "water" &&
        roughens(other, at) &&
        (edge
          ? other.layer === map.groundLayer
          : water &&
            other.layer === element.layer &&
            other !== container &&
            !(other.kind === "shallow-water" && allInside(other.authored, element.authored))) &&
        runsAlong(element.authored, other.authored, SEAM_WITHIN, 0),
    );
    const leads = beside.flatMap((other) => (other.lead === undefined ? [] : [other.lead]));
    const followers = beside.filter((other) => other.shape === undefined);
    // A pit never swallows a ramp, a deck's foot, a gate or the start line
    // either, nor the ground's water and zones (#4703).
    const apart = water
      ? dry(element.layer)
      : pit
        ? [
            ...dry(element.layer),
            ...elements
              .filter((other) => other.layer === element.layer && family(other.kind) !== "pit")
              .filter((other) => other.kind !== "map-edge")
              .map((other) => other.shape ?? other.authored),
          ]
        : [];
    // And one on the ground stays on it; one past its edge, in the cliffs, may stay there.
    const edgeOf = elements.find((other) => other.kind === "map-edge");
    const ground =
      pit && edgeOf !== undefined && allInside(element.authored, edgeOf.shape ?? edgeOf.authored)
        ? edgeOf
        : undefined;
    // Every zone and water on the ground stays on it, as does every ramp.
    const contains = edge
      ? [
          ...elements
            .filter((other) => other !== element && other.layer === map.groundLayer)
            .map((other) => other.shape ?? other.authored),
          ...transitions,
        ]
      : [];
    const out = roughenPolygon(element.authored, {
      mapId: map.id,
      elementId: element.id,
      kind: element.kind,
      // In mirror mode what one team keeps clear every team does, so the field stays symmetric.
      keepOut:
        mirror === undefined ? keepOut : mirror.symmetry.flatMap((image) => keepOut.map(image)),
      // A border shared with what it keeps apart or holds stays where it is.
      pinned: [
        ...peers
          .filter((other) => other !== container && !beside.includes(other))
          .map((other) => other.authored),
        ...apart,
        ...contains,
      ],
      siblings: peers
        .filter((other) => other.layer === element.layer && !beside.includes(other))
        .map((other) => other.shape ?? other.authored),
      follow: leads,
      followers: followers.map((other) => other.authored),
      apart,
      contains,
      ...(container?.shape === undefined ? {} : { inside: container.shape }),
      ...(ground === undefined ? {} : { inside: ground.shape ?? ground.authored }),
      ...(edge || pit ? { segment: edgeSegment(element.authored) } : {}),
      ...(mirror === undefined ? {} : { symmetry: mirror.symmetry }),
      // A pit's floor draws a step south of its rim, and must stay on the map (#3997).
      within: pit ? { width: map.width, height: map.height - ELEVATION_STEP } : map,
      scale: scale * (damp.get(key(element.id, element.kind)) ?? 1),
    });
    if (out === undefined && leads.length > 0) {
      // The shores it follows already moved: they halve with it, or it stays and they pin to it.
      failed = [
        key(element.id, element.kind),
        ...beside
          .filter((other) => other.lead !== undefined)
          .map((other) => key(other.id, other.kind)),
      ];
      return;
    }
    if (out === undefined) {
      notes.push(`${element.id}: stayed as authored`);
      element.shape = element.authored;
    } else {
      if (out.halvings > 0) {
        notes.push(`${element.id}: amplitude halved ${String(out.halvings)}×`);
      }
      element.shape = out.points;
      element.lead = out.lead;
    }
  });
  if (failed !== undefined) {
    return { failed };
  }
  const paving = followedPavings(map, elements, dry, notes);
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
    pits: map.pits.map((each) =>
      // A pit a tunnel runs into was never one to roughen.
      !elements.some(({ id, kind }) => id === each.id && kind === "pit") ||
      authored(each.id, (kind) => kind === "pit")
        ? each
        : { ...each, footprint: integerPolygon(shapeOf(each.id, (kind) => kind === "pit")) },
    ),
    ...(map.paving === undefined
      ? {}
      : {
          paving: map.paving.map((each) => {
            const moved = paving.get(each.id);
            return moved === undefined ? each : { ...each, area: polygon(moved) };
          }),
        }),
  };
  const refusedBefore = new Set(
    map.decor.filter((prop) => decorRefusal(map, prop) !== undefined).map(({ id }) => id),
  );
  const deletedDecor = reshaped.decor
    .filter((prop) => !refusedBefore.has(prop.id) && decorRefusal(reshaped, prop) !== undefined)
    .map(({ id }) => id);
  return {
    report: {
      map: { ...reshaped, decor: reshaped.decor.filter(({ id }) => !deletedDecor.includes(id)) },
      notes,
      deletedDecor,
    },
  };
}

/**
 * The pavings that hug a roughened shore, moved with it (#4381), by id:
 * a dirt bank or lip half or more of whose outline lies within
 * `BANK_WITHIN` of one keeps its width as the shore waves. One that
 * would then cross another paving, overlap what water keeps apart from,
 * leave a deck it stood under or have more corners than an area may,
 * stays as authored, noted. Other pavings are not touched.
 */
function followedPavings(
  map: MapData,
  elements: readonly Element[],
  dry: (layer: number) => Vec2[][],
  notes: string[],
): Map<string, readonly Vec2[]> {
  const moved = new Map<string, readonly Vec2[]>();
  const pavings = map.paving ?? [];
  for (const paving of pavings) {
    const authored = shapeVertices(paving.area);
    const shores = elements.filter(
      (element) =>
        family(element.kind) === "water" &&
        element.layer === paving.layer &&
        element.lead !== undefined,
    );
    if (!shores.some((shore) => runsAlong(authored, shore.authored, BANK_WITHIN, 1 / 2))) {
      continue;
    }
    const decks = map.decks
      .map(({ footprint }) => footprint)
      .filter((footprint) => shapesOverlap(polygon(authored), footprint));
    const out = followShore(authored, {
      follow: shores.flatMap(({ lead }) => (lead === undefined ? [] : [lead])),
      segment: ROUGHEN["shallow-water"].L,
      siblings: pavings
        .filter((other) => other !== paving && other.layer === paving.layer)
        .map((other) => moved.get(other.id) ?? shapeVertices(other.area)),
      apart: dry(paving.layer),
      within: map,
    });
    if (
      out === undefined ||
      out.length > MAX_WATER_POINTS ||
      !decks.every((footprint) => shapesOverlap(polygon(out), footprint))
    ) {
      notes.push(`${paving.id}: would cross what is beside it, stayed as authored`);
      continue;
    }
    moved.set(paving.id, out);
  }
  return moved;
}

/** The amplitude scales the tool tries a map at, in order (#4411): each three quarters of the last. */
export const ROUGHEN_SCALES = [1, 0.75, 0.5625, 0.421875];

/** A check a roughened map failed, and what it measured. */
export interface MapCheckFailure {
  readonly check: string;
  readonly measured: string;
}

/** A map roughened at the first scale its checks pass at, or what failed at the last. */
export type RoughenFit =
  | { readonly fits: true; readonly scale: number; readonly report: RoughenReport }
  | { readonly fits: false; readonly failures: readonly MapCheckFailure[] };

/** What `fitRoughened` checks a roughened map against: by default what the map's tests do. */
export interface RoughenFitOptions extends RoughenMapOptions {
  readonly maxNodes?: number;
  readonly checks?: readonly BalanceCheck[];
}

/**
 * The checks the tests run on `map` that it fails, cheapest first, up to
 * the first that fails: the schema, the bots' node budget, then the
 * map's balance checks.
 */
function failedChecks(
  map: MapData,
  maxNodes: number,
  checks: readonly BalanceCheck[],
): MapCheckFailure[] {
  const checked = mapDataSchema.safeParse(map);
  if (!checked.success) {
    return checked.error.issues.map((issue) => ({
      check: "schema",
      measured: `${issue.path.join(".")}: ${issue.message}`,
    }));
  }
  const nodes = navNodeCount(map);
  if (nodes > maxNodes) {
    return [{ check: "nav nodes", measured: `${String(nodes)}, at most ${String(maxNodes)}` }];
  }
  for (const { name, run } of checks) {
    const { pass, measured } = run(map);
    if (!pass) return [{ check: name, measured }];
  }
  return [];
}

/**
 * `map` roughened at each of `ROUGHEN_SCALES` in turn, from the authored
 * shapes and the same seeds, until the result passes the checks its
 * tests would run (#4411); a map that passes at 1 is what `roughenMap`
 * gives. If none passes, the failures at the smallest scale.
 */
export function fitRoughened(map: MapData, options: RoughenFitOptions = {}): RoughenFit {
  const { maxNodes = MAX_NAV_NODES, checks = balanceChecksOf(map.id), ...roughen } = options;
  let failures: readonly MapCheckFailure[] = [];
  for (const scale of ROUGHEN_SCALES) {
    const report = roughenMap(map, { ...roughen, scale });
    failures = failedChecks(report.map, maxNodes, checks);
    if (failures.length === 0) {
      return { fits: true, scale, report };
    }
  }
  return { fits: false, failures };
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
  const mirror = args.includes("--mirror");
  // A map roughened before pits were (#4703): its pits alone.
  const pits = args.includes("--pits");
  const [mapId] = args.filter((arg) => arg !== "--mirror" && arg !== "--pits");
  if (mapId === undefined) {
    throw new Error("usage: maps:roughen <map> [--mirror] [--pits]");
  }
  const file = mapFile(mapId);
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  const map = mapDataSchema.parse(raw);
  if (alreadyRoughened(map, pits ? "pit" : undefined)) {
    throw new Error(`${mapId} is already roughened: edit its polygons by hand`);
  }
  const fit = fitRoughened(map, { mirror, ...(pits ? { only: "pit" as const } : {}) });
  if (!fit.fits) {
    for (const { check, measured } of fit.failures) {
      console.error(`${mapId}: ${check}: ${measured}`);
    }
    throw new Error(
      `${mapId}: fails its checks even at scale ${String(ROUGHEN_SCALES.at(-1))}; nothing written`,
    );
  }
  const { map: out, notes, deletedDecor } = fit.report;
  // Only these fields change: the rest of the file keeps its own shape and order.
  const json =
    typeof raw === "object" && raw !== null
      ? pits
        ? { ...raw, pits: out.pits, decor: out.decor }
        : {
            ...raw,
            bounds: out.bounds,
            ...(out.water === undefined ? {} : { water: out.water }),
            ...(out.zones === undefined ? {} : { zones: out.zones }),
            ...(out.paving === undefined ? {} : { paving: out.paving }),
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
  console.log(`${mapId}: roughened at scale ${String(fit.scale)}; run pnpm format`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
